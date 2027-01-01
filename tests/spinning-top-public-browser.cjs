const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..'),out=path.join(root,'assets/spinning-top/qa/public-game');
const gameURL=process.env.GAME_URL;
fs.mkdirSync(out,{recursive:true});
const sizes=[[320,568,false],[360,640,false],[390,700,false],[1100,850,false],[273,550,true],[313,550,true],[343,550,true],[660,550,true]];
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.jpg':'image/jpeg','.png':'image/png'};
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/favicon.ico'){res.writeHead(204);return res.end()}
 if(url.pathname==='/embed'){const w=Number(url.searchParams.get('w'));res.setHeader('Content-Type','text/html;charset=utf-8');return res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><iframe title="試遊" src="'+(gameURL||'/games/spinning-top/')+'" style="display:block;border:0;width:'+w+'px;height:550px"></iframe></body>')}
 let file=path.resolve(root,'.'+url.pathname);if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');if(!file.startsWith(root+'/')||!fs.existsSync(file)){res.writeHead(404);return res.end()}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));
});
const route=[['up',1500],['charge',1500],['left',1250],['charge',500],['down',1150],['charge',700],['right',1950],['charge',500],['down',1400]];
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let base='http://127.0.0.1:'+server.address().port;let browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});console.log('Chrome',browser.version());let results=[];
try{
for(const [w,h,embed] of sizes){
 if(process.env.ONLY_WIDTH&&Number(process.env.ONLY_WIDTH)!==w)continue;
 const touch=w<660, name=w+'x'+h+(embed?'-embed':'');
 const page=await browser.newPage({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
 let errors=[],faviconWarnings=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',msg=>{if(msg.type()==='error'){if(msg.location().url==='https://kicchomen.github.io/favicon.ico')faviconWarnings.push(msg.location().url+' '+msg.text());else errors.push(msg.location().url+' '+msg.text())}});page.on('requestfailed',r=>errors.push(r.url()+' '+r.failure()?.errorText)); page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 await page.clock.install({time:new Date('2027-01-01T00:00:00Z')});
 await page.clock.pauseAt(new Date('2027-01-01T00:00:15Z'));
 await page.goto(embed?base+'/embed?w='+w:(gameURL||base+'/games/spinning-top/'),{waitUntil:'load'});
 let frame=embed?page.frames().find(f=>f.parentFrame()===page.mainFrame()):page.mainFrame();await frame.locator('canvas').waitFor();
 await page.clock.runFor(50);
 const cdp=touch?await page.context().newCDPSession(page):null;
 function loc(k){return frame.locator('[data-key="'+k+'"]')}
 async function hold(k,ms){
  let b=loc(k);let bb=await b.boundingBox();assert(bb&&bb.width>=44&&bb.height>=44);
  let x=bb.x+bb.width/2,y=bb.y+bb.height/2;
  if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
  else if(embed){await page.mouse.move(x,y);await page.mouse.down()}
  else{let key={up:'ArrowUp',left:'ArrowLeft',right:'ArrowRight',down:'ArrowDown',charge:'Space'}[k];await page.keyboard.down(key)}
  assert.match(await b.getAttribute('class')||'',/active/,'active hold '+k);
  await page.clock.runFor(ms);
  if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  else if(embed)await page.mouse.up();
  else await page.keyboard.up({up:'ArrowUp',left:'ArrowLeft',right:'ArrowRight',down:'ArrowDown',charge:'Space'}[k]);
  assert.doesNotMatch(await b.getAttribute('class')||'',/active/,'released '+k);
 }
 async function hud(){return {time:Number(await frame.locator('#time').innerText()),energy:Number(await frame.locator('#energy').innerText()),count:await frame.locator('#count').innerText(),notice:await frame.locator('#notice').innerText()}}
 async function layout(label){let m=await frame.evaluate(()=>({width:innerWidth,height:innerHeight,scrollW:document.documentElement.scrollWidth,scrollH:document.documentElement.scrollHeight,bodyW:document.body.scrollWidth,bodyH:document.body.scrollHeight,mainH:document.querySelector('main').scrollHeight,main:document.querySelector('main').getBoundingClientRect().toJSON(),items:[...document.querySelectorAll('h1,.hud,.hud div,#board,canvas,#help,.controls,button,#notice:not(.hidden),.footer')].filter(v=>getComputedStyle(v).display!=='none').map(v=>{const r=v.getBoundingClientRect();return {label:v.id||v.getAttribute('aria-label')||v.className||v.tagName,left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height,sw:v.scrollWidth,cw:v.clientWidth,sh:v.scrollHeight,ch:v.clientHeight};})}));
 assert(m.scrollW<=m.width+1&&m.scrollH<=m.height+1&&m.bodyW<=m.width+1&&m.bodyH<=m.height+1,JSON.stringify(m));
 assert(m.items.every(v=>v.left>=-.5&&v.top>=-.5&&v.right<=m.width+.5&&v.bottom<=m.height+.5&&v.top>=m.main.top-.5&&v.bottom<=m.main.bottom+.5),label+' outside bounds '+JSON.stringify(m));
 assert(m.items.filter(v=>['左','上','下','右','回転を補充','reset'].includes(v.label)).every(v=>v.width>=44&&v.height>=44),label+' controls too small');
 assert(m.items.filter(v=>['hud','DIV','help','notice','reset','左','上','下','右','回転を補充'].includes(v.label)).every(v=>v.sw<=v.cw+1),label+' text horizontal overflow');
 return m;
 }
 async function shot(label){await page.screenshot({path:path.join(out,name+'-'+label+'.png')})}
 async function reset(){if(touch)await frame.locator('#reset').tap();else if(!embed)await page.keyboard.press('r');else await frame.locator('#reset').click();await page.clock.runFor(34);assert.deepEqual(await hud(),{time:25,energy:65,count:'0/3',notice:'方向で開始（石・縁に注意）'})}
 if(process.env.LAYOUT_ONLY){const m=await layout('initial');await shot('initial');console.log('LAYOUT PASS',name,JSON.stringify({main:m.main,scrollW:m.scrollW,scrollH:m.scrollH}));await page.close();continue;}
 let before=await layout('initial');assert.deepEqual(await hud(),{time:25,energy:65,count:'0/3',notice:'方向で開始（石・縁に注意）'});await shot('initial');
 let routeStates=[];for(const [k,ms] of route){await hold(k,ms);routeStates.push({key:k,ms,...await hud()})}
 console.log(name,'route',JSON.stringify(routeStates));
 assert.equal((await hud()).count,'3/3');assert.match((await hud()).notice,/成功！鈴3個・\d+点/);let won=await layout('won');await shot('won');
 await reset();await hold('up',4000);assert.match((await hud()).notice,/失敗：回転が止まった/);assert.equal((await hud()).energy,0);let lost=await layout('lost');await shot('lost');
 let timeout=null;if(w===320){await reset();await hold('charge',26000);assert.match((await hud()).notice,/失敗：時間切れ/);assert.equal((await hud()).time,0);timeout=await layout('timeout');await shot('timeout');}
 await reset();await hold('right',150);await hold('charge',500);assert((await hud()).energy>65);await reset();let retry=await layout('retry');
 assert.deepEqual(errors,[]);results.push({width:w,height:h,embed,touch,input:touch?'CDP touch events':embed?'mouse':'keyboard',before,won,lost,timeout,retry,routeStates,errors,faviconWarnings});console.log('PASS',name);
 await page.close();fs.writeFileSync(path.join(out,'browser-results.json'),JSON.stringify({chrome:browser.version(),pass:results.length,tests:results},null,2));
}
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exit(1)});
