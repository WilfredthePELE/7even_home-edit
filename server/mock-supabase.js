import crypto from 'node:crypto';
import { dateOnly, addMonths, addDays, quote, dailyQuote, overlaps } from './booking-domain.js';

const NOW = Date.now();
const iso = (offsetMs = 0) => new Date(NOW + offsetMs).toISOString();

const SEED_PROPERTIES = [
  {
    id: '1',
    title: 'The Platinum Penthouse',
    location: 'Port Harcourt, NG',
    neighborhood: 'Old GRA',
    price: 280000,
    type: 'Apartment',
    status: 'Active',
    beds: 3,
    baths: 3.5,
    sqft: 3200,
    year_built: 2023,
    rating: 5.0,
    reviews: 4,
    images: JSON.stringify([
      '/images/ph-penthouse-living.jpg',
      '/images/ph-kitchen-dining.jpg',
      '/images/ph-bedroom-suite.jpg',
      '/images/ph-spa-bathroom.jpg',
      '/images/ph-courtyard-terrace.jpg',
    ]),
    host_name: 'Elena Vance',
    host_avatar: '',
    host_is_superhost: true,
    host_duration: '4 years',
    amenities: JSON.stringify(['Private Elevator', 'Wifi', 'AC', '24/7 Guest Support', 'Security', 'Parking']),
    description: 'A bespoke architectural penthouse shortlet within the heart of Old GRA. Enjoy sunlit living spaces, hotel-grade bedding, and sweeping views of the Port Harcourt skyline.',
    available_date: 'Available Now',
    lat: 4.8156,
    lng: 7.0123,
    created_by: 'host-demo-1',
    created_at: iso(-1000 * 60 * 60 * 24 * 1),
    updated_at: iso(-1000 * 60 * 60 * 24 * 1),
  },
  {
    id: '2',
    title: 'Riviera Lagoon Manor',
    location: 'Port Harcourt, NG',
    neighborhood: 'Peter Odili',
    price: 450000,
    type: 'Villa',
    status: 'Active',
    beds: 6,
    baths: 8,
    sqft: 8500,
    year_built: 2021,
    rating: 5.0,
    reviews: 4,
    images: JSON.stringify([
      '/images/ph-waterfront-villa.jpg',
      '/images/ph-courtyard-terrace.jpg',
      '/images/ph-kitchen-dining.jpg',
      '/images/ph-bedroom-suite.jpg',
      '/images/ph-spa-bathroom.jpg',
    ]),
    host_name: 'Jameson Locke',
    host_avatar: '',
    host_is_superhost: true,
    host_duration: '8 years',
    amenities: JSON.stringify(['Pool', 'Wifi', 'Generator', 'Gym', 'Parking', 'Security']),
    description: 'Commanding a premier position on the exclusive waterfront of Peter Odili Road, this serviced shortlet manor delivers resort-grade indoor-outdoor stays in the Garden City.',
    available_date: 'Available Now',
    lat: 4.8256,
    lng: 7.0423,
    created_by: 'host-demo-1',
    created_at: iso(-1000 * 60 * 60 * 24 * 2),
    updated_at: iso(-1000 * 60 * 60 * 24 * 2),
  },
  {
    id: '3',
    title: 'The Trans-Amadi Royal Assets',
    location: 'Port Harcourt, NG',
    neighborhood: 'Trans Amadi',
    price: 340000,
    type: 'House',
    status: 'Active',
    beds: 5,
    baths: 4.5,
    sqft: 5200,
    year_built: 2015,
    rating: 5.0,
    reviews: 4,
    images: JSON.stringify([
      '/images/ph-duplex-exterior.jpg',
      '/images/ph-penthouse-living.jpg',
      '/images/ph-kitchen-dining.jpg',
      '/images/ph-bedroom-suite.jpg',
      '/images/ph-spa-bathroom.jpg',
    ]),
    host_name: 'Sarah Whitaker',
    host_avatar: '',
    host_is_superhost: false,
    host_duration: '2 years',
    amenities: JSON.stringify(['Security', 'Parking', 'Generator', 'Wifi', 'AC']),
    description: 'A distinguished serviced shortlet estate situated within a peaceful residential pocket of Trans Amadi, pairing warm timber interiors with 24/7 power and compound security.',
    available_date: 'Available Now',
    lat: 4.8106,
    lng: 7.0523,
    created_by: 'host-demo-1',
    created_at: iso(-1000 * 60 * 60 * 24 * 3),
    updated_at: iso(-1000 * 60 * 60 * 24 * 3),
  },
  {
    id: '4',
    title: 'Gravity Heights Executive Suites',
    location: 'Port Harcourt, NG',
    neighborhood: 'GRA Phase 2',
    price: 145000,
    type: 'Apartment',
    status: 'Active',
    beds: 2,
    baths: 2,
    sqft: 1800,
    year_built: 2022,
    rating: 5.0,
    reviews: 4,
    images: JSON.stringify([
      '/images/ph-executive-apartment.jpg',
      '/images/ph-kitchen-dining.jpg',
      '/images/ph-bedroom-suite.jpg',
      '/images/ph-spa-bathroom.jpg',
      '/images/ph-modern-loft.jpg',
    ]),
    host_name: 'Michael Chen',
    host_avatar: '',
    host_is_superhost: true,
    host_duration: '5 years',
    amenities: JSON.stringify(['Gym', 'Parking', 'Wifi', 'AC', 'Security']),
    description: 'Modern executive shortlet suites in GRA Phase 2 designed for daily comfort, fast check-in, and uninterrupted power.',
    available_date: 'Available Now',
    lat: 4.8056,
    lng: 7.0223,
    created_by: 'host-demo-1',
    created_at: iso(-1000 * 60 * 60 * 24 * 4),
    updated_at: iso(-1000 * 60 * 60 * 24 * 4),
  },
  {
    id: '5',
    title: 'The Orchard Heritage Villa',
    location: 'Port Harcourt, NG',
    neighborhood: 'Woji',
    price: 310000,
    type: 'Villa',
    status: 'Active',
    beds: 5,
    baths: 6,
    sqft: 6000,
    year_built: 2018,
    rating: 5.0,
    reviews: 4,
    images: JSON.stringify([
      '/images/ph-courtyard-terrace.jpg',
      '/images/ph-waterfront-villa.jpg',
      '/images/ph-kitchen-dining.jpg',
      '/images/ph-bedroom-suite.jpg',
      '/images/ph-spa-bathroom.jpg',
    ]),
    host_name: 'Jessica Alade',
    host_avatar: '',
    host_is_superhost: false,
    host_duration: '3 years',
    amenities: JSON.stringify(['Pool', 'Generator', 'Wifi', 'Parking', 'Security']),
    description: 'A lush shortlet villa in Woji offering private courtyard lounging, landscaped gardens, and spacious family reception rooms.',
    available_date: 'Available Now',
    lat: 4.8356,
    lng: 7.0623,
    created_by: 'host-demo-1',
    created_at: iso(-1000 * 60 * 60 * 24 * 5),
    updated_at: iso(-1000 * 60 * 60 * 24 * 5),
  },
  {
    id: '6',
    title: 'D-Line Metropolitan Lofts',
    location: 'Port Harcourt, NG',
    neighborhood: 'D-Line',
    price: 95000,
    type: 'Apartment',
    status: 'Active',
    beds: 1,
    baths: 1.5,
    sqft: 950,
    year_built: 2024,
    rating: 5.0,
    reviews: 4,
    images: JSON.stringify([
      '/images/ph-modern-loft.jpg',
      '/images/ph-executive-apartment.jpg',
      '/images/ph-kitchen-dining.jpg',
      '/images/ph-bedroom-suite.jpg',
      '/images/ph-spa-bathroom.jpg',
    ]),
    host_name: 'Marcus Graham',
    host_avatar: '',
    host_is_superhost: true,
    host_duration: '1 year',
    amenities: JSON.stringify(['Wifi', 'AC', 'Security', 'Parking']),
    description: 'Sun-filled shortlet loft in D-Line capturing the urban energy of Port Harcourt, ideal for quick city visits and remote workdays.',
    available_date: 'Available Now',
    lat: 4.7956,
    lng: 7.0123,
    created_by: 'host-demo-1',
    created_at: iso(-1000 * 60 * 60 * 24 * 6),
    updated_at: iso(-1000 * 60 * 60 * 24 * 6),
  },
  {
    id: '7',
    title: 'Ada George Sanctuary House',
    location: 'Port Harcourt, NG',
    neighborhood: 'Ada George',
    price: 185000,
    type: 'House',
    status: 'Active',
    beds: 4,
    baths: 4,
    sqft: 3800,
    year_built: 2019,
    rating: 5.0,
    reviews: 4,
    images: JSON.stringify([
      '/images/ph-duplex-exterior.jpg',
      '/images/ph-courtyard-terrace.jpg',
      '/images/ph-kitchen-dining.jpg',
      '/images/ph-bedroom-suite.jpg',
      '/images/ph-spa-bathroom.jpg',
    ]),
    host_name: 'Angela Briggs',
    host_avatar: '',
    host_is_superhost: false,
    host_duration: '6 years',
    amenities: JSON.stringify(['Parking', 'Security', 'Generator', 'AC']),
    description: 'A family-centric shortlet duplex in Ada George prioritizing space and security in a peaceful gated cul-de-sac.',
    available_date: 'Available Now',
    lat: 4.8456,
    lng: 6.9823,
    created_by: 'host-demo-1',
    created_at: iso(-1000 * 60 * 60 * 24 * 7),
    updated_at: iso(-1000 * 60 * 60 * 24 * 7),
  },
  {
    id: '8',
    title: 'Rainbow Town Vista Apartment',
    location: 'Port Harcourt, NG',
    neighborhood: 'Rainbow Town',
    price: 130000,
    type: 'Apartment',
    status: 'Active',
    beds: 3,
    baths: 3,
    sqft: 2200,
    year_built: 2020,
    rating: 5.0,
    reviews: 4,
    images: JSON.stringify([
      '/images/ph-penthouse-living.jpg',
      '/images/ph-modern-loft.jpg',
      '/images/ph-kitchen-dining.jpg',
      '/images/ph-bedroom-suite.jpg',
      '/images/ph-spa-bathroom.jpg',
    ]),
    host_name: 'Victor Kene',
    host_avatar: '',
    host_is_superhost: false,
    host_duration: '4 years',
    amenities: JSON.stringify(['Wifi', 'AC', 'Security', 'Parking']),
    description: 'Strategic living in Rainbow Town with great connectivity to the city center in a sought-after residential community.',
    available_date: 'Available Now',
    lat: 4.8356,
    lng: 7.0523,
    created_by: 'host-demo-1',
    created_at: iso(-1000 * 60 * 60 * 24 * 8),
    updated_at: iso(-1000 * 60 * 60 * 24 * 8),
  },
  {
    id: '9',
    title: 'Eliozu Modern Residence',
    location: 'Port Harcourt, NG',
    neighborhood: 'Eliozu',
    price: 165000,
    type: 'House',
    status: 'Active',
    beds: 4,
    baths: 4,
    sqft: 3400,
    year_built: 2022,
    rating: 5.0,
    reviews: 4,
    images: JSON.stringify([
      '/images/hero-bg.jpg',
      '/images/ph-duplex-exterior.jpg',
      '/images/ph-kitchen-dining.jpg',
      '/images/ph-bedroom-suite.jpg',
      '/images/ph-spa-bathroom.jpg',
    ]),
    host_name: 'Patience Amadi',
    host_avatar: '',
    host_is_superhost: true,
    host_duration: '7 years',
    amenities: JSON.stringify(['Pool', 'Parking', 'Security', 'Wifi', 'AC']),
    description: 'A sharp, modern shortlet residence in Eliozu finished to the highest standards with sleek, functional design.',
    available_date: 'Available Now',
    lat: 4.8606,
    lng: 7.0223,
    created_by: 'host-demo-1',
    created_at: iso(-1000 * 60 * 60 * 24 * 9),
    updated_at: iso(-1000 * 60 * 60 * 24 * 9),
  },
  {
    id: '10',
    title: 'Abuloma Waterfront Villa',
    location: 'Port Harcourt, NG',
    neighborhood: 'Abuloma',
    price: 240000,
    type: 'Villa',
    status: 'Active',
    beds: 5,
    baths: 5,
    sqft: 4500,
    year_built: 2021,
    rating: 5.0,
    reviews: 4,
    images: JSON.stringify([
      '/images/ph-waterfront-villa.jpg',
      '/images/ph-courtyard-terrace.jpg',
      '/images/ph-kitchen-dining.jpg',
      '/images/ph-bedroom-suite.jpg',
      '/images/ph-spa-bathroom.jpg',
    ]),
    host_name: 'Tariq Jack',
    host_avatar: '',
    host_is_superhost: false,
    host_duration: '2 years',
    amenities: JSON.stringify(['Wifi', 'Security', 'Generator', 'Parking']),
    description: 'Experience waterfront living in Abuloma with cool river breezes and a tranquil atmosphere.',
    available_date: 'Available Now',
    lat: 4.7856,
    lng: 7.0523,
    created_by: 'host-demo-1',
    created_at: iso(-1000 * 60 * 60 * 24 * 10),
    updated_at: iso(-1000 * 60 * 60 * 24 * 10),
  },
];

