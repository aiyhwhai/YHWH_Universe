"""J5 / T34: the accessibility checklist, run on every Fleecefall screen.

For each screen this suite checks, in a real browser:

  A. axe-core (vendored in tests/vendor) finds no WCAG 2.2 A or AA failure.
  B. Every control in an open panel is reachable with Tab, Tab stays inside
     the panel, and the focused control shows a visible focus ring.
  C. At 200% text size nothing is cut off sideways: no panel or HUD element
     overflows the window, on a laptop and on a phone.
  D. High contrast (and the device's "more contrast") still passes the
     contrast rules.
  E. On a phone layout, every touch control is at least 44 by 44 pixels.
  F. Reduced motion: the device setting removes spins, flights and the Wool
     counter's roll.

Screens: opening, tutorial, home HUD, pause menu, settings, controls, how
to play, diagnostics, Wool, trophy shelf, wardrobe, garage, goals, cups,
island visitors, Flock, account, Loomworks, builder, star map and every
island card, a district hub and its game card, the city's card and its story
(The Wool Run), the WallSheep gate, hall and venue panel, photo mode, and
(against a local Live Flock) the signed-in Flock, goals, Loomworks room and
the age question.

Serve the repository root, then run
python tests/fleecefall-a11y.py http://localhost:8021/ [core|large|all]
"core" (the default) is the laptop, contrast, motion and signed-in passes;
"large" is 200% text on a laptop and on a phone with touch, which CI runs as
tests/fleecefall-a11y-large.py so each fits a runner's time limit.
Set A11Y_REPORT=path.json to write every finding to a file."""
import json
import os
import subprocess
import sys
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8021/'
part = sys.argv[2] if len(sys.argv) > 2 else 'core'
core, large = part in ('core', 'all'), part in ('large', 'all')
ff = base + 'fleecefall/'
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(here)
axe_src = open(os.path.join(here, 'vendor', 'axe.min.js')).read()
shots = os.getenv('SHOTS')
if shots:
    os.makedirs(shots, exist_ok=True)
report = {}
failures = []
# Rules that test something the game deliberately does differently, with the reason.
SKIP_RULES = {
    # The 3D view is a <canvas>; its content is described by its label and by
    # the HUD place name, and axe can't read pixels inside it.
}
TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']


def snap(page, name):
    if shots:
        page.screenshot(path=os.path.join(shots, name + '.png'))


def fail(screen, what):
    failures.append(f'{screen}: {what}')
    print('  FAIL', f'{screen}: {what}', flush=True)
    report.setdefault(screen, []).append(what)


def axe(page, screen):
    if not page.evaluate('typeof axe !== "undefined"'):
        page.add_script_tag(content=axe_src)
    out = page.evaluate('''async (tags) => {
      const r = await axe.run({ exclude: [["#view"]] }, { runOnly: { type: "tag", values: tags }, resultTypes: ["violations"] });
      return r.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help,
        nodes: v.nodes.slice(0, 6).map(n => ({ target: n.target.join(" "), summary: (n.failureSummary || "").split("\\n").slice(0, 3).join(" ") })) }));
    }''', TAGS)
    for v in out:
        if v['id'] in SKIP_RULES:
            continue
        for n in v['nodes']:
            fail(screen, f"axe {v['id']} ({v['impact']}): {n['target']} · {n['summary'][:220]}")
    return out


def map_settled(page):
    """After a pick the star map's camera glides to the place for a second or
    so, and its labels follow, one layout per frame. The map never stands
    quite still (it turns slowly and the islands bob), so wait until two
    frames in a row show the same labels, none moved by a pixel or more, and
    axe reads the layout a player would see. A slow runner draws a frame in
    up to a second; the wait gives up after 15 s."""
    page.evaluate('''() => new Promise((done) => {
      const read = () => new Map([...document.querySelectorAll("#starmap .pin")].filter((b) => b.style.display !== "none").map((b) => [b.dataset.place, [parseFloat(b.style.left), parseFloat(b.style.top)]]));
      const still = (a, b) => a.size === b.size && [...a].every(([k, [x, y]]) => b.has(k) && Math.abs(b.get(k)[0] - x) < 1 && Math.abs(b.get(k)[1] - y) < 1);
      let last = read(), same = 0;
      const t0 = performance.now();
      const step = () => {
        const now = read();
        same = still(last, now) ? same + 1 : 0;
        last = now;
        if (same >= 2 || performance.now() - t0 > 15000) return done();
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    })''')


