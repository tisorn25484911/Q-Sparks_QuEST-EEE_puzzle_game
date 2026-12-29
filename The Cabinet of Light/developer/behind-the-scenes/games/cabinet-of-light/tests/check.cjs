// Logic checks for The Cabinet of Light I, edition 1.0. Run from the game's folder: node tests/check.cjs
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

// 1. Bench I: the third tube is the only gas of the atlas that fits what the eyepiece shows, and the drawer has its number.
const third = E.gas(E.TUBES.third);
ok(third.name === 'Helium' && third.n === E.DIGITS.tubes, 'the third tube is helium, number 2 in the atlas');
ok(new Set(E.GASES.map(g => g.n)).size === E.GASES.length, 'every gas in the atlas has a number of its own');
for (const g of E.GASES) {
  ok(g.lines.every(([nm, k]) => nm > 390 && nm < 710 && k > 0), `the lines of ${g.name} can be seen by eye`);
  ok(g.lines.every(([nm], i) => !i || nm > g.lines[i - 1][0]), `the lines of ${g.name} stand in order`);
  if (g === third) continue;
  // the brightest line may agree within what an eye can tell. The whole picture never does
  const far = third.lines.filter(([nm, k]) => k >= 100 && !g.lines.some(([x]) => Math.abs(x - nm) < 5));
  ok(far.length >= 1, `${g.name} lacks at least one bright line of helium (${far.map(l => l[0]).join(', ')})`);
}
const top = g => [...g.lines].sort((a, b) => b[1] - a[1])[0][0];
near(top(third), top(E.gas('sodium')), 3, 'helium and sodium share their brightest yellow, which is the trap of this bench');
const widest = E.blur(E.SHARP), gap = Math.min(...third.lines.slice(1).map(([nm], i) => nm - third.lines[i][0]));
ok(widest < gap && E.blur(8) > gap, `at opening ${E.SHARP} two lines of helium stand apart and at the opening the bench starts with they do not (${widest.toFixed(1)}, ${gap.toFixed(1)}, ${E.blur(8).toFixed(1)} nm)`);

// 2. Bench II: only the middle of the rail lets light through, 45 degrees is best, and the table of angles leads there.
const f = (place, x, turn) => ({place, x, turn});
ok(E.windowLight(f('table', E.PLACES.middle, 45)) === 0, 'with the loose filter on the table the window is dark');
for (let a = 0; a < 180; a += 5) {
  ok(E.windowLight(f('rail', E.PLACES.lamp, a)) === 0, `near the lamp the window stays dark at ${a} degrees`);
  ok(E.windowLight(f('rail', E.PLACES.window, a)) === 0, `near the window it stays dark at ${a} degrees`);
  const w = E.windowLight(f('rail', E.PLACES.middle, a));
  near(w, Math.sin(2 * a * Math.PI / 180) ** 2, 1e-9, `Malus for the middle at ${a} degrees`);
  ok((w >= E.BRIGHT) === ([40, 45, 50, 130, 135, 140].includes(a)), `the thin strokes can be read only near 45 degrees either way (${a})`);
}
near(E.through(f('rail', E.PLACES.middle, 45)), 1 / 8, 1e-12, 'one eighth of the light of the lamp gets through at best');
const inTable = a => E.TABLE.find(r => r[0] === a)[1], product = a => inTable(a) * inTable(90 - a) / 100;
ok(E.TABLE.every(([a]) => a === 45 || product(a) < product(45)), 'his table alone shows that 45 degrees is best');
ok(E.TABLE.every(([a, p]) => p === Math.round(100 * Math.cos(a * Math.PI / 180) ** 2)), 'his table follows the law of Malus');

