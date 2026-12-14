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

    page.set_viewport_size(dict(width=600,height=494))
    click('#play')
    click('#trials')
    click('article [data-panel=academy]')
    click('article [data-panel=training]')
    for i,side in enumerate("LRRLRLLRRL"):
        check("document.querySelector('#awayPoints').textContent==='"+str(i+1)+"'")
        short=i in [4,7,9]
        keys=['x','ArrowDown'] if short else ['Space']
        keys.append('ArrowRight' if side=='R' else 'ArrowLeft')
        for k in keys:page.keyboard.down(k)
        check("['Bullseye!','Miss','Wide','Net','Out','Ace!'].includes(document.querySelector('#courtCall').textContent)")
        print('Feed',i+1,page.locator('#courtCall').text_content(),page.locator('#homePoints').text_content())
        for k in keys:page.keyboard.up(k)
    check('document.querySelector("dialog").open')
    print(page.locator("article").inner_text())
    assert '10/10 targets' in page.locator('article').inner_text()
    click('article [data-panel=coach]')
    click('article [data-panel=train-1]')
    print('Trained',page.evaluate('JSON.parse(localStorage.odyssey).bag.pilots[0].academy'))
    page.reload(wait_until='networkidle')
    click('#play')
    click('#trials')
    click('article [data-panel=academy]')
    click('article [data-panel=coach]')
    print(page.locator('article').inner_text())
    assert 'Placement · 1/3' in page.locator("article").inner_text()
    assert not errors,errors
    print('Drill, training and reload passed')
    browser.close()
