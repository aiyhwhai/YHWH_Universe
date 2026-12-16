"""Live heats (G6) and Loomworks voice and screen sharing (G11), end to end
against a local Live Flock (the real worker on an in-memory database).

Heats: Fleecefall's "Race friends live" panel hosts a heat, a second pilot
joins with its code, both land on the start line in the classic game, the
host starts, the game starts on the server's countdown, progress reported
through the activity feed becomes checkpoints, and both see the same result.

Loomworks: two members in a room join voice and hear each other, one shares
a screen the other watches (view-only), with Chromium's fake microphone and
fake screen.

Serve the repository root, then run
python tests/live_together.py http://localhost:8021/"""
import json
import os
import subprocess
import sys
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8021/'
ff = base + 'fleecefall/'
shots = os.getenv('SHOTS')
if shots:
    os.makedirs(shots, exist_ok=True)
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(here)


def snap(page, name):
    if shots:
        page.screenshot(path=os.path.join(shots, name + '.png'))


def watch(page):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errors.append(m.text))
    page.set_default_timeout(60000)
    return errors


def dev_server(port, pilots):
    dev = subprocess.Popen(['node', os.path.join(root, 'live-flock', 'testing', 'dev-server.mjs'), str(port), str(pilots)], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
    return dev, json.loads(dev.stdout.readline())


def ready(page):
    """Fleecefall booted, past the opening and the tutorial, cloud save settled."""
    page.goto(ff + '?nosw')
    page.wait_for_function('window.fleecefall !== undefined && fleecefall.opening')
    page.keyboard.press('Escape')
    page.wait_for_function('!fleecefall.opening')
    for x, y, z, step in [(-3.8, 0, 2.8, 'jump'), (3.6, 1.1, 3.6, 'jet'), (-1.6, 4.1, 6.0, 'repair')]:
        page.evaluate(f'fleecefall.teleport({x},{y},{z})')
        page.wait_for_function(f'fleecefall.tutorial === "{step}"')
    page.evaluate('fleecefall.teleport(0.8,0,1.6)')
    page.wait_for_selector('#prompt:not([hidden])')
    page.keyboard.press('e')
    page.wait_for_function('fleecefall.save.flags.includes("tutorial")')
    page.wait_for_function('fleecefall.online.state.status === "synced"', timeout=30000)
    page.keyboard.press('Escape')


def heats(browser):
    dev, live = dev_server(8811, 2)
    try:
        a, b = live['pilots']

        def online(pilot):
            c = browser.new_context(viewport={'width': 1280, 'height': 720})
            c.add_init_script('globalThis.FLEECEFALL_SERVER = ' + json.dumps(live['endpoint']) + '; sessionStorage.setItem("rsPilotSession", ' + json.dumps(pilot['session']) + ')')
            p = c.new_page()
            return c, p, watch(p)

        ca, pa, ea = online(a)
        cb, pb, eb = online(b)

        # Fleecefall: the game card offers live heats for games with a course.
        ready(pa)
        pa.evaluate('fleecefall.openGame("ring-rally", "speed")')
        pa.click('[data-act=heats]')
        pa.wait_for_selector('form[data-form=heat-create]')
        assert pa.locator('#heatEvent option').count() == 1
        snap(pa, 'heat-panel')
        with pa.expect_navigation():
            pa.click('form[data-form=heat-create] [type=submit]')
        assert '?heat=' in pa.url and 'from=fleecefall' in pa.url, pa.url
        pa.wait_for_selector('.liveHeat #lhCode')
        code = pa.inner_text('#lhCode')
        assert len(code) == 9, code
        # A game without a course has no heats, only the board.
        ready(pb)
        pb.evaluate('fleecefall.openGame("cloud-court", "sport")')
        assert pb.locator('[data-act=heats]').count() == 0
        # B joins with the code from any heat-capable game.
        pb.evaluate('fleecefall.openGame("comet-wing", "sky")')
        pb.click('[data-act=heats]')
        pb.fill('#heatCode', code)
        with pb.expect_navigation():
            pb.click('form[data-form=heat-join] [type=submit]')
        pb.wait_for_selector('.liveHeat li:nth-child(2)')
        assert 'Waiting for the host' in pb.inner_text('.liveHeat')
        pa.wait_for_function('document.querySelectorAll(".liveHeat li").length === 2', timeout=10000)
        snap(pa, 'heat-lobby')

        # Both games load before the start.
        for p in (pa, pb):
            p.wait_for_function('document.querySelector("#game") && !document.querySelector("#game").hidden', timeout=90000)
        snap(pa, 'heat-before-start')
        pa.click('[data-lh=start]')
        pb.wait_for_function('["countdown", "racing"].includes(window.liveHeat.phase())', timeout=15000)
        snap(pb, 'heat-countdown')
        # The game itself starts on the shared count: Ring Rally, from the activity feed.
        for p in (pa, pb):
            p.wait_for_function('window.liveHeat.phase() === "racing"', timeout=15000)
            p.wait_for_function('document.querySelector("#exitRun") && !document.querySelector("#exitRun").hidden', timeout=10000)
        # The feed module instance is the one the page loaded: reach it through its stamped URL.
        url = pa.evaluate('''() => performance.getEntriesByType("resource").map(e => e.name).find(n => n.includes("/src/activity-feed.js"))''')
        assert url, 'activity feed loaded'
        go = '''async ([url, kind, f]) => {
          const m = await import(url);
          if (kind === "progress") m.reportProgress("ring-rally/ring-course", f);
          else m.reportFinish("ring-rally/ring-course", { won: f > 0 });
        }'''
        pa.evaluate(go, [url, 'progress', 0.55])
        pb.evaluate(go, [url, 'progress', 0.25])
        pa.wait_for_function('window.liveHeat.passed === 5', timeout=10000)
        pb.wait_for_function('window.liveHeat.passed === 2', timeout=10000)
        pa.wait_for_timeout(3200)  # no finish under three seconds
        pa.evaluate(go, [url, 'finish', 1])
        pa.wait_for_function('window.liveHeat.passed === 10', timeout=10000)
        pa.wait_for_function('window.liveHeat.phase() === "finished"', timeout=10000)
        snap(pa, 'heat-waiting')
        pb.evaluate(go, [url, 'progress', 0.95])
        pb.evaluate(go, [url, 'finish', 1])
        for p in (pa, pb):
            p.wait_for_function('window.liveHeat.phase() === "over"', timeout=20000)
        assert 'You finished 1 of 2' in pa.inner_text('.liveHeat'), pa.inner_text('.liveHeat')
        assert 'You finished 2 of 2' in pb.inner_text('.liveHeat'), pb.inner_text('.liveHeat')
        view = pa.evaluate('window.liveHeat.view')
        assert [r['cp'] for r in view['racers']] == [10, 10]
        assert pa.locator('.liveHeat a[href="fleecefall/"]').count() == 1
        snap(pb, 'heat-result')
        assert not ea and not eb, (ea, eb)
        ca.close()
        cb.close()
        print('heats ok')
    finally:
        dev.terminate()


def loomworks(browser):
    dev, live = dev_server(8814, 2)
    try:
        a, b = live['pilots']

        def online(pilot):
            c = browser.new_context(viewport={'width': 1280, 'height': 800})
            c.add_init_script('globalThis.FLEECEFALL_SERVER = ' + json.dumps(live['endpoint']) + '; sessionStorage.setItem("rsPilotSession", ' + json.dumps(pilot['session']) + ')')
            p = c.new_page()
            return c, p, watch(p)

        ca, pa, ea = online(a)
        cb, pb, eb = online(b)
        ready(pa)
        ready(pb)
        pa.click('[data-act=loom]')
        pa.fill('#loomName', 'Design desk')
        pa.click('form[data-form=loom-create] [type=submit]')
        pa.wait_for_selector('#loomRoom')
        code = pa.evaluate('fleecefall.online.call("loom-rooms").then(r => r.body.rooms[0].code)')
        pb.click('[data-act=loom]')
        pb.fill('#loomCode', code)
        pb.click('form[data-form=loom-join] [type=submit]')
        pb.wait_for_selector('#loomRoom')
        pa.wait_for_selector('[data-act=loom-voice]')
        snap(pa, 'loom-call-idle')

        # Voice: A joins; B is told A is in voice and joins; they connect.
        pa.click('[data-act=loom-voice]')
        pa.wait_for_selector('[data-act=loom-voice-leave]')
        pb.wait_for_function('document.querySelector("#loomCall").innerText.includes("is in voice")', timeout=40000)
        pb.click('[data-act=loom-voice]')
        for p in (pa, pb):
            p.wait_for_function('document.querySelector("#loomCall").innerText.includes("1 connected")', timeout=40000)
            # The other member's audio plays from a live stream.
            p.wait_for_function('[...document.querySelectorAll("audio[data-pilot]")].some(a => a.srcObject && a.srcObject.getAudioTracks().some(t => t.readyState === "live"))', timeout=20000)
        pa.wait_for_function('document.querySelector("#loomMembers").innerText.includes("in voice")', timeout=15000)
        # Mute and unmute the microphone.
        pa.click('[data-act=loom-mic]')
        pa.wait_for_selector('[data-act=loom-mic][aria-pressed=true]')
        pa.click('[data-act=loom-mic]')
        snap(pb, 'loom-voice')
        print('Loomworks voice: two members connected peer to peer through the server\'s signals')

        # The shared screen: A presents; B watches, view-only.
        pa.click('[data-act=loom-share]')
        pa.wait_for_selector('[data-act=loom-share-stop]')
        pb.wait_for_function('document.querySelector("#loomCall").innerText.includes("is sharing their screen")', timeout=40000)
        pb.wait_for_function('!document.querySelector("#loomScreen").hidden && document.querySelector("#loomVideo").videoWidth > 0', timeout=40000)
        assert pb.locator('[data-act=loom-share]').count() == 0, 'one presenter at a time'
        pa.wait_for_function('document.querySelector("#loomCall").innerText.includes("1 watching")', timeout=40000)
        snap(pb, 'loom-screen-viewer')
        snap(pa, 'loom-screen-presenter')
        # View-only: a viewer can't send a picture of its own to the presenter
        # (the server takes only a receive-only answer from a viewer).
        sdp = 'v=0\r\no=- 1 2 IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\na=setup:actpass\r\nm=video 9 UDP/TLS/RTP/SAVPF 96\r\na=sendonly\r\n'
        refused = pb.evaluate('([room, to, sdp]) => fleecefall.online.call("loom-signal", { room, to, kind: "screen", sdp }).then(r => r.status)', [pa.evaluate('document.querySelector("#loomRoom").dataset.room'), a['pilot'], sdp])
        assert refused == 400, refused
        # Stopping ends it for the viewer too.
        pa.click('[data-act=loom-share-stop]')
        pb.wait_for_function('document.querySelector("#loomScreen").hidden', timeout=40000)
        pa.click('[data-act=loom-voice-leave]')
        pa.wait_for_selector('[data-act=loom-voice]')
        print('Loomworks screen: shared view-only, watched by the other member, and stopped')
        errs = [e for e in ea + eb if 'GL Driver' not in e]
        assert not errs, errs
        ca.close()
        cb.close()
    finally:
        dev.terminate()


with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--auto-select-desktop-capture-source=Entire screen', '--autoplay-policy=no-user-gesture-required'])
    if os.getenv('ONLY') != 'loom':
        heats(browser)
    loomworks(browser)
    browser.close()
    print('live together ok')
