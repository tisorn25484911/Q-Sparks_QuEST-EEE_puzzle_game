# The live 3D picture in Chrome: every place, everything that can be taken with the mouse, and every passage between the rooms.
# Run: python3 tests/art3d.py              everything, or a part by itself: rooms, hands, passages, sizes or smooth. They do not depend on
#                                          each other. smooth measures time, so let it run alone
# Needs Playwright, Pillow and a browser with WebGL 2. Set CHROME to use an installed browser. Pictures go to tests/out-3d/.
import asyncio, io, os, pathlib, sys
from PIL import Image
from playwright.async_api import async_playwright
HERE = pathlib.Path(__file__).resolve().parent; PAGE = HERE.parents[3] / 'html' / 'cabinet-of-light.html'; OUT = HERE / 'out-3d'; OUT.mkdir(exist_ok=True)
FAIL = []
def check(cond, msg):
    print(('ok   ' if cond else 'FAIL ') + msg, flush=True)
    if not cond: FAIL.append(msg)

IN = "S.started = S.told.gate = S.told.door = S.told.hall = true; S.frozen = true; S.last = Date.now();"
THREE = "for (const b of ['tubes', 'filters', 'plate']) Object.assign(S.drawers[b], {open: true, taken: true});"
BARE = "S.bare = true; CABINET3D.cue('bare');"
ALL = "for (const b of ENGINE.BENCHES) Object.assign(S.drawers[b], {open: true, taken: true});" + BARE
DONE = ALL + "S.done = S.cabinet.open = S.told.opened = true; S.cabinet.dials = [...ENGINE.CODE]; S.finished = {left: 100, penalty: 0, hints: 0};"
DAY = DONE + "CABINET3D.cue('day', 1);"
# the place, its scene, what has to be true first, and how many tags hang in the picture
PLACES = [('street', 'title', '', 0), ('letter', 'letter', IN, 0), ('hall', 'hall', IN, 5), ('tubes', 'tubes', IN, 6), ('filters', 'filters', IN, 5), ('plate', 'plate', IN, 8),
          ('slits', 'slits', IN + BARE, 6), ('lock', 'cabinet', IN + ALL, 9), ('open', 'opened', IN + DONE, 0), ('morning', 'morning', IN + DAY, 0), ('end', 'end', IN + DAY, 0)]
TAGS = '''() => { const f = document.querySelector('#frame').getBoundingClientRect(), P = [...document.querySelectorAll('.pin')].filter(e => getComputedStyle(e).visibility !== 'hidden').map(e => [e.textContent, e.getBoundingClientRect()]), out = [];
  P.forEach(([n, r], i) => { if (r.left < f.left - 1 || r.right > f.right + 1 || r.top < f.top - 1 || r.bottom > f.bottom + 1) out.push(n + ' is outside');
    P.slice(i + 1).forEach(([m, q]) => { if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1) out.push(n + ' lies on ' + m); }); });
  return {n: P.length, out, wide: document.documentElement.scrollWidth - innerWidth}; }'''

