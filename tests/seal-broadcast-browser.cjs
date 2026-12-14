'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const base=process.env.QA_BASE||'http://localhost:8876/';
const url=process.env.GAME_URL||base+'games/seal-broadcast/';
const art=process.env.ARTICLE_URL||base+'assets/seal-broadcast/qa/article-test.html';
const out=process.env.QA_DIR||'assets/seal-broadcast/qa';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']});
 const results=[];
 try{
 for(const [w,h] of [[1060,740],[320,568],[360,640],[390,700]]){
  for(const embed of [false,true]){
   const c=await browser.newContext({viewport:{width:w,height:h},hasTouch:w<500,isMobile:w<500,deviceScaleFactor:1});
   const p=await c.newPage(), errs=[];p.on('pageerror',e=>errs.push(String(e)));
   await p.clock.install();
   await p.goto(embed?art:url,{waitUntil:'domcontentloaded'});
   const f=embed?p.frameLocator('iframe[title="アザラシ中継局を試遊"]'):p;
   const main=f.locator('main');await main.waitFor();
   if(embed)await p.locator('iframe[title="アザラシ中継局を試遊"]').scrollIntoViewIfNeeded();
   let width,height;
   const fit=async (hasOverlay)=>{
    const r=await main.evaluate(main=>{
      const de=main.ownerDocument.documentElement, v=main.ownerDocument.defaultView;
      const ids=['h1','#time','#score','#streak','#cue','.monitor','.feed[data-feed="0"]','.feed[data-feed="2"]','#reset'];
      if(!main.querySelector('#ready').hidden) ids.push('#start');
      const boxes=ids.map(s=>{
        const b=main.querySelector(s).getBoundingClientRect();
        return [s,b.x,b.y,b.right,b.bottom,b.height];
      });
      return {width:v.innerWidth,height:v.innerHeight,sw:de.scrollWidth,sh:de.scrollHeight,boxes};
    });
    width=r.width;height=r.height;
    assert.ok(r.sw<=width+1&&r.sh<=height+1,JSON.stringify(r));
    for(const [s,x,y,right,bottom,bh] of r.boxes){
     assert.ok(x>=0&&y>=0&&right<=width+1&&bottom<=height+1,JSON.stringify([s,r]));
     if(s==='#start'||s==='#reset'||s.startsWith('.feed'))assert.ok(bh>=44,JSON.stringify([s,bh]));
    }
    assert.equal(await f.locator('#start').isVisible(),hasOverlay);
   };
   const hit=async L=>w<500?await L.tap():await L.click();
   await fit(true);
   if(!embed&&!process.env.ARTICLE_URL) await p.screenshot({path:out+'/'+w+'-ready.png'});
   await hit(f.locator('#start'));await fit(false);
   // Independent black-box check: no action cannot satisfy the station.
   await p.clock.runFor(30200);
   assert.match(await f.locator('#readyTitle').innerText(),/撮り逃し/);
   assert.equal(await f.locator('#score').innerText(),'2 / 6');
   await fit(true);
   await hit(f.locator('#reset'));
   assert.equal(await f.locator('#score').innerText(),'0 / 6');
   assert.equal(await f.locator('#time').innerText(),'0:30');
   await hit(f.locator('#start'));
   // Independent controller, keyed from browser-visible clues, with no engine import or private state.
   const mapping=[[/泡が|小さな輪/,1],[/ふち|黒い影/,2],[/助走|向こう岸/,0]];
   let heard=new Set();
   for(let t=0;t<75;t++){
    await p.clock.runFor(420);
    const cue=await f.locator('#cue').innerText(), which=mapping.find(([re])=>re.test(cue));
    if(!which||heard.has(cue))continue;
    heard.add(cue);
    if(w<500)await hit(f.locator('.feed[data-feed="'+which[1]+'"]'));
    else{
      await f.locator('.feed[data-feed="'+which[1]+'"]').focus();
      await p.keyboard.press(String(which[1]+1));
    }
    assert.equal(await f.locator('.feed[data-feed="'+which[1]+'"]').getAttribute('aria-pressed'),'true');
    if(heard.size===1&&!embed&&!process.env.ARTICLE_URL)await p.screenshot({path:out+'/'+w+'-play.png'});
   }
   assert.equal(heard.size,6);
   assert.match(await f.locator('#readyTitle').innerText(),/中継成功/);
   assert.equal(await f.locator('#score').innerText(),'6 / 6');
   await fit(true);
   await hit(f.locator('#start'));
   assert.equal(await f.locator('#score').innerText(),'0 / 6');
   assert.equal(await f.locator('#start').isVisible(),false);
   await p.clock.runFor(2100);
   assert.match(await f.locator('#cue').innerText(),/助走/,'Retry should get a different first scene');
   await hit(f.locator('#reset'));await fit(true);
   assert.deepEqual(errs,[]);
   let articleImages=null;
   if(embed&&process.env.ARTICLE_URL){
    const arr=await p.locator('.post-body img').evaluateAll(async all=>{
      return Promise.all(all.filter(x=>x.alt.includes('アザラシ')||x.alt.includes('中継モニター')).map(async x=>{
        x.loading='eager';await x.decode().catch(()=>{});return [x.currentSrc,x.naturalWidth,x.naturalHeight];
      }));
    });
    assert.equal(arr.length,2);assert.ok(arr.every(x=>x[0].startsWith('https://blogger.googleusercontent.com/')&&x[1]>500));
    articleImages=arr.map(x=>x.slice(1));
   }
   const log={viewport:[w,h],frame:[width,height],embed,input:w<500?'touch':'keyboard',loss:'2/6',success:'6/6',repeated:true,articleImages};
   results.push(log);console.log(JSON.stringify(log));await c.close();
  }
 }
 fs.writeFileSync(out+'/browser-results.json',JSON.stringify(results,null,2)+'\n');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
