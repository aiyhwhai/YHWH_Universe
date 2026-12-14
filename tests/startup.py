"""Reproduce startup failures without relying on a particular GPU or browser cache."""
import os
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8021/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'), args=['--enable-unsafe-swiftshader'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.environ.get('TEST_PROXY') else None)
    page = browser.new_page(ignore_https_errors=bool(os.environ.get('TEST_PROXY')), viewport={'width': 640, 'height': 480})
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_default_timeout(40000)
    # Simulate both a stale, incompatible module and a failed WebGL request.
    def stale(route):
        route.fulfill(content_type='application/javascript', body='export const legacy=true')
    page.route('**/src/world.js*',stale)
    page.goto(url)
    assert page.evaluate('!!document.createElement("canvas").getContext("webgl2")')
    page.locator('#play').click()
    page.wait_for_selector('[data-failure=files]')
    print('WebGL 2 works, stale dependency correctly reported')
    page.unroute('**/src/world.js*',stale)
    page.add_init_script("""
    const context=HTMLCanvasElement.prototype.getContext
    window.attempts=[]
    HTMLCanvasElement.prototype.getContext=function(type,opts){
      if(this.id==='view'&&type==='webgl2'){
        attempts.push(opts)
        if(opts?.antialias||location.hash==='#refuse')return null
      }
      return context.apply(this,arguments)
    }
    CanvasRenderingContext2D.prototype.roundRect=undefined
    CanvasRenderingContext2D.prototype.getImageData=()=>{throw new Error('Canvas privacy')}
    """)
    page.locator('[data-panel=retry]').click()
    page.wait_for_selector('#map')
    assert page.evaluate("attempts.length===2 && !attempts[1].antialias")
    page.wait_for_timeout(600)
    assert page.locator('#map').is_visible()
    print('Retry entered plaza with lightweight context and restricted canvas APIs')
    if page.evaluate("""() => {
        const ext=window.loss=document.querySelector('#view').getContext('webgl2').getExtension('WEBGL_lose_context')
        ext?.loseContext()
        return !!ext
    }"""):
        page.wait_for_selector('[data-failure=lost]')
        page.evaluate('loss.restoreContext()')
        page.wait_for_selector('dialog',state='hidden')
        page.wait_for_timeout(500)
        assert page.locator('#map').is_visible()
        print('Context loss and restore passed')
    page.goto(url+'?play#refuse')
    page.wait_for_selector('[data-failure=context]')
    page.locator('article [data-panel=cinema]').click()
    assert page.locator('[data-panel=ritual]').is_visible()
    print('True context refusal reported and cinema accessible')
    assert not errors,errors
    browser.close()
