# End-to-end playthrough of the player build (edition 1.0) with screenshots, without live 3D.
# Run: python3 tests/e2e.py             one crew from the street to the ending, then the glass, the hints, the clock, two tabs, what a press costs, the keyboard, the sizes and the stills
#      python3 tests/e2e.py crew        or a part by itself: crew, glass, hints, clock, tabs (the game open twice), press (what one press costs), keys (the whole game without a mouse), sizes or stills.
#                                       They do not depend on each other and can run side by side
# Needs Playwright. Set CHROME to use an installed browser, and HTML to test a build in another folder.
import asyncio, os, pathlib, sys
from playwright.async_api import async_playwright
HERE = pathlib.Path(__file__).resolve().parent; HTML = pathlib.Path(os.environ.get('HTML') or HERE.parents[3] / 'html'); PAGE = HTML / 'cabinet-of-light-ii.html'
FIRST = HERE.parents[5] / 'The Cabinet of Light/developer/html/cabinet-of-light.html'
(HERE / 'shots').mkdir(exist_ok=True); OUT = str(HERE / 'shots') + '/'
FAIL = []
def check(cond, msg):
    print(('ok   ' if cond else 'FAIL ') + msg, flush=True)
    if not cond: FAIL.append(msg)
FITS = [[110, 0], [125, 0], [146, 67], [160, 122], [162, 157], [150, 178], [110, 178]]
UPRIGHT = [[110, 0], [160, 0], [160, 175], [110, 175]]
flat = lambda *P: str(list(P)).replace(' ', '')
READY = 'typeof GAME !== "undefined" && GAME.ready === true'

