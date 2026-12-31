// The hosted page of The Lost City: the offline page, with the decisions taken out. Each change must find its place exactly once,
// or the build stops. The longer pieces stand in page.js.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { dropCalls, swap, swapBlock } from '../../scripts/lib/pack.mjs';

export const words = { wait: 'The lander is turning towards the signal.', failed: 'The signal broke off. Your place in the story is safe.', retry: 'Try again' };
export const colours = { back: '#22313f', ink: '#eceee8' };
const LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD', GREEK = 'U+0370-0377,U+037A-037F,U+0384-038A,U+038C,U+038E-03A1,U+03A3-03FF';
export const files = () => ({
  fonts: [
    ['Commissioner', 'commissioner-latin-full-normal', '100 900', 'normal', LATIN], ['Commissioner', 'commissioner-greek-full-normal', '100 900', 'normal', GREEK],
    ...[['400-normal', 400, 'normal'], ['400-italic', 400, 'italic'], ['700-normal', 700, 'normal']].flatMap(([n, w, s]) => [['Cardo', `cardo-latin-${n}`, w, s, LATIN], ['Cardo', `cardo-greek-${n}`, w, s, GREEK]]),
    ['Caveat', 'caveat-latin-400-normal', 400, 'normal', LATIN], ['Caveat', 'caveat-latin-600-normal', 600, 'normal', LATIN],
    ['GFS Neohellenic', 'gfs-neohellenic-latin-700-normal', 700, 'normal', LATIN], ['GFS Neohellenic', 'gfs-neohellenic-greek-700-normal', 700, 'normal', GREEK]
  ],
  logo: 'assets/quest-logo-clear.png',
  stills: { folder: 'assets/media', match: /^(.+)\.(?:jpg|png|mp4)$/ },
  cssFiles: { __MARBLE__: 'assets/marble.jpg', __MEANDER__: 'assets/meander.jpg' },
  scripts: ['charts.js'], late: ['shift.js']
});
export const media = ({ stills, put, read }) => {
  const json = f => JSON.parse(read(f)), pins = json('assets/media/hall-pins.json');
  const earth = Object.fromEntries(['day', 'clouds', 'night', 'land', 'moon'].map(k => [k, put(`lost-city-earth-${k}.jpg`, read(`assets/earth/${k}.jpg`), 'still')]));
  return { ART_MEDIA: { stills, earth: { ...earth, crop: json('assets/earth/crop.json') }, anchor: json('assets/media/anchor.json'), hallFrame: pins.frame, hallPins: pins.pins, shiftPins: json('assets/media/shift-pins.json') } };
};

