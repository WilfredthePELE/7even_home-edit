/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Search, MapPin } from 'lucide-react';
import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';

const SUGGESTED_AREAS = [
  'Old GRA',
  'GRA Phase 2',
  'Trans Amadi',
  'Woji',
  'Peter Odili',
  'D-Line',
];

export default function SearchBar() {
  const [query, setQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    navigate(`/search${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <div className="w-full max-w-[600px] mx-auto">
      <form
        onSubmit={handleSubmit}
        className="relative bg-white border border-gray-200/95 rounded-full shadow-sm hover:shadow-md transition-shadow duration-200 p-1.5 pl-4 flex items-center gap-2"
      >
        <div className="relative flex-1 min-w-0 flex items-center gap-2.5">
          <MapPin size={16} className="text-[#7B1E32] shrink-0" />
          <input
            id="home-search-where"
            type="text"
            aria-label="Search location"
            value={query}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Old GRA, Woji, Trans Amadi..."
            className="w-full min-h-[40px] text-base md:text-sm text-[#0A0A0A] placeholder:text-gray-400 bg-transparent outline-none truncate"
          />

          <AnimatePresence>
            {showSuggestions && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="absolute left-0 top-full mt-3 w-full sm:w-72 bg-white border border-gray-200 rounded-2xl shadow-xl p-2 z-40"
              >
                <p className="px-3 py-1.5 text-[11px] font-semibold text-gray-500">
                  Popular neighborhoods
                </p>
                {SUGGESTED_AREAS.map((area) => (
                  <button
                    key={area}
                    type="button"
                    onMouseDown={() => {
                      setQuery(area);
                      setShowSuggestions(false);
                    }}
                    className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#F8F7F4] active:scale-[0.98] transition-all duration-150 text-left text-sm text-gray-800 cursor-pointer"
                  >
                    <MapPin size={14} className="text-[#7B1E32] shrink-0" />
                    <span>{area}</span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <button
          type="submit"
          className="h-10 sm:h-11 px-4 sm:px-5 rounded-full bg-[#7B1E32] hover:bg-[#9B2C44] active:scale-[0.97] text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Search size={15} />
          <span>Search</span>
        </button>
      </form>
    </div>
  );
}
