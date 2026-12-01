import {useEffect,useRef,useState} from 'react';
import {Link,useParams,useSearchParams} from 'react-router-dom';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import {api} from '@/services/api';
import {formatCurrency} from '@/lib/utils/currency';
import {bookingRequest} from '@/services/booking';

export default function Checkout(){
 const {id}=useParams();const [params]=useSearchParams();
 const [property,setProperty]=useState<any>(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const [checkIn,setCheckIn]=useState(params.get('checkIn') || ''),[months,setMonths]=useState(()=>{const m=Number(params.get('months'));return Number.isInteger(m)&&m>=1&&m<=24?m:1;}),[quote,setQuote]=useState<any>(null),[busy,setBusy]=useState(false);
 const key=useRef(''), submitting=useRef(false);
 useEffect(()=>{let active=true;setLoading(true);setProperty(null);api.getProperty(id!).then(d=>{if(active)setProperty(d.property);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[id]);
 useEffect(()=>{setQuote(null);key.current='';},[id,checkIn,months]);
 const check=async()=>{
  if(submitting.current)return;submitting.current=true;setBusy(true);setError('');
  try {setQuote(await bookingRequest('/availability?'+new URLSearchParams({propertyId:id!,checkIn,months:String(months)})));}
  catch(e){setError(e instanceof Error?e.message:'Availability check failed');}finally{submitting.current=false;setBusy(false);}
 };
 const pay=async()=>{
  if(submitting.current || !quote?.available)return;submitting.current=true;setBusy(true);setError('');
  try {
   const storageKey='7even-reservation:'+id+':'+checkIn+':'+months;
   key.current=key.current || sessionStorage.getItem(storageKey) || crypto.randomUUID();sessionStorage.setItem(storageKey,key.current);
   const {booking}=await bookingRequest('/bookings/create',{method:'POST',headers:{'Idempotency-Key':key.current},body:JSON.stringify({propertyId:id,checkIn,months,paymentMethod:'card'})});
   if(booking.status==='cancelled'||(booking.hold_expires_at&&Date.parse(booking.hold_expires_at)<=Date.now()&&booking.payment_status!=='paid')){sessionStorage.removeItem(storageKey);key.current='';throw new Error('The previous reservation expired or was cancelled. Check availability and try again.');}
   const result=await bookingRequest('/create-checkout-session',{method:'POST',body:JSON.stringify({bookingId:booking.id})});
   if(result.paid){window.location.assign('/bookings');return;}
   const target=new URL(result.url);
   if(target.protocol!=='https:' || target.hostname!=='checkout.stripe.com')throw new Error('Invalid checkout destination');
   window.location.assign(target.href);
  }catch(e){setError(e instanceof Error?e.message:'Payment could not be started');}finally{submitting.current=false;setBusy(false);}
 };
 return <div className="min-h-screen bg-white"><Navbar/><main className="max-w-5xl mx-auto px-5 pt-28 pb-24">
  <Link to={'/listing/'+id} className="text-sm text-gray-500">← Back to property</Link><h1 className="text-3xl font-black my-6">Complete booking</h1>
  {loading && <p role="status">Loading property…</p>}{error && <p role="alert" className="p-4 bg-red-50 text-red-700 rounded-xl mb-4">{error}</p>}
  {property && <div className="grid md:grid-cols-2 gap-8"><section className="space-y-5">
   {property.images?.[0]?<img src={property.images[0]} alt={property.title} className="w-full aspect-video rounded-3xl object-cover"/>:<div className="w-full aspect-video rounded-3xl bg-gray-100 flex items-center justify-center text-gray-500">No property photo available</div>}<h2 className="text-2xl font-bold">{property.title}</h2>
   <p>{property.location} · {formatCurrency(property.price)} / month</p>
   <p className="text-sm text-gray-500">This listing uses a monthly rate. Check-out falls on the same day of the following month, or its last day.</p>
   <label className="block font-semibold">Check-in<input type="date" value={checkIn} disabled={busy} onChange={e=>setCheckIn(e.target.value)} className="border rounded-xl p-3 block w-full mt-2"/></label>
   <label className="block font-semibold">Months<input type="number" min="1" max="24" step="1" value={months} disabled={busy} onChange={e=>setMonths(Number(e.target.value))} className="border rounded-xl p-3 block w-full mt-2"/></label>
   <button onClick={check} disabled={busy||!checkIn} className="bg-black text-white rounded-xl p-4 w-full disabled:opacity-40">{busy?'Please wait…':'Check availability and price'}</button>
  </section><section className="bg-gray-50 border rounded-3xl p-6 h-fit space-y-4"><h2 className="font-bold text-xl">Booking summary</h2>
   {!quote && <p>Select your dates to see the verified total.</p>}
   {quote && <><p>{quote.checkIn} → {quote.checkOut}</p><p className={quote.available?'text-green-700':'text-red-700'}>{quote.available?'Available now. Dates are reserved when you continue.':'These dates are unavailable.'}</p>
    {Object.entries({Stay:quote.subtotal,'Legal fee':quote.fees.legal,'Agency fee':quote.fees.agency,'Caution deposit':quote.fees.caution,'Service charge':quote.fees.service}).map(([label,value])=><div className="flex justify-between gap-4" key={label}><span>{label}</span><span>{formatCurrency(Number(value))}</span></div>)}
    <div className="flex justify-between font-bold text-xl border-t pt-4"><span>Total NGN</span><span>{formatCurrency(quote.total)}</span></div>
    {api.isLoggedIn()?<button disabled={busy||!quote.available} onClick={pay} className="bg-black text-white rounded-xl p-4 w-full disabled:opacity-40">Continue to Stripe</button>:<Link className="block underline" to={'/login?returnTo='+encodeURIComponent('/checkout/'+id+'?checkIn='+checkIn)}>Sign in to reserve and pay</Link>}
    <p className="text-sm text-gray-500">Payment is confirmed only after server verification. Your card details are entered on Stripe.</p></>}
  </section></div>}
 </main><Footer/></div>;
}
