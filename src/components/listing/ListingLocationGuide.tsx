import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Coffee, TrainFront, Utensils, Check, MapPin } from 'lucide-react';
import { Property } from '@/lib/data';
import { getLocationGuide } from '@/lib/listingExtras';
import GoogleMapEmbed from '@/components/GoogleMapEmbed';
import { cn } from '@/lib/utils';

type ThingToDoKey = 'cafe' | 'transit' | 'dining';

export default function ListingLocationGuide({ property }: { property: Property }) {
  const guide = getLocationGuide(property);
  const [selectedTip, setSelectedTip] = useState<ThingToDoKey | null>(null);
  const [showFullGuide, setShowFullGuide] = useState(false);

  const actions: { key: ThingToDoKey; label: string; icon: typeof Coffee }[] = [
    { key: 'cafe', label: 'Try a local café', icon: Coffee },
    { key: 'transit', label: 'Find public transit', icon: TrainFront },
    { key: 'dining', label: 'Explore dining', icon: Utensils },
  ];

  return (
    <section aria-labelledby="where-heading" className="pt-10 border-t border-gray-200 space-y-6">
      <div className="space-y-1">
        <h2 id="where-heading" className="font-heading text-2xl font-semibold text-[#0A0A0A]">
          Where you’ll be
        </h2>
        <p className="text-sm text-gray-600 flex items-center gap-1.5">
          <MapPin size={14} className="text-[#7B1E32]" />
          <span>{guide.regionTitle}</span>
        </p>
      </div>

      {/* Find things to do */}
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Find things to do</p>
        <div className="flex flex-wrap gap-2.5">
          {actions.map((act) => {
            const Icon = act.icon;
            const active = selectedTip === act.key;
            return (
              <button
                key={act.key}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedTip(active ? null : act.key)}
                className={cn(
                  'inline-flex items-center gap-2 px-4 h-11 rounded-full border text-xs font-semibold transition-all duration-150 active:scale-95 cursor-pointer',
                  active
                    ? 'border-[#7B1E32] bg-rose-50 text-[#7B1E32]'
                    : 'border-gray-200 bg-white text-[#0A0A0A] hover:border-[#9B2C44]'
                )}
              >
                <Icon size={14} className="text-[#7B1E32]" />
                <span>{act.label}</span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {selectedTip && (
            <motion.div
              key={selectedTip}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 text-sm text-gray-700"
            >
              <p className="font-semibold text-[#0A0A0A] mb-1">{guide.thingsToDoTips[selectedTip].title}</p>
              <p className="leading-relaxed">{guide.thingsToDoTips[selectedTip].detail}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Map */}
      <div className="rounded-2xl overflow-hidden border border-gray-200">
        <GoogleMapEmbed
          center={property.coordinates || { lat: property.lat ?? 4.8156, lng: property.lng ?? 7.0498 }}
          zoom={14}
          markers={[
            {
              lat: property.lat ?? property.coordinates?.lat ?? 4.8156,
              lng: property.lng ?? property.coordinates?.lng ?? 7.0498,
              title: property.title,
            },
          ]}
          className="h-[260px] sm:h-[360px]"
        />
      </div>

      {/* Location Guide & Nearby Tourist Attractions */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 space-y-5">
        <div className="space-y-2">
          <h3 className="font-heading text-lg font-semibold text-[#0A0A0A]">{guide.introTitle}</h3>
          <p className="text-sm text-gray-700 leading-relaxed">{guide.introText}</p>
        </div>

        <div className="space-y-1.5">
          <h4 className="text-sm font-semibold text-[#0A0A0A]">{guide.centralTitle}</h4>
          <p className="text-sm text-gray-700 leading-relaxed">{guide.centralText}</p>
        </div>

        <AnimatePresence initial={false}>
          {showFullGuide && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-6 pt-2 border-t border-gray-100"
            >
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-[#0A0A0A]">Top Tourist Attractions Near the Apartment</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {guide.attractions.map((item) => (
                  <div key={item.name} className="p-4 rounded-xl bg-[#FDFDFC] border border-gray-200 space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-sm font-semibold text-[#0A0A0A]">{item.name}</p>
                      <span className="text-xs font-medium text-[#7B1E32] shrink-0">{item.distance}</span>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">{item.summary}</p>
                    {item.bullets && (
                      <ul className="text-xs text-gray-600 list-disc pl-4 space-y-0.5 pt-1">
                        {item.bullets.map((b) => (
                          <li key={b}>{b}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-[#0A0A0A]">Markets, Food &amp; City Life</h4>
                <ul className="text-sm text-gray-700 list-disc pl-5 space-y-1.5">
                  {guide.marketsBullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-[#0A0A0A]">Getting Around</h4>
                <ul className="text-sm text-gray-700 list-disc pl-5 space-y-1.5">
                  {guide.gettingAroundBullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-[#0A0A0A]">Why Guests Love This Location</h4>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {guide.whyLoveList.map((reason) => (
                  <li key={reason} className="flex items-center gap-2 text-sm text-gray-700">
                    <Check size={15} className="text-[#7B1E32] shrink-0" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div>
          <button
            type="button"
            onClick={() => setShowFullGuide((prev) => !prev)}
            className="py-1.5 inline-flex items-center text-xs font-semibold text-[#7B1E32] hover:text-[#9B2C44] underline underline-offset-4 cursor-pointer"
          >
            {showFullGuide ? 'Show less' : 'Show more'}
          </button>
        </div>
      </div>
    </section>
  );
}