// 3. Bench III: green is the last colour that works, whatever the lamp does.
const lamp = (filter, bright) => ({lamp: true, filter, bright}), works = x => E.current(lamp(x.id, 100)) > 0;
ok(E.FILTERS.map(x => x.id).join() === 'red,orange,yellow,green,blue,violet', 'the six filters stand in the order of the rainbow');
ok(E.FILTERS.filter(works).map(x => x.id).join() === 'green,blue,violet', 'green, blue and violet move the needle, the others never');
ok(E.filter('green').frame === E.DIGITS.plate && new Set(E.FILTERS.map(x => x.frame)).size === 6, 'the green frame carries the number of the drawer, and no other frame does');
for (const x of E.FILTERS) {
  for (const b of [5, 50, 100]) near(E.current(lamp(x.id, b)), E.current(lamp(x.id, 100)) * b / 100, 1e-9, `the current of ${x.id} follows the brightness at ${b}`);
  ok(E.current({...lamp(x.id, 100), lamp: false}) === 0, `no current with the lamp off, ${x.id}`);
}
ok(E.current(lamp(null, 100)) === E.SCALE && E.current(lamp(null, 5)) > 0 && E.FILTERS.every(f => E.current(lamp(f.id, 100)) < E.SCALE), 'a bare lamp holds every colour, so without a glass the needle swings to the end of its scale');
ok(E.current(lamp('green', 5)) < E.SEEN_CURRENT && E.current(lamp('green', 5)) > 0, 'in the light the bench starts with, green is easy to miss');

// 4. Bench IV: the lamp decides whether there are bands, and five of them stand between the wires.
function screen(q, n, seed) {
  const r = random(seed), at = new Array(125).fill(0);
  let seenA = 0, seenB = 0, off = 0;
  for (let i = 0; i < n; i++) {
    const e = E.land(q, r);
    if (Math.abs(e.u) > E.WIDE || Math.abs(e.v) > 1) off++;
    at[Math.min(124, Math.floor((e.u + E.WIDE) / (2 * E.WIDE) * 125))]++;
    if (e.seen === 'a') seenA++;
    if (e.seen === 'b') seenB++;
  }
  ok(!off, 'every electron lands on the screen');
  // how much darker the gaps are than the bands in the middle of the screen. Three narrow strips are added up, so even perfect bands stay below 1
  const near0 = x => { const i = Math.floor((x + E.WIDE) / (2 * E.WIDE) * 125); return at[i - 1] + at[i] + at[i + 1]; };
  const hi = [-2, -1, 0, 1, 2].reduce((s, x) => s + near0(x), 0), lo = [-1.5, -0.5, 0.5, 1.5].reduce((s, x) => s + near0(x), 0) * 5 / 4;
  return {contrast: (hi - lo) / (hi + lo), seen: (seenA + seenB) / n, seenA, seenB};
}
const both = lamp => ({a: true, b: true, lamp}), runs = [0, 1, 2, 3].map(l => screen(both(l), 20000, 7 + l));
ok(runs[0].contrast > 0.8 && runs[1].contrast > 0.55 && runs[1].contrast < runs[0].contrast && runs[2].contrast < runs[1].contrast && Math.abs(runs[3].contrast) < 0.05,
  `the more the lamp shows, the weaker the bands (${runs.map(r => r.contrast.toFixed(2)).join(', ')})`);
runs.forEach((r, l) => near(r.seen, E.LAMP[l], 0.02, `the lamp at ${l} shows its share of the electrons`));
near(runs[3].seenA / 20000, 0.5, 0.02, 'half of the electrons take slit A');
ok(Math.abs(screen({a: true, b: false, lamp: 0}, 20000, 3).contrast) < 0.12, 'one slit alone draws no bands');
ok(E.land({a: false, b: false, lamp: 0}) === null, 'with both shutters shut nothing lands');
const bright = []; for (let u = -Math.ceil(E.WIRES); u <= Math.ceil(E.WIRES); u++) if (Math.abs(u) < E.WIRES) bright.push(u);
ok(bright.length === E.DIGITS.slits, 'five bright bands stand between the wires');

