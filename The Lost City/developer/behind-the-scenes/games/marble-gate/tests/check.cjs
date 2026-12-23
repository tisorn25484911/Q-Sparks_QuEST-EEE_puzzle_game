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

// 8. The city archive: conditions, register size, Grover's ideal law, costs and the classical forecast.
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
ok(E.bestTurns(E.groverModel({...Q, mirror: 'out'}, 40)) === 582337 && E.groverModel({...Q, repeat: '13'}, 40).M === 0, 'leaving a condition out would let the machine stop sooner; a wrong condition leaves nothing to find');
ok(E.queryKey(E.archiveTruth()) === '1.2.C.24', 'an estimate belongs to the four rows the machine was told');
// What a run costs. One function works out every price, in whole seconds, and nothing else does.
const price = (q, k, n) => { const c = E.runCost(q, k, n); return c && c.total; };
[[5, 10000, 4, null], [39, 100000, 4, null], [40, 10000, 4, 35], [40, 100000, 4, 36], [40, 100000, 128, 222], [40, 400000, 8, 54], [40, 800000, 1, 35], [40, 800000, 4, 50], [40, 800000, 8, 70], [40, 800000, 16, 110], [40, 800000, 64, 350], [41, 800000, 4, 65], [44, 3000000, 128, 2138]]
  .forEach(([q, k, n, s]) => ok(price(q, k, n) === s, `${q} qubits, ${k} turns and ${n} ${n === 1 ? 'sample' : 'samples'} ${s === null ? 'cannot be bought' : `cost ${C.mmss(s)}`}`));
{ const A = E.ARC, c = E.runCost(40, 800000, 64);
  ok(c.prepare === 30 && c.register === 0 && c.samples === 320 && E.runCost(43, 800000, 64).register === 45, 'the price comes apart into preparation, extra register time and samples, as the console shows it');
  ok(E.estimateCost() === 60 && A.pass === 30 && A.register.min === 5 && A.register.max === 44 && A.turns.min === 10000 && A.turns.max === 3000000 && A.turns.step === 10000 && E.SAMPLES.join() === '1,2,4,8,16,32,64,128' && A.aisles === 16 && A.checks === 2, 'a scan costs 30 s and a probability estimate 60 s, whatever the settings; the register runs from 5 to 44, the turns from 10,000 to 3,000,000 and the samples double from 1 to 128');
  ok(E.MORE === 4 && [[100000, 16], [400000, 22], [800000, 30], [820000, 31], [3000000, 74]].every(([k, s]) => E.moreCost(k) === s) && E.moreCost(400000) === 10 + price(40, 400000, 8) - price(40, 400000, 4), 'four more samples cost what the samples cost and 10 seconds for starting again, 22 seconds at 400,000 turns');
  ok([0, 1, 2, 7].map(E.refusalCost).join() === '0,15,15,15', 'the machine turns down a first reconstruction for nothing, and every later one costs 15 seconds');
  ok(A.pass + E.estimateCost() + price(40, 800000, 8) === 160 && A.pass + 3 * E.estimateCost() + price(40, 800000, 64) === 560, 'a careful crew pays 2:40 in all, and one that overspends pays 9:20');
  ok(price(40, 800000, 4) < E.estimateCost(), 'with the right turns and four samples, running the machine costs less than one more estimate');
  ok(price(40, 800000, 64) - price(40, 800000, 8) === 280, 'with the turns set, eight samples instead of 64 save 4:40');
  let whole = true, sums = true, rises = true, once = true;
  for (let q = 5; q <= 44; q++) for (let k = A.turns.min; k <= A.turns.max; k += A.turns.step) for (const n of E.SAMPLES) {
    const r = E.runCost(q, k, n); if (q < 40) { if (r !== null) whole = false; continue; }
    if (!Number.isInteger(r.total) || r.total <= 0) whole = false;
    if (r.prepare + r.register + r.samples !== r.total) sums = false;
    if (r.samples !== n + Math.ceil(n * k / 200000)) once = false;
    if ((q > 40 && r.total - price(q - 1, k, n) !== 15) || (n > 1 && r.total <= price(q, k, n / 2)) || (k > A.turns.min && r.total < price(q, k - A.turns.step, n))) rises = false;
  }
  ok(whole && sums && once && rises, 'at every setting the price is a whole number of seconds, its parts add up, the turns are rounded up once for the whole run, and more of anything is never cheaper'); }
// The damaged stabiliser. The needle and the probability estimator show the lean alone. What one sample of the real machine is
// worth is less, because on every turn it runs the same small risk of a slip.
{ const pc = k => 100 * E.odds(g40, k), all = []; for (let k = E.ARC.turns.min; k <= E.ARC.turns.max; k += E.ARC.turns.step) all.push([k, pc(k)]);
  const top = Math.max(...all.map(x => x[1])), best = all.filter(x => x[1] > 0.9 * top).map(x => x[0]), span = k => (k - E.ARC.turns.min) / (E.ARC.turns.max - E.ARC.turns.min);
  ok(E.steady(0) === 1 && E.steady(600000) === 0.5 && Math.abs(E.steady(1200000) - 0.25) < 1e-12 && [1, 300000, 2e6].every(k => Math.abs(E.steady(k) * E.steady(100000) - E.steady(k + 100000)) < 1e-12), 'every turn carries the same risk of a slip, and after 600,000 turns half of all samples have slipped');
  [[100000, 3.2], [400000, 30.1], [600000, 41.4], [800000, 39.6], [820000, 38.8], [1200000, 14.2], [1500000, 1.4]].forEach(([k, want]) => ok(Math.abs(pc(k) - want) < 0.05, `one sample after ${k} turns names the record ${want}% of the time (${pc(k).toFixed(1)}%)`));
  ok(top < 43 && E.chance(g40, 820000) > 0.9999, `the best that one sample can do is ${top.toFixed(1)}%, so by itself it is always more likely to be wrong than right, even with the needle upright`);
  ok(E.odds(g39, 582338) === 0, 'and with a register that cannot reach every shelf it is worth nothing');
  ok(best[0] >= 500000 && best[best.length - 1] <= 850000 && all.filter(x => x[0] > 1300000).every(x => x[1] < 8), `the good turns lie between ${best[0]} and ${best[best.length - 1]}, and nothing beyond 1,300,000 turns is worth much`);
  ok(span(820000) < 0.3 && pc((E.ARC.turns.min + E.ARC.turns.max) / 2) < 1.5, 'upright lies well inside the first third of the slider, and its middle finds next to nothing');
  ok(!/\d\s?%|per cent|percent|chance of|\bout of\b/.test(C.shift.tune.stabiliser + C.shift.tune.estimate.about) && /slip/.test(C.shift.tune.stabiliser) && /if nothing slips/.test(C.shift.tune.estimate.about) && !/several|more than one|again and|repeat|count/.test(C.shift.tune.stabiliser), 'the crew is told that the machine slips and that the needle leaves this out, and is given neither a number nor advice'); }
