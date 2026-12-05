export function dateOnly(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Use a valid date (YYYY-MM-DD)');
  const d=new Date(value+'T00:00:00Z');
  if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0,10)!==value) throw new Error('Invalid calendar date');
  return value;
}
export function addMonths(value,months) {
  dateOnly(value);
  if (!Number.isInteger(months) || months<1 || months>24) throw new Error('Stay must be 1–24 whole months');
  const d=new Date(value+'T00:00:00Z'); const day=d.getUTCDate();
  d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+months);
  const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
  d.setUTCDate(Math.min(day,last)); return d.toISOString().slice(0,10);
}
export function addDays(value,days) {
  dateOnly(value);
  if (!Number.isInteger(days) || days<1 || days>365) throw new Error('Stay must be 1–365 whole days');
  const d=new Date(value+'T00:00:00Z');
  d.setUTCDate(d.getUTCDate()+days);
  return d.toISOString().slice(0,10);
}
export function dailyQuote(price,days) {
  if (!Number.isSafeInteger(price) || price<=0 || !Number.isInteger(days) || days<1 || days>365) throw new Error('Invalid daily rate or stay duration');
  const subtotalMinor=price*100*days;
  const serviceMinor=Math.round(subtotalMinor*75/1000);
  const cautionMinor=Math.round(subtotalMinor/10);
  const totalMinor=subtotalMinor+serviceMinor+cautionMinor;
  if (!Number.isSafeInteger(totalMinor)) throw new Error('This amount requires assistance from support');
  return {subtotal:subtotalMinor/100,fees:{service:serviceMinor/100,caution:cautionMinor/100},total:totalMinor/100,totalMinor,currency:'NGN'};
}
export function quote(price,months) {
  if (!Number.isSafeInteger(price) || price<=0 || !Number.isInteger(months) || months<1 || months>24) throw new Error('Invalid price or stay');
  const subtotalMinor=price*100*months;
  const legalMinor=Math.round(subtotalMinor*5/100), agencyMinor=legalMinor, cautionMinor=Math.round(subtotalMinor/10), serviceMinor=15000000;
  const totalMinor=subtotalMinor+legalMinor+agencyMinor+cautionMinor+serviceMinor;
  if (!Number.isSafeInteger(totalMinor)) throw new Error('This amount requires assistance from support');
  return {subtotal:subtotalMinor/100,fees:{legal:legalMinor/100,agency:agencyMinor/100,caution:cautionMinor/100,service:serviceMinor/100},total:totalMinor/100,totalMinor,currency:'NGN'};
}
export function overlaps(a,b,c,d) { return a<d && c<b; }
export function validatePayment(tx,booking) {
  return Boolean(
    tx &&
    tx.status==='success' &&
    tx.metadata?.bookingId===booking.id &&
    tx.metadata?.userId===booking.user_id &&
    String(tx.currency || '').toUpperCase()==='NGN' &&
    Number(tx.amount)===Math.round(Number(booking.total_amount)*100)
  );
}