class Crew:
    """One browser page with one crew's game, and the few moves every part of the test makes."""
    def __init__(self, pg):
        self.pg = pg; self.logs = []
        pg.on('console', lambda m: self.logs.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        pg.on('pageerror', lambda e: self.logs.append(f'pageerror: {e}'))
    async def open(self): await self.pg.goto(PAGE.as_uri() + '?no3d'); await self.pg.wait_for_function(READY)
    async def again(self): await self.pg.reload(); await self.pg.wait_for_function(READY)
    async def click(self, sel, wait=120): await self.pg.locator(sel).first.click(); await self.pg.wait_for_timeout(wait)
    async def key(self, name, wait=120): await self.click(f'[data-key="{name}"]', wait)
    async def slide(self, name, v): await self.pg.locator(f'[data-slide="{name}"]').fill(str(v)); await self.pg.wait_for_timeout(300)
    async def drag(self, name, v, steps=60):
        """takes the handle of a slider and moves it slowly, as a hand does"""
        el = self.pg.locator(f'[data-slide="{name}"]'); lo, hi, now = await el.evaluate('e => [+e.min, +e.max, +e.value]'); b = await el.bounding_box(); y = b['y'] + b['height'] / 2
        X = lambda q: b['x'] + 10 + (q - lo) / (hi - lo) * (b['width'] - 20)
        await self.pg.mouse.move(X(now), y); await self.pg.mouse.down()
        for i in range(1, steps + 1): await self.pg.mouse.move(X(now + (v - now) * i / steps), y); await self.pg.wait_for_timeout(16)
        await self.pg.mouse.up(); await self.pg.wait_for_timeout(300)
    async def drawer(self, v): await self.pg.locator('[data-dial="drawer"]').fill(str(v)); await self.key('try', 200)
    async def corner(self, x, y, up=True):
        """a click in the drawing frame at a place in its own units"""
        q = await self.pg.evaluate("([x, y]) => { const e = GAME.glass.c.canvas, r = e.getBoundingClientRect(), z = getComputedStyle(e), F = ENGINE.FRAME, l = (parseFloat(z.borderLeftWidth) || 0) + (parseFloat(z.paddingLeft) || 0), t = (parseFloat(z.borderTopWidth) || 0) + (parseFloat(z.paddingTop) || 0); return [r.left + l + x / F.W * (r.width - 2 * l), r.top + t + (F.AXIS - y) / F.H * (r.height - 2 * t)]; }", [x, y])
        await self.pg.mouse.move(*q); await self.pg.mouse.down()
        if up: await self.pg.mouse.up(); await self.pg.wait_for_timeout(60)
        return q
    async def draw(self, P):
        for x, y in P + [P[0]]: await self.corner(x, y)
    async def shot(self, name): await self.pg.screenshot(path=OUT + name + '.png', full_page=True)
    async def text(self, sel): return await self.pg.locator(sel).first.inner_text()
    async def js(self, code): return await self.pg.evaluate(code)
    async def has(self, sel): return await self.pg.locator(sel).count() > 0
    async def goto(self, scene, before=''):
        await self.js("void (() => { const S = GAME.S, E = ENGINE; S.started = S.told.gate = S.told.door = S.told.hall = true; S.last = Date.now(); %s; GAME.paintAll(); GAME.tell(); GAME.go('%s', {cut: true, force: true}); })()" % (before, scene))
        await self.pg.wait_for_function('!GAME.moving'); await self.pg.wait_for_timeout(250)
ALL = 'for (const b of E.BENCHES) { S[b].seen = true; Object.assign(S.drawers[b], {open: true, taken: true, dial: E.MARKS[b]}); } S.order = E.BENCHES.slice()'
# every button of a page: does it stand inside the window, and does a click in its middle reach it
WHOLE = '''async () => { const out = [], wide = document.documentElement.scrollWidth - innerWidth; if (wide > 1) out.push(`the page is ${wide} too wide`);
  for (const e of document.querySelectorAll('#hud button, #page button, #page input, #over button')) { if (e.disabled || getComputedStyle(e).visibility === 'hidden') continue; e.scrollIntoView({block: 'center'}); const r = e.getBoundingClientRect(); if (!r.width) continue;
    const x = r.left + r.width / 2, y = r.top + r.height / 2, hit = document.elementFromPoint(x, y); if (r.left < -1 || r.right > innerWidth + 1) out.push(`${e.dataset.key || e.textContent} sticks out`); else if (!hit || !(e.contains(hit) || hit.contains(e))) out.push(`${e.dataset.key || e.textContent} lies under ${hit && (hit.id || hit.className)}`); }
  const rolls = e => { for (let q = e.parentElement; q; q = q.parentElement) if (/auto|scroll/.test(getComputedStyle(q).overflowX)) return true; return false; };
  for (const e of document.querySelectorAll('#hud *, #page *')) { const r = e.getBoundingClientRect(); if (r.width && (r.right > innerWidth + 1 || r.left < -1) && getComputedStyle(e).visibility !== 'hidden' && !rolls(e)) out.push(`${e.dataset.key || e.id || e.className || e.tagName} is cut by the window`); }
  const n = document.querySelector('.note, .leaves'); if (n && getComputedStyle(n).overflowY !== 'visible' && n.scrollHeight > n.clientHeight) out.push(`the paper is ${n.scrollHeight - n.clientHeight} too short`);
  const sheet = GAME.S.scene === 'lens.close' && GAME.glass.c.canvas; if (sheet) { const F = ENGINE.FRAME, r = sheet.getBoundingClientRect(), m = sheet.clientLeft + 1, z = (r.width - 2 * m) / F.W, b = document.querySelector('[data-key="back"]').getBoundingClientRect(); if (b.right > r.left + m + F.LEFT * z && b.bottom > r.top + m + (F.AXIS - F.TOP) * z) out.push('the way back lies over the drawing'); }
  for (const e of document.querySelectorAll('.btn, .tab, .seg button')) if (e.scrollWidth > e.clientWidth + 2) out.push(`${e.textContent} does not fit its button`); scrollTo(0, 0); return out; }'''

# the caretaker's line and the caption in the picture, at every bench: where one lies on the other
LINES = '''() => { const q = s => document.querySelector(s), a = q('#line').getBoundingClientRect(), u = q('#lens:not([hidden]) .under'), b = u && u.textContent && u.getBoundingClientRect();
  return !!b && Math.min(a.right, b.right) > Math.max(a.left, b.left) && Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top); }'''
# a press before the lamps burn: on the title page its button, after a reload at a bench another bench in the bar
SOON = '''const load = document.fonts.load.bind(document.fonts); document.fonts.load = f => new Promise(r => setTimeout(r, 500)).then(() => load(f));   // the letters come half a second late
addEventListener('DOMContentLoaded', () => { const b = document.querySelector('[data-key="begin"], [data-key="room-%s"]'); window.EARLY = b && GAME.ready !== true; if (b) b.click(); })'''

async def crew(c):
    # 1. the street and her letter. The clock waits until the crew looks round the workshop
    check(await c.text('h1') == 'The Cabinet of Light II' and not await c.has('.clock') and not await c.has('.rooms'), 'the title page has a letter, a button and no clock yet')
    await c.shot('title'); check(await c.text('[data-key="begin"]') == 'Go in out of the rain', 'the button leads in out of the rain')
    await c.key('begin', 300); check(await c.js('GAME.S.scene === "letter" && !GAME.S.started && GAME.S.remaining === 2400'), 'the crew reads her letter, and the clock has not started')
    await c.shot('letter'); await c.key('enter', 300)
    check(await c.js('GAME.S.scene === "hall" && GAME.S.started && Math.abs(GAME.S.remaining - 2400) < 2'), 'the clock starts in the workshop with 40 minutes')
    check(await c.js("[...document.querySelectorAll('.pin')].length") == 5 and await c.pg.locator('.room:disabled').count() == 0, 'all four benches and the cabinet can be reached from the start')
    await c.shot('hall')

    # 2. the third bench first, because the order is free
    await c.key('room-photo', 300); await c.drawer('A')
    check('held fast' in await c.text('#plate-status') and await c.js('GAME.S.penalty === 0 && !GAME.S.drawers.photo.open'), 'the right mark opens nothing before the bench has shown anything, and that costs nothing')
    await c.key('contacts-true'); check('while the lamp is on' in await c.text('#line') and not await c.js('GAME.S.photo.apart'), 'cold contacts do not come apart')
    await c.key('lamp-true'); await c.key('candle-true')
    for x in (-1.2, -0.4, 0.1): await c.slide('x', x)
    check('shut' in await c.text('.under') and await c.js('GAME.S.photo.best') == 0, 'in every colour one can see the blind stays shut'); await c.shot('bulb-colours')
    await c.key('curtain-true'); await c.slide('x', 1); check('lifted a little' in await c.text('.under') and await c.js('GAME.S.photo.seen'), 'past the violet the light from the yard lifts it a little'); await c.shot('bulb-yard')
    await c.pg.wait_for_timeout(300); check(await c.text('#plate-status') == await c.js('CONTENT.drawer.cost(15)'), 'the drawer says its price again as soon as the bench has let it go')
    await c.drawer('V'); check('15 seconds' in await c.text('#plate-status') and await c.js('GAME.S.penalty') == 15, 'a wrong mark costs 15 seconds')
    await c.key('contacts-true', 400); check('all the way up' in await c.text('.under'), 'with the contacts apart it goes all the way up'); await c.shot('bulb-sparks')
    await c.drawer('A'); check('hairpin' in await c.text('#note') and await c.js('GAME.S.drawers.photo.open'), 'the drawer opens and her page lies on the desk'); await c.shot('page')
    await c.key('try', 900); check(await c.js('GAME.S.scene') == 'hall' and await c.text('[data-key="room-photo"] b') == 'A' and 'One drawer is open' in await c.text('.scene-head'), 'back in the workshop the mark stands in the bar')

    # 3. bench I, the swing
    await c.key('room-dg', 300); await c.key('tab-strip'); before = await c.text('#note'); await c.key('gun-true'); await c.drag('angle', 5)
    check('empty' in before and 'empty' not in await c.text('#note'), 'the words under the strip follow as soon as there is a line on it')
    await c.key('tab-note'); await c.drag('angle', 62, 100)
    check(await c.js('GAME.S.dg.seen'), 'a slow swing by hand from the gun to well past the second line frees the drawer')
    await c.key('tab-strip'); await c.shot('strip'); tops = await c.js("(() => { const v = GAME.S.dg.trace.slice(10, 109); let n = 0, lo = v[0], hi = v[0], up = true; for (const x of v) { if (x == null) return -1; if (up) { hi = Math.max(hi, x); if (hi - x >= 2) { n += hi - lo >= 2; up = false; lo = x; } } else { lo = Math.min(lo, x); if (x - lo >= 2) { up = true; hi = x; } } } return n; })()")
    check(tops == 5, f'five bumps can be counted on the strip up to the second line ({tops})')
    line = await c.js('JSON.stringify(GAME.S.dg.trace)'); await c.key('gun-false'); await c.drag('angle', 20, 30); check(await c.js('JSON.stringify(GAME.S.dg.trace)') == line and 'rests at nothing' in await c.text('.lens .under'), 'with the gun off the needle rests and the strip keeps its line')
    await c.key('held-true'); check(await c.pg.locator('[data-slide="reach"]').is_disabled(), 'a held distance cannot be changed by accident'); await c.key('tab-slate'); await c.shot('slate')
    await c.drawer(4); await c.drawer(5); await c.key('try', 900); check(await c.js('GAME.S.drawers.dg.taken') and await c.js('GAME.S.penalty') == 30, 'a hasty crew says four, and five opens the drawer')

    # 4. bench II, the lines
    await c.key('room-helium', 300); await c.key('coil-true'); check('smears' in await c.text('.under') and not await c.js('GAME.S.helium.seen'), 'at first the colours are smeared'); await c.shot('lines-blurred')
    await c.drag('ring', 63); check('Thin lines' in await c.text('.under') and await c.js('GAME.S.helium.seen'), 'the ring makes them thin'); await c.shot('lines-sharp')
    await c.key('tab-sum'); check(await c.pg.locator('.sums dt').count() == 4, 'her formula lies behind the second tab with a word for every sign'); await c.shot('formula')
    await c.drawer(6); await c.key('try', 900); check(await c.js('ENGINE.found(GAME.S).length === 3') and 'One bench is left' in await c.text('.scene-head'), 'the third drawer opens')

    # 5. bench IV, the glass
    await c.key('room-lens', 300); await c.key('draw', 300); await c.shot('frame-empty'); await c.draw(UPRIGHT)
    check(await c.js('GAME.S.lens.shapes.length === 1 && GAME.S.lens.shapes[0].length === 4'), 'a glass is drawn with the mouse'); await c.shot('frame-drawn')
    await c.key('light', 300); check(await c.js('GAME.S.lens.count === 1') and 'lit' in await c.text('.lens .under'), 'the light runs through it'); await c.pg.wait_for_timeout(1500)
    check('stays dark' in await c.text('.under') and await c.pg.locator('.tests .off').count() == 3, 'upright sides fail all three readings'); await c.shot('frame-upright')
    await c.key('clear'); check(await c.js('GAME.S.lens.shapes.length') == 1, 'one press on Clear does nothing yet'); await c.key('clear', 200); check(await c.js('GAME.S.lens.shapes.length') == 0, 'the second one clears the glass')
    await c.draw(FITS); await c.key('light', 1900); check(await c.js('ENGINE.glows(GAME.S)') and await c.pg.locator('.tests .fits').count() == 3 and '19.9' in await c.text('.tests'), 'the glass that fits passes all three, with the one before beside it'); await c.shot('frame-fits')
    await c.key('back', 300); check('glows' in await c.text('.under'), 'the window glows'); await c.shot('window'); await c.drawer('S'); await c.key('try', 900)
    check('last drawer' in await c.text('.scene-head') and await c.js('GAME.S.order.join()') == 'photo,dg,helium,lens', 'the fourth drawer opens, in the order this crew has chosen')

    # 6. the cabinet, the morning and the ending
    await c.key('room-cabinet', 400); await c.shot('cabinet'); check(await c.pg.locator('.leaves .paper').count() == 4, 'all four pages lie beside the lock')
    async def lock(marks):
        for i, m in enumerate(marks): await c.pg.locator(f'[data-dial="dial{i}"]').fill(m)
        await c.key('pull', 200)
    await lock('56SA'); check('Two of the four dials have caught' in await c.text('#line') and await c.js('GAME.S.penalty') == 45, 'a wrong pull costs 15 seconds, and the lever says how many dials have caught')
    await c.pg.wait_for_timeout(600); await lock('56AS'); await c.pg.wait_for_timeout(300)
    check(await c.js('GAME.S.done && GAME.S.scene === "opened"') and 'In her own hand' in await c.text('#line'), 'the marks in the order of the benches open the cabinet, and the clock stops')
    left = await c.js('GAME.S.remaining'); await c.pg.wait_for_timeout(1200); check(await c.js('GAME.S.remaining') == left, 'the time stands still from now on')
    await c.shot('opened'); await c.key('morning', 500); check('T. Maes' in await c.text('#label'), 'in the morning the label still names T. Maes'); await c.shot('morning')
    await c.key('name', 500); check('Élise Maes' in await c.text('#label') and 'BOTH WELL' in await c.text('#wire'), 'the new strip has her name, and Theo wires that both are well'); await c.shot('named'); await c.key('end', 500)
    stats = await c.js("[...document.querySelectorAll('.stats dd')].map(e => e.textContent)")
    check(stats[1:] == ['0', '0:45', '2'] and await c.pg.locator('.debrief .card').count() == 4 and 'to spare' in await c.text('.scene-head'), f'the ending counts hints, time added and lever pulls, and tells four true stories (got {stats})')
    await c.shot('end'); await c.key('again'); check(await c.js('GAME.S.scene') == 'end', 'one press on the last button does nothing yet'); await c.key('again', 500)
    check(await c.js('GAME.S.scene === "title" && !GAME.S.started && GAME.S.penalty === 0 && !GAME.S.lens.shapes.length && GAME.S.dg.trace.every(v => v === null)'), 'the second makes everything ready for a new crew')

async def glass(c):
    # the drawing frame: undo, redo, the list of corners, a stale test, the best glass, and nothing that breaks while the light runs
    pg = c.pg; shapes = lambda: c.js('JSON.stringify(GAME.S.lens.shapes)')
    await c.goto('lens.close'); await c.corner(110, 0); await c.corner(160, 0); await c.key('light', 200); check('Close the piece first' in await c.text('.under') and await c.js('GAME.S.lens.count') == 0, 'an open piece is not tested, and that costs nothing')
    await c.again(); check(await c.js('GAME.glass.pen && GAME.glass.pen.length === 2'), 'a piece that is not finished is still there after a reload')
    for x, y in ((160, 175), (110, 175)): await c.corner(x, y)
    await c.key('edit', 200); check(await c.js('GAME.S.lens.shapes.length === 1 && !GAME.S.lens.pen'), 'the button closes the piece as well as a click on the first corner')
    a = await shapes(); await c.corner(160, 175, up=False); b = await pg.locator('canvas.glass').bounding_box(); await pg.mouse.move(b['x'] + b['width'] * .3, b['y'] + b['height'] * .2, steps=8); await pg.mouse.up(); await pg.wait_for_timeout(100); moved = await shapes()
    check(moved != a, 'a corner can be dragged'); await c.key('undo'); check(await shapes() == a, 'undo puts it back'); await c.key('redo'); check(await shapes() == moved, 'redo moves it again'); await c.key('undo')
    await c.corner(160, 90); check(len(await c.js('GAME.S.lens.shapes[0]')) == 5, 'a click on an edge adds a corner'); await c.key('edit', 200); check(len(await c.js('GAME.S.lens.shapes[0]')) == 4, 'and the button takes it out')
    # the list
    await c.key('tab-corners'); await pg.locator('[data-corner="0,2,0"]').fill('34'); await pg.keyboard.press('Tab'); await pg.wait_for_timeout(200)
    check(await c.js('GAME.S.lens.shapes[0][2][0]') == 170 and await c.js("document.activeElement.dataset.key") == 'c0,2,1', 'a corner can be typed in millimetres, and the Tab key goes on to the next field'); await c.shot('corners')
    await pg.keyboard.type('12.4'); await pg.keyboard.press('Tab'); await pg.wait_for_timeout(200); check(await c.js('GAME.S.lens.shapes[0][2][1]') == 62, 'and what is typed there takes the place of the old number')
    await pg.locator('[data-corner="0,2,0"]').fill('999'); await pg.keyboard.press('Tab'); await pg.wait_for_timeout(200); check(await c.js('GAME.S.lens.shapes[0][2][0] === ENGINE.FRAME.RIGHT') and await pg.locator('[data-corner="0,2,0"]').input_value() == '115.0', 'a corner cannot leave the frame, and its field says where it stands')
    await pg.locator('[data-corner="0,2,0"]').fill(''); await pg.keyboard.press('Tab'); await pg.wait_for_timeout(200); check(await pg.locator('[data-corner="0,2,0"]').input_value() == '115.0', 'an empty field takes its number back')
    await c.key('undo'); check(await c.js('GAME.S.lens.shapes[0][2][0]') == 170 and await pg.locator('[data-corner="0,2,0"]').input_value() == '34.0', 'undo brings a typed corner back, in the glass and in the list')
    await pg.locator('[data-corner="0,2,0"]').click(click_count=3); await pg.keyboard.type('60'); await c.key('undo', 400); check(await c.js('GAME.S.lens.shapes[0][2][0]') == 170 and await pg.locator('[data-corner="0,2,0"]').input_value() == '34.0', f"undo pressed straight after typing does so too (the list says {await pg.locator('[data-corner="0,2,0"]').input_value()})")
    for _ in range(5): await c.key('new', 60)
    check(await c.js('GAME.S.lens.shapes.length') == 6, 'new pieces come from the list too')
    for _ in range(4): await c.key('new', 60)
    check(await c.js('GAME.S.lens.shapes.length') == 8 and 'no room for more' in await c.text('.under'), 'at eight pieces the frame says that it is full'); await c.key('light', 200); check(await c.js('GAME.S.lens.count') == 0 and 'same place' in await c.text('.under'), 'pieces that stand in one place are refused in words')
    # a test, a change, a retest
    await c.goto('lens.close', 'S.lens.shapes = [%s]; S.lens.pen = null' % FITS); await c.key('light', 200); await pg.locator('canvas.glass').focus()
    for k in ('ArrowRight', 'Backspace', 'Control+z'): await pg.keyboard.press(k)
    check(await shapes() == flat(FITS), 'while the light runs the glass stays as it is'); await pg.wait_for_timeout(1700); check('glowing' in await c.text('.under') and await c.js('GAME.S.lens.count') == 1, 'and the light arrives')
    await pg.locator('canvas.glass').focus(); await pg.keyboard.press('Space'); await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(200)
    check(not await c.js('ENGINE.glows(GAME.S)') and await c.has('.tests.stale') and 'has changed since' in await c.text('.tests-say'), 'a changed glass puts the window out and marks the readings as old'); await c.shot('frame-stale')
    await c.key('back', 200); check('dark' in await c.text('.under'), 'on the bench the window is dark too'); await c.key('light', 1900); check(await c.js('GAME.S.lens.count') == 2, 'the lantern can be lit from the bench')
    await c.goto('lens.close', 'S.lens.shapes = [%s]; S.lens.lit = false' % UPRIGHT); await c.key('light', 1900); await c.key('best', 300); check(await shapes() != flat(UPRIGHT) and await c.js('ENGINE.shine(GAME.S.lens.shapes).pass'), 'the best glass can be brought back')
    # a corner chosen in the frame, a number typed in the list, and the lantern pressed while the cursor still stands in the number
    await c.goto('lens.close', 'S.lens.shapes = [%s]; S.lens.shapes[0][3][0] = 175; S.lens.lit = false' % FITS); await c.corner(162, 157); n = await c.js('GAME.S.lens.count'); await c.key('tab-corners')
    await pg.locator('[data-corner="0,3,0"]').click(click_count=3); await pg.keyboard.type('32'); await c.key('light', 1900); check(await c.js('GAME.S.lens.count') == n + 1 and await shapes() == flat(FITS) and await c.js('ENGINE.glows(GAME.S)'), 'the lantern takes a number that was typed a moment before, with one press')
    # leaving while the light runs
    await c.key('light', 200); await c.key('room-hall', 1700); check(await c.js('GAME.S.scene === "hall" && !GAME.moving'), 'the crew can walk away while the light runs'); await c.key('room-lens', 200); await c.key('light', 1900); check(await c.js('ENGINE.glows(GAME.S)'), 'and light it again afterwards')

async def hints(c):
    await c.key('begin', 200); await c.key('enter', 200); await c.key('room-dg', 200)
    asked = 0
    async def ask():
        nonlocal asked; asked += 1; await c.pg.wait_for_timeout(450)
        await c.key('hint', 100); before = await c.js('GAME.S.penalty'); await c.click('[data-h="take"]', 100)
        out = await c.text('.hint-list li:last-child'); paid = await c.js('GAME.S.penalty') - before; name = await c.text('.hint-step-name')
        await c.click('[data-h="close"]'); return out, paid, name
    tiers = await c.js("Object.fromEntries(Object.entries(CONTENT.hints.steps).map(([k, v]) => [k, v.tiers]))")
    await c.key('hint'); check(await c.js('GAME.S.penalty') == 0 and '30 seconds' in await c.text('.cost-line'), 'the price stands in the window before anything is paid')
    await c.shot('hint-window'); await c.click('[data-h="close"]')
    for i in range(3):
        out, paid, name = await ask(); check(out == tiers['dg.gun'][i] and paid == 30, f'hint {i + 1} for "{name}" costs 30 seconds')
    out, paid, _ = await ask(); check('Where you stand' in out and 'The gun is off' in out and paid == 30, 'after the third hint the crew hears where it stands, for the same price')
    await c.goto('dg', 'S.dg.gun = true; for (let a = 10; a <= 40; a++) { S.dg.angle = a / 2; S.dg.reach = 3; E.notice(S, "dg"); }'); out, _, name = await ask(); check(out == tiers['dg.swing'][0] and name == 'A fair swing', 'the hint follows the crew to the next step')
    await c.goto('dg', 'for (let a = 40; a <= 124; a++) { S.dg.angle = a / 2; E.notice(S, "dg"); }'); await c.drawer(4)
    out, _, _ = await ask(); check('The last mark you tried on this drawer was 4' in out, 'after a wrong mark the first hint says so and gives a clue')
    out, _, name = await ask(); check(out == tiers['dg.count'][0] and name == 'Where to stop counting', 'the next one is about the step again')
    await c.drawer(4); out, _, _ = await ask(); check('tried on this drawer was 4' in out, 'a second wrong try gets a warning of its own')
    await c.key('hint'); await c.shot('hint-log')
    check(await c.pg.locator('.hint-list > li').count() == 4 and await c.pg.locator('.hint-warn').count() == 2, 'the window keeps the hint for this step, and the report and both warnings for this bench'); await c.click('[data-h="close"]')
    # every other step, from the state that leads to it
    STATES = [('helium', '', 'helium.light'), ('helium', 'S.helium.coil = true', 'helium.focus'), ('helium', 'S.helium.ring = 63', 'helium.level'),
              ('photo', '', 'photo.beyond'), ('photo', 'S.photo.curtain = true; S.photo.x = 1', 'photo.more'), ('photo', 'S.photo.lamp = S.photo.apart = true', 'photo.read'),
              ('lens', '', 'lens.draw'), ('lens', 'S.lens.shapes = [%s]; E.light(S)' % UPRIGHT, 'lens.ring'), ('lens', 'S.lens.tests = [{radius: 30, width: 12, share: 0.5}]', 'lens.sharp'), ('lens', 'S.lens.shapes = [%s]; E.light(S)' % FITS, 'lens.read'), ('cabinet', ALL, 'cabinet.order')]
    got = []
    for scene, first, want in STATES: await c.goto(scene, first); got.append((await ask())[0] == tiers[want][0])
    check(all(got), f'each of the other {len(STATES)} steps has hints of its own (got {got})')
    n = await c.js('GAME.S.hintCount'); check(n == asked and await c.js('GAME.S.penalty') == 30 * n + 30, 'every request is counted and paid for')
    back = []
    for scene in ('dg', 'cabinet', 'hall'): await c.goto(scene); await c.key('hint'); back.append(await c.text('[data-h="close"]')); await c.click('[data-h="close"]')
    check(back == ['Back to the bench', 'Back to the cabinet', 'Back to the workshop'], f'the button that shuts the window says where the crew is {back}')

async def clock(c):
    pg = c.pg; await c.key('begin', 200); await c.key('enter', 200)
    for sec, line, out in ((600, 'Ten minutes', 1), (300, 'another one goes out', 2), (120, 'the key in my hand', 3)):
        await c.js(f'void (GAME.S.remaining = {sec} + .4)'); await pg.wait_for_timeout(900)
        check(line in await c.text('#line') and await c.js('GAME.S.lampsOut') == out, f'with {sec // 60} minutes left the caretaker puts out lamp {out}')
    on = []
    for b in ('dg', 'helium', 'photo', 'lens'):
        for scene in (b, b + '.close'): await c.goto(scene); await c.js('GAME.say(CONTENT.watch[600], 9e3)'); await pg.wait_for_timeout(250); on += [scene] * await pg.evaluate(LINES)
    check(not on, f'her line never lies on the caption of a picture {on or ""}')
    await c.js('void (GAME.S.remaining = .4)'); await pg.wait_for_timeout(1200)
    check('strikes twelve' in await c.text('#line') and await c.js('GAME.S.remaining < 0 && !GAME.S.done'), 'the clock strikes midnight and the game goes on')
    await c.js('void (GAME.S.remaining = -61)'); await pg.wait_for_timeout(500)
    check('Overtime' in await c.text('.clock') and '01:0' in (await c.text('.clock')).replace('\n', ''), 'the bar counts the overtime'); await c.shot('overtime')
    for w, h in ((1440, 810), (1366, 768), (1920, 1080)): await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(150); found = await pg.evaluate(WHOLE); check(not found, f'after midnight every button of the bar can still be hit at {w} by {h} {found or ""}')
    await pg.set_viewport_size({'width': 1440, 'height': 810})
    await c.key('pause'); a = await c.js('GAME.S.remaining'); await pg.wait_for_timeout(1500)
    check(await c.js('GAME.S.remaining') == a and 'The clock has stopped' in await c.text('dialog h2') and await pg.locator('dialog button').count() == 2, 'Pause stops the clock and has two buttons'); await c.shot('pause')
    await c.click('[data-p="reset"]'); check('Press again' in await c.text('[data-p="reset"]') and await c.js('GAME.S.started'), 'one press on Reset does nothing but ask')
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(900); check(await c.js('GAME.S.remaining') < a and not await c.js('GAME.S.paused'), 'Esc carries on')
    # a page that is closed gives no time back, and comes back with the glass, the readings and the strip
    await c.goto('dg', 'S.dg.gun = true; for (let a = 10; a <= 60; a++) { S.dg.angle = a / 2; E.notice(S, "dg"); } S.lens.shapes = [%s]; E.light(S)' % FITS); await c.js('GAME.save()'); await pg.wait_for_timeout(2600); was = await c.js('[GAME.S.remaining, JSON.stringify(GAME.S.lens), JSON.stringify(GAME.S.dg.trace)]'); await c.again(); now = await c.js('[GAME.S.remaining, JSON.stringify(GAME.S.lens), JSON.stringify(GAME.S.dg.trace)]')
    check(was[1:] == now[1:], 'a page that is closed comes back with the glass, the readings and the strip'); check(abs(now[0] - was[0]) < .7, f'and gives no time back ({was[0]:.1f}, {now[0]:.1f})')
    for scene in ('letter', 'hall', 'dg', 'helium.close', 'photo', 'lens.close', 'cabinet', 'opened', 'morning', 'end'):
        await c.goto(scene, f"if (['opened', 'morning', 'end'].includes('{scene}')) {{ {ALL}; S.done = S.cabinet.open = true; S.finished = {{left: -62, penalty: 45, hints: 1}}; }}")
        words = await c.text('#page'); await c.again(); check(await c.js('GAME.S.scene') == scene and await c.text('#page') == words, f'a reload comes back to {scene} with the same words')
    check('1 minute and 2 seconds after midnight' in await c.text('.scene-head'), 'the ending says how long after midnight'); found = await pg.evaluate(WHOLE); check(not found, f'and nothing on it sticks out {found or ""}'); await c.shot('end-late')
    # the first Cabinet keeps its own game
    if FIRST.exists():
        one = await pg.context.new_page(); await one.goto(FIRST.as_uri() + '?no3d'); await one.wait_for_function(READY); await one.locator('[data-key="begin"]').click(); await one.wait_for_timeout(300); await one.locator('[data-key="enter"]').click(); await one.wait_for_timeout(300); await one.close()
        rest = lambda: c.js("JSON.stringify(Object.entries(localStorage).filter(([k]) => !k.startsWith('cabinet-of-light-ii')))"); saved = await rest(); await c.key('again'); await c.key('again', 400); await c.key('begin', 200); await c.key('enter', 5600)
        check(len(saved) > 100 and await rest() == saved, 'a new game here leaves the save of the first Cabinet untouched')

async def tabs(c):
    # The same game open twice. The tab that nobody uses must not write its old state over what the crew does in the other one.
    # What the browser has saved is watched all the time and not only at the end, because two tabs that both save take turns
    a = c.pg; await c.goto('dg', "S.dg.seen = true"); await c.js('GAME.save()')
    pg = await a.context.new_page(); d = Crew(pg); await d.open()
    kept = lambda what, ms: pg.evaluate("""async ([what, ms]) => {
        const slot = Object.keys(localStorage).find(k => k.startsWith('cabinet-of-light-ii-') && k.endsWith('player')), read = () => JSON.parse(localStorage.getItem(slot));
        for (const t = Date.now(); Date.now() - t < ms; await new Promise(ok => setTimeout(ok, 40))) if (what === 'open' ? !read().drawers.dg.open : read().scene !== what) return false;
        return true; }""", [what, ms])
    await d.drawer(5); check(await kept('open', 100) and not await c.js('GAME.S.drawers.dg.open'), 'the crew opens a drawer in a second tab, and the first one does not know it')
    check(await kept('open', 8000), 'for eight seconds the drawer stays open in what the browser has saved')
    await c.js('void (GAME.S.remaining = 600.4)'); check(await kept('open', 900) and await c.js('GAME.S.lampsOut') == 1, 'also when a lamp goes out in the tab that nobody uses')
    await a.click('#page h1, #page h2'); await a.keyboard.press('F5'); await a.keyboard.press('Meta'); check(await kept('open', 5600), 'and when somebody only clicks into it or presses a key of the browser')
    await c.again(); check(await c.js('GAME.S.drawers.dg.open') and await kept('open', 600), 'loaded again, that tab has the open drawer too')
    await d.key('try', 700); await d.key('room-photo', 300); check(await kept('photo', 5600), 'the crew walks on, and the other tab keeps quiet again')
    await a.close(run_before_unload=True); check(await kept('photo', 700), 'also when it is closed')
    await d.again(); check(await d.js("GAME.S.drawers.dg.open && GAME.S.scene === 'photo'"), 'the crew loads its page again, and everything is there')
    e = Crew(await pg.context.new_page()); await e.open(); await e.key('room-helium', 300); check(await kept('helium', 5600), 'whoever goes on in another tab saves there, and now the first one keeps quiet')
    check(not d.logs + e.logs, f'no errors in the other tabs ({(d.logs + e.logs)[:3]})')

async def press(c):
    # one press is paid for once, however long the key is held and however fast the mouse clicks. The same try again later is a new one
    pg = c.pg
    async def cost(act): was = await c.js('GAME.S.penalty'); await act(); await pg.wait_for_timeout(700); return await c.js('GAME.S.penalty') - was
    async def once(sel): await pg.locator(sel).first.focus(); await pg.keyboard.press('Enter')
    async def held(sel, n=10):   # as a keyboard does it: a pause longer than half a second, then the repeats
        await pg.locator(sel).first.focus(); await pg.keyboard.down('Enter'); await pg.wait_for_timeout(600)
        for _ in range(n): await pg.keyboard.down('Enter'); await pg.wait_for_timeout(30)
        await pg.keyboard.up('Enter')
    async def double(sel): await pg.locator(sel).first.dblclick()
    async def later(sel): await once(sel); await pg.wait_for_timeout(700); await once(sel)
    dial, go, lever, hint, take = '[data-dial="drawer"]', '[data-act="try"]', '[data-act="pull"]', '[data-act="hint"]', '[data-h="take"]'
    for bench, bad in (('dg', '49'), ('photo', 'VX')):
        await c.goto(bench, f"S.{bench}.seen = true"); await pg.locator(dial).fill(bad[0])
        for name, act in (('one press of Enter on the button', lambda: once(go)), ('Enter held on the button for ten repeats', lambda: held(go)), ('Enter held in the dial for ten repeats', lambda: held(dial)), ('a double click', lambda: double(go))):
            s = await cost(act); check(s == 15, f'a wrong mark at the drawer of {bench}, {name}: 15 seconds ({s})')
        check(await c.js(f'GAME.S.drawers.{bench}.wrong.length') == 4, 'the hints know of four wrong marks and not of every repeat')
        s = await cost(lambda: later(go)); check(s == 30, f'the same mark tried again on purpose, a little later, is paid for again ({s})')
        async def change(): await once(dial); await pg.locator(dial).fill(bad[1]); await pg.keyboard.press('Enter')
        s = await cost(change); check(s == 30, f'another mark is paid for at once, however quick it comes ({s})')
    s = await cost(lambda: held(hint)); check(s == 0 and await c.has('dialog[open]'), f'Enter held on Hint opens the window and takes nothing ({s})')
    s = await cost(lambda: double(take)); check(s == 30, f'a double click on the hint takes one ({s})'); s = await cost(lambda: held(take)); check(s == 30, f'and a held Enter one more ({s})'); await c.click('[data-h="close"]')
    await c.goto('cabinet', ALL + '; S.cabinet.dials = [0, 0, 13, 13]')
    for name, act in (('one press of Enter', lambda: once(lever)), ('Enter held for ten repeats', lambda: held(lever)), ('a double click', lambda: double(lever))):
        s = await cost(act); check(s == 15, f'a wrong set of marks at the lever, {name}: 15 seconds ({s})')
    s = await cost(lambda: later(lever)); n = await c.js('GAME.S.cabinet.pulls'); check(s == 30 and n == 5, f'the same marks pulled again on purpose, a little later, are paid for again ({s}, and {n} pulls in all)')
    s = await cost(lambda: held('[data-key="dial01"]', 7)); check(s == 0 and await c.js('GAME.S.cabinet.dials[0]') == 8, 'a held key still turns a dial on and on, free of charge')
    # what may be typed on a dial
    for sel, text, want, name in (('dial0', '5', 5, 'a number on a wheel of numbers'), ('dial0', 'S', 5, 'no letter on it'), ('dial2', 'a', 0, 'a small letter counts as a large one'), ('dial2', '∀', 0, 'the letter as it hangs on the card counts as the letter'), ('dial3', '5', 13, 'no number on a wheel of letters'), ('dial3', 'S.', 13, 'nothing with a full stop'), ('dial3', 'S', 18, 'one letter')):
        await pg.locator(f'[data-dial="{sel}"]').fill(text); await pg.wait_for_timeout(80); got = await c.js(f'GAME.S.cabinet.dials[{sel[-1]}]'); check(got == want, f'typed on a dial: {name} ({text!r} gives {got})')
        if want in (5, 13) and text != '5' or text == '5' and want == 13: check('takes one' in await c.text('#line'), f'and {text!r} is refused in words')
    # a press while the lamps are still being lit is not lost
    await pg.add_init_script(SOON % 'lens'); await c.js("GAME.restart()"); await pg.wait_for_timeout(300); await c.again(); await pg.wait_for_timeout(300); first = await c.js('[EARLY, GAME.S.scene]')
    await c.goto('photo'); await c.js('GAME.save()'); await c.again(); await pg.wait_for_timeout(300); check(first == [True, 'letter'] and await c.js('[EARLY, GAME.S.scene]') == [True, 'lens'], f'what is pressed while the lamps are being lit is done as soon as they burn ({first})')

async def keys(c):
    # the whole game with Tab, Enter, the arrows, letters and numbers. Every stop has to show where the keyboard is
    pg = c.pg; dim = []
    async def to(name, then='Enter', wait=250):
        for back in (False, True):
            for _ in range(90):
                if await pg.evaluate(f"(document.activeElement.dataset || {{}}).key === '{name}'"):
                    ring = await pg.evaluate("(() => { const s = getComputedStyle(document.activeElement); return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 || s.boxShadow !== 'none'; })()")
                    if not ring: dim.append(name)
                    if then: await pg.keyboard.press(then)
                    await pg.wait_for_timeout(wait); return
                await pg.keyboard.press('Shift+Tab' if back else 'Tab')
        raise RuntimeError(f'the keyboard never reaches {name}')
    async def drawer(v): await to('drawer', None); await pg.keyboard.press(v); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300); await to('try', 'Enter', 900)
    async def arrows(name, key, n):
        await to(name, None)
        for _ in range(n): await pg.keyboard.press(key); await pg.wait_for_timeout(12)
        await pg.wait_for_timeout(300)
    await to('begin'); await to('enter'); await to('room-dg'); await to('gun-true'); await arrows('angle', 'Home', 1); await arrows('angle', 'ArrowRight', 112)
    check(await c.js('GAME.S.dg.seen && GAME.S.dg.angle === 61'), 'the cup swings with the arrows, half a degree a time'); await drawer('5')
    await to('room-helium'); await to('coil-true'); await arrows('ring', 'ArrowRight', 38); check(await c.js('GAME.S.helium.seen'), 'the ring turns with the arrows'); await drawer('6')
    await to('room-photo'); await to('lamp-true'); await to('contacts-true'); await arrows('x', 'ArrowRight', 120); check(await c.js('GAME.S.photo.best') == 1, 'and so does the bulb slide'); await drawer('a')
    await to('room-lens'); await to('draw'); await to('tab-corners'); await to('new')
    for _ in range(3): await to('a0', 'Enter', 60)
    for i, (x, y) in enumerate(FITS):
        for k, v in ((0, x), (1, y)): await to(f'c0,{i},{k}', None); await pg.keyboard.type(f'{v / 5:.1f}'); await pg.keyboard.press('Tab'); await pg.wait_for_timeout(60)
    check(await c.js('JSON.stringify(GAME.S.lens.shapes)') == flat(FITS), 'a whole glass can be typed in millimetres with numbers and the Tab key alone'); await to('light', 'Enter', 1900); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
    check(await c.js('GAME.S.scene === "lens" && ENGINE.glows(GAME.S)'), 'the lantern is lit by keyboard, and Esc leads back to the bench'); await drawer('s'); await to('room-cabinet', 'Enter', 400)
    for i, m in enumerate('56as'): await to(f'dial{i}', None); await pg.keyboard.press(m)
    await to('pull', 'Enter', 500); check(await c.js('GAME.S.done && GAME.S.penalty === 0'), 'the cabinet opens by keyboard, and nothing was charged on the way')
    await to('morning', 'Enter', 500); await to('leave', 'Enter', 500); await to('end', 'Enter', 500); check(await c.js('GAME.S.scene') == 'end', 'the whole game can be played without a mouse')
    check(not dim, f'every stop of the keyboard can be seen (dim {dim})')

