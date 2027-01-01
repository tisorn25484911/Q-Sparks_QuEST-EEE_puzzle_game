# The live 3D picture in Chrome: every place, everything that can be taken with the mouse, and every passage between the rooms.
# Run: python3 tests/art3d.py              everything, or a part by itself: rooms, hands, tags, passages, sizes, lost, still, busy or smooth. They
#                                          do not depend on each other. busy and smooth measure time, so let them run alone
# Needs Playwright, Pillow and a browser with WebGL 2. Set CHROME to use an installed browser, and HTML to test a build in another folder.
# Pictures go to tests/out-3d/.
import asyncio, io, json, os, pathlib, sys
from PIL import Image, ImageChops
from playwright.async_api import async_playwright
HERE = pathlib.Path(__file__).resolve().parent; PAGE = pathlib.Path(os.environ.get('HTML') or HERE.parents[3] / 'html') / 'cabinet-of-light-ii.html'; OUT = HERE / 'out-3d'; OUT.mkdir(exist_ok=True)
FAIL = []
def check(cond, msg):
    print(('ok   ' if cond else 'FAIL ') + msg, flush=True)
    if not cond: FAIL.append(msg)

READY = 'typeof GAME !== "undefined" && GAME.ready === true'
IN = "S.started = S.told.gate = S.told.door = S.told.hall = true; S.frozen = true; S.last = Date.now();"
ALL = "for (const b of ENGINE.BENCHES) Object.assign(S.drawers[b], {open: true, taken: true});"
DONE = ALL + "S.done = S.cabinet.open = S.told.opened = true; S.cabinet.dials = [...ENGINE.CODE]; S.finished = {left: 100, penalty: 0, hints: 0};"
DAY = DONE + "CABINET3D.cue('day', 1);"
# the place on the rail where the blind stands highest, and a piece of glass with which the window lights up
PLACE = "{ const at = []; for (let x = ENGINE.RAIL.lo; x <= ENGINE.RAIL.hi; x += 0.02) at.push([ENGINE.blind({...S.photo, x}), x]); const top = Math.max(...at.map(a => a[0])), all = at.filter(a => a[0] > top - 1e-6); S.photo.x = all[all.length >> 1][1]; }"
SOUND = "S.lens.shapes = [[[110, 0], [125, 0], [146, 67], [160, 122], [162, 157], [150, 178], [110, 178]]];"
PRISM = "S.lens.shapes = [[[120, 0], [150, 0], [150, 150], [120, 150]]];"
# the place, its scene, what has to be true first, and how many tags hang in the picture
PLACES = [('street', 'title', '', 0), ('letter', 'letter', IN, 0), ('hall', 'hall', IN, 5), ('dg', 'dg', IN, 4), ('helium', 'helium', IN, 3), ('photo', 'photo', IN, 5),
          ('lens', 'lens', IN, 2), ('lock', 'cabinet', IN + ALL, 9), ('open', 'opened', IN + DONE, 0), ('morning', 'morning', IN + DAY, 0), ('end', 'end', IN + DAY, 0)]
TAGS = '''() => { const f = document.querySelector('#frame').getBoundingClientRect(), P = [...document.querySelectorAll('.pin')].filter(e => getComputedStyle(e).visibility !== 'hidden').map(e => [e.textContent, e.getBoundingClientRect()]), out = [];
  P.forEach(([n, r], i) => { if (r.left < f.left - 1 || r.right > f.right + 1 || r.top < f.top - 1 || r.bottom > f.bottom + 1) out.push(n + ' is outside');
    P.slice(i + 1).forEach(([m, q]) => { if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1) out.push(n + ' lies on ' + m); }); });
  const s = CABINET3D.spots().number, v = document.querySelector('#picture').getBoundingClientRect();
  if (s) for (const [n, r] of P) if (Math.min(r.right, s.fx + v.left) - Math.max(r.left, s.x + v.left) > 1 && Math.min(r.bottom, s.fy + v.top) - Math.max(r.top, s.y + v.top) > 1) out.push(n + ' hides the mark on the drawer');
  return {n: P.length, out, wide: document.documentElement.scrollWidth - innerWidth}; }'''

