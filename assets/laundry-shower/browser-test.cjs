const {chromium}=require('playwright'),a=require('node:assert/strict'),g=require('../../games/laundry-shower/engine');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']});
for(const [width,height] of [[1280,900],[320,568],[360,640],[390,664]])for(const embed of [false,true]){
 const p=await b.newPage({viewport:{width,height},isMobile:width<400,hasTouch:width<400});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.clock.install();
 await p.goto((process.env.BASE||'http://127.0.0.1:8867')+(embed?'/assets/laundry-shower/iframe-test.html':'/games/laundry-shower/?v=20261207a'));
 await p.clock.pauseAt(new Date((await p.evaluate(()=>Date.now()))+1000));
 const c=embed?p.frameLocator('iframe'):p,m=c.locator('main'),buttons=c.locator('[data-lane]');
 const tap=async el=>width<400?el.tap():el.click();
 const fit=async()=>a.equal(await m.evaluate(x=>{let r=x.getBoundingClientRect(),v=x.ownerDocument.defaultView;return r.bottom<=v.innerHeight&&r.right<=v.innerWidth&&[...x.querySelectorAll('button')].every(b=>b.offsetHeight>=44&&b.offsetWidth>=44)&&x.ownerDocument.documentElement.scrollWidth<=v.innerWidth;}),true);
 const state=async x=>a.equal(await m.getAttribute('data-state'),x);
 await fit();await state('ready');await p.clock.runFor(2000);a.equal(await c.locator('#time').innerText(),'35秒');
 if(!embed)await m.screenshot({path:'qa/'+width+'.png',animations:'disabled'});
 if(width>=400){await buttons.nth(0).focus();await p.keyboard.press('j');}else await tap(buttons.nth(0));
 await state('play');await p.clock.runFor(35500);await state('lost');await fit();a.equal(await c.locator('#count').innerText(),'3');
 await tap(c.locator('#reset'));await state('ready');
 for(let i=0;i<12;i++){await tap(buttons.nth(g.cloud(i*20)));await p.clock.runFor(2000);if(await m.getAttribute('data-state')==='won')break;}
 await state('won');await fit();a.equal(await c.locator('#count').innerText(),'10');
 await tap(c.locator('#reset'));await state('ready');await tap(buttons.nth(2));a.equal(await buttons.nth(2).getAttribute('aria-pressed'),'true');await p.clock.runFor(500);await fit();
 a.deepEqual(errors,[]);console.log(`${width}×${height} ${embed?'iframe':'standalone'}: ready, input, fail 3/10, retry, win 10/10, repeat, fit`);await p.close();
}await b.close();})().catch(e=>{console.error(e);process.exit(1)});