const db = {
  users: [
    {
      id: 'host-demo-1',
      email: 'host@7evenhomes.local',
      password_hash: null,
      full_name: 'Elena Vance',
      phone: '+234 801 234 5678',
      avatar_url: '',
      bio: '',
      address: '',
      city: 'Port Harcourt',
      nationality: 'Nigeria',
      occupation: 'Hospitality Host',
      id_type: 'International Passport',
      id_number: '',
      emergency_contact_name: '',
      emergency_contact_phone: '',
      google_id: null,
      role: 'host',
      created_at: iso(-1000 * 60 * 60 * 24 * 30),
      updated_at: iso(-1000 * 60 * 60 * 24 * 30),
    },
  ],
  properties: SEED_PROPERTIES.map(p => ({ ...p })),
  bookings: [],
  platform_settings: [
    { key: 'site_name', value: '7even Homes', updated_at: iso() },
    { key: 'welcome_message', value: 'Welcome to 7even Homes — curated daily shortlets across Port Harcourt.', updated_at: iso() },
    { key: 'about_text', value: '7even Homes connects guests with verified furnished shortlet apartments, villas and houses available per day in Port Harcourt, Nigeria.', updated_at: iso() },
    { key: 'booking_terms', value: 'Daily shortlet stays (1–90 days). Refundable caution deposit, 24/7 power, and security included on serviced units.', updated_at: iso() },
    { key: 'phone_primary', value: '+234 801 234 5678', updated_at: iso() },
    { key: 'email_support', value: 'hello@7evenhomes.com', updated_at: iso() },
    { key: 'office_hours', value: 'Mon-Sat, 9:00 - 18:00 WAT', updated_at: iso() },
    { key: 'currency', value: 'NGN', updated_at: iso() },
  ],
  scenes: SEED_PROPERTIES.flatMap((prop, propIdx) => {
    const imgs = JSON.parse(prop.images);
    const rooms = [
      { room_name: 'Living Lounge', image_url: imgs[0] || '/images/ph-penthouse-living.jpg' },
      { room_name: 'Kitchen & Dining', image_url: '/images/ph-kitchen-dining.jpg' },
      { room_name: 'Master Suite', image_url: '/images/ph-bedroom-suite.jpg' },
      {
        room_name: prop.type === 'Villa' || prop.type === 'House' ? 'Pool & Terrace' : 'Spa Bath & Balcony',
        image_url: prop.type === 'Villa' ? '/images/ph-courtyard-terrace.jpg' : '/images/ph-spa-bathroom.jpg',
      },
    ];
    return rooms.map((room, rIdx) => ({
      id: `scene-${prop.id}-${rIdx + 1}`,
      property_id: prop.id,
      room_name: room.room_name,
      image_url: room.image_url,
      sort_order: rIdx + 1,
      created_at: iso(-(propIdx * 1000 + rIdx)),
    }));
  }),
  leads: [],
  admin_logs: [],
  host_profiles: [],
  reviews: [],
  conversations: [],
  messages: [],
  blocked_dates: [],
  payouts: [],
  notifications: [],
  property_videos: [],
  moderation_logs: [],
  property_rules: [],
  property_images: [],
};