class Page:
    """One page with the live picture."""
    def __init__(self, pg):
        self.pg = pg; self.logs = []
        pg.on('console', lambda m: self.logs.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        pg.on('pageerror', lambda e: self.logs.append(f'pageerror: {e}'))
    async def open(self, q=''):
        await self.pg.goto(PAGE.as_uri() + q); await self.pg.wait_for_function(READY, timeout=120000)
    async def js(self, code): return await self.pg.evaluate(code)
    async def wait(self, ms): await self.pg.wait_for_timeout(ms)
    async def at(self, scene, first='', wait=900):
        await self.js(f"(() => {{ GAME.halt(); const S = GAME.S; {first} GAME.go('{scene}', {{cut: true, force: true}}); GAME.paintAll(); GAME.tell(); CABINET3D.cue('board'); CABINET3D.redraw(); }})()"); await self.wait(wait)
    async def picture(self, name=None):
        clip = await self.js("(() => { const r = document.querySelector('#frame').getBoundingClientRect(); return {x: r.x, y: r.y, width: r.width, height: r.height}; })()")
        im = Image.open(io.BytesIO(await self.pg.screenshot(clip=clip))).convert('RGB')
        if name: im.save(OUT / f'{name}.jpg', quality=88)
        return im
    async def grip(self, name, k=.5):   # a point on a thing. k = 0 is where its tag hangs and k = 1 is its foot
        return await self.js(f"(() => {{ const q = CABINET3D.spots()['{name}'], b = document.querySelector('#picture').getBoundingClientRect(); return [q.x + (q.fx - q.x) * {k} + b.left, q.y + (q.fy - q.y) * {k} + b.top]; }})()")
    async def spot(self, thing):   # where a point of the 3D picture itself lies on the page
        return await self.js(f"(() => {{ const P = CABINET3D.picture(), V = P.pose.pos.constructor, B = P.bench, q = ({thing}).project(P.cam), b = document.querySelector('#picture').getBoundingClientRect(); return [(q.x + 1) / 2 * P.W + b.left, (1 - q.y) / 2 * P.H + b.top]; }})()")
    async def click(self, at, wait=350): await self.pg.mouse.click(*at); await self.wait(wait)
    async def landed(self): await self.pg.wait_for_function('!GAME.moving && !CABINET3D.moving()', timeout=20000); await self.wait(300)
    async def drag(self, a, b, n=14):
        await self.pg.mouse.move(*a); await self.pg.mouse.down()
        for i in range(1, n + 1): await self.pg.mouse.move(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); await self.wait(25)
        await self.pg.mouse.up(); await self.wait(600)
def light(im, box=None):
    g = im.convert('L')
    if box: w, h = g.size; g = g.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)))
    d = g.histogram(); n = sum(d); return sum(i * k for i, k in enumerate(d)) / n, sum(d[250:]) / n
def moved(a, b, by=60): return sum(1 for x in ImageChops.difference(a.convert('L'), b.convert('L')).tobytes() if x > by) / (a.width * a.height)
def edges(im, box):   # how sharply the light changes from one point to the next
    w, h = im.size; g = im.convert('RGB').crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h))).resize((400, 1), Image.BOX).tobytes(); return max(abs(a - b) for a, b in zip(g, g[6:]))

