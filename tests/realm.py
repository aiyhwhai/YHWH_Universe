"""Use a shared realm link, then test an optional on-device model with a stub."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8021/'
out=Path(os.environ.get("SHOTS","/tmp/cloudspire"));out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.getenv('TEST_PROXY') else None)
 p=b.new_page(viewport=dict(width=1100,height=754),has_touch=True,ignore_https_errors=True)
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
 from guardian_fixture import eligible_session,settle
 calls=eligible_session(p)
 def talk():
    p.wait_for_function("document.querySelector('#action').textContent.includes('Aureus')&&!document.querySelector('#action').hidden")
    click('#action')
    p.wait_for_selector('#request')
 def wish(s):
    p.locator('#request').fill(s)
    click('#wishGo');settle(p)
 try:
    # A verified holder receives an allowlisted snapshot, never the sender's chat or save.
    url=base.split('?')[0]+'?cloudspire#wish=sunset.fireflies.flowers.palace.rainbow'
    p.goto(url,wait_until='domcontentloaded')
    p.wait_for_selector('#confirmWish')
    assert p.locator('#realm').text_content()=="Original world"
    assert p.locator('.offer span').inner_text().lower().startswith('sunset')
    click('#confirmWish');settle(p)
    p.wait_for_function("performance.getEntriesByType('resource').some(r=>r.name.includes('cloudspire.glb'))")
    shot("Sunset")
    p.reload(wait_until='domcontentloaded')
    talk()
    assert "sunset" in p.locator("#realm").text_content()
    wish("Build a roller coaster")
    assert "Continue in ChatGPT" in p.locator("#reply").text_content()
    click("summary")
    click("#copyWish");settle(p)
    p.wait_for_function("document.querySelector('#reply').textContent.includes('Cop')")
    click("summary")
    wish("Where is Mahdiya?")
    p.wait_for_selector("#confirmWish")
    assert "VivaPath" in p.locator('.offer span').inner_text()
    click('#confirmWish');settle(p)
    p.wait_for_function("document.querySelector('#mission').textContent.includes('VivaPath')")
    shot("Visit")
    if 'localhost' in base:
        p.add_init_script('''Object.defineProperty(window,"LanguageModel",{value:{availability:async()=>"available",create:async()=>({prompt:async()=>JSON.stringify({weather:"petals",sky:"midnight"}),destroy(){}})}})''')
        p.goto(base+'?cloudspire',wait_until='domcontentloaded')
        talk()
        p.locator('#aiMode input').check()
        wish("Make it romantic")
        p.wait_for_selector('#confirmWish')
        assert 'petals' not in p.locator('#realm').text_content()
        click('#confirmWish');settle(p)
        assert 'petals' in p.locator('#realm').text_content()
        shot('LocalModelStub')
    print("PASS realm preview, refresh, copy, navigation")
 except Exception:
    print(errors,p.locator("body").inner_text()[:460])
    p.screenshot(path=out/'Error.png')
    raise
 finally:b.close()
