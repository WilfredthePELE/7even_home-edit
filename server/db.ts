/**
 * Database setup for 7even Homes
 * Uses Supabase (PostgreSQL)
 */

import { supabase } from './supabase-client';

// ─── Helper ───────────────────────────────────────────────

/** Extracts .data from a Supabase response and throws on .error */
async function handle<T>(query: any): Promise<T> {
  const result = await query;
  if (result.error) throw result.error;
  return result.data as T;
}

/** Returns .data or undefined when no row is found (PGRST116) */
async function maybeOne<T>(query: any): Promise<T | undefined> {
  const result = await query;
  if (result.error) {
    if (result.error.code === 'PGRST116') return undefined;
    throw result.error;
  }
  return result.data as T;
}

/** Runs a count query (head=true) and returns the count */
async function getCount(query: any): Promise<number> {
  const result = await query;
  if (result.error) throw result.error;
  return result.count ?? 0;
}

/** Groups an array of { created_at: string } by YYYY-MM and returns counts */
function groupByMonth(rows: { created_at: string }[]): { month: string; count: number }[] {
  const map = new Map<string, number>();
  for (const r of rows) {
    const month = r.created_at.slice(0, 7); // "2025-06-15T..." → "2025-06"
    map.set(month, (map.get(month) || 0) + 1);
  }
  return Array.from(map, ([month, count]) => ({ month, count }))
    .sort((a, b) => b.month.localeCompare(a.month));
}

/** Groups revenue rows by YYYY-MM */
function groupRevenueByMonth(rows: { created_at: string; total_amount: number }[]): { month: string; revenue: number }[] {
  const map = new Map<string, number>();
  for (const r of rows) {
    const month = r.created_at.slice(0, 7);
    map.set(month, (map.get(month) || 0) + Number(r.total_amount));
  }
  return Array.from(map, ([month, revenue]) => ({ month, revenue }))
    .sort((a, b) => b.month.localeCompare(a.month));
}

// ─── Users ───────────────────────────────────────────────

export async function insertUser(params: {
  id: string; email: string; password_hash: string | null;
  full_name: string; phone: string; google_id: string | null; role: string;
}) {
  await handle(supabase.from('users').insert({
    id: params.id,
    email: params.email,
    password_hash: params.password_hash,
    full_name: params.full_name,
    phone: params.phone,
    google_id: params.google_id,
    role: params.role,
  }));
}

export const findUserByEmail = {
  async get(email: string) {
    return maybeOne(supabase.from('users').select('*').eq('email', email).single());
  }
};

export const findUserById = {
  async get(id: string) {
    return maybeOne(
      supabase.from('users')
        .select('id, email, full_name, phone, avatar_url, google_id, role, created_at')
        .eq('id', id)
        .single()
    );
  }
};

export const findUserByGoogleId = {
  async get(googleId: string) {
    return maybeOne(supabase.from('users').select('*').eq('google_id', googleId).single());
  }
};

// ─── Properties ───────────────────────────────────────────

export async function insertProperty(params: {
  id: string; title: string; location: string; neighborhood: string;
  price: number; type: string; status: string;
  beds: number; baths: number; sqft: number; year_built: number | null;
  rating: number; reviews: number; images: string;
  host_name: string; host_avatar: string; host_is_superhost: number;
  host_duration: string; amenities: string; description: string;
  available_date: string; lat: number; lng: number; created_by: string | null;
}) {
  await handle(supabase.from('properties').insert({
    id: params.id,
    title: params.title,
    location: params.location,
    neighborhood: params.neighborhood,
    price: params.price,
    type: params.type,
    status: params.status,
    beds: params.beds,
    baths: params.baths,
    sqft: params.sqft,
    year_built: params.year_built,
    rating: params.rating,
    reviews: params.reviews,
    images: params.images,
    host_name: params.host_name,
    host_avatar: params.host_avatar,
    host_is_superhost: params.host_is_superhost === 1,
    host_duration: params.host_duration,
    amenities: params.amenities,
    description: params.description,
    available_date: params.available_date,
    lat: params.lat,
    lng: params.lng,
    created_by: params.created_by,
  }));
}