async def sizes(c):
    # every page at five sizes: nothing sticks out, nothing is cut, and every button can be hit. 1152 by 720 is a window of 1440 by 900 at 125 per cent
    for w, h in ((1440, 900), (1280, 720), (1152, 720), (1024, 768), (390, 844)):
        await c.pg.set_viewport_size({'width': w, 'height': h}); bad = {}
        for scene, before in (('title', 'S.started = false'), ('letter', ''), ('hall', ''), ('dg', 'S.dg.gun = true'), ('helium', 'S.helium.coil = true; S.helium.ring = 63'), ('photo', 'S.photo.lamp = true'), ('lens', ''), ('lens.close', 'S.lens.shapes = [%s]' % FITS), ('cabinet', ''), ('cabinet', ALL), ('opened', 'S.done = S.cabinet.open = true; S.finished = {left: 300, penalty: 45, hints: 1}'), ('morning', ''), ('morning', 'S.named = true'), ('end', '')):
            await c.goto(scene, before); found = await c.pg.evaluate(WHOLE)
            if found: bad[scene] = found[:4]
        await c.js('GAME.restart()'); check(not bad, f'at {w} by {h} every page is whole and every button can be hit {bad or ""}')
    # The drawer is tried too early. Its plate says why it holds and grows with that, and her note above it still lies whole on the paper
    cut = []; told = 0
    for w, h in ((1440, 900), (1536, 730), (1366, 768), (1280, 720)):
        await c.pg.set_viewport_size({'width': w, 'height': h})
        for b in ('dg', 'helium', 'photo', 'lens'):
            await c.js('GAME.restart()'); await c.goto(b); await c.key('try', 300); told += await c.js("document.querySelector('#plate-status').textContent === CONTENT.drawer.fast")
            n = await c.js("(() => { const e = document.querySelector('.note'); return Math.round([...e.querySelectorAll('.hand')].pop().getBoundingClientRect().bottom - e.getBoundingClientRect().bottom); })()")
            if n > 0: cut.append((w, h, b, n))
    check(told == 16 and not cut, f'her note stays whole when the drawer has been tried too early, at four sizes of a laptop {cut or ""}'); await c.js('GAME.restart()')

