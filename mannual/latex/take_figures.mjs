// Takes every picture of the manual again, and writes down where the numbered boxes go.
// The boxes are measured on the screen and drawn by LaTeX, so they always sit on the right button.
//
//   cd hub && npm install && npm run dev -- --built        in one terminal, and leave it running
//   node mannual/latex/take_figures.mjs                    in another one, from the top of the repository
//   node mannual/latex/take_figures.mjs hub                only one group: hub, cabinet, cabinet2, decoherence, lostcity
//
// HUB_URL and HUB_DIR point to another hub, if it is not the one in hub/ on port 3100. Needs Google Chrome.
// HUB_SHOWN=https://qsparksquest.vercel.app takes the pictures from the hub on this computer while its pages show that address, so the
// manual can be ready before a new version is online. Nothing reaches the real website then. Without it the pages show the address of HUB_URL.
// For pictures of the real website put its address into HUB_URL and the hosting code into HUB_HOST_CODE. The code is never in a picture.
// The script opens a room of its own on that hub, called "Friday at the club", and ends it.
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), TOP = path.join(HERE, '../..'), HUB = process.env.HUB_DIR ?? path.join(TOP, 'hub'), REAL = process.env.HUB_URL ?? 'http://localhost:3100', SHOWN = process.env.HUB_SHOWN, URL_ = SHOWN ?? REAL;
const { chromium } = createRequire(path.join(HUB, 'package.json'))('@playwright/test');
const OUT = path.join(HERE, 'figures'), BOOK = path.join(OUT, 'marks.json'), only = process.argv.slice(2), want = g => !only.length || only.includes(g);
mkdirSync(OUT, { recursive: true });
const marks = existsSync(BOOK) ? JSON.parse(readFileSync(BOOK, 'utf8')) : {};
process.on('uncaughtException', e => { console.error(e.message); process.exit(1); });
const br = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--allow-file-access-from-files', ...(SHOWN ? [`--host-resolver-rules=MAP ${new URL(SHOWN).host} ~NOTFOUND`] : [])] });
/** With HUB_SHOWN every request goes to the hub on this computer. Whatever slips past this finds no address at all. */
async function relay(route) {
  const q = route.request(), h = await q.allHeaders(); for (const k of Object.keys(h)) if (k[0] === ':' || k === 'host') delete h[k]; else h[k] = h[k].replaceAll(SHOWN, REAL);
  const a = await route.fetch({ url: q.url().replace(SHOWN, REAL), headers: h, maxRedirects: 0, timeout: 60000 }).catch(() => null); if (!a) return route.abort().catch(() => {});
  const b = a.headers(); if (b.location) b.location = b.location.replace(REAL, SHOWN);
  await route.fulfill({ response: a, headers: b }).catch(() => {});
}
const page = async (w = 1280, h = 720) => { const c = await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1.6 }); if (SHOWN) await c.route(`${SHOWN}/**`, relay); const p = await c.newPage(); p.setDefaultTimeout(20000); p.setDefaultNavigationTimeout(240000); p.on('pageerror', e => console.log('   page error:', e.message)); return p; };

