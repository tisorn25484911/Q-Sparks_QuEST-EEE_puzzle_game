#!/usr/bin/env python3
"""Photograph every place in the game, for computers that cannot draw the room in 3D (or with ?no3d in the address).

    python3 ../build.py && python3 make_stills.py && python3 ../build.py

The pictures come from the built page itself, so the room stands exactly where the live one would. They are taken before anything is
solved, or as neutral as the place allows, because a still cannot follow the crew's work. Every reading is on the page beside it.
Needs Playwright with Google Chrome.
"""
import base64, pathlib
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
PAGE = HERE.parents[3] / 'html' / 'decoherence.html'
OUT = HERE.parent / 'assets' / 'media'
FULL = {   # shown across the whole page
    'desk': {'place': 'desk'}, 'store': {'place': 'store'}, 'recipe': {'place': 'recipe', 'sphere': {'mode': 'recipe', 'kind': 'up'}}, 'bridge': {'place': 'bridge', 'dawn': .3}, 'monitor': {'place': 'monitor', 'dawn': .4, 'sphere': {'mode': 'decay'}},
    'reader': {'place': 'reader', 'lit': 1, 'dawn': .85}, 'sill': {'place': 'sill', 'dawn': 1, 'lit': 1}, 'morning': {'place': 'desk', 'dawn': 1, 'lit': 1}, 'label': {'kind': 'ferry', 'view': 'label', 'dawn': .85}, 'dock': {'kind': 'ferry', 'view': 'dock', 'dawn': .95}}
BAND = {'store': 'store', 'recipe': 'recipe', 'bridge': 'bridge', 'monitor': 'measure', 'desk': 'run', 'reader': 'count'}   # the strip above a step


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome', args=['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'])
        pg = b.new_page(viewport={'width': 1600, 'height': 900}); pg.goto(PAGE.as_uri() + '?still3d', timeout=30000); pg.wait_for_function('DC3D.active', timeout=30000)
        def keep(name, q):
            f = OUT / f'still-{name}.jpg'; f.write_bytes(base64.b64decode(pg.evaluate("q => DC3D.debug.capture(6, 1/30, 40, 'image/jpeg', q)", q).split(',')[1])); print(f.name, round(f.stat().st_size / 1024), 'KB')
        for name, s in FULL.items():
            pg.evaluate("""s => { const ok = {place: 'desk', dawn: .05, ferry: .3, guess: {28: 4, 29: 8, 30: 16, 31: 32, 32: 64}, real: {}, sphere: {mode: 'rest'}, flips: [0, 0, 0, 0, 0], ports: [null, null, null, null, null], graph: {series: [{pts: ENGINE.TRACE.live.x, col: '#9CE0CF', name: 'X'}], lo: 0}, ...s};
                document.body.dataset.view = 'full'; document.querySelector('#over').innerHTML = ''; GAME.ui.scene = ok; const {kind = 'lab', ...p} = ok; DC3D.attach(kind, document.querySelector('#art'), {...p, instant: true}); }""", s)
            pg.wait_for_timeout(250); keep(name, .8)
        for name, step in BAND.items():
            pg.evaluate("""k => { const E = ENGINE, S = E.fresh(); S.phase = 'play'; S.mode = 'practice'; S.step = k; S.beats = Object.keys(CONTENT.beats); if (E.STEPS.indexOf(k) > 0) { E.STORE.jobs.forEach(n => { S.store.place[n] = E.gib(n); }); S.store.passed = true; } GAME.ui.scene = null; GAME.S = S; }""", step)
            pg.wait_for_timeout(700); keep(name + '-band', .82)
        b.close()


if __name__ == '__main__':
    main()
