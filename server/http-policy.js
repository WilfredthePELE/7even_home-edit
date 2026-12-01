import {randomUUID,createHash} from 'node:crypto';
export function requestPolicy(req,res,next) {
 const id=randomUUID(),start=performance.now();res.setHeader('X-Request-ID',id);res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');res.setHeader('Permissions-Policy','camera=(self), microphone=(), geolocation=(self)');
 if(req.path.startsWith('/api/'))res.setHeader('Cache-Control','no-store');
 res.on('finish',()=>{if(process.env.LOG_REQUESTS==='1')console.log(JSON.stringify({event:'http',requestId:id,method:req.method,route:req.route?.path||'unmatched',status:res.statusCode,durationMs:Math.round(performance.now()-start)}));});next();
}
/** Redis REST is optional locally, but required for consistent limits across replicas. */
export function createAuthLimiter({limit=20,windowMs=60000,maxKeys=10000,now=Date.now,remote=globalThis.fetch}={}) {
 const entries=new Map();let sweep=0;
 return async(req,res,next)=>{
  if(!['POST','PUT','PATCH','DELETE'].includes(req.method))return next();
  const time=now(),key=createHash('sha256').update(req.ip||'unknown').digest('hex');let count;
  try{
   const url=process.env.RATE_LIMIT_REDIS_URL,token=process.env.RATE_LIMIT_REDIS_TOKEN;
   if(url&&token){
    if(!url.startsWith('https://'))throw new Error('Rate limiter requires HTTPS');
    const script="local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('PEXPIRE',KEYS[1],ARGV[1]); end; return n";
    const response=await remote(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(['EVAL',script,'1','7even:auth:'+key,String(windowMs)]),signal:AbortSignal.timeout(2000)});
    const data=await response.json();if(!response.ok||!Number.isInteger(data.result))throw new Error('Rate limiter unavailable');count=data.result;
   }else{
    if(time>=sweep){for(const [k,v] of entries)if(v.until<=time)entries.delete(k);sweep=time+windowMs;}
    let entry=entries.get(key);if(!entry||entry.until<=time){if(!entry&&entries.size>=maxKeys){res.setHeader('Retry-After','60');return res.status(503).json({error:'Sign-in is busy. Please retry shortly.'});}entry={count:0,until:time+windowMs};entries.set(key,entry);}count=++entry.count;
   }
   if(count>limit){res.setHeader('Retry-After',String(Math.ceil(windowMs/1000)));return res.status(429).json({error:'Too many attempts. Please try again shortly.'});}next();
  }catch{res.setHeader('Retry-After','5');res.status(503).json({error:'Sign-in protection is temporarily unavailable. Please retry.'});}
 };
}
