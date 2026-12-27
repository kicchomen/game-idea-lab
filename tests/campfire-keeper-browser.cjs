const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const out=process.env.QA_DIR||path.resolve(__dirname,'../assets/campfire-keeper/qa');
const url=process.env.CAMPFIRE_URL||'http://127.0.0.1:8891/games/campfire-keeper/';
const cases=[[320,568,false],[360,640,false],[390,700,false],[1100,850,false],[288,540,true],[328,540,true],[358,540,true]];
(async()=>{fs.mkdirSync(out,{recursive:true});const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN});const results=[];
for(const [w,h,embed] of cases){const p=await b.newPage({viewport:{width:embed?w+32:w,height:h},isMobile:w<600,hasTouch:w<600,deviceScaleFactor:1});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.clock.install();let f=p;
if(embed){await p.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;padding:0 16px}iframe{width:100%;height:'+h+'px;border:0;display:block}</style><iframe src="'+url+'"></iframe>');f=await(await p.locator('iframe').elementHandle()).contentFrame()}else await p.goto(url);
await f.locator('#start').waitFor();await p.clock.runFor(100);
const name=w+'x'+h+(embed?'-embed':'');const layouts=[];
const fit=async stage=>{const x=await f.evaluate(()=>({viewport:[innerWidth,innerHeight],scroll:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],image:document.querySelector('.scene img').naturalWidth,buttons:[...document.querySelectorAll('button')].filter(e=>e.getClientRects().length).map(e=>({id:e.id,width:e.offsetWidth,height:e.offsetHeight,bottom:e.getBoundingClientRect().bottom}))}));assert(x.scroll[0]<=x.viewport[0]+1&&x.scroll[1]<=x.viewport[1]+1,JSON.stringify(x));assert(x.image>0);for(let btn of x.buttons)assert(btn.bottom<=x.viewport[1]+1&&btn.height>=30,JSON.stringify(btn));layouts.push({stage,...x})};
const snap=async stage=>{if(!embed)await p.screenshot({path:path.join(out,name+'-'+stage+'.png')})};
const state=()=>f.evaluate(()=>({phase:document.querySelector('#game').dataset.phase,heat:+document.querySelector('#heatval').textContent,sparks:+document.querySelector('#sparkval').textContent,log:document.querySelector('#log').getAttribute('aria-disabled')!=='true',fan:document.querySelector('#fan').getAttribute('aria-disabled')!=='true',shield:document.querySelector('#shield').getAttribute('aria-disabled')!=='true',wind:document.querySelector('#wind').classList.contains('strong'),warmth:document.querySelector('#warmth').textContent}));
await fit('ready');await snap('ready');await f.locator('#start').click();await p.clock.runFor(100);await fit('play');await snap('play');
await f.locator('#pause').click();const t=await f.locator('#time').textContent();await p.clock.runFor(1500);assert.equal(await f.locator('#time').textContent(),t);await fit('pause');await f.locator('#start').click();
let clicks={log:0,fan:0,shield:0};for(let i=0;i<450;i++){let x=await state();if(x.phase!=='playing')break;
let key=x.wind&&x.shield?'shield':x.heat<49&&x.log?'log':x.heat<46&&x.fan&&x.sparks<45?'fan':null;
// Observe displayed state only. Log cooldown prevents duplicate early actions but wait until heat low.
if(key){await f.locator('#'+key).click();clicks[key]++}await p.clock.runFor(120);}
assert.equal((await state()).phase,'won',JSON.stringify(await state()));await fit('win');await snap('win');
await f.locator('#start').click();await p.clock.runFor(45000);assert.equal((await state()).phase,'lost');await fit('loss');await snap('loss');await f.locator('#reset').click();assert.equal((await state()).phase,'ready');assert.equal(await f.locator('#warmth').textContent(),'0/25');await fit('retry');
await f.locator('#start').click();await f.locator('#fan').click();assert.equal(await f.locator('#fan').isDisabled(),true);await f.locator('#reset').click();await f.locator('#start').click();await f.locator('#fan').click();assert.equal(await f.locator('#fan').isDisabled(),true);assert.equal(errors.length,0,errors.join('\n'));results.push({w,h,embed,layouts,clicks,errors});console.log('PASS',name,clicks);await p.close()}
fs.writeFileSync(path.join(out,'browser-results.json'),JSON.stringify(results,null,2));await b.close()})().catch(e=>{console.error(e);process.exit(1)});
