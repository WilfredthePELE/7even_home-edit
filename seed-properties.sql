-- ============================================================
-- 7even Homes — SEED SCRIPT (UUID ids, safe & re-runnable)
-- The live properties.id is a UUID, so we generate UUIDs with
-- gen_random_uuid() and link tour scenes by property TITLE.
-- Run in: Supabase Dashboard -> SQL Editor -> New query -> paste -> Run
-- ============================================================

-- Create the two tables the API uses but the base schema forgot (safe if they exist).
CREATE TABLE IF NOT EXISTS platform_settings (
  key TEXT PRIMARY KEY,
  value TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS scenes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id TEXT NOT NULL,
  room_name TEXT NOT NULL,
  image_url TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------
-- PROPERTIES  (UUID ids, status 'approved' to appear publicly)
-- Each row guarded by WHERE NOT EXISTS(title) so re-running is safe.
-- ------------------------------------------------------------
INSERT INTO properties
  (id, title, location, neighborhood, price, type, status, beds, baths, sqft, rating, reviews, images, host_name, host_is_superhost, amenities, description, lat, lng, created_at)
SELECT gen_random_uuid(), 'Skyline Apartment in Old GRA', 'Port Harcourt, NG', 'Old GRA', 135000, 'Apartment', 'approved', 2,2,1100, 4.8,42,
  '["https://picsum.photos/seed/7even-gra/800/600","https://picsum.photos/seed/7even-gra2/800/600"]',
  'Amaka Properties', true,
  '["WiFi","Air Conditioning","24/7 Power","Security","Parking","Furnished"]',
  'Bright 2-bedroom daily shortlet apartment in the heart of Old GRA with steady power, fast WiFi and a secure gated compound. Perfect for executives working in Port Harcourt.',
  4.8243, 7.0312, NOW()
WHERE NOT EXISTS (SELECT 1 FROM properties WHERE title = 'Skyline Apartment in Old GRA');

INSERT INTO properties
  (id, title, location, neighborhood, price, type, status, beds, baths, sqft, rating, reviews, images, host_name, host_is_superhost, amenities, description, lat, lng, created_at)
SELECT gen_random_uuid(), 'Lakeview Villa, Trans Amadi', 'Port Harcourt, NG', 'Trans Amadi', 320000, 'Villa', 'approved', 4,4,2600, 4.9,31,
  '["https://picsum.photos/seed/7even-villa/800/600","https://picsum.photos/seed/7even-villa2/800/600"]',
  'Lakeview Stays', true,
  '["WiFi","Swimming Pool","Generator","Gym","Air Conditioning","Parking","Serviced"]',
  'Spacious 4-bedroom serviced daily shortlet villa with a private pool and garden, minutes from Trans Amadi Industrial Layout.',
  4.8421, 7.0105, NOW() - INTERVAL '1 day'
WHERE NOT EXISTS (SELECT 1 FROM properties WHERE title = 'Lakeview Villa, Trans Amadi');

INSERT INTO properties
  (id, title, location, neighborhood, price, type, status, beds, baths, sqft, rating, reviews, images, host_name, host_is_superhost, amenities, description, lat, lng, created_at)
SELECT gen_random_uuid(), 'Cozy Studio Apartment, Woji', 'Port Harcourt, NG', 'Woji', 85000, 'Apartment', 'approved', 1,1,600, 4.6,58,
  '["https://picsum.photos/seed/7even-woji/800/600"]',
  'Woji Homes', false,
  '["WiFi","Air Conditioning","Kitchenette","Security"]',
  'Compact, well-finished daily shortlet studio in a quiet Woji estate with reliable power.',
  4.8512, 7.0201, NOW() - INTERVAL '2 days'
WHERE NOT EXISTS (SELECT 1 FROM properties WHERE title = 'Cozy Studio Apartment, Woji');

INSERT INTO properties
  (id, title, location, neighborhood, price, type, status, beds, baths, sqft, rating, reviews, images, host_name, host_is_superhost, amenities, description, lat, lng, created_at)
SELECT gen_random_uuid(), 'Garden House, Rumuolaso', 'Port Harcourt, NG', 'Rumuolaso', 195000, 'House', 'approved', 3,3,1900, 4.7,24,
  '["https://picsum.photos/seed/7even-rum/800/600","https://picsum.photos/seed/7even-rum2/800/600"]',
  'Garden Living', true,
  '["WiFi","Generator","Parking","Garden","Security","Furnished"]',
  'Modern 3-bedroom detached daily shortlet house on a green Rumuolaso street with a private garden and ample parking.',
  4.8139, 7.0583, NOW() - INTERVAL '3 days'
WHERE NOT EXISTS (SELECT 1 FROM properties WHERE title = 'Garden House, Rumuolaso');

INSERT INTO properties
  (id, title, location, neighborhood, price, type, status, beds, baths, sqft, rating, reviews, images, host_name, host_is_superhost, amenities, description, lat, lng, created_at)
SELECT gen_random_uuid(), 'Executive Apartment, Old GRA', 'Port Harcourt, NG', 'Old GRA', 160000, 'Apartment', 'approved', 3,2,1400, 4.8,19,
  '["https://picsum.photos/seed/7even-exec/800/600"]',
  'Amaka Properties', true,
  '["WiFi","Air Conditioning","24/7 Power","Security","Parking","Furnished","Balcony"]',
  'Elegant 3-bedroom daily shortlet apartment with a balcony view of Old GRA. Quiet, secure, and fully serviced.',
  4.8271, 7.0348, NOW() - INTERVAL '4 days'
WHERE NOT EXISTS (SELECT 1 FROM properties WHERE title = 'Executive Apartment, Old GRA');

INSERT INTO properties
  (id, title, location, neighborhood, price, type, status, beds, baths, sqft, rating, reviews, images, host_name, host_is_superhost, amenities, description, lat, lng, created_at)
SELECT gen_random_uuid(), 'Family Villa, Peter Odili Road', 'Port Harcourt, NG', 'Peter Odili Road', 295000, 'Villa', 'approved', 5,5,3000, 4.9,12,
  '["https://picsum.photos/seed/7even-pet/800/600","https://picsum.photos/seed/7even-pet2/800/600"]',
  'Lakeview Stays', true,
  '["WiFi","Swimming Pool","Generator","Gym","Air Conditioning","Parking","Serviced","Garden"]',
  'Large 5-bedroom shortlet villa on Peter Odili Road with pool, gym and full daily service.',
  4.8519, 7.0412, NOW() - INTERVAL '5 days'
WHERE NOT EXISTS (SELECT 1 FROM properties WHERE title = 'Family Villa, Peter Odili Road');

-- ------------------------------------------------------------
-- 360 TOUR SCENES for the Old GRA Skyline apartment (linked by title)
-- ------------------------------------------------------------
INSERT INTO scenes (id, property_id, room_name, image_url, sort_order)
SELECT gen_random_uuid(), p.id, 'Living Room', 'https://picsum.photos/seed/7even-tour1/800/600', 1
FROM properties p WHERE p.title = 'Skyline Apartment in Old GRA'
  AND NOT EXISTS (SELECT 1 FROM scenes s WHERE s.property_id = p.id AND s.room_name = 'Living Room');

INSERT INTO scenes (id, property_id, room_name, image_url, sort_order)
SELECT gen_random_uuid(), p.id, 'Master Bedroom', 'https://picsum.photos/seed/7even-tour2/800/600', 2
FROM properties p WHERE p.title = 'Skyline Apartment in Old GRA'
  AND NOT EXISTS (SELECT 1 FROM scenes s WHERE s.property_id = p.id AND s.room_name = 'Master Bedroom');

INSERT INTO scenes (id, property_id, room_name, image_url, sort_order)
SELECT gen_random_uuid(), p.id, 'Kitchen', 'https://picsum.photos/seed/7even-tour3/800/600', 3
FROM properties p WHERE p.title = 'Skyline Apartment in Old GRA'
  AND NOT EXISTS (SELECT 1 FROM scenes s WHERE s.property_id = p.id AND s.room_name = 'Kitchen');

-- ------------------------------------------------------------
-- PLATFORM SETTINGS (Eve the concierge reads these)
-- ------------------------------------------------------------
INSERT INTO platform_settings (key, value) VALUES
  ('welcome_message', 'Welcome to 7even Homes — curated daily shortlets across Port Harcourt. How can I help you book your stay?'),
  ('about_text', '7even Homes connects guests with verified serviced shortlet apartments, villas and houses in Port Harcourt, Nigeria, billed per day.'),
  ('booking_terms', 'Daily shortlet stays from 1 to 90 days. Refundable caution deposit and 7.5% service fee apply. 24/7 power, housekeeping, and security inclusive on serviced units.'),
  ('phone_primary', '+234 801 234 5678'),
  ('email_support', 'hello@7evenhomes.com'),
  ('office_hours', 'Mon-Sat, 9:00 - 18:00 WAT')
ON CONFLICT (key) DO NOTHING;

-- ------------------------------------------------------------
-- Verify
-- ------------------------------------------------------------
SELECT id, title, neighborhood, type, price, status FROM properties ORDER BY created_at DESC;
SELECT key, value FROM platform_settings ORDER BY key;
SELECT property_id, room_name FROM scenes ORDER BY sort_order;
