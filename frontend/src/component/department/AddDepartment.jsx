import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../../utils/api";

const campuses = [
  "Main Campus (Peda)",
  "Polytechnic Campus (BiT)",
  "Business and Economics Campus",
  "Agriculture and Environmental Sciences Campus",
  "Medicine and Health Sciences Campus",
  "Zenzelma Campus",
  "Textile Campus (EiTEX)",
  "Maritime Academy Campus",
  "Wisdom Tower Campus",
];

export default function AddDepartment() {
  const [formData, setFormData] = useState({
    dep_name: "",
    dep_code: "",
    campus: "",
    email: "",
    phone: "",
    location: "",
    description: "",
    status: "Active",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await API.post("/department/add", {
        ...formData,
      });
      if (response.data.success) {
        navigate("/admin-dashboard/departments");
      }
    } catch (err) {
      setError(err?.response?.data?.error || "Failed to add department.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-sm border border-slate-200 p-8">
        <h2 className="text-2xl font-bold text-slate-800 mb-6">Add New Department</h2>

        {error && (
          <div className="mb-4 p-3 bg-red-100 text-red-600 rounded-lg text-sm">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Department Name *</label>
              <input type="text" name="dep_name" required value={formData.dep_name} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Department Code *</label>
              <input type="text" name="dep_code" required value={formData.dep_code} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Campus *</label>
              <select name="campus" value={formData.campus} onChange={handleChange} required className="w-full p-2 border border-slate-300 rounded-lg">
                <option value="">Select campus</option>
                {campuses.map((campus) => <option key={campus} value={campus}>{campus}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input type="email" name="email" value={formData.email} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
              <input type="text" name="phone" value={formData.phone} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Office Location</label>
              <input type="text" name="location" value={formData.location} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
              <select name="status" value={formData.status} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-lg">
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
            <textarea name="description" rows="3" value={formData.description} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-lg"></textarea>
          </div>

          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => navigate(-1)} className="px-6 py-2 bg-slate-200 rounded-lg text-slate-700">Cancel</button>
            <button type="submit" disabled={loading} className="px-6 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700">
              {loading ? "Saving..." : "Add Department"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}