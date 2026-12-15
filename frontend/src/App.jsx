import React, { useEffect, useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "./context/authContext.jsx";
import { AppProvider, useApp } from "./context/AppContext.jsx";

// Public Pages Imports
import HomeNavbar from "./component/Navbar.jsx";
import Home from "./page/Home";
import About from "./page/About";
import Services from "./page/Services";
import Instruction from "./page/Instruction";
import Contact from "./page/Contact";
import Login from "./page/Login";
import ForgotPassword from "./page/ForgotPassword.jsx";
import Footer from "./component/footer.jsx";
import ClearanceDetails from "./page/ClearanceDetails.jsx";

// Admin Dashboard Imports
import AdminDashboard from "./page/AdminDashboard";
import AdminDashboardHome from "./component/AdminDashboardHome.jsx";
import AdminNotifications from "./component/notification.jsx";
import DepartmentList from "./component/department/DepartmentList.jsx";
import AddDepartment from "./component/department/AddDepartment.jsx";
import EditDepartment from "./component/department/EditDepartment.jsx";

// Clearance Components (Admin side)
import ClearanceList from "./component/clearance/ClearanceList.jsx";
import AddClearance from "./component/clearance/ClearanceAdd.jsx";
import ViewClearance from "./component/clearance/ViewClearance.jsx";




// User Management Components
import UserList from "./component/user/List.jsx";
import AddUser from "./component/user/Add.jsx";
import EditUser from "./component/user/Edit.jsx";
import ViewUser from "./component/user/View.jsx";

// Certificate Components
import ViewProfile from "./component/profile/ViewProfile.jsx";
import EditProfile from "./component/profile/EditProfile.jsx";
import SettingLayout from "./component/setting/SettingLayout.jsx";
import RoleList from "./component/role and permission/RoleList.jsx";
import AddRole from "./component/role and permission/AddRole.jsx";

// Report Components
import ReportList from "./component/report/ReportList.jsx";
import GenerateReport from "./component/report/GenerateReport.jsx";

// 🎓 Academic Officer Dashboard Imports
import AcademicDashboard from "./page/Academicofficer/AcademicDashboard.jsx";
import AcademicSummary from "./component/commonacadamicofficer/AcademicSummary.jsx";
import AcademicClearance from "./page/Academicofficer/AcademicClearance.jsx";

import AcademicDepartmentRecords from "./page/Academicofficer/DepartmentRecords.jsx";

import AcademicNotifications from "./page/Academicofficer/Notifications.jsx";
import AcademicClearanceHistory from "./page/Academicofficer/ClearanceHistory.jsx";
import AcademicReports from "./page/Academicofficer/AcademicReport.jsx";
import AcademicProfile from "./page/Academicofficer/MyProfile.jsx";
import AcademicAssetsPage from "./page/Academicofficer/Academic Assets.jsx";


// Library Officer Dashboard Import
import LibraryDashboardPage from "./page/libraryofficer/Dashboard.jsx";

// Finance Officer Dashboard Imports
import FinanceDashboard from "./page/FinanceOfficer/FinanceDashboard.jsx";
import FinanceRequests from "./page/FinanceOfficer/FinanceRequests.jsx";
import FinanceRequestDetail from "./page/FinanceOfficer/FinanceRequestDetail.jsx";

import FinanceEmployeeDetails from "./page/FinanceOfficer/EmployeeDetails.jsx";
import FinancialVerification from "./page/FinanceOfficer/FinancialVerification.jsx";
import FinanceLoans from "./page/FinanceOfficer/FinancialLoans.jsx";
import FinanceRecordsWorkspace from "./page/FinanceOfficer/FinanceRecordsWorkspace.jsx";
import FilteredClearanceRecords from "./page/FinanceOfficer/FilteredClearanceRecords.jsx";
import FinanceNotifications from "./page/FinanceOfficer/Notifications.jsx";
import FinanceClearanceHistory from "./page/FinanceOfficer/ClearanceHistory.jsx";
import FinanceReports from "./page/FinanceOfficer/Reports.jsx";
import FinanceProfile from "./page/FinanceOfficer/Profile.jsx";


// Property Officer Dashboard Import
import PropertyDashboardLayout from "./page/propertyOfficer/PropertyDashboardLayout.jsx";
import SportLayout from "./component/commonsport/SportLayout.jsx";
import { SportDashboardHome } from "./component/commonsport/SportPages.jsx";
import SportEquipment from "./page/sportOfficer/SportEquipment.jsx";
import SportClearanceRequests from "./page/sportOfficer/clearancerequest.jsx";
import SportNotifications from "./page/sportOfficer/notifcation.jsx";
import SportReport from "./page/sportOfficer/report.jsx";
import SportClearanceHistory from "./page/sportOfficer/SportClearanceHistory.jsx";
import SportMyProfile from "./page/sportOfficer/SportmyProfile.jsx";

import ResearchLayout from "./page/researchOfficer/ResearchLayout.jsx";
import ResearchDashboard from "./page/researchOfficer/ResearchDashboard.jsx";
import ResearchWorkspace from "./page/researchOfficer/ResearchWorkspace.jsx";
import ResearchPublications from "./page/researchOfficer/ResearchPublications.jsx";
import PartnershipManagement from "./page/researchOfficer/PartnershipManagement.jsx";
import ResearchEquipmentManagement from "./page/researchOfficer/ResearchEquipmentManagement.jsx";
import ResearchClearanceRequests from "./page/researchOfficer/ResearchClearanceRequests.jsx";
import ResearchNotifications from "./page/researchOfficer/ResearchNotifications.jsx";
import ResearchReports from "./page/researchOfficer/ResearchReports.jsx";
import ResearchClearanceHistory from "./page/researchOfficer/ResearchClearanceHistory.jsx";
import ResearchProfile from "./page/researchOfficer/ResearchProfile.jsx";

// ICT Officer Dashboard Imports
import ICTDashboard from "./page/ictOfficer/ICTDashboard.jsx";
import ICTSummaryPage from "./component/commonictOfficer/ICTSummary.jsx";
import ICTAllRequestsPage from "./page/ictOfficer/AllRequests.jsx";
import ICTAssetsPage from "./page/ictOfficer/ICTassets.jsx";


import ICTNotificationsPage from "./page/ictOfficer/Notifications.jsx";
import ICTClearanceHistoryPage from "./page/ictOfficer/ClearanceHistory.jsx";
import ICTReportPage from "./page/ictOfficer/ICTReport.jsx";
import ICTProfilePage from "./page/ictOfficer/MyProfile.jsx";


// HR Officer Dashboard Imports
import HrDashboard from "./page/hrOfficer/HrDashboard.jsx";
import List from "./component/employee/List.jsx";
import Add from "./component/employee/Add.jsx";
import View from "./component/employee/View.jsx";
import Edit from "./component/employee/Edite.jsx";
import HrSummary from "./component/commonhrofficer/HrSummary.jsx";
import HrAllRequests from "./page/hrOfficer/AllRequests.jsx";
import HrPendingRequests from "./page/hrOfficer/PendingRequests.jsx";
import HrClearanceVerification from "./page/hrOfficer/ClearanceVerificationandfinalapproval.jsx";
import CertificateList from "./component/certificate/CertificateList.jsx";
import GenerateCertificate from "./component/certificate/GenerateCertificate.jsx";
import ViewCertificate from "./component/certificate/ViewCertificate.jsx";
import HrReports from "./page/hrOfficer/EmployeeReport.jsx";
import HrProfile from "./page/hrOfficer/MyProfile.jsx";
import HrNotifications from "./page/hrOfficer/Notifications.jsx";
import HrClearanceDecision from "./page/hrOfficer/ClearanceDecision.jsx";
import HrClearanceHistory from "./page/hrOfficer/CleranceHistory.jsx";

// Department Head Imports
import DeptHeadDashboard from "./page/deptHead/DeptHeadDashboard.jsx";
import DeptDashboard from "./page/deptHead/DeptDashboard.jsx";
import DeptRequests from "./page/deptHead/DeptRequests.jsx";
import DeptEmployees from "./page/deptHead/DeptEmployees.jsx";

import DeptEmployeeDetails from "./page/deptHead/DeptEmployeeDetails.jsx";
import DeptNotifications from "./page/deptHead/DeptNotifications.jsx";
import DeptReports from "./page/deptHead/DeptReports.jsx";
import DeptclearanceHistory from "./page/deptHead/DeptclearanceHistory.jsx";
import DeptProfile from "./page/deptHead/DeptProfile.jsx";

// Employee common layout imports
import Sidebar from "./component/employeecommon/Sidebar.jsx";
import Navbar from "./component/employeecommon/Navbar.jsx";

// Employee Dashboard & Pages Imports
import EmployeeDashboard from "./page/employee/EmployeeDashboard.jsx";
import MyClearance from "./page/employee/MyClearance.jsx";
import StartClearance from "./page/employee/StartClearance.jsx";
import MyRequests from "./page/employee/MyRequests.jsx";
import Notifications from "./page/employee/Notifications.jsx";
import Certificate from "./page/employee/Certificate.jsx";
import VerifyCertificate from "./page/certificate/VerifyCertificate.jsx";
import MyMaterials from "./page/employee/MyMaterials.jsx";
import UploadReceipt from "./page/employee/UploadReceipt.jsx";

import MyProfile from "./page/employee/MyProfile.jsx";


import API from "./utils/api.jsx";
import AssistantChat from "./component/AssistantChat.jsx";

// Common Layout Wrapper
const CommonDashboardLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const [employeeProfile, setEmployeeProfile] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const employeeRoles = ['employee', 'staff'];
    if (!employeeRoles.includes(String(user?.role || '').toLowerCase())) return;

    API.get('/employee/me/profile')
      .then((response) => setEmployeeProfile(response.data?.employee || null))
      .catch(() => setEmployeeProfile(null));
  }, [user?.role]);

  const liveUser = employeeProfile
    ? {
        ...user,
        name: employeeProfile.userId?.name || user?.name,
        employeeId: employeeProfile.employeeId || user?.employeeId,
        profileImage: user?.profileImage || employeeProfile.userId?.profileImage,
      }
    : user;

  const handleOpenLogoutModal = () => setIsLogoutModalOpen(true);
  const handleCloseLogoutModal = () => setIsLogoutModalOpen(false);
  const handleLogout = () => {
    logout();
    setIsLogoutModalOpen(false);
    navigate('/login');
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-950 text-white">
      <Navbar setSidebarOpen={setSidebarOpen} onOpenLogoutModal={handleOpenLogoutModal} user={liveUser} />
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <Sidebar
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          onOpenLogoutModal={handleOpenLogoutModal}
          user={liveUser}
        />
        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto bg-slate-50 p-8 text-slate-900">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>

      {isLogoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-xl font-semibold text-slate-900 mb-4">Confirm Logout</h2>
            <p className="text-sm text-slate-700 mb-6">
              Are you sure you want to logout? You will be redirected to the login page.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={handleCloseLogoutModal}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

const normalizeRole = (role) => {
  const normalized = String(role || "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, "");

  const aliases = {
    admin: "admin",
    employee: "employee",
    ict: "ict_officer",
    ictofficer: "ict_officer",
    ict_officer: "ict_officer",
    "ict-officer": "ict_officer",
    hr: "hr_officer",
    hrofficer: "hr_officer",
    hr_officer: "hr_officer",
    finance: "finance_officer",
    financeofficer: "finance_officer",
    finance_officer: "finance_officer",
    property: "property_officer",
    propertyofficer: "property_officer",
    property_officer: "property_officer",
    academic: "academic_officer",
    academicofficer: "academic_officer",
    academic_officer: "academic_officer",
    sport: "sport_officer",
    sportofficer: "sport_officer",
    sport_officer: "sport_officer",
    researchcommunityengagementofficer: "research_community_engagement_officer",
    researchcommunityengagementdirectorate: "research_community_engagement_officer",
    research_community_engagement_officer: "research_community_engagement_officer",
    library: "library_officer",
    libraryofficer: "library_officer",
    library_officer: "library_officer",
    depthead: "dept_head",
    departmenthead: "dept_head",
    dept_head: "dept_head",
    department_head: "dept_head",
  };

  return aliases[normalized] || normalized;
};

const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white font-medium">
        Loading system...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const normalizedUserRole = normalizeRole(user.role);
  const normalizedAllowedRoles = allowedRoles.map(normalizeRole);

  if (!normalizedAllowedRoles.includes(normalizedUserRole)) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

function MainLayout() {
  const location = useLocation();
  const { user } = useAuth();
  const { lang, darkMode } = useApp();

  const dashboardPaths = [
    "/employee-dashboard",
    "/dashboard",
    "/my-clearance",
    "/start-clearance",
    "/my-materials",
    "/my-requests",
    "/departments",
    "/notifications",
    "/approval-history",
    "/certificate",
    "/salary",
    "/profile",
    "/settings",
    "/dept-head",
    "/library",
    "/library-dashboard",
    "/finance",
    "/finance-dashboard",
    "/property",
    "/property-dashboard",
    "/ict-officer",
    "/academic-dashboard",
    "/sport-dashboard",
    "/research-dashboard",
    "/research-community",
    "/hr-dashboard"
  ];

  const isDashboardRoute =
    location.pathname.startsWith("/admin-dashboard") ||
    location.pathname.startsWith("/academic-dashboard") ||
    location.pathname.startsWith("/hr-dashboard") ||
    location.pathname.startsWith("/library") ||
    location.pathname.startsWith("/library-dashboard") ||
    location.pathname.startsWith("/finance") ||
    location.pathname.startsWith("/property") ||
    location.pathname.startsWith("/property-dashboard") ||
    location.pathname.startsWith("/ict-officer") ||
    location.pathname.startsWith("/sport-dashboard") ||
    location.pathname.startsWith("/research-dashboard") ||
    location.pathname.startsWith("/research-community") ||
    dashboardPaths.some((path) => location.pathname.startsWith(path));

  const showDashboardFooter = location.pathname.startsWith("/finance");
  const showHomeFooter = location.pathname === "/home";
  const isLoginRoute = location.pathname === "/login";
  const showPublicNavbar = !isDashboardRoute;

  return (
    <div className="min-h-screen flex flex-col" data-language={lang} data-theme={darkMode ? "dark" : "light"}>
      {showPublicNavbar && <HomeNavbar />}

      <div className="flex-grow">
        <Routes>
          <Route path="/" element={<Navigate to="/home" replace />} />
          <Route path="/home" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/services" element={<Services />} />
          <Route path="/instructions" element={<Instruction />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<Navigate to="/forgot-password" replace />} />
          <Route path="/clearance/:type" element={<ClearanceDetails />} />

          {/* Admin Dashboard Routes */}
          <Route path="/admin-dashboard" element={<ProtectedRoute allowedRoles={["admin"]}><AdminDashboard /></ProtectedRoute>}>
            <Route index element={<AdminDashboardHome />} />
            <Route path="notifications" element={<AdminNotifications />} />
            <Route path="departments" element={<DepartmentList />} />
            <Route path="add-department" element={<AddDepartment />} />
            <Route path="department/:id" element={<EditDepartment />} />
            
            <Route path="clearance" element={<ClearanceList />} />
            <Route path="clearance/add" element={<AddClearance />} />
            <Route path="clearance/:id" element={<ViewClearance />} />
            
            <Route path="users" element={<UserList />} />
            <Route path="users/add" element={<AddUser />} />
            <Route path="users/reset-password/:id" element={<EditUser />} />
            <Route path="users/view/:id" element={<ViewUser />} />
            <Route path="users/:id" element={<ViewUser />} />
            <Route path="users/edit/:id" element={<EditUser />} />
            <Route path="roles-permissions" element={<RoleList />} />
            <Route path="roles-permissions/add" element={<AddRole />} />
            
            <Route path="profile" element={<ViewProfile />} />
            <Route path="profile/edit" element={<EditProfile />} />
            <Route path="settings" element={<SettingLayout />} />
            <Route path="reports" element={<ReportList />} />
            <Route path="reports/generate" element={<GenerateReport />} />
          </Route>

          {/* 🎓 Academic Officer Dashboard Routes */}
          <Route
            path="/academic-dashboard"
            element={
              <ProtectedRoute allowedRoles={["academic_officer", "academic", "academicofficer", "admin"]}>
                <AcademicDashboard />
              </ProtectedRoute>
            }
          >
            <Route index element={<AcademicSummary />} />
            <Route path="clearance" element={<AcademicClearance />} />
           
            <Route path="departments" element={<AcademicDepartmentRecords />} />
            <Route path="assets" element={<AcademicAssetsPage />} />
            
            <Route path="notifications" element={<AcademicNotifications />} />
            <Route path="history" element={<AcademicClearanceHistory />} />
            <Route path="reports" element={<AcademicReports />} />
            <Route path="profile" element={<AcademicProfile />} />
           
          </Route>

          {/* ICT Officer Dashboard Routes */}
          <Route
            path="/ict-officer"
            element={
              <ProtectedRoute allowedRoles={["ict_officer", "ict", "admin"]}>
                <ICTDashboard />
              </ProtectedRoute>
            }
          >
            <Route index element={<ICTSummaryPage />} />
            <Route path="all-requests" element={<ICTAllRequestsPage />} />
            <Route path="assets" element={<ICTAssetsPage />} />
            <Route path="records" element={<ICTAssetsPage />} />
           
          
            <Route path="notifications" element={<ICTNotificationsPage />} />
            <Route path="history" element={<ICTClearanceHistoryPage />} />
            <Route path="reports" element={<ICTReportPage />} />
            <Route path="profile" element={<ICTProfilePage />} />
          </Route>

          {/* Library Officer Dashboard Routes */}
          <Route
            path="/library-dashboard/*"
            element={
              <ProtectedRoute allowedRoles={["library_officer", "library", "libraryofficer", "admin"]}>
                <LibraryDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/library/*"
            element={
              <ProtectedRoute allowedRoles={["library_officer", "library", "libraryofficer", "admin"]}>
                <LibraryDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Finance Officer Dashboard Routes */}
          <Route path="/finance/*" element={<FinanceDashboard />}>
         
            <Route path="requests" element={<FinanceRequests />} />
            <Route path="requests/:id" element={<FinanceRequestDetail />} />
            <Route path="records" element={<FinanceRecordsWorkspace />} />
           
            <Route path="employees/:id" element={<FinanceEmployeeDetails />} />
            <Route path="clearance" element={<Navigate to="clearance/payments" replace />} />
            <Route path="clearance/payments" element={<FinancialVerification />} />
            <Route path="clearance/loans" element={<FinanceLoans />} />
            <Route path="clearance/advances" element={<FilteredClearanceRecords type="advances" />} />
            <Route path="clearance/obligations" element={<FilteredClearanceRecords type="obligations" />} />
            <Route path="clearance/decision" element={<FinanceRequests />} />
            <Route path="notifications" element={<FinanceNotifications />} />
            <Route path="history" element={<FinanceClearanceHistory />} />
            <Route path="reports" element={<FinanceReports />} />
            <Route path="profile" element={<FinanceProfile />} />
          </Route>

          {/* Property Officer Dashboard Routes */}
          <Route
            path="/property/*"
            element={
              <ProtectedRoute allowedRoles={["property_officer", "property", "admin"]}>
                <PropertyDashboardLayout />
              </ProtectedRoute>
            }
          />
          <Route
            path="/property-dashboard/*"
            element={
              <ProtectedRoute allowedRoles={["property_officer", "property", "admin"]}>
                <PropertyDashboardLayout />
              </ProtectedRoute>
            }
          />

          {/* Sport Officer Dashboard Routes */}
          <Route
            path="/sport-dashboard/*"
            element={<ProtectedRoute allowedRoles={["sport_officer", "sport", "sportofficer"]}><SportLayout /></ProtectedRoute>}
          >
            <Route index element={<SportDashboardHome />} />
            <Route path="requests" element={<SportClearanceRequests />} />
            <Route path="equipment" element={<SportEquipment />} />
            <Route path="notifications" element={<SportNotifications />} />
            <Route path="reports" element={<SportReport />} />
            <Route path="history" element={<SportClearanceHistory />} />
            <Route path="profile" element={<SportMyProfile />} />
          </Route>

          {/* Research and Community Engagement Directorate Routes */}
          <Route
            path="/research-dashboard/*"
            element={
              <ProtectedRoute allowedRoles={["research_community_engagement_officer", "researchcommunityengagementofficer", "admin"]}>
                <ResearchLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<ResearchDashboard />} />
            <Route path="clearances" element={<ResearchClearanceRequests />} />
            <Route path="projects" element={<ResearchWorkspace resource="projects" />} />
            <Route path="community" element={<ResearchWorkspace resource="community-engagement" />} />
            <Route path="publications" element={<ResearchPublications />} />
            <Route path="partnerships" element={<PartnershipManagement />} />
            <Route path="equipment" element={<ResearchEquipmentManagement />} />
            <Route path="notifications" element={<ResearchNotifications />} />
            <Route path="reports" element={<ResearchReports />} />
            <Route path="history" element={<ResearchClearanceHistory />} />
            <Route path="profile" element={<ResearchProfile />} />
          </Route>

          <Route
            path="/research-community/*"
            element={
              <ProtectedRoute allowedRoles={["research_community_engagement_officer", "researchcommunityengagementofficer", "admin"]}>
                <ResearchLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<ResearchDashboard />} />
            <Route path="clearances" element={<ResearchClearanceRequests />} />
            <Route path="projects" element={<ResearchWorkspace resource="projects" />} />
            <Route path="community-engagement" element={<ResearchWorkspace resource="community-engagement" />} />
            <Route path="publications" element={<ResearchPublications />} />
            <Route path="partnerships" element={<PartnershipManagement />} />
            <Route path="equipment" element={<ResearchEquipmentManagement />} />
            <Route path="notifications" element={<ResearchNotifications />} />
            <Route path="reports" element={<ResearchReports />} />
            <Route path="history" element={<ResearchClearanceHistory />} />
            <Route path="profile" element={<ResearchProfile />} />
          </Route>

          {/* Department Head Nested Routes */}
          <Route
            path="/dept-head/*"
            element={
              <ProtectedRoute allowedRoles={["dept_head", "depthead", "departmenthead", "head", "department_head"]}>
                <DeptHeadDashboard />
              </ProtectedRoute>
            }
          >
            <Route index element={<DeptDashboard />} />
            <Route path="dashboard" element={<DeptDashboard />} />
            <Route path="requests" element={<DeptRequests />} />
            <Route path="requests/:id" element={<DeptRequests />} />
            <Route path="employees" element={<DeptEmployees />} />
            <Route path="employees/:id" element={<DeptEmployeeDetails />} />
            <Route path="notifications" element={<DeptNotifications />} />
            <Route path="history" element={<DeptclearanceHistory />} />
            <Route path="reports" element={<DeptReports />} />
            <Route path="profile" element={<DeptProfile />} />
          </Route>

          {/* HR Officer Dashboard Routes */}
          <Route
            path="/hr-dashboard/*"
            element={
              <ProtectedRoute allowedRoles={["hr_officer", "hr", "hrofficer", "admin"]}>
                <HrDashboard />
              </ProtectedRoute>
            }
          >
            <Route index element={<HrSummary />} />
            <Route path="employees" element={<List />} />
            <Route path="add-employee" element={<Add />} />
            <Route path="employees/:id" element={<View />} />
            <Route path="employees/edit/:id" element={<Edit />} />
            <Route path="requests" element={<HrAllRequests />} />
            <Route path="pending-requests" element={<HrPendingRequests />} />
            <Route path="clearance-verification" element={<HrClearanceVerification />} />
            <Route path="decision/:id" element={<HrClearanceDecision />} />
            <Route path="history" element={<HrClearanceHistory />} />
            <Route path="ClearanceVerification" element={<HrClearanceVerification />} />
            <Route path="certificates" element={<CertificateList />} />
            <Route
              path="certificates/generate"
              element={
                <ProtectedRoute allowedRoles={["hr_officer", "hr", "hrofficer"]}>
                  <GenerateCertificate />
                </ProtectedRoute>
              }
            />
            <Route path="certificates/:id" element={<ViewCertificate />} />
            <Route path="notifications" element={<HrNotifications />} />
            <Route path="reports" element={<HrReports />} />
            <Route path="profile" element={<HrProfile />} />
          </Route>

          {/* Employee Dashboard Routes */}
          <Route path="/employee-dashboard" element={<EmployeeDashboard />} />
          <Route path="/dashboard" element={<EmployeeDashboard />} />
          <Route path="/my-clearance" element={<CommonDashboardLayout><MyClearance /></CommonDashboardLayout>} />
          <Route path="/start-clearance" element={<CommonDashboardLayout><StartClearance /></CommonDashboardLayout>} />
          <Route path="/my-materials" element={<CommonDashboardLayout><MyMaterials /></CommonDashboardLayout>} />
          <Route path="/upload-receipt" element={<CommonDashboardLayout><UploadReceipt /></CommonDashboardLayout>} />
          <Route path="/my-requests" element={<CommonDashboardLayout><MyRequests /></CommonDashboardLayout>} />
          <Route path="/notifications" element={<CommonDashboardLayout><Notifications /></CommonDashboardLayout>} />
          <Route path="/certificate" element={<CommonDashboardLayout><Certificate /></CommonDashboardLayout>} />
          <Route path="/certificate/verify/:id" element={<VerifyCertificate />} />
         
          <Route path="/profile" element={<CommonDashboardLayout><MyProfile /></CommonDashboardLayout>} />

          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </div>

      {(showDashboardFooter || showHomeFooter) && <Footer />}
      {(isLoginRoute || (isDashboardRoute && user)) && <AssistantChat />}
    </div>
  );
}

function App() {
  return (
    <AppProvider>
      <Router>
        <MainLayout />
      </Router>
    </AppProvider>
  );
}

export default App;