/** what: a list of things to number. Each is a locator, a list of locators that share one box, or a box [x, y, width, height]. clip: which part of the page to keep. mask: words that must not appear in the manual. */
async function shot(p, name, what = [], clip, mask = []) {
  const v = p.viewportSize(), c = clip ?? [0, 0, v.width, v.height], out = [];
  for (const [i, w] of what.entries()) {
    const list = Array.isArray(w) && typeof w[0] === 'number' ? [w] : await Promise.all([w].flat().map(async l => { const b = await l.first().boundingBox(); if (!b) throw new Error(`${name}: number ${i + 1} is not on the screen`); return [b.x, b.y, b.width, b.height]; }));
    const x = Math.min(...list.map(b => b[0])) - 4, y = Math.min(...list.map(b => b[1])) - 4, r = Math.max(...list.map(b => b[0] + b[2])) + 4, d = Math.max(...list.map(b => b[1] + b[3])) + 4;
    const l = Math.max(x, c[0] + 2), t = Math.max(y, c[1] + 2), rr = Math.min(r, c[0] + c[2] - 2), dd = Math.min(d, c[1] + c[3] - 2);
    if (rr - l < 6 || dd - t < 6) throw new Error(`${name}: number ${i + 1} lies outside the picture`);
    out.push([(l - c[0]) / c[2], (t - c[1]) / c[3], (rr - c[0]) / c[2], (dd - c[1]) / c[3]].map(n => +n.toFixed(4)));
  }
  await p.screenshot({ path: path.join(OUT, `${name}.jpg`), type: 'jpeg', quality: 84, clip: { x: c[0], y: c[1], width: c[2], height: c[3] }, mask, maskColor: '#292c31' });
  marks[name] = out; console.log(name, out.length);
}
const file = f => pathToFileURL(path.join(TOP, f)).href, key = (p, k) => p.locator(`[data-key="${k}"]`);

