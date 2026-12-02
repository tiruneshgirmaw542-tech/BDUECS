import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import API from '../utils/api.jsx';
import {
  Settings, 
  Clock, 
  Shield, 
  Zap, 
  Users, 
  FileText, 
  CheckCircle2, 
  TrendingUp,
  UserCheck,
  ShieldCheck,
  GraduationCap,
  FileCheck,
  BarChart3
} from 'lucide-react';
import Footer from '../component/footer.jsx';

// Local image import ከassets ፎልደር
import bduBuildingImg from '../assets/image3.png';

export default function AboutUsSection() {
  const navigate = useNavigate();

  // የላይኛው 4 ካርዶች Active State (ነባሪ የመጀመሪያው ንቁ እንዲሆን 0 ተሰጥቷል)
  const [activeTopCard, setActiveTopCard] = useState(0);
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState('');

  useEffect(() => {
    let isMounted = true;

    API.get('/public/stats')
      .then((response) => {
        if (!response.data?.stats) {
          throw new Error('The statistics response was incomplete.');
        }
        if (isMounted) setStats(response.data.stats);
      })
      .catch((error) => {
        console.error('Failed to load About page statistics:', error);
        if (isMounted) setStatsError('Live statistics are unavailable right now.');
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // የታችኛው 5 ካርዶች Active State (ነባሪ የመጀመሪያው ንቁ እንዲሆን 0 ተሰጥቷል)
  const [activeBottomCard, setActiveBottomCard] = useState(0);

  // የላይኛውን ካርዶች ክሊክ ሲያደርጉ የሚሰራ ሎጂክ
  const topFeatures = [
    {
      id: 0,
      icon: <Settings size={20} />,
      title: "Centralized & Automated",
      description: "Eliminates manual paperwork and signature delays.",
      bgColor: "bg-blue-100",
      textColor: "text-blue-600",
      path: "/instructions"
    },
    {
      id: 1,
      icon: <Clock size={20} />,
      title: "Real-time Status Tracking",
      description: "Track clearance progress live across departments.",
      bgColor: "bg-amber-100",
      textColor: "text-amber-700",
      path: "/home#clearance-status-tracking"
    },
    {
      id: 2,
      icon: <Shield size={20} />,
      title: "Secure & Role-Based",
      description: "Protected logs ensuring privacy & accountability.",
      bgColor: "bg-emerald-100",
      textColor: "text-emerald-700",
      path: "/login"
    },
    {
      id: 3,
      icon: <Zap size={20} />,
      title: "Fast & Transparent",
      description: "Accelerates property returns and final HR release.",
      bgColor: "bg-purple-100",
      textColor: "text-purple-700",
      path: "/login"
    }
  ];

  // የታችኛውን "Why Choose Our System" 5 ካርዶች ክሊክ ሲያደርጉ የሚሰራ ሎጂክ
  const bottomFeatures = [
    {
      id: 0,
      icon: <UserCheck size={26} />,
      title: "User Friendly",
      description: "Intuitive portal for academic staff and clearance managers.",
      hoverBorder: "hover:border-blue-300",
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
      path: "/services"
    },
    {
      id: 1,
      icon: <ShieldCheck size={26} />,
      title: "Secure & Audit-Ready",
      description: "Encrypted database access with full activity history logs.",
      hoverBorder: "hover:border-emerald-300",
      iconBg: "bg-emerald-50",
      iconColor: "text-emerald-600",
      path: "/login"
    },
    {
      id: 2,
      icon: <Clock size={26} />,
      title: "Time Saving",
      description: "Automated sign-off routing cuts processing time by 70%.",
      hoverBorder: "hover:border-amber-300",
      iconBg: "bg-amber-50",
      iconColor: "text-amber-600",
      path: "/login"
    },
    {
      id: 3,
      icon: <FileCheck size={26} />,
      title: "100% Paperless",
      description: "Digital clearance requests, approvals, and certificates.",
      hoverBorder: "hover:border-purple-300",
      iconBg: "bg-purple-50",
      iconColor: "text-purple-600",
      path: "/home#automated-workflows"
    },
    {
      id: 4,
      icon: <BarChart3 size={26} />,
      title: "Live Analytics",
      description: "Real-time dashboard metrics for University Management.",
      hoverBorder: "hover:border-teal-300",
      iconBg: "bg-teal-50",
      iconColor: "text-teal-600",
      path: "/home#multi-role-dashboards"
    }
  ];

  return (
    <section className="w-full min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col justify-between">
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 flex-1 flex flex-col justify-center space-y-10">

        {/* --- MAIN HERO BANNER --- */}
        <div className="relative overflow-hidden rounded-3xl bg-white border border-slate-200 shadow-sm p-6 sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            {/* LEFT COLUMN: TEXT CONTENT */}
            <div className="lg:col-span-7 space-y-6">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 mb-3">
                  <span className="h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
                  Bahir Dar University Offboarding Ecosystem
                </div>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
                  Employee Clearance <br />
                  <span className="text-blue-600">Management System</span>
                </h1>
              </div>

              <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-2xl">
                The Employee Clearance Management System is an institutional digital platform designed to automate, monitor, and streamline the employee exit process across all faculties, institutes, and administrative directorates of Bahir Dar University.
              </p>

              {/* FEATURES LIST - 2 COLUMN GRID (Active & Interactive) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {topFeatures.map((item) => {
                  const isActive = activeTopCard === item.id;
                  return (
                    <motion.div
                      key={item.id}
                      onClick={() => {
                        setActiveTopCard(item.id);
                        if (item.path) navigate(item.path);
                      }}
                      whileHover={{ y: -3 }}
                      whileTap={{ scale: 0.98 }}
                      className={`relative flex items-start gap-3.5 p-4 rounded-2xl cursor-pointer transition-all duration-300 overflow-hidden border ${
                        isActive
                          ? "bg-white ring-2 ring-[#FFD700] border-[#FFD700] shadow-[0_6px_20px_rgba(255,215,0,0.25)]"
                          : "bg-slate-50 hover:bg-white border-slate-200/80 opacity-85 hover:opacity-100 shadow-sm"
                      }`}
                    >
                      {/* Active ሲሆን የላይኛው የወርቅ መስመር */}
                      <div className={`absolute top-0 left-0 right-0 h-1 transition-all duration-300 ${isActive ? "bg-[#FFD700]" : "bg-transparent"}`} />

                      <div className={`p-2.5 rounded-xl shrink-0 transition-colors ${isActive ? "bg-[#FFD700] text-[#001731]" : `${item.bgColor} ${item.textColor}`}`}>
                        {item.icon}
                      </div>
                      <div>
                        <h4 className={`text-sm font-bold transition-colors ${isActive ? "text-[#001731]" : "text-slate-900"}`}>{item.title}</h4>
                        <p className="text-xs text-slate-600 mt-0.5">{item.description}</p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* RIGHT COLUMN: VISUAL COMPOSITION */}
            <div className="lg:col-span-5 relative flex flex-col items-center justify-center min-h-[300px] lg:min-h-[380px] h-full">
              <div className="w-full h-full rounded-2xl overflow-hidden border border-slate-200 shadow-md bg-slate-100">
                <img 
                  src={bduBuildingImg} 
                  alt="Bahir Dar University Building" 
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>

          </div>

          {/* STATS BANNER */}
          <div className="mt-8 pt-8 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            
            {/* STATS CARDS */}
            <div className="lg:col-span-8 bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="flex items-center gap-3 border-r border-slate-200/80 pr-2">
                <div className="p-2.5 rounded-xl bg-blue-100 text-blue-700 shrink-0">
                  <Users size={20} />
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">{stats ? stats.totalStaff.toLocaleString() : '—'}</h3>
                  <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">Total Staff</p>
                </div>
              </div>

              <div className="flex items-center gap-3 border-r border-slate-200/80 pr-2">
                <div className="p-2.5 rounded-xl bg-amber-100 text-amber-700 shrink-0">
                  <FileText size={20} />
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">{stats ? stats.pending.toLocaleString() : '—'}</h3>
                  <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">Pending</p>
                </div>
              </div>

              <div className="flex items-center gap-3 border-r border-slate-200/80 pr-2">
                <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
                  <CheckCircle2 size={20} />
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">{stats ? stats.completed.toLocaleString() : '—'}</h3>
                  <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">Completed</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-purple-100 text-purple-700 shrink-0">
                  <TrendingUp size={20} />
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">{stats ? `${stats.efficiencyRate}%` : '—'}</h3>
                  <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">Efficiency Rate</p>
                </div>
              </div>
            </div>

            {statsError && (
              <p className="lg:col-span-12 text-sm text-red-600" role="alert">
                {statsError}
              </p>
            )}

            {/* THUMBNAIL IMAGES */}
            <div className="lg:col-span-4 grid grid-cols-3 gap-3">
              <div className="h-20 rounded-xl overflow-hidden border border-slate-200 shadow-sm">
                <img src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=400&q=80" alt="Office Meeting" className="w-full h-full object-cover" />
              </div>
              <div className="h-20 rounded-xl overflow-hidden border border-slate-200 shadow-sm">
                <img src="https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?auto=format&fit=crop&w=400&q=80" alt="University Campus" className="w-full h-full object-cover" />
              </div>
              <div className="h-20 rounded-xl overflow-hidden border border-slate-200 shadow-sm">
                <img src="https://images.unsplash.com/photo-1600880292203-757bb62b4baf?auto=format&fit=crop&w=400&q=80" alt="Teamwork" className="w-full h-full object-cover" />
              </div>
            </div>

          </div>

        </div>

        {/* --- BOTTOM SECTION: WHY CHOOSE OUR SYSTEM? --- */}
        <div className="text-center space-y-6">
          <div className="inline-flex flex-col items-center">
            <h2 className="text-xl sm:text-2xl font-extrabold uppercase tracking-wider text-slate-900">
              Why Choose Our System?
            </h2>
            <div className="flex items-center gap-3 mt-2">
              <div className="h-[2px] w-12 bg-blue-600"></div>
              <GraduationCap className="text-blue-600" size={20} />
              <div className="h-[2px] w-12 bg-blue-600"></div>
            </div>
          </div>

          {/* 5 CARDS GRID (Active & Interactive) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {bottomFeatures.map((item) => {
              const isActive = activeBottomCard === item.id;
              return (
                <motion.div
                  key={item.id}
                  onClick={() => {
                    setActiveBottomCard(item.id);
                    if (item.path) navigate(item.path);
                  }}
                  whileHover={{ y: -5 }}
                  whileTap={{ scale: 0.98 }}
                  className={`relative rounded-2xl p-6 flex flex-col items-center text-center space-y-3 cursor-pointer overflow-hidden transition-all duration-300 border ${
                    isActive
                      ? "bg-white ring-2 ring-[#FFD700] border-[#FFD700] shadow-[0_10px_30px_rgba(255,215,0,0.25)] -translate-y-1.5"
                      : `bg-white ${item.hoverBorder} border-slate-200 shadow-sm opacity-85 hover:opacity-100`
                  }`}
                >
                  {/* Active ሲሆን የሚታይ የወርቅ መስመር */}
                  <div className={`absolute top-0 left-0 right-0 h-1.5 transition-all duration-300 ${isActive ? "bg-[#FFD700]" : "bg-transparent"}`} />

                  <div className={`p-3.5 rounded-2xl transition-colors ${isActive ? "bg-[#FFD700] text-[#001731]" : `${item.iconBg} ${item.iconColor}`}`}>
                    {item.icon}
                  </div>
                  <h3 className={`text-base font-bold transition-colors ${isActive ? "text-[#001731]" : "text-slate-900"}`}>{item.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>

      </div>

      {/* --- FOOTER / BACK TO HOME BUTTON SECTION --- */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 border-t border-slate-200 flex items-center justify-between">
        <p className="text-xs text-slate-500 font-medium">
          © {new Date().getFullYear()} Bahir Dar University. All rights reserved.
        </p>
      </div>

      <Footer />
    </section>
  );
}