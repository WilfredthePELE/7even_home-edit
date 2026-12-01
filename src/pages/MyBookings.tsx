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
 return <div className="min-h-screen bg-white"><Navbar/><main className="max-w-5xl mx-auto px-5 pt-28 pb-24"><h1 className="text-3xl font-black mb-6">My stays</h1>
 {!api.isLoggedIn()?<Link to="/login?returnTo=%2Fbookings" className="underline">Sign in to view your bookings</Link>:<>
 {notice&&<p role="status" className="p-4 bg-blue-50 rounded-xl mb-4">{notice}</p>}{error&&<p role="alert" className="p-4 bg-red-50 text-red-700 rounded-xl">{error}</p>}
 {loading?<p>Loading bookings…</p>:<button className="underline mb-5" onClick={load}>Refresh bookings</button>}
 {!loading&&!error&&bookings.length===0&&<p>No bookings yet. <Link className="underline" to="/search">Browse properties</Link></p>}
 <div className="space-y-5">{bookings.map(b=><article key={b.id} className="border rounded-3xl p-6 space-y-3"><Link className="text-xl font-bold" to={'/listing/'+b.property_id}>{b.properties?.title || 'Reservation'}</Link>
 <p>{b.check_in_date} → {b.check_out_date}</p><p>{formatCurrency(Number(b.total_amount))} · {b.status} · Payment: {b.payment_status}</p><p className="text-xs break-all text-gray-500">Reference: {b.id}</p>
 {b.status==='pending'&&b.payment_status==='unpaid'&&<div className="flex gap-4 flex-wrap"><button disabled={!!busy} onClick={()=>retry(b.id)} className="bg-black text-white p-3 rounded-xl">Continue payment</button><button disabled={!!busy} onClick={()=>cancel(b.id)} className="border p-3 rounded-xl">Cancel unpaid reservation</button></div>}
 <Link to="/support" className="inline-block underline">Contact support</Link></article>)}</div></>}
 </main><Footer/></div>;
}
