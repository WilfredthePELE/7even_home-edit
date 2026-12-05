/**
 * Admin API routes — stats, user management, booking management, audit logs
 */
import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { requireAuth, requireAdmin } from '../auth.js';
import { supabase } from '../supabase-client.js';
import {
  getAdminStats,
  getRecentActivity,
  getAdminLogs,
  insertAdminLog,
  findAllBookings,
  findAllUsers,
  findAllProperties,
  findBookingById,
  findPropertyById,
  updateBooking,
  updateUserRole,
  findPropertiesPendingReview,
  findPropertiesByStatus,
  updatePropertyStatus,
  insertModerationLog,
  getModerationLogsByProperty,
  getPropertyVideos,
  insertNotification,
  insertProperty,
  deleteProperty,
  deleteBooking,
} from '../db.js';
import { cleanupBookingConversation } from '../messaging.js';

const router = Router();

// ─── Auth gate for all admin routes ─────────────────
router.use(requireAuth, requireAdmin);

// Helper: log admin action
async function logAction(adminId: string, action: string, targetType?: string, targetId?: string, details?: string) {
  try {
    await insertAdminLog({
      id: uuidv4(),
      admin_id: adminId,
      action,
      target_type: targetType || null as any,
      target_id: targetId || null as any,
      details: details || null as any,
    });
  } catch { /* non-critical */ }
}

