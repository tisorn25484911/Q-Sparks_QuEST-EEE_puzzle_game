#!/usr/bin/env python3
"""The 3D room: does it open quickly, keep its pace, move without jumps, and leave the game alone when it fails?

    python3 tests/art3d.py           all parts side by side
    python3 tests/art3d.py joins     one part: room, joins or lost
`joins` films the real page while it changes and leaves the frames side by side in tests/shots/joins-*.jpg. Look at them. A test
can find a sudden frame, but only a person can say that a movement is pleasant.
"""
import io
from crew import Crew, main, SHOTS


def room(p):
    c = Crew(p, '', wait=False); pg = c.pg; c.check(pg.locator('.still').count() == 1 or c.js('!!DC3D.active'), 'the page opens on a picture, never on a blank'); c.until("document.querySelector('#art').classList.contains('has-3d')", 20000); t = c.js("performance.now()"); c.check(t < 9000, f'the live room is there within a few seconds ({t / 1000:.1f} here)', round(t))
    c.rest(3500); n = c.js("""() => new Promise(r => { const d = DC3D.debug, s = d.scene(), u = s.update.bind(s); let k = 0; const a = performance.now(); s.update = (...x) => { k++; u(...x); }; setTimeout(() => { s.update = u; r(k / (performance.now() - a) * 1000); }, 3000); })"""); c.check(n > 24, f'it draws about 30 pictures a second ({n:.0f} here)', n)
    for s in ('store', 'bridge', 'measure', 'count'): c.reach(s); c.rest(900); i = c.js('DC3D.debug.info()'); c.check(i['kind'] == 'lab' and i['inset'] > 0.2, f'{s}: the picture stands beside the words, not under them', i); c.check(i['calls'] < 800 and i['tris'] < 7e5, f'{s}: the room is light enough for a laptop', i)
    c.reach('bridge'); c.rest(1500); at = c.js('DC3D.debug.levers()'); pg.mouse.click(*at[2]); c.rest(700); a = c.js('GAME.S.bridge.flips'); pg.mouse.click(*c.js('DC3D.debug.levers()')[2]); c.rest(500); b = c.js('GAME.S.bridge.flips'); c.check(a[2] is not None and b[2] is not None and a[2] != b[2], 'a lever in the picture does the same as the switch on the page', [a, b])
    c.check(c.js("getComputedStyle(document.querySelector('.dc3d-canvas')).touchAction") == 'pan-y', 'a finger on the picture still scrolls the page'); return c.end()


def joins(p):
    import base64
    import numpy as np
    from PIL import Image
    c = Crew(p, '', size=(1280, 720)); pg = c.pg; marks, film = [], []; cdp = c.ctx.new_cdp_session(pg)
    def frame(e): film.append((e['metadata']['timestamp'], e['data'])); cdp.send('Page.screencastFrameAck', {'sessionId': e['sessionId']})
    cdp.on('Page.screencastFrame', frame); mark = lambda name: marks.append((name, c.js('Date.now() / 1000')))
    c.rest(1500); cdp.send('Page.startScreencast', {'format': 'jpeg', 'quality': 70, 'maxWidth': 640, 'maxHeight': 360})
    mark('take'); c.key('take'); c.rest(2600); mark('store'); c.key('skip'); c.rest(2000)
    c.reach('recipe'); c.js("GAME.S.store.recipe = 'plus'; GAME.S.store.tries = ['plus']; GAME.S.store.prepared = true; GAME.S.beats = ['store']; GAME.render()"); c.rest(1500); mark('to-the-rack'); c.key('go'); c.rest(2800); mark('rack'); c.key('skip'); c.rest(2000)
    c.reach('fresh'); c.js("Object.assign(GAME.S.contrast, {prepared: true, passed: true}); GAME.S.beats = ['store', 'predict', 'measure']; GAME.render()"); c.rest(1500); mark('to-the-desk'); c.key('go'); c.rest(2800); mark('desk'); c.key('skip'); c.rest(2000); cdp.send('Page.stopScreencast')
    for name, t in marks:
        seg = [Image.open(io.BytesIO(base64.b64decode(d))).convert('RGB').resize((640, 360)) for at, d in film if t - 0.1 <= at <= t + 1.9]; g = [np.asarray(m.convert('L'), float) for m in seg]; d = np.array([np.abs(x - y).mean() for x, y in zip(g[1:], g)]); top, share = d.max(), d.max() / max(d.sum(), 1e-6)
        pick = [seg[round(i * (len(seg) - 1) / 19)] for i in range(20)]; S = Image.new('RGB', (5 * 384, 4 * 216)); [S.paste(m.resize((384, 216)), (j % 5 * 384, j // 5 * 216)) for j, m in enumerate(pick)]; S.save(SHOTS / f'joins-{name}.jpg', quality=80)
        c.check(len(seg) > 20 and not (top > 14 and share > 0.5), f'{name}: no single frame does most of the moving ({len(seg)} frames, largest step {top:.1f}, {share:.0%} of the change)')
    return c.end()


def lost(p):
    c = Crew(p, ''); pg = c.pg; c.reach('bridge'); c.keys('f01', 'f10'); a = c.js('GAME.left()'); c.js('DC3D.debug.lose()'); c.rest(1200); c.check(c.js("!!document.querySelector('.still')"), 'when the graphics fail a still picture takes over'); c.check(c.js('GAME.S.bridge.flips.slice(0, 2).join()') == '1,0' and a - 4 < c.js('GAME.left()') < a, 'the switches and the clock are untouched')
    c.keys('f21', 'f31', 'f40', 'testBridge'); c.idle(); c.check(c.js('GAME.S.bridge.passed'), 'and the step can still be finished'); c.logs = [l for l in c.logs if 'CONTEXT_LOST' not in l and 'context' not in l.lower()]; bad = c.end()
    c = Crew(p, '', reduced_motion='reduce'); c.reach('store'); c.rest(600); n = c.js("""() => new Promise(r => { const s = DC3D.debug.scene(), u = s.update.bind(s); let k = 0; s.update = (...x) => { k++; u(...x); }; setTimeout(() => r(k), 1200); })"""); c.check(n <= 1, 'with reduced motion the room stands still', n); c.js("GAME.go('store')"); return bad + c.end()


if __name__ == '__main__': main({'room': room, 'joins': joins, 'lost': lost}, __file__)