// The sections of page.js, from one mark to the next
const PAGE = Object.fromEntries(readFileSync(new URL('page.js', import.meta.url), 'utf8').split(/^\/\/# /m).slice(1).map(s => { const n = s.indexOf('\n'); return [s.slice(0, n), s.slice(n + 1).trimEnd() + '\n']; }));

// ---------- what the server reads of the game: its data, and its prices, which stand in game.js
const PRICES = ['SHIFT', 'OPT_COST', 'HINT_COST', 'PULL_COST', 'PIN_COST', 'GATE_COST', 'PREP_COST', 'LOOK_COST', 'SEAL_COST'];
let D = null;
/** What stands above the words in content.js and is used by them. */
export let helpers = '';
export function data(src) {
  const read = f => readFileSync(path.join(src, f), 'utf8'), game = read('game.js'), content = read('content.js');
  const price = Object.fromEntries(PRICES.map(k => { const m = new RegExp(`\\b${k} = (\\d+)`).exec(game); if (!m) throw new Error(`lost-city/game.js: the price ${k} is not where it was`); return [k, +m[1]]; }));
  const from = 'const CONTENT = (() => {', a = content.indexOf(from), b = content.indexOf('\n  return {', a);
  if (a < 0 || b < 0) throw new Error('lost-city/content.js: the lines above the words are not where they were');
  helpers = content.slice(a + from.length, b);
  D = { ...JSON.parse(read('fixture-data.json')), encoding: JSON.parse(read('encoding.json')), price };
  return D;
}
/** The surveys as anybody can see them. What each sample hides, how large the archive is and how often its machine slips stay behind. */
export function engine(src, E) {
  const name = 'lost-city/engine.client.js', { bits, address, conditions, factors, note, machine: { hold, ...machine }, ...arc } = E.ARC;
  const seen = { molecules: D.molecules.map(({ id, name, shape, n, points, edges, probes, mask, reference }) => ({ id, name, shape, n, points, edges, probes, mask, reference })), archive: { glyphs: [], rows: ['', '', '', ''], target: '', mirror: '' } };
  src = swap(src, '/*ARC*/{}', JSON.stringify({ ...arc, machine }), name);
  src = swap(src, '/*ROLL*/0', String(E.SEAL.roll.length), name);
  return swap(src, "'use strict';\n", `'use strict';\nconst DATA = ${JSON.stringify(seen)};\n`, name);
}

export const scripts = {
  'shift.js'(src) {
    const name = 'lost-city/shift.js', one = (from, to) => { src = swap(src, from, to, name); }, block = (from, until, to) => { src = swapBlock(src, from, until, to, name); };
    src = dropCalls(src, 'ans');
    // who disagrees, how the copies belong and whose scanner was reversed are for the server to know
    block('  const CREW = E.SURVEY.crew, TWO = E.suspects();', '  const st = () => g.S.shift,', '  const CREW = E.SURVEY.crew;\n');
    one('proof = null, shows = 0, team = null;', 'proof = null, shows = 0, team = null, fee = 0;');
    one('  const taught = new Set([...AR.rows[0], ...AR.rows[1]]);', '  const taught = {has: x => AR.rows[0].includes(x) || AR.rows[1].includes(x)};');
    one('${listed(TWO.map(nm))}', '${listed(CREW.filter(w => s.pick.includes(w)).map(nm))}');
    one('R.foundText(nm(BACK))', 'E.found');
    one('mark(w, w === BACK)', 'mark(w, w === s.fault)');
    block('  function submit() {', '  // Without live 3D the marks land on the two rows', PAGE.submit);
    block('  function settle() {', '\n  // ---------- 3. the shelves', PAGE.settle);
    // Grover's machine
    block('  const model = reg =>', '  const deg = a =>', '');
    one('model(g.S.arch.reg).reach', 'g.S.arch.reg >= E.ARC.bits');
    one("['−', '+'], String(E.ARC.bits), ", "['−', '+'], '', ");
    one('num(FIELDS.turns.set(E.bestTurns(model(E.ARC.bits)))), ', "'', ");
    one('`About 8, then aisle ${E.AISLE}`, ', "'', ");
    block('  const note = t => {', '  // The needle swings up from rest', '');
    block('  function test() {', '  // A run on the machine itself, with the settings', PAGE.test);
    block('  function runMachine() {', '  // the run window has found the record', PAGE.machine);
    // the maker's mark has a name that comes with the record
    one('  const SEAL_MARK = `', '  const SEAL_MARK = () => `');
    one('${SEAL_MARK}', '${SEAL_MARK()}');
    one("    const v = view(), t = E.archiveTruth(), s = st(); s.view = v;\n    // the machine has accepted both walls by now, also when the inspector comes straight here\n    Object.assign(g.S.arch.in, {a: t.a, b: t.b});\n", '    const v = view(), s = st(); s.view = v;\n');
    one(', FIELDS, TWO, RIGHT, BACK};', ', FIELDS};');
    return src;
  }
};

export function client(src) {
  const name = 'lost-city/game.js', one = (from, to) => { src = swap(src, from, to, name); }, block = (from, until, to) => { src = swapBlock(src, from, until, to, name); };
  src = dropCalls(src, 'ans');

  // ---- the state and the clock
  one("  const SLOT = 'lost-city-31-' + (FL.inspect ? 'inspector' : 'player');\n", '');
  block('  // A mission saved by an earlier build opens in this one.', '  // ---------- small pieces ----------', PAGE.state + '\n');
  one('    S.remaining -= sec; S.penalty += sec;\n', '');
  one('  function noteOverrun(what, sec) { if (sec >= 1 && S.remaining - sec < 0) S.overruns.push({what, cost: Math.round(sec), left: Math.round(S.remaining)}); }', '  const noteOverrun = () => {};   // the server keeps that list');
  one('    if (on && !S.frozen) S.remaining -= dt;\n', '    if (!S.paused) S.remaining = timeLeft();\n');

  // ---- pictures and films. One that the crew has not earned yet has no address
  block('    const blob = key => {', '    function video(kind) {', `    const FILE = {labVideo: 'lab-loop', labPoster: 'lab-poster', labOpenVideo: 'lab-open-loop', labOpenPoster: 'lab-open-poster', finaleVideo: 'ending', finalePoster: 'ending-poster', orbitVideo: 'orbit-loop', orbitPoster: 'orbit-poster', hallVideo: 'hall-intro', hallStart: 'hall-start', hallPoster: 'hall-poster'};
    const blob = key => (M0.stills || {})[key.startsWith('hallShot-') ? 'hall-' + key.slice(9) : key.startsWith('shiftShot-') ? 'shift-' + key.slice(10) : FILE[key] || key] || '';
`);
  one('has: key => !!M0[key],', 'has: key => !!blob(key),');
  one("if (!M0[kind + 'Video']) return false;", "if (!blob(kind + 'Video')) return false;");
  one('    const ART = {walls:', '    let made = null;\n    const art = () => made ||= {walls:');
  one('return {PIECES, SIDES, ART, screenMode,', 'return {PIECES, SIDES, get ART() { return art(); }, screenMode,');
  one("showStill(M0.hallShots && M0.hallShots[shot] ? MEDIA.blob('hallShot-' + shot) : MEDIA.blob('hallPoster'));", "showStill(MEDIA.blob('hallShot-' + shot) || MEDIA.blob('hallPoster'));");

  // ---- the pages
  one('IN = S.arch.in, T = E.archiveTruth(), woke = S.arch.woke', 'IN = S.arch.in, woke = S.arch.woke');
  one('    const key = E.trueKey();\n', '');
  one('<p class="crew">${L.crew}</p>', "${HUB.hosted ? `<p class=\"crew\">${L.crew}</p>` : ''}");
  one('${C.dawn.again}</button>', '${HUB.words.stories}</button>');
  one("    if (S.hall.survey) return;\n    S.hall.survey = true; S.hall.seen = true;", '    S.hall.seen = true;');

  // ---- what the crew does
  one('    confirmRun(what, LOOK_COST, () => {\n      noteOverrun(what, LOOK_COST); penalise(LOOK_COST);\n      if (!S.seal.looks.includes(n)) S.seal.looks.push(n);\n', "    confirmRun(what, LOOK_COST, async () => {\n      if (!await send('look', {n})) return;\n      penalise(LOOK_COST);\n");
  one('const land = () => { S.started = true; S.last = Date.now();', "const land = async () => { if (!await send('begin')) return render(); S.last = Date.now();");
  block('    gate() {', '    tile(d) { PICK.open(d.s); },', PAGE.acts);
  block('    restore() {', '    piece(d) {', PAGE.restore);
  one('    tryGrover() {\n      if (!S.arch.woke || S.seal.broken) return;\n      S.seal.box = true; JUST.box = true; save(true); render();', "    async tryGrover() {\n      if (!S.arch.woke || S.seal.broken || !await send('box')) return;\n      JUST.box = true; render();");
  block('    breakSeal() {', '    hallBack() {', PAGE.seal);
  one("    again() { if (confirm('Start a new mission? This clears the current team’s progress.')) { S = fresh(); save(true); render(); window.scrollTo(0, 0); } }", '    again() { HUB.leave(drafts()); }');
  one("if (!b || b.disabled || b.closest('#job')) return;", "if (!b || b.disabled || busy || b.closest('#job')) return;");
  one("    if (!e.target.closest('#job')) return;\n", "    if (!e.target.closest('#job') || busy) return;\n");

  // ---- the windows
  block('  const HINT = {', '  const PAUSE = {', PAGE.hint);
  block('  const PAUSE = {', '  const CONFIRM = {', PAGE.pause);
  one('  const PICK = {\n', PAGE.letter + '  const PICK = {\n');
  one("      dlg.onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; const l = b.dataset.l; if (l !== 'close') { if (l) S.notebook[s] = l; else delete S.notebook[s]; const was = S.lit; S.lit = E.lintelLit(S.notebook); if (S.lit && !was) S.litAt = Date.now(); } dlg.close(); render(); };\n", PAGE.pick);

  // ---- the runs. A run that is put away is told to the server, so that it does not come back
  one('JOB.again = null; JOB.stop(); render(); };\n      if (!dlg.open) dlg.showModal();', 'JOB.again = null; JOB.stop(); letGo(); render(); };\n      if (!dlg.open) dlg.showModal();');
  one("else if (k === 'cancel') { JOB.pick = null; JOB.again = null; JOB.stop(); render(); }", "else if (k === 'cancel') { JOB.pick = null; JOB.again = null; JOB.stop(); letGo(); render(); }");
  one('    animate(seconds, draw, finish) {', PAGE.play + '    animate(seconds, draw, finish) {');
  one('      JOB.animate(6, draw, () => {', '      JOB.play(old, 6, draw, () => {');
  one('      JOB.animate(8, draw, () => {', '      JOB.play(old, 8, draw, () => {');
  block('    optimise(i, mask) {', '      const draw = p => {\n        const idx', PAGE.optimise);
  one("        JOB.onFile = () => { S.certs[i] = {E: o.report, dp: 1, svc: 'classical', fw: S.fw[i], mask: mask.slice(), run: run + 1}; save(true); JOB.close(); };\n", '        const file = () => fileIt(null, () => { JOB.onFile = file; });\n        JOB.onFile = file;\n');
  block('    estimate(i, mask, t) {', '      let sel = null;\n      // Shots for the animation', PAGE.estimate);
  one("          JOB.onFile = () => { S.certs[i] = {E: r.E, dp, svc: 'quantum', qubits: t, fw: S.fw[i], mask: mask.slice(), share: r.n}; save(true); JOB.close(); };\n", '          const file = () => fileIt(bin, () => { JOB.onFile = file; JOB.pick = pick; });\n          JOB.onFile = file;\n');
  one('    pass(again) {\n', '    pass(again, found) {\n');
  one('f = E.forecast(S.remaining), found = !again && rand() < E.passChance(), total', 'f = E.forecast(S.remaining), total');
  one('      S.arch.sized = true; save(true);\n', '');
  one("        if (found) { S.slip = {ok: true, kind: 'found', via: 'pass', address: E.ADDRESS, words: E.trueWords()}; save(true); }\n", '');
  block('      const check = a => {', '        idle(); acts([]); bars(true); shelves(shelf); cap(L.checking(a, shelf));', PAGE.check);

  // ---- open the page where the crew left it
  one('  const LS = LAST_SHIFT({get S()', '  adopt();\n  const LS = LAST_SHIFT({send, owe: x => { owed = x; S.remaining = timeLeft(); }, get S()');
  block("  window.addEventListener('beforeunload', () => save(true, true));", 'GAME.render();', PAGE.hub);
  one('GAME.render();', 'GAME.render();\nGAME.reopen();');
  return src;
}
