"""Lowfold, the city at ground level (docs/fleecefall/lowfold.md): the star
map's Lowfold stop lands on the Skyport; the Groundlift drops the sheep into
free roam; walking, getting into a Hop car and driving work; Wool Express runs
to its results card, pays Wool as a guest and *Back to the streets* returns to
free roam where the job ended; Leave goes back up to the Skyport; the city
also loads in the CartoonSheep universe; and in each universe with roofs of
its own (CartoonSheep vaults, Hand of YHWH hips, The Real Sheep gables) the
sheep lands on a house roof, rings the bell on its ridge and walks down the
slope. No page errors anywhere.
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
    wait(page, 'fleecefall.play.state.info.time > 0')
    assert info(page)['car'] == 'own'
    wool = page.evaluate('fleecefall.save.wool.local')
    for n, (x, z) in enumerate([(-8.5, 85), (75, -8.5), (116.5, 89), (33, -99.5), (-62.5, 23)], 1):
        page.evaluate(f'fleecefall.play.teleport({x}, {z + 3})')
        wait(page, f'fleecefall.play.state.info.n >= {n}')
    page.wait_for_selector('#panel:not([hidden]) [data-play="resume-event"]', timeout=30000)
    snap(page, 'results')
    medal = page.evaluate('fleecefall.save.medals["lowfold/wool-express"]')
    assert medal and medal['tier'] >= 1, medal
    assert page.evaluate('fleecefall.save.wool.local') > wool, 'the job paid Wool'
    page.click('[data-play="resume-event"]')
    in_game(page, 'roam')
    i = info(page)
    assert abs(i['x'] - -62.5) < 3 and i['car'] == 'own', i

    # Leave: back up to the Skyport, with the city's card.
    page.evaluate('fleecefall.play.leave()')
    wait(page, '!fleecefall.play.state')
    assert page.evaluate('fleecefall.where') == 'lowfold'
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

    assert not errors, errors
    print('Lowfold: Skyport, Groundlift, walk, Hop car, Wool Express to results and back, CartoonSheep stunts, a roof walk in three universes')
    browser.close()
