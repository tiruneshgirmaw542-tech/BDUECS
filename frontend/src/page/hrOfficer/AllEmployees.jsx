import React, { useState, useEffect } from 'react';
import { AlertCircle, Camera, CheckCircle2, Edit3, Eye, Loader2, RefreshCw, X } from 'lucide-react';
import API from '../../utils/api.jsx';
import { getStatusBadgeClass } from '../../utils/HRHelper';

const formatEmployeeDate = (value) => {
  if (!value) return 'Not provided';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Not provided' : date.toLocaleDateString();
};

const getEmployeePhotoUrl = (value) => {
  if (!value) return null;
  if (value.startsWith('data:')) return value;

  try {
    const photoUrl = new URL(value, window.location.origin);
    if (photoUrl.origin !== window.location.origin) return value;
    const photoPath = photoUrl.pathname.startsWith('/uploads/')
      ? photoUrl.pathname
      : `/uploads/${photoUrl.pathname.split('/').filter(Boolean).pop() || ''}`;
    return `${photoPath}${photoUrl.search}${photoUrl.hash}`;
  } catch {
    return null;
  }
};

export default function AllEmployees() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', designation: '', salary: '' });
  const [saving, setSaving] = useState(false);
  const [photoSaving, setPhotoSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [error, setError] = useState('');

  const loadEmployees = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await API.get('/employee');
      setEmployees(response.data?.data || response.data?.employees || []);
    } catch (err) {
      console.error('Error fetching employees:', err);
      setError(err.response?.data?.error || err.response?.data?.message || 'Failed to load employee records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadEmployees(); }, []);

  const uploadEmployeePhoto = async (event) => {
    const file = event.target.files?.[0];
    if (!file || !selectedEmployee) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setError('Choose a JPG, PNG, or WEBP photo smaller than 2MB.');
      event.target.value = '';
      return;
    }

    try {
      setPhotoSaving(true);
      setError('');
      const formData = new FormData();
      formData.append('profilePhoto', file);
      const response = await API.put(`/hr/employees/${selectedEmployee._id}/profile-photo`, formData);
      const updatedUser = response.data?.user;
      if (!updatedUser) throw new Error('The server did not return the updated employee profile.');

      const updatedEmployee = { ...selectedEmployee, userId: { ...selectedEmployee.userId, ...updatedUser } };
      setSelectedEmployee(updatedEmployee);
      setEmployees((current) => current.map((employee) => employee._id === selectedEmployee._id
        ? { ...employee, userId: { ...employee.userId, ...updatedUser } }
        : employee));
      setSuccess('Employee profile photo updated successfully.');
    } catch (uploadError) {
      setError(uploadError.response?.data?.error || uploadError.message || 'Unable to update employee profile photo.');
    } finally {
      setPhotoSaving(false);
      event.target.value = '';
    }
  };

  // በሰራተኛ መለያ ኮድ (Employee ID) ማጣሪያ (Search)
  const filteredEmployees = employees.filter((item) =>
    `${item.employeeCode || item.employeeId || ''} ${item.userId?.name || ''} ${item.department?.dep_name || item.department?.name || ''}`.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const openEdit = (employee) => {
    setSelectedEmployee(null);
    setEditingEmployee(employee);
    setEditForm({
      name: employee.userId?.name || '',
      designation: employee.designation || employee.position || '',
      salary: employee.salary || '',
    });
    setError('');
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      setError('');
      const response = await API.put(`/employee/${editingEmployee._id}`, editForm);
      const updatedEmployee = response.data?.employee;
      setEmployees((current) => current.map((employee) => employee._id === editingEmployee._id
        ? { ...employee, ...updatedEmployee, userId: { ...employee.userId, name: editForm.name } }
        : employee));
      setEditingEmployee(null);
      setSuccess('Employee information updated successfully.');
    } catch (updateError) {
      setError(updateError.response?.data?.error || 'Unable to update employee information.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-full space-y-6 bg-slate-100 p-4 text-slate-900 sm:p-6 lg:p-8">
      {/* ራስጌ (Header) */}
      <div className="flex justify-between items-center">
        <div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-700">HR directory</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Employees - All Employees</h1></div>
        <button type="button" onClick={loadEmployees} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:border-teal-500 disabled:opacity-60"><RefreshCw size={16} className={loading ? 'animate-spin' : ''} />Refresh</button>
        
      </div>

      {error && <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"><AlertCircle size={17} />{error}</div>}
      {success && <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"><CheckCircle2 size={17} />{success}</div>}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        {/* የሰርች ማጣሪያ (Search Bar) */}
        <input
          type="text"
          placeholder="Search Employee ID or Department..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 outline-none focus:border-teal-500 md:w-1/3"
        />

        {/* የጠረጴዛ መዋቅር (Table Section) */}
        {loading ? (
          <p className="py-6 text-center text-sm text-slate-500">Loading employees...</p>
        ) : error ? (
          <p className="py-6 text-center text-sm text-rose-600">{error}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-100 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="p-3">No</th>
                  <th className="p-3">Employee ID</th>
                  <th className="p-3">Department</th>
                  <th className="p-3">Position</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEmployees.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="p-6 text-center text-slate-500">
                      No employees found.
                    </td>
                  </tr>
                ) : (
                  filteredEmployees.slice(0, rowsPerPage).map((item, index) => (
                    <tr key={item._id || index} className="transition hover:bg-teal-50/40">
                      <td className="p-3 text-slate-400">{index + 1}</td>
                      <td className="p-3 font-semibold text-slate-800">{item.employeeCode || item.employeeId || 'N/A'}<span className="mt-1 block text-xs font-normal text-slate-400">{item.userId?.name || ''}</span></td>
                      <td className="p-3 text-slate-600">{item.department?.dep_name || item.department?.name || 'N/A'}</td>
                      <td className="p-3 text-slate-600">{item.position || item.designation || 'N/A'}</td>
                      <td className="p-3">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${getStatusBadgeClass(item.status || 'Active')}`}>
                          {item.status || 'Active'}
                        </span>
                      </td>
                      <td className="p-3 text-center space-x-3">
                        <button type="button" onClick={() => setSelectedEmployee(item)} className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline">
                          <Eye size={14} />View detail
                        </button>
                        <button type="button" onClick={() => openEdit(item)} className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline">
                          <Edit3 size={14} />Edit
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            {/* Pagination / የታችኛው መቆጣጠሪያ */}
            <div className="flex justify-between items-center pt-4 mt-4 border-t border-slate-800 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <span>Rows per page:</span>
                <select 
                  value={rowsPerPage} 
                  onChange={(e) => setRowsPerPage(Number(e.target.value))}
                  className="rounded border border-slate-200 bg-white px-2 py-1 text-slate-700 outline-none"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                </select>
              </div>
              <span>1-{Math.min(rowsPerPage, filteredEmployees.length)} of {filteredEmployees.length}</span>
            </div>
          </div>
        )}
      </div>

      {/* የሰራተኛ ዝርዝር መረጃ ማሳያ (Employee Profile Modal) */}
      {selectedEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
            <div className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center gap-4 border-b border-slate-100 pb-3">
              {getEmployeePhotoUrl(selectedEmployee.userId?.profileImage) && (
                <img
                  src={getEmployeePhotoUrl(selectedEmployee.userId.profileImage)}
                  alt={`${selectedEmployee.userId?.name || 'Employee'} profile`}
                  onError={(event) => { event.currentTarget.hidden = true; }}
                  className="h-14 w-14 rounded-full object-cover"
                />
              )}
              <h2 className="text-lg font-bold text-slate-900">
                Employee Profile – {selectedEmployee.employeeCode || selectedEmployee.employeeId || 'Employee'}
              </h2>
              <label className="ml-auto inline-flex cursor-pointer items-center gap-2 rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800">
                {photoSaving ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
                {photoSaving ? 'Uploading...' : 'Upload photo'}
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadEmployeePhoto} disabled={photoSaving} className="hidden" />
              </label>
            </div>
            <div className="space-y-2 text-sm text-slate-700">
              <p><strong className="text-slate-500">Employee:</strong> {selectedEmployee.userId?.name || 'N/A'}</p>
              <p><strong className="text-slate-500">Employee ID:</strong> {selectedEmployee.employeeCode || selectedEmployee.employeeId || 'N/A'}</p>
              <p><strong className="text-slate-500">Department:</strong> {selectedEmployee.department?.dep_name || selectedEmployee.department?.name || 'N/A'}</p>
              <p><strong className="text-slate-500">Position:</strong> {selectedEmployee.position || selectedEmployee.designation || 'N/A'}</p>
              <p><strong className="text-slate-500">Email:</strong> {selectedEmployee.userId?.email || selectedEmployee.email || 'N/A'}</p>
              <p><strong className="text-slate-500">Phone:</strong> {selectedEmployee.phone || 'N/A'}</p>
              <p><strong className="text-slate-500">Gender:</strong> {selectedEmployee.gender || selectedEmployee.userId?.gender || 'Not provided'}</p>
              <p><strong className="text-slate-500">Date of Birth:</strong> {formatEmployeeDate(selectedEmployee.dob || selectedEmployee.userId?.dateOfBirth)}</p>
              <p><strong className="text-slate-500">Address:</strong> {selectedEmployee.userId?.address || selectedEmployee.address || 'Not provided'}</p>
              <p><strong className="text-slate-500">Status:</strong> {selectedEmployee.status || 'Active'}</p>
            </div>
            <div className="flex justify-end pt-4">
              <button 
                onClick={() => setSelectedEmployee(null)}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {editingEmployee && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true"><form onSubmit={saveEdit} className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-center justify-between"><h2 className="text-lg font-bold text-slate-900">Edit employee</h2><button type="button" onClick={() => setEditingEmployee(null)} aria-label="Close edit employee" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={18} /></button></div><label className="block text-sm font-semibold text-slate-700">Name<input required value={editForm.name} onChange={(event) => setEditForm({ ...editForm, name: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 p-2.5 font-normal outline-none focus:border-teal-500" /></label><label className="block text-sm font-semibold text-slate-700">Designation<input value={editForm.designation} onChange={(event) => setEditForm({ ...editForm, designation: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 p-2.5 font-normal outline-none focus:border-teal-500" /></label><label className="block text-sm font-semibold text-slate-700">Salary<input type="number" value={editForm.salary} onChange={(event) => setEditForm({ ...editForm, salary: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 p-2.5 font-normal outline-none focus:border-teal-500" /></label><div className="flex justify-end gap-2"><button type="button" onClick={() => setEditingEmployee(null)} className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button><button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60">{saving && <Loader2 size={15} className="animate-spin" />}Save changes</button></div></form></div>}
    </div>
  );
}