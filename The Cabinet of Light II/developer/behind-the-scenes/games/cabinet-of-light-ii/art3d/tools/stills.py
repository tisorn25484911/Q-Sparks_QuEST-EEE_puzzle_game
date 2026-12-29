#!/usr/bin/env python3
"""Records the still pictures that take over when a browser cannot draw the live 3D, and where the tags hang in them.

    python3 stills.py          writes assets/stills/*.jpg and assets/stills/pins.json. Run build.py before and after it.
    python3 stills.py PAGE     the same from another copy of the player page
    python3 stills.py PAGE dg.on hall ...   only these, the others stay as they are

Needs Playwright, Pillow and Google Chrome. The pictures come from the finished player page, so they always match it. Each one has the
shape of the frame it will fill, so nothing of it is cut off on a wide screen. A bench has one for everything the crew can see change
there, because a still that goes on showing the old state would be a false clue. shot() in src/game.js picks them by name.

The wheels in the stills are blank, because a picture cannot know what the crew has dialled. The page writes the marks itself. For that
pins.json holds the window of each drawer (number, in pixels of the still) and the four windows of the lock (drums, each as left, top,
right and bottom, in parts of the picture).

card.wide and card.tall are for the website and do not go into the page.
"""
import asyncio, base64, io, json, os, pathlib, sys

from PIL import Image
from playwright.async_api import async_playwright

