const assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os'),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'), out=process.env.QA_OUTPUT||os.tmpdir();
const raw=process.env.TARGET||'http://mochi.test/games/mochi-partner/';
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true});try{
 for(const embed of (process.env.EMBED?[true]:[false,true])){
 await Promise.all([[1080,760],[320,568],[360,640],[390,700]].map(async ([width,height])=>{
  const mobile=width<500; const c=await b.newContext({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1}); const p=await c.newPage();const anchor=new Date('2026-12-05T09:00:00+09:00');await p.clock.install({time:anchor});const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await c.route('http://mochi.test/**',r=>{const u=new URL(r.request().url()); if(u.pathname==='/embed'){return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><style>iframe{display:block;width:100%;height:655px;border:0}@media(max-width:600px){iframe{height:490px}}</style><body style="margin:0;padding:0 10px"><iframe title="試遊" src="'+raw+'"></iframe>'});}return r.fulfill({path:root+u.pathname+(u.pathname.endsWith('/')?'index.html':'')});});
  await p.goto(embed?'http://mochi.test/embed':raw);
  await p.clock.pauseAt(new Date(anchor.getTime()+1000));
  const f=embed?await p.locator('iframe').elementHandle().then(e=>e.contentFrame()):p; await f.locator('#begin').waitFor();
  const check=async()=>{const s=await f.evaluate(()=>({w:innerWidth,h:innerHeight,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,buttons:[...document.querySelectorAll('button')].filter(b=>!b.hidden).map(b=>[b.id,b.getBoundingClientRect().height,b.getBoundingClientRect().bottom])}));assert.ok(s.sw<=s.w&&s.sh<=s.h,JSON.stringify(s));assert.ok(s.buttons.every(([,h,y])=>h>=44&&y<=s.h),JSON.stringify(s));};
  const touch=async id=>mobile?f.locator(id).tap():f.locator(id).click();
  const action=async op=>{if(mobile)await touch('#'+op);else await p.keyboard.press(op==='hit'?'d':'f')};
  const play=async op=>{
    const target=op==='hit'?850:170;
    await p.clock.runFor(target);
    await action(op);
    await p.clock.runFor(1776-target);
  };
  await check();await touch('#begin');await p.clock.runFor(40);await touch('#pause');assert.equal(await f.locator('#cue').innerText(),'一時停止中');await p.clock.runFor(500);await touch('#pause');await touch('#reset');
  if(!embed){await p.clock.runFor(100);await check();await p.screenshot({path:path.join(out,'mochi-'+width+'.png')});await touch('#reset');}
  for(const op of ['hit','hit','hit','turn','hit','hit','turn','hit'])await play(op);
  assert.match(await f.locator('#cue').innerText(),/成功/, JSON.stringify(await f.locator('dl').innerText()));await check();
  await touch('#reset');assert.equal(await f.locator('#score').innerText(),'0/6');
  if(width===320){await p.clock.runFor(22000);await f.waitForFunction(()=>document.querySelector('#cue').textContent.startsWith('失敗'),null,{timeout:28000});await check();await touch('#begin');assert.equal(await f.locator('#left').innerText(),'12拍');}
  assert.deepEqual(errs,[]);console.log((embed?'embed':'single')+' '+width+'×'+height+' '+(mobile?'touch':'keyboard')+' ready/pause/win/retry'+(width===320?'/timeout/restart':'')+' pass');
  await c.close();
 }));
 }
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