async def rooms(p):
    await p.open()
    check(await p.js('GAME.live'), 'the picture is drawn live')
    for name, scene, first, tags in PLACES:
        await p.at(scene, first, 1500); mean, burnt = light(await p.picture(name)); t = await p.js(TAGS)
        check(18 < mean < 170 and burnt < .03, f'{name} is neither black nor burnt out (mean {mean:.0f}, {burnt:.1%} white)')
        check(t['n'] == tags and not t['out'], f'{name} has {tags} tags, and none lies on another ({t["n"]}, {t["out"]})')
    i = await p.js('CABINET3D.info()'); check(i['sharp'] >= .7, f'the picture stays sharp enough ({i["sharp"]:.2f}, {i["calls"]} draws, {i["triangles"]} triangles)')
    # the picture shows the state of the game
    await p.js("GAME.restart()"); await p.at('hall', IN, 1200); full = light(await p.picture())[0]
    await p.js('(() => { GAME.S.lampsOut = 3; GAME.tell(); })()'); await p.wait(2500); late = light(await p.picture('hall-late'))[0]
    check(late < full * .93, f'the hall gets darker when the caretaker puts out the lamps ({full:.0f} to {late:.0f})')
    # I: the needle follows the cup. II: a picture out of focus is a blur, in focus it is lines. III: blind and curtain. IV: the ring of light and the window
    await p.js("GAME.restart()"); await p.at('dg', IN + "Object.assign(S.dg, {gun: true, angle: 20, reach: 2.6});", 1800); a = await p.js('CABINET3D.picture().bench.dg.needle.rotation.z'); im = await p.picture()
    await p.js("GAME.S.dg.angle = 90; GAME.tell();"); await p.wait(1800); b = await p.js('CABINET3D.picture().bench.dg.needle.rotation.z'); part = moved(im, await p.picture('cup-moved'), 40)
    check(abs(a - b) > .05 and .002 < part < .2, f'the needle and the cup move, and the rest of the bench stands still (needle {a:.2f} to {b:.2f}, {part:.1%} of the picture)')
    board = {}
    for name, ring in (('soft', 20), ('sharp', 63)): await p.at('helium.close', IN + f"Object.assign(S.helium, {{coil: true, ring: {ring}}});", 1500); board[name] = edges(await p.picture(f'board-{name}'), (.1, .42, .76, .5))
    check(board['sharp'] > board['soft'] * 2, f'on the board a blur becomes lines when the projector is in focus ({board["soft"]} to {board["sharp"]})')
    await p.at('photo.close', IN + "Object.assign(S.photo, {lamp: true, apart: false}); S.photo.apart = true;" + PLACE + "S.photo.apart = false;", 1600); shut = light(await p.picture('blind-shut'), (.35, .3, .65, .7))[0]
    await p.at('photo.close', "S.photo.apart = true;", 2200); up = light(await p.picture('blind-up'), (.35, .3, .65, .7))[0]
    check(up > shut * 1.4, f'the blind lifts when the right light falls on the bulb ({shut:.0f} to {up:.0f})')
    await p.at('photo', IN + "Object.assign(S.photo, {lamp: false, apart: false, curtain: false});", 2000); night = light(await p.picture(), (.3, .05, .7, .4))[0]
    await p.at('photo', "S.photo.curtain = true;", 2500); yard = light(await p.picture('yard'), (.3, .05, .7, .4))[0]
    check(yard > night * 1.5, f'behind the curtain stands the light of the yard ({night:.0f} to {yard:.0f})')
    glow = {}
    for name, glass in (('miss', PRISM), ('pass', SOUND)):
        await p.at('lens', IN + glass + "S.lens.lit = false;", 900); await p.js('GAME.light()'); await p.wait(400); early = await p.js('CABINET3D.picture().bench.lens.g2'); await p.wait(2400); x, y = await p.js("(() => { const f = document.querySelector('#frame').getBoundingClientRect(); return [f.left, f.top]; })()"); q = await p.spot("B.lens.bright.getWorldPosition(new V())")
        im = await p.picture(f'light-{name}'); glow[name] = light(im.crop((int(q[0] - x - 18), int(q[1] - y - 22), int(q[0] - x + 18), int(q[1] - y + 22))))[0]
        if name == 'pass': check(early < .05, f'the window waits until the light has arrived ({early:.2f} after 0.4 s)')
    check(glow['pass'] > glow['miss'] * 2.5, f'the window lights up for a good glass and stays dark for another ({glow["miss"]:.0f} to {glow["pass"]:.0f})')
    await p.js("GAME.restart()"); await p.at('hall', IN, 700); await p.js("CABINET3D.view('board', {cut: true})"); await p.wait(700); a = await p.picture()
    await p.js("(() => { const S = GAME.S; for (const b of ENGINE.BENCHES) S.drawers[b].open = true; GAME.tell(); CABINET3D.cue('board'); })()"); await p.wait(1200); part = moved(a, await p.picture('slate'), 40)
    check(part > .002, f'the slate beside the cabinet collects what the crew has found ({part:.2%} of the picture)')

