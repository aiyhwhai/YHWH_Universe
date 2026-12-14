"""Exercise player lifetime in Chromium. A local IFrame API double makes pause,
manual pause, automatic resume and time offsets deterministic without playing ads.
tests/planet.py exercises the actual YouTube frame and multiplayer channel.
"""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

base=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8021/'
out=Path(os.environ.get("SHOTS","/tmp/rs-listening"))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROME"),args=['--enable-unsafe-swiftshader'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.getenv('TEST_PROXY') else None)
    p=browser.new_page(viewport=dict(width=1180,height=780),has_touch=True,ignore_https_errors=True)
    p.set_default_timeout(90000)
    p.add_init_script('if (self===top) localStorage.odysseySolo="1"')
    errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.route("https://www.youtube.com/iframe_api",lambda r:r.fulfill(content_type="text/javascript",body="""
       window.YT={Player:class {
          constructor(frame,{events}){this.state=1;this.pauses=0;window.stub=this;window.original=frame;events.onReady()}
          getVideoUrl(){return 'https://www.youtube.com/watch?v=kj2qdrFnrYg'}
          getCurrentTime(){return 51.6}
          getPlayerState(){return this.state}
          pauseVideo(){this.state=2;this.pauses++}
          playVideo(){this.state=1}
          destroy(){this.state=-10}
       }};
       window.onYouTubeIframeAPIReady?.();
    """))
    p.route("https://www.youtube.com/embed/**",lambda r:r.fulfill(content_type="text/html",body="<body style='background:#222;color:white'>Test player</body>"))
    def click(s):
        p.locator(s).first.click()
    def shot(name):
        p.wait_for_timeout(300)
        p.screenshot(path=out/(name+".png"))
    def hidden(value):
        p.evaluate("""flag=>{Object.defineProperty(document,'hidden',{value:flag,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}""",value)
    def paired():
        p.wait_for_selector('dialog[open][data-dock]')
        p.wait_for_timeout(300)
        assert p.evaluate("window.original===document.querySelector('.screenFrame iframe') && stub.state===1 && stub.pauses===0")
        assert p.evaluate("""()=>{const player=document.querySelector('.screenFrame iframe'),r=player.getBoundingClientRect();
            const d=document.querySelector('dialog'),a=d.getBoundingClientRect();
            return !player.closest('[inert]')&&r.width>=200&&r.height>=200&&r.x>=0&&r.right<=innerWidth+1&&r.y>=0&&r.bottom<=innerHeight+1&&
            (a.right<=r.left||a.top>=r.bottom)&&d.scrollWidth<=d.clientWidth+1&&
            document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===player}"""),p.viewport_size
    try:
        p.goto(base,wait_until="domcontentloaded")
        p.wait_for_function('document.querySelector("#view").width>300 && !document.querySelector("#view").hidden')
        click("#play")
        click("#radio")
        click("#listenPlanet")
        p.wait_for_function("window.stub?.state===1")
        p.keyboard.press("Escape")
        for w,h in [(1180,780),(390,844),(844,390),(320,568),(768,1024),(568,320)]:
            p.set_viewport_size(dict(width=w,height=h))
            shot("Paused"+str(w))
            paired()
            print("Menu and visible player",w,h)
        p.set_viewport_size(dict(width=1180,height=780))
        click("article [data-panel=map]")
        paired()
        p.keyboard.press("Escape")
        p.wait_for_selector("dialog[data-page=menu]")
        p.keyboard.press("Escape")
        p.wait_for_selector('dialog',state="hidden")
        assert p.locator("#game").get_attribute("inert") is None
        click("#trials")
        click("[data-panel=grid]")
        click("[data-panel=play-pulse]")
        click("#exitRun")
        paired()
        shot("RacePause")
        # Simulate a long buffer without waiting for a real connection outage.
        p.evaluate("window.stub.state=3")
        p.wait_for_timeout(750)
        p.evaluate("window.realTime=performance.now.bind(performance); performance.now=()=>realTime()+30000")
        p.wait_for_function("document.querySelector('.miniSync').textContent==='Retry'")
        assert p.evaluate("original===document.querySelector('.screenFrame iframe')")
        p.evaluate("performance.now=realTime;stub.state=1")
        p.wait_for_function("document.querySelector('.miniSync').textContent==='Sync'")
        paired()
        print('Recovered from 30 seconds of buffering without replacing player')
        click("#close")
        hidden(True)
        assert p.evaluate("stub.state===2")
        hidden(False)
        assert p.evaluate("stub.state===1")
        p.evaluate("stub.pauseVideo()")
        hidden(True)
        hidden(False)
        assert p.evaluate("stub.state===2")
        assert "t=51s" in p.locator('.openTrack').get_attribute('href')
        assert p.evaluate("original===document.querySelector('.screenFrame iframe')")
        assert not errors,errors
        print("PASS same iframe, no pauses in menus or race pause, manual pause, return and watch URL")
    except Exception:
        print(errors)
        shot('Error')
        raise
    finally:
        browser.close()
