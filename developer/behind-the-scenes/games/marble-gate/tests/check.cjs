// Logic checks for The Marble Gate edition 3.1. Run from the project root: node tests/check.cjs
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..');
global.DATA = JSON.parse(fs.readFileSync(path.join(root, 'src/fixture-data.json'), 'utf8'));
DATA.encoding = JSON.parse(fs.readFileSync(path.join(root, 'src/encoding.json'), 'utf8'));
const E = require(path.join(root, 'src/engine.js'));
const C = require(path.join(root, 'src/content.js'));
const M = DATA.molecules;
let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };
const near = (a, b, tol, msg) => ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

// 1. Spectra: the catalogue energies reproduce, and each surveyed sample sits its set drift above them.
const t0 = Date.now();
const ENC = DATA.encoding.samples;
M.forEach((f, i) => {
  const ref = E.spectrum(i, [0, 0, 0, 0, 0, 0]).values[0];
  near(ref, f.reference, 1e-7, `reference ${f.id}`);
  const e0 = E.floorEnergy(i);
  near(e0 - ref, ENC[f.id].drift, 1e-9, `drift ${f.id}`);
  ok(ENC[f.id].strain > 0 && ENC[f.id].strain < 1e-5, `strain ${f.id} is a few parts per million`);
  const sp = E.spectrum(i, f.mask), v0 = sp.vector(0), v1 = sp.vector(1);
  let n0 = 0, d01 = 0; for (let k = 0; k < f.n; k++) { n0 += v0[k] * v0[k]; d01 += v0[k] * v1[k]; }
  near(n0, 1, 1e-9, `norm ${f.id}`); near(d01, 0, 1e-9, `orthogonal ${f.id}`);
});
console.log(`spectra ok in ${Date.now() - t0} ms`);

// 2. The dial rule (distance rounded to one significant figure) gives the first code, and the night log obeys it.
ok(M.map(f => E.lead(ENC[f.id].drift)).join('') === DATA.codes[0], 'first code 3725 from the drifts');
ok(M.every(f => E.lead(ENC[f.id].drift) === f.digit), 'drift digits match the fixture digits');
ok(E.lead(6.6e-6) === 7 && E.lead(1.13e-3) === 1 && E.lead(9.6e-6) === 1 && E.lead(0) === null, 'rounding to one significant figure');
const num = s => +s.replace('−', '-');
const logRows = C.lab.log.entries.map(([, s]) => s.match(/Approved (−?[\d.]+), ours (−?[\d.]+)\. The lock took (\d)/)).filter(Boolean);
ok(logRows.length === 3, 'three worked examples in the night log');
logRows.forEach(m => ok(E.lead(+Math.abs(num(m[2]) - num(m[1])).toPrecision(6)) === +m[3], `night log example obeys the rule: ${m[0]}`));
const places = logRows.map(m => Math.floor(Math.log10(Math.abs(num(m[2]) - num(m[1])))));
ok(new Set(places).size >= 2, 'night log examples sit at different decimal places');

// 3. Classical optimiser: never below the floor, answers move between runs, far too coarse to show the drift.
const RUNS = 30;
M.forEach((f, i) => {
  const floor = E.floorEnergy(i), reps = [];
  for (let r = 0; r < RUNS; r++) {
    const o = E.optimise(i, f.mask, r);
    ok(o.E >= floor - 1e-9 && o.report >= floor - 0.05, `optimiser stays above the floor ${f.id} run ${r}`);
    if (r < 3) {
      ok(o.steps === 60 && o.frames[o.frames.length - 1].k === 60, `optimiser runs 60 steps ${f.id}`);
      ok(o.frames.every((fr, k) => k === 0 || fr.k > o.frames[k - 1].k), `optimiser frames in step order ${f.id}`);
      ok(Math.abs(o.frames[o.frames.length - 1].E - o.E) < 1e-9, `optimiser last frame is its answer ${f.id}`);
      ok(o.frames[0].E > o.E, `optimiser improves on its start ${f.id}`);
      ok(E.optimise(i, f.mask, r).report === o.report, `optimiser run ${r} is reproducible ${f.id}`);
      ok(Math.abs(o.report * 10 - Math.round(o.report * 10)) < 1e-9, `optimiser reports to 0.1 GU ${f.id}`);
    }
    reps.push(o.report);
  }
  const lo = Math.min(...reps), hi = Math.max(...reps), coarse = reps.filter(x => Math.abs(x - f.reference) >= 1e-3).length / RUNS;
  ok(hi - lo >= 0.3, `optimiser answers spread ${f.id}: ${lo} to ${hi}`);
  ok(new Set(reps.slice(0, 3)).size === 3, `first three optimiser runs disagree ${f.id}: ${reps.slice(0, 3).join(', ')}`);
  ok(coarse === 1, `optimiser never lands within 0.001 GU of the approved energy ${f.id}`);
  console.log(`optimiser ${f.id}: ${lo} to ${hi}`);
  // The designed scatter: runs land at the average plus the listed offsets; the mean of the first one to three runs
  // misses the preparation window, the mean of the first four to twenty-four runs falls inside it.
  const avg = E.average(i), seq = Array.from({length: 48}, (_, r) => E.optimise(i, f.mask, r).report);
  seq.forEach((x, r) => { ok(Math.abs(x - E.runValue(i, r)) < 1e-9, `run ${r + 1} lands where encoding.json says ${f.id}`); ok(Math.abs(x - avg) >= 0.6 - 1e-9, `no single run sits within 0.6 GU of the average ${f.id} run ${r + 1}`); ok(!E.prepOK(i, x), `a single run never prepares ${f.id} run ${r + 1}`); });
  let sum = 0;
  seq.forEach((x, r) => { sum += x; const n = r + 1, mean = sum / n; if (n <= 3) { ok(Math.abs(mean - avg) >= 0.5 - 1e-9 && !E.prepOK(i, mean), `mean of the first ${n} runs misses ${f.id}`); } else { ok((n > 12 || Math.abs(mean - avg) <= 0.2 + 1e-9) && E.prepOK(i, mean), `mean of the first ${n} runs prepares ${f.id}`); } });
  ok(E.prepOK(i, avg + 0.3) && E.prepOK(i, avg - 0.3) && !E.prepOK(i, avg + 0.31) && !E.prepOK(i, avg - 0.31), `preparation window is the average ± 0.3 GU ${f.id}`);
  ok(Math.min(...seq) >= floor + 0.3 - 1e-9, `every designed run stays at least 0.3 GU above the floor ${f.id}`);
  console.log(`designed runs ${f.id}: average ${avg}, first five ${seq.slice(0, 5).join(', ')}`);
});

