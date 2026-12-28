const assert=require('node:assert/strict'),{chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),fs=require('fs'),path=require('path'),url=require('url');
const base=process.env.GAME_URL||url.pathToFileURL(path.resolve('games/star-trapeze/index.html')).href;
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}),results=[];
for(const [w,h] of (process.env.PUBLIC_CORE?[[320,568],[360,640],[390,700],[1100,850]]:process.env.PC_ONLY?[[1100,850]]:[[320,568],[360,640],[390,700],[1100,850],[320,550],[360,550],[390,550]])){
 const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:w<500,isMobile:w<500}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>errors.push(r.url()+':'+r.failure().errorText));
 const t0=new Date('2026-12-28T00:00:00Z');await p.clock.install({time:t0});await p.clock.pauseAt(new Date(t0.getTime()+10000));await p.goto(base);await p.locator('#reset').evaluate(e=>e.click());
 const app=p.locator('#app'),mode=()=>app.getAttribute('data-mode'),stars=()=>app.getAttribute('data-stars'),lives=()=>app.getAttribute('data-lives');
 const dims=await p.evaluate(()=>{const names=['.mast','.stats','.stage','#status','.controls','footer'];return {page:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],win:[innerWidth,innerHeight],rows:names.map(name=>{let r=document.querySelector(name).getBoundingClientRect();return [name,r.x,r.y,r.right,r.bottom,r.height]})}});
 assert(dims.page[0]<=dims.win[0]&&dims.page[1]<=dims.win[1],JSON.stringify(dims));
 for(const [n,x,y,r,b,h] of dims.rows)assert(x>=0&&y>=0&&r<=dims.win[0]+1&&b<=dims.win[1]+1&&h>0,n);
 for(let i=1;i<dims.rows.length;i++)assert(dims.rows[i][2]>=dims.rows[i-1][4]-1,'overlap');
 assert(dims.rows[2][5]>=210,'stage collapsed');
 const dest=process.env.QA_OUT||'assets/star-trapeze/qa';fs.mkdirSync(dest,{recursive:true});await p.screenshot({path:path.join(dest,w+'x'+h+'-hold.png')});
 // Click through real DOM pointer event. Clock paused during test so no race.
 const click=async id=>{ if(w<500)await p.locator(id).tap({force:true});else await p.locator(id).click({force:true})};
 // Browser clock pauses animation; after reset actual hold time is near zero.
 await click('#jump');assert.equal(await mode(),'flight');await click('#catch');assert.equal(await mode(),'miss');assert.equal(await lives(),'2');await p.screenshot({path:path.join(dest,w+'x'+h+'-miss.png')});
 await click('#continue');assert.equal(await mode(),'hold');
 for(let n=1;n<=3;n++){

   if(w>=500){await p.keyboard.press('Space')}else await click('#jump');
   assert.equal(await mode(),'flight');
   for(let j=0;j<120;j++){if(await app.getAttribute('data-ready')==='true')break;await p.clock.runFor(16)}
   assert.equal(await app.getAttribute('data-ready'),'true','catch window not reached');
   if(w>=500)await p.keyboard.press(n===2?'Enter':'c');else await click('#catch');
   assert.equal(await stars(),String(n));assert.equal(await lives(),'2');
 }
 assert.equal(await mode(),'won');await p.screenshot({path:path.join(dest,w+'x'+h+'-won.png')});await click('#continue');assert.equal(await mode(),'hold');assert.equal(await lives(),'3');assert.equal(await stars(),'0');
 assert.deepEqual(errors,[]);results.push({w,h,stageHeight:dims.rows[2][5],passed:true});await p.close();
}await b.close();console.log(JSON.stringify(results,null,2));})().catch(e=>{console.error(e);process.exit(1)});
