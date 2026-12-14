"""Travel through the Lyra campaign using the displayed controls."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8021/'
out=Path(os.environ.get("SHOTS","/tmp/lyra"));out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.getenv('TEST_PROXY') else None)
 p=b.new_page(viewport=dict(width=940,height=680),has_touch=True,ignore_https_errors=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('console',lambda m:print(m.type,m.text[:260]) if m.type=='error' or 'startup' in m.text else None)
 p.set_default_timeout(60000)
 p.add_init_script('localStorage.odysseySolo="1"')
 def click(sel):p.locator(sel).first.click()
 def shot(name):
    p.wait_for_timeout(450)
    p.screenshot(path=out/(name+'.png'))
 def panel(which):click('article [data-panel="'+which+'"]')
 def tile(n):click('[data-tile="'+str(n)+'"]')
 def check(js):p.wait_for_function(js)
 def room(n):p.wait_for_selector('#expedition[data-room="'+str(n)+'"]')
 def keys(n):check('!!localStorage.odyssey&&JSON.parse(localStorage.odyssey).bag.temple.keys.includes('+str(n)+')')
 try:
    p.goto(base,wait_until="domcontentloaded")
    click('#play');click('#map');panel('shrine');panel('warp-12')
    check("document.querySelector('#action').innerText.includes('Lyra')")
    shot('Lyra')
    click('#action');room(0);shot('Court')
    tile(0);room(1);shot('Tide')
    tile(5)
    check("document.querySelector('[data-tile=\"5\"]').classList.contains('lit')")
    tile(6)
    keys(1)
    print("Tide solved")
    tile(4);room(0)
    p.set_viewport_size(dict(width=390,height=844))
    shot('HubMobile')
    tile(1);room(2);shot('Bells')
    for n in [9,7,8]:
      tile(n)
      if n!=8:check('document.querySelector(\'[data-tile="'+str(n)+'"]\').classList.contains("lit")')
    keys(2);print("Chimes solved")
    tile(4);room(0);tile(2);room(3)
    p.keyboard.down('Space');shot('Orchard')
    keys(3)
    p.keyboard.up('Space')
    print("Orchard cleared")
    tile(4);room(0);p.set_viewport_size(dict(width=980,height=660))
    tile(3);room(4);p.keyboard.down('Space');shot('Guardian')
    p.wait_for_selector('[data-tile="5"]');shot("Break")
    tile(5);tile(6)
    p.keyboard.press('e')
    p.wait_for_selector('.templeEnd')
    p.keyboard.up('Space')
    shot('Result')
    print(p.locator('.templeEnd').inner_text())
    assert p.evaluate('JSON.parse(localStorage.odyssey).bag.temple.won')
    click('[data-cmd=gear]');panel('hold-0-2')
    assert p.evaluate('JSON.parse(localStorage.odyssey).bag.pilots[0].carry[0]===2')
    assert not errors,errors
    print('Reward equipped')
 except Exception:
    print('ERRORS',errors,p.locator('#expedition').text_content()[:240])
    shot("Error")
    raise
 finally:b.close()
