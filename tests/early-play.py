"""A tap during a delayed module download must enter the world exactly once."""
import os
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8021/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'), args=['--enable-unsafe-swiftshader'],
        proxy={'server': os.environ['HTTPS_PROXY'], 'bypass': 'localhost,127.0.0.1'} if os.getenv('TEST_PROXY') else None)
    page = browser.new_page(viewport=dict(width=390, height=844), has_touch=True, ignore_https_errors=True)
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.add_init_script('localStorage.odysseySolo="1"')
    waiting = []
    page.route('**/src/app.js*',lambda route: waiting.append(route))
    page.goto(url,wait_until='domcontentloaded')
    page.locator('#play').tap()
    assert page.locator('#play').get_attribute('aria-busy')=='true'
    assert 'Loading' in page.locator('#play').inner_text()
    assert len(waiting)==1
    waiting[0].continue_()
    page.wait_for_selector('#guide',timeout=120000)
    page.locator('#brand').tap()
    page.wait_for_selector('#play')
    assert 'Play now' in page.locator('#play').inner_text()
    assert not errors,errors
    print('One early tap started play, then returning home restored the original button.')
    browser.close()
