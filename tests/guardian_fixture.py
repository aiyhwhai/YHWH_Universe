"""Exercise the holder UI using only Playwright interception. No test hooks in the game."""
import time
def eligible_session(page):
    calls=[]
    def on_account(route):
        body=route.request.post_data_json
        response={"provider":"phantom","expires":int(time.time()*1000)+3600000,"saved":0,"pilot":"1"*24}
        if body['op']=='aureus':
            assert body['key']=='05'*32 and body['session']=='7'*64
            assert 'prompt' not in body
            calls.append(body['intent'])
            response={"allowed":True,"intent":body["intent"],"patch":body.get('patch')}
        route.fulfill(json=response,headers={"access-control-allow-origin":"*"})
    page.route("**/v1/account",on_account)
    page.add_init_script('''if(self===top){
        sessionStorage.rsPilotSession="7".repeat(64)
        const events=new EventTarget();
        window.phantom={solana:{isPhantom:true,isConnected:true,
            publicKey:{toBytes:()=>new Uint8Array(32).fill(5)},
            on:(e,f)=>events.addEventListener(e,f),
            removeListener:(e,f)=>events.removeEventListener(e,f),
            disconnect(){this.isConnected=false;events.dispatchEvent(new Event('disconnect'))}
        }}
    }''')
    return calls
def settle(page):
    page.wait_for_function("""()=>!document.querySelector('#wishGo')?.disabled && !document.querySelector('#reply')?.textContent.includes('Verifying')""")