// 3b. The six lamps: bond rows (intact 1, weakened 0, coupling 1 on the left), their sum and its last six digits.
ok(M.map(f => E.bondBits(f.mask)).join(' ') === '111010 011000 101111 001000', 'bond rows for A to D');
ok(E.bondSum() === 137 && E.bondSum().toString(2) === '10001001', 'the four rows add to 10001001, eight digits');
ok(E.gateCode() === '001001', 'the estimator opens with the last six digits, 001001');
ok(C.lab.verses.length === 4 && /lamp burns/.test(C.lab.verses[0]) && /first on the left/.test(C.lab.verses[1]) && /twos/.test(C.lab.verses[2]) && /from the right/.test(C.lab.verses[3]), 'one line of the lamp verse on each survey');

// 4. Estimator. Branch weights, the finite register from 4 to 40 qubits, and when the dial becomes readable.
const weight = {};
M.forEach((f, i) => {
  for (const kind of ['warm', 'even', 'scrambled']) {
    const br = E.branches(i, f.mask, kind), total = br.reduce((s, x) => s + x.p, 0);
    near(total, 1, 1e-9, `branch weights normalised ${f.id} ${kind}`);
    weight[f.id + kind] = br[0].p;
  }
  ok(weight[f.id + 'warm'] > 0.99, `last night's state is almost all floor ${f.id}`);
  ok(weight[f.id + 'even'] > 0.5, `even start favours the floor ${f.id}`);
  ok(weight[f.id + 'scrambled'] < 0.05, `scrambled start rarely finds the floor ${f.id}`);
});
console.log('floor weight', Object.fromEntries(Object.entries(weight).map(([k, v]) => [k, +v.toFixed(3)])));
const modal = (i, mask, kind, t) => E.readings(i, mask, kind, t).reduce((a, b) => (b.p > a.p ? b : a));
// what a team reads: the reading as shown (decimals from its spacing) against the approved energy as printed (8 decimals)
const dialFrom = (f, r) => { const shown = num(E.fix(r.E, E.dpFor(r.width))), ref8 = +f.reference.toFixed(8); return E.lead(+Math.abs(shown - ref8).toPrecision(9)); };
const T_ALL = [];
for (let t = E.QMIN; t <= E.QMAX; t++) T_ALL.push(t);
M.forEach((f, i) => {
  const thr = ENC[f.id].qubits;
  for (const t of T_ALL) {
    for (const kind of ['warm', 'even', 'scrambled']) {
      const rd = E.readings(i, f.mask, kind, t), total = rd.reduce((s, x) => s + x.p, 0);
      if (t % 4 === 0 || t >= 24) {
        ok(total > 0.99 && total < 1 + 1e-9, `readings normalised ${f.id} ${kind} t${t}: ${total.toFixed(4)}`);
        ok(rd.every(r => r.width === 1024 / 2 ** t), `reading spacing ${f.id} t${t}`);
        ok(rd.every((r, k) => k === 0 || r.E > rd[k - 1].E), `readings sorted by energy ${f.id} t${t}`);
      }
      if (kind === 'scrambled' && t >= 20) ok(dialFrom(f, modal(i, f.mask, kind, t)) !== f.digit || Math.abs(modal(i, f.mask, kind, t).E - f.reference) > 1, `scrambled start does not hand over the dial ${f.id} t${t}`);
    }
    for (const kind of ['warm', 'even']) {
      const d = dialFrom(f, modal(i, f.mask, kind, t));
      if (t >= thr) ok(d === f.digit, `dial readable ${f.id} ${kind} t${t}`);
      if (t === thr - 1) ok(d !== f.digit, `dial not yet settled ${f.id} ${kind} t${t}`);
    }
  }
  ok(1024 / 2 ** thr <= 3.1e-5, `reading ${f.id} needs at least the fifth decimal place (${thr} qubits)`);
  const pair = E.readings(i, f.mask, 'warm', 32).sort((a, b) => b.p - a.p).slice(0, 2).reduce((s, r) => s + r.p, 0);
  ok(pair > 0.8, `at 32 qubits the two readings nearest the floor hold most of last night's start ${f.id}`);
});
ok([25, 26, 27, 28].every(t => dialFrom(M[1], modal(1, M[1].mask, 'warm', t)) === 8), 'sample B shows a false 8 from 25 to 28 qubits');
console.log('qubits needed', Object.fromEntries(M.map(f => [f.id, ENC[f.id].qubits])));
ok(E.qpeCost(25) === 0 && E.qpeCost(26) === 1 && E.qpeCost(31) === 32, 'estimator cost: free below 26 qubits, then doubling');
ok([27, 28, 29, 30, 31, 32, 33].every(t => E.qpeCost(t) === 2 * E.qpeCost(t - 1)), 'each extra qubit doubles the cost');
ok(E.qpeCost(37) > 1800, 'a 37-qubit run would outlast a fresh shift');

// 5. Wrong couplings move the drift; the lock catches most of them.
let wrongSame = 0, wrongTotal = 0;
M.forEach((f, i) => {
  const ref = E.spectrum(i, [0, 0, 0, 0, 0, 0]).values[0];
  for (let m = 0; m < 64; m++) {
    const mask = [...m.toString(2).padStart(6, '0')].map(Number);
    if (mask.join('') === f.mask.join('')) continue;
    wrongTotal++;
    if (E.lead(+(E.spectrum(i, mask).values[0] - ref).toPrecision(9)) === f.digit) wrongSame++;
  }
});
ok(wrongSame <= 30, `few wrong coupling sets keep the right dial: ${wrongSame} of ${wrongTotal}`);
console.log(`wrong coupling sets that still give the right digit: ${wrongSame} of ${wrongTotal}`);

// 5b. A dial holds only what its certificate can show.
M.forEach((f, i) => {
  const need = ENC[f.id].qubits, modal = t => { const rd = E.readings(i, f.mask, 'warm', t); return rd.reduce((a, b) => (b.p > a.p ? b : a)); };
  const cert = t => ({E: modal(t).E, svc: 'quantum', qubits: t, fw: f.id});
  ok(E.certSound(i, cert(need)) && E.certSound(i, cert(need + 3)), `estimator certificate at ${need}+ qubits holds dial ${f.id}`);
  ok(!E.certSound(i, cert(need - 1)), `estimator certificate below ${need} qubits does not hold ${f.id}`);
  ok(!E.certSound(i, {E: E.optimise(i, f.mask, 0).report, svc: 'classical', fw: f.id}), `optimiser certificate never holds ${f.id}`);
  ok(!E.certSound(i, {...cert(need), fw: M[(i + 1) % 4].id}), `a certificate on the wrong framework does not hold ${f.id}`);
});
ok(E.certDigit(1, {E: E.readings(1, M[1].mask, 'warm', 26).reduce((a, b) => (b.p > a.p ? b : a)).E}) === 8 && !E.certSound(1, {E: E.readings(1, M[1].mask, 'warm', 26).reduce((a, b) => (b.p > a.p ? b : a)).E, svc: 'quantum', qubits: 26, fw: 'B'}), 'B at 26 qubits reads a false 8 and does not hold');

