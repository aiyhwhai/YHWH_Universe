"""Speed district upgrades: Wool prices, compare, decals with undo, saved builds,
360 inspection, test-drive telemetry, a driving-school lesson with a replay,
free drive with the island-edge fall and rocket recovery, a point-to-point race
started from its banner, the best-run ghost and Orbit altitude."""
import os,sys,json
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8112/'
out=Path(os.environ.get("SHOTS","/tmp/speed-upgrades"))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--enable-unsafe-swiftshader'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.getenv('TEST_PROXY') else None)
    p=browser.new_page(viewport=dict(width=1240,height=760),ignore_https_errors=True)
    p.set_default_timeout(100000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('console',lambda msg:errors.append(msg.text[:240]) if 'Shader Error' in msg.text else None)
    p.add_init_script('if(top===self&&!localStorage.odyssey){localStorage.odysseySolo="1";localStorage.odyssey=JSON.stringify({eco:true,bag:{credits:400}})}')
    p.goto(base+'?speed',wait_until='domcontentloaded')
    def snap(name):
        p.wait_for_timeout(500)
        p.screenshot(path=out/(name+'.png'))
        assert not errors,errors
        assert p.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+1")
        print(name)
    def cmd(v):p.locator('[data-pit="'+v+'"]').first.click()
    def saved():return p.evaluate("JSON.parse(localStorage.odyssey).bag")
    def word():return p.locator('.sfsWord').inner_text()
    p.wait_for_selector('#sfsView')
    assert p.locator('.sfsTop strong').inner_text()=='400,000 Wool'
    assert '30,000 Wool' in p.locator('[data-pit="pick-1"]').inner_text()
    # Compare: a stock Crown Apex against the Merino, with a lap estimate.
    p.locator('[data-compare]').select_option('v-5')
    assert 'Lap estimate' in p.locator('.sfsCompare').inner_text()
    assert 'Crown Apex' in p.locator('.sfsVs').inner_text()
    snap('Compare')
    # Decal, undo and redo, then a saved build.
    cmd('tab-1')
    p.locator('[data-decal="0"]').select_option('1')
    p.locator('[data-decal="3"]').fill('3')
    p.locator('[data-decal="3"]').dispatch_event('input')
    assert saved()['garage']['cars']['merino']['decal'][0]==1
    cmd('undo'); cmd('undo')
    assert saved()['garage']['cars']['merino']['decal'][0]==0
    cmd('redo')
    assert saved()['garage']['cars']['merino']['decal'][0]==1
    p.locator('[data-decal="0"]').select_option('2')
    cmd('keep')
    assert len(saved()['garage']['builds']['merino'])==1
    p.locator('[data-decal="0"]').select_option('4')
    cmd('load-0')
    assert saved()['garage']['cars']['merino']['decal'][0]==2
    cmd('cam-side')
    snap('Decal')
    cmd('cam-under')
    snap('Underside')
    # Test drive with live telemetry, in a car we do not own.
    cmd('tab-0'); cmd('pick-5'); cmd('testdrive')
    p.keyboard.down('w')
    p.wait_for_function('document.querySelector(".sfsTele")&&document.querySelector(".sfsTele").innerText.includes("0–100")&&/\\d\\.\\d\\d s/.test(document.querySelector(".sfsTele").innerText)',timeout=60000)
    snap('Telemetry')
    p.keyboard.up('w')
    p.keyboard.press('Escape'); cmd('back')
    # Driving school: launch control, then watch the replay.
    cmd('tab-0'); cmd('pick-0'); cmd('tab-4'); cmd('lesson-0'); cmd('lessonstart')
    p.keyboard.down('w')
    p.wait_for_selector('#sfsResults',state='attached',timeout=120000)
    p.keyboard.up('w')
    assert saved()['garage']['school'][0]['runs']==1
    snap('Lesson')
    cmd('replay')
    p.wait_for_function('document.querySelector(".sfsWord").innerText.startsWith("REPLAY")')
    p.wait_for_timeout(1200)
    snap('Replay')
    p.wait_for_function('!document.querySelector(".sfsOverlay").hidden',timeout=60000)
    cmd('back')
    # Free drive: hug the right side until an open edge drops the car off.
    cmd('tab-3'); cmd('free')
    assert 'Harbour Dash' in p.locator('.sfsPrompt').inner_text()
    p.keyboard.down('w'); p.keyboard.down('d')
    p.wait_for_function('/edge|rockets/i.test(document.querySelector(".sfsWord").innerText)',timeout=150000)
    p.keyboard.up('d')
    p.wait_for_function('/rockets/i.test(document.querySelector(".sfsWord").innerText)',timeout=20000)
    p.wait_for_timeout(250)
    snap('Rockets')
    p.wait_for_function('/back on the road/i.test(document.querySelector(".sfsWord").innerText)',timeout=20000)
    p.keyboard.up('w')
    p.keyboard.press('Escape'); cmd('retry')
    # Start the route from its banner, finish it and race the ghost.
    p.wait_for_selector('.sfsPrompt button')
    p.keyboard.press('t')
    p.wait_for_function('document.querySelector("#sfsPlace").innerText.includes("Harbour Dash")')
    p.keyboard.down('w')
    p.wait_for_selector('#sfsResults',state='attached',timeout=200000)
    p.keyboard.up('w')
    assert saved()['garage']['routes'][0]['runs']==1
    assert 'Ghost saved' in p.locator('.sfsOverlay').inner_text()
    snap('Route')
    cmd('retry')
    p.keyboard.down('w')
    p.wait_for_function('document.querySelector("#sfsPlace").innerText.includes("Ghost")',timeout=60000)
    snap('Ghost')
    p.keyboard.up('w')
    p.keyboard.press('Escape'); cmd('back')
    # Orbit: climb with E and read the altitude.
    cmd('sky'); cmd('tab-3'); cmd('start')
    p.keyboard.down('w'); p.keyboard.down('e')
    p.wait_for_function('parseFloat(document.querySelector(".sfsSpeed b").innerText.split("ALT")[1])>2.6',timeout=60000)
    snap('Altitude')
    p.keyboard.up('e'); p.keyboard.up('w')
    p.keyboard.press('Escape'); cmd('back')
    data=saved()
    p.reload(wait_until='domcontentloaded')
    p.wait_for_selector('#sfsView')
    assert saved()['garage']==data['garage']
    assert json.loads(p.evaluate('localStorage["rocketsheep.speedGhosts"]'))['trip-0']['ms']>0
    browser.close()
    print("PASS Wool, compare, decals, undo, builds, 360, telemetry, school, replay, free drive, edge recovery, route, ghost and altitude")
