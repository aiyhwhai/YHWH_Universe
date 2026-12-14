"""Two independent guest sessions through the public relay.
Set CHECKOUT=1 to load same-origin game resources from the checkout in Playwright.
The relay is real in both modes. Only interact with the paired test session.
"""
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
def click(p,cmd,guest=''):
    p.locator('[data-live="'+cmd+'"]'+('[data-target="'+guest+'"]' if guest else '')).first.click()
def shot(p,name):
    p.screenshot(path=out/(name+'.png'))
def state(p):
    return p.evaluate("""()=>[document.querySelector('#game').dataset.mode,document.querySelector('#live').textContent,document.querySelector('#toast').textContent,document.querySelector('article').innerText.slice(0,200)]""")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.getenv('TEST_PROXY') else None)
    errors=[]
    clients=[]
    for n,(w,h) in enumerate([(1100,720),(390,844)]):
        p=browser.new_page(viewport=dict(width=w,height=h),has_touch=True,is_mobile=bool(n),ignore_https_errors=bool(os.getenv('TEST_PROXY')))
        p.set_default_timeout(95000)
        if os.getenv('CHECKOUT'):p.route(base+'**',route_game)
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('console',lambda msg:print('console',msg.text[:280]) if msg.type in ['error'] or 'startup' in msg.text else None)
        p.on('response',lambda r:print('http',r.status,r.url[:135]) if r.status>=400 else None)
        p.add_init_script("""localStorage.odyssey=JSON.stringify({options:{fast:true},eco:true,pilot:'"""+('bonbon' if n else 'sleet')+"""',bag:{caught:['bonbon','sleet'],blades:[1,0,0],pilots:Array.from({length:10},()=>({carry:[3,1]}))}})""")
        p.add_init_script("""window.calls=[]
        window.health={pub:0,push:0,incoming:0,heard:0}
        const request=window.fetch
        window.fetch=async (url,options)=>{
          const response=await request(url,options)
          if(String(url).includes("live-flock")&&options?.body){
             const packet=JSON.parse(options.body).state
             if(packet?.voice?.pub)health.pub++
             if(packet?.speech)health.push++
             response.clone().json().then(r=>{
               for(const p of r.peers||[]){
                   if(p.voice?.pub)health.incoming++
                   if(p.speech?.length)health.heard++
               }
             })
          }
          return response
        }
        const worklet=Worklet.prototype.addModule
        Worklet.prototype.addModule=async function(...a){
           try{await worklet.apply(this,a);health.worklet="ok"}catch(e){health.worklet=String(e);throw e}
        }
        const RTC=window.RTCPeerConnection
        window.RTCPeerConnection=class extends RTC{constructor(...a){super(...a);calls.push(this)}}
        window.audioStats=async()=>[...await calls.at(-1).getStats()].filter(([k,s])=>s.type==='inbound-rtp'&&s.kind==='audio').map(([k,s])=>[s.packetsReceived,s.totalAudioEnergy])
        window.played=[]
        const start=AudioBufferSourceNode.prototype.start
        AudioBufferSourceNode.prototype.start=function(...args){
          if(this.buffer?.sampleRate===8000)played.push(this.buffer.getChannelData(0).reduce((a,v)=>a+v*v,0))
          return start.apply(this,args)
        }
        window.mics=[]
        const g=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
        navigator.mediaDevices.getUserMedia=async c=>{let s=await g(c);mics.push(...s.getAudioTracks());return s}
        """)
        if os.getenv("CHECKOUT"):
            # Worklet module requests bypass Playwright's page route. Fetch
            # the same local source explicitly for pre-deployment checks.
            p.add_init_script("""{
             const nativeAdd=Worklet.prototype.addModule
             Worklet.prototype.addModule=async function(url,...opts){
               const file=await (await fetch(url)).blob()
               const local=URL.createObjectURL(file)
               try{return await nativeAdd.call(this,local,...opts)}
               finally{URL.revokeObjectURL(local)}
             }
            }""")
        p.goto(base+'?play&v='+release,wait_until='domcontentloaded')
        clients.append(p)
    a,b=clients
    def send(p,text):
        p.locator('#comms input').fill(text)
        p.locator('#comms input').press("Enter")
    try:
        for p in clients:
            p.wait_for_selector('#live[data-status=online][data-count="1"]')
            p.locator('#live').click()
        names=[p.locator('#livePanel p strong').first.inner_text() for p in clients]
        for i,p in enumerate(clients):
            assert names[1-i] in p.locator('#livePanel').inner_text()
            click(p,'chat')
            assert p.evaluate("!mics.length && !calls.length")
        send(a,"Meet at YouTube Planet? <3")
        b.get_by_text("Meet at YouTube Planet? <3",exact=True).wait_for()
        send(b,"On my way! 🚀")
        a.get_by_text("On my way! 🚀",exact=True).wait_for()
        print('Two-way room chat',names)
        for p in clients:
            assert p.locator('#live').get_attribute('data-count')=='1'
            p.locator('#joinVoice').click()
            p.wait_for_selector('#toggleMic')
        a.wait_for_timeout(9800)
        for p in clients:print("Signal health",p.evaluate("health"),p.locator("#speakers").inner_text())
        for p in clients:
            p.locator('#speakers').get_by_text('Connected',exact=False).wait_for(timeout=65000)
            p.wait_for_function('async()=>played.filter(v=>v>0).length>=3||(await audioStats()).some(([n,v])=>n>20&&v>0)')
            print('WebRTC incoming packets and energy',p.evaluate('audioStats()'),'decoded relay buffer energy',p.evaluate('played.slice(-3)'))
        shot(b,"ChatPhone");shot(a,"Chat")
        a.locator('#toggleMic').click()
        assert a.evaluate("mics[0].enabled===false")
        b.locator('#speakers button').click()
        assert b.evaluate("document.querySelector('audio[data-pilot]').muted")
        b.locator('#speakers button').click()
        b.locator('#close').click()
        b.locator('#voiceDock button').first.click()
        assert b.evaluate("!mics[0].enabled")
        b.locator('#voiceDock button').last.click()
        a.locator('#joinVoice').click()
        assert a.evaluate("mics[0].readyState==='ended' && calls.every(c=>c.connectionState==='closed')")
        b.wait_for_selector('#speakers button',state='detached')
        b.locator('#roomList').click()
        click(b,'solo')
        assert b.evaluate("mics[0].readyState==='ended'")
        print("Mute, silence, leave, solo and mic cleanup passed")
        assert not errors,errors
    except Exception:
        for n,p in enumerate(clients):
            print(p.evaluate("health"),state(p),p.evaluate("calls.map(c=>[c.connectionState,c.signalingState,c.iceConnectionState])"),errors)
            shot(p,"Error"+str(n))
        raise
    finally:
        browser.close()
