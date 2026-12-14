"""Public or local end-to-end adventure test with a fresh, isolated save."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8021/'
out=Path(os.environ.get("SHOTS","/tmp/wild"));out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.getenv('TEST_PROXY') else None)
 p=b.new_page(viewport=dict(width=1060,height=700),has_touch=True,ignore_https_errors=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('console',lambda m:print(m.type,m.text[:260]) if m.type=='error' or 'startup' in m.text else None)
 p.on('response',lambda r:errors.append(str(r.status)+r.url) if r.status>=400 else None)
 p.set_default_timeout(60000)
 p.add_init_script('localStorage.odysseySolo="1"')
 def click(sel):p.locator(sel).first.click()
 def shot(name):
    p.wait_for_timeout(340)
    p.screenshot(path=out/(name+'.png'))
 def panel(which):click('article [data-panel="'+which+'"]')
 def act(which):click('[data-act="'+which+'"]:enabled')
 def saved():return p.evaluate('JSON.parse(localStorage.odyssey)')
 try:
    p.goto(base,wait_until="domcontentloaded")
    click('#play')
    p.wait_for_selector('#guide')
    shot('Kingdom')
    click('#guide')
    shot('FieldGuide')
    panel('warp-0')
    p.wait_for_function("document.querySelector('#action').innerText.includes('Bonbon')")
    shot('Encounter')
    click('#action')
    p.wait_for_selector('[data-act=tap]')
    shot('Duel')
    assert p.locator('[data-act=catch]').is_disabled()
    print('Entered encounter')
    act('power')
    p.wait_for_selector('[data-act=tap]:enabled')
    p.set_viewport_size(dict(width=390,height=844))
    shot('DuelMobile')
    for _ in range(10):
        if p.locator('[data-act=catch]').is_enabled() and '100%' in p.locator('[data-act=catch]').inner_text():break
        act('tap')
        p.wait_for_selector('[data-act=tap]:enabled')
    shot('Ready')
    assert '100%' in p.locator('[data-act=catch]').inner_text()
    act('catch')
    p.wait_for_selector('[data-act=play]')
    shot('Caught')
    act('play')
    assert saved()['pilot']=='bonbon' and saved()['bag']['balls']==4
    print('Caught and selected')
    p.reload(wait_until='domcontentloaded')
    p.wait_for_function("document.querySelector('#pilotName').textContent==='Bonbon'")
    shot('Unlocked')
    click('#play')
    click('#guide')
    shot('GuideMobile')
    panel('field-5');panel('warp-5')
    p.wait_for_function("document.querySelector('#action').innerText.includes('Emberhorn')")
    shot('Cinder')
    click('#action')
    p.wait_for_selector('[data-act=leave]')
    shot('Ember')
    act('leave')
    assert saved()['pilot']=='bonbon'
    click('#map');panel('shrine');panel('carry')
    panel('hold-1-1')
    assert saved()['bag']['pilots'][8]['carry'][1]==1
    print('Travel, return and gear passed')
    shot('Gear')
    assert not errors,errors
 except Exception:
    print('ERRORS',errors,p.locator('article').text_content()[:100])
    shot("Error")
    raise
 finally:b.close()
