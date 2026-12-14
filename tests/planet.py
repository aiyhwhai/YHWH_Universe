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
    for n,(w,h) in enumerate([(1100,720),(390,844)]):
        p=browser.new_page(viewport=dict(width=w,height=h),has_touch=True,is_mobile=bool(n),ignore_https_errors=bool(os.getenv('TEST_PROXY')))
        p.set_default_timeout(95000)
        if os.getenv('CHECKOUT'):p.route(base+'**',route_game)
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('response',lambda r:print('http',r.status,r.url[:135]) if r.status>=400 else None)
        p.add_init_script("""if(self===top)localStorage.odyssey=JSON.stringify({options:{fast:true},eco:true,pilot:'"""+('bonbon' if n else 'sleet')+"""',bag:{caught:['bonbon','sleet'],blades:[1,0,0],pilots:Array.from({length:10},()=>({carry:[3,1]}))}})""")
        p.goto(base+'?play&v='+release,wait_until='domcontentloaded')
        clients.append(p)
    a,b=clients
    def fit(p):
        p.wait_for_timeout(500)
        bounds = p.evaluate("""()=>['.venueHead','.screenFrame','.djBox'].map(s=>document.querySelector(s).getBoundingClientRect().toJSON())""")
        top,player,controls = bounds
        assert player["width"]>=200 and player["height"]>=200
        assert top["bottom"]<=player["top"] and (controls["top"]>=player["bottom"] or controls["left"]>=player["right"]),bounds
        assert all(r["x"]>=0 and r["right"]<=p.viewport_size["width"]+1 and r["bottom"]<=p.viewport_size["height"]+1 for r in bounds),bounds
    try:
        for p in clients:p.wait_for_selector('#live[data-status=online]')
        a.locator('#map').click()
        a.locator('[data-panel=venue]').first.click()
        a.wait_for_selector('#action')
        print('Island',a.locator('#action').inner_text())
        shot(a,'Island')
        a.locator('#action').click()
        b.locator('#radio').click()
        b.locator('#watchPlanet').click()
        for p in clients:
            p.wait_for_selector('.venueHead span[data-linked=true]')
            p.wait_for_selector('.screenFrame iframe')
            fit(p)
            print(p.locator('.screenFrame').evaluate("e=>[e.dataset.video,e.dataset.mix,e.firstChild.src]"))
        field=a.locator('.djBox input')
        field.fill('https://youtube.com.example.org/watch?v=kj2qdrFnrYg')
        field.press('Enter')
        assert '11-character' in a.locator('.djBox small').inner_text()
        field.fill('')
        # Only exercise the public switch when both clients own the empty screening.
        if os.getenv("SWITCH") and all(p.locator('#live').get_attribute('data-count')=='1' for p in clients) and a.locator('.screenFrame').get_attribute('data-mix')=='true' and a.locator('.screenFrame').get_attribute('data-video')=='kj2qdrFnrYg':
            field.fill('https://youtu.be/kj2qdrFnrYg')
            field.press('Enter')
            for p in clients:p.wait_for_selector('.screenFrame[data-mix=false]')
            print("Two sessions selected the same single video")
            b.wait_for_timeout(5300)
            b.locator('.restoreMix').click()
            for p in clients:p.wait_for_selector('.screenFrame[data-mix=true]')
            print("Second viewer restored the default playlist for both")
        b.wait_for_timeout(6200)
        for p,name in [(a,"Screen"),(b,"ScreenPhone")]:
            shot(p,name)
            frame=p.locator('.screenFrame iframe').element_handle().content_frame() if p.locator('.screenFrame iframe').count() else None
            if frame:
                print(name,frame.evaluate("()=>[document.title,document.querySelector('video')?.currentTime,document.querySelector('video')?.readyState]"))
        for w,h in [(844,390),(320,568)]:
            b.set_viewport_size(dict(width=w,height=h));fit(b);shot(b,"Screen"+str(w))
        if b.locator('.screenRetry').count():
            b.locator('.screenRetry button').click()
            b.wait_for_selector('.screenFrame iframe')
        b.locator('.showChat').click()
        b.wait_for_selector('#comms')
        b.locator('#close').click()
        b.set_viewport_size(dict(width=390,height=844))
        b.wait_for_selector('.screenFrame iframe')
        b.evaluate('window.viewer=document.querySelector(".screenFrame iframe")')
        b.locator('.keepRadio').click()
        b.wait_for_selector('#broadcast.portable .screenFrame iframe')
        b.wait_for_selector('#action')
        assert b.evaluate('window.viewer===document.querySelector(".screenFrame iframe")')
        b.locator('.flipRadio').click()
        b.wait_for_selector('#broadcast.leftDock')
        shot(b,"OnAir")
        b.locator('#radio').click()
        b.wait_for_selector('dialog[open][data-dock]')
        assert b.evaluate('window.viewer===document.querySelector(".screenFrame iframe")')
        assert b.locator('.openTrack').get_attribute('href').startswith('https://www.youtube.com/watch?')
        print('Same live player in pause menu')
        b.locator('#close').click()
        b.locator('#map').click()
        b.locator('[data-panel=island-viva]').first.click()
        b.wait_for_selector('#action')
        b.wait_for_selector('#broadcast.portable .screenFrame iframe')
        assert b.locator('.screenFrame').get_attribute('data-video')==a.locator('.screenFrame').get_attribute('data-video')
        b.wait_for_selector('#live[data-status=online]')
        b.locator('.stopRadio').click()
        b.locator('#radio').click()
        b.locator('#listenPlanet').click()
        b.wait_for_selector('#broadcast.portable .screenFrame iframe')
        b.wait_for_selector('.venueHead span[data-linked=true]',state="attached")
        shot(b,"Tuned")
        b.locator('.stopRadio').click()
        print('Kept station across islands, switched sides, tuned directly from VivaPath')
        a.keyboard.press("Escape")
        for p in clients:
            p.wait_for_selector('#action')
            assert not p.locator('iframe').count()
        assert not errors,errors
        print("PASS screen join, validation, layouts, exit")
    except Exception:
        print(errors)
        for i,p in enumerate(clients):
            print(state(p))
            shot(p,"Error"+str(i))
        raise
    finally:
        browser.close()
