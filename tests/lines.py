"""Ride gold rails and catch barrels through the public HUD in Chromium."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8021/'
out=Path(os.environ.get("SHOTS","/tmp/lines"));out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.getenv('TEST_PROXY') else None)
 p=b.new_page(viewport=dict(width=1280,height=780),has_touch=True,ignore_https_errors=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 def report(msg):
    if msg.type=='error' and 'Shader Error' in msg.text:errors.append(msg.text[:320])
    if msg.type=='warning' and msg.text.startswith('RocketSheep '): errors.append(msg.text[:320])
 p.on('console', report)
 p.on('response', lambda r: errors.append(r.url) if r.url.startswith(base.split('?')[0]) and r.status>=400 else None)
 p.set_default_timeout(50000)
 p.add_init_script('''if(self===top){localStorage.odysseySolo="1";localStorage.odyssey=JSON.stringify({eco:true,bag:{credits:140,parts:[24,24]},done:["chapter0","chapter1","chapter2"]})}''')
 def click(q): p.locator(q).first.click()
 def panel(n):click('article [data-panel="'+n+'"]')
 def size(w,h):p.set_viewport_size(dict(width=w,height=h))
 def shot(name):
    p.wait_for_timeout(600)
    p.screenshot(path=out/(name+'.png'))
    print(name,errors)
    assert p.evaluate("()=>{const d=document.querySelector('dialog');return !d.open||d.scrollWidth<=d.clientWidth+1}"),name
    assert not errors,errors
    assert not p.locator("body.fallback").count(),name

 try:
    # Observe the HUD instead of changing the game state.
    def prompt(text):
        p.wait_for_function('t=>document.querySelector(".racePrompt")?.innerText.includes(t)',arg=text,timeout=50000)
    for mode in ('snow','surf'):
        p.goto(base+('&' if '?' in base else '?')+'festival='+mode,wait_until="domcontentloaded")
        p.wait_for_selector('[data-panel="style-'+mode+'-2"]')
        shot(mode+'Levels')
        panel('style-'+mode+'-2')
        p.wait_for_selector('.rideScore')
        p.keyboard.down('x')
        if mode=='snow':
            prompt('Slide')
            p.screenshot(path=out/'Boardslide.png')
            p.keyboard.up('x')
            print("Gold rail reached with Grab")
        else:
            prompt('Tube')
            shot('Barrel')
            assert p.locator('.rideScore b').inner_text()!='0'
            p.keyboard.up('x')
            print("Tube time and style points earned")
        p.keyboard.press('Escape')
        p.wait_for_selector('[data-page=eventpause]')
        assert not errors,errors
    print('PASS stage three landings, rails and tubes')
 except Exception:
    print(errors,p.locator("body").inner_text()[:350])
    p.screenshot(path=out/'Error.png')
    raise
 finally:b.close()
