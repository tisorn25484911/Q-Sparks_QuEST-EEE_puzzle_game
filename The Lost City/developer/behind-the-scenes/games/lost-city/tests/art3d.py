# Checks the live 3D art inside the player build, with the draw loop stopped (?still3d) so frames are
# rendered only on request: the laboratory mounts, a capsule can be picked and turned, the close-up and
# Escape work, the doorway cue runs, the hall of signs plays its way in and pins a scanner tab to every piece,
# a piece can be picked from its tab or in the picture and read close up, the camera walks to the inner door and back when
# the terminal wakes, the last shift moves through its views and
# answers clicks on the holograms and the copies, the inner door opens, the ending mounts with its hologram, and
# nothing errors. The same rooms are then checked as films and stills with ?no3d. The joins between the hall's pages are
# watched live, because a stopped draw loop shows nothing of them, and so is the proof, in which the three scans are thrown back
# onto the stones. Last comes a computer that cannot keep up, which gets fewer pixels and never an empty picture.
#   python3 tests/art3d.py [rooms] [shift] [proof] [joins] [films] [sizes] [busy]     all seven without a name; run them side by side to save time,
#   but busy by itself, because it measures time
#   (writes screenshots to tests/out-3d/; set CHROME to use an installed browser)
import asyncio, os, json, pathlib, sys
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
HTML = ROOT.parents[2] / 'html'
OUT = ROOT / 'tests' / 'out-3d'
CHROME = os.environ.get('CHROME') or None
ARGS = ['--use-angle=metal'] if sys.platform == 'darwin' and CHROME else ['--no-sandbox', '--use-angle=vulkan', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
PARTS = sys.argv[1:] or ['rooms', 'shift', 'proof', 'joins', 'films', 'sizes', 'busy']
PROJECT = '''(j => { const s = MG3D.debug.scene(), v = s.caps[j].hit.position.clone(); v.project(s.camera);
  const r = document.querySelector('.mg3d-canvas').getBoundingClientRect(); return [r.left + (v.x * .5 + .5) * r.width, r.top + (-v.y * .5 + .5) * r.height]; })'''


async def settle(pg):
    await pg.evaluate('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))')


# the crew has just broken the keeper's seal; the crew has the maker's record
SEALED = 'Object.assign(GAME.S, {started: true, gate: true}); GAME.S.hall.seen = GAME.S.hall.survey = true; Object.assign(GAME.S.arch, {woke: true}); Object.assign(GAME.S.arch.in, {a: "ΗΛΙΟΣ", b: "ΥΔΩΡ"}); Object.assign(GAME.S.seal, {box: true, broken: true});'
FOUND = 'GAME.S.slip = {ok: true, kind: "found", via: "grover", address: GAME.E.ADDRESS, words: GAME.E.trueWords(), reg: 40, turns: 800000};'
fails = []


def check(ok, msg):
    print(('ok   ' if ok else 'FAIL ') + msg, flush=True)
    if not ok: fails.append(msg)


async def rooms(b):
    pg = await b.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
    pg.set_default_timeout(30000)
    errors = []
    pg.on('console', lambda m: errors.append(m.text) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None)
    pg.on('pageerror', lambda e: errors.append(str(e)))
    await pg.goto('file://' + str(HTML / 'lost-city.html') + '?still3d')
    await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(1200)
    # the dispatch: the night side of Earth from orbit, live, with its imagery loaded
    await pg.wait_for_function('MG3D.active === "orbit" && MG3D.debug.scene() && MG3D.debug.scene().ready', timeout=120000)
    orbit = await pg.evaluate('({active: MG3D.active, canvas: !!document.querySelector(".dispatch-art.has-3d .mg3d-canvas"), video: !!document.querySelector(".dispatch-art video"), status: MG3D.status()})')
    check(orbit['active'] == 'orbit' and orbit['canvas'] and not orbit['video'] and orbit['status'].startswith('live'), 'the dispatch shows Earth from orbit in live 3D ' + json.dumps(orbit))
    await pg.evaluate('MG3D.debug.renderAt(1.1, 1/30, 2)'); await settle(pg)
    await pg.screenshot(path=str(OUT / 'dispatch.png'))
    # the lander goes down before the laboratory: the camera falls into the cloud, and the page can be skipped past it
    await pg.evaluate('document.querySelector(\'[data-act="begin"]\').click()'); await pg.wait_for_timeout(300)
    high = await pg.evaluate('MG3D.debug.scene().camera.position.length()'); await pg.evaluate('MG3D.debug.renderAt(5.5, 1/30, 105)'); await settle(pg)
    low = await pg.evaluate('({d: MG3D.debug.scene().camera.position.length(), scene: GAME.S.scene, started: GAME.S.started})')
    check(low['scene'] == 'dispatch' and not low['started'] and abs(low['d'] - high) > 0.05, f'the lander goes down through the cloud before the clock starts (camera {high:.2f} to {low["d"]:.2f})')
    await pg.screenshot(path=str(OUT / 'descent.png')); await pg.evaluate('GAME.LS.skipPassage()'); await pg.wait_for_timeout(1500)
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
    check(rest['phase'] == 'rest' and rest['seen'] and len(inside) == 6, f'the way in comes to rest and all six pieces carry a visible scanner tab ({len(inside)} pinned inside the picture)')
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
    await pg.evaluate('GAME.ACT.hallBack(); window.scrollTo(0, 0)'); await pg.evaluate('MG3D.debug.renderAt(24, 1/30, 90)'); await settle(pg)
    # the terminal wakes: the camera leaves the hall by the arch and walks up to the inner door, which joins the pieces of the room
    where = lambda: pg.evaluate('MG3D.debug.scene().camera.position.toArray().map(v => +v.toFixed(2))'); rest_at = await where()
    await pg.evaluate('GAME.S.arch.in.a = "ΗΛΙΟΣ"; GAME.S.arch.in.b = "ΥΔΩΡ"; GAME.ACT.wake()'); await pg.wait_for_timeout(300)
    await pg.evaluate('MG3D.debug.renderAt(28, 1/30, 120)'); await settle(pg); mid = await where(); await pg.locator('.hall-stage').screenshot(path=str(OUT / 'hall-walk.png'))
    await pg.evaluate('MG3D.debug.renderAt(34, 1/30, 180)'); await settle(pg); await pg.evaluate('GAME.LS.skipPassage()'); await pg.wait_for_timeout(300); await pg.evaluate('MG3D.debug.renderAt(36, 1/30, 60)'); await settle(pg)
    sv = await pg.evaluate('''(() => { const s = MG3D.debug.scene(), d = s.shift.door, want = s.focusPose('door'); return {door: d.visible, near: +s.camera.position.distanceTo(want.pos).toFixed(2), panel: (document.querySelector('.scan-panel') || {dataset: {}}).dataset.k, seen: GAME.S.hall.survey, on: document.activeElement.dataset.key}; })()''')
    check(rest_at[2] - mid[2] > 0.8 and sv['door'] and sv['near'] < 0.1 and sv['panel'] == 'door' and sv['on'] == 'hallUse', 'when the terminal wakes, the camera walks up the passage and stops under the five signs of the inner door ' + json.dumps([rest_at, mid, sv]))
    await pg.locator('.hall-stage').screenshot(path=str(OUT / 'hall-door.png'))
    await pg.evaluate('GAME.ACT.hallBack()'); await pg.evaluate('MG3D.debug.renderAt(40, 1/30, 120)'); await settle(pg)
    bk = await pg.evaluate('''(() => { const st = document.querySelector('.hall-stage'), r = st.getBoundingClientRect(), ps = [...st.querySelectorAll('.scan-tab')].map(t => t.querySelector('.scan-pin').getBoundingClientRect()); return {tabs: ps.length, inside: ps.filter(p => p.left > r.left && p.right < r.right && p.top > r.top && p.bottom < r.bottom).length, lit: MG3D.debug.scene().shift.door.visible}; })()''')
    check(bk['tabs'] == bk['inside'] == 7, 'back in the hall, the inner door has its own tab beside the other six ' + json.dumps(bk)); await pg.locator('.hall-stage').screenshot(path=str(OUT / 'hall-lit.png'))
    await pg.evaluate("document.querySelector('.shelves').scrollIntoView({block: 'center'})"); await pg.wait_for_timeout(4200)
    sc = await pg.evaluate('({live: MG3D.scroll.live, canvas: !!document.querySelector(".shelves.has-3d .shelf-stage canvas"), rows: getComputedStyle(document.querySelector(".shelf-rows")).display, hall: MG3D.active, count: document.querySelector(".shelf-count").textContent})')
    check(sc['live'] and sc['canvas'] and sc['rows'] == 'none' and sc['hall'] == 'hall' and not sc['count'].startswith('0 ') and 'none of them is the maker’s' in sc['count'], 'the archive’s scroll is drawn in 3D beside the live hall, and reads on record by record ' + json.dumps(sc))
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
    check(not errors, 'no console errors or warnings' + ('' if not errors else ': ' + ' | '.join(errors[:4])))


async def shift(b):
    pg = await b.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
    pg.set_default_timeout(60000); errors = []
    pg.on('console', lambda m: errors.append(m.text) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None); pg.on('pageerror', lambda e: errors.append(str(e)))
    await pg.goto('file://' + str(HTML / 'lost-city.html') + '?still3d'); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(800)
    await pg.evaluate(SEALED + 'GAME.go("shift")'); await pg.wait_for_function('MG3D.debug.scene().ready && MG3D.debug.scene().shift.built'); await pg.wait_for_timeout(300)
    shot = lambda name: pg.locator('.shift-stage, .door-head').first.screenshot(path=str(OUT / f'{name}.png'))
    now = lambda: pg.evaluate("""(() => { const s = MG3D.debug.scene(), H = s.shift, w = CONTENT.shift.crew; return {view: H.view, phase: (document.querySelector('.shift-stage') || document.querySelector('.door-head')).dataset.phase, up: Object.keys(w).filter(k => H.power[k] > 0.9).join(), needle: +H.needle.toFixed(1), dial: +H.dialUp.toFixed(2), c: +s.copies.copyC.slab.rotation.y.toFixed(2), d: +s.copies.copyD.slab.rotation.y.toFixed(2), door: H.door.visible, open: +H.doorOpen.toFixed(2), lit: +H.lit.toFixed(2), pos: s.camera.position.toArray().map(v => +v.toFixed(2))}; })()""")
    # the opening: the terminal, the cables, then three figures one after another; Skip or the end of it gives the page back
    a = await now(); await pg.evaluate('MG3D.debug.renderAt(7, 1/30, 210)'); await settle(pg); q = await now(); await shot('shift-only-copies'); await pg.evaluate('MG3D.debug.renderAt(9.8, 1/30, 84)'); await settle(pg); c = await now(); await shot('shift-cables')
    check(a['phase'] == q['phase'] == c['phase'] == 'opening' and a['up'] == q['up'] == c['up'] == '' and a['pos'] != q['pos'] != c['pos'], 'the opening moves from the terminal to the two copies and along the cables, with no figure up yet ' + json.dumps([a['pos'], q['pos'], c['pos']]))
    await pg.evaluate('MG3D.debug.renderAt(14, 1/30, 126)'); await settle(pg); await pg.wait_for_timeout(300); e = await now()
    check(e['phase'] == 'rest' and e['up'] == 'arun,mira,sol' and await pg.evaluate('GAME.S.shift.seen'), 'it ends with the three workers standing in the light of their projectors ' + json.dumps(e['up'])); await shot('shift-workers')
    # a click on a hologram chooses its scan
    at = """(o => { const s = MG3D.debug.scene(), v = new s.camera.position.constructor(); o(s).getWorldPosition(v); v.project(s.camera); const r = document.querySelector('.mg3d-canvas').getBoundingClientRect(); return [r.left + (v.x * .5 + .5) * r.width, r.top + (-v.y * .5 + .5) * r.height]; })"""
    for who in 'arun', 'mira':
        x, y = await pg.evaluate(at + f'(s => s.shift.hits.find(h => h.userData.key === "{who}"))'); await pg.mouse.click(x, y); await pg.wait_for_timeout(120)
    check(await pg.evaluate('GAME.S.shift.pick.join()') == 'arun,mira', 'clicking two holograms selects their scans')
    await pg.evaluate('MG3D.debug.renderAt(15, 1/30, 30)'); await settle(pg); await shot('shift-pair')
    # a click on a copy turns that copy, and only that one, over
    await pg.evaluate('GAME.LS.ACT.shiftGo({v: "restore"})'); await pg.wait_for_timeout(300); await pg.evaluate('MG3D.debug.renderAt(20, 1/30, 150)'); await settle(pg)
    x, y = await pg.evaluate(at + '(s => s.copies.copyC.slab)'); await pg.mouse.click(x, y); await pg.wait_for_timeout(150); await pg.evaluate('MG3D.debug.renderAt(22, 1/30, 60)'); await settle(pg); f = await now()
    check(await pg.evaluate('GAME.S.shift.flip.c && !GAME.S.shift.flip.d') and f['c'] == 3.14 and f['d'] == 0, 'clicking copy C turns it over and leaves copy D ' + json.dumps([f['c'], f['d']])); await shot('shift-copies')
    # the dial: it rises for the search, and its hand stands where the page's numbers say
    await pg.evaluate('GAME.LS.ACT.scanFault({w: "mira"}); GAME.LS.ACT.submit(); GAME.LS.ACT.shiftSkip()'); await pg.wait_for_function('document.querySelectorAll(".told.held").length === 4'); await pg.wait_for_timeout(200)
    await pg.evaluate('GAME.S.arch.sized = true; GAME.S.arch.reg = 40; GAME.S.arch.turns = 800000; GAME.LS.ACT.shiftGo({v: "tune"})'); await pg.wait_for_timeout(300)
    await pg.evaluate('MG3D.debug.renderAt(26, 1/30, 110); GAME.LS.ACT.tuneTest()'); await pg.wait_for_timeout(2100); await pg.evaluate('MG3D.debug.renderAt(27, 1/30, 20)'); await settle(pg); g = await now()
    check(g['dial'] == 1 and g['needle'] == 87.4 and await pg.evaluate("document.querySelector('#t-angle').textContent") == '87.43°', 'the marble dial stands in the arch, and its hand follows the test ' + json.dumps([g['dial'], g['needle']])); await shot('shift-dial')
    # the four coils of the stabiliser: three hold their light, and the one that the war broke comes and goes, slowly enough for everybody
    coils = await pg.evaluate('''(() => { const out = []; for (let i = 0; i <= 106; i++) { MG3D.debug.renderAt(28 + i * 0.05, 1/30, 1); out.push(MG3D.debug.scene().shift.coils.map(c => [c.broken, c.core.color.r + c.core.color.g + c.core.color.b])); } return out; })()''')
    whole, hurt = [[max(x[k][1] for x in coils), min(x[k][1] for x in coils)] for k in (0, 1, 3)], [x[2][1] for x in coils]; low = max(hurt) * 0.5; falls = [i * 0.05 for i in range(1, len(hurt)) if hurt[i] < low <= hurt[i - 1]]
    check([c[0] for c in coils[0]] == [False, False, True, False] and all(lo > 0.8 * hi for hi, lo in whole) and min(hurt) < 0.3 * max(hurt) and 2 <= len(falls) <= 4 and all(sum(1 for g_ in falls if 0 <= g_ - f_ < 1) <= 2 for f_ in falls), f'three coils of the stabiliser hold their light, and the broken one fails {len(falls)} times in five seconds, never more than twice in one')
    # the record: Sol alone, the inner door behind; then the walk through the arch
    await pg.evaluate(FOUND + 'GAME.S.shift.view = "record"; GAME.render()'); await pg.wait_for_timeout(300); await pg.evaluate('MG3D.debug.renderAt(30, 1/30, 60)'); await settle(pg); h = await now()
    check(h['up'] == 'sol' and h['door'], 'Sol stands alone in the last recording, with the inner door beyond ' + json.dumps([h['up'], h['door']])); await shot('shift-record')
    await pg.evaluate('GAME.LS.leave(); GAME.go("door")'); await pg.wait_for_timeout(300); await pg.evaluate('MG3D.debug.renderAt(34, 1/30, 60)'); await settle(pg); i = await now()
    await pg.evaluate('GAME.S.notebook = {...GAME.E.trueKey()}; GAME.S.lit = true; GAME.render()'); await pg.evaluate('MG3D.debug.renderAt(38, 1/30, 90)'); await settle(pg); k = await now(); await shot('door-lit')
    check(await pg.evaluate('MG3D.active === "hall" && !!document.querySelector(".door-head.has-3d .mg3d-canvas")') and i['view'] == 'door' and i['lit'] == 0 and k['lit'] > 0.9, 'the inner door stands in the same scene, and its lintel lights when the page’s does ' + json.dumps([i['lit'], k['lit']]))
    await pg.evaluate('MG3D.cue("open")'); await pg.evaluate('MG3D.debug.renderAt(40.4, 1/30, 70)'); await settle(pg); m = await now(); await shot('door-open')
    check(m['open'] == 1, 'the inner door swings open'); check(not errors, 'no console errors or warnings in the last shift' + ('' if not errors else ': ' + ' | '.join(errors[:4])))


# Every frame of the proof: its phase, how high each worker stands in the light, and where every mark lies and how bright it is.
PROOF = '''(() => { const t0 = performance.now(), log = window.__log = []; let id = 0; window.__stop = () => cancelAnimationFrame(id); const ear = window.__said; window.__said = []; if (!ear) { addEventListener('mg3d-proof', () => __said.push(document.querySelector('#stage-line').textContent)); addEventListener('mg3d-phase', e => __said.push(e.detail.phase)); }
  (function f() { const H = MG3D.debug.scene().shift; log.push({t: (performance.now() - t0) / 1000, phase: H.phase, line: document.querySelector('#stage-line').textContent, clock: Math.round(GAME.S.remaining), said: (document.querySelector('#shift-status') || {}).textContent, held: document.querySelectorAll('.told.held').length,
    marks: (H.marks || []).map(m => ({who: m.who, stone: m.stone, on: m.plane.visible, at: Math.round((m.plane.position.x - m.at(0)) / (m.at(1) - m.at(0)) * 100) / 100, x: m.plane.position.x}))}); id = requestAnimationFrame(f); })(); })()'''


async def proof(b):
    pg = await b.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
    pg.set_default_timeout(60000); errors = []
    pg.on('console', lambda m: errors.append(m.text) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None); pg.on('pageerror', lambda e: errors.append(str(e)))
    await pg.goto('file://' + str(HTML / 'lost-city.html')); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(600)
    await pg.evaluate(SEALED + 'GAME.S.frozen = true; GAME.S.remaining = 1800; Object.assign(GAME.S.shift, {seen: true, view: "restore", pick: ["arun", "mira"], flip: {c: true, d: true}, fault: "arun", refused: ["arun+sol|as|as|sol"]}); GAME.go("shift")')
    await pg.wait_for_function('MG3D.active === "hall" && MG3D.debug.scene().ready && MG3D.debug.scene().shift.built'); await pg.wait_for_timeout(2200)
    async def show():
        spec = await pg.evaluate('GAME.E.projected(GAME.S.shift)'); await pg.evaluate(PROOF); await pg.evaluate('document.querySelector(\'[data-act="submit"]\').click()')
        await pg.wait_for_timeout(4200); await pg.locator('.shift-stage').screenshot(path=str(OUT / f'proof-{"right" if all(m["sits"] for m in spec) else "wrong"}.png'))
        await pg.wait_for_function('MG3D.debug.scene().shift.phase === "rest" && !GAME.LS.opening()'); await pg.wait_for_timeout(1300); await pg.evaluate('__stop()'); return spec, await pg.evaluate('__log'), await pg.evaluate('__said')
    # a wrong account: every mark lands where its scan says, the reversed one crosses over, and the lights go out
    spec, log, said = await show(); run = [f for f in log if f['phase'] == 'proof']; full = [f for f in run if len(f['marks']) == 4 and all(m['on'] for m in f['marks'])]
    first = {w: next(f['t'] for f in run for m in f['marks'] if m['who'] == w and m['on']) for w in ('sol', 'arun', 'mira')}
    check(first['sol'] < first['arun'] < first['mira'] and full and [round(m['at'], 1) for m in full[-1]['marks']] == [s['at'] for s in spec] and [round(m['at'], 1) for m in full[0]['marks']] == [s['from'] for s in spec], 'one after another the scans shine on the stones, and the mark of the accused scanner crosses to the far end ' + json.dumps([{k: round(v, 1) for k, v in first.items()}, [m['at'] for m in full[0]['marks']], [m['at'] for m in full[-1]['marks']]]))
    end = log[-1]; paid = next(f['t'] for f in log if f['clock'] == 1785); check(said == ['proof', 'The machine turns your account down.', 'rest'] and paid >= run[-1]['t'] and 'does not fit all of the evidence' in end['said'] and end['held'] == 0 and not any(m['on'] for m in end['marks']) and await pg.evaluate('GAME.S.shift.flip.c && GAME.S.shift.flip.d && GAME.S.shift.fault === "arun"'), 'a wrong account is turned down under the picture first, and only then on the clock and in the panel, with every choice kept ' + json.dumps([said, round(paid, 1), round(run[-1]['t'], 1)]))
    # the right one: every mark comes to lie on its own sign, turns to gold and stays
    await pg.evaluate('GAME.LS.ACT.flipCast({k: "d"}); GAME.LS.ACT.scanFault({w: "mira"})'); await pg.wait_for_timeout(1100); spec, log, said = await show(); run = [f for f in log if f['phase'] == 'proof']; full = [f for f in run if len(f['marks']) == 4 and all(m['on'] for m in f['marks'])]; end = log[-1]
    rows = await pg.evaluate('({C: GAME.E.castRow("C", true), D: GAME.E.castRow("D", false)})'); on_sign = all(rows[s['stone']][round(m['at'])][0] == s['sign'] for s, m in zip(spec, full[-1]['marks']))
    check(on_sign and said == ['proof', 'Every mark finds its sign.', 'rest'] and end['held'] == 4 and sum(m['on'] for m in end['marks']) == 3 and end['clock'] == 1785, 'the right account: all four marks lie on their own signs and stay there in gold, the page says that everything is accepted, and it costs nothing ' + json.dumps([[m['at'] for m in full[-1]['marks']], said, end['held']]))
    check(run[-1]['t'] - run[0]['t'] < 7.5 and not errors, f'the proof takes {run[-1]["t"] - run[0]["t"]:.1f} seconds, with no console errors or warnings' + ('' if not errors else ': ' + ' | '.join(errors[:4])))


# Every frame for a while: the room, how large the picture shows things, how far it is slid aside, which pictures the page's
# change is moving, whether the bar lies above them and whether their frame crops them.
WATCH = '''(ms => { const t0 = performance.now(), log = window.__log = [], de = document.documentElement; (function f() {
  const c = MG3D.debug.scene().cam, h = MG3D.debug.scene().size[1], t = performance.now() - t0, on = de.getAnimations({subtree: true}).map(a => a.effect.pseudoElement || '');
  log.push({t, room: GAME.S.scene, scale: h / Math.tan(c.fov * Math.PI / 360), aside: -c.ox, moving: ['old', 'new'].filter(k => on.includes(`::view-transition-${k}(stage)`)).join(),
    bar: getComputedStyle(de, '::view-transition-group(hud)').zIndex, crop: getComputedStyle(de, '::view-transition-old(stage)').overflow});
  if (t < ms) requestAnimationFrame(f); })(); })'''


async def joins(b):
    pg = await b.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
    pg.set_default_timeout(60000); errors = []
    pg.on('console', lambda m: errors.append(m.text) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None); pg.on('pageerror', lambda e: errors.append(str(e)))
    await pg.goto('file://' + str(HTML / 'lost-city.html')); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(600)
    # the seal is broken at the foot of the page, with the hall's picture far above it
    await pg.evaluate(SEALED + 'GAME.S.arch.sized = false; GAME.S.seal.broken = false; GAME.go("chamber")'); await pg.wait_for_function('MG3D.active === "hall" && MG3D.debug.scene().ready'); await pg.wait_for_timeout(900)
    await pg.locator('#seal-in').fill('3436'); await pg.evaluate('document.querySelector("#seal-in").scrollIntoView({block: "center"})'); await pg.wait_for_timeout(200)
    away = await pg.evaluate('document.querySelector(".hall-stage").getBoundingClientRect().bottom'); await pg.evaluate(WATCH + '(2600)'); await pg.evaluate('document.querySelector(\'[data-act="breakSeal"]\').click()'); await pg.wait_for_timeout(2800)
    seen = {f['moving'] for f in await pg.evaluate('__log')} - {''}
    check(away < 0 and seen == {'new'} and await pg.evaluate('!!document.querySelector(".chamber.quiet") && scrollY === 0'), 'the seal gives way at the foot of the page, and the hall’s picture fades in where it belongs instead of dropping into view ' + json.dumps([round(away), sorted(seen)]))
    # from the maker's record, by the walk through the arch, to the inner door's own page
    await pg.evaluate(SEALED + FOUND + 'Object.assign(GAME.S.shift, {seen: true, view: "record", restored: true, farewell: true}); GAME.go("shift")'); await pg.wait_for_timeout(2200)
    await pg.evaluate(WATCH + '(6800)'); await pg.evaluate('document.querySelector(\'[data-act="shiftDoor"]\').click()'); await pg.wait_for_timeout(7000)
    log = await pg.evaluate('__log'); at = next(i for i, f in enumerate(log) if f['room'] == 'door'); walk, door = log[at - 1], log[at:]
    check(abs(door[0]['scale'] / walk['scale'] - 1) < 0.01 and abs(door[0]['aside'] - walk['aside']) < 0.01, 'the inner door’s page takes over the very picture the walk ended on, at the same size and in the same place ' + json.dumps([round(f[k], 3) for f in (walk, door[0]) for k in ('scale', 'aside')]))
    still = [f for f in door if f['t'] - door[0]['t'] < 500]
    check(max(f['aside'] for f in still) - door[0]['aside'] < 0.01 and door[-1]['aside'] > 0.2, 'the camera keeps still while the page changes over, and then slides the door aside for the words ' + json.dumps([round(still[-1]['aside'], 3), round(door[-1]['aside'], 3)]))
    both = [f for f in log if f['moving'] == 'old,new']
    check({f['room'] for f in both} == {'shift', 'door'} and all(f['bar'] == '1' and f['crop'] == 'clip' for f in both), f'both changes move one picture, cropped by its frame and under the bar ({len(both)} frames)')
    check(not errors, 'no console errors or warnings in the joins' + ('' if not errors else ': ' + ' | '.join(errors[:4])))


async def films(b):
    # without WebGL 2 (here forced with ?no3d) the same scenes play as films
    fp = await b.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
    ferr = []
    fp.on('console', lambda m: ferr.append(m.text) if m.type == 'error' else None)
    fp.on('pageerror', lambda e: ferr.append(str(e)))
    await fp.goto('file://' + str(HTML / 'lost-city.html') + '?no3d')
    await fp.evaluate('localStorage.clear()'); await fp.reload(); await fp.wait_for_timeout(1200)
    disp = await fp.evaluate('(() => { const v = document.querySelector(".dispatch-art video"); return {video: !!v, ready: v ? v.readyState : 0, w: v ? v.videoWidth : 0, canvas: !!document.querySelector(".mg3d-canvas")}; })()')
    check(disp['video'] and disp['w'] == 900 and not disp['canvas'], 'without 3D the dispatch plays its film of Earth from orbit ' + json.dumps(disp))
    await fp.evaluate('document.querySelector(\'[data-act="begin"]\').click()'); await fp.wait_for_timeout(200); await fp.evaluate('GAME.LS.skipPassage()'); await fp.wait_for_timeout(1300)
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
    check(fr['phase'] == 'rest' and fr['still'] and fr['pins'] == 6 and fr['seen'], 'when the film ends, a still of the hall carries all six tabs ' + json.dumps(fr))
    await fp.screenshot(path=str(OUT / 'film-hall.png'))
    await fp.evaluate('GAME.S.arch.in.a = "ΗΛΙΟΣ"; GAME.S.arch.in.b = "ΥΔΩΡ"; GAME.ACT.wake()'); await fp.wait_for_timeout(1200)
    fd = await fp.evaluate('(() => { const st = document.querySelector(".hall-stage"), im = [...st.querySelectorAll("img.art-still")].pop(); return {focus: GAME.S.hall.focus, w: im.naturalWidth, line: (st.querySelector(".passage .stage-line") || {}).textContent}; })()')
    check(fd['focus'] == 'door' and fd['w'] == 1280 and 'a light comes on' in (fd['line'] or ''), 'without 3D the walk to the inner door is told over a picture of the door ' + json.dumps(fd)); await fp.screenshot(path=str(OUT / 'film-hall-door.png')); await fp.evaluate('GAME.LS.skipPassage()'); await fp.wait_for_timeout(300)
    fs = await fp.evaluate('({three: !!document.querySelector(".shelves.has-3d"), rows: document.querySelectorAll(".shelf-rows .shelf-row").length})')
    check(not fs['three'] and fs['rows'] == 7, 'without 3D the page draws the archive’s scroll itself ' + json.dumps(fs))
    await fp.evaluate('GAME.ACT.hallBack(); window.scrollTo(0, 0)'); await fp.wait_for_timeout(300)
    await fp.click('.scan-tab[data-k="notebook"] .scan-card'); await fp.wait_for_timeout(500)
    fm = await fp.evaluate('({focus: GAME.S.hall.focus, panel: !!document.querySelector(".scan-panel"), still: document.querySelector(".hall-stage img.art-still").naturalWidth})')
    check(fm['focus'] == 'notebook' and fm['panel'] and fm['still'] == 1280, 'a tab shows that piece’s close look and the reading panel on the film path ' + json.dumps(fm))
    await fp.screenshot(path=str(OUT / 'film-hall-notebook.png'))
    await fp.keyboard.press('Escape'); await fp.wait_for_timeout(300)
    check(await fp.evaluate('GAME.S.hall.focus') is None, 'Escape steps back on the film path too')
    # the last shift as stills: the opening changes pictures, each copy turns on its own half, a hand is drawn on the dial
    await fp.evaluate(SEALED + 'GAME.go("shift")'); await fp.wait_for_timeout(500)
    pics = 'new Promise(async r => { const box = document.querySelector(".art-stills"); await Promise.all([...box.querySelectorAll("img")].map(i => i.decode().catch(() => 0))); r({shot: box.dataset.shot, ok: [...box.querySelectorAll("img")].every(i => i.naturalWidth > 900), n: box.querySelectorAll("img").length, hand: (document.querySelector("#needle") || {getAttribute: () => ""}).getAttribute("transform"), on: [...box.querySelectorAll(".half.on")].map(h => h.className.match(/ ([cd])( |$)/)[1]).join("")}); })'
    seen = [await fp.evaluate(pics)]
    for ms in 5700, 2800, 2100: await fp.wait_for_timeout(ms); seen.append(await fp.evaluate(pics))
    await fp.screenshot(path=str(OUT / 'film-shift-opening.png')); await fp.evaluate('GAME.LS.ACT.shiftSkip()'); await fp.wait_for_timeout(1200); d = await fp.evaluate(pics); shots = [x['shot'] for x in [*seen, d]]
    check(shots == ['needs', 'copies', 'cables', 'woken', 'compare'] and all(x['ok'] for x in [*seen, d]) and d['n'] == 1, 'without 3D the opening goes from the terminal to the copies, the cables and the three workers, as stills ' + json.dumps(shots))
    await fp.evaluate('GAME.S.shift.view = "restore"; GAME.render(); GAME.LS.ACT.flipCast({k: "c"})'); await fp.wait_for_timeout(500); e = await fp.evaluate(pics)
    check(e['shot'] == 'restore' and e['ok'] and e['on'] == 'c', 'flipping copy C turns only its half of the picture ' + json.dumps(e))
    await fp.evaluate('Object.assign(GAME.S.shift, {pick: ["arun", "mira"], flip: {c: true, d: false}, fault: "mira"}); GAME.render(); GAME.LS.ACT.submit()'); await fp.wait_for_timeout(300); e1 = await fp.evaluate(pics); await fp.evaluate('GAME.LS.ACT.shiftSkip()'); await fp.wait_for_timeout(1200); e2 = await fp.evaluate(pics)
    check(e1['shot'] == 'restore' and e2['shot'] == 'accepted' and e2['ok'], 'once the machine has accepted the reconstruction, and not before, the picture shows its list complete ' + json.dumps([e1['shot'], e2['shot']]))
    await fp.evaluate('GAME.S.shift.restored = GAME.S.arch.sized = true; Object.assign(GAME.S.arch.in, GAME.E.archiveTruth()); GAME.S.arch.reg = 40; GAME.S.arch.turns = 800000; GAME.S.shift.view = "tune"; GAME.render(); GAME.LS.ACT.tuneTest()'); await fp.wait_for_timeout(2000); f = await fp.evaluate(pics)
    check(f['shot'] == 'tune' and f['ok'] and f['hand'] == 'rotate(-87.43)', 'a drawn hand moves over the dial’s picture ' + json.dumps(f)); await fp.screenshot(path=str(OUT / 'film-shift-dial.png'))
    await fp.evaluate(FOUND + 'GAME.go("door")'); await fp.wait_for_timeout(500); g = await fp.evaluate(pics); check(g['shot'] == 'door' and g['ok'], 'the inner door has its picture ' + json.dumps(g))
    await fp.evaluate('GAME.S.gate = true; GAME.S.slip = {ok: true, kind: "found", via: "grover", address: GAME.E.ADDRESS, words: GAME.E.trueWords(), reg: 40, turns: 823549}; GAME.S.done = true; GAME.S.finished = {used: 1800, at: Date.now()}; GAME.go("dawn"); window.scrollTo(0, 0)')
    await fp.wait_for_timeout(5600)
    end = await fp.evaluate('(() => { const v = document.querySelector(".finale video"); return {video: !!v, t: v ? +v.currentTime.toFixed(1) : 0, w: v ? v.videoWidth : 0, ax: getComputedStyle(document.querySelector(".finale")).getPropertyValue("--ax").trim()}; })()')
    check(end['video'] and end['w'] == 1360 and end['t'] > 2 and end['ax'].endswith('px'), 'without 3D the ending film plays, with the stamp placed on it ' + json.dumps(end))
    await fp.screenshot(path=str(OUT / 'film-end.png'))
    check(not ferr, 'no errors on the film path' + ('' if not ferr else ': ' + ' | '.join(ferr[:3])))


async def sizes(b):
    # a narrow window still gets live 3D, with the banner under the title
    npg = await b.new_page(viewport={'width': 700, 'height': 900}, device_scale_factor=1)
    await npg.goto('file://' + str(HTML / 'lost-city.html') + '?still3d')
    await npg.evaluate('localStorage.clear()'); await npg.reload(); await npg.wait_for_timeout(800)
    await npg.evaluate('document.querySelector(\'[data-act="begin"]\').click(); GAME.LS.skipPassage()'); await npg.wait_for_timeout(1500)
    await npg.evaluate('MG3D.debug.renderAt(4, 1/30, 60)'); await settle(npg)
    narrow = await npg.evaluate('({active: MG3D.active, h: document.querySelector(".mg3d-canvas").clientHeight})')
    check(narrow['active'] == 'lab' and narrow['h'] == 230, 'a 700 px window gets live 3D under the title ' + json.dumps(narrow))
    await npg.screenshot(path=str(OUT / 'narrow-lab.png'))

    # the text never covers a capsule: beside the picture where there is room, above it where there is not
    for w, side in [(1280, True), (1100, False)]:
        wp = await b.new_page(viewport={'width': w, 'height': 900}, device_scale_factor=1)
        await wp.goto('file://' + str(HTML / 'lost-city.html') + '?still3d')
        await wp.evaluate('localStorage.clear()'); await wp.reload(); await wp.wait_for_timeout(800)
        await wp.evaluate('document.querySelector(\'[data-act="begin"]\').click(); GAME.LS.skipPassage()'); await wp.wait_for_timeout(1500)
        await wp.evaluate('MG3D.debug.renderAt(4, 1/30, 40)')
        m = await wp.evaluate('''(() => { const c = document.querySelector('.mg3d-canvas').getBoundingClientRect(), t = document.querySelector('[data-mg3d-cover]').getBoundingClientRect();
          return {inset: MG3D.debug.info().inset, textRight: Math.round(t.right - c.left), textBottom: Math.round(t.bottom - c.top), firstCapsule: MG3D.debug.capsulesOnScreen()[0][0]}; })()''')
        ok = (m['inset'] > 0 and m['firstCapsule'] > m['textRight'] + 20) if side else (m['inset'] == 0 and m['textBottom'] < 0)
        check(ok, f'at {w} px the laboratory text sits {"beside" if side else "above"} the capsules ' + json.dumps(m))
        await wp.close()


async def busy(b):
    # First the page is busy with something else, then the drawing itself is slow. Both times the picture has to give up pixels. Every picture
    # is copied as soon as it is drawn, so an empty one shows. The browser empties a canvas once its picture is on the screen, so nobody may
    # look at it in a frame in which nothing was drawn. The first look has to wait as well
    pg = await b.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=2)
    await pg.goto('file://' + str(HTML / 'lost-city.html')); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(800)
    await pg.evaluate('document.querySelector(\'[data-act="begin"]\').click(); GAME.LS.skipPassage()'); await pg.wait_for_function('MG3D.active === "lab"'); await pg.wait_for_timeout(1500)
    was = await pg.evaluate('MG3D.debug.info().ratio')
    await pg.evaluate('''() => { const c = document.createElement('canvas'), g = c.getContext('2d', {willReadFrequently: true}), P = MG3D.debug.post(), f = P.render.bind(P), wait = ms => { const t = performance.now(); while (performance.now() - t < ms); }; let drawn = false, wide = document.querySelector('.mg3d-canvas').width;
      c.width = 32; c.height = 12; window.LIGHT = []; window.SLOW = 0; P.render = t => { f(t); wait(SLOW); drawn = true; };
      const look = () => { const p = document.querySelector('.mg3d-canvas'); if (drawn || p.width !== wide) { drawn = false; wide = p.width; g.clearRect(0, 0, 32, 12); g.drawImage(p, 0, 0, 32, 12); const d = g.getImageData(0, 0, 32, 12).data; let s = 0; for (let k = 0; k < d.length; k += 4) s += d[k] + d[k + 1] + d[k + 2]; LIGHT.push(s / 32 / 12 / 3); } requestAnimationFrame(look); };
      requestAnimationFrame(look); window.LOAD = setInterval(() => wait(75), 80); }''')
    now = '(() => { const i = MG3D.debug.info(); return [i.ratio, document.querySelector(".mg3d-canvas").width, MG3D.debug.post().composer.renderTarget1.width]; })()'
    await pg.wait_for_timeout(9500); one = await pg.evaluate(now); await pg.evaluate('(clearInterval(LOAD), SLOW = 75, 0)'); await pg.wait_for_timeout(9500); two = await pg.evaluate(now); dark = await pg.evaluate('(SLOW = 0, Math.min(...LIGHT))')
    check(one[0] < was, f'a computer that is too busy gets fewer pixels ({was} and then {one[0]:.2f} for each point)')
    check(two[0] < one[0], f'so does one that draws too slowly ({one[0]:.2f} and then {two[0]:.2f})')
    check(two[1] == two[2], f'and every step of the drawing has as few (canvas {two[1]}, buffers {two[2]} across)')
    check(dark > 3, f'no picture is ever empty while the size changes (the darkest has {dark:.1f} of 255 in it)')
    await pg.close()


async def main():
    OUT.mkdir(exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=ARGS)
        for name in PARTS: await {'rooms': rooms, 'shift': shift, 'proof': proof, 'joins': joins, 'films': films, 'sizes': sizes, 'busy': busy}[name](b)
        await b.close()
    print(f'{" ".join(PARTS)}: ' + ('ALL PASSED' if not fails else f'{len(fails)} FAILED'))
    raise SystemExit(1 if fails else 0)


asyncio.run(main())