// The samples: sixteen aisles in a fixed order, and what falls outside the archive is counted as well.
const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
{ let sum = true, spill = 0, inside = true; const rand = rng(41);
  for (const q of [40, 41, 42, 44]) for (const k of [10000, 400000, 800000, 1600000]) for (const n of E.SAMPLES) for (let r = 0; r < 25; r++) {
    const s = E.sampleRun(Q, q, k, n, rand); if (s.counts.length !== 16 || s.counts.reduce((a, b) => a + b, 0) + s.none !== n || s.hits > s.counts[E.AISLE - 1]) sum = false;
    if (q === 40 && s.none) inside = false; if (q === 44) spill += s.none;
  }
  ok(sum, 'every run’s sixteen bars and its samples that reached no shelf add up to the samples it paid for');
  ok(inside && spill > 0, 'with 40 qubits every sample names a shelf; with 44 many of them reach none');
  { const r = rng(620), N = 600, c = Array(16).fill(0); let hits = 0; for (let i = 0; i < N; i++) { const s = E.sampleRun(Q, 40, 800000, 128, r); hits += s.hits; s.counts.forEach((k, a) => { c[a] += k - (a + 1 === E.AISLE ? s.hits : 0); }); }
    const all = 128 * N, off = all - hits, share = 100 * hits / all;
    ok(Math.abs(share - 100 * E.odds(g40, 800000)) < 0.8 && c.every(k => Math.abs(k / off - 1 / 16) < 0.006), `at 800,000 turns ${share.toFixed(1)}% of ${all} samples name the record, and the rest spread evenly over the sixteen aisles`); }
  ok(E.sampleRun({...Q, a: 0}, 40, 820000, 128, rng(5)).hits === 0, 'told the wrong inscriptions, the machine never reads the record');
  // Every sample brings the label of its shelf. A shelf seen again brings its label again, and no two shelves share one.
  let form = true, tallied = true, alone = true, kept = true; const lab = rng(97), count = s => { const c = Array(16).fill(0); let none = 0; for (const [a] of s.seen) if (a) c[a - 1]++; else none++; return [c, none]; };
  for (const q of [40, 44]) for (const k of [10000, 400000, 800000]) for (const n of [1, 4, 64, 128]) for (let r = 0; r < 20; r++) {
    const s = E.sampleRun(Q, q, k, n, lab), [c, none] = count(s), others = s.seen.filter(x => x[0] && x[1] !== s.own).map(x => x[1]), was = JSON.stringify(s.seen);
    if (!s.seen.every(([a, x]) => (a ? /^[A-HJ-NP-Z]\d\d$/.test(x) : x === ''))) form = false;
    if (s.seen.length !== n || String(c) !== String(s.counts) || none !== s.none || s.hits !== s.seen.filter(x => x[1] === s.own).length || s.seen.some(x => x[1] === s.own && x[0] !== E.AISLE)) tallied = false;
    if (new Set(others).size !== others.length) alone = false;
    const m = E.sampleRun(Q, q, k, E.MORE, lab, s), rest = m.seen.filter(x => x[0] && x[1] !== m.own).map(x => x[1]);
    if (m.seen.length !== n + 4 || JSON.stringify(m.seen.slice(0, n)) !== was || JSON.stringify(s.seen) !== was || m.own !== s.own || new Set(rest).size !== rest.length || String(count(m)[0]) !== String(m.counts) || m.counts.some((x, i) => x < s.counts[i])) kept = false;
  }
  ok(form && tallied, 'every sample carries the label of its shelf, a letter and two digits, and the bars count the labels');
  ok(alone, 'only the maker’s record ever comes up twice in a run, so no two shelves share a label and a label that repeats is a shelf that was read again');
  ok(kept, 'four more samples join the ones a run has. The old ones stay as they were, no bar gets shorter, and the record keeps its label');
  { const x = E.sampleRun(Q, 40, 800000, 64, rng(3)), y = E.sampleRun(Q, 40, 800000, 64, rng(4)); ok(x.own !== y.own, 'and the next run gives out other labels, so they say nothing about the maker’s address'); }
  { let same = true; for (const constant of [0, 0.5, 0.999999]) { const s = E.sampleRun(Q, 40, 800000, 128, () => constant); if (s.seen.length !== 128) same = false; } ok(same, 'labels are found even when chance stands still, as it does in the browser tests'); }
  const at = (list, wrong = []) => ({own: 'H37', seen: list, counts: count({seen: list})[0], n: list.length, none: 0, hits: list.filter(x => x[1] === 'H37').length, wrong}), H = [12, 'H37'];
  ok(E.AISLE === 12 && E.aisleHolds(at([[12, 'B41'], H, H]), 12) && E.aisleHolds(at([H, [12, 'B41']]), 12) && !E.aisleHolds(at([[12, 'B41'], H]), 12) && !E.aisleHolds(at([[12, 'B41']]), 12) && !E.aisleHolds(at([H, H, [3, 'C20']]), 3) && E.shelfIn(at([[6, 'B41'], [6, 'F29'], [6, 'D82']]), 6) === 'B41', 'checking an aisle opens the shelf that came up most often there, and the first of them when several share that place');
  // a run that an earlier build had saved gets labels that lead to the very same end
  { let true_ = true; for (let r = 0; r < 4000; r++) { const n = 1 + r % 5, h = r % (n + 1), u = lab(), old = {n: n + 2, counts: Array.from({length: 16}, (_, i) => (i === 11 ? n : i === 2 ? 2 : 0)), none: 0, hits: h, u, wrong: []}, now = E.labelled(old, lab), won = h >= 2 || (h === 1 && u < 1 / n);
      if (String(now.counts) !== String(old.counts) || now.hits !== h || E.aisleHolds(now, 12) !== won) true_ = false; } ok(true_, 'a run saved by an earlier build keeps its bars and its outcome when it is given labels'); }
  const run = (hits, k, wrong = []) => ({hits, n: 4, counts: Array.from({length: 16}, (_, i) => (i + 1 === E.AISLE ? k : i < 3 ? 1 : 0)), wrong});
  ok(E.canAdd(run(0, 1)) && !E.canAdd(run(0, 1, [1])) && !E.canAdd({...run(0, 1), n: 128}) && E.canAdd({...run(0, 1), n: 124}) && !E.canAdd(null), 'samples can be added until the first shelf is opened, up to the 128 the machine can be set to');
  ok(E.runOpen(run(0, 1)) && E.runOpen(run(0, 1, [1])) && !E.runOpen(run(0, 1, [1, 2])) && !E.runOpen({hits: 0, counts: Array(16).fill(0), wrong: []}) && !E.runOpen({hits: 0, counts: [4, ...Array(15).fill(0)], wrong: [1]}) && !E.runOpen(null), 'a run can be read until two checks are used up or no other aisle came up'); }
