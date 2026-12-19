"""The games rebuilt inside Fleecefall (section E): every rebuilt game's card
lists its events and starts each kind of event on the common frame (E20)
without errors; pause, resume and leave work; a Wild Flock trail, a Comet
Capers chapter, a Sky Mail round and a Cloud Court drill run to the results
card, which records the medal and pays Wool as a guest; locked events stay
closed; and the phone layout shows the touch buttons. Serve the repository
root, then run python tests/fleecefall-games.py http://localhost:8021/"""
import json
import os
import sys
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8021/'
ff = base + 'fleecefall/'
shots = os.getenv('SHOTS')
if shots:
    os.makedirs(shots, exist_ok=True)

# One event of each kind per game: races, lessons, routes, free play, cups,
# drills, chapters, bonus runs, trails, duels, courses, freestyle, festival.
starts = {
    'fleece-speed': ['first-light', 'school-0', 'route-0', 'free-street'],
    'cloud-court': ['quick-match', 'drill-target'],
    'comet-wing': ['marshmallow-mile'],
    'lyras-lantern': ['sunken-shrine'],
    'rocket-circuit': ['aurora-rush'],
    'ring-rally': ['ring-course', 'free-flight'],
    'sky-mail': ['delivery-round'],
    'comet-chase': ['beacon-run'],
    'comet-capers': ['orchard-run', 'macaron-run'],
    'wild-flock': ['meadow-trail', 'flock-duel'],
    'sunbreak-surf': ['first-swell', 'first-swell-freestyle', 'surf-practice', 'bloom-0'],
    'snowboard-downhill': ['bunny-slope', 'pulse-0'],
}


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
    page.wait_for_function('window.fleecefall !== undefined')
    page.wait_for_function('fleecefall.opening', polling=500)
    page.keyboard.press('Escape')
    page.wait_for_function('!fleecefall.opening', polling=500)
    for x, y, z, step in [(-3.8, 0, 2.8, 'jump'), (3.6, 1.1, 3.6, 'jet'), (-1.6, 4.1, 6.0, 'repair')]:
        page.evaluate(f'fleecefall.teleport({x},{y},{z})')
        page.wait_for_function(f'fleecefall.tutorial === "{step}"', polling=300)
    page.evaluate('fleecefall.teleport(0.8,0,1.6)')
    page.wait_for_selector('#prompt:not([hidden])')
    page.keyboard.press('e')
    page.wait_for_function('fleecefall.save.flags.includes("tutorial")', polling=300)


def play_state(page):
    return page.evaluate('fleecefall.play.state')


def start(page, game, event):
    assert page.evaluate(f'fleecefall.play.start("{game}", "{event}")'), (game, event)
    page.wait_for_function(f'fleecefall.play.state && fleecefall.play.state.game === "{game}" && !!fleecefall.play.state.info', polling=300)


