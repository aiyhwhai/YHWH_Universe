"""The critical path against a deployed environment (build list A7, T06, T07).

    python tests/staging.py https://fleecefall-staging.rocketsheep.workers.dev/ \
        https://live-flock-staging.rocketsheep.workers.dev [release]

Unlike the other suites, nothing is stubbed: the game is the deployed copy,
the server is the deployed Live Flock and the database is real. A made-up
Phantom wallet (an Ed25519 key in the page, signing with WebCrypto) signs in
through the classic game's account panel, so the sign-in text the game builds
must match the one the server builds for this environment. Then:

  1. both games load without errors, and every server call goes to this
     environment's Live Flock (never the old chatgpt.site host);
  2. Fleecefall picks up the session, the welcome Wool is paid by the server
     and a set piece is bought through the server ledger;
  3. a second device signs in with the same wallet and gets the game back
     from the cloud (T06);
  4. the account is deleted again;
  5. a save from a newer release opens read-only and is left untouched (T40).

A game on localhost (python -m http.server, with SITE set to the staging
address, which the sign-in text names) tests this checkout's game against the
staging server; pull requests do this, so the check never waits for staging
to be released.

FLOCK_RELAY=http://localhost:8790 sends the server calls to a local Worker
(live-flock/testing/local-flock.mjs) instead, to try the suite offline with
the game served on localhost.
"""
import os, sys, json, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

game = sys.argv[1] if len(sys.argv) > 1 else 'https://fleecefall-staging.rocketsheep.workers.dev/'
flock = (sys.argv[2] if len(sys.argv) > 2 else 'https://live-flock-staging.rocketsheep.workers.dev').rstrip('/')
release = sys.argv[3] if len(sys.argv) > 3 else os.environ.get('RELEASE', '')
relay = os.environ.get('FLOCK_RELAY')
# The address the sign-in text names: the game's own, except for a local copy,
# which uses staging's (src/environments.js).
site = os.environ.get('SITE', game)
# A copy of the game served from this checkout on localhost (pull requests):
# it talks to the staging server, which allows localhost.
local = game.startswith(('http://localhost', 'http://127.0.0.1'))
out = Path(os.environ.get('SHOTS', '/tmp/staging')); out.mkdir(exist_ok=True, parents=True)
ff = game + 'fleecefall/'

# A Phantom stand-in. The key is made in the page, or imported (pkcs8 hex) so
# that a second device can use the same wallet.
WALLET = '''
(() => {
  const A = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  const b58 = (bytes) => { let n = 0n; for (const b of bytes) n = n * 256n + BigInt(b);
    let s = ""; while (n > 0n) { s = A[Number(n % 58n)] + s; n /= 58n; }
    for (const b of bytes) { if (b) break; s = "1" + s; } return s; };
  const hex = (h) => Uint8Array.from(h.match(/../g), (x) => parseInt(x, 16));
  let pair = null, publicKey = null;
  const wallet = {
    isPhantom: true, isConnected: false, publicKey: null,
    async connect() {
      if (!pair) {
        const saved = sessionStorage.getItem("testWallet");
        if (saved) {
          const priv = await crypto.subtle.importKey("pkcs8", hex(saved), "Ed25519", true, ["sign"]);
          const jwk = await crypto.subtle.exportKey("jwk", priv);
          const pub = await crypto.subtle.importKey("jwk", { kty: jwk.kty, crv: jwk.crv, x: jwk.x }, "Ed25519", true, ["verify"]);
          pair = { privateKey: priv, publicKey: pub };
        } else {
          pair = await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"]);
          const p8 = new Uint8Array(await crypto.subtle.exportKey("pkcs8", pair.privateKey));
          sessionStorage.setItem("testWallet", Array.from(p8, (b) => b.toString(16).padStart(2, "0")).join(""));
        }
        const raw = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
        publicKey = { toBytes: () => raw, toString: () => b58(raw), toBase58: () => b58(raw) };
      }
      wallet.publicKey = publicKey; wallet.isConnected = true;
      return { publicKey };
    },
    async signMessage(message) {
      window.__signed = new TextDecoder().decode(message);
      const sig = await crypto.subtle.sign("Ed25519", pair.privateKey, message);
      return { signature: new Uint8Array(sig), publicKey };
    },
    async disconnect() { wallet.isConnected = false; },
    on() {}, off() {}, removeListener() {},
  };
  window.phantom = { solana: wallet };
})();
'''

calls = []


