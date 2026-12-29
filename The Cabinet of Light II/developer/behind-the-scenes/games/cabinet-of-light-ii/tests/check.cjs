// Logic checks for The Cabinet of Light II, edition 1.0. Run from the game's folder: node tests/check.cjs
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..');
const E = require(path.join(root, 'src/engine.js'));
const C = require(path.join(root, 'src/content.js'));
const GAME = JSON.parse(fs.readFileSync(path.join(root, 'game.json'), 'utf8'));
let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };
const near = (a, b, tol, msg) => ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);
const random = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const fresh = scene => Object.assign(E.fresh(), {started: true, scene});
const range = (a, b, step) => Array.from({length: Math.round((b - a) / step) + 1}, (_, i) => +(a + i * step).toFixed(6));

// 1. Bench I: five bumps up to 54 degrees whatever the beam, the slate leads to the second line, and only a fair swing counts.
[8.9, 18.0, 27.6, 38.1, 50.5].forEach((a, i) => near(E.PEAKS[i], a, 0.05, `bump ${i + 1} stands in its place`));
ok(E.PEAKS.filter(a => a < E.END).length === E.MARKS.dg && E.PEAKS.some(a => a > E.END + 10), 'five bumps stand before 54 degrees and one stands well behind it');
ok(E.PARTS.reduce((a, b) => a + b, 0) === 10 && E.SCRATCHES.every((a, i) => a === 18 * E.PARTS.slice(0, i + 1).reduce((x, y) => x + y, 0)), 'the slate cuts the half circle into ten parts of 18 degrees, and the scratches stand where it says');
ok(E.SCRATCHES.indexOf(E.END) === 1, 'the second line stands at 54 degrees');
const tops = (d, to) => { // the bumps on the strip, counted as an eye does: a top that stands at least two in a hundred above both of its sides
  const v = range(5, to, 0.5).map(angle => Math.round(100 * E.needle({...d, angle})));
  let n = 0, low = v[0], high = v[0], up = true;
  for (const x of v) { if (up) { if (x > high) high = x; if (high - x >= 2) { if (high - low >= 2) n++; up = false; low = x; } } else { if (x < low) low = x; if (x - low >= 2) { up = true; high = x; } } }
  return n;
};
for (const beam of [40, 60, 80, 100]) for (const reach of [2.6, 3, 3.4, 3.6]) ok(tops({gun: true, beam, reach}, E.END) === 5, `five bumps can be counted at beam ${beam} and distance ${reach}`);
for (const angle of [9, 30, 50, 90, 140]) {
  const at = o => E.needle({gun: true, beam: 60, reach: 3, angle, ...o});
  ok(at({reach: 1}) >= at({reach: 2}) && at({reach: 2}) >= at({reach: 3.6}), `the needle never falls when the cup comes closer (${angle})`);
  ok(at({beam: 100}) >= at({beam: 20}), `and never when the beam gets stronger (${angle})`);
  ok(at({gun: false}) === 0, `without the gun it rests (${angle})`);
}
const swing = (s, list, reach) => { for (const a of list) { s.dg.angle = a; s.dg.reach = typeof reach === 'function' ? reach(a) : reach; E.notice(s, 'dg'); } };
{
  let s = fresh('dg'); swing(s, range(5, 60, 0.5), 3); ok(!s.dg.seen && !Object.keys(s.dg.swept).length && s.dg.trace.every(v => v === null), 'a swing with the gun off shows nothing and draws nothing');
  s = fresh('dg'); s.dg.gun = true; swing(s, range(5, 60, 0.5), 3); ok(s.dg.seen, 'a swing over the whole piece at one distance frees the drawer');
  const line = JSON.stringify(s.dg.trace); s.dg.gun = false; swing(s, range(60, 5, -0.5).length ? range(5, 60, 0.5).reverse() : [], 3); ok(JSON.stringify(s.dg.trace) === line, 'the strip keeps its line when the gun is off');
  ok(E.stepAt(s, 'dg') === 'dg.count', 'then the hint is about counting');
  s = fresh('dg'); s.dg.gun = true; swing(s, range(5, 60, 0.5), a => 1.2 + a / 25); ok(!s.dg.seen && E.stepAt(s, 'dg') === 'dg.swing', 'a swing whose distance changes on the way does not');
  s = fresh('dg'); s.dg.gun = true; swing(s, range(5, 30, 0.5), 3); ok(!s.dg.seen, 'half of the piece is not enough'); swing(s, range(30, 56, 0.5), 3); ok(s.dg.seen, 'and the other half completes it');
  s = fresh('dg'); s.dg.gun = true; swing(s, [5, 60], 3); ok(!s.dg.seen && s.dg.trace[60] === null, 'a cup that is thrown across has read nothing on the way');
  s = fresh('dg'); s.dg.gun = true; swing(s, range(5, 60, 0.5).reverse(), 2.8); ok(s.dg.seen, 'the swing counts in the other direction as well');
}

