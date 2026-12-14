"""Run against a served checkout or a deployed Pages URL with Playwright."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8021/'
out = Path(os.environ.get('SHOTS','/tmp'))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.environ.get('TEST_PROXY') else None)
    page = browser.new_page(ignore_https_errors=bool(os.environ.get('TEST_PROXY')),viewport={'width': 780,'height': 540},has_touch=True)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.url.startswith(url) and r.status>=400 else None)
    page.set_default_timeout(60000)
    page.goto(url,wait_until='networkidle')
    def click(selector):
        page.locator(selector).first.click()
    def check(expression):
        page.wait_for_function(expression, polling=100)
    def room(i):
        click('#map')
        click('[data-go="'+str(i)+'"]')
    def shot(name):
        page.wait_for_timeout(900)
        page.screenshot(path=out/(name+'.png'))
    check("document.querySelector('#view').width>300 && !document.querySelector('#view').hidden")
    click('#audio')
    click('#cinema')
    for video in ['ritual','sheep']:
        click('article [data-panel="'+video+'"]')
        check("document.querySelector('video').readyState>=2 || document.querySelector('video').error")
        print(video, page.evaluate("document.querySelector('video').duration"))
        assert page.evaluate("document.querySelector('video').duration>15")
        click('article [data-panel="cinema"]')
    click('#close')
    click('[data-panel="token"]')
    check("!document.querySelector('#price').textContent.startsWith('Checking')")
    print('quote',page.locator('#price').inner_text())
    click('#close')
    click('#play')
    check("!document.querySelector('#game').hidden")
    print('entering lab on foot')
    page.keyboard.down('w')
    check("document.querySelector('#mission').textContent.includes('Laboratory')")
    page.keyboard.up('w')
    shot('lab')
    page.keyboard.down('w')
    check("document.querySelector('#action').innerText.includes('Rocket trails')")
    page.keyboard.up('w')
    page.keyboard.press('e')
    click('[data-panel="trail1"]')
    page.keyboard.down('a')
    check("document.querySelector('#action').innerText.includes('Collect')")
    page.keyboard.up('a')
    click('#action')
    check("document.querySelector('#mission').innerText.includes('1/3')")
    print('collected')
    room(3)
    shot('club')
    room(1)
    shot('cinema')
    room(0)
    page.set_viewport_size(dict(width=390,height=844))
    shot('kingdom')
    stick=page.locator('#stick').bounding_box()
    x,y=stick['x']+54,stick['y']+54
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x,y-48)
    check("document.querySelector('#mission').textContent.includes('Laboratory')")
    page.mouse.up()
    print('joystick portal OK')
    page.reload(wait_until='networkidle')
    click('#play')
    assert '1/3' in page.locator('#mission').inner_text()
    print('persistence OK',errors)
    assert not errors
    browser.close()
