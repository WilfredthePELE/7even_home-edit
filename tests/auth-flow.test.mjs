import {test,after} from 'node:test';
import assert from 'node:assert/strict';
process.env.JWT_SECRET='isolated-auth-test-secret-never-use-in-production';
process.env.SUPABASE_URL='https://auth-database.test.invalid';process.env.SUPABASE_SERVICE_ROLE_KEY='test-service';
const realFetch=globalThis.fetch;let user;
globalThis.fetch=async(input,options={})=>{
 const url=String(input);if(!url.startsWith(process.env.SUPABASE_URL))return realFetch(input,options);
 const table=new URL(url).pathname.split('/').at(-1);
 assert.equal(table,'users');
 if(options.method==='POST'){user=JSON.parse(options.body);return new Response(null,{status:204});}
 if(options.method==='PATCH'){Object.assign(user,JSON.parse(options.body));return new Response(null,{status:204});}
 return Response.json(user?[user]:[]);
};
const {default:app}=await import('../api/index.js');const {verify}=await import('../server/runtime.js');
const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
const base='http://127.0.0.1:'+server.address().port;
after(async()=>{globalThis.fetch=realFetch;server.closeAllConnections();await new Promise(r=>server.close(r));});
const post=(path,body,token)=>realFetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});
test('register, login and password change persist hashes and reject client privilege escalation',async()=>{
 let r=await post('/api/auth/register',{email:'TEST@example.test',password:'initial-password-123',full_name:'Guest',role:'admin'});assert.equal(r.status,201);
 const result=await r.json();assert.equal(user.role,'user');assert.equal(user.email,'test@example.test');assert.notEqual(user.password_hash,'initial-password-123');
 const claims=verify(result.token);assert.ok(claims.exp>claims.iat);assert.ok(claims.exp-claims.iat<=7*24*60*60);
 r=await post('/api/auth/login',{email:user.email,password:'wrong-password'});assert.equal(r.status,401);
 r=await post('/api/auth/login',{email:user.email,password:'initial-password-123'});assert.equal(r.status,200);
 r=await post('/api/auth/change-password',{currentPassword:'wrong-password',newPassword:'replacement-password-123'},result.token);assert.equal(r.status,401);
 r=await post('/api/auth/change-password',{currentPassword:'initial-password-123',newPassword:'replacement-password-123'},result.token);assert.equal(r.status,200);
 r=await post('/api/auth/login',{email:user.email,password:'initial-password-123'});assert.equal(r.status,401);
 r=await post('/api/auth/login',{email:user.email,password:'replacement-password-123'});assert.equal(r.status,200);
});
