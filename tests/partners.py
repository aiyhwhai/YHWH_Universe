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
        p.add_init_script("""localStorage.odyssey=JSON.stringify({options:{fast:true},eco:true,pilot:'"""+('bonbon' if n else 'sleet')+"""',bag:{caught:['bonbon','sleet'],blades:[1,0,0],pilots:Array.from({length:10},()=>({carry:[3,1]}))}})""")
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
        a.set_default_timeout(85000)
        b.set_default_timeout(85000)
        b.locator('#close').click()
        click(a,'guest',bID)
        assert 'Comet sword' in a.locator('article').inner_text()
        shot(a,'InvitePanel')
        kind=os.getenv('PAIR','duel')
        click(a,kind,bID)
        b.wait_for_selector('#live.invite')
        b.locator('#live').tap()
        shot(b,'Request')
        click(b,'accept',aID)
        if kind=='duel':
            for p in clients:p.wait_for_selector('[data-act=tap]')
            shot(a,'Duel');shot(b,'DuelPhone')
            for n in range(10):
                if a.locator('[data-act=tap]').count()==0:break
                for p in clients:
                    p.wait_for_selector('[data-act=tap]:enabled')
                    p.keyboard.press('2' if n==0 and p==a else '1')
                for p in clients:p.wait_for_selector('[data-act=tap]:enabled,#battleText strong')
                print(n+1,[q.locator('.healthNotes').all_inner_texts() for q in clients])
            for p in clients:
                p.wait_for_selector('#battleText strong')
                print(p.locator('#battleText').inner_text())
            def hp(p):return p.locator('.lifeRail').evaluate_all("list=>list.map(e=>e.getAttribute('aria-valuenow'))")
            assert hp(a)==hp(b)[::-1]
            shot(a,'DuelEnd');shot(b,'DuelPhoneEnd')
        else:
            def tile(p,n):p.locator('[data-tile="'+str(n)+'"]').click()
            def room(n):
                for p in clients:p.wait_for_selector('#expedition[data-room="'+str(n)+'"]')
            def seals(n):
                for p in clients:p.wait_for_function('JSON.parse(localStorage.odyssey).bag.temple?.keys.length==='+str(n))
                print('Both players have',n,'seals')
            room(0);shot(a,'Team');shot(b,'TeamPhone')
            tile(b,0);room(1)
            tile(a,5);tile(b,6);seals(1)
            tile(a,4);room(0)
            tile(a,1);room(2)
            for n in [9,7,8]:
                tile(b,n)
                if n!=8:a.wait_for_selector('[data-tile="'+str(n)+'"].lit')
            seals(2)
            tile(b,4);room(0);tile(a,2);room(3)
            for p in clients:p.keyboard.down('Space')
            seals(3)
            tile(b,4);room(0);tile(a,3);room(4)
            a.wait_for_selector('[data-tile="5"]')
            shot(a,'Guardian');shot(b,'Together')
            tile(b,5);tile(a,6)
            for p in clients:
                p.wait_for_selector('.templeEnd')
                p.keyboard.up('Space')
                print(p.locator('.templeEnd').inner_text())
                assert p.evaluate("JSON.parse(localStorage.odyssey).bag.temple.won")
            shot(b,'Victory')
        print('Completed',kind,errors)
        assert not errors,errors
    except Exception:
        for i,p in enumerate(clients):
            print(i,state(p));shot(p,'Failed'+str(i))
        print(errors)
        raise
    finally:
        for p in clients:p.close()
        browser.close()
