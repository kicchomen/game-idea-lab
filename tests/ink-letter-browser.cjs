const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),url=require('url');
const base=process.env.GAME_URL||url.pathToFileURL(path.resolve('games/ink-letter/index.html')).href;
const out=process.env.QA_OUT||'assets/ink-letter/qa';fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}),results=[];
for(const [w,h,embed] of (process.env.BLOGGER_EXACT_WIDTHS?[[273,550,true],[313,550,true],[343,550,true],[660,550,true]]:[[320,568,false],[360,640,false],[390,700,false],[1100,850,false],[288,550,true],[328,550,true],[358,550,true],[273,550,true],[313,550,true],[343,550,true],[660,550,true]])){
 const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:w<600,isMobile:w<600}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>errors.push(r.url()+':'+r.failure().errorText)); await p.clock.install({time:new Date('2026-12-29T01:00:00Z')});await p.clock.pauseAt(new Date('2026-12-29T01:00:10Z'));
 let frame=p;if(embed){await p.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}iframe{border:0;width:100%;height:550px;display:block}</style><iframe src="'+base+'"></iframe>');frame=await p.locator('iframe').contentFrame();if(!frame)throw Error('iframe missing')}else await p.goto(base);
 const app=frame.locator('#app');await app.waitFor();
 const a=key=>app.getAttribute('data-'+key),dim=await frame.locator('#app').evaluate(el=>{let d=el.ownerDocument,v=d.defaultView;const rows=['header','.stats','.desk','#sheet','#status','.controls','footer'].map(sel=>{const r=d.querySelector(sel).getBoundingClientRect();return {sel,x:r.x,y:r.y,right:r.right,bottom:r.bottom,w:r.width,h:r.height}});return {vw:v.innerWidth,vh:v.innerHeight,sw:d.documentElement.scrollWidth,sh:d.documentElement.scrollHeight,rows}});
 assert(dim.sw<=dim.vw&&dim.sh<=dim.vh,JSON.stringify(dim));for(let r of dim.rows)assert(r.x>=-1&&r.y>=-1&&r.right<=dim.vw+1&&r.bottom<=dim.vh+1,JSON.stringify(r));assert(dim.rows[3].w>=220&&dim.rows[3].h>=220,'drawing area collapsed');
 const refillGeometry=await frame.locator('#refill').evaluate(el=>{let a=el.getBoundingClientRect(),b=el.querySelector('small').getBoundingClientRect();return {buttonTop:a.top,buttonBottom:a.bottom,costTop:b.top,costBottom:b.bottom,buttonHeight:a.height}});assert(refillGeometry.buttonHeight>=44&&refillGeometry.costTop>=refillGeometry.buttonTop+2&&refillGeometry.costBottom<=refillGeometry.buttonBottom-2,JSON.stringify(refillGeometry));
 let tag=(embed?'embed-':'')+w+'x'+h;await p.screenshot({path:path.join(out,tag+'-ready.png')});const cdp=await p.context().newCDPSession(p);const sheet=frame.locator('#sheet');
 const points=await sheet.evaluate(el=>el.ownerDocument.defaultView.InkLetter.paths.map(ps=>ps.map(({x,y})=>{let t=el.createSVGPoint();t.x=x;t.y=y;let z=t.matrixTransform(el.getScreenCTM());return [z.x,z.y]})));
 if(embed){let off=await p.locator('iframe').boundingBox();for(let row of points)for(let xy of row){xy[0]+=off.x;xy[1]+=off.y}}
 async function down(x,y){if(w<600)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});else{await p.mouse.move(x,y);await p.mouse.down()}}
 async function move(x,y){if(w<600)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y,id:1}]});else await p.mouse.move(x,y)}
 async function up(){if(w<600)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await p.mouse.up()}
 // First demonstrate a completely wrong path fails; real touch event or desktop pointer.
 await down(...points[0][0]);await move(...points[0].at(-1));await up();assert.equal(await a('mode'),'lost');
 await p.screenshot({path:path.join(out,tag+'-lost.png')});await frame.locator('#reset').click();assert.equal(await a('mode'),'ready');assert.equal(await a('completed'),'0');
 for(let k=0;k<3;k++){if(k){await frame.locator('#refill').click();assert.equal(Math.ceil(Number(await a('ink'))),100)}await down(...points[k][0]);for(let i=1;i<points[k].length;i+=2){await move(...points[k][i]);await p.clock.runFor(30);if(k===0&&i===31){await p.screenshot({path:path.join(out,tag+'-play.png')})}}await move(...points[k].at(-1));await up();assert.equal(await a('completed'),String(k+1),tag+' letter '+k+' index '+await a('index')+' stain '+await a('stain'));}
 assert.equal(await a('mode'),'won');await p.screenshot({path:path.join(out,tag+'-won.png')});await frame.locator('#reset').click();assert.equal(await a('mode'),'ready');assert.equal(await a('completed'),'0');
 // Keyboard is independently operable; desktop arrow drives pen from start.
 if(w===1100){await sheet.focus();await p.keyboard.down('ArrowRight');await p.clock.runFor(400);await p.keyboard.up('ArrowRight');assert.equal(await a('mode'),'play');assert(Number(await a('index'))>0);await frame.locator('#reset').click()}
 // Hold and let the real animation timer expire without further drawing.
 await down(...points[0][0]);await up();await p.clock.runFor(45100);assert.equal(await a('mode'),'lost');await frame.locator('#reset').click();assert.equal(await a('mode'),'ready');
 assert.deepEqual(errors,[]);const scrolling=await sheet.evaluate(el=>({pageY:el.ownerDocument.defaultView.scrollY,touch:el.ownerDocument.defaultView.getComputedStyle(el).touchAction}));assert.equal(scrolling.pageY,0);assert.equal(scrolling.touch,'none');
 results.push({w,h,embed,drawing:[dim.rows[3].w,dim.rows[3].h],passed:true,errors,scrolling,refillGeometry});await p.close();
}
await b.close();console.log(JSON.stringify(results,null,2));})().catch(e=>{console.error(e);process.exit(1)})
