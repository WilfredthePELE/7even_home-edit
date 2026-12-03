/**
 * Host API routes — dashboard, properties, bookings, calendar, earnings, messages
 * Supabase edition
 */
import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { requireAuth, requireHost } from '../auth.js';
import { supabase } from '../supabase-client.js';
import {
  findPropertiesByHost, findPropertyById, findBookingById,
  findBookingsByHost, getHostStats, getBlockedDates, insertBlockedDate,
  removeBlockedDate, getPayoutsByHost, getHostEarnings, getHostProfile,
  upsertHostProfile, getConversationsByUser, getMessagesByConversation,
  insertMessage, markMessagesRead, getNotifications, getUnreadNotificationsCount,
  markNotificationRead, markAllNotificationsRead, insertNotification,
  updateUserProfile, insertPropertyVideo, getPropertyVideos,
} from '../db.js';
import {
  cleanupBookingConversation,
  sweepExpiredStayConversations,
  broadcastToUsers,
  isPaidActiveBooking,
  isDealEnded,
} from '../messaging.js';

const router = Router();

function safeJsonParse(str: any, fallback: any) {
  if (typeof str === 'object') return str;
  try { return JSON.parse(str || '[]'); } catch { return fallback; }
}

function formatProperty(row: any) {
  if (!row) return null;
  return { ...row, images: safeJsonParse(row.images, []), amenities: safeJsonParse(row.amenities, []) };
}

