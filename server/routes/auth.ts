/**
 * Auth routes — register, login, Google OAuth
 */

import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import {
  generateToken,
  hashPassword,
  comparePassword,
  requireAuth,
} from '../auth.js';
import {
  insertUser,
  findUserByEmail,
  findUserByGoogleId,
  getDb,
} from '../db.js';
import { supabase } from '../supabase-client.js';

const router = Router();

// POST /api/auth/register
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { email, password, full_name, phone } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters' });
      return;
    }

    const existing = (await findUserByEmail.get(email)) as any;
    if (existing) {
      res.status(409).json({ error: 'Email already registered' });
      return;
    }

    const id = uuidv4();
    const password_hash = await hashPassword(password);

    await insertUser({
      id,
      email: email.toLowerCase().trim(),
      password_hash,
      full_name: full_name || email.split('@')[0],
      phone: phone || '',
      google_id: null,
      role: 'user',
    });

    const token = generateToken({
      userId: id,
      email: email.toLowerCase().trim(),
      role: 'user',
    });

    res.status(201).json({
      token,
      user: { id, email: email.toLowerCase().trim(), full_name: full_name || '', role: 'user' },
    });
  } catch (err: any) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    const user = await findUserByEmail.get(email.toLowerCase().trim()) as any;
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    if (!user.password_hash) {
      res.status(401).json({ error: 'This account uses Google Sign-In. Please sign in with Google.' });
      return;
    }

    const valid = await comparePassword(password, user.password_hash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        phone: user.phone,
        avatar_url: user.avatar_url,
        role: user.role,
      },
    });
  } catch (err: any) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

// POST /api/auth/google — create/find user from Google token
router.post('/google', async (req: Request, res: Response) => {
  try {
    const { google_id, email, full_name, avatar_url } = req.body;

    if (!google_id || !email) {
      res.status(400).json({ error: 'Google ID and email are required' });
      return;
    }

    // Check if user exists by Google ID
    let user = await findUserByGoogleId.get(google_id) as any;

    if (!user) {
      // Check if email exists (maybe user registered with password first)
      const emailUser = await findUserByEmail.get(email.toLowerCase().trim()) as any;
      if (emailUser) {
      // Link Google ID to existing account
        await supabase.from('users').update({
          google_id: google_id,
          avatar_url: avatar_url || undefined,
        }).eq('id', emailUser.id);
        user = emailUser;
      } else {
        // Create new user
        const id = uuidv4();
        await insertUser({
          id,
          email: email.toLowerCase().trim(),
          password_hash: null,
          full_name: full_name || email.split('@')[0],
          phone: '',
          google_id,
          role: 'user',
        });
        user = (await findUserByEmail.get(email.toLowerCase().trim())) as any;
      }
    }

    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        phone: user.phone,
        avatar_url: user.avatar_url,
        role: user.role,
      },
    });
  } catch (err: any) {
    console.error('Google auth error:', err);
    res.status(500).json({ error: 'Google authentication failed' });
  }
});

// GET /api/auth/me — get current user
router.get('/me', requireAuth, async (req: Request, res: Response) => {
  const { data: user } = await supabase
    .from('users')
    .select('id, email, full_name, phone, avatar_url, role, created_at')
    .eq('id', req.user!.userId)
    .single();

  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  res.json({ user });
});

export default router;
