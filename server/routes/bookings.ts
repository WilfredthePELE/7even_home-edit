/**
 * Bookings routes — CRUD with ownership checks
 */

import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { requireAuth, requireAdmin } from '../auth.js';
import {
  insertBooking,
  findBookingsByUser,
  findAllBookings,
  findBookingById,
  updateBooking,
  deleteBooking,
  findPropertyById,
  getDb,
} from '../db.js';
import { supabase } from '../supabase-client.js';

const router = Router();

const VALID_STATUSES = ['pending', 'confirmed', 'active', 'completed', 'cancelled'];
const VALID_STATUS_TRANSITIONS: Record<string, string[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['active', 'cancelled'],
  active: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};
const MAX_TENURE_DAYS = 365;

function formatBooking(row: any) {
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
    propertyTitle: row.property_title,
    propertyImages: typeof row.property_images === 'string' ? JSON.parse(row.property_images) : row.property_images,
    propertyNeighborhood: row.property_neighborhood,
    propertyLocation: row.property_location,
    userEmail: row.user_email,
    userName: row.user_name,
  };
}

// GET /api/bookings
router.get('/', requireAuth, async (req: Request, res: Response) => {
  try {
    const rows: any[] = [];
    if (req.user!.role === 'admin') {
      const data = await findAllBookings.all() as any[];
      rows.push(...data);
    } else {
      const data = await findBookingsByUser.all(req.user!.userId) as any[];
      rows.push(...data);
    }
    res.json({ bookings: rows.map(formatBooking) });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
});

// GET /api/bookings/:id
router.get('/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const row = await findBookingById.get(req.params.id) as any;
    if (!row) { res.status(404).json({ error: 'Booking not found' }); return; }
    if (req.user!.role !== 'admin' && row.user_id !== req.user!.userId) {
      res.status(403).json({ error: 'Access denied' }); return;
    }
    const { data: fullRow } = await supabase
      .from('bookings')
      .select('*, properties!inner(title, images, neighborhood, location)')
      .eq('id', req.params.id)
      .single();
    res.json({ booking: fullRow ? {
      ...fullRow,
      property_title: (fullRow as any).properties?.title,
      property_images: (fullRow as any).properties?.images,
      property_neighborhood: (fullRow as any).properties?.neighborhood,
      property_location: (fullRow as any).properties?.location,
    } : null });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch booking' });
  }
});

// POST /api/bookings
router.post('/', requireAuth, async (req: Request, res: Response) => {
  try {
    const { property_id, check_in_date, days, tenure_days, tenure_months, payment_method } = req.body;

    const property = await findPropertyById.get(property_id) as any;
    if (!property) { res.status(400).json({ error: 'Property not found' }); return; }

    const rawDuration = days ?? tenure_days ?? tenure_months;
    const tenure = parseInt(rawDuration) || 1;
    if (tenure < 1 || tenure > MAX_TENURE_DAYS) {
      res.status(400).json({ error: `Stay duration must be between 1 and ${MAX_TENURE_DAYS} days` }); return;
    }

    const total_amount = property.price * tenure;
    if (total_amount <= 0) { res.status(400).json({ error: 'Invalid total amount' }); return; }

    const id = uuidv4();
    const checkIn = check_in_date || new Date().toISOString().split('T')[0];
    const checkOut = new Date(checkIn);
    checkOut.setUTCDate(checkOut.getUTCDate() + tenure);
    const check_out_date = checkOut.toISOString().split('T')[0];

    await insertBooking({
      id, user_id: req.user!.userId, property_id,
      check_in_date: checkIn, check_out_date, tenure_months: tenure,
      status: 'pending', total_amount,
      payment_method: payment_method || 'card', payment_status: 'unpaid',
    });

    const { data: fullRow } = await supabase
      .from('bookings')
      .select('*, properties!inner(title, images, neighborhood, location)')
      .eq('id', id)
      .single();

    res.status(201).json({ booking: fullRow ? {
      ...fullRow,
      property_title: (fullRow as any).properties?.title,
      property_images: (fullRow as any).properties?.images,
      property_neighborhood: (fullRow as any).properties?.neighborhood,
      property_location: (fullRow as any).properties?.location,
    } : null });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to create booking' });
  }
});

// PATCH /api/bookings/:id
router.patch('/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const booking = findBookingById.get(req.params.id) as any;
    if (!booking) { res.status(404).json({ error: 'Booking not found' }); return; }
    if (req.user!.role !== 'admin' && booking.user_id !== req.user!.userId) {
      res.status(403).json({ error: 'Access denied' }); return;
    }

    const { status, payment_status, days, tenure_days, tenure_months } = req.body;

    if (status) {
      if (['confirmed', 'completed'].includes(status) && req.user!.role !== 'admin') {
        res.status(403).json({ error: 'Only admins can confirm or complete bookings' }); return;
      }
      if (!VALID_STATUSES.includes(status)) {
        res.status(400).json({ error: `Invalid status: ${status}` }); return;
      }
      const allowed = VALID_STATUS_TRANSITIONS[booking.status] || [];
      if (!allowed.includes(status)) {
        res.status(400).json({ error: `Cannot transition from '${booking.status}' to '${status}'` }); return;
      }
    }

    const requestedTenure = days ?? tenure_days ?? tenure_months;
    const newTenure = requestedTenure !== undefined ? parseInt(requestedTenure) : booking.tenure_months;
    if (newTenure < 1 || newTenure > MAX_TENURE_DAYS) {
      res.status(400).json({ error: `Stay duration must be between 1 and ${MAX_TENURE_DAYS} days` }); return;
    }

    let check_out_date = booking.check_out_date;
    if (requestedTenure !== undefined && newTenure !== booking.tenure_months) {
      const checkIn = new Date(booking.check_in_date);
      checkIn.setUTCDate(checkIn.getUTCDate() + newTenure);
      check_out_date = checkIn.toISOString().split('T')[0];
    }

    updateBooking({
      id: req.params.id,
      status: status || booking.status,
      payment_status: payment_status || booking.payment_status,
      tenure_months: newTenure,
      check_out_date,
    });

    const { data: fullRow } = await supabase
      .from('bookings')
      .select('*, properties!inner(title, images, neighborhood, location)')
      .eq('id', req.params.id)
      .single();

    res.json({ booking: fullRow ? {
      ...fullRow,
      property_title: (fullRow as any).properties?.title,
      property_images: (fullRow as any).properties?.images,
      property_neighborhood: (fullRow as any).properties?.neighborhood,
      property_location: (fullRow as any).properties?.location,
    } : null });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update booking' });
  }
});

// DELETE /api/bookings/:id
router.delete('/:id', requireAuth, (req: Request, res: Response) => {
  try {
    const booking = findBookingById.get(req.params.id) as any;
    if (!booking) { res.status(404).json({ error: 'Booking not found' }); return; }
    if (req.user!.role !== 'admin' && booking.user_id !== req.user!.userId) {
      res.status(403).json({ error: 'Access denied' }); return;
    }
    if (booking.status !== 'pending' && req.user!.role !== 'admin') {
      res.status(400).json({ error: 'Only pending bookings can be cancelled' }); return;
    }
    deleteBooking.run(req.params.id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to delete booking' });
  }
});

export default router;
