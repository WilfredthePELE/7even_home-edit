/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import Navbar from '@/components/layout/Navbar';
import PropertyCard from '@/components/PropertyCard';
import CategoryFilter, { HOME_CATEGORIES, type CategoryOption } from '@/components/CategoryFilter';
import { useProperties } from '@/hooks/useProperties';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Map as MapIcon, X, Search as SearchIcon, ArrowLeft, SlidersHorizontal, Bed } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useState, useEffect, useRef, lazy, Suspense, useMemo } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { formatCurrency, useCurrency } from '@/lib/utils/currency';

const SearchMap = lazy(() => import('@/components/SearchMap'));

const MAX_DAILY_PRICE = 500000;

export default function Search() {
  useCurrency();
  const location = useLocation();
  const initialParams = new URLSearchParams(location.search);

  const [priceRange, setPriceRange] = useState([0, MAX_DAILY_PRICE]);
  const [showMap, setShowMap] = useState(false);
  const [desktopSplitMap, setDesktopSplitMap] = useState(true);
  const mapDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (showMap) mapDialog.current?.showModal();
  }, [showMap]);

  const [searchQuery, setSearchQuery] = useState(initialParams.get('q') || '');
  const [bedsCount, setBedsCount] = useState<number | null>(() => {
    const b = Number(initialParams.get('beds'));
    return Number.isFinite(b) && b > 0 ? b : null;
  });
  const [bathsCount, setBathsCount] = useState<number | null>(null);
  const [activeType, setActiveType] = useState<string | null>(null);
  const [selectedNeighborhood, setSelectedNeighborhood] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<string>('featured');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);

  useEffect(() => {
    const nextParams = new URLSearchParams(location.search);
    setSearchQuery(nextParams.get('q') || '');
    const b = Number(nextParams.get('beds'));
    if (Number.isFinite(b) && b > 0) setBedsCount(b);
  }, [location.search]);

  const neighborhoods = ['All', 'Old GRA', 'GRA Phase 2', 'Trans Amadi', 'Golf Estate', 'Woji', 'Rumuola'];
  const types = ['All', 'Apartment', 'Villa', 'House', 'Studio'];
  const amenitiesList = ['Wifi', 'Pool', 'Gym', 'Parking', 'AC', 'Generator', 'Security'];

  const activeCategoryId = useMemo(() => {
    if (!activeType && !selectedNeighborhood && selectedAmenities.length === 0) return 'all';
    const matched = HOME_CATEGORIES.find((cat) => {
      if (cat.id === 'all') return false;
      if (cat.filter.propertyType && cat.filter.propertyType === activeType && !selectedNeighborhood && selectedAmenities.length === 0) return true;
      if (cat.filter.neighborhood && cat.filter.neighborhood === selectedNeighborhood && !activeType && selectedAmenities.length === 0) return true;
      if (cat.filter.amenities && selectedAmenities.length === 1 && selectedAmenities[0] === cat.filter.amenities && !activeType && !selectedNeighborhood) return true;
      return false;
    });
    return matched ? matched.id : 'custom';
  }, [activeType, selectedNeighborhood, selectedAmenities]);

  const handleCategorySelect = (cat: CategoryOption) => {
    if (cat.id === 'all') {
      setActiveType(null);
      setSelectedNeighborhood(null);
      setSelectedAmenities([]);
      return;
    }
    setActiveType(cat.filter.propertyType || null);
    setSelectedNeighborhood(cat.filter.neighborhood || null);
    setSelectedAmenities(cat.filter.amenities ? [cat.filter.amenities] : []);
  };

  const {
    properties: displayProperties,
    loading,
    loadingMore,
    error,
    hasMore,
    loadMore,
    retry,
  } = useProperties({
    q: searchQuery,
    minPrice: priceRange[0],
    maxPrice: priceRange[1] === MAX_DAILY_PRICE ? undefined : priceRange[1],
    beds: bedsCount ?? undefined,
    baths: bathsCount ?? undefined,
    propertyType: activeType || undefined,
    neighborhood: selectedNeighborhood || undefined,
    amenities: selectedAmenities.join(','),
    sort: sortBy,
  });

  const activeFilterCount = [
    bedsCount !== null,
    bathsCount !== null,
    activeType && activeType !== 'All',
    selectedNeighborhood && selectedNeighborhood !== 'All',
    selectedAmenities.length > 0,
    priceRange[1] < MAX_DAILY_PRICE,
  ].filter(Boolean).length;

  const resetFilters = () => {
    setSearchQuery('');
    setBedsCount(null);
    setBathsCount(null);
    setActiveType(null);
    setSelectedNeighborhood(null);
    setSelectedAmenities([]);
    setPriceRange([0, MAX_DAILY_PRICE]);
  };

  return (
    <>
      <Navbar />
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-h-screen bg-[#FDFDFC] pt-14 sm:pt-[72px] pb-14 md:pb-20">

      {error && (
        <div role="alert" className="p-4 bg-red-50 border-b border-red-200 text-red-800 flex gap-4 items-center justify-between text-sm">
          <p>{error}</p>
          <button type="button" className="min-h-11 font-semibold underline cursor-pointer" onClick={retry}>
            Try again
          </button>
        </div>
      )}

      {/* Compact Sticky Search Bar + Inline Mobile Controls */}
      <div className="sticky top-14 sm:top-[72px] z-40 bg-[#FDFDFC]/95 backdrop-blur-md border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 sm:py-3">
          <div className="flex flex-col md:flex-row md:items-center gap-2.5 md:gap-3">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <Link
                to="/"
                aria-label="Back to home"
                className="w-11 h-11 flex items-center justify-center hover:bg-[#F8F7F4] rounded-full transition-colors shrink-0 border border-gray-200 bg-white"
              >
                <ArrowLeft size={16} />
              </Link>
              <div className="relative flex-1 min-w-0">
                <input
                  type="search"
                  aria-label="Search homes"
                  placeholder="Search area or home..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full text-base sm:text-sm font-medium pl-9 pr-9 h-11 border border-gray-200 focus:border-[#7B1E32] rounded-full outline-none transition-colors placeholder:text-gray-500 bg-white"
                />
                <SearchIcon className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-gray-500 hover:text-gray-800 cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
                aria-label="Toggle filters"
                className={cn(
                  "md:hidden rounded-full px-3.5 h-11 text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer active:scale-95 transition-all duration-150",
                  showFilters || activeFilterCount > 0
                    ? "border-[#7B1E32] text-[#7B1E32] bg-rose-50/70"
                    : "border-gray-200 text-gray-700 bg-white hover:bg-[#F8F7F4]"
                )}
              >
                <SlidersHorizontal size={14} />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="w-4.5 h-4.5 rounded-full bg-[#7B1E32] text-white text-[10px] font-bold flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </Button>
            </div>

            <div className="hidden md:flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar shrink-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
                className={cn(
                  "rounded-full px-4 h-11 text-xs font-semibold flex items-center gap-2 shrink-0 cursor-pointer",
                  showFilters || activeFilterCount > 0
                    ? "border-[#7B1E32] text-[#7B1E32] bg-rose-50/70"
                    : "border-gray-200 text-gray-700 bg-white hover:bg-[#F8F7F4]"
                )}
              >
                <SlidersHorizontal size={14} />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="w-5 h-5 rounded-full bg-[#7B1E32] text-white text-[11px] font-bold flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </Button>

              {[1, 2, 3, 4].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setBedsCount(bedsCount === n ? null : n)}
                  className={cn(
                    "px-3.5 h-11 rounded-full border text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer whitespace-nowrap",
                    bedsCount === n
                      ? "border-[#7B1E32] bg-rose-50 text-[#7B1E32]"
                      : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                  )}
                >
                  <Bed size={13} /> {n}{n === 4 ? '+' : ''} Bed{n === 4 ? 's' : n > 1 ? 's' : ''}
                </button>
              ))}

              <select
                aria-label="Sort properties"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="text-xs font-semibold text-gray-700 border border-gray-200 rounded-full px-3.5 h-11 bg-white outline-none cursor-pointer shrink-0"
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>

              <button
                type="button"
                aria-label="Show map"
                aria-pressed={showMap}
                onClick={() => setShowMap(!showMap)}
                className={cn(
                  "h-11 px-3.5 rounded-full border transition-colors shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer",
                  showMap
                    ? "border-[#7B1E32] bg-rose-50 text-[#7B1E32]"
                    : "border-gray-200 bg-white text-gray-700 hover:bg-[#F8F7F4]"
                )}
              >
                <MapIcon size={15} />
                <span>Map</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable Mobile Quick Pills + Category Strip (keeps mobile screen uncluttered) */}
      <div className="bg-[#FDFDFC] border-b border-gray-200">
        <div className="md:hidden max-w-7xl mx-auto px-4 pt-2.5 pb-1.5 flex items-center gap-2 overflow-x-auto no-scrollbar scroll-touch">
          <button
            type="button"
            aria-label="Show map"
            aria-pressed={showMap}
            onClick={() => setShowMap(true)}
            className={cn(
              "snap-start h-11 px-3.5 rounded-full border transition-all duration-150 active:scale-95 shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap",
              showMap
                ? "border-[#7B1E32] bg-rose-50 text-[#7B1E32]"
                : "border-gray-200 bg-[#0A0A0A] text-white hover:bg-[#2C3E50]"
            )}
          >
            <MapIcon size={14} className="text-rose-300" />
            <span>Map</span>
          </button>

          <select
            aria-label="Sort properties on mobile"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="snap-start text-base sm:text-xs font-semibold text-gray-700 border border-gray-200 rounded-full px-3.5 h-11 bg-white outline-none cursor-pointer shrink-0"
          >
            <option value="featured">Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>

          {[1, 2, 3, 4].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setBedsCount(bedsCount === n ? null : n)}
              className={cn(
                "snap-start px-3.5 h-11 rounded-full border text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-all duration-150 active:scale-95 cursor-pointer whitespace-nowrap",
                bedsCount === n
                  ? "border-[#7B1E32] bg-rose-50 text-[#7B1E32]"
                  : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
              )}
            >
              <Bed size={13} /> {n}{n === 4 ? '+' : ''} Bed{n === 4 ? 's' : n > 1 ? 's' : ''}
            </button>
          ))}
        </div>
        <CategoryFilter activeId={activeCategoryId} onSelect={handleCategorySelect} />
      </div>

      {/* Expandable Filter Panel */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden bg-[#F8F7F4] border-b border-gray-200"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="space-y-2.5">
                  <label className="text-xs font-semibold text-gray-700 block">Property Type</label>
                  <div className="flex flex-wrap gap-2">
                    {types.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setActiveType(t === 'All' ? null : t)}
                        className={cn(
                          "px-3 h-10 rounded-xl border text-xs font-semibold transition-colors cursor-pointer",
                          (t === 'All' && !activeType) || activeType === t
                            ? "border-[#7B1E32] bg-rose-50 text-[#7B1E32]"
                            : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                        )}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <label className="text-xs font-semibold text-gray-700 block">Neighborhood</label>
                  <div className="flex flex-wrap gap-2">
                    {neighborhoods.map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setSelectedNeighborhood(n === 'All' ? null : n)}
                        className={cn(
                          "px-3 h-10 rounded-xl border text-xs font-semibold transition-colors cursor-pointer",
                          (n === 'All' && !selectedNeighborhood) || selectedNeighborhood === n
                            ? "border-[#7B1E32] bg-rose-50 text-[#7B1E32]"
                            : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                        )}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <label className="text-xs font-semibold text-gray-700 block">
                    Max Daily Rate: {formatCurrency(priceRange[1])}{priceRange[1] >= MAX_DAILY_PRICE ? '+' : ''} / day
                  </label>
                  <Slider
                    value={priceRange}
                    onValueChange={(value) => setPriceRange(Array.isArray(value) ? [...value] : [0, Number(value)])}
                    min={0}
                    max={MAX_DAILY_PRICE}
                    step={25000}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs font-medium text-gray-600 tabular-nums">
                    <span>{formatCurrency(0)}</span>
                    <span>{formatCurrency(MAX_DAILY_PRICE)}+/day</span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <label className="text-xs font-semibold text-gray-700 block">Amenities</label>
                  <div className="flex flex-wrap gap-2">
                    {amenitiesList.map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() =>
                          setSelectedAmenities((prev) =>
                            prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]
                          )
                        }
                        className={cn(
                          "px-3 h-10 rounded-xl border text-xs font-semibold transition-colors cursor-pointer",
                          selectedAmenities.includes(a)
                            ? "border-[#7B1E32] bg-rose-50 text-[#7B1E32]"
                            : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                        )}
                      >
                        {a}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {activeFilterCount > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-xs font-semibold text-[#7B1E32] hover:underline cursor-pointer"
                  >
                    Reset All Filters
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Airbnb-style Split View: Listings Left + Sticky Map Right on Desktop */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex items-center justify-between gap-4 mb-5">
          <div>
            <p className="text-sm font-medium text-gray-700">
              <span className="font-semibold text-[#0A0A0A] tabular-nums">{displayProperties.length}</span> homes shown in Port Harcourt
            </p>
            {loading && <p role="status" className="text-xs text-gray-500 mt-1">Loading properties…</p>}
          </div>

          <button
            type="button"
            onClick={() => setDesktopSplitMap((prev) => !prev)}
            className="hidden xl:inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700 hover:text-[#7B1E32] border border-gray-200 bg-white px-3.5 h-9 rounded-full cursor-pointer"
          >
            <MapIcon size={14} />
            <span>{desktopSplitMap ? 'Hide split map' : 'Show split map'}</span>
          </button>
        </div>

        <div className={cn("grid gap-8 items-start", desktopSplitMap ? "xl:grid-cols-[minmax(0,1.4fr)_minmax(360px,1fr)]" : "grid-cols-1")}>
          <div>
            <div
              className={cn(
                "grid gap-x-6 gap-y-8",
                desktopSplitMap ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
              )}
            >
              {displayProperties.map((prop) => (
                <PropertyCard key={prop.id} property={prop} />
              ))}
            </div>

            {!loading && !error && displayProperties.length === 0 && (
              <div className="text-center py-20 bg-white border border-gray-200 rounded-2xl">
                <p className="text-gray-700 font-medium">No properties match your filters.</p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 text-[#7B1E32] font-semibold text-sm hover:underline cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            )}

            {hasMore && !loading && (
              <div className="flex justify-center pt-8">
                <Button
                  type="button"
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="min-h-12 px-8 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] text-white text-sm font-semibold"
                >
                  {loadingMore ? 'Loading more homes…' : 'Load more homes'}
                </Button>
              </div>
            )}
          </div>

          {desktopSplitMap && (
            <aside className="hidden xl:block sticky top-[196px] h-[calc(100vh-220px)] rounded-2xl overflow-hidden border border-gray-200 bg-white">
              <Suspense fallback={<div className="h-full flex items-center justify-center text-sm text-gray-500">Loading map…</div>}>
                <SearchMap properties={displayProperties} />
              </Suspense>
            </aside>
          )}
        </div>
      </div>


      {/* Fullscreen Map Modal (for mobile & Show map button) */}
      <AnimatePresence>
        {showMap && (
          <dialog
            ref={mapDialog}
            onCancel={() => setShowMap(false)}
            aria-label="Property map"
            className="fixed inset-0 z-50 bg-white w-screen h-dvh max-w-none max-h-none m-0 p-0 border-0 animate-fade-soft"
          >
            <div className="h-full flex flex-col">
              <div className="flex items-center justify-between px-4 min-h-[56px] border-b border-gray-200 bg-white">
                <h2 className="font-heading text-sm font-semibold text-[#0A0A0A]">Map View · Port Harcourt</h2>
                <button
                  type="button"
                  aria-label="Close map"
                  onClick={() => setShowMap(false)}
                  className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 active:scale-95 transition-all duration-150 rounded-full cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="flex-1">
                <Suspense fallback={<p role="status" className="p-6">Loading map…</p>}>
                  <SearchMap properties={displayProperties} />
                </Suspense>
              </div>
            </div>
          </dialog>
        )}
      </AnimatePresence>
    </motion.div>
    </>
  );
}