// Balance. A simulated crew checks the two tallest bars, the tallest first, and breaks equal heights by chance. These are the
// numbers the organisers' papers quote. They describe that strategy and nobody's real play.
const tallest = (s, rand) => s.counts.map((c, i) => [c, rand(), i + 1]).filter(x => x[0]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, 2).map(x => x[2]);
// Another crew reads the labels first: an aisle in which a shelf has come back goes before a tall one.
const labelled = (s, rand) => s.counts.map((c, i) => { const n = {}; for (const x of E.labelsIn(s, i + 1)) n[x] = (n[x] || 0) + 1; const m = Math.max(0, ...Object.values(n)); return [m > 1 ? m : 0, c, rand(), i + 1]; }).filter(x => x[1]).sort((a, b) => b[0] - a[0] || b[1] - a[1] || a[2] - b[2]).slice(0, 2).map(x => x[3]);
{ const RUNS = 20000, found = (k, n, seed, more) => { const rand = rng(seed); let won = 0, read = 0;
    for (let r = 0; r < RUNS; r++) { let s = E.sampleRun(Q, 40, k, n, rand); if (more) s = E.sampleRun(Q, 40, k, E.MORE, rand, s); if (tallest(s, rand).some(a => E.aisleHolds(s, a))) won++; if (labelled(s, rand).some(a => E.aisleHolds(s, a))) read++; }
    return [100 * won / RUNS, 100 * read / RUNS]; };
  for (const [k, n, more, want, wantRead] of [[100000, 64, 0, 33.4, 62.3], [400000, 1, 0, 30, 30], [400000, 4, 0, 55.8, 55.8], [400000, 8, 0, 78, 79.1], [400000, 16, 0, 95.2, 97.8], [600000, 4, 0, 71.6, 71.8], [600000, 8, 0, 92, 92.6], [800000, 1, 0, 39.6, 39.6], [800000, 1, 1, 76, 76.2], [800000, 2, 0, 61.8, 61.8], [800000, 4, 0, 69.4, 69.4], [800000, 8, 0, 90.6, 91.2], [800000, 16, 0, 99.1, 99.7], [1600000, 64, 0, 0.4, 0.5]]) {
    const [got, read] = found(k, n, k + n + more, more), cost = price(40, k, n) + (more ? E.moreCost(k) : 0), what = `${k} turns, ${n}${more ? ' + 4' : ''} ${n === 1 && !more ? 'sample' : 'samples'}, ${C.mmss(cost)}`; console.log(`${what}: found within two checks in ${got.toFixed(1)}% of ${RUNS} simulated runs by the tallest bars, in ${read.toFixed(1)}% by the labels`);
    ok(Math.abs(got - want) < 1.4 && Math.abs(read - wantRead) < 1.4, `${what}: about ${want}% by the tallest bars and ${wantRead}% by the labels (got ${got.toFixed(1)}% and ${read.toFixed(1)}%)`); } }
// The crew that the room is built for. It turns the needle nearly upright, takes one sample, and adds four at a time until a label has
// come back, twice at most.
{ const RUNS = 40000, rand = rng(1), twice = s => new Set(s.seen.map(x => x[1])).size < s.seen.length; let won = 0, paid = 0, sure = 0, wrong = 0;
  for (let r = 0; r < RUNS; r++) { let s = E.sampleRun(Q, 40, 800000, 1, rand); paid += price(40, 800000, 1); while (!twice(s) && s.seen.length < 9) { s = E.sampleRun(Q, 40, 800000, E.MORE, rand, s); paid += E.moreCost(800000); }
    const ok_ = labelled(s, rand).some(a => E.aisleHolds(s, a)); if (ok_) won++; if (twice(s)) { sure++; if (!E.aisleHolds(s, labelled(s, rand)[0])) wrong++; } }
  const pc = 100 * won / RUNS, mean = paid / RUNS; console.log(`800000 turns, one sample and then four more until a label comes back, twice at most: record found in ${pc.toFixed(1)}% of ${RUNS} runs for ${mean.toFixed(0)} s on average; ${wrong} of ${sure} repeated labels were wrong`);
  ok(Math.abs(pc - 94) < 1 && Math.abs(mean - 75) < 1, 'a crew that starts with one sample and adds four until a label comes back finds the record 94% of the time and pays 1:15 on average, as the organisers’ papers say');
  ok(wrong === 0, 'and a label that came back was the maker’s record every time'); }
// What the four more samples are worth. A run that comes back from four different aisles says next to nothing, and this is how often
// the same crew finds the record in it as it stands, and with four samples more.
{ const RUNS = 60000, rand = rng(1223); let four = 0, plain = 0, more = 0, read = 0;
  for (let r = 0; r < RUNS; r++) { const s = E.sampleRun(Q, 40, 800000, 4, rand); if (s.counts.filter(Boolean).length !== 4) continue; four++; if (tallest(s, rand).some(a => E.aisleHolds(s, a))) plain++;
    const m = E.sampleRun(Q, 40, 800000, E.MORE, rand, s); if (tallest(m, rand).some(a => E.aisleHolds(m, a))) more++; if (labelled(m, rand).some(a => E.aisleHolds(m, a))) read++; }
  const pc = (a, b) => 100 * a / b; console.log(`800000 turns, 4 samples: ${pc(four, RUNS).toFixed(1)}% of ${RUNS} runs name four different aisles; two checks then find the record in ${pc(plain, four).toFixed(1)}%, in ${pc(more, four).toFixed(1)}% after four more samples, and in ${pc(read, four).toFixed(1)}% when the labels are read as well`);
  ok(Math.abs(pc(four, RUNS) - 32) < 1 && Math.abs(pc(plain, four) - 36) < 2 && Math.abs(pc(more, four) - 80.5) < 2 && Math.abs(pc(read, four) - 82) < 1.5, 'a run that names four different aisles is worth four more samples, as the organisers’ papers say'); }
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
ok(!/shield|aspis|ΑΣΠΙΣ|buckler|armou?r|744|\blambda\b/i.test(src(H)) && HS.keypad.tiers.length === 3, 'no hint translates the lintel or says its word, though the keypad has three hints of its own');
ok(!/greek|language|translat/i.test(src([HS.alphabet, HS.keypad, HW.sign, HW.signClue])), 'nothing at the door names the lintel’s language');
ok(!/mirror|\bcast\b|copied/i.test(JSON.stringify([C.chamber.intro, C.chamber.notebook, C.chamber.walls, (({mirrored, ...rest}) => rest)(C.chamber.archive)])), 'nothing in the hall says a copy is mirrored or how the copies were made (only screen readers hear “mirrored”)');
ok(!/greek|3725|\b40\b|823,?549/i.test(src([HS.compare, HS.restore, HS.fault])) && !/Mira|Arun/.test(src([HS.compare, HS.restore, HS.fault, HW.pair, HW.pairClue, HW.sweep, HW.sweepClue, HW.scanner, HW.scannerClue])), 'no hint or warning in the last shift says whose scan is wrong');
// The hall in 3D: the field scanner's tabs say what each piece is and what is on it, never what it means.
const SC = C.chamber.scan, SP = SC.pieces, AR = DATA.archive;
ok(Object.keys(SP).join() === 'wallA,wallB,copyC,copyD,notebook,terminal,door' && Object.values(SP).every(p => p.code && p.name && p.kind && p.read.length === 2 && p.say), 'every piece in the hall has a scanner tab: a code, a name, what it is, two readings and a line for the close look');
ok(new Set(Object.values(SP).map(p => p.code)).size === 7, 'each tab has its own code');
ok(['wallA', 'wallB', 'copyC', 'copyD'].every((k, i) => SP[k].read[0][1] === `${AR.rows[i].length} signs`) && SP.notebook.read[0][1] === `${C.chamber.notebook.poem.length} handwritten lines` && SP.door.read[0][1] === `${AR.target.length} signs`, 'the scanner counts the signs on each wall, each copy and the door, and the lines in the notebook, as the room shows them');
ok(!/mirror|revers|backward|back to front|flip|right to left|from the right/i.test(src(SC)), 'no scanner tab says that a copy may be back to front');
ok(!/greek|english|translat|alphabet/i.test(src(SC)), 'no scanner tab names the language');
ok(!/001001|3725|744353|ΗΛΙΟΣ|ΥΔΩΡ|ΠΥΡ|ΓΑΙΑ|ΑΣΠΙΣ|shield|aspis|823,?549|\b40\b|\b(sun|water|fire|earth)\b/i.test(src(SC)), 'no scanner tab gives an answer');
ok(/asks for two words/.test(SP.terminal.say) && SC.use && SC.back && SC.skip, 'the terminal’s close look says what its screen asks for, and the stage has back and skip');
ok(/word above it will open it/.test(SP.door.say) && /three of its five signs on the walls/.test(SP.door.say) && /The eye and the torch are on neither/.test(SP.door.say) && /sets every sign beside its letter/.test(SP.door.goal) && /city archive/.test(SP.door.goal), 'at the inner door the crew learns its goal: the word above it, two signs no wall carries, and the page in the archive that gives their letters');
ok(!('manual' in SP) && !src(SC).includes('manual'), 'the manual page is not in the hall; the crew meets it at Grover’s machine');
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
  ok(/record by record/.test(SH.note) && /sets it aside/.test(SH.note) && !/[0-9]{4}/.test(all.replace('8', '')) && !/[\u0370-\u03FF]/.test(all) && !/copy|mirror|Greek/i.test(all), 'the archive scroll pictures a record-by-record search, with no size, no Greek and nothing about the copies'); }
