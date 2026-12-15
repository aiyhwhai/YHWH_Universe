"""Verify the official Miniclip launch and responsive screen menu. PREVIEW=1 tests a synthetic tab and LINK=1 also attempts a second browser."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8021/'
out=Path(os.environ.get("SHOTS","/tmp/moonpool"));out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader','--disable-background-timer-throttling'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.getenv('TEST_PROXY') else None)
 p=b.new_page(viewport=dict(width=1280,height=780),has_touch=True,ignore_https_errors=True)
 errors=[]
 p.on('pageerror',lambda e: (errors.append(str(e)),print('PAGE',e)))
 def report(msg):
    if msg.type=='error' and 'Shader Error' in msg.text:errors.append(msg.text[:320]);print('GL',msg.text[:560])
    if msg.type=='warning' and msg.text.startswith('RocketSheep '): errors.append(msg.text[:320])
 p.on('console', report)
 p.on('response', lambda r: errors.append(r.url) if r.url.startswith(base.split('?')[0]) and r.status>=400 else None)
 p.set_default_timeout(75000)
 p.add_init_script('''if(self===top){localStorage.odysseySolo="1";localStorage.odyssey=JSON.stringify({eco:true,bag:{credits:140,parts:[24,24]},done:["chapter0","chapter1","chapter2"]})}''')
 def click(q): p.locator(q).first.click()
 def panel(n):click('article [data-panel="'+n+'"]')
 def size(w,h):p.set_viewport_size(dict(width=w,height=h))
 def shot(name):
    p.wait_for_timeout(600)
    p.screenshot(path=out/(name+'.png'))
    print(name,errors)
    assert p.evaluate("()=>{const d=document.querySelector('dialog');return !d.open||d.scrollWidth<=d.clientWidth+1}"),name
    assert not errors,errors
    assert not p.locator("body.fallback").count(),name

 import urllib.parse
 def setup(page):
    if os.getenv("STAGE"):
        def static(route):
            path=urllib.parse.urlsplit(route.request.url).path[6:]
            f=(Path(__file__).resolve().parents[1]/(path or 'index.html')).resolve()
            route.fulfill(path=f)
        page.route("https://aiyhwhai.github.io/HWYH/**",static)
    if os.getenv("LINK") or os.getenv('PREVIEW'):
        page.add_init_script('''Object.defineProperty(navigator.mediaDevices,"getDisplayMedia",{value:async opts=>{
        const c=document.createElement("canvas");c.width=640;c.height=360; const g=c.getContext("2d");
        setInterval(()=>{g.fillStyle="#144581";g.fillRect(0,0,640,360);g.fillStyle="#fff";g.font="44px sans-serif";g.fillText("Test feed "+Math.floor(performance.now()/100),60,220)},100);
        let st=c.captureStream(12);window.temp=st.getVideoTracks()[0];Object.defineProperty(temp,"getSettings",{value:()=>({displaySurface:"browser"})});return st}})''')
 setup(p)
 p.goto(base+('&' if '?' in base else '?')+'pool',wait_until="domcontentloaded")
 p.locator('#action[data-miniclip]').wait_for()
 p.wait_for_timeout(1700)
 shot("Desktop")
 with p.context.expect_page(timeout=25000) as launch: click('#action')
 tab=launch.value
 tab.wait_for_url('https://8ballpool.com/en/game**',wait_until="commit")
 print('Official',tab.url)
 assert tab.evaluate('!window.opener')
 tab.close()
 size(390,844)
 shot("Mobile")
 click("#clubTools")
 assert p.locator('a.officialGame').get_attribute('href')=='https://8ballpool.com/en/game'
 shot("MenuMobile")
 size(1280,780);shot("Menu")
 if os.getenv('PREVIEW'):
    click("#pickPool")
    p.wait_for_function('document.querySelector("#poolFeed").videoWidth>0')
    click("#seePool")
    shot("Preview")
    click('#stopCast')
    assert p.evaluate("window.temp.readyState==='ended'")
 if os.getenv('LINK'):
    click("#pickPool")
    p.wait_for_function('document.querySelector("#poolFeed").videoWidth>0')
    click("#sendPool")
    try:
        p.locator(".sharePool input").wait_for(timeout=40000)
        invite=p.locator(".sharePool input").input_value()
        guest=b.new_page(viewport=dict(width=1080,height=720),ignore_https_errors=True)
        setup(guest)
        guest.on('pageerror',lambda e: errors.append(str(e)))
        guest.add_init_script('localStorage.odysseySolo="1";localStorage.odyssey=JSON.stringify({eco:true})')
        guest.goto(invite,wait_until="domcontentloaded")
        guest.locator("#viewPool").click(timeout=70000)
        guest.wait_for_function('document.querySelector("#poolFeed").videoWidth>0',timeout=40000)
        print("Remote frames received",guest.locator('#projectNote').inner_text())
        guest.locator("#seePool").click()
        guest.wait_for_timeout(1200)
        guest.screenshot(path=out/'Spectator.png')
        click("#clearPool")
        assert p.evaluate("window.temp.readyState==='ended'")
        assert not errors,errors
    finally:
        print("Host",p.locator("#projectNote").inner_text())
        if 'guest' in locals() and guest.locator('dialog[open] #projectNote').count():print("Guest",guest.locator('#projectNote').inner_text())
 b.close()
