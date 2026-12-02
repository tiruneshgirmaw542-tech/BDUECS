import React, { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';

const DecisionForm = ({ requestId, onDecisionSubmit, loading }) => {
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  const handleAction = (status) => {
    if (status === 'Rejected' && !comment.trim()) {
      setError('A reason comment is required for rejections.');
      return;
    }
    setError('');
    onDecisionSubmit({ requestId, status, comment });
  };

  return (
    <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm space-y-4">
      <h3 className="text-sm font-bold text-gray-800 border-b border-gray-100 pb-2">
        Department Head Decision
      </h3>

      {error && (
        <div className="p-2.5 bg-red-50 text-red-600 text-xs rounded-md border border-red-100">
          {error}
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold text-gray-600 mb-1">
          Remarks / Comments <span className="text-red-500">* (Required for Rejection)</span>
        </label>
        <textarea
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Write your feedback or instructions here..."
          className="w-full text-xs p-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
        />
      </div>

      <div className="flex space-x-3 pt-1">
        <button
          disabled={loading}
          onClick={() => handleAction('Approved')}
          className="flex-1 py-2 px-4 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg flex items-center justify-center space-x-1.5 transition-colors disabled:opacity-50"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Approve</span>
        </button>

        <button
          disabled={loading}
          onClick={() => handleAction('Rejected')}
          className="flex-1 py-2 px-4 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg flex items-center justify-center space-x-1.5 transition-colors disabled:opacity-50"
        >
          <XCircle className="w-4 h-4" />
          <span>Reject</span>
        </button>
      </div>
    </div>
  );
};

export default DecisionForm;