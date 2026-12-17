'use strict';
// Run from repository root. Only this test needs Playwright. No test API in the game.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const game = path.resolve('games/glasskeeper');
const out = path.resolve(process.env.OUTPUT_DIR || 'assets/glasskeeper');
const mime = {'index.html':'text/html','style.css':'text/css','engine.mjs':'text/javascript',
  'view.mjs':'text/javascript','game.mjs':'text/javascript'};
const local = http.createServer((req,res)=>{
  const name=new URL(req.url,'http://localhost').pathname.slice(1) || 'index.html';
  if (!Object.hasOwn(mime,name)) return res.writeHead(404).end();
  res.setHeader('Content-Type',mime[name]+';charset=utf-8');
  res.end(fs.readFileSync(path.join(game,name)));
});

async function metrics(q) {
  return q.locator('#game').evaluate(el=>{
    const nodes = [...el.querySelectorAll('h1,#timer,#score,#hint,#tank,button,#result,#result>div,#summary,#verdict')]
      .filter(node=>node.offsetHeight>0);
    const box = node=>node.getBoundingClientRect();
    const inView = node=>{
      const r=box(node);
      return r.x>=-.5 && r.right<=innerWidth+.5 && r.y>=-.5 && r.bottom<=innerHeight+.5;
    };
    const [w,h]=[innerWidth,innerHeight];
    const tank=box(el.querySelector('canvas'));
    const fits = node=>{
      if (node.closest('#result') && (box(node).top<tank.top-.5 || box(node).bottom>tank.bottom+.5)) return false;
      const style=getComputedStyle(node);
      const visibleX=style.overflowX==='visible' && box(node).x+node.scrollWidth<=w+1;
      const visibleY=style.overflowY==='visible' && box(node).y+node.scrollHeight<=h+1;
      return (visibleX||node.scrollWidth<=node.clientWidth+1) &&
        (visibleY||node.scrollHeight<=node.clientHeight+1);
    };
    return {
      phase:el.dataset.phase,viewport:[w,h],tank:[Math.round(tank.width),Math.round(tank.height)],
      clipped:nodes.filter(n=>!inView(n)||!fits(n)).map(n=>n.id||n.nodeName),
      overflow:document.documentElement.scrollWidth>w || document.documentElement.scrollHeight>h,
      minButton:Math.floor(Math.min(...nodes.filter(n=>n.tagName==='BUTTON').map(n=>box(n).height))),
      points:Number(document.getElementById('count').textContent),
      seconds:Number(document.getElementById('seconds').textContent),
    };
  });
}

async function board(browser,shots,embedded) {
  const page=await browser.newPage({viewport:{width:1900,height:920},deviceScaleFactor:1,locale:'ja-JP'});
  const art=fs.readFileSync('assets/glasskeeper/generated-ui-reference.jpg');
  const tile=(info,file)=>'<figure><figcaption>'+info+'</figcaption><img src="data:image/png;base64,'+
    file.toString('base64')+'"></figure>';
  try {
    const [desktop,...phones]=shots;
    await page.setContent('<!doctype html><html lang="ja"><meta charset="utf-8"><style>'+
      '*{box-sizing:border-box} body{margin:0;padding:18px 20px;background:#dceae7;color:#0c3242;'+
      'font:600 19px/1.5 "Noto Sans CJK JP",sans-serif}h1{font-size:27px;margin:0;border-bottom:2px solid;padding-bottom:8px}'+
      'section{display:grid;grid-template-columns:780px 320px 360px 390px;justify-content:space-between}'+
      'figure{margin:0;text-align:center}figcaption{margin:12px auto 6px}img{max-width:100%;max-height:844px;vertical-align:top}'+
      'div img{max-height:435px}div figure:first-child img{max-height:'+(embedded?'340':'435')+'px}</style>'+
      '<h1>夜の水族館｜ガラス磨き係　　'+(embedded?'埋め込みを想定した実画面　／　枠の幅 × 高さ':'単独での実画面　／　幅 × 高さ')+
      '</h1><section><div>'+tile('制作前の画面デザイン　／　ImageGen',art).replace('image/png','image/jpeg')+
      tile('PC　'+desktop.label,desktop.shot)+'</div>'+phones.map(s=>tile(s.label,s.shot)).join('')+'</section></html>');
    await page.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())));
    await page.screenshot({path:path.join(out,embedded?'embedded-comparison.jpg':'comparison.jpg'),type:'jpeg',quality:93,fullPage:true});
  } finally { await page.close(); }
}