def focus_ring(page, screen, selector='#panel'):
    """Tab through every control in the open panel; each must show a ring, Tab must wrap."""
    count = page.evaluate(f'''() => [...document.querySelectorAll("{selector} button:not([disabled]), {selector} input, {selector} select, {selector} textarea, {selector} a[href], {selector} [tabindex]:not([tabindex='-1'])")]
        .filter(e => e.offsetParent && getComputedStyle(e).visibility !== "hidden").length''')
    if not count:
        return
    seen = set()
    page.evaluate(f'document.querySelector("{selector}").querySelector("button, input, select, a[href]")?.focus()')
    for _ in range(min(count + 2, 60)):
        info = page.evaluate(f'''() => {{
          const e = document.activeElement;
          if (!e || !e.closest("{selector}")) return {{ inside: false, tag: e?.tagName, id: e?.id }};
          const s = getComputedStyle(e);
          const ring = (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 2) || /rgb/.test(s.boxShadow) && s.boxShadow !== "none";
          return {{ inside: true, ring, key: e.tagName + (e.dataset.act || e.id || e.name || e.textContent.trim().slice(0, 24)) }};
        }}''')
        if not info['inside']:
            fail(screen, f"Tab left the panel and reached {info.get('tag')}#{info.get('id')}")
            break
        if not info['ring'] and info['key'] not in seen:
            fail(screen, f"no visible focus ring on {info['key']}")
        seen.add(info['key'])
        page.keyboard.press('Tab')


def overflow(page, screen):
    """At 200% text nothing may stick out past the window or be cut sideways."""
    out = page.evaluate('''() => {
      const W = innerWidth, bad = [];
      for (const e of document.querySelectorAll("#hud *, #panel *, #builder *, #starmap *, #photo *, #cinema *")) {
        if (!e.offsetParent || e.closest("[hidden]") || e.closest(".sr")) continue;
        const r = e.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        const s = getComputedStyle(e);
        const scrolls = /(auto|scroll)/.test(s.overflowX) || e.closest(".tray, #items, #cats, .tabs, pre");
        if (!scrolls && (r.right > W + 2 || r.left < -2)) bad.push(`${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""}.${[...e.classList].join(".")} spans ${Math.round(r.left)} to ${Math.round(r.right)} of ${W}`);
        if (!scrolls && e.scrollWidth > e.clientWidth + 2 && s.overflowX === "hidden" && e.textContent.trim() && !/ellipsis/.test(s.textOverflow)) bad.push(`${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""} cuts its text`);
      }
      return [...new Set(bad)].slice(0, 8);
    }''')
    for b in out:
        fail(screen, 'at 200% text: ' + b)


def targets(page, screen):
    small = page.evaluate('''() => [...document.querySelectorAll("#hud button, #touch button, #builder button, #starmap button, #panel button, #photo button")]
      .filter(e => e.offsetParent && !e.closest("[hidden]") && !e.classList.contains("linkish"))
      .map(e => { const r = e.getBoundingClientRect(); return [e.id || e.dataset.act || e.textContent.trim().slice(0, 20), Math.round(r.width), Math.round(r.height)]; })
      .filter(([, w, h]) => w < 44 || h < 44)''')
    for name, w, h in small:
        fail(screen, f'touch target "{name}" is {w}x{h}, under 44x44')


def watch(page):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errors.append(m.text))
    page.set_default_timeout(60000)
    return errors


def ready(page, url=ff):
    page.goto(url)
    page.wait_for_function('window.fleecefall !== undefined')
    page.wait_for_function('fleecefall.opening')
    page.wait_for_timeout(1200)


