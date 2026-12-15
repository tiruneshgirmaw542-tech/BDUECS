
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
  useRef,
} from "react";

const AppContext = createContext(null);

const readStorage = (key, fallback) => {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
};

const amharicText = {
  "Home": "መነሻ",
  "About": "ስለ እኛ",
  "About Us": "ስለ እኛ",
  "Services": "አገልግሎቶች",
  "Instructions": "መመሪያዎች",
  "Contact": "አግኙን",
  "Login": "ግባ",
  "Dashboard": "ዳሽቦርድ",
  "Users": "ተጠቃሚዎች",
  "Roles & Permissions": "ሚናዎችና ፈቃዶች",
  "Department": "መምሪያ",
  "Departments": "መምሪያዎች",
  "Employees": "ሰራተኞች",
  "Employee": "ሰራተኛ",
  "Clearance": "ክሊራንስ",
  "Clearance Requests": "የክሊራንስ ጥያቄዎች",
  "Clearance History": "የክሊራንስ ታሪክ",
  "Certificates": "ሰርተፍኬቶች",
  "Notifications": "ማሳወቂያዎች",
  "Reports": "ሪፖርቶች",
  "Profile": "መገለጫ",
  "My Profile": "የእኔ መገለጫ",
  "Settings": "ቅንብሮች",
  "Start New Clearance": "አዲስ ክሊራንስ ይጀምሩ",
  "My Clearance": "የእኔ ክሊራንስ",
  "My Requests": "የእኔ ጥያቄዎች",
  "My Material Requests": "የእኔ የቁሳቁስ ጥያቄዎች",
  "Logout": "ውጣ",
  "Log out": "ውጣ",
  "Welcome": "እንኳን ደህና መጡ",
  "Search": "ፈልግ",
  "Search...": "ፈልግ...",
  "Add": "አክል",
  "Create": "ፍጠር",
  "Edit": "አርትዕ",
  "Update": "አዘምን",
  "Delete": "ሰርዝ",
  "Remove": "አስወግድ",
  "Save": "አስቀምጥ",
  "Save Changes": "ለውጦችን አስቀምጥ",
  "Cancel": "ሰርዝ",
  "Submit": "አስገባ",
  "Send": "ላክ",
  "Close": "ዝጋ",
  "Back": "ተመለስ",
  "Next": "ቀጣይ",
  "Previous": "ቀዳሚ",
  "View": "አሳይ",
  "View Details": "ዝርዝሩን ይመልከቱ",
  "View All": "ሁሉንም ይመልከቱ",
  "Details": "ዝርዝሮች",
  "Name": "ስም",
  "Full Name": "ሙሉ ስም",
  "First Name": "የስም",
  "Last Name": "የአባት ስም",
  "Email": "ኢሜይል",
  "Email / Username": "ኢሜይል / የተጠቃሚ ስም",
  "Username": "የተጠቃሚ ስም",
  "Password": "የይለፍ ቃል",
  "Phone": "ስልክ",
  "Phone Number": "የስልክ ቁጥር",
  "Status": "ሁኔታ",
  "Date": "ቀን",
  "Type": "ዓይነት",
  "Description": "መግለጫ",
  "Action": "እርምጃ",
  "Actions": "እርምጃዎች",
  "Role": "ሚና",
  "Address": "አድራሻ",
  "Gender": "ጾታ",
  "Male": "ወንድ",
  "Female": "ሴት",
  "Age": "ዕድሜ",
  "Pending": "በመጠባበቅ ላይ",
  "Approved": "ጸድቋል",
  "Rejected": "ውድቅ ተደርጓል",
  "Returned": "ተመልሷል",
  "Completed": "ተጠናቋል",
  "In Progress": "በሂደት ላይ",
  "Waiting": "በመጠባበቅ ላይ",
  "Active": "ንቁ",
  "Inactive": "ንቁ ያልሆነ",
  "Enabled": "ነቅቷል",
  "Disabled": "ተሰናክሏል",
  "All": "ሁሉም",
  "Total": "ጠቅላላ",
  "Loading": "በመጫን ላይ...",
  "Loading...": "በመጫን ላይ...",
  "Please wait": "እባክዎ ይጠብቁ",
  "Please wait...": "እባክዎ ይጠብቁ...",
  "No data": "መረጃ የለም",
  "No data available": "የሚገኝ መረጃ የለም",
  "No results found": "ምንም ውጤት አልተገኘም",
  "No notifications": "ማሳወቂያ የለም",
  "No notifications yet": "እስካሁን ማሳወቂያ የለም",
  "Download": "አውርድ",
  "Upload": "ስቀል",
  "Print": "አትም",
  "Export": "ላክ",
  "Export Report": "ሪፖርት ያውጡ",
  "Import": "አስገባ",
  "Filter": "አጣራ",
  "Filters": "ማጣሪያዎች",
  "Refresh": "አድስ",
  "Refresh Data": "መረጃውን አድስ",
  "Recent": "የቅርብ ጊዜ",
  "Today": "ዛሬ",
  "Yesterday": "ትናንት",
  "This Week": "ይህ ሳምንት",
  "This Month": "ይህ ወር",
  "Year": "ዓመት",
  "Month": "ወር",
  "Day": "ቀን",
  "Success": "ተሳክቷል",
  "Error": "ስህተት",
  "Warning": "ማስጠንቀቂያ",
  "Confirm": "አረጋግጥ",
  "Are you sure?": "እርግጠኛ ነዎት?",
  "Yes": "አዎ",
  "No": "አይ",
  "Academic": "አካዳሚክ",
  "Library": "ቤተ መጻሕፍት",
  "Finance": "ፋይናንስ",
  "Property": "ንብረት",
  "ICT": "አይሲቲ",
  "HR": "ሰው ሀብት",
  "Sport": "ስፖርት",
  "Research": "ምርምር",
  "Partnership": "አጋርነት",
  "Certificate": "ሰርተፍኬት",
  "Assets": "ንብረቶች",
  "Asset": "ንብረት",
  "Request": "ጥያቄ",
  "Requests": "ጥያቄዎች",
  "Material": "ቁሳቁስ",
  "Materials": "ቁሳቁሶች",
  "Payment": "ክፍያ",
  "Amount": "መጠን",
  "Quantity": "ብዛት",
  "Price": "ዋጋ",
  "Code": "ኮድ",
  "ID": "መለያ",
  "From": "ከ",
  "To": "ወደ",
  "Reason": "ምክንያት",
  "Comment": "አስተያየት",
  "Comments": "አስተያየቶች",
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const english = {
  universityName: "BAHIR DAR UNIVERSITY",
  systemName: "EMPLOYEE CLEARANCE SYSTEM",
  login: "Login",
  langLabel: "English",
  ui: {
    controls: {
      switchLanguage: "Switch language to Amharic",
      switchThemeToDark: "Switch to dark mode",
      switchThemeToLight: "Switch to light mode",
      dark: "Dark",
      light: "Light",
    },
    menu: {
      dashboard: "Dashboard",
      users: "Users",
      "roles & permissions": "Roles & Permissions",
      department: "Department",
      employees: "Employees",
      "clearance requests": "Clearance Requests",
      "clearance verification & final approval": "Clearance Verification & Final Approval",
      "clearance verification and final approval": "Clearance Verification & Final Approval",
      "clearance history": "Clearance History",
      certificates: "Certificates",
      notifications: "Notifications",
      reports: "Reports",
      profile: "Profile",
      "my profile": "My Profile",
      settings: "Settings",
      "start new clearance": "Start New Clearance",
      "my clearance": "My Clearance",
      "my material requests": "My Material Requests",
      "my requests": "My Requests",
      "clearance certificate": "Clearance Certificate",
      "academic assets": "Academic Assets",
      "library materials": "Library Materials",
      "asset records": "Asset Records",
      "financial records": "Financial Records",
      "sport equipment": "Sport Equipment",
      "ict assets": "ICT Assets",
      "pending library clearance": "Pending Library Clearance",
      "pending library": "Pending Library",
      "borrowed books": "Borrowed Books",
      "library fines": "Library Fines",
      "lost books": "Lost Books",
      "returned books": "Returned Books",
      "clearance decision": "Clearance Decision",
      "research and community engagement": "Research and Community Engagement",
      "research projects": "Research Projects",
      "community engagement": "Community Engagement",
      "research publications": "Research Publications",
      partnerships: "Partnerships",
      "research equipment & resources": "Research Equipment & Resources",
      "research equipment and resources": "Research Equipment & Resources",
      "clearance portal": "Clearance Portal",
      "bdu employee clearance system": "BDU Employee Clearance System",
      "bdu employee clearance system.": "BDU Employee Clearance System.",
      "ict workspace": "ICT Workspace",
      "healthy employees": "Healthy Employees",
      "stronger university": "Stronger University",
      logout: "Logout",
      "log out": "Log out",
      welcome: "Welcome",
      "live alerts": "Live Alerts",
      "employee clearance system": "Employee Clearance System",
      "finance dashboard": "Finance Dashboard",
      "hr management": "HR Management",
      "research and community engagement directorate": "Research and Community Engagement Directorate",
      "sport directorate": "Sport Directorate",
      admin: "Admin",
      "admin profile": "Admin profile",
      "open admin profile": "Open admin profile",
      "toggle sidebar": "Toggle sidebar",
      "open navigation menu": "Open navigation menu",
      "open notifications": "Open notifications",
      "admin dashboard overview": "Admin Dashboard Overview",
      "employee clearance overview": "Employee Clearance Overview",
      "dashboard overview": "Dashboard Overview",
      "welcome to the hr dashboard overview.": "Welcome to the HR dashboard overview.",
      "finance dashboard overview": "Finance Dashboard Overview",
      "my department": "My Department",
      "sport officer dashboard": "Sport Officer Dashboard",
      "sports management": "Sports Management",
      "manage sports-related employee clearance activities.": "Manage sports-related employee clearance activities.",
      "review and process assigned clearance requests.": "Review and process assigned clearance requests.",
      "view sports clearance activity and reports.": "View sports clearance activity and reports.",
      "clearance status distribution": "Clearance Status Distribution",
      "research & engagement activities": "Research & Engagement Activities",
      "manage research projects, community engagement activities, and monitor progress.": "Manage research projects, community engagement activities, and monitor progress.",
      "export report": "Export Report",
      "view details": "View details",
      "recent clearance activity": "Recent Clearance Activity",
      "view all": "View all",
      "loading activity...": "Loading activity...",
      "refresh data": "Refresh Data",
      pending: "Pending",
      approved: "Approved",
      returned: "Returned",
      completed: "Completed",
      "in progress": "In Progress",
    },
    common: {
      welcome: "Welcome",
      logout: "Logout",
      logOut: "Log out",
      live: "Live",
      noNotifications: "No notifications yet.",
      viewAllNotifications: "View all notifications",
      myProfile: "My profile",
    },
    chat: {
      welcome: "Hello! I am Bahir Dar University's help assistant. Ask me about the system or any other question.",
      suggestedQuestions: [
        "How do I start a clearance request?",
        "Which departments are active?",
        "What should I do if I forgot my password?",
      ],
      title: "Virtual Help Assistant",
      newChat: "New chat",
      askAnything: "Ask me anything",
      aiConfigured: "AI configured",
      systemHelpReady: "Database help ready",
      connecting: "Connecting...",
      thinking: "Thinking...",
      tryAgain: "Try again",
      tryAsking: "Try asking",
      limitedHelp: "System and database questions work now. General AI answers need a server API key.",
      questionLabel: "Ask the assistant a question",
      questionPlaceholder: "Write your question...",
      sendQuestion: "Send question",
      answerSource: "General questions may use AI. Live answers use your authorized database access. Never share passwords or private identifiers.",
      errors: {
        databaseUnavailable: "The database is currently unavailable.",
        connectionFailed: "Could not connect to the assistant service. Check that the backend is running.",
        invalidAnswer: "The assistant returned an invalid answer. Please try again.",
        assistantUnavailable: "The assistant could not answer right now. Please try again.",
        invalidRequest: "The request could not be processed. Please check your question and try again.",
        notConfigured: "General AI answers are not configured. System information and database answers are still available.",
      },
    },
    login: {
      pageSystem: "Login Page System",
      emailUsername: "Email / Username",
      password: "Password",
      enterPassword: "Enter password",
      showPassword: "Show password",
      hidePassword: "Hide password",
      rememberMe: "Remember me",
      forgotPassword: "Forgot password?",
      forgotPasswordTitle: "Reset your password",
      forgotPasswordDescription: "Enter your Employee ID, username, or registered email address. A one-time code will be sent by SMS to the phone registered on your account.",
      recoveryIdentifier: "Employee ID, username, or Gmail/email",
      requestOtp: "Send verification code",
      sendingOtp: "Sending code...",
      otpRequestReceived: "If an active account matches, a code will be sent to its registered phone. It expires in 5 minutes. Contact ICT if it does not arrive.",
      otpLabel: "6-digit verification code",
      verifyOtp: "Verify code",
      verifyingOtp: "Verifying code...",
      otpVerified: "Phone verified. Choose a new password.",
      changeRecoveryIdentifier: "Use a different Employee ID, username, or email",
      invalidRecoveryIdentifier: "Enter a valid Employee ID, username, or email address.",
      invalidOtp: "The code or verification session is invalid or expired. Request a new code.",
      backToLogin: "Back to login",
      resetPasswordTitle: "Choose a new password",
      newPassword: "New password",
      confirmNewPassword: "Confirm new password",
      resetPassword: "Reset password",
      resettingPassword: "Resetting password...",
      passwordResetSuccess: "Your password has been reset. Sign in using your new password.",
      passwordsDoNotMatch: "The passwords do not match.",
      passwordRequirements: "Use a password of at least 8 characters that meets the system security rules.",
      smsServiceUnavailable: "SMS password recovery is not configured. Contact the ICT Directorate.",
      recoveryRateLimited: "Too many recovery attempts. Wait 15 minutes before trying again.",
      passwordRecoveryError: "Could not process your request. Please try again or contact the ICT Directorate.",
      signingIn: "Signing in...",
      login: "Login",
      noAccount: "Don't have an account?",
      contactIct: "Contact ICT Directorate",
      supportTitle: "ICT & Login Support",
      supportDescription: "Contact the university clearance helpdesk for account or login assistance.",
      closeSupport: "Close support details",
      wrongPassword: "Wrong password. Please check your credentials.",
      loginFailed: "Login failed. Please check your credentials.",
      backendUnavailable: "The backend server is unavailable. Start the API service and try again.",
      timeout: "The login server did not respond in time. Check that the backend and database are running, then try again.",
      serverError: "A server error occurred! Please try again.",
    },
  },
  links: [
    { name: "Home", path: "/home", description: "The BDU employee clearance home page." },
    { name: "About", path: "/about", description: "About Bahir Dar University." },
    { name: "Services", path: "/services", description: "Digital clearance services." },
    { name: "Instructions", path: "/instructions", description: "Clearance instructions." },
    { name: "Contact", path: "/contact", description: "Contact clearance support." },
  ],
  footer: {
    university: "Bahir Dar University",
    slogan: "Knowledge for a Better Tomorrow",
    description: "Bahir Dar University (BDU) is a leading higher education institution in Ethiopia, committed to excellence in teaching, research and community service.",
    supportTitle: "Quick Help",
    quickLinksTitle: "Quick Links",
    quickLinks: ["Home", "About Us", "Services", "Instructions", "Contact"],
    contactTitle: "Contact Us",
    ictDirectorate: "ICT Directorate",
    mainCampus: "Main Campus, Bahir Dar, Ethiopia",
    followUs: "Follow Us",
    mottoFirst: "Together for a",
    mottoSecond: "Smarter BDU",
    copyright: "© 2026 Bahir Dar University. All Rights Reserved.",
    developer: "Designed & Developed by ICT Directorate",
    supportItems: [
      { label: "User Guide", content: "Welcome to the Bahir Dar University Employee Clearance System. This guide walks you through logging in, submitting your clearance request, tracking department approvals, and downloading your final digital certificate." },
      { label: "FAQs", content: "Q: How long does clearance take?\nA: It depends on departmental response times, usually between 1 to 3 working days.\n\nQ: What if a department returns my request?\nA: You will be notified with comments explaining what needs to be corrected." },
      { label: "Support Center", content: "Need technical assistance? Contact ICT support at ict@bdu.edu.et or call the campus helpline during working hours, Monday to Friday." },
      { label: "Privacy Policy", content: "We protect personal and employment records with institutional security standards. Data is used for university clearance administration." },
      { label: "Terms of Use", content: "By using this portal, employees and officers agree to follow Bahir Dar University's digital administration and data security policies." },
    ],
    goToPage: "Go to Page",
    close: "Close",
  },
  home: {
    heroTitle: "BAHIR DAR UNIVERSITY EMPLOYEE CLEARANCE SYSTEM",
    featuresEyebrow: "BDU EMPLOYEE PORTAL",
    featuresTitle: "Core Functionalities",
    featuresSubtitle: "A transparent digital workflow for every employee, officer, and approval office.",
    features: [
      { title: "Multi-Role Dashboards", description: "Tailored interfaces for Admin, Department Heads, HR, and Employees.", detail: "Every role receives the tools and approvals relevant to its work, with clear permissions and a focused dashboard.", badge: "Dashboards", items: ["Admin", "Employee", "Library", "Finance", "Property", "ICT", "HR", "Academic"] },
      { title: "Automated Workflows", description: "Streamlined clearance tracking across all departments in real time.", detail: "A request moves through the institutional sequence with each decision recorded and visible to the employee.", badge: "Workflows", items: ["Employee submits request", "Department reviews", "Library and Finance approve", "Property and ICT verify", "Academic and HR finalize", "Certificate generated"] },
      { title: "Secure & Verified", description: "Secure records with digital certificates and audit trails.", detail: "Digital records, approval history, and certificate verification create a reliable institutional record for every clearance.", badge: "Security" },
    ],
    workflowTitle: "How It Works",
    workflowSubtitle: "Simple, transparent, and streamlined clearance in three steps.",
    steps: [
      { title: "Request Submission", description: "Employee initiates clearance with the required details.", detail: "Sign in, provide your employment details and reason for clearance, then submit the request to start the workflow.", action: "Proceed to Login" },
      { title: "Department Approvals", description: "Officers review and approve the request sequentially.", detail: "Department Heads, Library, Finance, Property, ICT, Academic, HR, and Administration review the request in sequence.", action: "Read Instructions" },
      { title: "Final Certificate", description: "The employee receives a verified digital certificate.", detail: "After all required approvals are complete, a digitally signed clearance certificate is generated for download and verification.", action: "Sign In to View" },
    ],
    stepDetails: "Click for details",
    continue: "Continue",
    galleryTitle: "Campus Gallery",
    gallerySubtitle: "A visual tour of Bahir Dar University's facilities and campus life.",
    gallery: ["Main Campus", "Library Complex", "Administrative Center", "Student Center", "Campus Grounds", "Evening View"],
    ctaTitle: "Ready to Get Started?",
    ctaSubtitle: "Access the official employee clearance system dashboard now.",
    ctaButton: "Login to System",
    viewDetails: "View details",
    securityNote: "Institutional audit trails protect each clearance transition.",
    noRecord: "No matching record found. Check the employee ID and try again.",
    goToSlide: "Go to slide",
  },
  services: {
    eyebrow: "Clearance Portal",
    title: "Comprehensive Clearance Services",
    description: "Select a service card below to initiate or manage your exit clearance requirements across departments.",
    status: {
      completed: "Done",
      inProgress: "Active",
      pending: "Pending",
      available: "Available",
    },
    selected: "Selected",
    manageService: "Manage Service",
    copyright: "Bahir Dar University. All rights reserved.",
    cards: {
      hr: {
        title: "HR Clearance",
        description: "Handle employee final settlement, resignation approvals, and exit interviews.",
      },
      finance: {
        title: "Finance Clearance",
        description: "Resolve outstanding loans, travel advances, final payroll, and allowances.",
      },
      library: {
        title: "Library Clearance",
        description: "Return borrowed books, resolve overdue fees, and close your library account.",
      },
      sport: {
        title: "Sport Clearance",
        description: "Return sport equipment, settle obligations, and complete your sport directorate clearance.",
      },
      ict: {
        title: "ICT Clearance",
        description: "Hand over assigned hardware (laptops, accessories) and deactivate domain accounts.",
      },
      property: {
        title: "Property Clearance",
        description: "Confirm return of office equipment, keys, furniture, and institutional assets.",
      },
      department: {
        title: "Department Clearance",
        description: "Complete handoff of active projects, files, and receive department head signoff.",
      },
      security: {
        title: "Security Clearance",
        description: "Deactivate ID access cards, return vehicle passes, and grant facility releases.",
      },
      support: {
        title: "Additional Support",
        description: "Submit specialized requests or resolve exceptions with university administrative help.",
      },
    },
  },
  contact: {
    title: "Contact Us",
    intro: "Have questions about the employee clearance process? Direct contacts, support categories, and helpdesk channels are ready to assist you.",
    helpdeskSupport: "BDU Helpdesk Support",
    officesOpenNow: "Offices Open Now",
    officesClosed: "Offices Closed",
    supportCenterTitle: "Clearance Support Center",
    supportCenterDescription: "Direct communication channels for Bahir Dar University staff exit and clearance procedures.",
    mainCampusHq: "Main Campus HQ",
    clearanceOfficeAddress: "Employee Clearance Office, Bahir Dar, Ethiopia",
    hotlineExtension: "Hotline & Extension",
    officialEmail: "Official Email",
    copyEmailAddress: "Copy Email Address",
    copied: "Copied",
    copy: "Copy",
    departmentExtensions: "Key Department Extensions",
    extensionPrefix: "Ext.",
    departments: {
      library: "Library Hub",
      property: "Property & Store",
      finance: "Finance Dept",
      hr: "HR Directorate",
    },
    operatingHours: "Mon – Fri (8:00 AM – 4:30 PM EAT)",
    sendMessage: "Send a Message",
    supportTeamTitle: "Contact the Support Team",
    inquiryDescription: "Send us a detailed inquiry regarding your clearance process and we will respond promptly.",
    fields: {
      fullName: "Full Name",
      employeeId: "Employee ID",
      emailAddress: "Email Address",
      subject: "Subject / Issue Type",
      category: "Category",
      detailedMessage: "Detailed Message",
    },
    placeholders: {
      fullName: "e.g. Dr. Abebe Kebede",
      employeeId: "e.g. BDU/EMP/1024",
      subject: "Select subject",
      category: "Select a category",
      message: "Describe your inquiry, asset return details, or departmental issue...",
    },
    subjectOptions: {
      general: "General Inquiry",
      technical: "Technical Issue",
      delay: "Clearance Delay",
    },
    supportCategoriesTitle: "Support Categories",
    supportCategories: {
      application: "Clearance Application",
      status: "Clearance Status",
      document: "Document Problem",
      approval: "Office Approval",
      account: "Login / Account",
      technical: "Technical Problem",
      other: "Other",
    },
    faqTitle: "Frequently Asked Questions",
    faqs: [
      {
        question: "How do I start my clearance?",
        answer: "Use the Get Started button, sign in with your employee account, and submit your clearance application with the required documents.",
      },
      {
        question: "How can I track my clearance status?",
        answer: "Sign in to your employee account and open the clearance status page to see each responsible office and its current approval status.",
      },
      {
        question: "What documents are required?",
        answer: "Requirements depend on your clearance case. Review the Instructions page and upload clear copies of the documents requested by each office.",
      },
      {
        question: "What if my clearance is returned by an office?",
        answer: "Read the office comment, correct the issue, and resubmit the required document. Contact support if you need clarification about the return.",
      },
      {
        question: "How long does the clearance process take?",
        answer: "Processing time depends on the responsible offices and document completeness (typically 2–5 working days once physical assets are returned). You can track progress online after submitting.",
      },
    ],
    viewGuidelines: "View All Instructions & Guidelines",
    ourLocation: "Our Location",
    locationDescription: "Visit us physically at Bahir Dar University Main Campus for direct office assistance.",
    getDirections: "Get Directions on Map",
    mapSupportCenter: "Bahir Dar University - Main Campus Support Center",
    importantNotice: "Important Notice:",
    importantNoticeDescription: "For urgent clearance holds or emergency department sign-offs, please contact the responsible focal person directly during working hours or submit your issue through the support form.",
    submitSuccess: "Your message has been received. The Employee Clearance Support Office will contact you via your email during working hours.",
    copyright: "Bahir Dar University. All rights reserved.",
  },
  instructions: {
    title: "Clearance Instructions",
    intro: "Follow these steps to complete your employee clearance process smoothly and successfully. Click any step or office below for detailed guidelines.",
    startClearance: "Start Clearance",
    printInstructions: "Print Instructions",
    guideAndSteps: "Guide & Steps",
    stepsTitle: "Steps to Complete Your Clearance",
    stepHint: "Click any step card for details",
    clickToViewGuidelines: "Click to view guidelines",
    selectedStepGuidance: "Selected Step Guidance",
    close: "Close",
    steps: [
      {
        label: "Login",
        title: "Step 1: Login to Your Account",
        description: "Use your official university employee credentials (username and password) provided by the IT department. If you encounter login issues, use the password recovery option or contact IT support.",
      },
      {
        label: "Start Clearance",
        title: "Step 2: Start Clearance Request",
        description: "Navigate to your dashboard sidebar and click on 'My Clearance'. Select 'Start New Clearance' to initialize your official clearance workflow.",
      },
      {
        label: "Fill Information",
        title: "Step 3: Fill Required Information",
        description: "Provide accurate personal details, reason for clearance (resignation, retirement, contract end, etc.), and contact information for handover purposes.",
      },
      {
        label: "Submit Application",
        title: "Step 4: Submit Application",
        description: "Review all your filled details carefully. Once verified, submit your application. Note that once submitted, some fields cannot be edited directly.",
      },
      {
        label: "Office Review",
        title: "Step 5: Office Review & Verification",
        description: "Your request is automatically routed to Department Head, Academic Officer, Finance, Library, Property/Asset, Sport Officer, HR, and Administration. Each office will verify if you have any pending liabilities.",
      },
      {
        label: "Track Status",
        title: "Step 6: Track Status in Real-Time",
        description: "Monitor your dashboard status tracker. You will see real-time progress indicators (Pending, Approved, or Returned with feedback) for each individual department.",
      },
      {
        label: "Completed",
        title: "Step 7: Clearance Completed",
        description: "Once all involved offices approve your requests, your clearance status turns to 'Completed'. You can download or print your official signed clearance certificate.",
      },
    ],
    website: {
      eyebrow: "Official Website",
      title: "Search Bahir Dar University",
      badge: "BDU website",
      searchPlaceholder: "Search Bahir Dar University website...",
      noResults: "No matching BDU website result found.",
      items: [
        { title: "Bahir Dar University Home", description: "Official university homepage and general information." },
        { title: "About Bahir Dar University", description: "Institutional background, mission, and university profile." },
        { title: "College of Science", description: "Academic units and programs at the university." },
        { title: "Research and Academics", description: "Academic programs, research, and university services." },
        { title: "Contact and Support", description: "University communication and office contact information." },
      ],
    },
    documents: {
      title: "Required Documents",
      items: [
        "Employee ID Card (Copy)",
        "Resignation/Termination Letter (If applicable)",
        "Department Clearance Form (If applicable)",
        "Any other document required by specific offices",
      ],
      reminder: "Make sure all documents are clear and valid before submission.",
    },
    notes: {
      title: "Important Notes",
      items: [
        "Provide correct and accurate information.",
        "Submit all required documents promptly.",
        "Clearance is not complete until all offices approve.",
        "Track your clearance status regularly.",
        "You will receive notifications at each stage.",
        "Contact support if you face any issues.",
      ],
    },
    offices: {
      title: "Clearance Offices Involved",
      hint: "Click any office below to view its specific clearance role:",
      detailsLabel: "details",
      deptHead: {
        name: "Department Head",
        summary: "Departmental duties & handover",
        description: "Reviews departmental duties, teaching/workload handover, office handover, and internal department responsibilities.",
      },
      academic: {
        name: "Academic Officer",
        summary: "Academic affairs & faculty clearance",
        description: "Ensures all academic duties, grade submissions, examinations, and faculty-level requirements are fully satisfied.",
      },
      finance: {
        name: "Finance Office",
        summary: "Financial clearance & settlement",
        description: "Verifies financial clearance, settlement of salary advances, loans, per diems, and any other financial liabilities.",
      },
      library: {
        name: "Library",
        summary: "Library materials clearance",
        description: "Checks for borrowed books, journals, or media items and ensures all library materials are returned in good condition.",
      },
      property: {
        name: "Property/Asset",
        summary: "University property & asset clearance",
        description: "Oversees the return of university assets, office keys, furniture, laptops, and equipment assigned to the employee.",
      },
      sport: {
        name: "Sport Officer",
        summary: "Sport equipment & facility clearance",
        description: "Verifies sport equipment, uniforms, facility obligations, and any sports-related liabilities before final clearance.",
      },
      hr: {
        name: "Human Resource",
        summary: "HR records & administration",
        description: "Reviews HR files, attendance records, service agreements, and finalizes employment termination/resignation paperwork.",
      },
      admin: {
        name: "Administration",
        summary: "Administrative clearance",
        description: "Handles general administrative approvals, campus housing clearance (if applicable), and institutional compliance.",
      },
    },
    faqTitle: "Frequently Asked Questions (FAQ)",
    faqSearchPlaceholder: "Search questions...",
    noFaqResults: "No matching questions found.",
    faqs: [
      { question: "How do I start my clearance?", answer: "Log into your account, navigate to My Clearance, and click on Start New Clearance." },
      { question: "What should I do if an office rejects my clearance?", answer: "Check the feedback provided by the office, correct the issue or provide the requested document, and resubmit." },
      { question: "How can I track my clearance status?", answer: "You can track your real-time clearance status directly from your dashboard under the tracking section." },
      { question: "How long does the clearance process take?", answer: "It typically takes 3 to 5 working days depending on the responsiveness of the respective offices." },
      { question: "What documents are required?", answer: "An employee ID copy, departmental clearance forms, and any specific termination/resignation documents." },
      { question: "Who can I contact for support?", answer: "You can reach out via the Contact Support page or email clearance@bdu.edu.et." },
    ],
    help: {
      title: "Need Help?",
      description: "If you have any questions or need assistance, our support team is ready to help you.",
      emailCopied: "Email Copied!",
      copyEmail: "Copy Support Email",
      emailSupport: "Email Support",
      contactSupport: "Contact Support",
    },
  },
  about: {
    badge: "Bahir Dar University Offboarding Ecosystem",
    titleLineOne: "Employee Clearance",
    titleLineTwo: "Management System",
    description: "The Employee Clearance Management System is an institutional digital platform designed to automate, monitor, and streamline the employee exit process across all faculties, institutes, and administrative directorates of Bahir Dar University.",
    topFeatures: [
      { title: "Centralized & Automated", description: "Eliminates manual paperwork and signature delays." },
      { title: "Real-time Status Tracking", description: "Track clearance progress live across departments." },
      { title: "Secure & Role-Based", description: "Protected logs ensuring privacy & accountability." },
      { title: "Fast & Transparent", description: "Accelerates property returns and final HR release." },
    ],
    stats: {
      totalStaff: "Total Staff",
      pending: "Pending",
      completed: "Completed",
      efficiencyRate: "Efficiency Rate",
      unavailable: "Live statistics are unavailable right now.",
    },
    images: {
      building: "Bahir Dar University Building",
      officeMeeting: "Office Meeting",
      universityCampus: "University Campus",
      teamwork: "Teamwork",
    },
    whyChooseTitle: "Why Choose Our System?",
    advantages: [
      { title: "User Friendly", description: "Intuitive portal for academic staff and clearance managers." },
      { title: "Secure & Audit-Ready", description: "Encrypted database access with full activity history logs." },
      { title: "Time Saving", description: "Automated sign-off routing cuts processing time by 70%." },
      { title: "100% Paperless", description: "Digital clearance requests, approvals, and certificates." },
      { title: "Live Analytics", description: "Real-time dashboard metrics for University Management." },
    ],
    copyright: "Bahir Dar University. All rights reserved.",
  },
};

const amharic = {
  universityName: "ባህር ዳር ዩኒቨርሲቲ",
  systemName: "የሰራተኞች ክሊራንስ ስርዓት",
  login: "ግባ",
  langLabel: "አማርኛ",
  ui: {
    controls: {
      switchLanguage: "ቋንቋውን ወደ እንግሊዝኛ ቀይር",
      switchThemeToDark: "ወደ ጨለማ ገጽታ ቀይር",
      switchThemeToLight: "ወደ ብርሃን ገጽታ ቀይር",
      dark: "ጨለማ",
      light: "ብርሃን",
    },
    menu: {
      dashboard: "ዳሽቦርድ",
      users: "ተጠቃሚዎች",
      "roles & permissions": "ሚናዎችና ፈቃዶች",
      department: "መምሪያ",
      employees: "ሰራተኞች",
      "clearance requests": "የክሊራንስ ጥያቄዎች",
      "clearance verification & final approval": "የክሊራንስ ማረጋገጫና የመጨረሻ ማጽደቅ",
      "clearance verification and final approval": "የክሊራንስ ማረጋገጫና የመጨረሻ ማጽደቅ",
      "clearance history": "የክሊራንስ ታሪክ",
      certificates: "ሰርተፍኬቶች",
      notifications: "ማሳወቂያዎች",
      reports: "ሪፖርቶች",
      profile: "መገለጫ",
      "my profile": "የእኔ መገለጫ",
      settings: "ቅንብሮች",
      "start new clearance": "አዲስ ክሊራንስ ይጀምሩ",
      "my clearance": "የእኔ ክሊራንስ",
      "my material requests": "የእኔ የቁሳቁስ ጥያቄዎች",
      "my requests": "የእኔ ጥያቄዎች",
      "clearance certificate": "የክሊራንስ ሰርተፍኬት",
      "academic assets": "የአካዳሚክ ንብረቶች",
      "library materials": "የቤተ መጻሕፍት ቁሳቁሶች",
      "asset records": "የንብረት መዝገቦች",
      "financial records": "የፋይናንስ መዝገቦች",
      "sport equipment": "የስፖርት ቁሳቁሶች",
      "ict assets": "የአይሲቲ ንብረቶች",
      "pending library clearance": "በመጠባበቅ ላይ ያለ የቤተ መጻሕፍት ክሊራንስ",
      "pending library": "በመጠባበቅ ላይ ያለ ቤተ መጻሕፍት",
      "borrowed books": "የተዋሱ መጻሕፍት",
      "library fines": "የቤተ መጻሕፍት ቅጣቶች",
      "lost books": "የጠፉ መጻሕፍት",
      "returned books": "የተመለሱ መጻሕፍት",
      "clearance decision": "የክሊራንስ ውሳኔ",
      "research and community engagement": "ምርምርና ማህበረሰብ ተሳትፎ",
      "research projects": "የምርምር ፕሮጀክቶች",
      "community engagement": "የማህበረሰብ ተሳትፎ",
      "research publications": "የምርምር ህትመቶች",
      partnerships: "አጋርነቶች",
      "research equipment & resources": "የምርምር መሳሪያዎችና ሀብቶች",
      "research equipment and resources": "የምርምር መሳሪያዎችና ሀብቶች",
      "clearance portal": "የክሊራንስ ፖርታል",
      "bdu employee clearance system": "የባህር ዳር ዩኒቨርሲቲ የሰራተኞች ክሊራንስ ስርዓት",
      "bdu employee clearance system.": "የባህር ዳር ዩኒቨርሲቲ የሰራተኞች ክሊራንስ ስርዓት።",
      "ict workspace": "የአይሲቲ የስራ ቦታ",
      "healthy employees": "ጤናማ ሰራተኞች",
      "stronger university": "ጠንካራ ዩኒቨርሲቲ",
      logout: "ውጣ",
      "log out": "ውጣ",
      welcome: "እንኳን ደህና መጡ",
      "live alerts": "የቀጥታ ማሳወቂያዎች",
      "employee clearance system": "የሰራተኞች ክሊራንስ ስርዓት",
      "finance dashboard": "የፋይናንስ ዳሽቦርድ",
      "hr management": "የሰው ሀብት አስተዳደር",
      "research and community engagement directorate": "የምርምርና ማህበረሰብ ተሳትፎ ዳይሬክቶሬት",
      "sport directorate": "የስፖርት ዳይሬክቶሬት",
      admin: "አስተዳዳሪ",
      "admin profile": "የአስተዳዳሪ መገለጫ",
      "open admin profile": "የአስተዳዳሪውን መገለጫ ይክፈቱ",
      "toggle sidebar": "የጎን ምናሌውን ይቀያይሩ",
      "open navigation menu": "የአሰሳ ምናሌውን ይክፈቱ",
      "open notifications": "ማሳወቂያዎችን ይክፈቱ",
      "admin dashboard overview": "የአስተዳዳሪ ዳሽቦርድ አጠቃላይ እይታ",
      "employee clearance overview": "የሰራተኛ ክሊራንስ አጠቃላይ እይታ",
      "dashboard overview": "የዳሽቦርድ አጠቃላይ እይታ",
      "welcome to the hr dashboard overview.": "ወደ የሰው ሀብት ዳሽቦርድ አጠቃላይ እይታ እንኳን በደህና መጡ።",
      "finance dashboard overview": "የፋይናንስ ዳሽቦርድ አጠቃላይ እይታ",
      "my department": "የእኔ መምሪያ",
      "sport officer dashboard": "የስፖርት ኃላፊ ዳሽቦርድ",
      "sports management": "የስፖርት አስተዳደር",
      "manage sports-related employee clearance activities.": "ከስፖርት ጋር የተያያዙ የሰራተኞች ክሊራንስ ስራዎችን ያስተዳድሩ።",
      "review and process assigned clearance requests.": "የተመደቡ የክሊራንስ ጥያቄዎችን ይገምግሙ እና ያስኬዱ።",
      "view sports clearance activity and reports.": "የስፖርት ክሊራንስ እንቅስቃሴዎችንና ሪፖርቶችን ይመልከቱ።",
      "clearance status distribution": "የክሊራንስ ሁኔታ ስርጭት",
      "research & engagement activities": "የምርምርና ተሳትፎ እንቅስቃሴዎች",
      "manage research projects, community engagement activities, and monitor progress.": "የምርምር ፕሮጀክቶችንና የማህበረሰብ ተሳትፎ እንቅስቃሴዎችን ያስተዳድሩ እና እድገታቸውን ይከታተሉ።",
      "export report": "ሪፖርት ያውጡ",
      "view details": "ዝርዝሩን ይመልከቱ",
      "recent clearance activity": "የቅርብ ጊዜ የክሊራንስ እንቅስቃሴ",
      "view all": "ሁሉንም ይመልከቱ",
      "loading activity...": "እንቅስቃሴው በመጫን ላይ...",
      "refresh data": "መረጃውን ያድሱ",
      pending: "በመጠባበቅ ላይ",
      approved: "ጸድቋል",
      returned: "ተመልሷል",
      completed: "ተጠናቋል",
      "in progress": "በሂደት ላይ",
    },
    common: {
      welcome: "እንኳን ደህና መጡ",
      logout: "ውጣ",
      logOut: "ውጣ",
      live: "በቀጥታ",
      noNotifications: "እስካሁን ማሳወቂያ የለም።",
      viewAllNotifications: "ሁሉንም ማሳወቂያዎች ይመልከቱ",
      myProfile: "የእኔ መገለጫ",
    },
    chat: {
      welcome: "ሰላም! እኔ የባህር ዳር ዩኒቨርሲቲ የእገዛ ረዳት ነኝ። ስለ ስርዓቱ ወይም ስለ ሌላ ጥያቄዎ ይጠይቁኝ።",
      suggestedQuestions: [
        "የክሊራንስ ጥያቄ እንዴት እጀምራለሁ?",
        "የትኞቹ መምሪያዎች ንቁ ናቸው?",
        "የይለፍ ቃሌን ከረሳሁ ምን ላድርግ?",
      ],
      title: "የመስመር ላይ እገዛ ረዳት",
      newChat: "አዲስ ውይይት",
      askAnything: "ማንኛውንም ጥያቄ ይጠይቁ",
      aiConfigured: "AI ተዘጋጅቷል",
      systemHelpReady: "የዳታቤዝ እገዛ ዝግጁ ነው",
      connecting: "በመገናኘት ላይ...",
      thinking: "በማሰብ ላይ...",
      tryAgain: "እንደገና ይሞክሩ",
      tryAsking: "ከእነዚህ ይጠይቁ",
      limitedHelp: "የስርዓትና የዳታቤዝ ጥያቄዎች ይሰራሉ። አጠቃላይ የAI ምላሾች የሰርቨር API ቁልፍ ይፈልጋሉ።",
      questionLabel: "ረዳቱን ጥያቄ ይጠይቁ",
      questionPlaceholder: "ጥያቄዎን ይጻፉ...",
      sendQuestion: "ጥያቄውን ይላኩ",
      answerSource: "አጠቃላይ ጥያቄዎች በAI ሊመለሱ ይችላሉ። የቀጥታ መረጃ በፈቃድዎ መሠረት ከዳታቤዝ ይመጣል። የይለፍ ቃል ወይም የግል መለያ መረጃ አያጋሩ።",
      errors: {
        databaseUnavailable: "ዳታቤዙ በአሁኑ ጊዜ አይገኝም።",
        connectionFailed: "ከእገዛ ረዳቱ ጋር መገናኘት አልተቻለም። የኋላ ጫፍ ሰርቨሩ መስራቱን ያረጋግጡ።",
        invalidAnswer: "ረዳቱ ትክክለኛ ምላሽ አልሰጠም። እባክዎ እንደገና ይሞክሩ።",
        assistantUnavailable: "ረዳቱ በአሁኑ ጊዜ ምላሽ መስጠት አልቻለም። እባክዎ እንደገና ይሞክሩ።",
        invalidRequest: "ጥያቄውን ማስኬድ አልተቻለም። እባክዎ ጥያቄዎን አረጋግጠው እንደገና ይሞክሩ።",
        notConfigured: "አጠቃላይ የAI ምላሾች አልተዘጋጁም። የስርዓት መረጃና የዳታቤዝ ምላሾች ግን ይገኛሉ።",
      },
    },
    login: {
      pageSystem: "የመግቢያ ገጽ ስርዓት",
      emailUsername: "ኢሜይል / የተጠቃሚ ስም",
      password: "የይለፍ ቃል",
      enterPassword: "የይለፍ ቃል ያስገቡ",
      showPassword: "የይለፍ ቃሉን አሳይ",
      hidePassword: "የይለፍ ቃሉን ደብቅ",
      rememberMe: "አስታውሰኝ",
      forgotPassword: "የይለፍ ቃልዎን ረሱ?",
      forgotPasswordTitle: "የይለፍ ቃልዎን ያድሱ",
      forgotPasswordDescription: "የሰራተኛ መለያ ቁጥርዎን፣ የተጠቃሚ ስምዎን ወይም በመለያዎ ላይ የተመዘገበውን ኢሜይል ያስገቡ። የአንድ ጊዜ ኮድ ወደተመዘገበው ስልክ በSMS ይላካል።",
      recoveryIdentifier: "የሰራተኛ መለያ ቁጥር፣ የተጠቃሚ ስም ወይም ኢሜይል (Gmail)",
      requestOtp: "የማረጋገጫ ኮድ ላክ",
      sendingOtp: "ኮዱን በመላክ ላይ...",
      otpRequestReceived: "ንቁ መለያ ከተገኘ ኮድ ወደተመዘገበው ስልክ ይላካል። ኮዱ በ5 ደቂቃ ውስጥ ጊዜው ያልፋል። ካልደረሰ ከICT ጋር ይገናኙ።",
      otpLabel: "ባለ6 አሃዝ የማረጋገጫ ኮድ",
      verifyOtp: "ኮዱን አረጋግጥ",
      verifyingOtp: "ኮዱን በማረጋገጥ ላይ...",
      otpVerified: "ስልኩ ተረጋግጧል። አዲስ የይለፍ ቃል ይምረጡ።",
      changeRecoveryIdentifier: "ሌላ መለያ ቁጥር፣ የተጠቃሚ ስም ወይም ኢሜይል ይጠቀሙ",
      invalidRecoveryIdentifier: "ትክክለኛ የመለያ ቁጥር፣ የተጠቃሚ ስም ወይም ኢሜይል ያስገቡ።",
      invalidOtp: "ኮዱ ወይም የማረጋገጫ ጊዜው ልክ ያልሆነ ወይም ያለፈ ነው። አዲስ ኮድ ይጠይቁ።",
      backToLogin: "ወደ መግቢያ ተመለስ",
      resetPasswordTitle: "አዲስ የይለፍ ቃል ይምረጡ",
      newPassword: "አዲስ የይለፍ ቃል",
      confirmNewPassword: "አዲሱን የይለፍ ቃል ያረጋግጡ",
      resetPassword: "የይለፍ ቃሉን አድስ",
      resettingPassword: "የይለፍ ቃሉን በማደስ ላይ...",
      passwordResetSuccess: "የይለፍ ቃልዎ ተቀይሯል። በአዲሱ የይለፍ ቃል ይግቡ።",
      passwordsDoNotMatch: "የይለፍ ቃሎቹ አይዛመዱም።",
      passwordRequirements: "ቢያንስ 8 ቁምፊ ያለውና የስርዓቱን የደህንነት መስፈርቶች የሚያሟላ የይለፍ ቃል ይጠቀሙ።",
      smsServiceUnavailable: "የSMS የይለፍ ቃል ማደሻ አልተዘጋጀም። እባክዎ የአይሲቲ ዳይሬክቶሬትን ያግኙ።",
      recoveryRateLimited: "ብዙ የማደሻ ጥያቄዎች ቀርበዋል። እንደገና ከመሞከርዎ በፊት 15 ደቂቃ ይጠብቁ።",
      passwordRecoveryError: "ጥያቄዎን ማስኬድ አልተቻለም። እንደገና ይሞክሩ ወይም የአይሲቲ ዳይሬክቶሬትን ያግኙ።",
      signingIn: "በመግባት ላይ...",
      login: "ግባ",
      noAccount: "መለያ የለዎትም?",
      contactIct: "የአይሲቲ ዳይሬክቶሬትን ያግኙ",
      supportTitle: "የአይሲቲና የመግቢያ ድጋፍ",
      supportDescription: "ለመለያ ወይም ለመግቢያ እገዛ የዩኒቨርሲቲውን የክሊራንስ ድጋፍ ማዕከል ያግኙ።",
      closeSupport: "የድጋፍ ዝርዝሩን ዝጋ",
      wrongPassword: "የይለፍ ቃሉ ትክክል አይደለም። እባክዎ የመግቢያ መረጃዎን ያረጋግጡ።",
      loginFailed: "መግባት አልተቻለም። እባክዎ የመግቢያ መረጃዎን ያረጋግጡ።",
      backendUnavailable: "የኋላ ጫፍ ሰርቨሩ አይገኝም። የAPI አገልግሎቱን አስነስተው እንደገና ይሞክሩ።",
      timeout: "የመግቢያ ሰርቨሩ በጊዜው ምላሽ አልሰጠም። የኋላ ጫፍ ሰርቨሩና ዳታቤዙ መስራታቸውን አረጋግጠው እንደገና ይሞክሩ።",
      serverError: "የሰርቨር ስህተት ተፈጥሯል። እባክዎ እንደገና ይሞክሩ።",
    },
  },
  links: [
    { name: "መነሻ", path: "/home", description: "የባህር ዳር ዩኒቨርሲቲ የሰራተኞች ክሊራንስ መነሻ ገጽ።" },
    { name: "ስለ እኛ", path: "/about", description: "ስለ ባህር ዳር ዩኒቨርሲቲ።" },
    { name: "አገልግሎቶች", path: "/services", description: "የዲጂታል ክሊራንስ አገልግሎቶች።" },
    { name: "መመሪያዎች", path: "/instructions", description: "የክሊራንስ መመሪያዎች።" },
    { name: "አግኙን", path: "/contact", description: "የክሊራንስ ድጋፍን ያግኙ።" },
  ],
  footer: {
    university: "ባህር ዳር ዩኒቨርሲቲ",
    slogan: "ለተሻለ ነገ የእውቀት ማዕከል",
    description: "ባህር ዳር ዩኒቨርሲቲ በኢትዮጵያ የሚገኝ በትምህርት፣ በምርምር እና በማህበረሰብ አገልግሎት የላቀ ተቋም ነው።",
    supportTitle: "ፈጣን እገዛ",
    quickLinksTitle: "ፈጣን አገናኞች",
    quickLinks: ["መነሻ", "ስለ እኛ", "አገልግሎቶች", "መመሪያዎች", "አግኙን"],
    contactTitle: "ያግኙን",
    ictDirectorate: "የአይሲቲ ዳይሬክቶሬት",
    mainCampus: "ዋናው ካምፓስ፣ ባህር ዳር፣ ኢትዮጵያ",
    followUs: "ይከተሉን",
    mottoFirst: "በጋራ ለ",
    mottoSecond: "ዘመናዊ ባህር ዳር ዩኒቨርሲቲ",
    copyright: "© 2026 ባህር ዳር ዩኒቨርሲቲ። መብቱ በሙሉ የተጠበቀ ነው።",
    developer: "በአይሲቲ ዳይሬክቶሬት የተነደፈና የተሰራ",
    supportItems: [
      { label: "የተጠቃሚ መመሪያ", content: "ወደ ባህር ዳር ዩኒቨርሲቲ የሰራተኞች ክሊራንስ ስርዓት እንኳን በደህና መጡ። ይህ መመሪያ መግባትን፣ የክሊራንስ ጥያቄ ማቅረብን፣ የመምሪያዎችን ማጽደቅ መከታተልን እና ዲጂታል ሰርተፍኬት ማውረድን ያብራራል።" },
      { label: "ተደጋጋሚ ጥያቄዎች", content: "ጥ: ክሊራንስ ለማጠናቀቅ ምን ያህል ጊዜ ይወስዳል?\nመ: በመምሪያዎች ምላሽ መስጠት ይወሰናል፤ ብዙውን ጊዜ ከ1 እስከ 3 የስራ ቀናት ይወስዳል።\n\nጥ: መምሪያ ጥያቄዬን ከመለሰ ምን ላድርግ?\nመ: ማስተካከል የሚጠይቀውን አስተያየት ያገኛሉ።" },
      { label: "የድጋፍ ማዕከል", content: "የቴክኒክ ድጋፍ ከፈለጉ ict@bdu.edu.et ላይ ያግኙን ወይም ከሰኞ እስከ ዓርብ በስራ ሰዓት የካምፓስ ስልክ መስመርን ይደውሉ።" },
      { label: "የግላዊነት መመሪያ", content: "የግልና የስራ መረጃዎችን በተቋማዊ የደህንነት መመዘኛዎች እንጠብቃለን። መረጃዎች ለዩኒቨርሲቲው የክሊራንስ አስተዳደር ስራ ይውላሉ።" },
      { label: "የአጠቃቀም ውሎች", content: "ይህን ፖርታል በመጠቀም ሰራተኞችና ኃላፊዎች የባህር ዳር ዩኒቨርሲቲን የዲጂታል አስተዳደርና የመረጃ ደህንነት መመሪያዎች ለመከተል ይስማማሉ።" },
    ],
    goToPage: "ወደ ገጹ ይሂዱ",
    close: "ዝጋ",
  },
  home: {
    heroTitle: "የባህር ዳር ዩኒቨርሲቲ የሰራተኞች ክሊራንስ ስርዓት",
    featuresEyebrow: "የባህር ዳር ዩኒቨርሲቲ የሰራተኞች ፖርታል",
    featuresTitle: "ዋና ዋና አገልግሎቶች",
    featuresSubtitle: "ለሰራተኞች፣ ለኃላፊዎች እና ለማጽደቅ ክፍሎች ግልጽ የዲጂታል ስራ ሂደት።",
    features: [
      { title: "የተለያዩ የተጠቃሚ ዳሽቦርዶች", description: "ለአስተዳዳሪዎች፣ ለመምሪያ ኃላፊዎች፣ ለሰው ሀብት እና ለሰራተኞች የተዘጋጁ ገጾች።", detail: "እያንዳንዱ የተጠቃሚ ሚና ከስራው ጋር የሚዛመዱ መሳሪያዎችንና ማጽደቆችን በግልጽ ፈቃድ ያገኛል።", badge: "ዳሽቦርዶች", items: ["አስተዳዳሪ", "ሰራተኛ", "ቤተ መጻሕፍት", "ፋይናንስ", "ንብረት", "አይሲቲ", "ሰው ሀብት", "አካዳሚክ"] },
      { title: "ራስ-ሰር የስራ ሂደት", description: "በሁሉም መምሪያዎች የክሊራንስ ሂደትን በቅጽበት ይከታተሉ።", detail: "እያንዳንዱ ውሳኔ ተመዝግቦ ለሰራተኛው የሚታይ ሲሆን ጥያቄው በተቋሙ የስራ ቅደም ተከተል ይጓዛል።", badge: "የስራ ሂደት", items: ["ሰራተኛው ጥያቄ ያቀርባል", "መምሪያው ይገመግማል", "ቤተ መጻሕፍትና ፋይናንስ ያጸድቃሉ", "ንብረትና አይሲቲ ያረጋግጣሉ", "አካዳሚክና ሰው ሀብት ያጠናቅቃሉ", "ሰርተፍኬት ይዘጋጃል"] },
      { title: "ደህንነቱ የተጠበቀና የተረጋገጠ", description: "ዲጂታል ሰርተፍኬቶችና የኦዲት መዝገቦች ያሉት ደህንነቱ የተጠበቀ ስርዓት።", detail: "ዲጂታል መዝገቦች፣ የማጽደቅ ታሪክ እና የሰርተፍኬት ማረጋገጫ ለእያንዳንዱ ክሊራንስ አስተማማኝ መዝገብ ይፈጥራሉ።", badge: "ደህንነት" },
    ],
    workflowTitle: "እንዴት ይሰራል?",
    workflowSubtitle: "ቀላል፣ ግልጽ እና በሶስት ደረጃዎች የተደራጀ የክሊራንስ ሂደት።",
    steps: [
      { title: "ጥያቄ ማቅረብ", description: "ሰራተኛው አስፈላጊውን መረጃ በማስገባት ክሊራንስ ይጀምራል።", detail: "ይግቡ፣ የስራ ዝርዝሮችንና የክሊራንስ ምክንያትን ያስገቡ፣ ከዚያም ሂደቱን ለመጀመር ጥያቄውን ያቅርቡ።", action: "ወደ መግቢያ ይሂዱ" },
      { title: "የመምሪያዎች ማጽደቅ", description: "ኃላፊዎች ጥያቄውን በቅደም ተከተል ይገምግማሉ እና ያጸድቃሉ።", detail: "የመምሪያ ኃላፊዎች፣ ቤተ መጻሕፍት፣ ፋይናንስ፣ ንብረት፣ አይሲቲ፣ አካዳሚክ፣ ሰው ሀብት እና አስተዳደር ጥያቄውን በተከታታይ ይመረምራሉ።", action: "መመሪያዎችን ያንብቡ" },
      { title: "የመጨረሻ ሰርተፍኬት", description: "ሰራተኛው የተረጋገጠ ዲጂታል ሰርተፍኬት ይቀበላል።", detail: "ሁሉም አስፈላጊ ማጽደቆች ሲጠናቀቁ ለማውረድና ለማረጋገጥ የተፈረመ ዲጂታል የክሊራንስ ሰርተፍኬት ይዘጋጃል።", action: "ግብተው ይመልከቱ" },
    ],
    stepDetails: "ዝርዝሩን ለማየት ይጫኑ",
    continue: "ቀጥል",
    galleryTitle: "የካምፓስ ምስሎች",
    gallerySubtitle: "የባህር ዳር ዩኒቨርሲቲን ተቋማትና የካምፓስ ህይወት ይመልከቱ።",
    gallery: ["ዋናው ካምፓስ", "የቤተ መጻሕፍት ህንጻ", "የአስተዳደር ማዕከል", "የተማሪዎች ማዕከል", "የካምፓስ አካባቢ", "የምሽት እይታ"],
    ctaTitle: "ለመጀመር ዝግጁ ነዎት?",
    ctaSubtitle: "አሁን ወደ ይፋዊው የሰራተኞች ክሊራንስ ስርዓት ይግቡ።",
    ctaButton: "ወደ ስርዓቱ ይግቡ",
    viewDetails: "ዝርዝሩን ይመልከቱ",
    securityNote: "የተቋሙ የኦዲት መዝገቦች እያንዳንዱን የክሊራንስ ሂደት ይጠብቃሉ።",
    noRecord: "ተዛማጅ መዝገብ አልተገኘም። የሰራተኛ መለያ ቁጥሩን አረጋግጠው እንደገና ይሞክሩ።",
    goToSlide: "ወደ ምስል ይሂዱ",
  },
  services: {
    eyebrow: "የክሊራንስ ፖርታል",
    title: "አጠቃላይ የክሊራንስ አገልግሎቶች",
    description: "የስራ ማቋረጫ ክሊራንስ ሂደትዎን ለመጀመር ወይም ለማስተዳደር ከታች ያለውን የአገልግሎት ካርድ ይምረጡ።",
    status: {
      completed: "ተጠናቋል",
      inProgress: "በሂደት ላይ",
      pending: "በመጠባበቅ ላይ",
      available: "ዝግጁ",
    },
    selected: "ተመርጧል",
    manageService: "አገልግሎቱን ያስተዳድሩ",
    copyright: "ባህር ዳር ዩኒቨርሲቲ። መብቱ በሙሉ የተጠበቀ ነው።",
    cards: {
      hr: {
        title: "የሰው ሀብት ክሊራንስ",
        description: "የሰራተኛ የመጨረሻ ክፍያን፣ የስራ መልቀቂያ ማጽደቅን እና የመውጫ ቃለ መጠይቅን ያስተዳድሩ።",
      },
      finance: {
        title: "የፋይናንስ ክሊራንስ",
        description: "ያልተከፈሉ ብድሮችን፣ የጉዞ ቅድመ ክፍያዎችን፣ የመጨረሻ ደመወዝን እና አበሎችን ያጣሩ።",
      },
      library: {
        title: "የቤተ መጻሕፍት ክሊራንስ",
        description: "የተዋሱ መጻሕፍትን ይመልሱ፣ ያልተከፈሉ ክፍያዎችን ይፈቱ እና የቤተ መጻሕፍት ሂሳብዎን ይዝጉ።",
      },
      sport: {
        title: "የስፖርት ክሊራንስ",
        description: "የስፖርት ቁሳቁሶችን ይመልሱ፣ ግዴታዎችን ይወጡ እና የስፖርት ዳይሬክቶሬት ክሊራንስዎን ያጠናቅቁ።",
      },
      ict: {
        title: "የአይሲቲ ክሊራንስ",
        description: "የተመደቡልዎትን የቴክኖሎጂ መሳሪያዎች (ላፕቶፕና ተጨማሪ ዕቃዎች) ያስረክቡ እና የዶሜይን መለያዎችን ያቦዝኑ።",
      },
      property: {
        title: "የንብረት ክሊራንስ",
        description: "የቢሮ መሳሪያዎችን፣ ቁልፎችን፣ የቤት ዕቃዎችን እና የተቋሙን ንብረቶች መመለስዎን ያረጋግጡ።",
      },
      department: {
        title: "የመምሪያ ክሊራንስ",
        description: "በሂደት ላይ ያሉ ፕሮጀክቶችንና ፋይሎችን ያስረክቡ እና የመምሪያ ኃላፊውን ማጽደቅ ያግኙ።",
      },
      security: {
        title: "የደህንነት ክሊራንስ",
        description: "የመታወቂያ መግቢያ ካርዶችን ያቦዝኑ፣ የተሽከርካሪ ፈቃዶችን ይመልሱ እና የተቋሙን መውጫ ፈቃድ ያግኙ።",
      },
      support: {
        title: "ተጨማሪ ድጋፍ",
        description: "ልዩ ጥያቄዎችን ያቅርቡ ወይም ከዩኒቨርሲቲው አስተዳደር ድጋፍ ጋር ልዩ ሁኔታዎችን ይፍቱ።",
      },
    },
  },
  contact: {
    title: "ያግኙን",
    intro: "ስለ ሰራተኛ ክሊራንስ ሂደት ጥያቄ አለዎት? በቀጥታ የመገኛ መረጃ፣ የድጋፍ ምድቦችና የእገዛ ማዕከል አገልግሎቶች ሊያግዙዎት ዝግጁ ናቸው።",
    helpdeskSupport: "የባህር ዳር ዩኒቨርሲቲ የእገዛ ማዕከል",
    officesOpenNow: "ቢሮዎች አሁን ክፍት ናቸው",
    officesClosed: "ቢሮዎች ዝግ ናቸው",
    supportCenterTitle: "የክሊራንስ ድጋፍ ማዕከል",
    supportCenterDescription: "ለባህር ዳር ዩኒቨርሲቲ ሰራተኞች የስራ ማቋረጥና የክሊራንስ ሂደቶች በቀጥታ ለመገናኘት የሚያስችሉ መንገዶች።",
    mainCampusHq: "ዋናው ካምፓስ",
    clearanceOfficeAddress: "የሰራተኛ ክሊራንስ ቢሮ፣ ባህር ዳር፣ ኢትዮጵያ",
    hotlineExtension: "የእገዛ ስልክና ተጨማሪ መስመር",
    officialEmail: "ይፋዊ ኢሜይል",
    copyEmailAddress: "የኢሜይል አድራሻውን ቅዳ",
    copied: "ተቀድቷል",
    copy: "ቅዳ",
    departmentExtensions: "የዋና ዋና መምሪያዎች ተጨማሪ ስልክ መስመሮች",
    extensionPrefix: "ተጨማሪ ስልክ መስመር",
    departments: {
      library: "የቤተ መጻሕፍት ክፍል",
      property: "የንብረትና መጋዘን ክፍል",
      finance: "የፋይናንስ መምሪያ",
      hr: "የሰው ሀብት ዳይሬክቶሬት",
    },
    operatingHours: "ከሰኞ እስከ ዓርብ (ከጠዋቱ 2:00 እስከ 10:30 የኢትዮጵያ ሰዓት)",
    sendMessage: "መልዕክት ይላኩ",
    supportTeamTitle: "የድጋፍ ቡድኑን ያግኙ",
    inquiryDescription: "ስለ ክሊራንስ ሂደትዎ ዝርዝር ጥያቄ ይላኩልን፤ በፍጥነት ምላሽ እንሰጣለን።",
    fields: {
      fullName: "ሙሉ ስም",
      employeeId: "የሰራተኛ መለያ ቁጥር",
      emailAddress: "የኢሜይል አድራሻ",
      subject: "ርዕስ / የጉዳይ አይነት",
      category: "ምድብ",
      detailedMessage: "ዝርዝር መልዕክት",
    },
    placeholders: {
      fullName: "ለምሳሌ፡ ዶ/ር አበበ ከበደ",
      employeeId: "ለምሳሌ፡ BDU/EMP/1024",
      subject: "ርዕስ ይምረጡ",
      category: "ምድብ ይምረጡ",
      message: "ጥያቄዎን፣ የንብረት መመለሻ ዝርዝርን ወይም የመምሪያ ጉዳይን ይግለጹ...",
    },
    subjectOptions: {
      general: "አጠቃላይ ጥያቄ",
      technical: "የቴክኒክ ችግር",
      delay: "የክሊራንስ መዘግየት",
    },
    supportCategoriesTitle: "የድጋፍ ምድቦች",
    supportCategories: {
      application: "የክሊራንስ ማመልከቻ",
      status: "የክሊራንስ ሁኔታ",
      document: "የሰነድ ችግር",
      approval: "የቢሮ ማጽደቅ",
      account: "መግቢያ / መለያ",
      technical: "የቴክኒክ ችግር",
      other: "ሌላ",
    },
    faqTitle: "ተደጋጋሚ ጥያቄዎች",
    faqs: [
      {
        question: "ክሊራንስን እንዴት እጀምራለሁ?",
        answer: "ወደ ስርዓቱ ይግቡ፣ የሰራተኛ መለያዎን ይጠቀሙ እና አስፈላጊ ሰነዶችን አያይዘው የክሊራንስ ማመልከቻዎን ያቅርቡ።",
      },
      {
        question: "የክሊራንስ ሁኔታዬን እንዴት መከታተል እችላለሁ?",
        answer: "ወደ ሰራተኛ መለያዎ ይግቡና የክሊራንስ ሁኔታ ገጹን ይክፈቱ፤ የእያንዳንዱን ኃላፊነት የሚወስድ ቢሮና የማጽደቅ ሁኔታውን ያያሉ።",
      },
      {
        question: "ምን ሰነዶች ያስፈልጋሉ?",
        answer: "የሚያስፈልጉ ሰነዶች እንደ ክሊራንስ ሁኔታዎ ይለያያሉ። የመመሪያዎችን ገጽ ይመልከቱና እያንዳንዱ ቢሮ የጠየቀውን ሰነድ ግልጽ ቅጂ ይጫኑ።",
      },
      {
        question: "ቢሮ ክሊራንስዬን ከመለሰው ምን ላድርግ?",
        answer: "የቢሮውን አስተያየት ያንብቡ፣ ችግሩን ያስተካክሉና አስፈላጊውን ሰነድ እንደገና ያቅርቡ። ስለ መመለሱ ማብራሪያ ከፈለጉ የድጋፍ ቡድኑን ያግኙ።",
      },
      {
        question: "የክሊራንስ ሂደቱ ምን ያህል ጊዜ ይወስዳል?",
        answer: "የሂደቱ ጊዜ በኃላፊነት በሚወስዱ ቢሮዎችና በሰነዶች ሙሉነት ላይ ይመሰረታል። በአብዛኛው አካላዊ ንብረቶች ከተመለሱ በኋላ ከ2 እስከ 5 የስራ ቀናት ይወስዳል። ካመለከቱ በኋላ ሂደቱን በመስመር ላይ መከታተል ይችላሉ።",
      },
    ],
    viewGuidelines: "ሁሉንም መመሪያዎች ይመልከቱ",
    ourLocation: "የቢሮው አድራሻ",
    locationDescription: "ቀጥተኛ የቢሮ እገዛ ለማግኘት ባህር ዳር ዩኒቨርሲቲ ዋናው ካምፓስ ይጎብኙ።",
    getDirections: "በካርታ አቅጣጫ ይመልከቱ",
    mapSupportCenter: "የባህር ዳር ዩኒቨርሲቲ - ዋናው ካምፓስ የድጋፍ ማዕከል",
    importantNotice: "አስፈላጊ ማሳሰቢያ፡",
    importantNoticeDescription: "አስቸኳይ የክሊራንስ እገዳ ወይም የመምሪያ የአስቸኳይ ማጽደቅ ካለ፣ በስራ ሰዓት በቀጥታ ኃላፊውን ያግኙ ወይም ጉዳዩን በድጋፍ ቅጹ ያቅርቡ።",
    submitSuccess: "መልዕክትዎ ደርሶናል። የሰራተኛ ክሊራንስ ድጋፍ ቢሮ በስራ ሰዓት በኢሜይልዎ ያነጋግርዎታል።",
    copyright: "ባህር ዳር ዩኒቨርሲቲ። መብቱ በሙሉ የተጠበቀ ነው።",
  },
  instructions: {
    title: "የክሊራንስ መመሪያዎች",
    intro: "የሰራተኛ ክሊራንስ ሂደትዎን በቀላሉና በተሳካ ሁኔታ ለማጠናቀቅ እነዚህን ደረጃዎች ይከተሉ። ዝርዝር መመሪያ ለማየት ከታች ያለውን ደረጃ ወይም ቢሮ ይጫኑ።",
    startClearance: "ክሊራንስ ይጀምሩ",
    printInstructions: "መመሪያዎቹን ያትሙ",
    guideAndSteps: "መመሪያና ደረጃዎች",
    stepsTitle: "ክሊራንስዎን ለማጠናቀቅ የሚከተሉ ደረጃዎች",
    stepHint: "ዝርዝሩን ለማየት ማንኛውንም የደረጃ ካርድ ይጫኑ",
    clickToViewGuidelines: "መመሪያውን ለማየት ይጫኑ",
    selectedStepGuidance: "ለተመረጠው ደረጃ መመሪያ",
    close: "ዝጋ",
    steps: [
      {
        label: "ይግቡ",
        title: "ደረጃ 1፡ ወደ መለያዎ ይግቡ",
        description: "በአይሲቲ መምሪያ የተሰጠዎትን ይፋዊ የዩኒቨርሲቲ ሰራተኛ መግቢያ መረጃ (የተጠቃሚ ስምና የይለፍ ቃል) ይጠቀሙ። መግባት ካልቻሉ የይለፍ ቃል መመለሻውን ይጠቀሙ ወይም የአይሲቲ ድጋፍን ያግኙ።",
      },
      {
        label: "ክሊራንስ ይጀምሩ",
        title: "ደረጃ 2፡ የክሊራንስ ጥያቄ ይጀምሩ",
        description: "ወደ ዳሽቦርድዎ የጎን ምናሌ ይሂዱና «የእኔ ክሊራንስ» የሚለውን ይጫኑ። ይፋዊ የክሊራንስ ሂደትዎን ለመጀመር «አዲስ ክሊራንስ ይጀምሩ» የሚለውን ይምረጡ።",
      },
      {
        label: "መረጃ ይሙሉ",
        title: "ደረጃ 3፡ አስፈላጊውን መረጃ ይሙሉ",
        description: "ትክክለኛ የግል መረጃዎን፣ የክሊራንስ ምክንያትዎን (ስራ መልቀቅ፣ ጡረታ፣ የውል ጊዜ ማብቃት ወዘተ) እና ለርክክብ የሚያስፈልግ የመገኛ መረጃ ያስገቡ።",
      },
      {
        label: "ማመልከቻ ያስገቡ",
        title: "ደረጃ 4፡ ማመልከቻውን ያስገቡ",
        description: "ያስገቡትን መረጃ በጥንቃቄ ይከልሱ። ከማረጋገጡ በኋላ ማመልከቻዎን ያስገቡ። ከተላከ በኋላ አንዳንድ መስኮችን በቀጥታ ማስተካከል እንደማይቻል ያስታውሱ።",
      },
      {
        label: "የቢሮ ግምገማ",
        title: "ደረጃ 5፡ የቢሮ ግምገማና ማረጋገጫ",
        description: "ጥያቄዎ በራስ-ሰር ወደ መምሪያ ኃላፊ፣ የአካዳሚክ ኃላፊ፣ ፋይናንስ፣ ቤተ መጻሕፍት፣ ንብረት፣ ስፖርት፣ ሰው ሀብትና አስተዳደር ቢሮዎች ይላካል። እያንዳንዱ ቢሮ ያልተወጡ ግዴታዎች እንዳሉ ያረጋግጣል።",
      },
      {
        label: "ሁኔታን ይከታተሉ",
        title: "ደረጃ 6፡ ሁኔታውን በቅጽበት ይከታተሉ",
        description: "በዳሽቦርድዎ ያለውን የሁኔታ መከታተያ ይመልከቱ። ለእያንዳንዱ መምሪያ በመጠባበቅ ላይ፣ ጸድቋል ወይም ከአስተያየት ጋር ተመልሷል የሚሉ ወቅታዊ ሁኔታዎችን ያያሉ።",
      },
      {
        label: "ተጠናቋል",
        title: "ደረጃ 7፡ ክሊራንሱ ተጠናቋል",
        description: "ሁሉም ተሳታፊ ቢሮዎች ከጸደቁ በኋላ የክሊራንስ ሁኔታዎ «ተጠናቋል» ይሆናል። ይፋዊ የተፈረመበትን የክሊራንስ ማረጋገጫ ማውረድ ወይም ማተም ይችላሉ።",
      },
    ],
    website: {
      eyebrow: "ይፋዊ ድረ-ገጽ",
      title: "የባህር ዳር ዩኒቨርሲቲን ይፈልጉ",
      badge: "የBDU ድረ-ገጽ",
      searchPlaceholder: "በባህር ዳር ዩኒቨርሲቲ ድረ-ገጽ ይፈልጉ...",
      noResults: "የሚፈልጉትን የBDU ድረ-ገጽ ውጤት ማግኘት አልተቻለም።",
      items: [
        { title: "የባህር ዳር ዩኒቨርሲቲ መነሻ ገጽ", description: "ይፋዊ የዩኒቨርሲቲ መነሻ ገጽና አጠቃላይ መረጃ።" },
        { title: "ስለ ባህር ዳር ዩኒቨርሲቲ", description: "የተቋሙ ታሪክ፣ ተልዕኮና የዩኒቨርሲቲው መገለጫ።" },
        { title: "የሳይንስ ኮሌጅ", description: "በዩኒቨርሲቲው ያሉ የትምህርት ክፍሎችና ፕሮግራሞች።" },
        { title: "ምርምርና አካዳሚክ", description: "የትምህርት ፕሮግራሞች፣ ምርምርና የዩኒቨርሲቲ አገልግሎቶች።" },
        { title: "መገናኛና ድጋፍ", description: "የዩኒቨርሲቲው የመገናኛና የቢሮ አድራሻ መረጃ።" },
      ],
    },
    documents: {
      title: "አስፈላጊ ሰነዶች",
      items: [
        "የሰራተኛ መታወቂያ ካርድ (ቅጂ)",
        "የስራ መልቀቂያ/ማቋረጫ ደብዳቤ (አስፈላጊ ከሆነ)",
        "የመምሪያ ክሊራንስ ቅጽ (አስፈላጊ ከሆነ)",
        "በተወሰኑ ቢሮዎች የሚጠየቅ ሌላ ማንኛውም ሰነድ",
      ],
      reminder: "ከማስገባትዎ በፊት ሁሉም ሰነዶች ግልጽና ትክክለኛ መሆናቸውን ያረጋግጡ።",
    },
    notes: {
      title: "አስፈላጊ ማስታወሻዎች",
      items: [
        "ትክክለኛና የተሟላ መረጃ ያቅርቡ።",
        "ሁሉንም አስፈላጊ ሰነዶች በጊዜው ያስገቡ።",
        "ሁሉም ቢሮዎች እስኪያጸድቁ ድረስ ክሊራንሱ አይጠናቀቅም።",
        "የክሊራንስ ሁኔታዎን በየጊዜው ይከታተሉ።",
        "በእያንዳንዱ ደረጃ ማሳወቂያ ይደርስዎታል።",
        "ማንኛውም ችግር ካጋጠምዎ የድጋፍ ቡድኑን ያግኙ።",
      ],
    },
    offices: {
      title: "በክሊራንስ ሂደቱ የሚሳተፉ ቢሮዎች",
      hint: "የእያንዳንዱን ቢሮ የክሊራንስ ሚና ለማየት ከታች ይጫኑ፦",
      detailsLabel: "ዝርዝር",
      deptHead: {
        name: "የመምሪያ ኃላፊ",
        summary: "የመምሪያ ስራዎችና ርክክብ",
        description: "የመምሪያ ግዴታዎችን፣ የማስተማር/የስራ ጫና ርክክብን፣ የቢሮ ርክክብንና የውስጥ መምሪያ ኃላፊነቶችን ይገመግማል።",
      },
      academic: {
        name: "የአካዳሚክ ኃላፊ",
        summary: "የአካዳሚክ ጉዳዮችና የፋኩልቲ ክሊራንስ",
        description: "ሁሉም የአካዳሚክ ስራዎች፣ የውጤት ማስገባት፣ ፈተናዎችና የፋኩልቲ መስፈርቶች መሟላታቸውን ያረጋግጣል።",
      },
      finance: {
        name: "የፋይናንስ ቢሮ",
        summary: "የፋይናንስ ክሊራንስና ሒሳብ ማወራረድ",
        description: "የፋይናንስ ክሊራንስን፣ የደመወዝ ቅድመ ክፍያን፣ ብድሮችን፣ የውሎ አበሎችንና ሌሎች የፋይናንስ ግዴታዎችን ያረጋግጣል።",
      },
      library: {
        name: "ቤተ መጻሕፍት",
        summary: "የቤተ መጻሕፍት ዕቃዎች ክሊራንስ",
        description: "የተዋሱ መጻሕፍት፣ መጽሔቶች ወይም ሌሎች የሚዲያ ዕቃዎች መመለሳቸውንና በጥሩ ሁኔታ መሆናቸውን ያረጋግጣል።",
      },
      property: {
        name: "ንብረት/አላቂ ዕቃዎች",
        summary: "የዩኒቨርሲቲ ንብረትና ዕቃዎች ክሊራንስ",
        description: "ለሰራተኛው የተመደቡ የዩኒቨርሲቲ ንብረቶች፣ የቢሮ ቁልፎች፣ የቤት ዕቃዎች፣ ላፕቶፖችና መሳሪያዎች መመለሳቸውን ይቆጣጠራል።",
      },
      sport: {
        name: "የስፖርት ኃላፊ",
        summary: "የስፖርት ዕቃዎችና መገልገያዎች ክሊራንስ",
        description: "ከመጨረሻው ክሊራንስ በፊት የስፖርት ዕቃዎችን፣ ዩኒፎርሞችን፣ የመገልገያ ግዴታዎችንና ከስፖርት ጋር የተያያዙ ኃላፊነቶችን ያረጋግጣል።",
      },
      hr: {
        name: "የሰው ሀብት",
        summary: "የሰው ሀብት መዝገቦችና አስተዳደር",
        description: "የሰራተኛ ፋይሎችን፣ የመገኘት መዝገቦችንና የአገልግሎት ስምምነቶችን ይገመግማል፤ የስራ ማቋረጥ/መልቀቂያ ሰነዶችን ያጠናቅቃል።",
      },
      admin: {
        name: "አስተዳደር",
        summary: "አጠቃላይ አስተዳደራዊ ክሊራንስ",
        description: "አጠቃላይ አስተዳደራዊ ማጽደቆችን፣ ካስፈለገ የካምፓስ መኖሪያ ቤት ክሊራንስንና የተቋሙን ደንቦች መከተል ያስተዳድራል።",
      },
    },
    faqTitle: "ተደጋጋሚ ጥያቄዎች",
    faqSearchPlaceholder: "ጥያቄዎችን ይፈልጉ...",
    noFaqResults: "የሚዛመድ ጥያቄ አልተገኘም።",
    faqs: [
      { question: "ክሊራንስን እንዴት እጀምራለሁ?", answer: "ወደ መለያዎ ይግቡ፣ ወደ «የእኔ ክሊራንስ» ይሂዱና «አዲስ ክሊራንስ ይጀምሩ» የሚለውን ይጫኑ።" },
      { question: "ቢሮ ክሊራንስዬን ካልተቀበለው ምን ላድርግ?", answer: "ቢሮው የሰጠውን አስተያየት ይመልከቱ፣ ችግሩን ያስተካክሉ ወይም የተጠየቀውን ሰነድ ያቅርቡና እንደገና ያስገቡ።" },
      { question: "የክሊራንስ ሁኔታዬን እንዴት መከታተል እችላለሁ?", answer: "በዳሽቦርድዎ ውስጥ ባለው የመከታተያ ክፍል የክሊራንስዎን ወቅታዊ ሁኔታ በቀጥታ ማየት ይችላሉ።" },
      { question: "የክሊራንስ ሂደቱ ምን ያህል ጊዜ ይወስዳል?", answer: "እንደየቢሮዎቹ ምላሽ ፍጥነት ብዙውን ጊዜ ከ3 እስከ 5 የስራ ቀናት ይወስዳል።" },
      { question: "ምን ሰነዶች ያስፈልጋሉ?", answer: "የሰራተኛ መታወቂያ ቅጂ፣ የመምሪያ ክሊራንስ ቅጾችና እንደ ሁኔታው የስራ ማቋረጥ/መልቀቂያ ሰነዶች ያስፈልጋሉ።" },
      { question: "ለድጋፍ ማንን ማግኘት እችላለሁ?", answer: "በ«ያግኙን» ገጽ ወይም clearance@bdu.edu.et ላይ በኢሜይል የድጋፍ ቡድኑን ማግኘት ይችላሉ።" },
    ],
    help: {
      title: "እገዛ ይፈልጋሉ?",
      description: "ጥያቄ ካለዎት ወይም እገዛ ከፈለጉ፣ የድጋፍ ቡድናችን ሊያግዝዎት ዝግጁ ነው።",
      emailCopied: "ኢሜይሉ ተቀድቷል!",
      copyEmail: "የድጋፍ ኢሜይሉን ቅዳ",
      emailSupport: "ለድጋፍ ኢሜይል ይላኩ",
      contactSupport: "የድጋፍ ቡድኑን ያግኙ",
    },
  },
  about: {
    badge: "የባህር ዳር ዩኒቨርሲቲ የሰራተኞች መውጫ ሂደት ስርዓት",
    titleLineOne: "የሰራተኞች ክሊራንስ",
    titleLineTwo: "አስተዳደር ስርዓት",
    description: "የሰራተኞች ክሊራንስ አስተዳደር ስርዓት በባህር ዳር ዩኒቨርሲቲ ፋኩልቲዎች፣ ተቋማትና አስተዳደራዊ ዳይሬክቶሬቶች የሰራተኞችን የስራ መልቀቂያ ሂደት በራስ-ሰር ለማከናወን፣ ለመከታተልና ለማቀላጠፍ የተዘጋጀ የተቋሙ ዲጂታል መድረክ ነው።",
    topFeatures: [
      { title: "ማዕከላዊና በራስ-ሰር የሚሰራ", description: "በእጅ የሚሞሉ ወረቀቶችንና የፊርማ መዘግየቶችን ያስወግዳል።" },
      { title: "ወቅታዊ የሁኔታ ክትትል", description: "የክሊራንስ ሂደትን በመምሪያዎች ሁሉ በቀጥታ ይከታተሉ።" },
      { title: "ደህንነቱ የተጠበቀና በሚና የተደራጀ", description: "ግላዊነትንና ተጠያቂነትን የሚያረጋግጡ የተጠበቁ መዝገቦች።" },
      { title: "ፈጣንና ግልጽ", description: "የንብረት መመለስንና የመጨረሻ የሰው ሀብት ማጽደቅን ያፋጥናል።" },
    ],
    stats: {
      totalStaff: "ጠቅላላ ሰራተኞች",
      pending: "በመጠባበቅ ላይ",
      completed: "የተጠናቀቁ",
      efficiencyRate: "የቅልጥፍና መጠን",
      unavailable: "የቀጥታ ስታቲስቲክስ በአሁኑ ጊዜ አይገኝም።",
    },
    images: {
      building: "የባህር ዳር ዩኒቨርሲቲ ሕንፃ",
      officeMeeting: "የቢሮ ስብሰባ",
      universityCampus: "የዩኒቨርሲቲ ካምፓስ",
      teamwork: "የቡድን ስራ",
    },
    whyChooseTitle: "ስርዓታችንን ለምን ይመርጣሉ?",
    advantages: [
      { title: "ለመጠቀም ቀላል", description: "ለአካዳሚክ ሰራተኞችና ለክሊራንስ አስተዳዳሪዎች ቀላልና ግልጽ ፖርታል።" },
      { title: "ደህንነቱ የተጠበቀና ለኦዲት ዝግጁ", description: "የስራ እንቅስቃሴ ታሪክን በሙሉ በመዝገብ የተጠበቀ የዳታቤዝ መዳረሻ።" },
      { title: "ጊዜ ቆጣቢ", description: "በራስ-ሰር የሚመራ የማጽደቅ ሂደት የማስኬጃ ጊዜን በ70% ይቀንሳል።" },
      { title: "100% ወረቀት አልባ", description: "ዲጂታል የክሊራንስ ጥያቄዎች፣ ማጽደቆችና ሰርተፍኬቶች።" },
      { title: "ወቅታዊ ትንታኔ", description: "ለዩኒቨርሲቲ አስተዳደር ወቅታዊ የዳሽቦርድ መለኪያዎች።" },
    ],
    copyright: "ባህር ዳር ዩኒቨርሲቲ። መብቱ በሙሉ የተጠበቀ ነው።",
  },
};

const createLocaleTranslations = () => {
  const translations = new Map();
  const collect = (source, target) => {
    if (typeof source === "string" && typeof target === "string") {
      if (source !== target && /[A-Za-z]/.test(source)) {
        translations.set(source.toLowerCase(), target);
      }
      return;
    }

    if (Array.isArray(source) && Array.isArray(target)) {
      source.forEach((value, index) => collect(value, target[index]));
      return;
    }

    if (
      source &&
      target &&
      typeof source === "object" &&
      typeof target === "object" &&
      !Array.isArray(source) &&
      !Array.isArray(target)
    ) {
      Object.keys(source).forEach((key) => {
        if (Object.prototype.hasOwnProperty.call(target, key)) {
          collect(source[key], target[key]);
        }
      });
    }
  };

  collect(english, amharic);
  return translations;
};

const defaultProgress = [
  "Employee request",
  "Department",
  "Library",
  "Finance",
  "Property",
  "ICT",
  "Academic",
  "HR",
  "Certificate",
];

const createDefaultProgress = () =>
  defaultProgress.map((name, index) => ({
    name,
    status:
      index < 3
        ? "approved"
        : index === 3
          ? "pending"
          : "waiting",
  }));

export const AppProvider = ({ children }) => {
  const originalTextRef = useRef(new WeakMap());
  const originalAttributesRef = useRef(new WeakMap());
  const [lang, setLangState] = useState(() => {
    const savedLanguage = readStorage("language", "en");
    return savedLanguage === "am" ? "am" : "en";
  });

  const setLang = useCallback((language) => {
    const nextLanguage = language === "am" ? "am" : "en";
    setLangState(nextLanguage);
    localStorage.setItem("language", JSON.stringify(nextLanguage));
  }, []);

  const [darkMode, setDarkMode] = useState(
    () => readStorage("theme", "light") === "dark"
  );

  const [user, setUser] = useState(
    () => readStorage("user", null)
  );

  const [clearanceProgress, setClearanceProgress] = useState(
    () => readStorage("clearanceProgress", createDefaultProgress())
  );

  // Persist the selected application language.
  useEffect(() => {
    localStorage.setItem("language", JSON.stringify(lang));
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const originalText = originalTextRef.current;
    const originalAttributes = originalAttributesRef.current;
    const translatableAttributes = ["placeholder", "title", "aria-label", "alt"];
    const keys = Object.keys(amharicText).sort((a, b) => b.length - a.length);
    const lookup = new Map([
      ...Object.entries(amharicText).map(([key, value]) => [key.toLowerCase(), value]),
      ...createLocaleTranslations(),
    ]);

    const translateText = (value) => {
      const trimmed = value.trim();
      if (!trimmed) return value;

      const exact = lookup.get(trimmed.toLowerCase());
      if (exact) {
        return value.replace(trimmed, exact);
      }

      let translated = value;
      for (const key of keys) {
        if (!/^[\w& ]+$/.test(key)) continue;
        const expression = new RegExp(`(^|[^A-Za-z0-9])(${escapeRegex(key)})(?=$|[^A-Za-z0-9])`, "gi");
        translated = translated.replace(expression, (_match, prefix, matched) => {
          const replacement = lookup.get(matched.toLowerCase());
          return replacement ? `${prefix}${replacement}` : `${prefix}${matched}`;
        });
      }
      return translated;
    };

    const restoreAttributes = (element) => {
      const originals = originalAttributes.get(element);
      if (!originals) return;
      for (const attribute of translatableAttributes) {
        if (Object.prototype.hasOwnProperty.call(originals, attribute)) {
          if (element.getAttribute(attribute) !== originals[attribute]) {
            element.setAttribute(attribute, originals[attribute]);
          }
        }
      }
    };

    const translateAttributes = (element) => {
      let originals = originalAttributes.get(element);
      if (!originals) {
        originals = {};
        originalAttributes.set(element, originals);
      }
      for (const attribute of translatableAttributes) {
        const value = element.getAttribute(attribute);
        if (!value) continue;
        if (!Object.prototype.hasOwnProperty.call(originals, attribute)) {
          originals[attribute] = value;
        } else if (value !== translateText(originals[attribute])) {
          originals[attribute] = value;
        }
        const translated = translateText(originals[attribute]);
        if (element.getAttribute(attribute) !== translated) {
          element.setAttribute(attribute, translated);
        }
      }
    };

    const walk = (root) => {
      const walker = document.createTreeWalker(
        root,
        NodeFilter.SHOW_TEXT
      );
      const textNodes = [];
      let node;
      while ((node = walker.nextNode())) {
        if (!node.parentElement) continue;
        const parent = node.parentElement;
        if (parent.closest("script, style, textarea, [contenteditable='true']")) continue;
        textNodes.push(node);
      }

      for (const textNode of textNodes) {
        if (lang === "en") {
          if (originalText.has(textNode)) {
            const original = originalText.get(textNode);
            if (textNode.textContent !== original) {
              textNode.textContent = original;
            }
          }
          continue;
        }

        if (!originalText.has(textNode)) {
          originalText.set(textNode, textNode.textContent);
        }

        const original = originalText.get(textNode);
        if (textNode.textContent !== translateText(original)) {
          originalText.set(textNode, textNode.textContent);
        }
        const currentOriginal = originalText.get(textNode);
        const translated = translateText(currentOriginal);
        if (textNode.textContent !== translated) {
          textNode.textContent = translated;
        }
      }

      if (root instanceof Element) {
        if (lang === "am") {
          translateAttributes(root);
        } else {
          restoreAttributes(root);
        }
      }
      root.querySelectorAll?.("[placeholder], [title], [aria-label], [alt]").forEach((element) => {
        if (lang === "am") {
          translateAttributes(element);
        } else {
          restoreAttributes(element);
        }
      });
    };

    const observer = new MutationObserver((records) => {
      observer.disconnect();
      const roots = new Set();
      for (const record of records) {
        if (record.type === "characterData") {
          roots.add(record.target.parentElement || document.body);
        } else if (record.type === "attributes") {
          roots.add(record.target);
        } else if (record.addedNodes) {
          record.addedNodes.forEach((added) => {
            if (added.nodeType === Node.ELEMENT_NODE) roots.add(added);
            if (added.nodeType === Node.TEXT_NODE) roots.add(added.parentElement || document.body);
          });
        }
      }
      roots.forEach(walk);
      observer.observe(document.body, {
        childList: true,
        characterData: true,
        subtree: true,
        attributes: true,
        attributeFilter: translatableAttributes,
      });
    });

    if (lang === "en") {
      walk(document.body);
    } else {
      walk(document.body);
      observer.observe(document.body, {
        childList: true,
        characterData: true,
        subtree: true,
        attributes: true,
        attributeFilter: translatableAttributes,
      });
    }

    return () => observer.disconnect();
  }, [lang]);

  // Save and apply theme
  useEffect(() => {
    localStorage.setItem(
      "theme",
      JSON.stringify(darkMode ? "dark" : "light")
    );

    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  // Save clearance progress
  useEffect(() => {
    localStorage.setItem(
      "clearanceProgress",
      JSON.stringify(clearanceProgress)
    );
  }, [clearanceProgress]);

  // Disable sound and cancel speech when the provider mounts
  useEffect(() => {
    localStorage.setItem("sound", JSON.stringify("disabled"));

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const soundEnabled = false;

  const setSoundEnabled = useCallback(() => {
    // Sound is not implemented in this application.
  }, []);

  const playClickSound = useCallback(() => {
    // Sound is not implemented in this application.
  }, []);

  const speakText = useCallback(() => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const login = useCallback((userData) => {
    setUser(userData);
    localStorage.setItem("user", JSON.stringify(userData));
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem("user");
  }, []);

  const t = lang === "am" ? amharic : english;
  const translateMenuLabel = useCallback(
    (label) => {
      const key = String(label).trim().toLowerCase();
      return t.ui.menu[key] || label;
    },
    [t]
  );

  const value = useMemo(
    () => ({
      lang,
      setLang,
      darkMode,
      setDarkMode,
      soundEnabled,
      setSoundEnabled,
      user,
      setUser,
      login,
      logout,
      clearanceProgress,
      setClearanceProgress,
      playClickSound,
      speakText,
      translateMenuLabel,
      t,
    }),
    [
      lang,
      setLang,
      darkMode,
      soundEnabled,
      setSoundEnabled,
      user,
      login,
      logout,
      clearanceProgress,
      playClickSound,
      speakText,
      translateMenuLabel,
      t,
    ]
  );

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);

  if (!context) {
    throw new Error("useApp must be used inside AppProvider");
  }

  return context;
};
