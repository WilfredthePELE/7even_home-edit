/**
 * Properties routes — CRUD with security invariants
 * Uses Node.js built-in SQLite via db helper functions.
 */

import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { requireAuth, requireAdmin, optionalAuth } from '../auth.js';
import {
  findAllProperties,
  findPropertyById,
  findApprovedProperties,
  findApprovedPropertyById,
  insertProperty,
  updateProperty,
  deleteProperty,
  getDb,
} from '../db.js';

const router = Router();

const ALLOWED_PROPERTY_FIELDS = [
  'title', 'location', 'neighborhood', 'price', 'type', 'status',
  'beds', 'baths', 'sqft', 'year_built', 'images',
  'host_name', 'host_avatar', 'host_is_superhost', 'host_duration',
  'amenities', 'description', 'available_date', 'lat', 'lng',
];

const MAX_DESCRIPTION_LENGTH = 10000;
const MAX_TITLE_LENGTH = 200;
const MAX_IMAGES = 20;

function sanitizeProperty(body: any): any {
  const sanitized: any = {};
  for (const field of ALLOWED_PROPERTY_FIELDS) {
    if (body[field] !== undefined) {
      sanitized[field] = body[field];
    }
  }

  if (sanitized.price !== undefined) {
    const price = Number(sanitized.price);
    if (isNaN(price) || price <= 0) throw new Error('Price must be a positive number');
    sanitized.price = price;
  }

  if (sanitized.description !== undefined) {
    if (typeof sanitized.description !== 'string' || sanitized.description.length > MAX_DESCRIPTION_LENGTH)
      throw new Error(`Description too long (max ${MAX_DESCRIPTION_LENGTH} chars)`);
  }

  if (sanitized.title !== undefined) {
    if (typeof sanitized.title !== 'string' || sanitized.title.length > MAX_TITLE_LENGTH)
      throw new Error(`Title too long (max ${MAX_TITLE_LENGTH} chars)`);
  }

  if (sanitized.images !== undefined) {
    if (!Array.isArray(sanitized.images)) throw new Error('Images must be an array');
    if (sanitized.images.length > MAX_IMAGES) throw new Error(`Too many images (max ${MAX_IMAGES})`);
    sanitized.images = JSON.stringify(sanitized.images);
  }

  if (sanitized.amenities !== undefined) {
    if (!Array.isArray(sanitized.amenities)) throw new Error('Amenities must be an array');
    sanitized.amenities = JSON.stringify(sanitized.amenities);
  }

  if (sanitized.type !== undefined && !['Apartment', 'Villa', 'House'].includes(sanitized.type))
    throw new Error('Type must be Apartment, Villa, or House');

  const VALID_STATUSES = ['draft', 'pending_review', 'approved', 'rejected', 'suspended', 'archived', 'Active', 'Leased'];
  if (sanitized.status !== undefined && !VALID_STATUSES.includes(sanitized.status))
    throw new Error(`Status must be one of: ${VALID_STATUSES.join(', ')}`);

  if (sanitized.host_is_superhost !== undefined)
    sanitized.host_is_superhost = sanitized.host_is_superhost ? 1 : 0;

  return sanitized;
}

function formatProperty(row: any) {
  if (!row) return null;
  return {
    ...row,
    images: safeJsonParse(row.images, []),
    amenities: safeJsonParse(row.amenities, []),
    host_is_superhost: !!row.host_is_superhost,
    host: {
      name: row.host_name || '',
      avatar: row.host_avatar || '',
      isSuperhost: !!row.host_is_superhost,
      duration: row.host_duration || '',
    },
    coordinates: { lat: row.lat, lng: row.lng },
    yearBuilt: row.year_built,
    availableDate: row.available_date,
    createdBy: row.created_by,
  };
}

function safeJsonParse(str: any, fallback: any) {
  if (typeof str === 'object') return str;
  try { return JSON.parse(str || '[]'); } catch { return fallback; }
}

