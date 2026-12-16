"""Exercise the hosted game with a temporary save and real DOM controls."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8021/'
out = Path(os.environ.get("SHOTS","/tmp/starwing"))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    proxy = {'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.getenv('TEST_PROXY') else None
    b = pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'],proxy=proxy)
    p = b.new_page(viewport=dict(width=1280,height=800),has_touch=True,ignore_https_errors=True)
    errors = []
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('response', lambda r: errors.append(r.url) if r.url.startswith(base.split('?')[0]) and r.status>=400 else None)
    p.on('console', lambda m: errors.append(m.text[:270]) if m.text.startswith('RocketSheep ') and m.type=='warning' else None)
    p.add_init_script('if(self===top){localStorage.odysseySolo="1";if(!localStorage.odyssey)localStorage.odyssey=JSON.stringify({eco:true,done:["talk0","talk1","talk2","talk3","snow0","surf0"],bag:{caught:["sleet"]}})}')
    p.set_default_timeout(70000)
    def click(q):
        p.locator(q).first.click()
    def panel(n):
        click('article [data-panel="'+n+'"]')
    def size(w,h):
        p.set_viewport_size(dict(width=w,height=h))
    def shot(name):
        p.wait_for_timeout(650)
        p.screenshot(path=out/(name+'.png'))
        print(name,errors)
        assert not errors,errors
        assert p.evaluate("()=>{const d=document.querySelector('dialog');return !d.open||d.scrollWidth<=d.clientWidth+1}"),name
        assert not p.locator('body.fallback').count()
    def cup():
        click('#trials')
        panel('starwing')
    def pause():
        click('#exitRun')
        p.wait_for_selector('dialog[data-page="solo-pause"]')
    def fly_course():
        # Use the same on-screen guidance as a player. No access to game state.
        p.evaluate("""() => {
          const aim=document.querySelector('.wingAim i');
          const down=new Set();
          function hold(key,on){
            if (down.has(key)===on) return;
            if(on)down.add(key);else down.delete(key);
            window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key,bubbles:true}));
          }
          function tick(){
            if(!aim.isConnected){
              for(const key of down)hold(key,false);
              return;
            }
            const m=new DOMMatrix(getComputedStyle(aim).transform);
            hold('a',m.e < -3.4);hold('d',m.e > 3.4);
            hold('w',m.f < -2.7);hold('s',m.f > 2.7);
            requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
        }""")
        p.wait_for_selector('.wingReport',timeout=200000)
        shot("Results")
        print(p.locator('.wingReport').inner_text())
        assert 'personal best' in p.locator('.wingReport').inner_text()
        assert p.evaluate("JSON.parse(localStorage['rsWing1-0']).time===JSON.parse(localStorage.odyssey).best.wing0")
        panel('wing-0')
        p.wait_for_function("document.querySelector('.wingMeter em')?.textContent.includes('m ')")
        pause()
    try:
        p.goto(base,wait_until="domcontentloaded")
        if 'starwing' not in base:
            click('#play')
            p.wait_for_selector('#guide')
            cup()
        p.wait_for_selector('[data-page="starwing"]')
        shot('Courses')
        size(390,844)
        shot('CoursesMobile')
        size(320,568)
        shot('CoursesTiny')
        panel('ghost')
        assert p.locator('[data-panel="ghost"]').get_attribute('aria-checked')=='false'
        panel('ghost')
        for i,name in enumerate(['Marshmallow','Aurora','Solar']):
            size(1280,800)
            panel('wing-'+str(i))
            p.wait_for_selector('.wingMeter')
            p.wait_for_function("parseFloat(document.querySelector('.wingMeter strong').textContent)>0.3")
            shot(name)
            assert '/'+str(10+3*i)+' gates' in p.locator('.wingMeter b').inner_text()
            size(390,844)
            shot(name+'Mobile')
            assert p.evaluate("""() => {
              const speed=document.querySelector('.wingMeter span i');
              const bar=document.querySelector('.wingBoost i');
              return speed.scrollWidth<=speed.clientWidth+1&&bar.clientWidth>=bar.parentNode.clientWidth-9
            }""")
            if i==1:
                size(844,390)
                shot("Landscape")
                size(320,568)
                shot("Tiny")
                size(390,844)
            p.keyboard.press('Escape')
            p.wait_for_selector('dialog[data-page="solo-pause"]')
            t=p.locator('.wingMeter strong').inner_text()
            p.wait_for_timeout(500)
            assert t==p.locator('.wingMeter strong').inner_text()
            panel('resume')
            p.wait_for_function("t=>document.querySelector('.wingMeter strong').textContent!==t",arg=t)
            pause()
            if i==0:
                shot('Pause')
                panel('retry-game')
                p.wait_for_selector('.wingHint')
                assert p.locator('.wingMeter strong').inner_text()=='0.0s'
                fly_course()
            panel('leave-game')
            p.wait_for_selector('#game[data-mode=walk] #trials')
            assert not p.locator('#wingHUD').is_visible()
            if i<2:cup()
        click('#mission')
        shot("Missions")
        click('[data-group="active"]')
        assert p.locator('.questCard:visible').count()>=1
        click('[data-group="ready"]')
        assert p.locator('.questCard:visible').count()==2
        panel('claim-all')
        assert p.locator('[data-panel="claim-all"]').count()==0
        assert p.evaluate("JSON.parse(localStorage.odyssey).done.includes('quest-board-duo')")
        click('#close')
        click('[data-panel=menu]')
        panel('buddies')
        shot('BuddiesMobile')
        assert p.locator(".pal").count()==8
        click('article [aria-label="Sleet"]')
        size(1280,800)
        shot('Buddies')
        panel('wing-home')
        shot('Duo')
        click('#launch')
        p.wait_for_selector('#airReadout')
        p.wait_for_timeout(1500)
        shot('Formation')
        size(390,844)
        shot('FormationMobile')
        p.reload(wait_until='domcontentloaded')
        if 'starwing' in base:
            p.wait_for_selector('[data-page=starwing]')
            click('#close')
        else:
            click('#play')
        p.wait_for_selector('#guide')
        click('[data-panel=menu]')
        panel('buddies')
        assert p.locator('.pal[aria-pressed=true]').inner_text()=='Sleet'
        panel('pal-none')
        assert p.evaluate('JSON.parse(localStorage.odyssey).buddy===null')
        click('#close')
        click('#trials')
        panel('play-hop')
        panel('go-hop')
        pause()
        panel('leave-game')
        p.wait_for_selector('#game[data-mode=walk] #trials')
        assert not errors,errors
        print("PASS courses, controls, pause and restart, companion selection and reload")
    except Exception:
        print(errors,p.locator("body").inner_text()[:420])
        p.screenshot(path=out/'Error.png')
        raise
    finally:
        b.close()