class Page:
    """One page with the live picture."""
    def __init__(self, pg):
        self.pg = pg; self.logs = []
        pg.on('console', lambda m: self.logs.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        pg.on('pageerror', lambda e: self.logs.append(f'pageerror: {e}'))
    async def open(self, q=''):
        await self.pg.goto(PAGE.as_uri() + q); await self.pg.wait_for_function('typeof GAME !== "undefined" && GAME.ready === true', timeout=60000)
    async def js(self, code): return await self.pg.evaluate(code)
    async def wait(self, ms): await self.pg.wait_for_timeout(ms)
    async def at(self, scene, first='', wait=900):
        await self.js(f"(() => {{ GAME.halt(); const S = GAME.S; {first} GAME.tell(); CABINET3D.cue('board'); GAME.go('{scene}', {{cut: true, force: true}}); CABINET3D.redraw(); }})()"); await self.wait(wait)
    async def picture(self, name=None):
        clip = await self.js("(() => { const r = document.querySelector('#frame').getBoundingClientRect(); return {x: r.x, y: r.y, width: r.width, height: r.height}; })()")
        im = Image.open(io.BytesIO(await self.pg.screenshot(clip=clip))).convert('RGB')
        if name: im.save(OUT / f'{name}.jpg', quality=88)
        return im
    async def grip(self, name, k=.5):   # a point on a thing. k = 0 is where its tag hangs and k = 1 is its foot
        return await self.js(f"(() => {{ const q = CABINET3D.spots()['{name}'], b = document.querySelector('#picture').getBoundingClientRect(); return [q.x + (q.fx - q.x) * {k} + b.left, q.y + (q.fy - q.y) * {k} + b.top]; }})()")
    async def middle(self, thing):   # the middle of a part of the 3D picture itself
        return await self.js(f"(() => {{ const P = CABINET3D.picture(), q = P.bench.{thing}.getWorldPosition(new P.pose.pos.constructor()).project(P.cam), b = document.querySelector('#picture').getBoundingClientRect(); return [(q.x + 1) / 2 * P.W + b.left, (1 - q.y) / 2 * P.H + b.top]; }})()")
    async def drag(self, a, b, n=12):
        await self.pg.mouse.move(*a); await self.pg.mouse.down()
        for i in range(1, n + 1): await self.pg.mouse.move(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); await self.wait(25)
        await self.pg.mouse.up(); await self.wait(600)
def light(im, box=None):
    g = im.convert('L')
    if box: w, h = g.size; g = g.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)))
    d = g.histogram(); n = sum(d); return sum(i * k for i, k in enumerate(d)) / n, sum(d[250:]) / n

async def rooms(p):
    await p.open()
    check(await p.js('GAME.live'), 'the picture is drawn live')
    for name, scene, first, tags in PLACES:
        await p.at(scene, first, 1500); mean, burnt = light(await p.picture(name)); t = await p.js(TAGS)
        check(18 < mean < 150 and burnt < .03, f'{name} is neither black nor burnt out (mean {mean:.0f}, {burnt:.1%} white)')
        check(t['n'] == tags and not t['out'], f'{name} has {tags} tags, and none lies on another ({t["n"]}, {t["out"]})')
    i = await p.js('CABINET3D.info()'); check(i['sharp'] >= .7, f'the picture stays sharp enough ({i["sharp"]:.2f}, {i["calls"]} draws, {i["triangles"]} triangles)')
    # the picture shows the state of the game
    await p.js("(() => { GAME.restart(); CABINET3D.cue('day', 0); })()"); await p.at('hall', IN, 1200); full = light(await p.picture())[0]
    await p.js('(() => { GAME.S.lampsOut = 3; GAME.tell(); })()'); await p.wait(2500); late = light(await p.picture('hall-late'))[0]
    check(late < full * .93, f'the hall gets darker when the caretaker puts out her lamps ({full:.0f} to {late:.0f})')
    await p.at('filters.close', "Object.assign(S.filters, {place: 'rail', x: ENGINE.PLACES.middle, turn: 0});", 1500); dark = light(await p.picture(), (.35, .3, .65, .7))[0]
    await p.at('filters.close', 'S.filters.turn = 45;', 1500); bright = light(await p.picture('window'), (.35, .3, .65, .7))[0]
    check(bright > dark * 2.5, f'the window lights up when the loose filter stands right ({dark:.0f} to {bright:.0f})')
    await p.at('plate.close', "Object.assign(S.plate, {lamp: true, filter: 'red', bright: 100});", 1600); a = await p.picture('meter-red'); await p.at('plate.close', "S.plate.filter = 'green';", 1600); b = await p.picture('meter-green')
    moved = sum(1 for x, y in zip(a.convert('L').tobytes(), b.convert('L').tobytes()) if abs(x - y) > 60) / (a.width * a.height)
    check(.001 < moved < .05, f'the needle moves for green and not for red ({moved:.2%} of the picture)')
    strips = {}
    for lamp in (3, 0):
        await p.at('slits.close', BARE + f"GAME.screen.wipe(); Object.assign(S.slits, {{a: true, b: true, gun: 2, lamp: {lamp}}});", 6500); im = (await p.picture(f'screen-lamp-{lamp}')).convert('L')
        # the brightness of 48 strips between the two wires
        w, h = im.size; row = list(im.crop((int(w * .43), int(h * .4), int(w * .57), int(h * .6))).resize((48, 1), Image.BOX).tobytes()); strips[lamp] = (max(row) - min(row)) / (max(row) + min(row) + 1)
    check(strips[0] > strips[3] * 1.8, f'the screen in the room shows bands with his lamp out and a cloud with it on ({strips[0]:.2f} against {strips[3]:.2f})')