// 5. The drawers and the lock, played through once with every mistake.
{
  const s = E.fresh(), m = {count: 0, contrast: 0};
  ok(E.tryDrawer(s, 'tubes') === 'fast', 'a drawer is held fast before the bench has shown anything');
  Object.assign(s.tubes, {held: 'third', coil: true, open: 8});
  E.notice(s, 'tubes', m); ok(!s.tubes.looked, 'the tube has to be looked at through the eyepiece');
  E.notice(s, 'tubes.close', m); ok(s.tubes.looked && !s.tubes.seen, 'blurred lines do not count');
  ok(E.hintStep({...s, scene: 'tubes'}, m).key === 'tubes.sharpen', 'the hint follows, sharpen');
  s.tubes.open = E.SHARP; E.notice(s, 'tubes.close', m); ok(s.tubes.seen, 'sharp lines free the drawer');
  s.drawers.tubes.dial = 1; ok(E.tryDrawer(s, 'tubes') === 'wrong' && E.firstWrong(s, 'tubes').n === 1, 'a wrong number is remembered');
  s.drawers.tubes.dial = 2; ok(E.tryDrawer(s, 'tubes') === 'open' && !E.firstWrong(s, 'tubes'), 'helium opens the first drawer');
  s.filters = {...s.filters, place: 'rail', turn: 15}; E.notice(s, 'filters', m); ok(s.filters.seen && E.stepAt(s, 'filters', m) === 'filters.turn', 'a glimmer frees the second drawer, and the hint says to turn further');
  s.filters.turn = 45; E.notice(s, 'filters', m); ok(E.stepAt(s, 'filters', m) === 'filters.read', 'at its best the window can be read');
  s.drawers.filters.dial = 8; ok(E.tryDrawer(s, 'filters') === 'open' && !E.threeFound(s), 'eight opens the second drawer');
  E.notice(s, 'plate', m); ok(!s.plate.dead.length, 'red with a weak lamp proves nothing');
  Object.assign(s.plate, {bright: 60}); E.notice(s, 'plate', m); Object.assign(s.plate, {filter: 'violet'}); E.notice(s, 'plate', m); ok(s.plate.seen, 'one colour that works and one that does not free the third drawer');
  s.drawers.plate.dial = 4; ok(E.tryDrawer(s, 'plate') === 'open' && E.threeFound(s) && !E.allFound(s), 'four opens the third drawer');
  ok(E.pull(s) === 'fast' && s.cabinet.pulls === 0, 'the lever does not move before the last drawer');
  s.slits.b = true; E.notice(s, 'slits', {count: 900, contrast: 0.02}); ok(s.slits.both && !s.slits.seen && E.stepAt(s, 'slits', {count: 900, contrast: 0.02}) === 'slits.lamp', 'a cloud frees nothing and leads to his Friday');
  s.slits.lamp = 0; ok(E.stepAt(s, 'slits', {count: 900, contrast: 0.1}) === 'slits.wipe', 'with the lamp out and an old cloud the hint is about wiping');
  E.notice(s, 'slits', {count: 900, contrast: 0.8}); ok(s.slits.seen && E.stepAt(s, 'slits', m) === 'slits.count', 'clear bands free the fourth drawer');
  s.drawers.slits.dial = 5; ok(E.tryDrawer(s, 'slits') === 'open' && E.allFound(s), 'five opens the fourth drawer');
  s.cabinet.dials = [2, 8, 4, 5]; ok(E.pull(s) === 'wrong' && s.cabinet.caught === 1, 'the order of the benches is not the order of his life');
  s.cabinet.dials = [...E.CODE]; ok(E.pull(s) === 'open' && s.cabinet.pulls === 2, 'the right order opens the cabinet');
}
ok(E.CODE.join('') === '4285' && new Set(E.CODE).size === 4, 'the lock is 4 2 8 5, four different numbers');
ok(['3725', '3436'].every(x => x !== E.CODE.join('')) && [...E.CODE].sort().join('') !== '2357', 'no number and no set of digits from The Lost City comes back');

