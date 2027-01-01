# End-to-end playthrough of the player build (edition 1.0) with screenshots, without live 3D.
# Run: python3 tests/e2e.py             one crew from the street to the ending, then the hints, the clock and the keyboard
#      python3 tests/e2e.py crew        or a part by itself: crew, hints, clock, press (what one press costs), away (a page that is loaded again), tabs (the same game
#                                       open twice), keys (the whole game without a mouse) or stills. They do
#                                       not depend on each other and can run side by side
# Needs Playwright. Set CHROME to use an installed browser.
import asyncio, os, pathlib, sys
from playwright.async_api import async_playwright
HERE = pathlib.Path(__file__).resolve().parent; PAGE = HERE.parents[3] / 'html' / 'cabinet-of-light.html'; (HERE / 'shots').mkdir(exist_ok=True); OUT = str(HERE / 'shots') + '/v10_'
FAIL = []
def check(cond, msg):
    print(('ok   ' if cond else 'FAIL ') + msg, flush=True)
    if not cond: FAIL.append(msg)

class Crew:
    """One browser page with one crew's game, and the few moves every part of the test makes."""
    def __init__(self, pg):
        self.pg = pg; self.logs = []
        pg.on('console', lambda m: self.logs.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        pg.on('pageerror', lambda e: self.logs.append(f'pageerror: {e}'))
    async def open(self):
        await self.pg.goto(PAGE.as_uri() + '?no3d'); await self.pg.wait_for_function('typeof GAME !== "undefined" && GAME.ready === true')
    async def again(self): await self.pg.reload(); await self.pg.wait_for_function('typeof GAME !== "undefined" && GAME.ready === true')
    async def click(self, sel, wait=120): await self.pg.locator(sel).first.click(); await self.pg.wait_for_timeout(wait)
    async def key(self, name, wait=120): await self.click(f'[data-key="{name}"]', wait)
    async def slide(self, name, v): await self.pg.locator(f'[data-slide="{name}"]').fill(str(v)); await self.pg.wait_for_timeout(300)
    async def drawer(self, n): await self.pg.locator('[data-dial="drawer"]').fill(str(n)); await self.key('try', 200)
    async def shot(self, name): await self.pg.screenshot(path=OUT + name + '.png', full_page=True)
    async def text(self, sel): return await self.pg.locator(sel).first.inner_text()
    async def js(self, code): return await self.pg.evaluate(code)
    async def has(self, sel): return await self.pg.locator(sel).count() > 0

# the caretaker's line and the caption in the picture, at every bench: where one lies on the other
LINES = '''() => { const q = s => document.querySelector(s), a = q('#line').getBoundingClientRect(), u = q('#lens:not([hidden]) .under'), b = u && u.textContent && u.getBoundingClientRect();
  return !!b && Math.min(a.right, b.right) > Math.max(a.left, b.left) && Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top); }'''
# a press before the lamps burn: on the title page its button, after a reload at a bench another bench in the bar
SOON = '''const load = document.fonts.load.bind(document.fonts); document.fonts.load = f => new Promise(r => setTimeout(r, 500)).then(() => load(f));   // the letters come half a second late
addEventListener('DOMContentLoaded', () => { const b = document.querySelector('[data-key="begin"], [data-key="room-%s"]'); window.EARLY = b && GAME.ready !== true; if (b) b.click(); })'''

async def crew(c):
    # 1. the street and his letter. The clock waits until the crew looks round the hall
    check(await c.text('h1') == 'The Cabinet of Light I' and not await c.has('.clock') and not await c.has('.rooms'), 'the title page has a letter, a button and no clock yet')
    await c.shot('title')
    await c.key('begin', 300)
    check(await c.js('GAME.S.scene === "letter" && !GAME.S.started && GAME.S.told.door'), 'the crew goes in and reads his letter, and the clock still waits')
    await c.shot('letter')
    await c.key('enter', 300)
    check(await c.js('GAME.S.scene === "hall" && GAME.S.started && Math.abs(GAME.S.remaining - 900) < 2'), 'the clock starts in the hall with 15 minutes')
    check(await c.js("[...document.querySelectorAll('.pin')].length") == 5 and await c.pg.locator('.room:disabled').count() == 1, 'four benches and the cabinet can be reached, and the bar keeps the fourth bench shut')
    await c.shot('hall')
    await c.key('pin-slits')
    check('He made me promise' in await c.text('#line') and await c.js('GAME.S.scene') == 'hall', 'the caretaker keeps the sheet on the fourth bench')

    # 2. bench I, the tube without a label
    await c.key('pin-tubes', 300)
    await c.drawer(2)
    check('held fast' in await c.text('#plate-status') and await c.js('GAME.S.penalty') == 0, 'the drawer is held fast before the bench has shown anything, and that costs nothing')
    await c.key('pin-coil'); await c.key('pin-tube:third'); await c.shot('tubes'); await c.key('pin-eye', 400)
    check(await c.js('GAME.S.scene') == 'tubes.close' and not await c.js('GAME.S.tubes.seen'), 'through the eyepiece the lines are still blurred')
    await c.shot('eyepiece-blurred')
    await c.slide('open', 2); await c.pg.wait_for_timeout(400)
    check(await c.js('GAME.S.tubes.seen'), 'with the opening nearly closed the lines stand apart')
    check(await c.text('#plate-status') == await c.js('CONTENT.drawer.cost(15)'), 'the drawer says its price again as soon as the bench has let it go')
    await c.key('tab-atlas'); await c.shot('eyepiece')
    check(await c.pg.locator('.atlas li').count() == 7, 'the atlas lies beside the eyepiece with seven gases')
    await c.drawer(1)
    check('15 seconds' in await c.text('#plate-status') and await c.js('GAME.S.penalty') == 15, 'a wrong number costs 15 seconds')
    await c.drawer(2)
    check('front teeth' in await c.text('#note') and await c.js('GAME.S.drawers.tubes.open'), 'the drawer opens and his page lies on the desk')
    await c.shot('page')
    await c.key('try', 1500)
    check(await c.js('GAME.S.scene') == 'hall' and await c.text('[data-key="room-tubes"] b') == '2' and await c.text('[data-key="pin-tubes"] b') == '2', 'back in the hall the number stands in the bar and on the bench')

    # 3. bench II, the dark window
    await c.key('room-filters', 300); await c.key('tab-table')
    check(await c.pg.locator('.angles tbody tr').count() == 7, 'his measurements lie behind the second tab')
    for place in ('lamp', 'window'):
        await c.key(f'pin-place:{place}-f'); await c.slide('turn', 45)
        check(await c.js('ENGINE.windowLight(GAME.S.filters)') == 0 and not await c.js('GAME.S.filters.seen'), f'near the {place} the window stays dark')
    await c.key('pin-place:middle-f'); await c.slide('turn', 20); await c.key('pin-window', 400); await c.shot('window-faint')
    faint = await c.text('.under')
    await c.slide('turn', 45); await c.shot('window')
    check('faint' in faint and 'as bright as it gets' in await c.text('.under') and await c.js('GAME.S.filters.best') > .99, 'in the middle the window brightens, and at 45 degrees it is as bright as it gets')
    await c.drawer(3); await c.drawer(8); await c.key('try', 1500)
    check(await c.js('GAME.S.drawers.filters.taken') and await c.js('GAME.S.penalty') == 30, 'three is the number a hasty crew reads, and eight opens the drawer')

    # 4. bench III, the lamp and the plate
    await c.key('room-plate', 300)
    moves = {}
    for colour in ('violet', 'blue', 'green', 'yellow', 'orange', 'red'):
        if await c.js('GAME.S.plate.filter') != colour: await c.key(f'pin-filter:{colour}-f')
        await c.slide('bright', 100); moves[colour] = await c.js('ENGINE.current(GAME.S.plate) > 0')
    await c.key('pin-meter', 300)
    check([k for k, v in moves.items() if v] == ['violet', 'blue', 'green'] and 'rests at nothing' in await c.text('.under'), f'three colours move the needle and three do not (got {moves})')
    await c.key('filter-green'); await c.shot('meter')
    check('2.4 microamperes' in await c.text('.under'), 'green moves it to 2.4 microamperes')
    await c.drawer(4); await c.key('try', 1500)
    check(await c.js('ENGINE.threeFound(GAME.S)') and 'take the sheet off' in await c.text('.scene-head'), 'with three numbers the caretaker offers to take the sheet off')
    await c.shot('hall-three')

    # 5. bench IV, his spoiled bench
    await c.key('pin-slits', 500)
    check(await c.js('GAME.S.scene === "slits" && GAME.S.bare'), 'the sheet comes off and the crew stands at the fourth bench')
    await c.shot('slits')
    await c.key('pin-b'); await c.key('pin-screen', 300); await c.key('gun-2', 4200)
    check(await c.js('GAME.screen.count > 1500 && Math.abs(GAME.screen.contrast) < .2') and not await c.js('GAME.S.slits.seen'), 'set up as he left it the screen shows a cloud')
    await c.shot('screen-cloud')
    await c.key('watch-0', 300); await c.click('[data-key="wipe"]', 4200)
    check(await c.js('GAME.screen.contrast > .5 && GAME.S.slits.seen'), 'with his lamp out and the screen wiped the bands come back')
    await c.shot('screen-bands')
    await c.drawer(5); await c.key('try', 1500)
    check('last drawer' in await c.text('.scene-head') and await c.js('GAME.S.order.length') == 4, 'the fourth drawer opens')

    # 6. the cabinet, the morning and the ending
    await c.key('pin-cabinet', 400); await c.shot('cabinet')
    check(await c.pg.locator('.leaves .paper').count() == 4, 'all four pages lie beside the lock')
    for i, n in enumerate((2, 8, 4, 5)): await c.pg.locator(f'[data-dial="dial{i}"]').fill(str(n))
    await c.key('pull', 200)
    check('One of the four dials has caught' in await c.text('#line') and await c.js('GAME.S.penalty') == 45, 'the order of the benches is wrong, and the lever says how many dials have caught')
    for i, n in enumerate((4, 2, 8, 5)): await c.pg.locator(f'[data-dial="dial{i}"]').fill(str(n))
    await c.key('pull', 500)
    check(await c.js('GAME.S.done && GAME.S.scene === "opened"') and 'The morning can come' in await c.text('#line'), 'the order of his life opens the cabinet, and the clock stops')
    left = await c.js('GAME.S.remaining'); await c.pg.wait_for_timeout(1200)
    check(await c.js('GAME.S.remaining') == left, 'the time stands still from now on')
    for w, h in ((1366, 768), (1280, 720), (1440, 900), (1536, 730)):
        await c.pg.set_viewport_size({'width': w, 'height': h}); await c.pg.wait_for_timeout(400)
        check(await c.js("(() => { const r = document.querySelector('#line').getBoundingClientRect(), f = document.querySelector('#frame').getBoundingClientRect(); return r.top > f.bottom - f.height * .12 && r.bottom < f.bottom; })()"), f'at {w} by {h} the opening line sits below the number wheels in the still')
    await c.pg.set_viewport_size({'width': 1440, 'height': 810}); await c.pg.wait_for_timeout(400)
    await c.shot('opened'); await c.key('morning', 500)
    await c.key('reply-damp', 200)
    check('BURNT MY THUMB' in await c.text('#wire') and await c.pg.locator('.replies button:disabled').count() == 1, 'a wrong telegram costs nothing, and Theo has tried that already')
    await c.key('reply-nothing', 200)
    check('LEARN NOT TO LOOK' in await c.text('#wire') and not await c.has('.replies'), 'the right telegram brings his answer')
    await c.shot('morning'); await c.key('end', 500)
    stats = await c.js("[...document.querySelectorAll('.stats dd')].map(e => e.textContent)")
    check(stats[1:] == ['0', '0:45', '2'] and await c.pg.locator('.debrief .card').count() == 4, f'the ending counts hints, time added and lever pulls, and tells four true stories (got {stats})')
    await c.shot('end')
    await c.key('again'); await c.key('again', 500)
    check(await c.js('GAME.S.scene === "title" && !GAME.S.started && GAME.S.penalty === 0 && !GAME.S.bare'), 'two presses make everything ready for a new crew')

async def hints(c):
    await c.key('begin', 200); await c.key('enter', 200); await c.key('room-tubes', 200)
    asked = 0
    async def ask():
        nonlocal asked; asked += 1
        await c.key('hint', 550); before = await c.js('GAME.S.penalty'); await c.click('[data-h="take"]', 100)   # two hints within half a second would be one press
        out = await c.text('.hint-list li:last-child'); paid = await c.js('GAME.S.penalty') - before; name = await c.text('.hint-step-name')
        await c.click('[data-h="close"]'); return out, paid, name
    tiers = await c.js("Object.fromEntries(Object.entries(CONTENT.hints.steps).map(([k, v]) => [k, v.tiers]))")
    await c.key('hint'); check(await c.js('GAME.S.penalty') == 0 and '30 seconds' in await c.text('.cost-line'), 'the price stands in the window before anything is paid')
    await c.shot('hint-window'); await c.click('[data-h="close"]')
    for i in range(3):
        out, paid, name = await ask(); check(out == tiers['tubes.light'][i] and paid == 30, f'hint {i + 1} for "{name}" costs 30 seconds')
    out, paid, _ = await ask(); check('Where you stand' in out and 'the coil is off' in out and paid == 30, 'after the third hint the crew hears where it stands, for the same price')
    await c.js("Object.assign(GAME.S.tubes, {held: 'third', coil: true, open: 8}), GAME.go('tubes.close', {cut: true})"); await c.pg.wait_for_timeout(400)
    out, _, name = await ask(); check(out == tiers['tubes.sharpen'][0] and name == 'Colours that run together', 'the hint follows the crew to the next step')
    await c.slide('open', 2); await c.pg.wait_for_timeout(400); await c.drawer(1)
    out, _, _ = await ask(); check('The last number you tried on this drawer was 1' in out, 'after a wrong number the first hint says so and gives a clue')
    out, _, name = await ask(); check(out == tiers['tubes.match'][0] and name == 'Finding it in the atlas', 'the next one is about the step again')
    await c.drawer(1); out, _, _ = await ask(); check('tried on this drawer was 1' in out, 'a second wrong try gets a warning of its own')
    await c.key('hint'); await c.shot('hint-log')
    check(await c.pg.locator('.hint-list > li').count() == 4 and await c.pg.locator('.hint-warn').count() == 2, 'the window keeps the hint for this step, and the report and both warnings for this bench'); await c.click('[data-h="close"]')
    # every other step, from the state that leads to it
    STATES = [
        ('filters', "", 'filters.place'), ('filters', "S.filters.place='rail'", 'filters.turn'), ('filters', "S.filters.turn=45;S.filters.best=1", 'filters.read'),
        ('plate', "", 'plate.current'), ('plate', "S.plate.live=['green']", 'plate.edge'), ('plate', "S.plate.dead=['red'];S.plate.seen=true", 'plate.frame'),
        ('slits', "S.bare=true;for(const b of ['tubes','filters','plate'])S.drawers[b].open=true", 'slits.open'), ('slits', "S.slits.both=true", 'slits.lamp'), ('slits', "S.slits.lamp=0;GAME.screen.contrast=0", 'slits.wipe'), ('slits', "S.slits.seen=true", 'slits.count'),
        ('cabinet', "S.drawers.slits.open=true", 'cabinet.order')]
    got = []
    for scene, first, want in STATES:
        await c.js(f"(() => {{ const S = GAME.S; {first}; if (S.scene !== '{scene}') GAME.go('{scene}', {{cut: true, force: true}}); }})()")
        got.append((await ask())[0] == tiers[want][0])
    check(all(got), f'each of the other {len(STATES)} steps has hints of its own (got {got})')
    n = await c.js('GAME.S.hintCount'); check(n == asked and await c.js('GAME.S.penalty') == 30 * n + 30, 'every request is counted and paid for')
    back = []
    for scene in ('tubes', 'cabinet', 'hall'): await c.js("void (() => { const S = GAME.S; S.started = S.told.gate = S.told.door = S.told.hall = true; S.last = Date.now(); GAME.go('%s', {cut: true, force: true}); })()" % scene); await c.pg.wait_for_function('!GAME.moving'); await c.key('hint'); back.append(await c.text('[data-h="close"]')); await c.click('[data-h="close"]')
    check(back == ['Back to the bench', 'Back to the cabinet', 'Back to the hall'], f'the button that shuts the window says where the crew is {back}')

async def clock(c):
    await c.key('begin', 200); await c.key('enter', 200)
    for sec, line, out in ((600, 'Ten minutes', 1), (300, 'puts out another', 2), (120, 'the key in my hand', 3)):
        await c.js(f'void (GAME.S.remaining = {sec} + .4)'); await c.pg.wait_for_timeout(900)
        check(line in await c.text('#line') and await c.js('GAME.S.lampsOut') == out, f'with {sec // 60} minutes left the caretaker puts out lamp {out}')
    on = []
    for b in ('tubes', 'filters', 'plate', 'slits'):
        for scene in (b, b + '.close'): await c.js("void (() => { const S = GAME.S; S.started = S.told.gate = S.told.door = S.told.hall = true; S.last = Date.now(); GAME.go('%s', {cut: true, force: true}); })()" % scene); await c.pg.wait_for_function('!GAME.moving'); await c.js('GAME.say(CONTENT.watch[600], 9e3)'); await c.pg.wait_for_timeout(250); on += [scene] * await c.pg.evaluate(LINES)
    check(not on, f'her line never lies on the caption of a picture {on or ""}')
    await c.js('void (GAME.S.remaining = .4)'); await c.pg.wait_for_timeout(1200)
    check('waited for professors' in await c.text('#line') and await c.js('GAME.S.remaining < 0 && !GAME.S.done'), 'at midnight she sits down and the game goes on')
    await c.js('void (GAME.S.remaining = -61)'); await c.pg.wait_for_timeout(500)
    check('Overtime' in await c.text('.clock') and '01:0' in (await c.text('.clock')).replace('\n', ''), 'the bar counts the overtime'); await c.shot('overtime')
    check(await c.js("(() => { const r = document.querySelector('.clock').getBoundingClientRect(); return ['hint', 'pause'].every(k => { const b = document.querySelector(`[data-key=\"${k}\"]`).getBoundingClientRect(); return r.right <= b.left || r.left >= b.right || r.bottom <= b.top || r.top >= b.bottom; }); })()"), 'the overtime clock leaves Hint and Pause uncovered')
    await c.key('pause'); a = await c.js('GAME.S.remaining'); await c.pg.wait_for_timeout(1500)
    check(await c.js('GAME.S.remaining') == a and 'The clock has stopped' in await c.text('dialog h2'), 'Pause stops the clock'); await c.shot('pause')
    await c.pg.keyboard.press('Escape'); await c.pg.wait_for_timeout(900)
    check(await c.js('GAME.S.remaining') < a and not await c.js('GAME.S.paused'), 'Esc carries on')
    # a page that is loaded again comes back to the same place, in every scene
    for scene in ('letter', 'hall', 'tubes', 'filters.close', 'plate', 'slits', 'cabinet', 'opened', 'morning', 'end'):
        await c.js(f"""(() => {{ const S = GAME.S; if ('{scene}' === 'slits') S.bare = true; if (['opened', 'morning', 'end'].includes('{scene}')) {{ for (const b of ENGINE.BENCHES) S.drawers[b].open = true; S.done = S.cabinet.open = true; S.finished = {{left: -62, penalty: 45, hints: 1}}; }} GAME.go('{scene}', {{cut: true, force: true}}); }})()""")
        words = await c.text('#page'); await c.pg.reload(); await c.pg.wait_for_function('typeof GAME !== "undefined" && GAME.ready === true')
        check(await c.js('GAME.S.scene') == scene and await c.text('#page') == words, f'a reload comes back to {scene} with the same words')
    check('1 minute and 2 seconds after midnight' in await c.text('.scene-head'), 'the ending says how long after midnight')

async def press(c):
    # one press is paid for once, however long the key is held and however fast the mouse clicks. The same try again later is a new one
    pg = c.pg
    async def cost(act):
        was = await c.js('GAME.S.penalty'); await act(); await pg.wait_for_timeout(700); return await c.js('GAME.S.penalty') - was
    async def once(sel): await pg.locator(sel).first.focus(); await pg.keyboard.press('Enter')
    async def held(sel, n=10):   # as a keyboard does it: a pause longer than half a second, then the repeats
        await pg.locator(sel).first.focus(); await pg.keyboard.down('Enter'); await pg.wait_for_timeout(600)
        for _ in range(n): await pg.keyboard.down('Enter'); await pg.wait_for_timeout(30)
        await pg.keyboard.up('Enter')
    async def double(sel): await pg.locator(sel).first.dblclick()
    async def later(sel): await once(sel); await pg.wait_for_timeout(700); await once(sel)
    async def goto(scene, before=''):
        await c.js("void (() => { const S = GAME.S; S.started = S.told.gate = S.told.door = S.told.hall = true; S.last = Date.now(); %s; GAME.go('%s', {cut: true, force: true}); })()" % (before, scene))
        await pg.wait_for_function('!GAME.moving'); await pg.wait_for_timeout(300)
    dial, go, lever = '[data-dial="drawer"]', '[data-act="try"]', '[data-act="pull"]'
    await goto('tubes', 'S.tubes.seen = true'); bad = [n for n in range(10) if n != await c.js('ENGINE.DIGITS.tubes')]
    await pg.locator(dial).click(); await pg.keyboard.press('3'); await pg.locator(dial).click(position={'x': 4, 'y': 10}); await pg.keyboard.press('6')
    check(await pg.locator(dial).input_value() == '6' and await c.js('GAME.S.drawers.tubes.dial') == 6, 'a second click in the drawer field lets the next digit replace the old one')
    await pg.locator(dial).fill(str(bad[0]))
    for name, act in (('one press of Enter on the button', lambda: once(go)), ('Enter held on the button for ten repeats', lambda: held(go)), ('Enter held in the dial for ten repeats', lambda: held(dial)), ('a double click', lambda: double(go))):
        s = await cost(act); check(s == 15, f'a wrong number at a drawer, {name}: 15 seconds ({s})')
    check(await c.js('GAME.S.drawers.tubes.wrong.length') == 4, 'the hints know of four wrong numbers and not of every repeat')
    s = await cost(lambda: later(go)); check(s == 30, f'the same number tried again on purpose, a little later, is paid for again ({s})')
    async def change(): await once(dial); await pg.locator(dial).fill(str(bad[1])); await pg.keyboard.press('Enter')
    s = await cost(change); check(s == 30, f'another number is paid for at once, however quick it comes ({s})')
    await goto('cabinet', 'for (const b of ENGINE.BENCHES) { S[b].seen = true; Object.assign(S.drawers[b], {open: true, taken: true}); } S.order = ENGINE.BENCHES.slice(); S.bare = true; S.cabinet.dials = [0, 0, 0, 0]')
    for name, act in (('one press of Enter', lambda: once(lever)), ('Enter held for ten repeats', lambda: held(lever)), ('a double click', lambda: double(lever))):
        s = await cost(act); check(s == 15, f'a wrong order at the lever, {name}: 15 seconds ({s})')
    s = await cost(lambda: later(lever)); n = await c.js('GAME.S.cabinet.pulls'); check(s == 30 and n == 5, f'the same order pulled again on purpose, a little later, is paid for again ({s}, and {n} pulls in all)')
    s = await cost(lambda: held('[data-key="dial01"]', 7)); check(s == 0 and await c.js('GAME.S.cabinet.dials[0]') == 8, 'a held key still turns a dial on and on, free of charge')
    # the hint window: opening it is free, and taking a hint needs a press of its own. Every check begins with a crew that has no hint yet
    hint, take = '[data-act="hint"]', '#modal[open] [data-h="take"]'
    async def paid(act): n = await c.js('GAME.S.hintCount'); s = await cost(act); return s, await c.js('GAME.S.hintCount') - n
    async def none():
        if await c.js("document.querySelector('#modal').open"): await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        await goto('tubes', 'Object.assign(S, {hints: {}, hintLog: []}); Object.assign(S.drawers.tubes, {open: false, taken: false, wrong: []})'); await pg.wait_for_timeout(300)
    async def two(): await pg.evaluate("sel => { for (let i = 0; i < 2; i++) document.querySelector(sel).click(); }", take)
    for name, act in (('one press of Enter', lambda: once(hint)), ('Enter held for ten repeats', lambda: held(hint)), ('a double click', lambda: double(hint))):
        await none(); got = await paid(act); check(got == (0, 0) and await c.has(take), f'on Hint, {name} opens the window and nothing more {got}')
    for name, act, due in (('one press of Enter', lambda: once(take), 1), ('Enter held for ten repeats', lambda: held(take), 1), ('a double click', lambda: double(take), 1), ('two clicks that both meet the button', two, 1), ('a second press a little later', lambda: later(take), 2)):
        await none(); await c.click(hint, 600); got = await paid(act); check(got == (30 * due, due), f'on the button in the window, {name}: {due} for {30 * due} seconds {got}')
    await pg.keyboard.press('Escape')
    # a press while the lamps are still being lit is not lost
    await pg.add_init_script(SOON % 'plate'); await c.js("GAME.restart()"); await pg.wait_for_timeout(300); await c.again(); await pg.wait_for_timeout(300); first = await c.js('[EARLY, GAME.S.scene]')
    await goto('tubes'); await c.js('GAME.save()'); await c.again(); await pg.wait_for_timeout(300); check(first == [True, 'letter'] and await c.js('[EARLY, GAME.S.scene]') == [True, 'plate'], f'what is pressed while the lamps are being lit is done as soon as they burn ({first})')

async def away(c):
    # thinking costs time, and a page that is loaded again or closed for a while gives none of it back and takes none
    pg = c.pg; ready = 'typeof GAME !== "undefined" && GAME.ready === true'
    await c.key('begin', 300); await c.key('enter', 300); await c.key('pin-tubes', 600); left = lambda: c.js('GAME.S.remaining')
    await pg.wait_for_timeout(7000); a = await left(); kept = await c.js('Math.min(...Object.values(localStorage).map(v => { try { return JSON.parse(v).remaining ?? 1e9; } catch (e) { return 1e9; } }))')
    check(0 <= kept - a < 6, f'while a crew only thinks, the browser keeps the clock every five seconds ({kept - a:.1f} behind)')
    await pg.wait_for_timeout(3000); a = await left(); await pg.reload(); await pg.wait_for_function(ready); b = await left()
    check(-5 < b - a < .6 and await c.js('GAME.S.scene') == 'tubes', f'a reload gives back no time ({b - a:+.1f})')
    await pg.wait_for_timeout(3000); a = await left(); url = pg.url; await pg.goto('about:blank'); await pg.wait_for_timeout(9000); await pg.goto(url); await pg.wait_for_function(ready); b = await left()
    check(-5 < b - a < .6, f'nine seconds on another page cost nothing and give nothing back ({b - a:+.1f})')

async def tabs(c):
    # The same game open twice. The tab that nobody uses must not write its old state over what the crew does in the other one.
    # What the browser has saved is watched all the time and not only at the end, because two tabs that both save take turns
    a = c.pg; await c.js("void (() => { const S = GAME.S; S.started = S.told.gate = S.told.door = S.told.hall = S.tubes.seen = true; S.last = Date.now(); GAME.tell(); GAME.go('tubes', {cut: true, force: true}); })()"); await a.wait_for_timeout(400)
    pg = await a.context.new_page(); d = Crew(pg); await d.open()
    kept = lambda what, ms: pg.evaluate("""async ([what, ms]) => {
        const slot = Object.keys(localStorage).find(k => k.startsWith('cabinet-of-light-10-') && k.endsWith('player')), read = () => JSON.parse(localStorage.getItem(slot));
        for (const t = Date.now(); Date.now() - t < ms; await new Promise(ok => setTimeout(ok, 40))) if (what === 'open' ? !read().drawers.tubes.open : read().scene !== what) return false;
        return true; }""", [what, ms])
    await d.drawer(await d.js('ENGINE.DIGITS.tubes')); check(await kept('open', 100) and not await c.js('GAME.S.drawers.tubes.open'), 'the crew opens a drawer in a second tab, and the first one does not know it')
    check(await kept('open', 8000), 'for eight seconds the drawer stays open in what the browser has saved')
    await c.js('void (GAME.S.remaining = 300.4)'); check(await kept('open', 900) and await c.js('GAME.S.told.t300 && GAME.S.lampsOut > 0'), 'also when a lamp goes out in the tab that nobody uses')
    await a.click('#page h1, #page h2'); await a.keyboard.press('F5'); await a.keyboard.press('Meta'); check(await kept('open', 5600), 'and when somebody only clicks into it or presses a key of the browser')
    await c.again(); check(await c.js('GAME.S.drawers.tubes.open') and await kept('open', 600), 'loaded again, that tab has the open drawer too')
    await d.key('try', 700); await d.key('room-filters', 300); check(await kept('filters', 5600), 'the crew walks on, and the other tab keeps quiet again')
    await a.close(run_before_unload=True); check(await kept('filters', 700), 'also when it is closed')
    await d.again(); check(await d.js("GAME.S.drawers.tubes.open && GAME.S.scene === 'filters'"), 'the crew loads its page again, and everything is there')
    e = Crew(await pg.context.new_page()); await e.open(); await e.key('room-plate', 300); check(await kept('plate', 5600), 'whoever goes on in another tab saves there, and now the first one keeps quiet')
    check(not d.logs + e.logs, f'no errors in the other tabs ({(d.logs + e.logs)[:3]})')

async def keys(c):
    # the whole game with Tab, Enter, the arrows and the number keys. Every stop has to show where the keyboard is
    pg = c.pg; dim = []
    async def to(name, then='Enter', wait=250):
        for back in (False, True):
            for _ in range(70):
                if await pg.evaluate(f"(document.activeElement.dataset || {{}}).key === '{name}'"):
                    ring = await pg.evaluate("(() => { const s = getComputedStyle(document.activeElement); return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 || s.boxShadow !== 'none'; })()")
                    if not ring: dim.append(name)
                    if then: await pg.keyboard.press(then)
                    await pg.wait_for_timeout(wait); return
                await pg.keyboard.press('Shift+Tab' if back else 'Tab')
        raise RuntimeError(f'the keyboard never reaches {name}')
    async def drawer(n): await to('drawer', None); await pg.keyboard.press(str(n)); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300); await to('try', 'Enter', 1500)
    async def arrows(name, key, n):
        await to(name, None)
        for _ in range(n): await pg.keyboard.press(key)
        await pg.wait_for_timeout(300)
    await to('begin'); await to('enter'); await to('pin-tubes')
    await to('pin-tube:third'); await to('pin-coil', 'Space'); await to('pin-eye', 'Enter', 400); await arrows('open', 'ArrowLeft', 6)
    check(await c.js('GAME.S.tubes.open === 2 && GAME.S.tubes.seen'), 'the first bench by keyboard'); await drawer(2)
    await to('pin-filters'); await to('pin-place:middle-f'); await arrows('turn', 'ArrowRight', 9); await pg.keyboard.press('Tab'); check(await c.js('GAME.S.filters.turn') == 45, 'the filter turns with the arrows, five degrees a time'); await drawer(8)
    await to('pin-plate'); await arrows('bright', 'End', 1); await to('pin-filter:green-f'); await drawer(4)
    await to('pin-slits', 'Enter', 500); await to('pin-b'); await to('pin-gun'); await to('pin-gun')
    for _ in range(1): await to('pin-watch')
    check(await c.js('GAME.S.slits.lamp === 0 && GAME.S.slits.gun === 2'), 'one press of the lamp at full puts it out'); await pg.wait_for_timeout(1800)
    await to('pin-screen', 'Enter', 300); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
    check(await c.js('GAME.S.scene') == 'slits', 'Esc leads back from the screen to the bench'); await drawer(5)
    await to('pin-cabinet', 'Enter', 400)
    for i, n in enumerate((4, 2, 8, 5)): await to(f'dial{i}', None); await pg.keyboard.press(str(n))
    await to('pull', 'Enter', 500); check(await c.js('GAME.S.done'), 'the cabinet opens by keyboard')
    await to('morning', 'Enter', 500); await to('reply-nothing'); await to('end', 'Enter', 500)
    check(await c.js('GAME.S.scene') == 'end', 'the whole game can be played without a mouse')
    check(not dim, f'every stop of the keyboard can be seen (dim {dim})')

