// Decoherence, the rules. Everything the game knows about right and wrong is worked out here, from the plan's data, with no
// drawing and no page. tests/check.cjs runs this file on its own in Node.
//   Storage   how much memory a job needs, what fits, what forty spins would take
//   Bridge    five phase switches in a ring, their links and the house reference
//   Contrast  three traces, one diagnosis in three parts, one repair and one fresh test
//   Last run  five recorded shots, seven gaps each, and Nok's booking rule
'use strict';
const ENGINE = (() => {
  const PAIRS = ['A', 'B', 'C', 'D', 'E'], LIMIT = 1200;

  // ---------- the clock ----------
  // While it runs only the deadline counts, so a sleeping laptop or a hidden tab loses no time and gains none.
  // The clock runs down to zero, where the ferry docks. For a crew that goes on in practice it counts on from there, below zero.
  const secondsLeft = (S, now) => { const l = S.deadline == null ? S.left : (S.deadline - now) / 1000; return S.mode === 'practice' ? l : Math.max(0, l); };
  const running = S => S.deadline != null;

  // ---------- 1. storage ----------
  const STORE = {jobs: [28, 29, 30, 31, 32], sizes: [2, 4, 8, 16, 32, 64, 128], rack: 16, target: 40, requests: [16, 160, 1024, 16384], recipes: ['up', 'plus', 'minus'], recipe: 'plus'};
  const gib = n => 2 ** (n - 26);
  const largest = () => Math.max(...STORE.jobs.filter(n => gib(n) <= STORE.rack));
  // null when every entry is right. The order matters: a crew hears about the sizes before the limit they lead to.
  function storeProblem(c) {
    if (STORE.jobs.some(n => c.place[n] == null) || c.limit == null || c.request == null) return 'open';
    if (STORE.jobs.some(n => c.place[n] !== gib(n))) return 'sizes';
    if (c.limit !== largest()) return 'limit';
    if (c.request !== gib(STORE.target)) return 'request';
    return null;
  }

  // ---------- 2. the phase bridge ----------
  // UP is 0 and DOWN is 1. A switch is null until somebody sets it, KEEP is 0 and FLIP is 1.
  const BRIDGE = {source: [1, 1, 0, 1, 0], archive: [false, true, false, true, true], house: 0, links: ['AB', 'BC', 'CD', 'DE', 'EA'], ask: [0, 4]};
  const outgoing = flips => BRIDGE.source.map((s, i) => s ^ (flips[i] || 0));
  function bridge(flips) {
    const out = outgoing(flips), bright = out.map((o, i) => o === out[(i + 1) % 5]);
    return {out, bright, house: out[0] === BRIDGE.house, agree: bright.filter((b, i) => b === BRIDGE.archive[i]).length};
  }
  // the normalised brightness of the sum port, for the scope: (1 + cos of the phase difference) / 2
  const sumPort = (a, b) => (1 + Math.cos(Math.PI * (a - b))) / 2;
  function bridgeProblem(flips) {
    if (flips.some(f => f == null)) return 'open';
    const r = bridge(flips);
    return r.agree < 5 ? 'links' : r.house ? null : 'house';
  }

  // ---------- 3. the missing contrast ----------
  const WAIT = [0, 10, 20, 30, 40];
  const TRACE = {
    live: {x: [1, 0.61, 0.37, 0.22, 0.14], y: [0, 0, 0, 0, 0], p: [1, 0.99, 0.98, 0.97, 0.96]},
    turn: {x: [1, 0, -1, 0, 1], y: [0, 1, 0, -1, 0]},
    fresh: {x: [1, 0.95, 0.9, 0.86, 0.82], y: [0, 0, 0, 0, 0], p: [1, 0.99, 0.98, 0.97, 0.96]}
  };
  const CASE = {fault: ['drift', 'loss', 'noise'], evidence: ['xonly', 'joint', 'drop'], action: ['retune', 'cool', 'isolate'], key: {fault: 'noise', evidence: 'joint', action: 'isolate'}};
  const PASS = {length: 0.75, survival: 0.9};
  // the arrow of the transverse experiment, for the reconstruction. The survival test is another experiment and never enters it.
  const arrow = (t, isolated) => ({x: Math.exp(-t / (isolated ? 200 : 20)), y: 0, z: 1 - Math.exp(-t / 1000)});
  function caseProblem(d) {
    const parts = Object.keys(CASE.key);
    if (parts.some(k => !d[k])) return 'open';
    return parts.find(k => d[k] !== CASE.key[k]) || null;
  }
  function freshOK(d) {
    const T = d.isolated ? TRACE.fresh : TRACE.live, e = WAIT.length - 1;
    return !!d.isolated && !!d.prepared && Math.hypot(T.x[e], T.y[e]) >= PASS.length && T.p[e] >= PASS.survival;
  }

  // ---------- 4. the last run ----------
  const SHOTS = ['UDUDUDDU', 'DUUDUDUD', 'UDUUDUUD', 'DUDUDUDU', 'UUDUDDUD'], GAPS = 7;
  const BOOKINGS = ['same', 'broad', 'alternating'];
  const changes = row => [...row].slice(1).filter((s, i) => s !== row[i]).length;
  const bookingFor = total => (total <= 10 ? 'same' : total <= 24 ? 'broad' : 'alternating');
  const TOTAL = SHOTS.reduce((t, r) => t + changes(r), 0), OUT_OF = SHOTS.length * GAPS;
  const sum = counts => counts.reduce((t, c) => t + (c || 0), 0);
  function reportProblem(r) {
    if (r.counts.some(c => c == null) || !r.booking) return 'open';
    if (r.counts.some((c, i) => c !== changes(SHOTS[i]))) return 'rows';
    return r.booking === bookingFor(sum(r.counts)) ? null : 'booking';
  }

  // ---------- a run of the game ----------
  const STEPS = ['store', 'recipe', 'predict', 'bridge', 'measure', 'explain', 'fresh', 'run', 'count'];
  const STAGE = {store: 0, recipe: 0, predict: 1, bridge: 1, measure: 2, explain: 2, fresh: 2, run: 3, count: 3};
  const VERSION = 1;
  const fresh = () => ({
    v: VERSION, phase: 'ready', mode: 'scored', step: 'store', left: LIMIT, deadline: null, startedAt: null, usedAtSign: null, rev: 0, beats: [],
    store: {place: {}, limit: null, request: null, tests: [], passed: false, small: false, recipe: '', tries: [], prepared: false},
    bridge: {guess: {AB: null, EA: null}, shown: false, replayed: false, flips: [null, null, null, null, null], tests: [], stale: false, passed: false},
    contrast: {seen: ['x'], overlay: false, fault: '', evidence: '', action: '', tries: [], isolated: false, prepared: false, passed: false},
    report: {run: false, counts: [null, null, null, null, null], booking: '', tries: [], signed: false},
    hints: {}, hintLog: [], log: [], freshAt: null
  });
  // has this step been finished, so that the crew may go on
  function done(S, step) {
    switch (step) {
      case 'store': return S.store.passed;
      case 'recipe': return S.store.prepared;
      case 'predict': return S.bridge.shown;
      case 'bridge': return S.bridge.passed;
      case 'measure': return S.contrast.seen.includes('y') && S.contrast.seen.includes('p');
      case 'explain': return S.contrast.isolated;
      case 'fresh': return S.contrast.passed;
      case 'run': return S.report.run;
      case 'count': return S.report.signed;
    }
    return false;
  }
  const reach = (S, step) => STEPS.slice(0, STEPS.indexOf(step)).every(s => done(S, s));
  const win = S => S.report.signed && STEPS.every(s => done(S, s)) && S.mode === 'scored' && (S.usedAtSign ?? LIMIT) < LIMIT;

  // ---------- what a hint is about ----------
  // The hint follows the step on screen. When the step is finished there is nothing left to hint at, and the page says so.
  const hintStep = S => (S.phase !== 'play' ? '' : done(S, S.step) ? 'next' : S.step);
  // The first thing the crew has wrong. Hints cost nothing in this game, so they must not become an oracle: only an answer the
  // crew has already put to the test is talked about, and only while it still stands unchanged on the desk.
  function firstWrong(S) {
    const last = a => a[a.length - 1], same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    if (S.phase !== 'play') return null;
    if (S.step === 'store' && !S.store.passed) {
      const c = S.store, t = last(c.tests); if (!t || !same([t.place, t.limit, t.request], [c.place, c.limit, c.request])) return null;
      if (t.why === 'sizes') { const n = STORE.jobs.find(j => c.place[j] !== gib(j)); return {w: 'sizes', n, given: n === STORE.jobs[0]}; }
      return {w: t.why};
    }
    if (S.step === 'recipe' && !S.store.prepared) { const t = last(S.store.tries); return t && t === S.store.recipe ? {w: 'recipe', k: t} : null; }
    if (S.step === 'bridge' && !S.bridge.passed) {
      const b = S.bridge, t = last(b.tests); if (!t || !same(t.flips, b.flips)) return null;
      const r = bridge(b.flips); return r.agree < 5 ? {w: 'link', i: r.bright.findIndex((x, i) => x !== BRIDGE.archive[i]), n: 5 - r.agree} : {w: 'house'};
    }
    if (S.step === 'explain' && !S.contrast.isolated) {
      const d = S.contrast, t = last(d.tries); if (!t || !same([t.fault, t.evidence, t.action], [d.fault, d.evidence, d.action])) return null;
      const k = caseProblem(d); return k && k !== 'open' ? {w: 'case', k, v: d[k]} : null;
    }
    if (S.step === 'count' && !S.report.signed) {
      const r = S.report, t = last(r.tries); if (!t || !same([t.counts, t.booking], [r.counts, r.booking])) return null;
      const i = r.counts.findIndex((c, k) => c !== changes(SHOTS[k])); return i >= 0 ? {w: 'row', i, way: r.counts[i] === GAPS - changes(SHOTS[i]) ? 'same' : 'count'} : {w: 'booking'};
    }
    return null;
  }
  // Where the crew stands inside its step, as plain facts. The words are in content.js.
  function progress(S) {
    const s = S.step, last = a => a[a.length - 1];
    switch (s) {
      case 'store': return {placed: STORE.jobs.filter(n => S.store.place[n] != null).length, limit: S.store.limit != null, request: S.store.request != null, tests: S.store.tests.length, best: (last(S.store.tests) || {}).why || ''};
      case 'recipe': return {tried: [...new Set(S.store.tries)].length, chosen: S.store.recipe};
      case 'predict': return {said: BRIDGE.ask.filter(i => S.bridge.guess[BRIDGE.links[i]] != null).length};
      case 'bridge': { const t = last(S.bridge.tests); return {set: S.bridge.flips.map((f, i) => (f == null ? null : PAIRS[i])).filter(Boolean), open: S.bridge.flips.map((f, i) => (f == null ? PAIRS[i] : null)).filter(Boolean), tests: S.bridge.tests.length, agree: t ? t.agree : null, house: t ? t.house : null}; }
      case 'measure': return {y: S.contrast.seen.includes('y'), p: S.contrast.seen.includes('p')};
      case 'explain': return {parts: ['fault', 'evidence', 'action'].filter(k => S.contrast[k]), tries: S.contrast.tries.length};
      case 'fresh': return {prepared: S.contrast.prepared};
      case 'run': return {};
      case 'count': return {rows: S.report.counts.filter(c => c != null).length, open: S.report.counts.map((c, i) => (c == null ? PAIRS[i] : null)).filter(Boolean), total: sum(S.report.counts), booking: !!S.report.booking, tries: S.report.tries.length};
    }
    return {};
  }

  // Saved games from the same version come back whole. Anything else starts again rather than half open.
  function revive(o) {
    if (!o || o.v !== VERSION || !o.store || !o.bridge || !o.contrast || !o.report) return null;
    const f = fresh(), S = {...f, ...o};
    for (const k of ['store', 'bridge', 'contrast', 'report']) S[k] = {...f[k], ...o[k]};
    if (!STEPS.includes(S.step)) return null;
    while (S.step !== STEPS[0] && !reach(S, S.step)) S.step = STEPS[STEPS.indexOf(S.step) - 1];
    if (!['ready', 'play', 'success', 'timeout'].includes(S.phase)) S.phase = 'ready';
    return S;
  }
  return {PAIRS, LIMIT, secondsLeft, running, STORE, gib, largest, storeProblem, BRIDGE, outgoing, bridge, sumPort, bridgeProblem, WAIT, TRACE, CASE, PASS, arrow, caseProblem, freshOK, SHOTS, GAPS, BOOKINGS, changes, bookingFor, TOTAL, OUT_OF, sum, reportProblem, STEPS, STAGE, VERSION, fresh, done, reach, win, hintStep, firstWrong, progress, revive};
})();
if (typeof module !== 'undefined') module.exports = ENGINE;
