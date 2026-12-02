import React from 'react';

export default function LogoutModal({ isOpen, onConfirm, onCancel }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full p-6 text-center space-y-4 border border-slate-100">
        <div className="w-14 h-14 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto text-2xl font-black">
          !
        </div>
        <h3 className="text-lg font-bold text-slate-800">Are you sure you want to logout?</h3>
        <p className="text-xs text-slate-500">You will be logged out from the system session.</p>

        <div className="flex justify-center gap-3 pt-2">
          <button
            onClick={onConfirm}
            className="bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-lg text-xs font-bold transition-all"
          >
            Yes, Logout
          </button>
          <button
            onClick={onCancel}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-lg text-xs font-bold transition-all"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}