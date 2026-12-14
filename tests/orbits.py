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

    def btn(key):
        click('article [data-panel="'+key+'"]')

    def size(width, height):
        page.set_viewport_size(dict(width=width, height=height))

    def capture(name, mode):
        check('document.querySelector("#game").dataset.mode === "' + mode + '"')
        page.wait_for_timeout(480)
        issues = page.evaluate("""() => {
          const controls = [...document.querySelectorAll('button,a,#score,#stick,#tennisHUD')]
            .filter(e=>e.offsetWidth).map(e=>[e.id || e.innerText,e.getBoundingClientRect()])
          const issues=[]
          for (const [n,r] of controls) {
            if(r.x<0||r.right>innerWidth||r.y<0||r.bottom>innerHeight)issues.push(n)
            for(const [m,s] of controls)
              if(n!==m&&r.x<s.right&&r.right>s.x&&r.y<s.bottom&&r.bottom>s.y)issues.push([n,m])
          }
          return issues
        }""")
        print(name, mode, issues)
        page.screenshot(path=out / (name+'.png'))
        assert not issues, issues

    size(1140,740)
    click('#play')
    click('#trials')
    btn('academy')
    assert page.locator('.events button').count()==4
    shot('Academy')
    btn('court-1')
    shot('Astro')
    btn('shots')
    assert 'Orbit Save' in page.locator('article').inner_text()
    btn('academy')
    btn('court-1')
    btn('match-1')
    capture('Luna','tennis')
    page.keyboard.press("Space")
    check('!document.querySelector("#timing").hidden')
    check('document.querySelector("#drive").innerText!=="Drive 0%"')
    capture("Hit","tennis")
    size(390,844)
    capture("TennisM","tennis")
    size(844,390)
    capture("TennisW","tennis")
    click('#exitRun')
    click('article [data-panel=leave-game]')
    size(1060,706)
    capture('Outpost','walk')
    assert 'Luna Bowl' in page.locator('#action').inner_text()
    click('#action')
    btn('court-1')
    btn('academy')
    for num,name in [(2,'Prism'),(3,'Eclipse'),(4,'Vega')]:
        btn('court-'+str(num))
        btn('match-'+str(num))
        capture(name,'tennis')
        assert page.locator('#game').get_attribute('data-venue')==str(num)
        if num==4:
            size(320,568)
            capture('Small','tennis')
            page.locator('#jump').tap()
            check('document.querySelector("#drive").innerText!=="Drive 0%"')
        click('#exitRun')
        click('article [data-panel=leave-game]')
        size(1060,706)
        click('#trials')
        if num<4:
            btn('academy')

    btn('capers')
    btn('level-0')
    capture('Start','comet')
    page.keyboard.down('d')
    # Trigger the jump at the edge, independent of browser frame rate.
    def reached(percent):
        check("parseInt(document.querySelector('#score').textContent.split('·').pop()) >= "+str(percent))

    reached(7)
    page.keyboard.down('Space')
    check("document.querySelector('#jump').classList.contains('pack')")
    reached(9)
    page.keyboard.up('Space')
    page.keyboard.press('Space')
    reached(12)
    page.keyboard.up("d")
    capture('Jump','comet')
    assert "♥ 3" in page.locator('#score').text_content()
    size(390,844)
    capture('CometPhone','comet')
    click('#exitRun')
    click('article [data-panel=leave-game]')
    size(1100,700)
    click('#trials')
    btn('races')
    assert page.locator('.events button').count()==4
    btn('track-1')
    btn('race-1')
    capture("JupiterRace","circuit")
    check("!document.querySelector('#raceItem').disabled")
    page.keyboard.press("e")
    check("document.querySelector('#raceItem').disabled")
    capture("InRace","circuit")
    click('#exitRun')
    btn('race-1')
    capture("Restart","circuit")
    click('#exitRun')
    click('article [data-go="0"]')
    click('#trials')
    btn("serve")
    btn("training")
    capture('Drill','tennis')
    assert page.locator('#drive').is_hidden()
    assert not errors, errors
    print('All orbital checks passed')
    browser.close()
