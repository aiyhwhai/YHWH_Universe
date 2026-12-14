"""Visit every field-guide entry and check its nearest action in a real browser."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8021/'
out = Path(os.environ.get("SHOTS", "/tmp/habitats"))
out.mkdir(exist_ok=True, parents=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'), args=['--enable-unsafe-swiftshader'],
        proxy={'server': os.environ['HTTPS_PROXY'], 'bypass': 'localhost,127.0.0.1'} if os.getenv('TEST_PROXY') else None)
    page = browser.new_page(viewport=dict(width=940, height=670), ignore_https_errors=True)
    page.add_init_script('localStorage.odysseySolo="1"')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(base,wait_until='domcontentloaded')
    page.locator('#play').click()
    page.wait_for_selector('#guide')
    for i in range(12):
        page.keyboard.press('h')
        page.wait_for_selector('.fieldMap')
        if not i:
            page.screenshot(path=out/'Chart.png')
        dot=page.locator('.fieldMap [data-panel="field-'+str(i)+'"]')
        name=dot.get_attribute('aria-label').split(' · ')[0]
        dot.evaluate('button=>button.click()')
        page.locator('[data-panel="warp-'+str(i)+'"]').evaluate('button=>button.click()')
        page.wait_for_timeout(450)
        try:
            page.wait_for_function('name=>!document.querySelector("#action").hidden && document.querySelector("#action").textContent==="Battle "+name',arg=name,timeout=5000)
            print(name, "ready")
        except Exception:
            errors.append((name,page.locator('#action').text_content()))
            page.screenshot(path=out/(name+'.png'))
    assert not errors,errors
    browser.close()
