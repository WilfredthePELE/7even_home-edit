-- Apply AFTER the base schema, on staging first. Never drops application data.
-- Existing malformed dates / overlapping reservations must be reviewed before deployment.
BEGIN;
ALTER TABLE public.bookings ALTER COLUMN total_amount TYPE numeric(14,2);
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS request_key text;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS hold_expires_at timestamptz;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS stripe_session_id text;
CREATE UNIQUE INDEX IF NOT EXISTS bookings_request_unique ON public.bookings(user_id,request_key);
CREATE UNIQUE INDEX IF NOT EXISTS bookings_stripe_unique ON public.bookings(stripe_session_id) WHERE stripe_session_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.booking_quote(p_property_id text,p_check_in text,p_months integer)
RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE p public.properties; start_date date; end_date date; subtotal numeric; total numeric; available boolean;
BEGIN
  IF p_check_in !~ '^\d{4}-\d{2}-\d{2}$' OR p_months < 1 OR p_months > 24 OR p_months IS NULL THEN RAISE EXCEPTION 'Invalid stay'; END IF;
  start_date := p_check_in::date;
  IF start_date < (now() AT TIME ZONE 'Africa/Lagos')::date THEN RAISE EXCEPTION 'Check-in is in the past'; END IF;
  end_date := (start_date + make_interval(months => p_months))::date;
  SELECT * INTO p FROM properties WHERE id::text=p_property_id;
  IF NOT FOUND OR p.status NOT IN ('approved','Active') THEN RAISE EXCEPTION 'Property unavailable'; END IF;
  subtotal := p.price::numeric*p_months;
  total := subtotal + round(subtotal*.05,2)*2 + round(subtotal*.1,2) + 150000;
  SELECT NOT EXISTS(SELECT 1 FROM bookings b WHERE b.property_id::text=p_property_id
    AND b.status IN ('pending','confirmed','active')
    AND (b.status <> 'pending' OR b.payment_status='paid' OR b.hold_expires_at IS NULL OR b.hold_expires_at>now())
    AND b.check_in_date::date < end_date AND b.check_out_date::date > start_date)
    AND NOT EXISTS(SELECT 1 FROM blocked_dates d WHERE d.property_id::text=p_property_id AND d.date::date>=start_date AND d.date::date<end_date)
    INTO available;
  RETURN jsonb_build_object('available',available,'checkIn',start_date,'checkOut',end_date,'months',p_months,'currency','NGN',
    'subtotal',subtotal,'fees',jsonb_build_object('legal',round(subtotal*.05,2),'agency',round(subtotal*.05,2),'caution',round(subtotal*.1,2),'service',150000),'total',total);
END $$;

-- Every calendar mutation locks the same property row, including host blocks.
CREATE OR REPLACE FUNCTION public.guard_reservation_overlap() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
  PERFORM id FROM properties WHERE id=NEW.property_id FOR UPDATE;
  IF TG_TABLE_NAME='bookings' THEN
    IF NEW.check_in_date IS NULL OR NEW.check_out_date IS NULL OR NEW.check_out_date::date<=NEW.check_in_date::date THEN RAISE EXCEPTION 'Invalid booking dates'; END IF;
    IF NEW.status IN ('pending','confirmed','active') AND (NEW.status<>'pending' OR NEW.payment_status='paid' OR NEW.hold_expires_at IS NULL OR NEW.hold_expires_at>now()) THEN
      IF EXISTS(SELECT 1 FROM bookings b WHERE b.property_id=NEW.property_id AND b.id<>NEW.id
        AND b.status IN ('pending','confirmed','active') AND (b.status<>'pending' OR b.payment_status='paid' OR b.hold_expires_at IS NULL OR b.hold_expires_at>now())
        AND b.check_in_date::date<NEW.check_out_date::date AND b.check_out_date::date>NEW.check_in_date::date)
        OR EXISTS(SELECT 1 FROM blocked_dates d WHERE d.property_id=NEW.property_id AND d.date::date>=NEW.check_in_date::date AND d.date::date<NEW.check_out_date::date)
      THEN RAISE EXCEPTION 'Dates unavailable'; END IF;
    END IF;
  ELSE
    IF EXISTS(SELECT 1 FROM bookings b WHERE b.property_id=NEW.property_id AND b.status IN ('pending','confirmed','active')
      AND (b.status<>'pending' OR b.payment_status='paid' OR b.hold_expires_at IS NULL OR b.hold_expires_at>now())
      AND b.check_in_date::date<=NEW.date::date AND b.check_out_date::date>NEW.date::date) THEN RAISE EXCEPTION 'Dates already reserved'; END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS booking_overlap_guard ON public.bookings;
