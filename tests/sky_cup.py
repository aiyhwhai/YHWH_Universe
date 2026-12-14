"""Run against a served checkout or a deployed Pages URL with Playwright."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
url = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8021/'
out = Path(os.environ.get('SHOTS', '/tmp'))
out.mkdir(exist_ok=True, parents=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'), args=['--enable-unsafe-swiftshader'], proxy={'server': os.environ['HTTPS_PROXY'], 'bypass': 'localhost,127.0.0.1'} if os.environ.get('TEST_PROXY') else None)
    page = browser.new_page(ignore_https_errors=bool(os.environ.get('TEST_PROXY')), viewport={'width': 780, 'height': 540}, has_touch=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.url.startswith(url.split("?")[0]) and r.status >= 400 else None)
    page.set_default_timeout(95000)
    page.goto(url, wait_until='networkidle')

    def click(selector):
        page.locator(selector).first.click()

    def check(expression):
        page.wait_for_function(expression, polling=100)

    def shot(name):
        page.wait_for_timeout(900)
        page.screenshot(path=out / (name + '.png'))
    check("document.querySelector('#view').width>300 && !document.querySelector('#view').hidden")
    page.set_viewport_size(dict(width=1070, height=700))
    click('#play')
    click('#map')
    click('article [data-panel=atlas]')
    assert page.locator('article [data-panel^=nav-]').count() == 16
    click('article [data-panel=nav-1]')
    check("document.querySelector('#game').dataset.mode==='fly'")
    check("document.querySelector('#airGuide').innerText.includes('Jupiter Anchorage')")
    check("parseInt(document.querySelector('#airGuide').innerText.split('·')[1]) < 145")
    shot('Jupiter')
    check("document.querySelector('#game').dataset.mode==='walk'")
    check("document.querySelector('#mission').innerText.includes('Anchorage')")
    shot('Port')
    page.keyboard.press('f')
    check("document.querySelector('#airGuide').innerText.includes('Moon')")
    page.keyboard.down('Space')
    check("parseInt(document.querySelector('#mission').innerText.split('·').pop()) >= 28")
    page.keyboard.up('Space')
    page.keyboard.press('c')
    page.mouse.move(600, 450)
    page.mouse.down()
    page.mouse.move(600, 270, steps=3)
    page.mouse.up()
    shot('Moon')
    print('Star chart, guided landing, climb and orbital compass passed')
    click('#trials')
    click('[data-panel="serve"]')
    click('[data-panel="play-cup1"]')
    check("document.querySelector('#game').dataset.mode==='tennis'")
    assert not page.locator('#tennisHUD').is_hidden()
    shot('Court')
    page.keyboard.press('Space')
    check("document.querySelector('#score').innerText.includes('Rally')")
    click('#exitRun')
    click('article [data-panel=leave-game]')
    print('Sky Cup and keyboard serve passed')
    click('#trials')
    click('[data-panel="grid"]')
    click('[data-panel="play-pulse"]')
    check("!document.querySelector('#raceItem').disabled")
    assert page.locator('#raceItem').inner_text() == 'Taffy'
    page.keyboard.press('e')
    check("document.querySelector('#raceItem').disabled")
    page.screenshot(path=out / 'Taffy.png')
    click('#exitRun')
    page.set_viewport_size(dict(width=390, height=844))
    click('[data-panel="play-pulse"]')
    check("!document.querySelector('#raceItem').disabled")
    page.locator('#raceItem').tap()
    check("document.querySelector('#raceItem').disabled")
    shot('ThrowPhone')
    print('Pulse item use with keyboard and touch passed')
    assert not errors, errors
    browser.close()
