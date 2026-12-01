/**
 * Seed script — populate Supabase database
 * Run with: tsx server/seed.ts
 */
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
dotenv.config();

const ADMIN_EMAIL = 'admin@7even.homes';
const ADMIN_PASSWORD='***';

const PROPERTIES = [
  {
    id: '1', title: 'The Platinum Penthouse', neighborhood: 'Old GRA', location: 'Port Harcourt, NG',
    price: 8500000, type: 'Apartment', status: 'Active', beds: 3, baths: 3.5, sqft: 3200, yearBuilt: 2023,
    rating: 4.98, reviews: 42, lat: 4.8156, lng: 7.0123, availableDate: '2026-06-01',
    host: { name: 'Elena Vance', avatar: '', isSuperhost: true, duration: '4 years' },
    amenities: ['Private Elevator', 'Climate-Controlled Wine Room', 'Panoramic City View', '24/7 Concierge', 'Integrated Smart Home'],
    description: 'A bespoke architectural masterpiece within the heart of Old GRA.',
    images: [
      '/images/ph-penthouse-living.jpg',
      '/images/ph-kitchen-dining.jpg',
      '/images/ph-bedroom-suite.jpg',
      '/images/ph-spa-bathroom.jpg',
      '/images/ph-courtyard-terrace.jpg',
    ],
  },
  {
    id: '2', title: 'Riviera Lagoon Manor', neighborhood: 'Peter Odili', location: 'Port Harcourt, NG',
    price: 15000000, type: 'Villa', status: 'Active', beds: 6, baths: 8, sqft: 8500, yearBuilt: 2021,
    rating: 5, reviews: 12, lat: 4.8256, lng: 7.0423, availableDate: 'Available Now',
    host: { name: 'Jameson Locke', avatar: '', isSuperhost: true, duration: '8 years' },
    amenities: ['Waterfront Infinity Pool', 'State-of-the-art Cinema', 'Private Boat Jetty', 'Gourmet Kitchen', 'Detached Guest Pavilion'],
    description: 'Commanding a premier position on the exclusive waterfront of Peter Odili Road.',
    images: [
      '/images/ph-waterfront-villa.jpg',
      '/images/ph-courtyard-terrace.jpg',
      '/images/ph-kitchen-dining.jpg',
    ],
  },
  {
    id: '3', title: 'The Trans-Amadi Royal Assets', neighborhood: 'Trans Amadi', location: 'Port Harcourt, NG',
    price: 12000000, type: 'Villa', status: 'Active', beds: 5, baths: 6, sqft: 5500, yearBuilt: 2020,
    rating: 4.85, reviews: 8, lat: 4.8206, lng: 7.0223, availableDate: 'Available Now',
    host: { name: 'Chioma Okafor', avatar: '', isSuperhost: false, duration: '5 years' },
    amenities: ['Smart Home', 'Swimming Pool', 'Home Theater', 'Solar Power Backup', 'Electric Gate'],
    description: 'A masterful fusion of traditional Nigerian architecture and modern luxury.',
    images: [
      '/images/ph-duplex-exterior.jpg',
      '/images/ph-penthouse-living.jpg',
      '/images/ph-bedroom-suite.jpg',
    ],
  },
  {
    id: '4', title: 'Gravity Heights Executive Suites', neighborhood: 'GRA Phase 2', location: 'Port Harcourt, NG',
    price: 4500000, type: 'Apartment', status: 'Active', beds: 2, baths: 2, sqft: 1800, yearBuilt: 2022,
    rating: 4.9, reviews: 15, lat: 4.8056, lng: 7.0223, availableDate: 'Available Now',
    host: { name: 'Michael Chen', avatar: '', isSuperhost: true, duration: '5 years' },
    amenities: ['Rooftop Lounge', 'Fitness Center', 'Undercover Parking', 'Smart Lock Access', 'Biometric Security'],
    description: 'Modern, minimalist living at its finest.',
    images: [
      '/images/ph-executive-apartment.jpg',
      '/images/ph-kitchen-dining.jpg',
      '/images/ph-spa-bathroom.jpg',
    ],
  },
];