// 6. The key behind the founders' record: one consistent reading of the walls and copies; the documented key.
let good = 0, total = 0;
for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (const mirror of ['C', 'D']) {
  const r = E.search({0: a, 1: b, mirror});
  total += r.log.length;
  if (r.keys.length) { good++; ok(a === 1 && b === 2 && mirror === 'C' && r.keys.length === 1, 'unique accepted request'); }
}
ok(good === 1 && total === 162, 'one accepted request of 18, 162 trials');
const key = E.trueKey();
ok([...DATA.archive.target].map(s => key[s]).join('') === 'ΑΣΠΙΣ', 'lintel reads ΑΣΠΙΣ');
ok('abcdefghijkl'.split('').map(s => key[s]).join('') === 'ΗΛΙΟΣΥΔΩΡΠΓΑ', 'sign ids a to l');
ok(E.search({0: 1, 1: 2, mirror: 'C'}).words[0].join(' ') === 'ΗΛΙΟΣ ΥΔΩΡ ΠΥΡ ΓΑΙΑ', 'returned words');

// 7. Lintel lighting needs all four distinct lintel signs, with C read backwards.
const nb = {l: 'Α', e: 'Σ', j: 'Π', c: 'Ι'};
ok(E.lintelLit(nb), 'lintel lights with the true letters');
ok(!E.lintelLit({...nb, j: 'Ρ'}), 'lintel stays dark if C is read forwards (torch as Ρ)');
ok(!E.lintelLit({l: 'Α', e: 'Σ', c: 'Ι'}), 'lintel needs the torch');

// 8. The Lost Archive: conditions, register size, Grover's ideal law, costs and the classical forecast.
const Q = {a: 1, b: 2, mirror: 'C', repeat: '24'};
ok(E.HALL === 1099511627776 && E.ADDRESS >= 2 ** 39 && E.ADDRESS < 2 ** 40, 'hall of 2^40 records; the founders’ record has the top address bit set');
ok(E.fits(Q) === 1, 'all four true conditions fit one record');
ok(E.fits({...Q, a: 0}) === 0 && E.fits({...Q, b: 1}) === 0 && E.fits({...Q, mirror: 'D'}) === 0 && E.fits({...Q, repeat: '13'}) === 0, 'any wrong condition fits nothing');
ok(E.fits({...Q, mirror: 'out'}) === 2 && E.fits({...Q, a: 'out'}) === 40 && E.fits({a: 'out', b: 'out', mirror: 'out', repeat: 'out'}) === 12000, 'conditions left out multiply the records that fit');
const g40 = E.groverModel(Q, 40);
ok(E.bestTurns(g40) === 823549, 'best turn count for 2^40 records is 823,549');
const table = [[200000, 13.86], [500000, 66.51], [1000000, 89.09]];
table.forEach(([k, pc]) => ok(Math.abs(100 * E.chance(g40, k) - pc) < 0.005, `chance after ${k} turns is ${pc}%`));
ok(E.chance(g40, 823549) > 0.999999 && E.chance(g40, 1647099) < 1e-6, 'about 100% at 823,549 turns and about 0% at 1,647,099');
ok(Math.abs(E.lean(g40, 100000) * 180 / Math.PI - 10.93) < 0.01, 'a 100,000-turn run leans the archive about 10.9 degrees');
const g39 = E.groverModel(Q, 39), g41 = E.groverModel(Q, 41);
ok(g39.M === 0 && E.chance(g39, 582338) === 0, '39 qubits cannot reach the founders’ record');
ok(Math.abs(E.chance(g41, 823549) - 0.8028) < 0.001 && Math.abs(E.chance(E.groverModel(Q, 42), 823549) - 0.5) < 0.001, 'one spare qubit at the 40-qubit count gives about 80%, two give 50%');
ok(E.groverOutcome(Q, 40, 823549, 0.5) === 'found' && E.groverOutcome({...Q, repeat: '13'}, 40, 823549, 0.0) === 'miss', 'best run finds the record; a wrong condition never does');
const loose = {...Q, mirror: 'out'}, gl = E.groverModel(loose, 40);
ok(E.bestTurns(gl) === 582337 && E.groverOutcome(loose, 40, 582337, 0.4) === 'found' && E.groverOutcome(loose, 40, 582337, 0.6) === 'decoy', 'leaving the mirror out finds a fitting record sooner, half of them without the seal');
ok(Math.abs(E.groverCost(823549) - 97.3549) < 1e-9 && E.groverCost(0) === 15, 'a run costs 15 s plus 0.1 ms per turn');
const fc = E.forecast(720);
ok(Math.round(fc.expected) === 54976 && Math.abs(100 * fc.chance - 0.65) < 0.01, 'classical forecast: 15 h 16 min expected, 0.65% in 12 minutes');
ok(Math.abs(E.passChance() - 2.7285e-4) < 1e-7, 'a 30-second pass reaches the record about 0.03% of the time');
ok(E.trueWords().join(' ') === 'ΗΛΙΟΣ ΥΔΩΡ ΠΥΡ ΓΑΙΑ', 'the record gives the four words');
ok(!JSON.stringify(C.chamber.notebook).includes('ΠΥΡ') && !JSON.stringify(C.chamber.notebook).includes('ΓΑΙΑ'), 'the notebook no longer lists the words for C and D');

