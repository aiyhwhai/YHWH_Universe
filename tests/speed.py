"""Exercise vehicle selection, styling, touch controls, payouts and reload without a live user."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8112/'
out=Path(os.environ.get("SHOTS","/tmp/speed"))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.getenv('TEST_PROXY') else None)
    p=browser.new_page(viewport=dict(width=1240,height=760),has_touch=True,ignore_https_errors=True)
    p.set_default_timeout(100000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('console',lambda msg:errors.append(msg.text[:240]) if 'Shader Error' in msg.text or 'Using lightweight geometry' in msg.text else None)
    p.add_init_script('if(top===self&&!localStorage.odyssey){localStorage.odysseySolo="1";localStorage.odyssey=JSON.stringify({eco:true,bag:{credits:180}})}')
    p.goto(base+'?speed',wait_until='domcontentloaded')
    def snap(name):
        p.wait_for_timeout(650)
        p.screenshot(path=out/(name+'.png'))
        assert not errors,errors
        assert p.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+1")
        print(name)
    def cmd(v):p.locator('[data-pit="'+v+'"]').first.click()
    def saved():return p.evaluate("JSON.parse(localStorage.odyssey).bag")
    p.wait_for_selector('#sfsView')
    snap('Garage')
    cmd('tab-1')
    cmd('swatch-4')
    p.locator('[data-look="3"]').select_option("3")
    snap('Style')
    cmd('sky')
    cmd('tab-0')
    cmd('pick-8')
    cmd('buy')
    cmd('tab-2')
    cmd('stage-0')
    # F4: the garage spends the island's Wool. 180 old credits became 180,000
    # Wool once; the car and its first part cost 65,000 and 9,000 of it.
    wool=lambda: p.evaluate("JSON.parse(localStorage['fleecefall.save']).wool.local")
    assert wool()==106000, wool()
    assert saved()['credits']==180, 'credits are never spent or converted again'
    assert p.evaluate("JSON.parse(localStorage['fleecefall.save']).garage.vehicles.manta.rank[0]")==1
    cmd('preset-1')
    p.set_viewport_size(dict(width=390,height=844))
    snap('Reactor')
    cmd('race')
    snap('Calendar')
    cmd('start')
    p.keyboard.down('w')
    p.wait_for_function('parseInt(document.querySelector(".sfsSpeed strong").innerText)>90')
    snap('Orbit')
    cmd('pause')
    cmd('back')
    cmd('road')
    p.set_viewport_size(dict(width=1240,height=760))
    cmd('start')
    p.keyboard.down('w')
    p.wait_for_function('parseInt(document.querySelector(".sfsSpeed strong").innerText)>120')
    snap('Street')
    p.wait_for_selector('#sfsResults',state='attached',timeout=240000)
    p.keyboard.up('w')
    snap('Finish')
    data=saved()
    assert data['credits']>180 and data['garage']['records'][0]['runs']==1
    cmd('back')
    cmd('exit')
    snap('Club')
    p.keyboard.press('f')
    p.wait_for_timeout(1150)
    snap('Flight')
    p.reload(wait_until='domcontentloaded')
    p.wait_for_selector('#sfsView')
    cmd('sky')
    assert p.locator('.sfsHero h1').inner_text().lower()=='moon manta'
    assert saved()['garage']==data['garage']
    cmd('exit')
    p.locator("#trials").click()
    p.locator("article [data-panel=passport]").click()
    snap('Passport')
    assert p.locator("article [data-panel=event-snow]").count()==1
    browser.close()
    print("PASS workshop, paid upgrades, race, settlement, flight and reload")
