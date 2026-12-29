# The event bridge in Chrome: silent when the game is opened alone, one message a stage when a hub embeds it.
# Run: python3 tests/bridge.py   (needs Playwright. Set CHROME to use an installed browser, and HTML to test a build in another folder)
import json, os, pathlib, tempfile
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
GAME = (pathlib.Path(os.environ.get('HTML') or ROOT.parents[2] / 'html') / 'cabinet-of-light-ii.html').as_uri() + '?no3d'
STAGES = [s['id'] for s in json.loads((ROOT / 'game.json').read_text())['stages']]
# each line finishes one stage by setting the state the game itself sets
STEPS = ["S.started=true;S.scene='hall'", "S.drawers.dg.open=true", "S.drawers.helium.open=true", "S.drawers.photo.open=true", "S.drawers.lens.open=true", "S.done=S.cabinet.open=true;S.finished={left:41,penalty:45,hints:1}"]
WORDS = {'stage', 'step', 'started', 'done', 'paused', 'remaining', 'used', 'penalty', 'hints'}
READY = 'typeof GAME !== "undefined" && GAME.ready === true'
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
    pg = b.new_page(); pg.goto(hub.as_uri()); fr = pg.frames[1]; fr.wait_for_function(READY)
    seen = []
    for js in STEPS:
        fr.evaluate(f'(()=>{{const S=GAME.S;{js}}})()'); pg.wait_for_timeout(900)
        seen.append(pg.evaluate('got[got.length-1]'))
    check([m['state']['stage'] for m in seen] == STAGES + ['complete'], 'the stages arrive in the order of game.json')
    check(all(m['quest'] == 1 and m['game'] == 'cabinet-of-light-ii' for m in seen), 'every message carries the version and the game')
    check(seen[-1]['state']['used'] == 2359 and seen[-1]['state']['done'], 'the last message carries the final time')
    n = pg.evaluate('got.length'); pg.wait_for_timeout(5600)
    check(1 <= pg.evaluate('got.length') - n <= 2, 'an idle game sends only a heartbeat')
    # the benches are free, so a crew is reported where it stands
    fr.evaluate("(()=>{GAME.restart();const S=GAME.S;S.started=true;S.drawers.photo.open=true;S.scene='lens'})()"); pg.wait_for_timeout(900)
    check(pg.evaluate('got[got.length-1].state.stage') == 'lens', 'a crew that has begun at the third bench and stands at the fourth is reported at the fourth')
    # what a hub hears holds nothing a crew has found, typed or drawn
    fr.evaluate("(()=>{const S=GAME.S;S.drawers.dg.dial=4;S.drawers.dg.wrong=[4];S.lens.shapes=[[[110,0],[160,0],[160,175]]];S.cabinet.dials=[5,6,0,18]})()"); pg.wait_for_timeout(5600)
    check(all(set(m['state']) == WORDS and set(m) <= {'quest', 'game', 'type', 'at', 'state'} for m in pg.evaluate('got')), f"no message holds more than {', '.join(sorted(WORDS))}")
    b.close()
print(f'{len(fails)} failed' if fails else 'all passed')
raise SystemExit(1 if fails else 0)