// 9. Content: the door gives no translation help; keypad and hint texts.
ok(!('tablet' in C) && !('tablet' in C.door), 'no engineers’ tablet in the door room');
ok(!('meaningsEn' in C.chamber.archive), 'the record gives the four words with no English meanings');
const pad = {A: 2, B: 2, C: 2, D: 3, E: 3, F: 3, G: 4, H: 4, I: 4, J: 5, K: 5, L: 5, M: 6, N: 6, O: 6, P: 7, Q: 7, R: 7, S: 7, T: 8, U: 8, V: 8, W: 9, X: 9, Y: 9, Z: 9};
ok([...'SHIELD'].map(c => pad[c]).join('') === DATA.codes[1], 'keypad code 744353');
ok(['ASPIS', 'ASP'].every(w => [...w].map(c => pad[c]).join('') !== DATA.codes[1]), 'neither the transliteration ASPIS nor the other sense, asp, opens the door');
// Text checks read function bodies too, since many hint and time texts are functions of the sample or the cost.
const src = o => JSON.stringify(o, (k, v) => (typeof v === 'function' ? v.toString() : v));
const allText = src(C);
const H = C.hints, HS = H.steps, HW = H.warn;
const hallGreek = {walls: HS.walls, wallLatinClue: HW.wallLatinClue};
const beforeEnd = src(Object.assign({}, C, {dawn: null, hints: Object.assign({}, H, {steps: Object.assign({}, HS, {walls: null, tiles: null}), warn: Object.assign({}, HW, {wallLatinClue: null})})}));
ok(!/greek|english|translat|tongue|tablet/i.test(beforeEnd), 'outside the hall’s word and tile hints, player copy never names the language or offers a translation before the ending');
ok(/Greek/.test(src(HS.tiles.tiers[1])) && !/Greek/.test(src([HS.tiles.tiers[0], HS.tiles.tiers[2]])), 'the keeper’s tiles name Greek only in their second hint, and the tiles show only once the walls hold Greek words');
ok(/Greek/.test(src(HS.walls.tiers[1])) && !/Greek/.test(src([HS.walls.tiers[0], HS.walls.tiers[2]])), 'only the second hint on the wall words names Greek');
ok(/Apollo/.test(src(HS.walls.tiers[1])) && /ΓΝΩΘΙ ΣΕΑΥΤΟΝ<\/span>, know yourself/.test(src(HS.walls.tiers[1])) && /ΜΗΔΕΝ ΑΓΑΝ<\/span>, nothing in excess/.test(src(HS.walls.tiers[1])), 'that hint is a story of Apollo at Delphi, with ancient Greek and its English');
ok(!/shield|aspis|ΑΣΠΙΣ/i.test(src(H)) && HS.keypad.tiers.length === 0, 'no hint translates the lintel, and the keypad has no hints');
ok(!/greek|language|translat/i.test(src([HS.alphabet, HS.keypad, HW.sign, HW.signClue])), 'nothing at the door names the lintel’s language');
ok(!/mirror|\bcast\b|copied/i.test(JSON.stringify([C.chamber.intro, C.chamber.notebook, C.chamber.walls, (({mirrored, ...rest}) => rest)(C.chamber.archive)])), 'nothing in the hall says a copy is mirrored or how the copies were made (only screen readers hear “mirrored”)');
ok(/mirror/.test(src(HS.copies.tiers[1])) && /mirror/.test(src(HS.copies.tiers[2])) && !/mirror/.test(src(HS.copies.tiers[0])), 'the mirror comes only in the later hints on the copies');
// The hall in 3D: the field scanner's tabs say what each piece is and what is on it, never what it means.
const SC = C.chamber.scan, SP = SC.pieces, AR = DATA.archive;
ok(Object.keys(SP).join() === 'wallA,wallB,copyC,copyD,notebook,manual,terminal' && Object.values(SP).every(p => p.code && p.name && p.kind && p.read.length === 2 && p.say), 'every piece in the hall has a scanner tab: a code, a name, what it is, two readings and a line for the close look');
ok(new Set(Object.values(SP).map(p => p.code)).size === 7, 'each tab has its own code');
ok(['wallA', 'wallB', 'copyC', 'copyD'].every((k, i) => SP[k].read[0][1] === `${AR.rows[i].length} signs`) && SP.notebook.read[0][1] === `${C.chamber.notebook.poem.length} handwritten lines` && SP.manual.read[0][1] === `${C.chamber.manual.poem.length} lines`, 'the scanner counts the signs on each wall and copy and the lines on each paper as the page shows them');
ok(!/mirror|\bcast\b|copied|revers|backward|flip|right to left|from the right/i.test(src(SC)), 'no scanner tab says a copy is mirrored or how the copies were made');
ok(!/greek|english|translat|alphabet|letter/i.test(src(SC)), 'no scanner tab names the language');
ok(!/001001|3725|744353|ΗΛΙΟΣ|ΥΔΩΡ|ΠΥΡ|ΓΑΙΑ|ΑΣΠΙΣ|shield|aspis|823,?549|\b40\b|\b(sun|water|fire|earth)\b/i.test(src(SC)), 'no scanner tab gives an answer');
ok(/panel below/.test(SP.terminal.say) && SC.full && SC.back && SC.skip, 'the terminal’s close look points to its panel below, and the stage has full view, back and skip');
// The keeper's seal: a board searched by hand, then a roll searched by halving.
const SE = E.SEAL, ORDER = 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ';
ok(SE.board.length === 6 && SE.board.every(r => [...r].length === 6) && SE.words.length === 7 && SE.words.every(w => /^[a-i]+$/.test(w)), 'the board is 6 by 6, and the plate’s seven words use only the nine signs the walls teach');
const boardHits = w => { let n = 0; const B = SE.board, word = [...w].map(x => E.trueKey()[x]).join('');
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    if ([...word].every((ch, i) => { const a = r + dr * i, b = c + dc * i; return a >= 0 && b >= 0 && a < 6 && b < 6 && [...B[a]][b] === ch; })) n++; }
  return n; };