// ── PostgREST Expression Evaluator ───────────────────────────────────────────

function unquote(v) {
  const s = String(v ?? '').trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1).replaceAll('\\"', '"').replaceAll('\\\\', '\\');
  }
  return s;
}

function splitTopLevel(str, delim = ',') {
  const parts = [];
  let depth = 0;
  let inQuote = false;
  let escaped = false;
  let cur = '';
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (escaped) { cur += ch; escaped = false; continue; }
    if (ch === '\\' && inQuote) { cur += ch; escaped = true; continue; }
    if (ch === '"') { inQuote = !inQuote; cur += ch; continue; }
    if (!inQuote) {
      if (ch === '(') depth++;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      else if (ch === delim && depth === 0) {
        parts.push(cur);
        cur = '';
        continue;
      }
    }
    cur += ch;
  }
  if (cur.length) parts.push(cur);
  return parts;
}

function evalPredicate(row, expr) {
  const trimmed = expr.trim();
  if (trimmed.startsWith('or(') && trimmed.endsWith(')')) {
    const inner = trimmed.slice(3, -1);
    return splitTopLevel(inner).some(part => evalPredicate(row, part));
  }
  if (trimmed.startsWith('and(') && trimmed.endsWith(')')) {
    const inner = trimmed.slice(4, -1);
    return splitTopLevel(inner).every(part => evalPredicate(row, part));
  }
  const dot = trimmed.indexOf('.');
  if (dot < 0) return true;
  const col = trimmed.slice(0, dot);
  const rest = trimmed.slice(dot + 1);
  return matchOp(row[col], rest);
}

