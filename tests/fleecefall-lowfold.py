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
its story, The Wool Run: Flint hails a newcomer, each figure stands under a
name tag hung over its own top (Sheep Devil's over his horns, in each
universe's model of him), the guide leads to the story's
next job, a job is briefed over the radio and cut into by Sheep Devil, a medal
opens its chapter on the results and on the city's card, and Sheep Devil has a
word for a runner who walks up to Brimstone Mill. The story's later jobs open
with medals and run to their results: the Loft Run over The Real Sheep's
gables, the Harbour Drop out of the fog into Warehouse 7, and Devil's Due,
the chase that takes four pages off Sheep Devil's van and tells the last
chapter. Beside the story, Flock Taxi is taken at the Hop rank from the first
day: six fares are taken aboard and set down by stops at their kerbs, a bump
drops a stitch, and its medal pays Wool and opens no chapter. And The
Runaround is taken at the Patrol's kennel: Sergeant Sheltie's rookies herd a
runner who sits still, a hundred points a time, the door stays shut until the
drill is over, and the results count the herds and pay for the finish. The
Golden Bells are stamps: a sheep that walks up to the market square's bell
takes it and a message names it, the pause card tells where the nearest one
still to find hangs, a car takes the tenth by touching it, which makes its
driver Lowfold's bell-ringer with a horn that rings like a bell, and the
city's card and the Passport panel show all ten. No page errors anywhere.
Serve the repository root, then run
python tests/fleecefall-lowfold.py http://localhost:8021/"""
import json
import math
import os
import re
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


# A toast lives a few seconds and at most three show at once, and on a slow
# machine a single page call can take a second: a line read "now" may already
# have gone. So the page keeps a log of every toast as it is shown (this
# script runs in each document before the game's own, and hooks the box as
# soon as it exists), and the suite reads the log: who spoke, and what they
# said. A toast is logged as "who | what they said". The call over the road (a
# herd in the Patrol's drill) shows for a second or two, so each is kept too.
TOAST_LOG = """(() => {
  window.__toasts = [];
  window.__calls = [];
  const hook = () => {
    const box = document.querySelector('#toasts');
    if (!box) return void setTimeout(hook, 20);
    new MutationObserver((list) => {
      for (const m of list) for (const n of m.addedNodes) window.__toasts.push([...n.children].map((c) => c.textContent).join(' | ') || n.textContent || '');
    }).observe(box, { childList: true });
  };
  hook();
  const calls = () => {
    const call = document.querySelector('#play .pCall');
    if (!call) return void setTimeout(calls, 20);
    new MutationObserver(() => call.textContent && window.__calls.push(call.textContent)).observe(call, { childList: true, characterData: true, subtree: true });
  };
  calls();
})()"""


def toasts(page):
    """Every toast this document has shown, one a line, and the ones showing
    now: what a failed radio check prints."""
    return page.evaluate('(window.__toasts || []).join("\\n")') + '\n-- showing now --\n' + page.inner_text('#toasts')


def heard(page, who, words):
    """Has the radio shown a line from `who` with `words` in it? A line that
    has already faded still counts."""
    return page.evaluate('([who, words]) => (window.__toasts || []).some((line) => line.startsWith(who + " | ") && line.includes(words))', [who, words])


def info(page):
    return page.evaluate('fleecefall.play.state && fleecefall.play.state.info')


def in_game(page, event):
    wait(page, f'fleecefall.play.state && fleecefall.play.state.event === "{event}" && !!fleecefall.play.state.info')


def sits(seat, universe):
    """A figure in a car sits as its universe builds its pilots (seatFit in
    lowfold-data.js), by the shape it was measured at: a round sheep keeps its
    size, on the bench or lower by what its head needs under the roof; The
    Real Sheep's half-human pilot rides at full size (narrower only if it is
    broader than half a metre) with its legs in the seat. No head meets the
    roof."""
    wide, tall = seat['shape'][:2]
    roof = seat['ceiling'] - 0.02
    head = seat['y'] + tall * seat['size']
    assert seat['ceiling'] < seat['top'] and seat['bench'] + 0.3 < head <= roof + 1e-6, (universe, seat)
    if universe == 'real-sheep':
        size = min(1, 0.5 / wide)
        assert seat['upright'] and abs(seat['size'] - size) < 1e-6, seat
        assert abs(seat['y'] - min(seat['bench'] - 0.4 * tall * size, roof - tall * size)) < 1e-6, seat
        assert 0 < seat['y'] < seat['bench'] - 0.3 and head > seat['bench'] + 0.5, seat
    else:
        fits = seat['bench'] + tall * 0.62 <= roof
        assert not seat['upright'] and seat['size'] == 0.62, (universe, seat)
        assert abs(seat['y'] - (seat['bench'] if fits else roof - tall * 0.62)) < 1e-6, (universe, seat)
    return seat


def seated(page, universe):
    """The pilot at the wheel, measured from that universe's model once it
    has loaded."""
    wait(page, 'fleecefall.play.state.info.seat.model')
    return sits(info(page)['seat'], universe)


def boss_seated(page, universe):
    """Sheep Devil at the wheel of his own van in Devil's Due: pilot 101 sits
    by the same rule as any pilot, behind clear glass. Every universe draws
    a model of its own of him, the house's from Blender like its other
    pilots, so the check waits for that model and measures it."""
    wait(page, 'fleecefall.play.state.info.due.boss.model')
    return sits(info(page)['due']['boss'], universe)


def tags(page, universe):
    """A name tag hangs half a metre over the top of its figure, whatever the
    figure is in this universe: read once Sheep Devil's tag hangs over his own
    model at his mill, since a tag is hung again when its figure's model
    arrives. Returns the tags by name."""
    wait(page, 'fleecefall.play.state.info.tags.some((t) => t.who === "devil" && t.model)')
    hung = info(page)['tags']
    for t in hung:
        assert abs(t['y'] - t['top'] - 0.5) < 1e-6 and 0.9 < t['top'] < 2.6, (universe, t)
    return {t['who']: t for t in hung}


def horns(mill, boss, universe):
    """The tag at the mill hangs over the model the van's seat measured: the
    same Sheep Devil, as tall at his mill as at the wheel."""
    assert abs(mill['devil']['top'] - boss['shape'][1]) < 0.06, (universe, mill['devil'], boss)


def loft_run(page):
    """The Loft Run over the roofs this universe has: off the loft with a
    skein, a drop onto each skylight in turn, and Kiri's word on the results."""
    page.evaluate('fleecefall.play.start("lowfold", "loft-run")')
    in_game(page, 'loft-run')
    i = info(page)
    loft = i['loft']
    # On the loft's roof, 24 m up; the skylights are on the ridges below.
    assert [i['x'], i['y'], i['z']] == loft['start'] and i['y'] == 24 and i['car'] is None, i
    assert len(loft['stops']) == 6 and all(8 < s[1] < 24 for s in loft['stops']), loft
    assert 'over the roofs' in i['story']['said'] and heard(page, 'Kiri', 'over the roofs'), (i['story'], toasts(page))
    page.evaluate('fleecefall.play.fast(8)')
    wait(page, 'fleecefall.play.state.info.time > 0')
    # The guide points down from the loft to the first skylight.
    wait(page, 'document.querySelector("#play .pHint").textContent.includes("▼")')
    # In the street under a skylight nothing is delivered.
    x, y, z = loft['stops'][0]
    page.evaluate(f'fleecefall.play.teleport({x}, {z + 12}, 0)')
    time.sleep(0.5)
    assert info(page)['n'] == 0
    for n, (x, y, z) in enumerate(loft['stops'], 1):
        page.evaluate(f'fleecefall.play.teleport({x}, {z}, 0, {y + 1.5})')
        wait(page, f'fleecefall.play.state.info.n >= {n}')
        if n == 1:
            # A skein counts as soon as the sheep is over its skylight, which
            # on a quick machine is a frame or two before it lands.
            wait(page, 'fleecefall.play.state.info.grounded')
            i = info(page)
            assert i['grounded'] and abs(i['y'] - y) < 0.05, i
            snap(page, 'loft-run')
        if n == 3:
            wait(page, 'fleecefall.play.state.info.story.said.includes("mittens")')
            assert heard(page, 'Urze', 'mittens'), toasts(page)
    page.wait_for_selector('#panel:not([hidden]) [data-play="resume-event"]', timeout=30000)
    card = page.inner_text('#panel')
    assert page.inner_text('#panel .storyLine').startswith('Kiri'), card
    assert '6 of 6 skeins' in card and 'The Wool Run · Mittens for the Inspector' in card, card
    assert page.evaluate('fleecefall.save.medals["lowfold/loft-run"].tier') == 3, 'six skylights in seconds is gold'
    snap(page, 'loft-results')


def flock_taxi(page):
    """Flock Taxi, taken on foot at the Hop rank's marker: a shift in the
    runner's own car. A stop at each fare's kerb takes them aboard and a stop
    where they asked sets them down, a bump on the way drops a stitch, Halo
    briefs the shift and has a word on the results, and no chapter opens."""
    # A few steps down the pavement from the square's Hop car, E means the
    # job (at the car itself it opened the door, earlier in this suite).
    page.evaluate('fleecefall.play.teleport(-8.5, -25)')
    wait(page, 'document.querySelector("#play .pHint").textContent.includes("Six fares")')
    page.keyboard.press('e')
    in_game(page, 'flock-taxi')
    i = info(page)
    # In the runner's own car, with the first fare a few lengths ahead.
    assert i['car'] == 'own' and i['taxi']['n'] == 0 and not i['taxi']['aboard'] and i['taxi']['jolts'] == 0 and i['taxi']['who'] == 'truffle', i
    assert 'Hop dispatch' in i['story']['said'] and heard(page, 'Halo', 'Six fares are waiting'), (i['story'], toasts(page))
    page.evaluate('fleecefall.play.fast(8)')
    wait(page, 'fleecefall.play.state.info.time > 0')
    wool = page.evaluate('fleecefall.save.wool.local')
    fares = [('Truffle', 'Neon Row'), ('Aria', 'Brimstone Mill'), ('Kepler', 'Ridge Park'), ('Pogo', 'Groundlift'), ('Morel', 'golden reel'), ('Postie', 'Harbour start line')]
    for n, (name, asks) in enumerate(fares, 1):
        # A stop in the lane beside the fare's kerb takes them aboard, and they say where to.
        stop = info(page)['taxi']['stop']
        page.evaluate(f'fleecefall.play.teleport({stop["x"]}, {stop["z"]}, {stop["yaw"]})')
        wait(page, 'fleecefall.play.state.info.taxi.aboard')
        assert heard(page, name, asks), toasts(page)
        if n == 1:
            # The HUD names the fare aboard.
            wait(page, 'document.querySelector("#play .pStats").textContent.includes("Truffle")')
            snap(page, 'taxi-aboard')
            # A bump with a fare aboard drops a stitch, once: across the market
            # square (no trees, no traffic) into the wall of a corner shop.
            page.evaluate(f'fleecefall.play.teleport(-32.5, -39.5, {math.pi / 2})')
            page.keyboard.down('KeyW')
            wait(page, 'fleecefall.play.state.info.taxi.jolts > 0')
            page.keyboard.up('KeyW')
            assert heard(page, 'Truffle', 'dropped a stitch'), toasts(page)
        # A stop where they asked sets them down, and the next fare is waiting.
        stop = info(page)['taxi']['stop']
        page.evaluate(f'fleecefall.play.teleport({stop["x"]}, {stop["z"]}, {stop["yaw"]})')
        wait(page, f'fleecefall.play.state.info.taxi.n >= {n}')
        if n == 3:
            # Half the shift done, Sheep Devil cuts in: free cars are beyond him.
            assert heard(page, 'Sheep Devil', 'Free cars'), toasts(page)
    page.wait_for_selector('#panel:not([hidden]) [data-play="resume-event"]', timeout=30000)
    card = page.inner_text('#panel')
    assert page.inner_text('#panel .storyLine').startswith('Halo'), card
    assert '6 of 6 fares' in card and 'Dropped stitches' in card and '1 · +3 s' in card, card
    # A job beside the story: its medal pays Wool and opens no chapter.
    assert 'The Wool Run ·' not in card, card
    assert page.evaluate('fleecefall.save.medals["lowfold/flock-taxi"].tier') >= 1
    assert page.evaluate('fleecefall.save.wool.local') > wool, 'the shift paid Wool'
    snap(page, 'taxi-results')
    page.click('[data-play="resume-event"]')
    in_game(page, 'roam')
    i = info(page)
    assert i['car'] == 'own' and i['story']['count'] == 2 and i['story']['next'] == 'park', i


def runaround(page):
    """The Runaround, taken on foot at the Patrol kennel's marker: Sergeant
    Sheltie's drill, in the runner's own car. The first rookie waits a few
    lengths behind, the door stays shut, a rookie that reaches the bumper has
    herded the runner for a hundred points, the other two drive in, the
    Inspector has a word, and the results count the herds, pay Wool for the
    finish and open no chapter. The runner here never drives off: the worst
    drill there is, and the same on any machine."""
    page.evaluate('fleecefall.play.teleport(-35.5, 62.5)')
    wait(page, 'document.querySelector("#play .pHint").textContent.includes("Three rookies")')
    page.keyboard.press('e')
    in_game(page, 'runaround')
    i = info(page)
    # At the wheel in the lane outside the kennel, the first rookie forty metres behind in the same lane.
    drill = i['drill']
    assert i['car'] == 'own' and abs(i['x'] + 31.5) < 0.5 and abs(i['z'] - 57.5) < 0.5, i
    assert drill['herds'] == 0 and len(drill['cars']) == 1, drill
    assert abs(drill['cars'][0]['x'] + 71.5) < 0.5 and abs(drill['cars'][0]['z'] - 57.5) < 0.5, drill
    assert 'herd a sofa' in i['story']['said'] and heard(page, 'Sergeant Sheltie', 'herd a sofa'), (i['story'], toasts(page))
    page.evaluate('fleecefall.play.fast(8)')
    wait(page, 'fleecefall.play.state.info.time > 0')
    wool = page.evaluate('fleecefall.save.wool.local')
    # The runner stays at the wheel: E opens no door in the drill.
    page.keyboard.press('e')
    wait(page, '(window.__toasts || []).some((line) => line.includes("Stay at the wheel"))')
    assert info(page)['car'] == 'own'
    # A runner who sits still is herded: the rookie pulls up at the bumper,
    # the HUD counts the points down, and the call says who and what it cost.
    wait(page, 'fleecefall.play.state.info.drill.herds >= 1')
    herds, near, hud = page.evaluate('[fleecefall.play.state.info.drill.herds, fleecefall.play.state.info.drill.near, document.querySelector("#play .pStats").textContent]')
    assert 4.2 < near < 4.8, near
    assert f'Points{1000 - 100 * herds}' in hud and 'Nearest rookie' in hud and 'Time left' in hud, (herds, hud)
    calls = page.evaluate('window.__calls')
    assert any('Herded by rookie 1' in c and '100 points' in c for c in calls), calls
    snap(page, 'runaround-herded')
    # Nothing is left to look at until the results, and the city is drawn in
    # software here: a small window draws four times as fast. So the rest of
    # the drill runs in one, and the window is back at its size for the card.
    page.set_viewport_size({'width': 320, 'height': 180})
    # The second and third rookies drive in, each called as it does, and the Inspector has a word over the radio.
    wait(page, 'fleecefall.play.state.info.drill.cars.length === 3')
    calls = page.evaluate('window.__calls')
    assert all(any(f'Rookie {n} joins the drill' in c for c in calls) for n in (2, 3)), calls
    wait(page, '(window.__toasts || []).some((line) => line.includes("Your other left"))')
    assert heard(page, 'Inspector Collie', 'Your other left'), toasts(page)
    # Eighty seconds, and the drill is over.
    wait(page, '!!document.querySelector(\'#panel:not([hidden]) [data-play="resume-event"]\')', timeout=180)
    page.set_viewport_size({'width': 1280, 'height': 720})
    page.wait_for_selector('#panel:not([hidden]) [data-play="resume-event"]', timeout=30000)
    card = page.inner_text('#panel')
    assert page.inner_text('#panel .storyLine').startswith('Sergeant Sheltie'), card
    herded = re.search(r'Times herded\s+(\d+)', card)
    assert herded and int(herded.group(1)) >= 9, card
    assert f'{max(0, 1000 - 100 * int(herded.group(1)))} pts' in card and 'Rounded up like a Sunday flock' in card, card
    assert '400 points for bronze' in card, card
    # A job beside the story: no chapter; and a finish with no medal still pays its Wool.
    assert 'The Wool Run ·' not in card, card
    assert not page.evaluate('(fleecefall.save.medals["lowfold/runaround"] || {}).tier')
    assert page.evaluate('fleecefall.save.wool.local') > wool, 'the finish paid Wool'
    snap(page, 'runaround-results')
    page.click('[data-play="resume-event"]')
    in_game(page, 'roam')
    i = info(page)
    assert i['car'] == 'own' and i['story']['count'] == 2 and i['story']['next'] == 'park' and i['drill'] is None, i


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'), args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 1280, 'height': 720})
    # Keep every toast's text (TOAST_LOG above): a slow runner can miss one
    # between two checks.
    page.add_init_script(TOAST_LOG)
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
    assert story['folk'] == ['flint', 'fernwick', 'brine', 'skippa', 'halo', 'sheltie', 'urze', 'devil'] and story['vans'] == 2, story
    # Each of them under a name tag, half a metre over whatever its top is.
    house_mill = tags(page, 'rocketsheep')
    assert list(house_mill) == story['folk'], house_mill
    # The later jobs are not on the street yet; Flock Taxi and The Runaround, jobs beside the story, are.
    assert story['marks'] == ['wool-express', 'lamb-roundup', 'harbour-sprint', 'ridge-stunts', 'flock-taxi', 'runaround'], story
    wait(page, '(window.__toasts || []).some((line) => line.includes("Find me at the post depot"))')
    assert heard(page, 'Flint', 'Find me at the post depot'), toasts(page)
    wait(page, 'document.querySelector("#play .pHint").textContent.includes("Post depot")')

    # Walk: the sheep moves.
    z0 = i['z']
    page.keyboard.down('KeyW')
    wait(page, f'Math.abs(fleecefall.play.state.info.z - ({z0})) > 1')
    page.keyboard.up('KeyW')
    snap(page, 'roam')

    # A Hop car at its rank: walk up, E gets in, W drives, E gets out once slow.
    page.evaluate('fleecefall.play.teleport(-8.5, -30)')
    time.sleep(0.5)
    page.keyboard.press('e')
    wait(page, 'fleecefall.play.state.info.car === "hop"')
    # The first pilot's own model wears a halo: too tall for the glide car's
    # roof from the bench, so it sits lower, its head under the roof.
    seat = seated(page, 'rocketsheep')
    assert seat['shape'][1] > 1.5 and seat['y'] < seat['bench'] - 0.1, seat
    snap(page, 'rocketsheep-seat')
    page.keyboard.down('KeyW')
    wait(page, 'fleecefall.play.state.info.speed > 5')
    page.keyboard.up('KeyW')
    snap(page, 'driving')
    # Brake. Held on, the brake becomes reverse, so "slow" lasts only a frame
    # or two: let go once the car is nearly stopped or rolling back, and get
    # out when it has come to rest (a door stays shut above 4 m/s).
    page.keyboard.down('KeyS')
    wait(page, 'fleecefall.play.state.info.speed < 2')
    page.keyboard.up('KeyS')
    wait(page, 'Math.abs(fleecefall.play.state.info.speed) < 1')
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
    assert heard(page, 'Flint', 'SOCKS'), toasts(page)
    wait(page, 'fleecefall.play.state.info.time > 0')
    assert info(page)['car'] == 'own'
    wool = page.evaluate('fleecefall.save.wool.local')
    for n, (x, z) in enumerate([(-8.5, 85), (75, -8.5), (116.5, 89), (33, -99.5), (-62.5, 23)], 1):
        page.evaluate(f'fleecefall.play.teleport({x}, {z + 3})')
        wait(page, f'fleecefall.play.state.info.n >= {n}')
        if n == 3:
            # Three doors in, Sheep Devil cuts in.
            wait(page, 'fleecefall.play.state.info.story.said.includes("lanolin")')
            assert heard(page, 'Sheep Devil', 'lanolin'), toasts(page)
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

    # Flock Taxi from its marker: out of the car, and on foot to the Hop rank.
    page.keyboard.press('e')
    wait(page, 'fleecefall.play.state.info.car === null')
    flock_taxi(page)

    # The Runaround from its marker: out of the car again, and on foot to the Patrol's kennel.
    wait(page, 'Math.abs(fleecefall.play.state.info.speed) < 1')
    page.keyboard.press('e')
    wait(page, 'fleecefall.play.state.info.car === null')
    runaround(page)

    # Leave: back up to the Skyport, with the city's card.
    page.evaluate('fleecefall.play.leave()')
    wait(page, '!fleecefall.play.state')
    assert page.evaluate('fleecefall.where') == 'lowfold'
    page.wait_for_selector('#panel:not([hidden]) [data-play-start="roam"]')
    # The card tells the story so far and how to open the next chapter.
    card = page.inner_text('#panel')
    assert 'The Wool Run' in card and '2 of 8 chapters' in card and 'Fernwick waits at the lamb pen' in card, card
    # Flock Taxi and The Runaround are open like the first jobs; the later jobs
    # are on the card, closed, each saying what opens it.
    assert page.locator('#panel [data-play-start]:not([disabled])').count() == 7
    for job in ['flock-taxi', 'runaround']:
        assert page.locator(f'#panel [data-play-start="{job}"]:not([disabled])').count() == 1, job
    for job, medal in [('harbour-drop', 'Harbour Sprint'), ('loft-run', 'Ridge Stunts'), ('devils-due', 'Harbour Drop and Loft Run')]:
        row = page.locator(f'#panel [data-play-start="{job}"][disabled]')
        assert row.count() == 1 and medal in row.inner_text() and 'Opens when' in row.inner_text(), job
    page.click('[data-play-tale]')
    page.wait_for_selector('#panel:not([hidden]) .storyChapter')
    tale = page.inner_text('#panel')
    assert 'Knock twice' in tale and 'parcels marked SOCKS' in tale and 'Nobody leaves it' in tale, tale
    assert 'six pedals' not in tale, 'a closed chapter is not told'
    assert page.locator('#panel .storyChapter.locked').count() == 6
    assert page.locator('#panel .storyChapter.locked [data-play-start="lamb-roundup"]').count() == 1
    # A closed chapter offers its job only once that job is open.
    assert page.locator('#panel .storyChapter.locked [data-play-start]').count() == 3
    assert 'Axle waits at Warehouse 7' in tale and 'thick as a fleece' not in tale, tale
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
        mill = tags(page, universe)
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
        # A pilot sits in a car as its universe builds its pilots, measured
        # from this universe's model once it has loaded: a round sheep on the
        # bench, The Real Sheep's half-human pilot at full size, its legs in
        # the seat and its head under the roof.
        page.evaluate('fleecefall.play.teleport(-8.5, -30, 0)')
        wait(page, 'fleecefall.play.state.info.y === 0 && fleecefall.play.state.info.grounded')
        page.keyboard.press('e')
        wait(page, 'fleecefall.play.state.info.car === "hop"')
        seated(page, universe)
        snap(page, universe + '-seat')
        if universe == 'real-sheep':
            loft_run(page)
        # Sheep Devil drives his own van in Devil's Due, in this universe's model of him.
        page.evaluate('fleecefall.play.start("lowfold", "devils-due")')
        in_game(page, 'devils-due')
        horns(mill, boss_seated(page, universe), universe)
        snap(page, universe + '-boss')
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
    # That bell hangs a few steps from the fountain, on its side towards the
    # sea, where it can be seen. A sheep that walks up to it takes it: the
    # count goes up, a message names the bell, and it is a stamp from now on.
    assert page.evaluate('fleecefall.save.progress.lowfold.bells') == [2], 'the one from the roof walk'
    page.evaluate('fleecefall.play.teleport(-27, -17)')
    wait(page, 'fleecefall.save.progress.lowfold.bells.includes(9)')
    wait(page, '(window.__toasts || []).some((line) => line.startsWith("Market Bell | "))')
    assert heard(page, 'Market Bell', 'Golden Bell 2 of 10 · A new stamp in your passport'), toasts(page)
    i = info(page)
    assert i['bells'] == 2 and not i['ringer'], i
    snap(page, 'bell-found')
    # The pause card says what the pilot's own things do here.
    page.keyboard.press('Escape')
    page.wait_for_selector('#panel:not([hidden]) [data-play="resume"]')
    card = page.inner_text('#panel')
    for text in ['Merino RS', 'Comet runners', 'You run faster', 'Petal bells', 'Storm fins']:
        assert text in card, (text, card)
    # And, in free roam, how the Golden Bells stand: the count, and the
    # passport's hint for the nearest one still to find.
    for text in ['Golden Bells 2/10', 'Nearest to find: Long Roof Bell. On a long roof in Old Fold, two blocks from the lamb pen towards the sea.']:
        assert text in card, (text, card)
    snap(page, 'bell-pause')
    page.click('[data-play="resume"]')
    wait(page, 'document.querySelector("#panel").hidden')
    # Sheep Devil keeps watch in front of Brimstone Mill, and has a word for a
    # runner who walks up to him.
    page.evaluate('fleecefall.play.teleport(129, 114.5, 0)')
    wait(page, 'fleecefall.play.state.info.story.said.includes("blended")')
    assert heard(page, 'Sheep Devil', 'blended'), toasts(page)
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

    # The later jobs. The runner now has a medal in each of the first four
    # jobs (three of them given here) and won the Loft Run over the gables.
    page.evaluate("""() => {
        const m = fleecefall.save.medals;
        for (const id of ['lamb-roundup', 'harbour-sprint', 'ridge-stunts']) m['lowfold/' + id] = { ...m['lowfold/wool-express'] };
    }""")
    page.evaluate('fleecefall.play.panel("lowfold")')
    page.wait_for_selector('#panel:not([hidden]) [data-play-start="harbour-drop"]:not([disabled])')
    card = page.inner_text('#panel')
    assert '6 of 8 chapters' in card and 'Axle waits at Warehouse 7' in card, card
    assert page.locator('#panel [data-play-start="devils-due"][disabled]').count() == 1
    snap(page, 'card-later')
    page.evaluate('fleecefall.play.start("lowfold", "roam")')
    in_game(page, 'roam')
    story = info(page)['story']
    assert story['marks'][-2:] == ['harbour-drop', 'loft-run'] and 'axle' in story['folk'] and 'kiri' in story['folk'] and 'collie' not in story['folk'], story
    assert story['next'] == 'fog', story
    # Harbour Drop from its marker at Warehouse 7.
    page.evaluate('fleecefall.play.fast(4)')
    page.evaluate('fleecefall.play.teleport(-18.5, 153.5)')
    wait(page, 'document.querySelector("#play .pHint").textContent.includes("Six bales")')
    snap(page, 'warehouse')
    page.keyboard.press('e')
    in_game(page, 'harbour-drop')
    i = info(page)
    assert i['car'] == 'own' and i['drop']['bales'] == ['out'] * 6 and len(i['drop']['vans']) == 3, i
    assert 'Warehouse 7' in i['story']['said'] and heard(page, 'Axle', 'Warehouse 7'), (i['story'], toasts(page))
    # The vans wait at their starts, away from the door, until the lights go out.
    assert all(abs(x - i['x']) + abs(z - i['z']) > 30 for x, z in i['drop']['vans']), i['drop']
    snap(page, 'harbour-drop')
    page.evaluate('fleecefall.play.fast(8)')
    wait(page, 'fleecefall.play.state.info.time > 0')
    bales = [(-120, 167), (-40, 167), (60, 167), (130, 167), (-135, 111.5), (81, 111.5)]
    most = 0
    for turn in range(40):
        i = info(page)
        if i['over'] or i['n'] >= 6:
            break
        d = i['drop']
        most = max(most, d['load'])
        assert d['load'] <= 3, d
        out = [k for k, where in enumerate(d['bales']) if where == 'out']
        if d['load'] < 3 and out:
            # Drive over the next bale: it comes aboard (a passing van may shake one off again).
            x, z = bales[out[0]]
            page.evaluate(f'fleecefall.play.teleport({x}, {z}, 0)')
            wait(page, f'fleecefall.play.state.info.drop.bales[{out[0]}] !== "out" || fleecefall.play.state.info.drop.load < {d["load"]}', 20)
        else:
            # A full car (or nothing left to fetch): stop at the door and unload.
            page.evaluate('fleecefall.play.teleport(-18.5, 158.5, 0)')
            wait(page, f'fleecefall.play.state.info.n > {i["n"]} || fleecefall.play.state.info.drop.load < {d["load"]}', 20)
            if info(page)['n'] == 3:
                wait(page, 'fleecefall.play.state.info.story.said.includes("pier two")')
                assert heard(page, 'Captain Brine', 'pier two'), toasts(page)
    assert most == 3, 'a car carried three bales'
    page.wait_for_selector('#panel:not([hidden]) [data-play="resume-event"]', timeout=30000)
    card = page.inner_text('#panel')
    assert page.inner_text('#panel .storyLine').startswith('Axle'), card
    assert '6 of 6 bales' in card and 'The Wool Run · Bales in the fog' in card and 'thick as a fleece' in card, card
    assert page.evaluate('fleecefall.save.medals["lowfold/harbour-drop"].tier') >= 1
    snap(page, 'drop-results')
    # Back in the streets the last job is out: Inspector Collie waits at the mill's gate.
    page.click('[data-play="resume-event"]')
    in_game(page, 'roam')
    story = info(page)['story']
    assert story['next'] == 'due' and story['count'] == 7 and story['marks'][-1] == 'devils-due' and 'collie' in story['folk'], story
    page.evaluate('fleecefall.play.fast(4)')
    page.keyboard.press('e')
    wait(page, 'fleecefall.play.state.info.car === null')
    page.evaluate('fleecefall.play.teleport(121, 116.5, 0)')
    wait(page, 'document.querySelector("#play .pHint").textContent.includes("bolted with the licence")')
    snap(page, 'inspector')
    page.keyboard.press('e')
    in_game(page, 'devils-due')
    i = info(page)
    # His van is 42 m up the road while the lights count down, and he is not at his mill.
    assert i['car'] == 'own' and i['due']['pages'] == 0 and abs(i['due']['s'] - 42) < 1e-6 and abs(i['due']['x'] - 66) < 1e-6, i
    assert 'devil' not in i['story']['folk'] and heard(page, 'Inspector Collie', 'ledger') and 'ledger' in i['story']['said'], (i['story'], toasts(page))
    # He drives it himself, seen through its glass, his horns under the roof.
    horns(house_mill, boss_seated(page, 'rocketsheep'), 'rocketsheep')
    snap(page, 'devils-due')
    wait(page, 'fleecefall.play.state.info.time > 0')
    wait(page, 'fleecefall.play.state.info.due.s > 50')
    for n in range(1, 5):
        # Head him off: wait on his road just ahead of him, and his bumper finds the car.
        for turn in range(60):
            d = info(page)['due']
            if d['pages'] >= n:
                break
            if d['calm'] <= 0:
                a = d['ahead']
                page.evaluate(f'fleecefall.play.teleport({a["x"]}, {a["z"]}, {a["yaw"]})')
            time.sleep(0.2)
        d = info(page)['due']
        assert d['pages'] >= n, (n, d)
        if n == 1:
            assert d['sheets'] > 0, 'pages fly out of the van'
            snap(page, 'page')
        if n == 2:
            wait(page, 'fleecefall.play.state.info.story.said.includes("ledger is private")')
            assert heard(page, 'Sheep Devil', 'ledger is private'), toasts(page)
    page.wait_for_selector('#panel:not([hidden]) [data-play="resume-event"]', timeout=30000)
    card = page.inner_text('#panel')
    assert page.inner_text('#panel .storyLine').startswith('Inspector Collie'), card
    assert '4 of 4 pages' in card and 'jumper drawer' in card, card
    assert "The Wool Run · Devil's due" in card and 'whether the Bobbin is hiring' in card, card
    assert page.evaluate('fleecefall.save.medals["lowfold/devils-due"].tier') >= 1
    snap(page, 'due-results')
    # The story is told: the card says so, and Sheep Devil is back at his mill, knitting.
    page.click('[data-play="resume-event"]')
    in_game(page, 'roam')
    story = info(page)['story']
    assert story['count'] == 8 and story['next'] is None and 'devil' in story['folk'], story
    page.evaluate('fleecefall.play.fast(4)')
    page.keyboard.press('e')
    wait(page, 'fleecefall.play.state.info.car === null')
    page.evaluate('fleecefall.play.teleport(129, 114.5, 0)')
    wait(page, 'fleecefall.play.state.info.story.said.includes("honest jumpers")')
    page.evaluate('fleecefall.play.leave()')
    wait(page, '!fleecefall.play.state')
    page.wait_for_selector('#panel:not([hidden]) [data-play-start="roam"]')
    card = page.inner_text('#panel')
    assert '8 of 8 chapters' in card and 'The wool trade is free' in card, card
    assert page.locator('#panel [data-play-start][disabled]').count() == 0

    # The Golden Bells' passport stamps. The card counts the two found so far.
    assert '2/10 Golden Bells' in card and 'Bell-ringer' not in card, card
    # Eight are in the passport now (the save). Sound captions are on, and
    # every caption is kept as it shows: one lives 2.3 s.
    page.evaluate("""() => {
        const s = fleecefall.save;
        s.progress.lowfold = { ...s.progress.lowfold, bells: [0, 1, 2, 3, 4, 5, 7, 9] };
        s.settings.captions = true;
        window.cuesSeen = [];
        new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => cuesSeen.push(n.textContent)))).observe(document.querySelector('#cues'), { childList: true });
    }""")
    page.evaluate('fleecefall.play.start("lowfold", "roam")')
    in_game(page, 'roam')
    i = info(page)
    assert i['bells'] == 8 and not i['ringer'] and i['car'] is None, i
    # A horn is still a horn.
    page.keyboard.press('h')
    wait(page, 'cuesSeen.some((c) => c.includes("Boing"))')
    assert not page.evaluate('cuesSeen.some((c) => c.includes("A bell rings"))'), page.evaluate('cuesSeen')
    # The ninth on foot, where the road turns round Ridge Park: a bell rings.
    page.evaluate('fleecefall.play.teleport(-160, -158.5)')
    wait(page, 'fleecefall.save.progress.lowfold.bells.includes(6)')
    wait(page, '(window.__toasts || []).some((line) => line.startsWith("Far Corner Bell | "))')
    wait(page, 'cuesSeen.some((c) => c.includes("A bell rings"))')
    i = info(page)
    assert i['bells'] == 9 and not i['ringer'], i
    assert not page.evaluate('(window.__toasts || []).some((line) => line.includes("Bell-ringer"))'), toasts(page)
    # The tenth from a car: a Hop car driven to the end of the quay takes the
    # bell there by touching it, and its driver is Lowfold's bell-ringer.
    page.evaluate('fleecefall.play.teleport(-8.5, -30, 0)')
    time.sleep(0.5)
    page.keyboard.press('e')
    wait(page, 'fleecefall.play.state.info.car === "hop"')
    page.evaluate('fleecefall.play.teleport(160, 168.8, 0)')
    wait(page, 'fleecefall.play.state.info.ringer')
    assert page.evaluate('fleecefall.save.progress.lowfold.bells') == list(range(10))
    wait(page, '(window.__toasts || []).some((line) => line.startsWith("Bell-ringer of Lowfold | "))')
    assert heard(page, 'Quay Bell', 'Golden Bell 10 of 10 · A new stamp in your passport'), toasts(page)
    assert heard(page, 'Bell-ringer of Lowfold', 'your horn rings like a bell'), toasts(page)
    wait(page, 'cuesSeen.some((c) => c.includes("Victory fanfare"))')
    assert info(page)['bells'] == 10 and info(page)['car'] == 'hop', info(page)
    snap(page, 'bell-ringer')
    # From now on the horn rings like a bell.
    page.evaluate('cuesSeen.length = 0')
    page.keyboard.press('h')
    wait(page, 'cuesSeen.some((c) => c.includes("A bell rings"))')
    assert not page.evaluate('cuesSeen.some((c) => c.includes("Boing"))'), page.evaluate('cuesSeen')
    # The pause card and the city's card say so.
    page.keyboard.press('Escape')
    page.wait_for_selector('#panel:not([hidden]) [data-play="resume"]')
    card = page.inner_text('#panel')
    assert 'Golden Bells 10/10' in card and "All ten found. You are Lowfold's bell-ringer" in card and 'Nearest to find' not in card, card
    page.click('[data-play="leave"]')
    wait(page, '!fleecefall.play.state')
    page.wait_for_selector('#panel:not([hidden]) [data-play-start="roam"]')
    card = page.inner_text('#panel')
    assert '10/10 Golden Bells · Bell-ringer' in card, card
    snap(page, 'bell-card')
    # And the passport holds all ten stamps, each with the hint that says where its bell hangs.
    page.goto(ff + '?passport')
    page.wait_for_selector('.passportTop')
    card = page.inner_text('#panel')
    for text in ['10/10\nGolden Bells', 'Golden Bells of Lowfold', "All ten found. You are Lowfold's bell-ringer, and your horn rings like a bell.",
                 'Quay Bell', 'At the end of the quay behind Brimstone Mill, in the bottom right corner of the map.', 'Market Bell', 'Ramp Bell']:
        assert text in card, (text, card)
    assert page.locator('#panel .stamps.wide .stamp').count() == 10 and page.locator('#panel .stamps.wide .stamp.on').count() == 10
    snap(page, 'bell-passport')

    assert not errors, errors
    print('Lowfold: Skyport, Groundlift, walk, Hop car, Wool Express to results and back, CartoonSheep stunts, a roof walk in three universes, the pilot\'s own car and gear, The Wool Run told on the radio, the results and the card, its later jobs (Loft Run, Harbour Drop and Devil\'s Due), a Flock Taxi shift of six fares, The Runaround\'s drill to its results, and the Golden Bells\' passport stamps up to the bell-ringer')
    browser.close()
