import React, { useEffect, useState } from "react";
import { Eye, EyeOff, LockKeyhole, Search, UserRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import API from "../../utils/api";

const initialForm = {
  employeeId: "", username: "", password: "", confirmPassword: "", status: "ACTIVE",
  role: "employee", loginEnabled: true, mustChangePassword: true,
};

const Add = () => {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(initialForm);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadEmployees = async () => {
      try {
        const response = await API.get("/employee");
        setEmployees(response.data?.employees || []);
      } catch (requestError) {
        setError(requestError.response?.data?.error || "Unable to load employees.");
      } finally {
        setLoadingEmployees(false);
      }
    };
    loadEmployees();
  }, []);

  const filteredEmployees = employees.filter((employee) => {
    const user = employee.userId || {};
    const searchText = `${employee.employeeId} ${user.name || ""} ${employee.phone || ""}`.toLowerCase();
    return searchText.includes(search.toLowerCase());
  });

  const chooseEmployee = (event) => {
    const employee = employees.find((item) => item.employeeId === event.target.value) || null;
    const rawName = employee?.userId?.name || employee?.name || "";
    const suggestedUsername = rawName
      ? rawName
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "")
          .slice(0, 20)
      : (employee?.employeeId || "").toLowerCase();

    setSelectedEmployee(employee);
    setForm((current) => ({
      ...current,
      employeeId: employee?.employeeId || "",
      username: suggestedUsername || current.username || "",
    }));
  };

  const updateForm = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (!selectedEmployee) return setError("Select an employee first.");
    if (form.password.length < 6) return setError("Temporary password must be at least 6 characters long.");
    if (form.password !== form.confirmPassword) return setError("Passwords do not match.");
    setLoading(true);
    try {
      await API.post("/user/add", {
        employeeId: form.employeeId,
        username: form.username,
        name: selectedEmployee.userId?.name || "",
        email: selectedEmployee.userId?.email || "",
        phone: selectedEmployee.phone || "",
        department: selectedEmployee.department?._id || null,
        password: form.password,
        role: form.role,
        status: form.status,
        loginEnabled: form.loginEnabled,
        mustChangePassword: form.mustChangePassword,
        permissions: [],
      });
      navigate("/admin-dashboard/users");
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Failed to create user account.");
    } finally {
      setLoading(false);
    }
  };

  const employeeDisplayName = selectedEmployee?.userId?.name || selectedEmployee?.name || selectedEmployee?.fullName || "Unnamed";
  const employeeDepartment = selectedEmployee?.department?.dep_name || selectedEmployee?.department?.name || selectedEmployee?.department || "-";
  const employeePosition = selectedEmployee?.position || selectedEmployee?.designation || "-";
  const user = selectedEmployee?.userId || {};
  const department = employeeDepartment;
  const position = employeePosition;
  const isFormValid = Boolean(
    selectedEmployee &&
      form.username.trim() &&
      form.password &&
      form.confirmPassword &&
      form.password.length >= 6 &&
      form.password === form.confirmPassword &&
      form.role
  );

  return (
    <div className="min-h-full bg-slate-50 p-4 sm:p-6">
      <div className="mx-auto max-w-6xl space-y-5">
        <div><h1 className="text-2xl font-bold text-slate-900">Add New User</h1><p className="mt-1 text-sm text-slate-500">Create a login account for an employee registered by HR.</p></div>
        {error && <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
        <form onSubmit={submit} className="space-y-5">
          <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
            <SectionTitle number="1" title="Select Employee" />
            <div className="space-y-4 p-4">
              <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
                <label className="text-xs font-semibold text-slate-700">Search Employee<div className="relative mt-1.5"><Search size={16} className="absolute left-3 top-3 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by ID, name or phone..." className={`${inputClass} pl-9`} /></div></label>
                <label className="text-xs font-semibold text-slate-700">Employee *<select value={form.employeeId} onChange={chooseEmployee} required className={inputClass}><option value="">{loadingEmployees ? "Loading employees..." : "Select employee"}</option>{filteredEmployees.map((employee) => <option key={employee._id} value={employee.employeeId}>{employee.employeeId} - {employee.userId?.name || "Unnamed"}</option>)}</select></label>
              </div>
              <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Selected Employee Information</div>
                <div className="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
                  <Info label="Full Name" value={employeeDisplayName} />
                  <Info label="Employee ID" value={selectedEmployee?.employeeId || "-"} />
                  <Info label="Department" value={department} />
                  <Info label="Position" value={position} />
                </div>
              </div>
            </div>
          </section>

          <div className="grid gap-5 xl:grid-cols-2">
            <section className="rounded-lg border border-slate-200 bg-white shadow-sm"><SectionTitle number="2" title="Account Information" /><div className="space-y-4 p-4"><Field label="Username *" name="username" value={form.username} onChange={updateForm} placeholder="Enter username" required /><PasswordField label="Temporary Password *" name="password" value={form.password} onChange={updateForm} visible={showPassword} toggle={() => setShowPassword((value) => !value)} required /><PasswordField label="Confirm Password *" name="confirmPassword" value={form.confirmPassword} onChange={updateForm} visible={showConfirmPassword} toggle={() => setShowConfirmPassword((value) => !value)} required /><label className="text-xs font-semibold text-slate-700">First Login Password Change<select name="mustChangePassword" value={String(form.mustChangePassword)} onChange={(event) => setForm((current) => ({ ...current, mustChangePassword: event.target.value === "true" }))} className={inputClass}><option value="true">Required</option><option value="false">Not required</option></select></label></div></section>
            <section className="rounded-lg border border-slate-200 bg-white shadow-sm"><SectionTitle number="3" title="Role & Access" /><div className="space-y-4 p-4"><label className="text-xs font-semibold text-slate-700">Role *<select name="role" value={form.role} onChange={updateForm} required className={inputClass}><option value="employee">Employee</option><option value="dept_head">Department Head</option><option value="hr_officer">HR Officer</option><option value="finance_officer">Finance Officer</option><option value="ict_officer">ICT Officer</option><option value="library_officer">Library Officer</option><option value="property_officer">Property Officer</option><option value="academic_officer">Academic Officer</option><option value="sport_officer">Sport Officer</option><option value="research_community_engagement_officer">Research and Community Engagement Directorate</option><option value="admin">Administrator</option></select></label><label className="text-xs font-semibold text-slate-700">Account Status *<select name="status" value={form.status} onChange={updateForm} className={inputClass}><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></select></label><label className="flex items-center gap-2 pt-1 text-sm text-slate-600"><input type="checkbox" name="loginEnabled" checked={form.loginEnabled} onChange={updateForm} className="h-4 w-4 accent-blue-600" />Enable login access for this user</label><div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">Permissions and dashboard access are controlled by the selected role.</div></div></section>
          </div>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => navigate(-1)} className="rounded-lg border border-slate-300 bg-white px-5 py-2 text-sm text-slate-700">Cancel</button><button type="submit" disabled={loading || !isFormValid} className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">{loading ? "Creating..." : "Create User"}</button></div>
        </form>
      </div>
    </div>
  );
};

const inputClass = "mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
const SectionTitle = ({ number, title }) => <div className="flex items-center gap-2 border-b border-slate-200 bg-blue-50 px-4 py-3 text-sm font-bold text-slate-800"><span className="text-blue-700">{number}.</span>{title}</div>;
const Info = ({ label, value }) => <div><div className="text-[11px] text-slate-500">{label}</div><div className="mt-1 truncate text-sm text-slate-700">{value}</div></div>;
const Field = ({ label, ...props }) => <label className="block text-xs font-semibold text-slate-700">{label}<input className={inputClass} {...props} /></label>;
const PasswordField = ({ label, visible, toggle, ...props }) => <label className="block text-xs font-semibold text-slate-700">{label}<span className="relative block"><input className={`${inputClass} pr-10`} type={visible ? "text" : "password"} {...props} /><button type="button" onClick={toggle} className="absolute right-2 top-2.5 text-slate-400" aria-label={visible ? "Hide password" : "Show password"}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label>;

export default Add;
