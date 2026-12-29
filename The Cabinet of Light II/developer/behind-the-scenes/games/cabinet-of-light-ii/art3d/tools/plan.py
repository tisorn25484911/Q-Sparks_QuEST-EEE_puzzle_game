#!/usr/bin/env python3
"""Draws the workshop from above, with every camera and the names of everything that a hand can take.

    python3 plan.py            writes ../plan.jpg from the finished player page
    python3 plan.py PAGE       the same from another copy of the player page

Needs Playwright and Google Chrome. The room, the cameras and the names are read from the page, so the plan is always the room that is played.
"""
import asyncio, base64, os, pathlib, sys

from playwright.async_api import async_playwright

HERE = pathlib.Path(__file__).resolve().parent
PAGE = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else HERE.parents[4] / 'html/cabinet-of-light-ii.html'

# each camera in the room, and how far from it its name is written (right and down, in pixels)
VIEWS = {'enter': (18, -16), 'hall': (18, 14), 'last': (-18, 8), 'morning': (18, 0), 'cabinet.locked': (18, 6), 'cabinet.open': (18, -4), 'cabinet.lock': (18, 8), 'board': (-18, 4), 'dg': (-18, 14), 'dg.close': (-20, 26),
         'helium': (-16, 10), 'helium.close': (18, 0), 'photo': (18, 10), 'photo.close': (18, 0), 'lens': (-18, 10), 'lens.close': (18, 14)}
# where the names of the things on each bench are written, in metres
LISTS = {'dg': (-5.35, 3.0), 'helium': (-5.35, -1.05), 'photo': (1.55, -1.05), 'lens': (3.45, 3.0), 'cabinet': (0.95, -2.35)}

DRAW = r'''async ([views, lists]) => {
  const S = GAME.S, H = 34, MID = 1.4, HALF = 6.4;
  S.started = S.told.gate = S.told.door = S.told.hall = S.frozen = true; GAME.tell();
  CABINET3D.hold(true); CABINET3D.area({x: 0, y: 0, w: innerWidth, h: innerHeight}, true);
  const P = CABINET3D.picture(), c = P.cam, cams = {}, things = {};
  for (const v in views) {
    CABINET3D.cue('day', ['morning', 'last'].includes(v) ? 1 : 0); CABINET3D.view(v, {cut: true}); CABINET3D.step(1 / 30, 2);
    const d = c.getWorldDirection(c.position.clone()); cams[v] = {p: c.position.toArray(), a: Math.atan2(d.x, -d.z), mm: Math.round(12 / Math.tan(c.fov * Math.PI / 360))};
  }
  for (const [n, b] of [...Object.entries(P.bench), ['cabinet', P.cab]]) things[n] = [...new Set(b.parts.map(q => q.id.replace(/:\d$/, ':0 to 3')))];
  CABINET3D.cue('day', 0); CABINET3D.view('hall', {cut: true}); CABINET3D.step(1 / 30, 60);
  // seen from high above, and cut off over the heads
  c.position.set(0, H, MID); c.up.set(0, 0, -1); c.lookAt(0, 0, MID); c.clearViewOffset();
  Object.assign(c, {fov: 2 * Math.atan(HALF / H) * 180 / Math.PI, aspect: innerWidth / innerHeight, near: H - 2.3, far: H + 1}); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  P.r.toneMappingExposure *= 1.6; P.post.render(P.hall, c, 0);
  const el = document.createElement('canvas'), W = el.width = innerWidth, h = el.height = innerHeight, g = el.getContext('2d'); g.drawImage(document.querySelector('#view canvas'), 0, 0, W, h);
  await document.fonts.load('600 15px Commissioner');
  const at = (x, y, z) => { const k = h / 2 / HALF * H / (H - y); return [W / 2 + x * k, h / 2 + (z - MID) * k]; };
  const words = (t, x, y, o = {}) => { g.font = `${o.bold ? 700 : 500} ${o.size || 14}px Commissioner`; g.textAlign = o.left ? 'left' : o.right ? 'right' : 'center'; g.textBaseline = 'middle'; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = 'rgba(12,14,16,.85)'; g.strokeText(t, x, y); g.fillStyle = o.colour || '#EEF0EC'; g.fillText(t, x, y); };
  for (const [v, q] of Object.entries(cams)) {
    const [x, y] = at(...q.p), w = Math.atan(18 / q.mm), R = v.endsWith('.close') || v === 'cabinet.lock' ? 26 : 38;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(q.a - w) * R, y - Math.cos(q.a - w) * R); g.lineTo(x + Math.sin(q.a + w) * R, y - Math.cos(q.a + w) * R); g.closePath(); g.fillStyle = 'rgba(227,181,102,.42)'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#E3B566'; g.stroke();
    const [dx, dy] = views[v]; words(v, x + dx, y + dy, {left: dx > 0, right: dx < 0, colour: '#F3D9A4', size: 13});
  }
  const NAMES = {dg: 'I', helium: 'II', photo: 'III', lens: 'IV', cabinet: ''};
  for (const [n, [x, z]] of Object.entries(lists)) {
    const [px, py] = at(x, 0, z), rows = []; let row = '';
    for (const id of things[n]) { if ((row + id).length > 26) { rows.push(row + ','); row = ''; } row += (row ? ', ' : '') + id; }
    rows.push(row); words(`${NAMES[n]}  ${n}`.trim(), px, py, {left: true, bold: true, size: 16}); rows.forEach((t, i) => words(t, px, py + 20 + i * 18, {left: true}));
  }
  const [a, b] = at(-5.35, 0, 7.0), [e] = at(-3.35, 0, 7.0); g.strokeStyle = '#EEF0EC'; g.lineWidth = 2; g.beginPath(); g.moveTo(a, b - 6); g.lineTo(a, b); g.lineTo(e, b); g.lineTo(e, b - 6); g.stroke(); words('2 metres', (a + e) / 2, b - 14);
  return el.toDataURL('image/jpeg', 0.86);
}'''


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-angle=metal'] if sys.platform == 'darwin' else [])
        pg = await b.new_page(viewport={'width': 1240, 'height': 1280})
        await pg.goto(PAGE.as_uri())
        await pg.wait_for_function('typeof GAME !== "undefined" && GAME.ready === true', timeout=120000)
        await pg.add_style_tag(content='#picture { position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important; }')
        await pg.wait_for_timeout(400)
        (HERE.parent / 'plan.jpg').write_bytes(base64.b64decode((await pg.evaluate(DRAW, [VIEWS, LISTS])).split(',')[1]))
        await b.close()


if __name__ == '__main__':
    asyncio.run(main())