ok(SE.words.every(w => boardHits(w) === 1), 'each plate word is on the board exactly once');
ok(E.tilesLeft() === SE.keeper && SE.keeper === 'ΔΙΟΔΩΡΟΣ', 'the tiles no word covers spell the keeper, ΔΙΟΔΩΡΟΣ');
const R = SE.roll.map(r => r[0]);
ok(R.length === 1000 && new Set(R).size === 1000 && R.every((n, i) => !i || E.rollBefore(R[i - 1], n)), 'the roll holds 1,000 different names in the order of the Greek alphabet');
ok(SE.order === ORDER && R.every(n => [...n].every(ch => ORDER.includes(ch))), 'every name is in Greek capitals, and the roll shows the alphabet’s order');
ok(SE.roll.every(r => /^[1-9]\d{3}$/.test(r[1])) && new Set(SE.roll.map(r => r[1])).size === 1000, 'every keeper has his own four-digit seal');
ok(E.rollEntry(SE.place).name === SE.keeper && E.rollEntry(SE.place).seal === SE.seal && E.sealOk(SE.seal) && E.sealOk(` ${SE.seal} `) && !E.sealOk('') && E.rollEntry(0) === null && E.rollEntry(1001) === null, 'the keeper’s entry carries his seal, and only entries 1 to 1,000 open');
ok(E.rollEntry(SE.place - 1).name === 'ΔΙΟΔΟΤΟΣ', 'the entry before the keeper parts from his name only where omicron meets omega');
const halving = name => { let lo = 1, hi = 1000, n = 0; while (lo <= hi) { const mid = (lo + hi) >> 1; n++; const e = E.rollEntry(mid).name; if (e === name) return n; if (E.rollBefore(e, name)) lo = mid + 1; else hi = mid - 1; } return -1; };
ok(R.every(n => halving(n) <= 10) && halving(SE.keeper) <= 10, 'halving the range finds any keeper, this one included, in at most ten looks');
ok(SE.place * 5 > 20 * 60, 'reading the roll from the top would cost over twenty minutes at five seconds a look');
ok(!R.some(n => /^.Σ.ΙΣ$/.test(n)) && ![SE.seal, String(SE.place)].some(x => ['3725', '744353', '001001', '823549'].includes(x)), 'no name in the roll reads like the lintel, and the seal is no other code in the game');
// The terminal wakes only for the walls' true words; the keeper's square of letters shows only once it is awake.
const walls2 = (a, b, woke) => ({arch: {in: {a, b, c: [], d: []}, woke}});
ok(E.wallsRight({a: 'ΗΛΙΟΣ', b: 'ΥΔΩΡ'}).a && E.wallsRight({a: '\\Eta ΛΙΟΣ', b: 'YΔΩP'}).b && !E.wallsRight({a: 'ΛΙΘΟΣ', b: 'ΥΔΩΡ'}).a && !E.wallsRight({a: 'ΗΛΙΟΣ', b: 'ΑΑΑΑ'}).b, 'the terminal knows each wall’s true word, typed in any accepted way, and nothing else');
{ const w = (woke, box) => Object.assign(walls2('ΗΛΙΟΣ', 'ΥΔΩΡ', woke), {seal: {box}});
  ok(!E.sealShown(w(false, false)) && !E.sealShown(w(true, false)) && E.sealShown(w(true, true)), 'the keeper’s square of letters shows only once the terminal is awake and the crew has tried the locked machine'); }
const AA = C.chamber.archive, KN = AA.seal.note.join(' ');
ok(/two walls/.test(AA.prompt) && /wakes/.test(AA.woke) && /knows neither/.test(AA.wakeNo.both) && /wall A/.test(AA.wakeNo.a) && /wall B/.test(AA.wakeNo.b), 'asleep, the terminal asks for the two walls’ words and says which word it does not know');
{ const SH = AA.shelves, all = [SH.title, SH.note, SH.alt, SH.reading, SH.notIt, SH.read('8')].join(' ');
  ok(/one at a time/.test(SH.note) && /no order/.test(SH.note) && !/[0-9]{4}/.test(all.replace('8', '')) && !/[\u0370-\u03FF]/.test(all) && !/copy|mirror|Greek/i.test(all), 'the archive scroll pictures a record-by-record search, with no size, no Greek and nothing about the copies'); }
ok(/locked/i.test(AA.grover.locked) && /Try to open/.test(AA.grover.tryOpen) && /lock box/.test(AA.grover.lockedOpen) && /notebook/.test(AA.grover.lockedOpen) && /seal/.test(KN) && /roll/.test(KN) && /square of letters/.test(KN) && /left over/.test(KN) && /spell my name/.test(KN) && /no index/.test(KN), 'awake, Grover’s machine is locked; trying it opens the lock box, and the keeper’s note tells the crew what to do: cross out his words, read his name, find his seal in the roll');
{ const SL = AA.seal;
  ok(SL.steps.length === 3 && /Grover’s machine/.test(SL.kicker) && /not to the search above/.test(SL.boxFor) && /drawer/.test(SL.steps[1].sub) && /step 2/.test(SL.steps[0].next) && /step 3/.test(SL.steps[1].next) && /Entry 7, closed/.test(SL.folder(7, null)) && /seal 3436/.test(SL.folder(289, {name: 'X', seal: 3436})), 'the lock box belongs to Grover’s machine and sets out his seal in three steps, the roll as a drawer of folders'); }
ok(/straight line/.test(KN) && /forwards or backwards/.test(KN) && /share a letter/.test(KN) && /belong to no word/.test(KN) && /row by row/.test(KN) && /once/.test(AA.seal.boardHelp) && /eight letters are left over/.test(AA.seal.leftCount(20, 36)) && /crossed out that belongs to none/.test(AA.seal.leftCount(7, 36)), 'the note and the square say how words run, that crossing words share a letter, what is left over and how to read it');
ok(AA.grover.name === 'Grover’s machine' && /sample words/.test(AA.grover.open) && /fit every condition/.test(AA.grover.open) && !/cop(y|ies)|plaster|mirror/i.test(src([AA.grover, AA.slot(1, 1), AA.problem.partial(1, 3)])), 'open, Grover’s machine asks for two sample words, explains that it finds the record that fits, and never names the copies');
ok(!/seal/i.test(src(AA.record)) && /his mark/.test(AA.record.found) && /maker’s mark/.test(AA.record.decoy), 'the maker’s record carries a mark, so the keeper’s seal is the only seal in the hall');
{ const CH = C.chamber.intro, DI = C.door.intro, GO = AA.grover.open, FD = AA.record.found, all = [CH, DI, GO, FD, AA.awake, AA.asleep].join(' ');
  ok(/torch/.test(CH) && /eye/.test(CH) && /neither wall/.test(CH) && /plaster copies/.test(CH) && /terminal/.test(CH), 'the hall’s introduction says why the record matters: the door’s torch and eye are on no wall, only on the copies');
  ok(/index/.test(AA.awake) && /catalogue/.test(AA.awake) && /no order/.test(AA.awake), 'the awake terminal says what the lost index was');
  ok(/torch and the eye/.test(GO) && !/cop(y|ies)|plaster|mirror/i.test(GO), 'Grover’s machine points at the words with the torch and the eye, without naming the copies');
  ok(/torch and the eye/.test(DI) && /torch and the eye/.test(FD), 'the record and the door name the same two signs, so the crew sees why it searched');
  ok(!/greek|aspis|shield|ΑΣΠΙΣ|[\u0370-\u03FF]/i.test(all), 'none of these story lines names the language or the word on the lintel'); }
ok(HS.tiles.tiers.length === 3 && HS.roll.tiers.length === 3 && !/ΔΙΟΔΩΡΟΣ|Diodor|289|3436/.test(src([HS.tiles, HS.roll, HW.seal, HW.sealClue, AA.seal])), 'the seal’s hints and texts never give the keeper, his place or his seal');
ok(/asleep/.test(SP.terminal.read[1][1]) && /locked/.test(SP.terminal.readAwake[1][1]) && /unlocked/.test(SP.terminal.readOpen[1][1]) && /notebook/.test(SP.terminal.sayAwake), 'the terminal’s tab follows the story: asleep, then Grover’s machine locked, then unlocked');
ok(/forty-five minutes/.test(C.dispatch.body[2]), 'the dispatch gives the crew forty-five minutes, five more for the seal');

