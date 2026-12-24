#!/usr/bin/env python3
"""Records the still pictures that take over when a browser cannot draw the live 3D, and where the tags hang in them.

    python3 stills.py          writes assets/stills/*.jpg and assets/stills/pins.json. Run build.py before and after it.

Needs Playwright, Pillow and Google Chrome. The pictures come from the finished player page, so they always match it. Each one has the
shape of the frame it will fill, so nothing of it is cut off on a wide screen. A bench has one for everything the crew can see change
there, because a still that goes on showing the old state would be a false clue. shot() in src/game.js picks them by name.
"""
import asyncio, base64, io, json, os, pathlib, sys

from PIL import Image
from playwright.async_api import async_playwright

GAME = pathlib.Path(__file__).resolve().parents[2]
PAGE = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else GAME.parents[2] / 'html' / 'cabinet-of-light.html'
OUT = GAME / 'assets' / 'stills'
CHROME = os.environ.get('CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
W, H = 1400, 1000
WIDE, SQUARE, BENCH, OPEN = (1400, 640), (980, 960), (1240, 860), (1400, 710)
READY = "S.started = S.told.gate = S.told.door = S.told.hall = true; S.frozen = true; S.last = Date.now();"
BARE = "S.bare = true; CABINET3D.cue('bare');"
ALL = "for (const b of ENGINE.BENCHES) S.drawers[b].open = S.drawers[b].taken = true;"
DONE = "S.done = S.answered = S.told.opened = S.cabinet.open = true; S.cabinet.dials = [...ENGINE.CODE]; S.finished = {left: 60, penalty: 0, hints: 0};"
DAY = DONE + "CABINET3D.cue('day', 1);"
# How the round screen of the fourth bench lies in the picture: eight numbers that take a point of its canvas (0 to 1 across, 0 to 1 down) to
# a point of the still. The page lays the live screen there, so the electrons arrive in the still too
GLASS = '''() => { const P = CABINET3D.picture(); let disc; P.hall.traverse(m => { if (m.material === P.bench.slits.face) disc = m; });
  const uv = disc.geometry.attributes.uv; let s = 0; for (let i = 0; i < uv.count; i++) s = Math.max(s, uv.getX(i) * 2 - 1);
  const r = disc.geometry.parameters.radius / s, m = P.cam.projectionMatrix.clone().multiply(P.cam.matrixWorldInverse).multiply(disc.matrixWorld).elements,
    row = i => [2 * r * m[i], -2 * r * m[i + 4], m[i + 12] - r * m[i] + r * m[i + 4]], x = row(0), y = row(1), w = row(3);
  return [...w.map((v, i) => (P.W / 2) * (x[i] + v)), ...w.map((v, i) => (P.H / 2) * (v - y[i])), ...w].map(v => v / w[2]).slice(0, 8); }'''
# the name of the picture, the scene it belongs to, its shape, and what has to be true first
SHOTS = [
    ('out.street', 'title', SQUARE, ''),
    ('cabinet.locked', 'letter', SQUARE, READY),
    ('hall', 'hall', WIDE, READY),
    *[(f'tubes.{t}{on}', 'tubes', BENCH, READY + f"Object.assign(S.tubes, {{held: '{t}' === 'none' ? null : '{t}', coil: {'true' if on else 'false'}}});")
      for t in ('hydrogen', 'neon', 'third', 'none') for on in ('', '.on') if t + on != 'none.on'],
    *[(f'filters.{p}{light}', 'filters', BENCH, READY + f"Object.assign(S.filters, {{place: '{p}' === 'table' ? 'table' : 'rail', x: ENGINE.PLACES['{p}'] ?? 0, turn: {turn}}});")
      for p, light, turn in (('table', '', 0), ('lamp', '', 0), ('middle', '', 0), ('middle', '.faint', 20), ('middle', '.edge', 30), ('middle', '.lit', 45), ('window', '', 0))],
    *[(f'plate.{f}{on}', 'plate', BENCH, READY + f"Object.assign(S.plate, {{filter: '{f}' === 'none' ? null : '{f}', lamp: true, bright: {80 if on else 5}}});")
      for f in ('red', 'orange', 'yellow', 'green', 'blue', 'violet', 'none') for on in ('', '.on')],
    ('hall.bare', 'hall', WIDE, READY + BARE),
    *[(f'slits.{o}{dark}', 'slits', BENCH, READY + f"Object.assign(S.slits, {{a: {str('a' in o).lower()}, b: {str(o in ('b', 'ab')).lower()}, lamp: {0 if dark else 3}, gun: 0}}); GAME.screen.wipe();")
      for o in ('ab', 'a', 'b', 'none') for dark in ('', '.dark')],
    ('cabinet.lock', 'cabinet', BENCH, READY),
    ('cabinet.open', 'opened', OPEN, READY + ALL + DONE),
    ('out.morning', 'morning', SQUARE, DAY),
    ('out.last', 'end', WIDE, DAY),
]


async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob('*.jpg'):
        old.unlink()
    pins = {}
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=CHROME, args=['--use-angle=metal'])
        page = await browser.new_page(viewport={'width': W, 'height': H}, reduced_motion='reduce')   # so that the camera does not sway from one still to the next
        await page.goto(PAGE.as_uri())
        await page.wait_for_function('typeof GAME !== "undefined" && GAME.ready === true', timeout=90000)
        # the picture takes the whole window here, and the frame stands in its upper left corner
        await page.add_style_tag(content='#picture { position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important; }')
        for name, scene, (w, h), first in SHOTS:
            await page.evaluate(f"(() => {{ const S = GAME.S; {first} GAME.tell(); GAME.go('{scene}', {{cut: true, force: true}}); }})()")
            await page.wait_for_timeout(400)
            await page.evaluate(f'CABINET3D.area({{x: 0, y: 0, w: {w}, h: {h}}}, true)')
            await page.wait_for_timeout(2600)
            url, spots, full = await page.evaluate('[CABINET3D.shot(0.95), CABINET3D.spots(), [CABINET3D.picture().W, CABINET3D.picture().H]]')
            im = Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGB')
            k = im.width / full[0]
            im = im.crop((0, 0, round(w * k), round(h * k)))
            many = (w, h) == BENCH and scene != 'cabinet'   # there are 36 of these, so each one is a little lighter
            im.thumbnail((1120, 1120) if many else (1280, 1280), Image.LANCZOS)
            im.save(OUT / f'{name}.jpg', quality=72 if many else 80, optimize=True, progressive=True)
            pins[name] = {'w': w, 'h': h, 'at': {n: [round(v[a], 1) for a in ('x', 'y', 'fx', 'fy')] for n, v in spots.items() if v['on']}}
            if scene == 'slits':
                pins[name]['glass'] = [float(f'{v:.6g}') for v in await page.evaluate(GLASS)]
        await browser.close()
    (OUT / 'pins.json').write_text(json.dumps(pins, separators=(',', ':')) + '\n')
    print(len(SHOTS), 'stills,', round(sum(f.stat().st_size for f in OUT.glob('*.jpg')) / 1e6, 2), 'MB')

asyncio.run(main())
