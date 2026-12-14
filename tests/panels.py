"""Responsive panel navigation and settings in a fresh browser save."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8021/'
out=Path(os.environ.get("SHOTS","/tmp/panels"));out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.getenv('TEST_PROXY') else None)
 p=b.new_page(viewport=dict(width=1180,height=780),has_touch=True,ignore_https_errors=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.set_default_timeout(60000)
 p.add_init_script('localStorage.odysseySolo="1"')
 def click(sel):p.locator(sel).first.click()
 def shot(name):
    p.wait_for_timeout(300)
    p.screenshot(path=out/(name+'.png'))
 def panel(which):click('article [data-panel="'+which+'"]')
 def check():
    assert p.evaluate("()=>{const d=document.querySelector('dialog');return d.scrollWidth<=d.clientWidth+1&&d.open}"),p.locator('article').inner_text()[:70]
 try:
    p.goto(base,wait_until="domcontentloaded")
    p.wait_for_selector('#audio svg')
    click('[data-panel=menu]');shot('Menu');check()
    panel('settings');shot('Settings');check()
    panel('fast');panel('motion')
    p.locator('[data-range=sensitivity]').press('End')
    assert p.evaluate("JSON.parse(localStorage.odyssey).options.sensitivity===180")
    click('#panelBack')
    for key in ['map','guide','profile','carry','flock','missions','trials','help','shrine']:
        panel(key);shot(key);check();click('#panelBack')
    click('#close')
    p.reload(wait_until='domcontentloaded');p.wait_for_selector('#audio svg')
    click('[data-panel=menu]');panel('settings')
    assert p.locator('[data-panel=fast]').get_attribute('aria-checked')=='true'
    assert p.locator('[data-range=sensitivity]').input_value()=='180'
    for w,h in [(390,844),(320,568),(844,390),(768,1024)]:
        p.set_viewport_size(dict(width=w,height=h));check()
        shot('Settings'+str(w));click('#panelBack');check()
        shot('Menu'+str(w))
        for key in ['flock','guide','trials','map','missions','profile','carry','help','shrine','cinema']:
            panel(key);check()
            if w==390:shot(key+str(w))
            if key=='carry':
                panel('forge');check()
                if w==390:shot("Forge390")
                click('#panelBack')
            click('#panelBack')
        panel('settings')
        print('Navigation and width OK',w)
    assert not errors,errors
 except Exception:
    print(errors,p.locator('article').inner_text()[:120])
    shot("Error")
    raise
 finally:b.close()
