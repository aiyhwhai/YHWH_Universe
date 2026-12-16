"""Exercise the arcade selection and verify WebGL and compact layouts."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8021/'
out=Path(os.environ.get("SHOTS","/tmp/moonpool"));out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader','--disable-background-timer-throttling'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.getenv('TEST_PROXY') else None)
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
 shot("CandyPlaza")
 paths={"tennis":"serve play-tennis","circuit":"grid play-circuit","surf":"event-surf freestyle-surf style-surf-0","snow":"event-snow freestyle-snow style-snow-0","bloom":"event-bloom start-bloom-0","pulse":"event-pulse start-pulse-0","comet":"capers level-0","wing":"starwing wing-0","mail":"play-mail go-mail","dash":"play-dash go-dash","race":"play-race go-race","hop":"play-hop go-hop"}
 for name in os.getenv("ARCADE"," ".join(paths)).split():
    if p.locator('dialog[open]').count():
        p.locator('article [data-panel=trials]').first.click()
    else:click("#trials")
    for step in paths[name].split():panel(step)
    p.wait_for_selector('#game[data-mode='+name+']',state="attached")
    if name=="circuit":
        p.wait_for_function('parseFloat(document.querySelector("#raceTimer").innerText)>1.1')
    if name=="tennis":
        shot('Court')
        p.keyboard.press('Space')
    if name in ["snow","surf"]:
        p.wait_for_function('parseFloat(document.querySelector(".raceBar i").innerText)>5')
        p.keyboard.down('s')
        p.keyboard.press('Space')
        p.keyboard.press('z')
        p.keyboard.up('s')
    shot(name)
    if name in ["tennis","circuit","surf","snow"]:
        size(390,844);shot(name+"Mobile");size(1280,780)
    if not p.locator("dialog[open]").count(): click("#exitRun")
    p.wait_for_selector("dialog[open]")
    print(p.locator('article').inner_text()[:100].replace('\n',' '))
 b.close()
