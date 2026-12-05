import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { mockSbFetch } from './mock-supabase.js';

const DEV_JWT_SECRET = crypto.randomBytes(32).toString('hex');

export const sbUrl = () => (process.env.SUPABASE_URL || '').trim().replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '');
export const anonKey = () => (process.env.SUPABASE_ANON_KEY || '').trim();
export const serviceKey = () => (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
export function secret() {
  const value = (process.env.JWT_SECRET || '').trim();
  if (!value && (!sbUrl() || !serviceKey()) && process.env.NODE_ENV !== 'production') {
    return DEV_JWT_SECRET;
  }
  if (!value || value.length < 32) throw Object.assign(new Error('Authentication is not configured'), { status: 503 });
  return value;
}
export async function sbFetch(path, options = {}) {
  if (!sbUrl() || !serviceKey()) return mockSbFetch(path, options);
  const response = await fetch(`${sbUrl()}/rest/v1/${path}`, {
    ...options, signal: options.signal || AbortSignal.timeout(15000),
    headers: { apikey: anonKey() || serviceKey(), Authorization: `Bearer ${serviceKey()}`, 'Content-Type': 'application/json', Accept: 'application/json', ...options.headers },
  });
  if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    const conflict = ['23505','23P01','P0001'].includes(detail.code);
    throw Object.assign(new Error(conflict ? 'Dates are unavailable or the request already exists' : 'Database request failed'), { status: conflict ? 409 : 503, code: detail.code });
  }
  return response;
}
export async function rows(path, options) { const r=await sbFetch(path,options);return r.status===204 ? null : r.json(); }
export function sign(payload) { return jwt.sign(payload, secret(), { expiresIn: '7d', algorithm: 'HS256' }); }
export function verify(token) {
  try { const p=jwt.verify(token,secret(),{algorithms:['HS256']}); return typeof p==='object' && typeof p.userId==='string' && typeof p.exp==='number' ? p : null; } catch { return null; }
}
export async function comparePw(password, stored) {
  if (typeof stored !== 'string' || typeof password !== 'string') return false;
  if (stored.startsWith('$2')) return bcrypt.compare(password,stored);
  const [salt,key]=stored.split(':');
  if (!salt || !/^[a-f0-9]{128}$/i.test(key || '')) return false;
  const derived=await new Promise((resolve,reject)=>crypto.scrypt(password,salt,64,(err,result)=>err?reject(err):resolve(result)));
  return crypto.timingSafeEqual(derived,Buffer.from(key,'hex'));
}
export async function verifiedSupabaseUser(token) {
  if (!token || !sbUrl()) return null;
  const r=await fetch(`${sbUrl()}/auth/v1/user`,{headers:{apikey:anonKey() || serviceKey(),Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(10000)});
  if (!r.ok) return null;
  const user=await r.json();
  return user.id && user.email && user.email_confirmed_at ? user : null;
}
export async function rA(req,res,next) {
  try {
    secret();
    const token=req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : '';
    if (!token) return res.status(401).json({error:'Authentication required'});
    let payload=verify(token);
    if (!payload) {
      const identity=await verifiedSupabaseUser(token);
      if (!identity) return res.status(401).json({error:'Invalid or expired session'});
      let linked=await rows(`users?google_id=eq.${encodeURIComponent(identity.id)}&select=id,email,role&limit=1`);
      if(!linked.length){
        const email=identity.email.toLowerCase();linked=await rows(`users?email=eq.${encodeURIComponent(email)}&select=id,email,role&limit=1`);
        if(linked.length)await sbFetch('users?id=eq.'+linked[0].id,{method:'PATCH',body:JSON.stringify({google_id:identity.id})});
        else {linked=await rows('users',{method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify({id:identity.id,email,google_id:identity.id,full_name:identity.user_metadata?.full_name || '',role:'user'})});}
      }
      payload={userId:linked[0].id};
    }
    const users=await rows(`users?id=eq.${encodeURIComponent(payload.userId)}&select=id,email,role&limit=1`);
    if (!users.length) return res.status(401).json({error:'Account no longer exists'});
    req.user={userId:users[0].id,email:users[0].email,role:users[0].role};
    next();
  } catch(e) { res.status(e.status || 503).json({error:'Unable to validate session. Please retry.'}); }
}
export function rAd(req,res,next) { return req.user?.role==='admin' ? next() : res.status(403).json({error:'Admin access required'}); }
export function rH(req,res,next) { return ['admin','host'].includes(req.user?.role) ? next() : res.status(403).json({error:'Host access required'}); }
export const asyncRoute=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
export async function ownsProperty(user,id) {
  const list=await rows(`properties?id=eq.${encodeURIComponent(id)}&select=id,created_by,status&limit=1`);
  return list.length && (user.role==='admin' || list[0].created_by===user.userId);
}
