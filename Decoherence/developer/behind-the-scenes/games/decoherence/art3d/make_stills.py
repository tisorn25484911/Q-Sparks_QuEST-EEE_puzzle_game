#!/usr/bin/env python3
"""Photograph every place in the game, for computers that cannot draw the room in 3D (or with ?no3d in the address).

    python3 ../build.py && python3 make_stills.py && python3 ../build.py
    python3 make_stills.py window-front       # only the ones you name

The pictures come from the built page itself, in the state in which each one is needed, so the room stands exactly where the live one
would. A place has up to three stills: NAME fills the page, NAME-band hangs above the work, NAME-front stands beside the words. They
are taken before anything is solved, because a still cannot follow the crew's work. Every reading is on the page beside it.
The picture at the front of the facilitator's guide is made here too, so build the papers again afterwards.
Needs Playwright with Google Chrome.
"""
import asyncio, base64, pathlib, sys
from playwright.async_api import async_playwright

HERE = pathlib.Path(__file__).resolve().parent
PAGE = HERE.parents[3] / 'html' / 'decoherence-inspector.html'   # the director's desk knows how to fill in a step
OUT = HERE.parent / 'assets' / 'media'
GUIDE = HERE.parents[2] / 'shared' / 'latex' / 'img' / 'desk.jpg'
AT = """const at = (step, f) => { GAME.drop(); const E = ENGINE, S = E.fresh(); S.phase = 'play'; S.startedAt = Date.now(); for (const k of E.STEPS) { if (k === step) break; DIRECTOR.DEMO[k](S); }
  S.step = step; S.beats = Object.keys(CONTENT.beats); S.left = 1200 - 120 * (E.STEPS.indexOf(step) + 1); if (f) f(S); GAME.S = S; };
  const won = S => { DIRECTOR.DEMO.run(S); S.report.signed = true; S.phase = 'success'; S.usedAtSign = 1000; }, card = i => { at('count', won); GAME.ACT.debrief(); if (i) GAME.ACT.card({i}); };"""
FRONT = {'front': 'GAME.reset()', 'end': "at('count', won)", 'dock': "at('count', S => { S.phase = 'timeout'; S.left = 0; })", 'store': 'card(0)', 'monitor': 'card(1)', 'label': 'card(2)', 'window': 'card(3)'}
BAND = {'store': "at('store')", 'recipe': "at('recipe')", 'bridge': "at('predict')", 'monitor': "at('measure')", 'desk': "at('run')", 'reader': "at('count')"}
FULL = {   # the ways from one place to the next, and the two endings
    'desk': {'place': 'desk'}, 'store': {'place': 'store'}, 'bridge': {'place': 'bridge', 'dawn': .3}, 'monitor': {'place': 'monitor', 'dawn': .45, 'sphere': {'mode': 'decay'}}, 'reader': {'place': 'reader', 'lit': 1, 'dawn': .8, 'strip': ['R17   29 of 35', 'Alternating scan recommended']}, 'sill': {'place': 'sill', 'dawn': 1, 'lit': 1},
    'shore': {'kind': 'ferry', 'view': 'shore', 'dawn': .12}, 'face': {'kind': 'ferry', 'view': 'face', 'dawn': .5, 'smile': .3}, 'dock': {'kind': 'ferry', 'view': 'dock', 'dawn': .9}, 'label': {'kind': 'ferry', 'view': 'label', 'dawn': .9, 'words': '29 of 35', 'done': 1}}
FILL = """s => { document.body.dataset.view = 'full'; document.querySelector('#over').innerHTML = ''; const p = {place: 'desk', dawn: .05, ferry: .45, hour: .1, guess: {28: 4, 29: 8, 30: 16, 31: 32, 32: 64}, real: {}, sphere: {mode: 'rest'}, flips: [0, 0, 0, 0, 0], ports: [null, null, null, null, null], smile: 0, words: '', done: 0,
  graph: {series: [{pts: ENGINE.TRACE.live.x, col: '#9CE0CF', name: 'X'}], lo: 0}, ...s}, {kind = 'lab', ...q} = p; GAME.ui.scene = p; DC3D.attach(kind, document.querySelector('#art'), {...q, instant: true}); }"""


ONLY = set(sys.argv[1:])


async def group(b, kind, shots):
    shots = {n: s for n, s in shots.items() if not ONLY or n + kind in ONLY}
    if not shots: return
    pg = await b.new_page(viewport={'width': 1600, 'height': 900}); await pg.goto(PAGE.as_uri() + '?still3d&closed', timeout=40000); await pg.wait_for_function('DC3D.active && DC3D.loaded', timeout=40000)
    for name, s in shots.items():
        await pg.evaluate(FILL if kind == '' else 'async () => {' + AT + s + '}', s); await pg.wait_for_timeout(300 if kind == '' else 1100)
        f = OUT / f'still-{name}{kind}.webp'; f.write_bytes(base64.b64decode((await pg.evaluate("DC3D.debug.capture(6, 1/30, 60, 'image/webp', .84)")).split(',')[1])); print(f.name, round(f.stat().st_size / 1024), 'KB', flush=True)
        if name + kind == 'desk': GUIDE.write_bytes(base64.b64decode((await pg.evaluate("DC3D.debug.capture(1, 1/30, 60, 'image/jpeg', .9)")).split(',')[1]))
    await pg.close()


async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for f in OUT.glob('still-*.webp') if not ONLY else []: f.unlink()
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome', args=['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'])
        await asyncio.gather(group(b, '-front', FRONT), group(b, '-band', BAND), group(b, '', FULL)); await b.close()


if __name__ == '__main__':
    asyncio.run(main())