async def hands(p):
    await p.open()
    await p.at('hall', IN, 1200); await p.pg.mouse.click(*[v for v in await p.js("(() => { const q = CABINET3D.spots().tubes, b = document.querySelector('#picture').getBoundingClientRect(); return [q.x + b.left, q.y + b.top + 46]; })()")]); await p.wait(3000)
    check(await p.js('GAME.S.scene') == 'tubes', 'a click on the bench itself walks the crew to it')
    await p.drag(await p.grip('tube:third'), await p.grip('tube:hydrogen')); check(await p.js('GAME.S.tubes.held') == 'third', 'the tube without a label can be put into the holder by hand')
    await p.picture('hand-tube'); h = await p.grip('tube:third'); await p.drag(h, [h[0] + 250, h[1] + 40]); check(await p.js('GAME.S.tubes.held') is None, 'and taken out again')
    await p.pg.mouse.click(*await p.grip('coil')); await p.wait(300); check(await p.js('GAME.S.tubes.coil'), 'a click on the coil switches it on')
    s = await p.grip('slit'); was = await p.js('GAME.S.tubes.open'); await p.drag(s, [s[0], s[1] + 80]); check(await p.js('GAME.S.tubes.open') < was, 'the screw turns the opening')
    await p.pg.mouse.click(*await p.grip('drawer')); await p.wait(300); check(await p.js('GAME.S.drawers.tubes.dial') in (1, 9), 'the dial of the drawer turns under a click')
    await p.at('filters', IN, 1300); l = await p.middle('filters.loose'); m = await p.grip('place:middle', 0)
    await p.drag(l, m); f = await p.js('GAME.S.filters'); check(f['place'] == 'rail' and abs(f['x'] - .04) < .06 and f['turn'] == 0, f'taken by its ring, the loose filter goes on the rail just where the hand lets go ({f})')
    r = await p.middle('filters.loose'); await p.drag([r[0], r[1] - 30], [r[0] + 26, r[1] - 16]); t = await p.js('GAME.S.filters.turn'); check(t != 0, f'on the rail the ring turns under the hand (now {t} degrees)'); await p.picture('hand-filter')
    f = await p.grip('loose', .8); await p.drag(f, [f[0] + 40, f[1] + 150]); check(await p.js('GAME.S.filters.place') == 'table', 'and its foot takes it back to the table')
    await p.at('plate', IN, 1300); await p.drag(await p.grip('filter:green'), await p.grip('filter:red')); check(await p.js('GAME.S.plate.filter') == 'green', 'the green glass can be set in front of the lamp by hand')
    b = await p.grip('bright'); was = await p.js('GAME.S.plate.bright'); await p.drag(b, [b[0], b[1] - 90]); check(await p.js('GAME.S.plate.bright') > was, 'the knob turns up the lamp'); await p.picture('hand-glass')
    await p.at('slits', IN + BARE, 1300)
    for name, at, code in (('shutter B', p.grip('b', .6), 'GAME.S.slits.b && GAME.S.slits.lamp === 3'), ('shutter A', p.grip('a', .85), '!GAME.S.slits.a'), ('the gun', p.grip('gun'), 'GAME.S.slits.gun === 1'), ('his lamp', p.middle('slits.shade'), 'GAME.S.slits.lamp === 0')):
        x, y = await at; await p.pg.mouse.click(x, y - (14 if name == 'his lamp' else 0)); await p.wait(250); check(await p.js(code), f'a click on the thing itself works at bench IV ({name})')
    await p.at('cabinet', IN + ALL + 'S.cabinet.dials = [4, 2, 8, 4];', 1300); d = await p.grip('dial:3'); await p.pg.mouse.click(d[0], d[1] - 12); await p.wait(300)
    check(await p.js('GAME.S.cabinet.dials.join("")') == '4285', 'the drums of the lock turn under a click'); await p.pg.mouse.click(*await p.grip('pull')); await p.wait(700)
    check(await p.js('GAME.S.done'), 'and the lever opens the cabinet')