function matchOp(val, opExpr) {
  if (opExpr.startsWith('eq.')) {
    const target = unquote(opExpr.slice(3));
    return String(val ?? '') === target || (typeof val === 'number' && val === Number(target));
  }
  if (opExpr.startsWith('neq.')) {
    const target = unquote(opExpr.slice(4));
    return String(val ?? '') !== target;
  }
  if (opExpr.startsWith('gt.')) {
    const target = unquote(opExpr.slice(3));
    if (typeof val === 'number') return val > Number(target);
    return String(val ?? '') > target;
  }
  if (opExpr.startsWith('gte.')) {
    const target = unquote(opExpr.slice(4));
    if (typeof val === 'number') return val >= Number(target);
    return String(val ?? '') >= target;
  }
  if (opExpr.startsWith('lt.')) {
    const target = unquote(opExpr.slice(3));
    if (typeof val === 'number') return val < Number(target);
    return String(val ?? '') < target;
  }
  if (opExpr.startsWith('lte.')) {
    const target = unquote(opExpr.slice(4));
    if (typeof val === 'number') return val <= Number(target);
    return String(val ?? '') <= target;
  }
  if (opExpr.startsWith('in.(') && opExpr.endsWith(')')) {
    const items = splitTopLevel(opExpr.slice(4, -1)).map(unquote);
    return items.includes(String(val ?? ''));
  }
  if (opExpr.startsWith('ilike.') || opExpr.startsWith('like.')) {
    const raw = unquote(opExpr.slice(opExpr.startsWith('ilike.') ? 6 : 5));
    const escaped = raw.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/%/g, '.*');
    const re = new RegExp(`^${escaped}$`, opExpr.startsWith('ilike.') ? 'i' : '');
    const strVal = typeof val === 'string' ? val : JSON.stringify(val ?? '');
    return re.test(strVal);
  }
  return true;
}

