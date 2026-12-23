// The rules and the words of Decoherence, checked without a browser.
//   node tests/check.cjs
'use strict';
const path = require('path'), assert = require('assert'), at = f => path.join(__dirname, '..', f);
const E = require(at('src/engine.js')), C = require(at('src/content.js')), G = require(at('game.json'));
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; }, same = (a, b, m) => { assert.deepStrictEqual(a, b, m); n++; }, near = (a, b, m) => ok(Math.abs(a - b) < 1e-9, `${m}: ${a} and ${b}`);

// ---- 1. storage: 16 bytes for each of 2^n amplitudes
for (const j of E.STORE.jobs) near(E.gib(j), 16 * 2 ** j / 2 ** 30, `memory for ${j} spins`);
same(E.STORE.jobs.map(E.gib), [4, 8, 16, 32, 64], 'the receipt'); ok(E.gib(40) === 16 * 1024, 'forty spins need 16 TiB'); ok(E.largest() === 30, 'thirty spins fill the rack exactly');
const right = {place: {28: 4, 29: 8, 30: 16, 31: 32, 32: 64}, limit: 30, request: 16384}, store = o => E.storeProblem({...right, ...o});
ok(store({}) === null, 'the right answer passes'); ok(store({limit: 31}) === 'limit', '31 as the largest job is refused with the note about the boundary'); ok(/fill the rack exactly/.test(C.store.wrong.limit), 'that note says a job may fill the rack exactly');
ok(store({request: 1024}) === 'request', 'the right limit with a wrong size for forty is refused'); ok(store({limit: null}) === 'open' && store({place: {...right.place, 32: undefined}}) === 'open', 'an open field is not an answer');
let pass = 0, all = 0; for (const limit of E.STORE.jobs) for (const request of E.STORE.requests) for (const s of E.STORE.sizes) { all++; if (store({limit, request, place: {...right.place, 31: s}}) === null) pass++; } ok(pass === 1, `one of ${all} neighbouring answers passes`);

// ---- 2. the bridge: all 32 settings
const flips = [...Array(32)].map((_, k) => [16, 8, 4, 2, 1].map(b => (k & b ? 1 : 0))), links = flips.filter(f => E.bridge(f).agree === 5), good = flips.filter(f => E.bridgeProblem(f) === null);
ok(links.length === 2, 'two settings satisfy the five links'); same(good, [[1, 0, 1, 1, 0]], 'one of them also satisfies the house'); same(links.find(f => f !== good[0] && f.join() !== good[0].join()), good[0].map(x => 1 - x), 'the other one is its complement');
ok(E.bridgeProblem(good[0].map(x => 1 - x)) === 'house', 'the complement fails on the reference alone'); ok(E.bridgeProblem([1, 0, 1, 1, null]) === 'open', 'an unset switch is not an answer');
const first = E.bridge([0, 0, 0, 0, 0]).bright; ok(first[0] === true && first[4] === false, 'with every switch at KEEP, AB is bright and EA is dark');
for (const f of flips) for (let i = 0; i < 5; i++) { const g = f.map((x, k) => (k === i ? 1 - x : x)), a = E.bridge(f).bright, b = E.bridge(g).bright; same(a.map((v, k) => (v !== b[k] ? k : -1)).filter(k => k >= 0).sort(), [i, (i + 4) % 5].sort(), 'one switch changes exactly the two ports it feeds'); }
near(E.sumPort(0, 0), 1, 'signals in step add up'); near(E.sumPort(0, 1), 0, 'opposite signals cancel');
E.PAIRS.forEach((p, i) => { const q = C.packets.pairs[p]; ok(q.signal === (E.BRIDGE.source[i] ? 'DOWN' : 'UP') && q.link === E.BRIDGE.links[i] && q.target === (E.BRIDGE.archive[i] ? 'BRIGHT' : 'DARK') && q.job === E.STORE.jobs[i], `packet ${p} agrees with the rules`); });