def past_tutorial(page):
    if page.evaluate('fleecefall.opening'):
        page.keyboard.press('Escape')
        page.wait_for_function('!fleecefall.opening')
    if not page.evaluate('fleecefall.save.flags.includes("tutorial")'):
        page.keyboard.press('Escape')
        page.click('[data-act="skipTutorial"]')
        page.wait_for_function('fleecefall.save.flags.includes("tutorial")', timeout=90000)
        page.wait_for_timeout(600)


def pause(page):
    if page.locator('#panel').is_visible():
        page.click('#panelClose')
    page.keyboard.press('Escape')
    page.wait_for_selector('#panel:not([hidden])')


def panel(page, screen, act, wait=None, ring=True):
    pause(page)
    page.click(f'#panelBody [data-act="{act}"]')
    if wait:
        page.wait_for_selector(wait)
    page.wait_for_timeout(250)
    axe(page, screen)
    if ring:
        focus_ring(page, screen)
    snap(page, 'a11y-' + screen.replace(' ', '-'))


def text_scale(page, pct):
    pause(page)
    page.click('[data-act="settings"]')
    page.evaluate(f'(() => {{ const r = document.querySelector("#textsize"); r.value = {pct}; r.dispatchEvent(new Event("change", {{ bubbles: true }})); }})()')
    page.click('#panelClose')