// 2. Bench II: the lines are those of helium with one electron, and only level 6 fits what the board shows.
[656.02, 541.16, 485.94].forEach((nm, i) => near(E.LINES[i][0], nm, 0.005, `line ${i + 1} stands in its place`));
ok(E.LINES.every(([nm], i) => !i || nm < E.LINES[i - 1][0]) && E.LINES.every(([nm]) => nm > E.RULE[0] && nm < E.RULE[1]), 'every line stands on the scale, and each one starts one level higher than the one before');
near(E.LINES[1][0] / E.LINES[0][0], 0.825, 0.0005, 'green divided by red'); near(E.share(6), 0.825, 0.0005, 'the formula with 6 and 7');
for (const red of [-4, 0, 4]) for (const green of [-4, 0, 4]) {
  const read = (E.LINES[1][0] + green) / (E.LINES[0][0] + red), best = range(5, 14, 1).sort((a, b) => Math.abs(E.share(a) - read) - Math.abs(E.share(b) - read))[0];
  ok(best === E.MARKS.helium, `readings that are ${red} and ${green} nanometres out still lead to level 6`);
  const third = (E.LINES[2][0]) / (E.LINES[0][0] + red); ok(Math.abs(E.share(6, 8) - third) < 0.01 && Math.abs(E.share(7, 9) - third) > 0.05, `and the third line agrees with it (${red}, ${green})`);
}
near(E.LINES[0][0], 656.3, 0.6, 'the red line stands where hydrogen has one, which is the trap of this bench');
{
  const gap = E.LINES[1][0] - E.LINES[2][0], s = fresh('helium');
  ok(E.blur(E.FOCUS) < E.SHARP && E.blur(s.helium.ring) > 15 && E.blur(E.FOCUS) < gap / 10, 'the lines are smeared at first and thin where the ring stands right');
  E.notice(s, 'helium'); ok(!s.helium.looked && E.stepAt(s, 'helium') === 'helium.light', 'a dark board shows nothing');
  s.helium.coil = true; E.notice(s, 'helium'); ok(s.helium.looked && !s.helium.seen && E.stepAt(s, 'helium') === 'helium.focus', 'smears do not count');
  s.helium.ring = E.FOCUS; E.notice(s, 'helium'); ok(s.helium.seen && E.stepAt(s, 'helium') === 'helium.level', 'sharp lines free the drawer');
}

// 3. Bench III: nothing that one can see moves the blind. The yard lifts it a little, the sparks all the way.
const rail = range(E.RAIL.lo, E.RAIL.hi, 0.02), bulb = o => ({lamp: false, candle: false, curtain: false, apart: false, x: 0, ...o});
for (const lamp of [false, true]) for (const candle of [false, true]) for (const curtain of [false, true]) for (const apart of [false, true]) {
  const p = bulb({lamp, candle, curtain, apart}), seen = rail.filter(x => E.colour(x) > 385), name = `lamp ${lamp}, candle ${candle}, curtain ${curtain}, apart ${apart}`;
  ok(seen.every(x => E.blind({...p, x}) === 0), `no colour one can see moves the blind (${name})`);
  const top = Math.max(...rail.map(x => E.blind({...p, x}))), spark = lamp && apart;
  near(top, spark ? 1 : curtain ? 0.25 : 0, 1e-9, `the most this light can do (${name})`);
}
ok(rail.filter(x => E.blind(bulb({lamp: true, apart: true, x})) >= E.WIDE).length > 25, 'the place for the sparks is wide enough to be found by hand');
ok(rail.some(x => E.blind(bulb({curtain: true, x})) >= E.GLIMPSE && E.blind(bulb({lamp: true, apart: true, x})) >= E.WIDE), 'where the yard lifts the blind a little, the sparks lift it all the way');
{
  const s = fresh('photo'); Object.assign(s.photo, {candle: true, lamp: true, x: -1}); E.notice(s, 'photo'); ok(!s.photo.seen && E.stepAt(s, 'photo') === 'photo.beyond', 'bright light shows nothing');
  Object.assign(s.photo, {curtain: true, x: 1}); E.notice(s, 'photo'); ok(s.photo.seen && E.stepAt(s, 'photo') === 'photo.more', 'a glimpse frees the drawer, and the hint says that there is more to see');
  s.photo.apart = true; E.notice(s, 'photo'); ok(E.stepAt(s, 'photo') === 'photo.read', 'the sparks show the whole card');
}