// 6. Hints: three for every step, a warning and a report for every bench, and none of them says too much.
const STEPS = GAME.stages.flatMap(s => s.hintSteps);
ok(STEPS.slice().sort().join() === Object.keys(C.hints.steps).sort().join(), 'game.json names every hint step once');
for (const k of STEPS) {
  const h = C.hints.steps[k], bench = k.split('.')[0], text = h.tiers.join(' ').toLowerCase();
  ok(h.name && h.tiers.length === 3, `three hints for ${k}`);
  ok(new Set(h.tiers).size === 3 && h.tiers.every(t => /[.?]$/.test(t)), `the hints for ${k} are three whole texts`);
  if (bench === 'tubes') ok(!/helium|sodium|\bnumber (is )?(2|two)\b/.test(text), `${k} does not name the gas`);
  if (bench === 'filters') ok(!/\b45\b|middle|between the two|eight/.test(text), `${k} does not give the place, the angle or the number`);
  if (bench === 'plate') ok(!/green|\bfour\b/.test(text), `${k} does not name the colour`);
  if (bench === 'slits') ok(!/\blamp\b|\bfive\b/.test(text), `${k} does not name the lamp or the number`);
  if (bench === 'cabinet') ok(!/cradle|teeth|baby|4 2 8 5/.test(text), `${k} does not give the order`);
}
for (const b of [...E.BENCHES, 'cabinet']) {
  const [text, clue] = C.hints.wrong[b](3), s = E.fresh();
  ok(text && clue, `a warning for ${b}`);
  ok(C.hints.report[b](s, l => l.join(', ')).every(t => /\.$/.test(t) && !/undefined|null|NaN/.test(t)), `a report for ${b} at the start of the game`);
}

// 7. The words: nothing a player reads has a long dash, a middle dot, a semicolon or a colon, and nothing says the turn too early.
const flip = [[true], [false]], upTo = n => [...Array(n + 1).keys()].map(x => [x]);
// what the game hands to the lines that are put together while it runs
const GIVEN = {
  'hall.left': [[1], [2]], 'benches.tubes.pins.coil': flip, 'benches.tubes.rail.openSay': [[1], [10]], 'benches.tubes.say': [['the light of neon']],
  'benches.filters.angle': E.TABLE, 'benches.filters.light': E.TABLE.map(r => [r[1]]), 'benches.filters.rail.turnSay': [[0], [175]], 'benches.filters.say': [[0], [0.3], [0.7], [1]],
  'benches.plate.pins.lamp': flip, 'benches.plate.rail.brightSay': [[5], [100]], 'benches.plate.say': [[0], [2.4]],
  'benches.slits.pins.gun': upTo(2), 'benches.slits.pins.a': flip, 'benches.slits.pins.b': flip, 'benches.slits.pins.watch': upTo(3), 'benches.slits.count': [[0, 0, 0], [1384, 0, 0], [1384, 700, 684]],
  'drawer.cost': [[15]], 'drawer.wrong': [[15]], 'cabinet.from': [['I', 2]], 'cabinet.shut': [['I']], 'cabinet.dial': upTo(3), 'cabinet.cost': [[15]], 'cabinet.wrong': upTo(3).map(([n]) => [n, 15]),
  'end.time': [['1 minute', false], ['1 minute', true]], 'hints.ui.cost': [[30]], 'hints.ui.when': [['1 minute', false], ['1 minute', true]], 'hints.wrong.cabinet': upTo(3), 'props.from': [['I']]
};
const said = [];
(function walk(v, at) {
  if (typeof v === 'string') said.push([at, v]);
  else if (typeof v === 'function') {
    if (at.startsWith('hints.report')) return; // these want the state of a game, and part 6 has asked them
    const given = GIVEN[at] || (at.startsWith('hints.wrong') ? [[3]] : null);
    ok(given, `the check knows what ${at} is given`);
    for (const a of given) walk(v(...a), at);
  } else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, at ? `${at}.${k}` : k);
})(C, '');
for (const [at, text] of said) {
  ok(!/[\u2013\u2014\u00b7;:]/.test(text), `${at} has no long dash, middle dot, semicolon or colon: ${text}`);
  ok(!/undefined|null|NaN|\s{2,}| [.,?]/.test(text), `${at} is clean: ${text}`);
  ok(!/\b(gray|color|center|meters)\b/i.test(text), `${at} is British English`);
}
const before = said.filter(([at]) => !/^(morning|end|hints|pages\.slits)/.test(at)).map(x => x[1]).join(' ');
ok(!/you were looking|because of the lamp|nothing is wrong with the bench/i.test(before), 'nobody says before the end what took the bands away');
const words = t => t.split(/\s+/).length, page = l => words(l.join(' '));
ok(page(C.dispatch.body) <= 125 && page(C.letter.text) <= 125, `the two letters stay short (${page(C.dispatch.body)} and ${page(C.letter.text)} words)`);
for (const b of E.BENCHES) { const n = C.benches[b].week ? page(C.benches[b].week.map(d => d.join(' '))) : page(C.benches[b].note); ok(n <= 110, `the note of ${b} is short enough to read at the bench (${n} words)`); }

