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
        p.goto(base+'?project=vivapath&v='+release,wait_until='domcontentloaded')
        clients.append(p)
    a,b=clients
    try:
        for p in clients:
            p.wait_for_selector('#live[data-status=online]')
            p.locator('#action').click()
            p.locator('[data-panel=viva-join]').click()
        # Never publish a test task where a third party is present.
        for p in clients:p.wait_for_selector('#live[data-count="1"]',state="attached",timeout=17000)
        a.locator('#saveOffer').click()
        a.locator('#listOffer').click()
        b.locator('#roomOffers').get_by_text('Test the app on older phones',exact=False).wait_for(timeout=20000)
        shot(b,"Volunteer")
        a.locator('#listOffer').click()
        b.locator('#roomOffers').get_by_text('No other offers yet.',exact=True).wait_for(timeout=20000)
        a.locator('#chatOffer').click()
        assert 'VivaPath' in a.locator('#comms input').input_value()
        b.locator('#resourceURL').fill('https://met-pixel.github.io/vivapath/')
        b.locator('#resourceForm button').click()
        assert b.locator('#comms input').input_value()=='VivaPath resource · https://met-pixel.github.io/vivapath/'
        assert not errors,errors
        print("PASS engineering offer (id 0), second player display, withdrawal, unsent introduction")
    except Exception:
        for i,p in enumerate(clients):
            print(errors,state(p));shot(p,"Error"+str(i))
        raise
    finally:
        browser.close()
