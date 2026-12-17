"""Lowfold, the city at ground level (docs/fleecefall/lowfold.md): the star
map's Lowfold stop lands on the Skyport; the Groundlift drops the sheep into
free roam; walking, getting into a Hop car and driving work; Wool Express runs
to its results card, pays Wool as a guest and *Back to the streets* returns to
free roam where the job ended; Leave goes back up to the Skyport; the city
also loads in the CartoonSheep universe; and in each universe with roofs of
its own (CartoonSheep vaults, Hand of YHWH hips, The Real Sheep gables) the
sheep lands on a house roof, rings the bell on its ridge and walks down the
slope; and the player's own things work in the city: the car wears its garage
build and drives on its parts, worn boots make the sheep run faster, the chime
points the guide at a Golden Bell and the boost trails a flame. The city tells
its story, The Wool Run: Flint hails a newcomer, the guide leads to the story's
next job, a job is briefed over the radio and cut into by Sheep Devil, a medal
opens its chapter on the results and on the city's card, and Sheep Devil has a
word for a runner who walks up to Brimstone Mill. No page errors anywhere.
Serve the repository root, then run
python tests/fleecefall-lowfold.py http://localhost:8021/"""
import json
import os
import sys
import time
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8021/'
ff = base + 'fleecefall/'
shots = os.getenv('SHOTS')
if shots:
    os.makedirs(shots, exist_ok=True)


def wait(page, expr, timeout=90):
    """Poll an expression (the page's CSP refuses wait_for_function's eval)."""
    end = time.time() + timeout
    while time.time() < end:
        try:
            if page.evaluate(expr):
                return
        except Exception:
            pass
        time.sleep(0.25)
    raise AssertionError('timed out waiting for ' + expr)


def roof_y(kind, z):
    """How high the roof of the 32 x 15 m house at (-27, -143.5) stands at z:
    9.5 m to the eaves, the ridge along x (docs/fleecefall/lowfold.md)."""
    half, rise = 7.5, {'gable': 3.2, 'vault': 3.2, 'hip': 3.8}[kind]
    edge = max(0.0, half - abs(z + 143.5))
    if kind == 'hip':
        return 9.5 + rise * min(1.0, edge / half)
    u = 1 - min(1.0, edge / half)
    return 9.5 + rise * ((1 - u * u) if kind == 'vault' else (1 - u))


def snap(page, name):
    if shots:
        page.screenshot(path=os.path.join(shots, name + '.png'))


def watch(page):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errors.append(m.text))
    page.set_default_timeout(90000)
    return errors


def boot(page):
    page.goto(ff)
    wait(page, 'window.fleecefall !== undefined')
    wait(page, 'fleecefall.opening')
    page.keyboard.press('Escape')
    wait(page, '!fleecefall.opening')
    for x, y, z, step in [(-3.8, 0, 2.8, 'jump'), (3.6, 1.1, 3.6, 'jet'), (-1.6, 4.1, 6.0, 'repair')]:
        page.evaluate(f'fleecefall.teleport({x},{y},{z})')
        wait(page, f'fleecefall.tutorial === "{step}"')
    page.evaluate('fleecefall.teleport(0.8,0,1.6)')
    page.wait_for_selector('#prompt:not([hidden])')
    page.keyboard.press('e')
    wait(page, 'fleecefall.save.flags.includes("tutorial")')


def info(page):
    return page.evaluate('fleecefall.play.state && fleecefall.play.state.info')


