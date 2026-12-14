"""Check the island, deck and interactive app on a real WebGL canvas.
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
    for n,(w,h) in enumerate([(1440,900)]):
        p=browser.new_page(viewport=dict(width=w,height=h),has_touch=True,is_mobile=bool(n),ignore_https_errors=bool(os.getenv('TEST_PROXY')))
        p.set_default_timeout(55000)
        if os.getenv('CHECKOUT'):p.route(base+'**',route_game)
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('response',lambda r:print('http',r.status,r.url[:135]) if r.status>=400 else None)
        p.add_init_script("""if(self===top)localStorage.odyssey=JSON.stringify({options:{fast:true},eco:true,pilot:'"""+('bonbon' if n else 'sleet')+"""',bag:{caught:['bonbon','sleet'],blades:[1,0,0],pilots:Array.from({length:10},()=>({carry:[3,1]}))}})""")
        p.add_init_script("if(self===top)localStorage.odysseySolo='1'")
        p.on("console",lambda m:print("browser",m.text[:250]) if "RocketSheep" in m.text or m.type=="error" else None)
        p.goto(base+'?project=vivapath&v='+release,wait_until='domcontentloaded')
        clients.append(p)
    def stable(name):
        p.wait_for_timeout(650)
        shot(p,name)
        assert p.evaluate("""()=>['dialog[open]','dialog[open] article','.vivaBrowser','.slideScreen'].every(s=>{
          const el=document.querySelector(s)
          return !el || el.scrollWidth<=el.clientWidth+1
        })"""),name
    try:
        p.wait_for_selector('#action',timeout=17000)
        print('Spawn',p.locator('#action').inner_text())
        stable('Island')
        p.mouse.click(724,315)
        p.wait_for_selector('.vivaBrowser',state='attached',timeout=6500)
        p.locator('#close').click()
        p.locator('#action').click()
        p.wait_for_selector('dialog[data-page=viva]')
        stable("Intro")
        p.locator('[data-panel=viva-pitch]').click()
        p.wait_for_function("document.querySelector('.slideScreen img')?.naturalWidth>0")
        stable("Pitch")
        p.keyboard.press('ArrowRight')
        assert p.locator('.slideBar select').input_value()=='1'
        p.locator('.slideBar select').select_option('17')
        p.locator('#textSlide').click()
        p.get_by_text("Mahdiya ERFANI",exact=False).first.wait_for()
        p.locator('#textSlide').click()
        with p.expect_download(timeout=90000) as event:p.locator('#downloadPitch').click()
        import hashlib
        f=event.value
        assert hashlib.sha256(f.path().read_bytes()).hexdigest()=="78ddebe87d9b0b517e33981c8ade04f803f0a7a3ec7fc20f80173fe1ffae7c1c"
        print("Original PPTX validated")
        p.locator('#panelBack').click()
        p.locator('[data-panel=viva-join]').click()
        p.locator('[data-team="2"]').click()
        p.locator('[data-task="1"]').click()
        p.locator('#saveOffer').click()
        stable("Join")
        assert p.evaluate("JSON.parse(localStorage.odysseyViva).offer===5")
        p.locator('#panelBack').click()
        p.locator('[data-panel=viva-app]').click()
        frame=p.frame_locator('.vivaBrowser')
        frame.locator('[data-l=en]').wait_for()
        stable('Welcome')
        for s in ['[data-l=en]','#obSkip','[data-e="1"]','[data-s="0"]','#obStart','#tabM','#tabJ']:
            frame.locator(s).click()
        frame.locator('#langSel').select_option('pt')
        assert frame.locator('#langSel').input_value()=='pt'
        frame.locator('#langSel').select_option('en')
        print('Live prototype onboarding, tabs and language switch passed')
        stable('App')
        p.locator('#close').click()
        p.wait_for_selector('#action')
        p.set_viewport_size(dict(width=390,height=844))
        stable("IslandPhone")
        p.locator('#action').click()
        stable("IntroPhone")
        p.locator('[data-panel=viva-pitch]').click()
        assert p.locator('.slideBar select').input_value()=='17'
        p.locator('.slideBar select').select_option('0')
        stable("PitchPhone")
        p.locator('#zoomSlide').click()
        assert p.locator('.slideScreen.zoom').count()
        p.locator('#zoomSlide').click()
        p.locator('[data-panel=viva-app]').click()
        frame.locator('#hello').wait_for()
        stable("AppPhone")
        for w,h in [(844,390),(320,568),(820,1180)]:
            p.set_viewport_size(dict(width=w,height=h))
            frame.locator('#hello').wait_for()
            stable("App"+str(w))
            p.locator('#panelBack').click()
            stable("Pitch"+str(w))
            p.locator('[data-panel=viva-app]').click()
        p.locator('#close').click()
        p.wait_for_selector('#action')
        assert not errors,errors
        print("PASS project")
    except Exception:
        print(errors,state(p))
        shot(p,"Error")
        raise
    finally:
        browser.close()