async def hands(p):
    await p.open()
    await p.at('hall', IN, 1200); await p.click(await p.spot("new V(-3.15, .7, 1.2)"), 400); await p.landed()
    check(await p.js('GAME.S.scene') == 'dg', 'a click on the bench itself walks the crew to it')
    # bench I
    await p.click(await p.spot("B.dg.lever.getWorldPosition(new V())")); check(await p.js('GAME.S.dg.gun'), 'a click on the switch turns the gun on'); was = await p.js('({...GAME.S.dg})')
    a = await p.spot("B.dg.cup.getWorldPosition(new V()).add(new V(0, .1, 0))"); await p.drag(a, [a[0] - 170, a[1] + 10]); now = await p.js('({...GAME.S.dg})')
    check(abs(now['angle'] - was['angle']) > 10 and 0 <= now['angle'] <= 180, f'the cup follows the hand round the crystal ({was["angle"]:.0f} to {now["angle"]:.0f} degrees)'); await p.picture('hand-cup')
    await p.js("GAME.S.dg.held = true; GAME.tell()"); r = await p.js('GAME.S.dg.reach'); a = await p.spot("B.dg.cup.getWorldPosition(new V()).add(new V(0, .1, 0))"); await p.drag(a, [a[0] + 90, a[1] + 60])
    check(await p.js('GAME.S.dg.reach') == r, 'with the clamp shut it stays at the same distance'); await p.js("GAME.S.dg.held = false; GAME.tell()")
    b = await p.grip('beam'); was = await p.js('GAME.S.dg.beam'); await p.drag(b, [b[0], b[1] - 70]); check(await p.js('GAME.S.dg.beam') > was, 'the knob on the box turns the beam up')
    await p.click(await p.grip('drawer')); check(await p.js('GAME.S.drawers.dg.dial') in (1, 9), 'the dial of the drawer turns under a click')
    # bench II
    await p.at('helium', IN, 1300); await p.click(await p.spot("B.helium.parts.find(q => q.id === 'coil').meshes[0].getWorldPosition(new V())")); check(await p.js('GAME.S.helium.coil'), 'a click on the coil itself switches it on')
    r = await p.grip('ring'); was = await p.js('GAME.S.helium.ring'); await p.drag(r, [r[0], r[1] - 80]); check(await p.js('GAME.S.helium.ring') != was, 'the ring of the projector turns under the hand'); await p.picture('hand-ring')
    # bench III
    await p.at('photo', IN, 1300)
    for id, key in (('lamp', 'lamp'), ('candle', 'candle'), ('contacts', 'apart')): await p.click(await p.grip(id, .6)); check(await p.js(f'GAME.S.photo.{key}'), f'a click on the thing itself works at bench III ({id})')
    a = await p.spot("B.photo.bulb.getWorldPosition(new V()).add(new V(0, .1, 0))"); b = await p.spot("B.photo.at(.45, .1, .0)"); was = await p.js('GAME.S.photo.x'); await p.drag(a, b); now = await p.js('GAME.S.photo.x')
    check(now > was + .5, f'the bulb follows the hand along its rail ({was:.1f} to {now:.1f})'); await p.picture('hand-bulb'); await p.click(await p.grip('curtain', .4)); check(await p.js('GAME.S.photo.curtain'), 'and the curtain opens under a click')
    # bench IV
    await p.at('lens', IN + PRISM, 1300); await p.click(await p.spot("B.lens.lever.getWorldPosition(new V())"), 2000); check(await p.js('GAME.S.lens.lit && GAME.S.lens.tests.length === 1'), 'the lever lights the lantern, and that is one test')
    await p.click(await p.grip('frame'), 1800); check(await p.js("GAME.S.scene === 'lens.close'"), 'a click on the paper opens the drawing frame')
    # the lock
    await p.at('cabinet', IN + ALL + 'S.cabinet.dials = ENGINE.CODE.map((v, i) => i === 3 ? (v + 25) % 26 : v);', 1300)
    rows = await p.js("[0, 1].map(k => [...document.querySelectorAll('.pin.arrow')].filter((e, i) => i % 2 === k).map(e => e.getBoundingClientRect().top)).map(r => Math.max(...r) - Math.min(...r))")
    check(max(rows) < 1.5, f'the arrows over and under the dials stand in two straight rows, whatever the drums show ({rows[0]:.1f} and {rows[1]:.1f} pixels apart)')
    free = await p.js("(() => { const P = CABINET3D.picture(), V = P.pose.pos.constructor, b = document.querySelector('#picture').getBoundingClientRect(), y = [.0825, .1065].map(h => (1 - P.cab.case.localToWorld(new V(-.045, h, .0765)).project(P.cam).y) / 2 * P.H + b.top); return [...document.querySelectorAll('.pin.arrow')].filter((e, i) => i % 2).map(e => e.getBoundingClientRect().top - y[0]); })()")
    check(min(free) > -1, f'the lower arrows leave the engraved line free ({min(free):.1f} pixels under it)')
    d = await p.grip('dial:3'); await p.click([d[0], d[1] - 14]); check(await p.js('GAME.S.cabinet.dials.join() === ENGINE.CODE.join()'), 'the drums of the lock turn under a click')
    await p.click(await p.grip('pull'), 700); check(await p.js('GAME.S.done'), 'and the lever opens the cabinet')
    # whoever clicks on the big thing means it, not only the small switch on it. And what is hidden behind a thing never answers
    for name, scene, at, code in (('the box of the gun', 'dg', "B.dg.at(-1.1, .05, .13)", 'GAME.S.dg.gun'), ('the case of the meter', 'dg', "B.dg.parts.find(q => q.id === 'meter').meshes[0].getWorldPosition(new V())", "GAME.S.scene === 'dg.close'"),
                                  ('the board', 'helium', "B.helium.parts.find(q => q.id === 'board').meshes[0].getWorldPosition(new V())", "GAME.S.scene === 'helium.close'"), ('the blind', 'photo', "B.photo.parts.find(q => q.id === 'box').meshes[0].getWorldPosition(new V())", "GAME.S.scene === 'photo.close'")):
        await p.js('GAME.restart()'); await p.at(scene, IN, 1300); await p.click(await p.spot(at), 500); check(await p.js(code), f'a click on {name} is enough')

