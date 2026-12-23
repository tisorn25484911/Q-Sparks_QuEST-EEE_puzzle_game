'use strict';
// Checks that every hint, warning, clue, verse, log line, plate and poem the coordinator manual quotes matches
// src/content.js word for word, and that every whole message in its screen-messages table is the game's own text.
//   node tests/manual_quotes.cjs [path/to/marble-gate-coordinator-manual.tex]   (default: docs/manual/ in the kit)
const fs = require('fs'), path = require('path');
const C = require(path.join(__dirname, '..', 'src', 'content.js'));
const texPath = path.resolve(process.argv[2] || path.join(__dirname, '..', 'docs', 'manual', 'marble-gate-coordinator-manual.tex'));
const raw = fs.readFileSync(texPath, 'utf8').replace(/\\input\{([^}]*)\}/g, (m, f) => fs.readFileSync(path.join(path.dirname(texPath), f), 'utf8'));
let tex = raw.replace(/\\texttt\{\\textbackslash\s*([^}]*)\}/g, '\\$1').replace(/\\gk\{([^}]*)\}/g, '$1').replace(/\\newline\s*\d\.\s*/g, ' ').replace(/\\newline/g, ' ')
  .replace(/\\\\\n?/g, ' ').replace(/\\emph\{|\\textbf\{|\\footnotesize/g, '').replace(/[{}]/g, '').replace(/\s+/g, ' ');
const norm = s => String(s).replace(/<[^>]+>/g, '').replace(/’/g, "'").replace(/\s+/g, ' ').trim();
const texN = norm(tex);
const check = [];
const H = C.hints, W = H.warn;
for (const [k, d] of Object.entries(H.steps)) {
  check.push([`step ${k} name`, typeof d.name === 'function' ? d.name('A') : d.name]);
  d.tiers.forEach((t, i) => check.push([`hint ${k} ${i + 1}`, Array.isArray(t) ? t.join(' / ') : typeof t === 'function' ? t('A') : t]));
}
for (const [k, d] of Object.entries(H.steps)) check.push([`report ${k}`, d.progressAbout]);
[[W.fw('A'), W.fwClue('A')], [W.cpl('A'), W.cplClue], [W.lamps, W.lampsClue.reverse], [W.lampsClue.invert], [W.lampsClue.carry], [W.lampsClue.front], [W.lampsClue.other],
 [W.trial('A'), W.trialClue(2), W.trialClue(6)], [W.cert('A'), W.certClue.coarse, W.certClue.moving, W.certClue.setup('A'), W.certClue.rare],
 [W.dial('B'), W.dialClue.cut, W.dialClue.other], [W.wallLength('A', 5, 3), W.wallLengthClue, W.wallLatin('A'), W.wallLatinClue, W.wallWord('A'), W.wallWord('B'), W.wallWordClue.a, W.wallWordClue.b],
 [W.pair, W.pairClue, W.ending, W.endingClue, W.sweep, W.sweepClue, W.scanner, W.scannerClue],
 [W.seal, W.sealClue], [W.stray(1, 6), W.strayClue], [W.few(400000), W.fewClue, W.many(1600000), W.manyClue], [W.sign('eye'), W.signClue('eye', 'rubbing D', false), W.sign('torch'), W.signClue('torch', 'rubbing C', true)]
].forEach((g, i) => g.forEach((t, j) => check.push([`warning ${i}.${j}`, t])));
C.lab.verses.forEach((v, i) => check.push([`verse ${i}`, v]));
C.lab.log.entries.forEach(([d, t]) => check.push([`log ${d}`, t]));
check.push(['gate plate', C.lab.gate.plate], ['prep plate', C.lab.prep.plate], ['lock plate', C.lab.lock.plate], ['terminal asleep', C.chamber.archive.asleep], ['terminal prompt', C.chamber.archive.prompt], ['plaque', C.door.plaque]);
check.push(['grover open', C.chamber.archive.grover.open], ['woke', C.chamber.archive.woke], ['awake', C.chamber.archive.awake], ['grover locked', C.chamber.archive.grover.locked]);
const L = C.shift; // the last shift: its story, its three recordings, what each step asks and what it answers
L.opening.forEach((l, i) => check.push([`last shift opening ${i}`, l]));
for (const w of Object.values(L.crew)) check.push([`${w.name}'s words`, w.words]);
L.story.forEach((p, i) => check.push([`why the crew is here ${i}`, p]));
C.passage.survey.forEach((l, i) => check.push([`the walk to the inner door ${i}`, l]));
check.push(['the door seen first', C.chamber.scan.pieces.door.say], ['the way on', C.chamber.scan.pieces.door.goal], ['hall', C.chamber.intro], ['door', C.door.intro], ['dial note', L.tune.note], ['the broken stabiliser', L.tune.stabiliser], ['the estimator', L.tune.estimate.about], ['which aisle', L.tune.job.ask], ['the bars', L.tune.job.how(2)], ['the labels', L.tune.job.shelves], ['new labels', L.tune.job.fresh], ['four more', L.tune.job.more], ['until when', L.tune.job.until]);
check.push(['recordings', L.compare.text], ['stones', L.restore.text], ['a wrong reconstruction', L.restore.no], ['the same one again', L.restore.same], ['what a mistake costs', L.restore.price(true, 15)], ['the button', L.restore.run], ['the right one', L.restore.foundText('Mira')], ['scan', L.scan.text], ['tune', L.tune.text], ['record', L.record.text], ['rubbing', L.record.back], ['farewell', L.record.bye.words]);
C.chamber.archive.seal.note.forEach((l, i) => check.push([`keeper's note ${i + 1}`, l]));
C.chamber.walls.slice(0, 2).forEach((w, i) => w.verse.forEach((l, j) => check.push([`wall ${i} ${j}`, l])));
C.chamber.notebook.poem.forEach((l, i) => check.push([`notebook ${i}`, l]));
C.chamber.manual.poem.forEach((l, i) => check.push([`manual ${i}`, l])); C.chamber.manual.note.forEach((l, i) => check.push([`the note on the manual page ${i}`, l]));
let bad = 0;
for (const [name, text] of check) { if (!texN.includes(norm(text))) { bad++; console.log('MISSING', name, '|', text); } }
// every whole message quoted in the screen-messages table must be the game's own words
const sec = raw.slice(raw.indexOf('\\subsection{What the screen messages mean}'), raw.indexOf('\\subsection{When something goes wrong}'));
// templated messages are read by calling every function in the content with a few sample arguments
const samples = [];
(function walk(o) { for (const v of Object.values(o || {})) { if (typeof v === 'function') { for (const a of [[2], ['A', 5], ['C', 3], [1, 'a title', 'K17', 1]]) { try { const r = v(...a); if (typeof r === 'string') samples.push(r); } catch (e) { /* not a message */ } } } else if (v && typeof v === 'object') walk(v); } })(C);
const src = norm(JSON.stringify(C, (k, v) => (typeof v === 'function' ? v.toString() : v)).replace(/\\u2019/g, "'") + ' ' + samples.join(' '));
const msgs = [...sec.matchAll(/\\emph\{((?:[^{}]|\{[^{}]*\})*)\}/g)].map(m => m[1]).filter(m => !/\\ldots/.test(m));
let mbad = 0;
for (const m of msgs) { const t = norm(m.replace(/\\textbackslash\s*/g, '\\')); if (!src.includes(t)) { mbad++; console.log('MESSAGE NOT IN GAME |', t); } }
console.log(`${check.length - bad} of ${check.length} quotes found; ${msgs.length - mbad} of ${msgs.length} whole messages match the game`);
if (bad || mbad) process.exitCode = 1;