def forward(route):
    req = route.request
    url = req.url.replace(flock, relay)
    headers = {k: v for k, v in req.headers.items() if k.lower() in ('origin', 'content-type')}
    try:
        res = urllib.request.urlopen(urllib.request.Request(url, data=req.post_data_buffer, method=req.method, headers=headers))
        status, body, h = res.status, res.read(), dict(res.headers)
    except urllib.error.HTTPError as e:
        status, body, h = e.code, e.read(), dict(e.headers)
    route.fulfill(status=status, body=body, headers=h)


def device(browser, wallet=None):
    # The game's Content-Security-Policy stays on: wait() polls without eval,
    # so this run also proves the policy lets the game reach its server.
    ctx = browser.new_context(viewport={'width': 1280, 'height': 760})
    ctx.add_init_script(WALLET)
    if wallet:
        ctx.add_init_script('sessionStorage.setItem("testWallet", %s)' % json.dumps(wallet))
    if relay:
        ctx.route(flock + '/**', forward)
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and 'WebGL' not in m.text and errors.append(m.text))
    page.on('request', lambda r: calls.append(r.url) if not r.url.startswith(game) and not r.url.startswith('data:') else None)
    page.set_default_timeout(90000)
    return ctx, page, errors


def wait(page, expr, timeout=90000):
    """page.wait_for_function without eval: the game's CSP (script-src 'self')
    blocks the string predicates Playwright polls with, and the suite keeps
    the CSP on so that it proves the policy lets the game reach its server."""
    import time
    end = time.monotonic() + timeout / 1000
    while True:
        try:
            if page.evaluate(expr):
                return
        except Exception as e:
            if 'Execution context was destroyed' not in str(e) and 'navigat' not in str(e).lower():
                raise
        if time.monotonic() > end:
            raise TimeoutError(f'{timeout} ms waiting for {expr}')
        page.wait_for_timeout(250)


def snap(page, name):
    page.wait_for_timeout(400)
    page.screenshot(path=str(out / (name + '.png')))


def sign_in(page):
    """The classic game's account panel, as a player uses it."""
    page.goto(game + '?account', wait_until='domcontentloaded')
    page.wait_for_selector('dialog[open] [data-user="phantom"]')
    page.click('[data-user="phantom"]')
    wait(page, 'sessionStorage.getItem("rsPilotSession")?.length === 64', timeout=60000)
    page.wait_for_selector('dialog[open] [data-user="logout"]')
    signed = page.evaluate('window.__signed')
    host = site.split('/')[2]
    assert signed.startswith(host + ' wants you to sign in'), signed[:80]
    assert ('URI: ' + site) in signed, signed


def finish_tutorial(page):
    for x, y, z, step in [(-3.8, 0, 2.8, 'jump'), (3.6, 1.1, 3.6, 'jet'), (-1.6, 4.1, 6.0, 'repair')]:
        page.evaluate(f'fleecefall.teleport({x},{y},{z})')
        wait(page, f'fleecefall.tutorial === "{step}"')
    page.evaluate('fleecefall.teleport(0.8,0,1.6)')
    page.wait_for_selector('#prompt:not([hidden])')
    page.keyboard.press('e')
    wait(page, 'fleecefall.save.flags.includes("tutorial")')


