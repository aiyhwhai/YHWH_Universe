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
    page.on('response', lambda r: errors.append(r.url) if r.url.startswith(url) and r.status >= 400 else None)
    page.set_default_timeout(60000)
    page.goto(url, wait_until='networkidle')

    def click(selector):
        page.locator(selector).first.click()

    def check(expression):
        page.wait_for_function(expression, polling=100)

    def shot(name):
        page.wait_for_timeout(900)
        page.screenshot(path=out / (name + '.png'))
    check("document.querySelector('#view').width>300 && !document.querySelector('#view').hidden")
    page.set_viewport_size(dict(width=960, height=660))
    click('#play')
    shot('Plaza')
    click('#launch')
    check("document.querySelector('#game').dataset.mode==='fly'")
    shot('Flying')
    page.keyboard.down('w')
    page.keyboard.down('Space')
    page.wait_for_timeout(1600)
    page.keyboard.up('Space')
    page.keyboard.up('w')
    print('height', page.locator('#mission').inner_text())
    click('#launch')
    for j in [4, 6]:
        click('#map')
        click('[data-panel="isle-' + str(j) + '"]')
        page.wait_for_timeout(1600)
        shot('Land' + str(j))
        print(page.locator('#mission').inner_text(), page.locator('#action').inner_text())
        click('#action')
        if j == 4:
            href = page.locator('#trade').get_attribute('href')
            assert href == 'https://jup.ag/swap?sell=So11111111111111111111111111111111111111112&buy=2jw72Az3i6TqcGcFcd61ZB1JtmpKCHrKjpt7udajpump'
        else:
            check("!document.querySelector('#price').textContent.startsWith('Checking')")
            print('price', page.locator('#price').inner_text())
            assert page.locator('#stats b').count() == 10 or 'unavailable' in page.locator('#price').inner_text()
        shot('Trade' + str(j))
        click('#close')
        if j == 4:
            page.keyboard.down('a')
            check("document.querySelector('#bag').innerText.includes('Use')")
            page.keyboard.up('a')
            page.keyboard.press('b')
            check("document.querySelector('#bag').innerText.endsWith('s')")
    click('#trials')
    click('[data-panel="play-hop"]')
    click('[data-panel="go-hop"]')
    shot('Hop')
    check("document.querySelector('#score').innerText.includes('/7')")
    page.keyboard.down('Space')
    page.keyboard.down('w')
    check("document.querySelector('#score').innerText.includes('1/7')")
    page.keyboard.up('Space')
    page.keyboard.up('w')
    print('hop', page.locator('#score').inner_text())
    click('#exitRun')
    click('article [data-panel=leave-game]')
    page.set_viewport_size(dict(width=390, height=844))
    shot('Phone')
    click('#trials')
    click('[data-panel="play-race"]')
    click('[data-panel="go-race"]')
    shot('Ring')
    check("document.querySelector('#score').innerText.includes('1/10')")
    shot('Ring2')
    print('race', page.locator('#score').inner_text())
    check("document.querySelector('dialog').open")
    assert 'rings' in page.locator('article').inner_text()
    print('errors', errors)
    assert not errors
    browser.close()