ok(/locked/i.test(AA.grover.locked) && /Try to open/.test(AA.grover.tryOpen) && /lock box/.test(AA.grover.lockedOpen) && /notebook/.test(AA.grover.lockedOpen) && /seal/.test(KN) && /roll/.test(KN) && /square of letters/.test(KN) && /belong to no word/.test(KN) && /spell my name/.test(KN) && /no index/.test(KN), 'awake, Grover’s machine is locked; trying it opens the lock box, and the keeper’s note tells the crew what to do: cross out his words, read his name, find his seal in the roll');
{ const SL = AA.seal;
  ok(SL.steps.length === 3 && /Grover’s machine/.test(SL.kicker) && /three steps/.test(SL.boxFor) && /drawer/.test(SL.steps[1].sub) && /step 2/.test(SL.steps[0].next) && /step 3/.test(SL.steps[1].next) && /Entry 7, closed/.test(SL.folder(7, null)) && /seal 3436/.test(SL.folder(289, {name: 'X', seal: 3436})), 'the lock box belongs to Grover’s machine and sets out his seal in three steps, the roll as a drawer of folders'); }
ok(/straight line/.test(KN) && /sometimes backwards/.test(KN) && /share a letter/.test(KN) && /belong to no word/.test(KN) && /row by row/.test(KN) && /once/.test(AA.seal.boardHelp) && /eight are left over/.test(AA.seal.leftCount(20, 36)) && /crossed out a letter that belongs to none/.test(AA.seal.leftCount(7, 36)), 'the note and the square say how words run, that crossing words share a letter, what is left over and how to read it');
ok(AA.grover.name === 'Grover’s machine' && /recordings of three people/.test(AA.grover.open) && /last two stones/.test(AA.grover.open) && /trestle/.test(AA.grover.open) && !/cop(y|ies)|plaster|mirror/i.test(src(AA.grover)), 'open, Grover’s machine sends the crew to the three figures behind the trestle, without saying anything about the copies');
ok(!/seal/i.test(src(C.shift.record)) && C.shift.record.mark === 'The maker’s mark', 'the maker’s record carries a mark, so the keeper’s seal is the only seal in the hall');
{ const CH = C.chamber.intro, DI = C.door.intro, ST = C.shift.story, RT = C.shift.record.text, TT = C.shift.tune.text, all = [CH, DI, ...ST, ...C.shift.opening, RT, TT, AA.awake, AA.asleep].join(' ');
  ok(/walls are carved/.test(CH) && /plaster copies/.test(CH) && /notebook/.test(CH) && /terminal/.test(CH) && /Click anything in the room/.test(CH), 'the hall’s introduction names what lies in the room and says to click it');
  ok(/maker’s record, the page that sets every sign beside its letter/.test(AA.awake) && /lost its index/.test(AA.awake) && /no order/.test(AA.awake), 'the awake terminal says what the crew is looking for and why it is hard to find');
  ok(/exactly what was carved/.test(ST[0]) && /four inscriptions/.test(ST[0]) && /plaster copies C and D/.test(ST[0]) && /back to front/.test(ST[1]) && /scanned the real stones/.test(ST[1]) && ST.length === 2, 'the last shift opens with its reason: the machine needs all four inscriptions, two are left only as copies, and a copy can be back to front');
  ok(/inner door is still locked/.test(TT) && /Each sample sends the machine through the search again/.test(TT) && /How much time can we spend/.test(TT), 'the goal above the machine’s settings is the question the crew has to settle');
  ok([DI, RT].every(x => /torch and the eye/i.test(x)), 'the record and the door name the same two signs, so the crew sees why it searched');
  ok(!/greek|aspis|shield|ΑΣΠΙΣ|[\u0370-\u03FF]/i.test(all), 'none of these story lines names the language or the word on the lintel'); }
ok(HS.tiles.tiers.length === 3 && HS.roll.tiers.length === 3 && !/ΔΙΟΔΩΡΟΣ|Diodor|289|3436/.test(src([HS.tiles, HS.roll, HW.seal, HW.sealClue, AA.seal])), 'the seal’s hints and texts never give the keeper, his place or his seal');
ok(/asleep/.test(SP.terminal.read[1][1]) && /locked/.test(SP.terminal.readAwake[1][1]) && /unlocked/.test(SP.terminal.readOpen[1][1]) && /maker’s record/.test(SP.terminal.sayAwake), 'the terminal’s tab follows the story: asleep, then Grover’s machine locked, then unlocked');
ok(/sixty minutes/.test(C.dispatch.body[2]) && /Six to ten players/.test(C.dispatch.crew), 'the dispatch gives the crew sixty minutes, and is written for six to ten players');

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
ok(!/New Meridian|dust front|night crew|founders|barrier arch/i.test(allText), 'no trace of the old harbour story in player copy');
ok(!/[·•–—]/.test(allText), 'no middle dots, bullets, en or em dashes in player copy');
ok(!/\bactually\b/i.test(allText), 'house style: no "actually"');
const plates = C.lab.services.classical.plate + ' ' + C.lab.services.quantum.plate;
ok(!/trust|precise|accura|exact|floor|rough|fine/i.test(plates), 'service plates stay neutral');
{ const MP = C.chamber.manual.poem.join(' ');
  ok(/A shelf without a place can never answer/.test(MP) && /same small angle/.test(MP) && /At a quarter of a circle the record stands upright/.test(MP) && /it begins to lean away/.test(MP) && /Every sample repeats the turns/.test(MP), 'the manual page gives the four rules the machine is set by: a place for every shelf, one small angle for every turn, a quarter of a circle, and samples that repeat the turns');
  ok(!/[0-9]/.test(MP) && !/qubit|chance of|percent|probab/i.test(MP), 'and it gives no number of qubits, turns or samples and no odds');
  ok(!/several|count|more than|again and again|slip/i.test(MP), 'nor does it say how many samples to take, or that one is not enough. The crew works that out from what is wrong with the machine'); }