// ─── Apply to become a host ────────────────────────
router.post('/apply', requireAuth, async (req: Request, res: Response) => {
  try {
    const { bio } = req.body;
    const existing = await getHostProfile.get(req.user!.userId);

    if (!existing) {
      await upsertHostProfile.run({
        id: uuidv4(),
        user_id: req.user!.userId,
        bio: bio || '',
      });
    }

    // Notify admins
    const { data: admins } = await supabase.from('users').select('id').eq('role', 'admin');
    if (admins) {
      for (const admin of admins) {
        await insertNotification.run({
          id: uuidv4(), user_id: admin.id,
          type: 'system', title: 'New Host Application',
          body: `${req.user!.email} wants to become a host`,
          reference_type: 'user', reference_id: req.user!.userId,
        });
      }
    }

    res.json({ success: true, message: 'Application submitted for review' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to submit application' });
  }
});

router.use(requireAuth, requireHost);

// ─── DASHBOARD ─────────────────────────────────────
router.get('/dashboard', async (req: Request, res: Response) => {
  try {
    const stats = await getHostStats(req.user!.userId);
    const unread = await getUnreadNotificationsCount.get(req.user!.userId);
    res.json({ ...stats, unreadNotifications: unread?.count || 0 });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch dashboard' });
  }
});

// ─── PROPERTIES ────────────────────────────────────
router.get('/properties', async (req: Request, res: Response) => {
  try {
    const rows = await findPropertiesByHost.all(req.user!.userId) as any[];
    const formatted = rows.map((r: any) => formatProperty(r));
    res.json({ properties: formatted });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch properties' });
  }
});

router.post('/properties', async (req: Request, res: Response) => {
  try {
    const id = uuidv4();
    const b = req.body;
    if(typeof b.title!=='string'||!b.title.trim()||!Number.isSafeInteger(Number(b.price))||Number(b.price)<=0||!['Apartment','House','Villa'].includes(b.type)){res.status(400).json({error:'Valid title, positive whole-naira price and property type required'});return;}

    const { data: hostUser } = await supabase.from('users')
      .select('full_name, avatar_url').eq('id', req.user!.userId).single();

    const propertyData = {
      id,
      title: b.title || 'Untitled',
      location: b.location || 'Port Harcourt, NG',
      neighborhood: b.neighborhood || '',
      price: b.price || 0,
      type: b.type || 'Apartment',
      status: 'draft',
      beds: b.beds || 1,
      baths: b.baths || 1,
      sqft: b.sqft || 500,
      year_built: b.year_built || null,
      rating: 5.0,
      reviews: 0,
      images: JSON.stringify(b.images || []),
      host_name: hostUser?.full_name || req.user!.email,
      host_avatar: hostUser?.avatar_url || '',
      host_is_superhost: false,
      host_duration: b.host_duration || '1 year',
      amenities: JSON.stringify(b.amenities || []),
      description: b.description || '',
      available_date: b.available_date || 'Available Now',
      lat: b.lat || 4.8156,
      lng: b.lng || 7.0498,
      created_by: req.user!.userId,
    };

    const { error: propErr } = await supabase.from('properties').insert(propertyData);
    if (propErr) throw propErr;

    // Create property rules
    if (b.rules) {
      const { error: rulesErr } = await supabase.from('property_rules').insert({
        id: uuidv4(),
        property_id: id,
        check_in_time: b.rules.check_in_time || '14:00',
        check_out_time: b.rules.check_out_time || '11:00',
        max_guests: b.rules.max_guests || 4,
        smoking_allowed: b.rules.smoking_allowed || false,
        pets_allowed: b.rules.pets_allowed || false,
        parties_allowed: b.rules.parties_allowed || false,
        cleaning_fee: b.rules.cleaning_fee || 0,
        security_deposit: b.rules.security_deposit || 0,
        min_nights: b.rules.min_nights || 1,
      });
      if (rulesErr) throw rulesErr;
    }

    // Save property images
    if (b.images && Array.isArray(b.images)) {
      const imageRows = b.images.map((url: string, idx: number) => ({
        id: uuidv4(), property_id: id, url, is_primary: idx === 0, sort_order: idx,
      }));
      const { error: imgErr } = await supabase.from('property_images').insert(imageRows);
      if (imgErr) throw imgErr;
    }

    const { data: created } = await supabase.from('properties').select('*').eq('id', id).single();
    res.status(201).json({ property: formatProperty(created) });
  } catch (err: any) {
    console.error('Host create property error:', err);
    res.status(500).json({ error: 'Failed to create property' });
  }
});

router.put('/properties/:id', async (req: Request, res: Response) => {
  try {
    const existing = await findPropertyById.get(req.params.id) as any;
    if (!existing) { res.status(404).json({ error: 'Property not found' }); return; }
    if (existing.created_by !== req.user!.userId) {
      res.status(403).json({ error: 'Not your property' }); return;
    }

    const b = req.body;
    const updateData: any = {
      title: b.title ?? existing.title,
      location: b.location ?? existing.location,
      neighborhood: b.neighborhood ?? existing.neighborhood,
      price: b.price ?? existing.price,
      type: b.type ?? existing.type,
      status: 'draft',
      beds: b.beds ?? existing.beds,
      baths: b.baths ?? existing.baths,
      sqft: b.sqft ?? existing.sqft,
      year_built: b.year_built ?? existing.year_built,
      images: JSON.stringify(b.images ?? safeJsonParse(existing.images, [])),
      host_name: b.host_name ?? existing.host_name,
      host_avatar: b.host_avatar ?? existing.host_avatar,
      host_is_superhost: existing.host_is_superhost,
      host_duration: b.host_duration ?? existing.host_duration,
      amenities: JSON.stringify(b.amenities ?? safeJsonParse(existing.amenities, [])),
      description: b.description ?? existing.description,
      available_date: b.available_date ?? existing.available_date,
      lat: b.lat ?? existing.lat,
      lng: b.lng ?? existing.lng,
      updated_at: new Date().toISOString(),
    };

    const { error: updateErr } = await supabase.from('properties')
      .update(updateData).eq('id', req.params.id);
    if (updateErr) throw updateErr;

    if (b.rules) {
      const { data: rulesExist } = await supabase.from('property_rules')
        .select('id').eq('property_id', req.params.id).single();
      if (rulesExist) {
        await supabase.from('property_rules').update({
          check_in_time: b.rules.check_in_time || '14:00',
          check_out_time: b.rules.check_out_time || '11:00',
          max_guests: b.rules.max_guests || 4,
          smoking_allowed: b.rules.smoking_allowed || false,
          pets_allowed: b.rules.pets_allowed || false,
          parties_allowed: b.rules.parties_allowed || false,
          cleaning_fee: b.rules.cleaning_fee || 0,
          security_deposit: b.rules.security_deposit || 0,
          min_nights: b.rules.min_nights || 1,
        }).eq('property_id', req.params.id);
      } else {
        await supabase.from('property_rules').insert({
          id: uuidv4(), property_id: req.params.id,
          check_in_time: b.rules.check_in_time || '14:00',
          check_out_time: b.rules.check_out_time || '11:00',
          max_guests: b.rules.max_guests || 4,
          smoking_allowed: b.rules.smoking_allowed || false,
          pets_allowed: b.rules.pets_allowed || false,
          parties_allowed: b.rules.parties_allowed || false,
          cleaning_fee: b.rules.cleaning_fee || 0,
          security_deposit: b.rules.security_deposit || 0,
          min_nights: b.rules.min_nights || 1,
        });
      }
    }

    const { data: updated } = await supabase.from('properties').select('*').eq('id', req.params.id).single();
    res.json({ property: formatProperty(updated) });
  } catch (err: any) {
    console.error('Host update property error:', err);
    res.status(500).json({ error: 'Failed to update property' });
  }
});

router.delete('/properties/:id', async (req: Request, res: Response) => {
  try {
    const existing = await findPropertyById.get(req.params.id) as any;
    if (!existing) { res.status(404).json({ error: 'Property not found' }); return; }
    if (existing.created_by !== req.user!.userId) {
      res.status(403).json({ error: 'Not your property' }); return;
    }
    await supabase.from('properties').delete().eq('id', req.params.id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to delete property' });
  }
});

// ─── Submit property for review ─────────────────────
router.post('/properties/:id/submit', async (req: Request, res: Response) => {
  try {
    const existing = await findPropertyById.get(req.params.id) as any;
    if (!existing) { res.status(404).json({ error: 'Property not found' }); return; }
    if (existing.created_by !== req.user!.userId) {
      res.status(403).json({ error: 'Not your property' }); return;
    }

    await supabase.from('properties').update({
      status: 'pending_review',
      updated_at: new Date().toISOString(),
    }).eq('id', req.params.id);

    const { data: admins } = await supabase.from('users').select('id').eq('role', 'admin');
    if (admins) {
      for (const admin of admins) {
        await insertNotification.run({
          id: uuidv4(), user_id: admin.id,
          type: 'system', title: 'New Listing for Review',
          body: `${existing.title} submitted for approval`,
          reference_type: 'property', reference_id: req.params.id,
        });
      }
    }

    res.json({ success: true, message: 'Property submitted for review' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to submit property' });
  }
});

// ─── Add images ─────────────────────────────────────
router.post('/properties/:id/images', async (req: Request, res: Response) => {
  try {
    const existing = await findPropertyById.get(req.params.id) as any;
    if (!existing) { res.status(404).json({ error: 'Property not found' }); return; }
    if (existing.created_by !== req.user!.userId) {
      res.status(403).json({ error: 'Not your property' }); return;
    }

    const { urls } = req.body;
    if (!Array.isArray(urls) || urls.length === 0) {
      res.status(400).json({ error: 'No image URLs provided' }); return;
    }

    const currentImages = safeJsonParse(existing.images, []);
    const updatedImages = [...currentImages, ...urls];

    await supabase.from('properties').update({
      images: JSON.stringify(updatedImages),
      updated_at: new Date().toISOString(),
    }).eq('id', req.params.id);

    const imageRows = urls.map((url: string, idx: number) => ({
      id: uuidv4(), property_id: req.params.id, url,
      is_primary: currentImages.length + idx === 0,
      sort_order: currentImages.length + idx,
    }));
    await supabase.from('property_images').insert(imageRows);

    res.json({ success: true, images: updatedImages });
  } catch (err: any) {
    console.error('Add images error:', err);
    res.status(500).json({ error: 'Failed to add images' });
  }
});

// ─── Add videos ─────────────────────────────────────
router.post('/properties/:id/videos', async (req: Request, res: Response) => {
  try {
    const existing = await findPropertyById.get(req.params.id) as any;
    if (!existing) { res.status(404).json({ error: 'Property not found' }); return; }
    if (existing.created_by !== req.user!.userId) {
      res.status(403).json({ error: 'Not your property' }); return;
    }

    const { videos } = req.body;
    if (!Array.isArray(videos) || videos.length === 0) {
      res.status(400).json({ error: 'No videos provided' }); return;
    }

    const { count } = await supabase.from('property_videos')
      .select('*', { count: 'exact', head: true }).eq('property_id', req.params.id);

    for (let idx = 0; idx < videos.length; idx++) {
      const v = videos[idx];
      await insertPropertyVideo.run(
        uuidv4(), req.params.id, v.url,
        v.thumbnail_url || '', v.title || '',
        v.duration || 0, v.file_size || 0,
        (count || 0) + idx
      );
    }

    const allVideos = await getPropertyVideos.all(req.params.id);
    res.status(201).json({ success: true, videos: allVideos });
  } catch (err: any) {
    console.error('Add videos error:', err);
    res.status(500).json({ error: 'Failed to add videos' });
  }
});

router.get('/properties/:id/videos', async (req: Request, res: Response) => {
  try {
    const existing = await findPropertyById.get(req.params.id) as any;
    if (!existing) { res.status(404).json({ error: 'Property not found' }); return; }
    if (existing.created_by !== req.user!.userId) {
      res.status(403).json({ error: 'Not your property' }); return;
    }
    const videos = await getPropertyVideos.all(req.params.id);
    res.json({ videos });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch videos' });
  }
});

router.delete('/properties/:id/videos/:videoId', async (req: Request, res: Response) => {
  try {
    const existing = await findPropertyById.get(req.params.id) as any;
    if (!existing) { res.status(404).json({ error: 'Property not found' }); return; }
    if (existing.created_by !== req.user!.userId) {
      res.status(403).json({ error: 'Not your property' }); return;
    }
    await supabase.from('property_videos').delete()
      .eq('id', req.params.videoId).eq('property_id', req.params.id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to delete video' });
  }
});

// ─── BOOKINGS ──────────────────────────────────────
router.get('/bookings', async (req: Request, res: Response) => {
  try {
    const rows = await findBookingsByHost.all(req.user!.userId) as any[];
    const formatted = rows.map((r: any) => ({
      id: r.id, userId: r.user_id, propertyId: r.property_id,
      checkInDate: r.check_in_date, checkOutDate: r.check_out_date,
      tenureMonths: r.tenure_months, status: r.status,
      totalAmount: r.total_amount, paymentMethod: r.payment_method,
      paymentStatus: r.payment_status, createdAt: r.created_at,
      propertyTitle: r.property_title, propertyImages: safeJsonParse(r.property_images, []),
      propertyNeighborhood: r.property_neighborhood, propertyLocation: r.property_location,
      guestEmail: r.guest_email, guestName: r.guest_name, guestPhone: r.guest_phone,
    }));
    res.json({ bookings: formatted });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
});

router.patch('/bookings/:id/status', async (req: Request, res: Response) => {
  try {
    const { status } = req.body;
    const VALID = ['pending', 'confirmed', 'active', 'completed', 'cancelled'];
    if (!VALID.includes(status)) {
      res.status(400).json({ error: 'Invalid status' }); return;
    }

    const booking = await findBookingById.get(req.params.id) as any;
    if (!booking) { res.status(404).json({ error: 'Booking not found' }); return; }
    if (req.body.payment_status !== undefined) {res.status(403).json({error:'Payment status is provider-managed'});return;}
    const allowed:Record<string,string[]>={pending:[],confirmed:['active'],active:['completed'],completed:[],cancelled:[]};
    if(!allowed[booking.status]?.includes(status) || booking.payment_status!=='paid'){res.status(409).json({error:'Invalid booking transition. Unpaid reservations must use the cancellation endpoint.'});return;}


    const property = await findPropertyById.get(booking.property_id) as any;
    if (!property || property.created_by !== req.user!.userId) {
      res.status(403).json({ error: 'Not your booking' }); return;
    }

    await supabase.from('bookings').update({
      status, updated_at: new Date().toISOString(),
    }).eq('id', req.params.id);

    if (status === 'completed' || status === 'cancelled') {
      await cleanupBookingConversation(req.params.id);
    }

    await insertNotification.run({
      id: uuidv4(), user_id: booking.user_id,
      type: status === 'confirmed' ? 'booking_confirmed' : status === 'cancelled' ? 'booking_cancelled' : 'system',
      title: `Booking ${status}`,
      body: `Your booking for ${property.title} has been ${status}`,
      reference_type: 'booking', reference_id: req.params.id,
    });

    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update booking' });
  }
});

// ─── CALENDAR ──────────────────────────────────────
router.get('/calendar', async (req: Request, res: Response) => {
  try {
    const propertyId = req.query.property_id as string;
    if (!propertyId) {
      const props = await findPropertiesByHost.all(req.user!.userId) as any[];
      const allBlocked: any[] = [];
      for (const p of props) {
        const blocked = await getBlockedDates.all(p.id) as any[];
        allBlocked.push({ propertyId: p.id, propertyTitle: p.title, blockedDates: blocked });
      }
      const bookings = await findBookingsByHost.all(req.user!.userId) as any[];
      const bookingDates = bookings.map((b: any) => ({
        propertyId: b.property_id, propertyTitle: b.property_title,
        checkIn: b.check_in_date, checkOut: b.check_out_date,
        status: b.status, guestName: b.guest_name,
      }));
      res.json({ blocked: allBlocked, bookings: bookingDates });
    } else {
      const prop = await findPropertyById.get(propertyId) as any;
      if (!prop || prop.created_by !== req.user!.userId) {
        res.status(403).json({ error: 'Not your property' }); return;
      }
      const blocked = await getBlockedDates.all(propertyId);
      const { data: propBookings } = await supabase
        .from('bookings')
        .select('check_in_date, check_out_date, status, users!inner(full_name)')
        .eq('property_id', propertyId);
      res.json({
        blocked,
        bookings: (propBookings || []).map((b: any) => ({
          check_in_date: b.check_in_date, check_out_date: b.check_out_date,
          status: b.status, guest_name: b.users?.full_name,
        })),
      });
    }
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch calendar' });
  }
});

router.post('/calendar/block', async (req: Request, res: Response) => {
  try {
    const { property_id, dates, reason } = req.body;
    const prop = await findPropertyById.get(property_id) as any;
    if (!prop || prop.created_by !== req.user!.userId) {
      res.status(403).json({ error: 'Not your property' }); return;
    }
    for (const date of (dates || [])) {
      await insertBlockedDate.run(uuidv4(), property_id, date, reason || '');
    }
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to block dates' });
  }
});

router.delete('/calendar/block', async (req: Request, res: Response) => {
  try {
    const { property_id, dates } = req.body;
    const prop = await findPropertyById.get(property_id) as any;
    if (!prop || prop.created_by !== req.user!.userId) {
      res.status(403).json({ error: 'Not your property' }); return;
    }
    for (const date of (dates || [])) {
      await removeBlockedDate.run(property_id, date);
    }
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to unblock dates' });
  }
});

// ─── EARNINGS ──────────────────────────────────────
router.get('/earnings', async (_req: Request, res: Response) => {
  try {
    const earnings = await getHostEarnings(_req.user!.userId);
    res.json(earnings);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch earnings' });
  }
});

// ─── MESSAGES ──────────────────────────────────────
router.get('/messages', async (req: Request, res: Response) => {
  try {
    await sweepExpiredStayConversations();
    const conversations = (await getConversationsByUser.all(req.user!.userId)) as any[];
    const paidOnly: any[] = [];
    for (const c of conversations || []) {
      if (!c.booking_id) continue;
      const b = await findBookingById.get(c.booking_id) as any;
      if (isPaidActiveBooking(b) && !isDealEnded(b)) {
        paidOnly.push(c);
      }
    }
    res.json({ conversations: paidOnly });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch conversations' });
  }
});

router.get('/messages/:conversationId', async (req: Request, res: Response) => {
  try {
    await sweepExpiredStayConversations();
    const { data: conversation, error: ce } = await supabase.from('conversations').select('guest_id,host_id,booking_id').eq('id', req.params.conversationId).single();
    if (ce || !conversation || ![conversation.guest_id, conversation.host_id].includes(req.user!.userId)) {
      res.status(403).json({ error: 'Not your conversation' });
      return;
    }
    if (!conversation.booking_id) {
      res.status(403).json({ error: 'Messaging unlocks only for confirmed paid stays' });
      return;
    }
    const booking = await findBookingById.get(conversation.booking_id) as any;
    if (!booking || isDealEnded(booking)) {
      if (booking) await cleanupBookingConversation(booking.id);
      res.status(410).json({ cleared: true, error: 'This stay has ended and its chat history has been cleared.' });
      return;
    }
    if (!isPaidActiveBooking(booking)) {
      res.status(403).json({ error: 'Payment must be confirmed before messaging.' });
      return;
    }
    const messages = await getMessagesByConversation.all(req.params.conversationId);
    await markMessagesRead.run(req.params.conversationId, req.user!.userId);
    res.json({ messages });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

router.post('/messages', async (req: Request, res: Response) => {
  try {
    const { conversation_id, content, recipient_id } = req.body;
    let convId = conversation_id;

    if (!convId) {
      const bookingId = req.body.booking_id;
      if (!bookingId) {
        res.status(403).json({ error: 'A confirmed paid booking is required to start a conversation' });
        return;
      }
      const booking = await findBookingById.get(bookingId) as any;
      if (!isPaidActiveBooking(booking) || isDealEnded(booking)) {
        res.status(403).json({ error: 'Messaging unlocks only for active paid stays' });
        return;
      }
      convId = uuidv4();
      const isHost = req.user!.role === 'host';
      await supabase.from('conversations').insert({
        id: convId,
        booking_id: bookingId,
        guest_id: isHost ? recipient_id : req.user!.userId,
        host_id: isHost ? req.user!.userId : recipient_id,
        subject: req.body.subject || 'Residence Stay',
      });
    }

    const { data: conversation, error: ce } = await supabase.from('conversations').select('guest_id,host_id,booking_id').eq('id', convId).single();
    if (ce || !conversation || ![conversation.guest_id, conversation.host_id].includes(req.user!.userId)) {
      res.status(403).json({ error: 'Not your conversation' });
      return;
    }
    if (!conversation.booking_id) {
      res.status(403).json({ error: 'Messaging unlocks only for confirmed paid stays' });
      return;
    }
    const booking = await findBookingById.get(conversation.booking_id) as any;
    if (!booking || isDealEnded(booking)) {
      if (booking) await cleanupBookingConversation(booking.id);
      res.status(410).json({ cleared: true, error: 'This stay has ended and its chat history has been cleared.' });
      return;
    }
    if (!isPaidActiveBooking(booking)) {
      res.status(403).json({ error: 'Payment must be confirmed before messaging.' });
      return;
    }
    if (typeof content !== 'string' || !content.trim() || content.length > 5000) {
      res.status(400).json({ error: 'Message must contain 1–5000 characters' });
      return;
    }
    const trimmedContent = content.trim();
    const msgId = uuidv4();
    const createdAt = new Date().toISOString();
    await insertMessage.run(msgId, convId, req.user!.userId, trimmedContent);

    const targetRecipient = req.user!.userId === conversation.guest_id ? conversation.host_id : conversation.guest_id;
    if (targetRecipient) {
      await insertNotification.run({
        id: uuidv4(), user_id: targetRecipient,
        type: 'message', title: 'New message',
        body: trimmedContent.slice(0, 100),
        reference_type: 'conversation', reference_id: convId,
      });
    }

    const message = {
      id: msgId,
      conversation_id: convId,
      sender_id: req.user!.userId,
      content: trimmedContent,
      read: false,
      created_at: createdAt,
    };
    broadcastToUsers([conversation.guest_id, conversation.host_id], {
      type: 'message:created',
      conversationId: convId,
      bookingId: conversation.booking_id,
      message,
    });

    res.status(201).json({ message, conversation_id: convId });
  } catch (err: any) {
    console.error('Send message error:', err);
    res.status(500).json({ error: 'Failed to send message' });
  }
});

// ─── NOTIFICATIONS ─────────────────────────────────
router.get('/notifications', async (req: Request, res: Response) => {
  try {
    const notifs = await getNotifications.all(req.user!.userId);
    const unread = await getUnreadNotificationsCount.get(req.user!.userId);
    res.json({ notifications: notifs, unreadCount: unread?.count || 0 });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

router.post('/notifications/:id/read', async (req: Request, res: Response) => {
  try {
    await markNotificationRead.run(req.params.id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to mark read' });
  }
});

router.post('/notifications/read-all', async (req: Request, res: Response) => {
  try {
    await markAllNotificationsRead.run(req.user!.userId);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to mark all read' });
  }
});

// ─── PROFILE ───────────────────────────────────────
router.get('/profile', async (req: Request, res: Response) => {
  try {
    const { data: user } = await supabase.from('users')
      .select('id, email, full_name, phone, avatar_url, role, created_at')
      .eq('id', req.user!.userId).single();
    const profile = await getHostProfile.get(req.user!.userId);
    res.json({ user, profile });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

router.put('/profile', async (req: Request, res: Response) => {
  try {
    const { full_name, phone, avatar_url, bio } = req.body;
    await updateUserProfile.run(req.user!.userId, full_name, phone, avatar_url);

    if (bio !== undefined) {
      const existing = await getHostProfile.get(req.user!.userId);
      await upsertHostProfile.run({
        id: (existing as any)?.id || uuidv4(),
        user_id: req.user!.userId,
        bio,
      });
    }

    const { data: user } = await supabase.from('users')
      .select('id, email, full_name, phone, avatar_url, role')
      .eq('id', req.user!.userId).single();
    res.json({ user });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

export default router;
