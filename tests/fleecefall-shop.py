"""RocketSheep Fleecefall's island shop (F3, F4, F9, F10) passport (D7, T30) and star-map search with guided flight (D5): rocket parts, outfits,
gear, the forge and the garage, bought with guest Wool, fitted, shown on the
rocket and the pilot, and kept after a reload. Serve the repository root, then
run python tests/fleecefall-shop.py http://localhost:8021/"""
import os
import sys
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8021/'
ff = base + 'fleecefall/'
shots = os.getenv('SHOTS')
if shots:
    os.makedirs(shots, exist_ok=True)


def snap(page, name):
    if shots:
        page.screenshot(path=os.path.join(shots, name + '.png'))


def act(page, selector):
    page.click('#panelBody ' + selector)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'), args=['--enable-unsafe-swiftshader'])
    ctx = browser.new_context(bypass_csp=True, viewport={'width': 1280, 'height': 800})
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errors.append(m.text))
    page.set_default_timeout(60000)
    page.goto(ff)
    page.wait_for_function('window.fleecefall && fleecefall.opening')
    page.keyboard.press('Escape')
    page.wait_for_function('!fleecefall.opening')
    page.keyboard.press('Escape')
    page.click('[data-act="skipTutorial"]')
    page.wait_for_function('fleecefall.save.flags.includes("tutorial")', timeout=90000)
    page.evaluate('fleecefall.save.wool.local = 400000')

    # The pause menu opens the shop on its rocket tab.
    page.keyboard.press('Escape')
    page.wait_for_selector('#panel:not([hidden])')
    page.click('[data-act="shop"]')
    page.wait_for_selector('[data-act="shop-tab"][data-tab="rocket"][aria-selected="true"]')
    assert page.inner_text('#panelTitle') == 'Island shop'
    assert '1,000,000 $YHWH' in page.inner_text('#panelBody'), 'Aureus keeps its holding check'
    before = page.evaluate('fleecefall.looks().rocket')
    act(page, '[data-item="rocket/hull/chrome"]')
    page.wait_for_function('fleecefall.save.rocket.owned.includes("hull/chrome")')
    act(page, '[data-act="shop-fit"][data-slot="hull"][data-id="chrome"]')
    act(page, '[data-item="rocket/wings/delta"]')
    page.wait_for_function('fleecefall.save.rocket.owned.includes("wings/delta")')
    act(page, '[data-act="shop-fit"][data-slot="wings"][data-id="delta"]')
    act(page, '[data-item="rocket/engine/nova"]')
    act(page, '[data-act="shop-fit"][data-slot="engine"][data-id="nova"]')
    act(page, '[data-act="shop-paint"][data-paint="#4fb4ff"]')
    page.wait_for_function('fleecefall.save.rocket.fitted.engine === "nova" && fleecefall.save.rocket.paint === "#4fb4ff"')
    assert page.evaluate('fleecefall.looks().rocket') > before, 'the parts show on the rocket'
    wool = page.evaluate('fleecefall.save.wool.local')
    assert wool == 400000 - 20000 - 15000 - 120000, wool
    snap(page, 'shop-rocket')
    print('Rocket parts are bought for Wool, fitted and shown on the rocket')

    # Outfits fit every pilot and show on the sheep.
    act(page, '[data-act="shop-tab"][data-tab="outfits"]')
    act(page, '[data-item="outfit/helmet/crown"]')
    page.wait_for_function('fleecefall.save.pilot.wardrobe.includes("helmet/crown")')
    act(page, '[data-act="shop-fit"][data-slot="helmet"][data-id="crown"]')
    act(page, '[data-item="outfit/suit/cape"]')
    act(page, '[data-act="shop-fit"][data-slot="suit"][data-id="cape"]')
    page.wait_for_function('fleecefall.save.pilot.outfit.suit === "cape"')
    assert page.evaluate('fleecefall.looks().outfit') > 0
    snap(page, 'shop-outfits')
    print('Outfits are bought, worn and shown on the pilot')

    # A purchase it can't afford says how much is missing and charges nothing.
    act(page, '[data-act="shop-tab"][data-tab="rocket"]')
    page.evaluate('fleecefall.save.wool.local = 1000')
    # The button is aria-disabled (still focusable and pressable, so it can say why).
    page.click('#panelBody [data-item="rocket/hull/golden"]', force=True)
    page.wait_for_selector('#toasts :text("more Wool")')
    assert page.evaluate('fleecefall.save.wool.local') == 1000
    page.evaluate('fleecefall.save.wool.local = 200000')

    # Gear store, forge upgrades and the garage.
    act(page, '[data-act="shop-tab"][data-tab="gear"]')
    act(page, '[data-item="gear/comet-runners/1"]')
    page.wait_for_function('fleecefall.save.kit.worn.boots === "comet-runners"')
    act(page, '[data-act="shop-tab"][data-tab="forge"]')
    act(page, '[data-item="gear/comet-runners/2"]')
    page.wait_for_function('fleecefall.save.kit.gear["comet-runners"] === 2')
    act(page, '[data-item="gear/halo-shield/1"]')
    page.wait_for_function('fleecefall.save.kit.worn.shield === "halo-shield"')
    snap(page, 'shop-forge')
    act(page, '[data-act="shop-tab"][data-tab="garage"]')
    act(page, '[data-item="vehicle/puff"]')
    page.wait_for_function('!!fleecefall.save.garage.vehicles.puff')
    act(page, '[data-item="part/puff/0/1"]')
    page.wait_for_function('fleecefall.save.garage.vehicles.puff.rank[0] === 1')
    act(page, '[data-act="shop-drive"][data-key="puff"]')
    page.wait_for_function('fleecefall.save.garage.active.street === "puff"')
    snap(page, 'shop-garage')
    print('Gear is bought, forged to rank 2 and worn; a vehicle and a part are bought in the garage')

    # Everything stays after a reload, including the merge with the classic garage.
    page.reload()
    page.wait_for_function('window.fleecefall && !fleecefall.opening')
    s = page.evaluate('''() => ({ r: fleecefall.save.rocket, o: fleecefall.save.pilot.outfit, k: fleecefall.save.kit,
      puff: !!fleecefall.save.garage.vehicles.puff, active: fleecefall.save.garage.active.street, looks: fleecefall.looks() })''')
    assert s['r']['fitted'] == {'hull': 'chrome', 'wings': 'delta', 'engine': 'nova', 'trail': 'strawberry'}, s
    assert s['o']['helmet'] == 'crown' and s['o']['suit'] == 'cape', s
    assert s['k']['gear'] == {'comet-runners': 2, 'halo-shield': 1}, s
    assert s['puff'] and s['active'] == 'puff', s
    assert s['looks']['rocket'] > 0 and s['looks']['outfit'] > 0, s
    page.evaluate('fleecefall.teleport(0, 0, -5)')
    page.wait_for_timeout(1500)
    snap(page, 'shop-island')
    print('Parts, outfits, gear and vehicles survive a reload')

    # D5: search by activity on the star map, then a guided flight to the pad.
    page.keyboard.press('Escape') if page.locator('#panel:not([hidden])').count() else None
    page.keyboard.press('m')
    page.wait_for_selector('#starmap:not([hidden])')
    page.keyboard.press('/')
    assert page.evaluate('document.activeElement.id') == 'mapFind'
    page.keyboard.type('cinema')
    page.wait_for_selector('#mapFound button')
    assert page.evaluate('fleecefall.where') == 'home', 'typing never steers or closes the map'
    page.click('#mapFound button')
    page.wait_for_selector('#mapCard button.found')
    page.fill('#mapFind', 'tennis')
    page.wait_for_selector('#mapFound button')
    assert 'Cloud Court' in page.inner_text('#mapFound')
    snap(page, 'map-search')
    page.keyboard.press('Enter')
    page.wait_for_function('fleecefall.where === "sport" && fleecefall.guide()?.game === "cloud-court"', timeout=30000)
    page.wait_for_timeout(800)
    snap(page, 'guided-flight')
    page.evaluate('fleecefall.teleport(-7, 0, 2.5)')
    page.wait_for_function('fleecefall.guide() === null')
    page.keyboard.press('m')
    page.wait_for_selector('#starmap:not([hidden])')
    page.fill('#mapFind', 'outfits')
    page.wait_for_selector('#mapFound button')
    page.keyboard.press('Enter')
    page.wait_for_selector('[data-act="shop-tab"]')
    page.keyboard.press('Escape')
    print('Star map search finds places, panels and games, and a guided flight lands at the pad')

    # Portuguese, for a Portuguese browser.
    assert not errors, errors
    # A page that has done its part is closed before the next one opens. Every
    # open page keeps drawing its island, and a CI runner draws in software, so
    # three pages at once left the last one a third of the frames: its rocket
    # repair (44 frames at least) then took longer than the 90 seconds allowed.
    ctx.close()
    pt = browser.new_context(bypass_csp=True, viewport={'width': 1280, 'height': 800}, locale='pt-PT').new_page()
    pt.on('pageerror', lambda e: errors.append(str(e)))
    # Skipping the tutorial repairs the rocket on screen; a CI runner draws it in software.
    pt.set_default_timeout(60000)
    pt.goto(ff)
    pt.wait_for_function('window.fleecefall && fleecefall.opening')
    pt.keyboard.press('Escape')
    pt.wait_for_function('!fleecefall.opening')
    pt.keyboard.press('Escape')
    pt.click('[data-act="skipTutorial"]')
    pt.wait_for_function('fleecefall.save.flags.includes("tutorial")', timeout=90000)
    pt.keyboard.press('Escape')
    pt.click('[data-act="shop"]')
    pt.wait_for_selector('[data-act="shop-tab"]')
    assert pt.inner_text('#panelTitle') == 'Loja da ilha', pt.inner_text('#panelTitle')
    pt.click('[data-act="shop-tab"][data-tab="forge"]')
    assert 'Forja' in pt.inner_text('#panelBody')
    print('The shop speaks European Portuguese')
    pt.context.close()

    # D7 and T30: stamps, missions and eggs from the classic game come home once.
    old = '{"bag":{"credits":20,"pilots":[{"xp":70}]},"done":["passport-tennis","quest-rescue"]}'
    pp = browser.new_context(bypass_csp=True, viewport={'width': 1280, 'height': 800}).new_page()
    pp.on('pageerror', lambda e: errors.append(str(e)))
    pp.add_init_script("if (!localStorage.odyssey) localStorage.odyssey = '" + old + "'")
    pp.set_default_timeout(60000)
    pp.goto(ff)
    # A migrated save starts with the crash landing; skip it and the tutorial.
    pp.wait_for_function('window.fleecefall && fleecefall.opening')
    pp.keyboard.press('Escape')
    pp.wait_for_function('!fleecefall.opening')
    pp.keyboard.press('Escape')
    pp.click('[data-act="skipTutorial"]')
    pp.wait_for_function('fleecefall.save.flags.includes("tutorial")', timeout=90000)
    base_wool = pp.evaluate('fleecefall.save.wool.local')
    assert pp.evaluate('fleecefall.save.passport.stamps') == ['tennis'], 'the migrated stamp is the baseline'
    # Later, in the classic game: a new stamp and a secret egg.
    pp.evaluate("""() => { const o = JSON.parse(localStorage.odyssey); o.done.push("passport-surf", "egg2"); localStorage.odyssey = JSON.stringify(o); }""")
    pp.reload()
    pp.wait_for_function('window.fleecefall && fleecefall.save.passport.stamps.includes("surf")')
    gained = pp.evaluate('fleecefall.save.wool.local') - base_wool
    assert gained == 2500 + 3000, gained
    pp.reload()
    pp.wait_for_function('window.fleecefall && fleecefall.save')
    assert pp.evaluate('fleecefall.save.wool.local') - base_wool == gained, 'paid once'
    # The share link opens the passport straight away.
    pp.goto(ff + '?passport')
    pp.wait_for_selector('.passportTop')
    body = pp.inner_text('#panelBody')
    assert '1/22' in body and '2/12' in body and 'Starlight rescue' in body and '1/8' in body, body[:400]
    # Lowfold's Golden Bells have their stamps here too: none yet, each with its hint.
    assert '0/10\nGolden Bells' in body and 'Golden Bells of Lowfold' in body and 'Find all ten' in body and 'In the market square' in body, body
    assert pp.locator('#panelBody .stamps.wide .stamp').count() == 10 and pp.locator('#panelBody .stamps.wide .stamp.on').count() == 0
    assert pp.locator('.stamp.on').count() >= 3
    pp.screenshot(path=os.path.join(shots, 'passport.png')) if shots else None
    print('Passport: classic stamps, missions and eggs come home once, and the panel shows them')

    assert not errors, errors
    browser.close()
print('Fleecefall shop: all passed')
