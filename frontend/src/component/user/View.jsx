import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import API from "../../utils/api";

const View = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await API.get(`/user/${id}`);

        if (res.data.success) {
          setUser(res.data.user);
        }
      } catch (error) {
        console.error("Error fetching user profile:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [id]);

  if (loading) return <div className="text-center py-10 text-gray-500">Loading profile...</div>;
  if (!user) return <div className="text-center py-10 text-red-500">User account not found.</div>;

  return (
    <div className="max-w-md mx-auto my-8 p-6 bg-white rounded-lg shadow border border-gray-200">
      <div className="flex justify-between items-center border-b pb-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">{user.name}</h2>
          <p className="text-sm text-gray-500">{user.email}</p>
        </div>
        <button
          onClick={() => navigate("/admin-dashboard/users")}
          className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded text-sm transition"
        >
          Back
        </button>
      </div>

      <div className="space-y-4">
        <div className="p-3 bg-slate-50 rounded">
          <p className="text-xs font-bold text-gray-400 uppercase">Role</p>
          <p className="text-base font-semibold capitalize text-teal-700">{user.role}</p>
        </div>

        <div className="p-3 bg-slate-50 rounded">
          <p className="text-xs font-bold text-gray-400 uppercase">Created At</p>
          <p className="text-sm text-gray-700">
            {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "N/A"}
          </p>
        </div>
      </div>
    </div>
  );
};

export default View;