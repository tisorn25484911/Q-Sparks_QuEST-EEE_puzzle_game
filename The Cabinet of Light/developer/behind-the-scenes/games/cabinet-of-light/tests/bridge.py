# The event bridge in Chrome: silent when the game is opened alone, one message a stage when a hub embeds it.
# Run: python3 tests/bridge.py   (needs Playwright; set CHROME to use an installed browser)
import json, os, pathlib, tempfile
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
GAME = (ROOT.parents[2] / 'html' / 'cabinet-of-light.html').as_uri() + '?no3d'
STAGES = [s['id'] for s in json.loads((ROOT / 'game.json').read_text())['stages']]
# each line finishes one stage by setting the state the game itself sets
STEPS = ["S.started=true;S.scene='hall'", "S.drawers.tubes.open=true", "S.drawers.filters.open=true", "S.drawers.plate.open=true", "S.drawers.slits.open=true", "S.done=S.cabinet.open=true;S.finished={left:41,penalty:45,hints:1}"]
fails = []
def check(ok, msg):
    print(('ok   ' if ok else 'FAIL ') + msg)
    if not ok: fails.append(msg)
with tempfile.TemporaryDirectory() as d, sync_playwright() as p:
    hub = pathlib.Path(d) / 'hub.html'
    hub.write_text(f'<script>window.got=[];addEventListener("message",e=>got.push(e.data))</script><iframe src="{GAME}" width=1300 height=800></iframe>')
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    alone = b.new_page(); alone.add_init_script('window.got=[];addEventListener("message",e=>got.push(e.data))')
    alone.goto(GAME); alone.wait_for_timeout(1500)
    check(alone.evaluate('got.length') == 0, 'opened alone, the game sends nothing')
    pg = b.new_page(); pg.goto(hub.as_uri()); fr = pg.frames[1]; fr.wait_for_function('typeof GAME!=="undefined" && GAME.ready === true')
    seen = []
    for js in STEPS:
        fr.evaluate(f'(()=>{{const S=GAME.S;{js}}})()'); pg.wait_for_timeout(900)
        seen.append(pg.evaluate('got[got.length-1]'))
    check([m['state']['stage'] for m in seen] == STAGES + ['complete'], 'the stages arrive in the order of game.json')
    check(all(m['quest'] == 1 and m['game'] == 'cabinet-of-light' for m in seen), 'every message carries the version and the game')
    check(seen[-1]['state']['used'] == 859 and seen[-1]['state']['done'], 'the last message carries the final time')
    n = pg.evaluate('got.length'); pg.wait_for_timeout(5600)
    check(1 <= pg.evaluate('got.length') - n <= 2, 'an idle game sends only a heartbeat')
    b.close()
raise SystemExit(1 if fails else 0)