export const findAllProperties = {
  async all() {
    return handle(supabase.from('properties').select('*').order('created_at', { ascending: false }));
  }
};

export const findPropertyById = {
  async get(id: string) {
    return maybeOne(supabase.from('properties').select('*').eq('id', id).single());
  }
};

export async function updateProperty(params: {
  id: string; title: string; location: string; neighborhood: string;
  price: number; type: string; status: string;
  beds: number; baths: number; sqft: number; year_built: number | null;
  images: string; host_name: string; host_avatar: string;
  host_is_superhost: number; host_duration: string;
  amenities: string; description: string;
  available_date: string; lat: number; lng: number;
}) {
  await handle(supabase.from('properties').update({
    title: params.title,
    location: params.location,
    neighborhood: params.neighborhood,
    price: params.price,
    type: params.type,
    status: params.status,
    beds: params.beds,
    baths: params.baths,
    sqft: params.sqft,
    year_built: params.year_built,
    images: params.images,
    host_name: params.host_name,
    host_avatar: params.host_avatar,
    host_is_superhost: params.host_is_superhost === 1,
    host_duration: params.host_duration,
    amenities: params.amenities,
    description: params.description,
    available_date: params.available_date,
    lat: params.lat,
    lng: params.lng,
    updated_at: new Date().toISOString(),
  }).eq('id', params.id));
}

export const deleteProperty = {
  async run(id: string) {
    await handle(supabase.from('properties').delete().eq('id', id));
  }
};

// ─── Bookings ─────────────────────────────────────────────

export async function insertBooking(params: {
  id: string; user_id: string; property_id: string;
  check_in_date: string; check_out_date: string; tenure_months: number;
  status: string; total_amount: number; payment_method: string; payment_status: string;
}) {
  await handle(supabase.from('bookings').insert({
    id: params.id,
    user_id: params.user_id,
    property_id: params.property_id,
    check_in_date: params.check_in_date,
    check_out_date: params.check_out_date,
    tenure_months: params.tenure_months,
    status: params.status,
    total_amount: params.total_amount,
    payment_method: params.payment_method,
    payment_status: params.payment_status,
  }));
}

