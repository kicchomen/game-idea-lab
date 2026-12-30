const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const base=process.env.GAME_URL||'http://127.0.0.1:8763/games/gondola-cargo/',out=process.env.QA_OUT||'assets/gondola-cargo/qa';
fs.mkdirSync(out,{recursive:true});
(async()=>{let b=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}),results=[];
const dimensions=[[320,568,false],[360,640,false],[390,700,false],[390,844,false],[1100,850,false],[288,550,true],[328,550,true],[358,550,true],[273,550,true],[313,550,true],[343,550,true],[660,550,true]];
for(let [w,h,embed] of dimensions){
 let p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:w<600,isMobile:w<600}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>errors.push(r.url()+':'+r.failure().errorText));
 await p.clock.install({time:new Date('2026-12-30T01:00:00Z')});await p.clock.pauseAt(new Date('2026-12-30T01:00:10Z'));
 let f=p;if(embed){await p.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}iframe{display:block;width:100%;height:550px;border:0;}</style><iframe src="'+base+'"></iframe>');f=p.frameLocator('iframe')}else await p.goto(base);
 let app=f.locator('#app');await app.waitFor();const attr=k=>app.getAttribute('data-'+k),tag=(embed?'embed-':'')+w+'x'+h;
 const geometry=async()=>await app.evaluate(el=>{let d=el.ownerDocument,v=d.defaultView;let rows=[...d.querySelectorAll('header,.stats,.landscape,.station,.cargo,.undo,.controls button,footer')].map(e=>{let r=e.getBoundingClientRect();return {sel:e.id||e.className||e.tagName,rect:[r.x,r.y,r.right,r.bottom,r.width,r.height],button:e.tagName==='BUTTON'}});let stage=d.querySelector(".landscape").getBoundingClientRect();let stations=["lower-station","upper-station"].map(id=>{let r=d.getElementById(id).getBoundingClientRect();return r.x>=stage.x&&r.y>=stage.y&&r.right<=stage.right&&r.bottom<=stage.bottom});return {stations,w:v.innerWidth,h:v.innerHeight,sw:d.documentElement.scrollWidth,sh:d.documentElement.scrollHeight,rows,y:v.scrollY}});
 function verify(g){assert(g.sw<=g.w+1&&g.sh<=g.h+1,JSON.stringify(g));for(let r of g.rows){let [x,y,rr,bb,ww,hh]=r.rect;assert(x>=-1&&y>=-1&&rr<=g.w+1&&bb<=g.h+1,JSON.stringify(r));if(r.button)assert(hh>=44&&ww>=44,JSON.stringify(r))}assert.equal(g.y,0);assert.deepEqual(g.stations,[true,true])}
 verify(await geometry());await p.screenshot({path:path.join(out,tag+'-ready.png')});
 const activate=async L=>{if(w<600)await L.tap();else await L.click()},select=async(side,weight)=>{let l=f.locator('.cargo[data-side="'+side+'"]').filter({hasText:'重さ'+weight}).first();await activate(l)},dep=async()=>{await activate(f.locator('#dispatch'));assert.equal(await attr('mode'),'travel');await p.clock.runFor(1500);if(tag.includes('360x640'))await p.screenshot({path:path.join(out,tag+'-travel.png')});await p.clock.runFor(1530)};
 const reset=async()=>{await activate(f.locator('#restart'));assert.equal(await attr('mode'),'ready');assert.equal(await attr('trips'),'0');assert.equal(await attr('queues'),'2,3,3,2,1;1,3,3,2,2')};
 // Invalid dispatch and undo state preservation.
 await activate(f.locator('#dispatch'));assert.equal(await attr('mode'),'ready');
 await select(0,3);assert.equal(await attr('a'),'3');await activate(f.locator('[data-undo="0"]'));assert.equal(await attr('a'),'0');await reset();
 // Intentional low-load route runs out of capacity.
 for(let [a,b] of [[[2],[3]],[[3],[1,3]],[[3,1],[2,2]]]){for(let n of a)await select(0,n);for(let n of b)await select(1,n);await dep()}
 assert.equal(await attr('mode'),'lost');assert.equal(await attr('trips'),'3');verify(await geometry());await p.screenshot({path:path.join(out,tag+'-lost.png')});await reset();
 // Successful load-all route.
 for(let [i,[a,b]] of [[[3],[3]],[[2,2],[1,3]],[[3,1],[2,2]]].entries()){for(let n of a)await select(0,n);for(let n of b)await select(1,n);if(i===1){verify(await geometry());await p.screenshot({path:path.join(out,tag+'-play.png')})}await dep()}
 assert.equal(await attr('mode'),'won');assert.equal(await attr('delivered'),'11,11');verify(await geometry());await p.screenshot({path:path.join(out,tag+'-won.png')});await reset();
 // Timer expiry. One input starts countdown.
 await select(0,3);await p.clock.runFor(45100);assert.equal(await attr('mode'),'lost');assert.match(await f.locator('#status').innerText(),/時間切れ/);await reset();
 if(w>=600){await f.locator('h1').click();await p.keyboard.press('2');await p.keyboard.press('4');assert.equal(await attr('a'),'3');assert.equal(await attr('b'),'3');await f.locator('#restart').focus();await p.keyboard.press('d');assert.equal(await attr('mode'),'travel');await p.keyboard.press('r');assert.equal(await attr('mode'),'ready')}
 assert.deepEqual(errors,[]);results.push({w,h,embed,passed:true,errors,geometry:await geometry()});console.log('PASS',w,h,embed);
 await p.close()
}
fs.writeFileSync(path.join(out,'browser-results.json'),JSON.stringify(results,null,2));await b.close()
})().catch(e=>{console.error(e);process.exit(1)});