GAME = pathlib.Path(__file__).resolve().parents[2]
PAGE = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else GAME.parents[2] / 'html' / 'cabinet-of-light-ii.html'
OUT = GAME / 'assets' / 'stills'
ONLY = sys.argv[2:]
CHROME = os.environ.get('CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
W, H = 1400, 1600
WIDE, SQUARE, BENCH, OPEN, TALL = (1400, 640), (980, 960), (1240, 860), (1400, 710), (980, 1560)
READY = "S.started = S.told.gate = S.told.door = S.told.hall = true; S.frozen = true; S.last = Date.now();"
FRESH = "Object.assign(S, {dg: E.fresh().dg, helium: E.fresh().helium, photo: E.fresh().photo, lens: E.fresh().lens});"
ALL = "for (const b of E.BENCHES) S.drawers[b].open = S.drawers[b].taken = true;"
DONE = "S.done = S.told.opened = S.cabinet.open = true; S.cabinet.dials = [...E.CODE]; S.finished = {left: 60, penalty: 0, hints: 0};"
DAY = ALL + DONE + "CABINET3D.cue('day', 1);"
# the place on the rail where the blind stands highest in this light, taken from the middle of all such places
PLACE = "{ const at = []; for (let x = E.RAIL.lo; x <= E.RAIL.hi; x += 0.02) at.push([E.blind({...S.photo, x}), x]); const top = Math.max(...at.map(a => a[0])), all = at.filter(a => a[0] > top - 1e-6); S.photo.x = all[all.length >> 1][1]; }"
FOCUS = "{ let best = 0; for (let r = 0; r <= 100; r++) if (E.blur(r) < E.blur(best)) best = r; S.helium.ring = best; }"
# two pieces of glass: one that sends the light somewhere, and one with which the window lights up
PRISM = "[[[120, 0], [150, 0], [150, 150], [120, 150]]]"
SOUND = "[[[110, 0], [125, 0], [146, 67], [160, 122], [162, 157], [150, 178], [110, 178]]]"
CARD = "{{ const P = CABINET3D.picture(), b = P.bench.lens; b.view('card', {0}); P.views['lens.card'] = b.views.card; }}"
# the old contacts of the desk lamp spit a spark now and then. The still is taken at such a moment, or nobody without 3D would ever see one
SPARK = "{ const at = t => Math.sin(t * 5.3) * Math.sin(t * 2.9 + 1); let best = 0; for (let t = 0; t < 60; t += 0.01) if (at(t) > at(best)) best = t; CABINET3D.picture().t = best; }"
# the windows of the four wheels in parts of the picture
DRUMS = '''([w, h]) => { const P = CABINET3D.picture(); return P.cab.wheels.map((_, i) => {
  const c = P.cab.opening(i).map(v => { const p = v.project(P.cam); return [(p.x + 1) / 2 * P.W / w, (1 - p.y) / 2 * P.H / h]; }), x = c.map(p => p[0]), y = c.map(p => p[1]);
  return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)].map(v => +v.toFixed(5)); }); }'''
# the name of the picture, the scene it belongs to, its shape, and what has to be true first
SHOTS = [
    ('out.street', 'title', SQUARE, ''),
    ('cabinet.locked', 'letter', SQUARE, READY),
    ('hall', 'hall', WIDE, READY),
    ('dg', 'dg', BENCH, READY + FRESH),
    ('dg.on', 'dg', BENCH, READY + FRESH + "S.dg.gun = true;"),
    ('helium', 'helium', BENCH, READY + FRESH),
    ('helium.on', 'helium', BENCH, READY + FRESH + "S.helium.coil = true;"),
    ('helium.sharp', 'helium', BENCH, READY + FRESH + "S.helium.coil = true;" + FOCUS),
    ('photo', 'photo', BENCH, READY + FRESH),
    ('photo.lamp', 'photo', BENCH, READY + FRESH + "S.photo.lamp = true;"),
    ('photo.spark', 'photo', BENCH, READY + FRESH + "S.photo.lamp = S.photo.apart = true;" + PLACE),
    ('photo.yard', 'photo', BENCH, READY + FRESH + "S.photo.curtain = true;" + PLACE),
    ('photo.candle', 'photo', BENCH, READY + FRESH + "S.photo.candle = true;"),
    ('lens', 'lens', BENCH, READY + FRESH),
    ('lens.lit', 'lens', BENCH, READY + FRESH + f"S.lens.shapes = {PRISM};"),
    ('lens.glow', 'lens', BENCH, READY + FRESH + f"S.lens.shapes = {SOUND};"),
    ('card.wide', 'lens', WIDE, READY + FRESH + CARD.format('[-1.1, 0.62, 1.95], [-0.4, 0.26, 0.05], [2.05, 0.94]')),
    ('card.tall', 'lens', TALL, READY + FRESH + CARD.format('[-1.75, 0.5, 1.35], [-0.66, 0.27, 0], [1.4, 2.15]')),
    ('cabinet.lock', 'cabinet', BENCH, READY),
    ('cabinet.open', 'opened', OPEN, READY + ALL + DONE),
    ('morning', 'morning', SQUARE, DAY),
    ('morning.named', 'morning', SQUARE, DAY + "S.named = true;"),
    ('last', 'end', WIDE, DAY + "S.named = false;"),
    ('last.named', 'end', WIDE, DAY + "S.named = true;"),
]


async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    pins, kept = json.loads((OUT / 'pins.json').read_text()) if ONLY else {}, set()
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=CHROME, args=['--use-angle=metal'])
        page = await browser.new_page(viewport={'width': W, 'height': H}, reduced_motion='reduce')   # so that the camera does not sway from one still to the next
        page.on('pageerror', lambda e: sys.exit(f'the page: {e}'))
        await page.goto(PAGE.as_uri())
        await page.wait_for_function('typeof GAME !== "undefined" && GAME.ready === true && GAME.live', timeout=180000)
        # the picture takes the whole window here, and the frame stands in its upper left corner
        await page.add_style_tag(content='#picture { position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important; }')
        for name, scene, (w, h), first in SHOTS:
            if ONLY and name not in ONLY:
                continue
            # after the cabinet has opened nobody turns a wheel any more, so there the marks stand on them
            await page.evaluate(f"CABINET3D.cue('blank', {int(scene not in ('opened', 'morning', 'end'))})")
            await page.evaluate(f"(() => {{ const S = GAME.S, E = ENGINE; {first} GAME.go('{scene}', {{cut: true, force: true}}); GAME.paintAll(); GAME.tell(); }})()")
            await page.wait_for_timeout(400)
            if name.startswith('card'):
                await page.evaluate("CABINET3D.view('lens.card', {cut: true})")
            await page.evaluate(f'CABINET3D.area({{x: 0, y: 0, w: {w}, h: {h}}}, true)')
            if name in ('lens.lit', 'lens.glow'):
                await page.evaluate('GAME.light()')
            await page.wait_for_timeout(2600)
            url, spots, full = await page.evaluate(f"(() => {{ {SPARK if name == 'photo.lamp' else ''} return [CABINET3D.shot(0.95), CABINET3D.spots(), [CABINET3D.picture().W, CABINET3D.picture().H]]; }})()")
            im = Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGB')
            k = im.width / full[0]
            im = im.crop((0, 0, round(w * k), round(h * k)))
            many = (w, h) == BENCH and scene != 'cabinet'   # there are 13 of these, so each one is a little lighter
            im.thumbnail((1120, 1120) if many else (1560, 1560) if (w, h) == TALL else (1280, 1280), Image.LANCZOS)
            im.save(OUT / f'{name}.jpg', quality=72 if many else 80, optimize=True, progressive=True)
            kept.add(f'{name}.jpg')
            if name.startswith('card'):
                continue
            pins[name] = {'w': w, 'h': h, 'at': {n: [round(v[a], 1) for a in ('x', 'y', 'fx', 'fy')] for n, v in spots.items() if v['on']}}
            if name in ('cabinet.lock', 'cabinet.locked'):
                pins[name]['drums'] = await page.evaluate(DRUMS, [w, h])
        await browser.close()
    for old in OUT.glob('*.jpg'):
        if not ONLY and old.name not in kept:
            old.unlink()
    (OUT / 'pins.json').write_text(json.dumps(pins, separators=(',', ':')) + '\n')
    print(len(kept), 'stills written,', round(sum(f.stat().st_size for f in OUT.glob('*.jpg')) / 1e6, 2), 'MB')

asyncio.run(main())
