require('node:fs').mkdirSync(__dirname+'/.artifacts',{recursive:true});
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,channel:process.env.BROWSER_CHANNEL || 'msedge'});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  for(const path of ['/','/search','/login','/bookings','/checkout/missing','/host/login','/admin/login','/missing']){
   const response=await page.goto((process.env.TEST_BASE_URL || 'http://localhost:3017')+path,{waitUntil:'domcontentloaded'});assert.equal(response.status(),200,path);
   await page.locator('#root, #host-root').filter({hasText:/\w/}).waitFor({timeout:15000});
   console.log(JSON.stringify({path,body:(await page.locator('body').innerText()).slice(0,150),overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)}));
  }
  await page.goto('http://localhost:3017/search',{waitUntil:'domcontentloaded'});
  await page.getByText(/Unable|Failed|Database|No .*found|propert.*found/i).first().waitFor({timeout:15000});
  await page.screenshot({path:__dirname+'/.artifacts/mobile-search.png',fullPage:true});
  assert.deepEqual(errors,[]);console.log('PASS: eight mobile route loads, no uncaught browser errors.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
