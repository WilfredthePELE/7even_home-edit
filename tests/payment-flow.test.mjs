import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import Stripe from 'stripe';
process.env.JWT_SECRET='isolated-payment-test-secret-not-for-production';
process.env.SUPABASE_URL='https://database.test.invalid';
process.env.SUPABASE_SERVICE_ROLE_KEY='test-service';
process.env.STRIPE_SECRET_KEY='sk_test_isolated';
process.env.STRIPE_WEBHOOK_SECRET='whsec_isolated';
process.env.APP_URL='https://app.test.invalid';
const userId='00000000-0000-4000-8000-000000000001';
const booking={id:'00000000-0000-4000-8000-000000000002',user_id:userId,property_id:'property-1',status:'pending',payment_status:'unpaid',check_in_date:'2027-01-01',check_out_date:'2027-02-01',total_amount:270000,hold_expires_at:new Date(Date.now()+35*60000).toISOString()};
const session={id:'cs_test_verified',status:'open',payment_status:'unpaid',amount_total:27000000,currency:'ngn',client_reference_id:userId,metadata:{bookingId:booking.id},url:'https://checkout.stripe.com/test'};
let reserveInput,checkoutInput,confirmCalls=0,settlements=0,failDatabase=false;
const original=globalThis.fetch;
globalThis.fetch=async(input,options={})=>{
 const url=typeof input==='string'?input:input.url||String(input);
 if(url.startsWith('https://api.stripe.com/')){
  if(options.method==='POST'&&new URL(url).pathname==='/v1/checkout/sessions')checkoutInput=new URLSearchParams(String(options.body));
  return Response.json(session);
 }
 if(!url.startsWith(process.env.SUPABASE_URL))return original(input,options);
 if(failDatabase)return Response.json({code:'unavailable'},{status:503});
 const table=new URL(url).pathname.split('/').at(-1);
 if(table==='users')return Response.json([{id:userId,email:'test@example.test',role:'user'}]);
 if(table==='booking_quote')return Response.json({available:true,total:270000,checkOut:'2027-02-01'});
 if(table==='reserve_booking'){reserveInput=JSON.parse(options.body);return Response.json(booking);}
 if(table==='confirm_booking_payment'){
  const body=JSON.parse(options.body);assert.equal(body.p_session_id,session.id);assert.equal(body.p_amount,27000000);
  confirmCalls++;if(booking.payment_status!=='paid'){settlements++;booking.payment_status='paid';booking.status='confirmed';}return Response.json(booking);
 }
 if(table==='bookings'){if(options.method==='PATCH')Object.assign(booking,JSON.parse(options.body));return Response.json([booking]);}
 throw new Error('Unexpected mocked database request: '+table);
};
const {default:app}=await import('../api/index.js');
const {sign}=await import('../server/runtime.js');
const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
const base='http://127.0.0.1:'+server.address().port;
after(async()=>{globalThis.fetch=original;server.closeAllConnections();await new Promise(r=>server.close(r));});
const call=(path,body,extra={})=>original(base+path,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+sign({userId}),...extra},body:JSON.stringify(body)});
test('reservation ignores tampered guest and amount; Stripe receives stored amount; verified settlement is repeatable',async()=>{
 let r=await call('/api/bookings/create',{propertyId:'property-1',checkIn:'2027-01-01',months:1,userId:'attacker',total:1},{'Idempotency-Key':'isolated-reservation-1234',Origin:process.env.APP_URL});
 assert.equal(r.status,201);assert.equal(r.headers.get('access-control-allow-origin'),process.env.APP_URL);
 assert.equal(reserveInput.p_user_id,userId);assert.equal(reserveInput.p_request_key,'isolated-reservation-1234');assert.equal(reserveInput.total,undefined);
 r=await call('/api/create-checkout-session',{bookingId:booking.id,total:1});assert.equal(r.status,200);assert.equal((await r.json()).url,session.url);
 assert.equal(checkoutInput.get('line_items[0][price_data][unit_amount]'),'27000000');assert.equal(checkoutInput.get('client_reference_id'),userId);
 r=await call('/api/payments/verify',{sessionId:session.id});assert.equal((await r.json()).paid,false);assert.equal(confirmCalls,0);
 session.status='complete';session.payment_status='paid';session.amount_total=1;
 r=await call('/api/payments/verify',{sessionId:session.id});assert.equal(r.status,409);assert.equal(confirmCalls,0);
 session.amount_total=27000000;
 r=await call('/api/payments/verify',{sessionId:session.id});assert.equal((await r.json()).paid,true);
 const event=JSON.stringify({id:'evt_test',type:'checkout.session.completed',data:{object:{id:session.id}}});
 const signature=Stripe.webhooks.generateTestHeaderString({payload:event,secret:process.env.STRIPE_WEBHOOK_SECRET});
 for(let i=0;i<2;i++){r=await original(base+'/api/payments/webhook',{method:'POST',headers:{'Content-Type':'application/json','stripe-signature':signature},body:event});assert.equal(r.status,200);}
 assert.equal(confirmCalls,3);assert.equal(settlements,1); // RPC stub models its idempotent contract; SQL needs separate database validation.
});
test('invalid dates, unsigned webhook and database outage fail closed',async()=>{
 let r=await call('/api/bookings/create',{propertyId:'property-1',checkIn:'2027-02-30',months:1});assert.equal(r.status,400);
 r=await call('/api/payments/webhook',{type:'checkout.session.completed'});assert.equal(r.status,400);
 failDatabase=true;r=await call('/api/payments/verify',{sessionId:session.id});assert.equal(r.status,503);failDatabase=false;
});