// 8. The plan of the game and the files that go with it.
ok(GAME.clockMinutes * 60 === E.CLOCK && GAME.hintCostSeconds === E.HINT_COST, 'game.json and the engine agree on the clock and on the price of a hint');
const planned = GAME.stages.reduce((s, x) => s + x.plannedMinutes, 0);
ok(planned === 13 && planned < GAME.clockMinutes, `the planned minutes leave room for a few mistakes (${planned})`);
ok(GAME.stages.map(s => s.id).join() === [...E.BENCHES, 'cabinet'].join(), 'the stages are the four benches and the cabinet');
const pins = JSON.parse(fs.readFileSync(path.join(root, 'assets/stills/pins.json'), 'utf8'));
const shots = ['out.street', 'cabinet.locked', 'hall', 'hall.bare', 'cabinet.lock', 'cabinet.open', 'out.morning', 'out.last', 'tubes.none', 'filters.table', 'filters.lamp', 'filters.window',
  ...['hydrogen', 'neon', 'third'].flatMap(t => [`tubes.${t}`, `tubes.${t}.on`]), ...['', '.faint', '.edge', '.lit'].map(x => 'filters.middle' + x), ...['ab', 'a', 'b', 'none'].flatMap(o => [`slits.${o}`, `slits.${o}.dark`]), ...[...E.FILTERS.map(f => f.id), 'none'].flatMap(f => [`plate.${f}`, `plate.${f}.on`])];
for (const n of shots) ok(pins[n] && fs.existsSync(path.join(root, `assets/stills/${n}.jpg`)), `a still picture of ${n}`);
ok(Object.keys(pins).length === shots.length, 'no still picture is left over');
ok(shots.every(n => n.startsWith('slits') === !!(pins[n].glass && pins[n].glass.length === 8)), 'every still of the fourth bench knows how its screen lies in the picture');
const at = (shot, tag) => pins[shot].at[tag], beside = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 4;
ok(['neon', 'third'].every(t => beside(at(`tubes.${t}`, `tube:${t}`), at('tubes.hydrogen', 'tube:hydrogen'))) && !beside(at('tubes.third', 'tube:hydrogen'), at('tubes.hydrogen', 'tube:hydrogen')), 'in the stills the name of a tube goes with it into the holder and back');
ok(E.FILTERS.every(f => beside(at(`plate.${f.id}`, `filter:${f.id}`), at('plate.red', 'filter:red'))), 'and so does the name of a coloured glass');
ok(E.BENCHES.every(b => pins.hall.at[b]) && pins.hall.at.cabinet, 'every bench and the cabinet can be reached in the still picture of the hall');
for (const f of [GAME.play, GAME.inspector]) ok(!/AudioContext|new Audio\b|<audio/.test(fs.readFileSync(path.join(root, '../../../html', f), 'utf8')), `${f} makes no sound. Only the film in the slides does`);
console.log(`${checks} checks passed`);
