import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  Mail, 
  Phone, 
  MapPin, 
  Send, 
  Clock, 
  CheckCircle2, 
  Copy, 
  Check, 
  ExternalLink,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Building,
  AlertTriangle
} from "lucide-react";
import Footer from '../component/footer.jsx';

export default function Contact() {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [openFaq, setOpenFaq] = useState(null);
  const [isOpenNow, setIsOpenNow] = useState(false);
  const [formStatus, setFormStatus] = useState('');
  
  const [formData, setFormData] = useState({
    fullName: '',
    employeeId: '',
    email: '',
    subject: '',
    category: '',
    message: ''
  });

  // Check if BDU offices are currently open (Mon-Fri, 8:00 AM - 4:30/5:00 PM EAT)
  useEffect(() => {
    const checkOfficeHours = () => {
      const now = new Date();
      // Convert to EAT (UTC+3)
      const eatOffset = 3 * 60;
      const localOffset = now.getTimezoneOffset();
      const eatTime = new Date(now.getTime() + (eatOffset + localOffset) * 60000);
      
      const day = eatTime.getDay(); // 0 = Sun, 6 = Sat
      const hours = eatTime.getHours();
      const minutes = eatTime.getMinutes();
      const currentMinutes = hours * 60 + minutes;

      const isWeekday = day >= 1 && day <= 5;
      // Working hours: 8:00 AM (480 mins) to 4:30 PM (990 mins)
      const isWorkingHour = currentMinutes >= 480 && currentMinutes <= 990;

      setIsOpenNow(isWeekday && isWorkingHour);
    };

    checkOfficeHours();
    const interval = setInterval(checkOfficeHours, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleCopyEmail = () => {
    navigator.clipboard.writeText("clearance@bdu.edu.et");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const updateField = (field, value) => {
    setFormData((current) => ({ ...current, [field]: value }));
    setFormStatus('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormStatus('Your message has been received. The Employee Clearance Support Office will contact you via your email during working hours.');
    setFormData({
      fullName: '',
      employeeId: '',
      email: '',
      subject: '',
      category: '',
      message: ''
    });
  };

  const supportCategories = [
    { name: 'Clearance Application', icon: '📄' },
    { name: 'Clearance Status', icon: '🔍' },
    { name: 'Document Problem', icon: '📁' },
    { name: 'Office Approval', icon: '🏛️' },
    { name: 'Login / Account', icon: '👤' },
    { name: 'Technical Problem', icon: '⚙️' },
    { name: 'Other', icon: '❓' }
  ];

  const faqs = [
    {
      q: "How do I start my clearance?",
      a: "Use the Get Started button, sign in with your employee account, and submit your clearance application with the required documents[cite: 2]."
    },
    {
      q: "How can I track my clearance status?",
      a: "Sign in to your employee account and open the clearance status page to see each responsible office and its current approval status[cite: 2]."
    },
    {
      q: "What documents are required?",
      a: "Requirements depend on your clearance case. Review the Instructions page and upload clear copies of the documents requested by each office[cite: 2]."
    },
    {
      q: "What if my clearance is returned by an office?",
      a: "Read the office comment, correct the issue, and resubmit the required document. Contact support if you need clarification about the return[cite: 2]."
    },
    {
      q: "How long does the clearance process take?",
      a: "Processing time depends on the responsible offices and document completeness (typically 2–5 working days once physical assets are returned). You can track progress online after submitting[cite: 1, 2]."
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col justify-between">
      
      {/* HEADER BANNER SECTION */}
      <div className="relative bg-slate-900 text-white overflow-hidden">
        <div className="absolute inset-0 opacity-40 bg-cover bg-center" style={{ backgroundImage: `url('/background-image.jpg')` }}></div>
        <div className="absolute inset-0 bg-gradient-to-r from-blue-950/90 to-slate-900/70"></div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 relative z-10">
          
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight mb-2 text-white">Contact Us</h1>
          <p className="text-xs sm:text-base text-slate-200">
            Have questions about the employee clearance process? Direct contacts, support categories, and helpdesk channels are ready to assist you.
          </p>
        </div>
      </div>

      {/* MAIN CONTAINER */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 flex-1 flex flex-col space-y-8">
        
        {/* TOP ROW: CONTACT INFO & SUPPORT FORM */}
        <div className="grid gap-8 lg:grid-cols-12 items-stretch">
          
          {/* LEFT COLUMN: OFFICE & HELPDESK INFO */}
          <div className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm flex flex-col justify-between gap-6">
            <div>
              {/* Status Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                  <span className="h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
                  BDU Helpdesk Support
                </div>

                {/* Dynamic Campus Open Status */}
                <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                  isOpenNow ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-amber-50 text-amber-700 border border-amber-200"
                }`}>
                  <span className={`h-2 w-2 rounded-full ${isOpenNow ? "bg-emerald-500" : "bg-amber-500"}`} />
                  {isOpenNow ? "Offices Open Now" : "Offices Closed"}
                </div>
              </div>

              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-tight">
                Clearance Support Center
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
                Direct communication channels for Bahir Dar University staff exit and clearance procedures.
              </p>

              {/* INTERACTIVE CONTACT CARDS */}
              <div className="mt-6 space-y-3">
                
                {/* Location Link */}
                <a 
                  href="https://www.google.com/maps/search/?api=1&query=Bahir+Dar+University%2C+Bahir+Dar%2C+Ethiopia" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="group flex items-start gap-3.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 hover:bg-blue-50/50 hover:border-blue-200 transition"
                >
                  <div className="p-2.5 rounded-xl bg-blue-100 text-blue-600 shrink-0 group-hover:bg-blue-600 group-hover:text-white transition">
                    <MapPin size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-slate-900 text-xs sm:text-sm">Main Campus HQ</h3>
                      <ExternalLink size={14} className="text-slate-400 group-hover:text-blue-600 transition" />
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600 truncate">
                      Employee Clearance Office, Bahir Dar, Ethiopia
                    </p>
                  </div>
                </a>

                {/* Direct Phone Call Link */}
                <a 
                  href="tel:+251582201010" 
                  className="group flex items-start gap-3.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 hover:bg-amber-50/50 hover:border-amber-200 transition"
                >
                  <div className="p-2.5 rounded-xl bg-amber-100 text-amber-700 shrink-0 group-hover:bg-amber-600 group-hover:text-white transition">
                    <Phone size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-slate-900 text-xs sm:text-sm">Hotline & Extension</h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                      +251 58 220 1010 / +251 58 226 4066
                    </p>
                  </div>
                </a>

                {/* Email with Quick Copy Feature */}
                <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
                    <Mail size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-slate-900 text-xs sm:text-sm">Official Email</h3>
                      <button 
                        onClick={handleCopyEmail}
                        title="Copy Email Address"
                        className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1 bg-white px-2 py-0.5 rounded border border-slate-200 hover:border-blue-300 transition cursor-pointer"
                      >
                        {copied ? (
                          <>
                            <Check size={12} className="text-emerald-600" />
                            <span className="text-emerald-600 text-[10px]">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy size={12} />
                            <span className="text-[10px]">Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                    <a href="mailto:clearance@bdu.edu.et" className="mt-0.5 text-xs text-slate-600 hover:underline block truncate">
                      clearance@bdu.edu.et
                    </a>
                  </div>
                </div>

              </div>

              {/* QUICK DEPARTMENT CONTACT EXTENSIONS */}
              <div className="mt-5 p-3.5 rounded-2xl bg-slate-100/70 border border-slate-200">
                <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5 uppercase tracking-wider">
                  <Building size={14} className="text-blue-600" />
                  Key Department Extensions
                </h4>
                <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                  <div className="bg-white p-1.5 rounded-lg border border-slate-200/60">
                    <span className="font-semibold text-slate-800 block">Library Hub:</span> Ext. 104
                  </div>
                  <div className="bg-white p-1.5 rounded-lg border border-slate-200/60">
                    <span className="font-semibold text-slate-800 block">Property & Store:</span> Ext. 212
                  </div>
                  <div className="bg-white p-1.5 rounded-lg border border-slate-200/60">
                    <span className="font-semibold text-slate-800 block">Finance Dept:</span> Ext. 305
                  </div>
                  <div className="bg-white p-1.5 rounded-lg border border-slate-200/60">
                    <span className="font-semibold text-slate-800 block">HR Directorate:</span> Ext. 401
                  </div>
                </div>
              </div>

            </div>

            {/* Operating Hours Footer */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-medium">
              <span className="flex items-center gap-1.5">
                <Clock size={14} className="text-blue-600" />
                Mon – Fri (8:00 AM – 4:30 PM EAT)
              </span>
            </div>
          </div>

          {/* RIGHT COLUMN: DETAILED CONTACT SUPPORT FORM */}
          <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                Send a Message
              </span>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900">
                Contact the Support Team
              </h2>
              <p className="text-xs text-slate-500 mt-1">Send us a detailed inquiry regarding your clearance process and we will respond promptly.</p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Full Name *
                    </label>
                    <input 
                      type="text"
                      required
                      value={formData.fullName}
                      onChange={(e) => updateField('fullName', e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs text-slate-800 placeholder-slate-400 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition" 
                      placeholder="e.g. Dr. Abebe Kebede" 
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Employee ID *
                    </label>
                    <input 
                      type="text"
                      required
                      value={formData.employeeId}
                      onChange={(e) => updateField('employeeId', e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs text-slate-800 placeholder-slate-400 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition" 
                      placeholder="e.g. BDU/EMP/1024" 
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Email Address *
                    </label>
                    <input 
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs text-slate-800 placeholder-slate-400 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition" 
                      placeholder="username@bdu.edu.et" 
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Subject / Issue Type *
                    </label>
                    <select 
                      required
                      value={formData.subject}
                      onChange={(e) => updateField('subject', e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition"
                    >
                      <option value="">Select subject</option>
                      <option value="General Inquiry">General Inquiry</option>
                      <option value="Technical Issue">Technical Issue</option>
                      <option value="Clearance Delay">Clearance Delay</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Category *
                  </label>
                  <select 
                    required
                    value={formData.category}
                    onChange={(e) => updateField('category', e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition"
                  >
                    <option value="">Select a category</option>
                    <option value="Clearance Application">Clearance Application</option>
                    <option value="Clearance Status">Clearance Status</option>
                    <option value="Document Problem">Document Problem</option>
                    <option value="Office Approval">Office Approval</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Detailed Message *
                  </label>
                  <textarea 
                    rows={4} 
                    required
                    value={formData.message}
                    onChange={(e) => updateField('message', e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs text-slate-800 placeholder-slate-400 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition resize-none" 
                    placeholder="Describe your inquiry, asset return details, or departmental issue..."
                  ></textarea>
                </div>

                <div className="pt-2 flex flex-col gap-3">
                  <button 
                    type="submit" 
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 transition active:scale-95 cursor-pointer"
                  >
                    <Send size={16} />
                    Send Message
                  </button>

                  {formStatus && (
                    <div role="status" className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-3 animate-fade-in">
                      <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                      <span>{formStatus}</span>
                    </div>
                  )}
                </div>
              </form>
            </div>
          </div>

        </div>

        {/* MIDDLE ROW: SUPPORT CATEGORIES & FAQ ACCORDION */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Support Categories (Left - 5 spans) */}
          <div className="lg:col-span-5 bg-white p-6 rounded-3xl shadow-sm border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider flex items-center gap-1.5">
              <Building size={16} className="text-blue-600" />
              Support Categories
            </h3>
            <div className="space-y-2">
              {supportCategories.map((cat) => (
                <button 
                  type="button" 
                  key={cat.name} 
                  onClick={() => updateField('category', cat.name)} 
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl transition border text-xs font-medium text-left cursor-pointer ${
                    formData.category === cat.name ? 'border-blue-300 bg-blue-50 text-blue-800' : 'border-slate-100 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <span>{cat.icon}</span>
                    <span>{cat.name}</span>
                  </div>
                  <span className="text-slate-400">&gt;</span>
                </button>
              ))}
            </div>
          </div>

          {/* Frequently Asked Questions (Right - 7 spans) */}
          <div className="lg:col-span-7 bg-white p-6 rounded-3xl shadow-sm border border-slate-200 space-y-4 flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <HelpCircle size={16} className="text-blue-600" />
                Frequently Asked Questions
              </h3>
              <div className="space-y-2.5">
                {faqs.map((faq, index) => (
                  <div key={index} className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                    <button
                      onClick={() => setOpenFaq(openFaq === index ? null : index)}
                      className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-slate-800 flex items-center justify-between hover:bg-slate-50 transition cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      {openFaq === index ? <ChevronUp size={14} className="text-blue-600" /> : <ChevronDown size={14} className="text-slate-400" />}
                    </button>
                    {openFaq === index && (
                      <div className="px-3.5 py-2.5 text-[11px] text-slate-600 border-t border-slate-100 bg-slate-50/50 leading-relaxed">
                        {faq.a}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 text-center border-t border-slate-100">
              <Link to="/instructions" className="inline-block px-5 py-2 border border-blue-600 text-blue-600 hover:bg-blue-50 text-xs font-semibold rounded-xl transition">
                View All Instructions & Guidelines &rarr;
              </Link>
            </div>
          </div>

        </div>

        {/* LOCATION & MAP PREVIEW SECTION */}
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 space-y-4">
          <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider flex items-center gap-1.5">
            <MapPin size={16} className="text-blue-600" />
            Our Location
          </h3>
          <p className="text-xs text-slate-500">Visit us physically at Bahir Dar University Main Campus for direct office assistance[cite: 2].</p>
          
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 items-center">
            <div>
              <a 
                href="https://www.google.com/maps/search/?api=1&query=Bahir+Dar+University%2C+Bahir+Dar%2C+Ethiopia" 
                target="_blank" 
                rel="noreferrer" 
                className="inline-flex items-center space-x-2 px-4 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl text-xs font-semibold transition"
              >
                <span>📍</span>
                <span>Get Directions on Map</span>
              </a>
            </div>
            <div className="lg:col-span-3 h-36 bg-slate-100 rounded-2xl overflow-hidden border border-slate-200 relative flex items-center justify-center">
              <div className="text-slate-500 font-semibold text-xs flex items-center gap-2">
                <MapPin size={16} className="text-blue-600" />
                Bahir Dar University - Main Campus Support Center
              </div>
            </div>
          </div>
        </div>

        {/* IMPORTANT NOTICE BANNER */}
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-start space-x-3 text-xs text-amber-900">
          <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" />
          <p>
            <strong className="font-bold">Important Notice:</strong> For urgent clearance holds or emergency department sign-offs, please contact the responsible focal person directly during working hours or submit your issue through the support form[cite: 2].
          </p>
        </div>

      </div>

      {/* FOOTER SECTION WITH BACK BUTTON */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 border-t border-slate-200 flex items-center justify-between">
        <p className="text-xs text-slate-500 font-medium">
          © {new Date().getFullYear()} Bahir Dar University. All rights reserved.
        </p>

       
      </div>

      <Footer />
    </div>
  );
}