# what a crew can do at a bench, and the still that shows it
STATES = [('dg', '', 'dg'), ('dg', 'S.dg.gun = true', 'dg.on'), ('helium', '', 'helium'), ('helium', 'S.helium.coil = true', 'helium.on'), ('helium', 'S.helium.ring = 63', 'helium.sharp'),
          ('photo', '', 'photo'), ('photo', 'S.photo.lamp = true', 'photo.lamp'), ('photo', 'S.photo.apart = true', 'photo.spark'), ('photo', 'S.photo.lamp = S.photo.apart = false; S.photo.curtain = true', 'photo.yard'), ('photo', 'S.photo.curtain = false; S.photo.candle = true', 'photo.candle'),
          ('lens', '', 'lens'), ('lens', 'S.lens.shapes = [%s]; GAME.rays = E.light(S).rays' % UPRIGHT, 'lens.lit'), ('lens', 'S.lens.shapes = [%s]; GAME.rays = E.light(S).rays' % FITS, 'lens.glow'), ('hall', '', 'hall'), ('cabinet', '', 'cabinet.lock')]
LOOK = '''name => { const P = [...document.querySelectorAll('.pin')].filter(e => getComputedStyle(e).visibility !== 'hidden').map(e => [e.textContent.trim(), e.getBoundingClientRect()]), out = [];
  P.forEach(([n, r], i) => P.slice(i + 1).forEach(([m, q]) => { if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1) out.push(n + ' lies on ' + m); }));
  const im = [...document.querySelectorAll('#view img')].pop(); return [!!im && im.src === (STILLS.shots || {})[name], out]; }'''
