-- ============================================================================
-- 7even Homes — Complete Idempotent Database Setup & Live Sync Script
-- Safe for BOTH fresh databases AND existing Supabase projects (preserves data).
-- Run once in: Supabase Dashboard -> SQL Editor -> New query -> Paste -> Run
-- ============================================================================

SET search_path = public, extensions;

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ============================================================================
-- 1. USERS (Accounts, Google OAuth, Avatars & Verification Credentials)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT,
  full_name TEXT NOT NULL DEFAULT '',
  phone TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  nationality TEXT NOT NULL DEFAULT '',
  occupation TEXT NOT NULL DEFAULT '',
  id_type TEXT NOT NULL DEFAULT '',
  id_number TEXT NOT NULL DEFAULT '',
  emergency_contact_name TEXT NOT NULL DEFAULT '',
  emergency_contact_phone TEXT NOT NULL DEFAULT '',
  google_id TEXT UNIQUE,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'host', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.users ADD COLUMN IF NOT EXISTS phone TEXT DEFAULT '';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS avatar_url TEXT DEFAULT '';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS bio TEXT NOT NULL DEFAULT '';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS address TEXT NOT NULL DEFAULT '';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS city TEXT NOT NULL DEFAULT '';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS nationality TEXT NOT NULL DEFAULT '';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS occupation TEXT NOT NULL DEFAULT '';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS id_type TEXT NOT NULL DEFAULT '';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS id_number TEXT NOT NULL DEFAULT '';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS emergency_contact_name TEXT NOT NULL DEFAULT '';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS emergency_contact_phone TEXT NOT NULL DEFAULT '';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS google_id TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- ============================================================================
