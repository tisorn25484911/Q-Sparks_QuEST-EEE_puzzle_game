# Checks the live 3D art inside the player build, with the draw loop stopped (?still3d) so frames are
# rendered only on request: the laboratory mounts, a capsule can be picked and turned, the close-up and
# Escape work, the doorway cue runs, the hall of signs plays its way in and pins a scanner tab to every piece,
# a piece can be picked from its tab or in the picture and read close up, the ending mounts with its hologram,
# and nothing errors. The same rooms are then checked as films with ?no3d.
#   python3 tests/art3d.py            (writes screenshots to tests/out-3d/)
import asyncio, os, json, pathlib
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
HTML = ROOT.parents[2] / 'html'
OUT = ROOT / 'tests' / 'out-3d'
ARGS = ['--no-sandbox', '--use-angle=vulkan', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
PROJECT = '''(j => { const s = MG3D.debug.scene(), v = s.caps[j].hit.position.clone(); v.project(s.camera);
  const r = document.querySelector('.mg3d-canvas').getBoundingClientRect(); return [r.left + (v.x * .5 + .5) * r.width, r.top + (-v.y * .5 + .5) * r.height]; })'''


async def settle(pg):
    await pg.evaluate('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))')


async def main():
    OUT.mkdir(exist_ok=True)
    fails = []
    check = lambda ok, msg: (print(('ok   ' if ok else 'FAIL ') + msg), None if ok else fails.append(msg))
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS)
        pg = await b.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
        pg.set_default_timeout(180000)
        errors = []
        pg.on('console', lambda m: errors.append(m.text) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None)
        pg.on('pageerror', lambda e: errors.append(str(e)))
        await pg.goto('file://' + str(HTML / 'marble-gate.html') + '?still3d')
        await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(1200)
        # the dispatch: the night side of Earth from orbit, live, with its imagery loaded
        await pg.wait_for_function('MG3D.active === "orbit" && MG3D.debug.scene() && MG3D.debug.scene().ready', timeout=120000)
        orbit = await pg.evaluate('({active: MG3D.active, canvas: !!document.querySelector(".dispatch-art.has-3d .mg3d-canvas"), video: !!document.querySelector(".dispatch-art video"), status: MG3D.status()})')
        check(orbit['active'] == 'orbit' and orbit['canvas'] and not orbit['video'] and orbit['status'].startswith('live'), 'the dispatch shows Earth from orbit in live 3D ' + json.dumps(orbit))
        await pg.evaluate('MG3D.debug.renderAt(1.1, 1/30, 2)'); await settle(pg)
        await pg.screenshot(path=str(OUT / 'dispatch.png'))
        await pg.evaluate('document.querySelector(\'[data-act="begin"]\').click()'); await pg.wait_for_timeout(1500)
        state = await pg.evaluate('({active: MG3D.active, canvas: !!document.querySelector(".lab-head.has-3d .mg3d-canvas"), video: !!document.querySelector(".lab-head video"), status: MG3D.status(), icons: [...document.querySelectorAll(".tray .capsule img")].filter(i => i.complete && i.naturalWidth > 0).length})')
        check(state['active'] == 'lab' and state['canvas'] and not state['video'] and state['status'].startswith('live'), 'laboratory runs in live 3D with no film behind it ' + json.dumps(state))
        check(state['icons'] == 4, 'the four tray buttons show the rendered capsules')
        await pg.evaluate('MG3D.debug.renderAt(4, 1/30, 60)'); await settle(pg)
        await pg.screenshot(path=str(OUT / 'lab.png'))
        # pick capsule C in the scene: the game's tray follows
        x, y = await pg.evaluate(PROJECT + '(2)')
        await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x + 70, y + 12, steps=6); await pg.mouse.up(); await pg.wait_for_timeout(300)
        tray = await pg.evaluate('GAME.S.tray')
        check(tray == 2, f'clicking capsule C selects tray C (tray = {tray})')
        spin = await pg.evaluate('MG3D.debug.scene().spin[2]')
        check(abs(spin['yaw'] - 2 * 1.7) > 0.3, 'dragging turns the molecule (yaw %.2f)' % spin['yaw'])
        x, y = await pg.evaluate(PROJECT + '(2)')
        await pg.mouse.click(x, y); await pg.wait_for_timeout(200)
        check(await pg.evaluate('MG3D.debug.scene().focusOn'), 'clicking the selected capsule moves in for a closer look')
        await pg.evaluate('MG3D.debug.renderAt(7, 1/30, 90)'); await settle(pg)
        await pg.screenshot(path=str(OUT / 'lab-close.png'), clip={'x': 0, 'y': 60, 'width': 1440, 'height': 460})
        await pg.keyboard.press('Escape')
        check(not await pg.evaluate('MG3D.debug.scene().focusOn'), 'Escape steps back to the room')
        # selecting through the tray buttons moves the scanner to that capsule
        await pg.evaluate('document.querySelector(\'[data-act="tray"][data-i="3"]\').click()'); await pg.wait_for_timeout(200)
        check(await pg.evaluate('MG3D.debug.scene().state.sel') == 3, 'tray buttons drive the scene selection')
        # the doorway opens and the camera moves into it
        await pg.evaluate('GAME.S.gate = true; GAME.render(); MG3D.cue("door")')
        await pg.evaluate('MG3D.debug.renderAt(12, 1/30, 75)'); await settle(pg)
        door = await pg.evaluate('({door: MG3D.debug.scene().door, cam: MG3D.debug.scene().doorFocus})')
        check(door['door'] > 0.9 and door['cam'] > 0.9, 'doorway opens and the camera moves in ' + json.dumps(door))
        await pg.screenshot(path=str(OUT / 'lab-door.png'), clip={'x': 0, 'y': 60, 'width': 1440, 'height': 460})
        # the hall of signs: the way in starts on the open doorway, looks left and right, and comes to rest
        await pg.evaluate('GAME.go("chamber")'); await pg.wait_for_timeout(500)
        hall = await pg.evaluate('({active: MG3D.active, canvas: !!document.querySelector(".hall-stage.has-3d .mg3d-canvas"), phase: document.querySelector(".hall-stage").dataset.phase, skip: getComputedStyle(document.querySelector(".scan-skip")).display})')
        check(hall['active'] == 'hall' and hall['canvas'] and hall['phase'] == 'intro' and hall['skip'] != 'none', 'the hall mounts in live 3D and its way in begins, with a way to skip it ' + json.dumps(hall))
        start = await pg.evaluate('MG3D.debug.scene().camera.position.toArray().map(v => +v.toFixed(2))')
        check(abs(start[2] - 6.1) < 0.05 and abs(start[1] - 2.22) < 0.05, 'the way in starts where the laboratory left off, before the open doorway ' + json.dumps(start))
        await pg.evaluate('MG3D.debug.renderAt(6.4, 1/30, 192)'); await settle(pg)
        await pg.locator('.hall-stage').screenshot(path=str(OUT / 'hall-left.png'))
        look = await pg.evaluate('(() => { const s = MG3D.debug.scene(), d = s.camera.getWorldDirection(new s.camera.position.constructor()); return +d.x.toFixed(2); })()')
        check(look < -0.25, 'it looks left to wall A on the way in (direction x %.2f)' % look)
        await pg.evaluate('MG3D.debug.renderAt(11.5, 1/30, 160)'); await settle(pg); await pg.wait_for_timeout(200)
        rest = await pg.evaluate('''(() => { const st = document.querySelector('.hall-stage'), r = st.getBoundingClientRect();
          const tabs = [...st.querySelectorAll('.scan-tab')].map(t => { const p = t.querySelector('.scan-pin').getBoundingClientRect(); return {k: t.dataset.k, x: p.left + p.width / 2 - r.left, y: p.top + p.height / 2 - r.top, off: t.dataset.off, vis: getComputedStyle(t).visibility}; });
          return {phase: st.dataset.phase, seen: GAME.S.hall.seen, w: r.width, h: r.height, tabs}; })()''')
        inside = [t for t in rest['tabs'] if 0 < t['x'] < rest['w'] and 0 < t['y'] < rest['h'] and t['off'] != '1' and t['vis'] == 'visible']
        check(rest['phase'] == 'rest' and rest['seen'] and len(inside) == 7, f'the way in comes to rest and all seven pieces carry a visible scanner tab ({len(inside)} pinned inside the picture)')
        await pg.locator('.hall-stage').screenshot(path=str(OUT / 'hall.png'))
        near = await pg.evaluate('''(() => { const P = MG3D.debug.hallOnScreen().pieces, st = document.querySelector('.hall-stage'), r = st.getBoundingClientRect();
          return Object.fromEntries([...st.querySelectorAll('.scan-tab')].map(t => { const p = t.querySelector('.scan-pin').getBoundingClientRect(); return [t.dataset.k, Math.round(Math.hypot(p.left + p.width / 2 - r.left - P[t.dataset.k][0], p.top + p.height / 2 - r.top - P[t.dataset.k][1]))]; })); })()''')
        check(all(v < 260 for v in near.values()), 'each tab is pinned on or beside its own piece ' + json.dumps(near))
        # a piece picked from its tab: the camera flies in, the reading panel opens, Escape steps back
        await pg.click('.scan-tab[data-k="copyC"] .scan-card'); await pg.wait_for_timeout(200)
        await pg.evaluate('MG3D.debug.renderAt(14.5, 1/30, 90)'); await settle(pg)
        fc = await pg.evaluate('''(() => { const s = MG3D.debug.scene(), want = s.focusPose('copyC'); return {focus: GAME.S.hall.focus, d: +s.camera.position.distanceTo(want.pos).toFixed(3), panel: !!document.querySelector('.scan-panel'), phase: document.querySelector('.hall-stage').dataset.phase}; })()''')
        check(fc['focus'] == 'copyC' and fc['d'] < 0.05 and fc['panel'] and fc['phase'] == 'focus', 'picking copy C’s tab flies in close and opens the reading panel ' + json.dumps(fc))
        await pg.locator('.hall-stage').screenshot(path=str(OUT / 'hall-copyC.png'))
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        await pg.evaluate('MG3D.debug.renderAt(17.5, 1/30, 90)'); await settle(pg)
        back = await pg.evaluate('({focus: GAME.S.hall.focus, panel: !!document.querySelector(".scan-panel"), active: document.activeElement.dataset.key})')
        check(back['focus'] is None and not back['panel'] and back['active'] == 'scan-copyC', 'Escape steps back to the hall and returns to copy C’s tab ' + json.dumps(back))
        # a piece picked in the picture itself: wall B; the terminal steps aside so it does not stand in front
        x, y = await pg.evaluate('(() => { const P = MG3D.debug.hallOnScreen().pieces.wallB, r = document.querySelector(".hall-stage").getBoundingClientRect(); return [r.left + P[0], r.top + P[1] + 30]; })()')
        await pg.mouse.click(x, y); await pg.wait_for_timeout(200)
        await pg.evaluate('MG3D.debug.renderAt(21, 1/30, 100)'); await settle(pg)
        wb = await pg.evaluate('({focus: GAME.S.hall.focus, term: MG3D.debug.scene().termGroup.visible})')
        check(wb['focus'] == 'wallB' and not wb['term'], 'clicking wall B in the picture reads it close up, with the terminal out of the way ' + json.dumps(wb))
        await pg.locator('.hall-stage').screenshot(path=str(OUT / 'hall-wallB.png'))
        await pg.click('[data-key="hallFull"]'); await pg.wait_for_timeout(1200)
        top = await pg.evaluate('Math.round(document.querySelector("#piece-wallB").getBoundingClientRect().top)')
        check(0 <= top < 200, f'Full view scrolls to wall B’s panel on the page (top {top} px)')
        await pg.evaluate('GAME.ACT.hallBack(); window.scrollTo(0, 0)')
        # the terminal wakes and the archive's scroll rises from the trestle in 3D, then winds on record by record
        await pg.evaluate('GAME.S.arch.in.a = "ΗΛΙΟΣ"; GAME.S.arch.in.b = "ΥΔΩΡ"; GAME.ACT.wake()'); await pg.wait_for_timeout(400)
        await pg.evaluate("document.querySelector('.shelves').scrollIntoView({block: 'center'})"); await pg.wait_for_timeout(4200)
        sc = await pg.evaluate('({live: MG3D.scroll.live, canvas: !!document.querySelector(".shelves.has-3d .shelf-stage canvas"), rows: getComputedStyle(document.querySelector(".shelf-rows")).display, hall: MG3D.active, count: document.querySelector(".shelf-count").textContent})')
        check(sc['live'] and sc['canvas'] and sc['rows'] == 'none' and sc['hall'] == 'hall' and 'so far: 0.' not in sc['count'], 'the archive’s scroll is drawn in 3D beside the live hall, and reads on record by record ' + json.dumps(sc))
        await pg.locator('.shelves').screenshot(path=str(OUT / 'hall-scroll.png'))
        await pg.click('.shelf-pause'); k0 = await pg.evaluate('document.querySelector(".shelf-count").textContent'); await pg.wait_for_timeout(1300)
        k1 = await pg.evaluate('({n: document.querySelector(".shelf-count").textContent, label: document.querySelector(".shelf-pause").textContent, live: MG3D.scroll.live})')
        check(k1['n'] == k0 and k1['label'] == 'Play the scroll' and k1['live'], 'the 3D scroll pauses and offers to play again ' + json.dumps(k1))
        await pg.click('.shelf-pause'); await pg.wait_for_timeout(300)
        await pg.evaluate('window.scrollTo(0, 0)')
        # the ending
        await pg.evaluate('GAME.S.slip = {ok: true, kind: "found", via: "grover", address: GAME.E.ADDRESS, words: GAME.E.trueWords(), reg: 40, turns: 823549}; GAME.S.done = true; GAME.S.finished = {used: 1800, at: Date.now()}; GAME.go("dawn"); window.scrollTo(0, 0)')
        await pg.wait_for_timeout(800)
        state = await pg.evaluate('({active: MG3D.active, canvas: !!document.querySelector(".finale.has-3d .mg3d-canvas"), credits: !!document.querySelector(".credits")})')
        check(state['active'] == 'finale' and state['canvas'] and state['credits'], 'ending mounts in 3D with its credits line ' + json.dumps(state))
        for t in (2.0, 4.0, 9.0):
            await pg.evaluate(f'MG3D.debug.renderAt({t}, 1/30, {int(t * 30)})'); await settle(pg)
            await pg.screenshot(path=str(OUT / f'end-{t:04.1f}.png'), clip={'x': 0, 'y': 60, 'width': 1440, 'height': 560})
        cap = await pg.evaluate('MG3D.debug.scene().capsule.position.y')
        check(cap > 1.35, 'capsule has risen out of the pillar (y = %.2f)' % cap)
        anchor = await pg.evaluate('getComputedStyle(document.querySelector(".finale")).getPropertyValue("--ax")')
        check(anchor.strip().endswith('px'), 'the "Recorded 2077" stamp follows the projector (' + anchor.strip() + ')')
        # leaving the ending for a room drawn on the page alone (the inner door) stops the scene
        await pg.evaluate('GAME.go("door")'); await pg.wait_for_timeout(300)
        check(await pg.evaluate('MG3D.active') is None, 'leaving a 3D room stops the scene')
        check(not errors, 'no console errors or warnings' + ('' if not errors else ': ' + ' | '.join(errors[:4])))

        # without WebGL 2 (here forced with ?no3d) the same scenes play as films
        fp = await b.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
        ferr = []
        fp.on('console', lambda m: ferr.append(m.text) if m.type == 'error' else None)
        fp.on('pageerror', lambda e: ferr.append(str(e)))
        await fp.goto('file://' + str(HTML / 'marble-gate.html') + '?no3d')
        await fp.evaluate('localStorage.clear()'); await fp.reload(); await fp.wait_for_timeout(1200)
        disp = await fp.evaluate('(() => { const v = document.querySelector(".dispatch-art video"); return {video: !!v, ready: v ? v.readyState : 0, w: v ? v.videoWidth : 0, canvas: !!document.querySelector(".mg3d-canvas")}; })()')
        check(disp['video'] and disp['w'] == 900 and not disp['canvas'], 'without 3D the dispatch plays its film of Earth from orbit ' + json.dumps(disp))
        await fp.evaluate('document.querySelector(\'[data-act="begin"]\').click()'); await fp.wait_for_timeout(1500)
        lab = await fp.evaluate('(() => { const v = document.querySelector(".lab-head video"); return {video: !!v, playing: !!v && !v.paused, ready: v ? v.readyState : 0, w: v ? v.videoWidth : 0, canvas: !!document.querySelector(".mg3d-canvas")}; })()')
        check(lab['video'] and lab['w'] == 1360 and not lab['canvas'], 'without 3D the laboratory film plays in the banner ' + json.dumps(lab))
        await fp.screenshot(path=str(OUT / 'film-lab.png'))
        shut = await fp.evaluate('document.querySelector(".lab-head video").src')
        await fp.evaluate('GAME.S.gate = true; GAME.render()'); await fp.wait_for_timeout(600)
        opened = await fp.evaluate('(() => { const v = document.querySelector(".lab-head video"); return {src: v.src, n: document.querySelectorAll(".lab-head video").length, w: v.videoWidth}; })()')
        check(opened['src'] != shut and opened['n'] == 1 and opened['w'] == 1360, 'after the doorway opens, the laboratory film shows it open')
        await fp.screenshot(path=str(OUT / 'film-lab-open.png'))
        await fp.evaluate('GAME.go("chamber")'); await fp.wait_for_timeout(1200)
        fh = await fp.evaluate('(() => { const st = document.querySelector(".hall-stage"), v = st.querySelector("video"); return {video: !!v, w: v ? v.videoWidth : 0, phase: st.dataset.phase, canvas: !!document.querySelector(".mg3d-canvas")}; })()')
        check(fh['video'] and fh['w'] == 1280 and fh['phase'] == 'intro' and not fh['canvas'], 'without 3D the hall plays its filmed way in ' + json.dumps(fh))
        await fp.evaluate('(() => { const v = document.querySelector(".hall-stage video"); v.currentTime = Math.max(0, v.duration - 0.2); })()'); await fp.wait_for_timeout(1500)
        fr = await fp.evaluate('''(() => { const st = document.querySelector('.hall-stage'), r = st.getBoundingClientRect(), img = st.querySelector('img.art-still');
          const pins = [...st.querySelectorAll('.scan-pin')].map(p => p.getBoundingClientRect()).filter(p => p.left > r.left && p.right < r.right && p.top > r.top && p.bottom < r.bottom).length;
          return {phase: st.dataset.phase, still: !!img && img.complete && img.naturalWidth === 1280, pins, seen: GAME.S.hall.seen}; })()''')
        check(fr['phase'] == 'rest' and fr['still'] and fr['pins'] == 7 and fr['seen'], 'when the film ends, a still of the hall carries all seven tabs ' + json.dumps(fr))
        await fp.screenshot(path=str(OUT / 'film-hall.png'))
        await fp.evaluate('GAME.S.arch.in.a = "ΗΛΙΟΣ"; GAME.S.arch.in.b = "ΥΔΩΡ"; GAME.ACT.wake()'); await fp.wait_for_timeout(400)
        fs = await fp.evaluate('({three: !!document.querySelector(".shelves.has-3d"), rows: document.querySelectorAll(".shelf-rows .shelf-row").length})')
        check(not fs['three'] and fs['rows'] == 7, 'without 3D the page draws the archive’s scroll itself ' + json.dumps(fs))
        await fp.evaluate('GAME.S.arch.woke = false; GAME.render(); window.scrollTo(0, 0)')
        await fp.click('.scan-tab[data-k="manual"] .scan-card'); await fp.wait_for_timeout(500)
        fm = await fp.evaluate('({focus: GAME.S.hall.focus, panel: !!document.querySelector(".scan-panel"), still: document.querySelector(".hall-stage img.art-still").naturalWidth})')
        check(fm['focus'] == 'manual' and fm['panel'] and fm['still'] == 1280, 'a tab shows that piece’s close look and the reading panel on the film path ' + json.dumps(fm))
        await fp.screenshot(path=str(OUT / 'film-hall-manual.png'))
        await fp.keyboard.press('Escape'); await fp.wait_for_timeout(300)
        check(await fp.evaluate('GAME.S.hall.focus') is None, 'Escape steps back on the film path too')
        await fp.evaluate('GAME.S.gate = true; GAME.S.slip = {ok: true, kind: "found", via: "grover", address: GAME.E.ADDRESS, words: GAME.E.trueWords(), reg: 40, turns: 823549}; GAME.S.done = true; GAME.S.finished = {used: 1800, at: Date.now()}; GAME.go("dawn"); window.scrollTo(0, 0)')
        await fp.wait_for_timeout(5600)
        end = await fp.evaluate('(() => { const v = document.querySelector(".finale video"); return {video: !!v, t: v ? +v.currentTime.toFixed(1) : 0, w: v ? v.videoWidth : 0, ax: getComputedStyle(document.querySelector(".finale")).getPropertyValue("--ax").trim()}; })()')
        check(end['video'] and end['w'] == 1360 and end['t'] > 2 and end['ax'].endswith('px'), 'without 3D the ending film plays, with the stamp placed on it ' + json.dumps(end))
        await fp.screenshot(path=str(OUT / 'film-end.png'))
        check(not ferr, 'no errors on the film path' + ('' if not ferr else ': ' + ' | '.join(ferr[:3])))

        # a narrow window still gets live 3D, with the banner under the title
        npg = await b.new_page(viewport={'width': 700, 'height': 900}, device_scale_factor=1)
        await npg.goto('file://' + str(HTML / 'marble-gate.html') + '?still3d')
        await npg.evaluate('localStorage.clear()'); await npg.reload(); await npg.wait_for_timeout(800)
        await npg.evaluate('document.querySelector(\'[data-act="begin"]\').click()'); await npg.wait_for_timeout(1500)
        await npg.evaluate('MG3D.debug.renderAt(4, 1/30, 60)'); await settle(npg)
        narrow = await npg.evaluate('({active: MG3D.active, h: document.querySelector(".mg3d-canvas").clientHeight})')
        check(narrow['active'] == 'lab' and narrow['h'] == 230, 'a 700 px window gets live 3D under the title ' + json.dumps(narrow))
        await npg.screenshot(path=str(OUT / 'narrow-lab.png'))

        # the text never covers a capsule: beside the picture where there is room, above it where there is not
        for w, side in [(1280, True), (1100, False)]:
            wp = await b.new_page(viewport={'width': w, 'height': 900}, device_scale_factor=1)
            await wp.goto('file://' + str(HTML / 'marble-gate.html') + '?still3d')
            await wp.evaluate('localStorage.clear()'); await wp.reload(); await wp.wait_for_timeout(800)
            await wp.evaluate('document.querySelector(\'[data-act="begin"]\').click()'); await wp.wait_for_timeout(1500)
            await wp.evaluate('MG3D.debug.renderAt(4, 1/30, 40)')
            m = await wp.evaluate('''(() => { const c = document.querySelector('.mg3d-canvas').getBoundingClientRect(), t = document.querySelector('[data-mg3d-cover]').getBoundingClientRect();
              return {inset: MG3D.debug.info().inset, textRight: Math.round(t.right - c.left), textBottom: Math.round(t.bottom - c.top), firstCapsule: MG3D.debug.capsulesOnScreen()[0][0]}; })()''')
            ok = (m['inset'] > 0 and m['firstCapsule'] > m['textRight'] + 20) if side else (m['inset'] == 0 and m['textBottom'] < 0)
            check(ok, f'at {w} px the laboratory text sits {"beside" if side else "above"} the capsules ' + json.dumps(m))
            await wp.close()
        await b.close()
    print('\nALL PASSED' if not fails else f'\n{len(fails)} FAILED')
    raise SystemExit(1 if fails else 0)


asyncio.run(main())