def fleecefall(page):
    page.goto(ff, wait_until='domcontentloaded')
    wait(page, 'window.fleecefall !== undefined')
    wait(page, 'fleecefall.opening !== undefined')
    if page.evaluate('fleecefall.opening'):
        page.keyboard.press('Escape')
        wait(page, '!fleecefall.opening')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'), args=['--enable-unsafe-swiftshader'])
    try:
        # 0. Which release is serving.
        if not relay:
            # Cloudflare refuses urllib's default user agent.
            get = lambda u: json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'fleecefall-staging-check/1'})))
            server = get(flock + '/health')
            if local:
                print('Local game from this checkout, server', server)
            else:
                served = get(game + '__release')
                print('Staging site', served, 'server', server)
                if release:
                    assert served['release'] == release, served
            if release:
                assert server['release'] == release, server

        # 1. The classic game loads and signs in with Phantom.
        ctx, page, errors = device(browser)
        page.goto(game, wait_until='domcontentloaded')
        page.wait_for_load_state('load')
        page.wait_for_timeout(1500)
        snap(page, '1-classic')
        sign_in(page)
        snap(page, '1-signed-in')
        wallet = page.evaluate('sessionStorage.getItem("testWallet")')
        print('Classic game: Phantom sign-in against', flock)

        # 2. Fleecefall in the same tab picks up the session; Wool and the
        # ledger are the server's.
        fleecefall(page)
        finish_tutorial(page)
        wait(page, 'fleecefall.online.state.status === "synced"', timeout=60000)
        # The welcome 10,000 is paid by the server. Guest Wool the device
        # earned before the session reached Fleecefall is carried into the
        # account too (B7), so the balance is 10,000 plus whatever was carried.
        try:
            wait(page, 'fleecefall.save.wool.server && fleecefall.save.wool.server.balance >= 10000 && !fleecefall.save.wool.pending.length', timeout=60000)
        except TimeoutError:
            print('Wool state:', page.evaluate('JSON.stringify({wool: fleecefall.save.wool, online: fleecefall.online.state})'))
            raise
        start = page.evaluate('fleecefall.save.wool.server.balance')
        assert start >= 10000, start
        if start != 10000:
            print('Wool carried from the guest save into the account:', start - 10000)
        page.keyboard.press('b')
        page.wait_for_selector('#builder:not([hidden])')
        page.click('[data-piece="puff-bush"]')
        assert page.evaluate('fleecefall.builder.placeAt(3, -3)')
        wait(page, f'fleecefall.save.wool.server.balance === {start - 2500}')
        page.click('#buildDone')
        page.wait_for_selector('#builder', state='hidden')
        wait(page, 'fleecefall.online.state.status === "synced"', timeout=60000)
        page.evaluate('fleecefall.online.cloud.flush()')
        wait(page, 'fleecefall.online.state.status === "synced"', timeout=60000)
        save_id = page.evaluate('fleecefall.save.id')
        snap(page, '2-fleecefall-synced')
        print('Fleecefall: welcome Wool from the server, a set piece bought through the ledger, synced')
        assert not errors, errors

        # 3. A second device with the same wallet gets the game back (T06).
        ctx2, page2, errors2 = device(browser, wallet)
        sign_in(page2)
        fleecefall(page2)
        wait(page2, '["synced", "choose"].includes(fleecefall.online.state.status)', timeout=60000)
        if page2.evaluate('fleecefall.online.state.status') == 'choose':
            page2.evaluate('fleecefall.online.choose("cloud")')
            wait(page2, 'fleecefall.online.state.status === "synced"', timeout=60000)
        wait(page2, 'fleecefall.save.island.owned["puff-bush"] === 1', timeout=60000)
        assert page2.evaluate('fleecefall.save.id') == save_id
        assert page2.evaluate('fleecefall.save.flags.includes("tutorial")')
        assert page2.evaluate('fleecefall.save.wool.server.balance') == start - 2500
        snap(page2, '3-second-device')
        print('Second device: the same wallet restores the game from the cloud (T06)')
        assert not errors2, errors2

        # 4. Clean up: delete the test account.
        gone = page2.evaluate('fleecefall.online.call("delete", { confirm: "delete my account" })')
        assert gone['status'] == 200, gone
        print('Test account deleted')

        # 5. Rescue of a newer save (T40): a save written by a newer release
        # opens read-only in this one and is never written over, so rolling
        # a release back cannot destroy progress made on the newer one.
        ctx3, page3, errors3 = device(browser)
        fleecefall(page3)
        newer = page3.evaluate("""() => { const s = JSON.parse(localStorage.getItem("fleecefall.save"));
            s.schema = 99; s.fromTheFuture = { kept: true }; const text = JSON.stringify(s);
            localStorage.setItem("fleecefall.save", text); return text; }""")
        # The notice is a toast that fades after six seconds; note it whenever
        # it appears, however slow the start.
        ctx3.add_init_script("""new MutationObserver(() => { if (document.body?.textContent.includes("newer version of the game")) window.__sawNewer = true; })
            .observe(document, { subtree: true, childList: true, characterData: true });""")
        page3.goto(ff, wait_until='domcontentloaded')
        wait(page3, 'window.fleecefall !== undefined', timeout=180000)
        wait(page3, 'window.__sawNewer === true', timeout=30000)
        page3.evaluate('fleecefall.teleport(-3.8,0,2.8)')
        page3.wait_for_timeout(2500)
        page3.evaluate('dispatchEvent(new Event("pagehide"))')
        page3.wait_for_timeout(500)
        assert page3.evaluate('localStorage.getItem("fleecefall.save")') == newer
        snap(page3, '5-newer-save')
        print('Newer save: opens read-only and stays byte for byte (T40)')
        assert not errors3, errors3
        ctx3.close()

        api = sorted({u.split('?')[0] for u in calls if '/v1' in u})
        assert api and all(u.startswith(flock + '/v1') for u in api), api
        assert not any('chatgpt.site' in u for u in calls)
        print('Every server call went to', flock, ':', ', '.join(u[len(flock):] for u in api))
        ctx.close(); ctx2.close()
    finally:
        browser.close()
print('Staging critical path passed')
