const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const url='https://game-idea-lab.blogspot.com/2027/01/blog-post.html';
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true});let out={};
try{for(const [w,h,touch] of [[320,568,true],[360,640,true],[390,700,true],[1100,850,false]]){
const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});
await page.clock.install();const resp=await page.goto(url,{waitUntil:'domcontentloaded'});assert.equal(resp.status(),200);await page.locator('#post-body-8698934546295331099').waitFor();let body=page.locator('#post-body-8698934546295331099');assert.equal(await body.locator('img').count(),2);
for(const image of await body.locator('img').all()){await image.scrollIntoViewIfNeeded();await image.evaluate(el=>el.decode());assert.ok(await image.evaluate(el=>el.naturalWidth>0&&el.naturalHeight>0))}
const dims=await body.locator('img').evaluateAll(els=>els.map(e=>({w:e.naturalWidth,h:e.naturalHeight,screenW:e.getBoundingClientRect().width})));
const fLoc=body.locator('iframe[title="雪晴れ駅伝を試遊"]');await fLoc.scrollIntoViewIfNeeded();const frame=await fLoc.contentFrame();const phase=()=>frame.locator('body').getAttribute('data-phase');await frame.locator('[data-mode="1"]').waitFor();const click=e=>touch?e.tap():e.click();
const bounds=()=>frame.locator('body').evaluate(()=>({w:innerWidth,h:innerHeight,scrollW:document.documentElement.scrollWidth,scrollH:document.documentElement.scrollHeight,bottom:document.querySelector('#reset').getBoundingClientRect().bottom}));
const before=await bounds();assert.ok(before.scrollW<=before.w&&before.scrollH<=before.h&&before.bottom<=before.h,JSON.stringify(before));
let pageWidth=await page.evaluate(()=>({viewport:innerWidth,document:document.documentElement.scrollWidth}));assert.ok(pageWidth.document<=pageWidth.viewport,JSON.stringify(pageWidth));
await click(frame.locator('[data-mode="1"]'));await page.clock.runFor(19500);assert.equal(await frame.locator('#terrain').innerText(),'下り');await click(frame.locator('[data-mode="2"]'));await page.clock.runFor(10000);assert.equal(await phase(),'won');let win=await bounds();assert.ok(win.bottom<=win.h&&win.scrollH<=win.h);
await click(frame.locator('#reset'));assert.equal(await phase(),'ready');await click(frame.locator('[data-mode="2"]'));await page.clock.runFor(15000);assert.equal(await phase(),'lost');let loss=await bounds();assert.ok(loss.bottom<=loss.h&&loss.scrollH<=loss.h);await click(frame.locator('#reset'));assert.equal(await phase(),'ready');
const link=body.getByText('▶ 雪晴れ駅伝を別画面で遊ぶ');assert.ok((await link.getAttribute('href')).includes('snow-ekiden/?v=20270102a'));out[w+'x'+h]={status:resp.status(),dims,before,win,loss,pageWidth,reset:true,linked:true};console.log('PASS article',w,h);await page.close();}
}finally{fs.writeFileSync('assets/snow-ekiden/qa/article-public-results.json',JSON.stringify(out,null,2));await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
