// The rules of The Cabinet of Light I. No page and no picture in here, so tests can run it alone.
// Every answer stands in this file once. The papers, the inspector and the tests read it from here.
'use strict';
const ENGINE = (() => {
  const CLOCK = 15 * 60,
    HINT_COST = 30,
    WRONG_COST = 15; // seconds
  const BENCHES = ['tubes', 'filters', 'plate', 'slits']; // I, II, III and IV in the hall
  const DIGITS = {tubes: 2, filters: 8, plate: 4, slits: 5};
  const ORDER = ['plate', 'tubes', 'filters', 'slits']; // the order Theo Maes lived them in
  const CODE = ORDER.map(b => DIGITS[b]); // 4 2 8 5

  // ---------- bench I: gases and their lines ----------
  // Wavelength in nanometres and strength, strong lines of the neutral atoms from the NIST handbook. n is the number in the atlas.
  // prettier-ignore
  const GASES = [
    {id: 'hydrogen', name: 'Hydrogen', n: 1, lines: [[410.2, 15], [434.0, 30], [486.1, 80], [656.3, 180]]},
    {id: 'helium', name: 'Helium', n: 2, lines: [[402.6, 50], [447.1, 200], [471.3, 30], [492.2, 40], [501.6, 100], [587.6, 500], [667.8, 200], [706.5, 100]]},
    {id: 'lithium', name: 'Lithium', n: 3, lines: [[460.3, 40], [497.2, 25], [610.4, 320], [670.8, 1000]]},
    {id: 'nitrogen', name: 'Nitrogen', n: 7, lines: [[444.7, 90], [463.1, 120], [500.5, 160], [504.5, 60], [567.9, 180], [575.3, 90], [593.2, 100], [594.2, 100], [648.3, 120], [661.1, 100]]},
    {id: 'oxygen', name: 'Oxygen', n: 8, lines: [[441.5, 120], [459.1, 100], [464.9, 140], [615.8, 320], [645.6, 160], [700.2, 110]]},
    {id: 'neon', name: 'Neon', n: 10, lines: [[540.1, 100], [585.2, 400], [588.2, 150], [594.5, 160], [603.0, 90], [607.4, 160], [609.6, 180], [614.3, 260], [616.4, 160], [621.7, 140], [626.6, 180], [633.4, 180], [638.3, 220], [640.2, 420], [650.7, 260], [659.9, 170], [667.8, 160], [692.9, 160], [703.2, 220]]},
    {id: 'sodium', name: 'Sodium', n: 11, lines: [[498.3, 35], [568.8, 90], [589.0, 1000], [589.6, 700], [615.4, 60]]}
  ];
  const TUBES = {hydrogen: 'hydrogen', neon: 'neon', third: 'helium'},
    gas = id => GASES.find(g => g.id === id);
  const SHARP = 3; // the opening, 1 to 10. At 3 and below the lines stand apart
  const blur = open => 0.45 + 1.95 * Math.max(0, open - 1); // how far one line spreads, in nanometres
  const glowing = s => (s.tubes.coil && s.tubes.held ? gas(TUBES[s.tubes.held]) : null);

  // ---------- bench II: three filters ----------
  // The upright one stands at 0.42 on the rail, the level one at -0.34. x is where the loose one stands, turn is its angle from upright.
  const RAIL = {one: 0.42, two: -0.34, lo: -0.7, hi: 0.7, gap: 0.1},
    PLACES = {lamp: 0.6, middle: 0.04, window: -0.6};
  const FULL = 0.125; // the most that three filters let through
  function through(f) {
    const stops = [
      {x: RAIL.one, a: 0},
      {x: RAIL.two, a: 90}
    ];
    if (f.place === 'rail') stops.push({x: f.x, a: f.turn});
    stops.sort((p, q) => q.x - p.x);
    let k = 0.5;
    for (let i = 1; i < stops.length; i++) k *= Math.cos(((stops[i].a - stops[i - 1].a) * Math.PI) / 180) ** 2;
    return k < 1e-9 ? 0 : k;
  }
  const windowLight = f => Math.min(1, through(f) / FULL); // 0 is dark, 1 is as bright as it gets
  const between = f => f.place === 'rail' && f.x < RAIL.one && f.x > RAIL.two;
  const BRIGHT = 0.9; // from here on the thin strokes can be read
  const TABLE = [0, 15, 30, 45, 60, 75, 90].map(a => [a, Math.round(100 * Math.cos((a * Math.PI) / 180) ** 2)]);

  // ---------- bench III: light on a plate ----------
  // prettier-ignore
  const FILTERS = [
    {id: 'red', name: 'Red', nm: 650, frame: 3, hex: '#c22a1c'}, {id: 'orange', name: 'Orange', nm: 600, frame: 9, hex: '#d9701a'}, {id: 'yellow', name: 'Yellow', nm: 575, frame: 6, hex: '#dcb422'},
    {id: 'green', name: 'Green', nm: 525, frame: 4, hex: '#2f9a4c'}, {id: 'blue', name: 'Blue', nm: 460, frame: 7, hex: '#2a5fc4'}, {id: 'violet', name: 'Violet', nm: 410, frame: 1, hex: '#6a34b8'}
  ];
  const WORK = 2.3,
    filter = id => FILTERS.find(f => f.id === id); // the energy, in electronvolts, that one electron needs to leave the plate
  const energy = nm => 1239.84 / nm;
  // In microamperes. A bare lamp holds every colour, so without a glass the needle swings to the end of its scale
  const SCALE = 3,
    gives = f => (energy(f.nm) >= WORK ? 2.4 * (f.nm / 525) : 0);
  function current(p) {
    const f = filter(p.filter),
      full = f ? gives(f) : FILTERS.reduce((sum, x) => sum + gives(x), 0);
    return p.lamp ? Math.min(SCALE, full * (p.bright / 100)) : 0;
  }
  const SEEN_CURRENT = 0.25,
    SEEN_DARK = 50; // a current the eye cannot miss, and a lamp bright enough to call a colour dead

  // ---------- bench IV: two slits ----------
  const LAMP = [0, 0.25, 0.5, 1],
    RATE = [0, 25, 600],
    WIDE = 6.25,
    WIRES = 2.5,
    OFF = 0.35; // the share of electrons the lamp shows, electrons a second, half the screen, where the wires stand
  const sinc2 = x => {
    const y = Math.PI * x;
    return Math.abs(y) < 1e-6 ? 1 : (Math.sin(y) / y) ** 2;
  };
  // One electron: which slit it was seen at, if it was seen, and where it lands. u counts bands from the middle, v is up and down.
  function land(s, r = Math.random) {
    if (!s.a && !s.b) return null;
    const both = s.a && s.b,
      seen = r() < LAMP[s.lamp],
      slit = both ? (r() < 0.5 ? 'a' : 'b') : s.a ? 'a' : 'b',
      bands = both && !seen;
    let u;
    do {
      u = (r() * 2 - 1) * WIDE;
    } while (r() > (bands ? sinc2(u / 8) * Math.cos(Math.PI * u) ** 2 : sinc2((u + (slit === 'a' ? OFF : -OFF)) / 8)));
    let v;
    do {
      v = (r() + r() + r() + r() - 2) * 0.62;
    } while (Math.abs(v) > 1);
    return {u, v, seen: seen ? slit : null};
  }
  const CLEAR = 0.35,
    ENOUGH = 400; // how strong the bands must be, and after how many electrons
  const bandsClear = m => m.count >= ENOUGH && m.contrast > CLEAR;

  // ---------- the state of one game ----------
  const fresh = () => ({
    v: 2,
    scene: 'title',
    started: false,
    done: false,
    paused: false,
    remaining: CLOCK,
    last: 0,
    penalty: 0,
    hints: {},
    hintCount: 0,
    hintLog: [],
    lampsOut: 0,
    bare: false,
    told: {},
    finished: null,
    drawers: Object.fromEntries(BENCHES.map(b => [b, {dial: 0, open: false, taken: false, wrong: []}])),
    order: [],
    tubes: {held: 'hydrogen', coil: false, open: 8, looked: false, seen: false},
    filters: {place: 'table', x: PLACES.middle, turn: 0, best: 0, seen: false},
    plate: {lamp: true, bright: 5, filter: 'red', live: [], dead: [], seen: false},
    slits: {gun: 0, a: true, b: false, lamp: 3, seen: false, both: false, tried: []},
    cabinet: {dials: [0, 0, 0, 0], open: false, pulls: 0, caught: null},
    reply: [],
    answered: false
  });
  const found = s => BENCHES.filter(b => s.drawers[b].open),
    threeFound = s => ['tubes', 'filters', 'plate'].every(b => s.drawers[b].open),
    allFound = s => BENCHES.every(b => s.drawers[b].open);

  // What the crew has had in front of it. The drawer of a bench turns only after that. m is what stands on the screen of bench IV.
  function notice(s, view, m) {
    const t = s.tubes,
      f = s.filters,
      p = s.plate;
    if (view === 'tubes.close' && t.coil && t.held === 'third') {
      t.looked = true;
      if (t.open <= SHARP) t.seen = true;
    }
    if (view === 'filters' || view === 'filters.close') {
      const b = windowLight(f);
      if (b > f.best) f.best = b;
      if (b >= 0.2) f.seen = true;
    }
    if (view === 'plate' || view === 'plate.close') {
      const c = current(p);
      if (p.lamp && p.filter) {
        if (c >= SEEN_CURRENT && !p.live.includes(p.filter)) p.live.push(p.filter);
        if (!c && p.bright >= SEEN_DARK && !p.dead.includes(p.filter)) p.dead.push(p.filter);
      }
      p.seen = p.live.length > 0 && p.dead.length > 0;
    }
    if (m && (view === 'slits' || view === 'slits.close')) {
      if (s.slits.a && s.slits.b && m.count > 200) s.slits.both = true;
      if (bandsClear(m)) s.slits.seen = true;
    }
  }
  // A drawer. 'fast': the dial does not turn yet, and nothing is lost. 'wrong': it costs time. 'open'
  function tryDrawer(s, b) {
    const d = s.drawers[b];
    if (d.open) return 'open';
    if (!s[b].seen) return 'fast';
    if (d.dial !== DIGITS[b]) {
      d.wrong.push(d.dial);
      return 'wrong';
    }
    d.open = true;
    s.order.push(b);
    return 'open';
  }
  function pull(s) {
    const c = s.cabinet;
    if (!allFound(s)) return 'fast';
    c.pulls++;
    c.caught = c.dials.filter((d, i) => d === CODE[i]).length;
    if (c.caught < 4) return 'wrong';
    c.open = true;
    return 'open';
  }

  // ---------- hints ----------
  // The step the crew is on at one bench. The key is the name of a set of hints in content.js
  function stepAt(s, b, m) {
    if (b === 'cabinet') return 'cabinet.order';
    if (s.drawers[b].open) return null;
    const t = s.tubes,
      f = s.filters,
      p = s.plate,
      q = s.slits;
    if (b === 'tubes') return t.seen ? 'tubes.match' : t.looked ? 'tubes.sharpen' : 'tubes.light';
    if (b === 'filters') return f.best >= BRIGHT ? 'filters.read' : between(f) ? 'filters.turn' : 'filters.place';
    if (b === 'plate') return p.seen ? 'plate.frame' : p.live.length ? 'plate.edge' : 'plate.current';
    if (q.seen) return 'slits.count';
    if (!q.both) return 'slits.open';
    return q.lamp === 3 || !m || m.contrast > CLEAR ? 'slits.lamp' : 'slits.wipe';
  }
  // A hint follows the bench in view. In the hall it takes the first bench that is still shut.
  function hintStep(s, m) {
    const here = s.scene.split('.')[0],
      next = BENCHES.find(b => !s.drawers[b].open && (b !== 'slits' || threeFound(s)));
    const b = here === 'cabinet' && allFound(s) ? 'cabinet' : BENCHES.includes(here) && !s.drawers[here].open ? here : next || 'cabinet';
    return {bench: b, key: stepAt(s, b, m)};
  }
  // The last wrong number at this bench, named before any hint
  function firstWrong(s, b) {
    if (b === 'cabinet') return s.cabinet.caught != null && s.cabinet.caught < 4 ? {bench: b, n: s.cabinet.caught} : null;
    const w = s.drawers[b].wrong;
    return w.length && !s.drawers[b].open ? {bench: b, n: w[w.length - 1]} : null;
  }

  return {
    CLOCK,
    HINT_COST,
    WRONG_COST,
    BENCHES,
    DIGITS,
    ORDER,
    CODE,
    GASES,
    TUBES,
    gas,
    SHARP,
    blur,
    glowing,
    RAIL,
    PLACES,
    FULL,
    through,
    windowLight,
    between,
    BRIGHT,
    TABLE,
    FILTERS,
    filter,
    WORK,
    energy,
    current,
    SCALE,
    SEEN_CURRENT,
    SEEN_DARK,
    LAMP,
    RATE,
    WIDE,
    WIRES,
    OFF,
    sinc2,
    land,
    CLEAR,
    ENOUGH,
    bandsClear,
    fresh,
    found,
    threeFound,
    allFound,
    notice,
    tryDrawer,
    pull,
    stepAt,
    hintStep,
    firstWrong
  };
})();
if (typeof module !== 'undefined') module.exports = ENGINE;
