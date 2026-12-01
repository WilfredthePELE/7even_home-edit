import type {Variants} from 'motion/react';
/** @license Apache-2.0 */
import { useState, useEffect } from 'react';
import { api } from '@/services/api';
import { motion } from 'motion/react';
import { Save, Phone, Mail, MapPin, Clock, Globe, MessageSquare, Percent, FileText, Wrench, Building2, Loader2, CheckCircle2, Image, AtSign, Video } from 'lucide-react';
import { cn } from '@/lib/utils';

const FIELDS = [
  { key: 'phone_primary', label: 'Primary Phone', icon: Phone, type: 'tel', group: 'Contact' },
  { key: 'phone_support', label: 'Support Phone', icon: Phone, type: 'tel', group: 'Contact' },
  { key: 'phone_whatsapp', label: 'WhatsApp', icon: MessageSquare, type: 'tel', group: 'Contact' },
  { key: 'email_support', label: 'Support Email', icon: Mail, type: 'email', group: 'Contact' },
  { key: 'email_bookings', label: 'Bookings Email', icon: Mail, type: 'email', group: 'Contact' },
  { key: 'address', label: 'Office Address', icon: MapPin, type: 'text', group: 'Contact' },
  { key: 'office_hours', label: 'Office Hours', icon: Clock, type: 'text', group: 'Contact' },
  { key: 'maintenance_contact', label: 'Maintenance Hotline', icon: Wrench, type: 'tel', group: 'Contact' },
  { key: 'social_instagram', label: 'Instagram URL', icon: Image, type: 'url', group: 'Social' },
  { key: 'social_twitter', label: 'Twitter / X URL', icon: AtSign, type: 'url', group: 'Social' },
  { key: 'social_facebook', label: 'Facebook URL', icon: Globe, type: 'url', group: 'Social' },
  { key: 'social_tiktok', label: 'TikTok URL', icon: Video, type: 'url', group: 'Social' },
  { key: 'social_linkedin', label: 'LinkedIn URL', icon: AtSign, type: 'url', group: 'Social' },
  { key: 'social_youtube', label: 'YouTube URL', icon: Video, type: 'url', group: 'Social' },
  { key: 'commission_rate', label: 'Commission Rate (%)', icon: Percent, type: 'number', group: 'Business' },
  { key: 'platform_name', label: 'Platform Name', icon: Building2, type: 'text', group: 'Branding' },
  { key: 'tagline', label: 'Tagline', icon: Globe, type: 'text', group: 'Branding' },
  { key: 'welcome_message', label: 'Welcome Message', icon: FileText, type: 'textarea', group: 'Content' },
  { key: 'about_text', label: 'About Text', icon: FileText, type: 'textarea', group: 'Content' },
  { key: 'booking_terms', label: 'Booking Terms & Policies', icon: FileText, type: 'textarea', group: 'Content' },
  { key: 'discover_areas', label: 'Discover PH Areas (comma-separated)', icon: MapPin, type: 'textarea', group: 'Content' },
];

const item: Variants = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] } } };
const container = { hidden: {}, show: { transition: { staggerChildren: 0.04 } } };
const GROUPS = ['Contact', 'Social', 'Business', 'Branding', 'Content'];

export default function AdminSettings() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState('Contact');

  useEffect(() => {
    (async () => {
      try { const d = await api.getAdminSettings(); setSettings(d.settings); }
      catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    try {
      await api.updateAdminSettings(settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e: any) { alert('Save failed: ' + e.message); }
    finally { setSaving(false); }
  };

  const update = (key: string, value: string) => setSettings(p => ({ ...p, [key]: value }));

  if (loading) return <div className="flex items-center justify-center min-h-[60vh]"><Loader2 className="animate-spin text-orange-500" size={36} /></div>;

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Header */}
      <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-orange-500">Configuration</span>
          <h1 className="text-2xl font-black text-[#0c0d12] tracking-tight mt-1">Platform Settings</h1>
          <p className="text-sm text-gray-500 font-medium mt-0.5">Manage contact info, social links, business rules, and content</p>
        </div>
        <button onClick={handleSave} disabled={saving}
          className={cn(
            "h-11 px-5 font-black text-[11px] uppercase tracking-wider rounded-xl transition-all flex items-center gap-2 shadow-lg active:scale-[0.97] cursor-pointer",
            saved ? "bg-emerald-500 text-white" : "bg-[#0c0d12] hover:bg-orange-500 text-white"
          )}>
          {saving ? <><Loader2 className="animate-spin" size={16} /> Saving...</>
            : saved ? <><CheckCircle2 size={16} /> Saved!</>
            : <><Save size={16} /> Save Changes</>}
        </button>
      </motion.div>

      {/* Tabs */}
      <motion.div variants={item} className="flex gap-2 overflow-x-auto pb-1">
        {GROUPS.map(g => (
          <button key={g} onClick={() => setActiveTab(g)}
            className={cn(
              "px-4 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-all whitespace-nowrap",
              activeTab === g ? "bg-[#0c0d12] text-white" : "bg-white text-gray-500 hover:bg-gray-100 border border-gray-100"
            )}>
            {g}
          </button>
        ))}
      </motion.div>

      {/* Settings Form */}
      <motion.div key={activeTab} variants={container} initial="hidden" animate="show" className="space-y-3">
        {FIELDS.filter(f => f.group === activeTab).map(field => (
          <motion.div key={field.key} variants={item}
            className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm hover:shadow-md hover:border-orange-200/50 transition-all">
            <label className="flex items-center gap-2 text-xs font-bold text-gray-600 mb-2">
              <field.icon size={14} className="text-orange-500" />
              {field.label}
            </label>
            {field.type === 'textarea' ? (
              <textarea value={settings[field.key] || ''} onChange={e => update(field.key, e.target.value)}
                rows={3}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all resize-y" />
            ) : (
              <input type={field.type} value={settings[field.key] || ''} onChange={e => update(field.key, e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all" />
            )}
          </motion.div>
        ))}
        {FIELDS.filter(f => f.group === activeTab).length === 0 && (
          <p className="text-sm text-gray-400 text-center py-8 font-medium">No settings in this group</p>
        )}
      </motion.div>
    </motion.div>
  );
}
