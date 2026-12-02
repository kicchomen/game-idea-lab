const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME, headless:true});
let output=[];
try{
 for(const kind of ['standalone','embed'])for(const [w,h] of [[1200,800],[320,568],[360,640],[390,700]]){
  const mobile=w<500, pg=await b.newPage({viewport:{width:w,height:h},hasTouch:mobile,isMobile:mobile});
  let errors=[];pg.on('pageerror',err=>errors.push(String(err)));await pg.clock.install();
  const remote=process.env.LIVE;
  await pg.goto(remote?(kind==='standalone'?remote:process.env.ARTICLE):'http://127.0.0.1:8793/'+(kind==='embed'?'assets/evening-tram/qa/fixture.html':'games/evening-tram/'));
  const fr=kind==='embed'?pg.frameLocator('iframe[title="夕暮れトラムを試遊"]'):pg;
  if(kind==='embed')await pg.locator('iframe[title="夕暮れトラムを試遊"]').scrollIntoViewIfNeeded();
  const l=s=>fr.locator(s), text=s=>l(s).innerText();
  const tap=s=>mobile?l(s).tap({timeout:5000}):l(s).click({timeout:5000});
  const fit=()=>l('.cab').evaluate(el=>{const d=el.ownerDocument,w=d.defaultView,r=el.getBoundingClientRect();let enabled=[...d.querySelectorAll('button:not([disabled])')].filter(n=>n.offsetHeight);let need=[...enabled,...d.querySelectorAll('.metric,#status')];return {w:w.innerWidth,h:w.innerHeight,sw:d.documentElement.scrollWidth,sh:d.documentElement.scrollHeight,fit:r.right<=w.innerWidth&&r.bottom<=w.innerHeight+1&&need.every(n=>{let a=n.getBoundingClientRect();return a.left>=0&&a.right<=w.innerWidth&&a.top>=0&&a.bottom<=w.innerHeight+1}),hit:Math.min(...enabled.map(n=>n.offsetHeight))};});
  async function check(){let g=await fit();assert(g.fit&&g.sh<=g.h+1&&g.sw<=g.w&&g.hit>=44,JSON.stringify(g));return g;}
  await check();await tap('#proceed');await tap('#power');await pg.clock.runFor(1600);
  assert(Number(await text('#speed'))>0);
  if(!remote&&kind==='standalone')await l('.cab').screenshot({path:path.join(__dirname,'playing-'+w+'.png')});
  await tap('#help');assert.equal(await text('#state'),'一時停止');let before=await text('#time');await pg.clock.runFor(1800);assert.equal(await text('#time'),before);await tap('#proceed');
  await pg.clock.runFor(11600);
  async function stop(n){
   for(let i=0;i<160;i++){const d=Number(await text('#distance')),v=Number(await text('#speed'))/3.6;if(d<=v*v/3.3)break;await pg.clock.runFor(100);}
   await tap('#brake');await pg.clock.runFor(6200);assert.match(await text('#status'),new RegExp('停留所 '+n+' / 2'));
  }
  await stop(1);await tap('#power');await pg.clock.runFor(15700);await stop(2);
  assert.equal(await text('#state'),'終点に到着！');let win=await check();
  await tap('#proceed');assert.equal(await text('#distance'),'115');
  if(!mobile&&kind==='standalone')await pg.keyboard.press('ArrowRight');else await tap('#power');
  await pg.clock.runFor(22000);assert.equal(await text('#state'),'停車位置を通り過ぎました');let loss=await check();await tap('#proceed');
  assert.equal(await text('#speed'),'0');assert.equal(await text('#distance'),'115');assert.deepEqual(errors,[]);
  output.push({kind,viewport:[w,h],win,loss,ordinaryInput:mobile?'emulated touchscreen':'mouse and keyboard',checks:['start','pause','frozen clock','resume','station 1','station 2','win','retry','overshoot','retry'],errors});console.log(kind,w,'PASS',win);
  await pg.close();
 }
 console.log('Browsers OK:',output.length); fs.writeFileSync(path.join(__dirname,process.env.LIVE?'live-results.json':'browser-results.json'),JSON.stringify(output,null,2));
} finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
