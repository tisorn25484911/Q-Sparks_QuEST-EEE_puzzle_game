// The Marble Gate, edition 3 draft. Pure logic: no DOM access in this file.
// Everything here runs in the browser and in Node (tests/check.cjs).
'use strict';
const ENGINE = (() => {
  const {molecules: M, archive: A, encoding: ENC, seal: SEAL} = DATA;
  const GREEK = 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ';
  const GRID = 64; // reporting grid: 1/64 GU

  // Symmetric eigendecomposition: Householder tridiagonalisation and implicit QL (after JAMA).
  function eigSym(rows) {
    const n = rows.length, V = rows.map(r => Float64Array.from(r)), d = new Float64Array(n), e = new Float64Array(n);
    for (let j = 0; j < n; j++) d[j] = V[n - 1][j];
    for (let i = n - 1; i > 0; i--) {
      let scale = 0, h = 0;
      for (let k = 0; k < i; k++) scale += Math.abs(d[k]);
      if (scale === 0) {
        e[i] = d[i - 1];
        for (let j = 0; j < i; j++) { d[j] = V[i - 1][j]; V[i][j] = 0; V[j][i] = 0; }
      } else {
        for (let k = 0; k < i; k++) { d[k] /= scale; h += d[k] * d[k]; }
        let f = d[i - 1], g = Math.sqrt(h);
        if (f > 0) g = -g;
        e[i] = scale * g; h -= f * g; d[i - 1] = f - g;
        for (let j = 0; j < i; j++) e[j] = 0;
        for (let j = 0; j < i; j++) {
          f = d[j]; V[j][i] = f; g = e[j] + V[j][j] * f;
          for (let k = j + 1; k <= i - 1; k++) { g += V[k][j] * d[k]; e[k] += V[k][j] * f; }
          e[j] = g;
        }
        f = 0;
        for (let j = 0; j < i; j++) { e[j] /= h; f += e[j] * d[j]; }
        const hh = f / (h + h);
        for (let j = 0; j < i; j++) e[j] -= hh * d[j];
        for (let j = 0; j < i; j++) {
          f = d[j]; g = e[j];
          for (let k = j; k <= i - 1; k++) V[k][j] -= (f * e[k] + g * d[k]);
          d[j] = V[i - 1][j]; V[i][j] = 0;
        }
      }
      d[i] = h;
    }
    for (let i = 0; i < n - 1; i++) {
      V[n - 1][i] = V[i][i]; V[i][i] = 1;
      const h = d[i + 1];
      if (h !== 0) {
        for (let k = 0; k <= i; k++) d[k] = V[k][i + 1] / h;
        for (let j = 0; j <= i; j++) {
          let g = 0;
          for (let k = 0; k <= i; k++) g += V[k][i + 1] * V[k][j];
          for (let k = 0; k <= i; k++) V[k][j] -= g * d[k];
        }
      }
      for (let k = 0; k <= i; k++) V[k][i + 1] = 0;
    }
    for (let j = 0; j < n; j++) { d[j] = V[n - 1][j]; V[n - 1][j] = 0; }
    V[n - 1][n - 1] = 1; e[0] = 0;
    for (let i = 1; i < n; i++) e[i - 1] = e[i];
    e[n - 1] = 0;
    let f = 0, tst1 = 0;
    const eps = 2 ** -52;
    for (let l = 0; l < n; l++) {
      tst1 = Math.max(tst1, Math.abs(d[l]) + Math.abs(e[l]));
      let m = l;
      while (m < n) { if (Math.abs(e[m]) <= eps * tst1) break; m++; }
      if (m > l) {
        let guard = 0;
        do {
          if (++guard > 200) throw Error('Eigen solver did not converge');
          let g = d[l], p = (d[l + 1] - g) / (2 * e[l]), r = Math.hypot(p, 1);
          if (p < 0) r = -r;
          d[l] = e[l] / (p + r); d[l + 1] = e[l] * (p + r);
          const dl1 = d[l + 1];
          let h = g - d[l];
          for (let i = l + 2; i < n; i++) d[i] -= h;
          f += h;
          p = d[m];
          let c = 1, c2 = 1, c3 = 1, s = 0, s2 = 0;
          const el1 = e[l + 1];
          for (let i = m - 1; i >= l; i--) {
            c3 = c2; c2 = c; s2 = s;
            g = c * e[i]; h = c * p; r = Math.hypot(p, e[i]);
            e[i + 1] = s * r; s = e[i] / r; c = p / r;
            p = c * d[i] - s * g; d[i + 1] = h + s * (c * g + s * d[i]);
            for (let k = 0; k < n; k++) { h = V[k][i + 1]; V[k][i + 1] = s * V[k][i] + c * h; V[k][i] = c * V[k][i] - s * h; }
          }
          p = -s * s2 * c3 * el1 * e[l] / dl1; e[l] = s * p; d[l] = c * p;
        } while (Math.abs(e[l]) > eps * tst1);
      }
      d[l] += f; e[l] = 0;
    }
    const order = [...Array(n).keys()].sort((a, b) => d[a] - d[b]);
    return {
      values: order.map(i => d[i]),
      vector(j) { const c = order[j]; return Float64Array.from({length: n}, (_, k) => V[k][c]); },
      component(j, psi) { const c = order[j]; let s = 0; for (let k = 0; k < n; k++) s += V[k][c] * psi[k]; return s; }
    };
  }

  // Couplings: an array of six values, 0 intact, 1 weakened. A weakened coupling carries the sample's
  // strain (a few parts per million, from encoding.json), which lifts the floor energy a set drift
  // above the approved energy. The dial is that drift rounded to one significant figure.
  const maskKey = mask => mask.map(v => (+v ? 1 : 0)).join('');
  const strainOf = f => ENC.samples[f.id].strain;
  function weights(f, mask) {
    const w = f.edges.map(() => 1), s = strainOf(f);
    f.probes.forEach(([u, v], k) => {
      if (+mask[k]) { const idx = f.edges.findIndex(([a, b]) => a === u && b === v); w[idx] = 1 - s; }
    });
    return w;
  }
  function hamiltonian(f, mask) {
    const n = f.n, rows = Array.from({length: n}, () => new Float64Array(n)), w = weights(f, mask);
    f.edges.forEach(([u, v], i) => { rows[u][v] = rows[v][u] = -100 * w[i]; });
    return rows;
  }
  const cache = new Map();
  function spectrum(i, mask) {
    const key = i + ':' + maskKey(mask);
    if (!cache.has(key)) cache.set(key, eigSym(hamiltonian(M[i], mask)));
    return cache.get(key);
  }
  const floorEnergy = (i, mask = M[i].mask) => spectrum(i, mask).values[0];
  // The dial rule: a distance rounded to one significant figure, read as that figure.
  function lead(d) {
    if (!(d > 0)) return null;
    const k = Math.floor(Math.log10(d)), v = Math.round(d / 10 ** k);
    return v === 10 ? 1 : v;
  }
  // Decimal places worth showing for readings a given distance apart: one more than the spacing resolves.
  const dpFor = s => (s >= 1 ? 0 : Math.ceil(Math.log10(1 / s)) + 1);
  const fix = (x, dp) => (x < 0 ? '−' : '') + Math.abs(x).toFixed(dp);
  const toGrid = E => Math.round(GRID * (E + 512)) / GRID - 512;
  const gridBin = E => Math.round(GRID * (E + 512));

  // Start states for the quantum estimator.
  function seeded(seed) { let x = seed >>> 0; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; }
  function startState(i, kind) {
    const f = M[i], n = f.n;
    let v;
    if (kind === 'warm') {
      const sp = spectrum(i, [0, 0, 0, 0, 0, 0]);
      v = sp.vector(0);
      let s = 0; for (const x of v) s += x;
      if (s < 0) v = v.map(x => -x);
    } else if (kind === 'even') {
      v = new Float64Array(n).fill(1 / Math.sqrt(n));
    } else {
      const r = seeded(9173 + 101 * i);
      v = Float64Array.from({length: n}, () => { const u1 = Math.max(r(), 1e-12), u2 = r(); return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2); });
      let s = 0; for (const x of v) s += x * x;
      s = Math.sqrt(s); v = v.map(x => x / s);
    }
    return v;
  }

  // Weight of each eigen-branch in a start state: |<E_j|start>|^2, merged where branches share a 1/64 GU reading.
  function branches(i, mask, kind) {
    const sp = spectrum(i, mask), psi = startState(i, kind), out = new Map();
    sp.values.forEach((E, j) => {
      const c = sp.component(j, psi), p = c * c, b = gridBin(E);
      out.set(b, (out.get(b) || 0) + p);
    });
    return [...out.entries()].map(([b, p]) => ({bin: b, E: b / GRID - 512, p})).sort((a, b) => a.E - b.E);
  }
  // Phase estimation with t phase qubits. The register reads the phase of exp[2 pi i (H + 512)/1024],
  // so readings are 1024/2^t GU apart. Each branch spreads over nearby readings by the exact
  // finite-register (Fejér) law, weighted by its overlap with the start state.
  const fejer = (d, N) => (Math.abs(d) < 1e-9 ? 1 : (Math.sin(Math.PI * d) / (N * Math.sin(Math.PI * d / N))) ** 2);
  function readings(i, mask, kind, t = 16) {
    const sp = spectrum(i, mask), psi = startState(i, kind), N = 2 ** t, width = 1024 / N, P = new Map();
    const add = (m, p) => P.set(m, (P.get(m) || 0) + p);
    sp.values.forEach((E, j) => {
      const c = sp.component(j, psi), w = c * c;
      if (w < 1e-9) return;
      const x = (E + 512) * (N / 1024); // exact scaling by a power of two keeps the fine phase
      if (N <= 256) { for (let m = 0; m < N; m++) add(m, w * fejer(x - m, N)); }
      else { const m0 = Math.round(x); for (let m = m0 - 48; m <= m0 + 48; m++) add(((m % N) + N) % N, w * fejer(x - m, N)); }
    });
    const out = [];
    P.forEach((p, m) => { if (p > 1e-7) out.push({bin: m, E: -512 + m * width, p, width}); });
    return out.sort((a, b) => a.E - b.E);
  }
  // Mission time for one estimator run, in seconds: the longest controlled evolution doubles with each
  // phase qubit. Runs below 26 qubits cost nothing measurable; 26 costs 1 second, 31 costs 32 seconds.
  const QMIN = 4, QMAX = 40;
  const qpeCost = t => (t < 26 ? 0 : 2 ** (t - 26));

  // Classical optimiser: a trial state from a random start, improved by noisy gradient steps on its energy
  // for a fixed budget of 60 steps. Its energy never falls below the true floor (no trial state can go lower)
  // and repeated runs disagree. Where each run lands is set in encoding.json: run k lands at the sample's
  // average plus the k-th offset, so that four or more runs average to within 0.2 GU of the average while
  // one to three runs do not. The curve comes from the simulation whose natural end is closest, eased onto
  // that landing point over the run.
  const SAMP = i => ENC.samples[M[i].id];
  const average = i => SAMP(i).average;
  const TOL = ENC.optimiser.tolerance;
  function runValue(i, run) { const s = SAMP(i), o = s.runs; return Math.round((s.average + o[((run % o.length) + o.length) % o.length]) * 10) / 10; }
  function simulate(i, mask, seed, steps) {
    const f = M[i], n = f.n, w = weights(f, mask), Ed = f.edges, r = seeded(seed);
    const gauss = () => { const u1 = Math.max(r(), 1e-12), u2 = r(); return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2); };
    let v = Float64Array.from({length: n}, gauss);
    const norm = a => { let q = 0; for (const x of a) q += x * x; q = Math.sqrt(q); for (let k = 0; k < a.length; k++) a[k] /= q; return a; };
    norm(v);
    const frames = [];
    const energyOf = vec => { const av = new Float64Array(n); for (let e = 0; e < Ed.length; e++) { const [a, b] = Ed[e]; av[a] += vec[b] * w[e]; av[b] += vec[a] * w[e]; } let q = 0; for (let k = 0; k < n; k++) q += vec[k] * av[k]; return {av, q}; };
    for (let k = 0; k <= steps; k++) {
      const {av, q} = energyOf(v);
      frames.push({k, E: -100 * q, rho: Array.from(v, x => x * x)});
      if (k === steps) break;
      const sd = 0.01 * (0.1) ** (k / (steps - 1));
      const z = new Float64Array(n);
      for (let t = 0; t < n; t++) z[t] = v[t] + 0.15 * 2 * (av[t] - q * v[t]) + sd * gauss();
      v = norm(z);
    }
    return frames;
  }
  const optCache = new Map();
  function optimise(i, mask, run = 0, steps = 60) {
    const key = i + ':' + maskKey(mask) + ':' + run;
    if (optCache.has(key)) return optCache.get(key);
    const target = runValue(i, run), floor = floorEnergy(i, mask);
    let best = null, bestGap = Infinity;
    for (let j = 0; j < 24; j++) {
      const fr = simulate(i, mask, 7919 * (i + 1) + 104729 * (run + 11) + 7 * j, steps), gap = Math.abs(fr[fr.length - 1].E - target);
      if (gap < bestGap) { best = fr; bestGap = gap; }
    }
    const end = best[best.length - 1].E;
    const frames = best.map(fr => ({k: fr.k, rho: fr.rho, E: Math.max(floor + 0.05, fr.E + (target - end) * (fr.k / steps) ** 2)}));
    frames[frames.length - 1].E = target;
    const out = {frames, steps, E: target, report: target};
    optCache.set(key, out);
    return out;
  }
  // The first access code: a trial energy close enough to the optimiser's average prepares the sample's start state.
  const prepOK = (i, x) => Number.isFinite(x) && Math.abs(x - average(i)) <= TOL + 1e-9;
  // The second access code: each sample's couplings as six binary digits (intact 1, weakened 0, coupling 1 on the
  // left); the estimator opens with the last six digits of the sum of the four.
  const bondBits = mask => mask.map(v => (+v ? '0' : '1')).join('');
  const bondSum = () => M.reduce((t, f) => t + parseInt(bondBits(f.mask), 2), 0);
  const gateCode = () => (bondSum() % 64).toString(2).padStart(6, '0');
  // A dial holds only what its certificate can show: an estimator certificate on the right framework, read with at
  // least as many phase qubits as the sample needs, whose own distance from the approved energy gives that digit.
  const certDigit = (i, c) => (c ? lead(Math.abs(c.E - M[i].reference)) : null);
  const certSound = (i, c) => !!c && c.svc === 'quantum' && c.fw === M[i].id && (c.qubits || 0) >= SAMP(i).qubits && certDigit(i, c) === M[i].digit;

  // Exact finite-register law for one branch (used by the inspector and the CSV export).
  function registerLaw(E) {
    const N = 65536, centre = (E + 512) * GRID, probs = new Float64Array(N);
    for (let m = 0; m < N; m++) {
      const dd = centre - m;
      probs[m] = Math.abs(dd) < 1e-12 ? 1 : (Math.sin(Math.PI * dd) / (N * Math.sin(Math.PI * dd / N))) ** 2;
    }
    return {bin: Math.round(centre), probs};
  }

  // ---------------- Archive ----------------
  const reverse = s => [...s].reverse().join('');
  const rowsFor = mirror => A.rows.map((s, i) => 'ABCD'[i] === mirror ? reverse(s) : s);
  const glyphName = s => A.glyphs[s.charCodeAt(0) - 97][0];
  function checkKey(key, q) {
    const rows = rowsFor(q.mirror), vals = Object.values(key);
    return vals.length === 12 && new Set(vals).size === 12 && vals.every(c => GREEK.includes(c)) &&
      rows.every((s, i) => { const word = [...s].map(x => key[x]).join(''); return i < 2 ? word === A.words[i][q[i]] : A.words[i].includes(word); });
  }
  // Classical word-pair search with the team's three assumptions fixed.
  function search(q) {
    const rows = rowsFor(q.mirror), log = [], keys = [], words = [];
    for (const c of A.words[2]) for (const d of A.words[3]) {
      const w = [A.words[0][q[0]], A.words[1][q[1]], c, d], key = {}, inv = {};
      let why = '';
      outer: for (let i = 0; i < 4; i++) for (let j = 0; j < rows[i].length; j++) {
        const s = rows[i][j], v = w[i][j];
        if (key[s] && key[s] !== v) { why = `The ${glyphName(s).toLowerCase()} is already ${key[s]} and cannot also be ${v}`; break outer; }
        if (inv[v] && inv[v] !== s) { why = `${v} already belongs to the ${glyphName(inv[v]).toLowerCase()}`; break outer; }
        key[s] = v; inv[v] = s;
      }
      const ok = !why && checkKey(key, q);
      if (ok) { keys.push(key); words.push(w); }
      log.push({c, d, ok, why: why || 'All four copies agree'});
    }
    return {keys, words, log, rows};
  }
  // ---------------- The city archive ----------------
  // 2^40 unindexed records. The founders' record is the only one that meets all four conditions; a wrong condition
  // leaves nothing to find, and each condition left out multiplies the records that fit by its factor.
  const ARC = ENC.archive, HALL = 2 ** ARC.bits, ADDRESS = parseInt(ARC.address, 16);
  const CONDITIONS = ['a', 'b', 'mirror', 'repeat'];
  function fits(q) {
    let m = 1;
    for (const k of CONDITIONS) { const v = q[k]; if (v === 'out') m *= ARC.factors[k]; else if (v !== ARC.conditions[k]) return 0; }
    return m;
  }
  // A register of r qubits addresses 2^r records. Below 40 qubits it cannot reach the founders' record (its address has
  // the top bit set) and reaches only that share of any other records that fit; above 40 the extra addresses are empty.
  function groverModel(q, reg) {
    const N = 2 ** reg, all = fits(q), reach = reg >= ARC.bits;
    const Mk = reach ? all : Math.floor(all * N / HALL);
    return {N, M: Mk, reach, theta: Mk ? Math.asin(Math.sqrt(Mk / N)) : 0};
  }
  // Chance that one measurement after k turns reads a record that fits, and the lean of the register towards those records.
  const lean = (m, k) => (2 * k + 1) * m.theta;
  const chance = (m, k) => (m.theta ? Math.sin(lean(m, k)) ** 2 : 0);
  const bestTurns = m => (m.theta ? Math.max(0, Math.round(Math.PI / (4 * m.theta) - 0.5)) : 0);
  // The war broke a part of the machine's stabiliser. On every turn there is the same small risk that it lets go, and a sample in
  // which it has let go names any shelf at all. steady is the share of samples that come through k turns: half of them after
  // ARC.machine.hold. odds is the chance that one sample of the machine as it is names a record that fits. The needle shows the
  // lean alone, because the probability estimator works for a machine that never slips.
  const steady = k => 2 ** (-k / ARC.machine.hold);
  const odds = (m, k) => (m.reach ? chance(m, k) * steady(k) : 0);
  // Time as a resource. A probability estimate costs the same for every new pair of register and turns. The machine itself is
  // prepared once for a run and then searches again from the start for every sample, so a run costs its preparation, something
  // for each qubit beyond the archive's size, a second for each sample, and its share of the turns they all repeat. The turns
  // are rounded up once for the whole run. A register that cannot reach every shelf has no price, because it cannot be run.
  // This is the one place that works out what a run costs. Everything that shows, takes or records a price asks here.
  const SAMPLES = []; for (let n = ARC.samples.min; n <= ARC.samples.max; n *= 2) SAMPLES.push(n);
  const estimateCost = () => ARC.estimate;
  function runCost(reg, turns, n) {
    if (reg < ARC.bits) return null;
    const P = ARC.machine, prepare = P.prepare, register = P.qubit * Math.max(0, reg - ARC.bits), samples = P.sample * n + Math.ceil(n * turns / P.work);
    return {prepare, register, samples, total: prepare + register + samples};
  }
  // More samples for a run nobody has checked an aisle of yet: the machine is started again, and they cost what samples cost.
  const MORE = ARC.machine.more, moreCost = turns => ARC.machine.restart + ARC.machine.sample * MORE + Math.ceil(MORE * turns / ARC.machine.work);
  // What the machine takes for turning a reconstruction down, when it has turned this many others down before.
  const refusalCost = before => (before < ARC.refusal.free ? 0 : ARC.refusal.cost);
  // The shelves stand in sixteen aisles, numbered from 1 in the order of their addresses. The maker's record is in one of them.
  const aisleOf = address => Math.floor(address / (HALL / ARC.aisles)) + 1, AISLE = aisleOf(ADDRESS);
  // One run of the machine: n samples, each the address of one shelf. A sample reads the maker's record if it has come through its
  // turns without a slip and with the chance those turns have given it, and otherwise any address in the register, all equally
  // likely. Addresses past the end of the archive (a register with more places than there are shelves) name no shelf at all.
  // Nothing in a run says which of its samples slipped, because the machine does not know it either.
  // The run keeps its samples in the order they came in, each as [aisle, label], or [0, ''] for no shelf. A label is a letter and
  // two digits, and it stands for one shelf in this run alone: a shelf that comes up again brings its label again, no two shelves
  // share one, and nothing in a label says where its shelf stands. own is the label of the maker's record, seen or not.
  // Given a run, the new samples join the ones it already has.
  function sampleRun(q, reg, k, n, rand, run) {
    const m = groverModel(q, reg), p = m.M ? odds(m, k) / m.M : 0, label = labeller(rand, run ? run.seen.map(s => s[1]) : [], n), own = run ? run.own : label();
    if (run) label(own);
    const more = Array.from({length: n}, () => { if (rand() < p) return [AISLE, own]; const at = Math.floor(rand() * m.N); return at >= HALL ? [0, ''] : [aisleOf(at), label()]; });
    return tally(own, run ? [...run.seen, ...more] : more);
  }
  // Labels nobody in the run has yet. I and O are left out, because they read as digits.
  function labeller(rand, used, n) {
    const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ', d = used.length + n > 1200 ? 3 : 2, size = L.length * 10 ** d, has = new Set(used);
    return mine => { if (mine) { has.add(mine); return mine; }
      let i = Math.floor(rand() * size), x; do { x = L[Math.floor(i / 10 ** d)] + String(i % 10 ** d).padStart(d, '0'); i = (i + 787) % size; } while (has.has(x));
      has.add(x); return x; };
  }
  // The samples counted: by aisle, those that named no shelf, and how often the maker's record was read.
  function tally(own, seen) {
    const counts = Array(ARC.aisles).fill(0); let none = 0, hits = 0;
    for (const [a, x] of seen) { if (!a) none++; else { counts[a - 1]++; if (x === own) hits++; } }
    return {own, seen, counts, none, hits};
  }
  // A run saved by an earlier build has only its counts, and u to say which of an aisle's shelves came up first. It gets samples and
  // labels that say the same.
  function labelled(run, rand) {
    const label = labeller(rand, [], run.n || 0), own = label(), first = run.hits === 1 && run.u < 1 / run.counts[AISLE - 1];
    const lists = run.counts.map((n, i) => { const h = i + 1 === AISLE ? run.hits : 0, mine = Array(h).fill(own), rest = Array.from({length: n - h}, () => label()); return first || h > 1 ? [...mine, ...rest] : [...rest, ...mine]; });
    const order = [...lists.flatMap((l, i) => l.map(() => i + 1)), ...Array(run.none || 0).fill(0)];
    for (let k = order.length - 1; k > 0; k--) { const j = Math.floor(rand() * (k + 1)); [order[k], order[j]] = [order[j], order[k]]; }
    return tally(own, order.map(a => (a ? [a, lists[a - 1].shift()] : [0, ''])));
  }
  // The labels that came up in an aisle, in their order, and the shelf the terminal opens there: the one it saw most often, or
  // the first of them when several share that place. Read twice or more, the maker's record is that shelf, because luck does not
  // name one of a trillion shelves twice.
  const labelsIn = (run, aisle) => run.seen.filter(s => s[0] === aisle).map(s => s[1]);
  function shelfIn(run, aisle) {
    const times = new Map(); for (const x of labelsIn(run, aisle)) times.set(x, (times.get(x) || 0) + 1);
    return [...times.keys()].reduce((a, b) => (a == null || times.get(b) > times.get(a) ? b : a), null);
  }
  const aisleHolds = (run, aisle) => run.hits > 0 && shelfIn(run, aisle) === run.own;
  const runOpen = run => !!run && run.wrong.length < ARC.checks && run.counts.some((k, i) => k && !run.wrong.includes(i + 1));
  // a run takes more samples until the first shelf has been opened, up to as many as the machine can be set to
  const canAdd = run => runOpen(run) && !run.wrong.length && run.n + MORE <= ARC.samples.max;
  // The classical pass checks records one at a time for a fixed stretch of the mission, then forecasts the full search.
  const passChance = () => ARC.pass * ARC.rate / HALL;
  const forecast = remaining => ({N: HALL, rate: ARC.rate, expected: HALL / (2 * ARC.rate), remaining, chance: Math.min(1, Math.max(0, remaining) * ARC.rate / HALL)});
  const trueWords = () => [A.words[0][1], A.words[1][2], A.words[2][1], A.words[3][2]];

  // ---------------- The archive request ----------------
  // The crew keys in wall A's and wall B's words and picks copy C's and copy D's signs from every sign in the hall,
  // C's two flipped signs included (written as the sign's letter followed by '~'). Each line maps onto one of the four
  // search conditions: the right entry meets it, an empty line leaves it out, and anything else meets nothing.
  const LATEX = (() => {
    const names = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta', 'Eta', 'Theta', 'Iota', 'Kappa', 'Lambda', 'Mu', 'Nu', 'Xi', 'Omicron', 'Pi', 'Rho', 'Sigma', 'Tau', 'Upsilon', 'Phi', 'Chi', 'Psi', 'Omega'];
    const m = {};
    names.forEach((n, i) => { m[n] = GREEK[i]; m[n.toLowerCase()] = GREEK[i].toLowerCase(); });
    Object.assign(m, {varepsilon: 'ε', vartheta: 'θ', varkappa: 'κ', varpi: 'π', varrho: 'ρ', varsigma: 'ς', varphi: 'φ'});
    return m;
  })();
  const latexToGreek = s => String(s).replace(/[\\/]([A-Za-z]+)/g, (all, n) => LATEX[n] || all);
  // Latin capitals drawn exactly like Greek ones count as those Greek letters, so H for eta or O for omicron is not marked wrong.
  const LOOKALIKE = {A: 'Α', B: 'Β', E: 'Ε', Z: 'Ζ', H: 'Η', I: 'Ι', K: 'Κ', M: 'Μ', N: 'Ν', O: 'Ο', P: 'Ρ', T: 'Τ', Y: 'Υ', X: 'Χ'};
  const greekWord = s => [...latexToGreek(s).normalize('NFD').replace(/[\u0300-\u036f\s]/g, '').toUpperCase()].map(ch => LOOKALIKE[ch] || ch).join('');
  // The true request, in the form the crew enters it.
  function archiveTruth() {
    const rows = rowsFor(ARC.conditions.mirror);
    return {a: A.words[0][ARC.conditions.a], b: A.words[1][ARC.conditions.b], c: [...rows[2]], d: [...rows[3]]};
  }
  const filled = r => (r || []).filter(Boolean);
  function archiveQuery(inp) {
    const T = archiveTruth(), word = (s, k) => !greekWord(s) ? 'out' : greekWord(s) === T[k] ? ARC.conditions[k] : -1;
    const signs = (r, k, key) => !filled(r).length ? 'out' : r.join('') === T[k].join('') ? ARC.conditions[key] : 'x';
    return {a: word(inp.a, 'a'), b: word(inp.b, 'b'), mirror: signs(inp.c, 'c', 'mirror'), repeat: signs(inp.d, 'd', 'repeat')};
  }
  // What the machine has been told, in one word: an estimate belongs to one set of four rows, one register and one number of turns.
  const queryKey = inp => { const q = archiveQuery(inp); return CONDITIONS.map(k => q[k]).join('.'); };
  // A line that cannot be searched: a word with the wrong number of letters for its wall, or a copy half filled.
  function archiveProblem(inp) {
    for (const [k, i] of [['a', 0], ['b', 1]]) { const n = [...greekWord(inp[k])].length; if (n && n !== A.rows[i].length) return {kind: 'length', line: 'AB'[i], n: A.rows[i].length}; }
    for (const [k, i] of [['c', 2], ['d', 3]]) { const f = filled(inp[k]).length; if (f && f !== A.rows[i].length) return {kind: 'partial', line: 'CD'[i - 2], n: A.rows[i].length}; }
    return null;
  }
  // The letters the crew's own words give each wall sign, for spelling out the copies; a flipped sign gets none.
  function wallLetters(inp) {
    const out = {};
    [['a', 0], ['b', 1]].forEach(([k, i]) => { const w = [...greekWord(inp[k])]; if (w.length === A.rows[i].length) [...A.rows[i]].forEach((s, j) => { if (!(s in out)) out[s] = w[j]; }); });
    return out;
  }
  const repeatsSign = r => filled(r).length === (r || []).length && new Set(r).size < r.length;
  // Whether flipping a sign left to right changes it: a symmetrical sign (the torch, the eye) looks the same in a mirror.
  function mirrorShows(sid) {
    const segs = flip => new Set(A.glyphs[sid.charCodeAt(0) - 97][1].split(';').flatMap(q => {
      const p = q.split(' ').map(t => t.split(',').map(Number)).map(([x, y]) => [flip ? 20 - x : x, y]);
      return p.slice(1).map((b, i) => [p[i].join(','), b.join(',')].sort().join('|'));
    }));
    const a = segs(false), b = segs(true);
    return a.size !== b.size || [...a].some(x => !b.has(x));
  }

  // ---------------- The last shift ----------------
  // Three salvage workers scanned stones III and IV in 2097; the plaster copies C and D are their casts. Arun and Mira each
  // marked one sign at the left edge of IV, and the two signs differ, so one of their scanners reversed left and right.
  // Sol caught a sign on each stone in one sweep, at the same end: that stays true in a mirror, so Sol's marks carry no side.
  const SURVEY = {
    crew: ['arun', 'mira', 'sol'],
    marks: {arun: [{stone: 'D', sign: 'k', edge: 'left'}], mira: [{stone: 'D', sign: 'l', edge: 'left'}], sol: [{stone: 'C', sign: 'j'}, {stone: 'D', sign: 'k'}]}
  };
  // Two scans disagree when they put different signs in the same place on the same stone.
  const scansClash = (x, y) => SURVEY.marks[x].some(p => SURVEY.marks[y].some(q => p.edge && p.edge === q.edge && p.stone === q.stone && p.sign !== q.sign));
  // The two scans that disagree: the crew has to say which of them came from the reversed scanner.
  const suspects = () => SURVEY.crew.filter(x => SURVEY.crew.some(y => y !== x && scansClash(x, y)));
  // A copy's signs as they stand on the trestle, left to right, in the form the archive request takes (a sign that shows
  // its reversed face is followed by '~'). Flipping a copy turns its order round and turns every sign back.
  function castRow(k, flipped) {
    const i = 'ABCD'.indexOf(k), back = (ARC.conditions.mirror === k) !== !!flipped, row = [...A.rows[i]];
    return (flipped ? row.reverse() : row).map(s => (back && mirrorShows(s) ? s + '~' : s));
  }
  const endOf = (row, s) => (row[0][0] === s ? 'left' : row[row.length - 1][0] === s ? 'right' : null);
  // The three scans thrown back onto the stones as the crew has set them: every mark, the place where it lands (at), and whether its
  // own sign stands there (sits). The mark of the scanner the crew accuses changes ends (moved, from). Sol never said which end, only that both signs were at
  // the same one, so Sol's marks land together wherever the first of them is found, whoever is accused.
  function projected({flip = {}, fault = ''}) {
    const rows = {C: castRow('C', flip.c), D: castRow('D', flip.d)}, far = {left: 'right', right: 'left'};
    return SURVEY.crew.flatMap(who => {
      const [m, ...more] = SURVEY.marks[who], moved = !!m.edge && who === fault, end = !m.edge ? endOf(rows[m.stone], m.sign) : moved ? far[m.edge] : m.edge;
      return [m, ...more].map(x => { const r = rows[x.stone], i = end === 'left' ? 0 : r.length - 1; return {who, stone: x.stone, sign: x.sign, end, at: i, from: moved ? r.length - 1 - i : i, moved, loose: !x.edge, sits: r[i][0] === x.sign}; });
    });
  }
  // The first thing the crew's reconstruction gets wrong, in the order the evidence settles it, or null when all of it holds. Two
  // scans that disagree, the notebook (III ends as II ends), Sol's sweep (torch and fork at the same end), and then the scanner
  // said to be reversed, which has to leave every mark on its own sign. The page never says which of these it was.
  function surveyProblem({pick = suspects(), flip = {}, fault = ''}) {
    if (pick.length !== 2) return 'unpicked';
    if (!scansClash(...pick)) return 'pair';
    const c = castRow('C', flip.c), marks = projected({flip, fault});
    if (c[c.length - 1][0] !== A.rows[1][A.rows[1].length - 1]) return 'ending';
    if (marks.some(m => m.loose && !m.sits)) return 'sweep';
    if (!fault) return 'nobody';
    return marks.every(m => m.sits) ? null : 'scanner';
  }
  // A reconstruction written on one line, to keep the ones the machine has turned down and to know them again.
  const accountKey = ({pick = [], flip = {}, fault = ''}) => [pick.slice().sort().join('+'), flip.c ? 'over' : 'as', flip.d ? 'over' : 'as', fault].join('|');
  // The first mistake of the last reconstruction the machine turned down that the crew has not touched since.
  function stillRefused(shift) {
    const was = (shift.refused || []).slice(-1)[0]; if (!was) return null;
    const a = was.split('|'), b = accountKey(shift).split('|'), same = i => a[i] === b[i], {flip} = shift;
    if (same(0) && surveyProblem({pick: shift.pick}) === 'pair') return {type: 'compare', w: 'pair'};
    const w = surveyProblem({flip, fault: shift.fault});
    if (w === 'ending' && same(1)) return {type: 'restore', w};
    if (w === 'sweep' && same(1) && same(2)) return {type: 'restore', w};
    return w === 'scanner' && same(1) && same(2) && same(3) ? {type: 'fault', w} : null;
  }

  // The door: the lintel lights when every distinct lintel sign carries its true letter.
  function trueKey() { return search({0: 1, 1: 2, mirror: 'C'}).keys[0]; }
  function lintelLit(notebook) {
    const key = trueKey();
    return [...new Set(A.target)].every(s => notebook[s] === key[s]);
  }

  // ---------------- Hints that follow the crew's progress ----------------
  // The step the crew is on, judged only from what the screen already shows (filled in, accepted, filed, opened), so
  // the step itself never gives away whether an entry is right. In the laboratory the selected tray comes first.
  // The archive terminal wakes only for the walls' true words; which of the two it knows, for its reply.
  const wallsRight = inp => { const T = archiveTruth(); return {a: greekWord(inp.a) === T.a, b: greekWord(inp.b) === T.b}; };
  // The keeper's seal on Grover's machine shows once the terminal is awake, so his square of Greek letters never
  // appears before a crew has read the walls. The roll holds 1,000 keepers in the order of the Greek alphabet; each
  // entry gives a name and a seal.
  const isGreek = w => !!w && [...w].every(ch => GREEK.includes(ch));
  const sealShown = S => !!(S.arch && S.arch.woke && S.seal && S.seal.box);
  const rollEntry = n => (Number.isInteger(n) && n >= 1 && n <= SEAL.roll.length ? {n, name: SEAL.roll[n - 1][0], seal: SEAL.roll[n - 1][1]} : null);
  const sealOk = v => String(v == null ? '' : v).replace(/\s/g, '') === SEAL.seal;
  // Which of two names the roll lists first: letter by letter in the order of the Greek alphabet.
  const rollBefore = (x, y) => { for (let i = 0; i < Math.min(x.length, y.length); i++) { if (x[i] !== y[i]) return GREEK.indexOf(x[i]) < GREEK.indexOf(y[i]); } return x.length < y.length; };
  // The cells each of the keeper's seven words covers in his square, in the order of his words, found once.
  let WORD_CELLS = null;
  function wordCells() {
    if (WORD_CELLS) return WORD_CELLS;
    const B = SEAL.board, n = B.length, key = trueKey(), dirs = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]];
    WORD_CELLS = SEAL.words.map(s => { const w = [...s].map(x => key[x]).join('');
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) for (const [dr, dc] of dirs) {
        const cells = [...w].map((ch, i) => [r + dr * i, c + dc * i]);
        if (cells.every(([a, b], i) => a >= 0 && b >= 0 && a < n && b < n && B[a][b] === w[i])) return cells.map(([a, b]) => a * n + b);
      }
      return []; });
    return WORD_CELLS;
  }
  // Where the keeper's square leaves him: the letters no word of his covers, read like a page.
  function tilesLeft() {
    const used = new Set(wordCells().flat());
    return [...SEAL.board.join('')].filter((ch, i) => !used.has(i)).join('');
  }
  // Where a crew stands within a step, for the hint that follows its progress once the step's hints are read. Every step
  // has a report. It is asked for only when nothing entered so far is wrong (firstWrong comes first), so whatever is filled
  // in counts as right here. i is the sample, for the laboratory's steps.
  const scanRead = (S, i) => !!S.fw[i] && S.cpl[i].every(v => v !== null);
  function progress(S, type, i) {
    const n = SEAL.board.length, shift = S.shift || {};
    if (type === 'scan') return {fw: !!S.fw[i], open: S.cpl[i].map((v, k) => (v === null ? k + 1 : 0)).filter(Boolean)};
    if (type === 'gate') return {read: M.filter((f, j) => scanRead(S, j)).map(f => f.id), open: M.filter((f, j) => !scanRead(S, j)).map(f => f.id)};
    if (type === 'prep') return {runs: S.optLog[i].length};
    if (type === 'cert') return {svc: S.svc[i], t: S.qubits[i], width: 1024 / 2 ** S.qubits[i]};
    if (type === 'dials') return {set: M.filter((f, j) => S.dials[j]).map(f => f.id), open: M.filter((f, j) => !S.dials[j]).map(f => f.id)};
    if (type === 'walls') return {a: !!greekWord(S.arch.in.a), b: !!greekWord(S.arch.in.b), letters: [A.rows[0].length, A.rows[1].length]};
    if (type === 'compare') return {pick: shift.pick || []};
    if (type === 'restore' || type === 'fault') { const w = surveyProblem({flip: shift.flip, fault: shift.fault}); return {pair: surveyProblem({pick: shift.pick}) !== 'pair', ending: w !== 'ending', sweep: w !== 'ending' && w !== 'sweep', scanner: w === null}; }
    if (type === 'register') return {reg: S.arch.reg, places: 2 ** S.arch.reg, records: HALL};
    // for the machine's settings and its samples, only what the crew has paid for and can see on the screen
    if (type === 'turns' || type === 'samples') { const here = testAt(S), last = here || testsWith(S).pop() || null, any = tests(S).pop(); return {turns: S.arch.turns, n: S.arch.samples, here: !!here, last: last && {turns: last.turns, angle: last.angle}, moved: !last && !!any}; }
    if (type === 'bars') {
      const run = shift.run, open = run.counts.filter((k, a) => k && !run.wrong.includes(a + 1)).sort((x, y) => y - x), names = run.seen.filter(s => s[0] && !run.wrong.includes(s[0])).map(s => s[1]);
      return {n: run.n, top: open[0], same: open.filter(k => k === open[0]).length, next: open.find(k => k < open[0]) || 0, left: ARC.checks - run.wrong.length, twice: new Set(names).size < names.length, more: canAdd(run)};
    }
    if (type === 'tiles') {
      const struck = new Set(S.seal.strike), cells = wordCells(), used = new Set(cells.flat());
      const done = [], part = [], todo = [];
      cells.forEach((cs, k) => { const m = cs.filter(i => struck.has(i)).length; (m === cs.length ? done : m ? part : todo).push(k); });
      const stray = [...struck].filter(i => !used.has(i)).sort((a, b) => a - b).map(i => ({r: Math.floor(i / n) + 1, c: i % n + 1}));
      const left = [...SEAL.board.join('')].filter((ch, i) => !struck.has(i)).join('');
      return {done, part, todo, stray, left, words: SEAL.words.map(w => [...w].map(x => glyphName(x).toLowerCase()).join(' '))};
    }
    if (type === 'roll') {
      const name = SEAL.keeper, looks = S.seal.looks || [];
      let lo = 0, hi = SEAL.roll.length + 1, wasted = 0;
      for (const m of looks) {
        if (m <= lo || m >= hi) { wasted++; continue; }
        const e = rollEntry(m);
        if (e.name === name) { lo = m - 1; hi = m + 1; continue; }
        if (rollBefore(e.name, name)) lo = m; else hi = m;
      }
      const ent = m => (m >= 1 && m <= SEAL.roll.length ? rollEntry(m) : null);
      return {looks: looks.length, found: looks.includes(SEAL.place), lo: ent(lo), hi: ent(hi), remain: hi - lo - 1, wasted, total: SEAL.roll.length};
    }
    if (type === 'alphabet') {
      const signs = [...new Set(A.target)], missing = signs.filter(x => !S.notebook[x]);
      return {total: signs.length, set: signs.length - missing.length, missing: missing.map(x => ({name: glyphName(x).toLowerCase(), rows: signRows(x), back: signRows(x).includes(ARC.conditions.mirror)}))};
    }
    return {};
  }
  // The probability estimates the crew has paid for, which are kept as trials of the kind 'test': all of them for what the
  // machine now looks for, those with the register now set, and the one that belongs to a register and a number of turns. The
  // samples play no part in an estimate.
  const tests = S => { const q = queryKey(S.arch.in); return ((S.shift || {}).trials || []).filter(t => t.kind === 'test' && (t.q == null || t.q === q)); };
  const testsWith = (S, reg = S.arch.reg) => tests(S).filter(t => t.reg === reg);
  const testAt = (S, reg = S.arch.reg, turns = S.arch.turns) => testsWith(S, reg).filter(t => t.turns === turns).pop() || null;
  const runsWith = (S, reg = S.arch.reg) => ((S.shift || {}).trials || []).filter(t => t.kind === 'run' && t.reg === reg);
  // How far to turn is still the question while the crew has no evidence for this register, or while the needle it can see
  // stands more than halfway from upright. For turns nobody has tested, the hint window must not say whether they are right.
  const stillTurning = S => { const t = testAt(S); return t ? Math.abs(t.angle - 90) > 45 : !testsWith(S).length && !runsWith(S).length; };
  // Could the record stand out in the samples of a run, with the register and the turns now set? Only a warning about a run the crew
  // has already paid for and lost may use this. The best turns give odds of two in five, and 400,000 still give three in ten for less
  // time, so a crew that lost a run there was short of samples and not of turns.
  function leansEnough(S) { const p = odds(groverModel(archiveQuery(S.arch.in), S.arch.reg), S.arch.turns); return p >= 0.25 || p * S.arch.samples >= 5; }
  function hintStep(S) {
    if (S.done) return {type: 'done', key: 'done'};
    if (!S.gate) {
      const stepOf = i => (!scanRead(S, i) ? 'scan' : !S.qpe ? 'gate' : S.prep[i] == null ? 'prep' : !S.certs[i] ? 'cert' : null);
      let i = S.tray, t = stepOf(i);
      if (!t) { i = M.findIndex((f, j) => stepOf(j)); t = i < 0 ? null : stepOf(i); }
      if (!t) return {type: 'dials', key: 'dials'};
      if (t === 'gate') return {type: 'gate', key: 'gate'};
      return {type: t, i, key: `${t}:${M[i].id}`};
    }
    if (!(S.slip && S.slip.ok)) {
      // the hall runs in the order of its story: the walls wake the terminal, trying the locked machine opens the
      // keeper's lock box, his square and roll give the seal that unlocks Grover's machine; then, in the last shift, the
      // reconstruction, the archive's size, and Grover's machine setting by setting. The machine judges the reconstruction only as a
      // whole, so its three steps follow what the crew has filled in: two scans, then the copies, then the scanner. A run whose
      // samples still wait to be read comes before the settings of the next one.
      const seal = S.seal || {}, shift = S.shift || {};
      if (!S.arch.woke) return {type: 'walls', key: 'walls'};
      if (!seal.broken) return !seal.box ? {type: 'lock', key: 'lock'} : (seal.looks || []).length ? {type: 'roll', key: 'roll'} : {type: 'tiles', key: 'tiles'};
      if (!shift.restored) { const w = (shift.pick || []).length < 2 ? 'compare' : !shift.fault ? 'restore' : 'fault'; return {type: w, key: w}; }
      if (!S.arch.sized) return {type: 'pass', key: 'pass'};
      const t = runOpen(shift.run) ? 'bars' : S.arch.reg < ARC.bits ? 'register' : stillTurning(S) ? 'turns' : 'samples';
      return {type: t, key: t};
    }
    return S.lit ? {type: 'keypad', key: 'keypad'} : {type: 'alphabet', key: 'alphabet'};
  }
  // Lamp rows that common slips give, so a warning can point to the verse line behind the slip.
  function lampSlips() {
    const rows = M.map(f => f.mask.map(v => (+v ? 0 : 1))), six = n => (n % 64).toString(2).padStart(6, '0');
    const sum = rs => rs.reduce((t, r) => t + parseInt(r.join(''), 2), 0), rev = r => r.slice().reverse(), inv = r => r.map(b => 1 - b);
    const wide = sum(rows).toString(2);
    return {reverse: [six(sum(rows.map(rev))), six(sum(rows.map(r => rev(inv(r)))))], invert: [six(sum(rows.map(inv)))],
      carry: [rows.reduce((a, r) => a.map((b, j) => b | r[j])).join(''), rows.reduce((a, r) => a.map((b, j) => b ^ r[j])).join('')],
      front: wide.length > 6 ? [wide.slice(0, 6)] : []};
  }
  const parseEnergy = raw => parseFloat(String(raw == null ? '' : raw).trim().replace(/[\u2212\u2013]/g, '-').replace(',', '.'));
  // The first wrong entry in the order of play, or null. Empty entries are never wrong. In the laboratory a sample
  // whose filed certificate already holds its dial is left alone; at the door only the four lintel signs matter.
  function firstWrong(S) {
    if (S.done) return null;
    if (!S.gate) {
      const live = M.map((f, i) => !certSound(i, S.certs[i]));
      for (let i = 0; i < M.length; i++) {
        if (!live[i]) continue;
        if (S.fw[i] && S.fw[i] !== M[i].id) return {type: 'scan', i, w: 'fw'};
        if (S.cpl[i].some((v, k) => v !== null && v !== M[i].mask[k])) return {type: 'scan', i, w: 'cpl'};
      }
      const lamps = S.lamps.join('');
      if (!S.qpe && S.lamps.some(Boolean) && lamps !== gateCode()) {
        const sl = lampSlips(), why = ['reverse', 'invert', 'carry', 'front'].find(k => sl[k].includes(lamps)) || 'other';
        return {type: 'gate', w: 'lamps', why};
      }
      for (let i = 0; i < M.length; i++) {
        if (!live[i] || S.prep[i] != null) continue;
        const x = parseEnergy(S.trial[i]);
        if (Number.isFinite(x) && !prepOK(i, x)) return {type: 'prep', i, w: 'trial', runs: S.optLog[i].length};
      }
      for (let i = 0; i < M.length; i++) {
        const c = S.certs[i];
        if (!c || !live[i]) continue;
        const why = c.svc !== 'quantum' ? 'coarse' : c.mask && maskKey(c.mask) !== maskKey(M[i].mask) ? 'setup' : (c.qubits || 0) < SAMP(i).qubits ? 'moving' : 'rare';
        return {type: 'cert', i, w: 'cert', why};
      }
      for (let i = 0; i < M.length; i++) {
        const d = S.dials[i];
        if (!d || d === String(M[i].digit)) continue;
        const c = S.certs[i], gap = c ? Math.abs(c.E - M[i].reference) : 0;
        const cut = gap > 0 ? String(Math.floor(gap / 10 ** Math.floor(Math.log10(gap)))) : null;
        return {type: 'dials', i, w: 'dial', why: cut && d === cut ? 'cut' : 'other'};
      }
      return null;
    }
    if (!(S.slip && S.slip.ok)) {
      const IN = S.arch.in, T = archiveTruth(), woke = !!S.arch.woke;
      for (const [k, i] of [['a', 0], ['b', 1]]) {
        const w = greekWord(IN[k]); if (!w || woke) continue;
        const n = A.rows[i].length, m = [...w].length;
        if (m !== n) return {type: 'walls', w: 'length', k, n, m};
        if (w !== T[k]) return {type: 'walls', w: /[A-Z]/.test(w) ? 'latin' : 'word', k};
      }
      const seal = S.seal || {};
      if (woke && seal.box && !seal.broken) { const st = progress(S, 'tiles').stray[0]; if (st) return {type: 'tiles', w: 'stray', r: st.r, c: st.c}; }
      if (woke && !seal.broken && seal.tried && !sealOk(seal.tried)) return {type: 'roll', w: 'seal'};
      // in the last shift, what the crew believes counts once the machine has been given it
      const shift = S.shift || {}, no = seal.broken && !shift.restored ? stillRefused(shift) : null;
      if (no) return no;
      if (shift.restored && S.arch.sized) {
        // turns count once the machine itself has run on them. A probability estimate is an experiment, and no experiment is a
        // wrong entry. A register that falls short needs no warning, because the screen says so for nothing
        const reg = S.arch.reg, k = S.arch.turns, ran = runsWith(S).some(t => t.turns === k);
        if (ran && !runOpen(shift.run) && !leansEnough(S)) return {type: 'turns', w: lean(groverModel(archiveQuery(IN), reg), k) < Math.PI / 2 ? 'few' : 'many', k};
      }
      return null;
    }
    if (!S.lit) {
      const key = trueKey();
      for (const s of new Set(A.target)) { const l = S.notebook[s]; if (l && l !== key[s]) return {type: 'alphabet', w: 'sign', s}; }
    }
    return null;
  }
  // Where a sign appears in the rubbings, and whether it sits on the mirrored copy.
  const signRows = s => A.rows.map((r, i) => (r.includes(s) ? 'ABCD'[i] : '')).filter(Boolean);

  return {GREEK, GRID, QMIN, QMAX, eigSym, spectrum, floorEnergy, lead, dpFor, fix, strainOf, branches, readings, qpeCost, optimise, runValue, average, prepOK, TOL,
    bondBits, bondSum, gateCode, certDigit, certSound, registerLaw, startState, toGrid, gridBin, weights, maskKey,
    rowsFor, reverse, search, checkKey, trueKey, lintelLit, glyphName,
    ARC, HALL, ADDRESS, AISLE, SAMPLES, CONDITIONS, fits, groverModel, lean, chance, steady, odds, bestTurns, estimateCost, runCost, MORE, moreCost, refusalCost, aisleOf, sampleRun, labelled, labelsIn, shelfIn, aisleHolds, runOpen, canAdd, passChance, forecast, trueWords,
    latexToGreek, greekWord, archiveTruth, archiveQuery, queryKey, testAt, testsWith, archiveProblem, wallLetters, repeatsSign, mirrorShows,
    SURVEY, scansClash, suspects, castRow, projected, surveyProblem, accountKey,
    hintStep, firstWrong, lampSlips, signRows, parseEnergy, SEAL, sealShown, wallsRight, rollEntry, sealOk, rollBefore, tilesLeft, wordCells, progress};
})();
if (typeof module !== 'undefined') module.exports = ENGINE;
