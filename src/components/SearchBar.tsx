/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Search, MapPin, Bed, CalendarDays } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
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
  const [stayMode, setStayMode] = useState<'short-term' | 'long-term' | ''>('');
  const [query, setQuery] = useState('');
  const [beds, setBeds] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (stayMode) params.set('type', stayMode);
    if (beds) params.set('beds', beds);
    navigate(`/search${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <div className="w-full max-w-4xl mx-auto">
      {/* Stay mode switcher */}
      <div className="flex items-center justify-center gap-6 mb-4" role="tablist" aria-label="Stay duration">
        {[
          { id: '', label: 'All stays' },
          { id: 'short-term', label: 'Shortlets' },
          { id: 'long-term', label: 'Long-term' },
        ].map((tab) => (
          <button
            key={tab.label}
            type="button"
            role="tab"
            aria-selected={stayMode === tab.id}
            onClick={() => setStayMode(tab.id as '' | 'short-term' | 'long-term')}
            className={cn(
              "text-sm font-medium pb-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer",
              stayMode === tab.id
                ? "text-[#0A0A0A] border-[#b94700] font-semibold"
                : "text-gray-500 border-transparent hover:text-[#0A0A0A]"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Airbnb-style segmented search capsule */}
      <form
        onSubmit={handleSubmit}
        className="relative bg-white border border-gray-200 rounded-2xl md:rounded-full shadow-md hover:shadow-lg transition-shadow p-2 flex flex-col md:flex-row md:items-center gap-2 md:gap-0"
      >
        {/* Segment 1: Neighborhood / Keyword */}
        <div className="relative flex-[1.5] px-4 py-2 md:py-1.5 md:border-r border-gray-200">
          <label htmlFor="home-search-where" className="block text-[11px] font-semibold text-[#0A0A0A]">
            Where
          </label>
          <div className="flex items-center gap-2 mt-0.5">
            <MapPin size={14} className="text-[#b94700] shrink-0" />
            <input
              id="home-search-where"
              type="text"
              value={query}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Old GRA, Woji, Trans Amadi..."
              className="w-full text-sm text-[#0A0A0A] placeholder:text-gray-400 bg-transparent outline-none"
            />
          </div>

          {showSuggestions && (
            <div className="absolute left-0 top-full mt-3 w-full sm:w-72 bg-white border border-gray-200 rounded-2xl shadow-xl p-2 z-30">
              <p className="px-3 py-1.5 text-[11px] font-semibold text-gray-500">
                Popular in Port Harcourt
              </p>
              {SUGGESTED_AREAS.map((area) => (
                <button
                  key={area}
                  type="button"
                  onMouseDown={() => {
                    setQuery(area);
                    setShowSuggestions(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#F8F7F4] text-left text-sm text-gray-800 cursor-pointer"
                >
                  <MapPin size={14} className="text-[#b94700] shrink-0" />
                  <span>{area}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Segment 2: Stay term */}
        <div className="flex-1 px-4 py-2 md:py-1.5 md:border-r border-gray-200">
          <label htmlFor="home-search-term" className="block text-[11px] font-semibold text-[#0A0A0A]">
            Stay term
          </label>
          <div className="flex items-center gap-2 mt-0.5">
            <CalendarDays size={14} className="text-gray-400 shrink-0" />
            <select
              id="home-search-term"
              value={stayMode}
              onChange={(e) => setStayMode(e.target.value as '' | 'short-term' | 'long-term')}
              className="w-full text-sm text-gray-700 bg-transparent outline-none cursor-pointer"
            >
              <option value="">Flexible duration</option>
              <option value="short-term">Shortlet stay</option>
              <option value="long-term">Annual / Long-term</option>
            </select>
          </div>
        </div>

        {/* Segment 3: Bedrooms */}
        <div className="flex-1 px-4 py-2 md:py-1.5">
          <label htmlFor="home-search-beds" className="block text-[11px] font-semibold text-[#0A0A0A]">
            Bedrooms
          </label>
          <div className="flex items-center gap-2 mt-0.5">
            <Bed size={14} className="text-gray-400 shrink-0" />
            <select
              id="home-search-beds"
              value={beds}
              onChange={(e) => setBeds(e.target.value)}
              className="w-full text-sm text-gray-700 bg-transparent outline-none cursor-pointer"
            >
              <option value="">Any size</option>
              <option value="1">1 Bedroom</option>
              <option value="2">2 Bedrooms</option>
              <option value="3">3 Bedrooms</option>
              <option value="4">4+ Bedrooms</option>
            </select>
          </div>
        </div>

        {/* Search CTA */}
        <button
          type="submit"
          className="h-12 px-6 rounded-xl md:rounded-full bg-[#b94700] hover:bg-[#9e3c00] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Search size={16} />
          <span>Search</span>
        </button>
      </form>
    </div>
  );
}