// 10. The archive request: words for the walls, signs for the copies.
const T = E.archiveTruth();
ok(T.a === 'ΗΛΙΟΣ' && T.b === 'ΥΔΩΡ' && T.c.join('') === 'jfi' && T.d.join('') === 'klcl', 'the true request: ΗΛΙΟΣ, ΥΔΩΡ, torch waves hook, fork eye spindle eye');
ok(['H\\Lambda IO\\Sigma', '/Eta/Lambda/Iota/Omicron/Sigma', 'ηλιος', 'ἥλιος', 'ΗΛΙΟΣ'].every(w => E.greekWord(w) === 'ΗΛΙΟΣ'), 'LaTeX names with \\ or /, lowercase, accents and Latin look-alikes all read as ΗΛΙΟΣ');
ok(E.greekWord('HELIOS') !== 'ΗΛΙΟΣ' && E.greekWord('YΔΩP') === 'ΥΔΩΡ', 'a Latin spelling does not match; Latin capitals drawn like Greek ones do');
ok(E.latexToGreek('\\Sigma') === 'Σ' && E.latexToGreek('/omega') === 'ω' && E.latexToGreek('\\foo') === '\\foo', 'LaTeX names convert, unknown ones are left alone');
const EMPTY = {a: '', b: '', c: ['', '', ''], d: ['', '', '', '']};
ok(E.fits(E.archiveQuery(T)) === 1 && E.fits(E.archiveQuery(EMPTY)) === 12000, 'the true request fits one record; an empty one leaves all four conditions out');
ok([['i~', 'f~', 'j'], ['i', 'f', 'j'], ['j', 'f~', 'i~']].every(c => E.fits(E.archiveQuery({...T, c})) === 0), 'copy C entered as shown, forwards, or reversed with flipped signs fits nothing');
ok(E.fits(E.archiveQuery({...T, a: 'ΑΝΘΟΣ'})) === 0 && E.fits(E.archiveQuery({...T, c: ['', '', '']})) === 2 && E.fits(E.archiveQuery({...T, d: ['', '', '', '']})) === 6, 'a wrong word fits nothing; leaving a copy out multiplies the records that fit');
ok(E.archiveProblem({...EMPTY, a: 'ΗΛΙΟ'}).kind === 'length' && E.archiveProblem({...EMPTY, c: ['j', 'f', '']}).kind === 'partial' && E.archiveProblem(T) === null && E.archiveProblem(EMPTY) === null, 'a word of the wrong length or a half-filled copy is refused before a search');
const WL = E.wallLetters(T);
ok(T.c.map(x => WL[x] || '?').join('') === '?ΥΡ' && T.d.map(x => WL[x] || '?').join('') === '??Ι?' && !WL['i~'], 'the wall words give ?ΥΡ for copy C and ??Ι? for copy D, and nothing for a flipped sign');
ok(E.repeatsSign(T.d) && !E.repeatsSign(T.c) && !E.repeatsSign(['k', 'l', '', 'l']), 'copy D’s repeated sign is noticed once the copy is full');
ok([...'abcdefghijkl'].filter(x => E.mirrorShows(x)).join('') === 'fgi', 'only the waves, the stair and the hook look different in a mirror');
ok(/Greek/.test(C.dawn.speech.join(' ')) && /aspis/.test(C.dawn.speech.join(' ')), 'the maker explains the Greek only in the ending');
ok(!/\bshift\b|New Meridian|dust front|night crew|founders|barrier arch/i.test(allText), 'no trace of the old harbour story in player copy');
ok(!/[·•–—]/.test(allText), 'no middle dots, bullets, en or em dashes in player copy');
ok(!/\bactually\b/i.test(allText), 'house style: no "actually"');
const plates = C.lab.services.classical.plate + ' ' + C.lab.services.quantum.plate;
ok(!/trust|precise|accura|exact|floor|rough|fine/i.test(plates), 'service plates stay neutral');
ok(/out of reach is never marked: with no phase to amplify/.test(C.chamber.manual.poem.join(' ')) && /does not lean at all/.test(C.chamber.manual.poem.join(' ')), 'the manual page says a record out of reach has no phase to amplify, so the archive does not lean');
ok(['scan', 'gate', 'prep', 'cert', 'dials', 'walls', 'lock', 'tiles', 'roll', 'copies', 'pass', 'search', 'alphabet'].every(k => HS[k].tiers.length === 3), 'three hints for every step up to the lintel');
ok(['tiles', 'roll', 'alphabet'].every(k => typeof HS[k].progress === 'function' && /\w/.test(HS[k].progressAbout)) && Object.keys(HS).filter(k => HS[k].progress).length === 3, 'the keeper’s square, the roll and the lintel each end with a hint that follows the crew’s progress');
ok(HS.keypad.tiers.length === 0 && /no hints/.test(H.ui.none), 'the keypad has no hints, and says so');
{ // the hints that follow progress, and the warning for a letter crossed out that belongs to no word
  const cells = E.wordCells(), used = new Set(cells.flat()), stray = [...Array(36).keys()].find(i => !used.has(i));
  ok(cells.length === 7 && cells.every(c => c.length >= 4) && E.tilesLeft() === E.SEAL.keeper, 'each of the keeper’s words lies once in his square, and the rest spell his name');
  const T = {gate: true, arch: {woke: true, in: {a: 'ΗΛΙΟΣ', b: 'ΥΔΩΡ', c: ['', '', ''], d: ['', '', '', '']}}, seal: {box: true, broken: false, strike: [...cells[0], stray], looks: [], tried: ''}, notebook: {}};
  const w = E.firstWrong(T), P = E.progress(T, 'tiles'), tx = HS.tiles.progress(P);
  ok(w && w.type === 'tiles' && w.w === 'stray' && w.r === Math.floor(stray / 6) + 1 && w.c === stray % 6 + 1 && /belongs to none of his seven words/.test(HW.stray(w.r, w.c)), 'a letter crossed out that belongs to none of his words is caught, by row and place');
  ok(P.done.length === 1 && P.todo.length === 6 && P.stray.length === 1 && /one is crossed out in full/.test(tx) && /Not yet touched/.test(tx) && !tx.includes(E.SEAL.keeper), 'the square’s progress hint counts his words and names the rest by their signs, never his name');
  T.seal.strike = [...used]; ok(/All seven of his words are crossed out/.test(HS.tiles.progress(E.progress(T, 'tiles'))) && E.firstWrong(T) === null, 'with every word crossed out, the progress hint sends the crew to the roll');
  T.seal.looks = [500, 250, 375, 312, 281, 296, 288, 292, 290]; let R = E.progress(T, 'roll');
  ok(R.lo.n === 288 && R.hi.n === 290 && R.remain === 1 && R.wasted === 0 && /after entry 288/.test(HS.roll.progress(R)) && !HS.roll.progress(R).includes(E.SEAL.keeper) && !HS.roll.progress(R).includes(E.SEAL.seal), 'the roll’s progress hint brackets the name between the entries opened, never naming him or his seal');
  T.seal.looks = [500, 700, 1, 2]; R = E.progress(T, 'roll'); ok(R.wasted === 1 && R.remain === 497 && /taught you nothing new/.test(HS.roll.progress(R)), 'a look outside the part still in play is counted as teaching nothing');
  T.seal.looks = [1, 2, 3, 4]; ok(/only about one entry/.test(HS.roll.progress(E.progress(T, 'roll'))), 'reading from the top is noticed');
  T.seal.looks = [500, 289]; ok(/already opened the keeper’s own entry/.test(HS.roll.progress(E.progress(T, 'roll'))), 'once his entry is open, the hint sends the crew to step 3');
  const L = E.progress(T, 'alphabet'), key = E.trueKey();
  ok(L.total === 4 && L.set === 0 && L.missing.some(m => m.name === 'torch' && m.back) && !/[\u0370-\u03FF]/.test(HS.alphabet.progress(L)), 'the lintel’s progress hint names its signs still without a letter and their rubbings, and gives no letter');
  for (const x of new Set(E.ARC ? DATA.archive.target : [])) T.notebook[x] = key[x];
  ok(E.progress(T, 'alphabet').missing.length === 0 && /All 4 of the lintel’s different signs carry a letter/.test(HS.alphabet.progress(E.progress(T, 'alphabet'))), 'with every lintel sign lettered, the hint says so'); }
