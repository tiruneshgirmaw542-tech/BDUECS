import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Phone, Mail, MapPin, Globe, X, Info, ChevronRight, Settings } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import bduLogo from '../assets/bdu-logo.png';

const quickLinks = [
  { label: 'Home', path: '/' },
  { label: 'About Us', path: '/about' },
  { label: 'Services', path: '/services' },
  { label: 'Instructions', path: '/instructions' },
  { label: 'Contact', path: '/contact' },
];

const supportLinks = [
  { 
    label: 'User Guide', 
    content: "Welcome to the Bahir Dar University Employee Clearance System. This guide walks you through logging in, submitting your clearance request, tracking department approvals, and downloading your final digital certificate.",
    path: '/instructions'
  },
  { 
    label: 'FAQs', 
    content: "Q: How long does clearance take?\nA: It depends on departmental response times, usually between 1 to 3 working days.\n\nQ: What if a department rejects my request?\nA: You will be notified with comments specifying what needs to be fixed or returned.",
    path: '/instructions' 
  },
  { 
    label: 'Support Center', 
    content: "Need technical assistance? Contact our ICT support team at ict@bdu.edu.et or call the campus helpline during working hours from Monday to Friday.",
    path: '/contact' 
  },
  { 
    label: 'Privacy Policy', 
    content: "We protect your personal and employment records with robust institutional security standards. Data is strictly utilized for university clearance administration workflows.",
    path: '/about' 
  },
  { 
    label: 'Terms of Use', 
    content: "By accessing and using this portal, employees and officers agree to abide by Bahir Dar University's digital administrative guidelines and secure data policies.",
    path: '/about' 
  },
];

// Inline SVG icon components for reliable rendering (no external image loading)
const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
  </svg>
);

const XTwitterIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
  </svg>
);

const YouTubeIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
  </svg>
);

const LinkedInIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
  </svg>
);

const TelegramIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
    <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.479.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
  </svg>
);

const socialLinks = [
  {
    label: 'Facebook',
    href: 'https://www.facebook.com/bduethiopia',
    Icon: FacebookIcon,
    hoverBg: 'hover:bg-[#1877F2]',
  },
  {
    label: 'X (Twitter)',
    href: 'https://twitter.com/bduethiopia',
    Icon: XTwitterIcon,
    hoverBg: 'hover:bg-black',
  },
  {
    label: 'YouTube',
    href: 'https://www.youtube.com/@bduethiopia',
    Icon: YouTubeIcon,
    hoverBg: 'hover:bg-[#FF0000]',
  },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/school/bduethiopia',
    Icon: LinkedInIcon,
    hoverBg: 'hover:bg-[#0A66C2]',
  },
  {
    label: 'Telegram',
    href: 'https://t.me/bduethiopia',
    Icon: TelegramIcon,
    hoverBg: 'hover:bg-[#0088cc]',
  },
];