// 4. Bench IV: the two glasses that pass, the one that does not, and no reading that says more than the box.
const A = [[110, 0], [125, 0], [146, 67], [160, 122], [162, 157], [150, 178], [110, 178]], B = [[110, 0], [120, 0], [143, 50], [157, 105], [162, 155], [155, 180], [110, 180]], SLAB = [[110, 0], [160, 0], [160, 175], [110, 175]];
for (const [name, P, r, w, k, pass] of [['the first glass', A, 29.61, 7.4, 85.3, true], ['the second glass', B, 29.69, 5.78, 88.61, true], ['upright sides', SLAB, 19.99, 14.13, 24.9, false]]) {
  const q = E.shine([P]); near(q.radius, r, 0.005, `${name}, how far out`); near(q.width, w, 0.005, `${name}, how wide`); near(q.share * 100, k, 0.005, `${name}, how much`); ok(q.pass === pass, `${name} ${pass ? 'passes' : 'does not pass'}`);
}
const lit = (radius, width, share) => E.judge({radius, width, share}).pass;
ok(lit(26, 9, 0.6) && lit(36, 9, 0.6), 'the limits belong to what passes');
ok(!lit(25.999, 5, 0.9) && !lit(36.001, 5, 0.9) && !lit(30, 9.001, 0.9) && !lit(30, 5, 0.5999), 'a hair beyond any of them does not');
for (const [r, w, k] of [[25.999, 9.001, 0.5999], [36.001, 9.04, 0.596], [25.96, 9.0001, 0.59999], [26, 9, 0.6], [36, 8.96, 0.604], [31.04, 0.04, 0.996]]) {
  const f = E.fits({radius: r, width: w, share: k}), s = E.shown({radius: r, width: w, share: k});
  ok((+s.radius >= 26 && +s.radius <= 36) === f.radius && (+s.width <= 9) === f.width && (+s.share >= 60) === f.share, `the figures on the paper never say more than the box (${r}, ${w}, ${k} as ${s.radius}, ${s.width}, ${s.share})`);
}
{
  const r = random(11); let passed = 0, tried = 0;
  for (let i = 0; i < 400; i++) {
    const t = 60 + r() * 60, P = [[110, 0], [110 + 10 + r() * 30, 0], [110 + 20 + r() * 40, 40 + r() * 50], [110 + 20 + r() * 50, 100 + r() * 70], [110, 100 + r() * 80]].map(([x, y]) => [Math.round(x), Math.round(Math.min(y, E.FRAME.TOP))]);
    if (Object.keys(E.faults([P])).length) continue;
    tried++; const q = E.shine([P]), f = E.fits(q), s = E.shown(q);
    assert.ok((+s.radius >= 26 && +s.radius <= 36) === f.radius && (+s.width <= 9) === f.width && (+s.share >= 60) === f.share && q.pass === (f.radius && f.width && f.share), `glass ${JSON.stringify(P)}`);
    if (q.pass) passed++;
  }
  ok(tried > 200, `the paper and the box agreed on ${tried} glasses drawn at random, ${passed} of them passed`);
}
{
  const f = s => Object.values(E.faults(s));
  ok(f([[[100, 0], [140, 0], [101, 60], [140, 61]]]).join() === 'cross' && f([[[100, 10], [140, 60], [140, 10], [100, 60]]]).join() === 'cross', 'an edge that crosses itself is refused, also when its two halves cancel each other');
  ok(f([[[100, 0], [140, 0], [120, 1]]]).includes('thin'), 'a sliver is refused'); ok(f([A, SLAB]).includes('overlap'), 'two pieces in one place are refused'); ok(!f([A]).length && !f([A, [[300, 0], [330, 0], [330, 60], [300, 60]]]).length, 'one piece or two apart are fine');
  ok(E.sound([A, B]) && !E.sound([[[110, 0], [120, 0]]]) && !E.sound([Array(E.CORNERS + 1).fill([110, 10])]) && !E.sound(Array(E.PIECES + 1).fill(A)) && !E.sound([[[110, 0], [9999, 0], [120, 50]]]) && !E.sound('x'), 'a saved glass that cannot stand in the frame is not taken');
  const s = fresh('lens'); ok(E.light(s) === null && s.lens.count === 0, 'without a glass the lantern costs no test'); ok(E.stepAt(s, 'lens') === 'lens.draw', 'the first hint is about drawing');
  s.lens.shapes = [SLAB]; E.light(s); ok(!s.lens.seen && !E.glows(s) && E.stepAt(s, 'lens') === 'lens.ring', 'upright sides light the lantern and not the window');
  s.lens.shapes = [A]; E.light(s); ok(s.lens.seen && E.glows(s) && s.lens.tests.length === 2 && s.lens.tests[0].radius < 20 && E.stepAt(s, 'lens') === 'lens.read', 'the glass that fits lights it, and the last two tests stand side by side');
  s.lens.shapes = [SLAB]; E.light(s); ok(!E.glows(s) && s.lens.tests.length === 2 && JSON.stringify(s.lens.best.shapes) === JSON.stringify([A]) && s.lens.count === 3, 'the best glass is kept when a worse one follows');
}

