/**
 * Admin Property Form — create and edit properties
 */
import React, { useState, useEffect, useRef } from 'react';
import type { FormEvent, ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Save, Loader2, ArrowLeft, Upload, X, Plus, Image as ImageIcon,
  AlertCircle, RotateCcw, Box
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/services/api';
import PanoScanner from '@/components/tours/PanoScanner';
import ClickableMap from '@/components/ClickableMap';

const DEFAULT_FORM = {
  title: '', location: 'Port Harcourt, NG', neighborhood: '',
  price: 0, type: 'Apartment', status: 'Active',
  beds: 1, baths: 1, sqft: 500, year_built: null as number | null,
  images: [] as string[], host_name: 'Alpha Portfolio Mgmt',
  host_avatar: '',
  host_is_superhost: true, host_duration: '5 years',
  amenities: [] as string[], highlights: [] as any[], description: '',
  available_date: 'Available Now', lat: 4.8156, lng: 7.0498,
};

export default function AdminPropertyForm() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;
  const [form, setForm] = useState(DEFAULT_FORM);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [newAmenity, setNewAmenity] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [showPanoScanner, setShowPanoScanner] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (id) loadProperty(id);
  }, [id]);

  const loadProperty = async (propId: string) => {
    setLoading(true);
    try {
      const data = await api.getProperty(propId);
      const p = data.property;
      setForm({
        title: p.title || '',
        location: p.location || 'Port Harcourt, NG',
        neighborhood: p.neighborhood || '',
        price: p.price || 0,
        type: p.type || 'Apartment',
        status: p.status || 'Active',
        beds: p.beds || 1,
        baths: p.baths || 1,
        sqft: p.sqft || 500,
        year_built: p.year_built || null,
        images: p.images || [],
        host_name: p.host_name || 'Alpha Portfolio Mgmt',
        host_avatar: p.host_avatar || '',
        host_is_superhost: !!p.host_is_superhost,
        host_duration: p.host_duration || '',
        amenities: p.amenities || [],
        highlights: p.highlights || [],
        description: p.description || '',
        available_date: p.available_date || 'Available Now',
        lat: p.lat || 4.8156,
        lng: p.lng || 7.0498,
      });
    } catch (err: any) {
      setError('Failed to load property: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (isEdit) {
        await api.updateAdminProperty(id!, form);
      } else {
        await api.createAdminProperty(form);
      }
      navigate('/admin/properties');
    } catch (err: any) {
      setError(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const data = await api.uploadImages(files);
      setForm(prev => ({ ...prev, images: [...prev.images, ...data.urls] }));
    } catch (err: any) {
      alert('Upload failed: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const addImageUrl = () => {
    if (!newImageUrl.trim()) return;
    setForm(prev => ({ ...prev, images: [...prev.images, newImageUrl.trim()] }));
    setNewImageUrl('');
  };

  const removeImage = (idx: number) => {
    setForm(prev => ({ ...prev, images: prev.images.filter((_, i) => i !== idx) }));
  };

  const addAmenity = () => {
    if (!newAmenity.trim()) return;
    setForm(prev => ({ ...prev, amenities: [...prev.amenities, newAmenity.trim()] }));
    setNewAmenity('');
  };

  const handlePanoCapture = async (panoramaUrl: string, roomName: string) => {
    setShowPanoScanner(false);
    // Panorama already uploaded to Supabase — just add URL to form
    setForm(prev => ({ ...prev, images: [...prev.images, panoramaUrl] }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/admin/properties')} className="p-2 rounded-xl hover:bg-gray-100 text-gray-500 transition-colors">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-heading font-bold text-slate-900">
            {isEdit ? 'Edit Property' : 'New Property'}
          </h1>
          <p className="text-slate-500 text-sm">
            {isEdit ? `Editing: ${form.title}` : 'Add a new property to your portfolio'}
          </p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-center gap-3 text-red-600 text-sm font-medium">
          <AlertCircle size={18} /> {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-4">
          <h2 className="font-heading font-bold text-lg text-slate-900">Basic Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2 space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Title *</label>
              <Input
                required
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Luxury Penthouse in Old GRA"
                className="h-12 rounded-xl"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Neighborhood *</label>
              <Input value={form.neighborhood}
                onChange={e => setForm({ ...form, neighborhood: e.target.value })}
                placeholder="e.g. Old GRA" className="h-12 rounded-xl" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Location</label>
              <Input value={form.location}
                onChange={e => setForm({ ...form, location: e.target.value })}
                className="h-12 rounded-xl" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Price per day (₦) *</label>
              <Input type="number" value={form.price || ''}
                placeholder="e.g. 145000"
                onChange={e => setForm({ ...form, price: Number(e.target.value) })}
                className="h-12 rounded-xl" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Type</label>
              <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}
                className="w-full h-12 rounded-xl border border-gray-200 px-3 font-medium focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary">
                <option value="Apartment">Apartment</option>
                <option value="Villa">Villa</option>
                <option value="House">House</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Status</label>
              <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}
                className="w-full h-12 rounded-xl border border-gray-200 px-3 font-medium focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary">
                <option value="Active">Active</option>
                <option value="Draft">Draft</option>
                <option value="Leased">Leased</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Beds</label>
              <Input type="number" value={form.beds}
                onChange={e => setForm({ ...form, beds: Number(e.target.value) })}
                className="h-12 rounded-xl" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Baths</label>
              <Input type="number" value={form.baths}
                onChange={e => setForm({ ...form, baths: Number(e.target.value) })}
                className="h-12 rounded-xl" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Sq. Ft.</label>
              <Input type="number" value={form.sqft}
                onChange={e => setForm({ ...form, sqft: Number(e.target.value) })}
                className="h-12 rounded-xl" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Year Built</label>
              <Input type="number" value={form.year_built || ''}
                onChange={e => setForm({ ...form, year_built: e.target.value ? Number(e.target.value) : null })}
                className="h-12 rounded-xl" />
            </div>
          </div>
        </div>

        {/* Description */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-4">
          <h2 className="font-heading font-bold text-lg text-slate-900">Description</h2>
          <textarea
            rows={4}
            value={form.description}
            onChange={e => setForm({ ...form, description: e.target.value })}
            placeholder="Describe the property in detail..."
            className="w-full rounded-xl border border-gray-200 p-3 font-medium text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-y"
          />
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Available Date</label>
            <Input value={form.available_date}
              onChange={e => setForm({ ...form, available_date: e.target.value })}
              placeholder="e.g. Available Now or 2026-06-01" className="h-12 rounded-xl" />
          </div>
        </div>

        {/* Images */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-4">
          <h2 className="font-heading font-bold text-lg text-slate-900">Images</h2>

          {/* Upload */}
          <div className="border-2 border-dashed border-gray-200 rounded-2xl p-8 text-center hover:border-primary/50 transition-colors cursor-pointer"
            onClick={() => fileInputRef.current?.click()}>
            <input ref={fileInputRef} type="file" multiple accept="image/*" className="hidden" onChange={handleFileUpload} />
            {uploading ? (
              <div className="flex flex-col items-center gap-2">
                <Loader2 className="animate-spin text-primary" size={28} />
                <span className="text-sm font-medium text-gray-500">Uploading...</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <Upload size={28} className="text-gray-400" />
                <span className="text-sm font-medium text-gray-500">Click to upload images (max 10MB each)</span>
                <span className="text-xs text-gray-400">JPG, PNG, WebP, GIF, AVIF</span>
              </div>
            )}
          </div>

          {/* Add URL */}
          <div className="flex gap-2">
            <Input value={newImageUrl} onChange={e => setNewImageUrl(e.target.value)}
              placeholder="Or paste an image URL..."
              className="h-12 rounded-xl flex-1" />
            <Button type="button" onClick={addImageUrl} variant="outline" className="rounded-xl h-12">Add</Button>
          </div>

          {/* 360° Panorama Scanner */}
          <div className="pt-4 border-t border-gray-100">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Box size={18} className="text-rose-900" />
                <h3 className="font-heading font-bold text-sm text-slate-900">360° Virtual Tour</h3>
              </div>
              <Button
                type="button"
                onClick={() => setShowPanoScanner(true)}
                variant="outline"
                className="rounded-xl h-10 px-4 text-xs font-bold uppercase tracking-widest flex items-center gap-2 border-rose-200 text-rose-900 hover:bg-rose-50"
              >
                <RotateCcw size={14} />
                Capture 360°
              </Button>
            </div>
            <p className="text-xs text-gray-500 mb-3">Open camera, rotate 360° — auto-stitches into immersive tour for guests.</p>
          </div>

          {/* Image Preview Grid */}
          {form.images.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {form.images.map((img, i) => (
                <div key={i} className="relative group aspect-square rounded-xl overflow-hidden bg-gray-100 border border-gray-200">
                  <img src={img} alt={`Image ${i + 1}`} className="w-full h-full object-cover" />
                  <button type="button" onClick={() => removeImage(i)}
                    className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                    <X size={12} />
                  </button>
                  {i === 0 && (
                    <span className="absolute bottom-1 left-1 px-1.5 py-0.5 bg-primary text-white text-[10px] font-bold rounded-md">
                      Primary
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Amenities */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-4">
          <h2 className="font-heading font-bold text-lg text-slate-900">Amenities</h2>
          <div className="flex gap-2">
            <Input value={newAmenity} onChange={e => setNewAmenity(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addAmenity())}
              placeholder="Add an amenity..."
              className="h-12 rounded-xl flex-1" />
            <Button type="button" onClick={addAmenity} variant="outline" className="rounded-xl h-12">
              <Plus size={16} />
            </Button>
          </div>
          {form.amenities.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {form.amenities.map((a, i) => (
                <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 rounded-xl text-sm font-medium text-gray-700">
                  {a}
                  <button type="button" onClick={() => setForm({ ...form, amenities: form.amenities.filter((_, j) => j !== i) })}
                    className="text-gray-400 hover:text-red-500 transition-colors">
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Location */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-4">
          <h2 className="font-heading font-bold text-lg text-slate-900">Location</h2>
          <p className="text-xs text-gray-500">Click on the map to pinpoint your property location, or enter coordinates manually.</p>

          {/* Clickable Map for location pinning */}
          <ClickableMap
            center={form.lat && form.lng ? { lat: form.lat, lng: form.lng } : { lat: 4.8156, lng: 7.0498 }}
            onLocationSelect={(lat, lng) => {
              setForm(prev => ({ ...prev, lat, lng }));
            }}
            height="350px"
          />

          {/* Coordinates display */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Latitude</label>
              <Input type="number" step="any" value={form.lat}
                onChange={e => setForm({ ...form, lat: Number(e.target.value) })}
                className="h-12 rounded-xl" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Longitude</label>
              <Input type="number" step="any" value={form.lng}
                onChange={e => setForm({ ...form, lng: Number(e.target.value) })}
                className="h-12 rounded-xl" />
            </div>
          </div>
        </div>

        {/* Host Info */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-4">
          <h2 className="font-heading font-bold text-lg text-slate-900">Host Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Host Name</label>
              <Input value={form.host_name}
                onChange={e => setForm({ ...form, host_name: e.target.value })}
                className="h-12 rounded-xl" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Host Duration</label>
              <Input value={form.host_duration}
                onChange={e => setForm({ ...form, host_duration: e.target.value })}
                className="h-12 rounded-xl" />
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.host_is_superhost}
                onChange={e => setForm({ ...form, host_is_superhost: e.target.checked })}
                className="rounded border-gray-300" />
              <span className="text-sm font-medium text-gray-700">Superhost</span>
            </label>
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center gap-3 justify-end">
          <Button type="button" variant="outline" onClick={() => navigate('/admin/properties')} className="rounded-xl h-12">
            Cancel
          </Button>
          <Button type="submit" disabled={saving} className="rounded-xl h-12 px-8 bg-primary hover:bg-primary/90">
            {saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
            <span className="ml-2">{isEdit ? 'Update Property' : 'Create Property'}</span>
          </Button>
        </div>
      </form>

      {/* PanoScanner Modal */}
      {showPanoScanner && (
        <PanoScanner
          onCapture={handlePanoCapture}
          onClose={() => setShowPanoScanner(false)}
        />
      )}
    </div>
  );
}
