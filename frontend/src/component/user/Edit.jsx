import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API from "../../utils/api";

const Edit = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    role: "employee",
    password: "",
  });

  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await API.get(`/user/${id}`);

        if (res.data.success) {
          const u = res.data.user;
          setFormData({
            name: u.name || "",
            email: u.email || "",
            role: u.role || "employee",
            password: "",
          });
        }
      } catch (err) {
        setError("Failed to fetch user details.");
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setUpdating(true);
    setError("");

    try {
      const res = await API.put(`/user/${id}`, formData);

      if (res.data.success) {
        navigate("/admin-dashboard/users");
      }
    } catch (err) {
      setError(err.response?.data?.error || "Failed to update user.");
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <div className="text-center py-10 text-gray-500">Loading details...</div>;

  return (
    <div className="max-w-md mx-auto my-8 p-6 bg-white rounded-lg shadow border border-gray-200">
      <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">Edit / Reset Password</h2>

      {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded text-sm">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
            className="w-full p-2 border border-gray-300 rounded outline-none focus:ring-2 focus:ring-teal-500 text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Email (Read Only)</label>
          <input
            type="email"
            value={formData.email}
            disabled
            className="w-full p-2 border border-gray-200 bg-gray-100 rounded text-sm text-gray-500 cursor-not-allowed"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
          <select
            name="role"
            value={formData.role}
            onChange={handleChange}
            className="w-full p-2 border border-gray-300 rounded outline-none focus:ring-2 focus:ring-teal-500 text-sm"
          > <option value="admin">Admin</option>
            <option value="employee">Employee</option>
             <option value="department-head">Department Head</option>
              <option value="hr">HR</option>
               <option value="library">Library</option>
                <option value="finance">Finance</option>
                 <option value="ict">Ict</option>
                  <option value="property">Property</option>
                  
           <option value="Academic">Academic</option>
           <option value="research_community_engagement_officer">Research and Community Engagement Directorate</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            New Password <span className="text-xs text-gray-400">(Leave blank to keep unchanged)</span>
          </label>
          <input
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="Enter new password"
            className="w-full p-2 border border-gray-300 rounded outline-none focus:ring-2 focus:ring-teal-500 text-sm"
          />
        </div>

        <div className="flex space-x-3 pt-4">
          <button
            type="submit"
            disabled={updating}
            className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-medium py-2 rounded transition text-sm disabled:opacity-50"
          >
            {updating ? "Saving..." : "Update User"}
          </button>
          <button
            type="button"
            onClick={() => navigate("/admin-dashboard/users")}
            className="px-6 bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium py-2 rounded transition text-sm"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default Edit;