"""Exercise freestyle and genuine on-screen keyboard controls in Chromium."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8021/'
out=Path(os.environ.get("SHOTS","/tmp/ride"));out.mkdir(exist_ok=True,parents=True)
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
    p.goto(base,wait_until="domcontentloaded")
    if 'festival=' not in base:
        click('#play')
        click('#trials')
    for mode in ['snow','surf']:
        size(1280,780)
        panel('event-'+mode)
        panel('freestyle-'+mode)
        shot(mode+'Free')
        panel('style-'+mode+'-0')
        p.wait_for_selector('#game[data-freestyle=yes] .rideScore')
        p.wait_for_function("parseFloat(document.querySelector('.raceBar i').innerText)>5")
        shot(mode)
        p.keyboard.press('Escape')
        p.wait_for_selector('[data-page=eventpause]')
        panel('style-'+mode+'-0')
        assert p.locator('#game').get_attribute('data-freestyle')=='yes'
        size(390,844)
        p.wait_for_function("parseFloat(document.querySelector('.raceBar i').innerText)>10")
        p.locator('#jump').tap()
        p.locator('#spinTrick').tap()
        shot(mode+'Mobile')
        size(844,390)
        shot(mode+'Wide')
        size(950,620)
        # Repeated keyboard jumps and spins, without touching simulation state.
        p.evaluate("""() => {
          const ui=document.querySelector('.rideScore')
          function tap(key){
            for(const type of ['keydown','keyup'])
              window.dispatchEvent(new KeyboardEvent(type,{bubbles:true,key}))
          }
          function tick(){
            if(!ui.isConnected)return
            tap(' ');tap('z')
            window.setTimeout(tick,230)
          }
          tick()
        }""")
        p.wait_for_selector('.festivalRecap',timeout=170000)
        shot(mode+'Finish')
        print(p.locator('.festivalRecap').inner_text())
        record=p.evaluate("mode=>JSON.parse(localStorage.odyssey).best['style'+mode+'0']",mode)
        assert record and record>0
        assert p.evaluate("mode=>!JSON.parse(localStorage.odyssey).done.includes(mode+'0')",mode)
        panel('trials')
    assert not errors,errors
    print('PASS both freestyle formats, restart, tricks, separate records')
 except Exception:
    print(errors,p.locator("body").inner_text()[:350])
    p.screenshot(path=out/'Error.png')
    raise
 finally:b.close()
