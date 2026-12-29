// The Cabinet of Light II, the rules that a crew's own browser may know: what every handle can be set to, how a cup catches, and how glass
// bends light. What the crew has made the benches show comes from the server and lies in K.
'use strict';
const ENGINE = (() => {
  const CLOCK = 40 * 60, HINT_COST = 30, WRONG_COST = 15, BENCHES = ['dg', 'helium', 'photo', 'lens'];
  const KIND = {dg: 'number', helium: 'number', photo: 'letter', lens: 'letter'}, ROUND = {number: 10, letter: 26}, REST = {dg: 0, helium: 0, photo: 13, lens: 13};
  let K = {marks: {}, spray: null, lines: null, lift: {}, card: [], window: [], says: {photo: [], lens: []}};
  const size = b => ROUND[KIND[b]], face = (b, n) => (KIND[b] === 'letter' ? String.fromCharCode(65 + n) : String(n));
  function read(b, text) {
    const t = [...String(text).trim()];
    if (t.length !== 1) return null;
    const c = t[0] === '∀' ? 'A' : t[0].toUpperCase();
    if (KIND[b] === 'letter') return /^[A-Z]$/.test(c) ? c.charCodeAt(0) - 65 : null;
    return /^[0-9]$/.test(c) ? +c : null;
  }

  // ---------- bench I: the table of the crystal arrives when the gun has been on ----------
  const SCRATCHES = [36, 54, 108, 144], PARTS = [2, 1, 3, 2, 2], REACH = {lo: 0.9, hi: 3.6, near: 5}, STEP = 2, FIRST = 3, LAST = 27, STEADY = 0.12, NEED = 20;
  const catches = (k, d) => (d.gun ? Math.tanh((k * (0.4 + d.beam / 100) * (3 / Math.max(0.6, d.reach)) ** 2) / 1.3) : 0);
  const needle = d => catches((K.spray && K.spray[Math.round(d.angle * 2)]) || 0, d), passed = angle => SCRATCHES.filter(a => angle > a + 0.5).length;
  const steady = swept => { const all = Object.values(swept); return all.reduce((best, r) => Math.max(best, all.filter(x => Math.abs(x / r - 1) <= STEADY).length), 0); };
  // The strip draws itself here while the cup moves. The way of the cup is kept, and the server goes the same way again
  let way = [], base = 0, was = '';
  function follow(s, view) {
    const d = s.dg;
    if (view.split('.')[0] !== 'dg' || !d.gun || !K.spray) { if (d.last != null) { d.last = null; way.push(null); } was = ''; return; }
    const q = [Math.round(d.angle * 2), Math.round(d.reach * 100), d.beam], k = q.join();
    if (k === was) return;
    was = k; way.push(q);
    const from = d.last != null && Math.abs(d.last - d.angle) < 14 ? d.last : d.angle, at = a => Math.floor(a / STEP);
    for (let i = Math.min(at(from), at(d.angle)); i <= Math.max(at(from), at(d.angle)); i++) if (i >= FIRST && i < LAST) d.swept[i] = +d.reach.toFixed(2);
    for (let i = Math.round(Math.min(from, d.angle) * 2); i <= Math.round(Math.max(from, d.angle) * 2); i++) d.trace[i] = Math.round(100 * needle({...d, angle: i / 2}));
    d.last = d.angle;
    if (way.length > 3000) came(base + 1000);
  }
  const going = () => { const path = way.slice(0, 600); return {path, to: base + path.length}; }, came = to => { if (to > base) { way.splice(0, to - base); base = to; } }, forget = () => { base += way.length; way = []; was = ''; };

  // ---------- bench II: the lines and the place of the ring arrive with the light of the coil ----------
  const RULE = [380, 680], SHARP = 4, blur = ring => (K.lines ? 1.5 + 2.3 * Math.abs(ring - K.lines.focus) : 99);

  // ---------- bench III: how far the blind lifts is told for the lights that are on ----------
  const RAIL = {lo: -2.4, hi: 2.8}, colour = x => 700 - (x + 1.6) * 150, sparks = p => p.lamp && p.apart, lights = p => [p.lamp, p.apart, p.candle, p.curtain].map(x => (x ? 1 : 0)).join('');
  const blind = p => { const t = K.lift[lights(p)]; return (t && t.k[Math.round(p.x * 100) - t.from]) || 0; };
  const HEIGHTS = [0.02, 0.2, 0.5, 0.9], height = k => HEIGHTS.filter(x => k >= x).length;

  // ---------- bench IV: the glass. This part is the game's own, word for word ----------
  /*GLASS*/
  const glows = s => s.lens.lit && s.lens.tests.length > 0 && s.lens.tests[s.lens.tests.length - 1].pass;

  // Is there something in front of the crew that this page has to ask for? 'now', 'later' for a strip that can wait a little, or nothing
  function due(s, view) {
    const b = view.split('.')[0], d = s.dg, h = s.helium, p = s.photo;
    if (b === 'dg' && d.gun && !K.spray) return 'now';
    if (way.length && (b !== 'dg' || way.length > 300 || (!d.seen && steady(d.swept) >= NEED))) return 'now';
    if (b === 'helium' && h.coil && (!K.lines || (!h.seen && blur(h.ring) <= SHARP))) return 'now';
    if (b === 'photo' && ((lights(p) !== '0000' && !K.lift[lights(p)]) || height(blind(p)) > height(p.best))) return 'now';
    return way.length ? 'later' : '';
  }
  // The sentences for a crew that cannot see the picture. The last one of each bench describes a letter, and it comes when the letter does
  const says = {photo: k => K.says.photo[k < 0.02 ? 0 : k < 0.5 ? 1 : k < 0.9 ? 2 : 3] || K.says.photo[2] || '', lens: on => K.says.lens[on ? 1 : 0] || K.says.lens[0] || ''};

  const fresh = () => ({
    v: 1, scene: 'title', started: false, done: false, paused: false, remaining: CLOCK, last: 0, penalty: 0, hints: {}, hintCount: 0, hintLog: [], lampsOut: 0, told: {}, finished: null,
    drawers: Object.fromEntries(BENCHES.map(b => [b, {dial: REST[b], open: false, taken: false, wrong: []}])), order: [],
    dg: {gun: false, beam: 60, angle: 130, reach: 3.4, held: false, swept: {}, trace: Array(361).fill(null), last: null, seen: false}, helium: {coil: false, ring: 25, looked: false, seen: false},
    photo: {lamp: false, apart: false, candle: false, curtain: false, x: -1, best: 0, seen: false}, lens: {shapes: [], pen: null, lit: false, tests: [], count: 0, best: null, seen: false},
    cabinet: {dials: BENCHES.map(b => REST[b]), open: false, pulls: 0, caught: null}, named: false
  });
  const found = s => BENCHES.filter(b => s.drawers[b].open), allFound = s => BENCHES.every(b => s.drawers[b].open);
  const hintStep = s => { const b = s.scene.split('.')[0]; return {bench: BENCHES.includes(b) && !s.drawers[b].open ? b : BENCHES.find(x => !s.drawers[x].open) || 'cabinet', key: ''}; };
  return {CLOCK, HINT_COST, WRONG_COST, BENCHES, KIND, ROUND, REST, size, face, read, SCRATCHES, PARTS, REACH, NEED, catches, needle, passed, steady, follow, going, came, forget, RULE, SHARP, blur, RAIL, colour, sparks, blind,
    FRAME, SLOT, area, faults, shine, fits, judge, shown, miss, round, PIECES, CORNERS, sound, glows, due, says, fresh, found, allFound, hintStep,
    get MARKS() { return K.marks; }, get LINES() { return K.lines ? K.lines.at : []; }, get card() { return K.card; }, get window() { return K.window; }, learn(k) { K = k; }};
})();
