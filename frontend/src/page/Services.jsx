import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  UserCheck, 
  CreditCard, 
  BookOpen, 
  Laptop, 
  Trophy,
  PackageCheck, 
  Building2, 
  ShieldCheck, 
  HelpCircle,
  ArrowRight,
  CheckCircle2,
  Clock
} from 'lucide-react';
import Footer from '../component/footer.jsx';
import { useApp } from '../context/AppContext.jsx';

const cards = [
  { 
    id: 'hr',
    translationKey: 'hr',
    icon: UserCheck,
    color: 'text-blue-600 bg-blue-50 border-blue-200 group-hover:bg-blue-600 group-hover:text-white',
    activeColor: 'border-blue-500 ring-2 ring-blue-500/20 bg-blue-50/30',
    path: '/clearance/hr',
    status: 'inProgress'
  },
  { 
    id: 'finance',
    translationKey: 'finance',
    icon: CreditCard,
    color: 'text-emerald-600 bg-emerald-50 border-emerald-200 group-hover:bg-emerald-600 group-hover:text-white',
    activeColor: 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/30',
    path: '/clearance/finance',
    status: 'pending'
  },
  { 
    id: 'library',
    translationKey: 'library',
    icon: BookOpen,
    color: 'text-amber-600 bg-amber-50 border-amber-200 group-hover:bg-amber-600 group-hover:text-white',
    activeColor: 'border-amber-500 ring-2 ring-amber-500/20 bg-amber-50/30',
    path: '/clearance/library',
    status: 'completed'
  },
  { 
    id: 'sport',
    translationKey: 'sport',
    icon: Trophy,
    color: 'text-orange-600 bg-orange-50 border-orange-200 group-hover:bg-orange-600 group-hover:text-white',
    activeColor: 'border-orange-500 ring-2 ring-orange-500/20 bg-orange-50/30',
    path: '/clearance/sport',
    status: 'pending'
  },
  { 
    id: 'ict',
    translationKey: 'ict',
    icon: Laptop,
    color: 'text-purple-600 bg-purple-50 border-purple-200 group-hover:bg-purple-600 group-hover:text-white',
    activeColor: 'border-purple-500 ring-2 ring-purple-500/20 bg-purple-50/30',
    path: '/clearance/ict',
    status: 'inProgress'
  },
  { 
    id: 'property',
    translationKey: 'property',
    icon: PackageCheck,
    color: 'text-indigo-600 bg-indigo-50 border-indigo-200 group-hover:bg-indigo-600 group-hover:text-white',
    activeColor: 'border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-50/30',
    path: '/clearance/property',
    status: 'pending'
  },
  { 
    id: 'department',
    translationKey: 'department',
    icon: Building2,
    color: 'text-teal-600 bg-teal-50 border-teal-200 group-hover:bg-teal-600 group-hover:text-white',
    activeColor: 'border-teal-500 ring-2 ring-teal-500/20 bg-teal-50/30',
    path: '/clearance/department',
    status: 'completed'
  },
  { 
    id: 'security',
    translationKey: 'security',
    icon: ShieldCheck,
    color: 'text-rose-600 bg-rose-50 border-rose-200 group-hover:bg-rose-600 group-hover:text-white',
    activeColor: 'border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/30',
    path: '/clearance/security',
    status: 'pending'
  },
  { 
    id: 'support',
    translationKey: 'support',
    icon: HelpCircle,
    color: 'text-sky-600 bg-sky-50 border-sky-200 group-hover:bg-sky-600 group-hover:text-white',
    activeColor: 'border-sky-500 ring-2 ring-sky-500/20 bg-sky-50/30',
    path: '/clearance/support',
    status: 'available'
  },
];

export default function Services() {
  const navigate = useNavigate();
  const { t } = useApp();
  const translations = t.services;
  const [selectedCard, setSelectedCard] = useState(null);

  const handleCardClick = (card) => {
    setSelectedCard(card.id);
    navigate(card.path);
  };

  return (
    <main className="min-h-screen bg-slate-50 flex flex-col justify-between">
      <section className="py-10 lg:py-14">
        <div className="mx-auto max-w-7xl px-6 lg:px-8 space-y-8">
          
         

            <div className="space-y-2">
              <span className="inline-block px-3 py-1 text-xs font-bold tracking-wider text-blue-700 bg-blue-100/60 rounded-full">
                {translations.eyebrow}
              </span>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                {translations.title}
              </h1>
              <p className="max-w-3xl text-sm sm:text-base leading-relaxed text-slate-600">
                {translations.description}
              </p>
            </div>
          </div>

          {/* SERVICE CARDS GRID */}
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4 pt-2">
            {cards.map((card) => {
              const Icon = card.icon;
              const isSelected = selectedCard === card.id;
              const cardTranslation = translations.cards[card.translationKey];

              return (
                <div 
                  key={card.id} 
                  onClick={() => handleCardClick(card)}
                  className={`group relative cursor-pointer rounded-2xl border bg-white p-6 shadow-sm transition-all duration-300 hover:shadow-xl hover:-translate-y-1 flex flex-col justify-between overflow-hidden ${
                    isSelected ? card.activeColor : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {/* Top Highlight Line */}
                  <div className={`absolute top-0 left-0 right-0 h-1 transition-colors ${
                    isSelected ? 'bg-blue-600' : 'bg-transparent group-hover:bg-blue-500/50'
                  }`} />

                  <div>
                    {/* Header Row: Icon & Status Badge */}
                    <div className="flex items-center justify-between mb-4">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center border transition-all duration-300 ${card.color}`}>
                        <Icon size={22} />
                      </div>

                      {card.status === 'completed' && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                          <CheckCircle2 size={12} /> {translations.status.completed}
                        </span>
                      )}
                      {card.status === 'inProgress' && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                          <Clock size={12} /> {translations.status.inProgress}
                        </span>
                      )}
                      {card.status === 'pending' && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded-full">
                          {translations.status.pending}
                        </span>
                      )}
                    </div>

                    {/* Content */}
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                      {cardTranslation.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      {cardTranslation.description}
                    </p>
                  </div>

                  {/* Action Link Footer */}
                  <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-700 group-hover:text-blue-600 transition-colors">
                    <span>{isSelected ? translations.selected : translations.manageService}</span>
                    <div className="flex items-center gap-1">
                      <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

    
      </section>

      {/* FOOTER BAR */}
      <footer className="border-t border-slate-200 bg-white py-4 mt-auto">
        <div className="mx-auto max-w-7xl px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-500 font-medium">
            © {new Date().getFullYear()} {translations.copyright}
          </p>

          
        </div>
      </footer>
      <Footer />
    </main>
  );
}