-- 2. PROPERTIES (Supports existing UUID primary key OR fresh TEXT primary key)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.properties (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT 'Port Harcourt, NG',
  neighborhood TEXT NOT NULL DEFAULT '',
  price NUMERIC(14,2) NOT NULL DEFAULT 0,
  type TEXT NOT NULL DEFAULT 'Apartment',
  status TEXT NOT NULL DEFAULT 'draft',
  beds REAL NOT NULL DEFAULT 1,
  baths REAL NOT NULL DEFAULT 1,
  sqft INTEGER NOT NULL DEFAULT 500,
  year_built INTEGER,
  rating REAL NOT NULL DEFAULT 5.0,
  reviews INTEGER NOT NULL DEFAULT 0,
  images TEXT NOT NULL DEFAULT '[]',
  host_name TEXT NOT NULL DEFAULT '',
  host_avatar TEXT NOT NULL DEFAULT '',
  host_is_superhost BOOLEAN NOT NULL DEFAULT FALSE,
  host_duration TEXT NOT NULL DEFAULT '',
  amenities TEXT NOT NULL DEFAULT '[]',
  description TEXT NOT NULL DEFAULT '',
  available_date TEXT NOT NULL DEFAULT 'Available Now',
  lat REAL NOT NULL DEFAULT 4.8156,
  lng REAL NOT NULL DEFAULT 7.0498,
  created_by UUID REFERENCES public.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_properties_status ON public.properties(status);
CREATE INDEX IF NOT EXISTS idx_properties_type ON public.properties(type);
CREATE INDEX IF NOT EXISTS idx_properties_created_by ON public.properties(created_by);

-- ============================================================================
-- 3. BOOKINGS (Upgrades legacy monthly columns cleanly, zero data loss)
-- ============================================================================
DO $$
DECLARE prop_id_type text;
BEGIN
  SELECT data_type INTO prop_id_type
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'properties' AND column_name = 'id';

  IF to_regclass('public.bookings') IS NULL THEN
    IF prop_id_type = 'uuid' THEN
      EXECUTE '
        CREATE TABLE public.bookings (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID NOT NULL REFERENCES public.users(id),
          property_id UUID NOT NULL REFERENCES public.properties(id),
          check_in_date TEXT NOT NULL,
          check_out_date TEXT,
          tenure_months INTEGER NOT NULL DEFAULT 1,
          status TEXT NOT NULL DEFAULT ''pending'',
          total_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
          payment_method TEXT DEFAULT ''card'',
          payment_status TEXT DEFAULT ''unpaid'',
          request_key TEXT,
          hold_expires_at TIMESTAMPTZ,
          stripe_session_id TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )';
    ELSE
      EXECUTE '
        CREATE TABLE public.bookings (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID NOT NULL REFERENCES public.users(id),
          property_id TEXT NOT NULL REFERENCES public.properties(id),
          check_in_date TEXT NOT NULL,
          check_out_date TEXT,
          tenure_months INTEGER NOT NULL DEFAULT 1,
          status TEXT NOT NULL DEFAULT ''pending'',
          total_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
          payment_method TEXT DEFAULT ''card'',
          payment_status TEXT DEFAULT ''unpaid'',
          request_key TEXT,
          hold_expires_at TIMESTAMPTZ,
          stripe_session_id TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )';
    END IF;
  END IF;
END $$;

ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS check_in_date TEXT;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS check_out_date TEXT;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS tenure_months INTEGER NOT NULL DEFAULT 1;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS total_amount NUMERIC(14,2) NOT NULL DEFAULT 0;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS payment_method TEXT DEFAULT 'card';
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'unpaid';
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS request_key TEXT;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS hold_expires_at TIMESTAMPTZ;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS stripe_session_id TEXT;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE public.bookings ALTER COLUMN total_amount TYPE NUMERIC(14,2);

CREATE INDEX IF NOT EXISTS idx_bookings_user ON public.bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_property ON public.bookings(property_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON public.bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_created ON public.bookings(created_at);
CREATE UNIQUE INDEX IF NOT EXISTS bookings_request_unique ON public.bookings(user_id, request_key);
CREATE UNIQUE INDEX IF NOT EXISTS bookings_stripe_unique ON public.bookings(stripe_session_id) WHERE stripe_session_id IS NOT NULL;

-- ============================================================================
-- 4. SUPPORTING & MESSAGING TABLES (Adaptive property_id type)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.admin_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES public.users(id),
  action TEXT NOT NULL,
  target_type TEXT,
  target_id TEXT,
  details TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_admin_logs_admin ON public.admin_logs(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_logs_created ON public.admin_logs(created_at);

CREATE TABLE IF NOT EXISTS public.host_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.users(id),
  bio TEXT DEFAULT '',
  id_verified BOOLEAN NOT NULL DEFAULT FALSE,
  phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
  response_rate REAL DEFAULT 100,
  response_time TEXT DEFAULT 'Within a few hours',
  acceptance_rate REAL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.host_profiles ADD COLUMN IF NOT EXISTS acceptance_rate REAL DEFAULT 100;

CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  guest_id UUID NOT NULL REFERENCES public.users(id),
  host_id UUID NOT NULL REFERENCES public.users(id),
  subject TEXT NOT NULL DEFAULT '',
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL;
ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS subject TEXT NOT NULL DEFAULT '';
ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'conversations' AND column_name = 'property_id'
  ) THEN
    ALTER TABLE public.conversations ALTER COLUMN property_id DROP NOT NULL;
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_conversations_host ON public.conversations(host_id);
CREATE INDEX IF NOT EXISTS idx_conversations_guest ON public.conversations(guest_id);
CREATE INDEX IF NOT EXISTS idx_conversations_booking ON public.conversations(booking_id);

CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.users(id),
  content TEXT NOT NULL DEFAULT '',
  read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON public.messages(conversation_id);

CREATE TABLE IF NOT EXISTS public.payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id UUID NOT NULL REFERENCES public.users(id),
  amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  period_start TEXT NOT NULL,
  period_end TEXT NOT NULL,
  booking_ids TEXT DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.payouts ADD COLUMN IF NOT EXISTS booking_ids TEXT DEFAULT '[]';
CREATE INDEX IF NOT EXISTS idx_payouts_host ON public.payouts(host_id);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id),
  type TEXT NOT NULL DEFAULT 'system',
  title TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  reference_type TEXT DEFAULT '',
  reference_id TEXT DEFAULT '',
  read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON public.notifications(read);

CREATE TABLE IF NOT EXISTS public.platform_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT,
  email TEXT,
  phone TEXT,
  message TEXT,
  source TEXT,
  property_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'new';

DO $$
DECLARE prop_id_type text; ref_sql text;
BEGIN
  SELECT data_type INTO prop_id_type
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'properties' AND column_name = 'id';

  ref_sql := CASE WHEN prop_id_type = 'uuid' THEN 'UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE'
                  ELSE 'TEXT NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE' END;

  EXECUTE format('
    CREATE TABLE IF NOT EXISTS public.reviews (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      property_id %s,
      user_id UUID NOT NULL REFERENCES public.users(id),
      rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
      comment TEXT DEFAULT '''',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )', ref_sql);

  EXECUTE format('
    CREATE TABLE IF NOT EXISTS public.blocked_dates (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      property_id %s,
      date TEXT NOT NULL,
      reason TEXT DEFAULT '''',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE(property_id, date)
    )', ref_sql);

  EXECUTE format('
    CREATE TABLE IF NOT EXISTS public.property_videos (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      property_id %s,
      url TEXT NOT NULL,
      thumbnail_url TEXT DEFAULT '''',
      title TEXT DEFAULT '''',
      duration INTEGER DEFAULT 0,
      file_size INTEGER DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )', ref_sql);

  EXECUTE format('
    CREATE TABLE IF NOT EXISTS public.moderation_logs (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      admin_id UUID NOT NULL REFERENCES public.users(id),
      property_id %s,
      action TEXT NOT NULL,
      reason TEXT DEFAULT '''',
      notes TEXT DEFAULT '''',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )', ref_sql);

  EXECUTE format('
    CREATE TABLE IF NOT EXISTS public.property_rules (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      property_id %s,
      check_in_time TEXT DEFAULT ''14:00'',
      check_out_time TEXT DEFAULT ''12:00'',
      max_guests INTEGER DEFAULT 4,
      smoking_allowed BOOLEAN NOT NULL DEFAULT FALSE,
      pets_allowed BOOLEAN NOT NULL DEFAULT FALSE,
      parties_allowed BOOLEAN NOT NULL DEFAULT FALSE,
      quiet_hours_start TEXT DEFAULT ''22:00'',
      quiet_hours_end TEXT DEFAULT ''07:00'',
      additional_rules TEXT DEFAULT ''[]'',
      cleaning_fee INTEGER DEFAULT 0,
      security_deposit INTEGER DEFAULT 0,
      min_nights INTEGER DEFAULT 1,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )', ref_sql);

  EXECUTE format('
    CREATE TABLE IF NOT EXISTS public.property_images (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      property_id %s,
      url TEXT NOT NULL,
      is_primary BOOLEAN NOT NULL DEFAULT FALSE,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )', ref_sql);

  EXECUTE format('
    CREATE TABLE IF NOT EXISTS public.scenes (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      property_id %s,
      room_name TEXT NOT NULL,
      image_url TEXT NOT NULL DEFAULT '''',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )', ref_sql);
END $$;

CREATE INDEX IF NOT EXISTS idx_reviews_property ON public.reviews(property_id);
CREATE INDEX IF NOT EXISTS idx_blocked_dates_property ON public.blocked_dates(property_id);
CREATE INDEX IF NOT EXISTS idx_property_videos_property ON public.property_videos(property_id);
CREATE INDEX IF NOT EXISTS idx_moderation_logs_property ON public.moderation_logs(property_id);
CREATE INDEX IF NOT EXISTS idx_moderation_logs_admin ON public.moderation_logs(admin_id);
CREATE INDEX IF NOT EXISTS idx_property_rules_property ON public.property_rules(property_id);
CREATE INDEX IF NOT EXISTS idx_property_images_property ON public.property_images(property_id);
CREATE INDEX IF NOT EXISTS scenes_property_idx ON public.scenes(property_id);

-- ============================================================================
-- 5. CATALOG & DASHBOARD INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_catalog_recent ON public.properties(created_at DESC, id DESC) WHERE status IN ('approved', 'Active');
CREATE INDEX IF NOT EXISTS idx_catalog_price ON public.properties(price, id) WHERE status IN ('approved', 'Active');
CREATE INDEX IF NOT EXISTS idx_catalog_rating ON public.properties(rating DESC, id DESC) WHERE status IN ('approved', 'Active');
CREATE INDEX IF NOT EXISTS idx_catalog_title_search ON public.properties USING gin(title gin_trgm_ops) WHERE status IN ('approved', 'Active');
CREATE INDEX IF NOT EXISTS idx_catalog_location_search ON public.properties USING gin(location gin_trgm_ops) WHERE status IN ('approved', 'Active');
CREATE INDEX IF NOT EXISTS idx_catalog_area_search ON public.properties USING gin(neighborhood gin_trgm_ops) WHERE status IN ('approved', 'Active');
CREATE INDEX IF NOT EXISTS idx_properties_host_recent ON public.properties(created_by, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_property_recent ON public.bookings(property_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_guest_recent ON public.bookings(user_id, created_at DESC, id);

-- ============================================================================
-- 6. BOOKING INTEGRITY, DAILY SHORTLET RPCs & HOST DASHBOARD RPC
-- ============================================================================
CREATE OR REPLACE FUNCTION public.booking_quote(p_property_id text, p_check_in text, p_months integer)
RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE p public.properties; start_date date; end_date date; subtotal numeric; total numeric; available boolean;
BEGIN
  IF p_check_in !~ '^\d{4}-\d{2}-\d{2}$' OR p_months < 1 OR p_months > 24 OR p_months IS NULL THEN RAISE EXCEPTION 'Invalid stay'; END IF;
  start_date := p_check_in::date;
  IF start_date < (now() AT TIME ZONE 'Africa/Lagos')::date THEN RAISE EXCEPTION 'Check-in is in the past'; END IF;
  end_date := (start_date + make_interval(months => p_months))::date;
  SELECT * INTO p FROM properties WHERE id::text = p_property_id;
  IF NOT FOUND OR p.status NOT IN ('approved', 'Active') THEN RAISE EXCEPTION 'Property unavailable'; END IF;
  subtotal := p.price::numeric * p_months;
  total := subtotal + round(subtotal * .05, 2) * 2 + round(subtotal * .1, 2) + 150000;
  SELECT NOT EXISTS(SELECT 1 FROM bookings b WHERE b.property_id::text = p_property_id
    AND b.status IN ('pending', 'confirmed', 'active')
    AND (b.status <> 'pending' OR b.payment_status = 'paid' OR b.hold_expires_at IS NULL OR b.hold_expires_at > now())
    AND b.check_in_date::date < end_date AND b.check_out_date::date > start_date)
    AND NOT EXISTS(SELECT 1 FROM blocked_dates d WHERE d.property_id::text = p_property_id AND d.date::date >= start_date AND d.date::date < end_date)
    INTO available;
  RETURN jsonb_build_object('available', available, 'checkIn', start_date, 'checkOut', end_date, 'months', p_months, 'currency', 'NGN',
    'subtotal', subtotal, 'fees', jsonb_build_object('legal', round(subtotal * .05, 2), 'agency', round(subtotal * .05, 2), 'caution', round(subtotal * .1, 2), 'service', 150000), 'total', total);
END $$;

CREATE OR REPLACE FUNCTION public.daily_booking_quote(p_property_id text, p_check_in text, p_days integer)
RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE p public.properties; start_date date; end_date date; subtotal numeric; service_fee numeric; caution_fee numeric; total numeric; available boolean;
BEGIN
  IF p_check_in !~ '^\d{4}-\d{2}-\d{2}$' OR p_days < 1 OR p_days > 365 OR p_days IS NULL THEN RAISE EXCEPTION 'Invalid stay duration'; END IF;
  start_date := p_check_in::date;
  IF start_date < (now() AT TIME ZONE 'Africa/Lagos')::date THEN RAISE EXCEPTION 'Check-in is in the past'; END IF;
  end_date := (start_date + p_days)::date;
  SELECT * INTO p FROM properties WHERE id::text = p_property_id;
  IF NOT FOUND OR p.status NOT IN ('approved', 'Active') THEN RAISE EXCEPTION 'Property unavailable'; END IF;
  subtotal := p.price::numeric * p_days;
  service_fee := round(subtotal * 0.075, 2);
  caution_fee := round(subtotal * 0.10, 2);
  total := subtotal + service_fee + caution_fee;
  SELECT NOT EXISTS(SELECT 1 FROM bookings b WHERE b.property_id::text = p_property_id
    AND b.status IN ('pending', 'confirmed', 'active')
    AND (b.status <> 'pending' OR b.payment_status = 'paid' OR b.hold_expires_at IS NULL OR b.hold_expires_at > now())
    AND b.check_in_date::date < end_date AND b.check_out_date::date > start_date)
    AND NOT EXISTS(SELECT 1 FROM blocked_dates d WHERE d.property_id::text = p_property_id AND d.date::date >= start_date AND d.date::date < end_date)
    INTO available;
  RETURN jsonb_build_object(
    'available', available,
    'checkIn', start_date,
    'checkOut', end_date,
    'days', p_days,
    'currency', 'NGN',
    'subtotal', subtotal,
    'fees', jsonb_build_object('service', service_fee, 'caution', caution_fee),
    'total', total
  );
END $$;

CREATE OR REPLACE FUNCTION public.guard_reservation_overlap() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  PERFORM id FROM properties WHERE id = NEW.property_id FOR UPDATE;
  IF TG_TABLE_NAME = 'bookings' THEN
    IF NEW.check_in_date IS NULL OR NEW.check_out_date IS NULL OR NEW.check_out_date::date <= NEW.check_in_date::date THEN RAISE EXCEPTION 'Invalid booking dates'; END IF;
    IF NEW.status IN ('pending', 'confirmed', 'active') AND (NEW.status <> 'pending' OR NEW.payment_status = 'paid' OR NEW.hold_expires_at IS NULL OR NEW.hold_expires_at > now()) THEN
      IF EXISTS(SELECT 1 FROM bookings b WHERE b.property_id = NEW.property_id AND b.id <> NEW.id
        AND b.status IN ('pending', 'confirmed', 'active') AND (b.status <> 'pending' OR b.payment_status = 'paid' OR b.hold_expires_at IS NULL OR b.hold_expires_at > now())
        AND b.check_in_date::date < NEW.check_out_date::date AND b.check_out_date::date > NEW.check_in_date::date)
        OR EXISTS(SELECT 1 FROM blocked_dates d WHERE d.property_id = NEW.property_id AND d.date::date >= NEW.check_in_date::date AND d.date::date < NEW.check_out_date::date)
      THEN RAISE EXCEPTION 'Dates unavailable'; END IF;
    END IF;
  ELSE
    IF EXISTS(SELECT 1 FROM bookings b WHERE b.property_id = NEW.property_id AND b.status IN ('pending', 'confirmed', 'active')
      AND (b.status <> 'pending' OR b.payment_status = 'paid' OR b.hold_expires_at IS NULL OR b.hold_expires_at > now())
      AND b.check_in_date::date <= NEW.date::date AND b.check_out_date::date > NEW.date::date) THEN RAISE EXCEPTION 'Dates already reserved'; END IF;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS booking_overlap_guard ON public.bookings;
CREATE TRIGGER booking_overlap_guard BEFORE INSERT OR UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.guard_reservation_overlap();
DROP TRIGGER IF EXISTS blocked_overlap_guard ON public.blocked_dates;
CREATE TRIGGER blocked_overlap_guard BEFORE INSERT OR UPDATE ON public.blocked_dates FOR EACH ROW EXECUTE FUNCTION public.guard_reservation_overlap();

CREATE OR REPLACE FUNCTION public.reserve_booking(p_user_id uuid, p_property_id text, p_check_in text, p_months integer, p_request_key text)
RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE b public.bookings; p public.properties; q jsonb;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':' || p_request_key, 0));
  SELECT * INTO b FROM bookings WHERE user_id = p_user_id AND request_key = p_request_key;
  IF FOUND THEN
    IF b.property_id::text <> p_property_id OR b.check_in_date <> p_check_in OR b.tenure_months <> p_months THEN RAISE EXCEPTION 'Request identifier reused'; END IF;
    RETURN to_jsonb(b);
  END IF;
  SELECT * INTO p FROM properties WHERE id::text = p_property_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Property unavailable'; END IF;
  q := booking_quote(p_property_id, p_check_in, p_months);
  IF NOT (q->>'available')::boolean THEN RAISE EXCEPTION 'Dates unavailable'; END IF;
  INSERT INTO bookings(id, user_id, property_id, check_in_date, check_out_date, tenure_months, status, total_amount, payment_method, payment_status, request_key, hold_expires_at)
  VALUES(gen_random_uuid(), p_user_id, p.id, p_check_in, q->>'checkOut', p_months, 'pending', (q->>'total')::numeric, 'card', 'unpaid', p_request_key, now() + interval '35 minutes') RETURNING * INTO b;
  IF p.created_by IS NOT NULL THEN
    INSERT INTO notifications(user_id, type, title, body, reference_type, reference_id)
    VALUES(p.created_by, 'booking_request', 'New reservation request', 'Payment is pending.', 'booking', b.id::text);
  END IF;
  RETURN to_jsonb(b);
END $$;

CREATE OR REPLACE FUNCTION public.reserve_daily_booking(p_user_id uuid, p_property_id text, p_check_in text, p_days integer, p_request_key text)
RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE b public.bookings; p public.properties; q jsonb;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':' || p_request_key, 0));
  SELECT * INTO b FROM bookings WHERE user_id = p_user_id AND request_key = p_request_key;
  IF FOUND THEN
    IF b.property_id::text <> p_property_id OR b.check_in_date <> p_check_in OR b.tenure_months <> p_days THEN RAISE EXCEPTION 'Request identifier reused'; END IF;
    RETURN to_jsonb(b);
  END IF;
  SELECT * INTO p FROM properties WHERE id::text = p_property_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Property unavailable'; END IF;
  q := daily_booking_quote(p_property_id, p_check_in, p_days);
  IF NOT (q->>'available')::boolean THEN RAISE EXCEPTION 'Dates unavailable'; END IF;
  INSERT INTO bookings(id, user_id, property_id, check_in_date, check_out_date, tenure_months, status, total_amount, payment_method, payment_status, request_key, hold_expires_at)
  VALUES(gen_random_uuid(), p_user_id, p.id, p_check_in, q->>'checkOut', p_days, 'pending', (q->>'total')::numeric, 'card', 'unpaid', p_request_key, now() + interval '35 minutes')
  RETURNING * INTO b;
  IF p.created_by IS NOT NULL THEN
    INSERT INTO notifications(user_id, type, title, body, reference_type, reference_id)
    VALUES(p.created_by, 'booking_request', 'New shortlet reservation request', 'Payment is pending.', 'booking', b.id::text);
  END IF;
  RETURN to_jsonb(b);
END $$;

CREATE OR REPLACE FUNCTION public.confirm_booking_payment(p_booking_id uuid, p_session_id text, p_amount bigint)
RETURNS void LANGUAGE plpgsql SET search_path = public AS $$
DECLARE b public.bookings; p public.properties;
BEGIN
  SELECT * INTO b FROM bookings WHERE id = p_booking_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Payment mismatch'; END IF;
  SELECT * INTO p FROM properties WHERE id = b.property_id FOR UPDATE;
  SELECT * INTO b FROM bookings WHERE id = p_booking_id FOR UPDATE;
  IF NOT FOUND OR round(b.total_amount * 100) <> p_amount OR (b.stripe_session_id IS NOT NULL AND b.stripe_session_id <> p_session_id) THEN RAISE EXCEPTION 'Payment mismatch'; END IF;
  IF b.payment_status = 'paid' THEN RETURN; END IF;
  IF b.status <> 'pending' THEN RAISE EXCEPTION 'Reservation requires payment reconciliation'; END IF;
  UPDATE bookings SET status = 'confirmed', payment_status = 'paid', stripe_session_id = p_session_id, updated_at = now() WHERE id = p_booking_id;
  INSERT INTO notifications(user_id, type, title, body, reference_type, reference_id)
  VALUES(b.user_id, 'payment_success', 'Reservation confirmed', 'Your payment has been verified.', 'booking', b.id::text);
END $$;

CREATE OR REPLACE FUNCTION public.host_dashboard_summary(p_host_id uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
WITH owned AS (SELECT id, status FROM properties WHERE created_by = p_host_id),
stays AS (SELECT b.* FROM bookings b JOIN owned p ON p.id = b.property_id),
months AS (
 SELECT to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM') AS month_key, count(*) AS booking_count,
 coalesce(sum(total_amount) FILTER(WHERE payment_status = 'paid'), 0) revenue
 FROM stays WHERE created_at >= (date_trunc('month', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC') - interval '11 months'
 GROUP BY 1 ORDER BY 1 DESC
), recent AS (
 SELECT b.id, b.status, b.total_amount, b.created_at, jsonb_build_object('title', p.title) properties, jsonb_build_object('full_name', u.full_name) users
 FROM stays b JOIN properties p ON p.id = b.property_id JOIN users u ON u.id = b.user_id
 ORDER BY b.created_at DESC, b.id DESC LIMIT 5
)
SELECT jsonb_build_object(
 'totalProperties', (SELECT count(*) FROM owned),
 'activeProperties', (SELECT count(*) FROM owned WHERE status IN ('approved', 'Active')),
 'totalBookings', (SELECT count(*) FROM stays),
 'pendingBookings', (SELECT count(*) FROM stays WHERE status = 'pending'),
 'monthlyEarnings', (SELECT coalesce(sum(total_amount), 0) FROM stays WHERE payment_status = 'paid' AND created_at >= date_trunc('month', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC' AND created_at < (date_trunc('month', now() AT TIME ZONE 'UTC') + interval '1 month') AT TIME ZONE 'UTC'),
 'monthlyBookings', coalesce((SELECT jsonb_agg(jsonb_build_object('month', month_key, 'count', booking_count) ORDER BY month_key DESC) FROM months), '[]'::jsonb),
 'monthlyRevenue', coalesce((SELECT jsonb_agg(jsonb_build_object('month', month_key, 'revenue', revenue) ORDER BY month_key DESC) FROM months), '[]'::jsonb),
 'recentBookings', coalesce((SELECT jsonb_agg(to_jsonb(recent)) FROM recent), '[]'::jsonb)
);
$$;

-- ============================================================================
-- 7. ROW LEVEL SECURITY & STORAGE BUCKETS
-- ============================================================================
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY[
    'users','properties','bookings','admin_logs','host_profiles','reviews',
    'conversations','messages','blocked_dates','payouts','notifications',
    'property_videos','moderation_logs','property_rules','property_images',
    'scenes','platform_settings','leads'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
  END LOOP;
END $$;

GRANT SELECT ON public.properties TO anon, authenticated;
DROP POLICY IF EXISTS approved_properties_public ON public.properties;
CREATE POLICY approved_properties_public ON public.properties AS RESTRICTIVE FOR SELECT TO anon, authenticated USING (status IN ('approved', 'Active'));
DROP POLICY IF EXISTS approved_properties_select ON public.properties;
CREATE POLICY approved_properties_select ON public.properties FOR SELECT TO anon, authenticated USING (status IN ('approved', 'Active'));

REVOKE ALL ON FUNCTION public.booking_quote(text, text, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.daily_booking_quote(text, text, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.reserve_booking(uuid, text, text, integer, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.reserve_daily_booking(uuid, text, text, integer, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.confirm_booking_payment(uuid, text, bigint) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.host_dashboard_summary(uuid) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
  public.booking_quote(text, text, integer),
  public.daily_booking_quote(text, text, integer),
  public.reserve_booking(uuid, text, text, integer, text),
  public.reserve_daily_booking(uuid, text, text, integer, text),
  public.confirm_booking_payment(uuid, text, bigint),
  public.host_dashboard_summary(uuid)
TO service_role;

INSERT INTO storage.buckets(id, name, public, file_size_limit, allowed_mime_types) VALUES
  ('property-images', 'property-images', true, 4194304, ARRAY['image/jpeg','image/png','image/webp','image/gif']),
  ('property-tours', 'property-tours', true, 4194304, ARRAY['video/mp4','video/webm','video/quicktime'])
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 8. DAILY SHORTLETS SYNC & SETTINGS (Non-destructive)
-- ============================================================================
UPDATE public.properties
SET price = 160000,
    status = 'Active',
    images = '["/images/ph-executive-apartment.jpg","/images/ph-penthouse-living.jpg","/images/ph-kitchen-dining.jpg","/images/ph-bedroom-suite.jpg","/images/ph-spa-bathroom.jpg"]',
    description = 'Elegant 3-bedroom daily shortlet apartment with a balcony view of Old GRA. Quiet, secure, and fully serviced.'
WHERE title = 'Executive Apartment, Old GRA'
  AND price = 5100000;

DO $$
DECLARE prop_id_type text;
BEGIN
  SELECT data_type INTO prop_id_type
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'properties' AND column_name = 'id';

  IF prop_id_type = 'uuid' THEN
    INSERT INTO public.properties (id, title, location, neighborhood, price, type, status, beds, baths, sqft, year_built, rating, reviews, images, host_name, host_is_superhost, host_duration, amenities, description, lat, lng)
    SELECT gen_random_uuid(), v.title, 'Port Harcourt, NG', v.neighborhood, v.price, v.type, 'Active', v.beds, v.baths, v.sqft, v.year_built, 5.0, 4, v.images, v.host_name, v.is_super, v.host_dur, v.amenities, v.description, v.lat, v.lng
    FROM (VALUES
      ('The Platinum Penthouse', 'Old GRA', 280000, 'Apartment', 3, 3.5, 3200, 2023, '["/images/ph-penthouse-living.jpg","/images/ph-kitchen-dining.jpg","/images/ph-bedroom-suite.jpg","/images/ph-spa-bathroom.jpg","/images/ph-courtyard-terrace.jpg"]', 'Elena Vance', true, '4 years', '["Private Elevator","Wifi","AC","24/7 Concierge","Security","Parking"]', 'A bespoke shortlet penthouse within the heart of Old GRA, available for daily executive stays.', 4.8156, 7.0123),
      ('Riviera Lagoon Manor', 'Peter Odili', 450000, 'Villa', 6, 8, 8500, 2021, '["/images/ph-waterfront-villa.jpg","/images/ph-courtyard-terrace.jpg","/images/ph-kitchen-dining.jpg","/images/ph-bedroom-suite.jpg","/images/ph-spa-bathroom.jpg"]', 'Jameson Locke', true, '8 years', '["Pool","Wifi","Generator","Gym","Parking","Security"]', 'Commanding a premier position along the exclusive waterfront corridor of Peter Odili Road, curated for daily shortlet getaways.', 4.8256, 7.0423),
      ('The Trans-Amadi Royal Assets', 'Trans Amadi', 340000, 'House', 5, 4.5, 5200, 2015, '["/images/ph-duplex-exterior.jpg","/images/ph-penthouse-living.jpg","/images/ph-kitchen-dining.jpg","/images/ph-bedroom-suite.jpg","/images/ph-spa-bathroom.jpg"]', 'Sarah Whitaker', false, '2 years', '["Security","Parking","Generator","Wifi","AC"]', 'A distinguished serviced residence situated within a tranquil residential pocket of Trans Amadi with daily shortlet flexibility.', 4.8106, 7.0523),
      ('Gravity Heights Executive Suites', 'GRA Phase 2', 145000, 'Apartment', 2, 2, 1800, 2022, '["/images/ph-executive-apartment.jpg","/images/ph-kitchen-dining.jpg","/images/ph-bedroom-suite.jpg","/images/ph-spa-bathroom.jpg","/images/ph-modern-loft.jpg"]', 'Michael Chen', true, '5 years', '["Gym","Parking","Wifi","AC","Security"]', 'Modern, minimalist daily shortlet living in GRA Phase 2 designed for professionals who value efficiency and quiet access.', 4.8056, 7.0223),
      ('The Orchard Heritage Villa', 'Woji', 310000, 'Villa', 5, 6, 6000, 2018, '["/images/ph-courtyard-terrace.jpg","/images/ph-waterfront-villa.jpg","/images/ph-kitchen-dining.jpg","/images/ph-bedroom-suite.jpg","/images/ph-spa-bathroom.jpg"]', 'Jessica Alade', false, '3 years', '["Pool","Generator","Wifi","Parking","Security"]', 'A lush serviced shortlet retreat in Woji offering private courtyard lounging and landscaped gardens.', 4.8356, 7.0623),
      ('D-Line Metropolitan Lofts', 'D-Line', 95000, 'Apartment', 1, 1.5, 950, 2024, '["/images/ph-modern-loft.jpg","/images/ph-executive-apartment.jpg","/images/ph-kitchen-dining.jpg","/images/ph-bedroom-suite.jpg","/images/ph-spa-bathroom.jpg"]', 'Marcus Graham', true, '1 year', '["Wifi","AC","Security","Parking"]', 'Sun-filled urban daily lofts in D-Line crafted for remote founders and visiting executives.', 4.7956, 7.0123),
      ('Ada George Sanctuary House', 'Ada George', 185000, 'House', 4, 4, 3800, 2019, '["/images/ph-duplex-exterior.jpg","/images/ph-courtyard-terrace.jpg","/images/ph-kitchen-dining.jpg","/images/ph-bedroom-suite.jpg","/images/ph-spa-bathroom.jpg"]', 'Angela Briggs', false, '6 years', '["Parking","Security","Generator","AC"]', 'A family-centric daily shortlet duplex located in a serene Ada George cul-de-sac.', 4.8456, 6.9823),
      ('Rainbow Town Vista Apartment', 'Rainbow Town', 130000, 'Apartment', 3, 3, 2200, 2020, '["/images/ph-penthouse-living.jpg","/images/ph-modern-loft.jpg","/images/ph-kitchen-dining.jpg","/images/ph-bedroom-suite.jpg","/images/ph-spa-bathroom.jpg"]', 'Victor Kene', false, '4 years', '["Wifi","AC","Security","Parking"]', 'Strategic daily shortlet living in Rainbow Town with fast access to business hubs.', 4.8356, 7.0523),
      ('Eliozu Modern Residence', 'Eliozu', 165000, 'House', 4, 4, 3400, 2022, '["/images/hero-bg.jpg","/images/ph-duplex-exterior.jpg","/images/ph-kitchen-dining.jpg","/images/ph-bedroom-suite.jpg","/images/ph-spa-bathroom.jpg"]', 'Patience Amadi', true, '7 years', '["Pool","Parking","Security","Wifi","AC"]', 'A crisp modern daily shortlet residence in Eliozu finished to high architectural standards.', 4.8606, 7.0223),
      ('Abuloma Waterfront Villa', 'Abuloma', 240000, 'Villa', 5, 5, 4500, 2021, '["/images/ph-waterfront-villa.jpg","/images/ph-courtyard-terrace.jpg","/images/ph-kitchen-dining.jpg","/images/ph-bedroom-suite.jpg","/images/ph-spa-bathroom.jpg"]', 'Tariq Jack', false, '2 years', '["Wifi","Security","Generator","Parking"]', 'Experience waterfront daily shortlet living in Abuloma with serene coastal vistas.', 4.7856, 7.0523)
    ) AS v(title, neighborhood, price, type, beds, baths, sqft, year_built, images, host_name, is_super, host_dur, amenities, description, lat, lng)
    WHERE NOT EXISTS (SELECT 1 FROM public.properties p WHERE p.title = v.title);
  END IF;
END $$;

INSERT INTO public.platform_settings (key, value) VALUES
  ('welcome_message', 'Welcome to 7even Homes — curated daily shortlets across Port Harcourt. How can I help you book your stay?'),
  ('about_text', '7even Homes connects guests with verified serviced shortlet apartments, villas and houses in Port Harcourt, Nigeria, billed per day.'),
  ('booking_terms', 'Daily shortlet stays from 1 to 365 days. Refundable caution deposit and 7.5% service fee apply. 24/7 power, housekeeping, and security inclusive on serviced units.'),
  ('phone_primary', '+234 9165567747'),
  ('email_support', 'support@7even.homes'),
  ('office_hours', 'Mon - Fri: 8:00 AM - 6:00 PM, Sat: 9:00 AM - 4:00 PM')
ON CONFLICT (key) DO NOTHING;

NOTIFY pgrst, 'reload schema';
