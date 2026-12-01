SET search_path=public,extensions;
-- Run in staging first. For large live tables, create equivalent indexes CONCURRENTLY
-- in a separate maintenance deployment, outside a migration transaction.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX IF NOT EXISTS idx_catalog_recent ON properties(created_at DESC,id DESC) WHERE status IN ('approved','Active');
CREATE INDEX IF NOT EXISTS idx_catalog_price ON properties(price,id) WHERE status IN ('approved','Active');
CREATE INDEX IF NOT EXISTS idx_catalog_rating ON properties(rating DESC,id DESC) WHERE status IN ('approved','Active');
CREATE INDEX IF NOT EXISTS idx_catalog_title_search ON properties USING gin(title gin_trgm_ops) WHERE status IN ('approved','Active');
CREATE INDEX IF NOT EXISTS idx_catalog_location_search ON properties USING gin(location gin_trgm_ops) WHERE status IN ('approved','Active');
CREATE INDEX IF NOT EXISTS idx_catalog_area_search ON properties USING gin(neighborhood gin_trgm_ops) WHERE status IN ('approved','Active');
CREATE INDEX IF NOT EXISTS idx_properties_host_recent ON properties(created_by,created_at DESC,id DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_property_recent ON bookings(property_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_guest_recent ON bookings(user_id,created_at DESC,id);

-- Aggregate in PostgreSQL, not over a truncated 2,000-row application download.
CREATE OR REPLACE FUNCTION host_dashboard_summary(p_host_id uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$
WITH owned AS (SELECT id,status FROM properties WHERE created_by=p_host_id),
stays AS (SELECT b.* FROM bookings b JOIN owned p ON p.id=b.property_id),
months AS (
 SELECT to_char(created_at AT TIME ZONE 'UTC','YYYY-MM') AS month_key,count(*) AS booking_count,
 coalesce(sum(total_amount) FILTER(WHERE payment_status='paid'),0) revenue
 FROM stays WHERE created_at >= (date_trunc('month',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC') - interval '11 months'
 GROUP BY 1 ORDER BY 1 DESC
),recent AS (
 SELECT b.id,b.status,b.total_amount,b.created_at,jsonb_build_object('title',p.title) properties,jsonb_build_object('full_name',u.full_name) users
 FROM stays b JOIN properties p ON p.id=b.property_id JOIN users u ON u.id=b.user_id
 ORDER BY b.created_at DESC,b.id DESC LIMIT 5
)
SELECT jsonb_build_object(
 'totalProperties',(SELECT count(*) FROM owned),
 'activeProperties',(SELECT count(*) FROM owned WHERE status IN ('approved','Active')),
 'totalBookings',(SELECT count(*) FROM stays),
 'pendingBookings',(SELECT count(*) FROM stays WHERE status='pending'),
 'monthlyEarnings',(SELECT coalesce(sum(total_amount),0) FROM stays WHERE payment_status='paid' AND created_at >= date_trunc('month',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC' AND created_at < (date_trunc('month',now() AT TIME ZONE 'UTC')+interval '1 month') AT TIME ZONE 'UTC'),
 'monthlyBookings',coalesce((SELECT jsonb_agg(jsonb_build_object('month',month_key,'count',booking_count) ORDER BY month_key DESC) FROM months),'[]'::jsonb),
 'monthlyRevenue',coalesce((SELECT jsonb_agg(jsonb_build_object('month',month_key,'revenue',revenue) ORDER BY month_key DESC) FROM months),'[]'::jsonb),
 'recentBookings',coalesce((SELECT jsonb_agg(to_jsonb(recent)) FROM recent),'[]'::jsonb)
);
$$;
REVOKE ALL ON FUNCTION host_dashboard_summary(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION host_dashboard_summary(uuid) TO service_role;
