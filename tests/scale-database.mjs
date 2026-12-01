import {PGlite} from '@electric-sql/pglite';import {pg_trgm} from '@electric-sql/pglite/contrib/pg_trgm';import fs from 'node:fs';import assert from 'node:assert/strict';
const db=new PGlite({extensions:{pg_trgm}});
try{
 await db.exec('CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role BYPASSRLS;CREATE SCHEMA storage;CREATE TABLE storage.buckets(id text PRIMARY KEY,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);');
 await db.exec(fs.readFileSync(new URL('../supabase-schema.sql',import.meta.url),'utf8').replace('CREATE EXTENSION IF NOT EXISTS "pgcrypto";',''));
 const migration=fs.readFileSync(new URL('../migrations/20260919_scale_foundations.sql',import.meta.url),'utf8');await db.exec(migration);await db.exec(migration);
 const host='00000000-0000-4000-8000-000000000001',guest='00000000-0000-4000-8000-000000000002';await db.query("INSERT INTO users(id,email,role) VALUES($1,'host@test','host'),($2,'guest@test','user')",[host,guest]);
 await db.query("INSERT INTO properties(id,title,neighborhood,price,type,status,created_by) VALUES('home','Lagos home','Town',100000,'Apartment','approved',$1)",[host]);
 const empty=(await db.query('SELECT host_dashboard_summary($1) result',[host])).rows[0].result;assert.equal(empty.totalProperties,1);assert.equal(empty.activeProperties,1);assert.equal(empty.totalBookings,0);assert.deepEqual(empty.monthlyBookings,[]);
 await db.query("INSERT INTO bookings(user_id,property_id,check_in_date,total_amount,payment_status) SELECT $1,'home','2030-01-01',100,'paid' FROM generate_series(1,2501)",[guest]);
 const populated=(await db.query('SELECT host_dashboard_summary($1) result',[host])).rows[0].result;assert.equal(populated.totalBookings,2501);assert.equal(populated.monthlyEarnings,250100);assert.equal(populated.monthlyBookings[0].count,2501);assert.equal(populated.recentBookings.length,5);
 const indexes=(await db.query("SELECT indexname FROM pg_indexes WHERE indexname LIKE 'idx_catalog_%'")).rows;assert.equal(indexes.length,6);
 await db.exec('SET ROLE anon');await assert.rejects(()=>db.query('SELECT host_dashboard_summary($1)',[host]));await db.exec('RESET ROLE');
 console.log('PASS: catalog/trigram indexes, migration rerun, host summary values, and denied anonymous aggregate access in isolated PostgreSQL.');
}catch(error){console.error(error.message, error.position || "");process.exitCode=1;}finally{await db.close();}
