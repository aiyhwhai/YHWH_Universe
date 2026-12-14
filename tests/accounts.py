import os
import sys
import urllib.parse
from pathlib import Path
from playwright.sync_api import sync_playwright
base = "https://aiyhwhai.github.io/HWYH/"
release = sys.argv[1] if len(sys.argv)>1 else 'live'
root = Path(__file__).resolve().parents[1]
out = Path(os.environ.get("SHOTS","/tmp/flock"))
out.mkdir(exist_ok=True,parents=True)
def route_game(route):
    path = urllib.parse.urlsplit(route.request.url).path[6:]
    f = (root / (path or 'index.html')).resolve()
    if root not in f.parents or not f.is_file():
        route.fulfill(status=404,body="missing")
    else:
        route.fulfill(path=f)
# Isolated test browser. No real wallet is touched. Use a throwaway Ed25519
# key and Phantom's provider interface against the actual verification endpoint.
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.getenv('TEST_PROXY') else None)
    p=browser.new_page(viewport=dict(width=1366,height=800),has_touch=True,ignore_https_errors=True)
    p.set_default_timeout(65000)
    if os.getenv('CHECKOUT'):p.route(base+'**',route_game)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('response', lambda r: print("account HTTP",r.status) if r.url.endswith('/v1/account') else None)
    p.add_init_script('if (self===top && !localStorage.odyssey) localStorage.odyssey=JSON.stringify({done:["star1"],bag:{credits:141},eco:true})')
    def snap(name):
        p.wait_for_timeout(275)
        p.screenshot(path=out/(name+'.png'))
        assert p.evaluate("()=>{const d=document.querySelector('dialog');return !d.open||d.scrollWidth<=d.clientWidth+1}")
    def action(kind):p.locator('[data-user="'+kind+'"]').click()
    def notice(text):p.locator('.authNotice').filter(has_text=text).wait_for()
    def account():
        p.locator('#signIn').click()
        p.wait_for_selector('.pilotLogin')
    try:
        p.goto(base+'?v='+release,wait_until="domcontentloaded")
        p.wait_for_selector('#signIn svg')
        for w,h in [(320,568),(390,844),(844,390),(768,1024),(1366,800)]:
            p.set_viewport_size(dict(width=w,height=h))
            p.wait_for_timeout(200)
            assert p.evaluate("""()=>{const a=document.querySelector('#brand').getBoundingClientRect(),b=document.querySelector('nav').getBoundingClientRect();return b.right<=innerWidth+1&&a.right<=b.left}"""),w
            if w==320 or w==1366:snap("Home"+str(w))
            account()
            snap("SignIn"+str(w))
            if w==390:
                action("phantom")
                p.wait_for_selector('.walletHelp')
                snap('MobileHelp')
            p.locator('#close').click()
        print('Five viewport sizes and missing wallet passed')
        p.evaluate("""async()=>{
          const keys=await crypto.subtle.generateKey("Ed25519",true,["sign","verify"]);
          const bytes=new Uint8Array(await crypto.subtle.exportKey("raw",keys.publicKey));
          let n=bytes.reduce((a,b)=>a*256n+BigInt(b),0n),value="";
          while(n){value="123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"[Number(n%58n)]+value;n/=58n}
          for(const b of bytes){if(b)break;value="1"+value}
          const publicKey={toBytes:()=>bytes,toString:()=>value};
          window.phantom={solana:{isPhantom:true,publicKey,connect:async()=>({publicKey}),signMessage:async msg=>{
            if(!new TextDecoder().decode(msg).includes("URI: https://aiyhwhai.github.io/HWYH/"))throw Error("unexpected message")
            return {publicKey,signature:new Uint8Array(await crypto.subtle.sign("Ed25519",keys.privateKey,msg))}
          },disconnect:async()=>{}}}
        }""")
        account()
        action('phantom')
        notice("Signed in")
        pilot=p.locator('.idTag strong').inner_text()
        assert '✓' in pilot
        snap("Pilot")
        action("save")
        notice("Backup saved")
        print('Signature verified, cloud backup written')
        p.locator('#close').click()
        for w,h in [(320,568),(390,844),(1366,800)]:
            p.set_viewport_size(dict(width=w,height=h))
            snap("Signed"+str(w))
            assert p.evaluate("""()=>{const a=document.querySelector('#brand').getBoundingClientRect(),b=document.querySelector('nav').getBoundingClientRect();return b.right<=innerWidth+1&&a.right<=b.left}"""),w
            assert pilot in p.locator('#signIn').get_attribute('aria-label')
        p.locator('#play').click()
        p.wait_for_selector('#live[data-status=online]')
        p.locator('#live').click()
        p.locator('#livePanel p strong').filter(has_text=pilot).wait_for()
        p.locator('#close').click()
        print('Account bound to a live pilot')
        p.evaluate("localStorage.odyssey=JSON.stringify({bag:{credits:36},eco:false,still:true})")
        p.reload(wait_until='domcontentloaded')
        p.wait_for_selector('#signIn[data-signed=true]')
        account()
        assert p.locator('.idTag strong').inner_text()==pilot
        action("restore")
        with p.expect_navigation(wait_until='domcontentloaded'):action("yes-restore")
        p.wait_for_selector('#signIn[data-signed=true]')
        assert p.evaluate('JSON.parse(localStorage.odyssey).bag.credits===141')
        assert p.evaluate('(()=>{const s=JSON.parse(localStorage.odyssey);return !s.eco && s.still===true})()')
        account()
        action("undo")
        with p.expect_navigation(wait_until='domcontentloaded'):action("yes-undo")
        p.wait_for_selector('#signIn[data-signed=true]')
        assert p.evaluate('JSON.parse(localStorage.odyssey).bag.credits===36')
        account()
        action('clear')
        action('yes-clear')
        notice('Cloud backup deleted')
        action("logout")
        notice("Signed out.")
        assert p.evaluate("!sessionStorage.getItem('rsPilotSession')")
        assert not errors,errors
        print("PASS server login, live identity, persistence, restore, undo, delete and sign out")
    except Exception:
        print(errors,p.locator("article").inner_text()[:250] if p.locator('article').is_visible() else p.url)
        p.screenshot(path=out/'Error.png')
        raise
    finally:
        browser.close()
