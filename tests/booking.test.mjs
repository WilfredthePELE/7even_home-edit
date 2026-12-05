import test from 'node:test';
import assert from 'node:assert/strict';
import {dateOnly,addMonths,addDays,quote,dailyQuote,overlaps,validatePayment} from '../server/booking-domain.js';
test('calendar dates reject normalization and timestamps',()=>{
 for(const value of ['2026-02-30','2025-02-29','2026-13-01','2026-10-01T00:00:00Z','',null])assert.throws(()=>dateOnly(value));
 assert.equal(dateOnly('2028-02-29'),'2028-02-29');
});
test('monthly stays clamp month end and do not depend on local timezone',()=>{
 assert.equal(addMonths('2026-01-31',1),'2026-02-28');
 assert.equal(addMonths('2028-01-31',1),'2028-02-29');
 assert.equal(addMonths('2026-12-31',2),'2027-02-28');
 for(const n of [0,-1,1.5,25,'2',NaN])assert.throws(()=>addMonths('2026-01-01',n));
});
test('daily shortlet stays advance exact calendar days across month and leap boundaries',()=>{
 assert.equal(addDays('2026-02-27',3),'2026-03-02');
 assert.equal(addDays('2028-02-28',2),'2028-03-01');
 assert.equal(addDays('2026-12-30',5),'2027-01-04');
 for(const n of [0,-1,1.5,366,'2',NaN])assert.throws(()=>addDays('2026-01-01',n));
});
test('half-open stays allow checkout-day turnover and reject intersections',()=>{
 assert.equal(overlaps('2026-10-10','2026-10-15','2026-10-12','2026-10-17'),true);
 assert.equal(overlaps('2026-10-10','2026-10-15','2026-10-15','2026-10-17'),false);
 assert.equal(overlaps('2026-10-10','2026-10-15','2026-10-09','2026-10-10'),false);
});
test('NGN totals use integer minor units and all disclosed fees',()=>{
 const q=quote(25000,3);assert.equal(q.subtotal,75000);assert.equal(q.total,240000);assert.equal(q.totalMinor,24000000);
 assert.deepEqual(q.fees,{legal:3750,agency:3750,caution:7500,service:150000});
 assert.throws(()=>quote(-1,1));assert.throws(()=>quote(1.5,1));
});
test('NGN daily shortlet quotes compute per-day subtotal, service fee (7.5%), and refundable caution (10%)',()=>{
 const dq=dailyQuote(100000,3);assert.equal(dq.subtotal,300000);assert.equal(dq.total,352500);assert.equal(dq.totalMinor,35250000);
 assert.deepEqual(dq.fees,{service:22500,caution:30000});
 assert.throws(()=>dailyQuote(-1,1));assert.throws(()=>dailyQuote(1.5,1));assert.throws(()=>dailyQuote(100000,366));
});
test('payment verification binds settled status, amount, currency, guest and booking',()=>{
 const booking={id:'booking-1',user_id:'user-1',total_amount:240000};
 const valid={status:'success',metadata:{bookingId:booking.id,userId:'user-1'},amount:24000000,currency:'NGN'};
 assert.equal(validatePayment(valid,booking),true);
 for(const change of [{status:'failed'},{status:'abandoned'},{amount:1},{currency:'USD'},{metadata:{bookingId:booking.id,userId:'user-2'}},{metadata:{bookingId:'other',userId:'user-1'}},{metadata:{bookingId:booking.id}}])assert.equal(validatePayment({...valid,...change},booking),false);
});
