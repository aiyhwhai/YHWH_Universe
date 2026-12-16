"""Moonpool Snooker: break off against the computer, make a trick shot for a
medal, run a practice routine, and play an online frame between two friends
with a spectator watching. The online part runs the Live Flock worker locally
(node live-flock/scripts/dev-server.mjs) and routes the game's calls, which
from localhost go to the staging address (src/environments.js), to it."""
import os, sys, json, subprocess, time, secrets, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8021/'
out = Path(os.environ.get("SHOTS", "/tmp/snooker")); out.mkdir(exist_ok=True, parents=True)
LIVE = 'https://live-flock-staging.rocketsheep.workers.dev'
PORT = int(os.environ.get("FLOCK_PORT", "8788"))
root = Path(__file__).resolve().parent.parent

server = subprocess.Popen(['node', str(root / 'live-flock/scripts/dev-server.mjs'), str(PORT)],
                          stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
for _ in range(50):
    try:
        urllib.request.urlopen(urllib.request.Request(f'http://localhost:{PORT}/v1/snooker', data=b'{}'))
    except urllib.error.HTTPError:
        break  # 400 for an empty body: the worker is up
    except OSError:
        time.sleep(0.2)

errors = []
def go(p, q):
    p.goto(base + ('&' if '?' in base else '?') + q, wait_until="domcontentloaded")

def relay(route):
    req = route.request
    if req.method == 'OPTIONS':
        return route.fulfill(status=204, headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*'})
    url = req.url.replace(LIVE, f'http://localhost:{PORT}')
    data = req.post_data.encode() if req.post_data else None
    try:
        res = urllib.request.urlopen(urllib.request.Request(url, data=data, method=req.method))
        status, body = res.status, res.read()
    except urllib.error.HTTPError as e:
        status, body = e.code, e.read()
    route.fulfill(status=status, body=body, headers={'content-type': 'application/json', 'access-control-allow-origin': '*'})

def page(b, w=1280, h=780):
    ctx = b.new_context(viewport=dict(width=w, height=h), has_touch=True, ignore_https_errors=True)
    p = ctx.new_page()
    p.on('pageerror', lambda e: (errors.append(str(e)), print('PAGE', e)))
    def report(msg):
        if msg.type == 'error' and 'Shader Error' in msg.text: errors.append(msg.text[:320]); print('GL', msg.text[:560])
    p.on('console', report)
    p.on('response', lambda r: errors.append(r.url) if r.url.startswith(base.split('?')[0]) and r.status >= 400 else None)
    p.set_default_timeout(90000)
    p.route(LIVE + '/**', relay)
    p.add_init_script('''if(self===top){localStorage.odysseySolo="1";localStorage.odyssey=JSON.stringify({eco:true,bag:{credits:140,parts:[24,24]},done:["chapter0","chapter1","chapter2"]})}''')
    return p

def mode(p): return p.get_attribute('.snk', 'data-mode')
def wait_mode(p, *modes, timeout=90000):
    p.wait_for_function("m=>m.includes(document.querySelector('.snk')?.dataset.mode)", arg=list(modes), timeout=timeout)
def shot(p, name):
    p.wait_for_timeout(500)
    p.screenshot(path=out / (name + '.png'))
    print(name, mode(p), errors)
    assert p.evaluate("()=>{const d=document.querySelector('dialog');return d.open&&d.scrollWidth<=d.clientWidth+1}"), name
    assert not errors, errors
def frame(p): return p.evaluate("()=>JSON.stringify(moonpoolSnooker.state.game.frame)")

try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv('CHROME'), args=['--enable-unsafe-swiftshader'])
        p = page(b)

        # The menu, then a break against Bonbon.
        go(p, 'snooker')
        p.wait_for_selector('.snk .snkCard:not([hidden]) [data-act="levels"]')
        shot(p, 'Menu')
        p.click('[data-act="levels"]')
        p.click('[data-level="bonbon"]')
        wait_mode(p, 'aim')
        assert p.evaluate("()=>moonpoolSnooker.state.game.frame.inHand")
        shot(p, 'Break')
        p.click('#snkShoot')
        p.wait_for_timeout(700)
        shot(p, 'Rolling')
        # Software rendering on CI is slow: skip to the end of each replay.
        p.wait_for_function("()=>{moonpoolSnooker.skip();return moonpoolSnooker.state.game.frame.strokes>=1}", polling=250)
        # Bonbon answers; play continues until it is our turn or a choice card.
        p.wait_for_function("()=>{moonpoolSnooker.skip();return ['aim','card'].includes(document.querySelector('.snk').dataset.mode)}", polling=250, timeout=150000)
        reds = p.evaluate("()=>moonpoolSnooker.state.game.frame.balls.slice(1,16).filter(Boolean).length")
        assert reds <= 15
        p.keyboard.press('v')
        p.wait_for_timeout(400)
        shot(p, 'Overhead')
        p.set_viewport_size(dict(width=390, height=844))
        shot(p, 'Portrait')
        p.set_viewport_size(dict(width=844, height=390))
        shot(p, 'Landscape')
        p.set_viewport_size(dict(width=1280, height=780))

        # A trick shot made on the first attempt earns gold and Wool.
        p.click('#snkMenu')
        wait_mode(p, 'menu')
        p.click('[data-act="tricks"]')
        p.click('[data-trick="plant"]')
        wait_mode(p, 'aim')
        p.evaluate("()=>moonpoolSnooker.setAim({angle:.846,power:.75,side:0,top:0})")
        p.click('#snkShoot')
        p.wait_for_function("()=>{moonpoolSnooker.skip();return !!document.querySelector('#snkCard:not([hidden]) .snkMedal')}", polling=250)
        card = p.text_content('#snkCard')
        assert 'Gold' in card and 'Wool' in card, card
        shot(p, 'TrickGold')
        saved = json.loads(p.evaluate("()=>localStorage['fleecefall.save']||'{}'"))
        assert saved.get('medals', {}).get('trick-shots/plant'), saved

        # Practice: the colours routine starts with six colours and no reds.
        p.click('#snkMenu')
        p.click('[data-act="practice"]')
        p.click('[data-routine="colours"]')
        wait_mode(p, 'aim')
        balls = p.evaluate("()=>moonpoolSnooker.state.game.frame.balls")
        assert len([x for x in balls[1:] if x]) == 6, balls
        shot(p, 'Practice')

        # Online: a host on a laptop, a friend on a phone and a spectator.
        code = secrets.token_hex(3).upper()
        go(p, 'snooker=' + code)
        p.wait_for_function("()=>document.querySelector('#snkCard')?.textContent.includes('You have a seat')")
        shot(p, 'Lobby')
        friend = page(b, 390, 844)
        go(friend, 'snooker=' + code)
        wait_mode(p, 'aim')
        wait_mode(friend, 'wait', 'aim')
        watcher = page(b)
        go(watcher, 'snooker=' + code)
        watcher.wait_for_selector('.snk')
        watcher.wait_for_timeout(2500)
        shot(friend, 'OnlineFriend')
        p.click('#snkShoot')
        watcher.wait_for_timeout(900)
        shot(watcher, 'OnlineSpectator')
        for q in (p, friend, watcher):
            q.wait_for_function("()=>{moonpoolSnooker.skip();return moonpoolSnooker.state.game.frame.strokes>=1}", polling=250, timeout=60000)
        p.wait_for_timeout(4000)
        assert frame(p) == frame(friend) == frame(watcher), 'the three tables agree after the break'
        shot(friend, 'OnlineAfterBreak')
        print("PASS Moonpool Snooker")
        b.close()
finally:
    server.terminate()