const PROPERTIES2 = [
  {
    id: '5', title: 'The Orchard Heritage Villa', neighborhood: 'Woji', location: 'Port Harcourt, NG',
    price: 9000000, type: 'Villa', status: 'Active', beds: 5, baths: 6, sqft: 6000, yearBuilt: 2018,
    rating: 4.7, reviews: 10, lat: 4.8356, lng: 7.0623, availableDate: '2026-07-01',
    host: { name: 'Jessica Alade', avatar: '', isSuperhost: false, duration: '3 years' },
    amenities: ['Private Orchard', 'Swimming Pool', 'Solar Power Backup', 'Basement Game Room', 'Staff Quarters'],
    description: 'A lush escape in the established neighborhood of Woji.',
    images: [
      '/images/ph-courtyard-terrace.jpg',
      '/images/ph-waterfront-villa.jpg',
      '/images/ph-bedroom-suite.jpg',
    ],
  },
  {
    id: '6', title: 'D-Line Metropolitan Lofts', neighborhood: 'D-Line', location: 'Port Harcourt, NG',
    price: 2500000, type: 'Apartment', status: 'Active', beds: 1, baths: 1.5, sqft: 950, yearBuilt: 2024,
    rating: 4.95, reviews: 5, lat: 4.7956, lng: 7.0123, availableDate: 'Available Now',
    host: { name: 'Marcus Graham', avatar: '', isSuperhost: true, duration: '1 year' },
    amenities: ['Industrial Aesthetic', 'High Ceilings', 'Exposed Brickwork', 'Fastest Fiber Optic', 'Community Shared Workspace'],
    description: 'Authentic loft living in Port Harcourt.',
    images: [
      '/images/ph-modern-loft.jpg',
      '/images/ph-executive-apartment.jpg',
      '/images/ph-kitchen-dining.jpg',
    ],
  },
  {
    id: '7', title: 'Ada George Sanctuary House', neighborhood: 'Ada George', location: 'Port Harcourt, NG',
    price: 5500000, type: 'House', status: 'Active', beds: 4, baths: 4, sqft: 3800, yearBuilt: 2019,
    rating: 4.8, reviews: 18, lat: 4.8456, lng: 6.9823, availableDate: 'Available Now',
    host: { name: 'Angela Briggs', avatar: '', isSuperhost: false, duration: '6 years' },
    amenities: ['Large Backyard', 'Borehole with Purification', 'Prepaid Metering', 'Secured Cul-de-sac Location', 'Childrens Play Area'],
    description: 'A family-centric home in the rapidly growing Ada George area.',
    images: [
      '/images/ph-duplex-exterior.jpg',
      '/images/ph-courtyard-terrace.jpg',
      '/images/ph-bedroom-suite.jpg',
    ],
  },
  {
    id: '8', title: 'The Brookstone Estate Villa', neighborhood: 'Golf Estate', location: 'Port Harcourt, NG',
    price: 18000000, type: 'Villa', status: 'Active', beds: 7, baths: 9, sqft: 10000, yearBuilt: 2020,
    rating: 4.9, reviews: 25, lat: 4.9306, lng: 7.0123, availableDate: '2026-08-01',
    host: { name: 'David Obi', avatar: '', isSuperhost: true, duration: '10 years' },
    amenities: ['Private Helipad', 'Olympic Lap Pool', 'Tennis Court', 'Professional Gym', 'Underground Garage (8 Cars)'],
    description: 'Our most exclusive asset. A level of luxury previously unseen in West Africa.',
    images: [
      '/images/ph-waterfront-villa.jpg',
      '/images/ph-penthouse-living.jpg',
      '/images/ph-spa-bathroom.jpg',
    ],
  },
  {
    id: '9', title: 'Rainbow Town Vista Apartment', neighborhood: 'Rainbow Town', location: 'Port Harcourt, NG',
    price: 3800000, type: 'Apartment', status: 'Active', beds: 3, baths: 3, sqft: 2200, yearBuilt: 2020,
    rating: 4.65, reviews: 35, lat: 4.8356, lng: 7.0523, availableDate: 'Available Now',
    host: { name: 'Victor Kene', avatar: '', isSuperhost: false, duration: '4 years' },
    amenities: ['Basement Storage', 'Elevator', 'On-site Maintenance', 'Communal Garden', 'CCTV Monitoring'],
    description: 'Strategic living in Rainbow Town. Great connectivity to the city center.',
    images: [
      '/images/ph-penthouse-living.jpg',
      '/images/ph-modern-loft.jpg',
      '/images/ph-kitchen-dining.jpg',
    ],
  },
  {
    id: '10', title: 'Eliozu Modern Residence', neighborhood: 'Eliozu', location: 'Port Harcourt, NG',
    price: 4200000, type: 'House', status: 'Active', beds: 4, baths: 4, sqft: 3400, yearBuilt: 2022,
    rating: 4.88, reviews: 12, lat: 4.8606, lng: 7.0223, availableDate: 'Available Now',
    host: { name: 'Patience Amadi', avatar: '', isSuperhost: true, duration: '7 years' },
    amenities: ['Modern Kitchen', 'Smart Lighting', 'Swimming Pool', '2-Car Garage', 'Electric Fencing'],
    description: 'A sharp, modern residence in Eliozu. Finished to the highest standards.',
    images: [
      '/images/hero-bg.jpg',
      '/images/ph-duplex-exterior.jpg',
      '/images/ph-bedroom-suite.jpg',
    ],
  },
  {
    id: '11', title: 'The Agip Prime House', neighborhood: 'Agip', location: 'Port Harcourt, NG',
    price: 6200000, type: 'House', status: 'Active', beds: 4, baths: 4, sqft: 3500, yearBuilt: 2021,
    rating: 4.75, reviews: 9, lat: 4.8506, lng: 7.0323, availableDate: 'Available Now',
    host: { name: 'Samuel Peters', avatar: '', isSuperhost: false, duration: '3 years' },
    amenities: ['Modern Finishes', 'CCTV', 'Parking', 'Generator', 'Staff Quarters'],
    description: 'A beautifully finished home in the Agip area.',
    images: [
      '/images/ph-duplex-exterior.jpg',
      '/images/ph-kitchen-dining.jpg',
      '/images/ph-courtyard-terrace.jpg',
    ],
  },
  {
    id: '12', title: 'Abuloma Waterfront Villa', neighborhood: 'Abuloma', location: 'Port Harcourt, NG',
    price: 6800000, type: 'Villa', status: 'Active', beds: 5, baths: 5, sqft: 4500, yearBuilt: 2021,
    rating: 4.6, reviews: 7, lat: 4.7856, lng: 7.0523, availableDate: 'Available Now',
    host: { name: 'Tariq Jack', avatar: '', isSuperhost: false, duration: '2 years' },
    amenities: ['Scenic River View', 'Expansive Deck', 'Outdoor Grill Area', 'Safe Harbor Access', '24/7 Security Patrol'],
    description: 'Experience waterfront living in Abuloma.',
    images: [
      '/images/ph-waterfront-villa.jpg',
      '/images/ph-courtyard-terrace.jpg',
      '/images/ph-spa-bathroom.jpg',
    ],
  },
];

