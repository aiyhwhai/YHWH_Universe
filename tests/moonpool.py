"""Open the Moonpool Club hub, play an 8-ball break and visit the new Blender venues. Set MATCH=1 on Pages for a shared match."""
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

 import secrets
 code=secrets.token_hex(3).upper()
 def go(q):
    p.goto(base+('&' if '?' in base else '?')+q,wait_until="domcontentloaded")
 def board(mode):
    p.wait_for_function("s=>document.querySelector('#tableCode')?.textContent.includes(s)",arg=mode)
 def peer(op,secret,extra={}):
    return p.evaluate("""async ([room,op,secret,extra])=>{let r=await fetch('https://rocketsheep-live-flock.safepesto5.chatgpt.site/v1/pool',{method:'POST',body:JSON.stringify({room,op,secret,...extra})});if(!r.ok)throw Error(r.status);return await r.json()}""",[code,op,secret,extra])
 try:
    # Without a table code the club opens on its hub: snooker and 8-ball.
    go("pool")
    p.wait_for_selector('dialog[open] [data-panel="snooker-computer"]')
    assert p.locator('dialog[open] [data-panel="moonpool"]').count()
    assert not p.locator('a[href*="miniclip"]').count()
    shot("Hub")
    p.keyboard.press("Escape")
    p.wait_for_function("!document.querySelector('dialog').open")
    p.wait_for_function("performance.getEntriesByType('resource').some(r=>r.name.includes('pool.glb'))")
    p.wait_for_function("document.querySelector('#action').textContent.includes('8-ball')&&!document.querySelector('#action').hidden")
    p.wait_for_timeout(2000)
    shot("Club")
    size(390,844)
    shot("ClubMobile")
    # A table code is an invitation straight to that 8-ball table.
    go("pool="+code)
    p.wait_for_selector("#soloPool")
    click('#soloPool')
    board("Practice")
    shot("SoloMobile")
    click('#hitCue')
    p.wait_for_function("document.querySelector('#rackNum').textContent==='In play'")
    size(844,390)
    shot("Landscape")
    size(1280,780)
    shot("Solo")
    click('#soloPool')
    if os.getenv("MATCH"):
        board("Watching")
        a,bystander=secrets.token_hex(32),secrets.token_hex(32)
        click('#joinSeat')
        board("Playing")
        assert peer("join",a)["seat"]==1
        p.wait_for_function("!document.querySelector('#hitCue').disabled")
        shot("Match")
        size(390,844)
        shot("MatchMobile")
        click('#hitCue')
        p.wait_for_function("document.querySelector('#rackNum').textContent==='In play'")
        watch=peer('read',bystander)
        assert watch['seat']==-1 and watch['state']['n']==1 and watch['state']==peer('read',a)['state']
        print('Synchronized state',watch['rev'],watch['state']['note'])
        size(1280,780)
        p.wait_for_function("document.querySelector('#rackNum').textContent==='Shot 2'")
        if watch['state']['turn']==1:
            state=watch['state']
            assert peer('strike',a,dict(rev=watch['rev'],shot=dict(angle=.7,power=.66,cue=state['balls'][0])))['state']['n']==2
            p.wait_for_function("document.querySelector('#rackNum').textContent==='Shot 3'")
            print('Second player shot replicated')
        click('#leaveSeat')
        board("Watching")
        peer('leave',a)
    go("cloudspire&keeper")
    p.wait_for_selector(".gate")
    assert not p.locator('#request').count()
    shot("Locked")
    size(390,844)
    shot("LockedMobile")

    if os.getenv("ISLANDS"):
        size(1280,780)
        click(".backCloud")
        for idx,name in [(16,"Moonpool"),(1,"Courier"),(2,"Quartz"),(3,"Orchard"),(0,"Astrolabe")]:
            click('#map')
            panel("atlas")
            p.locator('[data-pin="'+str(idx)+'"]').click()
            panel("land-"+str(idx))
            p.wait_for_function("document.querySelector('#mission').innerText.includes('"+["Luna","Jupiter","Prism","Comet"][idx]+"')" if idx!=16 else "document.querySelector('#mission').innerText.includes('Moonpool')")
            p.wait_for_timeout(1450)
            shot(name)
        p.wait_for_function("performance.getEntriesByType('resource').some(r=>r.name.includes('outer.glb'))")
    print("PASS Moonpool and wallet boundary")
 finally:b.close()