# the tags a crew clicks one after the other at each bench
CLICKS = {'dg': ('gun', 'clamp', 'slate', 'gun', 'clamp', 'gun'), 'helium': ('coil', 'formula', 'coil', 'coil'), 'photo': ('lamp', 'contacts', 'curtain', 'candle', 'lamp', 'contacts', 'curtain'), 'lens': ('lantern',)}
HANG = "Object.fromEntries([...document.querySelectorAll('.pin')].filter(e => getComputedStyle(e).visibility !== 'hidden').map(e => { const r = e.getBoundingClientRect(); return [e.dataset.key, [r.left, r.top]]; }))"
async def tags(p):
    # whatever the crew does, no tag comes to lie on another or in front of the mark on the drawer, and after a reload each one hangs where it was
    async def one(w, h):
        ctx = await p.pg.context.browser.new_context(viewport={'width': w, 'height': h}); q = Page(await ctx.new_page()); await q.open(); bad = []; away = []
        for bench, clicks in CLICKS.items():
            await q.at(bench, IN, 1100)
            for c in clicks:
                await q.js(f'document.querySelector(\'#pins [data-at="{c}"]\').click()'); await q.wait(1100); bad += [(bench, c, x) for x in (await q.js(TAGS))['out']]
            was = await q.js(HANG); await q.js('GAME.save()'); await q.pg.reload(); await q.pg.wait_for_function(READY, timeout=120000); await q.wait(2600); now = await q.js(HANG)
            away += [(bench, k) for k in set(was) | set(now) if k not in was or k not in now or max(abs(a - b) for a, b in zip(was[k], now[k])) > 3.5]   # the picture itself sways by a pixel or two
        check(not bad, f'at {w} by {h} no tag gets in the way of another or of the mark, whatever is clicked {bad or ""}'); check(not away, f'at {w} by {h} every tag hangs where it was after a reload {away or ""}'); p.logs += q.logs; await ctx.close()
    await asyncio.gather(*[one(*x) for x in ((1440, 900), (1280, 720), (1180, 820), (1920, 1080))])

# each passage: how to stand before it, how to start it, where it lands, the lines it speaks, and how long it may take
PASSAGES = {
    'way in': ('title', '', "GAME.ACT.begin()", 'letter', 'way', 14000),
    'opening': ('cabinet', IN + ALL + 'S.cabinet.dials = [...ENGINE.CODE];', "GAME.ACT.pull()", 'opened', 'open', 11000), 'morning': ('opened', IN + DONE, "GAME.ACT.morning()", 'morning', None, 3400)}
LANDED = '''() => ({scene: GAME.S.scene, moving: GAME.moving, name: CABINET3D.name(), skip: !!document.querySelector('.skip'), dark: CABINET3D.picture().dark, words: +getComputedStyle(document.querySelector('#page')).opacity, told: JSON.stringify([GAME.S.told.gate, GAME.S.told.door, GAME.S.done])})'''
async def passages(p):
    await p.open(); ends = {}
    for name, (scene, first, start, lands, words, ms) in PASSAGES.items():
        await p.js('GAME.restart()'); await p.at(scene, first, 700)
        await p.js("(() => { window.lines = []; clearInterval(window.li); let last = ''; window.li = setInterval(() => { const t = document.querySelector('#line'); if (t.classList.contains('in') && t.textContent !== last) lines.push(last = t.textContent); }, 40); })()")
        await p.js(start); await p.wait(ms); end = await p.js(LANDED); ends[name] = end; heard = await p.js('lines'); want = await p.js(f'[].concat(CONTENT.passage.{words})') if words else []
        check(end['scene'] == lands and not end['moving'] and not end['skip'] and end['dark'] < .01 and end['words'] > .98, f'{name}: it lands on {lands} and the page is ready ({end})')
        check(heard == want, f'{name}: its lines come in order ({len(heard)} of {len(want)})')
    for name, (scene, first, start, lands, words, ms) in PASSAGES.items():
        if name == 'morning': continue
        for at in (120, 1500, 3600):
            await p.js('GAME.restart()'); await p.at(scene, first, 500); await p.js(start); await p.wait(at); await p.pg.keyboard.press('Escape'); await p.wait(800); end = await p.js(LANDED)
            check({**end, 'dark': 0, 'words': 1} == {**ends[name], 'dark': 0, 'words': 1} and end['words'] > .98 and end['dark'] < .01, f'{name}: Skip after {at / 1000} s lands where the passage would have ended ({end})')
    # The strip in the label is changed. The lantern goes down for it, and her name stands on the cloth when it comes up again
    WATCH = "(() => { window.light = []; const M = CABINET3D.picture().after, q = () => { light.push([M.k, document.querySelector('#label').textContent.includes(CONTENT.morning.is)]); if (light.length < 200) requestAnimationFrame(q); }; q(); GAME.ACT.name(); })()"
    await p.js('GAME.restart()'); await p.at('morning', DAY, 900); await p.js(WATCH); await p.wait(3600); light = await p.js('light'); down = min(k for k, _ in light); at = next((k for k, new in light if new), 1)
    check(down < .03 and at < .12 and max(k for k, _ in light) <= 1 and light[-1][0] > .97, f'the lantern goes down, her name comes while it is dark ({at:.2f}), and it comes up again ({light[-1][0]:.2f})')
    await p.js('GAME.restart()'); await p.at('morning', DAY, 900); await p.js('GAME.ACT.name()'); await p.wait(250); await p.js('GAME.restart()'); await p.wait(1200)
    check(await p.js("GAME.S.scene === 'title' && !GAME.S.named && CABINET3D.picture().after.to === 1"), 'a reset in the middle of it leaves nothing behind')
    # a page that is loaded again in the middle of a passage comes back to the place where it would have ended
    await p.js('GAME.restart()'); await p.at('title', '', 400); await p.js("GAME.ACT.begin()"); await p.wait(2000); await p.pg.reload(); await p.pg.wait_for_function(READY, timeout=120000); await p.wait(600)
    check(await p.js('GAME.S.scene') == 'letter' and not await p.js('GAME.moving'), 'a reload on the way in comes back to her letter')
    # with reduced motion nothing moves by itself and every scene is there at once
    await p.pg.emulate_media(reduced_motion='reduce'); await p.js('GAME.restart()'); await p.wait(300)
    for name, (scene, first, start, lands, words, ms) in PASSAGES.items():
        await p.js('GAME.restart()'); await p.at(scene, first, 300); await p.js(start); await p.wait(300); end = await p.js(LANDED)
        check(end['scene'] == lands and not end['moving'] and end['words'] > .98, f'{name}: with reduced motion the next page is there at once')
    await p.js('GAME.restart()'); await p.at('hall', IN, 300); await p.js("GAME.ACT.visit({id: 'photo'})"); await p.wait(150)
    check(await p.js('GAME.S.scene === "photo" && !GAME.moving && !CABINET3D.moving()'), 'with reduced motion the walk to a bench is a cut')
    await p.js("(() => { const S = GAME.S; S.photo.curtain = true; S.drawers.photo.open = true; GAME.tell(); })()"); await p.wait(250)
    check(await p.js("(() => { const b = CABINET3D.picture().bench.photo; return b.open > .97 && b.pullOut > .97; })()"), 'and curtain and drawer stand open at once')