export const findBookingsByUser = {
  async all(userId: string) {
    return handle(
      supabase.from('bookings')
        .select('*, properties(title, images, neighborhood, location)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
    );
  }
};

export const findAllBookings = {
  async all() {
    return handle(
      supabase.from('bookings')
        .select('*, properties(title, images, neighborhood), users(email, full_name)')
        .order('created_at', { ascending: false })
    );
  }
};

export const findBookingById = {
  async get(id: string) {
    return maybeOne(supabase.from('bookings').select('*').eq('id', id).single());
  }
};

export async function updateBooking(params: {
  id: string; status: string; payment_status: string;
  tenure_months: number; check_out_date: string;
}) {
  await handle(supabase.from('bookings').update({
    status: params.status,
    payment_status: params.payment_status,
    tenure_months: params.tenure_months,
    check_out_date: params.check_out_date,
    updated_at: new Date().toISOString(),
  }).eq('id', params.id));
}

export const deleteBooking = {
  async run(id: string) {
    await handle(supabase.from('bookings').delete().eq('id', id));
  }
};

// ─── Helper: get raw Supabase client ──────────────────────

export function getDb() {
  return supabase;
}

// ─── Admin Logs ───────────────────────────────────────────

export async function insertAdminLog(params: {
  id: string; admin_id: string; action: string;
  target_type?: string; target_id?: string; details?: string;
}) {
  await handle(supabase.from('admin_logs').insert({
    id: params.id,
    admin_id: params.admin_id,
    action: params.action,
    target_type: params.target_type || null,
    target_id: params.target_id || null,
    details: params.details || null,
  }));
}

export const getAdminLogs = {
  async all(limit: number = 50) {
    return handle(
      supabase.from('admin_logs')
        .select('*, users(full_name, email)')
        .order('created_at', { ascending: false })
        .limit(limit)
    );
  }
};

// ─── Users Management ─────────────────────────────────────

export const findAllUsers = {
  async all() {
    const { data: users, error } = await supabase.from('users')
      .select('id, email, full_name, phone, avatar_url, role, created_at')
      .order('created_at', { ascending: false });
    if (error) throw error;

    // Attach booking_count per user
    const enriched = await Promise.all(users.map(async (u: any) => {
      const count = await getCount(
        supabase.from('bookings').select('*', { count: 'exact', head: true }).eq('user_id', u.id)
      );
      return { ...u, booking_count: count };
    }));
    return enriched;
  }
};

export const updateUserRole = {
  async run(id: string, role: string) {
    await handle(supabase.from('users').update({
      role,
      updated_at: new Date().toISOString(),
    }).eq('id', id));
  }
};

// ─── Dashboard Stats ──────────────────────────────────────

export async function getAdminStats() {
  const totalProperties = await getCount(
    supabase.from('properties').select('*', { count: 'exact', head: true })
  );
  const activeProperties = await getCount(
    supabase.from('properties').select('*', { count: 'exact', head: true }).in('status', ['Active','approved'])
  );
  const totalBookings = await getCount(
    supabase.from('bookings').select('*', { count: 'exact', head: true })
  );
  const pendingBookings = await getCount(
    supabase.from('bookings').select('*', { count: 'exact', head: true }).eq('status', 'pending')
  );
  const totalUsers = await getCount(
    supabase.from('users').select('*', { count: 'exact', head: true }).eq('role', 'user')
  );

  // Total revenue
  const { data: paidBookings } = await supabase.from('bookings')
    .select('total_amount').eq('payment_status', 'paid');
  const totalRevenue = (paidBookings || []).reduce((sum: number, b: any) => sum + Number(b.total_amount), 0);

  // Occupancy rate
  const leasedProps = await getCount(
    supabase.from('properties').select('*', { count: 'exact', head: true }).eq('status', 'Leased')
  );
  const occupancyRate = totalProperties === 0
    ? 0
    : Math.round((leasedProps / totalProperties) * 1000) / 10;

  // Monthly bookings (last 12 months)
  const { data: allBookings } = await supabase.from('bookings')
    .select('created_at').order('created_at', { ascending: false }).limit(2000);
  const monthlyBookings = groupByMonth(allBookings || []).slice(0, 12);

  // Monthly revenue
  const { data: revenueBookings } = await supabase.from('bookings')
    .select('created_at, total_amount').eq('payment_status', 'paid')
    .order('created_at', { ascending: false }).limit(2000);
  const monthlyRevenue = groupRevenueByMonth(revenueBookings || []).slice(0, 12);

  // Type distribution
  const { data: allProps } = await supabase.from('properties').select('type');
  const typeMap = new Map<string, number>();
  for (const p of (allProps || [])) {
    typeMap.set(p.type, (typeMap.get(p.type) || 0) + 1);
  }
  const typeDistribution = Array.from(typeMap, ([type, count]) => ({ type, count }));

  return {
    totalProperties,
    activeProperties,
    totalBookings,
    pendingBookings,
    totalUsers,
    totalRevenue,
    occupancyRate,
    monthlyBookings,
    monthlyRevenue,
    typeDistribution,
  };
}

// ─── Recent Activity ──────────────────────────────────────

export async function getRecentActivity() {
  const { data: recentBookings } = await supabase.from('bookings')
    .select('id, status, total_amount, created_at, properties(title), users(full_name)')
    .order('created_at', { ascending: false })
    .limit(5);

  const { data: recentProperties } = await supabase.from('properties')
    .select('id, title, type, status, created_at')
    .order('created_at', { ascending: false })
    .limit(5);

  const { data: recentUsers } = await supabase.from('users')
    .select('id, full_name, email, role, created_at')
    .order('created_at', { ascending: false })
    .limit(5);

  return { recentBookings: recentBookings || [], recentProperties: recentProperties || [], recentUsers: recentUsers || [] };
}

// ─── Host-specific Queries ────────────────────────────────

export const findPropertiesByHost = {
  async all(hostId: string) {
    return handle(
      supabase.from('properties')
        .select('*')
        .eq('created_by', hostId)
        .order('created_at', { ascending: false })
    );
  }
};

export const findBookingsByHost = {
  async all(hostId: string) {
    return handle(
      supabase.from('bookings')
        .select('*, properties!inner(title, images, neighborhood, location), users!inner(email, full_name, phone)')
        .eq('properties.created_by', hostId)
        .order('created_at', { ascending: false })
    );
  }
};

export async function getHostStats(hostId: string) {
  const summary=await supabase.rpc('host_dashboard_summary',{p_host_id:hostId});
  if(!summary.error)return summary.data;
  // Compatibility until the staged migration is deployed. Other database failures surface.
  if(summary.error.code!=='PGRST202')throw summary.error;

  const totalProperties = await getCount(
    supabase.from('properties').select('*', { count: 'exact', head: true }).eq('created_by', hostId)
  );
  const activeProperties = await getCount(
    supabase.from('properties').select('*', { count: 'exact', head: true })
      .eq('created_by', hostId).eq('status', 'Active')
  );

  // Total bookings for host's properties
  const totalBookings = await getCount(
    supabase.from('bookings')
      .select('*, properties!inner(created_by)', { count: 'exact', head: true })
      .eq('properties.created_by', hostId)
  );

  // Pending bookings for host
  const pendingBookings = await getCount(
    supabase.from('bookings')
      .select('*, properties!inner(created_by)', { count: 'exact', head: true })
      .eq('properties.created_by', hostId)
      .eq('status', 'pending')
  );

  // Monthly earnings (current month)
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString();
  const { data: monthPaid } = await supabase.from('bookings')
    .select('total_amount, properties!inner(created_by)')
    .eq('properties.created_by', hostId)
    .eq('payment_status', 'paid')
    .gte('created_at', monthStart)
    .lt('created_at', monthEnd);
  const monthlyEarnings = (monthPaid || []).reduce((sum: number, b: any) => sum + b.total_amount, 0);

  // Monthly bookings (last 12 months)
  const { data: hostBookings } = await supabase.from('bookings')
    .select('created_at, properties!inner(created_by)')
    .eq('properties.created_by', hostId)
    .order('created_at', { ascending: false })
    .limit(2000);
  const monthlyBookings = groupByMonth(hostBookings || []).slice(0, 12);

  // Monthly revenue (last 12 months)
  const { data: hostRevenue } = await supabase.from('bookings')
    .select('created_at, total_amount, properties!inner(created_by)')
    .eq('properties.created_by', hostId)
    .eq('payment_status', 'paid')
    .order('created_at', { ascending: false })
    .limit(2000);
  const monthlyRevenue = groupRevenueByMonth(hostRevenue || []).slice(0, 12);

  // Recent bookings
  const { data: recentBookings } = await supabase.from('bookings')
    .select('id, status, total_amount, created_at, properties!inner(title), users!inner(full_name)')
    .eq('properties.created_by', hostId)
    .order('created_at', { ascending: false })
    .limit(5);

  return {
    totalProperties,
    activeProperties,
    totalBookings,
    pendingBookings,
    monthlyEarnings,
    monthlyBookings,
    monthlyRevenue,
    recentBookings: recentBookings || [],
  };
}

// ─── Blocked Dates ────────────────────────────────────────

export const insertBlockedDate = {
  async run(id: string, propertyId: string, date: string, reason: string = '') {
    await handle(supabase.from('blocked_dates').upsert({
      id,
      property_id: propertyId,
      date,
      reason,
    }, { onConflict: 'property_id, date', ignoreDuplicates: true }));
  }
};

export const removeBlockedDate = {
  async run(propertyId: string, date: string) {
    await handle(supabase.from('blocked_dates').delete().eq('property_id', propertyId).eq('date', date));
  }
};

export const getBlockedDates = {
  async all(propertyId: string) {
    return handle(
      supabase.from('blocked_dates')
        .select('date, reason')
        .eq('property_id', propertyId)
    );
  }
};

// ─── Payouts ──────────────────────────────────────────────

export const getPayoutsByHost = {
  async all(hostId: string) {
    return handle(
      supabase.from('payouts')
        .select('*')
        .eq('host_id', hostId)
        .order('created_at', { ascending: false })
    );
  }
};

export async function getHostEarnings(hostId: string) {
  // Total earnings
  const { data: paidBookings } = await supabase.from('bookings')
    .select('total_amount, properties!inner(created_by)')
    .eq('properties.created_by', hostId)
    .eq('payment_status', 'paid');
  const totalEarnings = (paidBookings || []).reduce((sum: number, b: any) => sum + b.total_amount, 0);

  // Monthly earnings
  const { data: revenueData } = await supabase.from('bookings')
    .select('created_at, total_amount, properties!inner(created_by)')
    .eq('properties.created_by', hostId)
    .eq('payment_status', 'paid')
    .order('created_at', { ascending: false })
    .limit(2000);
  const monthlyEarnings = groupRevenueByMonth(revenueData || []).slice(0, 12);

  // Pending payouts
  const { data: pendingPayouts } = await supabase.from('payouts')
    .select('amount')
    .eq('host_id', hostId)
    .eq('status', 'pending');
  const pendingTotal = (pendingPayouts || []).reduce((sum: number, p: any) => sum + p.amount, 0);

  // All payouts
  const payouts = await getPayoutsByHost.all(hostId);

  return { totalEarnings, monthlyEarnings, pendingPayouts: pendingTotal, payouts };
}

// ─── Host Profile ─────────────────────────────────────────

export const upsertHostProfile = {
  async run(params: { id: string; user_id: string; bio: string; id_verified?: number }) {
    await handle(supabase.from('host_profiles').upsert({
      id: params.id,
      user_id: params.user_id,
      bio: params.bio,
      id_verified: params.id_verified === 1,
      phone_verified: false,
      response_rate: 100,
      response_time: 'Within a few hours',
    }, { onConflict: 'user_id' }));
  }
};

export const getHostProfile = {
  async get(userId: string) {
    return maybeOne(supabase.from('host_profiles').select('*').eq('user_id', userId).single());
  }
};

// ─── Conversations & Messages ─────────────────────────────

export const getConversationsByUser = {
  async all(userId: string) {
    const { data: conversations, error } = await supabase.from('conversations')
      .select('*')
      .or(`host_id.eq.${userId},guest_id.eq.${userId}`)
      .order('last_message_at', { ascending: false });

    if (error) throw error;

    // Enrich each conversation with last_message and unread_count
    const enriched = await Promise.all((conversations || []).map(async (c: any) => {
      // Last message
      const { data: lastMsg } = await supabase.from('messages')
        .select('content')
        .eq('conversation_id', c.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      const last_message = lastMsg ? lastMsg.content : null;

      // Unread count
      const unread_count = await getCount(
        supabase.from('messages')
          .select('*', { count: 'exact', head: true })
          .eq('conversation_id', c.id)
          .eq('read', false)
          .neq('sender_id', userId)
      );

      return { ...c, last_message, unread_count };
    }));

    return enriched;
  }
};

export const insertMessage = {
  async run(id: string, conversationId: string, senderId: string, content: string) {
    await handle(supabase.from('messages').insert({
      id,
      conversation_id: conversationId,
      sender_id: senderId,
      content,
    }));
    await handle(supabase.from('conversations').update({
      last_message_at: new Date().toISOString(),
    }).eq('id', conversationId));
  }
};

export const getMessagesByConversation = {
  async all(conversationId: string) {
    return handle(
      supabase.from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true })
    );
  }
};

