const { chromium }=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const E=require('../games/newyear-photo/engine.js'), root=path.resolve(__dirname,'..'),out=path.join(root,'assets/newyear-photo/qa');
const server=http.createServer((req,res)=>{
 if(req.url.startsWith('/embed')){res.setHeader('Content-Type','text/html');let w=Number(new URL(req.url,'http://localhost').searchParams.get('w'))||288;return res.end('<meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><iframe title="試遊" src="/games/newyear-photo/" style="display:block;border:0;width:'+w+'px;height:550px"></iframe></body>');}
 let p=path.join(root,new URL(req.url,'http://localhost').pathname);if(p.endsWith('/')||fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,'index.html');if(!p.startsWith(root)||!fs.existsSync(p))return res.writeHead(404).end();res.setHeader('Content-Type',p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':'text/html');res.end(fs.readFileSync(p));});
const permutations=a=>a.length?a.flatMap((v,i)=>permutations(a.filter((_,j)=>j!==i)).map(x=>[v,...x])):[[]];
function solve(s){const targets=permutations(s.seats).filter(seats=>E.all({...s,seats}));let best;for(let end of targets){let a=[...s.seats],m=[];for(let i=0;i<6;i++)if(a[i]!==end[i]){let j=a.indexOf(end[i]);m.push([i,j]);[a[i],a[j]]=[a[j],a[i]]}if(!best||m.length<best.length)best=m;}return best}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=process.env.GAME_URL||'http://127.0.0.1:'+server.address().port+'/games/newyear-photo/';const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});const results=[];
try{for(const [w,h,embed] of [[320,568,false],[360,640,false],[390,700,false],[1100,850,false],[273,550,true],[313,550,true],[343,550,true],[660,550,true]]){
 const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:w<660,isMobile:w<660});let errors=[];page.on('pageerror',e=>errors.push(e.message));
 // With the real deployed URL, run the actual standalone page in the exact embed dimensions as well.
 await page.goto(embed&&!process.env.GAME_URL?'http://127.0.0.1:'+server.address().port+'/embed?w='+w:base);
 const frame=embed&&!process.env.GAME_URL?page.frames().find(x=>x!==page.mainFrame()):page.mainFrame();
 await frame.locator('#app').waitFor();const tap=async selector=>{const l=frame.locator(selector);if(w<660)await l.tap();else await l.click();};const measures=async()=>await frame.evaluate(()=>({w:innerWidth,h:innerHeight,scrollW:document.documentElement.scrollWidth,scrollH:document.documentElement.scrollHeight,app:document.querySelector('#app').getBoundingClientRect().toJSON(),buttons:[...document.querySelectorAll('button')].map(b=>({w:b.getBoundingClientRect().width,h:b.getBoundingClientRect().height,top:b.getBoundingClientRect().top,bottom:b.getBoundingClientRect().bottom})),labels:[...document.querySelectorAll('.personname, #wish-list li')].map(b=>({w:b.clientWidth,sw:b.scrollWidth}))}));
 const check=async()=>{let m=await measures();assert(m.scrollW<=m.w&&m.scrollH<=m.h,JSON.stringify(m));assert(m.buttons.every(b=>b.h>=44&&b.top>=0&&b.bottom<=m.h),JSON.stringify(m.buttons));assert(m.labels.every(b=>b.sw<=b.w+1),JSON.stringify(m.labels));return m;};
 const initial=await check();if(!process.env.GAME_URL)await page.screenshot({path:path.join(out,'initial-'+w+'.png')});
 await tap('#take');assert.match(await frame.locator('#status').innerText(),/まだ/);assert.equal(await frame.locator('#moves').innerText(),'4');
 for(let r=0;r<3;r++){for(const [a,b] of solve(E.fresh(r))){await tap('[data-i="'+a+'"]');await tap('[data-i="'+b+'"]');await check();}
 assert.equal(await frame.locator('#ready').innerText(),'4/4');await tap('#take');assert.equal(await frame.locator('#app').getAttribute('data-mode'),r===2?'won':'captured');await check();if(r!==2)await tap('#take');}
 if(!process.env.GAME_URL)await page.screenshot({path:path.join(out,'won-'+w+'.png')});
 await tap('#restart');assert.equal(await frame.locator('#round').innerText(),'1/3');
 for(let i=0;i<4;i++){await tap('[data-i="0"]');await tap('[data-i="1"]');}
 assert.equal(await frame.locator('#app').getAttribute('data-mode'),'lost');assert.match(await frame.locator('#status').innerText(),/使い切り/);await check();
 if(!process.env.GAME_URL)await page.screenshot({path:path.join(out,'lost-'+w+'.png')});
 await tap('#restart');await tap('[data-i="0"]');await tap('[data-i="0"]');assert.equal(await frame.locator('#moves').innerText(),'4');assert.deepEqual(errors,[]);
 if(w>=660&&!embed){await page.keyboard.press('1');await page.keyboard.press('2');assert.equal(await frame.locator('#moves').innerText(),'3');await page.keyboard.press('r');assert.equal(await frame.locator('#moves').innerText(),'4');}
 results.push({width:w,height:h,embed:embed&&!process.env.GAME_URL,initial,win:true,lose:true,retry:true,errors});await page.close();console.log('PASS',w,h,embed)}
 fs.writeFileSync(path.join(out,process.env.GAME_URL?'public-results.json':'browser-results.json'),JSON.stringify(results,null,2));}
finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exit(1)});
