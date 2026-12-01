/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  LayoutGrid, Building2, Home, Castle, MapPin, Waves, Wifi, ShieldCheck, SlidersHorizontal
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface CategoryOption {
  id: string;
  label: string;
  icon: any;
  filter: {
    propertyType?: string;
    neighborhood?: string;
    amenities?: string;
  };
}

export const HOME_CATEGORIES: CategoryOption[] = [
  { id: 'all', label: 'All homes', icon: LayoutGrid, filter: {} },
  { id: 'apartments', label: 'Apartments', icon: Building2, filter: { propertyType: 'Apartment' } },
  { id: 'villas', label: 'Villas', icon: Castle, filter: { propertyType: 'Villa' } },
  { id: 'houses', label: 'Houses', icon: Home, filter: { propertyType: 'House' } },
  { id: 'old-gra', label: 'Old GRA', icon: MapPin, filter: { neighborhood: 'Old GRA' } },
  { id: 'gra-2', label: 'GRA Phase 2', icon: MapPin, filter: { neighborhood: 'GRA Phase 2' } },
  { id: 'trans-amadi', label: 'Trans Amadi', icon: MapPin, filter: { neighborhood: 'Trans Amadi' } },
  { id: 'woji', label: 'Woji', icon: MapPin, filter: { neighborhood: 'Woji' } },
  { id: 'pool', label: 'Pool', icon: Waves, filter: { amenities: 'Pool' } },
  { id: 'wifi', label: 'High-speed Wifi', icon: Wifi, filter: { amenities: 'Wifi' } },
  { id: 'security', label: '24/7 Security', icon: ShieldCheck, filter: { amenities: 'Security' } },
];

interface CategoryFilterProps {
  activeId: string;
  onSelect: (category: CategoryOption) => void;
  onOpenFilters?: () => void;
  activeFilterCount?: number;
}

export default function CategoryFilter({
  activeId,
  onSelect,
  onOpenFilters,
  activeFilterCount = 0,
}: CategoryFilterProps) {
  return (
    <div className="bg-[#FDFDFC]/95 backdrop-blur-md border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-4">
        <div className="flex-1 flex items-center gap-6 sm:gap-8 overflow-x-auto py-3 no-scrollbar">
          {HOME_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isActive = activeId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelect(cat)}
                aria-pressed={isActive}
                className={cn(
                  "flex flex-col items-center gap-1.5 min-w-fit pb-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                  isActive
                    ? "text-[#b94700] border-[#b94700]"
                    : "text-gray-600 border-transparent hover:text-[#0A0A0A] hover:border-gray-300"
                )}
              >
                <Icon size={20} strokeWidth={isActive ? 2 : 1.6} />
                <span className={cn("text-xs", isActive ? "font-semibold" : "font-medium")}>
                  {cat.label}
                </span>
              </button>
            );
          })}
        </div>

        {onOpenFilters && (
          <button
            type="button"
            onClick={onOpenFilters}
            className="hidden sm:inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-gray-200 bg-white hover:bg-[#F8F7F4] text-xs font-semibold text-[#0A0A0A] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <SlidersHorizontal size={14} />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="w-5 h-5 rounded-full bg-[#b94700] text-white text-[11px] font-bold flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