export default function HomeFooter() {
  const navigate = useNavigate();
  const [activeModal, setActiveModal] = useState(null);

  return (
    <>
      <footer className="w-full bg-[#001D3A] text-slate-300 pt-12 pb-6 px-6 sm:px-12 relative z-20 border-none outline-none">
        {/* Main 4-Column Grid layout matching the reference image */}
        <div className="mx-auto grid max-w-7xl gap-8 text-sm sm:grid-cols-2 lg:grid-cols-4 items-start">

          {/* Column 1: University Identity & Description */}
          <div className="flex flex-col items-start gap-3">
            <div className="flex items-center gap-3">
              <img
                src={bduLogo}
                alt="Bahir Dar University logo"
                className="h-14 w-14 shrink-0 rounded-full bg-white p-1 object-contain border-none shadow-md"
              />
              <div>
                <h3 className="font-bold text-white text-base leading-snug">Bahir Dar University</h3>
                <p className="mt-0.5 text-amber-400 text-xs font-medium">Knowledge for a Better Tomorrow</p>
              </div>
            </div>
            <p className="text-slate-300 text-xs leading-relaxed">
              Bahir Dar University (BDU) is a leading higher education institution in Ethiopia, committed to excellence in teaching, research and community service.
            </p>
            {/* Help & Support modal triggers */}
            <div className="flex flex-wrap gap-2 pt-2">
              {supportLinks.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setActiveModal(item)}
                  className="text-[11px] text-slate-400 hover:text-white underline underline-offset-2 transition-colors"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          
          {/* Column 2: Quick Links */}
          <div className="flex flex-col items-start space-y-3">
            <h3 className="text-base font-bold text-white tracking-wide">Quick Links</h3>
            <ul className="space-y-2 text-slate-300 text-xs w-full">
              {quickLinks.map((item) => (
                <li key={item.label}>
                  <button
                    type="button"
                    onClick={() => navigate(item.path)}
                    className="flex items-center gap-2 text-left hover:text-white transition-colors group"
                  >
                    <ChevronRight size={14} className="text-slate-400 group-hover:text-white shrink-0" />
                    <span>{item.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Contact Us */}
          <div className="flex flex-col items-start space-y-3">
            <h3 className="text-base font-bold text-white tracking-wide">Contact Us</h3>
            <div className="space-y-3 text-xs text-slate-300 w-full">
              <div className="flex items-start gap-2.5">
                <MapPin size={16} className="shrink-0 text-slate-300 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">ICT Directorate</p>
                  <p className="text-slate-300">Bahir Dar University</p>
                  <p className="text-slate-300">Main Campus, Bahir Dar, Ethiopia</p>
                </div>
              </div>
              
              <div className="flex flex-col gap-1">
                <a href="tel:+251582209701" className="flex items-center gap-2.5 hover:text-white transition-colors">
                  <Phone size={15} className="shrink-0 text-slate-300" />
                  <span>+251 582 209 701</span>
                </a>
                <a href="tel:+251582209702" className="flex items-center gap-2.5 hover:text-white transition-colors pl-[25px]">
                  <span>+251 582 209 702</span>
                </a>
              </div>
              
              <a href="mailto:ict@bdu.edu.et" className="flex items-center gap-2.5 hover:text-white transition-colors">
                <Mail size={16} className="shrink-0 text-slate-300" />
                <span>ict@bdu.edu.et</span>
              </a>

              <a href="https://www.bdu.edu.et" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 hover:text-white transition-colors">
                <Globe size={16} className="shrink-0 text-slate-300" />
                <span>www.bdu.edu.et</span>
              </a>
            </div>
          </div>

          {/* Column 4: Follow Us & Slogan */}
          <div className="flex flex-col items-start space-y-4">
            <h3 className="text-base font-bold text-white tracking-wide">Follow Us</h3>
            <div className="flex flex-wrap items-center gap-2.5">
              {socialLinks.map((social) => {
                const IconComp = social.Icon;
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-full transition-all duration-200 hover:scale-110 bg-slate-700/80 ${social.hoverBg} shadow-md text-white border-none`}
                    aria-label={social.label}
                    title={social.label}
                  >
                    <IconComp />
                  </a>
                );
              })}
            </div>

            <div className="pt-2">
              <p className="text-slate-300 text-lg font-serif italic tracking-wide">
                Together for a <br />
                <span className="font-semibold text-white">Smarter BDU</span>
              </p>
            </div>
          </div>

        </div>

        {/* Bottom Bar: Copyright & Developer Info */}
        <div className="mt-12 pt-4 border-t border-slate-800/80 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© 2026 Bahir Dar University. All Rights Reserved.</p>
          <div className="flex items-center gap-1.5 text-slate-400">
            <Settings size={14} className="text-blue-400 animate-spin" style={{ animationDuration: '10s' }} />
            <span>Designed &amp; Developed by ICT Directorate</span>
          </div>
        </div>
      </footer>

      {/* Help & Support Popup Modal */}
      <AnimatePresence>
        {activeModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white rounded-3xl overflow-hidden shadow-2xl max-w-md w-full relative border-0 text-slate-900"
            >
              <button
                onClick={() => setActiveModal(null)}
                className="absolute top-4 right-4 z-10 bg-slate-100 text-slate-700 p-2 rounded-full hover:bg-slate-200 transition-colors border-none"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="p-6 sm:p-8">
                <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center mb-4">
                  <Info className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-black text-[#001731] mb-3">
                  {activeModal.label}
                </h3>
                <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-line mb-6">
                  {activeModal.content}
                </p>

                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      const path = activeModal.path;
                      setActiveModal(null);
                      navigate(path);
                    }}
                    className="flex-1 py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-colors shadow-lg text-sm border-none"
                  >
                    Go to Page
                  </button>
                  <button
                    onClick={() => setActiveModal(null)}
                    className="px-5 py-3 bg-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-300 transition-colors text-sm border-none"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