// ---------------------------------------------------------------- the hub, with a host and five teams
if (want('hub')) {
  const hosting = process.env.HUB_HOST_CODE ?? JSON.parse(readFileSync(path.join(HUB, '.local/settings.json'), 'utf8')).code, b = (p, name, exact = false) => p.getByRole('button', { name, exact }), box = p => p.locator('dialog');
  const h = await page(); await h.goto(URL_); await h.waitForTimeout(900);
  await shot(h, 'hub-landing', [h.getByRole('link', { name: 'Join a room' }), h.getByRole('link', { name: 'Explore freely' }), h.locator('.landing li[data-era="decoherence"] > a > div'), h.getByRole('link', { name: 'Host a room' })]);
  await h.goto(`${URL_}/stories/cabinet-of-light`, { waitUntil: 'networkidle' }); await h.waitForTimeout(600); await shot(h, 'hub-about', [b(h, 'Watch the film'), h.locator('.tale-facts'), h.getByRole('link', { name: 'All the stories' })], [0, 0, 1280, 700]); await h.goto(URL_);
  await h.getByRole('link', { name: 'Host a room' }).click(); await h.getByLabel('Hosting code').fill('not the real one'); await h.waitForTimeout(400);
  await shot(h, 'hub-host', [h.getByLabel('Hosting code'), h.locator('.pick'), b(h, 'Go in')], [320, 150, 640, 420]);
  await h.getByLabel('Hosting code').fill(hosting); await b(h, 'Go in').click();
  { const t = await page(); await t.goto(`${URL_}/table`); await t.waitForTimeout(700); const m = await t.locator('main').boundingBox(); await shot(t, 'hub-table', [b(t, 'Print this page'), t.locator('.lay li').first()], [m.x, m.y, m.width, m.height]); await t.context().close(); }
  await b(h, 'Open a new room').click(); await h.getByLabel('Name of the room').fill('Friday at the club'); await h.setViewportSize({ width: 1280, height: 2000 }); await h.waitForTimeout(400);
  const set = n => h.locator('fieldset').filter({ has: h.locator('legend', { hasText: n }) }), foot = async () => { const r = await b(h, 'Open the room').boundingBox(); return r.y + r.height + 24; };
  await shot(h, 'hub-new-room', [h.getByLabel('Name of the room'), [h.getByLabel('Teams', { exact: true }), h.locator('.presets')], set('When a team leaves a story'), h.getByText('More settings'), b(h, 'Open the room')], [80, 64, 820, await foot() - 64]);
  await h.getByText('More settings').click(); await h.waitForTimeout(500); const top = (await set('At the door').boundingBox()).y - 50;
  await shot(h, 'hub-settings', [set('At the door'), set('Papers'), h.getByLabel('Suggest a story'), set('When a team is slow'), set('On the projector'), h.getByLabel(/^Days until/), b(h, 'Open the room')], [80, top, 820, await foot() - top]);
  await h.setViewportSize({ width: 1280, height: 720 }); await b(h, 'Open the room').click(); await h.waitForURL('**/host/rooms/**'); const code = (await h.locator('.big-code').first().innerText()).trim();
  const [wall] = await Promise.all([h.waitForEvent('popup'), b(h, 'Show it on the projector').click()]); wall.setDefaultTimeout(20000); await wall.locator('.big-code').waitFor();
  const P = {}, names = ['Helix', 'Orion', 'Atlas', 'Nova', 'Lyra'];
  for (const n of names) {
    const p = P[n] = await page(); await p.goto(`${URL_}/join`); await p.getByLabel('Room code').fill(code); await p.getByLabel('Team name').fill(n); await p.getByLabel('How many of you?').fill('8');
    if (n === 'Helix') await shot(p, 'hub-join', [p.getByLabel('Room code'), p.getByLabel('Team name'), b(p, 'Join', true), b(p, 'I have a seat code'), b(p, 'We are changing laptops')], [320, 80, 640, 560]);
    await b(p, 'Join', true).click(); await b(p, 'We are ready').waitFor();
  }
  for (const n of names.slice(0, 4)) await b(P[n], 'We are ready').click(); await h.getByText('5 of 10 teams are in, 4 ready').waitFor(); await h.bringToFront(); await h.waitForTimeout(600);
  await shot(h, 'hub-door', [h.locator('.door-sign .qr'), b(h, 'Show it on the projector'), h.locator('.teams'), b(h, /^Start the clock/)], [0, 0, 1280, 690]);
  await b(h, /^Code and doors/).click(); await h.setViewportSize({ width: 1280, height: 900 }); await h.waitForTimeout(500);   // tall enough for the whole window
  await shot(h, 'hub-code', [box(h).locator('.qr'), b(box(h), 'Make a new code'), b(box(h), 'Close the doors'), b(box(h), 'Lock the list'), b(box(h), 'Set seats aside'), box(h).getByLabel('Suggest a story'), b(box(h), 'New projector link')]); await h.setViewportSize({ width: 1280, height: 720 });
  await b(box(h), 'Back', true).click(); await P.Helix.waitForTimeout(2600); await shot(P.Helix, 'hub-lobby', [b(P.Helix, 'We are ready'), P.Helix.locator('.facts'), b(P.Helix, /^The story/).first()]); await shot(wall, 'hub-wall-lobby', [wall.locator('.wall-qr'), [wall.locator('.wall-at'), wall.locator('.big-code')], wall.locator('.wall-teams')]);
  await b(h, /^Start the clock/).click(); await b(box(h), 'Start', true).click(); for (const n of names) await P[n].waitForURL('**/terminal'); await P.Lyra.waitForTimeout(1200);
  await shot(P.Lyra, 'hub-stories', [P.Lyra.locator('.door .btn.primary').first(), P.Lyra.locator('.door .door-line').last(), b(P.Lyra, 'Ask for your host'), P.Lyra.getByRole('link', { name: 'My statistics' }), P.Lyra.locator('.bar .clock, .bar [class*=clock]').first()], [0, 0, 1280, 700]);
  const enter = async (n, g) => { const p = P[n]; await p.locator(`.door[data-era="${g}"] .btn.primary`).click(); await p.waitForURL(`**/play/${g}`); await p.locator('.briefing .btn.primary:not([disabled])').waitFor({ timeout: 240000 }); if (n === 'Helix') { await p.waitForTimeout(800); await shot(p, 'hub-briefing', [p.locator('.briefing video'), p.locator('.briefing .told > div'), b(p, 'Go in')], [0, 0, 1280, 660]); } await b(p, 'Go in').click(); await p.locator('.briefing').waitFor({ state: 'detached' }); await p.waitForTimeout(1200); };
  const press = (n, k) => P[n].frameLocator('iframe').locator(`[data-key="${k}"]`).first().click();
  await enter('Helix', 'cabinet-of-light'); await enter('Orion', 'decoherence'); await enter('Atlas', 'lost-city'); await enter('Nova', 'decoherence');
  for (const n of ['Orion', 'Nova']) { await press(n, 'take'); await P[n].waitForTimeout(900); await P[n].frameLocator('iframe').locator('body').press('Escape'); }
  await P.Atlas.frameLocator('iframe').locator('button', { hasText: 'Start the mission' }).first().click();
  await press('Helix', 'begin'); await P.Helix.waitForTimeout(1200); await press('Helix', 'skip').catch(() => {}); await P.Helix.waitForTimeout(2500); await press('Helix', 'enter'); await P.Helix.waitForTimeout(4000);
  { const p = P.Helix, f = p.frameLocator('iframe'); await shot(p, 'hub-play', [b(p, 'Save and return'), b(p, 'Ask for your host'), p.locator('.bar .clock, .bar [class*=clock]').first(), f.locator('[data-key="hint"]'), f.locator('[data-key="pause"]'), [1110, 60, 128, 50]]); }
  await press('Helix', 'room-plate'); await b(P.Orion, 'Ask for your host').click(); await h.waitForTimeout(4500);
  const row = h.locator('.teams > li').first(), nums = row.locator('.t-num');
  await shot(h, 'hub-desk', [h.locator('.controls .btn').first(), b(h, /^Next hint for all/), h.locator('.tabs'), row.locator('.t-name'), row.locator('.t-where'), nums.nth(0), nums.nth(1), [nums.nth(2), nums.nth(3)], b(h, /^I am coming/)], [0, 0, 1280, 520]);
  await b(h, /^I am coming/).click(); await b(h, /^Next hint for all/).click(); await h.locator('.would').first().waitFor(); await h.waitForTimeout(500);
  await shot(h, 'hub-hint', [h.locator('.would').first(), h.locator('.skipped'), b(h, /^Send (to|it)/)]);
  await b(h, /^Send (to|it)/).click();
  if (!await P.Orion.locator('.slip.clue').waitFor({ timeout: 12000 }).then(() => true, () => false)) { if (await b(h, 'Look again').count()) { await b(h, 'Look again').click(); await h.waitForTimeout(800); await b(h, /^Send (to|it)/).click(); } await P.Orion.locator('.slip.clue').waitFor(); }
  await P.Orion.waitForTimeout(600);
  // Players can see where the host's clue appears without reading an unearned hint.
  await shot(P.Orion, 'hub-clue', [P.Orion.locator('.slip.clue'), b(P.Orion, 'Put away')], undefined, [P.Orion.locator('.slip.clue p:not(.fine)')]);
  await b(h, 'Back to the room').click(); await h.setViewportSize({ width: 1280, height: 1800 }); await h.locator('.team-open').first().click(); await h.waitForTimeout(3600); const side = h.locator('.side'), end = await b(side, 'Take them out').boundingBox();
  await shot(h, 'hub-team', [side.locator('section').nth(0), side.locator('section').nth(1), side.locator('form'), b(side, 'Move them to another laptop'), b(side, 'Take them out')], [820, 160, 460, end.y + end.height + 24 - 160]);
  await b(side, 'Close', true).click(); await h.setViewportSize({ width: 1280, height: 720 });
  await shot(wall, 'hub-wall', [wall.locator('.huge'), wall.locator('.wall-teams')]);
  await b(h, 'End', true).click(); await b(h, 'End it for everybody').click(); await h.locator('.report').waitFor(); await h.waitForTimeout(900);
  await shot(h, 'hub-report', [h.getByRole('link', { name: 'Download results' }), h.getByRole('link', { name: 'Download details' }), h.locator('.report table').first()], [0, 0, 1280, 640]);
}

