/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  LayoutGrid, Building2, Home, Castle, SlidersHorizontal
} from 'lucide-react';
import { motion } from 'motion/react';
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
      <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 flex items-center gap-4">
        <div className="flex-1 grid grid-cols-4 items-center pt-2 pb-0">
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
                  "relative justify-self-center flex flex-col items-center justify-center gap-1 min-w-[64px] sm:min-w-[88px] min-h-[48px] px-2 sm:px-4 pb-2.5 transition-all duration-150 active:scale-95 whitespace-nowrap cursor-pointer",
                  isActive
                    ? "text-[#7B1E32]"
                    : "text-gray-600 hover:text-[#0A0A0A]"
                )}
              >
                <Icon
                  size={20}
                  strokeWidth={isActive ? 2.1 : 1.6}
                  className={cn('transition-transform duration-150', isActive && 'scale-105')}
                />
                <span className={cn("text-[11px] sm:text-xs transition-colors duration-150", isActive ? "font-semibold" : "font-medium")}>
                  {cat.label}
                </span>
                {isActive && (
                  <motion.span
                    layoutId="category-filter-underline"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    aria-hidden="true"
                    className="absolute bottom-0 inset-x-1 sm:inset-x-2 h-[2.5px] rounded-t-full bg-[#7B1E32]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {onOpenFilters && (
          <button
            type="button"
            onClick={onOpenFilters}
            className="hidden sm:inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-gray-200 bg-white hover:bg-[#F8F7F4] active:scale-95 text-xs font-semibold text-[#0A0A0A] whitespace-nowrap shrink-0 cursor-pointer transition-all duration-150"
          >
            <SlidersHorizontal size={14} />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="w-5 h-5 rounded-full bg-[#7B1E32] text-white text-[11px] font-bold flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