CREATE TRIGGER booking_overlap_guard BEFORE INSERT OR UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.guard_reservation_overlap();
DROP TRIGGER IF EXISTS blocked_overlap_guard ON public.blocked_dates;
CREATE TRIGGER blocked_overlap_guard BEFORE INSERT OR UPDATE ON public.blocked_dates FOR EACH ROW EXECUTE FUNCTION public.guard_reservation_overlap();

CREATE OR REPLACE FUNCTION public.reserve_booking(p_user_id uuid,p_property_id text,p_check_in text,p_months integer,p_request_key text)
RETURNS jsonb LANGUAGE plpgsql SET search_path=public AS $$
DECLARE b public.bookings; p public.properties; q jsonb;
BEGIN
  -- Serialize retries before checking their identity and dates.
  PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text||':'||p_request_key,0));
  SELECT * INTO b FROM bookings WHERE user_id=p_user_id AND request_key=p_request_key;
  IF FOUND THEN
    IF b.property_id::text<>p_property_id OR b.check_in_date<>p_check_in OR b.tenure_months<>p_months THEN RAISE EXCEPTION 'Request identifier reused'; END IF;
    RETURN to_jsonb(b);
  END IF;
  SELECT * INTO p FROM properties WHERE id::text=p_property_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Property unavailable'; END IF;
  q:=booking_quote(p_property_id,p_check_in,p_months);
  IF NOT (q->>'available')::boolean THEN RAISE EXCEPTION 'Dates unavailable'; END IF;
  INSERT INTO bookings(id,user_id,property_id,check_in_date,check_out_date,tenure_months,status,total_amount,payment_method,payment_status,request_key,hold_expires_at)
  VALUES(gen_random_uuid(),p_user_id,p.id,p_check_in,q->>'checkOut',p_months,'pending',(q->>'total')::numeric,'card','unpaid',p_request_key,now()+interval '35 minutes') RETURNING * INTO b;
  IF p.created_by IS NOT NULL THEN
    INSERT INTO notifications(user_id,type,title,body,reference_type,reference_id) VALUES(p.created_by,'booking_request','New reservation request','Payment is pending.','booking',b.id::text);
  END IF;
  RETURN to_jsonb(b);
END $$;

CREATE OR REPLACE FUNCTION public.confirm_booking_payment(p_booking_id uuid,p_session_id text,p_amount bigint)
RETURNS void LANGUAGE plpgsql SET search_path=public AS $$
DECLARE b public.bookings; prop text;
BEGIN
  SELECT property_id INTO prop FROM bookings WHERE id=p_booking_id;
  PERFORM id FROM properties WHERE id=prop FOR UPDATE;
  SELECT * INTO b FROM bookings WHERE id=p_booking_id FOR UPDATE;
  IF NOT FOUND OR round(b.total_amount*100)<>p_amount OR (b.stripe_session_id IS NOT NULL AND b.stripe_session_id<>p_session_id) THEN RAISE EXCEPTION 'Payment mismatch'; END IF;
  IF b.payment_status='paid' THEN RETURN; END IF;
  IF b.status<>'pending' THEN RAISE EXCEPTION 'Reservation requires payment reconciliation'; END IF;
  UPDATE bookings SET status='confirmed',payment_status='paid',stripe_session_id=p_session_id,updated_at=now() WHERE id=p_booking_id;
  INSERT INTO notifications(user_id,type,title,body,reference_type,reference_id) VALUES(b.user_id,'payment_success','Reservation confirmed','Your payment has been verified.','booking',b.id::text);
END $$;

-- Application JWTs are verified by Express; only that trusted server writes data.
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['users','properties','bookings','admin_logs','host_profiles','reviews','conversations','messages','blocked_dates','payouts','notifications','property_videos','moderation_logs','property_rules','property_images'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon,authenticated',t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role',t);
  END LOOP;
END $$;
GRANT SELECT ON public.properties TO anon,authenticated;
DROP POLICY IF EXISTS approved_properties_public ON public.properties;
CREATE POLICY approved_properties_public ON public.properties AS RESTRICTIVE FOR SELECT TO anon,authenticated USING(status IN ('approved','Active'));
DROP POLICY IF EXISTS approved_properties_select ON public.properties;
CREATE POLICY approved_properties_select ON public.properties FOR SELECT TO anon,authenticated USING(status IN ('approved','Active'));
REVOKE ALL ON FUNCTION public.booking_quote(text,text,integer) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.reserve_booking(uuid,text,text,integer,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.confirm_booking_payment(uuid,text,bigint) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.booking_quote(text,text,integer),public.reserve_booking(uuid,text,text,integer,text),public.confirm_booking_payment(uuid,text,bigint) TO service_role;
COMMIT;