// 5. The drawers and the lock: every order of the benches, with every mistake.
const show = {dg(s) { s.dg.gun = true; swing(s, range(5, 60, 0.5), 3); }, helium(s) { Object.assign(s.helium, {coil: true, ring: E.FOCUS}); E.notice(s, 'helium'); }, photo(s) { Object.assign(s.photo, {lamp: true, apart: true, x: 1.4}); E.notice(s, 'photo'); }, lens(s) { s.lens.shapes = [A]; E.light(s); }};
const orders = l => (l.length < 2 ? [l] : l.flatMap((x, i) => orders([...l.slice(0, i), ...l.slice(i + 1)]).map(r => [x, ...r])));
ok(orders(E.BENCHES).length === 24, 'there are 24 orders');
for (const list of orders(E.BENCHES)) {
  const s = fresh('hall');
  for (const [i, b] of list.entries()) {
    s.scene = b; s.drawers[b].dial = E.MARKS[b];
    assert.ok(E.tryDrawer(s, b) === 'fast' && !s.drawers[b].open && !s.drawers[b].wrong.length, 'the right mark opens nothing before the bench has shown it, and costs nothing');
    show[b](s); s.drawers[b].dial = (E.MARKS[b] + 1) % E.size(b); assert.ok(E.tryDrawer(s, b) === 'wrong' && E.firstWrong(s, b).n === E.face(b, s.drawers[b].dial), 'a wrong mark is remembered');
    assert.ok(E.pull(s) === 'fast' && s.cabinet.pulls === 0, 'the lever does not move before the last drawer');
    s.drawers[b].dial = E.MARKS[b]; assert.ok(E.tryDrawer(s, b) === 'open' && !E.firstWrong(s, b) && E.tryDrawer(s, b) === 'open' && s.order.length === i + 1, 'the right one opens it, once');
    assert.ok(E.found(s).length === i + 1 && E.allFound(s) === (i === 3), 'the drawers are counted');
  }
  s.scene = 'cabinet'; s.cabinet.dials = list.map(b => E.MARKS[b]); const right = list.join() === E.BENCHES.join(); if (!right) assert.ok(E.pull(s) === 'wrong' && s.cabinet.caught < 4 && !s.cabinet.open, 'the order in which the drawers were opened is not the order of the lock');
  s.cabinet.dials = [...E.CODE]; assert.ok(E.pull(s) === 'open' && s.cabinet.pulls === (right ? 1 : 2) && E.pull(s) === 'open' && s.cabinet.pulls === (right ? 1 : 2), 'the marks in the order of the benches open it, and a second pull changes nothing');
  ok(s.cabinet.open && s.order.join() === list.join(), `the game can be finished in the order ${list.join(', ')}`);
}
ok(E.CODE.map((d, i) => E.face(E.BENCHES[i], d)).join('') === '56AS', 'the lock is 5 6 A S');
{
  const s = fresh('cabinet'); for (const b of E.BENCHES) { show[b](s); s.drawers[b].dial = E.MARKS[b]; E.tryDrawer(s, b); }
  for (const [dials, n] of [[[6, 5, 18, 0], 0], [[5, 5, 18, 0], 1], [[5, 6, 18, 0], 2], [[5, 6, 0, 0], 3]]) { s.cabinet.dials = dials; ok(E.pull(s) === 'wrong' && s.cabinet.caught === n, `the lever tells how many have caught (${n})`); }
}
for (const [b, text, want] of [['dg', '5', 5], ['dg', ' 5 ', 5], ['dg', 'S', null], ['dg', '5.', null], ['dg', '55', null], ['dg', 'five', null], ['helium', '6', 6], ['photo', 'A', 0], ['photo', 'a', 0], ['photo', '∀', 0], ['photo', 'V', 21], ['photo', '4', null], ['lens', 's', 18], ['lens', '5', null], ['lens', 'S.', null], ['lens', 'SS', null], ['lens', '', null], ['lens', '-', null], ['dg', 'O', null], ['photo', '0', null], ['photo', '1', null], ['dg', 'l', null]])
  ok(E.read(b, text) === want, `typed on the dial of ${b}: ${JSON.stringify(text)} gives ${want}`);