# each passage: how to stand before it, how to start it, where it lands, the lines it speaks, and how long it may take
PASSAGES = {
    'way in': ('title', '', "GAME.ACT.begin()", 'letter', 'way', 13500), 'sheet': ('hall', IN + THREE, "GAME.ACT.visit({id: 'slits'})", 'slits', 'sheet', 7000),
    'opening': ('cabinet', IN + ALL + 'S.cabinet.dials = [...ENGINE.CODE];', "GAME.ACT.pull()", 'opened', 'open', 9000), 'morning': ('opened', IN + DONE, "GAME.ACT.morning()", 'morning', None, 3200)}
LANDED = '''() => ({scene: GAME.S.scene, moving: GAME.moving, name: CABINET3D.name(), skip: !!document.querySelector('.skip'), dark: CABINET3D.picture().dark, words: +getComputedStyle(document.querySelector('#page')).opacity, told: JSON.stringify([GAME.S.told.gate, GAME.S.told.door, GAME.S.bare, GAME.S.done])})'''
async def passages(p):
    await p.open(); ends = {}
    for name, (scene, first, start, lands, words, ms) in PASSAGES.items():
        await p.js('(() => { GAME.restart(); CABINET3D.cue("day", 0); })()'); await p.at(scene, first, 700)
        await p.js("(() => { window.lines = []; clearInterval(window.li); let last = ''; window.li = setInterval(() => { const t = document.querySelector('#line'); if (t.classList.contains('in') && t.textContent !== last) lines.push(last = t.textContent); }, 40); })()")
        await p.js(start); await p.wait(ms); end = await p.js(LANDED); ends[name] = end; heard = await p.js('lines'); want = await p.js(f'[].concat(CONTENT.passage.{words})') if words else []
        check(end['scene'] == lands and not end['moving'] and not end['skip'] and end['dark'] < .01 and end['words'] > .98, f'{name}: it lands on {lands} and the page is ready ({end})')
        check(heard == want, f'{name}: its lines come in order ({len(heard)} of {len(want)})')
    for name, (scene, first, start, lands, words, ms) in PASSAGES.items():
        if name == 'morning': continue
        for at in (120, 1500, 3600):
            await p.js('(() => { GAME.restart(); CABINET3D.cue("day", 0); })()'); await p.at(scene, first, 500); await p.js(start); await p.wait(at); await p.pg.keyboard.press('Escape'); await p.wait(700); end = await p.js(LANDED)
            check(end == ends[name] or {**end, 'dark': 0, 'words': 1} == {**ends[name], 'dark': 0, 'words': 1} and end['words'] > .98 and end['dark'] < .01, f'{name}: Skip after {at / 1000} s lands where the passage would have ended ({end})')
    # a page that is loaded again in the middle of a passage comes back to the place where it would have ended
    await p.js('GAME.restart()'); await p.at('title', '', 400); await p.js("GAME.ACT.begin()"); await p.wait(2000); await p.pg.reload(); await p.pg.wait_for_function('typeof GAME !== "undefined" && GAME.ready === true', timeout=60000); await p.wait(600)
    check(await p.js('GAME.S.scene') == 'letter' and not await p.js('GAME.moving'), 'a reload on the way in comes back to his letter')
    # with reduced motion nothing moves by itself and every scene is there at once
    await p.pg.emulate_media(reduced_motion='reduce'); await p.js('GAME.restart()'); await p.wait(300)
    for name, (scene, first, start, lands, words, ms) in PASSAGES.items():
        await p.js('(() => { GAME.restart(); CABINET3D.cue("day", 0); })()'); await p.at(scene, first, 300); await p.js(start); await p.wait(250); end = await p.js(LANDED)
        check(end['scene'] == lands and not end['moving'] and end['words'] > .98, f'{name}: with reduced motion the next page is there at once')
    await p.js('(() => { GAME.restart(); CABINET3D.cue("day", 0); })()'); await p.at('hall', IN, 300); await p.js("GAME.ACT.visit({id: 'plate'})"); await p.wait(150)
    check(await p.js('GAME.S.scene === "plate" && !GAME.moving && !CABINET3D.moving()'), 'with reduced motion the walk to a bench is a cut')

