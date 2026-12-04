const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');const assert=require('node:assert/strict');
const root=require('node:path').resolve(__dirname,'..');const out=process.env.QA_OUTPUT||require('node:os').tmpdir();
const target=process.env.TARGET||'http://cinema.test/games/hand-crank-cinema/';
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
try{await Promise.all([[1100,720],[320,568],[360,640],[390,700]].map(async ([width,height])=>{
 const context=await b.newContext({viewport:{width,height},hasTouch:width<500,isMobile:width<500,deviceScaleFactor:1}); const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 if(!process.env.TARGET)await context.route('http://cinema.test/**',async r=>{let u=new URL(r.request().url()); if(u.pathname==='/embed'){return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>iframe{height:655px}@media(max-width:600px){iframe{height:380px}}</style><body style="margin:0;padding:0 20px;background:#eee"><iframe title="試遊" src="/games/hand-crank-cinema/" style="border:0;width:100%;display:block"></iframe>'});}let file=u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname; return r.fulfill({path:root+file});});
 const embed=process.env.EMBED==='1'; await p.goto(embed?'http://cinema.test/embed':target,{waitUntil:'networkidle'});const g=embed?p.frameLocator('iframe'):p, gFrame=embed?await p.locator('iframe').elementHandle().then(e=>e.contentFrame()):p;
 const c=g.locator('#crank'),film=g.locator('#film'),speed=g.locator('#speed'),status=g.locator('#status'),box=await c.boundingBox(),client=width<500?await context.newCDPSession(p):null;
 const coords={x:Math.round(box.x+box.width/2),y:Math.round(box.y+box.height/2),id:1};
 const down=async()=>client?client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[coords]}):p.keyboard.down('Space');
 const up=async()=>client?client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}):p.keyboard.up('Space');
 assert.equal(await film.getAttribute('aria-valuenow'),'0'); if(!client)await c.focus();
 const check=async()=>{const l=await gFrame.evaluate(()=>({sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,w:innerWidth,h:innerHeight,buttons:[...document.querySelectorAll('button')].map(b=>Math.round(b.getBoundingClientRect().height))}));assert.ok(l.sw<=l.w&&l.sh<=l.h,JSON.stringify(l));assert.ok(l.buttons.every(h=>h>=44));};
 await check();await p.screenshot({path:out+'/'+width+(embed?'-embed':'')+'-ready.png'});
 await down();await gFrame.waitForFunction(()=>document.querySelector('#status').textContent.includes('止まりました'));await up();
 await check();assert.equal(await film.getAttribute('aria-valuenow')==='100',false);
 await g.locator('#reset').click(); assert.equal(await film.getAttribute('aria-valuenow'),'0');
 let holding=true,seen=new Set(),saved=false;await down();
 const end=Date.now()+24000;
 while(Date.now()<end){
   const [v,f,t]=await gFrame.evaluate(()=>['speed','film'].map(id=>+document.getElementById(id).getAttribute('aria-valuenow')).concat(document.getElementById('status').textContent));
   seen.add(f<33?0:f<68?1:2);
   if(t.includes('成功'))break;if(t.includes('止まりました'))throw Error('Unexpected loss '+f);
   if(!saved&&f>24&&f<32){saved=true;await check();await p.screenshot({path:out+'/'+width+(embed?'-embed':'')+'-playing.png'});}
   const [lo,hi]=f<33?[38,55]:f<68?[53,65]:[34,49];
   if(holding&&v>=hi){await up();holding=false;} else if(!holding&&v<=lo){await down();holding=true;}
   await new Promise(r=>setTimeout(r,22));
 }
 if(holding)await up();assert.match(await status.innerText(),/成功/);assert.equal(seen.size,3);await check();
 await g.locator('#reset').click();assert.match(await status.innerText(),/長押し/);assert.deepEqual(errors,[]);
 console.log((embed?'embed ':'standalone ')+width+'×'+height+' '+(client?'Chromium touch events':'keyboard')+': idle → failure → reset → 3 scenes → success → reset; no overflow, JS errors, or too-small buttons.');
 await context.close();
}));}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
