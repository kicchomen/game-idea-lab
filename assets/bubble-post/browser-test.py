import json, os, pathlib, re
from playwright.sync_api import sync_playwright
BASE=os.environ.get("BASE","http://127.0.0.1:8879")
QA=pathlib.Path(os.environ.get("QA","/tmp/game-dec09.wSzLxe/proof")); QA.mkdir(exist_ok=True,parents=True)
CASES=[(1280,900),(320,568),(360,640),(390,664)]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("CHROME","/usr/bin/chromium"),args=["--no-sandbox","--disable-dev-shm-usage"])
    out=[]
    for w,h in CASES:
      for embed in (False,True):
        mobile=w<500
        ctx=browser.new_context(viewport={"width":w,"height":h},has_touch=mobile,is_mobile=mobile)
        page=ctx.new_page()
        errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
        page.clock.install()
        page.goto((os.environ.get("EMBED_PAGE") or BASE+"/assets/bubble-post/iframe-test.html") if embed else BASE+"/games/bubble-post/",wait_until="networkidle")
        box=page.frame_locator("iframe[src*='bubble-post']") if embed else page
        game=box.locator("main"); el=lambda s:box.locator(s)
        assert game.get_attribute("data-mode")=="ready"
        assert el("#score").text_content()=="0 / 3"
        style=game.evaluate(r"""async (m)=>{
        const s=m.querySelector('#stage'), u=getComputedStyle(s).backgroundImage.match(/url\(["']?(.+?)["']?\)/)?.[1];
        if(!u)return null;
        const img=new Image();img.src=u; await img.decode();
        return {image:[img.naturalWidth,img.naturalHeight], stage:s.getBoundingClientRect().height}
        }""")
        def fit():
            check=game.evaluate("""m=>{const d=m.ownerDocument, w=d.defaultView;
            const bb=m.getBoundingClientRect(), r=m.querySelector('#tip').getBoundingClientRect();
            return { bottom:bb.bottom, tip:r.bottom, sw:d.documentElement.scrollWidth, vw:w.innerWidth, vh:w.innerHeight, stage:m.querySelector("#stage").offsetHeight, buttons:[...m.querySelectorAll(".keys button")].map(b=>[b.offsetWidth,b.offsetHeight]) }}""")
            assert check["bottom"]<=check["vh"]+1 and check["tip"]<=check["vh"] and check["sw"]<=check["vw"] and all(min(btn)>=44 for btn in check["buttons"]),(w,h,embed,check)
        fit()
        if not embed: game.screenshot(path=QA/f"ready-{w}.png",animations="disabled")
        cdp=ctx.new_cdp_session(page) if mobile else None
        def p_down(sel):
            r=el(sel).bounding_box(); x=r["x"]+r["width"]/2; y=r["y"]+r["height"]/2
            if mobile: cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":x,"y":y,"id":1}]})
            else: page.mouse.move(x,y);page.mouse.down()
        def p_up():
            if mobile: cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
            else:page.mouse.up()
            page.clock.run_for(20)
        # Actual hold/release using pointer input; overcharging must not pass a hoop.
        p_down("#blow");page.clock.run_for(980);p_up()
        assert "ふくらませすぎ" in el("#tip").text_content(),(w,embed,el("#tip").text_content())
        assert el("#score").text_content()=="0 / 3"
        page.clock.run_for(30000);assert game.get_attribute("data-mode")=="lost"
        fit();el("#again").click()
        assert game.get_attribute("data-mode")=="ready"
        for i in range(1,4):
            p_down("#blow");page.clock.run_for(747);p_up()
            assert game.get_attribute("data-phase")=="flight",(w,embed,i,el("#tip").text_content())
            held=None
            for k in range(140):
                if game.get_attribute("data-phase")!="flight": break
                x=float(re.search(r"translate\(([-.\d]+)", el("#bubble").get_attribute("transform"))[1])
                tar=float(re.search(r"translate\(([-.\d]+)",el("#hoop").get_attribute("transform"))[1])
                new="#right" if x<tar-12 else "#left" if x>tar+12 else None
                if new!=held:
                    if held:p_up()
                    if new:p_down(new)
                    held=new
                page.clock.run_for(34)
            if held:p_up()
            assert el("#score").text_content()==f"{i} / 3",(w,embed,i,el("#tip").text_content())
            if i<3:page.clock.run_for(560)
        fit()
        assert game.get_attribute("data-mode")=="won"
        assert "3 / 3 個・3回" in el("#summary").text_content()
        el("#again").click()
        assert game.get_attribute("data-mode")=="ready"
        fit();assert not errors,errors
        if not mobile and not embed:
            page.keyboard.down("Space");page.clock.run_for(250)
            page.keyboard.press("Escape");assert game.get_attribute("data-mode")=="paused"
            timer=el("#time").text_content();page.clock.run_for(3000)
            assert el("#time").text_content()==timer
            page.keyboard.up("Space");el("#again").click();assert game.get_attribute("data-mode")=="play"
            assert game.get_attribute("data-phase")=="idle"
        out.append({"width":w,"height":h,"embed":embed,"input":"touch events in Chromium" if mobile else "mouse",**style,"result":"overinflate, deadline, retry, 3 controlled goals, retry, no overflow"})
        print(out[-1],flush=True)
        ctx.close()
    browser.close()
(QA/"browser-results.json").write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n")
