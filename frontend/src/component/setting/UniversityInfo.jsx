import React, { useState, useEffect } from 'react';
import axios from 'axios';

const UniversityInfo = ({ initialData, onRefresh }) => {
  const [formData, setFormData] = useState({
    universityName: 'Bahir Dar University',
    address: 'P.O.Box 79, Bahir Dar, Ethiopia',
    phone: '058-220-0000',
    email: 'info@bdu.edu.et',
    website: 'www.bdu.edu.et',
  });
  const [logoFile, setLogoFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    if (initialData) {
      setFormData({
        universityName: initialData.universityName || 'Bahir Dar University',
        address: initialData.address || 'P.O.Box 79, Bahir Dar, Ethiopia',
        phone: initialData.phone || '058-220-0000',
        email: initialData.email || 'info@bdu.edu.et',
        website: initialData.website || 'www.bdu.edu.et',
      });
    }
  }, [initialData]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e) => {
    setLogoFile(e.target.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMsg({ type: '', text: '' });

    try {
      const data = new FormData();
      data.append('universityName', formData.universityName);
      data.append('address', formData.address);
      data.append('phone', formData.phone);
      data.append('email', formData.email);
      data.append('website', formData.website);
      if (logoFile) {
        data.append('logo', logoFile);
      }

      const token = localStorage.getItem('token');
      const res = await axios.put('/api/setting/university-info', data, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      if (res.data.success) {
        setMsg({ type: 'success', text: 'University Information updated successfully!' });
        if (onRefresh) onRefresh();
      }
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.error || 'Failed to save changes' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-3xl mx-auto pt-2">
      {msg.text && (
        <div className={`p-3 rounded-md text-sm ${msg.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
          {msg.text}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-4">
        <label className="text-sm font-medium text-gray-700">University Name</label>
        <input
          type="text"
          name="universityName"
          value={formData.universityName}
          onChange={handleChange}
          className="md:col-span-2 p-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 text-sm"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-4">
        <label className="text-sm font-medium text-gray-700">Address</label>
        <input
          type="text"
          name="address"
          value={formData.address}
          onChange={handleChange}
          className="md:col-span-2 p-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 text-sm"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-4">
        <label className="text-sm font-medium text-gray-700">Phone Number</label>
        <input
          type="text"
          name="phone"
          value={formData.phone}
          onChange={handleChange}
          className="md:col-span-2 p-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 text-sm"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-4">
        <label className="text-sm font-medium text-gray-700">Email</label>
        <input
          type="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          className="md:col-span-2 p-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 text-sm"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-4">
        <label className="text-sm font-medium text-gray-700">Website</label>
        <input
          type="text"
          name="website"
          value={formData.website}
          onChange={handleChange}
          className="md:col-span-2 p-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 text-sm"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-4">
        <label className="text-sm font-medium text-gray-700">Logo</label>
        <input
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="md:col-span-2 text-sm text-gray-500 file:mr-4 file:py-1.5 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-gray-200 hover:file:bg-gray-300"
        />
      </div>

      <div className="flex justify-end pt-4">
        <button
          type="submit"
          disabled={loading}
          className="bg-teal-600 hover:bg-teal-700 text-white font-medium px-6 py-2 rounded-md text-sm transition"
        >
          {loading ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </form>
  );
};

export default UniversityInfo;