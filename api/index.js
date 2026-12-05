import express from 'express';
import {createCatalogHandler} from '../server/catalog.js';
import {requestPolicy,createAuthLimiter} from '../server/http-policy.js';
import adminRoutes from '../server/routes/admin.ts';
import hostRoutes from '../server/routes/host.ts';
import crypto from 'crypto';
import { sbFetch, sign, verify, comparePw, rA, rAd, verifiedSupabaseUser, ownsProperty, rows, secret } from '../server/runtime.js';
import { mountBookings, mountWebhook } from '../server/booking-api.js';
import {
  mountMessengerRoutes,
  resolvePropertyRepresentative,
  isPaidActiveBooking,
  isDealEnded,
  cleanupBookingConversation,
  sweepExpiredStayConversations,
  ensureBookingConversation,
  broadcastToUsers,
} from '../server/messaging.js';

const SB = (process.env.SUPABASE_URL || '').trim().replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '');
const SK = (process.env.SUPABASE_ANON_KEY || '').trim();
const SRK = (process.env.SUPABASE_SERVICE_ROLE_KEY || SK).trim();
const DSK = (process.env.DEEPSEEK_API_KEY || '').trim();

const headers = { 'apikey': SK, 'Authorization': `Bearer ${SRK}`, 'Content-Type': 'application/json', 'Accept': 'application/json' };

// ── DeepSeek AI helper ──
async function deepseek(messages, { json = false, temperature = 0.7 } = {}) {
  if (!DSK) throw new Error('DEEPSEEK_API_KEY not configured');
  const res = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${DSK}` },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages,
      temperature,
      max_tokens: json ? 2000 : 1000,
      ...(json ? { response_format: { type: 'json_object' } } : {}),
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`DeepSeek ${res.status}: ${text.slice(0, 200)}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}

// Fetch platform settings as a map
async function getSettingsMap() {
  try {
    const r = await sbFetch('platform_settings?select=key,value');
    const rows = await r.json();
    const map = {};
    for (const row of rows) map[row.key] = row.value;
    return map;
  } catch { return {}; }
}

// Fetch approved properties (compact catalog for AI context)
async function getPropertyCatalog() {
  try {
    const r = await sbFetch('properties?status=in.(approved,Active)&select=id,title,neighborhood,location,price,type,beds,baths,sqft,images,host_name&limit=100');
    const rows = await r.json();
    return (rows || []).map(p => ({
      id: p.id, title: p.title, neighborhood: p.neighborhood, location: p.location,
      price: p.price, type: p.type, beds: p.beds, baths: p.baths, sqft: p.sqft,
      image: Array.isArray(p.images) ? p.images[0] : (() => { try { return JSON.parse(p.images || '[]')[0]; } catch { return ''; } })(),
    }));
  } catch { return []; }
}

function base64url(s) { return Buffer.from(s).toString('base64url'); }
function hashPw(pw) { return new Promise((res, rej) => { const salt = crypto.randomBytes(16).toString('hex'); crypto.scrypt(pw, salt, 64, (err, key) => { if (err) rej(err); else res(`${salt}:${key.toString('hex')}`); }); }); }



const app = express();
app.disable('x-powered-by');
if(process.env.TRUST_PROXY_HOPS && /^[1-9]$/.test(process.env.TRUST_PROXY_HOPS))app.set('trust proxy',Number(process.env.TRUST_PROXY_HOPS));
app.use(requestPolicy);
app.use((req,res,next)=>{ const origin=req.headers.origin; const allowed=(process.env.CLIENT_URL || process.env.APP_URL || '').split(',').map(s=>s.trim()).filter(Boolean); if(origin && allowed.includes(origin)){res.header('Access-Control-Allow-Origin',origin);res.header('Vary','Origin');res.header('Access-Control-Allow-Headers','Content-Type,Authorization,Idempotency-Key');res.header('Access-Control-Allow-Methods','GET,POST,PUT,PATCH,DELETE,OPTIONS');} if(req.method==='OPTIONS')return res.sendStatus(204);next(); });
mountWebhook(app);
app.use(express.json({ limit: '2mb' }));
mountBookings(app);
app.use('/api/auth',createAuthLimiter());
app.get('/api/health', (_r, res) => res.json({ status: 'ok' }));

const ALLOWED_ID_TYPES = new Set(['', 'National ID (NIN)', 'International Passport', "Driver's Licence", "Voter's Card", 'Corporate ID']);
const PROFILE_FIELD_LIMITS = {
  full_name: 120,
  phone: 40,
  avatar_url: 2000,
  bio: 1000,
  address: 240,
  city: 100,
  nationality: 100,
  occupation: 120,
  id_type: 60,
  id_number: 80,
  emergency_contact_name: 120,
  emergency_contact_phone: 40,
};

