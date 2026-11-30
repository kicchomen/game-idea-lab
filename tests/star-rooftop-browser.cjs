const assert=require('node:assert/strict'), path=require('node:path'), fs=require('node:fs');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
(async()=>{
const base=process.env.QA_BASE||'http://127.0.0.1:8741/games/star-rooftop/';
const out=process.env.QA_OUT;
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true});
const result=[];
try {
 for(const [width,height] of [[1200,850],[320,568],[360,640],[390,700]]){
  const phone=width<500;
  const page=await browser.newPage({viewport:{width,height},isMobile:phone,hasTouch:phone,deviceScaleFactor:1,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  const article=process.env.QA_ARTICLE;
  await page.goto(article||base,{waitUntil:'domcontentloaded'});
  const target=article?page.frameLocator('iframe[title="星空ロボボクシングを試遊"]'):page;
  if(article)await page.locator('iframe[title="星空ロボボクシングを試遊"]').scrollIntoViewIfNeeded();
  const root=target.locator('.cabinet');
  await root.waitFor();await target.locator('figure img').evaluate(i=>i.decode());
  const px=()=>root.evaluate(el=>{
   const d=el.ownerDocument,r=el.getBoundingClientRect(),btn=d.querySelector('#retry').getBoundingClientRect();
   return {innerWidth:d.defaultView.innerWidth,clientWidth:d.documentElement.clientWidth,scrollWidth:d.documentElement.scrollWidth,innerHeight:d.defaultView.innerHeight,scrollHeight:d.documentElement.scrollHeight,top:r.top,bottom:r.bottom,button:btn.bottom,arena:d.querySelector('figure img').naturalWidth};
  });
  const initial=await px();assert.equal(initial.scrollWidth,initial.clientWidth);assert(initial.scrollHeight<=initial.innerHeight,JSON.stringify(initial));assert(initial.button<=initial.innerHeight);assert.equal(initial.arena,800);
  if(out)await root.screenshot({path:path.join(out,`start-${width}.png`)});
  const move=async (a,key)=>phone?target.locator(`[data-move="${a}"]`).tap():article?target.locator(`[data-move="${a}"]`).click():page.keyboard.press(key);
  assert.equal(await target.locator('#pose').textContent(),'WIND UP');
  for(const [m,k] of [['guard','2'],['rest','3'],['jab','1'],['jab','1'],['guard','2'],['rest','3'],['guard','2'],['jab','1']])await move(m,k);
  assert.equal(await target.locator('#pose').textContent(),'YOU WIN!');
  assert.equal(await target.locator('#you-hp-no').textContent(),'5');
  assert.equal(await target.locator('#rival-hp-no').textContent(),'0');
  const won=await px();assert(won.button<=won.innerHeight);
  assert(await target.locator('[data-move="jab"]').isDisabled());
  if(out)await root.screenshot({path:path.join(out,`win-${width}.png`)});
  const retry=()=>phone?target.locator('#retry').tap():target.locator('#retry').click();
  await retry();await retry();
  assert.equal(await target.locator('#round').textContent(),'TURN 1 / 12');
  for(let i=0;i<7;i++)await move('rest','3');
  assert.equal(await target.locator('#pose').textContent(),'RIVAL WINS');
  const lost=await px();assert(lost.button<=lost.innerHeight);assert(lost.scrollHeight<=lost.innerHeight);
  if(out)await root.screenshot({path:path.join(out,`loss-${width}.png`)});
  await retry();assert.equal(await target.locator('#round').textContent(),'TURN 1 / 12');
  assert.equal(await target.locator('#stamina-no').textContent(),'2');
  assert.deepEqual(errors,[]);
  result.push({viewport:[width,height],input:phone?'emulated touch':article?'mouse':'keyboard',initial,win:won,loss:lost,repeatReset:true,blankErrors:true});
  await page.close();
 }
 console.log(JSON.stringify(result,null,2));
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