// ─── GET /api/admin/stats ────────────────────────────
router.get('/stats', async (_req: Request, res: Response) => {
  try {
    const stats = await getAdminStats();
    res.json(stats);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// ─── GET /api/admin/activity ─────────────────────────
router.get('/activity', async (_req: Request, res: Response) => {
  try {
    const activity = await getRecentActivity();
    res.json(activity);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch activity' });
  }
});

// ─── GET /api/admin/logs ─────────────────────────────
router.get('/logs', async (req: Request, res: Response) => {
  try {
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);
    const logs = await getAdminLogs.all(limit);
    res.json({ logs });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch logs' });
  }
});

// ─── GET /api/admin/properties ────────────────────────
router.get('/properties', async (_req: Request, res: Response) => {
  try {
    const rows = (await findAllProperties.all()) as any[];
    const formatted = rows.map((row: any) => ({
      ...row,
      images: safeJsonParse(row.images, []),
      amenities: safeJsonParse(row.amenities, []),
    }));
    res.json({ properties: formatted });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch properties' });
  }
});

// ─── POST /api/admin/properties ───────────────────────
router.post('/properties', async (req: Request, res: Response) => {
  try {
    const { title, location, neighborhood, price, type, status, beds, baths, sqft,
            year_built, images, host_name, host_avatar, host_is_superhost, host_duration,
            amenities, description, available_date, lat, lng } = req.body;

    const id = uuidv4();

    await insertProperty({
      id,
      title,
      location: location || 'Port Harcourt, NG',
      neighborhood,
      price: price || 0,
      type: type || 'Apartment',
      status: status || 'Active',
      beds: beds || 1,
      baths: baths || 1,
      sqft: sqft || 500,
      year_built: year_built || null,
      rating: 5.0,
      reviews: 0,
      images: JSON.stringify(images || []),
      host_name: host_name || 'Alpha Portfolio Mgmt',
      host_avatar: host_avatar || '',
      host_is_superhost: host_is_superhost ? 1 : 0,
      host_duration: host_duration || '5 years',
      amenities: JSON.stringify(amenities || []),
      description: description || '',
      available_date: available_date || 'Available Now',
      lat: lat || 4.8156,
      lng: lng || 7.0498,
      created_by: req.user!.userId,
    });

    logAction(req.user!.userId, 'create_property', 'property', id, `Created: ${title}`);

    const created = (await findPropertyById.get(id)) as any;
    res.status(201).json({ property: formatPropertyRow(created) });
  } catch (err: any) {
    console.error('Admin create property error:', err);
    res.status(500).json({ error: 'Failed to create property' });
  }
});

// ─── PUT /api/admin/properties/:id ────────────────────
router.put('/properties/:id', async (req: Request, res: Response) => {
  try {
    const existing = await findPropertyById.get(req.params.id) as any;
    if (!existing) { res.status(404).json({ error: 'Property not found' }); return; }

    const body = req.body;

    const { error } = await supabase.from('properties').update({
      title: body.title ?? existing.title,
      location: body.location ?? existing.location,
      neighborhood: body.neighborhood ?? existing.neighborhood,
      price: body.price ?? existing.price,
      type: body.type ?? existing.type,
      status: body.status ?? existing.status,
      beds: body.beds ?? existing.beds,
      baths: body.baths ?? existing.baths,
      sqft: body.sqft ?? existing.sqft,
      year_built: body.year_built ?? existing.year_built,
      images: JSON.stringify(body.images ?? safeJsonParse(existing.images, [])),
      host_name: body.host_name ?? existing.host_name,
      host_avatar: body.host_avatar ?? existing.host_avatar,
      host_is_superhost: body.host_is_superhost !== undefined ? (body.host_is_superhost ? true : false) : existing.host_is_superhost,
      host_duration: body.host_duration ?? existing.host_duration,
      amenities: JSON.stringify(body.amenities ?? safeJsonParse(existing.amenities, [])),
      description: body.description ?? existing.description,
      available_date: body.available_date ?? existing.available_date,
      lat: body.lat ?? existing.lat,
      lng: body.lng ?? existing.lng,
      updated_at: new Date().toISOString(),
    }).eq('id', req.params.id);

    if (error) throw error;

    logAction(req.user!.userId, 'update_property', 'property', req.params.id, `Updated: ${body.title || existing.title}`);

    const updated = (await findPropertyById.get(req.params.id)) as any;
    res.json({ property: formatPropertyRow(updated) });
  } catch (err: any) {
    console.error('Admin update property error:', err);
    res.status(500).json({ error: 'Failed to update property' });
  }
});

// ─── DELETE /api/admin/properties/:id ──────────────────
router.delete('/properties/:id', async (req: Request, res: Response) => {
  try {
    const existing = await findPropertyById.get(req.params.id) as any;
    if (!existing) { res.status(404).json({ error: 'Property not found' }); return; }

    await deleteProperty.run(req.params.id);

    logAction(req.user!.userId, 'delete_property', 'property', req.params.id, `Deleted: ${existing.title}`);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to delete property' });
  }
});

// ─── PATCH /api/admin/properties/:id/status ──────────────
router.patch('/properties/:id/status', async (req: Request, res: Response) => {
  try {
    const { status } = req.body;
    if (!['Active', 'Leased', 'Draft'].includes(status)) {
      res.status(400).json({ error: 'Invalid status' }); return;
    }
    const existing = await findPropertyById.get(req.params.id) as any;
    if (!existing) { res.status(404).json({ error: 'Property not found' }); return; }

    await updatePropertyStatus.run(status, req.params.id);

    logAction(req.user!.userId, 'change_property_status', 'property', req.params.id,
      `Status: ${existing.status} → ${status}`);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update status' });
  }
});

// ─── GET /api/admin/bookings ──────────────────────────
router.get('/bookings', async (req: Request, res: Response) => {
  try {
    const { status, search } = req.query;

    const rows = await findAllBookings.all() as any[];

    // Filter by status
    let filtered: any[] = rows;
    if (status && status !== 'all') {
      filtered = filtered.filter((row: any) => row.status === status);
    }

    // Filter by search (across property title, user name, user email)
    if (search) {
      const term = (search as string).toLowerCase();
      filtered = filtered.filter((row: any) => {
        const pt = (row.properties?.title || '').toLowerCase();
        const un = (row.users?.full_name || '').toLowerCase();
        const ue = (row.users?.email || '').toLowerCase();
        return pt.includes(term) || un.includes(term) || ue.includes(term);
      });
    }

    // Sort by created_at DESC (already sorted by findAllBookings)

    const formatted = filtered.map((row: any) => ({
      id: row.id,
      userId: row.user_id,
      propertyId: row.property_id,
      checkInDate: row.check_in_date,
      checkOutDate: row.check_out_date,
      tenureMonths: row.tenure_months,
      status: row.status,
      totalAmount: row.total_amount,
      paymentMethod: row.payment_method,
      paymentStatus: row.payment_status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      propertyTitle: row.properties?.title ?? null,
      propertyImages: safeJsonParse(row.properties?.images, []),
      propertyNeighborhood: row.properties?.neighborhood ?? null,
      propertyLocation: row.properties?.location ?? null,
      userEmail: row.users?.email ?? null,
      userName: row.users?.full_name ?? null,
    }));
    res.json({ bookings: formatted });
  } catch (err: any) {
    console.error('Admin bookings error:', err);
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
});

// ─── PATCH /api/admin/bookings/:id ─────────────────────
router.patch('/bookings/:id', async (req: Request, res: Response) => {
  try {
    const { status, payment_status } = req.body;
    const booking = await findBookingById.get(req.params.id) as any;
    if (!booking) { res.status(404).json({ error: 'Booking not found' }); return; }
    if (req.body.payment_status !== undefined) {res.status(403).json({error:'Payment status is provider-managed'});return;}
    const allowed:Record<string,string[]>={pending:[],confirmed:['active'],active:['completed'],completed:[],cancelled:[]};
    if(!allowed[booking.status]?.includes(status) || booking.payment_status!=='paid'){res.status(409).json({error:'Invalid booking transition. Unpaid reservations must use the cancellation endpoint.'});return;}


    const VALID_STATUSES = ['pending', 'confirmed', 'active', 'completed', 'cancelled'];
    if (status && !VALID_STATUSES.includes(status)) {
      res.status(400).json({ error: `Invalid status: ${status}` }); return;
    }

    await updateBooking({
      id: req.params.id,
      status: status || booking.status,
      payment_status: payment_status || booking.payment_status,
      tenure_months: booking.tenure_months,
      check_out_date: booking.check_out_date,
    });

    if (status === 'completed' || status === 'cancelled') {
      await cleanupBookingConversation(req.params.id);
    }

    logAction(req.user!.userId, 'update_booking', 'booking', req.params.id,
      `Status: ${booking.status} → ${status || booking.status}`);

    // Fetch the updated booking with joins
    const { data: updated } = await supabase.from('bookings')
      .select('*, properties(title, images, neighborhood, location), users(email, full_name)')
      .eq('id', req.params.id)
      .single();

    res.json({ booking: formatBookingRow(updated) });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update booking' });
  }
});

// ─── DELETE /api/admin/bookings/:id ────────────────────
router.delete('/bookings/:id', async (req: Request, res: Response) => {
  res.status(409).json({error:'Booking records must be retained. Use the cancellation workflow.'}); return;
  try {
    const booking = await findBookingById.get(req.params.id) as any;
    if (!booking) { res.status(404).json({ error: 'Booking not found' }); return; }

    await deleteBooking.run(req.params.id);
    logAction(req.user!.userId, 'delete_booking', 'booking', req.params.id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to delete booking' });
  }
});

// ─── GET /api/admin/users ──────────────────────────────
router.get('/users', async (req: Request, res: Response) => {
  try {
    const { search, role } = req.query;

    let rows = await findAllUsers.all() as any[];

    // Filter by role
    if (role && role !== 'all') {
      rows = rows.filter((row: any) => row.role === role);
    }

    // Filter by search (full_name or email)
    if (search) {
      const term = (search as string).toLowerCase();
      rows = rows.filter((row: any) => {
        const name = (row.full_name || '').toLowerCase();
        const email = (row.email || '').toLowerCase();
        return name.includes(term) || email.includes(term);
      });
    }

    res.json({ users: rows });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// ─── PUT /api/admin/users/:id/role ──────────────────────
router.put('/users/:id/role', async (req: Request, res: Response) => {
  try {
    const { role } = req.body;
    if (!['user', 'admin'].includes(role)) {
      res.status(400).json({ error: 'Invalid role' }); return;
    }

    const { data: user, error } = await supabase.from('users')
      .select('*').eq('id', req.params.id).single();
    if (error || !user) { res.status(404).json({ error: 'User not found' }); return; }

    // Prevent self-demotion
    if (user.id === req.user!.userId && role !== 'admin') {
      res.status(400).json({ error: 'Cannot demote yourself' }); return;
    }

    await updateUserRole.run(req.params.id, role);

    logAction(req.user!.userId, 'change_user_role', 'user', req.params.id,
      `Role: ${user.role} → ${role} (${user.email})`);

    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update user role' });
  }
});

// ─── PUT /api/admin/users/:id ──────────────────────────
router.put('/users/:id', async (req: Request, res: Response) => {
  try {
    const { full_name, phone } = req.body;

    const { data: user, error } = await supabase.from('users')
      .select('*').eq('id', req.params.id).single();
    if (error || !user) { res.status(404).json({ error: 'User not found' }); return; }

    const updates: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };
    if (full_name) updates.full_name = full_name;
    if (phone) updates.phone = phone;

    await supabase.from('users').update(updates).eq('id', req.params.id);

    logAction(req.user!.userId, 'update_user', 'user', req.params.id, `Updated: ${user.email}`);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// ─── GET /api/admin/bookings/export ────────────────────
router.get('/bookings/export', async (req: Request, res: Response) => {
  try {
    const { data: rows, error } = await supabase.from('bookings')
      .select('id, status, total_amount, payment_status, tenure_months, check_in_date, check_out_date, created_at, properties(title, type), users(full_name, email)')
      .order('created_at', { ascending: false });

    if (error) throw error;

    // Build CSV
    const headers = ['ID', 'Status', 'Amount', 'Payment', 'Stay Duration (Days)',
      'Check In', 'Check Out', 'Created', 'Property', 'Type', 'User', 'Email'];
    const csvRows = [headers.join(',')];

    for (const row of (rows || []) as any[]) {
      csvRows.push([
        row.id, row.status, row.total_amount, row.payment_status, row.tenure_months,
        row.check_in_date, row.check_out_date, row.created_at,
        `"${((row.properties?.title) || '').replace(/"/g, '""')}"`,
        row.properties?.type ?? '',
        `"${((row.users?.full_name) || '').replace(/"/g, '""')}"`,
        row.users?.email ?? '',
      ].join(','));
    }

    const csv = csvRows.join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=bookings-export.csv');
    res.send(csv);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to export bookings' });
  }
});

// ─── Helpers ───────────────────────────────────────────

function safeJsonParse(str: any, fallback: any) {
  if (typeof str === 'object') return str;
  try { return JSON.parse(str || '[]'); } catch { return fallback; }
}

function formatPropertyRow(row: any) {
  if (!row) return null;
  return {
    ...row,
    images: safeJsonParse(row.images, []),
    amenities: safeJsonParse(row.amenities, []),
  };
}

function formatBookingRow(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    propertyId: row.property_id,
    checkInDate: row.check_in_date,
    checkOutDate: row.check_out_date,
    tenureMonths: row.tenure_months,
    tenureDays: row.tenure_months,
    status: row.status,
    totalAmount: row.total_amount,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    propertyTitle: row.properties?.title ?? null,
    propertyImages: safeJsonParse(row.properties?.images, []),
    propertyNeighborhood: row.properties?.neighborhood ?? null,
    propertyLocation: row.properties?.location ?? null,
    userEmail: row.users?.email ?? null,
    userName: row.users?.full_name ?? null,
  };
}

// ══════════════════════════════════════════════════════
//  REVIEW QUEUE — property moderation
// ══════════════════════════════════════════════════════

// GET /api/admin/reviews — pending review queue
router.get('/reviews', async (_req: Request, res: Response) => {
  try {
    const rows = await findPropertiesPendingReview.all() as any[];
    const formatted = rows.map((row: any) => ({
      ...row,
      images: safeJsonParse(row.images, []),
      amenities: safeJsonParse(row.amenities, []),
    }));
    res.json({ reviews: formatted });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch review queue' });
  }
});

// GET /api/admin/reviews/:id — review detail with full media + history
router.get('/reviews/:id', async (req: Request, res: Response) => {
  try {
    const property = await findPropertyById.get(req.params.id) as any;
    if (!property) { res.status(404).json({ error: 'Property not found' }); return; }

    // Get host info
    const { data: host } = await supabase.from('users')
      .select('id, email, full_name, phone, avatar_url, role, created_at')
      .eq('id', property.created_by || '')
      .maybeSingle();

    // Get host profile
    const { data: hostProfile } = await supabase.from('host_profiles')
      .select('*')
      .eq('user_id', property.created_by || '')
      .maybeSingle();

    // Get property images
    const { data: images } = await supabase.from('property_images')
      .select('*')
      .eq('property_id', req.params.id)
      .order('sort_order', { ascending: true });

    // Get property videos
    const videos = await getPropertyVideos.all(req.params.id);

    // Get property rules
    const { data: rules } = await supabase.from('property_rules')
      .select('*')
      .eq('property_id', req.params.id)
      .maybeSingle();

    // Get moderation history
    const history = await getModerationLogsByProperty.all(req.params.id);

    // Get bookings for this property
    const { data: bookings } = await supabase.from('bookings')
      .select('*, users(full_name, email)')
      .eq('property_id', req.params.id)
      .order('created_at', { ascending: false });

    res.json({
      property: {
        ...property,
        images: safeJsonParse(property.images, []),
        amenities: safeJsonParse(property.amenities, []),
      },
      host: host || null,
      hostProfile: hostProfile || null,
      images: images || [],
      videos,
      rules: rules || null,
      moderationHistory: history,
      bookings: (bookings || []).map((b: any) => ({
        ...b,
        guest_name: b.users?.full_name ?? null,
        guest_email: b.users?.email ?? null,
      })),
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch review detail' });
  }
});

// PUT /api/admin/reviews/:id/approve
router.put('/reviews/:id/approve', async (req: Request, res: Response) => {
  try {
    const { notes } = req.body;
    const property = await findPropertyById.get(req.params.id) as any;
    if (!property) { res.status(404).json({ error: 'Property not found' }); return; }

    await updatePropertyStatus.run('approved', req.params.id);

    // Log moderation action
    await insertModerationLog.run(
      uuidv4(), req.user!.userId, req.params.id,
      'approved', '', notes || ''
    );

    // Log admin action
    logAction(req.user!.userId, 'approved_property', 'property', req.params.id,
      `Approved listing: ${property.title}`);

    // Notify host
    if (property.created_by) {
      await insertNotification.run({
        id: uuidv4(), user_id: property.created_by,
        type: 'system', title: 'Listing Approved',
        body: `Your listing "${property.title}" has been approved and is now public`,
        reference_type: 'property', reference_id: req.params.id,
      });
    }

    res.json({ success: true, message: 'Property approved' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to approve property' });
  }
});

// PUT /api/admin/reviews/:id/reject
router.put('/reviews/:id/reject', async (req: Request, res: Response) => {
  try {
    const { reason, notes } = req.body;
    if (!reason) { res.status(400).json({ error: 'Rejection reason is required' }); return; }

    const property = await findPropertyById.get(req.params.id) as any;
    if (!property) { res.status(404).json({ error: 'Property not found' }); return; }

    await updatePropertyStatus.run('rejected', req.params.id);

    // Log moderation action
    await insertModerationLog.run(
      uuidv4(), req.user!.userId, req.params.id,
      'rejected', reason, notes || ''
    );

    // Log admin action
    logAction(req.user!.userId, 'rejected_property', 'property', req.params.id,
      `Rejected listing: ${property.title} — ${reason}`);

    // Notify host
    if (property.created_by) {
      await insertNotification.run({
        id: uuidv4(), user_id: property.created_by,
        type: 'system', title: 'Listing Rejected',
        body: `Your listing "${property.title}" was rejected: ${reason}`,
        reference_type: 'property', reference_id: req.params.id,
      });
    }

    res.json({ success: true, message: 'Property rejected' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to reject property' });
  }
});

// PUT /api/admin/reviews/:id/request-edits
router.put('/reviews/:id/request-edits', async (req: Request, res: Response) => {
  try {
    const { reason, notes } = req.body;
    if (!reason) { res.status(400).json({ error: 'Edit request reason is required' }); return; }

    const property = await findPropertyById.get(req.params.id) as any;
    if (!property) { res.status(404).json({ error: 'Property not found' }); return; }

    // Keep as pending_review but add moderation log
    await insertModerationLog.run(
      uuidv4(), req.user!.userId, req.params.id,
      'edit_requested', reason, notes || ''
    );

    logAction(req.user!.userId, 'requested_edits', 'property', req.params.id,
      `Requested edits for: ${property.title} — ${reason}`);

    // Notify host
    if (property.created_by) {
      await insertNotification.run({
        id: uuidv4(), user_id: property.created_by,
        type: 'system', title: 'Edits Requested',
        body: `Changes requested for "${property.title}": ${reason}`,
        reference_type: 'property', reference_id: req.params.id,
      });
    }

    res.json({ success: true, message: 'Edit request sent to host' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to request edits' });
  }
});

// PUT /api/admin/reviews/:id/suspend
router.put('/reviews/:id/suspend', async (req: Request, res: Response) => {
  try {
    const { reason, notes } = req.body;
    if (!reason) { res.status(400).json({ error: 'Suspension reason is required' }); return; }

    const property = await findPropertyById.get(req.params.id) as any;
    if (!property) { res.status(404).json({ error: 'Property not found' }); return; }

    await updatePropertyStatus.run('suspended', req.params.id);

    await insertModerationLog.run(
      uuidv4(), req.user!.userId, req.params.id,
      'suspended', reason, notes || ''
    );

    logAction(req.user!.userId, 'suspended_property', 'property', req.params.id,
      `Suspended listing: ${property.title} — ${reason}`);

    if (property.created_by) {
      await insertNotification.run({
        id: uuidv4(), user_id: property.created_by,
        type: 'system', title: 'Listing Suspended',
        body: `Your listing "${property.title}" was suspended: ${reason}`,
        reference_type: 'property', reference_id: req.params.id,
      });
    }

    res.json({ success: true, message: 'Property suspended' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to suspend property' });
  }
});

// GET /api/admin/reviews-stats — review queue stats
router.get('/reviews-stats', async (_req: Request, res: Response) => {
  try {
    const statuses = ['pending_review', 'approved', 'rejected', 'suspended'];
    const counts: Record<string, number> = {};

    for (const status of statuses) {
      const { count, error } = await supabase.from('properties')
        .select('*', { count: 'exact', head: true })
        .eq('status', status);
      if (error) throw error;
      counts[status] = count ?? 0;
    }

    res.json({
      pending: counts.pending_review,
      approved: counts.approved,
      rejected: counts.rejected,
      suspended: counts.suspended,
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch review stats' });
  }
});

export default router;
