// The Cabinet of Light, the rules that a crew's own browser may know: what every handle can be set to, the atlas on the bench, and how
// a filter dims light. What the crew has seen for itself comes from the server and lies in K.
'use strict';
const ENGINE = (() => {
  const CLOCK = 15 * 60, HINT_COST = 30, WRONG_COST = 15, BENCHES = ['tubes', 'filters', 'plate', 'slits'];
  let K = {digits: {}, third: null, gives: {}, glass: {deep: [], thin: []}, law: null};
  const laws = {};
  /*GASES*/
  const TUBES = {hydrogen: 'hydrogen', neon: 'neon', third: 'third'};
  const gas = id => GASES.find(g => g.id === id), SHARP = 3, blur = open => 0.45 + 1.95 * Math.max(0, open - 1);
  const glowing = s => (!s.tubes.coil || !s.tubes.held ? null : s.tubes.held === 'third' ? {id: K.third ? 'third' : 'waiting', lines: K.third || []} : gas(s.tubes.held));

  const RAIL = {one: 0.42, two: -0.34, lo: -0.7, hi: 0.7, gap: 0.1}, PLACES = {lamp: 0.6, middle: 0.04, window: -0.6}, FULL = 0.125;
  function through(f) {
    const stops = [{x: RAIL.one, a: 0}, {x: RAIL.two, a: 90}];
    if (f.place === 'rail') stops.push({x: f.x, a: f.turn});
    stops.sort((p, q) => q.x - p.x);
    let k = 0.5;
    for (let i = 1; i < stops.length; i++) k *= Math.cos(((stops[i].a - stops[i - 1].a) * Math.PI) / 180) ** 2;
    return k < 1e-9 ? 0 : k;
  }
  const windowLight = f => Math.min(1, through(f) / FULL);
  const TABLE = [0, 15, 30, 45, 60, 75, 90].map(a => [a, Math.round(100 * Math.cos((a * Math.PI) / 180) ** 2)]);

  /*FILTERS*/
  const filter = id => FILTERS.find(f => f.id === id), SCALE = 3, lampOf = p => p.filter || 'none';
  const current = p => (p.lamp ? Math.min(SCALE, (K.gives[lampOf(p)] || 0) * (p.bright / 100)) : 0);

  const LAMP = [0, 0.25, 0.5, 1], RATE = [0, 25, 600], WIDE = 6.25, WIRES = 2.5, key = q => `${q.a ? 1 : 0}${q.b ? 1 : 0}${q.lamp}`;
  const law = q => laws[key(q)];
  // One electron, drawn from the pattern of this setting
  function land(q, r = Math.random) {
    const parts = law(q);
    if (!parts || !parts.length) return null;
    let x = r(), i = 0;
    while (i < parts.length - 1 && x >= parts[i].p) x -= parts[i++].p;
    const {cdf, seen} = parts[i], y = r() * 9999;
    let a = 0, b = cdf.length - 1, v;
    while (a < b) { const m = (a + b) >> 1; if (cdf[m] < y) a = m + 1; else b = m; }
    do { v = (r() + r() + r() + r() - 2) * 0.62; } while (Math.abs(v) > 1);
    return {u: ((a + r()) / cdf.length * 2 - 1) * WIDE, v, seen};
  }

  // Is there something in front of the crew that this page has to ask for? 'now', 'count' for a screen that is filling, or nothing
  const steps = [0.02, 0.2, 0.55, 0.9], level = b => steps.filter(x => b >= x).length;
  function due(s, view, m) {
    const t = s.tubes, f = s.filters, p = s.plate, q = s.slits, b = view.split('.')[0];
    if (view === 'tubes.close' && t.coil && t.held === 'third') return !t.looked || (t.open <= SHARP && !t.seen) ? 'now' : '';
    if (b === 'filters') return level(windowLight(f)) > level(f.best) ? 'now' : '';
    if (b === 'plate' && p.lamp) {
      if (K.gives[lampOf(p)] === undefined) return 'now';
      const c = current(p);
      return p.filter && ((c >= 0.25 && !p.live.includes(p.filter)) || (!c && p.bright >= 50 && !p.dead.includes(p.filter))) ? 'now' : '';
    }
    if (b === 'slits' && s.bare && q.gun) return !law(q) ? 'now' : q.a && q.b && ((m.count > 200 && !q.both) || (m.count >= 400 && !q.seen)) ? 'count' : '';
    return '';
  }

  const fresh = () => ({
    v: 2, scene: 'title', started: false, done: false, paused: false, remaining: CLOCK, last: 0, penalty: 0, hints: {}, hintCount: 0, hintLog: [], lampsOut: 0, bare: false, told: {}, finished: null,
    drawers: Object.fromEntries(BENCHES.map(b => [b, {dial: 0, open: false, taken: false, wrong: []}])), order: [],
    tubes: {held: 'hydrogen', coil: false, open: 8, looked: false, seen: false}, filters: {place: 'table', x: PLACES.middle, turn: 0, best: 0, seen: false}, plate: {lamp: true, bright: 5, filter: 'red', live: [], dead: [], seen: false},
    slits: {gun: 0, a: true, b: false, lamp: 3, seen: false, both: false, tried: []}, cabinet: {dials: [0, 0, 0, 0], open: false, pulls: 0, caught: null}, reply: [], answered: false
  });
  const found = s => BENCHES.filter(b => s.drawers[b].open), threeFound = s => ['tubes', 'filters', 'plate'].every(b => s.drawers[b].open), allFound = s => BENCHES.every(b => s.drawers[b].open);
  const hintStep = s => { const b = s.scene.split('.')[0]; return {bench: BENCHES.includes(b) ? b : BENCHES.find(x => !s.drawers[x].open) || 'cabinet', key: ''}; };
  return {CLOCK, HINT_COST, WRONG_COST, BENCHES, get DIGITS() { return K.digits; }, GASES, TUBES, gas, SHARP, blur, glowing, RAIL, PLACES, FULL, through, windowLight, TABLE, FILTERS, filter, current, SCALE, LAMP, RATE, WIDE, WIRES, land, law, key, due, fresh, found, threeFound, allFound, hintStep,
    get glass() { return K.glass; }, learn(k) { K = k; if (k.law) laws[k.law.key] = k.law.parts; }};
})();
