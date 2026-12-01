/**
 * Authentication utilities — JWT + password hashing + middleware
 */

import jwt from 'jsonwebtoken';
import { rA, sign, secret } from './runtime.js';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { findUserById } from './db.js';

const JWT_SECRET = () => secret();
const JWT_EXPIRY = '7d';

export interface TokenPayload {
  userId: string;
  email: string;
  role: 'user' | 'host' | 'admin';
}

export function generateToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET(), { expiresIn: JWT_EXPIRY });
}

export function verifyToken(token: string): TokenPayload {
  return jwt.verify(token, JWT_SECRET(), { algorithms: ['HS256'] }) as TokenPayload;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

// Supports BOTH bcrypt hashes ("$2a$...") and the serverless scrypt format ("salt:hex")
export async function comparePassword(password: string, hash: string): Promise<boolean> {
  if (!hash) return false;
  if (hash.includes(':')) {
    const [salt, key] = hash.split(':');
    if (!salt || !key) return bcrypt.compare(password, hash);
    return new Promise((resolve) => {
      crypto.scrypt(password, salt, 64, (err, derived) => {
        if (err) resolve(false);
        else resolve(derived.toString('hex') === key);
      });
    });
  }
  return bcrypt.compare(password, hash);
}

// Extend Express Request to include user
declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

/**
 * Middleware: require valid JWT token
 */
export function requireAuth(req:Request,res:Response,next:NextFunction):void { void rA(req,res,next); }

/**
 * Middleware: require admin role
 */
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Admin access required' });
    return;
  }
  next();
}

/**
 * Middleware: require host or admin role
 */
export function requireHost(req: Request, res: Response, next: NextFunction): void {
  if (!req.user || (req.user.role !== 'host' && req.user.role !== 'admin')) {
    res.status(403).json({ error: 'Host access required' });
    return;
  }
  next();
}

/**
 * Middleware: optional auth — attaches user if token present, but doesn't reject
 */
export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    try {
      req.user = verifyToken(header.slice(7));
    } catch {
      // Token invalid — just continue without user
    }
  }
  next();
}