// GET /api/properties — public: only approved listings
router.get('/', optionalAuth, async (_req: Request, res: Response) => {
  try {
    const rows = (await findApprovedProperties.all()) as any[];
    res.json({ properties: rows.map(formatProperty) });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch properties' });
  }
});

// GET /api/properties/:id — public: only approved listings
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const row = (await findApprovedPropertyById.get(req.params.id)) as any;
    if (!row) { res.status(404).json({ error: 'Property not found' }); return; }
    res.json({ property: formatProperty(row) });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch property' });
  }
});

// POST /api/properties — admin only
router.post('/', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const sanitized = sanitizeProperty(req.body);
    const id = uuidv4();

    await insertProperty({
      id,
      title: sanitized.title || 'Untitled',
      location: sanitized.location || 'Port Harcourt, NG',
      neighborhood: sanitized.neighborhood || '',
      price: sanitized.price || 0,
      type: sanitized.type || 'Apartment',
      status: sanitized.status || 'Active',
      beds: sanitized.beds || 1,
      baths: sanitized.baths || 1,
      sqft: sanitized.sqft || 500,
      year_built: sanitized.year_built || null,
      rating: 5.0,
      reviews: 0,
      images: sanitized.images || '[]',
      host_name: sanitized.host_name || 'Alpha Portfolio Mgmt',
      host_avatar: sanitized.host_avatar || '',
      host_is_superhost: sanitized.host_is_superhost || 1,
      host_duration: sanitized.host_duration || '5 years',
      amenities: sanitized.amenities || '[]',
      description: sanitized.description || '',
      available_date: sanitized.available_date || 'Available Now',
      lat: sanitized.lat || 4.8156,
      lng: sanitized.lng || 7.0498,
      created_by: req.user!.userId,
    });

    const row = (await findPropertyById.get(id)) as any;
    res.status(201).json({ property: formatProperty(row) });
  } catch (err: any) {
    if (err.message) { res.status(400).json({ error: err.message }); return; }
    res.status(500).json({ error: 'Failed to create property' });
  }
});

// PUT /api/properties/:id
router.put('/:id', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const existing = (await findPropertyById.get(req.params.id)) as any;
    if (!existing) { res.status(404).json({ error: 'Property not found' }); return; }

    const sanitized = sanitizeProperty(req.body);
    await updateProperty({
      id: req.params.id,
      title: sanitized.title ?? existing.title,
      location: sanitized.location ?? existing.location,
      neighborhood: sanitized.neighborhood ?? existing.neighborhood,
      price: sanitized.price ?? existing.price,
      type: sanitized.type ?? existing.type,
      status: sanitized.status ?? existing.status,
      beds: sanitized.beds ?? existing.beds,
      baths: sanitized.baths ?? existing.baths,
      sqft: sanitized.sqft ?? existing.sqft,
      year_built: sanitized.year_built ?? existing.year_built,
      images: sanitized.images ?? existing.images,
      host_name: sanitized.host_name ?? existing.host_name,
      host_avatar: sanitized.host_avatar ?? existing.host_avatar,
      host_is_superhost: sanitized.host_is_superhost ?? existing.host_is_superhost,
      host_duration: sanitized.host_duration ?? existing.host_duration,
      amenities: sanitized.amenities ?? existing.amenities,
      description: sanitized.description ?? existing.description,
      available_date: sanitized.available_date ?? existing.available_date,
      lat: sanitized.lat ?? existing.lat,
      lng: sanitized.lng ?? existing.lng,
    });

    const row = (await findPropertyById.get(req.params.id)) as any;
    res.json({ property: formatProperty(row) });
  } catch (err: any) {
    if (err.message) { res.status(400).json({ error: err.message }); return; }
    res.status(500).json({ error: 'Failed to update property' });
  }
});

// DELETE /api/properties/:id
router.delete('/:id', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const existing = (await findPropertyById.get(req.params.id)) as any;
    if (!existing) { res.status(404).json({ error: 'Property not found' }); return; }
    await deleteProperty.run(req.params.id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to delete property' });
  }
});

export default router;
