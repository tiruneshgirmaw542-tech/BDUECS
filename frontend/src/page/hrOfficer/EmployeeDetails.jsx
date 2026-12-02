import React, { useState } from 'react';

export default function EmployeeDetails() {
  const [activeTab, setActiveTab] = useState('personal');

  return (
    <div className="p-6 bg-slate-50 min-h-screen space-y-6">
      <h1 className="text-2xl font-bold text-slate-800"> Employee Details</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col items-center text-center">
          <div className="w-28 h-28 bg-slate-200 rounded-full flex items-center justify-center text-slate-400 font-bold text-xl mb-4">
            AVATAR
          </div>
          <h2 className="text-lg font-bold text-slate-800">BDU-1001</h2>
          <p className="text-sm text-slate-500">System Staff Profile</p>
          <p className="text-xs text-teal-700 font-semibold mt-1">IT Department</p>
          <span className="mt-4 px-3 py-1 bg-emerald-100 text-emerald-800 text-xs rounded-full font-medium">
            Active Employee
          </span>
        </div>

        {/* Info Tabs & Details */}
        <div className="md:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="flex border-b border-slate-200 space-x-6 mb-6">
            <button
              onClick={() => setActiveTab('personal')}
              className={`pb-2 text-sm font-semibold ${activeTab === 'personal' ? 'border-b-2 border-teal-700 text-teal-800' : 'text-slate-500'}`}
            >
              Personal Information
            </button>
            <button
              onClick={() => setActiveTab('employment')}
              className={`pb-2 text-sm font-semibold ${activeTab === 'employment' ? 'border-b-2 border-teal-700 text-teal-800' : 'text-slate-500'}`}
            >
              Employment Information
            </button>
            <button
              onClick={() => setActiveTab('contact')}
              className={`pb-2 text-sm font-semibold ${activeTab === 'contact' ? 'border-b-2 border-teal-700 text-teal-800' : 'text-slate-500'}`}
            >
              Contact Information
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm text-slate-700">
            <div>
              <p className="text-xs text-slate-400">Employee ID</p>
              <p className="font-semibold">BDU-1001</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Department</p>
              <p className="font-semibold">Information Technology</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Position</p>
              <p className="font-semibold">Technical Officer</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Email Domain</p>
              <p className="font-semibold">staff.member@bdu.edu.et</p>
            </div>
          </div>

          <div className="mt-8 flex justify-end">
            <button className="bg-teal-800 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-teal-900">
              Edit Information
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}