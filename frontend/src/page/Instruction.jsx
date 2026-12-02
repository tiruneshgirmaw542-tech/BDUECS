import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Footer from '../component/footer.jsx';
export default function Instruction() {
  const [openFaq, setOpenFaq] = useState(null);
  const [selectedStep, setSelectedStep] = useState(null);
  const [selectedOffice, setSelectedOffice] = useState(null);
  const [faqSearch, setFaqSearch] = useState('');
  const [siteSearch, setSiteSearch] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);

  // Detailed information for each step when clicked
  const stepDetails = {
    1: {
      title: "Step 1: Login to Your Account",
      desc: "Use your official university employee credentials (username and password) provided by the IT department. If you encounter login issues, use the password recovery option or contact IT support."
    },
    2: {
      title: "Step 2: Start Clearance Request",
      desc: "Navigate to your dashboard sidebar and click on 'My Clearance'. Select 'Start New Clearance' to initialize your official clearance workflow."
    },
    3: {
      title: "Step 3: Fill Required Information",
      desc: "Provide accurate personal details, reason for clearance (resignation, retirement, contract end, etc.), and contact information for handover purposes."
    },
    4: {
      title: "Step 4: Submit Application",
      desc: "Review all your filled details carefully. Once verified, submit your application. Note that once submitted, some fields cannot be edited directly."
    },
    5: {
      title: "Step 5: Office Review & Verification",
      desc: "Your request is automatically routed to Department Head, Academic Officer, Finance, Library, Property/Asset, Sport Officer, HR, and Administration. Each office will verify if you have any pending liabilities."
    },
    6: {
      title: "Step 6: Track Status in Real-Time",
      desc: "Monitor your dashboard status tracker. You will see real-time progress indicators (Pending, Approved, or Returned with feedback) for each individual department."
    },
    7: {
      title: "Step 7: Clearance Completed",
      desc: "Once all involved offices approve your requests, your clearance status turns to 'Completed'. You can download or print your official signed clearance certificate."
    }
  };

  // Detailed information for clearance offices (Ordered by workflow sequence)
  const officeDetails = {
    deptHead: {
      title: "Department Head",
      desc: "Reviews departmental duties, teaching/workload handover, office handover, and internal department responsibilities."
    },
    academic: {
      title: "Academic Officer",
      desc: "Ensures all academic duties, grade submissions, examinations, and faculty-level requirements are fully satisfied."
    },
    finance: {
      title: "Finance Office",
      desc: "Verifies financial clearance, settlement of salary advances, loans, per diems, and any other financial liabilities."
    },
    library: {
      title: "Library",
      desc: "Checks for borrowed books, journals, or media items and ensures all library materials are returned in good condition."
    },
    property: {
      title: "Property/Asset",
      desc: "Oversees the return of university assets, office keys, furniture, laptops, and equipment assigned to the employee."
    },
    sport: {
      title: "Sport Officer",
      desc: "Verifies sport equipment, uniforms, facility obligations, and any sports-related liabilities before final clearance."
    },
    hr: {
      title: "Human Resource",
      desc: "Reviews HR files, attendance records, service agreements, and finalizes employment termination/resignation paperwork."
    },
    admin: {
      title: "Administration",
      desc: "Handles general administrative approvals, campus housing clearance (if applicable), and institutional compliance."
    }
  };

  const websiteSearchItems = [
    { title: 'Bahir Dar University Home', description: 'Official university homepage and general information.', url: 'https://www.bdu.edu.et/' },
    { title: 'About Bahir Dar University', description: 'Institutional background, mission, and university profile.', url: 'https://www.bdu.edu.et/about' },
    { title: 'College of Science', description: 'Academic units and programs at the university.', url: 'https://www.bdu.edu.et/college-of-science' },
    { title: 'Research and Academics', description: 'Academic programs, research, and university services.', url: 'https://www.bdu.edu.et/' },
    { title: 'Contact and Support', description: 'University communication and office contact information.', url: 'https://www.bdu.edu.et/contact-us' },
  ];

  const filteredWebsiteResults = websiteSearchItems.filter((item) => {
    const query = siteSearch.trim().toLowerCase();
    if (!query) return true;

    return `${item.title} ${item.description}`.toLowerCase().includes(query)
      || 'bahr dar university'.includes(query)
      || 'bdu'.includes(query);
  });

  const faqData = [
    { q: "How do I start my clearance?", a: "Log into your account, navigate to My Clearance, and click on Start New Clearance." },
    { q: "What should I do if an office rejects my clearance?", a: "Check the feedback provided by the office, correct the issue or provide the requested document, and resubmit." },
    { q: "How can I track my clearance status?", a: "You can track your real-time clearance status directly from your dashboard under the tracking section." },
    { q: "How long does the clearance process take?", a: "It typically takes 3 to 5 working days depending on the responsiveness of the respective offices." },
    { q: "What documents are required?", a: "An employee ID copy, departmental clearance forms, and any specific termination/resignation documents." },
    { q: "Who can I contact for support?", a: "You can reach out via the Contact Support page or email clearance@bdu.edu.et." }
  ];

  const filteredFaqs = faqData.filter(item => 
    item.q.toLowerCase().includes(faqSearch.toLowerCase()) || 
    item.a.toLowerCase().includes(faqSearch.toLowerCase())
  );

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const copyEmail = () => {
    navigator.clipboard.writeText("clearance@bdu.edu.et");
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2500);
  };

  return (
    <div className="bg-slate-50 min-h-screen text-slate-800">
      
      {/* 1. Header Banner Section */}
      <div className="relative bg-slate-900 text-white overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-950 to-slate-900"></div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 relative z-10 flex flex-col md:flex-row items-center justify-between">
          <div className="space-y-3 max-w-xl">
          
            <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-white">Clearance Instructions</h1>
            <p className="text-sm text-slate-200 leading-relaxed">
              Follow these steps to complete your employee clearance process smoothly and successfully. Click any step or office below for detailed guidelines.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/login" className="inline-flex items-center rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300 shadow-md">
                Start Clearance →
              </Link>
              <button type="button" onClick={() => window.print()} className="inline-flex items-center rounded-lg border border-white/60 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white hover:text-slate-900 shadow-sm">
                🖨️ Print Instructions
              </button>
            </div>
          </div>
          
          <div className="mt-6 md:mt-0">
            <div className="w-32 h-32 bg-blue-600/20 backdrop-blur-md rounded-2xl p-4 border border-white/20 flex flex-col items-center justify-center shadow-lg">
              <span className="text-4xl">📋</span>
              <span className="text-xs text-blue-200 font-semibold mt-2">Guide & Steps</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">

        {/* 2. Steps to Complete Your Clearance (Interactive Cards) */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-900 text-base">Steps to Complete Your Clearance</h3>
            <span className="text-xs text-blue-600 bg-blue-50 px-3 py-1 rounded-full font-medium border border-blue-100">
              💡 Click any step card for details
            </span>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-4 relative">
            {[
              { num: 1, title: "Login", icon: "👤", bg: "bg-blue-50 text-blue-600" },
              { num: 2, title: "Start Clearance", icon: "📄", bg: "bg-emerald-50 text-emerald-600" },
              { num: 3, title: "Fill Information", icon: "📝", bg: "bg-amber-50 text-amber-600" },
              { num: 4, title: "Submit Application", icon: "🚀", bg: "bg-purple-50 text-purple-600" },
              { num: 5, title: "Office Review", icon: "🏢", bg: "bg-indigo-50 text-indigo-600" },
              { num: 6, title: "Track Status", icon: "🔍", bg: "bg-teal-50 text-teal-600" },
              { num: 7, title: "Completed", icon: "✅", bg: "bg-green-50 text-green-600" }
            ].map((step) => (
              <div 
                key={step.num}
                onClick={() => setSelectedStep(step.num)}
                className={`flex flex-col items-center text-center space-y-2 p-3 rounded-xl border transition cursor-pointer hover:shadow-md hover:border-blue-400 ${
                  selectedStep === step.num ? 'bg-blue-50/80 border-blue-500 ring-2 ring-blue-200' : 'bg-slate-50/50 border-slate-100'
                }`}
              >
                <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow">{step.num}</div>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${step.bg}`}>{step.icon}</div>
                <h4 className="font-bold text-slate-800 text-xs">{step.title}</h4>
                <p className="text-[10px] text-slate-500 leading-tight">Click to view guidelines</p>
              </div>
            ))}
          </div>

          {/* Active Step Detailed Modal/Box */}
          {selectedStep && (
            <div className="mt-6 p-4 bg-blue-900 text-white rounded-xl shadow-inner flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fadeIn">
              <div className="space-y-1">
                <span className="text-xs uppercase tracking-wider text-amber-400 font-bold">Selected Step Guidance</span>
                <h4 className="font-bold text-sm sm:text-base">{stepDetails[selectedStep].title}</h4>
                <p className="text-xs text-blue-100">{stepDetails[selectedStep].desc}</p>
              </div>
              <button 
                onClick={() => setSelectedStep(null)}
                className="text-xs bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg border border-white/20 transition self-end sm:self-center"
              >
                Close ✕
              </button>
            </div>
          )}
        </div>

      {/* 3. Official BDU Website Search */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-blue-600 font-bold">Official Website</p>
            <h3 className="mt-1 text-xl font-black text-slate-900">Search Bahir Dar University</h3>
          </div>
          <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[10px] font-semibold text-blue-700">BDU website</span>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
          <span className="text-base">🔎</span>
          <input
            type="text"
            value={siteSearch}
            onChange={(event) => setSiteSearch(event.target.value)}
            placeholder="Search Bahir Dar University website..."
            className="w-full bg-transparent text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none"
          />
        </div>

        <div className="mt-4 space-y-2">
          {filteredWebsiteResults.length > 0 ? (
            filteredWebsiteResults.map((item) => (
              <a
                key={item.title}
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="block rounded-xl border border-slate-200 bg-slate-50 p-3 transition hover:border-blue-300 hover:bg-blue-50"
              >
                <p className="text-sm font-bold text-slate-900">{item.title}</p>
                <p className="mt-1 text-xs leading-5 text-slate-600">{item.description}</p>
                <p className="mt-2 text-[10px] font-medium text-blue-700 underline">{item.url}</p>
              </a>
            ))
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
              No matching BDU website result found for “{siteSearch}”.
            </div>
          )}
        </div>
      </div>

      {/* 4. Required Documents, Important Notes, & Clearance Offices */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Required Documents */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
            <div className="flex items-center space-x-2">
              <span className="text-emerald-600 text-lg">📄</span>
              <h3 className="font-bold text-slate-900 text-base">Required Documents</h3>
            </div>
            
            <ul className="space-y-3 text-xs text-slate-700">
              <li className="flex items-start space-x-2">
                <span className="text-emerald-600 font-bold">✓</span>
                <span>Employee ID Card (Copy)</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-emerald-600 font-bold">✓</span>
                <span>Resignation/Termination Letter (If applicable)</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-emerald-600 font-bold">✓</span>
                <span>Department Clearance Form (If applicable)</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-emerald-600 font-bold">✓</span>
                <span>Any other document required by specific offices</span>
              </li>
            </ul>

            <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl text-[11px] text-blue-800 flex items-start space-x-2">
              <span>ℹ️</span>
              <span>Make sure all documents are clear and valid before submission.</span>
            </div>
          </div>

          {/* Important Notes */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
            <div className="flex items-center space-x-2">
              <span className="text-amber-500 text-lg">🔔</span>
              <h3 className="font-bold text-slate-900 text-base">Important Notes</h3>
            </div>

            <ul className="space-y-3 text-xs text-slate-700">
              <li className="flex items-start space-x-2">
                <span className="text-amber-500 font-bold">•</span>
                <span>Provide correct and accurate information.</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-amber-500 font-bold">•</span>
                <span>Submit all required documents promptly.</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-amber-500 font-bold">•</span>
                <span>Clearance is not complete until all offices approve.</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-amber-500 font-bold">•</span>
                <span>Track your clearance status regularly.</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-amber-500 font-bold">•</span>
                <span>You will receive notifications at each stage.</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-amber-500 font-bold">•</span>
                <span>Contact support if you face any issues.</span>
              </li>
            </ul>
          </div>

          {/* Clearance Offices Involved */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
            <div className="flex items-center space-x-2">
              <span className="text-blue-600 text-lg">🏛️</span>
              <h3 className="font-bold text-slate-900 text-base">Clearance Offices Involved</h3>
            </div>
            <p className="text-[11px] text-slate-500">Click any office below to view its specific clearance role:</p>

            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {[
                { key: "deptHead", name: "Department Head", desc: "Departmental duties & handover", icon: "👔", color: "bg-indigo-600" },
                { key: "academic", name: "Academic Officer", desc: "Academic affairs & faculty clearance", icon: "🎓", color: "bg-sky-600" },
                { key: "finance", name: "Finance Office", desc: "Financial clearance & settlement", icon: "$", color: "bg-blue-600" },
                { key: "library", name: "Library", desc: "Library materials clearance", icon: "📚", color: "bg-emerald-600" },
                { key: "property", name: "Property/Asset", desc: "University property & asset clearance", icon: "📦", color: "bg-amber-600" },
                { key: "sport", name: "Sport Officer", desc: "Sport equipment & facility clearance", icon: "🏅", color: "bg-orange-600" },
                { key: "hr", name: "Human Resource", desc: "HR records & administration", icon: "👥", color: "bg-purple-600" },
                { key: "admin", name: "Administration", desc: "Administrative clearance", icon: "🛡️", color: "bg-teal-600" },
              ].map((office) => (
                <div 
                  key={office.key}
                  onClick={() => setSelectedOffice(office.key)}
                  className={`flex items-center space-x-3 p-2.5 rounded-lg border cursor-pointer transition hover:bg-blue-50/60 ${
                    selectedOffice === office.key ? 'border-blue-500 bg-blue-50 shadow-sm' : 'border-slate-100 bg-slate-50'
                  }`}
                >
                  <div className={`w-7 h-7 rounded-full ${office.color} text-white flex items-center justify-center text-xs font-bold shrink-0`}>
                    {office.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-bold text-slate-800 truncate">{office.name}</h4>
                    <p className="text-[10px] text-slate-500 truncate">{office.desc}</p>
                  </div>
                  <span className="text-xs text-slate-400">details →</span>
                </div>
              ))}
            </div>

            {/* Office Detail Popup Card */}
            {selectedOffice && (
              <div className="mt-3 p-3 bg-slate-900 text-white rounded-xl text-xs space-y-1 animate-fadeIn">
                <div className="flex items-center justify-between font-bold text-amber-400">
                  <span>{officeDetails[selectedOffice].title}</span>
                  <button onClick={() => setSelectedOffice(null)} className="text-slate-400 hover:text-white">✕</button>
                </div>
                <p className="text-[11px] text-slate-200">{officeDetails[selectedOffice].desc}</p>
              </div>
            )}
          </div>

        </div>

        {/* 4. Frequently Asked Questions (FAQ with Search Filter) */}
        <div id="faq" className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
            <h3 className="font-bold text-slate-900 text-base">Frequently Asked Questions (FAQ)</h3>
            <div className="w-full sm:w-72">
              <input 
                type="text" 
                placeholder="🔍 Search questions..."
                value={faqSearch}
                onChange={(e) => setFaqSearch(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          
          {filteredFaqs.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">No matching questions found.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredFaqs.map((item, index) => (
                <div key={index} className="border border-slate-200 rounded-xl overflow-hidden">
                  <button 
                    onClick={() => toggleFaq(index)}
                    className="w-full flex items-center justify-between p-3.5 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 text-left transition"
                  >
                    <span>{item.q}</span>
                    <span className="text-slate-500">{openFaq === index ? '▲' : '▼'}</span>
                  </button>
                  {openFaq === index && (
                    <div className="p-3 text-xs text-slate-600 bg-white border-t border-slate-100 animate-fadeIn">
                      {item.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 5. Need Help Callout with Quick Actions */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center text-xl shadow-md">
              🎧
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">Need Help?</h3>
              <p className="text-xs text-slate-500">If you have any questions or need assistance, our support team is ready to help you.</p>
            </div>
          </div>
          <div className="flex items-center space-x-3 w-full md:w-auto flex-wrap">
            <button 
              onClick={copyEmail}
              className="flex-1 md:flex-none text-center px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition border border-slate-200"
            >
              {copiedEmail ? '✅ Email Copied!' : '📋 Copy Support Email'}
            </button>
            <a 
              href="mailto:clearance@bdu.edu.et" 
              className="flex-1 md:flex-none text-center px-4 py-2 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition border border-blue-200"
            >
              ✉️ Email Support
            </a>
            <Link to="/contact" className="flex-1 md:flex-none text-center px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition shadow-sm">
              📞 Contact Support
            </Link>
          </div>
        </div>

      </div>
      <Footer />
    </div>
  );
}