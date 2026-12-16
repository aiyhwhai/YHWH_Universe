"""Check WallSheep, Jupiter form without signing, and the stadium after closing the swap."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8021/'
out=Path(os.environ.get("SHOTS","/tmp/moonpool"));out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader','--disable-background-timer-throttling'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.getenv('TEST_PROXY') else None)
 p=b.new_page(locale="en-US",viewport=dict(width=1280,height=780),has_touch=True,ignore_https_errors=True)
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

 setup(p)
 p.goto(base,wait_until="domcontentloaded")
 click('[data-panel="token"]')
 p.wait_for_selector("#price")
 p.wait_for_function("""()=>!document.querySelector('#wsChart').innerText.match(/Waiting|Loading/)""",timeout=35000)
 print("Quote",p.locator("#price").inner_text(),"Chart",p.locator("#wsChart").inner_text()[:100])
 shot("WallMenu")
 panel("isle-6")
 p.wait_for_selector('#action')
 p.wait_for_timeout(1600)
 shot("WallSheep")
 size(390,844)
 shot("WallPhone")
 click("#action")
 p.wait_for_selector("#price")
 shot("Market")
 panel("jupiter")
 panel("swap-desk")
 frame=p.frame_locator('#jupFrame')
 try:
    frame.get_by_text("YHWH",exact=False).first.wait_for(timeout=90000)
    p.wait_for_timeout(550)
    print("Terminal",frame.get_by_text("YHWH",exact=False).first.inner_text()[:160])
    assert not frame.locator('#status').is_visible()
    shot("Swap")
 except Exception:
    print("Terminal unavailable",frame.locator('body').inner_text()[:163]);raise
 click("#close")
 size(1100,720)
 click('#trials')
 panel("serve")
 panel("play-tennis")
 p.wait_for_selector('#game[data-mode=tennis]',state="attached")
 shot("Tennis")
 p.keyboard.press("Space")
 p.wait_for_timeout(400)
 p.keyboard.press("Space")
 shot("Serve")
 size(390,844);shot("PhoneCourt")
 b.close()