async def stills(c):
    # Without 3D the picture is a photograph. It has to show what the crew has done, and no name may lie on another
    if not await c.js('Object.keys(STILLS.shots || {}).length'): return print('STILL MISSING: this build has no still pictures yet')
    for w, h in ((1440, 900), (1280, 720), (1180, 820)):
        await c.pg.set_viewport_size({'width': w, 'height': h}); wrong = []; bad = []; await c.js('GAME.restart()')
        for scene, state, name in STATES:
            await c.goto(scene, state); right, touch = await c.pg.evaluate(LOOK, name)
            if not right: wrong.append(name)
            bad += [(name, x) for x in touch]
        check(not wrong, f'at {w} by {h} the still shows whatever the crew has done, in {len(STATES)} states {wrong or ""}'); check(not bad, f'at {w} by {h} no tag in a still lies on another {bad or ""}')

PARTS = {'crew': crew, 'glass': glass, 'hints': hints, 'clock': clock, 'tabs': tabs, 'press': press, 'keys': keys, 'sizes': sizes, 'stills': stills}
async def main(names):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
        for n in names:
            ctx = await b.new_context(viewport={'width': 1440, 'height': 810}); c = Crew(await ctx.new_page()); await c.open()
            print(f'--- {n}'); await PARTS[n](c)
            check(not c.logs, f'no errors in the console ({c.logs[:3]})'); await ctx.close()
        await b.close()
    print(f'{len(FAIL)} failed' if FAIL else 'all passed'); sys.exit(1 if FAIL else 0)
asyncio.run(main(sys.argv[1:] or list(PARTS)))
