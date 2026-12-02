import React, { useEffect, useState } from 'react';
import { ArrowLeft, UserRound } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import API from '../../utils/api';

const DeptEmployeeDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadEmployee = async () => {
      try {
        const response = await API.get(`/employee/${id}`);
        if (!response.data?.success || !response.data.employee) {
          throw new Error('Employee record not found.');
        }
        setEmployee(response.data.employee);
      } catch (requestError) {
        setError(requestError.response?.data?.error || requestError.response?.data?.message || requestError.message || 'Unable to load employee details.');
      } finally {
        setLoading(false);
      }
    };

    loadEmployee();
  }, [id]);

  const user = employee?.userId || {};
  const department = typeof employee?.department === 'object' ? employee.department?.dep_name : employee?.department;
  const profileImage = user.profileImage;
  const profileImageUrl = profileImage && (profileImage.startsWith('http') || profileImage.startsWith('data:'))
    ? profileImage
    : profileImage ? `/${profileImage.replace(/^\/+/, '').startsWith('uploads/') ? profileImage.replace(/^\/+/, '') : `uploads/${profileImage.replace(/^\/+/, '')}`}` : '';
  const details = [
    ['Employee ID', employee?.employeeId],
    ['Email', user.email],
    ['Phone Number', employee?.phone],
    ['Department', department],
    ['Designation', employee?.designation],
    ['Gender', employee?.gender],
    ['Marital Status', employee?.maritalStatus],
    ['Date of Birth', employee?.dob ? new Date(employee.dob).toLocaleDateString() : 'N/A'],
    ['Salary', employee?.salary !== undefined ? `${Number(employee.salary).toLocaleString()} ETB` : 'N/A'],
  ];

  if (loading) return <div className="p-8 text-center text-slate-600">Loading employee details...</div>;

  if (error || !employee) {
    return <div className="mx-auto mt-8 max-w-3xl rounded-xl border border-rose-200 bg-white p-8 text-center shadow-sm"><p className="text-rose-600">{error || 'Employee record not found.'}</p><button onClick={() => navigate('/dept-head/employees')} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"><ArrowLeft size={16} /> Back to Employees</button></div>;
  }

  return <div className="mx-auto max-w-4xl space-y-5 p-6"><button onClick={() => navigate('/dept-head/employees')} className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:text-teal-900"><ArrowLeft size={16} /> Back to Employees</button><section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex flex-col items-center gap-5 border-b border-slate-100 pb-6 sm:flex-row"><div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-4 border-teal-100 bg-teal-50 text-4xl font-bold text-teal-700">{profileImageUrl ? <img src={profileImageUrl} alt={`${user.name || 'Employee'} profile`} className="h-full w-full object-cover" onError={(event) => { event.currentTarget.style.display = 'none'; event.currentTarget.nextElementSibling.style.display = 'flex'; }} /> : null}<span className={`${profileImageUrl ? 'hidden' : 'flex'} h-full w-full items-center justify-center`}>{user.name?.charAt(0)?.toUpperCase() || <UserRound size={42} />}</span></div><div><h1 className="text-2xl font-bold text-slate-900">{user.name || 'Employee'}</h1><p className="mt-1 text-sm text-slate-500">{employee.designation || 'Designation not assigned'}</p><p className="mt-1 text-sm text-slate-500">{department || 'Department not assigned'}</p></div></div><div className="mt-6 grid gap-x-8 gap-y-1 sm:grid-cols-2">{details.map(([label, value]) => <div key={label} className="border-b border-slate-100 py-3"><p className="text-xs font-bold uppercase tracking-wide text-slate-400">{label}</p><p className="mt-1 text-sm font-semibold text-slate-700">{value || 'N/A'}</p></div>)}</div></section></div>;
};

export default DeptEmployeeDetails;
