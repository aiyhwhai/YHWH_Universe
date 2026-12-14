"""Check the real Pages build with an isolated Playwright session and local save."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8021/'
out = Path(os.environ.get("SHOTS","/tmp/explore"))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'), args=['--enable-unsafe-swiftshader'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.getenv('TEST_PROXY') else None)
    p=browser.new_page(viewport=dict(width=1366,height=800),has_touch=True,ignore_https_errors=True)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('response', lambda r: errors.append(r.url) if r.url.startswith(url.split("?")[0]) and r.status>=400 else None)
    p.set_default_timeout(90000)
    p.add_init_script('if (self===top) localStorage.odysseySolo="1"')
    def click(selector):
        p.locator(selector).first.click()
    def panel(n):
        click('article [data-panel="'+n+'"]')
    def shot(name):
        p.wait_for_timeout(450)
        assert p.evaluate("()=>{const d=document.querySelector('dialog');return !d.open||d.scrollWidth<=d.clientWidth+1}"),name
        p.screenshot(path=out/(name+'.png'))
        print(name, errors)
    def place(s):
        p.wait_for_function("s=>document.querySelector('#mission').textContent.includes(s)",arg=s)
    def load():
        p.goto(url,wait_until="domcontentloaded")
        p.wait_for_function('document.querySelector("#view").width>300 && !document.querySelector("#view").hidden')
        click('#play')
        p.wait_for_selector('#guide')
    try:
        load()
        shot("Plaza")
        click('#map')
        assert p.locator('.current .mapName').inner_text()=='Candy Kingdom'
        shot('Map')
        panel('atlas')
        shot("Chart")
        p.locator('[type=search]').fill('tennis')
        assert 0<p.locator('.portCard:visible').count()<16
        p.locator('[type=search]').fill('nonexistent')
        assert p.locator('.emptyRoute').is_visible()
        click('[data-reset]')
        click('[data-pin="10"]')
        assert p.locator('.portCard:visible').count()==1
        assert p.locator('.portCard:visible').get_attribute('data-port')=='10'
        assert p.locator(".routePreview img").get_attribute("src")=="img/mahdiya.png"
        shot('Route')
        panel('land-10')
        place('VivaPath')
        shot('VivaPath')
        click('#map')
        panel('missions')
        shot("Missions")
        click('article [data-go="1"]')
        place('Cinema')
        p.wait_for_selector('#mission[data-bearing^=Star]')
        click('#map')
        assert p.locator('[data-go="1"] .youTag').count()==1
        panel('isle-6')
        place('WallSheep')
        click('#map')
        click('article [data-go="0"]')
        place('Candy Kingdom')
        for width,height in [(320,568),(390,844),(844,390),(768,1024)]:
            p.set_viewport_size(dict(width=width,height=height))
            shot('Plaza'+str(width))
            click('#map')
            shot('Map'+str(width))
            panel('atlas')
            shot('Chart'+str(width))
            click('[data-pin="9"]')
            assert p.locator('.portCard:visible').count()==1
            if width==390:shot('Route390')
            click('#panelBack')
            panel("missions")
            shot('Missions'+str(width))
            click('#close')
        # A returning pilot gets the bonus once. Check the stored pilot and
        # currency after a second, independent startup.
        p.evaluate("""localStorage.odyssey=JSON.stringify({done:['talk0','talk1','talk2','talk3'],trail:997,bag:{credits:50}})""")
        load()
        click('#mission')
        panel("claim-friends")
        assert p.locator('[data-panel=claim-friends]').count()==0
        assert p.evaluate("JSON.parse(localStorage.odyssey).bag.credits===62")
        load()
        click('#mission')
        assert p.locator('[data-panel=claim-friends]').count()==0
        assert p.evaluate("JSON.parse(localStorage.odyssey).bag.pilots[0].xp===18 && JSON.parse(localStorage.odyssey).trail===0")
        assert not errors,errors
        print("PASS navigation, filters, warps, all five sizes, persistent XP & credits")
    except Exception:
        print(errors, p.locator('article').inner_text()[:260] if p.locator('article').is_visible() else p.url)
        p.screenshot(path=out/'Error.png')
        raise
    finally:
        browser.close()
