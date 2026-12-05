/**
 * Centralized environment configuration
 * Loads .env and provides typed access to all settings
 */
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from project root
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

function required(key: string): string {
  const value = process.env[key];
  if (!value) {
    // In development, provide safe defaults for non-critical keys
    if (process.env.NODE_ENV === 'development') {
      console.warn(`[CONFIG] Missing env var ${key}, using development default`);
    } else {
      throw new Error(`Missing required environment variable: ${key}`);
    }
  }
  return value || '';
}

function optional(key: string, fallback: string = ''): string {
  return process.env[key] || fallback;
}

function number(key: string, fallback: number = 0): number {
  const value = process.env[key];
  if (!value) return fallback;
  const num = parseInt(value, 10);
  return isNaN(num) ? fallback : num;
}

export const config = {
  // Core
  port: number('PORT', 3000),
  nodeEnv: optional('NODE_ENV', 'development'),
  appUrl: optional('APP_URL', 'http://localhost:3000'),
  clientUrl: optional('CLIENT_URL', 'http://localhost:3000'),

  // Auth
  jwt: {
    secret: optional('JWT_SECRET', '7even-dev-secret-change-in-production'),
    expiresIn: optional('JWT_EXPIRES_IN', '7d'),
  },

  // Database
  db: {
    path: optional('SQLITE_DB_PATH', './7even.db'),
  },

  // Google OAuth
  google: {
    clientId: optional('GOOGLE_CLIENT_ID'),
    clientSecret: optional('GOOGLE_CLIENT_SECRET'),
    callbackUrl: optional('GOOGLE_CALLBACK_URL', 'http://localhost:3000/api/auth/google/callback'),
  },

  // Paystack
  paystack: {
    secretKey: optional('PAYSTACK_SECRET_KEY'),
    webhookSecret: optional('PAYSTACK_WEBHOOK_SECRET'),
    publicKey: optional('PAYSTACK_PUBLIC_KEY'),
  },

  // Email
  smtp: {
    host: optional('SMTP_HOST'),
    port: number('SMTP_PORT', 587),
    user: optional('SMTP_USER'),
    pass: optional('SMTP_PASS'),
    from: optional('SMTP_FROM', 'noreply@7even.homes'),
  },

  // Maps
  maps: {
    googleApiKey: optional('GOOGLE_MAPS_API_KEY'),
    mapboxApiKey: optional('MAPBOX_API_KEY'),
  },

  // Upload
  upload: {
    maxFileSize: number('MAX_FILE_SIZE', 10 * 1024 * 1024),
    path: optional('UPLOAD_PATH', './uploads'),
  },

  // Security
  security: {
    bcryptSaltRounds: number('BCRYPT_SALT_ROUNDS', 12),
    rateLimitWindow: number('RATE_LIMIT_WINDOW', 15),
    rateLimitMax: number('RATE_LIMIT_MAX_REQUESTS', 100),
  },

  isDev: process.env.NODE_ENV !== 'production',
  isProd: process.env.NODE_ENV === 'production',
} as const;

export default config;
