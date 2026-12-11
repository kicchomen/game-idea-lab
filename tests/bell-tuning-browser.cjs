"use strict";
const {chromium}=require("playwright"), http=require("node:http"), fs=require("node:fs"), path=require("node:path"), assert=require("node:assert/strict");
const root=path.join(__dirname,"../games/bell-tuning"), out=process.env.OUT || path.join(__dirname,"../assets/bell-tuning/qa");
const live=process.env.GAME_URL, article=process.env.ARTICLE_URL;
const server=http.createServer((req,r)=>{
 const name=new URL(req.url,"http://localhost").pathname;
 if(name==="/embed")return r.writeHead(200,{"Content-Type":"text/html; charset=utf-8"}).end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><iframe title="ふたつの鐘の調律室を試遊" style="display:block;width:100%;height:clamp(520px,75vw,625px);border:0" src="'+(live||"/index.html")+'"></iframe></body>');
 const mime={"index.html":"text/html; charset=utf-8","style.css":"text/css","engine.js":"application/javascript","app.js":"application/javascript","bells.webp":"image/webp"};
 const file=name.slice(1)||"index.html";
 if(!mime[file])return r.writeHead(404).end();
 r.writeHead(200,{"Content-Type":mime[file]});r.end(fs.readFileSync(path.join(root,file)));
});
(async()=>{
 await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
 const url="http://127.0.0.1:"+server.address().port;fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM || "/usr/bin/chromium",args:["--no-sandbox","--disable-dev-shm-usage"]});const results=[];
 try {
   for(const [w,h] of [[1080,768],[320,568],[360,640],[390,700]])for(const embed of [false,true]){
     const mobile=w<=390;
     const context=await b.newContext({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
     const p=await context.newPage();const errors=[];p.on("pageerror",e=>errors.push(e.message));
     await p.goto(embed?(article||url+"/embed"):(live||url+"/index.html"),{waitUntil:"domcontentloaded"});
     const f=embed?p.frameLocator('iframe[title="ふたつの鐘の調律室を試遊"]'):p;
     const ui=f.locator("#workshop");
     const check=async expected=>{
       await ui.waitFor();
       const status=await ui.evaluate(el=>({phase:el.dataset.phase, width:innerWidth,height:innerHeight,docW:document.documentElement.scrollWidth,docH:document.documentElement.scrollHeight,bottom:Math.ceil(el.getBoundingClientRect().bottom),btn:[...el.querySelectorAll("button")].map(x=>[x.offsetWidth,x.offsetHeight]),text:el.querySelector('#status').textContent}));
       assert.equal(status.phase,expected);assert.equal(status.docW,status.width);assert.equal(status.docH,status.height);assert(status.bottom<=status.height);assert(status.btn.every(v=>v[0]>=44&&v[1]>=44));return status;
     };
     const click=id=>f.locator("#"+id)[mobile?"tap":"click"]();
     const start=await check("play"); assert.match(start.text,/まず/);
     if(!embed)await ui.screenshot({path:path.join(out,w+"-start.png"),animations:"disabled"});
     await click("listen");assert.equal(await ui.getAttribute("data-playing"),"true");
     for(let i=0;i<6;i++)await click("higher");assert.match((await check("failed")).text,/手数切れ/);
     if(!embed)await ui.screenshot({path:path.join(out,w+"-fail.png"),animations:"disabled"});
     await click("reset"); const retry=await check("play");assert.match(retry.text,/まず/);
     if(mobile)for(let i=0;i<4;i++)await click("lower");
     else for(let i=0;i<4;i++)await f.locator("#listen").press("ArrowLeft");
     assert.match((await check("play")).text,/うなりなし/);
     await click("listen");await check("ready");await click("listen");await check("play");
     for(let i=0;i<6;i++)await click("higher");await click("listen");await check("ready");await click("listen");await check("play");
     for(let i=0;i<7;i++)await click("lower");await click("listen");
     const win=await check("done");assert.match(win.text,/成功/);
     if(!embed)await ui.screenshot({path:path.join(out,w+"-win.png"),animations:"disabled"});
     await click("reset");await check("play");assert.deepEqual(errors,[]);
     results.push({width:w,height:h,embed,input:mobile?"タップ":"クリックとキー",start,win,retry:true,errors});
     await context.close();
   }
 } finally {await b.close();server.close();}
 fs.writeFileSync(path.join(out,"browser-results.json"),JSON.stringify(results,null,2)+"\n");
 console.log("PASS "+results.length+" browser layouts: start, real input, fail, retry, stages, success, no overflow");
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
