import { useEffect, useMemo, useState } from "react";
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
  { id: 1, image: dashboardImg, path: "/login" },
  { id: 2, image: workflowImg, path: "/instructions" },
  { id: 3, image: securityImg, path: "/contact", security: true },
];

const stepIcons = [Users, CheckCircle, Stamp];
const stepPaths = ["/login", "/instructions", "/login"];
const galleryImages = [dashboardImg, workflowImg, securityImg, studentCenterImage, campusGroundsImage, nightViewImage];

export default function Home() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t, playClickSound } = useApp();
  const [selectedCard, setSelectedCard] = useState(null);
  const [selectedStep, setSelectedStep] = useState(null);
  const localizedFeatureCards = useMemo(() => featureCards.map((feature, index) => ({
    ...feature,
    ...t.home.features[index],
  })), [t.home.features]);
  const localizedSteps = useMemo(() => t.home.steps.map((step, index) => ({
    ...step,
    number: index + 1,
    icon: stepIcons[index],
    path: stepPaths[index],
  })), [t.home.steps]);
  const activeCard = localizedFeatureCards.find((feature) => feature.id === selectedCard?.id);
  const activeStep = localizedSteps.find((step) => step.number === selectedStep?.number);
  const gallery = useMemo(() => galleryImages.map((image, index) => [image, t.home.gallery[index]]), [t.home.gallery]);
  const go = (path) => {
    playClickSound();
    navigate(path);
  };
  useEffect(() => {
    const targetCards = {
      "#multi-role-dashboards": { id: "multi-role-dashboards", card: localizedFeatureCards[0] },
      "#automated-workflows": { id: "automated-workflows", card: localizedFeatureCards[1] },
    };
    const targetCard = targetCards[location.hash];
    if (location.hash === "#clearance-status-tracking") {
      const target = document.getElementById("clearance-status-tracking");
      if (!target) return;
      setSelectedStep(localizedSteps[1]);
      requestAnimationFrame(() => target.scrollIntoView({ behavior: "smooth", block: "center" }));
      return;
    }
    if (!targetCard) return;
    const target = document.getElementById(targetCard.id);
    if (!target) return;
    setSelectedCard(targetCard.card);
    requestAnimationFrame(() => target.scrollIntoView({ behavior: "smooth", block: "center" }));
  }, [location.hash, localizedFeatureCards, localizedSteps]);

  return (
    <main className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Hero />

      <section className="bg-gradient-to-b from-white to-slate-100 px-5 py-20 dark:from-slate-900 dark:to-slate-950 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="mb-14 text-center">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-teal-600">{t.home.featuresEyebrow}</p>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-[#001731] dark:text-white sm:text-4xl">{t.home.featuresTitle}</h2>
            <p className="mx-auto mt-4 max-w-2xl text-slate-600 dark:text-slate-400">{t.home.featuresSubtitle}</p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {localizedFeatureCards.map((feature, index) => (
              <motion.button
                type="button"
                id={feature.id === 1 ? "multi-role-dashboards" : feature.id === 2 ? "automated-workflows" : undefined}
                key={feature.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.12 }}
                whileHover={{ y: -7 }}
                onClick={() => { playClickSound(); setSelectedCard(feature); }}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-lg transition-shadow hover:shadow-2xl dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="relative h-56 overflow-hidden bg-slate-900">
                  <img src={feature.image} alt={feature.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-110" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" />
                  <span className="absolute right-4 top-4 bg-amber-300 px-3 py-1 text-xs font-bold text-slate-950">{feature.badge}</span>
                </div>
                <div className="p-6">
                  <h3 className="flex items-center justify-between text-xl font-bold text-[#001731] dark:text-white">
                    {feature.title}<ArrowRight className="h-5 w-5 text-teal-600 transition group-hover:translate-x-1" />
                  </h3>
                  <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">{feature.description}</p>
                  <p className="mt-5 border-t border-slate-100 pt-4 text-xs font-bold text-teal-600 dark:border-slate-800">{t.home.viewDetails}</p>
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      <section id="clearance-status-tracking" className="bg-[#001731] px-5 py-20 text-white sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="mb-14 text-center">
            <h2 className="text-3xl font-black sm:text-4xl">{t.home.workflowTitle}</h2>
            <p className="mx-auto mt-4 max-w-2xl text-slate-300">{t.home.workflowSubtitle}</p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {localizedSteps.map((step, index) => {
              const Icon = step.icon;
              return (
                <motion.button
                  type="button"
                  key={step.number}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.12 }}
                  whileHover={{ y: -6 }}
                  onClick={() => { playClickSound(); setSelectedStep(step); }}
                  className="relative rounded-2xl border border-white/10 bg-white/[0.06] p-8 text-center shadow-lg hover:bg-white/[0.1]"
                >
                  <span className="absolute -top-5 left-1/2 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full bg-amber-300 text-xl font-black text-slate-950">{step.number}</span>
                  <div className="mt-3 flex justify-center text-amber-300"><Icon className="h-8 w-8" /></div>
                  <h3 className="mt-4 text-xl font-bold">{step.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-slate-300">{step.description}</p>
                  <span className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-amber-300">{t.home.stepDetails}<ArrowRight size={14} /></span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-slate-50 px-5 py-20 dark:bg-slate-950 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="mb-14 text-center">
            <h2 className="text-3xl font-black text-[#001731] dark:text-white sm:text-4xl">{t.home.galleryTitle}</h2>
            <p className="mx-auto mt-4 max-w-2xl text-slate-600 dark:text-slate-400">{t.home.gallerySubtitle}</p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {gallery.map(([image, title], index) => (
              <motion.div key={title} initial={{ opacity: 0, scale: 0.96 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: index * 0.08 }} className="group relative h-72 overflow-hidden rounded-2xl bg-slate-200 shadow-md">
                <img src={image} alt={title} className="h-full w-full object-cover transition duration-500 group-hover:scale-110" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-6 pt-16"><h3 className="font-bold text-white">{title}</h3></div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-gradient-to-r from-blue-700 to-[#001731] px-5 py-16 text-center text-white sm:px-8 lg:px-12">
        <h2 className="text-3xl font-black sm:text-4xl">{t.home.ctaTitle}</h2>
        <p className="mx-auto mt-4 max-w-xl text-blue-100">{t.home.ctaSubtitle}</p>
        <button type="button" onClick={() => go("/login")} className="mt-8 inline-flex items-center gap-2 bg-amber-300 px-8 py-3 font-extrabold text-slate-950 shadow-xl hover:bg-amber-200">{t.home.ctaButton}<ArrowRight size={18} /></button>
      </section>

      <AnimatePresence>
        {activeCard && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" onClick={() => setSelectedCard(null)}>
            <motion.div initial={{ opacity: 0, scale: 0.94, y: 18 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.94, y: 18 }} onClick={(event) => event.stopPropagation()} className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white text-slate-900 shadow-2xl dark:bg-slate-900 dark:text-white">
              <button type="button" aria-label="Close details" onClick={() => setSelectedCard(null)} className="absolute right-4 top-4 z-10 rounded-full bg-black/50 p-2 text-white hover:bg-black"><X size={18} /></button>
              <img src={activeCard.image} alt={activeCard.title} className="h-48 w-full object-cover" />
              <div className="p-7">
                <p className="text-xs font-bold uppercase tracking-widest text-teal-600">{activeCard.badge}</p>
                <h3 className="mt-2 text-2xl font-black">{activeCard.title}</h3>
                <p className="mt-4 leading-7 text-slate-600 dark:text-slate-300">{activeCard.detail}</p>
                {activeCard.security ? (
                  <div className="mt-5 flex gap-3 bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-400/10 dark:text-amber-200"><ShieldAlert className="shrink-0" size={20} />{t.home.securityNote}</div>
                ) : (
                  <div className="mt-5 space-y-2">{activeCard.items.map((item, index) => <div key={item} className="flex items-center gap-3 border-b border-slate-100 py-2 text-sm dark:border-slate-800"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-teal-700 dark:bg-teal-400/20 dark:text-teal-300">{index + 1}</span>{item}</div>)}</div>
                )}
                <button type="button" onClick={() => go(activeCard.path)} className="mt-7 w-full bg-blue-600 py-3 font-bold text-white hover:bg-blue-700">{t.home.continue}</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activeStep && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" onClick={() => setSelectedStep(null)}>
            <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} onClick={(event) => event.stopPropagation()} className="relative w-full max-w-md rounded-2xl bg-white p-8 text-slate-900 shadow-2xl dark:bg-slate-900 dark:text-white">
              <button type="button" aria-label="Close step details" onClick={() => setSelectedStep(null)} className="absolute right-4 top-4 rounded-full bg-slate-100 p-2 dark:bg-slate-800"><X size={18} /></button>
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-100 font-black text-teal-700 dark:bg-teal-400/20 dark:text-teal-300">{activeStep.number}</div>
              <h3 className="mt-5 text-2xl font-black">{activeStep.title}</h3>
              <p className="mt-4 leading-7 text-slate-600 dark:text-slate-300">{activeStep.detail}</p>
              <button type="button" onClick={() => go(activeStep.path)} className="mt-7 w-full bg-blue-600 py-3 font-bold text-white hover:bg-blue-700">{activeStep.action}</button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </main>
  );
}
