import React, { useState, useEffect } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { Menu, X, LogIn } from "lucide-react";
import { useApp } from "../context/AppContext"; // እዚህ ጋር Context ን እናስገባለን
import PreferenceControls from "./PreferenceControls.jsx"; // እዚህ ጋር Context ን እናስገባለን
import bduLogo from "../assets/bdu-logo.png";

export default function HomeNavbar() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // ከ AppContext የተዘጋጁትን values እንወስዳለን
  const { lang, darkMode, t } = useApp();

  // ድምፅ እንዳይሰራ (speechSynthesis cancel እንዲሆን)
  useEffect(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [location.pathname, lang]);

  return (
    <header className={`sticky top-0 z-50 w-full transition-colors duration-300 shadow-xl border-b backdrop-blur-md ${
      darkMode ? "bg-slate-950/95 border-slate-800 text-white" : "bg-[#001529] border-blue-900 text-white"
    }`}>
      <div className="flex w-full items-center justify-between px-5 py-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        
        {/* Brand / Logo + Text */}
        <NavLink
          to="/home"
          onClick={() => {
            setOpen(false);
          }}
          className="flex items-center gap-3 text-left focus:outline-none group"
        >
          <img
            src={bduLogo}
            alt="BDU Logo"
            className="h-12 w-12 md:h-14 md:w-14 object-contain rounded-full bg-white p-1 shadow-lg group-hover:scale-105 transition-transform"
          />
          <div className="flex flex-col">
            <span className="font-extrabold text-base md:text-lg tracking-wide leading-tight text-white">
              {t.universityName}
            </span>
            <span className="text-xs md:text-sm font-bold text-[#FFD700] tracking-wider mt-0.5">
              {t.systemName}
            </span>
          </div>
        </NavLink>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-4 text-base font-semibold">
          {t.links.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              className={({ isActive }) =>
                `transition-all duration-200 px-4 py-2 rounded-xl relative ${
                  isActive
                    ? "text-[#FFD700] font-bold bg-blue-600/30 border border-[#FFD700]/40 shadow-md"
                    : "text-slate-100 hover:text-white hover:bg-white/10"
                }`
              }
            >
              {link.name}
            </NavLink>
          ))}
        </nav>

        {/* Right Action Area */}
        <div className="hidden md:flex items-center gap-3.5">
          <PreferenceControls />
          <button
            type="button"
            onClick={() => {
              navigate("/login");
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-base font-bold text-white shadow-lg transition hover:bg-blue-500 hover:scale-105"
          >
            <LogIn size={18} />
            <span>{t.login}</span>
          </button>
        </div>

        {/* Mobile Hamburger & Controls */}
        <div className="flex items-center gap-2.5 md:hidden">
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-100 hover:bg-slate-800 focus:outline-none border border-white/20 bg-white/10"
            onClick={() => {
              setOpen((current) => !current);
            }}
          >
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {open && (
        <div className={`border-t px-6 py-6 md:hidden transition-colors ${
          darkMode ? "bg-slate-950 border-slate-800" : "bg-[#001529] border-blue-900"
        }`}>
          <div className="mb-4"><PreferenceControls /></div>
          <nav className="flex flex-col gap-3.5 text-base font-semibold">
            {t.links.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                onClick={() => {
                  setOpen(false);
                }}
                className={({ isActive }) =>
                  `px-4 py-3 rounded-xl transition ${
                    isActive
                      ? "bg-blue-600/40 text-[#FFD700] font-bold border border-[#FFD700]/40"
                      : "text-slate-100 hover:bg-white/15"
                  }`
                }
              >
                {link.name}
              </NavLink>
            ))}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate("/login");
              }}
              className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-base font-bold text-white shadow-lg hover:bg-blue-500"
            >
              <LogIn size={18} />
              <span>{t.login}</span>
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}