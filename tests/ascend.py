"""Verify Cloudspire, Aureus and the personal world editor."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8021/'
out=Path(os.environ.get("SHOTS","/tmp/cloudspire"));out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.getenv('TEST_PROXY') else None)
 p=b.new_page(viewport=dict(width=620,height=433),has_touch=True,ignore_https_errors=True)
 errors=[]
 p.on('pageerror',lambda e: (errors.append(str(e)),print('PAGE',e)))
 def report(msg):
    if msg.type=='error' and 'Shader Error' in msg.text:errors.append(msg.text[:320]);print('GL',msg.text[:560])
    if msg.type=='warning' and msg.text.startswith('RocketSheep '): errors.append(msg.text[:320])
 p.on('console', report)
 p.on('response', lambda r: errors.append(r.url) if r.url.startswith(base.split('?')[0]) and r.status>=400 else None)
 p.set_default_timeout(75000)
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

 p.on('console',lambda msg:print(msg.text[:290]) if 'RocketSheep' in msg.text else None)
 def talk():
    p.wait_for_function("document.querySelector('#action').textContent.includes('Aureus')&&!document.querySelector('#action').hidden")
    click('#action')
    p.wait_for_selector('#request')
 def wish(s):
    p.locator('#request').fill(s)
    click('#wishGo')
 try:
    p.goto(base,wait_until="domcontentloaded")
    click('#play')
    click('#map')
    click('[data-panel="cloud-flight"]')
    p.wait_for_function("document.querySelector('#game').dataset.mode==='fly'")
    shot("Ascending")
    p.wait_for_function("document.querySelector('#game').dataset.mode==='walk' && document.querySelector('#mission').innerText.includes('Cloudspire')",timeout=225000)
    shot("Landed")
    p.keyboard.down('w')
    p.wait_for_timeout(1920)
    p.keyboard.up('w')
    p.keyboard.press("Space")
    p.wait_for_timeout(900)
    p.keyboard.press('e')
    p.wait_for_selector('#request')
    shot("Landscape")
    click('#resumeCloud')
    click('#launch')
    p.wait_for_function("document.querySelector('#game').dataset.mode==='fly'")
    p.wait_for_timeout(1750)
    click('#launch')
    p.wait_for_function("document.querySelector('#game').dataset.mode==='walk' && document.querySelector('#mission').innerText.includes('Cloudspire')",timeout=120000)
    assert not errors,errors
    print("PASS guided flight, walk, jump, E, manual relanding")
 except Exception:
    print(errors,p.locator("body").inner_text()[:460])
    p.screenshot(path=out/'Error.png')
    raise
 finally:b.close()