def guest_screens(page, label, scale_check=False):
    """Every guest screen, from the opening to WallSheep. `label` prefixes each screen."""
    s = lambda n: f'{label} {n}'.strip()
    ready(page)
    axe(page, s('opening'))
    page.keyboard.press('Escape')
    page.wait_for_function('!fleecefall.opening')
    page.wait_for_timeout(400)
    axe(page, s('tutorial'))
    past_tutorial(page)
    if scale_check:
        text_scale(page, 200)
    axe(page, s('home HUD'))
    if scale_check:
        overflow(page, s('home HUD'))
    pause(page)
    axe(page, s('pause menu'))
    focus_ring(page, s('pause menu'))
    if scale_check:
        overflow(page, s('pause menu'))
    for act, name, wait in [('settings', 'settings', '#textsize'), ('wool', 'Wool', None), ('shelf', 'trophy shelf', None),
                            ('wardrobe', 'wardrobe', '.pilots'), ('garage', 'garage', None), ('goals', 'goals', '#panelBody .row'),
                            ('flock', 'Flock', None), ('account', 'account', None), ('loom', 'Loomworks', None)]:
        panel(page, s(name), act, wait)
        if scale_check:
            overflow(page, s(name))
    for act, name in [('controls', 'controls'), ('help', 'how to play')]:
        pause(page)
        page.click('[data-act="settings"]')
        page.click(f'.tabs [data-act="{act}"]')
        axe(page, s(name))
        focus_ring(page, s(name))
        if scale_check:
            overflow(page, s(name))
    pause(page)
    page.click('[data-act="shelf"]')
    for act, name, wait in [('cups', 'season cups', '#panelBody .row'), ('island-stats', 'island visitors', '#panelBody .row')]:
        page.click(f'#panelBody [data-act="{act}"]')
        page.wait_for_selector(wait)
        page.wait_for_timeout(300)
        axe(page, s(name))
        focus_ring(page, s(name))
        if scale_check:
            overflow(page, s(name))
        page.click('#panelClose')
        pause(page)
        page.click('[data-act="shelf"]')
    page.click('#panelClose')
    # Builder.
    page.keyboard.press('b')
    page.wait_for_selector('#builder:not([hidden])')
    page.click('[data-piece="pine"]')
    page.wait_for_timeout(300)
    axe(page, s('builder'))
    if scale_check:
        overflow(page, s('builder'))
    snap(page, 'a11y-' + s('builder').replace(' ', '-'))
    page.keyboard.press('Escape')
    page.keyboard.press('Escape')
    page.wait_for_selector('#builder', state='hidden')
    # Star map and every card.
    page.keyboard.press('m')
    page.wait_for_selector('#starmap:not([hidden])')
    page.wait_for_timeout(400)
    for place in page.evaluate('[...document.querySelectorAll(".pin")].map(p => p.dataset.place)'):
        page.evaluate(f'fleecefall.map.pick("{place}")')
        map_settled(page)
        axe(page, s(f'star map, {place}'))
    if scale_check:
        overflow(page, s('star map'))
    snap(page, 'a11y-' + s('starmap').replace(' ', '-'))
    page.evaluate('fleecefall.map.pick("sport")')
    page.click('#mapCard [data-warp="sport"]')
    page.wait_for_function('fleecefall.where === "sport"')
    page.wait_for_timeout(400)
    axe(page, s('district hub'))
    page.evaluate('fleecefall.teleport(0, 0.2, 4.5)')
    page.wait_for_selector('#prompt:not([hidden])')
    axe(page, s('hub prompt'))
    page.keyboard.press('e')
    page.wait_for_selector('#panel:not([hidden])')
    axe(page, s('game card'))
    focus_ring(page, s('game card'))
    if scale_check:
        overflow(page, s('game card'))
    page.click('#panelClose')
    # The city's card and its story, The Wool Run (docs/fleecefall/lowfold.md).
    page.evaluate('fleecefall.play.panel("lowfold")')
    page.wait_for_selector('#panel:not([hidden]) [data-play-tale]')
    page.wait_for_timeout(250)
    axe(page, s('city card'))
    focus_ring(page, s('city card'))
    if scale_check:
        overflow(page, s('city card'))
    page.click('[data-play-tale]')
    page.wait_for_selector('#panel:not([hidden]) .storyChapter')
    page.wait_for_timeout(250)
    axe(page, s('city story'))
    focus_ring(page, s('city story'))
    if scale_check:
        overflow(page, s('city story'))
    page.click('#panelClose')
    # WallSheep gate, hall and a venue.
    page.keyboard.press('m')
    page.wait_for_selector('#starmap:not([hidden])')
    page.evaluate('fleecefall.map.pick("wallsheep")')
    map_settled(page)
    axe(page, s('WallSheep gate'))
    page.click('#mapCard [data-act-map="wallsheepOn"]')
    page.click('#mapCard [data-warp="wallsheep"]')
    page.wait_for_function('fleecefall.where === "wallsheep" && fleecefall.wallsheep.loaded')
    page.wait_for_function('fleecefall.wallsheep.read()?.state === "live"')
    axe(page, s('WallSheep hall'))
    page.evaluate('fleecefall.teleport(0, 0.2, -4.0)')
    page.wait_for_selector('#prompt:not([hidden])')
    page.keyboard.press('e')
    page.wait_for_selector('#panelBody [data-state="live"]')
    axe(page, s('WallSheep market panel'))
    focus_ring(page, s('WallSheep market panel'))
    if scale_check:
        overflow(page, s('WallSheep market panel'))
    page.click('#panelClose')
    # Diagnostics on, then its report.
    pause(page)
    page.click('[data-act="settings"]')
    if page.get_attribute('[data-key="diagnostics"]', 'aria-pressed') != 'true':
        page.click('[data-key="diagnostics"]')
    page.click('[data-act="diagnostics"]')
    axe(page, s('diagnostics report'))
    focus_ring(page, s('diagnostics report'))
    page.click('#panelClose')
    # Photo mode (J10), when this build has it.
    if page.evaluate('!!document.querySelector("#photoBtn")'):
        page.click('#photoBtn')
        page.wait_for_selector('#photo:not([hidden])')
        page.wait_for_timeout(300)
        axe(page, s('photo mode'))
        focus_ring(page, s('photo mode'), '#photo')
        if scale_check:
            overflow(page, s('photo mode'))
        snap(page, 'a11y-' + s('photo').replace(' ', '-'))
        page.keyboard.press('Escape')
        page.wait_for_selector('#photo', state='hidden')


MINT = '2jw72Az3i6TqcGcFcd61ZB1JtmpKCHrKjpt7udajpump'
pool = {'chainId': 'solana', 'dexId': 'raydium', 'pairAddress': 'P' * 44, 'baseToken': {'address': MINT},
        'priceUsd': '0.0123', 'priceChange': {'h1': 0.5, 'h24': -3.2}, 'liquidity': {'usd': 51234},
        'volume': {'h24': 9100}, 'marketCap': 1230000, 'txns': {'h24': {'buys': 40, 'sells': 31}}}