ok(E.BENCHES.every(b => E.KIND[b] === (/[0-9]/.test(E.face(b, E.MARKS[b])) ? 'number' : 'letter')) && E.size('dg') === 10 && E.size('lens') === 26, 'two wheels carry numbers and two carry letters');

// 6. Hints: three for every step, a warning and a report for every bench, and none of them says too much.
const STEPS = GAME.stages.flatMap(s => s.hintSteps);
ok(STEPS.length === 14 && STEPS.slice().sort().join() === Object.keys(C.hints.steps).sort().join(), 'game.json names each of the 14 hint steps once');
for (const k of STEPS) {
  const h = C.hints.steps[k], bench = k.split('.')[0], text = h.tiers.join(' ').toLowerCase();
  ok(h.name && h.tiers.length === 3, `three hints for ${k}`);
  ok(new Set(h.tiers).size === 3 && h.tiers.every(t => /[.?]$/.test(t)), `the hints for ${k} are three whole texts`);
  if (bench === 'dg') ok(!/\bfive\b|\b5\b|the second line stands|\b18\b/.test(text), `${k} does not give the number or the line`);
  if (bench === 'helium') ok(!/\bsix\b|\b6\b|0\.8/.test(text), `${k} does not give the level`);
  if (bench === 'photo') ok(!/ultraviolet|\bspark|contacts|letter a\b|upside/.test(text), `${k} does not name the light or the letter`);
  if (bench === 'lens') ok(!/letter s\b|thickest at|\b\d+ millimetres/.test(text), `${k} does not give a glass or the letter`);
  if (bench === 'cabinet') ok(!/5 6 a s/.test(text), `${k} does not give the marks`);
}
for (const b of [...E.BENCHES, 'cabinet']) {
  const [text, clue] = C.hints.wrong[b](b === 'cabinet' ? 2 : '3'), s = E.fresh();
  ok(text && clue, `a warning for ${b}`);
  ok(C.hints.report[b](s).every(t => /\.$/.test(t) && !/undefined|null|NaN/.test(t)), `a report for ${b} at the start of the game`);
  if (b !== 'cabinet') { show[b](s); ok(C.hints.report[b](s).every(t => /\.$/.test(t) && !/undefined|null|NaN/.test(t)) && C.hints.report[b](s).join() !== C.hints.report[b](E.fresh()).join(), `and another one when ${b} has shown its evidence`); }
}
{
  const s = fresh('hall'); ok(E.hintStep(s).bench === 'dg', 'in the workshop a hint is about the first bench that is still shut'); s.scene = 'photo.close'; ok(E.hintStep(s).bench === 'photo', 'and at a bench about that bench');
  for (const b of E.BENCHES) s.drawers[b].open = true; ok(E.hintStep(s).key === 'cabinet.order', 'when all four are open it is about the lock');
}

