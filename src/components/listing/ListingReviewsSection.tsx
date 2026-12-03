import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Star, Sparkles, CheckCircle2, KeyRound, MessageSquare, MapPin, Tag, X, HelpCircle
} from 'lucide-react';
import { Property } from '@/lib/data';
import {
  RATING_DISTRIBUTION,
  REVIEW_CATEGORIES,
  getApartmentReviews,
  type RatingCategoryItem,
} from '@/lib/listingExtras';
import { cn } from '@/lib/utils';

function CategoryIcon({ categoryKey }: { categoryKey: RatingCategoryItem['key'] }) {
  const cls = 'text-[#7B1E32]';
  switch (categoryKey) {
    case 'cleanliness':
      return <Sparkles size={20} className={cls} />;
    case 'accuracy':
      return <CheckCircle2 size={20} className={cls} />;
    case 'checkin':
      return <KeyRound size={20} className={cls} />;
    case 'communication':
      return <MessageSquare size={20} className={cls} />;
    case 'location':
      return <MapPin size={20} className={cls} />;
    case 'value':
      return <Tag size={20} className={cls} />;
  }
}

export default function ListingReviewsSection({ property }: { property: Property }) {
  const reviews = getApartmentReviews(property);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section id="reviews" aria-labelledby="reviews-heading" className="pt-10 border-t border-gray-200 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="reviews-heading" className="font-heading text-2xl sm:text-3xl font-semibold text-[#0A0A0A] flex items-center gap-2.5">
          <Star size={22} className="text-[#7B1E32] fill-current" />
          <span>5.0 · {reviews.length} reviews</span>
        </h2>
        <span className="text-xs font-medium text-gray-500">7 of 7 items showing</span>
      </div>

      {/* Overall Rating Breakdown + 6 Category Ratings */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 sm:gap-4 bg-white rounded-2xl border border-gray-200 p-4 sm:p-6">
        {/* Overall rating bars */}
        <div className="col-span-2 sm:col-span-3 lg:col-span-1 pb-4 lg:pb-0 border-b lg:border-b-0 lg:pr-5 lg:border-r border-gray-200 flex flex-col justify-between">
          <p className="text-xs font-semibold text-[#0A0A0A] mb-3">Overall rating</p>
          <div className="space-y-1.5">
            {RATING_DISTRIBUTION.map((row) => (
              <div
                key={row.stars}
                aria-label={`${row.stars} stars, ${row.percent}% of reviews`}
                className="flex items-center gap-2 text-xs text-gray-700"
              >
                <span className="w-3 font-medium tabular-nums">{row.stars}</span>
                <div className="flex-1 h-1.5 rounded-full bg-gray-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#7B1E32] transition-all"
                    style={{ width: `${row.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 6 Category Tiles */}
        {REVIEW_CATEGORIES.map((cat, idx) => (
          <div
            key={cat.key}
            aria-label={cat.ariaLabel}
            className={cn(
              'flex lg:flex-col justify-between items-center lg:items-start gap-2 p-3 lg:p-0 lg:px-4 rounded-xl lg:rounded-none bg-[#FDFDFC] lg:bg-transparent border lg:border-0 border-gray-100',
              idx < REVIEW_CATEGORIES.length - 1 && 'lg:border-r lg:border-gray-100'
            )}
          >
            <div>
              <p className="text-xs font-semibold text-[#0A0A0A]">{cat.label}</p>
              <p className="text-base font-bold text-[#0A0A0A] mt-0.5 tabular-nums">{cat.score.toFixed(1)}</p>
            </div>
            <div className="p-2 rounded-xl bg-rose-50/80 border border-rose-100 lg:mt-auto shrink-0">
              <CategoryIcon categoryKey={cat.key} />
            </div>
          </div>
        ))}
      </div>

      {/* Guest Review Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {reviews.map((rev) => {
          const isExpanded = !!expandedIds[rev.id];
          const shouldTruncate = rev.expandable && rev.comment.length > 140;
          const displayComment =
            shouldTruncate && !isExpanded ? `${rev.comment.slice(0, 140).trim()}…` : rev.comment;

          return (
            <article
              key={rev.id}
              className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 flex flex-col justify-between gap-3"
            >
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-rose-100 text-[#7B1E32] border border-rose-200 flex items-center justify-center font-heading font-bold text-base shrink-0">
                    {rev.author.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#0A0A0A]">{rev.author}</h3>
                    <p className="text-xs text-gray-500">{rev.tenure}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-xs text-gray-600">
                  <span className="inline-flex items-center gap-0.5 text-[#7B1E32]" aria-label={`Rating, ${rev.rating} stars`}>
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} size={12} className="fill-current" />
                    ))}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#0A0A0A]">{rev.dateLabel}</span>
                  {rev.stayLength && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{rev.stayLength}</span>
                    </>
                  )}
                </div>

                <p className="text-sm text-gray-700 leading-relaxed">{displayComment}</p>
              </div>

              {shouldTruncate && (
                <div>
                  <button
                    type="button"
                    onClick={() => toggleExpand(rev.id)}
                    className="py-1.5 inline-flex items-center text-xs font-semibold text-[#7B1E32] hover:text-[#9B2C44] underline underline-offset-2 cursor-pointer"
                  >
                    {isExpanded ? 'Show less' : 'Show more'}
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* How reviews work */}
      <div>
        <button
          type="button"
          onClick={() => setHowItWorksOpen(true)}
          className="py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700 hover:text-[#7B1E32] underline underline-offset-4 cursor-pointer"
        >
          <HelpCircle size={14} className="text-[#7B1E32]" />
          <span>How reviews work</span>
        </button>
      </div>

      <AnimatePresence>
        {howItWorksOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="how-reviews-title"
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain"
          >
            <div className="absolute inset-0" onClick={() => setHowItWorksOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 bg-white rounded-3xl sm:rounded-2xl border border-gray-200 max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4 my-auto"
            >
              <div className="flex items-center justify-between">
                <h3 id="how-reviews-title" className="font-heading text-lg font-semibold text-[#0A0A0A]">
                  How reviews work
                </h3>
                <button
                  type="button"
                  aria-label="Close dialog"
                  onClick={() => setHowItWorksOpen(false)}
                  className="w-10 h-10 rounded-full hover:bg-gray-100 active:scale-95 transition-all duration-150 flex items-center justify-center text-gray-600 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
              <p className="text-sm text-gray-600 leading-relaxed">
                Reviews come exclusively from guests who completed a verified reservation through 7even Homes. Category scores reflect cleanliness, listing accuracy, check-in experience, host communication, neighborhood location, and overall value.
              </p>
              <button
                type="button"
                onClick={() => setHowItWorksOpen(false)}
                className="w-full h-11 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] active:scale-[0.98] text-white text-xs font-semibold cursor-pointer transition-all duration-150"
              >
                Got it
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
