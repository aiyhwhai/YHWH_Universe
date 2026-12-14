"""Start at saved chapter gates and play through each later guardian."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8021/'
out = Path(os.environ.get("SHOTS","/tmp/guardians"))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.getenv('TEST_PROXY') else None)
    p=browser.new_page(viewport=dict(width=1060,height=740),has_touch=True,ignore_https_errors=True)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.set_default_timeout(65000)
    p.add_init_script("""localStorage.odysseySolo="1";
    if(!localStorage.odyssey)localStorage.odyssey=JSON.stringify({
        eco:true,bag:{blades:[3,0,0],pilots:[{xp:300,carry:[3,0]}],
        temple:{won:true,selected:1,stages:[{},{keys:[1,2,3]}]}}})""")
    def tile(n):
        p.locator('[data-tile="'+str(n)+'"]').click()
    def shot(name):
        p.screenshot(path=out/(name+'.png'))
    def saved():
        return p.evaluate("JSON.parse(localStorage.odyssey).bag")
    try:
        p.goto(base,wait_until="domcontentloaded")
        for i,name in enumerate(["Cinder","Rimewing","Weaver"],start=1):
            if i>1:
                p.evaluate("""i=>{
                const save=JSON.parse(localStorage.odyssey)
                const temple=save.bag.temple
                temple.selected=i
                temple.stages[i].keys=[1,2,3]
                save.bag.pilots[0].carry=[i===3?5:3,3]
                localStorage.odyssey=JSON.stringify(save)
                }""",i)
                p.reload(wait_until='domcontentloaded')
            p.locator('#play').click()
            p.locator('#map').click()
            p.locator('[data-panel=shrine]').first.click()
            p.locator('[data-panel=warp-12]').click()
            p.locator('#action').click()
            p.wait_for_selector('[data-chapter="'+str(i)+'"]')
            tile(3)
            p.wait_for_selector('[data-room="4"]')
            p.keyboard.down('Space')
            shot(name)
            p.keyboard.press('q')
            tile(5)
            p.wait_for_selector('[data-tile="6"]')
            shot(name+'Shield')
            tile(6)
            p.keyboard.press('e')
            p.wait_for_selector('.templeEnd')
            p.keyboard.up('Space')
            shot(name+'Victory')
            print(p.locator('.templeEnd').inner_text())
            assert saved()['temple']['stages'][i]['won']
            if i==2:assert saved()['blades'][2]==1
        assert not errors,errors
    except Exception:
        print(errors,p.locator('#expedition').inner_text()[:250])
        shot('Error')
        raise
    finally:
        browser.close()
