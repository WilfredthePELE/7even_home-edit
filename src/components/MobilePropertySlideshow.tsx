/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, Bed, Bath, Maximize } from 'lucide-react';
import { Property } from '@/lib/data';
import { Link } from 'react-router-dom';
import { formatCurrency } from '@/lib/utils/currency';

interface MobilePropertySlideshowProps {
  properties: Property[];
}

export default function MobilePropertySlideshow({ properties }: MobilePropertySlideshowProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (!properties || properties.length === 0) return null;

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % properties.length);
  };

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + properties.length) % properties.length);
  };

  const currentProperty = properties[activeIndex];

  return (
    <div className="relative w-full overflow-hidden px-4 py-4">
      {/* Container holding the current slide with AnimatePresence */}
      <div className="relative aspect-[4/5] w-full min-h-[380px] bg-gray-50 border border-gray-150 rounded-[32px] overflow-hidden shadow-lg group">
        
        {/* Animated Slide Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentProperty.id}
            initial={{ opacity: 0, x: 60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -60 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="absolute inset-0 w-full h-full flex flex-col justify-between"
          >
            <Link to={`/listing/${currentProperty.id}`} className="absolute inset-0 z-0">
              <img
                src={currentProperty.images[0]}
                alt={currentProperty.title}
                className="w-full h-full object-cover transition-all duration-700 brightness-[0.88]"
                referrerPolicy="no-referrer"
              />
            </Link>

            {/* Top Row Badges */}
            <div className="relative z-10 p-5 flex justify-between items-center w-full pointer-events-none">
              <span className="bg-orange-600 px-3.5 py-1.5 text-[11px] font-black uppercase tracking-widest text-white rounded-full">
                {currentProperty.type}
              </span>
              <span className="bg-black/40 backdrop-blur-md px-3.5 py-1.5 text-[11px] font-mono font-bold text-amber-300 rounded-full border border-white/10">
                {currentProperty.neighborhood}
              </span>
            </div>

            {/* Bottom Row Details Pane */}
            <div className="relative z-10 w-full p-6 bg-gradient-to-t from-black/95 via-black/85 to-transparent text-white pt-16 mt-auto">
              <Link to={`/listing/${currentProperty.id}`}>
                <h3 className="text-xl font-bold uppercase tracking-wide text-white mb-2 line-clamp-1 hover:text-orange-400 transition-colors">
                  {currentProperty.title}
                </h3>
              </Link>

              {/* Grid Specifications */}
              <div className="flex items-center gap-5 text-gray-300 text-[12px] uppercase font-bold tracking-widest mb-4">
                <div className="flex items-center gap-1.5">
                  <Bed size={12} className="text-orange-500" />
                  <span>{currentProperty.beds} Beds</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Bath size={12} className="text-orange-500" />
                  <span>{currentProperty.baths} Baths</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Maximize size={12} className="text-orange-500" />
                  <span>{currentProperty.sqft} sqft</span>
                </div>
              </div>

              {/* Pricing tier & interactive explore CTAs */}
              <div className="flex justify-between items-end">
                <div className="flex flex-col">
                  <span className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-400 mb-0.5">MONTHLY RATE</span>
                  <span className="text-xl font-extrabold tracking-tight text-white">{formatCurrency(currentProperty.price)}</span>
                </div>
                
                <Link 
                  to={`/listing/${currentProperty.id}`}
                  className="bg-amber-500 hover:bg-amber-600 active:scale-95 text-[#0c0d12] font-black text-[11px] uppercase tracking-widest px-5 py-3 rounded-full shadow-lg transition-all"
                >
                  BOOK NOW
                </Link>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Carousel arrow controllers */}
        <button
          type="button"
          onClick={handlePrev}
          className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 backdrop-blur-md border border-white/10 flex items-center justify-center text-white active:scale-90 hover:bg-black/60 transition-all z-20 cursor-pointer"
          aria-label="Previous Slide"
        >
          <ChevronLeft size={18} />
        </button>

        <button
          type="button"
          onClick={handleNext}
          className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 backdrop-blur-md border border-white/10 flex items-center justify-center text-white active:scale-90 hover:bg-black/60 transition-all z-20 cursor-pointer"
          aria-label="Next Slide"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Dotted index line */}
      <div className="flex justify-center items-center gap-2.5 mt-5">
        {properties.map((_, i) => (
          <button
            key={i}
            onClick={() => setActiveIndex(i)}
            className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
              i === activeIndex 
                ? 'w-7 bg-orange-600' 
                : 'w-2 bg-neutral-200 hover:bg-neutral-350'
            }`}
            aria-label={`Go to slide ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
