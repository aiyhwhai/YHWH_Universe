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
    page.set_viewport_size(dict(width=1050, height=740))
    click('#play')
    click('#map')
    shot('Map')
    for i, name in [(9, 'Track'), (8, 'Club'), (5, 'Shop'), (7, 'Forge')]:
        if i != 9:
            click('#map')
        click('[data-panel="isle-' + str(i) + '"]')
        shot(name)
        print(name, page.locator('#action').inner_text(), page.locator('#action').is_visible())
        click('#action')
        if i == 5:
            click('[data-panel="kit-shop-0"]')
        if i == 7:
            click('[data-panel="kit-craft-3"]')
            click('[data-panel="profile"]')
            shot('Profile')
        click('#close')
    page.reload(wait_until='networkidle')
    click('#play')
    click('#trials')
    click('[data-panel="profile"]')
    assert 'Stardust skates' in page.locator('article').inner_text()
    assert page.locator('[data-panel="kit-profile-3"]').inner_text() == 'Remove'
    click('#close')
    print('Equipment survived page reload')
    click('#trials')
    shot('Challenges')
    click('[data-panel="grid"]')
    click('[data-panel="play-circuit"]')
    page.wait_for_selector('#courseMap circle',state='attached')
    assert page.locator('#courseMap circle').count()==5
    assert page.locator('#raceHUD').is_visible()
    shot('Circuit')
    click('#exitRun')
    frozen=page.locator('#raceTimer').inner_text()
    page.wait_for_timeout(350)
    assert frozen==page.locator('#raceTimer').inner_text()
    click('[data-panel="resume"]')
    page.keyboard.down('Shift')
    page.wait_for_timeout(3300)
    check("Number(document.querySelector('#raceSpeed').textContent)>0")
    shot('Race')
    page.set_viewport_size(dict(width=390, height=844))
    shot('MobileRace')
    page.keyboard.up('Shift')
    check("document.querySelector('dialog').open")
    print(page.locator('article').inner_text())
    assert 'XP' in page.locator('article').inner_text()
    assert 'undefined' not in page.locator('article').inner_text()
    assert not page.locator('#raceHUD').is_visible()
    click('#close')
    click('#trials')
    click('[data-panel="serve"]')
    click('[data-panel="play-tennis"]')
    shot('MobileTennis')
    page.locator('#jump').tap()
    shot('Return')
    print(errors)
    assert not errors
    browser.close()