# what a crew can do at a bench, and the still that shows it
STATES = [*[('tubes', f"Object.assign(S.tubes, {{held: {t and repr(t) or 'null'}, coil: {c}}})", f"tubes.{t or 'none'}{'.on' if t and c == 'true' else ''}") for t in ('hydrogen', 'neon', 'third', None) for c in ('false', 'true')],
          *[('filters', f"Object.assign(S.filters, {{place: '{'table' if p == 'table' else 'rail'}', x: ENGINE.PLACES['{p}'] ?? 0, turn: {t}}})", f'filters.{p}{x}') for p, t, x in (('table', 45, ''), ('lamp', 45, ''), ('window', 45, ''), ('middle', 0, ''), ('middle', 20, '.faint'), ('middle', 30, '.edge'), ('middle', 60, '.edge'), ('middle', 45, '.lit'), ('middle', 135, '.lit'), ('middle', 90, ''))],
          *[('plate', f"Object.assign(S.plate, {{filter: {f and repr(f) or 'null'}, lamp: {l}, bright: {b}}})", f"plate.{f or 'none'}{'.on' if l == 'true' and b > 10 else ''}") for f in ('red', 'orange', 'yellow', 'green', 'blue', 'violet', None) for l, b in (('true', 5), ('true', 15), ('true', 100), ('false', 100))],
          *[('slits', f'S.bare = true; Object.assign(S.slits, {{lamp: {n}, a: {a}, b: {b}}})', f"slits.{('a' if a == 'true' else '') + ('b' if b == 'true' else '') or 'none'}{'' if n else '.dark'}") for n in range(4) for a in ('true', 'false') for b in ('true', 'false')]]
