"""Go south along the plaza, step diagonally into space and check the automatic rescue."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8021/'
out=Path(os.environ.get("SHOTS","/tmp/moonpool"));out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.getenv('TEST_PROXY') else None)
 p=b.new_page(viewport=dict(width=1280,height=780),has_touch=True,ignore_https_errors=True)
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

 p.goto(base,wait_until="domcontentloaded")
 click("#play")
 p.wait_for_selector("#trials")
 p.evaluate("""()=>{window.dropLog=[];const m=document.querySelector('#mission');new MutationObserver(()=>dropLog.push(m.textContent)).observe(m,{childList:true})}""")
 p.keyboard.down('s');p.keyboard.down('d')
 p.wait_for_function('dropLog.includes("Free fall")')
 p.screenshot(path=out/'Flip.png')
 p.wait_for_function('dropLog.includes("Rocket recovery")')
 p.keyboard.up('s');p.keyboard.up("d")
 p.wait_for_function('document.querySelector("#game").dataset.mode==="fly"')
 p.wait_for_function('document.querySelector("#mission").textContent.includes("Flying")')
 shot('Recovered')
 print("PASS fall, ignition, controlled flight")
 b.close()