const ALL_PROPERTIES = [...PROPERTIES, ...PROPERTIES2];

async function seed() {
  const { supabase } = await import('./supabase-client.js');
  const { insertUser, insertProperty, upsertHostProfile } = await import('./db.js');

  console.log('Seeding Supabase database...\n');

  // Create admin user
  const { data: existingAdmin } = await supabase.from('users').select('id').eq('email', ADMIN_EMAIL).single();
  if (!existingAdmin) {
    const adminId = uuidv4();
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
    await insertUser({
      id: adminId, email: ADMIN_EMAIL, password_hash: passwordHash,
      full_name: 'Admin', phone: '', google_id: null, role: 'admin',
    });
    console.log(`Created admin user: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
  } else {
    console.log('Admin user already exists');
  }

  // Seed properties
  let created = 0;
  for (const p of ALL_PROPERTIES) {
    const { data: existing } = await supabase.from('properties').select('id').eq('id', p.id).single();
    if (existing) {
      console.log(`  Property "${p.title}" already exists — skipping`);
      continue;
    }
    await insertProperty({
      id: p.id, title: p.title, location: p.location, neighborhood: p.neighborhood,
      price: p.price, type: p.type, status: p.status,
      beds: p.beds, baths: p.baths, sqft: p.sqft, year_built: p.yearBuilt,
      rating: p.rating, reviews: p.reviews, images: JSON.stringify(p.images),
      host_name: p.host.name, host_avatar: p.host.avatar,
      host_is_superhost: p.host.isSuperhost ? 1 : 0,
      host_duration: p.host.duration, amenities: JSON.stringify(p.amenities),
      description: p.description, available_date: p.availableDate,
      lat: p.lat, lng: p.lng, created_by: null,
    });
    console.log(`  Created: ${p.title}`);
    created++;
  }
  console.log(`\nDone. Created ${created} properties.`);

  // Seed sample bookings
  const { count: bookingCount } = await supabase.from('bookings').select('*', { count: 'exact', head: true });
  if (!bookingCount) {
    const sampleUsers = [
      { id: uuidv4(), email: 'jane@example.com', name: 'Jane Cooper' },
      { id: uuidv4(), email: 'mike@example.com', name: 'Mike Johnson' },
      { id: uuidv4(), email: 'sarah@example.com', name: 'Sarah Williams' },
    ];
    for (const u of sampleUsers) {
      const { data: existing } = await supabase.from('users').select('id').eq('email', u.email).single();
      if (!existing) {
        const hash = await bcrypt.hash('User123!', 12);
        await insertUser({
          id: u.id, email: u.email, password_hash: hash,
          full_name: u.name, phone: '', google_id: null, role: 'user',
        });
      }
    }

    const { data: properties } = await supabase.from('properties').select('id, price').eq('status', 'Active');
    const { data: users } = await supabase.from('users').select('id').eq('role', 'user');

    if (properties && properties.length >= 2 && users && users.length >= 1) {
      const statuses = ['confirmed', 'active', 'completed', 'pending', 'cancelled'];
      const now = new Date();
      let bookingCreated = 0;
      for (let i = 0; i < 8; i++) {
        const prop = properties[i % properties.length];
        const user = users[i % users.length];
        const tenure = [3, 6, 12][i % 3];
        const status = statuses[i % statuses.length];
        const checkIn = new Date(now);
        checkIn.setDate(checkIn.getDate() + (i + 1) * 14);
        const checkOut = new Date(checkIn);
        checkOut.setMonth(checkOut.getMonth() + tenure);
        const { error } = await supabase.from('bookings').insert({
          id: uuidv4(), user_id: user.id, property_id: prop.id,
          check_in_date: checkIn.toISOString().split('T')[0],
          check_out_date: checkOut.toISOString().split('T')[0],
          tenure_months: tenure, status, total_amount: prop.price * tenure,
          payment_method: 'card',
          payment_status: ['confirmed', 'active', 'completed'].includes(status) ? 'paid' : 'unpaid',
          created_at: new Date(Date.now() - i * 2 * 86400000).toISOString(),
        });
        if (!error) bookingCreated++;
      }
      console.log(`Created ${bookingCreated} sample bookings`);
    }
  }

  console.log(`Admin login: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}\n`);

  // Seed host accounts
  const hostEmail = 'host@7even.homes';
  const { data: existingHost } = await supabase.from('users').select('id').eq('email', hostEmail).single();
  if (!existingHost) {
    const hostId = uuidv4();
    const hash = await bcrypt.hash('Host123!', 12);
    await insertUser({
      id: hostId, email: hostEmail, password_hash: hash,
      full_name: 'Luxury Host', phone: '+234****0001', google_id: null, role: 'host',
    });
    await upsertHostProfile.run({
      id: uuidv4(), user_id: hostId,
      bio: 'Premium property manager with 8+ years of experience in luxury rentals across Port Harcourt.',
    });
    console.log(`Created host account: ${hostEmail} / Host123!`);
  }

  const hostEmail2 = 'landlord@7even.homes';
  const { data: existingHost2 } = await supabase.from('users').select('id').eq('email', hostEmail2).single();
  if (!existingHost2) {
    const hostId2 = uuidv4();
    const hash2 = await bcrypt.hash('Host123!', 12);
    await insertUser({
      id: hostId2, email: hostEmail2, password_hash: hash2,
      full_name: 'Elite Properties Ltd', phone: '+234****0002', google_id: null, role: 'host',
    });
    await upsertHostProfile.run({
      id: uuidv4(), user_id: hostId2,
      bio: 'Boutique property firm specializing in high-end short-let apartments and villas.',
    });
    console.log(`Created host account: ${hostEmail2} / Host123!`);
  }

  // Seed host-owned properties
  const { count: hostPropCount } = await supabase.from('properties')
    .select('*', { count: 'exact', head: true }).not('created_by', 'is', null);
  if (!hostPropCount) {
    const { data: hosts } = await supabase.from('users').select('id, email').eq('role', 'host');
    const hostProps = [
      { title: 'Eagle Island Executive Suite', neighborhood: 'Eagle Island', price: 6500000, type: 'Apartment', beds: 3, baths: 3, sqft: 2400, status: 'Active' },
      { title: 'Rumuokwuta Garden Residence', neighborhood: 'Rumuokwuta', price: 4200000, type: 'House', beds: 4, baths: 4, sqft: 3200, status: 'Active' },
      { title: 'GRA Luxury Penthouse', neighborhood: 'GRA Phase 2', price: 9500000, type: 'Apartment', beds: 4, baths: 4.5, sqft: 4000, status: 'draft' },
      { title: 'Waterlines Studio Loft', neighborhood: 'Waterlines', price: 1800000, type: 'Apartment', beds: 1, baths: 1, sqft: 750, status: 'Active' },
      { title: 'Borokiri Beach Villa', neighborhood: 'Borokiri', price: 7800000, type: 'Villa', beds: 5, baths: 6, sqft: 5000, status: 'Active' },
    ];
    if (hosts) {
      for (let i = 0; i < hostProps.length; i++) {
        const hp = hostProps[i];
        const host = hosts[i % hosts.length];
        const propId = `host-prop-${i + 1}`;
        await insertProperty({
          id: propId, title: hp.title, location: 'Port Harcourt, NG',
          neighborhood: hp.neighborhood, price: hp.price, type: hp.type, status: hp.status,
          beds: hp.beds, baths: hp.baths, sqft: hp.sqft, year_built: 2022,
          rating: 5.0, reviews: 0,
          images: JSON.stringify([
            '/images/ph-penthouse-living.jpg',
            '/images/ph-kitchen-dining.jpg',
            '/images/ph-bedroom-suite.jpg',
          ]),
          host_name: host.email?.split('@')[0] || 'Host',
          host_avatar: '',
          host_is_superhost: i === 0 ? 1 : 0,
          host_duration: '3 years',
          amenities: JSON.stringify(['24/7 Security', 'Furnished', 'Backup Generator', 'Parking']),
          description: `A stunning ${hp.type.toLowerCase()} in the prestigious ${hp.neighborhood} area.`,
          available_date: 'Available Now', lat: 4.8156 + (i * 0.005), lng: 7.0498 + (i * 0.003),
          created_by: host.id,
        });
      }
      console.log(`Created ${hostProps.length} host-owned properties`);
    }
  }
}

seed().catch(console.error);
