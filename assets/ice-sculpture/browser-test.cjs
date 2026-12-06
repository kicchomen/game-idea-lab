const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const a=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']});
 const root=process.env.BASE||'http://127.0.0.1:8767';
 const cases=[[1280,900],[320,568],[360,640],[390,664]];
 for(const [width,height] of cases)for(const embed of [false,true]){
  const p=await b.newPage({viewport:{width,height},hasTouch:width<400,isMobile:width<400});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(root+(embed?'/assets/ice-sculpture/iframe-test.html':'/games/ice-sculpture/'));
  const c=embed?p.frameLocator('iframe'):p;
  const main=c.locator('main'),grid=c.locator('#grid button');
  const button=async el=>width<400?el.tap():el.press('Enter');
  const fit=()=>main.evaluate(x=>{const r=x.getBoundingClientRect(),v=x.ownerDocument.defaultView;if(Math.ceil(r.bottom)>v.innerHeight||[...x.querySelectorAll("button")].some(b=>b.offsetWidth<44||b.offsetHeight<44))return {bottom:r.bottom,H:v.innerHeight,buttons:[...x.querySelectorAll("button")].map(b=>[b.offsetWidth,b.offsetHeight])};return Math.ceil(r.right)<=v.innerWidth&&Math.ceil(r.bottom)<=v.innerHeight&&[...x.querySelectorAll('button')].every(b=>b.offsetHeight>=44&&b.offsetWidth>=44)});
  const status=c.locator('#status');
  a.equal(await fit(),true);
  if(!embed)await p.screenshot({path:`qa/${width}.png`});
  const top=c.locator('[data-layer="2"]');
  a.equal(await top.getAttribute('aria-pressed'),'true');
  await button(grid.nth(0));a.match(await status.innerText(),/氷 26個/);
  await button(c.locator('#undo'));a.match(await status.innerText(),/氷 27個/);
  await button(c.locator('[data-layer="1"]'));
  await button(grid.nth(0));a.match(await status.innerText(),/上に氷/);
  await button(c.locator('#judge'));a.equal(await main.getAttribute('data-result'),'fail');a.equal(await fit(),true);
  for(let z=2;z>=0;z--){await button(c.locator(`[data-layer="${z}"]`)); for(let i=0;i<9;i++)if([0,0,3,0,2,0,1,0,0][i]<=z)await button(grid.nth(i));}
  await button(c.locator('#judge'));a.equal(await main.getAttribute('data-result'),'won');a.equal(await fit(),true);
  await button(c.locator('#undo'));a.match(await status.innerText(),/氷 7個/);
  await button(c.locator('#reset'));a.match(await status.innerText(),/氷 27個/);a.equal(await top.getAttribute('aria-pressed'),'true');
  await button(grid.nth(0));a.match(await status.innerText(),/氷 26個/);
  a.deepEqual(errors,[]);console.log({width,height,embed,result:'success, fail, undo, retry, fit'});await p.close();
 }await b.close()})().catch(e=>{console.error(e);process.exit(1)});
