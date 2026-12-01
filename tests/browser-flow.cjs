require('node:fs').mkdirSync(__dirname+'/.artifacts',{recursive:true});
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,channel:process.env.BROWSER_CHANNEL || 'msedge'});
 try{
  const context=await browser.newContext({viewport:{width:390,height:844}}),page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const user={id:'guest-test',email:'guest@example.test',full_name:'Test Guest',role:'user'};
  const property={id:'test',title:'Test Apartment',description:'A test listing for browser validation',price:100000,images:[],amenities:[],highlights:[],location:'Port Harcourt',neighborhood:'Town',beds:2,baths:2,sqft:800,type:'Apartment',status:'approved',host_name:'Test Host',rating:4.8};
  let creates=0,paid=false;
  await context.addInitScript(({user})=>{localStorage.setItem('7even_token','isolated-browser-session');localStorage.setItem('7even_user',JSON.stringify(user));},{user});
  await page.route('**/api/**',async route=>{const u=new URL(route.request().url()),path=u.pathname;let result={};
   if(path==='/api/auth/me')result={user};
   else if(path==='/api/properties/test')result={property};
   else if(path==='/api/properties')result={properties:[property]};
   else if(path==='/api/availability')result={available:true,checkIn:u.searchParams.get('checkIn'),checkOut:'2030-02-28',subtotal:100000,fees:{legal:5000,agency:5000,caution:10000,service:150000},total:270000};
   else if(path==='/api/bookings/create'){creates++;assert.ok(route.request().headers()['idempotency-key']);const body=route.request().postDataJSON();assert.equal(body.checkIn,'2030-01-31');assert.equal(body.months,1);assert.equal(body.total,undefined);result={booking:{id:'booking-test'}};}
   else if(path==='/api/create-checkout-session')result={url:'https://checkout.stripe.com/c/pay/test'};
   else if(path==='/api/payments/verify'){paid=true;result={paid:true,bookingId:'booking-test'};}
   else if(path==='/api/bookings')result={bookings:[{id:'booking-test',property_id:'test',properties:property,check_in_date:'2030-01-31',check_out_date:'2030-02-28',total_amount:270000,status:paid?'confirmed':'pending',payment_status:paid?'paid':'unpaid'}]};
   else if(path.startsWith('/api/tours'))result={scenes:[]};
   else if(path==='/api/settings')result={settings:{}};
   await route.fulfill({json:result});
  });
  await page.route('https://checkout.stripe.com/**',r=>r.fulfill({contentType:'text/html',body:'<h1>Isolated Stripe checkout fixture</h1>'}));
  await page.goto('http://localhost:3017/checkout/test');
  await page.getByLabel('Check-in').fill('2030-01-31');await page.getByLabel('Months').fill('1');
  await page.getByRole('button',{name:'Check availability and price'}).click();
  await page.getByText('₦270,000',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:__dirname+'/.artifacts/mobile-checkout.png',fullPage:true});
  await page.getByRole('button',{name:'Continue to Stripe'}).click();await page.waitForURL('https://checkout.stripe.com/**');assert.equal(creates,1);
  await page.goto('http://localhost:3017/bookings?session_id=cs_test');
  await page.getByText('Payment verified. Your reservation is confirmed.').waitFor();
  await page.getByText(/confirmed · Payment: paid/).waitFor();
  await page.screenshot({path:__dirname+'/.artifacts/mobile-bookings.png',fullPage:true});
  assert.deepEqual(errors,[]);console.log('PASS: mobile checkout quotes, fee total, reservation idempotency header, Stripe redirect, verified return and paid booking display (mocked APIs).');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
