import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle, ShieldAlert, Stamp, Users, X } from "lucide-react";
import Hero from "../component/Hero.jsx";
import { useApp } from "../context/AppContext.jsx";
import dashboardImg from "../assets/imain campse.png";
import workflowImg from "../assets/image library.png";
import securityImg from "../assets/image administration.png";
import studentCenterImage from "../assets/studentcenter.png";
import campusGroundsImage from "../assets/campasground.png";
import nightViewImage from "../assets/nightview.png";

const featureCards = [
  { id: 1, title: "Multi-Role Dashboards", description: "Tailored interfaces for Admin, Department Heads, HR, and Employees.", detail: "Every role receives the tools and approvals relevant to its work, with clear permissions and a focused dashboard.", image: dashboardImg, badge: "Dashboards", path: "/login", items: ["Admin", "Employee", "Library", "Finance", "Property", "ICT", "HR", "Academic"] },
  { id: 2, title: "Automated Workflows", description: "Streamlined clearance tracking across all departments in real time.", detail: "A request moves through the institutional sequence with each decision recorded and visible to the employee.", image: workflowImg, badge: "Workflows", path: "/instructions", items: ["Employee submits request", "Department reviews", "Library and Finance approve", "Property and ICT verify", "Academic and HR finalize", "Certificate generated"] },
  { id: 3, title: "Secure & Verified", description: "Secure records with digital certificates and audit trails.", detail: "Digital records, approval history, and certificate verification create a reliable institutional record for every clearance.", image: securityImg, badge: "Security", path: "/contact", security: true },
];

const steps = [
  { number: 1, title: "Request Submission", description: "Employee initiates clearance with the required details.", detail: "Sign in, provide your employment details and reason for clearance, then submit the request to start the workflow.", icon: <Users className="h-8 w-8" />, action: "Proceed to Login", path: "/login" },
  { number: 2, title: "Department Approvals", description: "Officers review and approve the request sequentially.", detail: "Department Heads, Library, Finance, Property, ICT, Academic, HR, and Administration review the request in sequence.", icon: <CheckCircle className="h-8 w-8" />, action: "Read Instructions", path: "/instructions" },
  { number: 3, title: "Final Certificate", description: "The employee receives a verified digital certificate.", detail: "After all required approvals are complete, a digitally signed clearance certificate is generated for download and verification.", icon: <Stamp className="h-8 w-8" />, action: "Sign In to View", path: "/login" },
];

const gallery = [
  [dashboardImg, "Main Campus"], [workflowImg, "Library Complex"], [securityImg, "Administrative Center"],
  [studentCenterImage, "Student Center"], [campusGroundsImage, "Campus Grounds"], [nightViewImage, "Evening View"],
];
const demoRecords = {
  "BDU-2024-001": { employee: "Mekdes Alemu", department: "Procurement", current: 5 },
  "EMP-1001": { employee: "Samuel Tesfaye", department: "ICT", current: 7 },
};

