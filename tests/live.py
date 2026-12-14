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
        p.add_init_script('localStorage.odyssey=JSON.stringify({bag:{caught:["bonbon"]},pilot:"'+('bonbon' if n else 'god')+'"})')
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
        shot(a,'Roster')
        for p in clients:p.locator('#close').click()
        ta=a.locator('[data-guest="'+bID+'"]')
        tb=b.locator('[data-guest="'+aID+'"]')
        ta.wait_for();tb.wait_for()
        shot(a,'Together');shot(b,'TogetherPhone')
        for p in clients:
            overlaps=p.evaluate("""()=>[...document.querySelectorAll('.guestName:not([hidden])')].some(g=>{
                const r=g.getBoundingClientRect()
                return [...document.querySelectorAll('#labels button,#map,#mission,#live')].some(el=>{
                    const s=el.getBoundingClientRect()
                    return r.x<s.right&&r.right>s.x&&r.y<s.bottom&&r.bottom>s.y
                })
            })""")
            assert not overlaps, 'Guest obscures a destination or control'
        a.locator('#live').click();click(a,'guest',bID);shot(a,'Profile')
        assert 'Bonbon' in a.locator('article').inner_text()
        click(a,'g0',bID)
        b.wait_for_function("document.querySelector('#toast').textContent.includes('Wave')")
        print("Wave received")
        shot(b,'Greeting')
        start=ta.bounding_box()['x']
        b.keyboard.down("d")
        b.wait_for_timeout(1150)
        b.keyboard.up("d")
        a.wait_for_function("""([id,x])=>{let e=document.querySelector('[data-guest="'+id+'"]');return e&&(e.hidden||Math.abs(e.getBoundingClientRect().x-x)>28)}""",arg=[bID,start])
        print('Guest moved')
        a.locator('#live').click();click(a,'guest',bID);click(a,'meet',bID)
        a.wait_for_timeout(1100);shot(a,'Meet')
        a.locator('#live').click();click(a,'guest',bID);click(a,'ask',bID)
        b.wait_for_selector('#live.invite')
        b.locator('#live').tap()
        shot(b,'Invite')
        click(b,'accept',aID)
        for p in clients:
            p.wait_for_selector('#game[data-mode=tennis] #opponent')
            print("On court",p.locator('#opponent').inner_text())
        a.keyboard.press("Space")
        b.wait_for_function("document.querySelector('#score').textContent.includes('Rally')")
        shot(b,'MatchPhone');shot(a,'Match')
        a.wait_for_function("document.querySelector('#homePoints').textContent==='1'")
        b.wait_for_function("document.querySelector('#awayPoints').textContent==='1'")
        print('First point mirrored')
        a.locator('#exitRun').click()
        b.wait_for_function("document.querySelector('article').innerText.includes('Opponent left')")
        b.locator("#backHome").click()
        b.locator("#live").tap();click(b,'solo')
        a.wait_for_function("!document.querySelector('[data-guest=\""+bID+"\"]')")
        assert b.locator('#liveTitle').inner_text()=='Solo'
        print('Leave and solo passed',errors)
        assert not errors,errors
    except Exception:
        for i,p in enumerate(clients):
            print(i,state(p));shot(p,'Failed'+str(i))
        print(errors)
        raise
    finally:
        for p in clients:p.close()
        browser.close()
