import {PGlite} from '@electric-sql/pglite';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root=new URL('../',import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1');
const db=new PGlite();
try{
 await db.exec(`CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role BYPASSRLS;CREATE SCHEMA storage;CREATE TABLE storage.buckets(id text PRIMARY KEY,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);`);
 // PGlite includes gen_random_uuid; pgcrypto is not bundled. No other schema transformations.
 await db.exec(fs.readFileSync(root+'supabase-schema.sql','utf8').replace('CREATE EXTENSION IF NOT EXISTS "pgcrypto";',''));
 for(let i=0;i<2;i++)for(const file of ['migrations/20260918_booking_integrity.sql','migrations/20260918_supporting_tables.sql'])await db.exec(fs.readFileSync(root+file,'utf8'));
 const guest='00000000-0000-4000-8000-000000000001',host='00000000-0000-4000-8000-000000000002';
 await db.query("INSERT INTO users(id,email,role) VALUES($1,'guest@test.invalid','user'),($2,'host@test.invalid','host')",[guest,host]);
 await db.query("INSERT INTO properties(id,title,neighborhood,price,type,status,created_by) VALUES('test','Test','Town',100000,'Apartment','approved',$1),('draft','Draft','Town',100000,'House','draft',$1)",[host]);
 const call=async(sql,params)=>(await db.query(sql,params)).rows[0].result;
 let q=await call("SELECT booking_quote('test','2030-01-31',1) AS result");assert.equal(q.checkOut,'2030-02-28');assert.equal(q.total,270000);assert.equal(q.available,true);
 const params=[guest,'test','2030-01-31',1,'idempotent-reservation-1'];
 const reserve="SELECT reserve_booking($1,$2,$3,$4,$5) AS result";
 const b=await call(reserve,params);assert.equal(b.total_amount,270000);assert.equal((await call(reserve,params)).id,b.id);
 await assert.rejects(()=>call(reserve,[guest,'test','2030-02-01',1,'new-overlapping-request']));
 await assert.rejects(()=>db.query("INSERT INTO blocked_dates(property_id,date) VALUES('test','2030-02-10')"),/Dates already reserved/);
 await db.query("INSERT INTO blocked_dates(property_id,date) VALUES('test','2030-04-01')");
 q=await call("SELECT booking_quote('test','2030-04-01',1) AS result");assert.equal(q.available,false);
 await db.query('SELECT confirm_booking_payment($1,$2,$3)',[b.id,'cs_verified',27000000]);
 await db.query('SELECT confirm_booking_payment($1,$2,$3)',[b.id,'cs_verified',27000000]);
 const n=await db.query("SELECT count(*)::int AS total FROM notifications WHERE type='payment_success'");assert.equal(n.rows[0].total,1);
 await assert.rejects(()=>db.query('SELECT confirm_booking_payment($1,$2,$3)',[b.id,'cs_wrong',27000000]));
 q=await call("SELECT booking_quote('test','2030-02-28',1) AS result");assert.equal(q.available,true);
 await db.exec('SET ROLE anon');
 assert.deepEqual((await db.query('SELECT id FROM properties')).rows,[{id:'test'}]);
 await assert.rejects(()=>db.query('SELECT * FROM users'));
 await assert.rejects(()=>db.query("SELECT booking_quote('test','2030-02-28',1)"));
 await db.exec('RESET ROLE');
 console.log('PASS: migration reruns, real SQL quotes, month-end dates, retry identity, overlap rejection, host block rejection, payment idempotency, session binding, checkout-day turnover, private-table and RPC permissions, public listing RLS.');
}finally{await db.close();}