function filterRows(tableRows, searchParams) {
  let out = [...tableRows];
  for (const [k, v] of searchParams.entries()) {
    if (['select', 'order', 'limit', 'offset', 'on_conflict'].includes(k)) continue;
    if (k === 'or') {
      const inner = v.startsWith('(') && v.endsWith(')') ? v.slice(1, -1) : v;
      out = out.filter(row => splitTopLevel(inner).some(part => evalPredicate(row, part)));
    } else if (k === 'and') {
      const inner = v.startsWith('(') && v.endsWith(')') ? v.slice(1, -1) : v;
      out = out.filter(row => splitTopLevel(inner).every(part => evalPredicate(row, part)));
    } else {
      out = out.filter(row => matchOp(row[k], v));
    }
  }
  const order = searchParams.get('order');
  if (order) {
    const clauses = order.split(',').map(c => {
      const [col, dir] = c.trim().split('.');
      return { col, desc: dir === 'desc' };
    });
    out.sort((a, b) => {
      for (const { col, desc } of clauses) {
        const av = a[col];
        const bv = b[col];
        if (av === bv) continue;
        if (av == null) return 1;
        if (bv == null) return -1;
        const cmp = typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv));
        if (cmp !== 0) return desc ? -cmp : cmp;
      }
      return 0;
    });
  }
  const offset = Number(searchParams.get('offset') || 0);
  if (offset > 0) out = out.slice(offset);
  const limit = searchParams.get('limit');
  if (limit !== null && limit !== '') {
    out = out.slice(0, Number(limit));
  }
  return out;
}

function projectRow(row, selectSpec) {
  if (!selectSpec || selectSpec.trim() === '*') return { ...row };
  const cols = splitTopLevel(selectSpec);
  if (cols.some(c => c.trim() === '*')) {
    const res = { ...row };
    for (const col of cols) {
      const m = col.trim().match(/^(\w+)(?:!\w+)?\(([^)]+)\)$/);
      if (m) {
        const [, relTable, relCols] = m;
        res[relTable] = resolveJoin(row, relTable, relCols);
      }
    }
    return res;
  }
  const res = {};
  for (const col of cols) {
    const trimmed = col.trim();
    const m = trimmed.match(/^(\w+)(?:!\w+)?\(([^)]+)\)$/);
    if (m) {
      const [, relTable, relCols] = m;
      res[relTable] = resolveJoin(row, relTable, relCols);
    } else {
      res[trimmed] = row[trimmed];
    }
  }
  return res;
}

