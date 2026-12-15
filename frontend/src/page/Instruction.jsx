import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Footer from '../component/footer.jsx';
import { useApp } from '../context/AppContext.jsx';
export default function Instruction() {
  const { t } = useApp();
  const translations = t.instructions;
  const [openFaq, setOpenFaq] = useState(null);
  const [selectedStep, setSelectedStep] = useState(null);
  const [selectedOffice, setSelectedOffice] = useState(null);
  const [faqSearch, setFaqSearch] = useState('');
  const [siteSearch, setSiteSearch] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);

  const stepCards = [
    { num: 1, icon: "👤", bg: "bg-blue-50 text-blue-600" },
    { num: 2, icon: "📄", bg: "bg-emerald-50 text-emerald-600" },
    { num: 3, icon: "📝", bg: "bg-amber-50 text-amber-600" },
    { num: 4, icon: "🚀", bg: "bg-purple-50 text-purple-600" },
    { num: 5, icon: "🏢", bg: "bg-indigo-50 text-indigo-600" },
    { num: 6, icon: "🔍", bg: "bg-teal-50 text-teal-600" },
    { num: 7, icon: "✅", bg: "bg-green-50 text-green-600" },
  ];

  const officeCards = [
    { key: "deptHead", icon: "👔", color: "bg-indigo-600" },
    { key: "academic", icon: "🎓", color: "bg-sky-600" },
    { key: "finance", icon: "$", color: "bg-blue-600" },
    { key: "library", icon: "📚", color: "bg-emerald-600" },
    { key: "property", icon: "📦", color: "bg-amber-600" },
    { key: "sport", icon: "🏅", color: "bg-orange-600" },
    { key: "hr", icon: "👥", color: "bg-purple-600" },
    { key: "admin", icon: "🛡️", color: "bg-teal-600" },
  ];

  const websiteUrls = [
    'https://www.bdu.edu.et/',
    'https://www.bdu.edu.et/about',
    'https://www.bdu.edu.et/college-of-science',
    'https://www.bdu.edu.et/',
    'https://www.bdu.edu.et/contact-us',
  ];
  const websiteSearchItems = translations.website.items.map((item, index) => ({
    ...item,
    url: websiteUrls[index],
  }));

  const filteredWebsiteResults = websiteSearchItems.filter((item) => {
    const query = siteSearch.trim().toLowerCase();
    if (!query) return true;

    return `${item.title} ${item.description}`.toLowerCase().includes(query)
      || 'bahir dar university'.includes(query)
      || 'bdu'.includes(query);
  });

  const filteredFaqs = translations.faqs.filter(item =>
    item.question.toLowerCase().includes(faqSearch.toLowerCase()) ||
    item.answer.toLowerCase().includes(faqSearch.toLowerCase())
  );
  const selectedStepDetails = selectedStep ? translations.steps[selectedStep - 1] : null;
  const selectedOfficeDetails = selectedOffice ? translations.offices[selectedOffice] : null;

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
          
            <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-white">{translations.title}</h1>
            <p className="text-sm text-slate-200 leading-relaxed">
              {translations.intro}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/login" className="inline-flex items-center rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300 shadow-md">
                {translations.startClearance} →
              </Link>
              <button type="button" onClick={() => window.print()} className="inline-flex items-center rounded-lg border border-white/60 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white hover:text-slate-900 shadow-sm">
                🖨️ {translations.printInstructions}
              </button>
            </div>
          </div>
          
          <div className="mt-6 md:mt-0">
            <div className="w-32 h-32 bg-blue-600/20 backdrop-blur-md rounded-2xl p-4 border border-white/20 flex flex-col items-center justify-center shadow-lg">
              <span className="text-4xl">📋</span>
              <span className="text-xs text-blue-200 font-semibold mt-2">{translations.guideAndSteps}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">

        {/* 2. Steps to Complete Your Clearance (Interactive Cards) */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-900 text-base">{translations.stepsTitle}</h3>
            <span className="text-xs text-blue-600 bg-blue-50 px-3 py-1 rounded-full font-medium border border-blue-100">
              💡 {translations.stepHint}
            </span>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-4 relative">
            {stepCards.map((step) => (
              <div 
                key={step.num}
                onClick={() => setSelectedStep(step.num)}
                className={`flex flex-col items-center text-center space-y-2 p-3 rounded-xl border transition cursor-pointer hover:shadow-md hover:border-blue-400 ${
                  selectedStep === step.num ? 'bg-blue-50/80 border-blue-500 ring-2 ring-blue-200' : 'bg-slate-50/50 border-slate-100'
                }`}
              >
                <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow">{step.num}</div>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${step.bg}`}>{step.icon}</div>
                <h4 className="font-bold text-slate-800 text-xs">{translations.steps[step.num - 1].label}</h4>
                <p className="text-[10px] text-slate-500 leading-tight">{translations.clickToViewGuidelines}</p>
              </div>
            ))}
          </div>

          {/* Active Step Detailed Modal/Box */}
          {selectedStepDetails && (
            <div className="mt-6 p-4 bg-blue-900 text-white rounded-xl shadow-inner flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fadeIn">
              <div className="space-y-1">
                <span className="text-xs uppercase tracking-wider text-amber-400 font-bold">{translations.selectedStepGuidance}</span>
                <h4 className="font-bold text-sm sm:text-base">{selectedStepDetails.title}</h4>
                <p className="text-xs text-blue-100">{selectedStepDetails.description}</p>
              </div>
              <button 
                onClick={() => setSelectedStep(null)}
                className="text-xs bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg border border-white/20 transition self-end sm:self-center"
              >
                {translations.close} ✕
              </button>
            </div>
          )}
        </div>

      {/* 3. Official BDU Website Search */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-blue-600 font-bold">{translations.website.eyebrow}</p>
            <h3 className="mt-1 text-xl font-black text-slate-900">{translations.website.title}</h3>
          </div>
          <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[10px] font-semibold text-blue-700">{translations.website.badge}</span>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
          <span className="text-base">🔎</span>
          <input
            type="text"
            value={siteSearch}
            onChange={(event) => setSiteSearch(event.target.value)}
            placeholder={translations.website.searchPlaceholder}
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
              {translations.website.noResults}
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
              <h3 className="font-bold text-slate-900 text-base">{translations.documents.title}</h3>
            </div>
            
            <ul className="space-y-3 text-xs text-slate-700">
              {translations.documents.items.map((item) => (
                <li key={item} className="flex items-start space-x-2">
                  <span className="text-emerald-600 font-bold">✓</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl text-[11px] text-blue-800 flex items-start space-x-2">
              <span>ℹ️</span>
              <span>{translations.documents.reminder}</span>
            </div>
          </div>

          {/* Important Notes */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
            <div className="flex items-center space-x-2">
              <span className="text-amber-500 text-lg">🔔</span>
              <h3 className="font-bold text-slate-900 text-base">{translations.notes.title}</h3>
            </div>

            <ul className="space-y-3 text-xs text-slate-700">
              {translations.notes.items.map((note) => (
                <li key={note} className="flex items-start space-x-2">
                  <span className="text-amber-500 font-bold">•</span>
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Clearance Offices Involved */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
            <div className="flex items-center space-x-2">
              <span className="text-blue-600 text-lg">🏛️</span>
              <h3 className="font-bold text-slate-900 text-base">{translations.offices.title}</h3>
            </div>
            <p className="text-[11px] text-slate-500">{translations.offices.hint}</p>

            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {officeCards.map((office) => (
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
                    <h4 className="text-xs font-bold text-slate-800 truncate">{translations.offices[office.key].name}</h4>
                    <p className="text-[10px] text-slate-500 truncate">{translations.offices[office.key].summary}</p>
                  </div>
                  <span className="text-xs text-slate-400">{translations.offices.detailsLabel} →</span>
                </div>
              ))}
            </div>

            {/* Office Detail Popup Card */}
            {selectedOfficeDetails && (
              <div className="mt-3 p-3 bg-slate-900 text-white rounded-xl text-xs space-y-1 animate-fadeIn">
                <div className="flex items-center justify-between font-bold text-amber-400">
                  <span>{selectedOfficeDetails.name}</span>
                  <button
                    onClick={() => setSelectedOffice(null)}
                    aria-label={translations.close}
                    className="text-slate-400 hover:text-white"
                  >
                    ✕
                  </button>
                </div>
                <p className="text-[11px] text-slate-200">{selectedOfficeDetails.description}</p>
              </div>
            )}
          </div>

        </div>

        {/* 4. Frequently Asked Questions (FAQ with Search Filter) */}
        <div id="faq" className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
            <h3 className="font-bold text-slate-900 text-base">{translations.faqTitle}</h3>
            <div className="w-full sm:w-72">
              <input 
                type="text" 
                placeholder={`🔍 ${translations.faqSearchPlaceholder}`}
                aria-label={translations.faqSearchPlaceholder}
                value={faqSearch}
                onChange={(e) => setFaqSearch(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          
          {filteredFaqs.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">{translations.noFaqResults}</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredFaqs.map((item, index) => (
                <div key={index} className="border border-slate-200 rounded-xl overflow-hidden">
                  <button 
                    onClick={() => toggleFaq(index)}
                    className="w-full flex items-center justify-between p-3.5 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 text-left transition"
                  >
                    <span>{item.question}</span>
                    <span className="text-slate-500">{openFaq === index ? '▲' : '▼'}</span>
                  </button>
                  {openFaq === index && (
                    <div className="p-3 text-xs text-slate-600 bg-white border-t border-slate-100 animate-fadeIn">
                      {item.answer}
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
              <h3 className="font-bold text-slate-900 text-base">{translations.help.title}</h3>
              <p className="text-xs text-slate-500">{translations.help.description}</p>
            </div>
          </div>
          <div className="flex items-center space-x-3 w-full md:w-auto flex-wrap">
            <button 
              onClick={copyEmail}
              className="flex-1 md:flex-none text-center px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition border border-slate-200"
            >
              {copiedEmail ? `✅ ${translations.help.emailCopied}` : `📋 ${translations.help.copyEmail}`}
            </button>
            <a 
              href="mailto:clearance@bdu.edu.et" 
              className="flex-1 md:flex-none text-center px-4 py-2 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition border border-blue-200"
            >
              ✉️ {translations.help.emailSupport}
            </a>
            <Link to="/contact" className="flex-1 md:flex-none text-center px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition shadow-sm">
              📞 {translations.help.contactSupport}
            </Link>
          </div>
        </div>

      </div>
      <Footer />
    </div>
  );
}