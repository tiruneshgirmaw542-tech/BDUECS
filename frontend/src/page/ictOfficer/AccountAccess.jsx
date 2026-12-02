import React, { useState, useEffect } from 'react';
import { Search, ChevronDown, MessageSquare, CheckCircle, AlertCircle } from 'lucide-react';
import API from '../../utils/api';

const AccountAccess = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("All");
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [verifications, setVerifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    checked: 0,
    revoked: 0,
    actionRequired: 0
  });
  
  const [accountItems] = useState([
    {
      id: 1,
      name: 'Institutional Email',
      description: 'Employee institutional email account',
      status: 'Checked',
      actionRequired: 'No Action',
      details: 'Email account notes and will be deactivated after clearance\nEmail Address: abebe.kebede@bdu.edu.et\nAction Taken: Verified - No action required'
    },
    {
      id: 2,
      name: 'Network Account',
      description: 'Network login and resource access',
      status: 'Revoked',
      actionRequired: 'Revoked',
      details: 'Network account disabled and access to network resources revoked.\nUsername: akebede\nAction Taken: Revoked on 29/08/2026 by ICT Officer'
    },
    {
      id: 3,
      name: 'VPN Access',
      description: 'VPN access for remote connection',
      status: 'Revoked',
      actionRequired: 'Revoked',
      details: 'VPN access was active. Access has been revoked.\nAction Taken: Revoked on 29/08/2026 by ICT Officer'
    },
    {
      id: 4,
      name: 'University/System Accounts',
      description: 'Access to university systems and applications',
      status: 'Checked',
      actionRequired: 'No Action',
      details: 'All university system access reviewed and no further action required.\nSystems Checked: ERP, HIS, LMS, e-Office, Library System\nAction Taken: Verified - No action required'
    },
    {
      id: 5,
      name: 'Other ICT Access',
      description: 'Shared folders, remote access, other services',
      status: 'Action Required',
      actionRequired: 'Remove Access',
      details: 'Shared folder and remote access still active.\nItems: Shared Folder (Physical, Remote Desktop Access)\nAction Required: Please remove remaining shared folder and remote access before final approval'
    }
  ]);

  useEffect(() => {
    fetchVerifications();
  }, []);

  const fetchVerifications = async () => {
    try {
      setLoading(true);
      const response = await API.get('/ict/clearance');
      if (response.data?.success) {
        const data = response.data?.data || [];
        setVerifications(data);
        
        // Calculate stats
        const total = data.length;
        const checked = data.filter(v => v.accountStatus === 'Checked').length;
        const revoked = data.filter(v => v.accountStatus === 'Revoked').length;
        const actionRequired = data.filter(v => v.accountStatus === 'Action Required').length;
        
        setStats({ total, checked, revoked, actionRequired });
      }
    } catch (error) {
      console.error('Error fetching verifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch(status?.toLowerCase()) {
      case 'checked':
        return { bg: 'bg-emerald-50', text: 'text-emerald-700', badge: 'bg-emerald-100', icon: CheckCircle };
      case 'revoked':
        return { bg: 'bg-blue-50', text: 'text-blue-700', badge: 'bg-blue-100', icon: CheckCircle };
      case 'action required':
        return { bg: 'bg-amber-50', text: 'text-amber-700', badge: 'bg-amber-100', icon: AlertCircle };
      default:
        return { bg: 'bg-slate-50', text: 'text-slate-700', badge: 'bg-slate-100', icon: AlertCircle };
    }
  };

  const getActionColor = (action) => {
    switch(action?.toLowerCase()) {
      case 'no action':
        return 'text-emerald-700 bg-emerald-50';
      case 'revoked':
        return 'text-blue-700 bg-blue-50';
      case 'remove access':
        return 'text-amber-700 bg-amber-50';
      default:
        return 'text-slate-700 bg-slate-50';
    }
  };

  const filteredData = verifications.filter(item => {
    const matchesSearch = item.employeeId?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         item.employeeName?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const StatCard = ({ count, label, color, icon: Icon }) => (
    <div className={`${color.bg} border border-${color.text.split('-')[1]}-200 rounded-lg p-4`}>
      <div className="flex items-start gap-3">
        <Icon className={`${color.text} flex-shrink-0`} size={24} />
        <div>
          <div className={`text-2xl font-bold ${color.text}`}>{count}</div>
          <div className={`text-sm ${color.text} opacity-75`}>{label}</div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="p-6 bg-white min-h-screen space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-slate-900">Account Access Verification</h1>
      
      </div>

     

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Panel */}
        <div className="lg:col-span-2 space-y-4">
          {/* Search */}
          <div className="flex items-center bg-white border border-slate-200 px-3 py-2 rounded-lg shadow-sm max-w-sm">
            <Search size={18} className="text-slate-400 mr-2" />
            <input 
              type="text" 
              placeholder="Search by Employee ID, Name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-transparent text-sm outline-none w-full text-slate-900 placeholder-slate-400" 
            />
          </div>

          {/* Employee List */}
          <div className="border border-slate-200 rounded-lg overflow-hidden shadow-sm">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 text-left text-slate-700 font-semibold">#</th>
                  <th className="px-4 py-3 text-left text-slate-700 font-semibold">Employee ID</th>
                  <th className="px-4 py-3 text-left text-slate-700 font-semibold">Name</th>
                  <th className="px-4 py-3 text-left text-slate-700 font-semibold">Department</th>
                  <th className="px-4 py-3 text-left text-slate-700 font-semibold">Request Date</th>
                  <th className="px-4 py-3 text-left text-slate-700 font-semibold">Status</th>
                  <th className="px-4 py-3 text-left text-slate-700 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredData.length > 0 ? (
                  filteredData.map((row, index) => {
                    const colors = getStatusColor(row.accountStatus);
                    return (
                      <tr key={row._id || index} className="hover:bg-slate-50 transition">
                        <td className="px-4 py-3 text-slate-600">{index + 1}</td>
                        <td className="px-4 py-3 font-medium text-slate-900">{row.employeeId || 'N/A'}</td>
                        <td className="px-4 py-3 text-slate-900">{row.employeeName || 'N/A'}</td>
                        <td className="px-4 py-3 text-slate-600">{row.department || 'N/A'}</td>
                        <td className="px-4 py-3 text-slate-600">{row.requestDate ? new Date(row.requestDate).toLocaleDateString() : 'N/A'}</td>
                        <td className="px-4 py-3">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${colors.badge} ${colors.text}`}>
                            {row.accountStatus || 'Pending'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => setSelectedEmployee(row)}
                            className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium transition"
                          >
                            Verify
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="7" className="px-4 py-8 text-center text-slate-500">
                      {loading ? 'Loading...' : 'No verifications found'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Panel - Employee Details */}
        {selectedEmployee ? (
          <div className="border border-slate-200 rounded-lg shadow-lg p-5 bg-white h-fit sticky top-6 space-y-4">
            {/* Back Button */}
            <button
              onClick={() => setSelectedEmployee(null)}
              className="text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center gap-1 mb-2"
            >
              ← Back to List
            </button>

            {/* Employee Info Card */}
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <div className="w-14 h-14 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                  {selectedEmployee.employeeName?.charAt(0) || 'A'}
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-slate-900">{selectedEmployee.employeeName}</div>
                  <div className="text-sm text-slate-600">({selectedEmployee.employeeId})</div>
                  <div className="text-sm text-slate-600">{selectedEmployee.department}</div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-3 mt-4 text-xs">
                <div>
                  <div className="text-slate-600 font-medium">Request Date</div>
                  <div className="text-slate-900 font-semibold">29/08/2026</div>
                </div>
                <div>
                  <div className="text-slate-600 font-medium">ICT Clearance Status</div>
                  <div className="text-blue-600 font-semibold">In Progress</div>
                </div>
                <div>
                  <div className="text-slate-600 font-medium">Employment Type</div>
                  <div className="text-slate-900 font-semibold">Permanent</div>
                </div>
                <div>
                  <div className="text-slate-600 font-medium">Hardware Status</div>
                  <div className="text-emerald-600 font-semibold">Cleared</div>
                </div>
              </div>
            </div>

            {/* Account Access Items */}
            <div className="border-t border-slate-200 pt-4">
              <div className="font-semibold text-slate-900 mb-3">Account Access Items</div>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {accountItems.map(item => {
                  const colors = getStatusColor(item.status);
                  return (
                    <div key={item.id} className={`${colors.bg} border border-slate-200 rounded p-3`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <div className="font-medium text-slate-900 text-sm">{item.name}</div>
                          <div className="text-xs text-slate-600">{item.description}</div>
                        </div>
                        <span className={`px-2 py-1 rounded text-xs font-semibold whitespace-nowrap ${colors.badge} ${colors.text}`}>
                          {item.status}
                        </span>
                      </div>
                      <div className={`mt-2 text-xs ${getActionColor(item.actionRequired)} px-2 py-1 rounded font-semibold`}>
                        {item.actionRequired}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Summary Stats */}
            <div className="border-t border-slate-200 pt-4">
              <div className="font-semibold text-slate-900 mb-3">Account Access Summary</div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="bg-emerald-50 border border-emerald-200 rounded p-2">
                  <div className="text-emerald-700 font-semibold">2</div>
                  <div className="text-xs text-emerald-600">Checked (No Action)</div>
                </div>
                <div className="bg-blue-50 border border-blue-200 rounded p-2">
                  <div className="text-blue-700 font-semibold">2</div>
                  <div className="text-xs text-blue-600">Revoked</div>
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded p-2">
                  <div className="text-amber-700 font-semibold">1</div>
                  <div className="text-xs text-amber-600">Action Required</div>
                </div>
              </div>
            </div>

            {/* Final Verification */}
            <div className="border-t border-slate-200 pt-4 bg-amber-50 border border-amber-200 rounded-lg p-4">
              <div className="font-semibold text-slate-900 mb-2">Final Verification</div>
              <div className="mb-3">
                <div className="text-sm font-medium text-slate-900 mb-1">Overall Account Access Status *</div>
                <select className="w-full px-3 py-2 border border-amber-300 bg-white rounded text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500">
                  <option>Action Required</option>
                  <option>Checked</option>
                  <option>Revoked</option>
                </select>
              </div>
              <div className="mb-3">
                <div className="text-sm font-medium text-slate-900 mb-1">Remarks for Action Required *</div>
                <textarea 
                  className="w-full px-3 py-2 border border-amber-300 bg-white rounded text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  rows="3"
                  placeholder="Please remove remaining shared folder and remote access before final approval."
                />
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <div className="text-slate-600 font-medium mb-1">Verified By *</div>
                  <div className="text-slate-900 font-semibold">Abebe Tesfaye (ICT Officer)</div>
                </div>
                <div>
                  <div className="text-slate-600 font-medium mb-1">Verification Date *</div>
                  <input type="date" className="w-full px-2 py-1 border border-amber-300 rounded text-sm" defaultValue="2026-08-29" />
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2 pt-4 border-t border-slate-200">
              <button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded transition">
                Save Verification
              </button>
              <button className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2 px-4 rounded transition">
                Submit for Clearance
              </button>
            </div>
          </div>
        ) : (
          <div className="border border-dashed border-slate-300 rounded-lg p-8 bg-slate-50 flex items-center justify-center">
            <div className="text-center text-slate-600">
              <MessageSquare size={32} className="mx-auto mb-2 opacity-50" />
              <p className="text-sm">Select an employee to view account access details</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AccountAccess;