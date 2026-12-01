export async function bookingRequest(path:string,options:RequestInit={}) {
 const token=localStorage.getItem('7even_token');
 const r=await fetch((import.meta.env.VITE_API_URL || '/api')+path,{...options,signal:AbortSignal.timeout(25000),headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...options.headers}});
 const data=await r.json().catch(()=>({error:'Server returned an invalid response'}));
 if(!r.ok)throw new Error(data.error || 'Request failed');return data;
}
