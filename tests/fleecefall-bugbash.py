"""L6 bug bash: exploratory paths that tests/fleecefall.py doesn't walk.

It plays through them and lists every problem it meets instead of stopping
at the first, so it can be rerun before each release (M2) and its list
compared with docs/handoff/bug-bash.md. Not part of CI.

Serve the repository root, then run
python tests/fleecefall-bugbash.py http://localhost:8021/"""
import json, os, sys
from playwright.sync_api import sync_playwright
base = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8021/'; ff = base + 'fleecefall/'
issues = []
def note(area, what): issues.append((area, what)); print('ISSUE', area, '·', what, flush=True)
def watch(page, area):
    page.on('pageerror', lambda e: note(area, 'page error: ' + str(e)[:200]))
    page.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and note(area, 'console: ' + m.text[:200]))
    page.set_default_timeout(45000)
def ready(page, url=ff):
    page.goto(url); page.wait_for_function('window.fleecefall && fleecefall.opening')
    page.keyboard.press('Escape'); page.wait_for_function('!fleecefall.opening')
    page.keyboard.press('Escape'); page.click('[data-act="skipTutorial"]')
    page.wait_for_function('fleecefall.save.flags.includes("tutorial")', timeout=90000); page.wait_for_timeout(500)
def pad(page):
    page.evaluate('''() => { const p = { connected: true, axes: [0,0,0,0], buttons: Array.from({length: 17}, () => ({pressed:false})) }; window.__pad = p; navigator.getGamepads = () => [p]; }''')
