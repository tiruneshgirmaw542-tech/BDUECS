import React, { useEffect, useState } from 'react';
import { 
  CheckCircle2, 
  Clock, 
  Info, 
  Check, 
  X, 
  Activity,
  FileText,
  MessageSquare,
  Monitor, 
  DollarSign, 
  BookOpen, 
  Home,
  GraduationCap,
  Loader2,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import API from '../../utils/api.jsx';
import { formatDate } from '../../utils/HRHelper';

export default function ClearanceVerification({ employeeData }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [clearanceId, setClearanceId] = useState(employeeData?._id || '');
  // Employee details (Uses passed data or empty state if none selected)
  const [employee, setEmployee] = useState(employeeData || {
    name: 'No Employee Selected',
    role: '-',
    department: '-',
    employeeId: '-',
    requestDate: '-',
    status: 'Pending',
    overallProgress: 0, 
  });

  // Step 1: Department Verifications (Initialized as empty/pending)
  const [departments, setDepartments] = useState([
    {
      id: 1,
      name: 'ICT Department',
      status: 'Pending',
      remark: 'Awaiting verification',
      verifiedBy: '-',
      date: '-',
      icon: <Monitor className="w-5 h-5 text-indigo-600" />,
      bgColor: 'bg-indigo-50'
    },
    {
      id: 2,
      name: 'Finance Department',
      status: 'Pending',
      remark: 'Awaiting verification',
      verifiedBy: '-',
      date: '-',
      icon: <DollarSign className="w-5 h-5 text-emerald-600" />,
      bgColor: 'bg-emerald-50'
    },
    {
      id: 3,
      name: 'Library Department',
      status: 'Pending',
      remark: 'Awaiting verification',
      verifiedBy: '-',
      date: '-',
      icon: <BookOpen className="w-5 h-5 text-amber-600" />,
      bgColor: 'bg-amber-50'
    },
    {
      id: 4,
      name: 'Property Department',
      status: 'Pending',
      remark: 'Awaiting verification',
      verifiedBy: '-',
      date: '-',
      icon: <Home className="w-5 h-5 text-rose-600" />,
      bgColor: 'bg-rose-50'
    },
    {
      id: 5,
      name: 'Sport Department',
      status: 'Pending',
      remark: 'Awaiting verification',
      verifiedBy: '-',
      date: '-',
      icon: <Activity className="w-5 h-5 text-orange-600" />,
      bgColor: 'bg-orange-50'
    },
  ]);

  const [remarks, setRemarks] = useState('');
  const [actionStatus, setActionStatus] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [academicRequired, setAcademicRequired] = useState(false);

  useEffect(() => {
    const loadClearance = async () => {
      try {
        setLoading(true); setError('');
        const requestId = searchParams.get('request') || employeeData?._id;
          const response = requestId
            ? await API.get(`/clearance/${requestId}`)
            : await API.get('/hr/clearances?status=All');
          const loaded = requestId
            ? response.data?.clearance || response.data?.data
            : response.data?.clearances?.[0];
        if (!loaded) throw new Error('No forwarded clearance is available. The employee request must be approved by the Department Head before HR can verify it.');
        const employeeRecord = loaded.employeeId || {};
        const account = employeeRecord.userId || {};
        setClearanceId(loaded._id);
        setEmployee({
          name: account.name || loaded.employeeName || 'Unknown Employee',
          role: employeeRecord.designation || 'Employee',
          department: loaded.departmentId?.dep_name || employeeRecord.department?.dep_name || 'Not assigned',
          employeeId: employeeRecord.employeeId || loaded.employeeCode || 'Not available',
          requestDate: formatDate(loaded.requestDate || loaded.createdAt),
          status: loaded.approvals?.hr?.status || loaded.status || 'Pending',
          overallProgress: loaded.overallProgress ?? Math.round((['deptHead', 'ict', 'finance', 'library', 'property', 'sport', 'academic'].filter((key) => ['Approved', 'Cleared', 'Completed'].includes(loaded.approvals?.[key]?.status)).length / 7) * 100),
        });
        const approvalData = [
          ['deptHead', 'Department Head', CheckCircle2, 'text-teal-600', 'bg-teal-50', true],
          ['ict', 'ICT Department', Monitor, 'text-indigo-600', 'bg-indigo-50', true],
          ['finance', 'Finance Department', DollarSign, 'text-emerald-600', 'bg-emerald-50', true],
          ['library', 'Library Department', BookOpen, 'text-amber-600', 'bg-amber-50', true],
          ['property', 'Property Department', Home, 'text-rose-600', 'bg-rose-50', true],
          ['sport', 'Sport Department', Activity, 'text-orange-600', 'bg-orange-50', true],
          ['academic', 'Academic Department', GraduationCap, 'text-violet-600', 'bg-violet-50', true],
        ];
        setAcademicRequired(true);
        setDepartments(approvalData.map(([key, name, Icon, iconColor, bgColor, required], index) => {
          const approval = loaded.approvals?.[key] || {};
          const cleared = ['Approved', 'Cleared'].includes(approval.status);
          return { id: index + 1, key, required, name, status: cleared ? 'Cleared' : approval.status === 'Rejected' ? 'Returned' : approval.status || 'Pending', remark: approval.reason || (cleared ? 'Verification completed' : 'Awaiting verification'), verifiedBy: approval.approvedBy?.name || '-', date: approval.approvedAt ? formatDate(approval.approvedAt) : '-', icon: <Icon className={`w-5 h-5 ${iconColor}`} />, bgColor };
        }));
        setRemarks(loaded.approvals?.hr?.reason || loaded.remarks || '');
        setActionStatus(loaded.approvals?.hr?.status === 'Approved' ? 'Approved' : loaded.approvals?.hr?.status === 'Rejected' ? 'Returned' : null);
      } catch (requestError) { setError(requestError.response?.data?.message || requestError.response?.data?.error || requestError.message || 'Unable to load clearance request.'); }
      finally { setLoading(false); }
    };
    loadClearance();
  }, [employeeData, navigate, searchParams]);

  // Check if all departments are cleared
  const requiredDepartments = departments.filter((department) => department.required || (department.key === 'academic' && academicRequired));
  const clearedCount = departments.filter((department) => department.status === 'Cleared').length;
  const pendingCount = departments.filter((department) => department.status === 'Pending').length;
  const rejectedCount = departments.filter((department) => department.status === 'Returned').length;
  const allCleared = requiredDepartments.length > 0 && requiredDepartments.every((department) => department.status === 'Cleared');

  const handleApprove = async () => {
    if (!allCleared) {
      alert('All departments must be cleared before final approval.');
      return;
    }
    try { setActionLoading(true); setError(''); await API.post('/hr/decision', { clearanceId, decision: 'Approve', comments: remarks }); setActionStatus('Approved'); setEmployee((current) => ({ ...current, status: 'Approved' })); } catch (requestError) { setError(requestError.response?.data?.error || requestError.response?.data?.message || 'Unable to approve clearance.'); } finally { setActionLoading(false); }
  };

  const handleReject = async () => {
    if (!remarks.trim()) {
      alert('Please enter remarks before returning this clearance.');
      return;
    }
    try { setActionLoading(true); setError(''); await API.post('/hr/decision', { clearanceId, decision: 'Reject', comments: remarks }); setActionStatus('Returned'); setEmployee((current) => ({ ...current, status: 'Returned' })); } catch (requestError) { setError(requestError.response?.data?.error || requestError.response?.data?.message || 'Unable to return clearance.'); } finally { setActionLoading(false); }
  };

  const actionStatusLabel = actionStatus === 'Approved' ? 'HR Approved' : actionStatus === 'Returned' ? 'Returned' : employee.status;

  const activityItems = [
    ...(actionStatus ? [{
      id: 'decision',
      title: actionStatus === 'Approved' ? 'HR approved clearance' : 'HR returned clearance',
      detail: remarks.trim() || `Clearance ${actionStatus === 'Approved' ? 'approved' : 'returned'} by HR officer.`,
      date: 'Just now',
      icon: actionStatus === 'Approved' ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />,
      color: actionStatus === 'Approved' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700',
    }] : []),
    ...(employee.requestDate && employee.requestDate !== '-' ? [{
      id: 'request',
      title: 'Clearance request submitted',
      detail: 'The request was received and is awaiting department verification.',
      date: employee.requestDate,
      icon: <FileText className="h-4 w-4" />,
      color: 'bg-blue-100 text-blue-700',
    }] : []),
    ...departments.map((department) => ({
      id: `department-${department.id}`,
      title: `${department.name} verification`,
      detail: department.status === 'Cleared' ? department.remark : 'Awaiting verification',
      date: department.date,
      icon: department.status === 'Cleared' ? <Check className="h-4 w-4" /> : <Clock className="h-4 w-4" />,
      color: department.status === 'Cleared' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700',
    })),
  ];

  if (loading) return <div className="p-6 bg-slate-50 min-h-screen space-y-6"><div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-700">Loading clearance request...</div></div>;
  if (error && !clearanceId) return <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6"><div className="w-full max-w-lg rounded-xl border border-rose-200 bg-white p-6 text-center shadow-sm"><p className="text-sm text-rose-700">{error}</p><button type="button" onClick={() => navigate('/hr-dashboard/requests')} className="mt-4 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white">Open HR Requests</button></div></div>;

  return (
    <div className="p-6 bg-slate-50 min-h-screen space-y-6">
      {loading && <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-700">Loading clearance request...</div>}
      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}
      
      {/* Employee Summary Card */}
      <div className="bg-white rounded-lg p-5 border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="w-14 h-14 rounded-full bg-slate-200 flex items-center justify-center text-slate-500 font-bold text-lg border-2 border-slate-200">
            {employee.name !== 'No Employee Selected' ? employee.name.charAt(0) : '?'}
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {employee.name} <span className="text-xs font-normal text-slate-500">({employee.employeeId})</span>
            </h2>
            <p className="text-xs text-slate-600">{employee.department} • {employee.role}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 text-sm border-t md:border-t-0 pt-3 md:pt-0 border-slate-100 w-full md:w-auto">
          <div>
            <p className="text-xs text-slate-400">Employee ID</p>
            <p className="font-semibold text-slate-800">{employee.employeeId}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Request Date</p>
            <p className="font-semibold text-slate-800">{employee.requestDate}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Current Status</p>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
              {actionStatusLabel}
            </span>
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-400">Overall Progress</span>
              <span className="font-semibold text-slate-700">{employee.overallProgress}%</span>
            </div>
            <div className="w-32 bg-slate-200 h-2 rounded-full overflow-hidden">
              <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${employee.overallProgress}%` }}></div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid Content: Step 1 & Step 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* STEP 1: Department Verification */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <h3 className="font-bold text-slate-800 text-sm">Step 1 — Department Verification</h3>
          </div>

          <div className="space-y-4 relative">
            {departments.map((dept) => (
              <div key={dept.id} className="flex items-start gap-3 p-3 rounded-lg border border-slate-100 bg-slate-50/50">
                <div className={`p-2.5 rounded-full ${dept.bgColor} mt-0.5`}>
                  {dept.icon}
                </div>
                <div className="flex-1 text-xs space-y-1">
                  <div className="flex justify-between items-center">
                    <h4 className="font-bold text-slate-900 text-sm">{dept.name}</h4>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-medium ${
                      dept.status === 'Cleared' 
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}>
                      {dept.status === 'Cleared' ? <Check className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                      {dept.status}
                    </span>
                  </div>
                  <p className="text-slate-600"><strong className="text-slate-700">Remark:</strong> {dept.remark}</p>
                  <p className="text-slate-500"><strong className="text-slate-700">Verified By:</strong> {dept.verifiedBy} &nbsp;|&nbsp; <strong className="text-slate-700">Date:</strong> {dept.date}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Warning Footer inside Step 1 */}
          <div className="p-3 bg-blue-50 border border-blue-100 rounded-md flex items-start gap-2 text-xs text-blue-800">
            <Info className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
            <p>HR Final Decision will be available once all departments are cleared.</p>
          </div>
        </div>

        {/* STEP 2: HR Final Decision */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-5 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Clock className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-slate-800 text-sm">Step 2 — HR Final Decision</h3>
          </div>

          <p className="text-xs text-slate-500 font-medium">HR Final Review (Available when all departments are cleared)</p>

          {/* Clearance Summary Stats */}
          <div>
            <p className="text-xs font-semibold text-slate-700 mb-2">Clearance Summary</p>
            <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                <p className="text-[11px] text-slate-500">Total Departments</p>
                <p className="text-base font-bold text-slate-800">{departments.length}</p>
              </div>
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md">
                <p className="text-[11px] text-emerald-600">Cleared</p>
                <p className="text-base font-bold text-emerald-700">{clearedCount}</p>
              </div>
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-md">
                <p className="text-[11px] text-amber-600">Pending</p>
                <p className="text-base font-bold text-amber-700">{pendingCount}</p>
              </div>
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-md">
                <p className="text-[11px] text-rose-600">Returned</p>
                <p className="text-base font-bold text-rose-700">{rejectedCount}</p>
              </div>
            </div>
          </div>

          {/* Remarks Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Remarks (Optional)</label>
            <textarea
              rows="3"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              maxLength={500}
              placeholder="Enter remarks here..."
              className="w-full p-2.5 border border-slate-200 rounded-md text-xs focus:ring-teal-500 focus:border-teal-500"
            ></textarea>
            <div className="text-right text-[10px] text-slate-400 mt-0.5">{remarks.length}/500</div>
          </div>

          {/* Verification History Table */}
          <div>
            <p className="text-xs font-semibold text-slate-700 mb-2">Verification History</p>
            <div className="border border-slate-200 rounded-md overflow-hidden text-xs">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-100 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="p-2 font-medium">Department</th>
                    <th className="p-2 font-medium">Status</th>
                    <th className="p-2 font-medium">Verified By</th>
                    <th className="p-2 font-medium">Date</th>
                    <th className="p-2 font-medium">Remark</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {departments.map((d) => (
                    <tr key={d.id} className="hover:bg-slate-50">
                      <td className="p-2 font-medium">{d.name.replace(' Department', '')}</td>
                      <td className="p-2">
                        <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium ${d.status === 'Cleared' ? 'bg-emerald-50 text-emerald-700' : d.status === 'Returned' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>
                          {d.status === 'Cleared' ? <Check className="h-3 w-3" /> : <Clock className="h-3 w-3" />}{d.status}
                        </span>
                      </td>
                      <td className="p-2">{d.verifiedBy}</td>
                      <td className="p-2">{d.date}</td>
                      <td className="p-2 text-slate-500">{d.remark}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Info Notice */}
          <div className="p-3 bg-blue-50 border border-blue-100 rounded-md flex items-start gap-2 text-xs text-blue-800">
            <Info className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
            <p>Once all departments are cleared, you can approve or return the clearance.</p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              onClick={handleApprove}
              disabled={!allCleared || actionLoading || loading || Boolean(actionStatus)}
              className={`flex items-center gap-1.5 px-5 py-2 rounded-md text-xs font-semibold text-white transition ${
                allCleared ? 'bg-emerald-600 hover:bg-emerald-700 shadow-sm' : 'bg-emerald-300 cursor-not-allowed'
              }`}
            >
              {actionLoading && !actionStatus ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Approve Clearance
            </button>
            <button
              onClick={handleReject}
              disabled={actionLoading || loading || Boolean(actionStatus)}
              className="flex items-center gap-1.5 px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-md text-xs font-semibold transition shadow-sm"
            >
              {actionLoading && actionStatus !== 'Approved' ? <Loader2 size={16} className="animate-spin" /> : <X size={16} />} Return
            </button>
          </div>
        </div>

      </div>

      {/* Activity Timeline */}
      <section className="bg-white rounded-lg border border-slate-200 shadow-sm p-5">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <Activity className="w-5 h-5 text-blue-600" />
          <div>
            <h3 className="font-bold text-slate-800 text-sm">Activity</h3>
            <p className="mt-0.5 text-[11px] text-slate-500">Recent actions and verification updates for this clearance.</p>
          </div>
        </div>
        <div className="relative mt-5 space-y-4 pl-1">
          <div className="absolute bottom-4 left-[17px] top-4 w-px bg-slate-200" />
          {activityItems.map((item) => (
            <div key={item.id} className="relative flex items-start gap-3">
              <div className={`z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-4 ring-white ${item.color}`}>
                {item.icon}
              </div>
              <div className="min-w-0 flex-1 rounded-md border border-slate-100 bg-slate-50/70 px-3 py-2">
                <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
                  <p className="text-xs font-semibold text-slate-800">{item.title}</p>
                  <time className="text-[10px] text-slate-400">{item.date}</time>
                </div>
                <p className="mt-1 flex items-start gap-1 text-[11px] text-slate-500"><MessageSquare className="mt-0.5 h-3 w-3 shrink-0" />{item.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Important Note Footer */}
      <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
        <Info className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="text-xs text-amber-900 space-y-0.5">
          <p className="font-semibold">Important Note</p>
          <p>After HR Final Approval, the status will be marked as COMPLETED and the certificate will be generated by Admin.</p>
        </div>
      </div>

    </div>
  );
}