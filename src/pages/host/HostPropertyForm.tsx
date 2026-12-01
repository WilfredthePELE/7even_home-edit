import React, { useState, useEffect } from 'react';
import type { FormEvent, ChangeEvent } from 'react';
import { Check } from 'lucide-react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Save, Loader2, ArrowLeft, Upload, X, Plus, Trash2, Video, FileVideo,
  Building2, MapPin, Bed, Bath, Square, Calendar, DollarSign, Send, RotateCcw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import ClickableMap from '@/components/ClickableMap';
import PanoScanner from '@/components/tours/PanoScanner';

const PROPERTY_TYPES = ['Apartment', 'House', 'Villa'];

const AMENITIES_LIST = [
  'WiFi', 'Air Conditioning', 'Kitchen', 'Washer', 'Dryer', 'Parking',
  'Pool', 'Gym', 'Hot Tub', 'Balcony', 'Garden', 'BBQ', 'Fireplace',
  'TV', 'Elevator', 'Security', 'Pet Friendly', 'Smoke Alarm', 'First Aid Kit'
];

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft' },
  { value: 'pending_review', label: 'Pending Review' },
  // Publication requires administrator review.

];

export default function HostPropertyForm() {
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [videos, setVideos] = useState<any[]>([]);
  const [videoUrl, setVideoUrl] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [showPanoScanner, setShowPanoScanner] = useState(false);
  const [panoSuccess, setPanoSuccess] = useState('');
  const [tourScenes, setTourScenes] = useState<{ panoramaUrl: string; roomName: string }[]>([]);

  const [form, setForm] = useState({
    title: '', description: '', location: 'Port Harcourt, NG', neighborhood: '',
    price: 0, rentalType: 'shortlet' as 'shortlet' | 'longterm', type: 'Apartment', status: 'draft',
    beds: 1, baths: 1, sqft: 500, year_built: '',
    available_date: 'Available Now', lat: 4.8156, lng: 7.0498,
    host_is_superhost: false, host_duration: '1 year',
    amenities: [] as string[],
    highlights: [] as any[],
    images: [] as string[],
    rules: {
      check_in_time: '14:00', check_out_time: '11:00',
      max_guests: 4, smoking_allowed: false, pets_allowed: false,
      parties_allowed: false, cleaning_fee: 0, security_deposit: 0, min_nights: 1,
    },
  });

  const [newHighlight, setNewHighlight] = useState({ icon: 'shield', title: '', desc: '' });

  const addHighlight = () => {
    if (!newHighlight.title.trim() || !newHighlight.desc.trim()) return;
    setForm(prev => ({ ...prev, highlights: [...prev.highlights, { ...newHighlight }] }));
    setNewHighlight({ icon: 'shield', title: '', desc: '' });
  };

  const removeHighlight = (idx: number) => {
    setForm(prev => ({ ...prev, highlights: prev.highlights.filter((_, i) => i !== idx) }));
  };

  useEffect(() => {
    if (!isEdit) return;
    setLoading(true);
    api.getHostProperties().then(data => {
      const prop = data.properties?.find((p: any) => p.id === id);
      if (prop) {
        setForm({
          title: prop.title || '', description: prop.description || '',
          location: prop.location || '', neighborhood: prop.neighborhood || '',
          price: prop.price || 0, rentalType: prop.rentalType || 'shortlet',
          type: prop.type || 'Apartment', status: prop.status || 'draft',
          beds: prop.beds || 1, baths: prop.baths || 1,
          sqft: prop.sqft || 500, year_built: prop.year_built || '',
          available_date: prop.available_date || 'Available Now',
          lat: prop.lat || 4.8156, lng: prop.lng || 7.0498,
          host_is_superhost: !!prop.host_is_superhost,
          host_duration: prop.host_duration || '1 year',
          amenities: Array.isArray(prop.amenities) ? prop.amenities : [],
          highlights: Array.isArray(prop.highlights) ? prop.highlights : [],
          images: Array.isArray(prop.images) ? prop.images : [],
          rules: {
            check_in_time: prop.check_in_time || '14:00',
            check_out_time: prop.check_out_time || '11:00',
            max_guests: prop.max_guests || 4,
            smoking_allowed: !!prop.smoking_allowed,
            pets_allowed: !!prop.pets_allowed,
            parties_allowed: !!prop.parties_allowed,
            cleaning_fee: prop.cleaning_fee || 0,
            security_deposit: prop.security_deposit || 0,
            min_nights: prop.min_nights || 1,
          },
        });
      }
    }).finally(() => {
      api.getPropertyVideos(id!).then(d => setVideos(d.videos || [])).catch(() => {});
      setLoading(false);
    });
  }, [id, isEdit]);

  const update = (field: string, value: any) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const updateRules = (field: string, value: any) => {
    setForm(prev => ({ ...prev, rules: { ...prev.rules, [field]: value } }));
  };

  const handleImages = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    setUploading(true);
    try {
      const data = await api.uploadImages(files);
      setForm(prev => ({ ...prev, images: [...prev.images, ...data.urls] }));
    } catch (err) {
      console.error('Upload failed:', err);
    } finally {
      setUploading(false);
    }
  };

  const handlePanoCapture = async (panoramaUrl: string, roomName: string) => {
    setShowPanoScanner(false);
    // Image is uploaded; the scene is saved when this property form is submitted.
    setForm(prev => ({ ...prev, images: [...prev.images, panoramaUrl] }));
    // Store scene data to save after property is created
    setTourScenes(prev => [...prev, { panoramaUrl, roomName }]);
    // Show success feedback
    setPanoSuccess(roomName);
    setTimeout(() => setPanoSuccess(''), 3000);
  };

  const removeImage = (idx: number) => {
    setForm(prev => ({ ...prev, images: prev.images.filter((_, i) => i !== idx) }));
  };

  const toggleAmenity = (amenity: string) => {
    setForm(prev => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter(a => a !== amenity)
        : [...prev.amenities, amenity]
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.price) {
      alert('Please fill in Title and Price');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, year_built: form.year_built ? parseInt(form.year_built as string) : null };
      let savedPropertyId = id;
      if (isEdit) {
        await api.updateHostProperty(id!, payload);
      } else {
        const result = await api.createHostProperty(payload);
        savedPropertyId = result?.property?.id;
      }
      // Save any tour scenes captured during this session
      if (savedPropertyId && tourScenes.length > 0) {
        for (const scene of tourScenes) {
          try {
            await api.createTourScene({
              propertyId: savedPropertyId,
              roomName: scene.roomName,
              imageUrl: scene.panoramaUrl,
            });
          } catch (e) {
            console.error('Failed to save tour scene:', e);
          }
        }
      }
      navigate('/host/properties');
    } catch (err) {
      console.error('Save failed:', err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="animate-spin text-orange-500" size={32} />
      </div>
    );
  }

  const priceLabel = form.rentalType === 'shortlet' ? 'Price per day (₦)' : 'Price per month (₦)';
  const priceUnit = form.rentalType === 'shortlet' ? '/day' : '/month';

  return (
    <div className="max-w-3xl mx-auto px-4 pb-8">
      <div className="flex items-center gap-4 mb-6 pt-4">
        <Link to="/host/properties" className="p-2 rounded-xl hover:bg-gray-100 transition-colors">
          <ArrowLeft size={20} className="text-gray-500" />
        </Link>
        <h2 className="text-xl font-heading font-bold text-slate-900">
          {isEdit ? 'Edit Property' : 'New Property'}
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Pricing */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
          <h3 className="font-bold text-slate-900 flex items-center gap-2"><DollarSign size={18} /> Pricing (₦ Naira)</h3>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2 block">Rental Type</label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => update('rentalType', 'shortlet')}
                className={cn(
                  "flex-1 h-12 rounded-xl border-2 text-sm font-bold uppercase tracking-wider transition-all",
                  form.rentalType === 'shortlet'
                    ? "border-orange-500 bg-orange-50 text-orange-700"
                    : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
                )}
              >
                Shortlet <span className="text-xs">(per day)</span>
              </button>
              <button
                type="button"
                onClick={() => update('rentalType', 'longterm')}
                className={cn(
                  "flex-1 h-12 rounded-xl border-2 text-sm font-bold uppercase tracking-wider transition-all",
                  form.rentalType === 'longterm'
                    ? "border-orange-500 bg-orange-50 text-orange-700"
                    : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
                )}
              >
                Long-term <span className="text-xs">(per month)</span>
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500">{priceLabel} *</label>
            <div className="relative mt-1">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">₦</span>
              <input
                type="number"
                value={form.price || ''}
                onChange={e => update('price', Number(e.target.value))}
                placeholder={form.rentalType === 'shortlet' ? 'e.g. 15000' : 'e.g. 250000'}
                min={0}
                className="w-full h-11 rounded-xl border border-gray-200 pl-10 pr-4 text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
              />
            </div>
            {form.price > 0 && (
              <p className="text-xs text-gray-400 mt-1">
                ₦{form.price.toLocaleString()}{priceUnit}
              </p>
            )}
          </div>
        </div>

        {/* Basic Info */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
          <h3 className="font-bold text-slate-900 flex items-center gap-2"><Building2 size={18} /> Basic Info</h3>
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Title *</label>
            <input value={form.title} onChange={e => update('title', e.target.value)}
              placeholder="e.g. Luxurious 3-Bedroom Apartment in GRA"
              className="w-full h-11 rounded-xl border border-gray-200 px-4 text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 mt-1" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Description</label>
            <textarea value={form.description} onChange={e => update('description', e.target.value)}
              placeholder="Describe your property..."
              rows={4} className="w-full rounded-xl border border-gray-200 p-3 text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 mt-1 resize-none" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Location <MapPin size={12} className="inline" /></label>
              <input value={form.location} onChange={e => update('location', e.target.value)}
                className="w-full h-11 rounded-xl border border-gray-200 px-4 text-sm mt-1" />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Neighborhood</label>
              <input value={form.neighborhood} onChange={e => update('neighborhood', e.target.value)}
                placeholder="e.g. GRA Phase 2"
                className="w-full h-11 rounded-xl border border-gray-200 px-4 text-sm mt-1" />
            </div>
          </div>

          {/* Google Map for location pinning */}
          <ClickableMap
            center={form.lat && form.lng ? { lat: form.lat, lng: form.lng } : { lat: 4.8156, lng: 7.0498 }}
            onLocationSelect={(lat, lng) => {
              setForm(prev => ({ ...prev, lat, lng }));
            }}
            height="300px"
          />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Type</label>
              <select value={form.type} onChange={e => update('type', e.target.value)}
                className="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm font-medium bg-white mt-1">
                {PROPERTY_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Status</label>
              <select value={form.status} onChange={e => update('status', e.target.value)}
                className="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm font-medium bg-white mt-1">
                {STATUS_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Beds</label>
              <input type="number" value={form.beds} onChange={e => update('beds', Number(e.target.value))}
                className="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm mt-1" min={1} />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Baths</label>
              <input type="number" value={form.baths} onChange={e => update('baths', Number(e.target.value))}
                className="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm mt-1" min={1} />
            </div>
          </div>
        </div>

        {/* 360° Virtual Tour Scanner */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
          <h3 className="font-bold text-slate-900">360° Virtual Tour</h3>
          <p className="text-xs text-gray-500">Capture immersive 360° tours of your property. Photos are stitched into a seamless panorama and saved to the tour.</p>
          <button
            type="button"
            onClick={() => setShowPanoScanner(true)}
            className="w-full h-12 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold text-sm uppercase tracking-widest rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20"
          >
            <RotateCcw size={18} />
            Open 360° Camera Scanner
          </button>
          {panoSuccess && (
            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
              <Check size={16} className="text-emerald-600" />
              <span className="text-xs font-bold text-emerald-700">360° tour for "{panoSuccess}" saved! View it on the property page.</span>
            </div>
          )}
          {isEdit && id && (
            <Link to={`/host/properties/${id}/tour`} className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-orange-500 hover:text-orange-600 transition-colors">
              <RotateCcw size={14} /> Manage Virtual Tour
            </Link>
          )}
        </div>

        {showPanoScanner && (
          <PanoScanner
            propertyId={id}
            onCapture={handlePanoCapture}
            onClose={() => setShowPanoScanner(false)}
          />
        )}

        {/* Images */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
          <h3 className="font-bold text-slate-900">Property Images</h3>
          <div className="flex flex-wrap gap-3">
            {form.images.map((url, idx) => (
              <div key={idx} className="relative w-32 h-32 rounded-xl overflow-hidden group">
                <img src={url} alt={`Property ${idx + 1}`} className="w-full h-full object-cover" />
                <button type="button" onClick={() => removeImage(idx)}
                  className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                  <X size={12} />
                </button>
                {idx === 0 && <span className="absolute bottom-1 left-1 text-xs bg-black/60 text-white px-2 py-0.5 rounded">Cover</span>}
              </div>
            ))}
            <label className={cn(
              "w-32 h-32 rounded-xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-colors",
              uploading ? "border-orange-300 bg-orange-50" : "border-gray-200 hover:border-orange-400"
            )}>
              {uploading ? (
                <Loader2 className="animate-spin text-orange-500" size={24} />
              ) : (
                <>
                  <Upload size={24} className="text-gray-400" />
                  <span className="text-xs text-gray-400 mt-1">Upload</span>
                </>
              )}
              <input type="file" multiple accept="image/*" onChange={handleImages} className="hidden" />
            </label>
          </div>
        </div>

        {/* Amenities */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
          <h3 className="font-bold text-slate-900">Amenities</h3>
          <div className="flex flex-wrap gap-2">
            {AMENITIES_LIST.map(a => (
              <button key={a} type="button"
                onClick={() => toggleAmenity(a)}
                className={cn("px-3 py-1.5 rounded-full text-sm font-medium border transition-all",
                  form.amenities.includes(a)
                    ? "bg-orange-50 border-orange-300 text-orange-700"
                    : "bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100"
                )}>
                {form.amenities.includes(a) ? '' : <Plus size={12} className="inline mr-1" />}{a}
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 justify-end flex-wrap">
          <Link to="/host/properties" className="inline-flex items-center px-5 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors">
            Cancel
          </Link>
          <Button type="submit" disabled={saving}
            className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-xl font-semibold px-6 shadow-lg shadow-orange-500/25">
            {saving ? <Loader2 className="animate-spin mr-2" size={18} /> : <Save size={18} className="mr-2" />}
            {isEdit ? 'Save Changes' : 'Create Property'}
          </Button>
        </div>
      </form>
    </div>
  );
}
