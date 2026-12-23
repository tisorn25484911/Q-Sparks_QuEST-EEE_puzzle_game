#!/usr/bin/env python3
"""Photograph the solved screens for the solution book with screenshots. Every answer is worked out by the game's own rules.

    python3 developer/behind-the-scenes/tools/solution_screens.py
Needs Playwright with Google Chrome. Run it after a change to the page, and then build_papers.sh.
"""
import json, pathlib, sys
from playwright.sync_api import sync_playwright

TOP = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(TOP / 'developer/behind-the-scenes/games/decoherence/tests'))
from crew import ARGS, REACH   # noqa: E402  the same honest saved games that the tests use

OUT = TOP / 'organiser/solution-book/latex/screenshots'
FILL = {   # what the crew has on the screen in each picture
    'store': "Object.assign(S.store, {place: Object.fromEntries(E.STORE.jobs.map(n => [n, E.gib(n)])), limit: E.largest(), request: E.gib(40)})", 'recipe': "S.store.recipe = E.STORE.recipe",
    'predict': "S.bridge.guess = {AB: true, EA: false}; S.bridge.shown = true", 'bridge': "{const f = E.BRIDGE.source.map((s, i) => [1, 0, 1, 1, 0][i]), r = E.bridge(f); if (E.bridgeProblem(f)) throw Error('the bridge answer is wrong'); S.bridge.flips = f; S.bridge.tests = [{flips: f, bright: r.bright, house: r.house, agree: r.agree}]; S.bridge.passed = true}",
    'measure': "S.contrast.seen = ['x', 'y', 'p']", 'explain': "Object.assign(S.contrast, E.CASE.key)", 'fresh': "S.contrast.prepared = S.contrast.passed = true", 'count': "S.report.counts = E.SHOTS.map(E.changes); S.report.booking = E.bookingFor(E.TOTAL)"}

with sync_playwright() as p:
    OUT.mkdir(parents=True, exist_ok=True); b = p.chromium.launch(channel='chrome', args=ARGS); pg = b.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=2, reduced_motion='reduce')
    pg.goto((TOP / 'developer/html/decoherence.html').as_uri() + '?no3d'); pg.add_style_tag(content='.toast{display:none!important}')
    for name, fill in FILL.items():
        pg.evaluate(f'({REACH})({json.dumps(name)})'); pg.evaluate("f => { const E = ENGINE, S = GAME.S; (new Function('E', 'S', f))(E, S); GAME.ui.open = '-'; GAME.render(); }", fill); pg.wait_for_timeout(500)
        box = pg.evaluate("""() => { const w = document.querySelector('#work'), r = [...w.children].map(e => e.getBoundingClientRect()); return {x: 0, y: Math.min(...r.map(q => q.top)) - 14, width: innerWidth, height: Math.max(...r.map(q => q.bottom)) - Math.min(...r.map(q => q.top)) + 30}; }"""); pg.screenshot(path=OUT / f'{name}.jpg', type='jpeg', quality=82, clip=box, full_page=True); print(f'{name}.jpg')
    b.close()
