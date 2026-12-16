"""Exercise the actual Blender packs and recovery from damaged model responses."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8021/'
out=Path(os.environ.get("SHOTS","/tmp/atelier"));out.mkdir(exist_ok=True,parents=True)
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
    loaded=set()
    warnings=[]
    p.on('response',lambda r:loaded.add(r.url.split('/')[-1].split('?')[0]) if '.glb' in r.url and r.status==200 else None)
    p.on('console',lambda msg:warnings.append(msg.text) if "Using lightweight geometry" in msg.text else None)
    p.goto(base,wait_until="domcontentloaded")
    p.wait_for_function("document.querySelector('#openStudio svg')!==null")
    core={"motors.glb","flock.glb","flight.glb","gates.glb","land.glb","lounge.glb","palace.glb","stardust.glb","centrecourt.glb","bourse.glb"}
    p.wait_for_function("names=>names.every(n=>performance.getEntriesByType('resource').some(r=>r.name.includes('/assets/'+n+'?')))",arg=list(core))
    assert core.issubset(loaded) and not warnings,(loaded,warnings)
    shot('Launch')
    size(390,844)
    shot('Phone')
    size(1280,780)
    click('#play')
    p.wait_for_selector('#openStudio')
    shot('Kingdom')
    size(390,844)
    shot('KingdomPhone')
    size(1120,735)
    for i,name in enumerate(['Cinema','Laboratory','Clubhouse'],1):
       click('#map')
       click('[data-go="'+str(i)+'"]')
       p.wait_for_selector('#openStudio')
       p.wait_for_function("name=>document.querySelector('#mission').innerText.includes(name)",arg=name)
       shot(name)
    if base.startswith(('http://localhost','http://127.0.0.1')):
       p.route("**/*.glb*",lambda route:route.fulfill(status=200,body="Bad model"))
       p.reload(wait_until='domcontentloaded')
       click('#play')
       p.wait_for_selector('#openStudio')
       assert all(any(name in w for w in warnings) for name in core),warnings
       shot('Fallback')
    print("PASS ten core Blender packs, hero, plaza and interiors")
 finally:
    b.close()