async def sizes(p):
    await p.open()
    for w, h in ((1280, 720), (1920, 1080), (1180, 820), (820, 1180), (390, 844)):
        await p.pg.set_viewport_size({'width': w, 'height': h}); await p.wait(300); bad = []
        for name, scene, first, tags in PLACES:
            await p.at(scene, first, 700); t = await p.js(TAGS)
            if t['out'] or t['wide'] > 1: bad.append((name, t['out'], t['wide']))
        check(not bad, f'at {w} by {h} no tag lies on another and nothing is wider than the window {bad or ""}')
        await p.js("GAME.restart()")

async def busy(p):
    # A computer that cannot keep up gets a picture with fewer pixels. It has to stay whole, also after the camera has moved on
    def apart(a, b):   # how much two pictures differ, for each of nine parts
        a, b = (i.convert('L').resize((90, 60)) for i in (a, b)); return [max(abs(light(a, (x / 3, y / 3, x / 3 + .33, y / 3 + .33))[0] - light(b, (x / 3, y / 3, x / 3 + .33, y / 3 + .33))[0]) for x in range(3)) for y in range(3)]
    await p.open(); await p.at('hall', IN); best = await p.js('CABINET3D.info().sharp')
    await p.js("window.LOAD = setInterval(() => { const t = performance.now(); while (performance.now() - t < 75); }, 80)"); await p.wait(16000); low = await p.js('CABINET3D.info().sharp'); await p.js('clearInterval(LOAD)')
    check(low < best, f'a computer that is too busy gets fewer pixels ({best} and then {low:.2f} for each point)')
    await p.at('photo', IN, 1500); a = await p.picture('busy'); await p.js(f"(() => {{ const P = CABINET3D.picture(); P.sharp = {best}; P.size(P.W, P.H); }})()"); await p.wait(700); d = apart(a, await p.picture('busy-after'))
    check(max(d) < 6, f'and the whole picture is still there, also at another bench ({", ".join(f"{x:.1f}" for x in d)})')
    # nobody draws while the clock is held, so an empty canvas after a change of size would stay to be seen
    await p.js('CABINET3D.hold(true)'); await p.pg.set_viewport_size({'width': 1300, 'height': 760}); await p.wait(400); a = await p.picture(); await p.js('CABINET3D.step(0)'); await p.wait(200); d = apart(a, await p.picture()); await p.js('CABINET3D.hold(false)')
    check(max(d) < 2, f'a window of another size never shows an empty picture ({", ".join(f"{x:.1f}" for x in d)})')
    # one bad moment must not make every later move of the evening stumble
    await p.js("GAME.restart()"); await p.at('hall', IN, 2500); await p.js("window.LOAD = setInterval(() => { const t = performance.now(); while (performance.now() - t < 26); }, 30)")
    for id in ('dg', 'photo', 'helium'): await p.js(f"GAME.ACT.visit({{id: '{id}'}})"); await p.wait(2600)
    seen = await p.js('CABINET3D.info()'); await p.js('clearInterval(LOAD)'); await p.wait(2500); i = await p.js('CABINET3D.info()')
    check(seen.get('again', 3) < 3 and i['quick'], f'after a bad moment the next move goes at sixty pictures a second again (chances left {seen.get("again", 3)}, sharpness {i["sharp"]:.2f})')