function resolveJoin(row, relTable, relCols) {
  const target = db[relTable];
  if (!Array.isArray(target)) return null;
  let match = null;
  if (relTable === 'properties' && row.property_id) {
    match = target.find(r => r.id === row.property_id);
  } else if (relTable === 'users') {
    const uid = row.user_id || row.admin_id || row.created_by;
    if (uid) match = target.find(r => r.id === uid);
  }
  if (!match) return null;
  return projectRow(match, relCols);
}

function handleRpc(name, args = {}) {
  if (name === 'daily_booking_quote') {
    const prop = db.properties.find(p => p.id === args.p_property_id && ['Active', 'approved'].includes(p.status));
    if (!prop) throw Object.assign(new Error('Property not found or unavailable'), { status: 404 });
    const start = dateOnly(args.p_check_in);
    const days = Number(args.p_days);
    const end = addDays(start, days);
    const q = dailyQuote(Number(prop.price), days);
    const blocked = db.blocked_dates.some(b => b.property_id === prop.id && b.date >= start && b.date < end);
    const conflict = db.bookings.some(b =>
      b.property_id === prop.id &&
      ['confirmed', 'active', 'pending'].includes(b.status) &&
      (b.status !== 'pending' || (b.hold_expires_at && Date.parse(b.hold_expires_at) > Date.now())) &&
      overlaps(start, end, b.check_in_date, b.check_out_date)
    );
    return {
      available: !blocked && !conflict,
      checkIn: start,
      checkOut: end,
      days,
      ...q,
    };
  }

  if (name === 'reserve_daily_booking') {
    const existing = db.bookings.find(b => b.request_key === args.p_request_key && b.user_id === args.p_user_id);
    if (existing) {
      if (existing.property_id !== args.p_property_id || existing.check_in_date !== args.p_check_in || Number(existing.tenure_months) !== Number(args.p_days)) {
        throw Object.assign(new Error('Request identifier reused'), { status: 409 });
      }
      return existing;
    }
    const q = handleRpc('daily_booking_quote', {
      p_property_id: args.p_property_id,
      p_check_in: args.p_check_in,
      p_days: args.p_days,
    });
    if (!q.available) throw Object.assign(new Error('Dates are unavailable'), { status: 409 });
    const booking = {
      id: crypto.randomUUID(),
      user_id: args.p_user_id,
      property_id: args.p_property_id,
      check_in_date: q.checkIn,
      check_out_date: q.checkOut,
      tenure_months: q.days,
      tenure_days: q.days,
      status: 'pending',
      total_amount: q.total,
      payment_method: 'card',
      payment_status: 'unpaid',
      request_key: args.p_request_key,
      stripe_session_id: null,
      hold_expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    db.bookings.push(booking);
    return booking;
  }

  if (name === 'booking_quote') {
    const prop = db.properties.find(p => p.id === args.p_property_id && ['Active', 'approved'].includes(p.status));
    if (!prop) throw Object.assign(new Error('Property not found or unavailable'), { status: 404 });
    const start = dateOnly(args.p_check_in);
    const end = addMonths(start, Number(args.p_months));
    const q = quote(Number(prop.price), Number(args.p_months));
    const blocked = db.blocked_dates.some(b => b.property_id === prop.id && b.date >= start && b.date < end);
    const conflict = db.bookings.some(b =>
      b.property_id === prop.id &&
      ['confirmed', 'active', 'pending'].includes(b.status) &&
      (b.status !== 'pending' || (b.hold_expires_at && Date.parse(b.hold_expires_at) > Date.now())) &&
      overlaps(start, end, b.check_in_date, b.check_out_date)
    );
    return {
      available: !blocked && !conflict,
      checkIn: start,
      checkOut: end,
      months: Number(args.p_months),
      ...q,
    };
  }

  if (name === 'reserve_booking') {
    const existing = db.bookings.find(b => b.request_key === args.p_request_key && b.user_id === args.p_user_id);
    if (existing) return existing;
    const q = handleRpc('booking_quote', {
      p_property_id: args.p_property_id,
      p_check_in: args.p_check_in,
      p_months: args.p_months,
    });
    if (!q.available) throw Object.assign(new Error('Dates are unavailable'), { status: 409 });
    const booking = {
      id: crypto.randomUUID(),
      user_id: args.p_user_id,
      property_id: args.p_property_id,
      check_in_date: q.checkIn,
      check_out_date: q.checkOut,
      tenure_months: q.months,
      status: 'pending',
      total_amount: q.total,
      payment_method: 'card',
      payment_status: 'unpaid',
      request_key: args.p_request_key,
      stripe_session_id: null,
      hold_expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    db.bookings.push(booking);
    return booking;
  }

  if (name === 'confirm_booking_payment') {
    const b = db.bookings.find(x => x.id === args.p_booking_id);
    if (!b) throw Object.assign(new Error('Booking not found'), { status: 404 });
    b.payment_status = 'paid';
    b.status = 'confirmed';
    b.stripe_session_id = args.p_session_id || b.stripe_session_id;
    b.updated_at = new Date().toISOString();
    return b;
  }

  if (name === 'host_dashboard_summary') {
    const hostProps = db.properties.filter(p => p.created_by === args.p_host_id);
    const propIds = new Set(hostProps.map(p => p.id));
    const hostBookings = db.bookings.filter(b => propIds.has(b.property_id));
    return {
      totalProperties: hostProps.length,
      activeProperties: hostProps.filter(p => ['Active', 'approved'].includes(p.status)).length,
      totalBookings: hostBookings.length,
      pendingBookings: hostBookings.filter(b => b.status === 'pending').length,
      monthlyEarnings: hostBookings.filter(b => b.payment_status === 'paid').reduce((s, b) => s + Number(b.total_amount || 0), 0),
      monthlyBookings: [],
      monthlyRevenue: [],
      recentBookings: hostBookings.slice(0, 5),
    };
  }

  return null;
}

export async function mockSbFetch(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const [pathname, rawQuery = ''] = path.split('?');
  const searchParams = new URLSearchParams(rawQuery);
  const prefer = options.headers?.Prefer || options.headers?.prefer || '';

  if (pathname.startsWith('rpc/')) {
    const rpcName = pathname.slice(4);
    const body = options.body ? JSON.parse(options.body) : {};
    const result = handleRpc(rpcName, body);
    return new Response(JSON.stringify(result), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }

  const table = pathname;
  if (!db[table]) db[table] = [];

  if (method === 'GET') {
    const matched = filterRows(db[table], searchParams).map(r => projectRow(r, searchParams.get('select')));
    return new Response(JSON.stringify(matched), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }

  if (method === 'POST') {
    const payload = options.body ? JSON.parse(options.body) : {};
    const items = Array.isArray(payload) ? payload : [payload];
    const conflictKey = searchParams.get('on_conflict');
    const merge = prefer.includes('merge-duplicates');
    const inserted = [];
    for (const item of items) {
      const row = { id: item.id || crypto.randomUUID(), created_at: item.created_at || new Date().toISOString(), updated_at: item.updated_at || new Date().toISOString(), ...item };
      if (conflictKey && merge && row[conflictKey] !== undefined) {
        const idx = db[table].findIndex(r => r[conflictKey] === row[conflictKey]);
        if (idx >= 0) {
          db[table][idx] = { ...db[table][idx], ...row };
          inserted.push(db[table][idx]);
          continue;
        }
      }
      db[table].push(row);
      inserted.push(row);
    }
    if (prefer.includes('return=minimal')) {
      return new Response(null, { status: 204 });
    }
    return new Response(JSON.stringify(inserted), { status: 201, headers: { 'Content-Type': 'application/json' } });
  }

  if (method === 'PATCH') {
    const patch = options.body ? JSON.parse(options.body) : {};
    const toUpdate = filterRows(db[table], searchParams);
    const ids = new Set(toUpdate.map(r => r));
    for (const row of db[table]) {
      if (ids.has(row)) Object.assign(row, patch);
    }
    if (prefer.includes('return=minimal')) {
      return new Response(null, { status: 204 });
    }
    return new Response(JSON.stringify(toUpdate), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }

  if (method === 'DELETE') {
    const toDelete = new Set(filterRows(db[table], searchParams));
    db[table] = db[table].filter(r => !toDelete.has(r));
    if (prefer.includes('return=minimal')) {
      return new Response(null, { status: 204 });
    }
    return new Response(JSON.stringify([]), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }

  return new Response(JSON.stringify([]), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

// ── Minimal Supabase JS Client Mock (for server/db.ts & routes) ───────────────

export function createMockSupabaseClient() {
  return {
    from(table) {
      if (!db[table]) db[table] = [];
      const state = {
        op: 'select',
        filters: [],
        orderClauses: [],
        limitCount: null,
        singleMode: null,
        headOnly: false,
        countMode: false,
        selectSpec: '*',
        payload: null,
        upsertOpts: null,
      };

      const execute = async () => {
        if (state.op === 'insert') {
          const items = Array.isArray(state.payload) ? state.payload : [state.payload];
          const inserted = items.map(item => {
            const row = { id: item.id || crypto.randomUUID(), created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...item };
            db[table].push(row);
            return row;
          });
          return { data: state.singleMode ? inserted[0] : inserted, error: null };
        }
        if (state.op === 'upsert') {
          const items = Array.isArray(state.payload) ? state.payload : [state.payload];
          const conflictCols = (state.upsertOpts?.onConflict || 'id').split(',').map(s => s.trim());
          for (const item of items) {
            const idx = db[table].findIndex(r => conflictCols.every(c => r[c] === item[c]));
            if (idx >= 0) {
              if (!state.upsertOpts?.ignoreDuplicates) {
                db[table][idx] = { ...db[table][idx], ...item, updated_at: new Date().toISOString() };
              }
            } else {
              db[table].push({ id: item.id || crypto.randomUUID(), created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...item });
            }
          }
          return { data: items, error: null };
        }

        let matched = db[table].filter(row => state.filters.every(fn => fn(row)));

        if (state.op === 'update') {
          for (const row of matched) Object.assign(row, state.payload);
          return { data: state.singleMode ? (matched[0] || null) : matched, error: null };
        }
        if (state.op === 'delete') {
          const delSet = new Set(matched);
          db[table] = db[table].filter(r => !delSet.has(r));
          return { data: null, error: null };
        }

        // select
        if (state.orderClauses.length) {
          matched = [...matched].sort((a, b) => {
            for (const { col, ascending } of state.orderClauses) {
              if (a[col] === b[col]) continue;
              const cmp = String(a[col] ?? '').localeCompare(String(b[col] ?? ''));
              if (cmp !== 0) return ascending ? cmp : -cmp;
            }
            return 0;
          });
        }
        const totalCount = matched.length;
        if (state.limitCount !== null) matched = matched.slice(0, state.limitCount);
        const projected = matched.map(r => projectRow(r, state.selectSpec));

        if (state.headOnly) {
          return { data: null, count: totalCount, error: null };
        }
        if (state.singleMode === 'single') {
          if (!projected.length) return { data: null, error: { code: 'PGRST116', message: 'Not found' } };
          return { data: projected[0], count: totalCount, error: null };
        }
        if (state.singleMode === 'maybeSingle') {
          return { data: projected[0] || null, count: totalCount, error: null };
        }
        return { data: projected, count: state.countMode ? totalCount : null, error: null };
      };

      const builder = {
        select(spec = '*', opts = {}) {
          if (state.op === 'select') state.selectSpec = spec;
          if (opts?.head) state.headOnly = true;
          if (opts?.count) state.countMode = true;
          return builder;
        },
        insert(payload) { state.op = 'insert'; state.payload = payload; return builder; },
        update(payload) { state.op = 'update'; state.payload = payload; return builder; },
        upsert(payload, opts) { state.op = 'upsert'; state.payload = payload; state.upsertOpts = opts; return builder; },
        delete() { state.op = 'delete'; return builder; },
        eq(col, val) { state.filters.push(r => r[col] === val); return builder; },
        neq(col, val) { state.filters.push(r => r[col] !== val); return builder; },
        in(col, vals) { state.filters.push(r => Array.isArray(vals) && vals.includes(r[col])); return builder; },
        gte(col, val) { state.filters.push(r => String(r[col] ?? '') >= String(val)); return builder; },
        lt(col, val) { state.filters.push(r => String(r[col] ?? '') < String(val)); return builder; },
        or(expr) { state.filters.push(r => splitTopLevel(expr).some(part => evalPredicate(r, part))); return builder; },
        order(col, opts = {}) { state.orderClauses.push({ col, ascending: opts.ascending !== false }); return builder; },
        limit(n) { state.limitCount = n; return builder; },
        single() { state.singleMode = 'single'; return builder; },
        maybeSingle() { state.singleMode = 'maybeSingle'; return builder; },
        then(resolve, reject) { return execute().then(resolve, reject); },
      };
      return builder;
    },
    async rpc(name, args) {
      try {
        const data = handleRpc(name, args);
        return { data, error: null };
      } catch (err) {
        return { data: null, error: err };
      }
    },
  };
}
