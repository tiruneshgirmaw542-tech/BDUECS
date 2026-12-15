import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import axios from "axios";
import { useAuth } from "../context/authContext";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext.jsx";
import bduLogo from "../assets/bdu-logo.png";
import bgImage from "../assets/image3.png";
import { Mail, Phone, X, Lock, User, Eye, EyeOff, LogIn } from "lucide-react";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { login: signIn } = useAuth();
  const { t, lang } = useApp();
  const translations = t.ui.login;
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isSupportOpen) return undefined;

    const closeOnEscape = (event) => {
      if (event.key === "Escape") setIsSupportOpen(false);
    };

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isSupportOpen]);

  const normalizeRole = (role) =>
    String(role || "")
      .trim()
      .toLowerCase()
      .replace(/[\s_-]+/g, "");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const normalizedIdentifier = email.replace(/\s+/g, "");

    try {
      const response = await axios.post(
        "/api/auth/login",
        { email: normalizedIdentifier, username: normalizedIdentifier, password },
        { headers: { "Content-Type": "application/json" }, timeout: 15000 }
      );

      const data = response.data;

      if (!data.success) {
        const responseError = String(data.error || "").toLowerCase();
        setError(
          responseError === "wrong password"
            ? translations.wrongPassword
            : !data.error || responseError.includes("login failed")
              ? translations.loginFailed
              : data.error
        );
        return;
      }

      signIn({ ...data.user, token: data.token });
      localStorage.setItem("token", data.token);

      const normalizedRole = normalizeRole(data.user?.role);

      let targetRoute = "/login";

      if (["hr_officer", "hrofficer", "hr"].includes(normalizedRole)) {
        targetRoute = "/hr-dashboard";
      } else if (["academic_officer", "academicofficer", "academic"].includes(normalizedRole)) {
        targetRoute = "/academic-dashboard";
      } else if (["employee", "staff"].includes(normalizedRole)) {
        targetRoute = "/employee-dashboard";
      } else if (["sportofficer", "sport"].includes(normalizedRole)) {
        targetRoute = "/sport-dashboard";
      } else if ([
        "researchcommunityengagementofficer",
        "researchcommunityengagementdirectorate",
        "researchandcommunityengagementdirectorate",
      ].includes(normalizedRole)) {
        targetRoute = "/research-community";
      } else if (["depthead", "departmenthead", "dept_head", "department_head", "head"].includes(normalizedRole)) {
        targetRoute = "/dept-head/dashboard";
      } else if (["library", "libraryofficer", "library_officer"].includes(normalizedRole)) {
        targetRoute = "/library/dashboard";
      } else if (["finance", "financeofficer", "finance_officer"].includes(normalizedRole)) {
        targetRoute = "/finance/dashboard";
      } else if (["property", "propertyofficer", "propertydepartment", "property_officer"].includes(normalizedRole)) {
        targetRoute = "/property/dashboard";
      } else if (["ict", "ictofficer", "ictdepartment", "ict_officer"].includes(normalizedRole)) {
        targetRoute = "/ict-officer";
      } else if (["admin"].includes(normalizedRole)) {
        targetRoute = "/admin-dashboard";
      }

      navigate(targetRoute, { replace: true });
    } catch (err) {
      console.error("LOGIN ERROR DETAILS:", err);

      const status = err?.response?.status;
      const responseError = err?.response?.data?.error;

      if (status === 502 || status === 503 || status === 504 || !err?.response) {
        setError(translations.backendUnavailable);
        return;
      }

      setError(
        err.code === "ECONNABORTED"
          ? translations.timeout
          : lang === "am" && !responseError
            ? translations.serverError
            : responseError || err.message || translations.serverError
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-[calc(100dvh-5rem)] items-center justify-center overflow-hidden bg-slate-900 px-4 py-8 text-slate-800">
      {/* Background Image */}
      <img
        src={bgImage}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-[#001731]/20" />

      {/* Login Card */}
      <section className="relative z-10 mx-auto w-full max-w-md rounded-3xl border border-white/70 bg-white/95 px-6 py-7 shadow-[0_20px_60px_rgba(0,0,0,0.3)] backdrop-blur-sm sm:px-8 sm:py-8">
        {/* Header — no Active badge */}
        <header className="mb-7 flex flex-col items-center gap-3 text-center">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white p-2 shadow-sm">
            <img src={bduLogo} alt="Bahir Dar University logo" className="h-full w-full object-contain" />
          </div>
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-slate-500">{translations.pageSystem}</p>
            <h1 className="mt-1 text-xl font-extrabold text-slate-900">
              {t.universityName} {t.systemName}
            </h1>
          </div>
        </header>

        {location.state?.passwordResetSuccess && (
          <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800" role="status">
            {translations.passwordResetSuccess}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600" role="alert">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-5">
          {/* Email / Username */}
          <div>
            <label htmlFor="login-identifier" className="mb-2 block text-sm font-bold uppercase tracking-[0.16em] text-slate-600">
              {translations.emailUsername}
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
                <User size={18} className="text-slate-400" />
              </div>
              <input
                id="login-identifier"
                type="text"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-4 pl-11 pr-5 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-200"
                placeholder="name@bdu.edu.et"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label htmlFor="login-password" className="mb-2 block text-sm font-bold uppercase tracking-[0.16em] text-slate-600">
              {translations.password}
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
                <Lock size={18} className="text-slate-400" />
              </div>
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-4 pl-11 pr-12 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-200"
                placeholder={translations.enterPassword}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-0 flex items-center pr-4 text-slate-400 hover:text-slate-600 transition"
                tabIndex={-1}
                aria-label={showPassword ? translations.hidePassword : translations.showPassword}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Remember & Forgot */}
          <div className="flex items-center justify-between gap-3 pt-1 text-sm text-slate-600">
            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                className="h-5 w-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              {translations.rememberMe}
            </label>
            <Link
              to="/forgot-password"
              className="font-semibold text-blue-600 hover:text-blue-700 hover:underline"
            >
              {translations.forgotPassword}
            </Link>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-blue-600 px-5 py-4 text-lg font-extrabold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
          >
            <span className="flex items-center justify-center gap-2.5">
              {loading ? (
                <>
                  <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  {translations.signingIn}
                </>
              ) : (
                <>
                  <LogIn size={18} />
                  {translations.login}
                </>
              )}
            </span>
          </button>
        </form>

        {/* Contact Support */}
        <p className="mt-6 text-center text-sm text-slate-600">
          {translations.noAccount}{" "}
          <button
            type="button"
            onClick={() => setIsSupportOpen(true)}
            className="font-bold text-blue-600 hover:text-blue-700 hover:underline"
          >
            {translations.contactIct}
          </button>
        </p>
      </section>

      {/* Support Modal */}
      {isSupportOpen && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4"
          onClick={() => setIsSupportOpen(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="support-dialog-title"
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h2 id="support-dialog-title" className="text-lg font-bold text-slate-900">
                  {translations.supportTitle}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  {translations.supportDescription}
                </p>
              </div>
              <button
                type="button"
                aria-label={translations.closeSupport}
                onClick={() => setIsSupportOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-3">
              <a
                href="mailto:ftamlakgetu@gmail.com"
                className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm font-medium text-blue-700 hover:bg-blue-50"
              >
                <Mail size={18} />
                ftamlakgetu@gmail.com
              </a>
              <a
                href="tel:+251582201010"
                className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm font-medium text-blue-700 hover:bg-blue-50"
              >
                <Phone size={18} />
                +251 58 220 1010
              </a>
            </div>
          </section>
        </div>,
        document.body
      )}
    </main>
  );
}
