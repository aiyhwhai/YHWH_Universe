"""Craft and switch gear, tag another pilot and try a later Lyra chapter."""
import os,sys,json
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8021/'
out=Path(os.environ.get("SHOTS","/tmp/gear"));out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.getenv('TEST_PROXY') else None)
 p=b.new_page(viewport=dict(width=1100,height=740),has_touch=True,ignore_https_errors=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.set_default_timeout(90000)
 p.add_init_script("""localStorage.odysseySolo="1";if(!localStorage.odyssey)localStorage.odyssey=JSON.stringify({eco:true,done:["relic5"],bag:{parts:[12,12],caught:["sleet","berry"],temple:{won:true,keys:[1,2,3],stages:[{},{won:true},{won:true}]}}})""")
 def click(sel):p.locator(sel).first.click()
 def shot(name):
    p.wait_for_timeout(450)
    p.screenshot(path=out/(name+'.png'))
 def panel(which):click('article [data-panel="'+which+'"]')
 def bag():return p.evaluate("JSON.parse(localStorage.odyssey).bag")
 try:
    p.goto(base,wait_until="domcontentloaded")
    click('#play');p.wait_for_selector('#guide')
    click('[data-panel=menu]');panel('carry')
    shot('Gear');panel('forge')
    panel('forge-0');panel('forge-0')
    shot('Forge')
    assert bag()['blades']==[2,1,1]
    assert bag()['parts']==[7,8]
    panel('carry');panel('hold-1-3')
    assert bag()['pilots'][0]['carry']==[3,3]
    click('#close')
    click('#guide');panel('warp-0')
    click('#action');p.wait_for_selector('[data-act=tag]')
    shot('GearBattle');click('[data-act=tag]')
    shot('Reserve');click('[data-act=swap-9]')
    p.wait_for_selector('[data-act=tap]:enabled')
    assert 'Sleet' in p.locator('.hpPair').inner_text()
    click('[data-act=leave]')
    click('#map');panel('shrine');panel('realm-3')
    shot('Chapters');panel('warp-12');click('#action')
    p.wait_for_selector('[data-chapter="3"]')
    shot('Eclipse')
    click('[data-tile="0"]')
    p.wait_for_selector('[data-room="1"]')
    click('[data-tile="5"]');p.wait_for_selector('[data-tile="5"].lit');click('[data-tile="6"]')
    p.wait_for_function('JSON.parse(localStorage.odyssey).bag.temple.stages[3].keys.includes(1)')
    click('[data-cmd=leave]')
    p.reload(wait_until='domcontentloaded')
    click('#play');p.wait_for_selector('#guide')
    assert bag()['temple']['selected']==3 and bag()['blades']==[2,1,1]
    assert not errors,errors
    print("Swords, rank, gear, tag and Eclipse seal saved")
 except Exception:
    print(errors,p.locator('article').inner_text()[:100]);shot('Error');raise
 finally:b.close()
