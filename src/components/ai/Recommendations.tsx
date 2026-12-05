/** @license Apache-2.0 */
/**
 * Recommendations — personalized "similar residences" section.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, MapPin, Star } from 'lucide-react';
import { api } from '@/services/api';
import { formatCurrency, useCurrency } from '@/lib/utils/currency';

export default function Recommendations({ propertyId }: { propertyId: string; title?: string }) {
  useCurrency();
  const [recs, setRecs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { recommendations } = await api.aiRecommend(propertyId);
        if (!cancelled) setRecs(recommendations || []);
      } catch {
        /* silent */
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [propertyId]);

  if (loading || !recs.length) return null;

  return (
    <div className="mb-12">
      <div className="flex items-center gap-2 mb-6">
        <Sparkles size={16} className="text-[#7B1E32]" />
        <h3 className="font-heading text-lg font-semibold text-[#0A0A0A]">You might also like</h3>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {recs.map((p: any) => {
          const img = Array.isArray(p.images)
            ? p.images[0]
            : (() => {
                try {
                  return JSON.parse(p.images || '[]')[0];
                } catch {
                  return '';
                }
              })();
          return (
            <Link
              key={p.id}
              to={`/listing/${p.id}`}
              className="group bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-md hover:border-gray-300 transition-all duration-300"
            >
              <div className="h-44 bg-gray-100 relative overflow-hidden">
                <img
                  src={img || '/images/ph-penthouse-living.jpg'}
                  alt={p.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
              </div>
              <div className="p-4">
                <h4 className="font-semibold text-sm text-[#0A0A0A] truncate">{p.title}</h4>
                <p className="text-xs text-gray-600 flex items-center gap-1 mt-1">
                  <MapPin size={12} className="text-[#7B1E32]" /> {p.neighborhood} · {p.type}
                </p>
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                  <p className="text-sm font-semibold text-[#0A0A0A]">
                    {formatCurrency(p.price)}
                    <span className="text-xs font-normal text-gray-500"> / day</span>
                  </p>
                  {p.rating > 0 && (
                    <span className="flex items-center gap-1 text-xs font-medium text-[#0A0A0A]">
                      <Star size={12} className="text-[#7B1E32] fill-current" /> {p.rating}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