export default function Home() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t, lang, playClickSound, clearanceProgress } = useApp();
  const [selectedCard, setSelectedCard] = useState(null);
  const [selectedStep, setSelectedStep] = useState(null);
  const [employeeId, setEmployeeId] = useState("");
  const [record, setRecord] = useState(null);
  const [lookupMessage, setLookupMessage] = useState("");
  const go = (path) => { playClickSound(); navigate(path); };
  const checkStatus = (event) => { event.preventDefault(); playClickSound(); const result = demoRecords[employeeId.trim().toUpperCase()]; setRecord(result || null); setLookupMessage(result ? "" : t.home.noRecord); };
  const progress = record ? clearanceProgress.map((item, index) => ({ ...item, status: index < record.current ? "approved" : index === record.current ? "pending" : "waiting" })) : [];

  useEffect(() => {
    const targetCards = {
      "#multi-role-dashboards": { id: "multi-role-dashboards", card: featureCards[0] },
      "#automated-workflows": { id: "automated-workflows", card: featureCards[1] },
    };
    const targetCard = targetCards[location.hash];
    if (location.hash === "#clearance-status-tracking") {
      const target = document.getElementById("clearance-status-tracking");
      if (!target) return;

      setSelectedStep(steps[1]);
      requestAnimationFrame(() => {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      return;
    }
    if (!targetCard) return;

    const target = document.getElementById(targetCard.id);
    if (!target) return;

    setSelectedCard(targetCard.card);
    requestAnimationFrame(() => {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }, [location.hash]);

  return <main className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
    <Hero />
    <section className="bg-gradient-to-b from-white to-slate-100 px-5 py-20 dark:from-slate-900 dark:to-slate-950 sm:px-8 lg:px-12"><div className="mx-auto max-w-7xl"><div className="mb-14 text-center"><p className="text-sm font-bold uppercase tracking-[0.2em] text-teal-600">BDUES PORTAL</p><h2 className="mt-3 text-3xl font-black tracking-tight text-[#001731] dark:text-white sm:text-4xl">Core Functionalities</h2><p className="mx-auto mt-4 max-w-2xl text-slate-600 dark:text-slate-400">A transparent digital workflow for every employee, officer, and approval office.</p></div><div className="grid gap-8 md:grid-cols-3">{featureCards.map((feature, index) => <motion.button type="button" id={feature.id === 1 ? "multi-role-dashboards" : feature.id === 2 ? "automated-workflows" : undefined} key={feature.id} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.12 }} whileHover={{ y: -7 }} onClick={() => { playClickSound(); setSelectedCard(feature); }} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-lg transition-shadow hover:shadow-2xl dark:border-slate-800 dark:bg-slate-900"><div className="relative h-56 overflow-hidden bg-slate-900"><img src={feature.image} alt={feature.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-110" /><div className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" /><span className="absolute right-4 top-4 bg-amber-300 px-3 py-1 text-xs font-bold text-slate-950">{feature.badge}</span></div><div className="p-6"><h3 className="flex items-center justify-between text-xl font-bold text-[#001731] dark:text-white">{feature.title}<ArrowRight className="h-5 w-5 text-teal-600 transition group-hover:translate-x-1" /></h3><p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">{feature.description}</p><p className="mt-5 border-t border-slate-100 pt-4 text-xs font-bold text-teal-600 dark:border-slate-800">View details</p></div></motion.button>)}</div></div></section>

    <section id="clearance-status-tracking" className="bg-[#001731] px-5 py-20 text-white sm:px-8 lg:px-12"><div className="mx-auto max-w-7xl"><div className="mb-14 text-center"><h2 className="text-3xl font-black sm:text-4xl">How It Works</h2><p className="mx-auto mt-4 max-w-2xl text-slate-300">Simple, transparent, and streamlined clearance in three steps.</p></div><div className="grid gap-8 md:grid-cols-3">{steps.map((step, index) => <motion.button type="button" key={step.number} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.12 }} whileHover={{ y: -6 }} onClick={() => { playClickSound(); setSelectedStep(step); }} className="relative rounded-2xl border border-white/10 bg-white/[0.06] p-8 text-center shadow-lg hover:bg-white/[0.1]"><span className="absolute -top-5 left-1/2 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full bg-amber-300 text-xl font-black text-slate-950">{step.number}</span><div className="mt-3 flex justify-center text-amber-300">{step.icon}</div><h3 className="mt-4 text-xl font-bold">{step.title}</h3><p className="mt-3 text-sm leading-6 text-slate-300">{step.description}</p><span className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-amber-300">Click for details <ArrowRight size={14} /></span></motion.button>)}</div></div></section>

    <section className="bg-slate-50 px-5 py-20 dark:bg-slate-950 sm:px-8 lg:px-12"><div className="mx-auto max-w-7xl"><div className="mb-14 text-center"><h2 className="text-3xl font-black text-[#001731] dark:text-white sm:text-4xl">Campus Gallery</h2><p className="mx-auto mt-4 max-w-2xl text-slate-600 dark:text-slate-400">A visual tour of Bahir Dar University's facilities and campus life.</p></div><div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{gallery.map(([image, title], index) => <motion.div key={title} initial={{ opacity: 0, scale: 0.96 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: index * 0.08 }} className="group relative h-72 overflow-hidden rounded-2xl bg-slate-200 shadow-md"><img src={image} alt={title} className="h-full w-full object-cover transition duration-500 group-hover:scale-110" /><div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-6 pt-16"><h3 className="font-bold text-white">{title}</h3></div></motion.div>)}</div></div></section>

    <section className="bg-gradient-to-r from-blue-700 to-[#001731] px-5 py-16 text-center text-white sm:px-8 lg:px-12"><h2 className="text-3xl font-black sm:text-4xl">Ready to Get Started?</h2><p className="mx-auto mt-4 max-w-xl text-blue-100">Access the official employee clearance system dashboard now.</p><button onClick={() => go("/login")} className="mt-8 inline-flex items-center gap-2 bg-amber-300 px-8 py-3 font-extrabold text-slate-950 shadow-xl hover:bg-amber-200">Login to System <ArrowRight size={18} /></button></section>

    <AnimatePresence>{selectedCard && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" onClick={() => setSelectedCard(null)}><motion.div initial={{ opacity: 0, scale: 0.94, y: 18 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.94, y: 18 }} onClick={(event) => event.stopPropagation()} className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white text-slate-900 shadow-2xl dark:bg-slate-900 dark:text-white"><button type="button" aria-label="Close details" onClick={() => setSelectedCard(null)} className="absolute right-4 top-4 z-10 rounded-full bg-black/50 p-2 text-white hover:bg-black"><X size={18} /></button><img src={selectedCard.image} alt={selectedCard.title} className="h-48 w-full object-cover" /><div className="p-7"><p className="text-xs font-bold uppercase tracking-widest text-teal-600">{selectedCard.badge}</p><h3 className="mt-2 text-2xl font-black">{selectedCard.title}</h3><p className="mt-4 leading-7 text-slate-600 dark:text-slate-300">{selectedCard.detail}</p>{selectedCard.security ? <div className="mt-5 flex gap-3 bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-400/10 dark:text-amber-200"><ShieldAlert className="shrink-0" size={20} /> Institutional audit trails protect each clearance transition.</div> : <div className="mt-5 space-y-2">{selectedCard.items.map((item, index) => <div key={item} className="flex items-center gap-3 border-b border-slate-100 py-2 text-sm dark:border-slate-800"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-teal-700 dark:bg-teal-400/20 dark:text-teal-300">{index + 1}</span>{item}</div>)}</div>}<button type="button" onClick={() => go(selectedCard.path)} className="mt-7 w-full bg-blue-600 py-3 font-bold text-white hover:bg-blue-700">Continue</button></div></motion.div></div>}</AnimatePresence>
    <AnimatePresence>{selectedStep && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" onClick={() => setSelectedStep(null)}><motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} onClick={(event) => event.stopPropagation()} className="relative w-full max-w-md rounded-2xl bg-white p-8 text-slate-900 shadow-2xl dark:bg-slate-900 dark:text-white"><button type="button" aria-label="Close step details" onClick={() => setSelectedStep(null)} className="absolute right-4 top-4 rounded-full bg-slate-100 p-2 dark:bg-slate-800"><X size={18} /></button><div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-100 font-black text-teal-700 dark:bg-teal-400/20 dark:text-teal-300">{selectedStep.number}</div><h3 className="mt-5 text-2xl font-black">{selectedStep.title}</h3><p className="mt-4 leading-7 text-slate-600 dark:text-slate-300">{selectedStep.detail}</p><button type="button" onClick={() => go(selectedStep.path)} className="mt-7 w-full bg-blue-600 py-3 font-bold text-white hover:bg-blue-700">{selectedStep.action}</button></motion.div></div>}</AnimatePresence>
  </main>;
}