const STEPS = ['scan', 'gate', 'prep', 'cert', 'dials', 'walls', 'lock', 'tiles', 'roll', 'compare', 'restore', 'fault', 'pass', 'register', 'turns', 'samples', 'bars', 'alphabet', 'keypad'];
ok(Object.keys(HS).join() === STEPS.join() && STEPS.every(k => HS[k].tiers.length === 3), 'three hints for every one of the nineteen steps, the reversed scanner, the machine’s settings and the keypad included');
ok(STEPS.every(k => typeof HS[k].progress === 'function' && /\w/.test(HS[k].progressAbout)), 'and after them, at every step, a hint that says where the crew stands');
{ // the hints that follow progress, and the warning for a letter crossed out that belongs to no word
  const cells = E.wordCells(), used = new Set(cells.flat()), stray = [...Array(36).keys()].find(i => !used.has(i));
  ok(cells.length === 7 && cells.every(c => c.length >= 4) && E.tilesLeft() === E.SEAL.keeper, 'each of the keeper’s words lies once in his square, and the rest spell his name');
  const T = {gate: true, arch: {woke: true, in: {a: 'ΗΛΙΟΣ', b: 'ΥΔΩΡ', c: ['', '', ''], d: ['', '', '', '']}}, seal: {box: true, broken: false, strike: [...cells[0], stray], looks: [], tried: ''}, notebook: {}};
  const w = E.firstWrong(T), P = E.progress(T, 'tiles'), tx = HS.tiles.progress(P);
  ok(w && w.type === 'tiles' && w.w === 'stray' && w.r === Math.floor(stray / 6) + 1 && w.c === stray % 6 + 1 && /belongs to none of his seven words/.test(HW.stray(w.r, w.c)), 'a letter crossed out that belongs to none of his words is caught, by row and place');
  ok(P.done.length === 1 && P.todo.length === 6 && P.stray.length === 1 && /one is crossed out in full/.test(tx) && /You have not touched/.test(tx) && !tx.includes(E.SEAL.keeper), 'the square’s progress hint counts his words and names the rest by their signs, never his name');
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
{ // the report for every other step says what is done and what is open, and no more
  const T = {tray: 0, fw: ['A', '', '', ''], cpl: M.map(() => Array(6).fill(null)), lamps: [0, 0, 0, 0, 0, 0], optLog: [[], [-288.4, -290.2], [], []], svc: ['', 'classical', 'quantum', ''], qubits: [8, 8, 20, 8], dials: ['3', '', '', ''], certs: {}, prep: [null, null, null, null], trial: ['', '', '', ''],
    arch: {in: {a: '', b: 'ΥΔΩΡ', c: ['', '', ''], d: ['', '', '', '']}, reg: 5, turns: 10000, samples: 4}, shift: {pick: ['arun'], flip: {c: true, d: true}, fault: '', refused: [], trials: []}, seal: {strike: [], looks: []}, notebook: {}};
  T.cpl[0] = [0, 0, 0, null, 1, null]; const say = (k, i) => HS[k].progress(E.progress(T, k, i), i === undefined ? undefined : M[i].id, C.shift.crew);
  ok(/You have named the framework of sample A/.test(say('scan', 0)) && /Numbers 4 and 6 are still open/.test(say('scan', 0)) && /not named the framework of sample B/.test(say('scan', 1)), 'a survey’s report names the couplings still open');
  ok(/have not read any of the four/.test(say('gate')), 'the lamps’ report counts the surveys read');
  ok(/not run the optimiser on sample A/.test(say('prep', 0)) && /two runs on sample B/.test(say('prep', 1)) && !/28\d/.test(say('prep', 1)), 'the start state’s report counts the runs and gives no energy');
  ok(/not chosen a service for sample A/.test(say('cert', 0)) && /optimiser chosen for sample B/.test(say('cert', 1)) && /With 20 phase qubits/.test(say('cert', 2)) && /0\.00098 GU apart/.test(say('cert', 2)), 'a certificate’s report reads back the service and how far apart its readings stand');
  ok(/Dial A is set/.test(say('dials')) && /Dials B, C and D are still empty/.test(say('dials')), 'the dials’ report says which are set');
  ok(/word for wall B is right/.test(say('walls')) && /five letters/.test(say('walls')) && !/[\u0370-\u03FF]/.test(say('walls')), 'the walls’ report says which word is right and how long the other is');
  ok(/nobody has tried the lock/.test(say('lock')) && /You have chosen Arun’s scan and nobody else’s/.test(say('compare')), 'the lock’s and the recordings’ reports say what is left to try');
  ok(/torch and the fork still stand at opposite ends/.test(say('restore')), 'the copies’ report says which of the two clues they agree with');
  T.shift.flip.d = false; ok(/say whose scanner was reversed/.test(say('restore')) && /have not run the scan yet/.test(say('pass')) && /complete/.test(say('keypad')) && !/shield/i.test(say('keypad')), 'and so do those for the scan and the keypad');
  T.shift.fault = 'mira'; T.shift.pick = ['arun', 'sol']; ok(/two scans you chose can both be true/.test(say('fault')), 'with all four parts filled in, the report names the first one the evidence speaks against, beginning with the pair');
  T.shift.pick = ['mira', 'arun']; T.shift.flip = {c: false, d: false}; ok(/does not end the way the notebook says/.test(say('fault')), 'then copy C');
  T.shift.flip = {c: true, d: true}; ok(/opposite ends/.test(say('fault')), 'then copy D');
  T.shift.flip.d = false; T.shift.fault = 'sol'; ok(/a mark is left with no sign under it/.test(say('fault')), 'then the scanner, whoever was named');
  T.shift.fault = 'mira'; ok(/All four parts agree with the evidence/.test(say('fault')), 'and nothing when all four hold'); }
// No hint gives an answer: no code, digit set, word, sign reading, energy, qubit count or turn count.
const hintText = src(H) + Object.values(HS).map(d => d.tiers.map(t => (typeof t === 'function' ? t('A') : String(t))).join(' ')).join(' ');
ok(!/001001|10001001|3725|744353|ΗΛΙΟΣ|ΥΔΩΡ|ΠΥΡ|ΓΑΙΑ|823,?549|582,?337|\b40 (register )?qubits|−?28[1-9]\.\d|\b(25|26|28|29) (phase )?qubits/.test(hintText), 'no hint or warning gives an answer');
ok(!/torch|waves|hook|fork|spindle|lyre|\beye\b/.test(src([Object.assign({}, HS, {restore: null, fault: null}), HW.pairClue, HW.endingClue, HW.scannerClue])) && !/waves|hook|spindle|lyre|\beye\b/.test(src([HS.restore, HS.fault, HW.sweepClue])), 'no hint names the signs on a copy, except the torch and the fork that Sol names aloud');
ok(/2 minutes/.test(C.time.hint(120, 600)) && /Checked with 9:59 left/.test(H.ui.when(599)) && /into overtime/.test(H.ui.when(-30)), 'a hint costs 2 minutes; warnings are stamped with the time');
ok(/final report/.test(C.time.over(60, 30)) && /final report/.test(C.time.over(60, -30)) && /overtime/.test(C.time.over(60, -30)), 'the warning for a run past zero says the final report will note it');
ok(!/leaves/.test(C.time.run(97, 40)) && /leaves 1:03 on the clock/.test(C.time.run(97, 160)), 'a run that passes zero says nothing about what it leaves');

// 11. Hints follow progress. A fresh crew state, built the way the game builds one.
const S0 = () => ({done: false, gate: false, qpe: false, tray: 0, fw: ['', '', '', ''], cpl: M.map(() => Array(6).fill(null)), prep: [null, null, null, null],
  trial: ['', '', '', ''], certs: {}, lamps: [0, 0, 0, 0, 0, 0], dials: ['', '', '', ''], optLog: [[], [], [], []], notebook: {}, lit: false, slip: null,
  arch: {in: {a: '', b: '', c: ['', '', ''], d: ['', '', '', '']}, woke: false, sized: false, reg: E.ARC.register.min, turns: E.ARC.turns.min, samples: E.ARC.samples.min},
  svc: ['', '', '', ''], qubits: [8, 8, 8, 8],
  shift: {pick: [], flip: {c: false, d: false}, fault: '', refused: [], owed: 0, restored: false, trials: [], run: null},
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
S.seal.tried = ''; S.shift.pick = ['arun', 'sol']; S.shift.refused = ['arun+sol|as|as|sol']; ok(E.firstWrong(S) === null, 'the reconstruction counts only once the seal is broken'); S.shift.refused = []; S.shift.pick = ['arun'];
S.seal.broken = true; ok(E.hintStep(S).key === 'compare' && E.firstWrong(S) === null, 'with the seal broken, the step is the three recordings until two scans are chosen');
S.shift.pick = ['arun', 'sol']; ok(E.hintStep(S).key === 'restore' && E.firstWrong(S) === null, 'with two scans chosen the step is the copies, and a wrong choice is not called wrong before the machine has judged it');
S.shift.fault = 'arun'; ok(E.hintStep(S).key === 'fault' && E.firstWrong(S) === null, 'with a scanner named the step is the last part, still without a warning');
// The machine turns a reconstruction down in one sentence. The hint, which costs time, names the first part that was wrong in it, and
// only as long as the crew has not touched that part again.
S.shift.refused = [E.accountKey(S.shift)]; ok(JSON.stringify(E.firstWrong(S)) === '{"type":"compare","w":"pair"}', 'after a refusal the first wrong part is the pair that does not clash');
S.shift.pick = ['arun', 'mira']; ok(E.firstWrong(S).w === 'ending', 'once the pair is changed, the next is copy C as found, which the notebook catches');
S.shift.flip.c = true; ok(E.firstWrong(S) === null, 'a part the crew has changed since the refusal is not called wrong until it is submitted again');
S.shift.flip.d = true; S.shift.refused.push(E.accountKey(S.shift)); ok(E.firstWrong(S).w === 'sweep', 'copy D turned over is caught by Sol’s sweep');
S.shift.flip.d = false; S.shift.refused.push(E.accountKey(S.shift)); ok(JSON.stringify(E.firstWrong(S)) === '{"type":"fault","w":"scanner"}', 'the wrong scanner is caught');
S.shift.fault = 'mira'; S.shift.restored = true; S.arch.in.c = ['j', 'f', 'i']; S.arch.in.d = ['k', 'l', 'c', 'l']; ok(E.hintStep(S).key === 'pass' && E.firstWrong(S) === null, 'with the reconstruction accepted, the step is the scan that sizes the archive');
// Grover's machine, setting by setting. Experiments are never wrong entries: only a run that was paid for and lost can bring a warning.
{ const A = S.arch, sh = S.shift, q = E.queryKey(A.in), say = k => HS[k].progress(E.progress(S, k)), deg = k => E.lean(E.groverModel(E.archiveQuery(A.in), A.reg), k) * 180 / Math.PI;
  const test = (reg, turns) => { const was = A.reg; A.reg = reg; const angle = deg(turns); A.reg = was; sh.trials.push({id: sh.trials.length + 1, kind: 'test', q, reg, turns, angle, fee: E.estimateCost()}); };
  A.sized = true; ok(A.reg === 5 && A.turns === 10000 && A.samples === 1 && E.hintStep(S).key === 'register' && E.firstWrong(S) === null, 'with the archive counted, the step is the register, and its starting size of 5 is not a wrong entry');
  ok(/stands at 5 qubits/.test(say('register')) && /32 places/.test(say('register')) && /1,099,511,627,776 records/.test(say('register')) && !/\b(enough|short|too)\b/.test(say('register')), 'the register’s progress hint sets the two numbers side by side and draws no conclusion');
  A.reg = 39; ok(E.hintStep(S).key === 'register' && E.firstWrong(S) === null, 'with 39 qubits the step is still the register, without a warning');
  A.reg = 40; ok(E.hintStep(S).key === 'turns' && E.firstWrong(S) === null && /not made an estimate yet/.test(say('turns')), 'with a place for every shelf, the step is the turns');
  test(40, 10000); ok(E.hintStep(S).key === 'turns' && /was for 10,000 turns/.test(say('turns')) && /1\.09 degrees/.test(say('turns')) && /Upright is 90 degrees/.test(say('turns')), 'after one estimate near the start, the turns stay the step, and the hint reads back what the crew paid for');
  A.turns = 800000; ok(E.hintStep(S).key === 'samples' && E.firstWrong(S) === null, 'turns set from that one estimate, without another, move the hints on to the samples');
  ok(/800,000 turns and 1 sample\. /.test(say('samples')), 'a single sample is not called samples');
  ok(/You have no estimate for these turns/.test(say('samples')) && !/87|\b(near|enough|right|good)\b/.test(say('samples')), 'and the samples’ hint does not say where a needle nobody paid for would stand or whether the turns are right');
  A.turns = 1600000; ok(E.hintStep(S).key === 'samples' && E.firstWrong(S) === null && !/\b(past|far|too)\b/.test(say('samples')), 'turns without an estimate that run far past upright bring no warning and no telling hint');
  test(40, 1600000); ok(E.hintStep(S).key === 'turns' && E.firstWrong(S) === null && /You have turned past it/.test(say('turns')), 'once the crew has paid to see that needle, the step is the turns again');
  A.reg = 41; ok(E.hintStep(S).key === 'turns' && /changed the register since your last estimate/.test(say('turns')), 'another register asks for a new estimate, because a turn moves the needle by another angle there');
  A.reg = 40; A.turns = 400000; const counts = Array(16).fill(0); counts[11] = 2; counts[2] = 1; counts[6] = 1;
  sh.run = {id: 9, reg: 40, turns: 400000, n: 4, fee: 42, wrong: [], own: 'H37', seen: [[3, 'K17'], [12, 'H37'], [7, 'B41'], [12, 'H37']], counts, none: 0, hits: 2}; sh.trials.push({id: 9, kind: 'run', q, reg: 40, turns: 400000, n: 4, fee: 42, none: 0, miss: [], found: 0});
  ok(E.hintStep(S).key === 'bars' && E.firstWrong(S) === null && /tallest bar holds 2 of the 4 samples/.test(say('bars')) && /two checks left/.test(say('bars')) && !/aisle 1?\d|1[0-6]/.test(say('bars')) && !/H37|K17/.test(say('bars')), 'while a run waits to be read, the step is its bars, and the hint counts them without naming an aisle or a label');
  ok(/a label has come up more than once/.test(say('bars')) && /you can still add samples until you use the first/.test(say('bars')), 'it says whether a label has come back, and that samples can still be added');
  sh.run.wrong = [3]; ok(E.hintStep(S).key === 'bars' && /one check left/.test(say('bars')) && !/add samples/.test(say('bars')), 'after one wrong check the bars are still the step');
  sh.run.wrong = [3, 7]; ok(E.hintStep(S).key === 'samples' && E.firstWrong(S) === null, 'with that run lost, the step is the samples again, and 400,000 turns are not called wrong, because one sample there is worth nearly as much as the best');
  A.turns = 200000; ok(E.firstWrong(S) === null, 'turns that were set and never run are not called wrong either'); sh.trials.push({id: 12, kind: 'run', q, reg: 40, turns: 200000, n: 4, fee: 38, none: 0, miss: [], found: 0});
  ok(JSON.stringify(E.firstWrong(S)) === '{"type":"turns","w":"few","k":200000}' && /200,000 turns/.test(HW.few(200000)), 'only a run that was paid for and lost far short of upright brings a warning about too few turns');
  sh.run = {...sh.run, n: 1, wrong: [], seen: [[3, 'K17']], counts: counts.map((k, i) => (i === 2 ? 1 : 0)), hits: 0}; ok(E.hintStep(S).key === 'bars' && /^You have a single sample, and nothing yet to hold it against\. You have two checks left, and you can still add samples/.test(say('bars')), 'a single sample gets a report of its own, which says that there is nothing yet to compare it with'); sh.run = null;
  sh.trials.push({id: 10, kind: 'run', q, reg: 40, turns: 1600000, n: 4, fee: 66, none: 0, miss: [], found: 0}); A.turns = 1600000; ok(E.firstWrong(S).w === 'many', 'and a lost run far past upright is said to be past it');
  A.turns = 800000; sh.trials.push({id: 11, kind: 'run', q, reg: 40, turns: 800000, n: 4, fee: 50, none: 0, miss: [], found: 0}); ok(E.firstWrong(S) === null, 'a run with good turns that lost by bad luck is never called wrong'); }
S.slip = {ok: true}; ok(E.hintStep(S).key === 'alphabet', 'with the record found, the step is the lintel');
S.notebook = {l: 'Σ'}; ok(JSON.stringify(E.firstWrong(S)) === '{"type":"alphabet","w":"sign","s":"l"}', 'a wrong letter on a lintel sign is caught');
S.notebook = {a: 'Ω'}; ok(E.firstWrong(S) === null, 'a sign that is not on the lintel is not checked');
S.lit = true; ok(E.hintStep(S).key === 'keypad' && E.firstWrong(S) === null, 'once the lintel glows, the step is the keypad');
S.done = true; ok(E.hintStep(S).key === 'done', 'after the door, no step');

// 12. The last shift: which scans clash, which reconstruction holds, and what the machine then predicts.
{ const T = C.shift, crew = E.SURVEY.crew, pairs = [['arun', 'mira'], ['arun', 'sol'], ['mira', 'sol']];
  ok(pairs.map(p => E.scansClash(...p)).join() === 'true,false,false' && pairs.every(([x, y]) => E.scansClash(x, y) === E.scansClash(y, x)) && E.suspects().join() === 'arun,mira', 'only Arun’s and Mira’s scans disagree, whichever is picked first');
  const all = []; for (const pick of pairs) for (const c of [false, true]) for (const d of [false, true]) for (const fault of crew) all.push({pick, flip: {c, d}, fault});
  const right = all.filter(x => E.surveyProblem(x) === null), by = k => all.filter(x => E.surveyProblem(x) === k).length;
  ok(all.length === 36 && right.length === 1 && E.accountKey(right[0]) === 'arun+mira|over|as|mira' && new Set(all.map(E.accountKey)).size === 36, 'one of the 36 reconstructions holds: Arun and Mira disagree, copy C is turned over, copy D stays as found, and Mira’s scanner was reversed');
  ok(by('pair') === 24 && by('ending') === 6 && by('sweep') === 3 && by('scanner') === 2, 'the evidence settles a wrong one in order: the pair, the notebook, Sol’s sweep, then the scanner');
  ok(E.surveyProblem({pick: [], flip: {}, fault: ''}) === 'unpicked' && E.surveyProblem({pick: ['arun', 'mira'], flip: {c: true, d: false}}) === 'nobody' && E.surveyProblem({pick: ['mira', 'arun'], flip: {c: true, d: false}, fault: 'mira'}) === null && E.accountKey({pick: ['mira', 'arun'], flip: {c: true}, fault: 'mira'}) === E.accountKey(right[0]), 'an unfinished one is only unfinished, and the order in which the two scans were chosen makes no difference');
  // what the holograms throw onto the stones, and whether each mark comes to lie on its own sign
  const pic = x => E.projected(x).map(m => `${m.who} ${m.stone}${m.at}${m.moved ? ` from ${m.from}` : ''} ${m.sits ? 'sits' : 'misses'}`).join(', ');
  ok(pic(right[0]) === 'arun D0 sits, mira D3 from 0 sits, sol C0 sits, sol D0 sits', 'thrown onto the right reconstruction, every mark finds its sign, and Mira’s crosses to the far end');
  const all_ = all.filter(x => E.projected(x).every(m => m.sits)); ok(all_.length === 6 && new Set(all_.map(x => E.accountKey(x).split('|').slice(1).join('|'))).size === 2 && E.surveyProblem({flip: {c: false, d: true}, fault: 'arun'}) === 'ending', 'one other way to set the stones satisfies all three scans, the mirror image with Arun accused, and only the notebook rules it out');
  ok(E.projected({flip: {c: true, d: false}, fault: 'sol'}).filter(m => m.who === 'sol').every(m => m.sits && !m.moved), 'accusing Sol changes nothing about Sol’s own two marks, because the scan never named an end');
  ok(E.castRow('C', false).join() === 'i~,f~,j' && E.castRow('C', true).join('') === E.archiveTruth().c.join('') && E.castRow('D', false).join('') === E.archiveTruth().d.join(''), 'turned over, copy C shows the true third row; copy D shows the true fourth as found');
  ok(typeof T.restore.no === 'string' && /what stays the same when a scan is reversed/.test(T.restore.no) && !/Arun|Mira|Sol|copy|pair|notebook|scanner|third|fourth/i.test(T.restore.no) && !/Arun|Mira|Sol|copy|notebook|scanner/i.test(T.restore.show.nope + T.restore.same), 'every wrong reconstruction gets the same sentence, which does not say what is wrong with it');
  ok(['ending', 'sweep', 'scanner', 'pair', 'few', 'many'].every(k => HW[k] && HW[`${k}Clue`]), 'and every mistake has a warning in the hints');
  ok(T.restore.run === 'Submit reconstruction' && T.restore.price(true, 15) === 'The first mistake costs nothing. Every one after that costs 15 seconds.' && T.restore.price(false, 15) === 'Another mistake will cost 15 seconds.', 'the price stands beside the one button');
  ok(C.chamber.manual.note.join(' ') === 'We returned to the same aisle three times yesterday. Three different shelves. Sol told me to write down the shelf numbers next time.', 'somebody has written about shelf numbers on the manual page, and nothing else at the machine explains the labels');
  ok(crew.every(k => T.crew[k].name && T.crew[k].role && T.crew[k].words) && /fork/.test(T.crew.arun.words) && /eyes/.test(T.crew.mira.words) && /same end/.test(T.crew.sol.words), 'each worker has a name, a trade and words that hold the clue without sound');
  ok(!/revers|backward|mirror|wrong/i.test(src(T.crew)) && /told the truth/.test(T.restore.foundText('Mira')), 'no worker says which scan is reversed, and the answer clears all three of lying');
  const deg = k => E.lean(g40, k) * 180 / Math.PI, pc = k => 100 * E.chance(g40, k);
  [[10000, 1.09, 0.036], [100000, 10.93, 3.594], [400000, 43.71, 47.755], [600000, 65.57, 82.895], [800000, 87.43, 99.798], [820000, 89.61, 99.995], [1600000, 174.85, 0.805]].forEach(([k, a, c]) => ok(Math.abs(deg(k) - a) < 0.005 && Math.abs(pc(k) - c) < 0.001, `${k} turns take the needle to ${a} degrees and ${c}%`));
  const U = T.tune; ok(/^The probability estimator works out how likely/.test(U.estimate.about) && /if nothing slips/.test(U.estimate.about) && /no shelf is opened/.test(U.estimate.about) && /watch it again for nothing/.test(U.estimate.paid) && /cannot reach every shelf/.test(U.short) && /estimate costs nothing/.test(U.estimate.free), 'the console says what the probability estimator does and what it leaves out, that it can be watched again for nothing, and why a small register cannot run');
  ok(/bars count visits to each aisle/.test(U.job.how(2)) && /opens the shelf it saw most often there/.test(U.job.how(2)) && /two checks/.test(U.job.how(2)) && /one check/.test(U.job.how(1)) && /will replace its samples/.test(U.machine.replace(1)) && U.job.check(7) === 'Check aisle 7', 'the window of samples says what a bar is, what a check opens and how many are left');
  ok(U.machine.samples(1) === '1 sample' && U.machine.samples(64) === '64 samples' && U.job.sub(40, 800000, 1) === '40 qubits, 800,000 turns, 1 sample' && /in your only sample/.test(U.job.chosen(3, 1, 1)) && /3 of 4 samples/.test(U.job.chosen(3, 3, 4)) && /^The sample reached no shelf/.test(U.job.nowhere(1, 1)) && /That was your only sample/.test(U.job.only(3, 'A ledger', 'K17', 1)) && /No other aisle came up/.test(U.job.only(3, 'A ledger', 'K17', 4)) && /The bronze line shows where the first bar stood/.test(U.job.added(5, 1)) && /with 1 sample$/.test(C.time.what.machine(1)), 'every text that counts samples can count to one');
  ok(/broke in the war/.test(U.stabiliser) && /may slip on any turn/.test(U.stabiliser) && /names any shelf at all/.test(U.stabiliser) && /The war damaged it, but it still runs/.test(T.scan.foundText) && /flickers/.test(U.job.turning), 'the crew hears about the damage before it reaches the machine, reads what it does beside the controls, and sees it again while the machine runs');
  { const R = T.restore, one = [T.stones.C, T.stones.D, R.pair, R.scanner]; ok(new Set(one).size === 4 && !('names' in R) && !('either' in R) && !('one' in R) && !/cop(y|ies) [CD]\b/i.test(src(R)) && !/cop(y|ies) [CD]\b/i.test(src([HS.restore, HS.fault, HW])), 'in the reconstruction and its hints everything has one name, and nothing calls a stone by a letter'); }
  ok([U.share.part, U.share.quarter, U.share.half, U.share.all].join() === 'Uses part of the window,Uses at least a quarter,Uses at least half,Uses all remaining time', 'the bar beside a price says in words how much of the time it takes');
  // the odds belong to the director’s desk: a crew reads the needle, and apart from the probability estimator's name, its button
  // and the one line that says what it does, no text a player can meet at the machine speaks of a chance, or points to an aisle
  const {name, about, run, ...est} = U.estimate; ok(!/%|\d|per cent|percent|odds|expected|ready|best|enough/i.test(name + about + run) && !/simulator/i.test(src(C)), 'the probability estimator promises no number, and nothing in the game is called a simulator any more');
  ok(!/%|per cent|percent|probab|likely|odds|expected|ready to run|best/i.test(src({...U, estimate: est})) && !/%|per cent|percent|probab|odds/i.test(src([HS.register, HS.turns, HS.samples, HS.bars, HW.few, HW.fewClue, HW.many, HW.manyClue])) && !/aisle 12|\btwelve\b/i.test(src(T) + src(H)), 'nothing at the machine and no hint gives a chance, praises a setting or names the aisle');
  ok(!/greek|language|translat|aspis|shield|[\u0370-\u03FF]/i.test(src(T)), 'nothing in the last shift names the lintel’s language, its word or a letter');
  ok(!/3436|3725|744353|823,?549|820,?000|800,?000|\b40\b/.test(src(T)), 'nothing in the last shift gives a code, the qubits or the turns'); }

ok(E.signRows('c').join('') === 'AD' && E.signRows('j').join('') === 'C', 'the spindle appears in rubbings A and D, the torch only in C');

// The house style for everything a player can read: sentences a person would say, so no semicolon and no colon in them.
{ const bad = []; (function walk(o, at) { if (typeof o === 'string') { if (/[;:]/.test(o.replace(/&[a-z]+;/g, ''))) bad.push(at); } else if (o && typeof o === 'object') for (const k in o) walk(o[k], `${at}.${k}`); })(C, 'C');
  ok(!bad.length, `player copy has no semicolon and no colon${bad.length ? ': ' + bad.join(', ') : ''}`); }

console.log(`${checks} checks passed`);
