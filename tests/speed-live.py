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
        p.set_default_timeout(55000)
        if os.getenv('CHECKOUT'):p.route(base+'**',route_game)
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('console',lambda msg:print('console',msg.text[:280]) if msg.type in ['error'] or 'startup' in msg.text else None)
        p.on('response',lambda r:print('http',r.status,r.url[:135]) if r.status>=400 else None)
        p.add_init_script('localStorage.odyssey=JSON.stringify({eco:true,bag:{caught:["bonbon"]},pilot:"'+('bonbon' if n else 'god')+'"})')
        p.goto(base+'?play&v='+release,wait_until='domcontentloaded')
        clients.append(p)
    a,b=clients
    try:
        for p in clients:
            p.wait_for_selector('#live[data-status=online]')
            p.wait_for_selector('#guestTags button')
            print('Connected',state(p))
            p.locator('#live').click()
        def own(p):return p.locator('#livePanel p strong').first.inner_text()
        def other(p,name):
            pick=p.locator('[data-live=guest]').filter(has_text=name)
            assert pick.count()==1,name
            return pick.get_attribute('data-target')
        first,second=own(a),own(b)
        aID,bID=other(b,first),other(a,second)
        print('Paired',first,second)

        a.locator('#close').click()
        a.locator("#trials").click()
        a.locator('article [data-panel=garage]').first.click()
        a.locator('[data-pit=race]').click()
        a.locator('[data-pit=host]').click()
        a.wait_for_selector("#heatGo")
        b.locator('[data-live="heat"][data-target="'+aID+'"]').filter(has_text='forming').first.click()
        a.locator('#heatLineup').get_by_text(second).wait_for()
        shot(a,'RaceLineup')
        a.locator("#heatGo").click()
        for p in clients:
            p.wait_for_selector("dialog",state="hidden")
            p.wait_for_selector(".sfsLive")
            p.keyboard.down('w')
        for p,peer in [(a,second),(b,first)]:
            p.wait_for_function('peer=>document.querySelector(".sfsLive").innerText.includes(peer)&&parseInt(document.querySelector(".sfsSpeed strong").innerText)>35',arg=peer)
            print(p.locator('.sfsLive').inner_text())
        shot(a,"StreetLive");shot(b,"StreetLivePhone")
        assert not errors,errors
        print("PASS multiplayer")
    except Exception:
        for i,p in enumerate(clients):
            print(i,state(p));shot(p,'Failed'+str(i))
        print(errors)
        raise
    finally:
        for p in clients:p.close()
        browser.close()
