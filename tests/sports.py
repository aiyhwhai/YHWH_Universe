"""Sport district: snowboard and surf practice with the timing coach, rail
balance and move list, and the tennis serve and volley drills."""
import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8021/'
out = Path(os.environ.get("SHOTS", "/tmp/sports")); out.mkdir(exist_ok=True, parents=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv('CHROME'), args=['--enable-unsafe-swiftshader'])
    p = b.new_page(viewport=dict(width=1280, height=780), has_touch=True, ignore_https_errors=True)
    errors = []
    p.on('pageerror', lambda e: (errors.append(str(e)), print('PAGE', e)))
    p.on('console', lambda m: errors.append(m.text[:320]) if m.type == 'warning' and m.text.startswith('RocketSheep ') else None)
    p.on('response', lambda r: errors.append(r.url) if r.url.startswith(base.split('?')[0]) and r.status >= 400 else None)
    p.set_default_timeout(60000)
    p.add_init_script('''if(self===top){localStorage.odysseySolo="1";localStorage.odyssey=JSON.stringify({eco:true,bag:{credits:140,parts:[24,24]},done:["chapter0","chapter1","chapter2"]})}''')
    def click(q): p.locator(q).first.click()
    def panel(n): click('article [data-panel="' + n + '"]')
    def size(w, h): p.set_viewport_size(dict(width=w, height=h))
    def shot(name):
        p.wait_for_timeout(500)
        p.screenshot(path=out / (name + '.png'))
        print(name, errors)
        assert p.evaluate("()=>{const d=document.querySelector('dialog');return !d.open||d.scrollWidth<=d.clientWidth+1}"), name
        assert not errors, errors
        assert not p.locator("body.fallback").count(), name
    try:
        p.goto(base, wait_until="domcontentloaded")
        p.wait_for_selector('#signIn svg')
        click('#play')
        p.wait_for_selector('#guide')
        click('#trials')
        for mode in ['snow', 'surf']:
            panel('event-' + mode)
            panel('practice-' + mode)
            p.wait_for_selector('article .trickBook')
            assert 'landed' in p.text_content('article .trickBook summary')
            shot(mode + 'PracticeMenu')
            panel('practice-' + mode + '-0')
            p.wait_for_function("m=>document.querySelector('#game').dataset.mode===m&&document.querySelector('.rideCoach')", arg=mode)
            assert p.text_content('.rideScore small') == 'Practice'
            p.wait_for_timeout(2200)
            # Ride for a while: steer, jump, grab and spin.
            for i in range(6):
                p.keyboard.down('d' if i % 2 else 'a'); p.wait_for_timeout(260); p.keyboard.up('d' if i % 2 else 'a')
                p.keyboard.press('Space'); p.keyboard.down('x'); p.keyboard.press('z')
                p.wait_for_timeout(420); p.keyboard.up('x'); p.wait_for_timeout(300)
            shot(mode + 'Practice')
            # Hearts are never lost in practice.
            assert p.text_content('#eventHUD .raceBar strong') == '♥ 3'
            size(390, 844); shot(mode + 'PracticePhone'); size(844, 390); shot(mode + 'PracticeLandscape'); size(1280, 780)
            click('#exitRun')
            p.wait_for_selector('[data-page=eventpause]')
            assert 'Practice' in p.text_content('dialog h2, dialog header, dialog')
            panel('trials')
        # Tennis drills.
        panel('serve')
        panel('training-serve')
        p.wait_for_function("document.querySelector('#game').dataset.mode==='tennis'")
        p.wait_for_function("document.querySelector('#courtCall').textContent==='Serve'")
        p.keyboard.press('Space')
        p.wait_for_timeout(330)
        p.keyboard.press('Space')
        p.wait_for_function("document.querySelector('#courtCall').textContent.includes('km/h')")
        print('Serve call:', p.text_content('#courtCall'))
        shot('ServeDrill')
        click('#exitRun')
        p.wait_for_selector('dialog[open]')
        click('dialog[open] [data-panel="trials"]') if p.locator('dialog[open] [data-panel="trials"]').count() else None
        p.goto(base, wait_until="domcontentloaded")
        p.wait_for_selector('#signIn svg')
        click('#play'); p.wait_for_selector('#guide'); click('#trials')
        panel('academy')
        assert p.locator('article [data-panel="training-volley"]').count()
        shot('Academy')
        panel('training-volley')
        p.wait_for_function("document.querySelector('#game').dataset.mode==='tennis'")
        p.wait_for_timeout(2500)
        shot('VolleyDrill')
        print("PASS Sport district")
    except Exception:
        p.screenshot(path=out / 'failure.png')
        print('state', p.evaluate("[document.querySelector('#game').dataset.mode, document.querySelector('#game').hidden, document.querySelector('dialog').open, document.querySelector('dialog').dataset.page]"))
        raise
    finally:
        b.close()
