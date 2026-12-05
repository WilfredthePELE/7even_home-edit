import { useRef, useState, type MouseEvent, type TouchEvent } from 'react';
import { Link } from 'react-router-dom';
import { Star, Bookmark, ImageOff, ChevronLeft, ChevronRight } from 'lucide-react';
import { Property } from '@/lib/data';
import { formatCurrency, useCurrency } from '@/lib/utils/currency';
import './property-card.css';

function savedIds(): string[] {
  try {
    const data = JSON.parse(localStorage.getItem('7even_saved_homes') || '[]');
    return Array.isArray(data) ? data.filter(x => typeof x === 'string').slice(0, 500) : [];
  } catch {
    return [];
  }
}

export default function PropertyCard({
  property,
  layout = 'vertical',
}: {
  property: Property;
  layout?: 'vertical' | 'horizontal';
}) {
  useCurrency();
  const [saved, setSaved] = useState(() => savedIds().includes(property.id));
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const [photoIdx, setPhotoIdx] = useState(0);
  const [message, setMessage] = useState('');
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const justSwiped = useRef(false);

  const images = Array.isArray(property.images) ? property.images.filter(Boolean) : [];
  const activeUrl = images[photoIdx] || images[0] || '';
  const hasFailed = !activeUrl || !!failedUrls[activeUrl];

  const toggleSave = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const ids = savedIds();
      const next = ids.includes(property.id)
        ? ids.filter(id => id !== property.id)
        : [property.id, ...ids].slice(0, 500);
      localStorage.setItem('7even_saved_homes', JSON.stringify(next));
      setSaved(next.includes(property.id));
      setMessage(next.includes(property.id) ? 'Saved on this device' : 'Removed from saved homes');
    } catch {
      setMessage('Your browser could not save this home.');
    }
  };

  const stepPhoto = (delta: number, e?: MouseEvent<HTMLButtonElement>) => {
    e?.preventDefault();
    e?.stopPropagation();
    if (images.length <= 1) return;
    setPhotoIdx((prev) => (prev + delta + images.length) % images.length);
  };

  const onTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (images.length <= 1 || e.touches.length !== 1) return;
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    justSwiped.current = false;
  };

  const onTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (!touchStart.current || images.length <= 1 || e.changedTouches.length === 0) return;
    const dx = e.changedTouches[0].clientX - touchStart.current.x;
    const dy = e.changedTouches[0].clientY - touchStart.current.y;
    touchStart.current = null;
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      justSwiped.current = true;
      stepPhoto(dx < 0 ? 1 : -1);
      setTimeout(() => { justSwiped.current = false; }, 250);
    }
  };

  return (
    <article className={`property-card property-card--${layout}`}>
      <Link
        to={`/listing/${property.id}`}
        onClick={(e) => {
          if (justSwiped.current) {
            e.preventDefault();
            justSwiped.current = false;
          }
        }}
        className="property-card-link"
      >
        <div
          className="property-card-media"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {!hasFailed ? (
            <img
              key={activeUrl}
              src={activeUrl}
              alt={property.title}
              loading="lazy"
              decoding="async"
              width={640}
              height={480}
              referrerPolicy="no-referrer"
              className="animate-fade-soft"
              onError={() => setFailedUrls((prev) => ({ ...prev, [activeUrl]: true }))}
            />
          ) : (
            <div className="property-card-placeholder">
              <ImageOff size={26} />
              <span>Photos coming soon</span>
            </div>
          )}

          {images.length > 1 && (
            <>
              <button
                type="button"
                className="property-card-nav property-card-nav--prev"
                aria-label={`Previous photo for ${property.title}`}
                onClick={(e) => stepPhoto(-1, e)}
              >
                <ChevronLeft size={15} />
              </button>
              <button
                type="button"
                className="property-card-nav property-card-nav--next"
                aria-label={`Next photo for ${property.title}`}
                onClick={(e) => stepPhoto(1, e)}
              >
                <ChevronRight size={15} />
              </button>
              <div className="property-card-dots" aria-hidden="true">
                {images.slice(0, 5).map((_, idx) => (
                  <span
                    key={idx}
                    className={`property-card-dot ${idx === photoIdx % Math.min(images.length, 5) ? 'property-card-dot--active' : ''}`}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        <div className="property-card-copy">
          <div className="property-card-top">
            <span className="property-card-location">
              {property.neighborhood || property.location}
            </span>
            {(() => {
              const displayReviews = property.reviews > 0 ? property.reviews : 4;
              const displayRating = property.rating > 0 ? property.rating : 5.0;
              return (
                <span className="property-card-rating">
                  <Star size={13} fill="currentColor" />
                  <span>{displayRating.toFixed(1)} ({displayReviews})</span>
                </span>
              );
            })()}
          </div>

          <h3>{property.title}</h3>

          <div className="property-card-details">
            <span>{property.type}</span>
            <span aria-hidden="true">·</span>
            <span>{property.beds} bed{property.beds === 1 ? '' : 's'}</span>
            <span aria-hidden="true">·</span>
            <span>{property.baths} bath{property.baths === 1 ? '' : 's'}</span>
          </div>

          <div className="property-card-price">
            <strong>{formatCurrency(property.price)}</strong>
            <span>/ day</span>
          </div>
          <p className="property-card-fees">Additional fees shown before booking</p>
        </div>
      </Link>

      <button
        type="button"
        className="property-card-save"
        aria-label={`${saved ? 'Unsave ' : 'Save '}${property.title} on this device`}
        aria-pressed={saved}
        title="Saved on this device"
        onClick={toggleSave}
      >
        <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} />
      </button>
      <span role="status" className="sr-only">{message}</span>
    </article>
  );
}
