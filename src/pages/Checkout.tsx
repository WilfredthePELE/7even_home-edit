import {useEffect,useRef,useState} from 'react';
import {Link,useParams,useSearchParams} from 'react-router-dom';
import Navbar from '@/components/layout/Navbar';
import {api} from '@/services/api';
import {formatCurrency} from '@/lib/utils/currency';
import {bookingRequest} from '@/services/booking';
import {CheckInDatePopover, addMonthsDateString, formatStayDate} from '@/components/booking/StayCalendarPicker';
import OwnerMessageBox from '@/components/listing/OwnerMessageBox';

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
 return <div className="min-h-screen bg-[#FDFDFC]"><Navbar/><main className="max-w-5xl mx-auto px-4 sm:px-6 pt-20 sm:pt-28 pb-12 sm:pb-16 animate-page-enter">
  <Link to={'/listing/'+id} className="inline-flex items-center gap-1.5 min-h-[44px] text-sm font-medium text-gray-600 hover:text-[#7B1E32] transition-colors">← Back to property</Link><h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#0A0A0A] my-4 sm:my-6">Complete booking</h1>
  {loading && <p role="status" className="text-sm text-gray-600">Loading property…</p>}{error && <p role="alert" className="p-4 bg-red-50 text-red-700 rounded-xl mb-4 text-sm">{error}</p>}
  {property && <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8"><section className="space-y-5">
   {property.images?.[0]?<img src={property.images[0]} alt={property.title} className="w-full aspect-video rounded-2xl sm:rounded-3xl object-cover"/>:<div className="w-full aspect-video rounded-2xl sm:rounded-3xl bg-gray-100 flex items-center justify-center text-gray-500">No property photo available</div>}<h2 className="font-heading text-xl sm:text-2xl font-bold text-[#0A0A0A]">{property.title}</h2>
   <p className="text-sm sm:text-base text-gray-700">{property.location} · {formatCurrency(property.price)} / month</p>
   <p className="text-sm text-gray-500 leading-relaxed">This listing uses a monthly rate. Check-out falls on the same day of the following month, or its last day.</p>
   <div className="space-y-2"><label htmlFor="checkout-checkin" className="block text-sm font-semibold text-[#0A0A0A]">Check-in date</label><CheckInDatePopover id="checkout-checkin" value={checkIn} months={months} disabled={busy} onChange={setCheckIn} onClear={()=>setCheckIn('')} className="h-12"/>{checkIn && <p className="text-xs font-medium text-[#7B1E32] tabular-nums">Check-out: {formatStayDate(addMonthsDateString(checkIn, months))}</p>}</div>
   <label className="block text-sm font-semibold text-[#0A0A0A]">Months<input type="number" min="1" max="24" step="1" value={months} disabled={busy} onChange={e=>setMonths(Number(e.target.value))} className="border border-gray-200 rounded-xl p-3 block w-full mt-2 bg-white text-base sm:text-sm focus:outline-none focus:border-[#7B1E32]"/></label>
   <button onClick={check} disabled={busy||!checkIn} className="bg-[#7B1E32] hover:bg-[#9B2C44] active:scale-[0.98] text-white font-semibold rounded-xl p-4 w-full min-h-12 transition-all duration-150 disabled:opacity-40 cursor-pointer">{busy?'Please wait…':'Check availability and price'}</button>
  </section><div className="space-y-5"><section className="bg-white border border-gray-200 rounded-2xl sm:rounded-3xl p-5 sm:p-6 h-fit space-y-4 shadow-sm"><h2 className="font-heading font-bold text-xl text-[#0A0A0A]">Booking summary</h2>
   {!quote && <p className="text-sm text-gray-600">Select your dates to see the verified total.</p>}
   {quote && <><p className="text-sm font-medium text-[#0A0A0A]">{quote.checkIn} → {quote.checkOut}</p><p className={`text-sm font-medium ${quote.available?'text-green-700':'text-red-700'}`}>{quote.available?'Available now. Dates are reserved when you continue.':'These dates are unavailable.'}</p>
    {Object.entries({Stay:quote.subtotal,'Legal fee':quote.fees.legal,'Agency fee':quote.fees.agency,'Caution deposit':quote.fees.caution,'Service charge':quote.fees.service}).map(([label,value])=><div className="flex justify-between gap-4 text-sm text-gray-700" key={label}><span>{label}</span><span className="tabular-nums font-medium">{formatCurrency(Number(value))}</span></div>)}
    <div className="flex justify-between font-bold text-lg sm:text-xl border-t border-gray-200 pt-4 text-[#0A0A0A]"><span>Total NGN</span><span className="tabular-nums">{formatCurrency(quote.total)}</span></div>
    {api.isLoggedIn()?<button disabled={busy||!quote.available} onClick={pay} className="bg-[#7B1E32] hover:bg-[#9B2C44] active:scale-[0.98] text-white font-semibold rounded-xl p-4 w-full min-h-12 transition-all duration-150 disabled:opacity-40 cursor-pointer">Continue to Stripe</button>:<Link className="inline-flex items-center justify-center w-full h-12 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] active:scale-[0.98] text-white font-semibold text-sm transition-all duration-150" to={'/login?returnTo='+encodeURIComponent('/checkout/'+id+'?checkIn='+checkIn)}>Sign in to reserve and pay</Link>}
    <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">Payment is confirmed only after server verification. Your card details are entered on Stripe.</p></>}
  </section><OwnerMessageBox property={property}/></div></div>}
 </main></div>;
}
