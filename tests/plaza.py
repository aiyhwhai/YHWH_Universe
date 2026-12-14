"""On-foot and jetpack layout checks, plus keyboard and touch movement."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8021/'
out = Path(os.environ.get('SHOTS','/tmp'))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.environ.get('TEST_PROXY') else None)
    page = browser.new_page(ignore_https_errors=bool(os.environ.get('TEST_PROXY')),viewport={'width': 1140,'height': 740},has_touch=True)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.url.startswith(url.split('?')[0]) and r.status>=400 else None)
    page.set_default_timeout(60000)
    page.goto(url)
    page.locator('#play').click()
    page.wait_for_selector('#live')
    page.keyboard.press('Space')
    page.wait_for_selector('#jump.pack')
    page.locator('#jump').tap()
    page.wait_for_selector('#jump.pack', state='detached')
    print('Jump and jet input OK')
    issues=[]
    for mode in ('walk','fly'):
        if mode=='fly':
            page.locator('#launch').tap()
            page.wait_for_selector('#airReadout')
            page.wait_for_timeout(1700)
        for w,h in [(1140,740),(768,1024),(844,390),(320,568),(390,844)]:
            page.set_viewport_size(dict(width=w,height=h))
            page.wait_for_timeout(900)
            check=page.evaluate("""() => {
              const controls = [...document.querySelectorAll('button,a,#score,#stick,#airReadout')]
                .filter(e=>e.offsetWidth).map(e=>[e.id || e.innerText,e.getBoundingClientRect()])
              const issues=[]
              for (const [n,r] of controls) {
                if(r.x<0||r.right>innerWidth||r.y<0||r.bottom>innerHeight)issues.push(n)
                for(const [m,s] of controls)
                  if(n<m&&r.x<s.right&&r.right>s.x&&r.y<s.bottom&&r.bottom>s.y)issues.push([n,m])
              }
              return issues
            }""")
            print(mode,w,h,check)
            issues.extend(check)
            page.screenshot(path=out/(mode+str(w)+'.png'))
    print('JavaScript and local asset errors', errors)
    assert not errors and not issues
    browser.close()