def tap(page, i):
    page.evaluate(f'__pad.buttons[{i}].pressed = true'); page.wait_for_timeout(250)
    page.evaluate(f'__pad.buttons[{i}].pressed = false'); page.wait_for_timeout(250)
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv('CHROME'), args=['--enable-unsafe-swiftshader'])
    # A. Photo mode around the game.
    c = b.new_context(viewport={'width': 1280, 'height': 720}, bypass_csp=True); p = c.new_page(); watch(p, 'photo')
    ready(p)
    p.keyboard.press('b'); p.wait_for_selector('#builder:not([hidden])'); p.keyboard.press('p'); p.wait_for_timeout(500)
    if p.evaluate('!!fleecefall.photo?.active'): note('photo', 'P opens photo mode over the builder')
    p.click('#buildDone'); p.wait_for_selector('#builder', state='hidden')
    p.keyboard.press('m'); p.wait_for_selector('#starmap:not([hidden])'); p.keyboard.press('p'); p.wait_for_timeout(500)
    if p.evaluate('!!fleecefall.photo?.active'): note('photo', 'P opens photo mode over the star map')
    p.evaluate('fleecefall.map.pick("sport")'); p.click('#mapCard [data-warp="sport"]'); p.wait_for_function('fleecefall.where === "sport"')
    p.keyboard.press('p'); p.wait_for_selector('#photo:not([hidden]) .photoBar')
    p.set_viewport_size({'width': 700, 'height': 900}); p.wait_for_timeout(600)
    asp = p.evaluate('(() => { const v = document.querySelector("#view"); return [v.clientWidth, v.clientHeight]; })()')
    p.keyboard.press('p'); p.wait_for_selector('.photoShot img')
    w = p.evaluate('document.querySelector(".photoShot img").naturalWidth')
    if w < 650: note('photo', f'photo after a resize is {w}px wide for a {asp} view')
    p.keyboard.press('Escape'); p.keyboard.press('Escape'); p.wait_for_selector('#photo', state='hidden')
    if p.evaluate('fleecefall.where') != 'sport': note('photo', 'leaving photo mode moved the player')
    p.set_viewport_size({'width': 1280, 'height': 720})
    # Gamepad: Start opens pause? In photo mode B and Start close it.
    pad(p); p.keyboard.press('p'); p.wait_for_selector('#photo:not([hidden]) .photoBar')
    p.evaluate('__pad.buttons[0].pressed = true'); p.wait_for_timeout(1200); p.evaluate('__pad.buttons[0].pressed = false')  # A on the focused shutter; held long enough for a slow software-rendered frame
    p.wait_for_timeout(1500)
    if not p.locator('.photoShot').count(): note('gamepad', 'A on the shutter does not take a photo')
    tap(p, 1); p.wait_for_timeout(300); tap(p, 1); p.wait_for_timeout(500)
    if p.evaluate('!!fleecefall.photo?.active'): note('gamepad', 'B twice does not leave photo mode')
    p.evaluate('navigator.getGamepads = () => []')
    # Rebinding photo to M swaps with the map.
    p.keyboard.press('Escape'); p.click('[data-act="settings"]'); p.click('.tabs [data-act="controls"]')
    p.click('[data-act="rebind"][data-action="photo"]'); p.keyboard.press('m'); p.wait_for_selector('text=Swapped')
    keys = p.evaluate('[fleecefall.save.settings.keys.photo, fleecefall.save.settings.keys.map]')
    if keys != ['KeyM', 'KeyP']: note('controls', f'photo/map swap gave {keys}')
    p.click('[data-act="keys-reset"]'); p.click('#panelClose')
    # Reduced motion cycles System, On, Off.
    p.keyboard.press('Escape'); p.click('[data-act="settings"]')
    seen = []
    for _ in range(3):
        p.click('[data-key="motion"]'); seen.append(p.evaluate('fleecefall.save.settings.reducedMotion'))
    if seen != [True, False, None]: note('settings', f'reduced motion cycles {seen}, expected On, Off, System')
    p.click('#panelClose')
    # Reload in photo mode.
    p.keyboard.press('p'); p.wait_for_selector('#photo:not([hidden])'); p.reload()
    p.wait_for_function('window.fleecefall && !fleecefall.opening'); p.wait_for_timeout(800)
    if not p.locator('#hud').is_visible(): note('photo', 'HUD missing after reloading in photo mode')
    c.close()
    # B. Portuguese on a phone at 200%: every pause menu entry.
    c = b.new_context(viewport={'width': 360, 'height': 740}, locale='pt-PT', has_touch=True, is_mobile=True, bypass_csp=True); p = c.new_page(); watch(p, 'pt-PT phone')
    ready(p)
    p.keyboard.press('Escape'); p.click('[data-act="settings"]')
    p.evaluate('(() => { const r = document.querySelector("#textsize"); r.value = 200; r.dispatchEvent(new Event("change", {bubbles:true})); })()')
    p.click('#panelClose')
    acts = None
    p.keyboard.press('Escape'); acts = p.evaluate('[...document.querySelectorAll("#panelBody .menuList [data-act]")].map(b => b.dataset.act)')
    p.click('#panelClose')
    for a in acts:
        if a in ('resume', 'map', 'build', 'opening', 'photo', 'skipTutorial', 'home'): continue
        p.keyboard.press('Escape'); p.click(f'#panelBody [data-act="{a}"]'); p.wait_for_timeout(900)
        bad = p.evaluate('''() => { const W = innerWidth, out = [];
          for (const e of document.querySelectorAll("#panel *")) { if (!e.offsetParent || e.closest(".sr")) continue;
            const r = e.getBoundingClientRect(); if (r.width && (r.right > W + 2 || r.left < -2)) out.push(e.tagName + "." + e.className); }
          const en = /\\b(the|your|and|with)\\b/i.test(document.querySelector("#panelBody")?.innerText || "") ? (document.querySelector("#panelBody").innerText.match(/[^.\\n]*\\b(the|your|and|with)\\b[^.\\n]*/i) || [""])[0] : "";
          return { out: out.slice(0, 3), en }; }''')
        if bad['out']: note('pt-PT phone', f'{a}: sticks out sideways: {bad["out"]}')
        if bad['en']: note('pt-PT phone', f'{a}: English left in Portuguese: "{bad["en"][:90]}"')
        if p.locator('#panelClose').is_visible(): p.click('#panelClose')
    c.close()
    b.close()
print(json.dumps(issues, ensure_ascii=False, indent=1))
sys.exit(1 if issues else 0)
