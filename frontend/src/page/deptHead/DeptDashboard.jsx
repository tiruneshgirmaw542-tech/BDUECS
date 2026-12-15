import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock3, FileCheck2, UsersRound, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import API from '../../utils/api.jsx';
import { displayClearanceStatus } from '../../utils/clearanceStatus.js';
import { useApp } from '../../context/AppContext.jsx';

const statusOf = (request) => displayClearanceStatus(request?.status || request?.overallStatus || 'Pending');
const isPending = (request) => ['Pending', 'Pending Dept Head Approval'].includes(statusOf(request));
const isCompleted = (request) => ['Completed', 'Approved'].includes(statusOf(request));

export default function DeptDashboard() {
  const navigate = useNavigate();
  const { translateMenuLabel } = useApp();
  const [requests, setRequests] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([API.get('/dept-head/requests'), API.get('/dept-head/employees')])
      .then(([requestResponse, employeeResponse]) => {
        setRequests(requestResponse.data?.requests || requestResponse.data?.data || []);
        setEmployees(employeeResponse.data?.employees || []);
      })
      .catch((requestError) => setError(requestError.response?.data?.message || 'Unable to load department dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    { label: 'Department Employees', value: employees.length, icon: UsersRound, color: 'bg-blue-600', path: '/dept-head/employees' },
    { label: 'Pending Clearance Requests', value: requests.filter(isPending).length, icon: FileCheck2, color: 'bg-amber-500', path: '/dept-head/requests' },
    { label: 'Completed Clearances', value: requests.filter(isCompleted).length, icon: CheckCircle2, color: 'bg-emerald-600', path: '/dept-head/history' },
    { label: 'Returned Requests', value: requests.filter((request) => statusOf(request) === 'Returned').length, icon: XCircle, color: 'bg-rose-600', path: '/dept-head/history' },
  ];

  return <div className="min-w-0 space-y-5"><header><h1 className="text-2xl font-bold text-slate-900">{translateMenuLabel('My Department')}</h1></header>{error && <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(({ label, value, icon: Icon, color, path }) => <button key={label} type="button" onClick={() => navigate(path)} className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm hover:shadow-md"><span className={`flex h-10 w-10 items-center justify-center rounded-lg ${color} text-white`}><Icon size={20} /></span><p className="mt-3 text-xs font-semibold text-slate-600">{label}</p><p className="mt-1 text-3xl font-bold text-slate-900">{loading ? '-' : value}</p><span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600">{translateMenuLabel('View details')} <ArrowRight size={13} /></span></button>)}</div><section className="rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between border-b p-4"><h2 className="text-sm font-bold text-slate-900">{translateMenuLabel('Recent Clearance Activity')}</h2><button type="button" onClick={() => navigate('/dept-head/requests')} className="text-xs font-semibold text-blue-600">{translateMenuLabel('View all')}</button></div>{loading ? <p className="p-8 text-center text-sm text-slate-500">{translateMenuLabel('Loading activity...')}</p> : requests.slice(0, 8).map((request) => <div key={request._id} className="flex items-center gap-3 border-b px-4 py-3 text-xs last:border-0"><Clock3 size={15} className="text-blue-600" /><span className="flex-1 font-medium">{request.employeeName || request.employeeId?.userId?.name || 'Employee'}</span><span className="text-slate-500">{translateMenuLabel(statusOf(request))}</span></div>)}</section></div>;
}
