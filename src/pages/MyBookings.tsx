import {useEffect,useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import {api} from '@/services/api';
import {bookingRequest} from '@/services/booking';
import {formatCurrency} from '@/lib/utils/currency';
export default function MyBookings(){
 const [params]=useSearchParams();const [bookings,setBookings]=useState<any[]>([]),[error,setError]=useState(''),[loading,setLoading]=useState(true),[notice,setNotice]=useState(''),[busy,setBusy]=useState('');
 const load=async()=>{setError('');try {setBookings((await api.getBookings()).bookings);}catch(e){setError(e instanceof Error?e.message:'Could not load bookings');}finally{setLoading(false);}};
 useEffect(()=>{let active=true;if(!api.isLoggedIn()){setLoading(false);return;}
  (async()=>{try {const sessionId=params.get('session_id');if(sessionId){const r=await bookingRequest('/payments/verify',{method:'POST',body:JSON.stringify({sessionId})});if(active)setNotice(r.paid?'Payment verified. Your reservation is confirmed.':'Payment is pending. Your booking has not been marked paid.');}}catch(e){if(active)setNotice('Payment verification is pending. Refresh to check again.');}if(active)await load();})();return()=>{active=false;};
 },[]);
 const cancel=async(id:string)=>{if(busy)return;setBusy(id);try{await api.cancelBooking(id);await load();}catch(e){setError(e instanceof Error?e.message:'Cancellation failed');}finally{setBusy('');}};
 const retry=async(id:string)=>{if(busy)return;setBusy(id);try{const r=await bookingRequest('/create-checkout-session',{method:'POST',body:JSON.stringify({bookingId:id})});if(r.paid){await load();return;}const u=new URL(r.url);if(u.protocol!=='https:'||u.hostname!=='checkout.stripe.com')throw new Error('Invalid checkout destination');window.location.assign(u.href);}catch(e){setError(e instanceof Error?e.message:'Payment unavailable');}finally{setBusy('');}};
 return <div className="min-h-screen bg-[#FDFDFC]"><Navbar/><main className="max-w-5xl mx-auto px-4 sm:px-6 pt-20 sm:pt-28 pb-14 sm:pb-20 animate-page-enter"><h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#0A0A0A] mb-6">My stays</h1>
 {!api.isLoggedIn()?<Link to="/login?returnTo=%2Fbookings" className="inline-flex items-center px-5 h-11 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] active:scale-[0.98] text-white text-sm font-semibold transition-all duration-150">Sign in to view your bookings</Link>:<>
 {notice&&<p role="status" className="p-4 bg-blue-50 rounded-xl mb-4 text-sm">{notice}</p>}{error&&<p role="alert" className="p-4 bg-red-50 text-red-700 rounded-xl mb-4 text-sm">{error}</p>}
 {loading?<p className="text-sm text-gray-600">Loading bookings…</p>:<button className="py-1.5 inline-flex items-center text-sm font-semibold text-[#7B1E32] hover:underline mb-5 cursor-pointer" onClick={load}>Refresh bookings</button>}
 {!loading&&!error&&bookings.length===0&&<p className="text-sm text-gray-600">No bookings yet. <Link className="underline text-[#7B1E32] font-semibold" to="/search">Browse properties</Link></p>}
 <div className="space-y-5">{bookings.map(b=><article key={b.id} className="bg-white border border-gray-200 rounded-2xl sm:rounded-3xl p-5 sm:p-6 space-y-3 shadow-sm"><Link className="font-heading text-lg sm:text-xl font-bold text-[#0A0A0A] hover:text-[#7B1E32] block" to={'/listing/'+b.property_id}>{b.properties?.title || 'Reservation'}</Link>
 <p className="text-sm text-gray-700">{b.check_in_date} → {b.check_out_date}</p><p className="text-sm font-medium text-[#0A0A0A]">{formatCurrency(Number(b.total_amount))} · {b.status} · Payment: {b.payment_status}</p><p className="text-xs break-all text-gray-500">Reference: {b.id}</p>
 {b.status==='pending'&&b.payment_status==='unpaid'&&<div className="flex flex-col sm:flex-row gap-3 pt-1"><button disabled={!!busy} onClick={()=>retry(b.id)} className="bg-[#7B1E32] hover:bg-[#9B2C44] active:scale-[0.98] text-white font-semibold text-sm px-5 min-h-11 rounded-xl transition-all duration-150 cursor-pointer">Continue payment</button><button disabled={!!busy} onClick={()=>cancel(b.id)} className="border border-gray-200 hover:bg-gray-50 active:scale-[0.98] font-semibold text-sm px-5 min-h-11 rounded-xl transition-all duration-150 cursor-pointer">Cancel unpaid reservation</button></div>}
 <Link to="/support" className="py-1 inline-block text-sm font-semibold text-[#7B1E32] underline underline-offset-4">Contact support</Link></article>)}</div></>}
 </main><Footer/></div>;
}