def wait_ended(page, limit_ms):
    page.wait_for_function('fleecefall.play.state && fleecefall.play.state.ended', polling=400, timeout=limit_ms)
    page.wait_for_selector('#panel:not([hidden]) [data-play="again"]', timeout=20000)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'), args=['--enable-unsafe-swiftshader'])
    # The page's Content-Security-Policy refuses eval, which Playwright's
    # wait_for_function uses, so these contexts bypass it (as in
    # tests/fleecefall.py); section 10 starts every game with it on.
    page = browser.new_context(viewport={'width': 1280, 'height': 720}, bypass_csp=True).new_page()
    errors = watch(page)
    boot(page)

    # 1. Every rebuilt game's card lists its events, grouped, with locks.
    for game in starts:
        page.evaluate(f'fleecefall.play.panel("{game}")')
        page.wait_for_selector('#panel:not([hidden]) [data-play-start]')
        ids = page.eval_on_selector_all('[data-play-start]', 'bs => bs.map(b => b.dataset.playStart)')
        for event in starts[game]:
            assert event in ids, (game, event, ids)
        if game == 'fleece-speed':
            assert page.is_disabled('[data-play-start="ram-royale"]'), 'the Street Final opens with six medal tiers'
        if game == 'wild-flock':
            assert page.is_disabled('[data-play-start="island-trail"]'), 'trails open in order'
        if game == 'comet-capers':
            assert page.is_disabled('[data-play-start="taffy-tides"]'), 'chapters open in order'
        snap(page, 'card-' + game)
    print('cards ok', len(starts))

    # 2. Each kind of event starts on the frame, runs and leaves cleanly.
    for game, events in starts.items():
        for event in events:
            start(page, game, event)
            page.wait_for_timeout(2500)
            st = play_state(page)
            assert not st['ended'], (game, event, st)
            assert page.is_visible('#play .pTitle'), (game, event)
            snap(page, 'play-' + game + '-' + event)
            if page.locator('#eventHUD .rideScore').count():
                # The riding HUD keeps the frame's margin and its coach styles.
                pos = page.evaluate('[".rideScore", ".rideCoach"].map((s) => { const r = document.querySelector("#eventHUD " + s).getBoundingClientRect(); return [r.x, r.width, getComputedStyle(document.querySelector("#eventHUD " + s)).position] })')
                assert pos[0][0] >= 12 and pos[1][0] >= 12 and pos[1][1] <= 200 and pos[1][2] == 'absolute', (game, event, pos)
            page.evaluate('fleecefall.play.leave()')
            page.wait_for_function('!fleecefall.play.state || !fleecefall.play.state.game', polling=300)
            assert not errors, (game, event, errors)
    print('starts ok')

    # 3. Pause, resume and leave from the pause card.
    start(page, 'sky-mail', 'delivery-round')
    page.keyboard.press('Escape')
    page.wait_for_function('fleecefall.play.state.paused', polling=300)
    assert page.is_visible('#panel [data-play="resume"]') or page.is_visible('#panel button')
    snap(page, 'paused')
    page.keyboard.press('Escape')
    page.wait_for_function('!fleecefall.play.state.paused', polling=300)

    # 4. A Sky Mail round with no input runs out of time: no medal, short
    # payout, and a results card with Play again.
    wool = page.evaluate('fleecefall.save.wool.local')
    page.evaluate('fleecefall.play.fast(8)')
    wait_ended(page, 120000)
    text = page.inner_text('#panel')
    assert '0 of 4' in text or '0 de 4' in text, text
    assert page.evaluate('fleecefall.save.medals["sky-mail/delivery-round"].tier') == 0
    assert page.evaluate('fleecefall.save.wool.local') > wool, 'a finish pays Wool as a guest'
    snap(page, 'results-sky-mail')
    page.click('[data-play="leave"]')
    page.evaluate('fleecefall.play.fast(1)')

    # 5. A Wild Flock trail played with the number keys: bop and power down
    # to the gold line, then throw. Caught sheep join the flock.
    start(page, 'wild-flock', 'meadow-trail')
    page.wait_for_timeout(800)
    for _ in range(160):
        if play_state(page)['ended']:
            break
        # Wait for the buttons to come back after each turn's animation.
        page.wait_for_function('fleecefall.play.state.ended || !!document.querySelector("#play .wildUi [data-act=tap]:not([disabled])")', polling=100)
        if play_state(page)['ended']:
            break
        if page.locator('[data-act=catch]:not([disabled])').count():
            page.keyboard.press('Digit4')
        elif page.locator('[data-act=power]:not([disabled])').count():
            page.keyboard.press('Digit2')
        else:
            page.keyboard.press('Digit1')
        page.wait_for_timeout(150)
    wait_ended(page, 30000)
    flock = page.evaluate('fleecefall.save.pilot.flock')
    medal = page.evaluate('fleecefall.save.medals["wild-flock/meadow-trail"]')
    assert flock and medal and medal['tier'] >= 2, (flock, medal)
    assert page.evaluate('fleecefall.save.progress["wild-flock"].balls') >= 0
    assert page.locator('#panel .storyNew').count() >= 1, 'befriending a sheep tells a chapter of the island story'
    snap(page, 'results-wild-flock')
    assert not page.is_disabled('[data-play="next"]'), 'the next trail opens'
    page.click('[data-play="leave"]')

    # The island story panel tells the chapters reached and how to reach the rest.
    page.evaluate('fleecefall.story()')
    page.wait_for_selector('#panel .storyChapter')
    assert page.locator('#panel .storyChapter:not(.locked)').count() >= 2, 'the landing and the wild flock'
    assert page.locator('#panel .storyChapter.locked [data-act=game]').count() >= 1
    snap(page, 'story')
    page.click('#panel .storyChapter.locked [data-act=game]')
    page.wait_for_selector('#panel [data-play-start]')
    page.keyboard.press('Escape')

    # 6. A Comet Capers chapter run straight ahead ends on the results card.
    start(page, 'comet-capers', 'orchard-run')
    page.wait_for_timeout(1500)
    page.keyboard.down('KeyD')
    for _ in range(120):
        if play_state(page)['ended']:
            break
        page.keyboard.press('Space')
        page.wait_for_timeout(110)
        page.keyboard.press('Space')
        page.wait_for_timeout(300)
    page.keyboard.up('KeyD')
    wait_ended(page, 60000)
    assert page.evaluate('fleecefall.save.medals["comet-capers/orchard-run"].runs') == 1
    page.click('[data-play="leave"]')

    # 7. A Cloud Court drill is practice: a result, no Wool.
    wool = page.evaluate('fleecefall.save.wool.local')
    start(page, 'cloud-court', 'drill-serve')
    page.evaluate('fleecefall.play.fast(4)')
    for _ in range(90):
        if play_state(page)['ended']:
            break
        page.keyboard.press('Space')
        page.wait_for_timeout(500)
    wait_ended(page, 120000)
    assert page.evaluate('fleecefall.save.wool.local') == wool, 'drills pay no Wool'
    page.click('[data-play="leave"]')
    page.evaluate('fleecefall.play.fast(1)')
    assert not errors, errors
    print('finishes ok')

    # 8. My activity (E23): the classic step total for this pilot shows, with
    # the milestones it has earned; erasing needs a second press.
    pilot = page.evaluate('fleecefall.save.pilot.sheep')
    page.evaluate(f'localStorage.setItem("rsStride:{pilot}", "600")')
    page.evaluate('import("./src/activity.js").then((m) => m.activityPanel({ save: fleecefall.save }))')
    page.wait_for_selector('#panel [data-walk]')
    assert page.inner_text('#panel [data-total]') == '600'
    assert page.locator('#panel [data-goals] .tag').count() == 2, 'two milestones earned at 600 steps'
    page.click('#panel [data-erase]')
    assert page.evaluate(f'localStorage.getItem("rsStride:{pilot}")') == '600', 'one press only asks'
    page.click('#panel [data-erase]')
    assert page.evaluate(f'localStorage.getItem("rsStride:{pilot}")') is None
    page.click('#panel [data-walk]')
    page.wait_for_function('document.querySelector("#panel [data-message]").textContent.length > 0')
    snap(page, 'activity')
    page.keyboard.press('Escape')
    assert not errors, errors
    print('activity ok')

    # 9. Phone layout: touch buttons for a riding game and the frame fits.
    phone = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, bypass_csp=True).new_page()
    errors = watch(phone)
    boot(phone)
    start(phone, 'snowboard-downhill', 'bunny-slope')
    phone.wait_for_timeout(1500)
    assert phone.locator('#play .pPad button').count() >= 2, 'touch buttons show on a phone'
    snap(phone, 'phone-snow')
    # The Star Festival HUD sits under the frame's top bar with the frame's
    # margin, and the surf and snow coach is styled (not a bare full-width row).
    def box(sel):
        return phone.evaluate(f'(() => {{ const r = document.querySelector("{sel}")?.getBoundingClientRect(); return r && {{x: r.x, y: r.y, w: r.width, h: r.height}} }})()')
    def clear(a, b):
        return a['x'] + a['w'] <= b['x'] or b['x'] + b['w'] <= a['x'] or a['y'] + a['h'] <= b['y'] or b['y'] + b['h'] <= a['y']
    title, bar, score, coach = box('#play .pTitle'), box('#eventHUD .raceBar'), box('#eventHUD .rideScore'), box('#eventHUD .rideCoach')
    assert clear(title, bar), ('the race bar covers the game title', title, bar)
    assert score['x'] >= 12 and clear(score, bar), ('the ride score keeps a margin', score, bar)
    assert coach['w'] <= 200 and coach['y'] >= score['y'] + score['h'], ('the coach is styled and under the score', coach, score)
    phone.evaluate('fleecefall.play.leave()')
    # Echo Bloom is played on its petals: no round buttons or stick under them.
    start(phone, 'sunbreak-surf', 'bloom-0')
    phone.wait_for_timeout(1200)
    title, bar, petals = box('#play .pTitle'), box('#eventHUD .raceBar'), box('#eventHUD .petals')
    assert clear(title, bar), ('the race bar covers the game title', title, bar)
    assert phone.locator('#play .pPad').is_hidden() and phone.locator('#stick').is_hidden(), 'Echo Bloom hides the stick and round buttons'
    assert petals['y'] + petals['h'] <= 844 and petals['x'] >= 0, petals
    snap(phone, 'phone-bloom')
    phone.evaluate('fleecefall.play.leave()')
    start(phone, 'wild-flock', 'flock-duel')
    phone.wait_for_timeout(1200)
    box = phone.locator('#play .wildUi').bounding_box()
    assert box and box['x'] >= 0 and box['x'] + box['width'] <= 391, box
    snap(phone, 'phone-duel')
    assert not errors, errors
    print('phone ok')

    # 10. With the Content-Security-Policy on, every rebuilt game's module
    # loads and runs: no violations and no errors (polling with evaluate,
    # which the policy allows, instead of wait_for_function).
    strict = browser.new_context(viewport={'width': 1280, 'height': 720}).new_page()
    errors = watch(strict)
    strict.add_init_script('window.__csp = []; document.addEventListener("securitypolicyviolation", (e) => window.__csp.push(e.violatedDirective + " " + e.blockedURI))')
    strict.goto(ff)

    def until(js, ms=60000):
        for _ in range(ms // 200):
            if strict.evaluate(js):
                return
            strict.wait_for_timeout(200)
        raise AssertionError('timed out: ' + js)
    until('window.fleecefall && fleecefall.opening')
    strict.keyboard.press('Escape')
    until('!fleecefall.opening')
    for game, events in starts.items():
        strict.evaluate(f'fleecefall.play.start("{game}", "{events[0]}")')
        until(f'!!(fleecefall.play.state && fleecefall.play.state.game === "{game}" && fleecefall.play.state.info)')
        strict.wait_for_timeout(800)
        strict.evaluate('fleecefall.play.leave()')
    assert strict.evaluate('window.__csp') == [], strict.evaluate('window.__csp')
    assert not errors, errors
    print('csp ok')
    browser.close()
print('fleecefall games: all checks passed')
