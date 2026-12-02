import React, { useState } from "react";
import { motion } from "framer-motion";
import { ShieldCheck, Gauge, Eye, FileText } from "lucide-react";
import { useNavigate } from "react-router-dom"; // React Router የሚጠቀሙ ከሆነ

const features = [
  {
    id: 0,
    icon: <ShieldCheck className="w-7 h-7" />,
    title: "Secure & Reliable",
    description: "Your data is protected with top level security.",
    sectionId: "security-section", // በገጹ ላይ ላለው ሴክሽን
    path: "/about",                 // ወደ ሌላ ገጽ ለመሄድ
  },
  {
    id: 1,
    icon: <Gauge className="w-7 h-7" />,
    title: "Fast & Efficient",
    description: "Clearance process made faster and easier.",
    sectionId: "services-section",
    path: "/services",
  },
  {
    id: 2,
    icon: <Eye className="w-7 h-7" />,
    title: "Transparent",
    description: "Track every step in real time.",
    sectionId: "tracking-section",
    path: "/instructions",
  },
  {
    id: 3,
    icon: <FileText className="w-7 h-7" />,
    title: "Paperless",
    description: "Go green with our digital system.",
    sectionId: "contact-section",
    path: "/contact",
  },
];

const FeatureCards = () => {
  const [activeCard, setActiveCard] = useState(0);
  const navigate = useNavigate(); // react-router-dom ካለዎት ብቻ ጥቅም ላይ ይውላል

  const handleCardClick = (item) => {
    // 1. Active Card state መቀየር
    setActiveCard(item.id);

    // 2. ሀ: በዚሁ ገፅ ላይ ወደሚገኘው Section በለስላሳ (Smooth) Scroll ለማድረግ
    const element = document.getElementById(item.sectionId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    } 
    // 2. ለ: ወይም ወደ ሌላ Page route ለመሄድ (react-router-dom ከተጠቀሙ)
    else if (item.path) {
      navigate(item.path);
    }
  };

  return (
    <section className="w-full bg-[#001731] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((item) => {
            const isActive = activeCard === item.id;

            return (
              <motion.div
                key={item.id}
                onClick={() => handleCardClick(item)}
                whileHover={{ y: -6 }}
                whileTap={{ scale: 0.98 }}
                className={`relative rounded-2xl p-6 transition-all duration-300 flex flex-col justify-between min-h-[190px] cursor-pointer overflow-hidden ${
                  isActive
                    ? "bg-white ring-2 ring-[#FFD700] shadow-[0_10px_30px_rgba(255,215,0,0.25)] -translate-y-2"
                    : "bg-white/90 hover:bg-white shadow-md border border-slate-200 opacity-80 hover:opacity-100"
                }`}
              >
                {/* Active ሲሆን የሚታይ የወርቅ ቀለም የላይኛው መስመር */}
                <div
                  className={`absolute top-0 left-0 right-0 h-1.5 transition-all duration-300 ${
                    isActive ? "bg-[#FFD700]" : "bg-transparent"
                  }`}
                />

                <div>
                  {/* Icon Box */}
                  <div
                    className={`p-3 w-fit rounded-xl mb-4 transition-colors duration-300 ${
                      isActive
                        ? "bg-[#FFD700] text-[#001731]"
                        : "bg-slate-100 text-[#001731]"
                    }`}
                  >
                    {item.icon}
                  </div>

                  {/* Title */}
                  <h3
                    className={`text-lg font-bold mb-2 leading-snug transition-colors ${
                      isActive ? "text-[#001731]" : "text-slate-800"
                    }`}
                  >
                    {item.title}
                  </h3>
                </div>

                {/* Description */}
                <p className="text-slate-600 text-xs sm:text-sm leading-relaxed mt-auto">
                  {item.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FeatureCards;