// The rules of The Cabinet of Light II. No page and no picture in here, so tests can run it alone.
// Every answer stands in this file once. The papers, the inspector and the tests read it from here.
'use strict';
const ENGINE = (() => {
  const CLOCK = 40 * 60,
    HINT_COST = 30,
    WRONG_COST = 15; // seconds. The prices are those of the first Cabinet
  const BENCHES = ['dg', 'helium', 'photo', 'lens']; // I, II, III and IV in the workshop
  // What the dials can show: two wheels of numbers and two of letters. A mark is a place on its wheel
  const KIND = {dg: 'number', helium: 'number', photo: 'letter', lens: 'letter'},
    ROUND = {number: 10, letter: 26},
    REST = {dg: 0, helium: 0, photo: 13, lens: 13}; // where each wheel stands at first. N is no answer
  const MARKS = {dg: 5, helium: 6, photo: 0, lens: 18},
    CODE = BENCHES.map(b => MARKS[b]); // in the order of the benches, as places on the wheels
  const size = b => ROUND[KIND[b]],
    face = (b, n) => (KIND[b] === 'letter' ? String.fromCharCode(65 + n) : String(n));
  // What somebody typed, as a place on the wheel. One sign and no more. Nothing is cut off in silence, so anything longer is refused
  function read(b, text) {
    const t = [...String(text).trim()];
    if (t.length !== 1) return null;
    const c = t[0] === '∀' ? 'A' : t[0].toUpperCase();
    if (KIND[b] === 'letter') return /^[A-Z]$/.test(c) ? c.charCodeAt(0) - 65 : null;
    return /^[0-9]$/.test(c) ? +c : null;
  }

  // ---------- bench I: electrons on nickel ----------
  // The rows of atoms at 0.1543 of a wave to the sine: where electrons of 1360 volts come off strongest, and how strongly.
  // An angle is counted from the line of the gun, a distance in units of the bench. The needle runs from 0 to 1.
  const PEAKS = [1, 2, 3, 4, 5, 6].map(n => (Math.asin(n * 0.1543) * 180) / Math.PI),
    HEIGHTS = [1, 0.9, 0.8, 0.72, 0.64, 0.55],
    SCRATCHES = [36, 54, 108, 144], // cut into the bench
    PARTS = [2, 1, 3, 2, 2], // the same half circle on her slate, in parts of eighteen degrees
    END = 54,
    REACH = {lo: 0.9, hi: 3.6, near: 5}; // how close and how far the cup goes, and how near the gun it can be swung
  // how strongly the crystal sends electrons this way
  function spray(angle) {
    if (angle > 92) return 0;
    let k = 0.12 * Math.cos((angle * Math.PI) / 180);
    PEAKS.forEach((p, i) => (k += HEIGHTS[i] * Math.exp(-((angle - p) ** 2) / (2 * 1.6 * 1.6))));
    return angle > 85 ? (k * (92 - angle)) / 7 : k;
  }
  // near the crystal the cup catches more, wherever it stands
  const catches = (k, d) => (d.gun ? Math.tanh((k * (0.4 + d.beam / 100) * (3 / Math.max(0.6, d.reach)) ** 2) / 1.3) : 0),
    needle = d => catches(spray(d.angle), d);
  const passed = angle => SCRATCHES.filter(a => angle > a + 0.5).length;
  // The evidence of this bench is a swing with the gun on, from the gun to the end, at a steady distance. The strip keeps what the needle showed
  // at every half degree the cup has passed
  const STEP = 2,
    FIRST = 3,
    LAST = END / STEP,
    STEADY = 0.12,
    NEED = 20; // places of two degrees between 6 and 54, how much the distance may change, how many of the 24 must be passed
  function swing(d) {
    if (!d.gun) {
      d.last = null;
      return;
    }
    const from = d.last != null && Math.abs(d.last - d.angle) < 14 ? d.last : d.angle,
      at = a => Math.floor(a / STEP);
    for (let i = Math.min(at(from), at(d.angle)); i <= Math.max(at(from), at(d.angle)); i++) if (i >= FIRST && i < LAST) d.swept[i] = +d.reach.toFixed(2);
    for (let i = Math.round(Math.min(from, d.angle) * 2); i <= Math.round(Math.max(from, d.angle) * 2); i++) d.trace[i] = Math.round(100 * needle({...d, angle: i / 2}));
    d.last = d.angle;
  }
  function steady(swept) {
    const all = Object.values(swept);
    return all.reduce((best, r) => Math.max(best, all.filter(x => Math.abs(x / r - 1) <= STEADY).length), 0);
  }

  // ---------- bench II: helium with one electron ----------
  // Every line is that electron falling to level 4. In air, in nanometres
  const LOWER = 4,
    RYDBERG = 4 * 0.010972227,
    fall = n => 1 / (RYDBERG * (1 / LOWER ** 2 - 1 / n ** 2)) / 1.000277;
  const LEVELS = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18],
    GLOW = [1, 0.9, 0.78, 0.66, 0.56, 0.47, 0.4, 0.34, 0.29, 0.25, 0.22, 0.2, 0.18];
  const LINES = LEVELS.map((n, i) => {
    const nm = fall(n);
    return [+nm.toFixed(2), +(GLOW[i] * (nm < 400 ? Math.max(0, (nm - 380) / 20) * 0.5 : nm < 420 ? 0.5 + (0.5 * (nm - 400)) / 20 : 1)).toFixed(3)];
  });
  const RULE = [380, 680],
    FOCUS = 63,
    SHARP = 4; // the scale on the board, where the ring stands right, and how wide a line may be to be read
  const blur = ring => 1.5 + 2.3 * Math.abs(ring - FOCUS); // nanometres
  const share = (n, m = n + 1) => (1 / 16 - 1 / n ** 2) / (1 / 16 - 1 / m ** 2);

  // ---------- bench III: the quartz bulb ----------
  // Where the bulb stands on its rail decides which light reaches it. Beyond the violet end nobody sees anything
  const RAIL = {lo: -2.4, hi: 2.8},
    colour = x => 700 - (x + 1.6) * 150;
  const overlap = (c, a, b) => Math.max(0, Math.min(c + 15, b) - Math.max(c - 15, a)) / 30;
  function shares(x) {
    const c = colour(x);
    return {yard: Math.min(1, overlap(c, 295, 302) / (7 / 30)) * 0.25, spark: Math.min(1, overlap(c, 200, 302) * 4)};
  }
  const sparks = p => p.lamp && p.apart;
  function blind(p) {
    const k = shares(p.x);
    return Math.min(1, (p.curtain ? k.yard : 0) + (sparks(p) ? k.spark : 0));
  }
  const GLIMPSE = 0.2,
    WIDE = 0.9;

  // ---------- bench IV: the ring lens ----------
  // One slice through the glass, in points of the frame. A point is a fifth of a millimetre. The half below the axis mirrors the one above.
  const FRAME = {W: 680, H: 380, AXIS: 190, BEAM: 150, BOX: 620, LEFT: 50, RIGHT: 575, TOP: 184, MM: 0.2, WALL: 186, N: 240, THIN: 40},
    GLASS = 1.5,
    SLOT = {lo: 26, hi: 36, wide: 9, share: 0.6};
  const area = P => Math.abs(P.reduce((s, a, i) => s + a[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * a[1], 0) / 2);
  const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
    cross = (a, b, c, d) => side(a, b, c) * side(a, b, d) < -1e-9 && side(c, d, a) * side(c, d, b) < -1e-9;
  function inside(p, P) {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const a = P[i],
        b = P[j];
      if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  // What is wrong with the glass, piece by piece: 'thin', 'cross' or 'overlap'. An empty answer means that it can be ground
  function faults(shapes) {
    const bad = {},
      edges = [],
      flat = shapes.map(P => P.map((a, i) => [a, P[(i + 1) % P.length]]).filter(([a, b]) => a[1] === 0 && b[1] === 0)),
      set = (s, why) => (bad[s] = bad[s] || why);
    shapes.forEach((P, s) => P.forEach((a, i) => edges.push({s, i, a, b: P[(i + 1) % P.length], n: P.length})));
    edges.forEach((A, x) =>
      edges.slice(x + 1).forEach(B => {
        const near = Math.abs(A.i - B.i);
        if (A.s === B.s && (near <= 1 || near === A.n - 1)) return;
        if (cross(A.a, A.b, B.a, B.b)) for (const s of [A.s, B.s]) set(s, A.s === B.s ? 'cross' : 'overlap');
      })
    );
    // after the crossings, because the two halves of a crossed piece can cancel each other and look thin
    shapes.forEach((P, s) => area(P) < FRAME.THIN && set(s, 'thin'));
    shapes.forEach((P, s) =>
      shapes.forEach((Q, t) => {
        if (s === t) return;
        if (P.some(p => p[1] > 0 && inside(p, Q))) [s, t].forEach(k => set(k, 'overlap'));
        for (const [a, b] of flat[s])
          for (const [c, d] of flat[t]) if (Math.min(a[0], b[0]) < Math.max(c[0], d[0]) - 0.5 && Math.min(c[0], d[0]) < Math.max(a[0], b[0]) - 0.5) [s, t].forEach(k => set(k, 'overlap'));
      })
    );
    return bad;
  }
  // every surface of the glass, above the axis and below it. Two corners on the axis are the middle of one solid piece and no surface
  function surfaces(shapes) {
    const out = [];
    for (const P of shapes)
      P.forEach((a, i) => {
        const b = P[(i + 1) % P.length];
        if ((a[1] === 0 && b[1] === 0) || (a[0] === b[0] && a[1] === b[1])) return;
        out.push([a[0], a[1], b[0], b[1]], [a[0], -a[1], b[0], -b[1]]);
      });
    return out;
  }
  function bend(d, n, n1, n2) {
    let c = -(n[0] * d[0] + n[1] * d[1]);
    if (c < 0) {
      n = [-n[0], -n[1]];
      c = -c;
    }
    const r = n1 / n2,
      k = 1 - r * r * (1 - c * c);
    if (k < 0) return null;
    const s = r * c - Math.sqrt(k);
    return [r * d[0] + s * n[0], r * d[1] + s * n[1]];
  }
  // One ray from the lantern at height y. w is how much light it stands for: a ray far from the axis is a whole ring of light
  function ray(y, S) {
    let p = [0, y],
      d = [1, 0],
      ins = false,
      k = 0;
    const pts = [p],
      w = Math.abs(y),
      lost = () => {
        pts.push([p[0] + d[0] * 900, p[1] + d[1] * 900]);
        return {pts, hit: null, w};
      };
    for (; k < 80; k++) {
      let best = Infinity,
        on = null;
      for (const s of S) {
        const ex = s[2] - s[0],
          ey = s[3] - s[1],
          den = d[0] * ey - d[1] * ex;
        if (Math.abs(den) < 1e-12) continue;
        const wx = s[0] - p[0],
          wy = s[1] - p[1],
          t = (wx * ey - wy * ex) / den;
        if (t < 1e-6 || t >= best) continue;
        const u = (wx * d[1] - wy * d[0]) / den;
        if (u < 0 || u > 1) continue;
        best = t;
        on = s;
      }
      if (!on) break;
      p = [p[0] + d[0] * best, p[1] + d[1] * best];
      pts.push(p);
      let nx = on[1] - on[3],
        ny = on[2] - on[0];
      const L = Math.hypot(nx, ny);
      nx /= L;
      ny /= L;
      const r = bend(d, [nx, ny], ins ? GLASS : 1, ins ? 1 : GLASS);
      if (r) {
        d = r;
        ins = !ins;
      } else {
        const q = d[0] * nx + d[1] * ny;
        d = [d[0] - 2 * q * nx, d[1] - 2 * q * ny];
      }
    }
    if (ins || k >= 80 || d[0] <= 1e-9) return lost();
    const t = (FRAME.BOX - p[0]) / d[0],
      y1 = p[1] + t * d[1];
    if (Math.abs(y1) > FRAME.WALL) return lost();
    pts.push([FRAME.BOX, y1]);
    return {pts, hit: Math.abs(y1), w};
  }
  // The whole beam. The three readings and the verdict come from the same rays. radius and width in millimetres, share from 0 to 1
  function shine(shapes) {
    const S = surfaces(shapes),
      rays = [];
    for (let i = 0; i < FRAME.N; i++) {
      const h = ((i + 0.37) / FRAME.N) * FRAME.BEAM;
      rays.push(ray(h, S), ray(-h, S));
    }
    let all = 0,
      on = 0,
      sum = 0,
      sq = 0,
      through = 0;
    for (const r of rays) {
      all += r.w;
      if (r.hit === null) continue;
      const mm = r.hit * FRAME.MM;
      on += r.w;
      sum += r.w * r.hit;
      sq += r.w * r.hit * r.hit;
      if (mm >= SLOT.lo && mm <= SLOT.hi) through += r.w;
    }
    const mean = on ? sum / on : 0,
      spread = on ? Math.sqrt(Math.max(0, sq / on - mean * mean)) : 0;
    return judge({rays, radius: mean * FRAME.MM, width: 2 * spread * FRAME.MM, share: through / all});
  }
  const fits = r => ({radius: r.radius >= SLOT.lo && r.radius <= SLOT.hi, width: r.width <= SLOT.wide, share: r.share >= SLOT.share});
  function judge(r) {
    const f = fits(r);
    return {...r, pass: f.radius && f.width && f.share};
  }
  // A figure for the board. It is rounded away from the limit that it misses, so the board never shows a pass that the box refuses
  function shown(r) {
    const up = x => Math.ceil(x * 10 - 1e-9) / 10,
      down = x => Math.floor(x * 10 + 1e-9) / 10,
      near = x => Math.round(x * 10) / 10,
      f = fits(r);
    return {
      radius: (f.radius ? near(r.radius) : r.radius < SLOT.lo ? down(r.radius) : up(r.radius)).toFixed(1),
      width: (f.width ? Math.min(SLOT.wide, near(r.width)) : up(r.width)).toFixed(1),
      share: String(f.share ? Math.max(SLOT.share * 100, Math.round(r.share * 100)) : Math.floor(r.share * 100))
    };
  }
  // how far a glass is from what the box needs. 0 is a pass, and the smallest one is kept as the best so far
  const miss = r => Math.max(0, SLOT.lo - r.radius, r.radius - SLOT.hi) / 10 + Math.max(0, r.width - SLOT.wide) / 9 + Math.max(0, SLOT.share - r.share);
  const round = P => P.map(([x, y]) => [Math.round(x), Math.round(y)]);
  // A glass that can stand in the frame: at most eight pieces of 3 to 40 corners, each inside the frame
  const PIECES = 8,
    CORNERS = 40;
  const sound = shapes =>
    Array.isArray(shapes) &&
    shapes.length <= PIECES &&
    shapes.every(P => Array.isArray(P) && P.length >= 3 && P.length <= CORNERS && P.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isInteger) && p[0] >= FRAME.LEFT && p[0] <= FRAME.RIGHT && p[1] >= 0 && p[1] <= FRAME.TOP));
  // The lantern is lit. 'open': there is no glass, or it cannot be ground, and nothing is lost
  function light(s) {
    const L = s.lens;
    if (!L.shapes.length || Object.keys(faults(L.shapes)).length) return null;
    const r = shine(L.shapes),
      t = {radius: r.radius, width: r.width, share: r.share, pass: r.pass};
    L.tests = [...L.tests, t].slice(-2);
    L.count++;
    L.lit = true;
    if (!L.best || miss(t) < miss(L.best)) L.best = {...t, shapes: JSON.parse(JSON.stringify(L.shapes))};
    if (r.pass) L.seen = true;
    return r;
  }
  const glows = s => s.lens.lit && s.lens.tests.length > 0 && s.lens.tests[s.lens.tests.length - 1].pass;

  // ---------- the state of one game ----------
  const fresh = () => ({
    v: 1,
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
    told: {},
    finished: null,
    drawers: Object.fromEntries(BENCHES.map(b => [b, {dial: REST[b], open: false, taken: false, wrong: []}])),
    order: [],
    dg: {gun: false, beam: 60, angle: 130, reach: 3.4, held: false, swept: {}, trace: Array(361).fill(null), last: null, seen: false},
    helium: {coil: false, ring: 25, looked: false, seen: false},
    photo: {lamp: false, apart: false, candle: false, curtain: false, x: -1, best: 0, seen: false},
    lens: {shapes: [], pen: null, lit: false, tests: [], count: 0, best: null, seen: false},
    cabinet: {dials: BENCHES.map(b => REST[b]), open: false, pulls: 0, caught: null},
    named: false
  });
  const found = s => BENCHES.filter(b => s.drawers[b].open),
    allFound = s => BENCHES.every(b => s.drawers[b].open);

  // What the crew has had in front of it. The drawer of a bench turns only after that
  function notice(s, view) {
    const b = view.split('.')[0],
      d = s.dg,
      h = s.helium,
      p = s.photo;
    if (b === 'dg') {
      swing(d);
      if (steady(d.swept) >= NEED) d.seen = true;
    } else d.last = null;
    if (b === 'helium' && h.coil) {
      h.looked = true;
      if (blur(h.ring) <= SHARP) h.seen = true;
    }
    if (b === 'photo') {
      const k = blind(p);
      if (k > p.best) p.best = k;
      if (k >= GLIMPSE) p.seen = true;
    }
  }
  // A drawer. 'fast': the dial does not turn yet, and nothing is lost. 'wrong': it costs time. 'open'
  function tryDrawer(s, b) {
    const d = s.drawers[b];
    if (d.open) return 'open';
    if (!s[b].seen) return 'fast';
    if (d.dial !== MARKS[b]) {
      d.wrong.push(d.dial);
      return 'wrong';
    }
    d.open = true;
    s.order.push(b);
    return 'open';
  }
  function pull(s) {
    const c = s.cabinet;
    if (c.open) return 'open';
    if (!allFound(s)) return 'fast';
    c.pulls++;
    c.caught = c.dials.filter((d, i) => d === CODE[i]).length;
    if (c.caught < 4) return 'wrong';
    c.open = true;
    return 'open';
  }

  // ---------- hints ----------
  // The step the crew is on at one bench. The key is the name of a set of hints in content.js
  function stepAt(s, b) {
    if (b === 'cabinet') return 'cabinet.order';
    if (s.drawers[b].open) return null;
    const L = s.lens,
      t = L.tests[L.tests.length - 1];
    if (b === 'dg') return s.dg.seen ? 'dg.count' : steady(s.dg.swept) > 3 ? 'dg.swing' : 'dg.gun';
    if (b === 'helium') return s.helium.seen ? 'helium.level' : s.helium.looked ? 'helium.focus' : 'helium.light';
    if (b === 'photo') return s.photo.best >= WIDE ? 'photo.read' : s.photo.seen ? 'photo.more' : 'photo.beyond';
    if (L.seen) return 'lens.read';
    return !t ? 'lens.draw' : fits(t).radius ? 'lens.sharp' : 'lens.ring';
  }
  // A hint follows the bench in view. In the workshop it takes the first bench that is still shut
  function hintStep(s) {
    const here = s.scene.split('.')[0],
      next = BENCHES.find(b => !s.drawers[b].open);
    const b = BENCHES.includes(here) && !s.drawers[here].open ? here : next || 'cabinet';
    return {bench: b, key: stepAt(s, b)};
  }
  // The last wrong mark at this bench, named before any hint
  function firstWrong(s, b) {
    if (b === 'cabinet') return s.cabinet.caught != null && s.cabinet.caught < 4 ? {bench: b, n: s.cabinet.caught} : null;
    const w = s.drawers[b].wrong;
    return w.length && !s.drawers[b].open ? {bench: b, n: face(b, w[w.length - 1])} : null;
  }

  return {
    CLOCK, HINT_COST, WRONG_COST, BENCHES, KIND, ROUND, REST, MARKS, CODE, size, face, read,
    PEAKS, SCRATCHES, PARTS, END, REACH, STEP, FIRST, LAST, NEED, spray, catches, needle, passed, swing, steady,
    LOWER, LEVELS, LINES, RULE, FOCUS, SHARP, fall, blur, share,
    RAIL, colour, shares, sparks, blind, GLIMPSE, WIDE,
    FRAME, SLOT, area, faults, shine, fits, judge, shown, miss, round, PIECES, CORNERS, sound, light, glows,
    fresh, found, allFound, notice, tryDrawer, pull, stepAt, hintStep, firstWrong
  };
})();
if (typeof module !== 'undefined') module.exports = ENGINE;
