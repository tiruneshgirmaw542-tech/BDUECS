import React, { useEffect, useMemo, useState, useRef } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import API from "../../utils/api";
import {
  ChevronLeft,
  ChevronRight,
  Filter,
  MoreVertical,
  Plus,
  RotateCcw,
  Search,
  UserRound,
  X,
  Eye,
  Edit,
  KeyRound,
  Lock,
  Unlock,
  Trash2,
} from "lucide-react";

const UserList = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All Roles");
  const [departmentFilter, setDepartmentFilter] = useState("All Departments");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [page, setPage] = useState(1);
  const [openMenu, setOpenMenu] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const [updatingId, setUpdatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const pageSize = 10;

  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await API.get("/user");

      if (res.data.success) {
        setUsers(res.data.users || []);
      } else {
        setError("Unable to load users.");
      }
    } catch (error) {
      console.error("Failed to fetch users:", error);
      setError(error.response?.data?.error || "Unable to load users. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const departments = useMemo(() => {
    const deptSet = new Set();
    users.forEach((user) => {
      const dept = user.department;
      if (typeof dept === "string" && dept.trim() !== "") {
        deptSet.add(dept);
      } else if (dept && typeof dept === "object" && dept.dep_name) {
        deptSet.add(dept.dep_name);
      }
    });
    return Array.from(deptSet).sort();
  }, [users]);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((user) => {
      const departmentName = 
        typeof user.department === "string" && user.department.trim() !== "" 
          ? user.department 
          : (user.department?.dep_name || "");

      const matchesSearch = !query || [user.employeeId, user.name, user.username, user.email, user.role]
        .some((value) => String(value || "").toLowerCase().includes(query));
      const matchesRole = roleFilter === "All Roles" || user.role === roleFilter;
      const matchesDepartment = departmentFilter === "All Departments" || departmentName === departmentFilter;
      const matchesStatus = statusFilter === "All Status" || (user.status || "Active") === statusFilter;
      return matchesSearch && matchesRole && matchesDepartment && matchesStatus;
    });
  }, [users, search, roleFilter, departmentFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const visibleUsers = filteredUsers.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    setPage(1);
  }, [search, roleFilter, departmentFilter, statusFilter]);

  const resetFilters = () => {
    setSearch("");
    setRoleFilter("All Roles");
    setDepartmentFilter("All Departments");
    setStatusFilter("All Status");
    setPage(1);
  };

  const handleMenuToggle = (e, userId) => {
    e.stopPropagation();
    if (openMenu === userId) {
      setOpenMenu(null);
    } else {
      const rect = e.currentTarget.getBoundingClientRect();
      const menuWidth = 208;
      const menuHeight = 220;
      setMenuPosition({
        top: rect.bottom + menuHeight + 8 > window.innerHeight
          ? Math.max(8, rect.top - menuHeight - 4)
          : rect.bottom + 4,
        left: Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8)),
      });
      setOpenMenu(userId);
    }
  };

  const updateStatus = async (user) => {
    const userId = user._id || user.id;
    const nextStatus = (user.status || "Active") === "Active" ? "Inactive" : "Active";
    setUpdatingId(userId);
    setOpenMenu(null);
    try {
      await API.put(`/user/${userId}`, { status: nextStatus });
      setUsers((currentUsers) => currentUsers.map((item) => (
        (item._id === userId || item.id === userId) ? { ...item, status: nextStatus } : item
      )));
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Unable to update user status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteUser = async (userId, userName) => {
    setOpenMenu(null);
    const confirmed = window.confirm(`Are you sure you want to delete user "${userName}"? This action cannot be undone.`);
    if (!confirmed) return;

    setDeletingId(userId);
    try {
      const response = await API.delete(`/user/${userId}`);
      if (!response.data?.success) {
        throw new Error(response.data?.error || "Unable to delete user.");
      }

      const remainingFilteredUsers = filteredUsers.filter((user) => (
        user._id !== userId && user.id !== userId
      ));
      setUsers((currentUsers) => currentUsers.filter((item) => (
        item._id !== userId && item.id !== userId
      )));
      if (page > 1 && (page - 1) * pageSize >= remainingFilteredUsers.length) {
        setPage((currentPage) => currentPage - 1);
      }
    } catch (requestError) {
      setError(requestError.response?.data?.error || requestError.message || "Unable to delete user.");
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) return <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-500">Loading users...</div>;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Users Management</h2>
          <p className="mt-1 text-sm text-slate-500">Manage user accounts, roles, departments, and access.</p>
        </div>
        <Link
          to="/admin-dashboard/users/add"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
        >
          <Plus size={17} /> Add New User
        </Link>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{error}</span>
          <button onClick={() => setError("")} aria-label="Dismiss error"><X size={16} /></button>
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-400 focus-within:border-blue-500">
            <Search size={16} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by ID, name, email or role..." className="w-full bg-transparent text-slate-700 outline-none" />
          </label>
          <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500">
            <option>All Roles</option>
            {[...new Set(users.map((user) => user.role).filter(Boolean))].sort().map((role) => <option key={role}>{role}</option>)}
          </select>
          <select value={departmentFilter} onChange={(event) => setDepartmentFilter(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500">
            <option>All Departments</option>
            {departments.map((department) => <option key={department}>{department}</option>)}
          </select>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500">
            <option>All Status</option>
            <option>Active</option>
            <option>Inactive</option>
          </select>
          <button onClick={resetFilters} className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 cursor-pointer">
            <RotateCcw size={15} /> Reset
          </button>
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full table-fixed text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="w-[5%] px-2 py-3 xl:w-[4%] 2xl:w-[4%]">No.</th>
                <th className="w-[21%] px-2 py-3 xl:w-[18%] 2xl:w-[15%]">Full Name</th>
                <th className="hidden w-[8%] px-2 py-3 2xl:table-cell">Employee ID</th>
                <th className="hidden w-[12%] px-2 py-3 xl:table-cell xl:w-[11%] 2xl:w-[10%]">Username</th>
                <th className="w-[24%] px-2 py-3 xl:w-[22%] 2xl:w-[18%]">Email</th>
                <th className="w-[14%] px-2 py-3 xl:w-[13%] 2xl:w-[11%]">Role</th>
                <th className="w-[16%] px-2 py-3 xl:w-[14%] 2xl:w-[12%]">Department</th>
                <th className="w-[11%] px-2 py-3 xl:w-[9%] 2xl:w-[7%]">Status</th>
                <th className="hidden w-[10%] px-2 py-3 2xl:table-cell">Last Login</th>
                <th className="w-[9%] px-2 py-3 text-center xl:w-[9%] 2xl:w-[5%]">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleUsers.map((user, index) => {
                const userId = user._id || user.id;
                const status = user.status || "Active";
                const isActive = String(status).toLowerCase() === "active";

                const userDepartment = 
                  typeof user.department === "string" && user.department.trim() !== "" 
                    ? user.department 
                    : (user.department?.dep_name || "-");

                return (
                  <tr key={userId || index} className="transition hover:bg-blue-50/40">
                    <td className="px-2 py-3 text-slate-400">{(page - 1) * pageSize + index + 1}</td>
                    <td className="px-2 py-3 font-semibold text-slate-800">
                      <span className="inline-flex min-w-0 items-center gap-2">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700"><UserRound size={15} /></span>
                        <span className="truncate">{user.name}</span>
                      </span>
                    </td>
                    <td className="hidden truncate px-2 py-3 font-mono text-xs 2xl:table-cell">{user.employeeId || "-"}</td>
                    <td className="hidden truncate px-2 py-3 xl:table-cell">{user.username || user.email?.split("@")[0] || " "}</td>
                    <td className="truncate px-2 py-3" title={user.email}>{user.email || " "}</td>
                    <td className="truncate px-2 py-3"><span className="inline-block max-w-full truncate rounded-md bg-blue-50 px-2 py-1 text-xs font-semibold capitalize text-blue-700">{String(user.role || " ").replaceAll("_", " ")}</span></td>

                    <td className="truncate px-2 py-3">
                      <span className={userDepartment === "-" ? "text-slate-300" : ""}>
                        {userDepartment}
                      </span>
                    </td>

                    <td className="px-2 py-3"><span className={`rounded-md px-2 py-1 text-xs font-semibold ${isActive ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{status}</span></td>
                    <td className="hidden whitespace-nowrap px-2 py-3 text-xs leading-relaxed text-slate-600 2xl:table-cell">
                      {user.lastLogin ? new Date(user.lastLogin).toLocaleString() : "N/A"}
                    </td>

                    {/* Actions are available from the row menu. */}
                    <td className="px-2 py-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button 
                          onClick={(e) => handleMenuToggle(e, userId)} 
                          aria-label={`Actions for ${user.name}`} 
                          className="rounded-md p-2 text-slate-500 transition hover:bg-slate-100"
                        >
                          <MoreVertical size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="grid gap-3 p-3 md:hidden">
          {visibleUsers.map((user, index) => {
            const userId = user._id || user.id;
            const department = typeof user.department === "string" ? user.department : user.department?.dep_name || "-";
            return (
              <article key={userId || index} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-200 hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700"><UserRound size={15} /></span>
                    <div className="min-w-0"><p className="font-semibold text-slate-800">{user.name}</p><p className="truncate text-xs text-slate-500">{user.email}</p></div>
                  </div>
                  <button onClick={(event) => handleMenuToggle(event, userId)} aria-label={`Actions for ${user.name}`} className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-700"><MoreVertical size={17} /></button>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600"><div><dt className="text-slate-400">Employee ID</dt><dd>{user.employeeId || "-"}</dd></div><div><dt className="text-slate-400">Username</dt><dd>{user.username || "-"}</dd></div><div><dt className="text-slate-400">Role</dt><dd>{String(user.role || "-").replaceAll("_", " ")}</dd></div><div><dt className="text-slate-400">Department</dt><dd>{department}</dd></div><div><dt className="text-slate-400">Status</dt><dd>{user.status || "Active"}</dd></div></dl>
              </article>
            );
          })}
        </div>

        {openMenu && createPortal(<div 
            ref={menuRef}
            style={{ position: "fixed", top: `${menuPosition.top}px`, left: `${menuPosition.left}px` }}
            className="z-[100] w-52 rounded-xl border border-slate-200 bg-white py-1.5 text-left shadow-2xl ring-1 ring-black/5"
          >
            <Link to={`/admin-dashboard/users/view/${openMenu}`} className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-600">
              <Eye size={15} className="text-slate-400" /> View Profile
            </Link>
            <Link to={`/admin-dashboard/users/edit/${openMenu}`} className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-600">
              <Edit size={15} className="text-slate-400" /> Edit User
            </Link>
            <Link to={`/admin-dashboard/users/reset-password/${openMenu}`} className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-600">
              <KeyRound size={15} className="text-slate-400" /> Reset Password
            </Link>
            <button 
              disabled={updatingId === openMenu} 
              onClick={() => {
                const user = users.find(u => (u._id === openMenu || u.id === openMenu));
                if (user) updateStatus(user);
              }} 
              className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50 cursor-pointer"
            >
              {(users.find(u => u._id === openMenu || u.id === openMenu)?.status || "Active") === "Active" ? (
                <>
                  <Lock size={15} className="text-amber-500" /> Deactivate Account
                </>
              ) : (
                <>
                  <Unlock size={15} className="text-emerald-500" /> Activate Account
                </>
              )}
            </button>
            <div className="my-1 border-t border-slate-100"></div>
            <button 
              disabled={deletingId === openMenu}
              onClick={() => {
                const user = users.find(u => (u._id === openMenu || u.id === openMenu));
                if (user) handleDeleteUser(openMenu, user.name);
              }}
              className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
            >
              <Trash2 size={15} className="text-rose-500" />
              {deletingId === openMenu ? "Deleting..." : "Delete User"}
            </button>
          </div>, document.body)}

        {visibleUsers.length === 0 && (
          <div className="flex flex-col items-center px-4 py-14 text-center">
            <Filter size={28} className="text-slate-300" />
            <p className="mt-3 font-semibold text-slate-700">No users found</p>
            <p className="mt-1 text-sm text-slate-500">Try changing your search or filters.</p>
          </div>
        )}

        <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>Showing {filteredUsers.length ? (page - 1) * pageSize + 1 : 0} to {Math.min(page * pageSize, filteredUsers.length)} of {filteredUsers.length} users</span>
          <div className="flex items-center gap-2">
            <button disabled={page === 1} onClick={() => setPage((currentPage) => currentPage - 1)} aria-label="Previous page" className="rounded-md border border-slate-200 p-1.5 disabled:opacity-40 cursor-pointer"><ChevronLeft size={16} /></button>
            <span>Page {page} of {totalPages}</span>
            <button disabled={page === totalPages} onClick={() => setPage((currentPage) => currentPage + 1)} aria-label="Next page" className="rounded-md border border-slate-200 p-1.5 disabled:opacity-40 cursor-pointer"><ChevronRight size={16} /></button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default UserList;