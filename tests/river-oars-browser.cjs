const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('fs');
const R=require('../games/river-oars/engine.js');
const out=process.env.QA_DIR||'assets/river-oars/qa';
const base=process.env.QA_BASE||'http://127.0.0.1:8861/';
const game=base+'games/river-oars/';
const reason=(f,w,h)=>f.evaluate(([w,h])=>{
  const visible=id=>{const e=document.getElementById(id), b=e.getBoundingClientRect();
  return !e.closest('[hidden]')&&b.top>=0&&b.bottom<=h+1&&b.left>=0&&b.right<=w+1;};
  return {width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,
    header:visible('score')&&visible('lives'),canvas:visible('river'), buttons:visible('left')&&visible('right'),
    reset:visible('reset'),retry:visible('retry')};
},[w,h]);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']});
 const results=[];
 for(const [w,h] of [[1000,700],[320,500],[360,585],[390,650],[666,615],[273,500],[313,500],[343,500]]) {
  for(const embed of [false,true]){
   const context=await browser.newContext({viewport:{width:w,height:h},hasTouch:w<500,isMobile:w<500});
   const page=await context.newPage(), errors=[];
   page.on('pageerror', e=>errors.push(String(e)));
   await page.clock.install();
   const started=Date.now();
   await page.goto(embed?base+'assets/river-oars/qa/embed.html':game);
   const frame=embed?page.frames().find(f=>f.url()===game):page.mainFrame();
   const check=async end=>{
     const layout=await reason(frame,w,h);
     assert.equal(layout.width,w,JSON.stringify(layout));assert.equal(layout.height,h,JSON.stringify(layout));
     for(const k of ['header','canvas','buttons','reset'])assert.ok(layout[k],JSON.stringify(layout));
     assert.equal(layout.retry,end);return layout;
   };
   let pageBox=async id=>frame.locator('#'+id).boundingBox();
   let touch=w<500?await context.newCDPSession(page):null, active=null;
   const hand=async side=>{
     if(active===side)return;
     if(active!==null){
       if(touch)await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
       else await page.keyboard.up(active==='left'?'a':'d');
     }
     active=side;
     if(side!==null){
       if(touch){const b=await pageBox(side);await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});}
       else await page.keyboard.down(side==='left'?'a':'d');
     }
   };
   if(embed&&w>=500)await frame.locator('#river').click();
   const layout=await check(false);
   if(!embed)await page.screenshot({path:out+'/'+w+'-ready.png'});
   await hand('left');await page.clock.runFor(7100);await hand(null);
   assert.match(await frame.locator('#resultTitle').innerText(),/流れに負けた/);
   await check(true);
   await frame.locator('#retry').click();
   assert.match(await frame.locator('#score').innerText(),/0 \/ 6/);await check(false);
   // Oracle controller sees only an independently replayed timing model, never internal browser state.
   let s=R.create();
   for(let i=0;i<350&&!['win','loss'].includes(s.outcome);i++){
     const e=R.gates[s.next].c-s.x, side=e>.007?'left':e<-.007?'right':null;
     await hand(side); await page.clock.runFor(100);
     for(let j=0;j<12;j++)R.step(s,side==='left',side==='right',1/120);
   }
   await hand(null);
   await page.clock.runFor(230);
   assert.match(await frame.locator('#resultTitle').innerText(),/クリア/);await check(true);
   const score=await frame.locator('#resultText').innerText();
   if(!embed)await page.screenshot({path:out+'/'+w+'-win.png'});
   await frame.locator('#retry').click();await check(false);
   assert.deepEqual(errors,[]);
   results.push({viewport:[w,h],embed,input:touch?'Chromium touch':'keyboard',loss:true,win:score,retry:true,layout,ms:Date.now()-started});
   console.log(JSON.stringify(results.at(-1)));
   await context.close();
 }
 }
 fs.writeFileSync(out+'/browser-results.json',JSON.stringify(results,null,2));
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
