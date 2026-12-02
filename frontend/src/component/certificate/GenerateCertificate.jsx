import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import API from '../../utils/api.jsx';

const isCompletedByHr = (request) => {
  const hrStatus = String(request.approvals?.hr?.status || '').toLowerCase();
  const clearanceStatus = String(request.status || '').toUpperCase();
  const overallStatus = String(request.overallStatus || '').toLowerCase();
  return ['approved', 'completed', 'cleared'].includes(hrStatus)
    && (clearanceStatus === 'COMPLETED' || overallStatus === 'completed');
};

const GenerateCertificate = () => {
  const [employees, setEmployees] = useState([]);
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState([]);
  const [employeePicker, setEmployeePicker] = useState('');
  const [employeeSearch, setEmployeeSearch] = useState({ id: '', name: '' });
  const [formData, setFormData] = useState({ reason: "Clearance Completed Successfully" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const visibleEmployees = employees.filter((employee) => (
    String(employee.employeeCode || '').toLowerCase().includes(employeeSearch.id.toLowerCase())
    && String(employee.employeeName || '').toLowerCase().includes(employeeSearch.name.toLowerCase())
  ));

  const toggleEmployee = (employeeId) => {
    setSelectedEmployeeIds((current) => current.includes(employeeId)
      ? current.filter((id) => id !== employeeId)
      : [...current, employeeId]);
  };

  const addPickedEmployee = () => {
    if (!employeePicker) return;
    setSelectedEmployeeIds((current) => current.includes(employeePicker) ? current : [...current, employeePicker]);
    setEmployeePicker('');
  };

  const toggleVisibleEmployees = () => {
    const visibleIds = visibleEmployees.map((employee) => employee.employeeId);
    const allSelected = visibleIds.every((id) => selectedEmployeeIds.includes(id));
    setSelectedEmployeeIds((current) => allSelected
      ? current.filter((id) => !visibleIds.includes(id))
      : [...new Set([...current, ...visibleIds])]);
  };

  const fetchEmployees = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [requestsResult, certificatesResult] = await Promise.allSettled([API.get('/hr/clearances?status=All'), API.get('/certificate')]);
      if (requestsResult.status === 'rejected') throw requestsResult.reason;
      const certificates = certificatesResult.status === 'fulfilled' ? certificatesResult.value.data?.certificates || [] : [];
      const completed = (requestsResult.value.data?.clearances || [])
        .filter(isCompletedByHr)
        .map((request) => {
          const employee = request.employeeId;
          const employeeRecordId = typeof employee === 'object' ? employee?._id : employee;
          const employeeCode = request.employeeCode || (typeof employee === 'object' ? employee?.employeeId : 'N/A');
          return {
            ...request,
            employeeId: employeeRecordId ? String(employeeRecordId) : '',
            employeeName: request.employeeName || (typeof employee === 'object' ? employee?.userId?.name : '') || 'Unknown employee',
            employeeCode,
            certificate: certificates.find((item) => String(item.employeeId) === String(employeeCode)) || null,
          };
        })
        .filter((employee) => employee.employeeId);
      setEmployees(completed);
      const requestedId = searchParams.get('employeeId');
      const requestedCode = searchParams.get('employeeCode');
      const requestedName = searchParams.get('employeeName');
      const requestedEmployee = completed.find((employee) => String(employee.employeeId) === String(requestedId) || String(employee.employeeCode) === String(requestedCode));
      if (requestedEmployee) {
        setSelectedEmployeeIds([requestedEmployee.employeeId]);
        setEmployeeSearch({ id: requestedEmployee.employeeCode || requestedCode || '', name: requestedEmployee.employeeName || requestedName || '' });
      }
      if (certificatesResult.status === 'rejected') setError('Certificate history could not be loaded, but completed employees are available.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.response?.data?.error || 'Unable to load completed employees.');
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError('');
      const selectedEmployees = selectedEmployeeIds
        .map((employeeId) => employees.find((employee) => employee.employeeId === employeeId))
        .filter(Boolean);
      if (!selectedEmployees.length || selectedEmployees.some((employee) => !isCompletedByHr(employee))) {
        throw new Error('HR must approve and complete the clearance before generating a certificate.');
      }
      const responses = await Promise.all(selectedEmployees.map((employee) => API.post('/certificate/generate', {
        clearanceId: employee._id,
        employeeId: employee.employeeId,
        reason: formData.reason,
      })));
      const certificateId = responses[0]?.data?.certificate?._id;
      if (!certificateId) throw new Error('Certificates were generated, but the verification link is unavailable.');
      navigate(`/certificate/verify/${certificateId}`);
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.response?.data?.error || 'Failed to generate certificate.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto my-10 max-w-2xl rounded-lg border border-gray-200 bg-white p-8 shadow">
      <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">Generate Certificate</h2>
      {error && <div role="alert" className="mb-4 rounded border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
      {loading && <p className="text-center text-sm text-slate-500">Loading completed employees...</p>}
      {!loading && !employees.length && <p className="rounded border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">No completed clearance is available for certificate generation.</p>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Search Employees</label>
          <div className="grid gap-2 sm:grid-cols-2">
            <input value={employeeSearch.id} onChange={(e) => setEmployeeSearch({ ...employeeSearch, id: e.target.value })} placeholder="Search by Employee ID" className="w-full rounded border border-gray-300 p-2 focus:ring-2 focus:ring-teal-500" />
            <input value={employeeSearch.name} onChange={(e) => setEmployeeSearch({ ...employeeSearch, name: e.target.value })} placeholder="Search by Employee Name" className="w-full rounded border border-gray-300 p-2 focus:ring-2 focus:ring-teal-500" />
          </div>
          <div className="mt-2 flex gap-2">
            <select value={employeePicker} onChange={(e) => setEmployeePicker(e.target.value)} className="min-w-0 flex-1 rounded border border-gray-300 bg-white p-2 text-sm focus:ring-2 focus:ring-teal-500">
              <option value="">-- Select Employee Name / ID --</option>
              {visibleEmployees.map((employee) => <option key={employee._id} value={employee.employeeId}>{employee.employeeName} - {employee.employeeCode}</option>)}
            </select>
            <button type="button" onClick={addPickedEmployee} disabled={!employeePicker} className="rounded bg-teal-600 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50">Add Employee</button>
          </div>
          <div className="mt-2 rounded border border-gray-200">
            <label className="flex items-center gap-2 border-b bg-slate-50 p-2 text-sm font-semibold text-slate-700"><input type="checkbox" checked={visibleEmployees.length > 0 && visibleEmployees.every((employee) => selectedEmployeeIds.includes(employee.employeeId))} onChange={toggleVisibleEmployees} /> Select all visible employees</label>
            <div className="max-h-56 overflow-y-auto">
              {visibleEmployees.map((emp) => <label key={emp._id} className="flex items-center gap-2 border-b p-2 text-sm last:border-b-0"><input type="checkbox" checked={selectedEmployeeIds.includes(emp.employeeId)} onChange={() => toggleEmployee(emp.employeeId)} /><span className="font-medium">{emp.employeeName}</span><span className="text-slate-500">({emp.employeeCode})</span>{emp.certificate && <span className="ml-auto text-xs text-teal-600">Regenerate</span>}</label>)}
              {!visibleEmployees.length && <p className="p-3 text-sm text-slate-500">No employees match the search.</p>}
            </div>
          </div>
          <p className="mt-1 text-xs text-slate-500">Selected employees: {selectedEmployeeIds.length}</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Reason / Note</label>
          <textarea
            value={formData.reason}
            onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
            className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-teal-500"
            rows="3"
          ></textarea>
        </div>

        {selectedEmployeeIds.length > 0 && (
          <button
            type="submit"
            disabled={saving || loading}
            className="w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2 rounded transition disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? 'Generating...' : `Generate Certificate${selectedEmployeeIds.length > 1 ? 's' : ''}`}
          </button>
        )}
      </form>
    </div>
  );
};

export default GenerateCertificate;