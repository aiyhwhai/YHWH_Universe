"""Opt-in YouTube delivery and gameplay viewport. No simulated playback."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8021/'
out=Path(os.environ.get("SHOTS","/tmp/radio"));out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.getenv('TEST_PROXY') else None)
 p=b.new_page(viewport=dict(width=1360,height=800),has_touch=True,ignore_https_errors=True)
 errors=[];yt=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('request',lambda r:yt.append(r.url) if 'youtube.com/embed/' in r.url else None)
 p.set_default_timeout(75000)
 p.add_init_script('localStorage.odysseySolo="1"')
 def click(sel):p.locator(sel).first.click()
 def shot(name):
    p.wait_for_timeout(450)
    p.screenshot(path=out/(name+'.png'))
 def panel(which):click('article [data-panel="'+which+'"]')
 try:
    p.goto(base,wait_until="domcontentloaded")
    click('#play');p.wait_for_selector('#guide')
    click('[data-panel=menu]');panel('settings')
    assert not yt
    panel('music');p.wait_for_selector('#radio iframe')
    assert 'list=RDkj2qdrFnrYg' in yt[0]
    for w,h in [(1360,800),(390,844),(844,390),(320,568)]:
        p.set_viewport_size(dict(width=w,height=h));p.wait_for_timeout(800)
        shot('Player'+str(w))
        rect=p.evaluate("""()=>['#view','#radio iframe'].map(q=>document.querySelector(q).getBoundingClientRect().toJSON())""")
        a,c=rect
        print(w,h,a['width'],a['height'],c['width'],c['height'])
        assert c['height']>=200 and c['width']>=200 and (a['right']<=c['left']+1 or a['bottom']<=c['top']+1)
    for f in p.frames[1:]:
        try:
            if f.evaluate("!!document.querySelector('video')"):
                if f.evaluate("document.querySelector('video').paused"):
                    play=f.locator('button.ytp-play-button:visible').first
                    if play.count():play.click(timeout=4000)
                try:f.wait_for_function("document.querySelector('video')?.currentTime>0",timeout=17000)
                except Exception:print('Playback could not be verified')
                print('YouTube',f.locator('body').inner_text(timeout=3000)[:180],f.evaluate("document.querySelector('video')?.currentTime"))
                shot('PlayerStatus')
        except Exception:print('Player unavailable')
    click('#radio button');assert not p.locator('#radio iframe').count()
    print('Player removed and game restored',errors)
    assert not errors,errors
 except Exception:
    print(errors,p.locator('article').inner_text()[:100]);shot('Error');raise
 finally:b.close()
