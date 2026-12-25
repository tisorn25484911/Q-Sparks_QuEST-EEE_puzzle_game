// Decoherence, the rules that a crew's own browser may know: what the controls can be set to, and what has been measured so far.
// Nothing here can tell a right answer from a wrong one. K holds the readings that the server has sent.
'use strict';
const ENGINE = (() => {
  const PAIRS = ['A', 'B', 'C', 'D', 'E'], LIMIT = 1200;
  let K = {gib: {}, first: null, live: {}, fresh: {}, shots: [], changes: [], total: null};
  const secondsLeft = (S, now) => { const l = S.deadline == null ? S.left : (S.deadline - now) / 1000; return S.mode === 'practice' ? l : Math.max(0, l); };
  const running = S => S.deadline != null;
  const STORE = {jobs: [28, 29, 30, 31, 32], sizes: [2, 4, 8, 16, 32, 64, 128], rack: 16, requests: [16, 160, 1024, 16384], recipes: ['up', 'plus', 'minus']};
  const BRIDGE = {house: 0, links: ['AB', 'BC', 'CD', 'DE', 'EA'], ask: [0, 4]};
  const WAIT = [0, 10, 20, 30, 40];
  const TRACE = {get live() { return K.live; }, turn: {x: [1, 0, -1, 0, 1], y: [0, 1, 0, -1, 0]}, get fresh() { return K.fresh; }};
  const CASE = {fault: ['drift', 'loss', 'noise'], evidence: ['xonly', 'joint', 'drop'], action: ['retune', 'cool', 'isolate']};
  const PASS = {length: 0.75, survival: 0.9};
  const GAPS = 7, BOOKINGS = ['same', 'broad', 'alternating'], OUT_OF = 35;
  const sum = counts => counts.reduce((t, c) => t + (c || 0), 0);
  const STEPS = ['store', 'recipe', 'predict', 'bridge', 'measure', 'explain', 'fresh', 'run', 'count'];
  const STAGE = {store: 0, recipe: 0, predict: 1, bridge: 1, measure: 2, explain: 2, fresh: 2, run: 3, count: 3};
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
  return {PAIRS, LIMIT, secondsLeft, running, STORE, BRIDGE, WAIT, TRACE, CASE, PASS, GAPS, BOOKINGS, OUT_OF, sum, STEPS, STAGE, done, reach,
    learn(k) { K = k; }, gib: n => K.gib[n], first: () => ({bright: K.first || [null, null, null, null, null]}), get SHOTS() { return K.shots; }, changes: row => K.changes[K.shots.indexOf(row)], get TOTAL() { return K.total; }};
})();
