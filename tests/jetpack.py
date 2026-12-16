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

    def check(expression, timeout=None):
        try:
            page.wait_for_function(expression, polling=100, timeout=timeout)
        except Exception:
            # Say which wait timed out and what the screen showed, for CI logs.
            score = page.evaluate("document.querySelector('#score')?.innerText || ''")
            dialog = page.evaluate("document.querySelector('dialog[open]')?.innerText?.slice(0, 200) || ''")
            raise AssertionError(f'Timed out waiting for: {expression} | score: {score!r} | dialog: {dialog!r}')

    def shot(name):
        page.wait_for_timeout(900)
        page.screenshot(path=out / (name + '.png'))
    check("document.querySelector('#view').width>300 && !document.querySelector('#view').hidden")
    page.set_viewport_size(dict(width=1000, height=700))
    click('#play')
    page.keyboard.press('f')
    check("document.querySelector('#mission').innerText.includes('6 m')")
    shot('Backpack')
    page.keyboard.down('w')
    page.keyboard.down('Shift')
    shot('Boost')
    page.keyboard.up('Shift')
    page.keyboard.up('w')
    click('#launch')
    check("document.querySelector('#game').dataset.mode==='walk'")
    print('Flight and landing passed')
    click('#trials')
    click('[data-panel="serve"]')
    click('[data-panel="play-tennis"]')
    shot('Tennis')
    page.keyboard.press('Space')
    check("document.querySelector('#score').innerText.includes('Rally')")
    shot('Rally')
    page.set_viewport_size(dict(width=390, height=844))
    check("document.querySelector('#score').innerText.includes('Serve')")
    shot('TennisMobile')
    # Sunny takes the middle pair of serves automatically. These waits cover
    # points played out in game time, and the game clamps each frame to
    # 0.118 s, so below about 8 fps (software WebGL on a 2 vCPU runner) a
    # point can outlast the default 60 s. Allow two minutes per point.
    point_ms = 120000
    for point in (1, 4):
        check(f"document.querySelector('#score').innerText.includes('0 – {point} · Serve')", point_ms * point)
        page.locator('#jump').tap()
    check("document.querySelector('dialog').open", point_ms)
    assert 'Sunny wins!' in page.locator('article').inner_text()
    print('Five points and touch serve passed')
    click('[data-panel="play-tennis"]')
    check("document.querySelector('#score').innerText.includes('0 – 0')")
    click('#exitRun')
    click('article [data-panel=leave-game]')
    for name in ['mail', 'dash', 'race']:
        click('#trials')
        click('[data-panel="play-' + name + '"]')
        # The first visit opens a How to play card with a Start button.
        click('[data-panel="go-' + name + '"]')
        check("document.querySelector('#score').innerText.includes('/')")
        shot(name)
        if name != 'race':
            page.keyboard.down('a' if name == 'mail' else 'w')
            check("document.querySelector('#score').innerText.includes('1/')")
            page.keyboard.up('a' if name == 'mail' else 'w')
            print('Collected first beacon', name)
        click('#exitRun')
        click('article [data-panel=leave-game]')
    print('errors', errors)
    assert not errors
    browser.close()
