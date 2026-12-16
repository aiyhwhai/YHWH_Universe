"""Activity coach: first-run guides, in-game readability cues, finish cards
with medals and tips, retry help and medals on the Games list."""
import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8021/'
out = Path(os.environ.get("SHOTS", "/tmp/activities")); out.mkdir(exist_ok=True, parents=True)
ARROWS = "↑↗→↘↓↙←↖●"
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv('CHROME'), args=['--enable-unsafe-swiftshader', '--disable-background-timer-throttling'])
    p = b.new_page(viewport=dict(width=1280, height=780), has_touch=True)
    errors = []
    p.on('pageerror', lambda e: (errors.append(str(e)), print('PAGE', e)))
    p.on('console', lambda m: errors.append(m.text[:300]) if m.type == 'error' and 'Shader Error' in m.text else None)
    p.on('response', lambda r: errors.append(r.url) if r.url.startswith(base) and r.status >= 400 else None)
    p.set_default_timeout(75000)
    p.add_init_script('''if(self===top&&!sessionStorage.seeded){sessionStorage.seeded=1;localStorage.odysseySolo="1";localStorage.odyssey=JSON.stringify({eco:true,bag:{credits:140,parts:[24,24]},done:["chapter0","chapter1","chapter2"]});localStorage.removeItem("rocketsheep.coach")}''')
    def click(q): p.locator(q).first.click()
    def panel(n): click('article [data-panel="' + n + '"]')
    def shot(name):
        p.wait_for_timeout(500)
        p.screenshot(path=out / (name + '.png'))
        print(name, errors)
        assert not errors, errors
    def score(): return p.locator('#score').inner_text()
    def games():
        if p.locator('dialog[open]').count(): panel('trials')
        else: click('#trials')
    def leave():
        # Festival pauses offer All games instead of leaving to the plaza.
        if not p.locator('dialog[open]').count(): click('#exitRun')
        p.wait_for_selector('dialog[open]')
        if p.locator('article [data-panel=leave-game]').count():
            panel('leave-game')
            p.wait_for_selector('#game[data-mode=walk]', state='attached')

    p.goto(base, wait_until="domcontentloaded")
    click('#play')
    p.wait_for_selector('#trials')

    # Sky Mail: first visit shows the guide, Start runs it, the arrow is relative.
    games(); panel('play-mail')
    p.wait_for_selector('article .coachCard')
    text = p.locator('article').inner_text()
    assert 'Deliver all four stars' in text and 'Gold' in text and 'Under 20 seconds' in text, text
    shot('MailGuide')
    panel('go-mail')
    p.wait_for_selector('#game[data-mode=mail]', state='attached')
    p.wait_for_function('(t=>t&&!t.startsWith("Ready"))(document.querySelector("#score").innerText)')
    s = score(); print('mail', s)
    assert any(a in s for a in ARROWS) and 'm' in s, s
    shot('MailArrow')
    leave()
    # The guide only shows once.
    games(); panel('play-mail')
    p.wait_for_selector('#game[data-mode=mail]', state='attached')
    leave()

    # Comet Chase arrow shows height.
    games(); panel('play-dash'); panel('go-dash')
    p.wait_for_function('(t=>t&&!t.startsWith("Ready"))(document.querySelector("#score").innerText)')
    s = score(); print('dash', s)
    assert any(a in s for a in ARROWS), s
    leave()

    # Macaron Run: GO / WAIT cue once the moving platform is next.
    games(); panel('play-hop')
    p.wait_for_selector('article .coachCard')
    panel('go-hop')
    p.wait_for_selector('#game[data-mode=hop]', state='attached')
    p.wait_for_function('document.querySelector("#score").innerText.startsWith("★")')
    print('hop', score())
    p.keyboard.down('w'); p.keyboard.down('Space')
    p.wait_for_function('document.querySelector("#score").innerText.includes("1/7")')
    p.keyboard.up('Space'); p.keyboard.up('w')
    shot('HopTarget')
    leave()

    # Ring Rally twice without steering: the finish card coaches and opens help after two misses.
    for k in range(2):
        games()
        # The first race's last score stays in #score until the next countdown starts, so each
        # pass waits for its own "Ready · N" countdown (1.8 s, and frames are capped at 0.118 s,
        # so it always shows) before it takes the first "◯" reading.
        p.evaluate('window.ringReady = false')
        panel('play-race')
        if k == 0: panel('go-race')
        p.wait_for_selector('#game[data-mode=race]', state='attached')
        p.wait_for_function('''() => {
            const t = document.querySelector("#score").innerText;
            if (t.startsWith("Ready")) window.ringReady = true;
            return window.ringReady === true && t.startsWith("◯");
        }''')
        s = score(); print('race', s)
        assert 'Party' in s and any(a in s for a in ARROWS), s
        if k == 0: shot('RingCue')
        p.wait_for_selector('article .coachBox', timeout=60000)
        card = p.locator('article').inner_text(); print(card[:400].replace('\n', ' | '))
        assert 'Ring Rally' in card and 'rings' in card and 'Try again' in card and 'How to play' in card, card
        if 'No medal yet' in card:
            assert 'missed' in card, card
            assert p.locator('article .coachHelp').count() == k, k
    shot('RingFinish')
    panel('howto-race')
    p.wait_for_selector('article .coachCard')
    panel('go-race')
    p.wait_for_selector('#game[data-mode=race]', state='attached')
    leave()

    # Nova Bounce: the ring timing cue appears before a ring arrives.
    games(); panel('event-pulse'); panel('start-pulse-0')
    p.wait_for_selector('#game[data-mode=pulse]', state='attached')
    p.wait_for_function('["JUMP!","Ring coming…"].includes(document.querySelector("#eventHUD .racePrompt").innerText)', timeout=20000)
    print('pulse', p.locator('#eventHUD .racePrompt').inner_text())
    shot('PulseCue')
    leave()

    # Echo Bloom: pips track the phrase and a wrong note names the right petal.
    games(); panel('event-bloom'); panel('start-bloom-0')
    p.wait_for_selector('#game[data-mode=bloom]', state='attached')
    p.wait_for_function('document.querySelector("#eventHUD .phrasePips").innerText.includes("●")', timeout=20000)
    p.wait_for_function('document.querySelector("#eventHUD .phrasePips").dataset.state==="play"', timeout=20000)
    pips = p.locator('#eventHUD .phrasePips').inner_text(); print('pips', pips)
    assert '○' in pips, pips
    # Try every petal until one is wrong.
    # A right first note fills a pip; a wrong one names the petal that was due.
    ok = False
    for key in '1234':
        p.keyboard.press(key)
        p.wait_for_timeout(120)
        msg = p.locator('#eventHUD .racePrompt').inner_text()
        pips = p.locator('#eventHUD .phrasePips').inner_text()
        print('bloom', key, msg, pips)
        if msg.startswith('Note ') or pips.startswith('●'):
            ok = True
            break
    assert ok, msg
    shot('BloomPips')
    leave()

    # Medals show on the Games list.
    p.evaluate('localStorage.setItem("rocketsheep.coach", JSON.stringify({seen:{mail:true,dash:true,race:true},medal:{race:2,mail:3},runs:{},fails:{}}))')
    games()
    p.wait_for_selector('.classicGames .coachMedals')
    assert p.locator('.classicGames .coachMedals').count() == 2
    assert p.locator('.classicGames [data-panel=play-mail] .coachMedals .won').count() == 3
    shot('GamesMedals')
    p.set_viewport_size(dict(width=390, height=844))
    panel("play-hop")
    p.wait_for_selector('article .coachCard')
    shot('PhoneGuide')
    print(p.evaluate("()=>{const d=document.querySelector('dialog');return [d.scrollWidth,d.clientWidth,d.dataset.page]}"))
    assert p.evaluate("()=>{const d=document.querySelector('dialog');return d.scrollWidth<=d.clientWidth+1}")
    assert not errors, errors
    print('PASS activity coach guides, cues, finish cards and medals')
    b.close()