def dex(route):
    route.fulfill(status=200, content_type='application/json', body=json.dumps([pool]), headers={'access-control-allow-origin': '*'})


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

    def context(**kw):
        c = browser.new_context(**kw)
        c.route('https://api.dexscreener.com/**', dex)
        return c

    if core:
        # 1. Laptop, default settings: every screen.
        ctx = context(viewport={'width': 1280, 'height': 720})
        page = ctx.new_page()
        errors = watch(page)
        guest_screens(page, '')
        print('Laptop: every guest screen checked')

        # 2. High contrast, as a player sets it.
        pause(page)
        page.click('[data-act="settings"]')
        if page.get_attribute('[data-key="contrast"]', 'aria-pressed') != 'true':
            page.click('[data-key="contrast"]')
        axe(page, 'high contrast settings')
        for act, name in [('shelf', 'high contrast trophy shelf'), ('goals', 'high contrast goals')]:
            panel(page, name, act, '#panelBody .row', ring=False)
        page.click('#panelClose')
        page.keyboard.press('m')
        page.wait_for_selector('#starmap:not([hidden])')
        page.evaluate('fleecefall.map.pick("speed")')
        axe(page, 'high contrast star map')
        page.keyboard.press('Escape')
        assert not errors, errors
        ctx.close()
        print('High contrast checked')

        # 3. The device asks for more contrast and less motion.
        ctx = context(viewport={'width': 1280, 'height': 720}, reduced_motion='reduce', forced_colors='none')
        page = ctx.new_page()
        errors = watch(page)
        page.emulate_media(contrast='more')
        ready(page)
        past_tutorial(page)
        axe(page, 'device contrast home HUD')
        page.keyboard.press('m')
        page.wait_for_selector('#starmap:not([hidden])')
        page.evaluate('fleecefall.map.pick("speed")')
        page.click('#mapCard [data-go="speed"]')
        try:
            page.wait_for_function('fleecefall.where === "speed"', timeout=1500)
        except Exception:
            fail('reduced motion', '"Fly there" still flies instead of warping when the device asks for less motion')
        anim = page.evaluate('''() => document.getAnimations().filter(a => a.effect?.getTiming().iterations === Infinity).map(a => a.animationName || a.constructor.name)''')
        if anim:
            fail('reduced motion', 'looping CSS animations still run: ' + ', '.join(anim[:5]))
        assert not errors, errors
        ctx.close()
        print('Device contrast and reduced motion checked')

    if large:
        # 4. Laptop at 200% text.
        ctx = context(viewport={'width': 1280, 'height': 720})
        page = ctx.new_page()
        errors = watch(page)
        guest_screens(page, '200%', scale_check=True)
        assert not errors, errors
        ctx.close()
        print('Laptop at 200% text checked')

        # 5. Phone at 200% text, with touch: target sizes too.
        ctx = context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, device_scale_factor=1)
        page = ctx.new_page()
        errors = watch(page)
        ready(page)
        page.keyboard.press('Escape')
        page.wait_for_function('!fleecefall.opening')
        page.touchscreen.tap(200, 400)
        page.wait_for_selector('#touch:not([hidden])')
        targets(page, 'phone tutorial')
        past_tutorial(page)
        text_scale(page, 200)
        page.touchscreen.tap(200, 400)
        targets(page, 'phone home HUD')
        overflow(page, 'phone home HUD')
        axe(page, 'phone home HUD')
        for act, name, wait in [('settings', 'phone settings', '#textsize'), ('shelf', 'phone trophy shelf', None),
                                ('wardrobe', 'phone wardrobe', '.pilots'), ('goals', 'phone goals', '#panelBody .row'),
                                ('flock', 'phone Flock', None), ('garage', 'phone garage', None)]:
            panel(page, name, act, wait, ring=False)
            overflow(page, name)
            targets(page, name)
        page.click('#panelClose')
        page.click('#buildBtn')
        page.wait_for_selector('#builder:not([hidden])')
        page.click('[data-piece="pine"]')
        overflow(page, 'phone builder')
        targets(page, 'phone builder')
        axe(page, 'phone builder')
        snap(page, 'a11y-phone-builder')
        page.click('#buildDone')
        page.click('#mapBtn')
        page.wait_for_selector('#starmap:not([hidden])')
        page.evaluate('fleecefall.map.pick("speed")')
        overflow(page, 'phone star map')
        targets(page, 'phone star map')
        axe(page, 'phone star map')
        snap(page, 'a11y-phone-starmap')
        page.click('#mapClose')
        if page.evaluate('!!document.querySelector("#photoBtn")'):
            pause(page)
            page.click('[data-act="photo"]')
            page.wait_for_selector('#photo:not([hidden])')
            overflow(page, 'phone photo mode')
            targets(page, 'phone photo mode')
            axe(page, 'phone photo mode')
            snap(page, 'a11y-phone-photo')
        assert not errors, errors
        ctx.close()
        print('Phone at 200% text, with touch, checked')

    if core:
        # 6. Signed in, against a local Live Flock: Flock, goals, Loomworks room, age question.
        dev = subprocess.Popen(['node', os.path.join(root, 'live-flock', 'testing', 'dev-server.mjs'), '8799', '3', '1'], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
        try:
            live = json.loads(dev.stdout.readline())
            a, b, c = live['pilots']

            def online(pilot, viewport={'width': 1280, 'height': 720}):
                x = context(viewport=viewport)
                x.add_init_script('globalThis.FLEECEFALL_SERVER = ' + json.dumps(live['endpoint']) + '; sessionStorage.setItem("rsPilotSession", ' + json.dumps(pilot['session']) + ')')
                p = x.new_page()
                return x, p, watch(p)

            ctx, page, errors = online(a)
            ready(page)
            past_tutorial(page)
            page.wait_for_function('fleecefall.online.state.status === "synced"', timeout=30000)
            page.evaluate(f'fleecefall.online.call("friend-add", {{ code: {json.dumps(b["code"])} }})')
            axe(page, 'signed-in home HUD')
            for act, name, wait in [('flock', 'signed-in Flock', '#panelBody .row'), ('account', 'signed-in account', None),
                                    ('goals', 'signed-in goals', '.goals'), ('loom', 'signed-in Loomworks', '#loomName')]:
                panel(page, name, act, wait)
            page.fill('#loomName', 'Study table')
            page.click('form[data-form=loom-create] [type=submit]')
            page.wait_for_selector('#loomRoom')
            page.fill('#loomText', 'Hello')
            page.press('#loomText', 'Enter')
            page.wait_for_selector('.loomLog li')
            page.click('[data-act=loom-focus][data-min="25"]')
            page.wait_for_selector('.focusClock')
            axe(page, 'Loomworks room')
            focus_ring(page, 'Loomworks room')
            snap(page, 'a11y-loom-room')
            page.click('#panelClose')
            pause(page)
            page.click('[data-act="flock"]')
            page.wait_for_selector('#panelBody [data-act="person"]', timeout=15000) if page.locator('#panelBody [data-act="person"]').count() else None
            if page.locator('#panelBody [data-act="person"]').count():
                page.click('#panelBody [data-act="person"] >> nth=0')
                page.wait_for_timeout(400)
                axe(page, 'safety options')
                focus_ring(page, 'safety options')
            assert not errors, errors
            ctx.close()

            ctx, page, errors = online(c, {'width': 390, 'height': 844})
            ready(page)
            past_tutorial(page)
            page.wait_for_function('fleecefall.online.state.status === "synced"', timeout=30000)
            pause(page)
            page.click('[data-act=flock]')
            page.wait_for_selector('form[data-form=age]')
            axe(page, 'age question')
            focus_ring(page, 'age question')
            overflow(page, 'age question')
            assert not errors, errors
            ctx.close()
            print('Signed-in screens checked')
        finally:
            dev.kill()
    browser.close()

out = os.getenv('A11Y_REPORT')
if out:
    with open(out, 'w') as f:
        json.dump(report, f, indent=1, ensure_ascii=False)
if failures:
    print(f'{len(failures)} accessibility failures:')
    for f in failures:
        print(' -', f)
    sys.exit(1)
print('Fleecefall accessibility checklist passed on every screen')
