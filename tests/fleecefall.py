"""RocketSheep Fleecefall end to end: opening, tutorial, home island, builder,
star map, district hubs, classic share links, medal sync, old-save carry-over,
edge recovery, the phone layout, WallSheep, and playing together (goals, cups,
island visits, Loomworks and the age question) against a local Live Flock. Serve the repository root, then run
python tests/fleecefall.py http://localhost:8021/"""
import json
import math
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
veteran = open(os.path.join(here, 'fixtures', 'odyssey', 'veteran.json')).read()
fresh_old = open(os.path.join(here, 'fixtures', 'odyssey', 'fresh.json')).read()


def snap(page, name):
    if shots:
        page.screenshot(path=os.path.join(shots, name + '.png'))


def watch(page):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errors.append(m.text))
    page.set_default_timeout(60000)
    return errors


def state(page):
    return page.evaluate('''() => ({
      where: fleecefall.where, tutorial: fleecefall.tutorial, opening: fleecefall.opening,
      wool: fleecefall.save.wool.local, flags: fleecefall.save.flags, p: fleecefall.player(),
      pieces: fleecefall.save.island.pieces.length, owned: fleecefall.save.island.owned,
      medals: Object.values(fleecefall.save.medals).filter(m => m.tier).length,
      sheep: fleecefall.save.pilot.sheep, stage: fleecefall.save.island.stage })''')


def boot(page, url=ff):
    page.goto(url)
    page.wait_for_function('window.fleecefall !== undefined')


