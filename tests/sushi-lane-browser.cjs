'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const base=process.env.GAME_URL||'http://127.0.0.1:8766/games/sushi-lane/';
const published=process.env.ARTICLE_URL;
const report=[], sizes=[[320,568],[360,640],[390,844],[1280,720]];
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',args:['--no-sandbox']});
for(const [width,height] of sizes){for(const embedded of [false,true]){
 const p=await b.newPage({viewport:{width,height},isMobile:width<600,hasTouch:width<600,deviceScaleFactor:1});const errors=[];p.on('pageerror',x=>errors.push(x.message));
 await p.clock.install();await p.clock.pauseAt(new Date(Date.now()+5000));if(embedded&&published){await p.goto(published,{waitUntil:'domcontentloaded'});const f=p.locator('iframe[title="すしレーンの番人を試遊"]');await f.waitFor();await f.scrollIntoViewIfNeeded();const ix=p.locator('img[alt^="すしレーンの番人。"],img[alt^="3皿のレーン"]');assert.equal(await ix.count(),2);for(const item of await ix.all()){await item.scrollIntoViewIfNeeded();const size=await item.evaluate(async x=>{await x.decode();return [x.naturalWidth,x.naturalHeight]});assert(size[0]>0&&size[1]>0);}await f.scrollIntoViewIfNeeded();}else if(embedded){await p.setContent(`<body style="margin:0"><iframe src="${base}" style="border:0;display:block;margin:auto;width:calc(100% - 32px);height:${Math.min(height,550)}px" title="試遊"></iframe></body>`);}else await p.goto(base);
 const q=embedded?p.frameLocator(published?'iframe[title="すしレーンの番人を試遊"]':'iframe'):p; const button=q.locator('#start'), plate=q.locator('.plate'), seat=q.locator('.seat'), msg=q.locator('#msg');
 const metrics=async()=>await button.evaluate(el=>({width:innerWidth,height:innerHeight,entered:el.getBoundingClientRect().bottom<=innerHeight,scrollX:document.documentElement.scrollWidth>innerWidth,scrollY:document.documentElement.scrollHeight>innerHeight,buttonH:el.clientHeight,min:Math.min(...[...document.querySelectorAll('.seat,.plate')].map(a=>a.clientHeight))}));
 const tap=async(x)=>width<600?x.tap():x.click(); await button.waitFor();const startM=await metrics();assert(startM.entered&&!startM.scrollX&&!startM.scrollY&&startM.min>=44);
 if(!embedded&&!published)await p.locator('main').screenshot({path:`assets/sushi-lane/ready-${width}.png`});
 await tap(button);await tap(seat.nth(0));assert.match(await msg.textContent(),/先に/);if(width>=600){await p.keyboard.press('1');await p.keyboard.press('q');}else{await tap(plate.nth(0));if(width===390&&!embedded&&!published)await p.locator('main').screenshot({path:'assets/sushi-lane/in-play.png'});await tap(seat.nth(0));}await tap(seat.nth(0));assert.equal(await q.locator('#served').textContent(),'1/6');
 for(const [i,j] of [[1,1],[2,2]]){await tap(plate.nth(i));await tap(seat.nth(j));}
 for(let k=0;k<4;k++){await p.clock.runFor(2800);const pl=await plate.nth(0).getAttribute('aria-label');const labels=await seat.evaluateAll(nodes=>nodes.map(x=>x.getAttribute('aria-label')));const type=pl.split(' ').at(-1),index=labels.findIndex(x=>x.includes(type));if(index>=0){await tap(plate.nth(0));await tap(seat.nth(index));}}
 assert.equal(await q.locator('#served').textContent(),'6/6');assert.match(await msg.textContent(),/成功/);const won=await metrics();
 await tap(button);for(let i=0;i<3;i++){await tap(plate.nth(i));await tap(seat.nth((i+1)%3));}assert.equal(await q.locator('#misses').textContent(),'3/3');const lost=await metrics();
 await tap(button);await p.clock.runFor(20600);assert.equal(await q.locator('#misses').textContent(),'3/3');await tap(button);assert.equal(await q.locator('#misses').textContent(),'0/3');const hostWarnings=published&&embedded?errors.filter(x=>/^reCAPTCHA Timeout/.test(x)):[];assert.deepEqual(errors.filter(x=>!hostWarnings.includes(x)),[]);
 for(const m of [won,lost])assert(m.entered&&!m.scrollX&&!m.scrollY);
 report.push({width,height,embedded,iframeHeight:embedded?Math.min(height,550):null,ready:startM,won,lost,controls:width<600?'pointer touch':'pointer click',test:'success/wrong-plate failure/idle failure/retry/repeated action',gameErrors:[],hostWarnings});await p.close();
}}
await b.close();fs.writeFileSync(published?'assets/sushi-lane/public-browser-results.json':'assets/sushi-lane/browser-results.json',JSON.stringify(report,null,2));console.log(`Passed ${report.length} browser scenarios`);
})().catch(e=>{console.error(e);process.exit(1);});
