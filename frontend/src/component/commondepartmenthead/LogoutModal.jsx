import React from 'react';
import { Lock } from 'lucide-react';

const LogoutModal = ({ isOpen, onClose, onConfirm }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 text-center animate-in fade-in zoom-in-95 duration-200">
        {/* Lock Circle Icon */}
        <div className="mx-auto w-16 h-16 bg-orange-500 rounded-full flex items-center justify-center text-white shadow-lg mb-4">
          <Lock className="w-8 h-8 stroke-[2.5]" />
        </div>

        {/* Modal Header & Text */}
        <h3 className="text-xl font-bold text-gray-900 mb-1">
          Are you sure you want to logout?
        </h3>
        <p className="text-sm text-gray-500 mb-6">
          You will be logged out from the system.
        </p>

        {/* Action Buttons */}
        <div className="flex items-center justify-center space-x-3">
          <button
            onClick={onConfirm}
            className="flex-1 py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg shadow-md transition-colors"
          >
            Yes, Logout
          </button>
          <button
            onClick={onClose}
            className="flex-1 py-2.5 px-4 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 text-sm font-semibold rounded-lg transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default LogoutModal;