export const markMessagesRead = {
  async run(conversationId: string, userId: string) {
    await handle(supabase.from('messages').update({ read: true })
      .eq('conversation_id', conversationId)
      .neq('sender_id', userId));
  }
};

// ─── Notifications ────────────────────────────────────────

export const insertNotification = {
  async run(params: { id: string; user_id: string; type: string; title: string; body?: string; reference_type?: string; reference_id?: string }) {
    await handle(supabase.from('notifications').insert({
      id: params.id,
      user_id: params.user_id,
      type: params.type,
      title: params.title,
      body: params.body || '',
      reference_type: params.reference_type || '',
      reference_id: params.reference_id || '',
    }));
  }
};

export const getNotifications = {
  async all(userId: string, limit: number = 50) {
    return handle(
      supabase.from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit)
    );
  }
};

export const getUnreadNotificationsCount = {
  async get(userId: string) {
    const count = await getCount(
      supabase.from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('read', false)
    );
    return { count };
  }
};

export const markNotificationRead = {
  async run(id: string) {
    await handle(supabase.from('notifications').update({ read: true }).eq('id', id));
  }
};

export const markAllNotificationsRead = {
  async run(userId: string) {
    await handle(supabase.from('notifications').update({ read: true }).eq('user_id', userId));
  }
};

