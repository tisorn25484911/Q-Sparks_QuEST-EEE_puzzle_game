#!/usr/bin/env python3
"""Records the still pictures that take over when a browser cannot draw the live 3D, and where the tags hang in them.

    python3 stills.py          writes assets/stills/*.jpg and assets/stills/pins.json. Run build.py before and after it.

Needs Playwright, Pillow and Google Chrome. The pictures come from the finished player page, so they always match it. Each one has the
shape of the frame it will fill, so nothing of it is cut off on a wide screen.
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
# the name of the picture, the scene it belongs to, its shape, and what has to be true first
SHOTS = [
    ('out.street', 'title', SQUARE, ''),
    ('cabinet.locked', 'letter', SQUARE, READY),
    ('hall', 'hall', WIDE, READY),
    ('tubes', 'tubes', BENCH, READY),
    ('tubes.on', 'tubes', BENCH, 'S.tubes.coil = true;'),
    ('filters', 'filters', BENCH, READY),
    ('plate', 'plate', BENCH, READY + 'S.plate.bright = 60;'),
    ('hall.bare', 'hall', WIDE, READY + BARE),
    ('slits', 'slits', BENCH, READY),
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
        page = await browser.new_page(viewport={'width': W, 'height': H})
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
            im.thumbnail((1280, 1280), Image.LANCZOS)
            im.save(OUT / f'{name}.jpg', quality=80, optimize=True, progressive=True)
            pins[name] = {'w': w, 'h': h, 'at': {n: [round(v[a], 1) for a in ('x', 'y', 'fx', 'fy')] for n, v in spots.items() if v['on']}}
        await browser.close()
    (OUT / 'pins.json').write_text(json.dumps(pins, separators=(',', ':')) + '\n')
    print(len(SHOTS), 'stills,', round(sum(f.stat().st_size for f in OUT.glob('*.jpg')) / 1e6, 2), 'MB')

asyncio.run(main())