// ---- 3. the contrast
const T = E.TRACE, tau = 20;
E.WAIT.forEach((t, i) => { ok(Math.abs(T.live.x[i] - Math.exp(-t / tau)) < 0.006, `live X after ${t}`); ok(Math.abs(T.fresh.x[i] - Math.exp(-t / 200)) < 0.006, `fresh X after ${t}`); ok(Math.abs(T.live.p[i] - Math.exp(-t / 1000)) < 0.006, `survival after ${t}`); });
ok(T.live.y.every(v => v === 0), 'Y stays at zero, so the arrow is not turning'); T.turn.x.forEach((x, i) => near(Math.hypot(x, T.turn.y[i]), 1, 'a turning arrow keeps its length'));
const K = E.CASE; let cases = 0; for (const fault of K.fault) for (const evidence of K.evidence) for (const action of K.action) if (E.caseProblem({fault, evidence, action}) === null) cases++; ok(cases === 1, 'one of 27 explanations stands');
ok(!E.freshOK({isolated: false, prepared: true}), 'a new preparation without the repair fails'); ok(!E.freshOK({isolated: true, prepared: false}), 'the repair without a new preparation fails'); ok(E.freshOK({isolated: true, prepared: true}), 'the repair and a new preparation pass');
const w = C.explain; ok(!/fault|evidence|action|part/i.test(w.wrong), 'the refusal never says which part is wrong');

// ---- 4. the last run, counted again from the plan's own rows
const rows = ['UDUDUDDU', 'DUUDUDUD', 'UDUUDUUD', 'DUDUDUDU', 'UUDUDDUD']; same(E.SHOTS, rows, 'the five records'); const mine = rows.map(r => { let c = 0; for (let i = 0; i < 7; i++) if (r.charCodeAt(i) !== r.charCodeAt(i + 1)) c++; return c; });
same(mine, [6, 6, 5, 7, 5], 'gaps counted by hand'); same(E.SHOTS.map(E.changes), mine, 'and by the game'); ok(E.TOTAL === 29 && E.OUT_OF === 35, '29 of 35');
same([0, 10, 11, 24, 25, 35].map(E.bookingFor), ['same', 'same', 'broad', 'broad', 'alternating', 'alternating'], 'the edges of the booking rule'); const rp = (counts, booking) => E.reportProblem({counts, booking});
ok(rp([6, 6, 5, 7, 5], 'alternating') === null, 'the right report'); ok(rp([7, 5, 5, 7, 5], 'alternating') === 'rows', 'a right total from two errors that cancel is refused'); ok(rp([6, 6, 5, 7, 5], 'broad') === 'booking', 'a booking against the rule is refused'); ok(rp([6, 6, 5, 7, null], 'alternating') === 'open', 'four counts are not a report');
same(E.changes('UUDU'), 2, 'the practice row has two changes');

// ---- 5. the clock, the end and a saved game
const S = E.fresh(); S.deadline = 1e6 + 1200e3; ok(E.secondsLeft(S, 1e6) === 1200 && E.secondsLeft(S, 1e6 + 1199500) === 0.5 && E.secondsLeft(S, 9e9) === 0, 'time left follows the deadline'); S.deadline = null; S.left = 77; ok(E.secondsLeft(S, 9e9) === 77, 'a stopped clock stands still');
S.mode = 'practice'; S.deadline = 1e6; ok(E.secondsLeft(S, 1e6 + 77e3) === -77, 'in practice the clock counts on past zero'); S.deadline = null; S.left = -77; ok(E.secondsLeft(S, 9e9) === -77 && E.revive(JSON.parse(JSON.stringify({...S, phase: 'play'}))).left === -77, 'and stands still there too, also in a saved game');
const won = E.fresh(); Object.assign(won.store, {passed: true, prepared: true}); won.bridge.shown = won.bridge.passed = true; Object.assign(won.contrast, {seen: ['x', 'y', 'p'], isolated: true, prepared: true, passed: true}); Object.assign(won.report, {run: true, signed: true});
won.usedAtSign = 1199.9; ok(E.win(won), 'signed just before zero wins'); won.usedAtSign = 1200; ok(!E.win(won), 'signed at zero does not'); won.usedAtSign = 900; won.mode = 'practice'; ok(!E.win(won), 'practice is never scored as a win'); won.mode = 'scored'; won.contrast.passed = false; ok(!E.win(won), 'a report without a passed test does not win');
ok(E.revive(null) === null && E.revive({v: 0}) === null, 'a foreign or empty save is refused'); const cheat = E.fresh(); cheat.phase = 'play'; cheat.step = 'count'; ok(E.revive(JSON.parse(JSON.stringify(cheat))).step === 'store', 'a save cannot open a later step than the crew has earned');