// No hint gives an answer: no code, digit set, word, sign reading, energy, qubit count or turn count.
const hintText = src(H) + Object.values(HS).map(d => d.tiers.map(t => (typeof t === 'function' ? t('A') : String(t))).join(' ')).join(' ');
ok(!/001001|10001001|3725|744353|ΗΛΙΟΣ|ΥΔΩΡ|ΠΥΡ|ΓΑΙΑ|823,?549|582,?337|\b40 (register )?qubits|−?28[1-9]\.\d|\b(25|26|28|29) (phase )?qubits/.test(hintText), 'no hint or warning gives an answer');
ok(!/torch|waves|hook|fork|spindle|lyre|\beye\b/.test(src([HS, HW.copyShownClue, HW.copyOrderClue, HW.copyFlipClue, HW.copyOtherClue])), 'no hint names the signs a copy holds');
ok(/2 minutes/.test(C.time.hint(120, 600)) && /Checked with 9:59 left/.test(H.ui.when(599)) && /into overtime/.test(H.ui.when(-30)), 'a hint costs 2 minutes; warnings are stamped with the time');
ok(/final report/.test(C.time.over(60, 30)) && /final report/.test(C.time.over(60, -30)) && /overtime/.test(C.time.over(60, -30)), 'the warning for a run past zero says the final report will note it');
ok(!/leaves/.test(C.time.run(97, 40)) && /leaves 1:03 on the clock/.test(C.time.run(97, 160)), 'a run that passes zero says nothing about what it leaves');

// 11. Hints follow progress. A fresh crew state, built the way the game builds one.
const S0 = () => ({done: false, gate: false, qpe: false, tray: 0, fw: ['', '', '', ''], cpl: M.map(() => Array(6).fill(null)), prep: [null, null, null, null],
  trial: ['', '', '', ''], certs: {}, lamps: [0, 0, 0, 0, 0, 0], dials: ['', '', '', ''], optLog: [[], [], [], []], notebook: {}, lit: false, slip: null,
  arch: {in: {a: '', b: '', c: ['', '', ''], d: ['', '', '', '']}, woke: false, sized: false, reg: 20, turns: 1000, edit: {reg: false, turns: false}},
  seal: {looks: [], tried: '', broken: false, strike: []}});
