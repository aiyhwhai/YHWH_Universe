"""Check the exploration dock, orbit lens and actual download in Chromium."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8021/'
out=Path(os.environ.get("SHOTS","/tmp/studio"));out.mkdir(exist_ok=True,parents=True)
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
    click('#play')
    p.wait_for_selector('#openStudio')
    shot("Plaza")
    click('#openStudio')
    assert not p.locator('#openStudio').is_visible()
    click('#gridStudio')
    p.mouse.move(580,375)
    p.mouse.down()
    p.mouse.move(536,351,steps=6)
    p.mouse.up()
    p.locator('#photoZoom').focus()
    for _ in range(13):p.keyboard.press("ArrowRight")
    shot("Lens")
    with p.expect_download() as download:
        click('#saveStudio')
    photo=download.value
    assert photo.suggested_filename.startswith('RocketSheep-')
    photo.save_as(out/'Postcard.png')
    import struct
    raw=(out/'Postcard.png').read_bytes()
    w,h=struct.unpack('>II',raw[16:24])
    assert len(raw)>60000 and w>=1280 and h>=780
    print('Saved postcard',w,h,len(raw))
    click('#poseStudio')
    click('#resetStudio')
    p.keyboard.press('Escape')
    p.wait_for_selector("#openStudio")
    size(320,568)
    p.keyboard.press("p")
    p.wait_for_selector("#leaveStudio")
    assert p.locator('.lensTools').evaluate('e=>e.getBoundingClientRect().right<=innerWidth')
    shot("Pocket")
    click('#leaveStudio')
    size(390,844)
    p.locator('#launch').tap()
    p.wait_for_selector('#game[data-mode=fly] #launch')
    p.wait_for_timeout(1200)
    p.locator("#openStudio").tap()
    shot("Flight")
    p.keyboard.press('p')
    p.wait_for_selector('#game[data-mode=fly] #launch')
    shot("Flying")
    assert not errors,errors
    print('PASS studio zoom, grid, download, tiny display, flight resume')
 except Exception:
    print(errors,p.locator("body").inner_text()[:350])
    p.screenshot(path=out/'Error.png')
    raise
 finally:b.close()
