"""One invite, two separate browser contexts at the table, a third watching the 3D relay."""
import os
import sys
import re
from pathlib import Path
from playwright.sync_api import sync_playwright
base = sys.argv[1] if len(sys.argv)>1 else 'https://aiyhwhai.github.io/HWYH/'
folder=Path(os.environ.get("SHOTS","/tmp/club-live"))
folder.mkdir(exist_ok=True,parents=True)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'],proxy={'server':os.environ['HTTPS_PROXY']} if os.getenv('TEST_PROXY') else None)
    errors=[]
    def arrive(url,phone=False,watch=False):
        page=browser.new_page(viewport=dict(width=390,height=844) if phone else dict(width=1100,height=730),has_touch=True,ignore_https_errors=True)
        page.add_init_script('if (self===top){localStorage.odysseySolo="1";localStorage.odyssey=JSON.stringify({eco:true})}')
        page.set_default_timeout(90000)
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.goto(url,wait_until="domcontentloaded")
        page.wait_for_function("document.querySelector('#action').textContent.includes('8-ball')&&!document.querySelector('#action').hidden")
        if not watch:
            page.locator('#action').click()
            page.wait_for_selector('#inviteSeat')
        return page
    def shot(page,n):
        page.wait_for_function("n=>document.querySelector('#rackNum').textContent.startsWith('Shot '+n)",arg=n)
    def playing(page):
        page.wait_for_function("document.querySelector('#tableCode').textContent.includes('Playing')")
    try:
        host=arrive(base+('&' if '?' in base else '?')+'pool=LOUNGE')
        host.locator("#inviteSeat").click()
        playing(host)
        url=host.locator("#invitation").input_value()
        assert re.fullmatch(r"https://aiyhwhai.github.io/HWYH/\?pool=[0-9A-F]{6}",url)
        print("Created an invite with no credentials")
        spectator=arrive(url,watch=True)
        friend=arrive(url,phone=True)
        friend.locator("#joinSeat").tap()
        playing(friend)
        host.wait_for_function("!document.querySelector('#hitCue').disabled")
        assert friend.locator("#hitCue").is_disabled()
        print("Desktop and phone in separate sessions, third browser at the screen")
        host.locator("#hitCue").click()
        shot(friend,2)
        shot(host,2)
        assert host.locator("#hitCue").is_disabled()
        assert friend.locator("#hitCue").is_enabled()
        spectator.wait_for_timeout(2400)
        spectator.screenshot(path=folder/"Spectator.png")
        spectator.locator("#action").click()
        shot(spectator,2)
        assert not spectator.locator("#joinSeat").is_visible()
        assert spectator.locator("#hitCue").is_disabled()
        print("Break reached the island observer and mobile player")
        friend.locator("#matchView").tap(position={"x":186,"y":98})
        friend.locator("#hitCue").tap()
        for client in (host,friend,spectator):
            shot(client,3)
        print("Touch return reached all clients")
        host.locator("#leaveSeat").click()
        friend.wait_for_function("document.querySelector('#mintSeat').textContent.includes('Open seat')")
        friend.locator("#leaveSeat").tap()
        friend.wait_for_function("document.querySelector('#tableCode').textContent.includes('Watching')")
        assert not errors,errors
        print("PASS invitation, separate seats, spectator, mobile shot, leave and reset")
    except Exception:
        print("Page errors",errors)
        for i,ctx in enumerate(browser.contexts):
            if ctx.pages:
                page=ctx.pages[0]
                print(i,page.locator("body").inner_text()[-480:])
                page.screenshot(path=folder/("Issue"+str(i)+".png"))
        raise
    finally:
        browser.close()