// 7. The words: nothing a player reads has a long dash, a middle dot, a semicolon or a colon, and nothing gives an answer away.
const flip = [[true], [false]], upTo = n => [...Array(n + 1).keys()].map(x => [x]);
// what the game hands to the lines that are put together while it runs
const GIVEN = {
  'hall.left': [[1], [2], [3]],
  'benches.dg.pins.gun': flip, 'benches.dg.pins.clamp': flip, 'benches.dg.rail.beamSay': [[10], [100]], 'benches.dg.rail.reachSay': [[0.9], [2], [2.8], [3.6]], 'benches.dg.rail.at': upTo(4), 'benches.dg.rail.on': upTo(3), 'benches.dg.say': [[0], [0.64], [1]],
  'benches.helium.pins.coil': flip, 'benches.helium.rail.ringSay': [[0], [63]], 'benches.helium.say': [[false, 2], [true, 1.5], [true, 9], [true, 80]],
  'benches.photo.pins.lamp': flip, 'benches.photo.pins.candle': flip, 'benches.photo.pins.curtain': flip, 'benches.photo.pins.contacts': flip, 'benches.photo.rail.xSay': range(E.RAIL.lo, E.RAIL.hi, 0.1).map(x => [E.colour(x)]), 'benches.photo.say': [[0], [0.25], [0.7], [1]],
  'benches.lens.tests.unit.radius': [['29.6']], 'benches.lens.tests.unit.width': [['7.4']], 'benches.lens.tests.unit.share': [['85']], 'benches.lens.corners.piece': [[1]], 'benches.lens.corners.along': [[1, 2]], 'benches.lens.corners.up': [[1, 2]], 'benches.lens.corners.outSay': [[1, 2]],
  'benches.lens.frame.say': [[0, 'The window stays dark.'], [1, 'The window stays dark.'], [3, 'The window stays dark.']], 'benches.lens.say': flip,
  'drawer.cost': [[15]], 'drawer.wrong': [[15]], 'cabinet.from': [['I', '3']], 'cabinet.shut': [['I']], 'cabinet.dial': upTo(3), 'cabinet.cost': [[15]], 'cabinet.wrong': upTo(3).map(([n]) => [n, 15]),
  'end.time': [['1 minute', false], ['1 minute', true]], 'hints.ui.cost': [[30]], 'hints.ui.when': [['1 minute', false], ['1 minute', true]], 'hints.wrong.cabinet': upTo(3), 'props.from': [['I']]
};
const said = [];
(function walk(v, at) {
  if (typeof v === 'string') said.push([at, v]);
  else if (typeof v === 'function') {
    if (at.startsWith('hints.report')) return; // these want the state of a game, and part 6 has asked them
    const given = GIVEN[at] || (at.startsWith('hints.wrong') ? [['3']] : null);
    ok(given, `the check knows what ${at} is given`);
    for (const a of given) walk(v(...a), at);
  } else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, at ? `${at}.${k}` : k);
})(C, '');
for (const [at, text] of said) {
  ok(!/[\u2013\u2014\u00b7;:]/.test(text), `${at} has no long dash, middle dot, semicolon or colon: ${text}`);
  ok(!/undefined|null|NaN|\s{2,}| [.,?]/.test(text), `${at} is clean: ${text}`);
  ok(!/\b(gray|color|center|meters)\b/i.test(text), `${at} is British English`);
}
// the words before the end, without what a bench says when it has shown its card or its window
const before = said.filter(([at, t]) => !/^(end|hints)\b/.test(at) && !(at === 'benches.lens.say' && /glows/.test(t)) && at !== 'cabinet.from');
ok(!before.some(([, t]) => /\b(five|six) (bumps|times)|\blevel (six|6)\b|ultraviolet|\bis an? (A|S)\b|upside down/i.test(t)), 'nothing on the way names a mark or the light nobody sees');
ok(!before.some(([, t]) => /contacts? .*\b(blind|bulb)\b/i.test(t)), 'nobody says that the sparks lift the blind');
ok(said.filter(([at]) => /photo/.test(at)).every(([, t]) => !/behind glass/.test(t)) && /behind quartz/.test(C.benches.photo.note.join(' ')), 'the contacts stand behind quartz, which lets their light through');
const words = t => t.split(/\s+/).length, page = l => words(l.join(' '));
ok(page(C.dispatch.body) <= 125 && page(C.letter.text) <= 125, `the two letters stay short (${page(C.dispatch.body)} and ${page(C.letter.text)} words)`);
for (const b of E.BENCHES) { const n = page(C.benches[b].note); ok(n <= 125, `the note of ${b} is short enough to read at the bench (${n} words)`); }

