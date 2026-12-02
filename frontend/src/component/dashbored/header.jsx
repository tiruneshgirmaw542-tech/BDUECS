import React, { useState } from 'react';
import { Menu, X, LogIn } from 'lucide-react';
import bduLogo from '../assets/bdu-logo.png';

export default function HomeHeader({ activePage, setActivePage }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  
  const navLinks = [
    { label: 'Home', value: 'Home' },
    { label: 'About', value: 'About' },
    { label: 'Services', value: 'Services' },
    { label: 'Instructions', value: 'Instructions' },
    { label: 'Contact', value: 'Contact' },
  ];

  const handleNav = (page) => {
    if (setActivePage) {
      setActivePage(page);
    }
    setMobileOpen(false);
  };

  return (
    <header className="bg-[#001529] text-white sticky top-0 z-50 shadow-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* የ Header ቁመት ወደ h-20 ተቀይሯል */}
        <div className="flex h-20 items-center justify-between gap-4">
          
          {/* Logo & Branding */}
          <button
            type="button"
            onClick={() => handleNav('Home')}
            className="flex items-center gap-3 text-left focus:outline-none group shrink-0"
          >
            <img
              src={bduLogo}
              alt="BDU Logo"
              className="h-12 w-12 shrink-0 object-contain rounded-full bg-white/10 p-1 shadow-sm transition group-hover:scale-105"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src =
                  'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 120 120%22%3E%3Ccircle cx=%2260%22 cy=%2260%22 r=%2258%22 fill=%22%23001D3D%22/%3E%3Ctext x=%2260%22 y=%2270%22 font-family=%22Inter%2C%20sans-serif%22 font-size=%2236%22 font-weight=%22bold%22 fill=%22%23FFFFFF%22 text-anchor=%22middle%22%3EBDU%3C/text%3E%3C/svg%3E';
              }}
            />
            
            {/* Title & Subtitle block */}
            <div className="flex flex-col justify-center whitespace-nowrap">
              <h1 className="text-sm sm:text-base font-extrabold uppercase tracking-wide text-white leading-none">
                Bahir Dar University
              </h1>
              <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-sky-400 leading-none">
                Employee Clearance System
              </p>
            </div>
          </button>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center space-x-6 text-sm font-medium">
            {navLinks.map((item) => {
              const isActive = activePage === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => handleNav(item.value)}
                  className={`relative py-1 transition-colors ${
                    isActive ? 'text-sky-400 font-semibold' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 h-0.5 w-full bg-sky-400 rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Desktop Action Button */}
          <div className="hidden lg:flex items-center space-x-3 shrink-0">
            <button
              type="button"
              onClick={() => handleNav('Login')}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/50"
            >
              <LogIn size={15} />
              <span>Login</span>
            </button>
          </div>

          {/* Mobile Menu Toggle Button */}
          <button
            type="button"
            className="lg:hidden inline-flex items-center justify-center rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800 hover:text-white focus:outline-none"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-800 bg-[#001529]">
          <div className="space-y-1 px-4 pt-3 pb-4">
            {navLinks.map((item) => {
              const isActive = activePage === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => handleNav(item.value)}
                  className={`block w-full text-left rounded-md px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-sky-500/10 text-sky-400 font-semibold'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => handleNav('Login')}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-sky-500 px-3 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-400"
              >
                <LogIn size={16} />
                <span>Login</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}