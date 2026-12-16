"""RocketSheep Fleecefall end to end: opening, tutorial, home island, builder,
star map, district hubs, classic share links, medal sync, old-save carry-over,
edge recovery and the phone layout. Serve the repository root, then run
python tests/fleecefall.py http://localhost:8021/"""
import json
import os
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
    assert 'Fix your rocket' in page.inner_text('#prompt')
    page.keyboard.press('e')
    page.wait_for_function('fleecefall.save.flags.includes("tutorial")')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'), args=['--enable-unsafe-swiftshader'])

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
    snap(page, 'builder')
    page.click('#buildDone')
    page.wait_for_selector('#builder', state='hidden')
    page.reload()
    page.wait_for_function('window.fleecefall && !fleecefall.opening')
    s = state(page)
    assert s['pieces'] == 2 and s['tutorial'] is None, s
    print('Builder buys, places, refunds on undo and keeps the island after a reload')

    # 3. Pause menu, settings and wardrobe.
    page.keyboard.press('Escape')
    page.wait_for_selector('#panel:not([hidden])')
    assert page.inner_text('#panelTitle') == 'Paused'
    page.click('[data-act="wardrobe"]')
    page.click('[data-act="pilot"][data-id="party"]')
    assert state(page)['sheep'] == 'party'
    assert page.locator('[data-act="pilot"][data-id="nova"]').is_disabled(), 'uncaught sheep stay locked'
    page.keyboard.press('Escape')
    page.wait_for_selector('#panel', state='hidden')
    print('Pause menu and wardrobe work')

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
    assert page.locator('.pin').count() == 9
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
    browser.close()
print('Fleecefall passed')