def finish_tutorial(page):
    """Walk the four tutorial targets: Wool, ledge, floating rock, rocket."""
    for x, y, z, step in [(-3.8, 0, 2.8, 'jump'), (3.6, 1.1, 3.6, 'jet'), (-1.6, 4.1, 6.0, 'repair')]:
        page.evaluate(f'fleecefall.teleport({x},{y},{z})')
        page.wait_for_function(f'fleecefall.tutorial === "{step}"')
    page.evaluate('fleecefall.teleport(0.8,0,1.6)')
    page.wait_for_selector('#prompt:not([hidden])')
    assert any(w in page.inner_text('#prompt') for w in ('Fix your rocket', 'Arranja o teu foguetão'))
    page.keyboard.press('e')
    page.wait_for_function('fleecefall.save.flags.includes("tutorial")')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'), args=['--enable-unsafe-swiftshader'])
    # The page's Content-Security-Policy refuses eval, which Playwright's
    # wait_for_function uses, so test contexts bypass it; the CSP section of
    # tests/fleecefall.py plays with it on and records any violation.
    _new_context = browser.new_context

    def new_context(**kw):
        kw.setdefault('bypass_csp', True)
        return _new_context(**kw)
    browser.new_context = new_context

    # 1. First visit: straight into the opening, no title menu.
    ctx = browser.new_context(viewport={'width': 1280, 'height': 720})
    page = ctx.new_page()
    errors = watch(page)
    boot(page)
    page.wait_for_function('fleecefall.opening')
    assert page.locator('#skip').is_visible()
    assert not page.locator('#panel').is_visible(), 'no menu before play'
    page.wait_for_timeout(2500)
    snap(page, 'opening')
    page.keyboard.press('Escape')
    page.wait_for_function('!fleecefall.opening')
    s = state(page)
    assert s['tutorial'] == 'move' and 'opening' in s['flags'], s
    assert page.locator('.lesson').count() >= 1
    print('Opening plays straight away and skips to the tutorial')

    # Real input: walking and jumping move the sheep.
    before = state(page)['p']
    page.keyboard.down('w')
    page.wait_for_timeout(900)
    page.keyboard.up('w')
    after = state(page)['p']
    assert abs(after['x'] - before['x']) + abs(after['z'] - before['z']) > 0.5, (before, after)
    page.keyboard.down('Space')
    page.wait_for_function('fleecefall.player().y > 0.6')
    page.keyboard.up('Space')
    page.wait_for_function('fleecefall.player().grounded')
    print('Keyboard walking and jumping work')

    finish_tutorial(page)
    page.wait_for_function('fleecefall.save.wool.local >= 10000')
    s = state(page)
    assert s['tutorial'] is None and s['wool'] >= 10000, s
    assert page.locator('#mapBtn').is_visible() and page.locator('#buildBtn').is_visible()
    snap(page, 'repaired')
    print('Tutorial teaches move, jump, jetpack and repair, then pays the grant:', s['wool'])

    # 2. Builder: buy and place, undo refunds, place again, persists on reload.
    page.keyboard.press('b')
    page.wait_for_selector('#builder:not([hidden])')
    page.click('[data-piece="pine"]')
    wool = state(page)['wool']
    assert page.evaluate('fleecefall.builder.placeAt(2, -3)')
    s = state(page)
    assert s['pieces'] == 1 and s['wool'] == wool - 4500, s
    page.click('#buildUndo')
    s = state(page)
    assert s['pieces'] == 0 and s['wool'] == wool and not s['owned'], s
    assert page.evaluate('fleecefall.builder.placeAt(2, -3)')
    page.click('[data-cat="decor"]')
    page.click('[data-piece="lamp"]')
    assert page.evaluate('fleecefall.builder.placeAt(-2, -3)')
    assert not page.evaluate('fleecefall.builder.placeAt(-2.2, -3)'), 'no overlapping pieces'
    assert not page.evaluate('fleecefall.builder.placeAt(0, -8)'), 'not on the rocket pad'
    # Without a mouse (J5): the arrows move the ghost, R turns it, Space places.
    page.click('[data-cat="nature"]')
    page.click('[data-piece="puff-bush"]')
    n = state(page)['pieces']
    assert page.evaluate('fleecefall.builder.state().chosen') == 'puff-bush'
    for k in ['ArrowLeft', 'ArrowUp', 'ArrowUp']:
        page.keyboard.press(k)
    page.keyboard.press('r')
    assert page.evaluate('fleecefall.builder.state().rot') == 45
    assert page.locator('#pvRotate').is_visible(), 'a Rotate button for touch'
    page.click('#pvRotate')
    assert page.evaluate('fleecefall.builder.state().rot') == 90
    page.keyboard.press('Space')
    page.wait_for_function(f'fleecefall.save.island.pieces.length === {n + 1}')
    assert page.evaluate('fleecefall.save.island.pieces.at(-1).rot') == 90
    if page.evaluate('fleecefall.builder.state().chosen'):  # still affordable, still chosen
        page.keyboard.press('Escape')
    page.keyboard.press('ArrowRight')
    assert page.evaluate('fleecefall.builder.state().selected') is not None, 'arrows step through placed pieces'
    page.keyboard.press('Delete')
    page.wait_for_function(f'fleecefall.save.island.pieces.length === {n}')
    page.keyboard.press('Control+z')
    page.wait_for_function(f'fleecefall.save.island.pieces.length === {n + 1}')
    snap(page, 'builder')
    page.click('#buildDone')
    page.wait_for_selector('#builder', state='hidden')
    page.reload()
    page.wait_for_function('window.fleecefall && !fleecefall.opening')
    s = state(page)
    assert s['pieces'] == 3 and s['tutorial'] is None, s
    print('Builder buys, places, refunds on undo, builds by keyboard and keeps the island after a reload')

    # 3. Pause menu, settings and wardrobe.
    page.keyboard.press('Escape')
    page.wait_for_selector('#panel:not([hidden])')
    assert page.inner_text('#panelTitle') == 'Paused'
    page.click('[data-act="wardrobe"]')
    page.click('[data-act="pilot"][data-id="party"]')
    assert state(page)['sheep'] == 'party'
    assert page.locator('[data-act="pilot"][data-id="nova"]').is_disabled(), 'uncaught sheep stay locked'
    # The hundred pilots: earned ones stay locked and say how to earn them.
    assert page.locator('[data-act="pilot"]').count() == 100
    frost = page.locator('[data-act="pilot"][data-id="frost"]')
    assert frost.is_disabled() and frost.locator('small').inner_text() == 'Silver medal in Snowboard Downhill'
    assert page.locator('[data-act="pilot"][data-id="sporeling"] small').inner_text() == 'Catch in Wild Flock'
    page.keyboard.press('Escape')
    page.wait_for_selector('#panel', state='hidden')
    print('Pause menu and wardrobe work, with the hundred pilots and how to earn each')

    # Keyboard only: arrows move through a menu, Enter chooses. Rebinding
    # jump to K makes K jump; Space still works only after a reset.
    page.keyboard.press('Escape')
    page.wait_for_selector('#panel:not([hidden])')
    page.keyboard.press('ArrowDown')
    first = page.evaluate('document.activeElement.dataset.act')
    page.keyboard.press('ArrowDown')
    assert page.evaluate('document.activeElement.dataset.act') != first, 'arrows move focus'
    page.click('[data-act="settings"]')
    page.click('[data-act="controls"]')
    page.click('[data-act="rebind"][data-action="jump"]')
    page.keyboard.press('k')
    page.wait_for_selector('.okNote')
    assert page.evaluate('fleecefall.save.settings.keys.jump') == 'KeyK'
    page.click('[data-act="rebind"][data-action="map"]')
    page.keyboard.press('k')
    page.wait_for_selector('text=Swapped')
    assert page.evaluate('[fleecefall.save.settings.keys.map, fleecefall.save.settings.keys.jump]') == ['KeyK', 'KeyM']
    page.click('[data-act="keys-reset"]')
    page.click('[data-act="rebind"][data-action="jump"]')
    page.keyboard.press('k')
    page.keyboard.press('Escape')
    page.wait_for_selector('#panel', state='hidden')
    page.keyboard.down('k')
    page.wait_for_function('fleecefall.player().y > 0.6')
    page.keyboard.up('k')
    page.wait_for_function('fleecefall.player().grounded')
    # A gamepad: Start pauses, the D-pad moves, B closes.
    page.evaluate('''() => {
      const pad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) };
      window.__pad = pad;
      navigator.getGamepads = () => [pad];
    }''')
    def tap(i):
        page.evaluate(f'__pad.buttons[{i}].pressed = true')
        page.wait_for_timeout(250)
        page.evaluate(f'__pad.buttons[{i}].pressed = false')
        page.wait_for_timeout(250)
    tap(9)
    page.wait_for_selector('#panel:not([hidden])')
    tap(13)
    tap(13)
    assert page.evaluate('document.activeElement.closest("#panel") !== null')
    tap(1)
    page.wait_for_selector('#panel', state='hidden')
    page.evaluate('navigator.getGamepads = () => []')
    print('Keyboard-only menus, key rebinding and a gamepad work')

    # 4. Edge recovery.
    page.evaluate('fleecefall.teleport(15.5, 1, 0)')
    page.wait_for_function('fleecefall.player().recovering')
    page.wait_for_function('!fleecefall.player().recovering && fleecefall.player().grounded')
    p = state(page)['p']
    assert (p['x'] ** 2 + p['z'] ** 2) ** 0.5 < 13 and p['y'] >= 0, p
    print('Falling off the edge flips and rockets back to land')

    # 5. Star map, travel and a district hub.
    page.keyboard.press('m')
    page.wait_for_selector('#starmap:not([hidden])')
    assert page.locator('.pin').count() == 11  # five districts, home, five stops including Lowfold at ground level
    page.evaluate('fleecefall.map.pick("sport")')
    assert 'Cloud Court' in page.inner_text('#mapCard')
    snap(page, 'starmap')
    page.click('#mapCard [data-go="sport"]')
    page.wait_for_function('fleecefall.where === "sport"')
    page.wait_for_selector('#starmap', state='hidden')
    page.evaluate('fleecefall.teleport(0, 0.2, 4.5)')
    page.wait_for_selector('#prompt:not([hidden])')
    page.keyboard.press('e')
    page.wait_for_selector('#panel:not([hidden])')
    assert page.inner_text('#panelTitle') == 'Snowboard Downhill' or page.inner_text('#panelTitle') == 'Sunbreak Surf' or 'Cloud' in page.inner_text('#panelTitle')
    links = page.eval_on_selector_all('#panelBody [data-classic]', 'els => els.map(e => e.dataset.classic)')
    assert links, 'a game card offers a way to play'
    snap(page, 'hub')
    page.keyboard.press('Escape')
    page.keyboard.press('h')
    page.wait_for_function('fleecefall.where === "home"', timeout=90000)
    print('Star map flies to a district hub and home again')

    # 6. A game link opens the classic game with a way back.
    page.keyboard.press('m')
    page.wait_for_selector('#starmap:not([hidden])')
    page.evaluate('fleecefall.map.pick("sky")')
    page.click('#mapCard [data-warp="sky"]')
    page.wait_for_function('fleecefall.where === "sky"')
    page.evaluate('fleecefall.teleport(0, 0.2, 4.5)')
    page.keyboard.press('e')
    page.wait_for_selector('#panelBody [data-classic="play-mail"]')
    page.click('#panelBody [data-classic="play-mail"]')
    page.wait_for_url('**/?open=play-mail&from=fleecefall')
    # A first visit shows the activity's how-to-play card; Start opens the game.
    page.click('.coachCard button:has-text("Start")')
    page.wait_for_function('document.querySelector("#game")?.dataset.mode === "mail"', timeout=90000)
    assert page.locator('#fleecefallHome').is_visible()
    snap(page, 'classic')
    print('Sky Mail opens in the classic game with a My island link')

    # 7. Results come home: a classic clear becomes a medal and Wool.
    page.evaluate('''() => { const o = JSON.parse(localStorage.odyssey || "{}"); o.done = [...(o.done || []), "mail"]; localStorage.odyssey = JSON.stringify(o) }''')
    wool = page.evaluate('JSON.parse(localStorage["fleecefall.save"]).wool.local')
    page.click('#fleecefallHome')
    page.wait_for_function('window.fleecefall && !fleecefall.opening')
    s = state(page)
    assert s['medals'] >= 1 and s['wool'] == wool + 1500 + 5000, (s, wool)
    page.wait_for_selector('#panel:not([hidden])', timeout=15000)
    assert page.inner_text('#panelTitle') == 'Keep your island safe'
    snap(page, 'medal')
    page.keyboard.press('Escape')
    page.reload()
    page.wait_for_function('window.fleecefall && !fleecefall.opening')
    assert state(page)['wool'] == wool + 6500, 'a medal pays once'
    print('A classic clear came home as a bronze medal and 6,500 Wool, paid once')
    assert not errors, errors
    ctx.close()

    # 8. An old RocketSheep Odyssey save carries over.
    ctx = browser.new_context(viewport={'width': 1280, 'height': 720})
    ctx.add_init_script('if (!localStorage.getItem("odyssey")) localStorage.setItem("odyssey", ' + json.dumps(veteran) + ')')
    page = ctx.new_page()
    errors = watch(page)
    boot(page)
    s = state(page)
    assert s['wool'] == 1360 * 1000 and s['sheep'] == 'quartz' and s['medals'] > 0, s
    assert page.evaluate('localStorage.getItem("odyssey") !== null'), 'the old save stays for rollback'
    print('Veteran save carried over:', s['wool'], 'Wool,', s['medals'], 'medals, pilot', s['sheep'])
    assert not errors, errors
    ctx.close()

    # 9. Phone: touch controls, portrait layout, reduced motion.
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, device_scale_factor=2, reduced_motion='reduce')
    ctx.add_init_script('if (!localStorage.getItem("odyssey")) localStorage.setItem("odyssey", ' + json.dumps(fresh_old) + ')')
    page = ctx.new_page()
    errors = watch(page)
    boot(page)
    page.wait_for_function('fleecefall.opening')
    page.tap('#skip')
    page.wait_for_function('!fleecefall.opening')
    assert page.locator('#jumpBtn').is_visible() and page.locator('#useBtn').is_visible()
    assert 'Drag' in page.inner_text('#teach')
    box = page.locator('#jumpBtn').bounding_box()
    assert box['width'] >= 64, 'thumb-sized buttons'
    finish_tutorial(page)
    # The builder on a phone: tap a piece, turn it with the Rotate button, tap to place.
    page.tap('#buildBtn')
    page.wait_for_selector('#builder:not([hidden])')
    page.tap('[data-piece="puff-bush"]')
    assert page.locator('#pvRotate').is_visible()
    pv = page.locator('#pvRotate').bounding_box()
    assert pv['width'] >= 44 and pv['height'] >= 44, 'a thumb-sized Rotate button'
    page.tap('#pvRotate')
    assert page.evaluate('fleecefall.builder.state().rot') == 45
    snap(page, 'phone-builder')
    page.tap('#buildDone')
    page.wait_for_selector('#builder', state='hidden')
    page.tap('#mapBtn')
    page.wait_for_selector('#starmap:not([hidden])')
    page.click('#mapCard [data-warp]')
    page.wait_for_function('fleecefall.where !== "home"')
    snap(page, 'phone-hub')
    page.evaluate('fleecefall.teleport(fleecefall.radius + 2.5, 1, 0)')
    page.wait_for_function('!fleecefall.player().recovering && fleecefall.player().grounded && fleecefall.player().recoveries > 0')
    print('Phone layout, touch buttons and reduced-motion recovery work')
    assert not errors, errors
    ctx.close()

    # 10. Online, against a local Live Flock (the real worker, in memory):
    # cloud backup, Wool from the server, buying a piece through the ledger,
    # friends by code, a friends board, safety tools and account data.
    root = os.path.dirname(here)
    dev = subprocess.Popen(['node', os.path.join(root, 'live-flock', 'testing', 'dev-server.mjs'), '8797', '2'], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
    try:
        live = json.loads(dev.stdout.readline())
        a, b = live['pilots']

        def online(pilot):
            c = browser.new_context(viewport={'width': 1280, 'height': 720})
            c.add_init_script('globalThis.FLEECEFALL_SERVER = ' + json.dumps(live['endpoint']) + '; sessionStorage.setItem("rsPilotSession", ' + json.dumps(pilot['session']) + ')')
            p = c.new_page()
            return c, p, watch(p)

        ctx, page, errors = online(a)
        boot(page)
        page.wait_for_function('fleecefall.opening')
        page.keyboard.press('Escape')
        page.wait_for_function('!fleecefall.opening')
        finish_tutorial(page)
        page.wait_for_function('fleecefall.online.state.status === "synced"', timeout=30000)
        # The welcome grant is a server claim: paid by the server, not locally.
        page.wait_for_function('fleecefall.save.wool.server && fleecefall.save.wool.server.balance === 10000 && !fleecefall.save.wool.pending.length', timeout=30000)
        assert page.evaluate('fleecefall.save.wool.local') == 0
        assert page.locator('#syncChip').is_visible()
        # Buying a set piece goes through the server ledger.
        page.keyboard.press('b')
        page.wait_for_selector('#builder:not([hidden])')
        page.click('[data-piece="puff-bush"]')
        assert page.evaluate('fleecefall.builder.placeAt(3, -3)')
        assert page.evaluate('fleecefall.save.wool.server.balance') == 7500
        assert page.evaluate('fleecefall.save.island.owned["puff-bush"]') == 1
        page.click('#buildDone')
        page.wait_for_selector('#builder', state='hidden')
        print('Signed in: the grant and a set piece go through the server ledger, and the game syncs')

        # Friends by code: A asks, B accepts.
        page.keyboard.press('Escape')
        page.wait_for_selector('#panel:not([hidden])')
        snap(page, 'pause-online')
        page.click('[data-act=flock]')
        page.wait_for_selector('#myCode')
        assert page.inner_text('#myCode') == a['code']
        page.fill('#friendCode', b['code'].lower().replace('-', ' '))
        page.click('form[data-form=add] [type=submit]')
        page.wait_for_selector('.okNote')
        ctx2, page2, errors2 = online(b)
        boot(page2)
        page2.wait_for_function('fleecefall.opening')
        page2.keyboard.press('Escape')
        page2.wait_for_function('!fleecefall.opening')
        page2.wait_for_function('fleecefall.online.state.status === "synced"', timeout=30000)
        page2.keyboard.press('Escape')
        page2.click('[data-act=flock]')
        page2.wait_for_selector('[data-act=accept]')
        page2.click('[data-act=accept]')
        page2.wait_for_selector('.okNote')
        assert "friends now" in page2.inner_text('.okNote')
        page.click('[data-act=flock]')
        page.wait_for_selector('.people [data-act=person]')
        # A private name, then the friends board for a game.
        page.click('.people [data-act=person]')
        page.fill('#friendLabel', 'Lamb chop')
        page.click('form[data-form=label] [type=submit]')
        page.wait_for_selector('.okNote')
        assert 'Lamb chop' in page.inner_text('.people')
        snap(page, 'flock')
        page.evaluate('fleecefall.online.call("board", { ref: "sky-mail" })')
        print('Friends: a code request, an accept and a private name')

        # Safety: mute, report (which also mutes), block, and the shield list.
        page.click('.people [data-act=person]')
        page.click('[data-act=mute]')
        page.wait_for_selector('[data-act=unmute]')
        page.click('[data-act=report-form]')
        page.check('input[value=spam]')
        page.click('form[data-form=report] [type=submit]')
        page.wait_for_selector('.okNote')
        page.click('.people [data-act=person]')
        page.click('[data-act=block]')
        page.wait_for_selector('.okNote')
        assert page.locator('.people [data-act=person]').count() == 0
        page.click('[data-act=safety]')
        page.wait_for_selector('[data-act=unblock]')
        print('Safety tools: mute, report and block work and show in the shield list')

        # Account data: export downloads a file, delete needs the phrase.
        page2.keyboard.press('Escape')
        page2.keyboard.press('Escape')
        page2.wait_for_selector('#panel:not([hidden])')
        page2.click('[data-act=account]')
        with page2.expect_download() as dl:
            page2.click('[data-act=export]')
        data = json.loads(open(dl.value.path()).read())
        assert data.get('account') or data.get('profile'), list(data)[:6]
        page2.click('[data-act=delete]')
        page2.fill('#deletePhrase', 'delete')
        page2.click('form[data-form=delete] [type=submit]')
        assert page2.evaluate('fleecefall.online.hasSession')
        page2.fill('#deletePhrase', 'delete my account')
        page2.click('form[data-form=delete] [type=submit]')
        page2.wait_for_function('!fleecefall.online.hasSession')
        print('Account data: export downloads and delete asks for the phrase first')
        assert not errors, errors
        assert not errors2, errors2
        ctx.close()
        ctx2.close()
    finally:
        dev.kill()

    # 11. Languages (J7, J8): a Portuguese browser gets European Portuguese from
    # the first caption; the setting switches at once and sticks.
    ctx = browser.new_context(viewport={'width': 1280, 'height': 720}, locale='pt-PT')
    page = ctx.new_page()
    errors = watch(page)
    boot(page)
    page.wait_for_function('fleecefall.opening')
    assert page.evaluate('document.documentElement.lang') == 'pt-PT'
    page.wait_for_function('document.querySelector("#caption").textContent.includes("Fleece") || document.querySelector("#caption").textContent.includes("Velo")')
    assert 'Velo' in page.inner_text('#caption'), page.inner_text('#caption')
    assert page.inner_text('#skip').startswith('Saltar')
    page.keyboard.press('Escape')
    page.wait_for_function('!fleecefall.opening')
    page.wait_for_function('document.querySelector("#teach").textContent.includes("Anda")')
    finish_tutorial(page)
    page.keyboard.press('Escape')
    page.wait_for_selector('#panel:not([hidden])')
    assert page.inner_text('#panelTitle') == 'Em pausa'
    page.click('[data-act="settings"]')
    assert page.inner_text('#panelTitle') == 'Definições'
    snap(page, 'settings-pt')
    page.click('[data-act="help"]')
    assert page.inner_text('#panelTitle') == 'Como jogar'
    page.click('[data-act="settings"]')
    page.select_option('#lang', 'en')
    page.wait_for_function('document.querySelector("#panelTitle").textContent === "Settings"')
    assert page.evaluate('[fleecefall.language, fleecefall.save.settings.language, document.documentElement.lang]') == ['en', 'en', 'en']
    assert page.get_attribute('#pauseBtn', 'aria-label') == 'Pause menu'
    page.reload()
    page.wait_for_function('window.fleecefall && !fleecefall.opening')
    assert page.evaluate('fleecefall.language') == 'en', 'the choice beats the browser language'
    page.keyboard.press('Escape')
    page.click('[data-act="settings"]')
    page.select_option('#lang', '')
    page.wait_for_function('document.querySelector("#panelTitle").textContent === "Definições"')
    assert page.evaluate('fleecefall.save.settings.language') is None
    print('European Portuguese from the first caption; the language setting switches at once and sticks')
    assert not errors, errors
    ctx.close()

    # 12. WallSheep (H1, H2): opt-in, market code only on arrival, truthful
    # states, venues as outside links. Then captions (J6), diagnostics (K6),
    # the network chip and an offline reload (K5).
    MINT = '2jw72Az3i6TqcGcFcd61ZB1JtmpKCHrKjpt7udajpump'
    feed = {'mode': 'live'}
    pool = {'chainId': 'solana', 'dexId': 'raydium', 'pairAddress': 'P' * 44, 'baseToken': {'address': MINT},
            'priceUsd': '0.0123', 'priceChange': {'h1': 0.5, 'h24': -3.2}, 'liquidity': {'usd': 51234},
            'volume': {'h24': 9100}, 'marketCap': 1230000, 'txns': {'h24': {'buys': 40, 'sells': 31}}}

    def dex(route):
        if feed['mode'] == 'live':
            route.fulfill(status=200, content_type='application/json', body=json.dumps([pool]), headers={'access-control-allow-origin': '*'})
        else:
            route.abort()
    ctx = browser.new_context(viewport={'width': 1280, 'height': 720})
    ctx.route('https://api.dexscreener.com/**', dex)
    page = ctx.new_page()
    errors = watch(page)
    asked = []
    page.on('request', lambda r: asked.append(r.url))
    boot(page)
    page.wait_for_function('fleecefall.opening')
    page.keyboard.press('Escape')
    page.wait_for_function('!fleecefall.opening')
    finish_tutorial(page)
    assert not [u for u in asked if 'market.js' in u or 'dexscreener' in u], 'no market code before WallSheep'
    page.keyboard.press('m')
    page.wait_for_selector('#starmap:not([hidden])')
    page.evaluate('fleecefall.map.pick("wallsheep")')
    assert 'Opt-in' in page.inner_text('[data-place="wallsheep"]')
    assert page.locator('#mapCard [data-go="wallsheep"]').count() == 0, 'no way in before opting in'
    snap(page, 'wallsheep-gate')
    page.click('#mapCard [data-act-map="wallsheepOn"]')
    page.wait_for_selector('#mapCard [data-warp="wallsheep"]')
    assert 'wallsheep' in page.evaluate('fleecefall.save.flags')
    page.click('#mapCard [data-warp="wallsheep"]')
    page.wait_for_function('fleecefall.where === "wallsheep" && fleecefall.wallsheep.loaded')
    page.wait_for_function('fleecefall.wallsheep.read()?.state === "live"')
    assert [u for u in asked if 'market.js' in u], 'market code loads on arrival'
    page.evaluate('fleecefall.teleport(0, 0.2, -4.0)')
    page.wait_for_selector('#prompt:not([hidden])')
    assert 'market' in page.inner_text('#prompt').lower()
    page.keyboard.press('e')
    page.wait_for_selector('#panelBody [data-state="live"]')
    body = page.inner_text('#panelBody')
    assert '0.0123' in body and 'Live' in body and 'never asks for a wallet' in body, body
    snap(page, 'wallsheep-market')
    page.keyboard.press('Escape')
    snap(page, 'wallsheep')
    # The pump.fun building: an outside link in a new tab, nothing more.
    yaw = math.atan2(6.5, 4 - 3.5)
    page.evaluate(f'fleecefall.teleport({-6.5 + math.sin(yaw) * 2.6}, 0.2, {3.5 + math.cos(yaw) * 2.6})')
    page.wait_for_function('document.querySelector("#prompt:not([hidden])")?.textContent.includes("pump.fun")')
    page.keyboard.press('e')
    page.wait_for_selector('#panelBody a[target="_blank"]')
    link = page.eval_on_selector('#panelBody a[target="_blank"]', 'a => [a.href, a.rel]')
    assert link[0] == 'https://pump.fun/coin/' + MINT and 'noopener' in link[1], link
    assert MINT in page.inner_text('#panelBody')
    page.keyboard.press('Escape')
    # An old reading with the feed down shows as stale; with nothing saved, unavailable.
    feed['mode'] = 'down'
    page.evaluate('() => { const s = JSON.parse(localStorage.fleecefallMarket); s.at -= 3 * 3600e3; localStorage.fleecefallMarket = JSON.stringify(s) }')
    page.goto(ff + '?wallsheep')
    page.wait_for_function('window.fleecefall && fleecefall.where === "wallsheep" && fleecefall.wallsheep.loaded')
    page.wait_for_function('fleecefall.wallsheep.read()?.state === "stale"')
    page.evaluate('fleecefall.teleport(0, 0.2, -4.0)')
    page.wait_for_selector('#prompt:not([hidden])')
    page.keyboard.press('e')
    page.wait_for_selector('#panelBody [data-state="stale"]')
    assert '3 h ago' in page.inner_text('#panelBody'), page.inner_text('#panelBody')
    page.keyboard.press('Escape')
    page.evaluate('localStorage.removeItem("fleecefallMarket")')
    page.goto(ff + '?wallsheep')
    page.wait_for_function('window.fleecefall && fleecefall.wallsheep.loaded && fleecefall.wallsheep.read()?.state === "unavailable"')
    print('WallSheep opens only by choice, loads market code on arrival, and tells live, stale and unavailable prices truthfully')

    # Captions and diagnostics from Settings; hiding WallSheep takes the player home.
    page.keyboard.press('Escape')
    page.click('[data-act="settings"]')
    page.click('[data-key="captions"]')
    page.click('[data-key="diagnostics"]')
    assert page.evaluate('[fleecefall.save.settings.captions, fleecefall.save.settings.diagnostics]') == [True, True]
    page.click('[data-act="diagnostics"]')
    page.wait_for_function('document.querySelector("#panelTitle").textContent === "Diagnostics report"')
    rep = page.evaluate('fleecefall.diagnostics().report()')
    assert rep['timing']['playableMs'] > 0 and rep['frames']['frames'] > 10, rep
    assert MINT not in json.dumps(rep) and 'wallet' not in json.dumps(rep).lower()
    snap(page, 'diagnostics')
    page.click('[data-act="settings"]')
    page.click('[data-act="wallsheepOff"]')
    page.wait_for_function('fleecefall.where === "home" && !fleecefall.save.flags.includes("wallsheep")')
    page.keyboard.press('m')
    page.wait_for_selector('#starmap:not([hidden])')
    page.evaluate('fleecefall.map.pick("sky")')
    # A caption lives 2.3 s; a slow first frame in a new hub can outlast it, so
    # keep every caption shown instead of reading the box afterwards.
    page.evaluate('''() => {
      window.cuesSeen = [];
      new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => cuesSeen.push(n.textContent)))).observe(document.querySelector('#cues'), { childList: true });
    }''')
    page.click('#mapCard [data-warp="sky"]')
    page.wait_for_function('cuesSeen.some((c) => c.includes("Rocket launch"))')
    print('Sound captions show on screen; diagnostics report load and frame times; WallSheep hides again')

    # Offline: the chip says so, play goes on, and a reload still opens the game.
    page.evaluate('navigator.serviceWorker.ready.then(() => new Promise((r) => setTimeout(r, 1500)))')
    ctx.set_offline(True)
    page.wait_for_selector('#netChip:not([hidden])')
    assert 'Offline' in page.inner_text('#netChip')
    page.goto(ff)
    page.wait_for_function('window.fleecefall && !fleecefall.opening', timeout=60000)
    assert page.evaluate('fleecefall.save.flags.includes("tutorial")')
    ctx.set_offline(False)
    page.wait_for_function('document.querySelector("#netChip")?.textContent.includes("Back online")')
    print('Offline: the island reloads from this device and says when the network is back')
    errors = [e for e in errors if 'ERR_INTERNET_DISCONNECTED' not in e and 'ERR_FAILED' not in e]
    assert not errors, errors
    ctx.close()

    # 13. Playing together (L4, F5, F6, G2, Loomworks), against a local Live
    # Flock: the age question, goals with a server-checked claim, season cups,
    # visiting and liking a friend's island, and a Loomworks room with text and
    # a focus block. Two adult pilots and one who hasn't declared an age.
    dev = subprocess.Popen(['node', os.path.join(root, 'live-flock', 'testing', 'dev-server.mjs'), '8798', '3', '1'], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
    try:
        live = json.loads(dev.stdout.readline())
        a, b, c = live['pilots']

        def online(pilot, viewport={'width': 1280, 'height': 720}):
            x = browser.new_context(viewport=viewport)
            x.add_init_script('globalThis.FLEECEFALL_SERVER = ' + json.dumps(live['endpoint']) + '; sessionStorage.setItem("rsPilotSession", ' + json.dumps(pilot['session']) + ')')
            p = x.new_page()
            return x, p, watch(p)

        def ready(page):
            boot(page)
            page.wait_for_function('fleecefall.opening')
            page.keyboard.press('Escape')
            page.wait_for_function('!fleecefall.opening')
            finish_tutorial(page)
            page.wait_for_function('fleecefall.online.state.status === "synced" && !fleecefall.save.wool.pending.length', timeout=30000)

        ctx, page, errors = online(a)
        ready(page)
        # together.js loads only on first use (K2).
        assert not page.evaluate('performance.getEntriesByType("resource").some(e => e.name.includes("together.js"))')
        page.keyboard.press('Escape')
        page.click('[data-act=goals]')
        page.wait_for_selector('.goals .goal')
        assert page.locator('.goals').first.locator('.goal').count() == 3
        assert page.locator('[data-act=goal-claim]').count() == 0
        # Two goals a week: the ten-finish one (F7) and one from the pool.
        week = page.locator('.goals').nth(1)
        assert week.locator('.goal').count() == 2 and 'Finish 10 games' in week.inner_text(), week.inner_text()
        # Five gold finishes, one per district, sent the way a game sends them.
        page.evaluate('''() => { for (const ref of ["fleece-speed/sprint", "cloud-court/rally", "comet-wing/loop", "lyras-lantern/glow", "snooker/frame"])
            fleecefall.online.cloud.finish(ref, { tier: 3, time: 60000 }); return fleecefall.online.cloud.flush(); }''')
        page.wait_for_function('!fleecefall.save.wool.pending.length', timeout=30000)
        page.click('[data-act=goals]')
        page.wait_for_selector('[data-act=goal-claim]')
        before = page.evaluate('fleecefall.save.wool.server.balance')
        snap(page, 'goals')
        ready_n = page.locator('[data-act=goal-claim]').count()
        assert ready_n >= 3, ready_n
        page.click('[data-act=goal-claim-all]' if ready_n > 1 else '[data-act=goal-claim]')
        page.wait_for_selector('.okNote')
        page.wait_for_function(f'fleecefall.save.wool.server.balance >= {before} + 15000')
        assert page.locator('.goal.claimed').count() >= 3
        print('Goals: today\'s three from the server, finishes counted, claims paid through the ledger')
        # Season cups: the five finishes were in this season's cup games, or not.
        page.click('[data-act=cups]')
        page.wait_for_selector('.cups .cup')
        assert page.locator('.cups .cup').count() == 5
        snap(page, 'cups')
        print('Season cups: five districts with this season\'s cup games')

        # A friend's island: B builds nothing but syncs; A visits and likes it.
        ctx2, page2, errors2 = online(b)
        ready(page2)
        page.evaluate(f'fleecefall.online.call("friend-add", {{ code: {json.dumps(b["code"])} }})')
        page2.evaluate(f'fleecefall.online.call("friend-add", {{ code: {json.dumps(a["code"])} }})')
        page.click('#panelClose')
        page.keyboard.press('Escape')
        page.click('[data-act=flock]')
        page.wait_for_selector('.people [data-act=island-visit]')
        page.click('.people [data-act=island-visit]')
        page.wait_for_function('fleecefall.where === "visit"')
        page.wait_for_selector('#panel', state='hidden')
        snap(page, 'visit')
        # Walk up to their pilot and like the island.
        host = page.evaluate('(() => { const h = fleecefall.visitHost(); return [h.x, h.z]; })()')
        page.evaluate(f'fleecefall.teleport({host[0] + 1.2}, 0.3, {host[1]})')
        page.wait_for_selector('#prompt:not([hidden])')
        assert 'Like' in page.inner_text('#prompt'), page.inner_text('#prompt')
        page.keyboard.press('e')
        page.wait_for_selector('.likeRow .tag.gold')
        assert '1' in page.inner_text('.likes')
        page.click('[data-act=home]')
        page.wait_for_function('fleecefall.where === "home"')
        page2.keyboard.press('Escape')
        page2.click('[data-act=shelf]')
        page2.click('[data-act=island-stats]')
        page2.wait_for_selector('.statGrid')
        assert page2.locator('.people li').count() == 1
        print('Island visits: a friend\'s island built from the server\'s records, a like, and the owner\'s visitor list')

        # Loomworks: A makes a room, B joins by code, text both ways, a focus block.
        page.keyboard.press('Escape')
        page.click('[data-act=loom]')
        page.fill('#loomName', 'Study table')
        page.click('form[data-form=loom-create] [type=submit]')
        page.wait_for_selector('#loomRoom')
        page.wait_for_function('document.querySelector("#loomName").textContent === "Study table"')
        code = page.evaluate('fleecefall.online.call("loom-rooms").then(r => r.body.rooms[0].code)')
        page2.click('#panelClose')
        page2.keyboard.press('Escape')
        page2.click('[data-act=loom]')
        page2.fill('#loomCode', code)
        page2.click('form[data-form=loom-join] [type=submit]')
        page2.wait_for_selector('#loomRoom')
        page2.fill('#loomText', 'Hello from B')
        page2.press('#loomText', 'Enter')
        page2.wait_for_selector('.loomLog li.mine')
        page.fill('#loomText', 'Hi B, starting a block')
        page.press('#loomText', 'Enter')
        page.wait_for_function('document.querySelectorAll(".loomLog li").length >= 2')
        assert 'Hello from B' in page.inner_text('.loomLog')
        page.click('[data-act=loom-focus][data-min="25"]')
        page.wait_for_selector('.focusClock')
        assert page.locator('#loomMembers li').count() == 2
        assert page.locator('[data-act=loom-kick]').count() == 1, 'the owner can remove a member'
        assert page.locator('#loomPins form').count() == 1, 'adults can pin links'
        snap(page, 'loomworks')
        print('Loomworks: a room by code, text both ways, members, owner tools and a focus block')
        # Leaving needs a second press.
        page2.click('#panelClose')
        page2.keyboard.press('Escape')
        page2.click('[data-act=loom]')
        page2.click('[data-act=loom-open]')
        page2.wait_for_selector('#loomRoom')
        page2.click('[data-act=loom-leave]')
        page2.wait_for_function('document.querySelector("[data-act=loom-leave]").textContent.includes("again")')
        assert page2.locator('#loomRoom').count() == 1
        # The confirmation lasts ten seconds. A click waits for several drawn
        # frames, and with two games drawing in software a slow runner's
        # second press can land after the ten seconds and only ask again;
        # every Playwright wait also takes several trips to a busy page. So
        # the page waits for itself: it presses again every 4 s while the
        # button is still there, until the note shows (90 s at most).
        page2.click('[data-act=loom-leave]')
        page2.evaluate('''() => new Promise((done, fail) => {
          const t0 = Date.now();
          const look = () => {
            if (document.querySelector(".okNote")) return done();
            if (Date.now() - t0 > 90000) return fail(new Error("never left the room"));
            document.querySelector("[data-act=loom-leave]")?.click();
            setTimeout(look, 4000);
          };
          setTimeout(look, 4000);
        })''')
        page2.wait_for_selector('.okNote')
        assert not errors, errors
        assert not errors2, errors2
        ctx.close()
        ctx2.close()
    finally:
        dev.kill()

    # 11. Languages (J7, J8): a Portuguese browser gets European Portuguese from
    # the first caption; the setting switches at once and sticks.
    ctx = browser.new_context(viewport={'width': 1280, 'height': 720}, locale='pt-PT')
    page = ctx.new_page()
    errors = watch(page)
    boot(page)
    page.wait_for_function('fleecefall.opening')
    assert page.evaluate('document.documentElement.lang') == 'pt-PT'
    page.wait_for_function('document.querySelector("#caption").textContent.includes("Fleece") || document.querySelector("#caption").textContent.includes("Velo")')
    assert 'Velo' in page.inner_text('#caption'), page.inner_text('#caption')
    assert page.inner_text('#skip').startswith('Saltar')
    page.keyboard.press('Escape')
    page.wait_for_function('!fleecefall.opening')
    page.wait_for_function('document.querySelector("#teach").textContent.includes("Anda")')
    finish_tutorial(page)
    page.keyboard.press('Escape')
    page.wait_for_selector('#panel:not([hidden])')
    assert page.inner_text('#panelTitle') == 'Em pausa'
    page.click('[data-act="settings"]')
    assert page.inner_text('#panelTitle') == 'Definições'
    snap(page, 'settings-pt')
    page.click('[data-act="help"]')
    assert page.inner_text('#panelTitle') == 'Como jogar'
    page.click('[data-act="settings"]')
    page.select_option('#lang', 'en')
    page.wait_for_function('document.querySelector("#panelTitle").textContent === "Settings"')
    assert page.evaluate('[fleecefall.language, fleecefall.save.settings.language, document.documentElement.lang]') == ['en', 'en', 'en']
    assert page.get_attribute('#pauseBtn', 'aria-label') == 'Pause menu'
    page.reload()
    page.wait_for_function('window.fleecefall && !fleecefall.opening')
    assert page.evaluate('fleecefall.language') == 'en', 'the choice beats the browser language'
    page.keyboard.press('Escape')
    page.click('[data-act="settings"]')
    page.select_option('#lang', '')
    page.wait_for_function('document.querySelector("#panelTitle").textContent === "Definições"')
    assert page.evaluate('fleecefall.save.settings.language') is None
    print('European Portuguese from the first caption; the language setting switches at once and sticks')
    assert not errors, errors
    ctx.close()

    # 12. WallSheep (H1, H2): opt-in, market code only on arrival, truthful
    # states, venues as outside links. Then captions (J6), diagnostics (K6),
    # the network chip and an offline reload (K5).
    MINT = '2jw72Az3i6TqcGcFcd61ZB1JtmpKCHrKjpt7udajpump'
    feed = {'mode': 'live'}
    pool = {'chainId': 'solana', 'dexId': 'raydium', 'pairAddress': 'P' * 44, 'baseToken': {'address': MINT},
            'priceUsd': '0.0123', 'priceChange': {'h1': 0.5, 'h24': -3.2}, 'liquidity': {'usd': 51234},
            'volume': {'h24': 9100}, 'marketCap': 1230000, 'txns': {'h24': {'buys': 40, 'sells': 31}}}

    def dex(route):
        if feed['mode'] == 'live':
            route.fulfill(status=200, content_type='application/json', body=json.dumps([pool]), headers={'access-control-allow-origin': '*'})
        else:
            route.abort()
    ctx = browser.new_context(viewport={'width': 1280, 'height': 720})
    ctx.route('https://api.dexscreener.com/**', dex)
    page = ctx.new_page()
    errors = watch(page)
    asked = []
    page.on('request', lambda r: asked.append(r.url))
    boot(page)
    page.wait_for_function('fleecefall.opening')
    page.keyboard.press('Escape')
    page.wait_for_function('!fleecefall.opening')
    finish_tutorial(page)
    assert not [u for u in asked if 'market.js' in u or 'dexscreener' in u], 'no market code before WallSheep'
    page.keyboard.press('m')
    page.wait_for_selector('#starmap:not([hidden])')
    page.evaluate('fleecefall.map.pick("wallsheep")')
    assert 'Opt-in' in page.inner_text('[data-place="wallsheep"]')
    assert page.locator('#mapCard [data-go="wallsheep"]').count() == 0, 'no way in before opting in'
    snap(page, 'wallsheep-gate')
    page.click('#mapCard [data-act-map="wallsheepOn"]')
    page.wait_for_selector('#mapCard [data-warp="wallsheep"]')
    assert 'wallsheep' in page.evaluate('fleecefall.save.flags')
    page.click('#mapCard [data-warp="wallsheep"]')
    page.wait_for_function('fleecefall.where === "wallsheep" && fleecefall.wallsheep.loaded')
    page.wait_for_function('fleecefall.wallsheep.read()?.state === "live"')
    assert [u for u in asked if 'market.js' in u], 'market code loads on arrival'
    page.evaluate('fleecefall.teleport(0, 0.2, -4.0)')
    page.wait_for_selector('#prompt:not([hidden])')
    assert 'market' in page.inner_text('#prompt').lower()
    page.keyboard.press('e')
    page.wait_for_selector('#panelBody [data-state="live"]')
    body = page.inner_text('#panelBody')
    assert '0.0123' in body and 'Live' in body and 'never asks for a wallet' in body, body
    snap(page, 'wallsheep-market')
    page.keyboard.press('Escape')
    snap(page, 'wallsheep')
    # The pump.fun building: an outside link in a new tab, nothing more.
    yaw = math.atan2(6.5, 4 - 3.5)
    page.evaluate(f'fleecefall.teleport({-6.5 + math.sin(yaw) * 2.6}, 0.2, {3.5 + math.cos(yaw) * 2.6})')
    page.wait_for_function('document.querySelector("#prompt:not([hidden])")?.textContent.includes("pump.fun")')
    page.keyboard.press('e')
    page.wait_for_selector('#panelBody a[target="_blank"]')
    link = page.eval_on_selector('#panelBody a[target="_blank"]', 'a => [a.href, a.rel]')
    assert link[0] == 'https://pump.fun/coin/' + MINT and 'noopener' in link[1], link
    assert MINT in page.inner_text('#panelBody')
    page.keyboard.press('Escape')
    # An old reading with the feed down shows as stale; with nothing saved, unavailable.
    feed['mode'] = 'down'
    page.evaluate('() => { const s = JSON.parse(localStorage.fleecefallMarket); s.at -= 3 * 3600e3; localStorage.fleecefallMarket = JSON.stringify(s) }')
    page.goto(ff + '?wallsheep')
    page.wait_for_function('window.fleecefall && fleecefall.where === "wallsheep" && fleecefall.wallsheep.loaded')
    page.wait_for_function('fleecefall.wallsheep.read()?.state === "stale"')
    page.evaluate('fleecefall.teleport(0, 0.2, -4.0)')
    page.wait_for_selector('#prompt:not([hidden])')
    page.keyboard.press('e')
    page.wait_for_selector('#panelBody [data-state="stale"]')
    assert '3 h ago' in page.inner_text('#panelBody'), page.inner_text('#panelBody')
    page.keyboard.press('Escape')
    page.evaluate('localStorage.removeItem("fleecefallMarket")')
    page.goto(ff + '?wallsheep')
    page.wait_for_function('window.fleecefall && fleecefall.wallsheep.loaded && fleecefall.wallsheep.read()?.state === "unavailable"')
    print('WallSheep opens only by choice, loads market code on arrival, and tells live, stale and unavailable prices truthfully')

    # Captions and diagnostics from Settings; hiding WallSheep takes the player home.
    page.keyboard.press('Escape')
    page.click('[data-act="settings"]')
    page.click('[data-key="captions"]')
    page.click('[data-key="diagnostics"]')
    assert page.evaluate('[fleecefall.save.settings.captions, fleecefall.save.settings.diagnostics]') == [True, True]
    page.click('[data-act="diagnostics"]')
    page.wait_for_function('document.querySelector("#panelTitle").textContent === "Diagnostics report"')
    rep = page.evaluate('fleecefall.diagnostics().report()')
    assert rep['timing']['playableMs'] > 0 and rep['frames']['frames'] > 10, rep
    assert MINT not in json.dumps(rep) and 'wallet' not in json.dumps(rep).lower()
    snap(page, 'diagnostics')
    page.click('[data-act="settings"]')
    page.click('[data-act="wallsheepOff"]')
    page.wait_for_function('fleecefall.where === "home" && !fleecefall.save.flags.includes("wallsheep")')
    page.keyboard.press('m')
    page.wait_for_selector('#starmap:not([hidden])')
    page.evaluate('fleecefall.map.pick("sky")')
    # A caption lives 2.3 s; a slow first frame in a new hub can outlast it, so
    # keep every caption shown instead of reading the box afterwards.
    page.evaluate('''() => {
      window.cuesSeen = [];
      new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => cuesSeen.push(n.textContent)))).observe(document.querySelector('#cues'), { childList: true });
    }''')
    page.click('#mapCard [data-warp="sky"]')
    page.wait_for_function('cuesSeen.some((c) => c.includes("Rocket launch"))')
    print('Sound captions show on screen; diagnostics report load and frame times; WallSheep hides again')

    # Offline: the chip says so, play goes on, and a reload still opens the game.
    page.evaluate('navigator.serviceWorker.ready.then(() => new Promise((r) => setTimeout(r, 1500)))')
    ctx.set_offline(True)
    page.wait_for_selector('#netChip:not([hidden])')
    assert 'Offline' in page.inner_text('#netChip')
    page.goto(ff)
    page.wait_for_function('window.fleecefall && !fleecefall.opening', timeout=60000)
    assert page.evaluate('fleecefall.save.flags.includes("tutorial")')
    ctx.set_offline(False)
    page.wait_for_function('document.querySelector("#netChip")?.textContent.includes("Back online")')
    print('Offline: the island reloads from this device and says when the network is back')
    errors = [e for e in errors if 'ERR_INTERNET_DISCONNECTED' not in e and 'ERR_FAILED' not in e]
    assert not errors, errors
    ctx.close()

    # 13. Playing together (L4, F5, F6, G2, Loomworks), against a local Live
    # Flock: the age question, goals with a server-checked claim, season cups,
    # visiting and liking a friend's island, and a Loomworks room with text and
    # a focus block. Two adult pilots and one who hasn't declared an age.
    dev = subprocess.Popen(['node', os.path.join(root, 'live-flock', 'testing', 'dev-server.mjs'), '8798', '3', '1'], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
    try:
        live = json.loads(dev.stdout.readline())
        a, b, c = live['pilots']

        def online(pilot, viewport={'width': 1280, 'height': 720}):
            x = browser.new_context(viewport=viewport)
            x.add_init_script('globalThis.FLEECEFALL_SERVER = ' + json.dumps(live['endpoint']) + '; sessionStorage.setItem("rsPilotSession", ' + json.dumps(pilot['session']) + ')')
            p = x.new_page()
            return x, p, watch(p)

        def ready(page):
            boot(page)
            page.wait_for_function('fleecefall.opening')
            page.keyboard.press('Escape')
            page.wait_for_function('!fleecefall.opening')
            finish_tutorial(page)
            page.wait_for_function('fleecefall.online.state.status === "synced" && !fleecefall.save.wool.pending.length', timeout=30000)

        ctx, page, errors = online(a)
        ready(page)
        # together.js loads only on first use (K2).
        assert not page.evaluate('performance.getEntriesByType("resource").some(e => e.name.includes("together.js"))')
        page.keyboard.press('Escape')
        page.click('[data-act=goals]')
        page.wait_for_selector('.goals .goal')
        assert page.locator('.goals').first.locator('.goal').count() == 3
        assert page.locator('[data-act=goal-claim]').count() == 0
        # Two goals a week: the ten-finish one (F7) and one from the pool.
        week = page.locator('.goals').nth(1)
        assert week.locator('.goal').count() == 2 and 'Finish 10 games' in week.inner_text(), week.inner_text()
        # Five gold finishes, one per district, sent the way a game sends them.
        page.evaluate('''() => { for (const ref of ["fleece-speed/sprint", "cloud-court/rally", "comet-wing/loop", "lyras-lantern/glow", "snooker/frame"])
            fleecefall.online.cloud.finish(ref, { tier: 3, time: 60000 }); return fleecefall.online.cloud.flush(); }''')
        page.wait_for_function('!fleecefall.save.wool.pending.length', timeout=30000)
        page.click('[data-act=goals]')
        page.wait_for_selector('[data-act=goal-claim]')
        before = page.evaluate('fleecefall.save.wool.server.balance')
        snap(page, 'goals')
        ready_n = page.locator('[data-act=goal-claim]').count()
        assert ready_n >= 3, ready_n
        page.click('[data-act=goal-claim-all]' if ready_n > 1 else '[data-act=goal-claim]')
        page.wait_for_selector('.okNote')
        page.wait_for_function(f'fleecefall.save.wool.server.balance >= {before} + 15000')
        assert page.locator('.goal.claimed').count() >= 3
        print('Goals: today\'s three from the server, finishes counted, claims paid through the ledger')
        # Season cups: the five finishes were in this season's cup games, or not.
        page.click('[data-act=cups]')
        page.wait_for_selector('.cups .cup')
        assert page.locator('.cups .cup').count() == 5
        snap(page, 'cups')
        print('Season cups: five districts with this season\'s cup games')

        # A friend's island: B builds nothing but syncs; A visits and likes it.
        ctx2, page2, errors2 = online(b)
        ready(page2)
        page.evaluate(f'fleecefall.online.call("friend-add", {{ code: {json.dumps(b["code"])} }})')
        page2.evaluate(f'fleecefall.online.call("friend-add", {{ code: {json.dumps(a["code"])} }})')
        page.click('#panelClose')
        page.keyboard.press('Escape')
        page.click('[data-act=flock]')
        page.wait_for_selector('.people [data-act=island-visit]')
        page.click('.people [data-act=island-visit]')
        page.wait_for_function('fleecefall.where === "visit"')
        page.wait_for_selector('#panel', state='hidden')
        snap(page, 'visit')
        # Walk up to their pilot and like the island.
        host = page.evaluate('(() => { const h = fleecefall.visitHost(); return [h.x, h.z]; })()')
        page.evaluate(f'fleecefall.teleport({host[0] + 1.2}, 0.3, {host[1]})')
        page.wait_for_selector('#prompt:not([hidden])')
        assert 'Like' in page.inner_text('#prompt'), page.inner_text('#prompt')
        page.keyboard.press('e')
        page.wait_for_selector('.likeRow .tag.gold')
        assert '1' in page.inner_text('.likes')
        page.click('[data-act=home]')
        page.wait_for_function('fleecefall.where === "home"')
        page2.keyboard.press('Escape')
        page2.click('[data-act=shelf]')
        page2.click('[data-act=island-stats]')
        page2.wait_for_selector('.statGrid')
        assert page2.locator('.people li').count() == 1
        print('Island visits: a friend\'s island built from the server\'s records, a like, and the owner\'s visitor list')

        # Loomworks: A makes a room, B joins by code, text both ways, a focus block.
        page.keyboard.press('Escape')
        page.click('[data-act=loom]')
        page.fill('#loomName', 'Study table')
        page.click('form[data-form=loom-create] [type=submit]')
        page.wait_for_selector('#loomRoom')
        page.wait_for_function('document.querySelector("#loomName").textContent === "Study table"')
        code = page.evaluate('fleecefall.online.call("loom-rooms").then(r => r.body.rooms[0].code)')
        page2.click('#panelClose')
        page2.keyboard.press('Escape')
        page2.click('[data-act=loom]')
        page2.fill('#loomCode', code)
        page2.click('form[data-form=loom-join] [type=submit]')
        page2.wait_for_selector('#loomRoom')
        page2.fill('#loomText', 'Hello from B')
        page2.press('#loomText', 'Enter')
        page2.wait_for_selector('.loomLog li.mine')
        page.fill('#loomText', 'Hi B, starting a block')
        page.press('#loomText', 'Enter')
        page.wait_for_function('document.querySelectorAll(".loomLog li").length >= 2')
        assert 'Hello from B' in page.inner_text('.loomLog')
        page.click('[data-act=loom-focus][data-min="25"]')
        page.wait_for_selector('.focusClock')
        assert page.locator('#loomMembers li').count() == 2
        assert page.locator('[data-act=loom-kick]').count() == 1, 'the owner can remove a member'
        assert page.locator('#loomPins form').count() == 1, 'adults can pin links'
        snap(page, 'loomworks')
        print('Loomworks: a room by code, text both ways, members, owner tools and a focus block')
        # Leaving needs a second press.
        page2.click('#panelClose')
        page2.keyboard.press('Escape')
        page2.click('[data-act=loom]')
        page2.click('[data-act=loom-open]')
        page2.wait_for_selector('#loomRoom')
        page2.click('[data-act=loom-leave]')
        page2.wait_for_function('document.querySelector("[data-act=loom-leave]").textContent.includes("again")')
        assert page2.locator('#loomRoom').count() == 1
        # The confirmation lasts ten seconds. A click waits for several drawn
        # frames, and with two games drawing in software the two clicks land
        # 6 s apart on two fast cores, so on a slow runner the second one can
        # arrive after the ten seconds and only ask again. When the note hasn't
        # come, press the button itself, well inside the fresh ten seconds,
        # and keep doing so; a press that wasn't needed only asks again.
        page2.click('[data-act=loom-leave]')
        for attempt in range(8):
            try:
                page2.wait_for_selector('.okNote', timeout=5000)
                break
            except Exception:
                if attempt == 7:
                    raise
                page2.evaluate('document.querySelector("[data-act=loom-leave]")?.click()')
        assert not errors, errors
        assert not errors2, errors2
        ctx.close()
        ctx2.close()

        # L4: a pilot who hasn't declared an age meets the question once.
        ctx3, page3, errors3 = online(c, {'width': 390, 'height': 844})
        ready(page3)
        page3.keyboard.press('Escape')
        page3.click('[data-act=flock]')
        page3.wait_for_selector('form[data-form=age]')
        snap(page3, 'age-question')
        page3.select_option('#ageMonth', '06')
        page3.select_option('#ageYear', '2015')
        page3.click('form[data-form=age] [type=submit]')
        page3.wait_for_function('document.querySelector("#panelTitle").textContent === "Flock features stay off"')
        r = page3.evaluate('fleecefall.online.call("age", { birth: "1990-01" }).then(r => r.body)')
        assert r['locked'] and r['age'] == 'under-16', r
        assert page3.evaluate('fleecefall.online.call("friends").then(r => r.body.error)') == 'age'
        assert page3.evaluate('fleecefall.online.state.status') == 'synced', 'saves keep working under 16'
        print('Age question: asked once, locked, and under-16 keeps the game and backup but not the Flock')
        assert not errors3, errors3
        ctx3.close()
    finally:
        dev.kill()

    # 14. Photo mode (J10): P pauses into a free camera with no HUD; filters,
    # frames and lens change the picture; the photo is a PNG of the frame with
    # its caption, saved only on Save; Esc steps back out to play.
    ctx = browser.new_context(viewport={'width': 1280, 'height': 720}, accept_downloads=True)
    page = ctx.new_page()
    errors = watch(page)
    boot(page)
    page.wait_for_function('fleecefall.opening')
    page.keyboard.press('Escape')
    page.wait_for_function('!fleecefall.opening')
    assert not page.locator('#photoBtn').is_visible(), 'no photo mode before the tutorial'
    finish_tutorial(page)
    assert not page.evaluate('performance.getEntriesByType("resource").some(e => e.name.includes("photo.js"))'), 'photo.js loads on first use'
    before = state(page)['p']
    page.keyboard.press('p')
    page.wait_for_selector('#photo:not([hidden]) .photoBar')
    assert not page.locator('#hud').is_visible(), 'the HUD hides'
    assert page.evaluate('document.activeElement.dataset.photo') == 'shot', 'focus starts on the shutter'
    cam0 = page.evaluate('fleecefall.photo && [fleecefall.photo.state.filter, 0]')
    page.keyboard.down('ArrowLeft')
    page.keyboard.down('w')
    page.wait_for_timeout(700)
    page.keyboard.up('ArrowLeft')
    page.keyboard.up('w')
    after = state(page)['p']
    assert abs(after['x'] - before['x']) + abs(after['z'] - before['z']) < 0.05, 'the sheep stays put while the camera moves'
    page.keyboard.press('c')
    page.keyboard.press('c')
    assert page.evaluate('fleecefall.photo.state.filter') == 2
    assert page.evaluate('document.querySelector("#view").style.filter') != ''
    page.keyboard.press('g')
    assert page.evaluate('fleecefall.photo.state.frame') == 1
    assert page.locator('.photoMask.postcard').count() == 1
    page.keyboard.press('h')
    assert not page.locator('.photoBar').is_visible(), 'buttons hide for a clean view'
    page.keyboard.press('q')
    page.wait_for_selector('.photoBar', state='visible')
    snap(page, 'photo-mode')
    page.keyboard.press('p')
    page.wait_for_selector('.photoShot img')
    size = page.evaluate('(() => { const i = document.querySelector(".photoShot img"); return [i.naturalWidth, i.naturalHeight]; })()')
    assert size[0] > 1280 * 0.9 and size[1] > 720, size
    # The picture is not blank: some pixels differ from the first one.
    varied = page.evaluate('''() => { const i = document.querySelector(".photoShot img"), c = document.createElement("canvas");
      c.width = 64; c.height = 64; const g = c.getContext("2d"); g.drawImage(i, 0, 0, 64, 64);
      const d = g.getImageData(0, 0, 64, 64).data; const set = new Set(); for (let k = 0; k < d.length; k += 16) set.add(d[k] >> 4 | (d[k + 1] >> 4) << 4 | (d[k + 2] >> 4) << 8); return set.size; }''')
    assert varied > 20, varied
    snap(page, 'photo-taken')
    with page.expect_download() as dl:
        page.click('[data-shot=save]')
    name = dl.value.suggested_filename
    assert name.startswith('fleecefall-home-') and name.endswith('.png'), name
    page.keyboard.press('Escape')
    page.wait_for_selector('.photoShot', state='detached')
    page.keyboard.press('Escape')
    page.wait_for_selector('#photo', state='hidden')
    assert page.locator('#hud').is_visible() and page.evaluate('document.querySelector("#view").style.filter') == ''
    page.keyboard.down('w')
    page.wait_for_timeout(600)
    page.keyboard.up('w')
    assert abs(state(page)['p']['x'] - after['x']) + abs(state(page)['p']['z'] - after['z']) > 0.3, 'play resumes'
    # From the pause menu too, and the filters' fallback matches canvas filters.
    page.keyboard.press('Escape')
    page.click('[data-act="photo"]')
    page.wait_for_selector('#photo:not([hidden]) .photoBar')
    page.click('[data-photo="done"]')
    page.wait_for_selector('#photo', state='hidden')
    assert not errors, errors
    ctx.close()
    print('Photo mode: free camera, filters, frames, a PNG saved on request, and back to play')

    # 15. L2: the Content-Security-Policy, switched on. The opening, tutorial,
    # builder, star map, a hub, photo mode and WallSheep's feed all run with
    # no violation. Waits poll with evaluate(), which the CSP doesn't block.
    def until(page, js, ms=60000):
        for _ in range(ms // 200):
            if page.evaluate(js):
                return
            page.wait_for_timeout(200)
        raise AssertionError('timed out: ' + js)
    ctx = browser.new_context(viewport={'width': 1280, 'height': 720}, bypass_csp=False)
    ctx.route('https://api.dexscreener.com/**', dex)
    feed['mode'] = 'live'
    page = ctx.new_page()
    errors = watch(page)
    page.add_init_script('window.__csp = []; addEventListener("securitypolicyviolation", e => __csp.push(e.violatedDirective + " " + e.blockedURI))')
    page.goto(ff)
    until(page, 'window.fleecefall && fleecefall.opening')
    page.keyboard.press('Escape')
    until(page, '!fleecefall.opening')
    for x, y, z, step in [(-3.8, 0, 2.8, 'jump'), (3.6, 1.1, 3.6, 'jet'), (-1.6, 4.1, 6.0, 'repair')]:
        page.evaluate(f'fleecefall.teleport({x},{y},{z})')
        until(page, f'fleecefall.tutorial === "{step}"')
    page.evaluate('fleecefall.teleport(0.8,0,1.6)')
    until(page, '!document.querySelector("#prompt").hidden')
    page.keyboard.press('e')
    until(page, 'fleecefall.save.flags.includes("tutorial")')
    page.keyboard.press('b')
    until(page, '!document.querySelector("#builder").hidden')
    page.click('[data-piece="pine"]')
    assert page.evaluate('fleecefall.builder.placeAt(2, -3)')
    page.click('#buildDone')
    page.keyboard.press('p')
    until(page, '!!document.querySelector("#photo:not([hidden]) .photoBar")')
    page.keyboard.press('p')
    until(page, '!!document.querySelector(".photoShot img")')
    page.keyboard.press('Escape')
    page.keyboard.press('Escape')
    page.keyboard.press('m')
    until(page, '!document.querySelector("#starmap").hidden')
    page.evaluate('fleecefall.map.pick("wallsheep")')
    page.click('#mapCard [data-act-map="wallsheepOn"]')
    page.click('#mapCard [data-warp="wallsheep"]')
    until(page, 'fleecefall.where === "wallsheep" && fleecefall.wallsheep.read()?.state === "live"')
    page.keyboard.press('m')
    until(page, '!document.querySelector("#starmap").hidden')
    page.evaluate('fleecefall.map.pick("speed")')
    page.click('#mapCard [data-warp="speed"]')
    until(page, 'fleecefall.where === "speed"')
    page.wait_for_timeout(1500)
    violations = page.evaluate('__csp')
    assert not violations, violations
    assert not errors, errors
    ctx.close()
    print('Content-Security-Policy on: opening, tutorial, builder, photo mode, WallSheep and a hub run with no violation')

    browser.close()
print('Fleecefall passed')