// ---------------------------------------------------------------- the offline games. Each picture sets up its own moment with the game's own state
const TOLD = 'S.started=S.told.gate=S.told.door=S.told.hall=true;';
/** Opens a Cabinet and stands it still at one place. state runs before the move there and after runs behind it. */
const cabinet = U => async (scene, state = '', after = '') => {
  const p = await page(1280, 800); await p.goto(U); await p.waitForFunction('typeof GAME!=="undefined"&&GAME.ready===true', null, { timeout: 240000 });
  if (scene) await p.evaluate(`(()=>{GAME.halt();const S=GAME.S,E=ENGINE;S.frozen=true;${TOLD}${state} GAME.tell();CABINET3D.cue("board");GAME.go("${scene}",{cut:true,force:true});${after} CABINET3D.redraw()})()`);
  await p.waitForTimeout(2200); return p;
};
if (want('cabinet')) {
  const at = cabinet(file('The Cabinet of Light/developer/html/cabinet-of-light.html')), THREE = "for(const b of ['tubes','filters','plate'])Object.assign(S.drawers[b],{open:true,taken:true});";
  const BARE = THREE + "S.bare=true;CABINET3D.cue('bare');", ALL = "for(const b of ENGINE.BENCHES)Object.assign(S.drawers[b],{open:true,taken:true});S.bare=true;CABINET3D.cue('bare');";
  const CLOUD = '{let z=1927;const r=()=>(z=z*16807%2147483647)/2147483647;Object.assign(S.slits,{gun:0,a:true,b:true,lamp:3});GAME.screen.wipe();for(let i=0;i<3000;i++)GAME.screen.add(ENGINE.land(S.slits,r));}';
  let p = await at(); await shot(p, 'c-title', [key(p, 'begin')]);
  p = await at('hall', ''); await shot(p, 'c-hall', [[key(p, 'room-hall'), key(p, 'room-cabinet')], key(p, 'hint'), key(p, 'pause'), [1110, 10, 134, 50], key(p, 'pin-tubes')]);
  await key(p, 'hint').click(); await p.waitForTimeout(900); await shot(p, 'c-hint-window'); await p.keyboard.press('Escape'); await p.waitForTimeout(500); await key(p, 'pause').click(); await p.waitForTimeout(900); await shot(p, 'c-pause-window');
  p = await at('tubes', "Object.assign(S.tubes,{held:'neon',coil:true});"); await shot(p, 'c-tubes', [key(p, 'pin-tube:third'), key(p, 'pin-coil'), key(p, 'pin-eye'), key(p, 'open'), key(p, 'tab-atlas'), [866, 610, 366, 152]]);
  p = await at('filters', ''); await shot(p, 'c-filters', [key(p, 'pin-loose'), key(p, 'pin-place:middle-f'), key(p, 'turn'), key(p, 'pin-window'), key(p, 'tab-table')]);
  p = await at('plate', "Object.assign(S.plate,{filter:'red',bright:5});"); await shot(p, 'c-plate', [[key(p, 'pin-filter:orange-f'), key(p, 'pin-filter:violet-f')], key(p, 'bright'), key(p, 'pin-meter')]);
  p = await at('slits', BARE + CLOUD); await shot(p, 'c-slits', [[866, 156, 366, 420], key(p, 'pin-watch'), key(p, 'pin-screen'), key(p, 'pin-wipe-f'), key(p, 'pin-gun')]);
  p = await at('cabinet', ALL); await shot(p, 'c-cabinet', [[858, 220, 384, 512], [key(p, 'pin-dial:0'), key(p, 'pin-dial:3-f')], key(p, 'pin-pull-f')]);
}
if (want('cabinet2')) {
  const at = cabinet(file('The Cabinet of Light II/developer/html/cabinet-of-light-ii.html')), column = (p, n) => [p.locator(`.tests tr:first-child th:nth-child(${n})`), p.locator(`.tests tr:last-child td:nth-child(${n})`)];
  // a glass that sends the light through its middle, and then one that makes the ring
  const THICK = '[[110,0],[165,0],[158,60],[140,120],[112,178]]', RING = '[[110,0],[125,0],[146,67],[160,122],[162,157],[140,178],[110,178]]';
  let p = await at(); await shot(p, 'c2-title', [key(p, 'begin')]);
  p = await at('dg', 'S.dg.gun=true;for(let a=5;a<=67.5;a+=.5){S.dg.angle=a;E.swing(S.dg);}', 'GAME.tabTo("strip");');
  await shot(p, 'c2-nickel', [key(p, 'pin-gun'), p.locator('#rail'), p.locator('canvas.meter'), key(p, 'pin-slate'), p.locator('canvas.strip'), p.locator('#plate')]);
  p = await at('helium', 'Object.assign(S.helium,{coil:true,ring:0,looked:true});while(E.blur(S.helium.ring)>E.SHARP&&S.helium.ring<100)S.helium.ring++;', 'GAME.tabTo("sum");');
  await shot(p, 'c2-helium', [key(p, 'pin-coil'), p.locator('#rail'), key(p, 'pin-board'), p.locator('#formula')]);
  p = await at('photo', 'Object.assign(S.photo,{lamp:true,candle:true,x:.5});');
  await shot(p, 'c2-quartz', [[key(p, 'pin-lamp'), key(p, 'pin-candle'), key(p, 'pin-curtain')], key(p, 'pin-contacts-f'), p.locator('#rail'), key(p, 'pin-box')]);
  p = await at('lens.close', `S.lens.shapes=[${THICK}];E.light(S);S.lens.shapes=[${RING}];GAME.rays=E.light(S).rays;`, 'GAME.tabTo("tests");');
  const g = await p.locator('canvas.glass').boundingBox();
  await shot(p, 'c2-lens', [p.locator('canvas.glass'), key(p, 'light'), [...column(p, 3), ...column(p, 4)], [g.x + .915 * g.width, g.y + 8, .075 * g.width, g.height - 16]]);
  p = await at('cabinet', 'for(const b of E.BENCHES)Object.assign(S.drawers[b],{open:true,taken:true});');
  await shot(p, 'c2-cabinet', [[key(p, 'pin-dial:0'), key(p, 'pin-dial:3-f')], p.locator('.leaves'), key(p, 'pin-pull-f')]);
}
if (want('decoherence')) {
  const crew = readFileSync(path.join(TOP, 'Decoherence/developer/behind-the-scenes/games/decoherence/tests/crew.py'), 'utf8'), REACH = /REACH\s*=\s*r?"""([\s\S]*?)"""/.exec(crew)[1], p = await page(1280, 800);
  await p.goto(file('Decoherence/developer/html/decoherence.html')); await p.waitForTimeout(6000); await shot(p, 'd-title', [key(p, 'take')]);
  const at = async n => { await p.evaluate(`(${REACH})(${JSON.stringify(n)})`); await p.evaluate("(()=>{GAME.ui.open='-';GAME.render()})()"); await p.waitForTimeout(2800); };
  await at('store'); await shot(p, 'd-store', [[key(p, 'job28'), key(p, 'job32')], [key(p, 'limit28'), key(p, 'limit32')], [key(p, 'request16'), key(p, 'request16384')], key(p, 'testStore'), key(p, 'evidence')]);
  await at('bridge'); await shot(p, 'd-bridge', [[key(p, 'f00'), key(p, 'f41')], [493, 590, 730, 122], key(p, 'testBridge')]);
  await at('measure'); await shot(p, 'd-measure', [key(p, 'seeY'), key(p, 'seeP'), key(p, 'overlay')]);
  await at('explain'); await shot(p, 'd-explain', [[488, 408, 738, 166], p.getByRole('button', { name: 'Commit all three' })], [0, 0, 1280, 710]);
  await at('count'); await shot(p, 'd-count', [key(p, 'look0'), [key(p, 'less0'), key(p, 'more4')], [key(p, 'bookingsame'), key(p, 'bookingalternating')], key(p, 'sign')]);
}
if (want('lostcity')) {
  const U = file('The Lost City/developer/html/lost-city.html'), LAB = 'S.tray=0;GAME.go("lab");', HALL = 'S.gate=S.hall.seen=true;', AWAKE = HALL + 'S.arch.woke=S.hall.survey=true;S.arch.in=GAME.E.archiveTruth();', OPEN = AWAKE + 'S.seal.box=S.seal.broken=S.shift.seen=true;', RESTORE = OPEN + 'Object.assign(S.shift,{pick:GAME.E.suspects(),view:"restore"});', DONE = RESTORE + 'Object.assign(S.shift,{flip:{c:true,d:false},fault:"mira"});S.shift.restored=true;';
  const at = async (state, height = 800) => { const p = await page(1280, height); await p.goto(U); if (state) await p.evaluate(`(()=>{const S=GAME.S;S.started=S.frozen=true;S.remaining=2700;${state} GAME.render()})()`); await p.waitForTimeout(7000); return p; };
  let p = await at(null, 900); await shot(p, 'l-title', [key(p, 'begin')]);
  p = await at(LAB, 2100); await shot(p, 'l-lab', [[key(p, 'tray0'), key(p, 'tray3')], [38, 594, 670, 756], [key(p, 'fwA'), key(p, 'fwD')], [key(p, 'cpl00'), key(p, 'cpl51')], [key(p, 'svcclassical'), key(p, 'svcquantum')], key(p, 'run')], [20, 474, 1240, 890]);
  await shot(p, 'l-doorway', [p.locator('.catalogue'), p.locator('.nightlog'), [key(p, 'dial0'), key(p, 'dial3')], key(p, 'pull')], [20, 1362, 1240, 606]);
  p = await at(HALL + 'GAME.go("chamber");', 1500); await shot(p, 'l-hall', [[key(p, 'worda'), key(p, 'wordb')], key(p, 'wake')], [20, 220, 1240, 1200]);
  p = await at(AWAKE + 'S.seal.box=true;GAME.go("chamber");', 4300); const seal = await p.locator('.seal-box').boundingBox();
  await shot(p, 'l-seal', [p.locator('.seal-tiles'), p.locator('.seal-roll'), key(p, 'look'), key(p, 'sealin'), key(p, 'breakSeal')], [50, seal.y + 560, 1180, seal.height - 540]);
  p = await at(RESTORE + 'GAME.go("shift");', 1700); await shot(p, 'l-restore', [[key(p, 'scanPick-arun'), key(p, 'scanPick-sol')], p.locator('button', { hasText: 'Turn over' }).first(), p.locator('button', { hasText: 'Turn over' }).nth(1), p.getByRole('button', { name: 'Submit reconstruction' })], [20, 335, 1240, 1200]);
  p = await at(DONE + "S.arch.sized=true;S.shift.view='tune';GAME.go('shift');", 800); await shot(p, 'l-tune', [[key(p, 'regminus'), key(p, 'regplus')], [key(p, 'turnsminus'), key(p, 'slide')], [key(p, 'samplesminus'), key(p, 'samplesplus')], key(p, 'tuneTest'), key(p, 'tuneRun')]);
  p = await at(DONE + 'S.arch.sized=S.shift.farewell=true;S.shift.view="record";S.slip={ok:true,kind:"found",via:"grover",address:GAME.E.ADDRESS,words:GAME.E.trueWords(),reg:40,turns:820000,samples:8};GAME.go("door");', 1500); await shot(p, 'l-door', [[40, 640, 1200, 262], p.getByRole('button', { name: 'Open the door' })], [20, 630, 1240, 850]);
}
await br.close();
writeFileSync(BOOK, JSON.stringify(marks, null, 1));
writeFileSync(path.join(OUT, 'marks.tex'), '% Written by take_figures.mjs. Left, top, right and bottom of every numbered box, as shares of its picture.\n' + Object.entries(marks).map(([n, l]) => `\\marksof{${n}}{${l.map((m, i) => `\\markbox{${i + 1}}{${m[0]}}{${m[1]}}{${m[2]}}{${m[3]}}`).join('')}}`).join('\n') + '\n');
