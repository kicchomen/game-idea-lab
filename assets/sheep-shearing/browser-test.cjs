const { chromium }=require('playwright'), A=require('node:assert/strict'),g=require('../../games/sheep-shearing/engine');
const P=require('node:path');
const base=process.env.BASE||'http://127.0.0.1:8871', local=process.env.EMBED_PAGE||'/assets/sheep-shearing/iframe-test.html';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']});
 for(const [width,height] of [[1280,900],[320,568],[360,640],[390,664],[810,640]])for(const embedded of [false,true]){
  const mobile=width<400, page=await b.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.goto((embedded&&local.startsWith('http'))?local:base+(embedded?local:'/games/sheep-shearing/?v=20261208a'));
  const ctx=embedded?page.frameLocator('iframe[src*="sheep-shearing"]'):page, main=ctx.locator('main'),rest=ctx.locator('#rest'),reset=ctx.locator('#reset');
  const fit=async()=>A.equal(await main.evaluate(x=>{const w=x.ownerDocument.defaultView,r=x.getBoundingClientRect();return r.right<=w.innerWidth&&r.bottom+5<=w.innerHeight&&x.ownerDocument.documentElement.scrollWidth<=w.innerWidth&&[...x.querySelectorAll('.actions button')].every(b=>b.offsetHeight>=44&&b.offsetWidth>=44)&&[...x.querySelectorAll('.tile')].every(b=>b.offsetWidth>=24&&b.offsetHeight>=24)}),true);
  const state=async s=>A.equal(await main.getAttribute('data-state'),s), tile=i=>ctx.locator('[data-tile="'+i+'"]'),tap=el=>mobile?el.tap():el.click();
  await fit();await state('ready');
  if(!embedded&&process.env.QA) await main.screenshot({path:P.join(process.env.QA,'ready-'+width+'.png'),animations:'disabled'});
  if(!mobile) {await tile(0).focus();await page.keyboard.press('Enter');await page.keyboard.press('ArrowRight');A.equal(await tile(1).evaluate(x=>x===document.activeElement),true);await page.keyboard.press('Space');A.equal(await ctx.locator('#count').innerText(),'2/22');}
  else {await tap(tile(0));await tap(tile(0));A.equal(await ctx.locator('#count').innerText(),'1/22');}
  if(!embedded){
    await tap(reset);
    const from=await tile(0).boundingBox(),to=await tile(3).boundingBox();
    const pt=r=>({x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)});
    const f=pt(from),t=pt(to);
    if(mobile){const cdp=await page.context().newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[f]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[t]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
    else {await page.mouse.move(f.x,f.y);await page.mouse.down();await page.mouse.move(t.x,t.y);await page.mouse.up();}
    A.equal(await ctx.locator('#count').innerText(),'4/22');
  }
  await tap(reset);for(const i of g.tiles.slice(0,12))await tap(tile(i));
  await state('lost');await fit();const lost=await ctx.locator('#count').innerText();await tap(tile(23));A.equal(await ctx.locator('#count').innerText(),lost);
  await tap(reset);await state('ready');
  let expected=g.init();
  for(const i of g.tiles){
    if(expected.stress+g.risk(i)>=100){await tap(rest);expected=g.rest(expected);}
    await tap(tile(i));expected=g.snip(expected,i);
    A.equal(await ctx.locator('#stress').innerText(),expected.stress+'%');
    if(!embedded&&process.env.QA&&expected.cut.length===4)await main.screenshot({path:P.join(process.env.QA,'play-'+width+'.png'),animations:'disabled'});
  }
  await state('won');await fit();A.equal(await ctx.locator('#count').innerText(),'22/22');
  await tap(reset);await state('ready');await tap(tile(0));await state('play');await fit();A.deepEqual(errors,[]);
  console.log(width+'×'+height+' '+(embedded?'iframe':'standalone')+': input, fail, reset, 22/22, replay, fit');
  await page.close();
 }
 await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
