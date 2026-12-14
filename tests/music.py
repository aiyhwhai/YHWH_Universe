"""Exercise native radio audio, full-screen gameplay and the external YouTube handoff."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8021/'
out = Path(os.environ.get('SHOTS','/tmp/radioReview'))
out.mkdir(exist_ok=True,parents=True)
mix = 'https://www.youtube.com/watch?v=kj2qdrFnrYg&list=RDkj2qdrFnrYg&start_radio=1'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.getenv('TEST_PROXY') else None)
    p=browser.new_page(viewport=dict(width=1360,height=800),has_touch=True,ignore_https_errors=True)
    errors=[]
    requests=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('request',lambda r:requests.append(r.url) if 'youtube.com' in r.url or 'googlevideo.com' in r.url else None)
    p.set_default_timeout(65000)
    p.add_init_script("""localStorage.odysseySolo="1";
    // Observe real generated audio, without replacing the browser's audio engine.
    const real = AudioContext.prototype.createAnalyser
    AudioContext.prototype.createAnalyser=function(...a){
      window.meter=real.apply(this,a)
      return window.meter
    }
    window.peak=()=>{const v=new Float32Array(1024);meter.getFloatTimeDomainData(v);return Math.max(...v.map(Math.abs))}
    """)
    def click(sel):p.locator(sel).first.click()
    def shot(name):
        p.wait_for_timeout(350)
        p.screenshot(path=out/(name+'.png'))
    def command(key):click('[data-radio="'+key+'"]')
    def panel(key):click('article [data-panel="'+key+'"]')
    def playing(name):
        p.wait_for_selector('#receiver[data-on=true]')
        assert name in p.locator('.stationCopy strong').inner_text()
        p.wait_for_function('window.peak()>0.015')
        print(name,'peak',p.evaluate('window.peak()'))
    def fit():
        assert p.evaluate("""()=>{const d=document.querySelector('dialog'),r=document.querySelector('#view').getBoundingClientRect()
        return d.scrollWidth<=d.clientWidth+1&&r.width===innerWidth&&r.height===innerHeight}""")
        assert p.locator('iframe').count()==0
    try:
        p.goto(base,wait_until='domcontentloaded')
        p.wait_for_selector('#radio svg')
        click('#play')
        p.wait_for_selector('#guide')
        click('[data-panel=menu]');panel('settings')
        panel('music')
        assert not requests
        assert p.locator('#openMix').get_attribute('href')==mix
        fit()
        command('play');playing('Candy Groove')
        p.evaluate('''() => {Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}''')
        p.wait_for_timeout(450)
        assert p.locator('#receiver').get_attribute('data-on')=='true' and p.evaluate("window.peak()>0.001")
        p.evaluate('''() => {delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))}''')
        print('Original station continues during simulated tab switch')
        shot('Radio')
        command('next');playing('Neon Rush')
        command('next');playing('Lunar Drift')
        command('next');playing('Candy Groove')
        command('prev');playing('Lunar Drift')
        command('mute')
        p.wait_for_function('window.peak()<.0001')
        command('mute');playing('Lunar Drift')
        slider=p.locator('.radioGain input')
        slider.press('ArrowRight')
        assert slider.input_value()=='56'
        command('play')
        p.wait_for_function('window.peak()<.0001')
        command('0');playing('Candy Groove')
        click('#close')
        p.wait_for_function('window.peak()>.01')
        shot('World')
        click('#radio')
        for w,h in [(390,844),(844,390),(320,568),(768,1024),(420,868)]:
            p.set_viewport_size(dict(width=w,height=h))
            p.wait_for_timeout(400)
            fit()
            if w==844:command('1');playing('Neon Rush')
            if w==320:command('2');playing('Lunar Drift')
            shot('Radio'+str(w));click('#close')
            assert p.evaluate("""()=>{let x=0;return [...document.querySelectorAll('header button')].every(b=>{
                const r=b.getBoundingClientRect();if(!r.width)return true
                const ok=r.x>=x-1&&r.right<=innerWidth;x=r.right;return ok})}"""),w
            if w in [390,320]:shot('World'+str(w))
            click('#radio')
            print('Game and radio fit',w,h)
        assert not requests,requests
        # The playlist opens only on an explicit click, in a different page.
        with p.expect_popup() as popup:click('#openMix')
        yt=popup.value
        print('Playlist',yt.url[:95])
        assert 'kj2qdrFnrYg' in yt.url and 'list=RDkj2qdrFnrYg' in yt.url
        yt.close()
        p.wait_for_function('window.peak()<.0001')
        assert p.locator('#radio').get_attribute('data-on')=='false'
        assert not requests,requests
        p.reload(wait_until='domcontentloaded')
        p.wait_for_selector('#radio svg')
        click('#radio')
        assert slider.input_value()=='56'
        assert p.locator('#receiver').get_attribute('data-station')=='2'
        assert p.locator('#radio').get_attribute('data-on')=='false'
        assert not errors,errors
        print("Playlist handoff, volume and station persistence passed")
    except Exception:
        print(errors,p.locator('article').inner_text()[:250])
        shot('Error')
        raise
    finally:
        browser.close()