SEEN = '''() => { const im = [...document.querySelectorAll('#view img')].pop(), n = im && Object.keys(STILLS.shots).find(k => STILLS.shots[k] === im.src);
  return {still: n || null, canvas: !!document.querySelector('#view canvas:not(.wheel)'), scene: GAME.S.scene, moving: GAME.moving, live: GAME.live, words: +getComputedStyle(document.querySelector('#page')).opacity,
    tags: [...document.querySelectorAll('.pin')].filter(e => getComputedStyle(e).visibility !== 'hidden').length}; }'''
async def lost(p):
    # A graphics card can give up in the middle of a game, or while the page is still loading. A still of what the crew has done takes over at once, and the evening goes on
    GONE = "document.querySelector('#view canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()"
    def right(i, scene, still, tags): return not i['canvas'] and not i['live'] and not i['moving'] and i['words'] > .95 and (i['scene'], i['still'], i['tags']) == (scene, still, tags)
    async def one(name, first, start, after, scene, still, tags, then=None, init=None):
        ctx = await p.pg.context.browser.new_context(viewport={'width': 1440, 'height': 900}); q = Page(await ctx.new_page())
        if init: await q.pg.add_init_script(init)
        await q.open()
        if not init:
            if first: await q.at(first[0], first[1], 1100)
            if start: await q.js(start); await q.wait(after)
            await q.js(GONE)
        await q.wait(1500); i = await q.js(SEEN); check(right(i, scene, still, tags), f'the graphics card gives up {name}, and a still takes over ({i})')
        if then:
            await q.js(f'document.querySelector(\'#page [data-act="set"][data-id="{then[0]}"][data-v="{then[1]}"]\').click()'); await q.wait(900); i = await q.js(SEEN); check(i['still'] == then[2], f'the crew goes on with the switches on the page, and the still goes with it ({i["still"]})')
        p.logs += [x for x in q.logs if not any(k in x for k in ('CONTEXT_LOST', 'Context Lost', 'gave up', 'KHR_parallel_shader_compile', *(['3D art skipped'] if init else [])))]; await ctx.close()   # what the browser says about it is no fault of the page, and a page that was still loading says that it goes on without 3D
    EARLY = "const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, o) { const g = get.call(this, k, o); if (k === 'webgl2' && g && o && !window.LOSE) window.LOSE = setTimeout(() => g.getExtension('WEBGL_lose_context').loseContext(), 150); return g; };"
    await asyncio.gather(
        one('at a bench', ('helium', IN + "S.helium.coil = true;"), None, 0, 'helium', 'helium.on', 0, ('coil', 'false', 'helium')),
        one('while the light runs', ('lens', IN + PRISM), 'GAME.light()', 400, 'lens', 'lens.lit', 0),
        one('while the camera moves', ('hall', IN), "GAME.ACT.visit({id: 'photo'})", 500, 'photo', 'photo', 0, ('lamp', 'true', 'photo.lamp')),
        one('on the way in', None, "GAME.ACT.begin()", 3000, 'letter', 'cabinet.locked', 0),
        one('while the page is loading', None, None, 0, 'title', 'out.street', 0, init=EARLY))

async def still(p):
    # Without 3D: every scene has its still, every still knows where its things are, and the benches are worked with the switches on the page
    await p.open('?no3d'); check(not await p.js('GAME.live'), 'with ?no3d the stills stand in'); q = await p.js('({pins: STILLS.pins, shots: Object.keys(STILLS.shots)})')
    check(set(q['pins']) == set(q['shots']) and len(q['shots']) == 22, f'22 stills, each with its places ({len(q["shots"])})')
    for name, scene, first, tags in PLACES:
        await p.js(f"(() => {{ GAME.halt(); const S = GAME.S; {first.replace(chr(67) + 'ABINET3D.cue(' + chr(39) + 'day' + chr(39) + ', 1);', '')} GAME.go('{scene}', {{cut: true, force: true}}); }})()"); await p.wait(900); i = await p.js(SEEN)
        want = tags if name == 'hall' else 0   # benches and lock are worked with the switches on the page then
        check(i['still'] is not None and i['tags'] == want, f'{name}: {i["still"]} with {want} tags ({i["tags"]})'); await p.pg.screenshot(path=str(OUT / f'still-{name}.png'))
    for n, v in q['pins'].items():
        if n in ('cabinet.lock', 'cabinet.locked'): check(len(v['drums']) == 4 and all(0 < a < c < 1 and 0 < b < d < 1 for a, b, c, d in v['drums']), f'{n}: four windows for the marks')
        elif n.split('.')[0] in ('dg', 'helium', 'photo', 'lens'): x, y, fx, fy = v['at']['number']; check(0 < x < fx < v['w'] and 0 < y < fy < v['h'], f'{n}: the window of its drawer')