def in_game(page, event):
    wait(page, f'fleecefall.play.state && fleecefall.play.state.event === "{event}" && !!fleecefall.play.state.info')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'), args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 1280, 'height': 720})
    errors = watch(page)
    boot(page)

    # The star map stop: the Skyport, with the Groundlift and the city's card.
    page.goto(ff + '?district=lowfold')
    wait(page, 'window.fleecefall !== undefined && fleecefall.where === "lowfold"')
    snap(page, 'skyport')
    page.evaluate('fleecefall.teleport(0, 0, -6.5)')
    wait(page, 'document.querySelector("#prompt") && document.querySelector("#prompt").textContent.includes("Groundlift")')
    page.keyboard.press('e')
    in_game(page, 'roam')
    page.evaluate('fleecefall.play.fast(4)')
    i = info(page)
    assert i['quarter'] == 'launch' and i['car'] is None, i
    assert i['universe'] == 'rocketsheep', i
    # A new pilot: the stock car and no gear.
    stock = i['own']
    assert stock['key'] == 'merino' and stock['grip'] == 1 and stock['tank'] == 1, stock
    assert i['perks']['worn'] == [] and i['perks']['run'] == 1, i['perks']
    # The Wool Run: only the premise is told, the crew wait by their jobs, Sheep
    # Devil stands at his mill, two red vans are out, and Flint hails the newcomer.
    story = i['story']
    assert story['count'] == 1 and story['next'] == 'first-run', story
    assert story['folk'] == ['flint', 'fernwick', 'brine', 'skippa', 'urze', 'devil'] and story['vans'] == 2, story
    wait(page, 'document.querySelector("#toasts").textContent.includes("Find me at the post depot")')
    assert 'Flint' in page.inner_text('#toasts')
    wait(page, 'document.querySelector("#play .pHint").textContent.includes("Post depot")')

    # Walk: the sheep moves.
    z0 = i['z']
    page.keyboard.down('KeyW')
    time.sleep(2)
    page.keyboard.up('KeyW')
    assert abs(info(page)['z'] - z0) > 1, info(page)
    snap(page, 'roam')

    # A Hop car at its rank: walk up, E gets in, W drives, E gets out once slow.
    page.evaluate('fleecefall.play.teleport(-8.5, -30)')
    time.sleep(0.5)
    page.keyboard.press('e')
    wait(page, 'fleecefall.play.state.info.car === "hop"')
    page.keyboard.down('KeyW')
    wait(page, 'fleecefall.play.state.info.speed > 5')
    page.keyboard.up('KeyW')
    snap(page, 'driving')
    page.keyboard.down('KeyS')
    wait(page, 'Math.abs(fleecefall.play.state.info.speed) < 2')
    page.keyboard.up('KeyS')
    page.keyboard.press('e')
    wait(page, 'fleecefall.play.state.info.car === null')

    # Wool Express from free roam's marker: E at the post depot starts the job.
    page.evaluate('fleecefall.play.teleport(27, 9.5)')
    wait(page, 'document.querySelector("#play .pHint").textContent.includes("parcels")')
    page.keyboard.press('e')
    in_game(page, 'wool-express')
    page.evaluate('fleecefall.play.fast(8)')
    # Flint briefs the run over the radio.
    assert 'SOCKS' in info(page)['story']['said'], info(page)['story']
    assert 'Flint' in page.inner_text('#toasts')
    wait(page, 'fleecefall.play.state.info.time > 0')
    assert info(page)['car'] == 'own'
    wool = page.evaluate('fleecefall.save.wool.local')
    for n, (x, z) in enumerate([(-8.5, 85), (75, -8.5), (116.5, 89), (33, -99.5), (-62.5, 23)], 1):
        page.evaluate(f'fleecefall.play.teleport({x}, {z + 3})')
        wait(page, f'fleecefall.play.state.info.n >= {n}')
        if n == 3:
            # Three doors in, Sheep Devil cuts in.
            wait(page, 'fleecefall.play.state.info.story.said.includes("lanolin")')
            assert 'Sheep Devil' in page.inner_text('#toasts')
    page.wait_for_selector('#panel:not([hidden]) [data-play="resume-event"]', timeout=30000)
    snap(page, 'results')
    # The results say what Flint makes of the run and tell the chapter it opened.
    card = page.inner_text('#panel')
    assert page.inner_text('#panel .storyLine').startswith('Flint'), card
    assert 'You are a runner now' in card, card
    assert 'The Wool Run · The first run' in card and 'Nobody leaves it' in card, card
    medal = page.evaluate('fleecefall.save.medals["lowfold/wool-express"]')
    assert medal and medal['tier'] >= 1, medal
    assert page.evaluate('fleecefall.save.wool.local') > wool, 'the job paid Wool'
    page.click('[data-play="resume-event"]')
    in_game(page, 'roam')
    i = info(page)
    assert abs(i['x'] - -62.5) < 3 and i['car'] == 'own', i
    # The story has moved on, and the guide with it: to Fernwick's lambs.
    assert i['story']['count'] == 2 and i['story']['next'] == 'park', i['story']
    wait(page, 'document.querySelector("#play .pHint").textContent.includes("Lamb pen")')

    # Leave: back up to the Skyport, with the city's card.
    page.evaluate('fleecefall.play.leave()')
    wait(page, '!fleecefall.play.state')
    assert page.evaluate('fleecefall.where') == 'lowfold'
    page.wait_for_selector('#panel:not([hidden]) [data-play-start="roam"]')
    # The card tells the story so far and how to open the next chapter.
    card = page.inner_text('#panel')
    assert 'The Wool Run' in card and '2 of 5 chapters' in card and 'Fernwick waits at the lamb pen' in card, card
    page.click('[data-play-tale]')
    page.wait_for_selector('#panel:not([hidden]) .storyChapter')
    tale = page.inner_text('#panel')
    assert 'Knock twice' in tale and 'parcels marked SOCKS' in tale and 'Nobody leaves it' in tale, tale
    assert 'six pedals' not in tale, 'a closed chapter is not told'
    assert page.locator('#panel .storyChapter.locked').count() == 3
    assert page.locator('#panel .storyChapter.locked [data-play-start="lamb-roundup"]').count() == 1
    snap(page, 'story')
    page.click('[data-play-card]')
    page.wait_for_selector('#panel:not([hidden]) [data-play-start="roam"]')

    # Another universe: the same city, restyled.
    page.goto(ff + '?universe=cartoonsheep')
    wait(page, 'window.fleecefall !== undefined')
    page.evaluate('fleecefall.play.start("lowfold", "ridge-stunts")')
    in_game(page, 'ridge-stunts')
    assert info(page)['universe'] == 'cartoonsheep', info(page)
    page.evaluate('fleecefall.play.fast(8)')
    wait(page, 'fleecefall.play.state.info.time > 0')
    snap(page, 'cartoonsheep-stunts')
    page.evaluate('fleecefall.play.leave()')

    # Each universe roofs the same houses its own way, and a roof is solid:
    # dropped over the long house at the top of Old Fold, the sheep lands on
    # its ridge under the Golden Bell there, then walks down the slope.
    for universe, kind in [('cartoonsheep', 'vault'), ('hand-of-yhwh', 'hip'), ('real-sheep', 'gable')]:
        if universe != 'cartoonsheep':
            page.goto(ff + '?universe=' + universe)
            wait(page, 'window.fleecefall !== undefined')
        page.evaluate('fleecefall.play.start("lowfold", "roam")')
        in_game(page, 'roam')
        i = info(page)
        assert i['universe'] == universe and i['kit']['roof'] == kind, i
        assert 'devil' in i['story']['folk'] and i['story']['vans'] == 2, i['story']
        page.evaluate('fleecefall.play.fast(8)')
        page.evaluate('fleecefall.play.teleport(-27, -143.5, 0, 16)')
        wait(page, 'fleecefall.play.state.info.grounded && fleecefall.play.state.info.y > 9')
        i = info(page)
        assert abs(i['y'] - roof_y(kind, -143.5)) < 0.05, (universe, i)
        wait(page, 'fleecefall.save.progress.lowfold.bells.includes(2)')
        assert info(page)['bells'] >= 1
        snap(page, universe + '-roof')
        page.evaluate('fleecefall.play.fast(1)')
        page.keyboard.down('KeyW')
        wait(page, 'fleecefall.play.state.info.z > -141.5')
        page.keyboard.up('KeyW')
        time.sleep(0.4)
        i = info(page)
        assert -141.5 < i['z'] < -136.2 and i['grounded'], (universe, i)
        assert abs(i['y'] - roof_y(kind, i['z'])) < 0.05, (universe, i, roof_y(kind, i['z']))
        page.evaluate('fleecefall.play.leave()')
    page.goto(ff + '?universe=rocketsheep')
    wait(page, 'window.fleecefall !== undefined')

    # Your own things. The pilot now owns parts for the Merino (the save),
    # has painted and winged it in the workshop (the classic garage's record)
    # and wears boots, a chime and fins.
    page.evaluate("""() => {
        const s = fleecefall.save;
        s.garage.vehicles.merino.rank = [3, 2, 3, 1, 2, 3];
        s.kit.gear = { 'comet-runners': 3, 'petal-bells': 2, 'storm-fins': 1 };
        s.kit.worn = { boots: 'comet-runners', chime: 'petal-bells', drive: 'storm-fins' };
        let old = {};
        try { old = JSON.parse(localStorage.getItem('odyssey') || '{}') || {}; } catch (e) {}
        old.bag = old.bag || {};
        old.bag.garage = old.bag.garage || {};
        old.bag.garage.cars = old.bag.garage.cars || {};
        old.bag.garage.cars.merino = { id: 0, paint: '#3258ff', accent: '#ffe12a', glow: '#ff359a', look: [2, 1, 1, 3, 3, 0, 2, 1, 2], tune: [0, 0, 0, 0, 0, 0], rank: [0, 0, 0, 0, 0, 0] };
        localStorage.setItem('odyssey', JSON.stringify(old));
    }""")
    page.evaluate('fleecefall.play.start("lowfold", "roam")')
    in_game(page, 'roam')
    i = info(page)
    own, perks = i['own'], i['perks']
    assert own['paint'] == '#3258ff' and own['look']['wing'] == 'split' and own['look']['glow'] == 'neon' and own['look']['finish'] == 'chrome', own
    assert own['top'] > stock['top'] * 1.05 and own['accel'] > stock['accel'] * 1.2 and own['grip'] > 1.1, (own, stock)
    assert abs(own['tank'] - 1.3) < 0.01 and abs(own['charge'] - 1.396 * 1.12) < 0.01, own
    assert perks['worn'] == ['comet-runners', 'petal-bells', 'storm-fins'] and abs(perks['run'] - 1.15) < 1e-9 and perks['chime'] == 60, perks
    # Boots: running is faster than bare hooves can go (9.6 m/s).
    page.keyboard.down('ShiftLeft')
    page.keyboard.down('KeyW')
    wait(page, 'fleecefall.play.state.info.moving > 10.8')
    assert abs(info(page)['moving'] - 9.6 * 1.15) < 0.01, info(page)
    page.keyboard.up('KeyW')
    page.keyboard.up('ShiftLeft')
    # The chime: beside the market square the guide picks up the Golden Bell there.
    page.evaluate('fleecefall.play.teleport(-27, -42)')
    wait(page, 'fleecefall.play.state.info.chime === 9')
    wait(page, 'document.querySelector("#play .pHint").textContent.includes("Golden Bell")')
    snap(page, 'own-chime')
    # The pause card says what the pilot's own things do here.
    page.keyboard.press('Escape')
    page.wait_for_selector('#panel:not([hidden]) [data-play="resume"]')
    card = page.inner_text('#panel')
    for text in ['Merino RS', 'Comet runners', 'You run faster', 'Petal bells', 'Storm fins']:
        assert text in card, (text, card)
    page.click('[data-play="resume"]')
    wait(page, 'document.querySelector("#panel").hidden')
    # Sheep Devil keeps watch in front of Brimstone Mill, and has a word for a
    # runner who walks up to him.
    page.evaluate('fleecefall.play.teleport(129, 114.5, 0)')
    wait(page, 'fleecefall.play.state.info.story.said.includes("blended")')
    assert 'Sheep Devil' in page.inner_text('#toasts')
    snap(page, 'sheep-devil')
    # The car in its bay wears the build; boosting, it burns its tank and
    # trails two flames, which go out when the boost is let go.
    page.evaluate('fleecefall.play.teleport(94, -122.5)')
    time.sleep(0.5)
    page.keyboard.press('e')
    wait(page, 'fleecefall.play.state.info.car === "own"')
    i = info(page)
    assert i['flames'] == 0 and not i['boosting'] and i['meter'] == 1, i
    page.evaluate('fleecefall.play.teleport(-3.5, -52, 0)')
    page.keyboard.down('KeyW')
    page.keyboard.down('ShiftLeft')
    wait(page, 'fleecefall.play.state.info.boosting && fleecefall.play.state.info.flames === 2 && fleecefall.play.state.info.speed > 8')
    assert info(page)['meter'] < 1, info(page)
    snap(page, 'own-boost')
    page.keyboard.up('ShiftLeft')
    wait(page, '!fleecefall.play.state.info.boosting && fleecefall.play.state.info.flames === 0')
    page.keyboard.up('KeyW')
    page.evaluate('fleecefall.play.leave()')

    assert not errors, errors
    print('Lowfold: Skyport, Groundlift, walk, Hop car, Wool Express to results and back, CartoonSheep stunts, a roof walk in three universes, the pilot\'s own car and gear, The Wool Run told on the radio, the results and the card')
    browser.close()