// 8. The plan of the game and the files that go with it.
ok(GAME.clockMinutes * 60 === E.CLOCK && GAME.hintCostSeconds === E.HINT_COST, 'game.json and the engine agree on the clock and on the price of a hint');
const planned = GAME.stages.reduce((s, x) => s + x.plannedMinutes, 0);
ok(planned === 34 && planned < GAME.clockMinutes, `the planned minutes leave room for mistakes (${planned})`);
ok(GAME.stages.map(s => s.id).join() === [...E.BENCHES, 'cabinet'].join(), 'the stages are the four benches and the cabinet');
const first = path.join(root, '../../../../../The Cabinet of Light/developer/behind-the-scenes/games/cabinet-of-light');
if (fs.existsSync(first)) {
  const I = require(path.join(first, 'src/engine.js')), J = require(path.join(first, 'src/content.js'));
  ok(E.HINT_COST === I.HINT_COST && E.WRONG_COST === I.WRONG_COST && E.HINT_COST === 30 && E.WRONG_COST === 15, 'the prices are those of the first Cabinet, 30 for a hint and 15 for a wrong mark or a wrong pull');
  for (const [a, b, what] of [[C.pause, J.pause, 'pause window'], [C.hints.ui.title, J.hints.ui.title, 'title of the hint window'], [C.bar.hint + C.bar.pause + C.bar.late, J.bar.hint + J.bar.pause + J.bar.late, 'bar'], [C.end.again, J.end.again, 'last button']]) ok(JSON.stringify(a) === JSON.stringify(b), `both Cabinets have the same words in the ${what}`);
} else console.log('The first Cabinet is not beside this one, so its prices were not compared');
const html = f => fs.readFileSync(path.join(process.env.HTML || path.join(root, '../../../html'), f), 'utf8');
for (const f of [GAME.play, GAME.inspector]) ok(!/AudioContext|new Audio\b|<audio/.test(html(f)), `${f} makes no sound. Only the film in the slides does`);
// When a page that was opened as a file is loaded again, Safari takes a picture with an address for a stranger's and keeps the sheet it was painted on out of the 3D room
for (const f of ['charts.js', 'frame.js']) ok(!/new Image|\.src\s*=/.test(fs.readFileSync(path.join(root, 'src', f), 'utf8')), `${f} paints only with pictures made from their bytes`);
ok(!/DIRECTOR = |director-open \.|Answer \$|GLASSES = /.test(html(GAME.play)) && /DIRECTOR = /.test(html(GAME.inspector)), 'the players’ page carries nothing of the director’s desk');
ok(/QuestBridge/.test(html(GAME.play)) && !/QuestBridge\.connect/.test(html(GAME.inspector)), 'only the players’ page speaks to the event');
const folder = path.join(root, 'assets/stills'), list = path.join(folder, 'pins.json');
if (!fs.existsSync(list)) console.log('STILL MISSING: assets/stills/pins.json, so the still pictures were not checked');
else {
  const pins = JSON.parse(fs.readFileSync(list, 'utf8')), shots = ['out.street', 'hall', 'dg', 'dg.on', 'helium', 'helium.on', 'helium.sharp', 'photo', 'photo.lamp', 'photo.spark', 'photo.yard', 'photo.candle', 'lens', 'lens.lit', 'lens.glow', 'cabinet.locked', 'cabinet.lock', 'cabinet.open', 'morning', 'morning.named', 'last', 'last.named'];
  for (const n of shots) ok(pins[n] && fs.existsSync(path.join(folder, `${n}.jpg`)), `a still picture of ${n}`);
  ok(E.BENCHES.every(b => pins.hall.at[b]) && pins.hall.at.cabinet, 'every bench and the cabinet can be reached in the still picture of the workshop');
}
console.log(`${checks} checks passed`);