const scanAll = S => { M.forEach((f, i) => { S.fw[i] = f.id; S.cpl[i] = f.mask.slice(); }); return S; };
const sound = i => ({E: E.floorEnergy(i), dp: 9, svc: 'quantum', qubits: 32, fw: M[i].id, mask: M[i].mask.slice()});
let S = S0();
ok(E.hintStep(S).key === 'scan:A' && E.firstWrong(S) === null, 'a fresh crew is on survey A, and nothing it has not entered counts as wrong');
S.tray = 2; ok(E.hintStep(S).key === 'scan:C', 'the selected tray comes first');
S = scanAll(S0()); ok(E.hintStep(S).key === 'gate' && E.firstWrong(S) === null, 'with the surveys read, the step is the six lamps');
S.cpl[1][2] = 1 - S.cpl[1][2]; ok(E.hintStep(S).key === 'gate' && JSON.stringify(E.firstWrong(S)) === '{"type":"scan","i":1,"w":"cpl"}', 'a wrong coupling on B is the first wrong entry, though the step has moved on');
S = scanAll(S0()); S.fw[3] = 'A'; ok(E.firstWrong(S).w === 'fw' && E.firstWrong(S).i === 3, 'a wrong framework is caught');
S = scanAll(S0()); S.cpl[0][0] = null; S.tray = 0; ok(E.hintStep(S).key === 'scan:A' && E.firstWrong(S) === null, 'a coupling left unset is not wrong, and the survey stays the step');
const lampsAt = b => { const T = scanAll(S0()); T.lamps = [...b].map(Number); return E.firstWrong(T); };
ok(lampsAt('011110').why === 'reverse' && lampsAt('110011').why === 'invert' && lampsAt('111111').why === 'carry' && lampsAt('000101').why === 'carry' && lampsAt('100010').why === 'front' && lampsAt('100000').why === 'other' && lampsAt('001001') === null, 'wrong lamps are traced to the verse line behind the slip');
S = scanAll(S0()); S.qpe = true; ok(E.hintStep(S).key === 'prep:A', 'with the estimator open, the step is sample A’s start state');
S.trial[0] = '−280.0'; ok(JSON.stringify(E.firstWrong(S)) === '{"type":"prep","i":0,"w":"trial","runs":0}', 'a trial energy typed far from the average is caught, with the number of runs so far');
S.trial[0] = '-287.6'; ok(E.firstWrong(S) === null, 'a trial energy close to the average is not wrong');
S.prep[0] = -287.7; ok(E.hintStep(S).key === 'cert:A', 'once prepared, the step is sample A’s certificate');
const certWhy = c => { const T = scanAll(S0()); T.qpe = true; T.prep[0] = -287.7; T.certs[0] = c; return E.firstWrong(T); };
ok(certWhy({E: -287.7, dp: 1, svc: 'classical', fw: 'A', mask: M[0].mask.slice()}).why === 'coarse', 'an optimiser certificate is caught as too coarse');
ok(certWhy({E: E.floorEnergy(0), dp: 6, svc: 'quantum', qubits: 20, fw: 'A', mask: M[0].mask.slice()}).why === 'moving', 'too few qubits is caught as still moving');
ok(certWhy({E: E.floorEnergy(0, [1, 1, 1, 1, 1, 1]), dp: 6, svc: 'quantum', qubits: 30, fw: 'A', mask: [1, 1, 1, 1, 1, 1]}).why === 'setup', 'a certificate from the wrong couplings is caught');
ok(certWhy(sound(0)) === null, 'a sound certificate is not wrong');
S = scanAll(S0()); S.qpe = true; M.forEach((f, i) => { S.prep[i] = E.average(i); S.certs[i] = sound(i); }); S.cpl[0][0] = 1 - S.cpl[0][0];
ok(E.hintStep(S).key === 'dials' && E.firstWrong(S) === null, 'with four certificates filed the step is the dials, and a sample whose certificate holds its dial is left alone');
S.dials = ['3', '4', '', '']; ok(JSON.stringify(E.firstWrong(S)) === '{"type":"dials","i":1,"w":"dial","why":"other"}', 'a wrong dial is caught');
S.dials = ['3', '6', '', '']; ok(E.firstWrong(S).why === 'cut', 'a dial cut short instead of rounded (B’s gap is 0.0000069999…) is traced to Tuesday’s rounding');
S = S0(); S.gate = true; ok(E.hintStep(S).key === 'walls', 'in the hall the step starts at the wall words');
const hallWrong = (inp, open) => { const T = S0(); T.gate = true; if (open) { T.arch.woke = true; T.seal.broken = true; T.arch.in.a = 'ΗΛΙΟΣ'; T.arch.in.b = 'ΥΔΩΡ'; } Object.assign(T.arch.in, inp); return E.firstWrong(T); };
ok(hallWrong({a: 'SUN'}).w === 'length' && hallWrong({a: 'SOLAR'}).w === 'latin' && hallWrong({a: 'ΛΙΘΟΣ'}).w === 'word' && hallWrong({a: 'ΗΛΙΟΣ', b: 'ΥΔΩΡ'}) === null, 'a word of the wrong length, in Latin letters or the wrong Greek word is caught');
S = S0(); S.gate = true; S.arch.in.a = 'ΗΛΙΟΣ'; S.arch.in.b = 'ΥΔΩΡ'; ok(E.hintStep(S).key === 'walls', 'with both words typed but not yet given, the terminal still sleeps and the step is the walls');
S.arch.woke = true; ok(E.hintStep(S).key === 'lock' && E.firstWrong(S) === null, 'once the terminal wakes, the step is the locked machine, until the crew tries it');
S.seal.box = true; ok(E.hintStep(S).key === 'tiles' && E.firstWrong(S) === null, 'once the lock box is open, the step is the keeper’s square of letters');
S.seal.looks = [500]; ok(E.hintStep(S).key === 'roll', 'once the crew opens the keepers’ roll, the step is the roll');
S.seal.tried = '1234'; ok(JSON.stringify(E.firstWrong(S)) === '{"type":"roll","w":"seal"}', 'a wrong seal is caught');
S.seal.tried = ''; S.arch.in.c = ['i~', 'f~', 'j']; ok(E.firstWrong(S) === null, 'sample words count only once the seal is broken');
S.arch.in.c = ['', '', '']; S.seal.broken = true; ok(E.hintStep(S).key === 'copies' && E.firstWrong(S) === null, 'with the seal broken, the step is the two sample words');
ok(hallWrong({c: ['i~', 'f~', 'j']}, true).w === 'shown' && hallWrong({c: ['i', 'f', 'j']}, true).w === 'order' && hallWrong({c: ['j', 'f~', 'i~']}, true).w === 'flip' && hallWrong({c: ['j', 'f', '']}, true).w === 'partial' && hallWrong({d: ['k', 'l', 'c', 'k']}, true).w === 'other', 'sample word 1 as shown, forwards, still flipped or half filled, and a wrong sample word 2, are each caught');
ok(/Sample word 1/.test(HW.copyShown('C')) && /Sample word 2/.test(HW.copyOther('D')) && !/Copy/.test(src([HW.copyShown('C'), HW.copyOrder('C'), HW.copyFlip('C'), HW.copyOther('D'), HW.copyPartial('C', 3, 2)])), 'warnings name the sample words by number, never as copies');
S.arch.in.c = ['j', 'f', 'i']; S.arch.in.d = ['k', 'l', 'c', 'l']; ok(E.hintStep(S).key === 'pass' && E.firstWrong(S) === null, 'with both sample words in, the step is the pass that sizes the archive');
S.arch.sized = true; ok(E.hintStep(S).key === 'search' && E.firstWrong(S) === null, 'with the archive sized, the step is Grover’s machine, and untouched register and turns are not wrong');
S.arch.edit.reg = true; ok(E.firstWrong(S).w === 'reg', 'a register left at 20 qubits is caught once the crew has changed it');
S.arch.reg = 40; S.arch.edit.turns = true; S.arch.turns = 400000; ok(E.firstWrong(S).w === 'few', 'too few turns are caught');
S.arch.turns = 1647099; ok(E.firstWrong(S).w === 'many', 'too many turns are caught');
S.arch.turns = 1000000; ok(E.firstWrong(S) === null, '1,000,000 turns, with an 89% chance, is not wrong');
S.arch.in.c = ['', '', '']; S.arch.turns = 582337; ok(E.firstWrong(S) === null, 'with copy C left out, the turns are judged for the larger set of records');
S.slip = {ok: true}; ok(E.hintStep(S).key === 'alphabet', 'with the record found, the step is the lintel');
S.notebook = {l: 'Σ'}; ok(JSON.stringify(E.firstWrong(S)) === '{"type":"alphabet","w":"sign","s":"l"}', 'a wrong letter on a lintel sign is caught');
S.notebook = {a: 'Ω'}; ok(E.firstWrong(S) === null, 'a sign that is not on the lintel is not checked');
S.lit = true; ok(E.hintStep(S).key === 'keypad' && E.firstWrong(S) === null, 'once the lintel glows, the step is the keypad');
S.done = true; ok(E.hintStep(S).key === 'done', 'after the door, no step');
ok(E.signRows('c').join('') === 'AD' && E.signRows('j').join('') === 'C', 'the spindle appears in rubbings A and D, the torch only in C');

console.log(`${checks} checks passed`);
