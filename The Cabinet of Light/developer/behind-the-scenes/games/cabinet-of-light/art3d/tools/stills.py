#!/usr/bin/env python3
"""Records the still pictures that take over when a browser cannot draw the hall, and where the tags stand in them.

    python3 stills.py          writes assets/stills/*.jpg and assets/stills/pins.json. Run build.py before and after it.

Needs Playwright, Pillow and Google Chrome. The pictures come from the finished player page, so they always match it.
"""
import asyncio, base64, io, json, os, pathlib, sys

from PIL import Image
from playwright.async_api import async_playwright

GAME = pathlib.Path(__file__).resolve().parents[2]
PAGE = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else GAME.parents[2] / 'html' / 'cabinet-of-light.html'
OUT = GAME / 'assets' / 'stills'
CHROME = os.environ.get('CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
W, H = 1440, 810
READY = "S.started = true; S.told.door = S.told.hall = true; S.frozen = true; S.last = Date.now();"
BARE = "S.bare = true; CABINET3D.cue('bare');"
DAY = "S.done = S.answered = S.told.opened = S.cabinet.open = true; S.finished = {left: 60, penalty: 0, hints: 0}; CABINET3D.cue('day', 1);"
# the name of the picture, the scene it belongs to, and what has to be true first
SHOTS = [('out.street', 'title', ''), ('out.gate', 'gate', ''), ('out.steps', 'steps', ''), ('cabinet.locked', 'letter', 'S.told.door = true;'), ('hall', 'hall', READY), ('tubes', 'tubes', READY), ('tubes.on', 'tubes', 'S.tubes.coil = true;'),
         ('filters', 'filters', READY), ('plate', 'plate', READY + 'S.plate.bright = 60;'), ('cabinet.lock', 'cabinet', READY), ('hall.bare', 'hall', READY + BARE), ('slits', 'slits', READY), ('cabinet.open', 'opened', 'S.cabinet.open = true; S.cabinet.dials = [...ENGINE.CODE]; S.done = true;'),
         ('out.morning', 'morning', DAY), ('out.last', 'last', DAY)]


async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    pins = {}
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=CHROME, args=['--use-angle=metal'])
        page = await browser.new_page(viewport={'width': W, 'height': H})
        await page.goto(PAGE.as_uri())
        await page.wait_for_function('typeof GAME !== "undefined" && GAME.ready === true', timeout=90000)
        for name, scene, first in SHOTS:
            await page.evaluate(f"(() => {{ const S = GAME.S; {first} GAME.tell(); GAME.go('{scene}', {{cut: true, force: true}}); }})()")
            await page.wait_for_timeout(9000 if name == 'cabinet.open' else 2600)
            url, spots, box = await page.evaluate("[CABINET3D.shot(0.92), CABINET3D.spots(), [CABINET3D.picture().W, CABINET3D.picture().H]]")
            Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGB').resize((1280, round(1280 * box[1] / box[0])), Image.LANCZOS).save(OUT / f'{name}.jpg', quality=80, optimize=True, progressive=True)
            pins[name] = {k: [round(v[a], 1) for a in ('x', 'y', 'fx', 'fy')] for k, v in spots.items() if v['on']}
            size = box
        await browser.close()
    (OUT / 'pins.json').write_text(json.dumps({'w': size[0], 'h': size[1], 'pins': pins}, separators=(',', ':')) + '\n')
    print(len(SHOTS), 'stills,', round(sum(f.stat().st_size for f in OUT.glob('*.jpg')) / 1e6, 2), 'MB')

asyncio.run(main())
