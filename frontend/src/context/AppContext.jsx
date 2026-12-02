
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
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

// English-only translations
const translations = {
  universityName: "BAHIR DAR UNIVERSITY",
  systemName: "EMPLOYEE CLEARANCE SYSTEM",
  welcomeMessage:
    "Welcome to Bahir Dar University Employee Clearance System.",
  login: "Login",
  langLabel: "English",

  links: [
    {
      name: "Home",
      path: "/home",
      description: "The BDU employee clearance home page.",
    },
    {
      name: "About",
      path: "/about",
      description: "About Bahir Dar University.",
    },
    {
      name: "Services",
      path: "/services",
      description: "Digital clearance services.",
    },
    {
      name: "Instructions",
      path: "/instructions",
      description: "Clearance instructions.",
    },
    {
      name: "Contact",
      path: "/contact",
      description: "Contact clearance support.",
    },
  ],

  home: {
    eyebrow: "A clearer departure starts here",
    title: "Complete your university clearance with confidence.",
    subtitle:
      "One secure portal for submitting requests, following every departmental decision, and receiving your verified certificate.",
    check: "Check clearance status",
    idPlaceholder: "Enter employee ID",
    search: "Check status",
    stats: [
      "Employees cleared",
      "Pending requests",
      "Active departments",
    ],
    workflowTitle: "A single, transparent workflow",
    workflowSubtitle:
      "Every handoff is recorded, so employees and officers always know what happens next.",
    steps: [
      "Submit request",
      "Department review",
      "Receive certificate",
    ],
    support: "Contact support",
    start: "Start clearance",
    noRecord:
      "No matching record found. Check the employee ID and try again.",
  },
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
  // Always use English
  const [lang, setLangState] = useState("en");

  const setLang = useCallback(() => {
    setLangState("en");
    localStorage.setItem("language", JSON.stringify("en"));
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

  // Keep the application language in English
  useEffect(() => {
    localStorage.setItem("language", JSON.stringify("en"));
  }, []);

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

  const t = translations;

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
