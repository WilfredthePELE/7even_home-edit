import { useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { Star, Bookmark, ImageOff, ChevronLeft, ChevronRight } from 'lucide-react';
import { Property } from '@/lib/data';
import { formatCurrency } from '@/lib/utils/currency';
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
  const [saved, setSaved] = useState(() => savedIds().includes(property.id));
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const [photoIdx, setPhotoIdx] = useState(0);
  const [message, setMessage] = useState('');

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

  const stepPhoto = (delta: number, e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (images.length <= 1) return;
    setPhotoIdx((prev) => (prev + delta + images.length) % images.length);
  };

  return (
    <article className={`property-card property-card--${layout}`}>
      <Link to={`/listing/${property.id}`} className="property-card-link">
        <div className="property-card-media">
          {!hasFailed ? (
            <img
              src={activeUrl}
              alt={property.title}
              loading="lazy"
              decoding="async"
              width={640}
              height={480}
              referrerPolicy="no-referrer"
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
            {property.reviews > 0 && (
              <span className="property-card-rating">
                <Star size={13} fill="currentColor" />
                <span>{property.rating.toFixed(1)}</span>
              </span>
            )}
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
            <span>/ month</span>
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
