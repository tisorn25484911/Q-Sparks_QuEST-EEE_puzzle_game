# Both Cabinets count alike. Two minutes of play, two hints and one wrong pull of the lever cost 195 seconds in each: 36:45 is left here, and 11:45 there.
# The clock of the browser is a false one, so the test takes seconds and not minutes, and it is exact.
# Run: python3 tests/timing.py   (needs Playwright. Set CHROME to use an installed browser, and HTML to test a build in another folder)
import os, pathlib
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent
SECOND = pathlib.Path(os.environ.get('HTML') or HERE.parents[3] / 'html') / 'cabinet-of-light-ii.html'
FIRST = HERE.parents[5] / 'The Cabinet of Light/developer/html/cabinet-of-light.html'
GAMES = (('The Cabinet of Light II', SECOND, 2400, '36:45'), ('The Cabinet of Light I', FIRST, 900, '11:45'))
fails = []
def check(ok, msg):
    print(('ok   ' if ok else 'FAIL ') + msg)
    if not ok: fails.append(msg)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    for name, page, whole, left in GAMES:
        if not page.exists(): check(False, f'{name}: {page} is there'); continue
        pg = b.new_page(viewport={'width': 1440, 'height': 810}); errors = []; pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.clock.install(); pg.goto(page.as_uri() + '?no3d'); pg.wait_for_function('typeof GAME !== "undefined" && GAME.ready === true')
        pg.clock.pause_at(pg.evaluate('Date.now()') + 1000)
        run = lambda s: pg.clock.run_for(round(s * 1000))
        press = lambda sel: (pg.locator(sel).first.click(), run(.6))
        played = lambda: pg.evaluate('ENGINE.CLOCK - GAME.S.remaining - GAME.S.penalty')
        check(pg.evaluate('[ENGINE.CLOCK, ENGINE.HINT_COST, ENGINE.WRONG_COST].join()') == f'{whole},30,15', f'{name}: {whole // 60} minutes, 30 seconds for a hint and 15 for a wrong mark')
        press('[data-key="begin"]'); press('[data-key="enter"]'); check(0 < played() < 3, f'{name}: the clock starts when the crew has read the letter ({played():.2f} s played)')
        run(40 - played()); press('[data-act="hint"]'); press('[data-h="take"]'); press('[data-h="close"]')
        run(60 - played()); press('[data-act="hint"]'); press('[data-h="take"]'); press('[data-h="close"]'); check(pg.evaluate('GAME.S.penalty') == 60, f'{name}: two hints cost 60 seconds')
        pg.evaluate("(() => { const S = GAME.S; for (const b of ENGINE.BENCHES) Object.assign(S.drawers[b], {open: true, taken: true}); GAME.go('cabinet', {cut: true, force: true}); })()"); run(2)
        press('[data-key="pull"]'); check(pg.evaluate('GAME.S.penalty') == 75 and not pg.evaluate('GAME.S.done'), f'{name}: one wrong pull costs 15 more')
        run(120 - played())
        while played() < 120: run(.02)   # the games look at the time four times a second
        shown = ''.join(pg.locator('.clock').inner_text().split())
        check(played() - 120 < .3, f'{name}: two minutes have been played ({played():.2f} s)'); check(shown == left, f'{name}: the clock shows {left} (it shows {shown})'); check(not errors, f'{name}: no errors ({errors[:2]})'); pg.close()
    b.close()
print(f'{len(fails)} failed' if fails else 'all passed')
raise SystemExit(1 if fails else 0)
