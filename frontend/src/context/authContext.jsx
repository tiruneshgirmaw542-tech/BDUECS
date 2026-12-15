import React, { createContext, useContext, useState, useEffect } from "react";
import API from "../utils/api.jsx";

const userContext = createContext();

const getStorage = (usePersistentStorage) => {
  try {
    return usePersistentStorage ? localStorage : sessionStorage;
  } catch {
    return window.localStorage;
  }
};

const clearAuthStorage = () => {
  try {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
  } catch {
    // Ignore storage access issues in restricted browser contexts.
  }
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
    library: "library_officer",
    libraryofficer: "library_officer",
    library_officer: "library_officer",
    researchcommunityengagementofficer: "research_community_engagement_officer",
    researchcommunityengagementdirectorate: "research_community_engagement_officer",
    research_community_engagement_officer: "research_community_engagement_officer",
    depthead: "dept_head",
    departmenthead: "dept_head",
    dept_head: "dept_head",
    department_head: "dept_head",
  };

  return aliases[normalized] || normalized;
};

const readStoredUser = () => {
  try {
    const storageCandidates = [sessionStorage, localStorage];
    for (const storage of storageCandidates) {
      const storedUser = storage.getItem("user");
      if (storedUser) {
        return JSON.parse(storedUser);
      }
    }
    return null;
  } catch {
    clearAuthStorage();
    return null;
  }
};

const AuthContext = ({ children }) => {
  const [user, setUser] = useState(readStoredUser);
  const [loading, setLoading] = useState(true);

  const verifyUser = async () => {
    const token = localStorage.getItem("token") || sessionStorage.getItem("token");

    if (!token) {
      setUser(null);
      clearAuthStorage();
      setLoading(false);
      return;
    }

    try {
      const response = await API.get("/auth/verify", {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 8000,
      });

      if (response.data && response.data.success) {
        const verifiedUser = {
          ...response.data.user,
          role: normalizeRole(response.data.user?.role),
          name: response.data.user?.name || response.data.user?.fullName || "Department Head",
          department: response.data.user?.department || response.data.user?.departmentName || null,
        };

        setUser(verifiedUser);
        localStorage.setItem("user", JSON.stringify(verifiedUser));
      } else {
        setUser(null);
        localStorage.removeItem("token");
        localStorage.removeItem("user");
      }
    } catch (error) {
      console.error("Verify user failed:", error);
      if ([401, 403].includes(error.response?.status)) {
        setUser(null);
        localStorage.removeItem("token");
        localStorage.removeItem("user");
      } else {
        setUser(readStoredUser());
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    verifyUser();
  }, []);

  const login = (userData) => {
    const normalizedUser = {
      ...userData,
      role: normalizeRole(userData?.role),
      name: userData?.name || userData?.fullName || "Department Head",
      department: userData?.department || userData?.departmentName || null,
    };

    if (userData?.token) {
      localStorage.setItem("token", userData.token);
    }

    setUser(normalizedUser);
    localStorage.setItem("user", JSON.stringify(normalizedUser));
  };

  const updateUser = (updates) => {
    const updatedUser = { ...user, ...updates };
    setUser(updatedUser);
    localStorage.setItem("user", JSON.stringify(updatedUser));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  };

  return (
    <userContext.Provider value={{ user, login, logout, updateUser, loading }}>
      {children}
    </userContext.Provider>
  );
};

export const useAuth = () => useContext(userContext);
export default AuthContext;