async def sizes(p):
    await p.open()
    for w, h in ((1280, 720), (1920, 1080), (1180, 820), (820, 1180), (390, 844)):
        await p.pg.set_viewport_size({'width': w, 'height': h}); await p.wait(300); bad = []
        for name, scene, first, tags in PLACES:
            await p.at(scene, first, 700); t = await p.js(TAGS)
            if t['out'] or t['wide'] > 1: bad.append((name, t['out'], t['wide']))
        check(not bad, f'at {w} by {h} no tag lies on another and nothing is wider than the window {bad or ""}')
        await p.js("(() => { GAME.restart(); CABINET3D.cue('day', 0); })()")

async def smooth(p):
    # Every picture the page draws is timed, and the frame and the view are followed through each movement
    await p.open(); await p.wait(1500)
    await p.js('''() => { window.T = []; let l = performance.now(); const f = n => { const e = CABINET3D.frame(), P = CABINET3D.picture(); T.push([n, n - l, e ? e.x : 0, e ? e.w : 0, P.cam.position.x, P.cam.position.y, P.cam.position.z]); l = n; requestAnimationFrame(f); }; requestAnimationFrame(f); }''')
    async def go(name, code, ms, cut=False):
        a = await p.js('performance.now()'); await p.js(code); await p.wait(ms); t = await p.js(f'T.filter(x => x[0] >= {a})'); gaps = sorted(x[1] for x in t); worst = gaps[-1]; mid = gaps[len(gaps) // 2]
        late = sum(1 for g in gaps if g > 50); check(worst < 120 and late <= 2 and mid < 20, f'{name}: {len(t)} pictures, one every {mid:.0f} ms, the longest wait {worst:.0f} ms')
        if cut: return
        # the frame and the camera never jump. No step may be more than a small part of the whole way
        for what, i in (('the frame', (2, 3)), ('the camera', (4, 5, 6))):
            steps = [sum(abs(b[k] - a[k]) for k in i) / max(1, (b[0] - a[0]) / 16.7) for a, b in zip(t, t[1:])]; way = sum(steps)
            if way > .5: check(max(steps) < way * .06, f'{name}: {what} glides without a jump (largest step {max(steps) / way:.1%} of the way)')
    await go('the way in', 'GAME.ACT.begin()', 13500, True); await go('letter to hall', 'GAME.ACT.enter()', 4000); await go('hall to a bench', "GAME.ACT.visit({id: 'tubes'})", 3000); await go('a closer look', 'GAME.ACT.look()', 2500); await go('back again', 'GAME.ACT.back()', 2500); await go('bench to bench', "GAME.ACT.visit({id: 'plate'})", 3500)
    await p.js(f"(() => {{ const S = GAME.S; {THREE} GAME.go('hall', {{force: true}}); }})()"); await p.wait(3000); await go('the sheet', "GAME.ACT.visit({id: 'slits'})", 6500)
    await p.js(f"(() => {{ const S = GAME.S; {ALL} S.cabinet.dials = [...ENGINE.CODE]; GAME.go('cabinet', {{force: true}}); }})()"); await p.wait(3000); await go('the opening', 'GAME.ACT.pull()', 8800); await go('the morning', 'GAME.ACT.morning()', 3000, True); await go('the ending', 'GAME.ACT.end()', 5200)

PARTS = {'rooms': rooms, 'hands': hands, 'passages': passages, 'sizes': sizes, 'smooth': smooth}
async def main(names):
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-angle=metal'] if sys.platform == 'darwin' else [])
        for n in names:
            ctx = await b.new_context(viewport={'width': 1440, 'height': 810}); p = Page(await ctx.new_page()); print(f'--- {n}'); await PARTS[n](p)
            check(not p.logs, f'no errors in the console ({p.logs[:3]})'); await ctx.close()
        await b.close()
    print(f'{len(FAIL)} failed' if FAIL else 'all passed'); sys.exit(1 if FAIL else 0)
asyncio.run(main(sys.argv[1:] or list(PARTS)))