// ─── User Profile Update ──────────────────────────────────

export const updateUserProfile = {
  async run(id: string, full_name?: string, phone?: string, avatar_url?: string) {
    const updates: Record<string, any> = { updated_at: new Date().toISOString() };
    if (full_name) updates.full_name = full_name;
    if (phone) updates.phone = phone;
    if (avatar_url) updates.avatar_url = avatar_url;
    await handle(supabase.from('users').update(updates).eq('id', id));
  }
};

// ─── Property Videos ──────────────────────────────────────

export const insertPropertyVideo = {
  async run(id: string, propertyId: string, url: string, thumbnailUrl: string,
            title: string, duration: number, fileSize: number, sortOrder: number) {
    await handle(supabase.from('property_videos').insert({
      id,
      property_id: propertyId,
      url,
      thumbnail_url: thumbnailUrl,
      title,
      duration,
      file_size: fileSize,
      sort_order: sortOrder,
    }));
  }
};

export const getPropertyVideos = {
  async all(propertyId: string) {
    return handle(
      supabase.from('property_videos')
        .select('*')
        .eq('property_id', propertyId)
        .order('sort_order', { ascending: true })
    );
  }
};

export const deletePropertyVideo = {
  async run(id: string) {
    await handle(supabase.from('property_videos').delete().eq('id', id));
  }
};

