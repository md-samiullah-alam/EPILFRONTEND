import React, { useState, useEffect, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import {
  getMyWhatsAppGroups,
  createWhatsAppGroup,
  bulkUploadWhatsAppGroups,
  deleteWhatsAppGroup,
} from "../api/services";
import * as XLSX from "xlsx";
import { toast } from "react-hot-toast";
import { FaHashtag, FaFilter, FaTrash, FaUpload, FaDownload, FaUser, FaPhone } from "react-icons/fa";

export default function WhatsAppGroup() {
  const { user } = useContext(AuthContext);

  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [excelPreview, setExcelPreview] = useState([]);

  const [form, setForm] = useState({ groupName: "" });
  const [showAddForm, setShowAddForm] = useState(false);

  useEffect(() => {
    loadMyGroups();
  }, []);

  const loadMyGroups = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await getMyWhatsAppGroups();
      setGroups(res.data.groups || []);
    } catch (e) {
      toast.error("Failed to load your groups");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.groupName) {
      toast.warn("Please enter Group Name");
      return;
    }
    if (!user) {
      toast.error("User not logged in");
      return;
    }
    setSaving(true);
    try {
      await createWhatsAppGroup({
        groupName: form.groupName,
        employeeName: user.name || "",
        mobileNo: user.mobile || "",
      });
      toast.success("WhatsApp group added successfully ✅");
      setForm({ groupName: "" });
      loadMyGroups();
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to add group");
    } finally {
      setSaving(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const data = new Uint8Array(ev.target.result);
      const workbook = XLSX.read(data, { type: "array" });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      // First try with header parsing (assuming first row is headers)
      const jsonWithHeaders = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: "" });
      if (jsonWithHeaders.length > 0) {
        const headerRow = jsonWithHeaders[0];
        const dataRows = jsonWithHeaders.slice(1);
        
        // Check if first row looks like headers (contains text-like values in expected columns)
        const hasEmployeeName = headerRow.some(h => String(h).includes("Employee") || String(h).toLowerCase().includes("name"));
        const hasGroupName = headerRow.some(h => String(h).includes("Group") || String(h).toLowerCase().includes("group"));
        const hasMobile = headerRow.some(h => String(h).includes("Mobile") || String(h).toLowerCase().includes("mobile"));
        
        if (hasEmployeeName && hasGroupName && hasMobile) {
          // Using header-based parsing
          const rows = dataRows.map((r) => ({
            employeeName: String(r[0] || "").trim(),
            groupName: String(r[1] || "").trim(),
            mobileNo: String(r[2] || "").trim(),
          })).filter((r) => r.groupName);
          setExcelPreview(rows);
        } else {
          // Fallback: use index-based parsing with header.indexOf()
          const header = headerRow;
          const rows = dataRows.map((r) => ({
            employeeName: String(r[header.indexOf("Employee Name")] ?? r[0] ?? "").trim(),
            groupName: String(r[header.indexOf("Group Name")] ?? r[1] ?? "").trim(),
            mobileNo: String(r[header.indexOf("Mobile NO")] ?? r[2] ?? "").trim(),
          })).filter((r) => r.groupName);
          setExcelPreview(rows);
        }
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const uploadExcel = async () => {
    if (excelPreview.length === 0) {
      toast.warn("No valid rows to upload");
      return;
    }
    setUploading(true);
    try {
      await bulkUploadWhatsAppGroups(excelPreview);
      toast.success(`${excelPreview.length} WhatsApp group(s) uploaded ✅`);
      setExcelPreview([]);
      loadMyGroups();
    } catch (err) {
      toast.error(err.response?.data?.error || "Excel upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (rowNumber) => {
    if (!window.confirm("Are you sure you want to delete this group?")) return;
    try {
      await deleteWhatsAppGroup(rowNumber);
      toast.success("Group deleted ✅");
      loadMyGroups();
    } catch (err) {
      toast.error("Delete failed");
    }
  };

  const downloadSample = () => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([
      ["Employee Name", "Group Name", "Mobile NO"],
      [user?.name || "Rahul Sharma", "Sales Team", user?.mobile || "9876543210"],
    ]);
    XLSX.utils.book_append_sheet(wb, ws, "WhatsApp Group");
    XLSX.writeFile(wb, "whatsapp-group-sample.xlsx");
  };

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-3">
        <h1 className="text-2xl font-bold text-gray-800">📱 My WhatsApp Groups</h1>
        <div className="flex gap-2 sm:flex-shrink-0">
          <button
            onClick={downloadSample}
            className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg text-sm font-medium text-gray-700 transition"
          >
            <FaDownload className="mr-1" /> Sample Excel
          </button>
          <label className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium cursor-pointer transition">
            <FaUpload className="mr-1" /> Upload Excel
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={handleFileChange}
            />
          </label>
        </div>
      </div>

      {/* Auto-filled info from login */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
        <h2 className="text-lg font-semibold mb-3 text-blue-800 flex items-center gap-2">
          <FaUser /> Auto-filled from your login
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white p-3 rounded-lg border border-gray-100 shadow-sm">
            <label className="block text-xs font-medium text-gray-500 mb-1">Employee Name</label>
            <p className="text-gray-800 font-medium">{user?.name || "—"}</p>
          </div>
          <div className="bg-white p-3 rounded-lg border border-gray-100 shadow-sm">
            <label className="block text-xs font-medium text-gray-500 mb-1">Mobile NO</label>
            <p className="text-gray-800 font-medium">{user?.mobile || "—"}</p>
          </div>
        </div>
        <p className="mt-3 text-xs text-blue-600">
          Name and mobile number are automatically taken from your logged-in profile.
        </p>
      </div>

      {/* Add Group (Manual) */}
      <div className="bg-white shadow rounded-xl p-5 mb-6 border border-gray-100">
        <h2 className="text-lg font-semibold mb-4 text-gray-700 flex items-center gap-2">
          <FaHashtag /> Add WhatsApp Group
        </h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Group Name *</label>
            <input
              type="text"
              value={form.groupName}
              onChange={(e) => setForm({ ...form, groupName: e.target.value })}
              placeholder="Enter group name"
              className="w-full border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-400 outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs text-gray-500 mb-1">
              Employee: <span className="font-medium">{user?.name}</span> • Mobile:{" "}
              <span className="font-medium">{user?.mobile}</span>
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg font-semibold flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            {saving ? "Adding..." : "Add Group"}
          </button>
        </form>
      </div>

      {/* Excel Preview & Upload */}
      {excelPreview.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-amber-800 flex items-center gap-2">
              <FaUpload /> Excel Preview ({excelPreview.length} rows)
            </h2>
            <button
              onClick={() => setExcelPreview([])}
              className="text-xs text-amber-600 hover:underline"
            >
              Clear
            </button>
          </div>
          <div className="overflow-x-auto mb-3">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-amber-300 bg-amber-100/50">
                  <th className="p-2">Employee Name</th>
                  <th className="p-2">Group Name</th>
                  <th className="p-2">Mobile NO</th>
                </tr>
              </thead>
              <tbody>
                {excelPreview.map((r, i) => (
                  <tr key={i} className="border-b border-amber-100/50">
                    <td className="p-2">{r.employeeName}</td>
                    <td className="p-2 font-medium">{r.groupName}</td>
                    <td className="p-2">{r.mobileNo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            onClick={uploadExcel}
            disabled={uploading}
            className="bg-amber-600 hover:bg-amber-700 text-white px-6 py-2 rounded-lg font-semibold transition disabled:opacity-60"
          >
            {uploading ? "Uploading..." : "Upload All to Sheet"}
          </button>
        </div>
      )}

      {/* My Groups Table */}
      <div className="bg-white shadow rounded-xl p-5 border border-gray-100">
        <h2 className="text-lg font-semibold mb-4 text-gray-700 flex items-center gap-2">
          <FaPhone /> My Groups
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="p-3">Group Name</th>
                <th className="p-3">Mobile NO</th>
                <th className="p-3 text-center">Row #</th>
                <th className="p-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="4" className="p-4 text-center text-gray-500">
                    Loading your groups...
                  </td>
                </tr>
              ) : groups.length === 0 ? (
                <tr>
                  <td colSpan="4" className="p-4 text-center text-gray-500">
                    No groups added yet. Add your first WhatsApp group above.
                  </td>
                </tr>
              ) : (
                groups.map((g) => (
                  <tr key={`${g.rowNumber}-${g.groupName}`} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="p-3 font-medium">{g.groupName}</td>
                    <td className="p-3">{g.mobileNo}</td>
                    <td className="p-3 text-center text-xs text-gray-400">{g.rowNumber}</td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => handleDelete(g.rowNumber)}
                        className="text-red-600 hover:text-red-800 text-sm font-medium"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}