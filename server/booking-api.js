import express from 'express';
import Stripe from 'stripe';
import { rows, rA, rAd, asyncRoute } from './runtime.js';
import { dateOnly, addMonths, quote, validatePayment } from './booking-domain.js';
import { ensureBookingConversation, sweepExpiredStayConversations } from './messaging.js';
const reply=fn=>asyncRoute(fn);
function stay(start,months){try{return [dateOnly(start),addMonths(dateOnly(start),months)];}catch(e){throw Object.assign(e,{status:400});}}
const rpc=(name,body)=>rows('rpc/'+name,{method:'POST',body:JSON.stringify(body)});
const stripe=()=>{
  if (!process.env.STRIPE_SECRET_KEY) throw Object.assign(new Error('Card payments are not configured'),{status:503});
  return new Stripe(process.env.STRIPE_SECRET_KEY,{timeout:15000,maxNetworkRetries:1,httpClient:Stripe.createFetchHttpClient()});
};
const appUrl=()=>{
  const u=new URL(process.env.APP_URL || 'http://localhost:3000');
  if (u.protocol!=='https:' && !['localhost','127.0.0.1'].includes(u.hostname)) throw new Error('APP_URL must use HTTPS');
  return u.origin;
};
async function findBooking(id,user) {
  const data=await rows(`bookings?id=eq.${encodeURIComponent(id)}&select=*&limit=1`);
  if (!data.length) throw Object.assign(new Error('Booking not found'),{status:404});
  if (user && user.role!=='admin' && data[0].user_id!==user.userId) throw Object.assign(new Error('Access denied'),{status:403});
  return data[0];
}
async function fulfill(session) {
  if (!session.metadata?.bookingId) return;
  const booking=await findBooking(session.metadata.bookingId);
  if (!validatePayment(session,booking)) throw Object.assign(new Error('Payment verification failed'),{status:409});
  const updated=await rpc('confirm_booking_payment',{p_booking_id:booking.id,p_session_id:session.id,p_amount:session.amount_total});
  await ensureBookingConversation(updated || { ...booking, payment_status: 'paid', status: 'confirmed' }).catch(()=>{});
}
export function mountWebhook(app) {
  app.post('/api/payments/webhook',express.raw({type:'application/json',limit:'1mb'}),reply(async(req,res)=>{
    if (!process.env.STRIPE_WEBHOOK_SECRET) return res.status(503).json({error:'Webhook is not configured'});
    let event;
    try { event=stripe().webhooks.constructEvent(req.body,req.headers['stripe-signature'],process.env.STRIPE_WEBHOOK_SECRET); }
    catch { return res.status(400).json({error:'Invalid webhook signature'}); }
    if (['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type)) {
      const session=await stripe().checkout.sessions.retrieve(event.data.object.id);
      if (session.payment_status==='paid') await fulfill(session);
    }
    res.json({received:true});
  }));
}
export function mountBookings(app) {
  app.get('/api/availability',reply(async(req,res)=>{
    const months=Number(req.query.months);const [start]=stay(req.query.checkIn,months);
    const id=String(req.query.propertyId || '');
    const result=await rpc('booking_quote',{p_property_id:id,p_check_in:start,p_months:months});
    res.json(result);
  }));
  app.post(['/api/bookings/create','/api/bookings'],rA,reply(async(req,res)=>{
    const body=req.body;const propertyId=body.propertyId || body.property_id;
    const months=body.months ?? body.tenure_months;
    const [checkIn]=stay(body.checkIn || body.check_in_date,months);
    if(typeof propertyId!=='string' || !propertyId)return res.status(400).json({error:'Property is required'});
    if ((body.paymentMethod || body.payment_method || 'card')!=='card') return res.status(503).json({error:'Bank transfer is not configured. No transfer should be made.'});
    stripe();appUrl();
    const key=req.headers['idempotency-key'];
    if (typeof key!=='string' || !/^[a-zA-Z0-9-]{16,100}$/.test(key)) return res.status(400).json({error:'A valid request identifier is required'});
    const booking=await rpc('reserve_booking',{p_user_id:req.user.userId,p_property_id:propertyId,p_check_in:checkIn,p_months:months,p_request_key:key});
    res.status(201).json({booking,reference:booking.id});
  }));
  app.post('/api/create-checkout-session',rA,reply(async(req,res)=>{
    const b=await findBooking(req.body.bookingId,req.user);
    if (b.payment_status==='paid') return res.json({paid:true});
    if (b.status!=='pending' || Date.parse(b.hold_expires_at)<=Date.now()) return res.status(409).json({error:'Reservation expired. Please choose your dates again.'});
    const client=stripe();
    if (b.stripe_session_id) {
      const existing=await client.checkout.sessions.retrieve(b.stripe_session_id);
      if (existing.status==='open') return res.json({url:existing.url});
      if(existing.payment_status==='paid') {await fulfill(existing);return res.json({paid:true});}
      return res.status(409).json({error:'Checkout expired. Please start a new reservation.'});
    }
    if(Date.parse(b.hold_expires_at)-Date.now()<30*60*1000)return res.status(409).json({error:'Checkout window expired. Cancel this unpaid reservation and choose your dates again.'});
    const session=await client.checkout.sessions.create({
      mode:'payment',payment_method_types:['card'],customer_email:req.user.email,client_reference_id:b.user_id,
      metadata:{bookingId:b.id},expires_at:Math.floor(Date.parse(b.hold_expires_at)/1000),
      line_items:[{price_data:{currency:'ngn',product_data:{name:'7even Homes reservation',description:b.check_in_date+' to '+b.check_out_date},unit_amount:Math.round(Number(b.total_amount)*100)},quantity:1}],
      success_url:appUrl()+'/bookings?session_id={CHECKOUT_SESSION_ID}',cancel_url:appUrl()+'/bookings?payment=cancelled',
    },{idempotencyKey:'booking-'+b.id});
    await rows(`bookings?id=eq.${b.id}&status=eq.pending`,{method:'PATCH',body:JSON.stringify({stripe_session_id:session.id})}).catch(async e=>{await client.checkout.sessions.expire(session.id);throw e;});
    res.json({url:session.url});
  }));
  app.post('/api/payments/verify',rA,reply(async(req,res)=>{
    if (typeof req.body.sessionId!=='string' || !req.body.sessionId.startsWith('cs_')) return res.status(400).json({error:'Invalid payment reference'});
    const session=await stripe().checkout.sessions.retrieve(req.body.sessionId);
    const b=await findBooking(session.metadata?.bookingId,req.user);
    if (session.payment_status!=='paid') return res.json({paid:false,status:'pending'});
    await fulfill(session);res.json({paid:true,bookingId:b.id});
  }));
  const list=async(user,all=false)=>rows(`bookings?${all?'':`user_id=eq.${user.userId}&`}select=*,properties(title,images,location,neighborhood,host_name)&order=created_at.desc`);
  app.get('/api/bookings',rA,reply(async(req,res)=>{await sweepExpiredStayConversations().catch(()=>{});res.json({bookings:await list(req.user)});}));

  app.get('/api/bookings/:id',rA,reply(async(req,res)=>res.json({booking:await findBooking(req.params.id,req.user)})));
  app.delete('/api/bookings/:id',rA,reply(async(req,res)=>{
    const b=await findBooking(req.params.id,req.user);
    if (b.payment_status==='paid') return res.status(409).json({error:'Paid reservations require a reviewed cancellation and refund. Contact support.'});
    if (b.stripe_session_id) {
      const client=stripe();const session=await client.checkout.sessions.retrieve(b.stripe_session_id);
      if(session.payment_status==='paid') {await fulfill(session);return res.status(409).json({error:'Payment received. Contact support for cancellation.'});}
      if(session.status==='open') await client.checkout.sessions.expire(session.id);
    }
    await rows(`bookings?id=eq.${b.id}&payment_status=eq.unpaid&status=eq.pending`,{method:'PATCH',body:JSON.stringify({status:'cancelled'})});
    res.json({success:true});
  }));
  app.patch('/api/bookings/:id',rA,(_req,res)=>res.status(409).json({error:'Use cancellation or create a new reservation. Payment status is server-managed.'}));
  app.put('/api/bookings/:id/confirm-payment',rA,rAd,(_req,res)=>res.status(409).json({error:'Payment must be independently verified with the provider.'}));
}
