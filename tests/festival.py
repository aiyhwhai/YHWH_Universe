"""Production smoke test. Use isolated progress and no real motion data."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8021/'
out=Path(os.environ.get("SHOTS","/tmp/festival"));out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.getenv('TEST_PROXY') else None)
 p=b.new_page(viewport=dict(width=1280,height=780),has_touch=True,ignore_https_errors=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 def report(msg):
    if msg.type=='error':print(msg.text[:240])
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
    p.wait_for_selector('#signIn svg')
    if 'festival=' not in base:
        click('#play')
        p.wait_for_selector('#guide')
        click('#trials')
    else:p.wait_for_selector('[data-page=trials]')
    shot("Hub")
    size(390,844);shot("Phone")
    size(320,568);shot("Small")
    size(1280,780)
    for mode,port in [('snow',12),('surf',15),('bloom',11),('pulse',13)]:
       panel('event-'+mode)
       shot(mode+'Start')
       panel('start-'+mode+'-0')
       p.wait_for_selector('#game[data-mode="'+mode+'"] #eventHUD')
       p.wait_for_timeout(2500)
       if mode=='snow':
          p.keyboard.down('d');p.wait_for_timeout(380);p.keyboard.up('d')
       shot(mode)
       # A paused 3D camera can go blank without a JS error. Require an
       # opaque, rendered centre of the WebGL canvas before leaving each game.
       assert p.evaluate("""()=>new Promise(resolve=>{
         let i=0;const gl=document.querySelector('#view').getContext('webgl2');
         const sample=()=>{const px=new Uint8Array(4);gl.readPixels(gl.drawingBufferWidth>>1,gl.drawingBufferHeight>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
         if(px[3]>160)return resolve(true);if(++i===18)return resolve(false);requestAnimationFrame(sample)};requestAnimationFrame(sample)})"""),mode
       click('#exitRun')
       p.wait_for_selector('[data-page=eventpause]')
       panel('resume')
       size(390,844)
       shot(mode+'Phone')
       click('#exitRun')
       panel('land-'+str(port))
       size(1280,780)
       p.wait_for_selector('#game[data-mode=walk] #trials')
       shot('island'+mode)
       if mode=='snow':
          click('#labels button:has-text("Meet Sleet")')
          shot('Guide')
          assert p.evaluate('JSON.parse(localStorage.odyssey).done.includes("host1")')
          click('#close')
       click('#trials')
    panel('capers');panel('level-3')
    shot('Mirror')
    click('#exitRun')
    click('article [data-panel=leave-game]')
    shot('islandmirror')
    click('#trials')
    panel('craft')
    panel('kit-craft-7')
    panel('upgrade-craft-7')
    assert p.evaluate('JSON.parse(localStorage.odyssey).bag.ranks[7]===2')
    panel('profile'); shot("Craft")
    panel('activity');shot("Steps")
    size(390,844);shot('StepsPhone')
    p.evaluate("""()=>{Object.defineProperty(window,'DeviceMotionEvent',{value:{requestPermission:async()=>'denied'},configurable:true})}""")
    click('[data-walk]')
    assert 'declined' in p.locator('.stepMessage').inner_text()
    assert p.evaluate("localStorage.getItem('rsStride:god')===null")
    p.evaluate("()=>{window.DeviceMotionEvent.requestPermission=async()=>'granted'}")
    click('[data-walk]')
    p.evaluate("""async()=>{for(const z of [9.8,13,9,13,9,13,9,13]){const e=new Event('devicemotion');e.accelerationIncludingGravity={x:0,y:0,z};window.dispatchEvent(e);if(z===13)await new Promise(r=>setTimeout(r,360));}}""")
    assert p.locator('[data-total]').inner_text()=='4'
    click('[data-walk]')
    assert p.evaluate("localStorage.getItem('rsStride:god')==='4' && !localStorage.odyssey.includes('rsStride')")
    click('[data-walk]')
    panel('profile')
    panel('activity')
    assert p.locator('[data-total]').inner_text()=='4'
    click('[data-erase]')
    assert p.locator('[data-erase]').inner_text()=='Confirm reset'
    click('[data-erase]')
    assert p.locator('[data-total]').inner_text()=='0'
    assert p.evaluate("localStorage.getItem('rsStride:god')===null")
    panel('profile')
    size(1280,780)
    click('#close')
    click('#map')
    panel('atlas')
    shot('Chart')
    for i in range(16):
        click('[data-pin="'+str(i)+'"]')
        assert p.locator('.portCard:visible').count()==1
        assert p.locator('.routeBanner').inner_text().strip()
    shot('SurfRoute')
    panel('event-surf');panel('start-surf-0')
    p.wait_for_selector('#game[data-mode=surf] #eventHUD')
    assert not errors
    print('PASS four games and five islands, coach gift, pause, controls, upgrades, chart, motion consent, stop and erase')
 except Exception:
    print(errors,p.locator("article").inner_text()[:230] if p.locator("article").is_visible() else p.url)
    p.screenshot(path=out/'Error.png')
    raise
 finally:b.close()