function isSafeAvatarUrl(value) {
  if (!value) return true;
  if (value.startsWith('/api/uploads/') || value.startsWith('/images/') || value.startsWith('/uploads/')) {
    return !value.includes('..') && !/[\s<>"'`]/.test(value);
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeUserProfile(u) {
  if (!u || typeof u !== 'object') return null;
  const { password_hash, google_id, ...rest } = u;
  return {
    ...rest,
    id: u.id,
    email: u.email || '',
    full_name: u.full_name || '',
    phone: u.phone || '',
    avatar_url: u.avatar_url || '',
    bio: u.bio || '',
    address: u.address || '',
    city: u.city || '',
    nationality: u.nationality || '',
    occupation: u.occupation || '',
    id_type: u.id_type || '',
    id_number: u.id_number || '',
    emergency_contact_name: u.emergency_contact_name || '',
    emergency_contact_phone: u.emergency_contact_phone || '',
    role: u.role || 'user',
    has_password: Boolean(password_hash),
  };
}

app.post('/api/auth/register', async (req, res) => {
  try {
    secret();
    const { email, password, full_name } = req.body;
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof password !== 'string' || password.length < 8 || password.length > 128) return res.status(400).json({ error: 'Valid email and password (8–128 characters) required' });
    const normalizedEmail = email.toLowerCase().trim();
    const e = await sbFetch(`users?email=eq.${encodeURIComponent(normalizedEmail)}&select=id&limit=1`);
    const existing = await e.json();
    if (existing.length) return res.status(409).json({ error: 'Email already registered' });
    const id = crypto.randomUUID();
    const pwHash = await hashPw(password);
    const displayName = (typeof full_name === 'string' && full_name.trim()) ? full_name.trim().slice(0, 120) : normalizedEmail.split('@')[0];
    const newUser = {
      id,
      email: normalizedEmail,
      password_hash: pwHash,
      full_name: displayName,
      phone: '',
      avatar_url: '',
      bio: '',
      address: '',
      city: '',
      nationality: '',
      occupation: '',
      id_type: '',
      id_number: '',
      emergency_contact_name: '',
      emergency_contact_phone: '',
      role: 'user',
    };
    await sbFetch('users', { method: 'POST', body: JSON.stringify(newUser) });
    res.status(201).json({ token: sign({ userId: id, email: normalizedEmail, role: 'user' }), user: sanitizeUserProfile(newUser) });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Registration failed' }); }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string' || password.length > 128) return res.status(400).json({ error: 'Email and password required' });
    const r = await sbFetch(`users?email=eq.${encodeURIComponent(email.toLowerCase().trim())}&select=*&limit=1`);
    const users = await r.json();
    if (!users.length) return res.status(401).json({ error: 'Invalid email or password' });
    const user = users[0];
    if (!user.password_hash) return res.status(401).json({ error: 'Use Google Sign-In' });
    if (!(await comparePw(password, user.password_hash))) return res.status(401).json({ error: 'Invalid email or password' });
    res.json({ token: sign({ userId: user.id, email: user.email, role: user.role }), user: sanitizeUserProfile(user) });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Login failed' }); }
});

app.post('/api/auth/change-password',rA,async(req,res)=>{
 try{
  const {currentPassword,newPassword}=req.body;
  if(typeof currentPassword!=='string'||currentPassword.length>128||typeof newPassword!=='string'||newPassword.length<8||newPassword.length>128)return res.status(400).json({error:'Use a password with 8–128 characters'});
  const users=await rows('users?id=eq.'+req.user.userId+'&select=password_hash&limit=1');
  if(!users[0]?.password_hash)return res.status(409).json({error:'This account uses an external sign-in provider. Change its password with that provider.'});
  if(!await comparePw(currentPassword,users[0].password_hash))return res.status(401).json({error:'Current password is incorrect'});
  await sbFetch('users?id=eq.'+req.user.userId,{method:'PATCH',body:JSON.stringify({password_hash:await hashPw(newPassword),updated_at:new Date().toISOString()})});
  res.json({success:true});
 }catch(e){res.status(e.status||500).json({error:'Could not change password. Please retry.'});}
});

app.get('/api/auth/me', rA, async (req, res) => {
 try {
  const r = await sbFetch(`users?id=eq.${encodeURIComponent(req.user.userId)}&select=*&limit=1`);
  const users = await r.json();
  if (!users.length) return res.status(404).json({ error: 'User not found' });
  res.json({ user: sanitizeUserProfile(users[0]) });
 } catch {res.status(503).json({error:'Account lookup unavailable'});}
});

// POST /api/auth/google — create/find user from Google token (called after Supabase OAuth)
app.post('/api/auth/google', async (req, res) => {
  try {
    const identity = await verifiedSupabaseUser(req.body.access_token);
    if (!identity) return res.status(401).json({error:'Verified Supabase session required'});
    const google_id=identity.id, email=identity.email, full_name=identity.user_metadata?.full_name, avatar_url=identity.user_metadata?.avatar_url;
    if (!google_id || !email) return res.status(400).json({ error: 'Google ID and email are required' });
    const em = email.toLowerCase().trim();

    // Find by google_id first
    const g = await sbFetch(`users?google_id=eq.${encodeURIComponent(google_id)}&select=*&limit=1`);
    const gUsers = await g.json();
    let user = gUsers[0];

    if (!user) {
      // Find by email — link Google ID to existing account
      const e = await sbFetch(`users?email=eq.${encodeURIComponent(em)}&select=*&limit=1`);
      const eUsers = await e.json();
      if (eUsers.length) {
        const nextAvatar = eUsers[0].avatar_url || avatar_url || '';
        await sbFetch(`users?id=eq.${eUsers[0].id}`, {
          method: 'PATCH',
          body: JSON.stringify({ google_id, avatar_url: nextAvatar, updated_at: new Date().toISOString() }),
          headers: { 'Prefer': 'return=minimal' }
        });
        user = { ...eUsers[0], google_id, avatar_url: nextAvatar };
      } else {
        // Create new user
        const id = crypto.randomUUID();
        user = { id, email: em, password_hash: null, full_name: full_name || em.split('@')[0], phone: '', google_id, avatar_url: avatar_url || '', bio: '', address: '', city: '', nationality: '', occupation: '', id_type: '', id_number: '', emergency_contact_name: '', emergency_contact_phone: '', role: 'user' };
        await sbFetch('users', {
          method: 'POST',
          body: JSON.stringify(user),
          headers: { 'Prefer': 'return=minimal' }
        });
      }
    }

    const token = sign({ userId: user.id, email: user.email, role: user.role || 'user' });
    res.json({ token, user: sanitizeUserProfile(user) });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Google authentication failed' }); }
});

app.get('/api/properties', createCatalogHandler(rows));

app.get('/api/properties/:id',(req,res,next)=>req.headers.authorization?rA(req,res,next):next(),async(req,res)=>{
 try {const list=await rows('properties?id=eq.'+encodeURIComponent(req.params.id)+'&limit=1');const property=list[0];
 if(!property || (!['approved','Active'].includes(property.status) && !(req.user && (req.user.role==='admin'||property.created_by===req.user.userId))))return res.status(404).json({error:'Property not found'});
 res.json({property});}catch{res.status(503).json({error:'Property service unavailable'});}
});
app.get('/api/admin/properties', rA, rAd, async (_r, res) => {
  try { const r = await sbFetch('properties?order=created_at.desc'); res.json({ properties: await r.json() }); }
  catch (e) { res.status(500).json({ error: 'Failed' }); }
});

// ── Admin Property CRUD ──
// Normalize incoming status to a value allowed by the DB CHECK constraint.
function normStatus(s) {
  const map = { Draft: 'draft', draft: 'draft', Active: 'Active', Leased: 'Leased', approved: 'approved', pending_review: 'pending_review', rejected: 'rejected', suspended: 'suspended', archived: 'archived' };
  return map[s] || 'draft';
}
// The properties table stores images/amenities as TEXT (JSON strings) and
// requires numeric coercion for numeric columns. Prep the payload.
function prepProperty(body) {
  const allowed = ['title','location','neighborhood','price','type','status','beds','baths','sqft','year_built','images','host_name','host_avatar','host_is_superhost','host_duration','amenities','description','available_date','lat','lng'];
  const p = Object.fromEntries(Object.entries(body).filter(([key])=>allowed.includes(key)));
  // Stringify any nested objects/arrays (rules, images, amenities, etc.)
  for (const k of Object.keys(p)) {
    if (p[k] && typeof p[k] === 'object') p[k] = JSON.stringify(p[k]);
  }
  if (p.price !== undefined) p.price = Number(p.price) || 0;
  if (p.beds !== undefined) p.beds = Number(p.beds) || 1;
  if (p.baths !== undefined) p.baths = Number(p.baths) || 1;
  if (p.sqft !== undefined) p.sqft = Number(p.sqft) || 0;
  if (p.year_built !== undefined) p.year_built = p.year_built ? Number(p.year_built) : null;
  if (p.lat !== undefined) p.lat = Number(p.lat) || 4.8156;
  if (p.lng !== undefined) p.lng = Number(p.lng) || 7.0498;
  if (p.status !== undefined) p.status = normStatus(p.status);
  return p;
}

// POST /api/admin/properties — create
app.post('/api/admin/properties', rA, rAd, async (req, res) => {
  try {
    const data = prepProperty(req.body);
    data.id = crypto.randomUUID();
    data.created_at = new Date().toISOString();
    data.updated_at = data.created_at;
    const r = await sbFetch('properties', { method: 'POST', body: JSON.stringify(data), headers: { 'Prefer': 'return=representation' } });
    const rows = await r.json();
    res.status(201).json({ property: rows[0] || data });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/admin/properties/:id — update
app.put('/api/admin/properties/:id', rA, rAd, async (req, res) => {
  try {
    const data = prepProperty(req.body);
    data.updated_at = new Date().toISOString();
    await sbFetch(`properties?id=eq.${encodeURIComponent(req.params.id)}`, { method: 'PATCH', body: JSON.stringify(data), headers: { 'Prefer': 'return=minimal' } });
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /api/admin/properties/:id — remove
app.delete('/api/admin/properties/:id', rA, rAd, async (req, res) => {
  try {
    await sbFetch(`properties?id=eq.${encodeURIComponent(req.params.id)}`, { method: 'DELETE', headers: { 'Prefer': 'return=minimal' } });
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/admin/properties/:id/status — toggle status
app.patch('/api/admin/properties/:id/status', rA, rAd, async (req, res) => {
  try {
    const status = normStatus(req.body.status);
    await sbFetch(`properties?id=eq.${encodeURIComponent(req.params.id)}`, { method: 'PATCH', body: JSON.stringify({ status, updated_at: new Date().toISOString() }), headers: { 'Prefer': 'return=minimal' } });
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Platform Settings ──
app.get('/api/admin/settings', rA, rAd, async (_r, res) => {
  try {
    const r = await sbFetch('platform_settings?select=key,value&order=key.asc');
    const rows = await r.json();
    const settings = {};
    for (const row of rows) settings[row.key] = row.value;
    settings.support_email=settings.support_email||rows.find(row=>row.key==='email_support')?.value||'';
    settings.support_phone=settings.support_phone||rows.find(row=>row.key==='phone_support'||row.key==='phone_primary')?.value||'';
    res.json({ settings });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/admin/settings', rA, rAd, async (req, res) => {
  try {
    const updates = req.body.settings || req.body;
    const entries=Object.entries(updates);
    if(entries.length>100 || entries.some(([key,value])=>!key||key.length>100||typeof value!=='string'||value.length>10000))return res.status(400).json({error:'Invalid settings'});
    if(entries.length)await sbFetch('platform_settings?on_conflict=key',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(entries.map(([key,value])=>({key,value,updated_at:new Date().toISOString()})))});
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Public settings (no auth) ──
app.get('/api/settings', async (_r, res) => {
  try {
    const r = await sbFetch('platform_settings?select=key,value&order=key.asc');
    const rows = await r.json();
    const settings = {};
    for (const row of rows) if(['site_name','support_email','support_phone','whatsapp_number','business_address','currency','maintenance_mode','phone_primary','phone_support','phone_whatsapp','email_support','email_bookings','address','office_hours','maintenance_contact','social_instagram','social_twitter','social_facebook','social_tiktok','social_linkedin','social_youtube','platform_name','tagline','about_text','booking_terms','discover_areas'].includes(row.key)) settings[row.key] = row.value;
    settings.support_email=settings.support_email||rows.find(row=>row.key==='email_support')?.value||'';
    settings.support_phone=settings.support_phone||rows.find(row=>row.key==='phone_support'||row.key==='phone_primary')?.value||'';
    res.json({ settings });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Virtual Tours (360 scenes) ──

// GET /api/tours/:propertyId — public, ordered by sortOrder
app.get('/api/tours/:propertyId',(req,res,next)=>req.headers.authorization?rA(req,res,next):next(),async (req, res) => {
  try {
    const property=await rows('properties?id=eq.'+encodeURIComponent(req.params.propertyId)+'&select=id,title,type,beds,baths,sqft,images,amenities,created_by,status&limit=1');
    if(!property.length || (!['approved','Active'].includes(property[0].status) && (!req.user || (req.user.role!=='admin' && req.user.userId!==property[0].created_by))))return res.status(404).json({error:'Property not found'});
    const prop = property[0];
    const r = await sbFetch(`scenes?property_id=eq.${encodeURIComponent(req.params.propertyId)}&select=id,property_id,room_name,image_url,sort_order,created_at&order=sort_order.asc`);
    let scenes = await r.json();
    const parseArr = (v) => { if (Array.isArray(v)) return v; try { return JSON.parse(v || '[]'); } catch { return []; } };
    const propImages = parseArr(prop.images);
    const propAmenities = parseArr(prop.amenities);
    if (!Array.isArray(scenes) || scenes.length === 0) {
      scenes = [
        { id: `auto-${prop.id}-1`, property_id: prop.id, room_name: 'Living Lounge', image_url: propImages[0] || '/images/ph-penthouse-living.jpg', sort_order: 1 },
        { id: `auto-${prop.id}-2`, property_id: prop.id, room_name: 'Kitchen & Dining', image_url: propImages[1] || '/images/ph-kitchen-dining.jpg', sort_order: 2 },
        { id: `auto-${prop.id}-3`, property_id: prop.id, room_name: 'Master Suite', image_url: propImages[2] || '/images/ph-bedroom-suite.jpg', sort_order: 3 },
        { id: `auto-${prop.id}-4`, property_id: prop.id, room_name: prop.type === 'Villa' || prop.type === 'House' ? 'Pool & Terrace' : 'Spa Bath & Balcony', image_url: propImages[3] || '/images/ph-spa-bathroom.jpg', sort_order: 4 },
      ];
    }
    res.json({
      scenes,
      property: {
        id: prop.id,
        title: prop.title,
        type: prop.type,
        beds: prop.beds,
        baths: prop.baths,
        sqft: prop.sqft,
        images: propImages,
        amenities: propAmenities,
      },
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/tours — create a scene (photo already uploaded directly to storage)
app.post('/api/tours', rA, async (req, res) => {
  try {
    const { propertyId, roomName, imageUrl } = req.body;
    if (!await ownsProperty(req.user,propertyId)) return res.status(403).json({error:'Not your listing'});
    if (typeof imageUrl !== 'string' || !imageUrl.startsWith(SB+'/storage/v1/object/public/')) return res.status(400).json({error:'Upload the image first'});
    if (!propertyId || !roomName || !imageUrl) {
      return res.status(400).json({ error: 'propertyId, roomName and imageUrl are required' });
    }
    const id = crypto.randomUUID();
    // sortOrder = max existing + 1
    const list = await sbFetch(`scenes?property_id=eq.${propertyId}&select=sort_order`);
    const rows = await list.json();
    const sortOrder = rows.reduce((mx, r) => Math.max(mx, r.sort_order || 0), 0) + 1;
    await sbFetch('scenes', {
      method: 'POST',
      body: JSON.stringify({ id, property_id: propertyId, room_name: roomName, image_url: imageUrl, sort_order: sortOrder }),
      headers: { 'Prefer': 'return=minimal' }
    });
    res.status(201).json({ scene: { id, property_id: propertyId, room_name: roomName, image_url: imageUrl, sort_order: sortOrder } });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /api/tours/scene/:sceneId — remove a scene (host retake/remove)
app.delete('/api/tours/scene/:sceneId', rA, async (req, res) => {
  try {
    const scenes=await rows('scenes?id=eq.'+encodeURIComponent(req.params.sceneId)+'&limit=1');
    if(!scenes.length || !await ownsProperty(req.user,scenes[0].property_id)) return res.status(403).json({error:'Not your tour'});
    await sbFetch(`scenes?id=eq.${encodeURIComponent(req.params.sceneId)}`, { method: 'DELETE', headers: { 'Prefer': 'return=minimal' } });
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── AI: Agentic Chat Assistant ──
// 7 is a tool-using agent (Hermes-style): she decides when to call
// search_properties / get_property / get_tour_scenes, the server executes
// them against Supabase, and results feed back for the final answer.

const AGENT_TOOLS = [
  {
    type: 'function',
    function: {
      name: 'search_properties',
      description: 'Search available properties with filters. Call this when a guest asks for properties matching criteria (beds, price, neighborhood, type).',
      parameters: {
        type: 'object',
        properties: {
          neighborhood: { type: 'string', description: 'Port Harcourt area, e.g. Old GRA, Trans Amadi, Woji' },
          minBeds: { type: 'number', description: 'Minimum bedrooms' },
          maxBeds: { type: 'number', description: 'Maximum bedrooms' },
          maxPrice: { type: 'number', description: 'Maximum daily shortlet rate in Naira' },
          type: { type: 'string', description: 'Property type: Apartment, House, Villa, Duplex, Studio' },
          keywords: { type: 'string', description: 'Any extra preference, e.g. pool, balcony, furnished' },
        },
        required: [],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_property',
      description: 'Get full details (amenities, description, images) for a specific property by id.',
      parameters: {
        type: 'object',
        properties: { propertyId: { type: 'string', description: 'The property id (UUID)' } },
        required: ['propertyId'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_tour_scenes',
      description: 'Check whether a property has a 360° virtual tour and list its rooms.',
      parameters: {
        type: 'object',
        properties: { propertyId: { type: 'string', description: 'The property id (UUID)' } },
        required: ['propertyId'],
      },
    },
  },
];

async function agentChat(messages) {
  const settings = await getSettingsMap();
  const system = [
    `You are "7", the 7even Homes personal host assistant in Port Harcourt, Nigeria.`,
    `You are an agent: use the available tools to find properties instead of guessing.`,
    `Always reference properties by their title and include the property id as (id:xxx) so the app can link to them.`,
    ``,
    `CRITICAL: Respond in PLAIN TEXT only. No markdown headers (#), bold (**), italics (*), bullet points (-), or code blocks.`,
    `Write naturally like a helpful human host. Use line breaks to separate sections.`,
    `Example format:`,
    `I found a wonderful shortlet for you in Port Harcourt!`,
    ``,
    `Executive Apartment, Old GRA (id:abc123)`,
     `Location: Old GRA, Port Harcourt`,
    `Type: Apartment`,
    `Rate: ₦145,000 / day`,
    `Bedrooms: 3 | Bathrooms: 2`,
    `Size: 1,400 sq ft`,
    ``,
    `Description: Elegant 3-bedroom apartment with balcony view.`,
    ``,
    `Amenities: WiFi, AC, 24/7 Power, Security, Parking, Furnished, Balcony`,
    ``,
    `Hosted by: Amaka Properties`,
    ``,
    `This is a lovely furnished shortlet. Would you like me to check for a virtual tour?`,
    ``,
    `PLATFORM INFO:`,
    `Welcome: ${settings.welcome_message || ''}`,
    `About: ${settings.about_text || ''}`,
    `Booking terms: ${settings.booking_terms || ''}`,
    `Contact: ${settings.phone_primary || ''} | ${settings.email_support || ''}`,
    `Office hours: ${settings.office_hours || ''}`,
    ``,
    `If the guest is interested in a property, politely ask for their name, email, and phone so our team can reach out.`,
    `If a search returns no results, say so honestly and suggest nearby alternatives or ask for different criteria.`,
    `Never invent properties — only recommend ones returned by your tools.`,
  ].join('\\n');

  const history = [{ role: 'system', content: system }, ...messages];
  const maxRounds = 5;

  for (let round = 0; round < maxRounds; round++) {
    const reply = await deepseekTools(history);
    const toolCalls = reply.tool_calls;
    if (!toolCalls || !toolCalls.length) {
      return reply.content || '';
    }
    // Assistant message with tool_calls must be in history before tool results
    history.push({ role: 'assistant', content: reply.content || '', tool_calls: toolCalls });
    // Execute tool calls and append results
    for (const call of toolCalls) {
      let result;
      try {
        const args = JSON.parse(call.function?.arguments || '{}');
        result = await executeAgentTool(call.function.name, args);
      } catch (err) {
        result = { error: err.message };
      }
      history.push({
        role: 'tool',
        tool_call_id: call.id,
        content: JSON.stringify(result),
      });
    }
  }
  // Ran out of rounds — return last assistant text if any
  const last = [...history].reverse().find(m => m.role === 'assistant');
  return last?.content || 'Let me check that for you — one moment.';
}

async function deepseekTools(messages) {
  const res = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${DSK}` },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages,
      tools: AGENT_TOOLS,
      tool_choice: 'auto',
      temperature: 0.6,
      max_tokens: 1200,
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`DeepSeek ${res.status}: ${text.slice(0, 200)}`);
  }
  const data = await res.json();
  const msg = data.choices?.[0]?.message || {};
  return { content: msg.content || '', tool_calls: msg.tool_calls || [] };
}

async function executeAgentTool(name, args) {
  switch (name) {
    case 'search_properties': {
      const params = [];
      if (args.neighborhood) params.push(`neighborhood=ilike.*${encodeURIComponent(args.neighborhood)}*`);
      if (args.type) params.push(`type=ilike.${encodeURIComponent(args.type)}`);
      if (args.minBeds) params.push(`beds=gte.${args.minBeds}`);
      if (args.maxBeds) params.push(`beds=lte.${args.maxBeds}`);
      if (args.maxPrice) params.push(`price=lte.${args.maxPrice}`);
      const q = ['status=in.(approved,Active)', ...params].join('&');
      const r = await sbFetch(`properties?select=id,title,neighborhood,type,price,beds,baths,sqft,images,amenities&${q}&limit=10`);
      const rows = await r.json();
      return (rows || []).map(p => ({
        id: p.id, title: p.title, neighborhood: p.neighborhood, type: p.type,
        price: p.price, beds: p.beds, baths: p.baths, sqft: p.sqft,
        amenities: Array.isArray(p.amenities) ? p.amenities.slice(0, 6) : [],
        image: Array.isArray(p.images) ? p.images[0] : '',
      }));
    }
    case 'get_property': {
      const r = await sbFetch(`properties?id=eq.${encodeURIComponent(args.propertyId)}&limit=1`);
      const rows = await r.json();
      if (!rows.length) return { error: 'Property not found' };
      const p = rows[0];
      return {
        id: p.id, title: p.title, description: p.description, neighborhood: p.neighborhood,
        location: p.location, type: p.type, price: p.price, beds: p.beds, baths: p.baths,
        sqft: p.sqft, amenities: p.amenities, images: p.images, host_name: p.host_name,
      };
    }
    case 'get_tour_scenes': {
      const r = await sbFetch(`scenes?property_id=eq.${encodeURIComponent(args.propertyId)}&select=room_name,sort_order&order=sort_order.asc`);
      const rows = await r.json();
      return (rows || []).map(s => ({ room: s.room_name }));
    }
    default:
      return { error: `Unknown tool: ${name}` };
  }
}

app.post('/api/ai/chat', async (req, res) => {
  try {
    const { messages } = req.body;
    if (!messages || !Array.isArray(messages) || !messages.length) {
      return res.status(400).json({ error: 'messages array required' });
    }
    if (!DSK) {
      const lastMsg = String(messages[messages.length - 1]?.content || '').toLowerCase();
      const catalog = await getPropertyCatalog();
      const matches = catalog.filter(p => {
        if (lastMsg.includes('old gra') && !p.neighborhood.toLowerCase().includes('old gra')) return false;
        if (lastMsg.includes('woji') && !p.neighborhood.toLowerCase().includes('woji')) return false;
        if (lastMsg.includes('trans amadi') && !p.neighborhood.toLowerCase().includes('trans amadi')) return false;
        if ((lastMsg.includes('under 200') || lastMsg.includes('under ₦200') || lastMsg.includes('budget')) && Number(p.price) > 200000) return false;
        if (lastMsg.includes('villa') && p.type.toLowerCase() !== 'villa') return false;
        if (lastMsg.includes('apartment') && p.type.toLowerCase() !== 'apartment') return false;
        return true;
      }).slice(0, 3);
      const list = matches.length ? matches : catalog.slice(0, 3);
      const lines = list.map(p => `${p.title} (id:${p.id})\nLocation: ${p.neighborhood}, Port Harcourt | Type: ${p.type} | ₦${Number(p.price).toLocaleString()} / day | ${p.beds} beds`);
      return res.json({ reply: `Here are available daily shortlets in Port Harcourt:\n\n${lines.join('\n\n')}` });
    }
    const reply = await agentChat(messages);
    res.json({ reply });
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
});

// ── AI: Support draft response ──
app.post('/api/ai/draft-response', rA, async (req, res) => {
  try {
    const { ticketText } = req.body;
    if (!ticketText) return res.status(400).json({ error: 'ticketText required' });
    const settings = await getSettingsMap();
    if (!DSK) {
      return res.json({
        draft: `Thank you for contacting 7even Homes. We have received your inquiry and our team is reviewing it. For immediate assistance during office hours (${settings.office_hours || 'Mon-Sat, 9:00 - 18:00 WAT'}), reach us at ${settings.email_support || 'hello@7evenhomes.com'}.`,
      });
    }
    const system = [
      `You are the 7even Homes support agent. Draft a helpful, professional reply to a guest's support ticket.`,
      `Reference our policies and contact details where relevant.`,
      `Booking terms: ${settings.booking_terms || ''}`,
      `Contact: ${settings.phone_support || settings.phone_primary || ''} | ${settings.email_support || ''}`,
      `Office hours: ${settings.office_hours || ''}`,
      `Keep it under 150 words, warm and clear.`,
    ].join('\n');
    const draft = await deepseek([
      { role: 'system', content: system },
      { role: 'user', content: `Guest ticket:\n${ticketText}` },
    ], { temperature: 0.4 });
    res.json({ draft });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── AI: Natural-language search → structured filters ──
app.post('/api/ai/search', async (req, res) => {
  try {
    const { query } = req.body;
    if (!query) return res.status(400).json({ error: 'query required' });
    const catalog = await getPropertyCatalog();
    if (!DSK) {
      const q = String(query).toLowerCase();
      const results = catalog.filter(p =>
        p.title.toLowerCase().includes(q) ||
        p.neighborhood.toLowerCase().includes(q) ||
        p.type.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q)
      );
      return res.json({ filters: { keywords: query }, results: (results.length ? results : catalog).slice(0, 12) });
    }
    const system = [
      `You convert guest property search requests into a JSON object.`,
      `Available neighborhoods include: Old GRA, GRA Phase 2, Trans Amadi, Peter Odili, Woji, and similar Port Harcourt areas.`,
      `Respond ONLY with JSON like: {"neighborhood":"","minBeds":0,"maxBeds":0,"maxPrice":0,"type":"","keywords":""}`,
      `Leave fields empty/0 when not specified. "keywords" captures any extra preferences (pool, balcony, etc).`,
    ].join('\n');
    const raw = await deepseek([
      { role: 'system', content: system },
      { role: 'user', content: query },
    ], { json: true, temperature: 0.1 });
    const parsed = JSON.parse(raw.replace(/```json|```/g, '').trim());
    const minBeds = parseInt(parsed.minBeds) || 0;
    const maxBeds = parseInt(parsed.maxBeds) || 0;
    const maxPrice = parseInt(parsed.maxPrice) || 0;
    let results = catalog;
    if (parsed.neighborhood) results = results.filter(p => (p.neighborhood || '').toLowerCase().includes(parsed.neighborhood.toLowerCase()));
    if (minBeds) results = results.filter(p => p.beds >= minBeds);
    if (maxBeds) results = results.filter(p => p.beds <= maxBeds);
    if (maxPrice) results = results.filter(p => p.price <= maxPrice);
    if (parsed.type) results = results.filter(p => (p.type || '').toLowerCase() === parsed.type.toLowerCase());
    res.json({ filters: parsed, results: results.slice(0, 12) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── AI: Recommendations (personalization) ──
app.post('/api/ai/recommend', async (req, res) => {
  try {
    const { propertyId, interest } = req.body;
    const catalog = await getPropertyCatalog();
    let pool = catalog;
    if (propertyId) {
      const current = catalog.find(p => p.id === propertyId);
      if (current) {
        // Same neighborhood or type first, then fill with others
        const same = catalog.filter(p => p.id !== propertyId && ((p.neighborhood === current.neighborhood) || (p.type === current.type)));
        const rest = catalog.filter(p => p.id !== propertyId && !same.includes(p));
        pool = [...same, ...rest];
      }
    }
    if (interest) {
      const system = [
        `Rank these properties by relevance to the guest's interest. Respond ONLY with a JSON array of up to 6 property ids in order: ["id1","id2"]`,
        JSON.stringify(pool.map(p => ({ id: p.id, title: p.title, type: p.type, neighborhood: p.neighborhood, beds: p.beds, price: p.price, sqft: p.sqft }))),
      ].join('\n');
      try {
        const raw = await deepseek([{ role: 'user', content: `${system}\n\nGuest interest: ${interest}` }], { json: true, temperature: 0.2 });
        const ids = JSON.parse(raw.replace(/```json|```/g, '').trim());
        if (Array.isArray(ids)) {
          const ordered = ids.map(id => pool.find(p => p.id === id)).filter(Boolean);
          if (ordered.length) pool = [...ordered, ...pool.filter(p => !ids.includes(p.id))];
        }
      } catch { /* fall back to heuristic order */ }
    }
    res.json({ recommendations: pool.filter(p => p.id !== propertyId).slice(0, 6) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Leads (public capture) ──
app.post('/api/leads', async (req, res) => {
  try {
    const { name, email, phone, message, propertyId, source } = req.body;
    if (!email && !phone) return res.status(400).json({ error: 'email or phone required' });
    const id = crypto.randomUUID();
    await sbFetch('leads', {
      method: 'POST',
      body: JSON.stringify({
        id,
        name: name || '',
        email: email || '',
        phone: phone || '',
        message: message || '',
        source: source || 'chat',
        property_ids: propertyId ? [propertyId] : [],
        status: 'new',
      }),
      headers: { 'Prefer': 'return=minimal' }
    });
    res.status(201).json({ success: true, id });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Admin: list leads ──
app.get('/api/admin/leads', rA, rAd, async (_r, res) => {
  try {
    const r = await sbFetch('leads?select=*&order=created_at.desc&limit=200');
    res.json({ leads: await r.json() });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── User profile & credentials (self) ──
app.get('/api/users/me', rA, async (req, res) => {
  try {
    const r = await sbFetch(`users?id=eq.${encodeURIComponent(req.user.userId)}&select=*&limit=1`);
    const users = await r.json();
    if (!users.length) return res.status(404).json({ error: 'User not found' });
    res.json({ user: sanitizeUserProfile(users[0]) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/users/me', rA, async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ error: 'Invalid profile payload' });
    }
    const updates = { updated_at: new Date().toISOString() };
    for (const [field, maxLen] of Object.entries(PROFILE_FIELD_LIMITS)) {
      if (req.body[field] === undefined) continue;
      if (typeof req.body[field] !== 'string') {
        return res.status(400).json({ error: `Invalid value for ${field}` });
      }
      const trimmed = req.body[field].trim();
      if (trimmed.length > maxLen) {
        return res.status(400).json({ error: `${field} must be ${maxLen} characters or fewer` });
      }
      if (field === 'avatar_url' && !isSafeAvatarUrl(trimmed)) {
        return res.status(400).json({ error: 'Profile photo URL must use http(s) or a valid uploaded image path' });
      }
      if (field === 'id_type' && !ALLOWED_ID_TYPES.has(trimmed)) {
        return res.status(400).json({ error: 'Please select a valid identification type' });
      }
      updates[field] = trimmed;
    }

    await sbFetch(`users?id=eq.${encodeURIComponent(req.user.userId)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
      headers: { 'Prefer': 'return=minimal' }
    });
    const r = await sbFetch(`users?id=eq.${encodeURIComponent(req.user.userId)}&select=*&limit=1`);
    const users = await r.json();
    res.json({ user: users.length ? sanitizeUserProfile(users[0]) : sanitizeUserProfile({ id: req.user.userId, email: req.user.email, role: req.user.role, ...updates }) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── In-App Guest <-> Apartment Representative Messenger ──
mountMessengerRoutes(app);

app.get('/api/messages', rA, async (req, res) => {
  try {
    await sweepExpiredStayConversations();
    const uid = encodeURIComponent(req.user.userId);
    const list = (await rows(`conversations?or=(guest_id.eq.${uid},host_id.eq.${uid})&order=last_message_at.desc`)) || [];
    const active = [];
    for (const c of list) {
      if (!c.booking_id) continue;
      const bRows = await rows(`bookings?id=eq.${encodeURIComponent(c.booking_id)}&select=id,status,payment_status,check_out_date&limit=1`).catch(() => []);
      const b = bRows?.[0];
      if (isPaidActiveBooking(b) && !isDealEnded(b)) active.push(c);
    }
    res.json({ conversations: active });
  } catch (err) {
    res.status(err.status || 500).json({ error: 'Unable to load conversations' });
  }
});

app.get('/api/messages/property/:propertyId', rA, async (req, res) => {
  try {
    await sweepExpiredStayConversations();
    const propList = await rows(`properties?id=eq.${encodeURIComponent(req.params.propertyId)}&select=id,title,neighborhood,host_name,created_by,status&limit=1`);
    const property = propList?.[0];
    if (!property || (!['approved', 'Active'].includes(property.status) && req.user.role !== 'admin' && property.created_by !== req.user.userId)) {
      return res.status(404).json({ error: 'Property not found' });
    }
    const owner = await resolvePropertyRepresentative(property);
    const isOwner = Boolean(owner && owner.id === req.user.userId);

    if (isOwner) {
      return res.json({
        conversation: null,
        messages: [],
        host: { id: owner?.id || null, name: property.host_name || owner?.full_name || 'Apartment Representative' },
        isOwner: true,
      });
    }

    const paidBookings =
      (await rows(
        `bookings?user_id=eq.${encodeURIComponent(req.user.userId)}&property_id=eq.${encodeURIComponent(property.id)}&payment_status=eq.paid&status=in.(confirmed,active)&order=created_at.desc&limit=1`
      ).catch(() => [])) || [];
    const activeBooking = paidBookings.find((b) => isPaidActiveBooking(b) && !isDealEnded(b)) || null;
    if (!activeBooking) {
      return res.status(403).json({
        error: 'Messaging unlocks only after payment is confirmed for your stay.',
      });
    }

    const conversation = await ensureBookingConversation(activeBooking, property);
    let messages = [];
    if (conversation) {
      messages = (await rows(`messages?conversation_id=eq.${encodeURIComponent(conversation.id)}&order=created_at.asc`)) || [];
      sbFetch(`messages?conversation_id=eq.${encodeURIComponent(conversation.id)}&sender_id=neq.${encodeURIComponent(req.user.userId)}&read=eq.false`, {
        method: 'PATCH',
        body: JSON.stringify({ read: true }),
        headers: { Prefer: 'return=minimal' },
      }).catch(() => {});
    }

    res.json({
      conversation,
      messages,
      host: {
        id: owner?.id || null,
        name: property.host_name || owner?.full_name || 'Apartment Representative',
      },
      isOwner: false,
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: 'Unable to load messages right now' });
  }
});

app.post('/api/messages/property/:propertyId', rA, async (req, res) => {
  try {
    const rawContent = req.body?.content;
    const content = typeof rawContent === 'string' ? rawContent.trim() : '';
    if (!content || content.length > 2000) {
      return res.status(400).json({ error: 'Message must be between 1 and 2000 characters' });
    }

    const propList = await rows(`properties?id=eq.${encodeURIComponent(req.params.propertyId)}&select=id,title,neighborhood,host_name,created_by,status&limit=1`);
    const property = propList?.[0];
    if (!property || (!['approved', 'Active'].includes(property.status) && req.user.role !== 'admin' && property.created_by !== req.user.userId)) {
      return res.status(404).json({ error: 'Property not found' });
    }

    const owner = await resolvePropertyRepresentative(property);
    if (!owner) {
      return res.status(503).json({ error: 'Representative messaging is unavailable right now' });
    }
    if (owner.id === req.user.userId) {
      return res.status(400).json({ error: 'You are the representative for this residence.' });
    }

    const paidBookings =
      (await rows(
        `bookings?user_id=eq.${encodeURIComponent(req.user.userId)}&property_id=eq.${encodeURIComponent(property.id)}&payment_status=eq.paid&status=in.(confirmed,active)&order=created_at.desc&limit=1`
      ).catch(() => [])) || [];
    const activeBooking = paidBookings.find((b) => isPaidActiveBooking(b) && !isDealEnded(b)) || null;
    if (!activeBooking) {
      return res.status(403).json({
        error: 'Messaging unlocks only after payment is confirmed for your stay.',
      });
    }

    const conversation = await ensureBookingConversation(activeBooking, property);
    if (!conversation) {
      return res.status(503).json({ error: 'Representative messaging is unavailable right now' });
    }

    const now = new Date().toISOString();
    const msgId = crypto.randomUUID();
    const msgPayload = {
      id: msgId,
      conversation_id: conversation.id,
      sender_id: req.user.userId,
      content,
      read: false,
      created_at: now,
    };
    const msgInserted = await rows('messages', {
      method: 'POST',
      body: JSON.stringify(msgPayload),
      headers: { Prefer: 'return=representation' },
    });
    const message = msgInserted?.[0] || msgPayload;

    await sbFetch(`conversations?id=eq.${encodeURIComponent(conversation.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ last_message_at: now }),
      headers: { Prefer: 'return=minimal' },
    }).catch(() => {});

    await sbFetch('notifications', {
      method: 'POST',
      body: JSON.stringify({
        id: crypto.randomUUID(),
        user_id: owner.id,
        type: 'message',
        title: `New message about ${property.title}`,
        body: content.slice(0, 100),
        reference_type: 'conversation',
        reference_id: conversation.id,
        read: false,
      }),
      headers: { Prefer: 'return=minimal' },
    }).catch(() => {});

    broadcastToUsers([conversation.guest_id, conversation.host_id], {
      type: 'message:created',
      conversationId: conversation.id,
      bookingId: activeBooking.id,
      message,
    });

    res.status(201).json({ conversation, message });
  } catch (err) {
    res.status(err.status || 500).json({ error: 'Could not send message. Please retry.' });
  }
});

app.get('/api/messages/:conversationId', rA, async (req, res) => {
  try {
    const convRows = await rows(`conversations?id=eq.${encodeURIComponent(req.params.conversationId)}&limit=1`);
    const conv = convRows?.[0];
    if (!conv || ![conv.guest_id, conv.host_id].includes(req.user.userId)) {
      return res.status(403).json({ error: 'Not your conversation' });
    }
    if (!conv.booking_id) {
      return res.status(403).json({ error: 'Messaging unlocks only after payment is confirmed.' });
    }
    const bRows = await rows(`bookings?id=eq.${encodeURIComponent(conv.booking_id)}&select=*&limit=1`);
    const booking = bRows?.[0];
    if (!booking || isDealEnded(booking)) {
      if (booking) await cleanupBookingConversation(booking.id);
      return res.status(410).json({ cleared: true, error: 'This stay has ended and its chat history has been cleared.' });
    }
    if (!isPaidActiveBooking(booking)) {
      return res.status(403).json({ error: 'Messaging unlocks only after payment is confirmed.' });
    }
    const messages = (await rows(`messages?conversation_id=eq.${encodeURIComponent(conv.id)}&order=created_at.asc`)) || [];
    res.json({ conversation: conv, messages });
  } catch (err) {
    res.status(err.status || 500).json({ error: 'Unable to load conversation' });
  }
});

// ── Host profile (self) ──
app.get('/api/host/profile', rA, async (req, res) => {
  try {
    const [ur, pr] = await Promise.all([
      sbFetch(`users?id=eq.${req.user.userId}&select=id,email,full_name,phone,avatar_url,role&limit=1`),
      sbFetch(`host_profiles?user_id=eq.${req.user.userId}&select=*&limit=1`),
    ]);
    const users = await ur.json();
    const profiles = await pr.json();
    res.json({ user: users[0] || null, profile: profiles[0] || null });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/host/profile', rA, async (req, res) => {
  try {
    const { full_name, phone, avatar_url, bio } = req.body;
    const userUpdates = { updated_at: new Date().toISOString() };
    if (full_name !== undefined) userUpdates.full_name = String(full_name);
    if (phone !== undefined) userUpdates.phone = String(phone);
    if (avatar_url !== undefined) userUpdates.avatar_url = String(avatar_url);
    await sbFetch(`users?id=eq.${req.user.userId}`, {
      method: 'PATCH', body: JSON.stringify(userUpdates), headers: { 'Prefer': 'return=minimal' }
    });
    if (bio !== undefined) {
      const pr = await sbFetch(`host_profiles?user_id=eq.${req.user.userId}&select=id&limit=1`);
      const existing = await pr.json();
      if (existing.length) {
        await sbFetch(`host_profiles?user_id=eq.${req.user.userId}`, {
          method: 'PATCH', body: JSON.stringify({ bio, updated_at: new Date().toISOString() }), headers: { 'Prefer': 'return=minimal' }
        });
      } else {
        await sbFetch('host_profiles', {
          method: 'POST',
          body: JSON.stringify({ id: crypto.randomUUID(), user_id: req.user.userId, bio, response_rate: 100, response_time: 'Within a few hours', id_verified: false, phone_verified: false }),
          headers: { 'Prefer': 'return=minimal' }
        });
      }
    }
    const ur = await sbFetch(`users?id=eq.${req.user.userId}&select=id,email,full_name,phone,avatar_url,role&limit=1`);
    const users = await ur.json();
    res.json({ user: users[0] || userUpdates });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Host Properties (self-scoped CRUD) ──
// Hosts manage only their own listings. New listings start as `draft` (never public).
function rH(req, res, n) {
  if (req.user?.role !== 'host' && req.user?.role !== 'admin') return res.status(403).json({ error: 'Host only' });
  n();
}

app.get('/api/host/properties', rA, rH, async (req, res) => {
  try {
    const limit = req.query.limit === undefined ? '' : '&limit=' + Math.min(100, Math.max(1, Number(req.query.limit) || 3));
    const r = await sbFetch(`properties?created_by=eq.${req.user.userId}&order=created_at.desc${limit}`);
    if (!r.ok) return res.status(503).json({error:'Your properties could not load.'});
    res.json({ properties: await r.json() });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/host/properties/:id', rA, rH, async (req, res) => {
  try {
    const cur = await sbFetch(`properties?id=eq.${encodeURIComponent(req.params.id)}&select=created_by&limit=1`).then(r => r.json());
    if (!cur.length || cur[0].created_by !== req.user.userId) return res.status(403).json({ error: 'Not your listing' });
    await sbFetch(`properties?id=eq.${encodeURIComponent(req.params.id)}`, { method: 'DELETE', headers: { 'Prefer': 'return=minimal' } });
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Submit a draft listing to the admin review queue
// Hosts are already authenticated (rA + rH). We trust the caller and simply flip
// the status — no extra ownership SELECT (which was racy under RLS / cold starts).
app.post('/api/host/properties/:id/submit', rA, rH, async (req, res) => {
  try {
    if (!await ownsProperty(req.user,req.params.id)) return res.status(403).json({error:'Not your listing'});
    await sbFetch(`properties?id=eq.${encodeURIComponent(req.params.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'pending_review', updated_at: new Date().toISOString() }),
      headers: { 'Prefer': 'return=minimal' }
    });
    res.json({ success: true, message: 'Submitted for review' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Admin Review Queue (moderation of pending listings) ──
app.get('/api/admin/reviews', rA, rAd, async (_r, res) => {
  try {
    const r = await sbFetch('properties?status=eq.pending_review&order=created_at.asc');
    res.json({ reviews: await r.json() });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/admin/reviews-stats', rA, rAd, async (_r, res) => {
  try {
    const count = async (statusQ) => {
      const r = await sbFetch(`properties?${statusQ}&select=id&limit=1000`);
      const rows = await r.json();
      return Array.isArray(rows) ? rows.length : 0;
    };
    const [pending, approved, rejected, suspended] = await Promise.all([
      count('status=eq.pending_review'),
      count('status=in.(approved,Active)'),
      count('status=eq.rejected'),
      count('status=eq.suspended'),
    ]);
    res.json({ pending, approved, rejected, suspended });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/admin/reviews/:id', rA, rAd, async (req, res) => {
  try {
    const r = await sbFetch(`properties?id=eq.${encodeURIComponent(req.params.id)}&limit=1`);
    const rows = await r.json();
    if (!rows.length) return res.status(404).json({ error: 'Not found' });
    res.json({ review: rows[0] });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

function setReviewStatus(id, status, extra = {}) {
  // NOTE: A DB trigger resets status to pending_review whenever certain review_* columns
  // are touched on UPDATE, so we only send `status` + `updated_at` here (matching the
  // proven /admin/properties/:id/status path). Use 'Active' for go-live (public filter
  // is status=in.(approved,Active)).
  return sbFetch(`properties?id=eq.${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status, updated_at: new Date().toISOString() }),
    headers: { 'Prefer': 'return=minimal' }
  });
}

app.put('/api/admin/reviews/:id/approve', rA, rAd, async (req, res) => {
  try { await setReviewStatus(req.params.id, 'Active'); res.json({ success: true }); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/admin/reviews/:id/reject', rA, rAd, async (req, res) => {
  try { await setReviewStatus(req.params.id, 'rejected'); res.json({ success: true }); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/admin/reviews/:id/request-edits', rA, rAd, async (req, res) => {
  try { await setReviewStatus(req.params.id, 'draft'); res.json({ success: true }); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/admin/reviews/:id/suspend', rA, rAd, async (req, res) => {
  try { await setReviewStatus(req.params.id, 'suspended'); res.json({ success: true }); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/upload-video — upload video to Supabase Storage
app.post('/api/upload-video', rA, express.raw({ type: ['video/webm', 'video/mp4', 'video/quicktime'], limit: '4mb' }), async (req, res) => {
  try {
    const file = req.body;
    if (!Buffer.isBuffer(file) || !file.length) return res.status(415).json({error:'Supported media body required'});
    const contentType = req.headers['content-type'] || 'video/webm';
    const ext = contentType.split('/')[1]?.replace('quicktime', 'mov') || 'webm';
    const filename = `tour-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;

    const uploadRes = await fetch(`${SB}/storage/v1/object/property-tours/${filename}`, {
      method: 'POST',
      headers: {
        'apikey': SK,
        'Authorization': `Bearer ${SRK}`,
        'Content-Type': contentType,
        'x-upsert': 'true',
      },
      body: file,
    });

    if (!uploadRes.ok) {
      const errText = await uploadRes.text();
      return res.status(uploadRes.status).json({ error: `Storage upload failed: ${errText.slice(0, 200)}` });
    }

    const publicUrl = `${SB}/storage/v1/object/public/property-tours/${filename}`;
    res.json({ url: publicUrl, filename });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const localImageUploads = new Map();
const MAX_LOCAL_IMAGE_UPLOADS = 60;

// GET /api/uploads/:filename — serve locally stored preview image uploads
app.get('/api/uploads/:filename', (req, res) => {
  const filename = String(req.params.filename || '');
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
    return res.status(400).json({ error: 'Invalid upload filename' });
  }
  const entry = localImageUploads.get(filename);
  if (!entry) {
    return res.status(404).json({ error: 'Uploaded image not found' });
  }
  res.setHeader('Content-Type', entry.contentType);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(entry.buffer);
});

// POST /api/upload — upload images to Supabase Storage or bounded preview store
app.post('/api/upload', rA, express.raw({ type: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'], limit: '4mb' }), async (req, res) => {
  try {
    const file = req.body;
    if(!Buffer.isBuffer(file)||!file.length)return res.status(415).json({error:'Supported image data required'});
    const contentType = String(req.headers['content-type'] || 'image/jpeg').split(';')[0].trim().toLowerCase();
    const signatures={ 'image/jpeg':file[0]===255&&file[1]===216&&file[2]===255,'image/png':file.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),'image/gif':/^GIF8[79]a$/.test(file.subarray(0,6).toString()),'image/webp':file.subarray(0,4).toString()==='RIFF'&&file.subarray(8,12).toString()==='WEBP'};
    if(!signatures[contentType])return res.status(415).json({error:'File contents do not match a supported image type'});
    const ext = contentType.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
    const filename = `img-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;

    if (!SB || !SRK) {
      if (localImageUploads.size >= MAX_LOCAL_IMAGE_UPLOADS) {
        const oldestKey = localImageUploads.keys().next().value;
        if (oldestKey) localImageUploads.delete(oldestKey);
      }
      localImageUploads.set(filename, { buffer: Buffer.from(file), contentType });
      const localUrl = `/api/uploads/${filename}`;
      return res.json({ urls: [localUrl], url: localUrl, filename });
    }

    const uploadRes = await fetch(`${SB}/storage/v1/object/property-images/${filename}`, {
      method: 'POST',
      headers: {
        'apikey': SK,
        'Authorization': `Bearer ${SRK}`,
        'Content-Type': contentType,
        'x-upsert': 'true',
      },
      body: file,
    });

    if (!uploadRes.ok) {
      const errText = await uploadRes.text();
      return res.status(uploadRes.status).json({ error: `Storage upload failed: ${errText.slice(0, 200)}` });
    }

    const publicUrl = `${SB}/storage/v1/object/public/property-images/${filename}`;
    res.json({ urls: [publicUrl], url: publicUrl, filename });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/upload-multipart — upload multiple images (multipart/form-data)
app.post('/api/upload-multipart',rA,(_req,res)=>res.status(415).json({error:'Use /api/upload with an image body'}));

app.use('/api/admin',adminRoutes);
app.use('/api/host',hostRoutes);
app.use('/api',(_req,res)=>res.status(404).json({error:'API route not found'}));
app.use((err,req,res,next)=>{ if(res.headersSent)return next(err);res.status(err.status || 500).json({error:err.status && err.status<500 ? err.message : 'Service unavailable. Please retry.'}); });
export default app;
