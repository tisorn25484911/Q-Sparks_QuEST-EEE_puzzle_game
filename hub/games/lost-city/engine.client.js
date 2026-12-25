// The Lost City, the rules that a crew's own browser may know: what every control can be set to, what a run costs, and how signs and
// letters are written. How large the archive is, what the machine answers and what the keeper wrote come from the server and lie in K.
'use strict';
const ENGINE = (() => {
  const A = DATA.archive, GREEK = 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ', QMIN = 4, QMAX = 40;
  let K = {arc: null, roll: {}, box: null, marks: null, say: ''};
  const dpFor = s => (s >= 1 ? 0 : Math.ceil(Math.log10(1 / s)) + 1);
  const qpeCost = t => (t < 26 ? 0 : 2 ** (t - 26));

  // ---- signs and letters
  const reverse = s => [...s].reverse().join('');
  const rowsFor = mirror => A.rows.map((s, i) => 'ABCD'[i] === mirror ? reverse(s) : s);
  const glyphName = s => A.glyphs[s.charCodeAt(0) - 97][0];
  const LATEX = (() => {
    const names = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta', 'Eta', 'Theta', 'Iota', 'Kappa', 'Lambda', 'Mu', 'Nu', 'Xi', 'Omicron', 'Pi', 'Rho', 'Sigma', 'Tau', 'Upsilon', 'Phi', 'Chi', 'Psi', 'Omega'];
    const m = {};
    names.forEach((n, i) => { m[n] = GREEK[i]; m[n.toLowerCase()] = GREEK[i].toLowerCase(); });
    Object.assign(m, {varepsilon: 'ε', vartheta: 'θ', varkappa: 'κ', varpi: 'π', varrho: 'ρ', varsigma: 'ς', varphi: 'φ'});
    return m;
  })();
  const latexToGreek = s => String(s).replace(/[\\/]([A-Za-z]+)/g, (all, n) => LATEX[n] || all);
  const LOOKALIKE = {A: 'Α', B: 'Β', E: 'Ε', Z: 'Ζ', H: 'Η', I: 'Ι', K: 'Κ', M: 'Μ', N: 'Ν', O: 'Ο', P: 'Ρ', T: 'Τ', Y: 'Υ', X: 'Χ'};
  const greekWord = s => [...latexToGreek(s).normalize('NFD').replace(/[\u0300-\u036f\s]/g, '').toUpperCase()].map(ch => LOOKALIKE[ch] || ch).join('');
  function archiveProblem(inp) {
    for (const [k, i] of [['a', 0], ['b', 1]]) { const n = [...greekWord(inp[k])].length; if (n && n !== A.rows[i].length) return {kind: 'length', line: 'AB'[i], n: A.rows[i].length}; }
    return null;
  }
  function mirrorShows(sid) {
    const segs = flip => new Set(A.glyphs[sid.charCodeAt(0) - 97][1].split(';').flatMap(q => {
      const p = q.split(' ').map(t => t.split(',').map(Number)).map(([x, y]) => [flip ? 20 - x : x, y]);
      return p.slice(1).map((b, i) => [p[i].join(','), b.join(',')].sort().join('|'));
    }));
    const a = segs(false), b = segs(true);
    return a.size !== b.size || [...a].some(x => !b.has(x));
  }

  // ---- the archive and its machine
  const ARC = {.../*ARC*/{}, get bits() { return K.arc ? Math.log2(K.arc.hall) : Infinity; }, get conditions() { return {mirror: A.mirror}; }};
  const SAMPLES = []; for (let n = ARC.samples.min; n <= ARC.samples.max; n *= 2) SAMPLES.push(n);
  const estimateCost = () => ARC.estimate;
  function runCost(reg, turns, n) {
    if (reg < ARC.bits) return null;
    const P = ARC.machine, prepare = P.prepare, register = P.qubit * Math.max(0, reg - ARC.bits), samples = P.sample * n + Math.ceil(n * turns / P.work);
    return {prepare, register, samples, total: prepare + register + samples};
  }
  const MORE = ARC.machine.more, moreCost = turns => ARC.machine.restart + ARC.machine.sample * MORE + Math.ceil(MORE * turns / ARC.machine.work);
  const refusalCost = before => (before < ARC.refusal.free ? 0 : ARC.refusal.cost);
  const labelsIn = (run, aisle) => run.seen.filter(s => s[0] === aisle).map(s => s[1]);
  function shelfIn(run, aisle) {
    const times = new Map(); for (const x of labelsIn(run, aisle)) times.set(x, (times.get(x) || 0) + 1);
    return [...times.keys()].reduce((a, b) => (a == null || times.get(b) > times.get(a) ? b : a), null);
  }
  const runOpen = run => !!run && run.wrong.length < ARC.checks && run.counts.some((k, i) => k && !run.wrong.includes(i + 1));
  const canAdd = run => runOpen(run) && !run.wrong.length && run.n + MORE <= ARC.samples.max;
  const forecast = remaining => { const N = K.arc ? K.arc.hall : NaN; return {N, rate: ARC.rate, expected: N / (2 * ARC.rate), remaining, chance: Math.min(1, Math.max(0, remaining) * ARC.rate / N)}; };
  const testAt = (S, reg = S.arch.reg, turns = S.arch.turns) => S.shift.trials.filter(t => t.kind === 'test' && t.reg === reg && t.turns === turns).pop() || null;

  // ---- the last shift. The marks of the three scans arrive with the recordings
  const SURVEY = {crew: ['arun', 'mira', 'sol'], get marks() { return K.marks || {}; }};
  function castRow(k, flipped) {
    const i = 'ABCD'.indexOf(k), back = (ARC.conditions.mirror === k) !== !!flipped, row = [...A.rows[i]];
    return (flipped ? row.reverse() : row).map(s => (back && mirrorShows(s) ? s + '~' : s));
  }
  const endOf = (row, s) => (row[0][0] === s ? 'left' : row[row.length - 1][0] === s ? 'right' : null);
  function projected({flip = {}, fault = ''}) {
    const rows = {C: castRow('C', flip.c), D: castRow('D', flip.d)}, far = {left: 'right', right: 'left'};
    return SURVEY.crew.flatMap(who => {
      const [m, ...more] = SURVEY.marks[who], moved = !!m.edge && who === fault, end = !m.edge ? endOf(rows[m.stone], m.sign) : moved ? far[m.edge] : m.edge;
      return [m, ...more].map(x => { const r = rows[x.stone], i = end === 'left' ? 0 : r.length - 1; return {who, stone: x.stone, sign: x.sign, end, at: i, from: moved ? r.length - 1 - i : i, moved, loose: !x.edge, sits: r[i][0] === x.sign}; });
    });
  }
  const accountKey = ({pick = [], flip = {}, fault = ''}) => [pick.slice().sort().join('+'), flip.c ? 'over' : 'as', flip.d ? 'over' : 'as', fault].join('|');

  // ---- the keeper's lock box, and the entries of the roll that the crew has opened
  const SEAL = {roll: {length: /*ROLL*/0}, order: GREEK, get board() { return K.box ? K.box.board : []; }, get words() { return K.box ? K.box.words : []; }};
  const rollEntry = n => (Number.isInteger(n) && n >= 1 && n <= SEAL.roll.length ? {n, name: (K.roll[n] || [])[0], seal: (K.roll[n] || [])[1]} : null);

  return {GREEK, QMIN, QMAX, dpFor, qpeCost, rowsFor, glyphName, latexToGreek, greekWord, archiveProblem, mirrorShows,
    ARC, get HALL() { return K.arc ? K.arc.hall : Infinity; }, SAMPLES, estimateCost, runCost, MORE, moreCost, refusalCost, labelsIn, shelfIn, runOpen, canAdd, forecast, testAt,
    SURVEY, castRow, projected, accountKey, SEAL, rollEntry, get found() { return K.say; }, hintStep: () => ({key: (HUB.now && HUB.now.hint.quote && HUB.now.hint.quote.scope) || ''}),
    learn(k) { K = k; if (CONTENT.signs) Object.assign(A, CONTENT.signs); }};
})();
if (typeof module !== 'undefined') module.exports = ENGINE;