async def smooth(p):
    # Every picture the page draws is timed, and the frame and the view are followed through each movement
    await p.open(); await p.wait(1500)
    await p.js('''() => { window.T = []; window.D = []; const Q = CABINET3D.picture(), draw = Q.frame.bind(Q); Q.frame = d => { const on = !!(Q.from || Q.slide || Q.busy > 0); draw(d); D.push([performance.now(), on]); };
      let l = performance.now(); const f = n => { const e = CABINET3D.frame(), P = CABINET3D.picture(); T.push([n, n - l, e ? e.x : 0, e ? e.w : 0, P.cam.position.x, P.cam.position.y, P.cam.position.z]); l = n; requestAnimationFrame(f); }; requestAnimationFrame(f); }''')
    async def go(name, code, ms, cut=False):
        a = await p.js('performance.now()'); await p.js(code); await p.wait(ms); t = await p.js(f'T.filter(x => x[0] >= {a})'); gaps = sorted(x[1] for x in t); worst = gaps[-1]; mid = gaps[len(gaps) // 2]
        late = sum(1 for g in gaps if g > 50); check(worst < 120 and late <= 2 and mid < 20, f'{name}: {len(t)} ticks, one every {mid:.0f} ms, the longest wait {worst:.0f} ms')
        # the browser ticks on also when the game leaves pictures out, so those that were really drawn are counted as well
        d = await p.js(f'D.filter(x => x[0] >= {a})'); drawn = sorted(b[0] - c[0] for c, b in zip(d, d[1:]) if c[1] and b[1]); half = sum(1 for g in drawn if g > 26)
        check(drawn[len(drawn) // 2] < 20 and half <= len(drawn) * .12, f'{name}: {len(drawn)} pictures drawn while something moves, one every {drawn[len(drawn) // 2]:.0f} ms, {half} of them late')
        if cut: return
        # the frame and the camera never jump. No step may be more than a small part of the whole way
        for what, i in (('the frame', (2, 3)), ('the camera', (4, 5, 6))):
            steps = [sum(abs(b[k] - a[k]) for k in i) / max(1, (b[0] - a[0]) / 16.7) for a, b in zip(t, t[1:])]; way = sum(steps)
            if way > .5: check(max(steps) < way * .06, f'{name}: {what} glides without a jump (largest step {max(steps) / way:.1%} of the way)')
    await go('the way in', 'GAME.ACT.begin()', 14000, True); await go('letter to hall', 'GAME.ACT.enter()', 4000); await go('hall to a bench', "GAME.ACT.visit({id: 'dg'})", 3000); await go('a closer look', 'GAME.ACT.look()', 2500); await go('back again', 'GAME.ACT.back()', 2500); await go('bench to bench', "GAME.ACT.visit({id: 'photo'})", 3500)
    await go('the curtain', "GAME.SET.curtain('true')", 2500, True); await go('to the lens', "GAME.ACT.visit({id: 'lens'})", 3500); await p.js(f"(() => {{ const S = GAME.S; {SOUND} GAME.tell(); }})()"); await p.wait(900); await go('the light', 'GAME.light()', 2500, True)
    await p.js(f"(() => {{ const S = GAME.S; {ALL} S.cabinet.dials = [...ENGINE.CODE]; GAME.go('cabinet', {{force: true}}); }})()"); await p.wait(3000); await go('the opening', 'GAME.ACT.pull()', 9500); await go('the morning', 'GAME.ACT.morning()', 3200, True); await go('the ending', 'GAME.ACT.end()', 5200)

PARTS = {'rooms': rooms, 'hands': hands, 'tags': tags, 'passages': passages, 'sizes': sizes, 'lost': lost, 'still': still, 'busy': busy, 'smooth': smooth}
async def main(names):
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-angle=metal'] if sys.platform == 'darwin' else [])
        for n in names:
            ctx = await b.new_context(viewport={'width': 1440, 'height': 810}); p = Page(await ctx.new_page()); print(f'--- {n}'); await PARTS[n](p)
            check(not p.logs, f'no errors in the console ({p.logs[:3]})'); await ctx.close()
        await b.close()
    print(f'{len(FAIL)} failed' if FAIL else 'all passed'); sys.exit(1 if FAIL else 0)
asyncio.run(main(sys.argv[1:] or list(PARTS)))