// ---- 6. hints: a warning, three hints and a report, and never an answer nobody has tested
const H = C.hints; for (const s of E.STEPS) { const h = H.steps[s]; ok(h && h.name, `hints for ${s}`); ok(s === 'run' ? h.tiers.length === 1 : h.tiers.length === 3, `${s} has its hints`); ok(H.progress[s](E.progress({...E.fresh(), step: s, phase: 'play'})).join(' ').trim().length > 20, `${s} can say where the crew stands`); }
const p = E.fresh(); p.phase = 'play'; p.step = 'bridge'; Object.assign(p.bridge, {flips: [0, 0, 0, 0, 0]}); ok(E.firstWrong(p) === null, 'an untested answer gets no warning'); p.bridge.tests.push({flips: [0, 0, 0, 0, 0]}); ok(E.firstWrong(p).w === 'link', 'a tested one does'); p.bridge.flips = [1, 0, 0, 0, 0]; ok(E.firstWrong(p) === null, 'and the warning goes when the answer changes');
same(G.stages.flatMap(s => s.hintSteps), E.STEPS, 'game.json lists every step once and in order'); ok(G.hintCostSeconds === 0 && C.hud.free === 'free' && /no time/.test(H.ui.free), 'the price beside Hint is the one in game.json'); ok(G.stages.reduce((t, s) => t + s.plannedMinutes, 0) === 18 && G.clockMinutes * 60 === E.LIMIT, 'planned minutes and clock');

// ---- 7. the words
const words = []; (function walk(v, k) { if (typeof v === 'string') words.push([k, v]); else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${k}[${i}]`)); else if (v && typeof v === 'object') for (const q in v) walk(v[q], `${k}.${q}`); })(C, 'CONTENT');
for (const [k, v] of words) { ok(!/[\u2013\u2014;]|\.\.\.|\u2026/.test(v), `${k} has a dash, a semicolon or trailing dots: ${v}`); ok(!/[\u00b7\u2022]/.test(v), `${k} has a decorative dot`); ok(!/ - /.test(v), `${k} has a loose hyphen`); ok(!/\b(utilize|leverage|delve|crucial|seamless)\b/i.test(v), `${k} does not sound like a person`); }
// the film for the briefing slides keeps its words beside its pictures
const F = require(at('art3d/film/words.json')).cues; ok(F.every((c, i, a) => c.to > c.from && (!i || c.from >= a[i - 1].to)), 'captions of the film never overlap'); ok(F.every(c => c.text.split(/\s+/).length / (c.to - c.from) <= 3.2), 'and leave time to read'); ok(F.at(-1).to <= 60, 'and end with it');
for (const c of F) ok(!/[\u2013\u2014;\u00b7\u2022\u2026]|\.\.\./.test(c.text), `the film has a dash, a semicolon or dots: ${c.text}`);
for (const [k, B] of Object.entries(C.beats)) for (const q of B) { ok(q.line.split(/\s+/).length <= 22, `${k}: a spoken line stays short`); ok(C.PEOPLE[q.who] && (!q.see || C.alt[q.see]), `${k}: somebody says it, and the picture has a description`); }
ok(!C.film && !/\bP1\b|\bshot|\bhost\b/i.test(words.map(w => w[1]).join(' ')), 'one name for one thing: no old names are left');
// ---- 8. the controls: every action has a name of its own, and every button on the page has an action
const page = require('fs').readFileSync(at('src/game.js'), 'utf8'), acts = page.slice(page.indexOf('  const ACT = {'), page.indexOf('  const edited = ')), names = [...acts.matchAll(/(?:[,{]\s*|\n\s+)(\w+)(?:\(d?\) \{|: \w+,)/g)].map(m => m[1]);
ok(names.length > 40, 'the actions were found'); for (const k of names) ok(names.indexOf(k) === names.lastIndexOf(k), `two actions are called ${k}`);
for (const [, k] of page.matchAll(/(?:data-act="|\bact\('|\btool\('|\bchoice\('|\bask\(')(\w+)['"]/g)) ok(names.includes(k), `a button asks for ${k}, and nothing answers`);
console.log(`${n} checks of the rules and the words passed`);
