import React, { useState } from 'react';
import axios from 'axios';
import { Database, Download, Loader2 } from 'lucide-react';

const BackupDatabase = () => {
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const handleBackup = async () => {
    setLoading(true);
    setMsg({ type: '', text: '' });

    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(
        '/api/setting/backup',
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        setMsg({ type: 'success', text: `Backup generated: ${res.data.fileName}` });
        
        const blob = new Blob([JSON.stringify(res.data.data, null, 2)], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = res.data.fileName;
        a.click();
      }
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.error || 'Failed to perform backup' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto py-6 text-center space-y-6">
      <div className="flex justify-center text-teal-600">
        <Database size={56} />
      </div>

      <div>
        <h3 className="text-xl font-bold text-gray-800">System Database Backup</h3>
        <p className="text-sm text-gray-500 mt-1">
          Download a full JSON backup file containing clearance records, user states, and system parameters.
        </p>
      </div>

      {msg.text && (
        <div className={`p-3 rounded-md text-sm ${msg.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
          {msg.text}
        </div>
      )}

      <div>
        <button
          onClick={handleBackup}
          disabled={loading}
          className="inline-flex items-center space-x-2 bg-teal-600 hover:bg-teal-700 text-white font-medium px-6 py-2.5 rounded-md text-sm transition shadow-sm disabled:opacity-50"
        >
          {loading ? <Loader2 className="animate-spin" size={16} /> : <Download size={16} />}
          <span>{loading ? 'Creating Backup...' : 'Download Backup Now'}</span>
        </button>
      </div>
    </div>
  );
};

export default BackupDatabase;