async function play(browser,url,scene,proofs) {
  const {width,height,embedded,touch,landscape}=scene;
  const {geometry,positions}=await import('../games/glasskeeper/engine.mjs');
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
    deviceScaleFactor:1,reducedMotion:landscape?'reduce':'no-preference',locale:'ja-JP'});
  const errors=[],states={};
  page.setDefaultTimeout(5000);
  page.on('pageerror',err=>errors.push(err.message));
  page.on('response',r=>{if(!r.ok()) errors.push('HTTP '+r.status()+' '+r.url());});
  const suffix=width+(embedded?'-embed':'');
  try {
    await page.clock.install({time:new Date('2026-12-17T01:00:00Z')});
    await page.clock.pauseAt(new Date('2026-12-17T01:00:03Z'));
    if (embedded) {
      await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0">'+
        '<iframe title="ガラス磨き係" src="'+url+'" style="display:block;border:0;width:min(calc(100% - 47px),720px);height:550px;margin:0 auto"></iframe></body>');
    } else await page.goto(url);
    const q=embedded?page.frameLocator('iframe'):page;
    const node=id=>q.locator('#'+id);
    const tap=id=>touch?node(id).tap():node(id).click();
    const content=id=>node(id).textContent();
    const wait=ms=>page.clock.fastForward(ms);
    const check=async(name,phase)=>{
      const m=states[name]=await metrics(q);
      const label=suffix+' '+name+' '+JSON.stringify(m);
      assert.equal(m.phase,phase,label);
      assert.ok(!m.overflow&&m.minButton>=44&&!m.clipped.length,label);
      const capture=!landscape && name==='halfway';
      if (capture||process.env.DEBUG_SHOTS||(!embedded&&!landscape&&name==='ready')) {
        const shot=await page.screenshot({clip:await node('game').boundingBox()});
        if (capture) {
          proofs.push({label:m.viewport.join(' × ')+' px',shot});
          if(!embedded && width===390) {
            fs.writeFileSync(path.join(out,'in-play.png'),shot);
            await page.screenshot({path:path.join(out,'gameplay.jpg'),type:'jpeg',quality:95,clip:await node('game').boundingBox()});
          }
          if(!embedded && width===1440) fs.writeFileSync(path.join(out,'desktop.png'),shot);
        }
        if (process.env.DEBUG_SHOTS || (!embedded&&!landscape&&name==='ready')) fs.writeFileSync(path.join(out,name+'-'+suffix+'.png'),shot);
      }
      return m;
    };
    await node('tank').waitFor();
    await wait(100);
    const r=await node('tank').boundingBox(), g=geometry(r.width,r.height);
    const cdp=touch?await page.context().newCDPSession(page):null;
    // Touch: actual DevTools touch inputs (not synthetic DOM dispatch). Mouse: Playwright.
    const drag=async(type,u=0,v=0)=>{
      const x=r.x+r.width*u, y=r.y+r.height*v;
      if(touch) return cdp.send('Input.dispatchTouchEvent',{
        type:'touch'+type,touchPoints:type==='End'?[]:[{x,y,id:1,radiusX:2,radiusY:2,force:1}]
      });
      if(type==='End') return page.mouse.up();
      await page.mouse.move(x,y);
      if(type==='Start') await page.mouse.down();
    };
    const [u,v]=positions[0];
    await drag('Start',u,v);await wait(1000);await drag('End');await wait(100);
    assert.equal((await check('ready','ready')).seconds,45);
    await drag('Start',u,v);await drag('Move',u+g.rx*.75,v);await wait(170);await drag('End');
    assert.equal((await check('partial','running')).points,0);
    await tap('light');assert.equal(await content('light'),'点灯 5秒');
    await wait(2200);await tap('timer');const frozen=await check('pause','paused');
    await wait(6200);assert.equal(Number(await content('seconds')),frozen.seconds);
    await tap('again');await wait(3100);
    assert.match(await content('light'),/^充電/);assert.ok(await node('light').isDisabled());
    assert.doesNotMatch(await content('hint'),/ライト/);
    await wait(7100);assert.ok(await node('light').isEnabled());
    await wait(45000);assert.equal((await check('timeout','lost')).seconds,0);
    await tap('again');assert.equal((await check('retry','ready')).points,0);

    const order=[0,2,4,3,5,1];
    for (let n=0;n<order.length;n++) {
      const [x,y]=positions[order[n]];
      if (n>0 && await node('light').isEnabled()) await tap('light');
      await drag('Start',x,y);
      for(let i=1;i<=125 && Number(await content('count'))===n;i++) {
        await wait(107);
        await drag('Move',x+g.rx*Math.sin(i*.64),y+g.ry*.44*Math.cos(i*.64));
      }
      await drag('End');
      assert.equal(Number(await content('count')),n+1,suffix+' spot '+order[n]+' at '+await content('seconds'));
      if (n===2) {
        await drag('Start',.35,.52);
        for (let j=1;j<=6;j++) { await wait(34); await drag('Move',.35+.0175*j,.52+.005*j); }
        await drag('End'); await check('halfway','running');
      }
    }
    assert.equal((await check('cleared','won')).points,6);
    await tap('again');await drag('Start',u,v);await drag('Move',u-g.rx,v);await drag('End');
    await tap('reset');assert.equal((await check('reset','ready')).seconds,45);
    if(!touch&&!embedded) {
      await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowLeft');
      let n=0;
      for (const dir of ['', 'ArrowRight','ArrowRight','ArrowDown','ArrowLeft','ArrowLeft']) {
        if(dir) await page.keyboard.press(dir);
        await page.keyboard.down('Space');
        if (await node('light').isEnabled()) await page.keyboard.press('l');
        for(let i=0;i<75 && Number(await content('count'))===n;i++) await wait(200);
        await page.keyboard.up('Space');
        assert.equal(Number(await content('count')),++n);
      }
      await check('keyboard','won');
    }
    assert.deepEqual(errors,[]);
    console.log(suffix,'✓',states.cleared.viewport,'remaining',states.cleared.seconds);
    return {...scene,states,errors};
  } finally { await page.close(); }
}

(async()=>{
  fs.mkdirSync(out,{recursive:true});
  let browser;
  try {
    await new Promise(resolve=>local.listen(0,'127.0.0.1',resolve));
    const url=process.env.GAME_URL||'http://127.0.0.1:'+local.address().port+'/';
    browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,headless:true,args:['--disable-gpu']});
    const cases=[];
    for(const embedded of [false,true]) {
      const proofs=[];
      for(const [width,height] of [[1440,810],[320,568],[360,640],[390,844]]) {
        cases.push(await play(browser,url,{width,height,embedded,touch:width!==1440},proofs));
      }
      await board(browser,proofs,embedded);
    }
    cases.push(await play(browser,url,{width:568,height:320,embedded:false,touch:true,landscape:true},[]));
    fs.writeFileSync(path.join(out,'browser-results.json'),JSON.stringify({
      chromium:browser.version(),source:process.env.GAME_URL?'deployed':'local',
      controls:'Playwright mouse, CDP touch, keyboard events; simulated clock',
      emulated:true,cases,
    },null,2)+'\n');
  } finally { await browser?.close();local.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