// ─── Moderation Logs ──────────────────────────────────────

export const insertModerationLog = {
  async run(id: string, adminId: string, propertyId: string, action: string, reason: string, notes: string) {
    await handle(supabase.from('moderation_logs').insert({
      id,
      admin_id: adminId,
      property_id: propertyId,
      action,
      reason,
      notes,
    }));
  }
};

export const getModerationLogsByProperty = {
  async all(propertyId: string) {
    return handle(
      supabase.from('moderation_logs')
        .select('*, users(full_name, email)')
        .eq('property_id', propertyId)
        .order('created_at', { ascending: false })
    );
  }
};

// ─── Review Queue ─────────────────────────────────────────

export const findPropertiesPendingReview = {
  async all() {
    return handle(
      supabase.from('properties')
        .select('*, users!properties_created_by_fkey(full_name, email)')
        .eq('status', 'pending_review')
        .order('created_at', { ascending: true })
    );
  }
};

export const findPropertiesByStatus = {
  async all(status: string) {
    return handle(
      supabase.from('properties')
        .select('*, users!properties_created_by_fkey(full_name, email)')
        .eq('status', status)
        .order('created_at', { ascending: false })
    );
  }
};

export const updatePropertyStatus = {
  async run(status: string, id: string) {
    await handle(supabase.from('properties').update({
      status,
      updated_at: new Date().toISOString(),
    }).eq('id', id));
  }
};

// ─── Approved Properties (for public listing) ─────────────

export const findApprovedProperties = {
  async all() {
    return handle(
      supabase.from('properties')
        .select('*')
        .in('status', ['approved', 'Active'])
        .order('created_at', { ascending: false })
    );
  }
};

export const findApprovedPropertyById = {
  async get(id: string) {
    return maybeOne(
      supabase.from('properties')
        .select('*')
        .eq('id', id)
        .in('status', ['approved', 'Active'])
        .single()
    );
  }
};

export default supabase;
