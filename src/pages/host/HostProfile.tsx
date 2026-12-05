/**
 * Host Profile — edit profile and host information
 */
import { useState, useEffect, useRef, FormEvent } from 'react';
import { Save, Loader2, UserCircle, Mail, Phone, Shield, Star, Camera, Upload } from 'lucide-react';
import { api } from '@/services/api';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function HostProfile() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [saved, setSaved] = useState(false);
  const [error,setError]=useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    full_name: '', phone: '', avatar_url: '', bio: '',
  });

  useEffect(() => {
    api.getHostProfile().then(data => {
      setUser(data.user);
      setProfile(data.profile);
      setForm({
        full_name: data.user?.full_name || '',
        phone: data.user?.phone || '',
        avatar_url: data.user?.avatar_url || '',
        bio: data.profile?.bio || '',
      });
    }).catch(e=>setError(e.message)).finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);setError('');
    try {
      const { user: updated } = await api.updateHostProfile(form);
      const stored = api.getStoredUser();
      if (stored) {
        localStorage.setItem('7even_user', JSON.stringify({
          ...stored,
          ...(updated || {}),
          full_name: form.full_name,
          phone: form.phone,
          avatar_url: form.avatar_url,
        }));
        window.dispatchEvent(new Event('7even-auth'));
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err instanceof Error?err.message:'Save failed');
    } finally {
      setSaving(false);
    }
  };

  // Upload display photo to Supabase or local upload store
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setError('');
    try {
      const {urls}=await api.uploadImages([file]);
      const url=urls[0];
      setForm(prev => ({ ...prev, avatar_url: url }));
      const { user: updated } = await api.updateHostProfile({ avatar_url: url });
      const stored = api.getStoredUser();
      if (stored) {
        localStorage.setItem('7even_user', JSON.stringify({ ...stored, ...(updated || {}), avatar_url: url }));
        window.dispatchEvent(new Event('7even-auth'));
      }
    } catch (err: any) {
      setError(err?.message ? `Photo upload failed: ${err.message}` : 'Photo upload failed.');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="animate-spin text-rose-900" size={32} />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-heading font-bold text-slate-900">Profile</h2>
        <p className="text-sm text-slate-500 mt-1">Manage your personal and host information</p>
      </div>

      {/* Profile Card */}
      <div className="bg-white rounded-2xl border border-gray-100 p-8">
        <div className="flex flex-col sm:flex-row items-center gap-6 mb-8">
          {form.avatar_url ? (
            <div className="relative">
              <img src={form.avatar_url} alt="avatar"
                className="w-20 h-20 rounded-2xl object-cover border-2 border-rose-200 shadow-lg shadow-rose-100" />
              <button
                onClick={() => photoInputRef.current?.click()}
                className="absolute -bottom-1 -right-1 w-7 h-7 bg-rose-900 rounded-full flex items-center justify-center text-white shadow-lg"
              >
                <Camera size={14} />
              </button>
            </div>
          ) : (
            <div className="relative">
              <div className="w-20 h-20 bg-gradient-to-br from-rose-300 to-rose-900 rounded-2xl flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-rose-200">
                {(form.full_name || user?.email || 'H').charAt(0).toUpperCase()}
              </div>
              <button
                onClick={() => photoInputRef.current?.click()}
                className="absolute -bottom-1 -right-1 w-7 h-7 bg-rose-900 rounded-full flex items-center justify-center text-white shadow-lg"
              >
                <Camera size={14} />
              </button>
            </div>
          )}
          <div className="text-center sm:text-left">
            <h3 className="text-lg font-bold text-slate-900">{form.full_name || user?.email}</h3>
            <p className="text-sm text-gray-500">{user?.email}</p>
            <div className="flex items-center gap-2 mt-2 justify-center sm:justify-start">
              <span className="text-xs font-bold bg-rose-50 text-rose-900 px-2 py-1 rounded-full border border-rose-200">
                HOST
              </span>
              {profile?.id_verified === 1 && (
                <span className="text-xs font-bold bg-emerald-50 text-emerald-600 px-2 py-1 rounded-full border border-emerald-200 flex items-center gap-1">
                  <Shield size={12} /> Verified
                </span>
              )}
              <span className="text-xs text-gray-400 flex items-center gap-1">
                <Star size={12} className="text-amber-400" fill="#fbbf24" />
                {profile?.response_rate || 100}% response
              </span>
            </div>
          </div>
        </div>

        {/* Hidden file input */}
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          onChange={handlePhotoUpload}
          className="hidden"
        />

        {/* Photo upload button */}
        <button
          onClick={() => photoInputRef.current?.click()}
          disabled={uploadingPhoto}
          className="w-full h-12 mb-6 rounded-xl border-2 border-dashed border-gray-200 hover:border-rose-700 flex items-center justify-center gap-2 text-sm font-bold text-gray-500 hover:text-rose-900 transition-colors disabled:opacity-50"
        >
          {uploadingPhoto ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Upload size={16} />
          )}
          {uploadingPhoto ? 'Uploading...' : 'Upload Display Photo'}
        </button>

        {error&&<p role="alert" className="text-red-700">{error}</p>}
      <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Full Name</label>
            <Input value={form.full_name} onChange={e => setForm(p => ({ ...p, full_name: e.target.value }))}
              className="h-11 rounded-xl border-gray-200 mt-1" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500"><Phone size={12} className="inline" /> Phone</label>
            <Input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
              placeholder="+234..." className="h-11 rounded-xl border-gray-200 mt-1" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Bio</label>
            <textarea value={form.bio} onChange={e => setForm(p => ({ ...p, bio: e.target.value }))}
              placeholder="Tell guests about yourself..."
              rows={4} className="w-full rounded-xl border border-gray-200 p-3 text-sm focus:ring-2 focus:ring-rose-900 mt-1 resize-none" />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <Button type="submit" disabled={saving}
              className="bg-gradient-to-r from-[#7B1E32] to-[#9B2C44] hover:from-[#9B2C44] hover:to-[#7B1E32] text-white rounded-xl font-semibold shadow-lg shadow-rose-900/20">
              {saving ? <Loader2 className="animate-spin mr-2" size={18} /> : <Save size={18} className="mr-2" />}
              Save Profile
            </Button>
            {saved && (
              <span className="text-sm text-emerald-600 font-medium">Profile saved!</span>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
