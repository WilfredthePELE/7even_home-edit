import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
process.env.JWT_SECRET='isolated-payment-test-secret-not-for-production';
process.env.SUPABASE_URL='https://database.test.invalid';
process.env.SUPABASE_SERVICE_ROLE_KEY='test-service';
process.env.PAYSTACK_SECRET_KEY='sk_test_paystack_isolated';
process.env.APP_URL='https://app.test.invalid';
const userId='00000000-0000-4000-8000-000000000001';
const booking={id:'00000000-0000-4000-8000-000000000002',user_id:userId,property_id:'property-1',status:'pending',payment_status:'unpaid',check_in_date:'2027-01-01',check_out_date:'2027-02-01',total_amount:270000,hold_expires_at:new Date(Date.now()+35*60000).toISOString()};
const tx={id:9001,reference:'7even_test_verified_ref',status:'pending',amount:27000000,currency:'NGN',metadata:{bookingId:booking.id,userId}};
let reserveInput,dailyReserveInput,initBody,confirmCalls=0,settlements=0,failDatabase=false;
const original=globalThis.fetch;
globalThis.fetch=async(input,options={})=>{
 const url=typeof input==='string'?input:input.url||String(input);
 if(url.startsWith('https://api.paystack.co/')){
  const path=new URL(url).pathname;
  if(options.method==='POST'&&path==='/transaction/initialize'){
   initBody=JSON.parse(String(options.body));
   tx.reference=initBody.reference;
   return Response.json({status:true,message:'Authorization URL created',data:{authorization_url:'https://checkout.paystack.com/test_auth_url',access_code:'ac_test',reference:tx.reference}});
  }
  if(path.startsWith('/transaction/verify/')){
   return Response.json({status:true,message:'Verification successful',data:tx});
  }
 }
 if(!url.startsWith(process.env.SUPABASE_URL))return original(input,options);
 if(failDatabase)return Response.json({code:'unavailable'},{status:503});
 const table=new URL(url).pathname.split('/').at(-1);
 if(table==='users')return Response.json([{id:userId,email:'test@example.test',role:'user'}]);
 if(table==='booking_quote')return Response.json({available:true,total:270000,checkOut:'2027-02-01'});
 if(table==='daily_booking_quote')return Response.json({available:true,subtotal:300000,fees:{service:22500,caution:30000},total:352500,checkOut:'2027-03-04',days:3});
 if(table==='reserve_booking'){reserveInput=JSON.parse(options.body);return Response.json(booking);}
 if(table==='reserve_daily_booking'){dailyReserveInput=JSON.parse(options.body);return Response.json({...booking,id:'00000000-0000-4000-8000-000000000003',check_in_date:'2027-03-01',check_out_date:'2027-03-04',tenure_months:3,total_amount:352500});}
 if(table==='confirm_booking_payment'){
  const body=JSON.parse(options.body);assert.equal(body.p_session_id,tx.reference);assert.equal(body.p_amount,27000000);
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
test('reservation ignores tampered guest and amount; Paystack receives stored amount; verified settlement is repeatable',async()=>{
 let r=await call('/api/bookings/create',{propertyId:'property-1',checkIn:'2027-01-01',months:1,userId:'attacker',total:1},{'Idempotency-Key':'isolated-reservation-1234',Origin:process.env.APP_URL});
 assert.equal(r.status,201);assert.equal(r.headers.get('access-control-allow-origin'),process.env.APP_URL);
 assert.equal(reserveInput.p_user_id,userId);assert.equal(reserveInput.p_request_key,'isolated-reservation-1234');assert.equal(reserveInput.total,undefined);
 r=await call('/api/create-checkout-session',{bookingId:booking.id,total:1});assert.equal(r.status,200);assert.equal((await r.json()).url,'https://checkout.paystack.com/test_auth_url');
 assert.equal(initBody.amount,27000000);assert.equal(initBody.currency,'NGN');assert.equal(initBody.metadata.userId,userId);
 r=await call('/api/payments/verify',{reference:tx.reference});assert.equal((await r.json()).paid,false);assert.equal(confirmCalls,0);
 tx.status='success';tx.amount=1;
 r=await call('/api/payments/verify',{reference:tx.reference});assert.equal(r.status,409);assert.equal(confirmCalls,0);
 tx.amount=27000000;
 r=await call('/api/payments/verify',{reference:tx.reference});assert.equal((await r.json()).paid,true);
 const event=JSON.stringify({event:'charge.success',data:{reference:tx.reference}});
 const signature=crypto.createHmac('sha512',process.env.PAYSTACK_SECRET_KEY).update(event).digest('hex');
 for(let i=0;i<2;i++){r=await original(base+'/api/payments/webhook',{method:'POST',headers:{'Content-Type':'application/json','x-paystack-signature':signature},body:event});assert.equal(r.status,200);}
 assert.equal(confirmCalls,3);assert.equal(settlements,1); // RPC stub models its idempotent contract; SQL needs separate database validation.
});
test('daily shortlet availability and reservation branch onto daily RPCs and ignore tampered totals',async()=>{
 const avail=await original(base+'/api/availability?propertyId=property-1&checkIn=2027-03-01&days=3');
 assert.equal(avail.status,200);const availJson=await avail.json();assert.equal(availJson.total,352500);assert.equal(availJson.days,3);
 const r=await call('/api/bookings/create',{propertyId:'property-1',checkIn:'2027-03-01',days:3,userId:'attacker',total:1},{'Idempotency-Key':'isolated-daily-res-1234',Origin:process.env.APP_URL});
 assert.equal(r.status,201);const body=await r.json();assert.equal(body.booking.total_amount,352500);
 assert.equal(dailyReserveInput.p_user_id,userId);assert.equal(dailyReserveInput.p_days,3);assert.equal(dailyReserveInput.p_request_key,'isolated-daily-res-1234');assert.equal(dailyReserveInput.total,undefined);
});
test('invalid dates, unsigned webhook and database outage fail closed',async()=>{
 let r=await call('/api/bookings/create',{propertyId:'property-1',checkIn:'2027-02-30',days:3});assert.equal(r.status,400);
 r=await call('/api/payments/webhook',{event:'charge.success'});assert.equal(r.status,400);
 failDatabase=true;r=await call('/api/payments/verify',{reference:tx.reference});assert.equal(r.status,503);failDatabase=false;
});
