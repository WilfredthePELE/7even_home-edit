/**
 * Admin Page — 7even Homes Asset Management
 * Uses our Express API (no Firebase dependency).
 */

import React, { useState, useEffect, useRef } from 'react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Plus,
  Trash2,
  Edit3,
  LayoutDashboard,
  Building2,
  Users,
  TrendingUp,
  Loader2,
  XCircle,
  LogIn,
  Upload,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { api, User } from '@/services/api';
import { Property, PropertyType } from '@/lib/data';
import { formatCurrency } from '@/lib/utils/currency';

function LoginScreen({ onLogin }: { onLogin: (user: User) => void }) {
  const [email, setEmail] = useState('admin@7even.homes');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data = await api.login(email, password);
      onLogin(data.user);
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBFBF9] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-[3rem] p-12 shadow-2xl border border-gray-100">
        <div className="w-20 h-20 bg-orange-100 rounded-3xl flex items-center justify-center mx-auto mb-8">
          <LayoutDashboard className="text-orange-500" size={40} />
        </div>
        <h1 className="text-3xl font-black uppercase tracking-tighter mb-4 text-center">Admin Access</h1>
        <p className="text-gray-500 font-medium mb-8 leading-relaxed text-center text-sm">
          Authenticate to access the Strategic Asset Management console.
        </p>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-6 text-red-600 text-sm font-bold text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 pl-2">Email</label>
            <Input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="h-14 rounded-xl border-2 border-gray-100 focus:border-orange-500 font-bold"
              required
            />
          </div>
          <div>
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 pl-2">Password</label>
            <Input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter admin password"
              className="h-14 rounded-xl border-2 border-gray-100 focus:border-orange-500 font-bold"
              required
            />
          </div>
          <Button
            type="submit"
            disabled={loading}
            className="w-full h-16 bg-black text-white font-black uppercase tracking-widest rounded-2xl hover:bg-gray-900 transition-all shadow-xl shadow-black/10"
          >
            {loading ? <Loader2 className="animate-spin" size={20} /> : (
              <span className="flex items-center gap-2"><LogIn size={18} /> Authenticate</span>
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}

export default function Admin() {
  const [user, setUser] = useState<User | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploadedUrls, setUploadedUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState<Partial<Property>>({
    title: '',
    location: 'Port Harcourt, NG',
    neighborhood: '',
    price: 0,
    type: 'Apartment',
    beds: 1,
    baths: 1,
    sqft: 500,
    description: '',
    amenities: [],
    images: ['/images/ph-penthouse-living.jpg'],
    host: { name: 'Alpha Portfolio Mgmt', avatar: '', isSuperhost: true, duration: '5 years' },
    coordinates: { lat: 4.8156, lng: 7.0498 },
  });

  useEffect(() => {
    const stored = api.getStoredUser();
    if (stored && stored.role === 'admin') {
      setUser(stored);
    }
  }, []);

  useEffect(() => {
    if (user) loadProperties();
  }, [user]);

  const loadProperties = async () => {
    try {
      const data = await api.getProperties();
      setProperties(data.properties);
    } catch (err) {
      console.error('Failed to load properties', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const data = await api.uploadImages(files);
      const urls = data.urls;
      setUploadedUrls(prev => [...prev, ...urls]);
      // Add first image as primary if no images set yet
      if (urls.length > 0) {
        setFormData(prev => ({
          ...prev,
          images: prev.images?.[0]?.startsWith('http')
            ? [...urls]
            : [...(prev.images || []).filter((u: string) => u), ...urls],
        }));
      }
    } catch (err: any) {
      alert('Upload failed: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...formData,
        host_name: formData.host?.name,
        host_avatar: formData.host?.avatar,
        host_is_superhost: formData.host?.isSuperhost,
        host_duration: formData.host?.duration,
        lat: formData.coordinates?.lat,
        lng: formData.coordinates?.lng,
        available_date: formData.availableDate,
        year_built: (formData as any).yearBuilt,
      };

      if (editingId) {
        await api.updateProperty(editingId, payload);
      } else {
        await api.createProperty(payload);
      }
      setIsAdding(false);
      setEditingId(null);
      resetForm();
      await loadProperties();
    } catch (err: any) {
      alert('Error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this asset?')) return;
    try {
      await api.deleteProperty(id);
      await loadProperties();
    } catch (err: any) {
      alert('Error: ' + err.message);
    }
  };

  const handleEdit = (prop: Property) => {
    setFormData(prop);
    setEditingId(prop.id);
    setIsAdding(true);
    setUploadedUrls([]);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      location: 'Port Harcourt, NG',
      neighborhood: '',
      price: 0,
      type: 'Apartment',
      beds: 1,
      baths: 1,
      sqft: 500,
      description: '',
      amenities: [],
      images: ['/images/ph-penthouse-living.jpg'],
      host: { name: 'Alpha Portfolio Mgmt', avatar: '', isSuperhost: true, duration: '5 years' },
      coordinates: { lat: 4.8156, lng: 7.0498 },
    });
    setUploadedUrls([]);
  };

  if (!user) {
    return <LoginScreen onLogin={setUser} />;
  }

  return (
    <div className="min-h-screen bg-[#FBFBF9] font-sans">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-32">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-16 gap-8">
          <div>
            <h1 className="text-5xl font-black tracking-tighter uppercase mb-2">Alpha Dashboard</h1>
            <p className="text-gray-400 font-bold uppercase tracking-widest text-xs">Strategic Asset Control — {user.email}</p>
          </div>

          <Button
            onClick={() => {
              setIsAdding(!isAdding);
              setEditingId(null);
              if (!isAdding) resetForm();
            }}
            className="h-16 px-10 bg-orange-500 hover:bg-orange-600 text-white font-black uppercase tracking-widest rounded-2xl transition-all shadow-xl shadow-orange-100 flex items-center gap-3"
          >
            {isAdding ? <XCircle size={20} /> : <Plus size={20} />}
            {isAdding ? 'Cancel Protocol' : 'New Listing'}
          </Button>
        </div>

        {/* Stats Grid */}
        {!isAdding && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
            {[
              { label: 'Total Assets', value: properties.length, icon: <Building2 className="text-blue-500" />, bg: 'bg-blue-50' },
              { label: 'Active Listings', value: properties.filter(p => p.status === 'Active').length, icon: <Users className="text-orange-500" />, bg: 'bg-orange-50' },
              { label: 'Draft Assets', value: properties.filter(p => p.status === 'Draft').length, icon: <TrendingUp className="text-green-500" />, bg: 'bg-green-50' },
            ].map((stat, i) => (
              <div key={i} className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm flex items-center gap-6">
                <div className={`w-16 h-16 ${stat.bg} rounded-2xl flex items-center justify-center shrink-0`}>
                  {stat.icon}
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">{stat.label}</p>
                  <p className="text-3xl font-black tracking-tighter">{stat.value}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        <AnimatePresence mode="wait">
          {isAdding ? (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -30 }}
              className="bg-white rounded-[3rem] p-12 shadow-2xl border border-gray-100 mb-16"
            >
              <h2 className="text-3xl font-black tracking-tighter uppercase mb-12 border-b-4 border-orange-500 inline-block pb-2">
                {editingId ? 'Modify Strategic Asset' : 'Register New Asset'}
              </h2>

              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 pl-2">Asset Title</label>
                    <Input
                      required
                      placeholder="e.g. Royal Port Harcourt Penthouse"
                      value={formData.title}
                      onChange={e => setFormData({ ...formData, title: e.target.value })}
                      className="h-14 rounded-xl border-2 border-gray-100 focus:border-orange-500 focus:ring-0 transition-all font-bold"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 pl-2">Neighborhood</label>
                      <Input
                        required
                        placeholder="e.g. Old GRA"
                        value={formData.neighborhood}
                        onChange={e => setFormData({ ...formData, neighborhood: e.target.value })}
                        className="h-14 rounded-xl border-2 border-gray-100 focus:border-orange-500 focus:ring-0 transition-all font-bold"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 pl-2">Base Price (₦)</label>
                      <Input
                        required
                        type="number"
                        placeholder="Price"
                        value={formData.price}
                        onChange={e => setFormData({ ...formData, price: Number(e.target.value) })}
                        className="h-14 rounded-xl border-2 border-gray-100 focus:border-orange-500 focus:ring-0 transition-all font-bold"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 pl-2">Asset Type</label>
                    <select
                      className="w-full h-14 rounded-xl border-2 border-gray-100 focus:border-orange-500 focus:ring-0 transition-all font-bold px-4 bg-white"
                      value={formData.type}
                      onChange={e => setFormData({ ...formData, type: e.target.value as PropertyType })}
                    >
                      <option value="Apartment">Apartment</option>
                      <option value="Villa">Villa</option>
                      <option value="House">House</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 pl-2">
                      Asset Status
                    </label>
                    <select
                      className="w-full h-14 rounded-xl border-2 border-gray-100 focus:border-orange-500 focus:ring-0 transition-all font-bold px-4 bg-white"
                      value={formData.status || 'Active'}
                      onChange={e => setFormData({ ...formData, status: e.target.value as any })}
                    >
                      <option value="Active">Active</option>
                      <option value="Draft">Draft</option>
                      <option value="Leased">Leased</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 pl-2">
                      Available Date
                    </label>
                    <Input
                      placeholder="e.g. Available Now or 2026-06-01"
                      value={formData.availableDate || ''}
                      onChange={e => setFormData({ ...formData, availableDate: e.target.value })}
                      className="h-14 rounded-xl border-2 border-gray-100 focus:border-orange-500 focus:ring-0 transition-all font-bold"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 pl-2">Description</label>
                    <Textarea
                      required
                      rows={6}
                      placeholder="Elite property description..."
                      value={formData.description}
                      onChange={e => setFormData({ ...formData, description: e.target.value })}
                      className="rounded-xl border-2 border-gray-100 focus:border-orange-500 focus:ring-0 transition-all font-medium"
                    />
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="grid grid-cols-3 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 pl-2">Beds</label>
                      <Input
                        type="number"
                        value={formData.beds}
                        onChange={e => setFormData({ ...formData, beds: Number(e.target.value) })}
                        className="h-14 rounded-xl border-2 border-gray-100 focus:border-orange-500 transition-all font-bold text-center"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 pl-2">Baths</label>
                      <Input
                        type="number"
                        value={formData.baths}
                        onChange={e => setFormData({ ...formData, baths: Number(e.target.value) })}
                        className="h-14 rounded-xl border-2 border-gray-100 focus:border-orange-500 transition-all font-bold text-center"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 pl-2">Sq. Ft.</label>
                      <Input
                        type="number"
                        value={formData.sqft}
                        onChange={e => setFormData({ ...formData, sqft: Number(e.target.value) })}
                        className="h-14 rounded-xl border-2 border-gray-100 focus:border-orange-500 transition-all font-bold text-center"
                      />
                    </div>
                  </div>

                  {/* Image Upload Section */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 pl-2">
                      Property Images
                    </label>

                    {/* Current image URLs */}
                    <div className="space-y-2 mb-2">
                      {(formData.images || []).map((img: string, i: number) => (
                        <div key={i} className="flex items-center gap-2">
                          <Input
                            placeholder={`Image URL #${i + 1}`}
                            value={img}
                            onChange={e => {
                              const newImages = [...(formData.images || [])];
                              newImages[i] = e.target.value;
                              setFormData({ ...formData, images: newImages });
                            }}
                            className="h-12 rounded-xl border-2 border-gray-100 focus:border-orange-500 transition-all text-sm font-bold flex-1"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const newImages = (formData.images || []).filter((_: string, j: number) => j !== i);
                              setFormData({ ...formData, images: newImages.length > 0 ? newImages : [''] });
                            }}
                            className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors shrink-0"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, images: [...(formData.images || []), ''] })}
                        className="text-[10px] font-black uppercase tracking-widest text-orange-500 hover:text-orange-600"
                      >
                        + Add Image URL
                      </button>
                    </div>

                    {/* File upload */}
                    <div className="border-2 border-dashed border-gray-200 rounded-xl p-6 text-center hover:border-orange-400 transition-colors">
                      <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        accept="image/*"
                        className="hidden"
                        onChange={handleFileUpload}
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                        className="flex flex-col items-center gap-2 w-full"
                      >
                        {uploading ? (
                          <Loader2 className="animate-spin text-orange-500" size={24} />
                        ) : (
                          <Upload className="text-gray-400" size={24} />
                        )}
                        <span className="text-xs font-black uppercase tracking-widest text-gray-400">
                          {uploading ? 'Uploading...' : 'Upload Images (max 10MB each)'}
                        </span>
                      </button>
                    </div>

                    {/* Uploaded file previews */}
                    {uploadedUrls.length > 0 && (
                      <div className="flex gap-2 flex-wrap mt-2">
                        {uploadedUrls.map((url, i) => (
                          <div key={i} className="w-16 h-16 rounded-lg overflow-hidden border-2 border-orange-400">
                            <img src={url} alt={`Upload ${i + 1}`} className="w-full h-full object-cover" />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Amenities */}
                  <div className="p-8 bg-gray-50 rounded-3xl border border-gray-100">
                    <h4 className="text-xs font-black uppercase tracking-widest mb-6">Amenity Authorization</h4>
                    <div className="grid grid-cols-1 gap-3">
                      {['Executive Workspace', 'Swimming Pool', 'Private Cinema', 'Smart Home Network', 'Concierge Service', 'Private Elevator', 'Rooftop Lounge', 'Fitness Center', 'Underground Parking'].map(amenity => (
                        <label key={amenity} className="flex items-center gap-3 cursor-pointer group">
                          <input
                            type="checkbox"
                            checked={formData.amenities?.includes(amenity) || false}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setFormData({ ...formData, amenities: [...(formData.amenities || []), amenity] });
                              } else {
                                setFormData({ ...formData, amenities: (formData.amenities || []).filter(a => a !== amenity) });
                              }
                            }}
                            className="w-5 h-5 rounded border-2 border-gray-200 text-orange-500 focus:ring-orange-500"
                          />
                          <span className="text-sm font-bold text-gray-600 group-hover:text-black transition-colors">{amenity}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Coordinates */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 pl-2">Latitude</label>
                      <Input
                        type="number"
                        step="any"
                        value={formData.coordinates?.lat || 4.8156}
                        onChange={e => setFormData({ ...formData, coordinates: { ...formData.coordinates!, lat: Number(e.target.value) } })}
                        className="h-14 rounded-xl border-2 border-gray-100 focus:border-orange-500 transition-all font-bold text-center"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 pl-2">Longitude</label>
                      <Input
                        type="number"
                        step="any"
                        value={formData.coordinates?.lng || 7.0498}
                        onChange={e => setFormData({ ...formData, coordinates: { ...formData.coordinates!, lng: Number(e.target.value) } })}
                        className="h-14 rounded-xl border-2 border-gray-100 focus:border-orange-500 transition-all font-bold text-center"
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full h-20 bg-black text-white font-black uppercase tracking-[0.2em] rounded-2xl hover:bg-gray-900 transition-all shadow-2xl active:scale-95"
                  >
                    {loading ? <Loader2 className="animate-spin" size={24} /> : (editingId ? 'Update Strategic Asset' : 'Authorize Publication')}
                  </Button>
                </div>
              </form>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-6"
            >
              {loading ? (
                <div className="py-20 text-center italic text-gray-400 font-bold uppercase tracking-widest">Synchronizing Alpha Intelligence...</div>
              ) : properties.length === 0 ? (
                <div className="py-20 text-center bg-white rounded-[3rem] border border-dashed border-gray-200">
                  <p className="text-gray-400 font-bold uppercase tracking-widest text-xs">No strategic assets currently deployed.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6">
                  {properties.map(prop => (
                    <div key={prop.id} className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm flex flex-col md:flex-row items-center justify-between gap-8 hover:shadow-xl transition-all group">
                      <div className="flex items-center gap-8 w-full md:w-auto">
                        <div className="w-24 h-24 rounded-2xl overflow-hidden shrink-0 shadow-lg group-hover:scale-105 transition-transform duration-500">
                          <img src={(prop.images?.[0]) || '/images/ph-penthouse-living.jpg'} alt={prop.title} className="w-full h-full object-cover" />
                        </div>
                        <div className="space-y-1">
                          <h4 className="text-xl font-black uppercase tracking-tight">{prop.title}</h4>
                          <p className="text-[10px] font-black uppercase tracking-widest text-orange-500">{prop.neighborhood} — {prop.type}</p>
                          <p className="text-2xl font-black tracking-tighter">{formatCurrency(prop.price)} <span className="text-xs text-gray-400 font-medium">/ year</span></p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 w-full md:w-auto">
                        <Button
                          onClick={() => handleEdit(prop)}
                          variant="outline"
                          className="flex-1 md:flex-none h-14 px-8 border-2 border-gray-100 rounded-xl font-black uppercase tracking-widest hover:bg-gray-50 transition-all flex items-center gap-2"
                        >
                          <Edit3 size={16} />
                          Edit
                        </Button>
                        <Button
                          onClick={() => handleDelete(prop.id)}
                          className="flex-1 md:flex-none h-14 px-8 rounded-xl font-black uppercase tracking-widest transition-all bg-red-50 text-red-600 hover:bg-red-100 border-none flex items-center gap-2"
                        >
                          <Trash2 size={16} />
                          Delete
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer />
    </div>
  );
}
