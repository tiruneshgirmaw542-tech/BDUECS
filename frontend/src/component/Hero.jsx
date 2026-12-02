import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";

import img1 from "../assets/image1.png";
import img2 from "../assets/image2.png";
import img3 from "../assets/image3.png";

const Hero = () => {
  const images = [img1, img2, img3];
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % images.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [images.length]);

  return (
    <section className="relative w-full h-screen overflow-hidden bg-[#001731] select-none">
      {/* 1. የጀርባው ምስሎች ስላይደር */}
      <div className="absolute inset-0 z-0">
        {images.map((img, index) => (
          <motion.div
            key={index}
            initial={false}
            animate={{
              opacity: index === currentIndex ? 1 : 0,
              scale: index === currentIndex ? 1.03 : 1,
            }}
            transition={{ duration: 1.2, ease: "easeInOut" }}
            className="absolute inset-0"
          >
            <div
              className="h-full w-full bg-cover bg-center bg-no-repeat filter brightness-105 contrast-105"
              style={{ backgroundImage: `url(${img})` }}
            />
          </motion.div>
        ))}
      </div>

      {/* 2. የጨለማ ሽፋን (Overlay) */}
      <div className="absolute inset-0 z-10 bg-black/40 backdrop-blur-[0.5px]" />

      {/* 3. ጽሁፉ ከቀኝ ወደ ግራ የሚገባበት አኒሜሽን */}
      <div className="relative z-20 flex h-full w-full items-center justify-center px-4 text-center">
        <motion.div
          initial={{ opacity: 0, x: 100 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.9, ease: "easeOut" }}
          className="flex max-w-5xl flex-col items-center justify-center"
        >
          <h1 className="text-3xl font-black uppercase tracking-tight text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.9)] sm:text-4xl md:text-5xl lg:text-6xl leading-tight">
            Bahir Dar <span className="text-yellow-400 drop-shadow-[0_0_20px_rgba(250,204,21,0.8)]">University</span> Employee Clearance System
          </h1>
        </motion.div>
      </div>

      {/* 4. የስላይድ መቆጣጠሪያ ነጥቦች (Indicators) */}
      <div className="absolute bottom-5 right-5 z-30 flex items-center space-x-2 rounded-full border border-[#FFD700]/40 bg-[#001731]/75 px-3 py-2 shadow-lg backdrop-blur-sm sm:bottom-6 sm:right-8">
        {images.map((_, index) => (
          <button
            key={index}
            type="button"
            onClick={() => setCurrentIndex(index)}
            aria-label={`Go to slide ${index + 1}`}
            className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
              index === currentIndex ? "w-6 bg-[#FFD700] shadow-[0_0_10px_#FFD700]" : "w-2 bg-slate-300 hover:bg-white"
            }`}
          />
        ))}
      </div>
    </section>
  );
};

export default Hero;



