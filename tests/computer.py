"""Two independent guest sessions through the public relay.
Set CHECKOUT=1 to load same-origin game resources from the checkout in Playwright.
The relay is real in both modes. Only interact with the paired test session.
"""
import os
import sys
import urllib.parse
from pathlib import Path
from playwright.sync_api import sync_playwright
base = "https://aiyhwhai.github.io/HWYH/"
release = sys.argv[1] if len(sys.argv)>1 else 'live'
root = Path(__file__).resolve().parents[1]
out = Path(os.environ.get("SHOTS","/tmp/flock"))
out.mkdir(exist_ok=True,parents=True)
def route_game(route):
    path = urllib.parse.urlsplit(route.request.url).path[6:]
    f = (root / (path or 'index.html')).resolve()
    if root not in f.parents or not f.is_file():
        route.fulfill(status=404,body="missing")
    else:
        route.fulfill(path=f)
def click(p,cmd,guest=''):
    p.locator('[data-live="'+cmd+'"]'+('[data-target="'+guest+'"]' if guest else '')).first.click()
def shot(p,name):
    p.screenshot(path=out/(name+'.png'))
def state(p):
    return p.evaluate("""()=>[document.querySelector('#game').dataset.mode,document.querySelector('#live').textContent,document.querySelector('#toast').textContent,document.querySelector('article').innerText.slice(0,200)]""")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.getenv('TEST_PROXY') else None)
    errors=[]
    clients=[]
    for n,(w,h) in enumerate([(1280,790)]):
        p=browser.new_page(viewport=dict(width=w,height=h),has_touch=True,is_mobile=bool(n),ignore_https_errors=bool(os.getenv('TEST_PROXY')))
        p.set_default_timeout(55000)
        if os.getenv('CHECKOUT'):p.route(base+'**',route_game)
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('response',lambda r:print('http',r.status,r.url[:135]) if r.status>=400 else None)
        p.add_init_script("""if(self===top)localStorage.odyssey=JSON.stringify({options:{fast:true},eco:true,pilot:'"""+('bonbon' if n else 'sleet')+"""',bag:{caught:['bonbon','sleet'],blades:[1,0,0],pilots:Array.from({length:10},()=>({carry:[3,1]}))}})""")
        p.add_init_script("if(self===top)localStorage.odysseySolo='1'")
        p.goto(base+'?play&v='+release,wait_until='domcontentloaded')
        clients.append(p)
    a=clients[0]
    try:
        p.locator('#map').click()
        p.locator('article [data-panel=terminal]').first.click()
        p.get_by_text("Use computer",exact=True).first.wait_for()
        p.wait_for_timeout(600)
        shot(p,'Island')
        p.locator('#action').click()
        field=p.locator('.browserTools input')
        p.wait_for_selector('.launchPad')
        assert field.input_value()=='https://chatgpt.com/'
        shot(p,'Desktop')
        with p.expect_popup() as popup:p.locator('.launchPad a').click()
        tab=popup.value
        print("Homepage opened",tab.url[:50])
        assert tab.url.startswith("https://chatgpt.com/")
        tab.close()
        # Isolated fixture for headless Chromium, where the OS tab picker is unavailable.
        p.evaluate("""()=>{
          const c=document.createElement("canvas")
          c.width=640;c.height=360
          const ctx=c.getContext("2d")
          window.fixture=()=>{ctx.fillStyle="#067464";ctx.fillRect(0,0,640,360)}
          navigator.mediaDevices.getDisplayMedia=async opts=>{
            window.tabOptions=opts
            const s=c.captureStream(15)
            window.tabTrack=s.getVideoTracks()[0]
            tabTrack.getSettings=()=>({displaySurface:window.surface})
            setTimeout(fixture,150)
            return s
          }
          window.surface='monitor'
        }""")
        p.locator('.viewTab').click()
        p.wait_for_function("window.tabTrack?.readyState==='ended'")
        assert not p.locator('.monitor video').count()
        p.evaluate("window.surface='browser'")
        p.locator('.viewTab').click()
        p.wait_for_function("document.querySelector('.monitor video')?.videoWidth===640")
        assert p.evaluate("tabOptions.audio===false && document.querySelector('.monitor video').muted")
        p.locator('.endMirror').click()
        assert p.evaluate("tabTrack.readyState==='ended'")
        p.locator('.viewTab').click()
        p.wait_for_selector('.monitor video')
        p.locator('.homeAddress').click()
        assert p.evaluate("tabTrack.readyState==='ended'")
        print("Simulated tab view, rejection of full display, stop and navigation cleanup passed")
        p.locator('.demoLink').click()
        p.frame_locator('.monitor iframe').locator('[data-l=en]').wait_for()
        p.frame_locator('.monitor iframe').locator('[data-l=en]').click()
        p.frame_locator('.monitor iframe').locator('#obSkip').wait_for()
        shot(p,'VivaBrowser')
        p.locator('.earlier').click()
        for addr in ["javascript:alert(1)","https://me:password@example.org","http://example.org"]:
            field.fill(addr)
            field.press("Enter")
            assert 'HTTPS' in p.locator(".browserInfo").inner_text() and not p.locator('iframe').count()
        field.fill("example.org")
        field.press("Enter")
        p.frame_locator(".monitor iframe").get_by_text("documentation",exact=False).first.wait_for(timeout=32000)
        assert p.locator(".openTab").get_attribute('href')=='https://example.org/'
        print('Live webpage loaded in sandboxed monitor')
        shot(p,"Browser")
        p.locator(".earlier").click()
        assert field.input_value()=="https://chatgpt.com/"
        for w,h in [(390,844),(844,390),(320,568)]:
            p.set_viewport_size(dict(width=w,height=h))
            p.wait_for_timeout(400)
            assert p.evaluate("""()=>['.workstation','.browserTools','.browserInfo','.venueHead'].every(s=>{
             let e=document.querySelector(s),r=e.getBoundingClientRect()
             return r.x>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&e.scrollWidth<=e.clientWidth+1})"""),w
            shot(p,"Desktop"+str(w))
        p.locator('.exitShow').click()
        p.wait_for_selector('#action')
        assert not errors,errors
        print('Browser address validation, back, phone and exit passed')
    except Exception:
        print(errors,state(p))
        shot(p,"Error")
        raise
    finally:
        browser.close()
