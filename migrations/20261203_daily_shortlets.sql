-- Daily shortlet quote and reservation functions (idempotent migration)
BEGIN;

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

REVOKE ALL ON FUNCTION public.daily_booking_quote(text, text, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.reserve_daily_booking(uuid, text, text, integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.daily_booking_quote(text, text, integer), public.reserve_daily_booking(uuid, text, text, integer, text) TO service_role;

COMMIT;
