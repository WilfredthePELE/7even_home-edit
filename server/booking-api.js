import express from 'express';
import crypto from 'node:crypto';
import { rows, rA, rAd, asyncRoute } from './runtime.js';
import { dateOnly, addMonths, addDays, validatePayment } from './booking-domain.js';
import { ensureBookingConversation, sweepExpiredStayConversations } from './messaging.js';
const reply=fn=>asyncRoute(fn);
function stay(start,months){try{return [dateOnly(start),addMonths(dateOnly(start),months)];}catch(e){throw Object.assign(e,{status:400});}}
function dailyStay(start,days){try{return [dateOnly(start),addDays(dateOnly(start),days)];}catch(e){throw Object.assign(e,{status:400});}}
const rpc=(name,body)=>rows('rpc/'+name,{method:'POST',body:JSON.stringify(body)});
const paystackKey=()=>{
  const key=(process.env.PAYSTACK_SECRET_KEY || '').trim();
  if (!key) throw Object.assign(new Error('Paystack payments are not configured'),{status:503});
  return key;
};
const paystackWebhookSecret=()=>(process.env.PAYSTACK_WEBHOOK_SECRET || process.env.PAYSTACK_SECRET_KEY || '').trim();
async function paystackRequest(path,options={}) {
  const key=paystackKey();
  const res=await fetch(`https://api.paystack.co${path}`,{
    method:options.method || 'GET',
    headers:{
      Authorization:`Bearer ${key}`,
      'Content-Type':'application/json',
      Accept:'application/json',
      ...options.headers,
    },
    ...(options.body?{body:JSON.stringify(options.body)}:{}),
    signal:AbortSignal.timeout(15000),
  });
  const payload=await res.json().catch(()=>({status:false,message:'Invalid Paystack response'}));
  if (!res.ok || payload?.status===false) {
    throw Object.assign(new Error(payload?.message || 'Paystack request failed'),{status:res.status===404?404:502});
  }
  return payload.data;
}
function verifyPaystackSignature(rawBody,signatureHeader) {
  const secret=paystackWebhookSecret();
  if (!secret || typeof signatureHeader!=='string' || !signatureHeader.trim()) return false;
  const expected=crypto.createHmac('sha512',secret).update(rawBody).digest('hex');
  const provided=signatureHeader.trim().toLowerCase();
  if (expected.length!==provided.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(expected,'utf8'),Buffer.from(provided,'utf8'));
  } catch {
    return false;
  }
}
const appUrl=()=>{
  const raw=String(process.env.APP_URL || 'http://localhost:3000').split(',')[0].trim();
  const u=new URL(raw);
  if (u.protocol!=='https:' && !['localhost','127.0.0.1'].includes(u.hostname)) throw new Error('APP_URL must use HTTPS');
  return u.origin;
};
async function findBooking(id,user) {
  const data=await rows(`bookings?id=eq.${encodeURIComponent(id)}&select=*&limit=1`);
  if (!data.length) throw Object.assign(new Error('Booking not found'),{status:404});
  if (user && user.role!=='admin' && data[0].user_id!==user.userId) throw Object.assign(new Error('Access denied'),{status:403});
  return data[0];
}
async function fulfill(tx) {
  if (!tx?.metadata?.bookingId) return;
  const booking=await findBooking(tx.metadata.bookingId);
  if (!validatePayment(tx,booking)) throw Object.assign(new Error('Payment verification failed'),{status:409});
  const updated=await rpc('confirm_booking_payment',{
    p_booking_id:booking.id,
    p_session_id:tx.reference || String(tx.id || ''),
    p_amount:Number(tx.amount),
  });
  await ensureBookingConversation(updated || { ...booking, payment_status: 'paid', status: 'confirmed' }).catch(()=>{});
}
export function mountWebhook(app) {
  app.post('/api/payments/webhook',express.raw({type:'application/json',limit:'1mb'}),reply(async(req,res)=>{
    if (!paystackWebhookSecret()) return res.status(503).json({error:'Webhook is not configured'});
    const rawBody=Buffer.isBuffer(req.body)?req.body:Buffer.from(typeof req.body==='string'?req.body:JSON.stringify(req.body || {}));
    if (!verifyPaystackSignature(rawBody,req.headers['x-paystack-signature'])) {
      return res.status(400).json({error:'Invalid webhook signature'});
    }
    let event;
    try { event=JSON.parse(rawBody.toString('utf8')); }
    catch { return res.status(400).json({error:'Invalid webhook payload'}); }
    if (event?.event==='charge.success' && event?.data?.reference) {
      const tx=await paystackRequest(`/transaction/verify/${encodeURIComponent(event.data.reference)}`);
      if (tx?.status==='success') await fulfill(tx);
    }
    res.json({received:true});
  }));
}
export function mountBookings(app) {
  function normalizeQuotePayload(raw, fallbackStart, fallbackEnd, fallbackDaysOrMonths, keyName) {
    let payload = Array.isArray(raw) ? raw[0] : raw;
    if (payload && typeof payload === 'object') {
      if (payload.daily_booking_quote && typeof payload.daily_booking_quote === 'object') {
        payload = payload.daily_booking_quote;
      } else if (payload.booking_quote && typeof payload.booking_quote === 'object') {
        payload = payload.booking_quote;
      }
    }
    if (!payload || typeof payload !== 'object' || typeof payload.available !== 'boolean' || !Number.isFinite(Number(payload.total))) {
      throw Object.assign(new Error('Availability quote service returned an incomplete response. Please retry.'), { status: 503 });
    }
    const total = Number(payload.total);
    const subtotal = Number.isFinite(Number(payload.subtotal)) ? Number(payload.subtotal) : total;
    return {
      ...payload,
      available: Boolean(payload.available),
      checkIn: payload.checkIn || fallbackStart,
      checkOut: payload.checkOut || fallbackEnd,
      [keyName]: Number.isFinite(Number(payload[keyName])) ? Number(payload[keyName]) : fallbackDaysOrMonths,
      currency: payload.currency || 'NGN',
      subtotal,
      total,
      fees: payload.fees && typeof payload.fees === 'object' ? payload.fees : {},
    };
  }
  app.get('/api/availability',reply(async(req,res)=>{
    const id=String(req.query.propertyId || '');
    const hasDays=req.query.days!==undefined && req.query.days!=='';
    if (hasDays) {
      const days=Number(req.query.days);const [start,end]=dailyStay(req.query.checkIn,days);
      const raw=await rpc('daily_booking_quote',{p_property_id:id,p_check_in:start,p_days:days});
      return res.json(normalizeQuotePayload(raw,start,end,days,'days'));
    }
    const months=Number(req.query.months);const [start,end]=stay(req.query.checkIn,months);
    const raw=await rpc('booking_quote',{p_property_id:id,p_check_in:start,p_months:months});
    res.json(normalizeQuotePayload(raw,start,end,months,'months'));
  }));
  app.post(['/api/bookings/create','/api/bookings'],rA,reply(async(req,res)=>{
    const body=req.body;const propertyId=body.propertyId || body.property_id;
    const rawDays=body.days ?? body.tenure_days;
    const useDaily=rawDays!==undefined && rawDays!==null && rawDays!=='';
    const days=useDaily ? Number(rawDays) : null;
    const months=useDaily ? null : (body.months ?? body.tenure_months);
    const [checkIn]=useDaily ? dailyStay(body.checkIn || body.check_in_date,days) : stay(body.checkIn || body.check_in_date,months);
    if(typeof propertyId!=='string' || !propertyId)return res.status(400).json({error:'Property is required'});
    if ((body.paymentMethod || body.payment_method || 'card')!=='card') return res.status(503).json({error:'Manual bank transfer is not enabled. Please pay via Paystack.'});
    paystackKey();appUrl();
    const key=req.headers['idempotency-key'];
    if (typeof key!=='string' || !/^[a-zA-Z0-9-]{16,100}$/.test(key)) return res.status(400).json({error:'A valid request identifier is required'});
    const booking=useDaily
      ? await rpc('reserve_daily_booking',{p_user_id:req.user.userId,p_property_id:propertyId,p_check_in:checkIn,p_days:days,p_request_key:key})
      : await rpc('reserve_booking',{p_user_id:req.user.userId,p_property_id:propertyId,p_check_in:checkIn,p_months:months,p_request_key:key});
    res.status(201).json({booking,reference:booking.id});
  }));
  app.post('/api/create-checkout-session',rA,reply(async(req,res)=>{
    const b=await findBooking(req.body.bookingId,req.user);
    if (b.payment_status==='paid') return res.json({paid:true});
    if (b.status!=='pending' || Date.parse(b.hold_expires_at)<=Date.now()) return res.status(409).json({error:'Reservation expired. Please choose your dates again.'});
    paystackKey();
    if (b.stripe_session_id) {
      const existing=await paystackRequest(`/transaction/verify/${encodeURIComponent(b.stripe_session_id)}`).catch(()=>null);
      if (existing?.status==='success') {
        await fulfill(existing);
        return res.json({paid:true});
      }
    }
    if(Date.parse(b.hold_expires_at)-Date.now()<30*60*1000)return res.status(409).json({error:'Checkout window expired. Cancel this unpaid reservation and choose your dates again.'});
    const safeBookingSlug=String(b.id).replace(/[^a-zA-Z0-9_-]/g,'');
    const reference=`7even_${safeBookingSlug}_${crypto.randomBytes(4).toString('hex')}`;
    const preferredCurrency=['NGN','USD','EUR'].includes(String(req.body?.currency || '').toUpperCase())
      ? String(req.body.currency).toUpperCase()
      : 'NGN';
    const initialized=await paystackRequest('/transaction/initialize',{
      method:'POST',
      body:{
        email:req.user.email,
        amount:Math.round(Number(b.total_amount)*100),
        currency:'NGN',
        reference,
        callback_url:`${appUrl()}/bookings?reference=${encodeURIComponent(reference)}`,
        channels:['card','bank','ussd','qr','bank_transfer'],
        metadata:{
          bookingId:b.id,
          userId:b.user_id,
          checkIn:b.check_in_date,
          checkOut:b.check_out_date,
          preferredCurrency,
        },
      },
    });
    const storedRef=initialized.reference || reference;
    await rows(`bookings?id=eq.${b.id}&status=eq.pending`,{method:'PATCH',body:JSON.stringify({stripe_session_id:storedRef})});
    res.json({url:initialized.authorization_url,reference:storedRef});
  }));
  app.post('/api/payments/verify',rA,reply(async(req,res)=>{
    const reference=String(req.body?.reference || req.body?.trxref || req.body?.sessionId || '').trim();
    if (!reference || !/^[a-zA-Z0-9._-]{4,140}$/.test(reference)) return res.status(400).json({error:'Invalid payment reference'});
    const tx=await paystackRequest(`/transaction/verify/${encodeURIComponent(reference)}`);
    const b=await findBooking(tx.metadata?.bookingId,req.user);
    if (tx.status!=='success') return res.json({paid:false,status:tx.status || 'pending'});
    await fulfill(tx);
    res.json({paid:true,bookingId:b.id});
  }));
  const list=async(user,all=false)=>rows(`bookings?${all?'':`user_id=eq.${user.userId}&`}select=*,properties(title,images,location,neighborhood,host_name)&order=created_at.desc`);
  app.get('/api/bookings',rA,reply(async(req,res)=>{await sweepExpiredStayConversations().catch(()=>{});res.json({bookings:await list(req.user)});}));

  app.get('/api/bookings/:id',rA,reply(async(req,res)=>res.json({booking:await findBooking(req.params.id,req.user)})));
  app.delete('/api/bookings/:id',rA,reply(async(req,res)=>{
    const b=await findBooking(req.params.id,req.user);
    if (b.payment_status==='paid') return res.status(409).json({error:'Paid reservations require a reviewed cancellation and refund. Contact support.'});
    if (b.stripe_session_id && process.env.PAYSTACK_SECRET_KEY) {
      const tx=await paystackRequest(`/transaction/verify/${encodeURIComponent(b.stripe_session_id)}`).catch(()=>null);
      if(tx?.status==='success') {await fulfill(tx);return res.status(409).json({error:'Payment received. Contact support for cancellation.'});}
    }
    await rows(`bookings?id=eq.${b.id}&payment_status=eq.unpaid&status=eq.pending`,{method:'PATCH',body:JSON.stringify({status:'cancelled'})});
    res.json({success:true});
  }));
  app.patch('/api/bookings/:id',rA,(_req,res)=>res.status(409).json({error:'Use cancellation or create a new reservation. Payment status is server-managed.'}));
  app.put('/api/bookings/:id/confirm-payment',rA,rAd,(_req,res)=>res.status(409).json({error:'Payment must be independently verified with the provider.'}));
}