LOOK = '''name => { const b = document.querySelector('#picture').getBoundingClientRect(), P = [...document.querySelectorAll('.pin')].filter(e => getComputedStyle(e).visibility !== 'hidden').map(e => [e.textContent.trim(), e.getBoundingClientRect()]), out = [];
  P.forEach(([n, r], i) => P.slice(i + 1).forEach(([m, q]) => { if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1) out.push(n + ' lies on ' + m); }));
  const im = [...document.querySelectorAll('#view img')].pop(); return [im && im.src === STILLS.shots[name], out, P.length]; }'''
async def stills(c):
    # Without 3D the picture is a photograph. It has to show what the crew has done, and no name may lie on another
    for w, h in ((1440, 900), (1280, 720), (1180, 820)):
        await c.pg.set_viewport_size({'width': w, 'height': h}); wrong = []; bad = []
        for bench, state, name in STATES:
            await c.js(f"(() => {{ const S = GAME.S; S.started = S.told.gate = S.told.door = S.told.hall = true; S.frozen = true; S.last = Date.now(); {state}; GAME.tell(); GAME.go('{bench}', {{cut: true, force: true}}); }})()")
            right, touch, n = await c.pg.evaluate(LOOK, name)
            if not right or n < 5: wrong.append((name, right, n))
            bad += [(name, x) for x in touch]
        check(not wrong, f'at {w} by {h} the still shows whatever the crew has done, in {len(STATES)} states {wrong or ""}'); check(not bad, f'at {w} by {h} no tag in a still lies on another {bad or ""}')
    # every paper lies whole on its sheet, on a small laptop too
    cut = []
    for w, h in ((1440, 900), (1536, 730), (1366, 768), (1280, 720)):
        await c.pg.set_viewport_size({'width': w, 'height': h})
        for scene in ('tubes', 'filters', 'plate', 'slits'):
            await c.js("void (() => { const S = GAME.S; S.started = S.told.gate = S.told.door = S.told.hall = true; S.last = Date.now(); GAME.go('%s', {cut: true, force: true}); })()" % scene); await c.pg.wait_for_function('!GAME.moving')
            for t in await c.js("[...document.querySelectorAll('.tab')].map(e => e.dataset.key.slice(4))") or ['note']:
                await c.js(f"GAME.tabTo('{t}')"); n = await c.js("(() => { const e = document.querySelector('.note'); return e.scrollHeight - e.clientHeight; })()")
                if n > 0: cut.append((w, h, scene, t, n))
    check(not cut, f'every paper at the benches lies whole on its sheet, at four sizes of a laptop {cut or ""}')
    await c.pg.set_viewport_size({'width': 1180, 'height': 820})
    # and the electrons arrive on the glass in the still, between the point where the name of the screen hangs and the foot of the glass
    await c.js("(() => { const S = GAME.S; S.bare = true; Object.assign(S.slits, {lamp: 0, a: true, b: true, gun: 2}); GAME.screen.wipe(); GAME.tell(); GAME.go('slits', {cut: true, force: true}); })()"); await c.pg.wait_for_timeout(2500)
    n, r, top, foot = await c.js('''(() => { const m = document.querySelector('#view .marks'), r = m && m.getBoundingClientRect(), i = [...document.querySelectorAll('#view img')].pop().getBoundingClientRect(), q = STILLS.pins['slits.ab.dark'], k = Math.max(i.width / q.w, i.height / q.h),
      at = (x, y) => [i.left + (i.width - q.w * k) / 2 + x * k, i.top + (i.height - q.h * k) / 2 + y * k], p = q.at.screen; return [GAME.screen.count, r && [r.left, r.top, r.right, r.bottom], at(p[0], p[1]), at(p[2], p[3])]; })()''')
    check(n > 500 and r and r[0] < top[0] < r[2] and abs(r[1] - top[1]) < .12 * (r[3] - r[1]) and r[1] < (top[1] + foot[1]) / 2 < r[3], f'the electrons arrive on the glass in the still too ({n} of them, screen {r and [round(v) for v in r]}, its name hangs at {[round(v) for v in top]})')

PARTS = {'crew': crew, 'hints': hints, 'clock': clock, 'press': press, 'away': away, 'tabs': tabs, 'keys': keys, 'stills': stills}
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
