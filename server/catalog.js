import { createHash } from 'node:crypto';
const orders = {featured:['created_at','desc'], 'price-asc':['price','asc'], 'price-desc':['price','desc'], rating:['rating','desc']};
const fields = 'id,title,location,neighborhood,price,type,beds,baths,sqft,rating,reviews,images,amenities,description,lat,lng,created_at';
function bad(message) { throw Object.assign(new Error(message), {status:400}); }
function value(query,key,fallback='') { const v=query[key]??fallback; if(typeof v!=='string')bad(`Invalid ${key}`); return v; }
function number(query,key,fallback,max=1e10) { const raw=value(query,key,String(fallback)); if(!/^\d+(\.\d+)?$/.test(raw))bad(`Invalid ${key}`);const n=Number(raw);if(!Number.isFinite(n)||n<0||n>max)bad(`Invalid ${key}`);return n; }
function text(query,key,max=100) {const s=value(query,key).trim();if(s.length>max)bad(`${key} is too long`);return s.replace(/[^\p{L}\p{N}\s'-]/gu,' ').trim();}
const quote = s => '"'+String(s).replaceAll('\\','\\\\').replaceAll('"','\\"')+'"';
/** Bounded keyset queries: no full-table downloads, exact-count scans, or growing offsets. */
export function catalogQuery(query) {
 const limit=Math.max(1,Math.min(48,Math.floor(number(query,'limit',24,10000))));
 const sort=value(query,'sort','featured');if(!orders[sort])bad('Invalid sort');
 const [column,direction]=orders[sort];
 const params=new URLSearchParams({select:fields,status:'in.(approved,Active)',order:`${column}.${direction},id.${direction}`,limit:String(limit+1)});
 const q=text(query,'q');if(q)params.append('or',`(title.ilike.${quote('*'+q+'*')},neighborhood.ilike.${quote('*'+q+'*')},location.ilike.${quote('*'+q+'*')})`);
 const min=number(query,'minPrice',0),max=number(query,'maxPrice',1e10);if(min>max)bad('Minimum price exceeds maximum price');if(min)params.append('price','gte.'+min);if(max<1e10)params.append('price','lte.'+max);
 for(const k of ['beds','baths'])if(query[k]!==undefined&&query[k]!==''){const n=number(query,k,0,100);params.set(k,(k==='beds'&&n<4?'eq.':'gte.')+n);}
 const type=text(query,'propertyType',30);if(type&&type!=='All'){if(!['Apartment','Villa','House','Studio'].includes(type))bad('Invalid property type');params.set('type','eq.'+type);}
 const area=text(query,'neighborhood');if(area&&area!=='All')params.set('neighborhood','ilike.'+quote(area));
 const amenities=value(query,'amenities');if(amenities.length>100)bad('Too many amenities');for(const a of amenities.split(',').filter(Boolean)){if(!['Wifi','Pool','Gym','Parking','AC','Generator','Security'].includes(a))bad('Invalid amenity');params.append('amenities','ilike.'+quote('*'+a+'*'));}
 const fingerprint=createHash('sha256').update(params.toString()).digest('hex').slice(0,16);
 const cursor=value(query,'cursor');if(cursor){
  if(cursor.length>800)bad('Invalid cursor');let c;try{c=JSON.parse(Buffer.from(cursor,'base64url').toString());}catch{bad('Invalid cursor');}
  if(c?.f!==fingerprint||typeof c.id!=='string'||c.id.length>100||!/^[-\w]+$/.test(c.id))bad('Cursor does not match this search');
  if(column==='created_at'?(typeof c.v!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|[+-]\d\d:\d\d)$/.test(c.v)||!Number.isFinite(Date.parse(c.v))):!Number.isFinite(c.v))bad('Invalid cursor value');
  const op=direction==='asc'?'gt':'lt';params.append('and',`(or(${column}.${op}.${quote(c.v)},and(${column}.eq.${quote(c.v)},id.${op}.${quote(c.id)})))`);
 }
 return {path:'properties?'+params,limit,column,fingerprint};
}
export function catalogPage(rows,plan) {
 const hasMore=rows.length>plan.limit,properties=rows.slice(0,plan.limit),last=properties.at(-1);
 const nextCursor=hasMore&&last?Buffer.from(JSON.stringify({f:plan.fingerprint,id:last.id,v:plan.column==='created_at'?last.created_at:Number(last[plan.column])})).toString('base64url'):null;
 return {properties,page:{hasMore,nextCursor,limit:plan.limit}};
}
export function createCatalogHandler(fetchRows) {
 return async(req,res)=>{try{const plan=catalogQuery(req.query);const data=await fetchRows(plan.path);res.setHeader('Cache-Control','public, max-age=0, s-maxage=30, stale-while-revalidate=30');res.json(catalogPage(data,plan));}catch(e){res.setHeader('Cache-Control','no-store');res.status(e.status||503).json({error:e.status===400?e.message:'Property search is temporarily unavailable. Please retry.'});}};
}
