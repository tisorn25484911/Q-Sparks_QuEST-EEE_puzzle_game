'use strict';
// Writes the manual's hint and warning tables (hint_rows.tex, warn_rows.tex) from the game's content.js, so the
// manual quotes every hint, warning and clue word for word. Run it after any change to the hints:
//   node hint_tables.cjs [path/to/content.js]      (default: ../../src/content.js, as laid out in the kit)
const path = require('path');
const C = require(path.resolve(process.argv[2] || path.join(__dirname, '..', '..', 'src', 'content.js')));
const H = C.hints, S = H.steps, W = H.warn;
const tex = s => String(s).replace(/\\([A-Za-z]+)/g, (m, n) => `\\texttt{\\textbackslash ${n}}`).replace(/<span class="greek">([^<]*)<\/span>/g, '\\gk{$1}').replace(/<i>([^<]*)<\/i>/g, '\\emph{$1}');
const tier = (t, id) => (Array.isArray(t) ? t.join(' / ') : typeof t === 'function' ? t(id) : t);
const when = {
  scan: 'A framework or coupling on the tray unset', gate: 'Surveys read, estimator locked', prep: 'Estimator open, the sample not prepared',
  cert: 'Sample prepared, no certificate filed', dials: 'Four certificates filed, doorway shut', walls: 'Terminal asleep',
  lock: 'Terminal awake, lock box shut', tiles: 'Lock box open, no entry opened', roll: 'An entry opened, seal whole', compare: 'Seal broken, fewer than two scans chosen',
  restore: 'Two scans chosen, no scanner named', fault: 'All four parts filled in, not accepted yet', pass: 'Reconstruction accepted, archive not counted', register: 'Archive counted, too few qubits set',
  turns: 'Enough qubits, no estimate for these turns, or one that ran past upright', samples: 'Turns set away from the start, no run waiting', bars: 'A run waits to be read', alphabet: 'Record found, lintel dark', keypad: 'Lintel lit'
};
const rows = [];
for (const [k, d] of Object.entries(S)) {
  const name = typeof d.name === 'function' ? d.name('A') : d.name;
  const body = d.tiers.map((t, i) => `${i + 1}. ${tex(tier(t, 'A'))}`).join('\\newline ') + `\\newline \\emph{${H.ui.progressHead}.} ${tex(d.progressAbout)}`;
  rows.push(`\\textbf{${name}}\\newline\\footnotesize ${when[k]} & ${body}\\\\`);
}
const warn = [
  ['Framework', W.fw('A'), W.fwClue('A')],
  ['Couplings', W.cpl('A'), W.cplClue],
  ['Lamps read from the right (011110)', W.lamps, W.lampsClue.reverse],
  ['Lamps lit where a bond yields (110011)', W.lamps, W.lampsClue.invert],
  ['Rows added without carrying (111111 or 000101)', W.lamps, W.lampsClue.carry],
  ['The first six digits (100010)', W.lamps, W.lampsClue.front],
  ['Any other wrong lamps', W.lamps, W.lampsClue.other],
  ['Trial energy, fewer than four runs', W.trial('A'), W.trialClue(2)],
  ['Trial energy, four runs or more', W.trial('A'), W.trialClue(6)],
  ['Certificate from the optimiser', W.cert('A'), W.certClue.coarse],
  ['Certificate on too few qubits', W.cert('A'), W.certClue.moving],
  ['Certificate from other couplings', W.cert('A'), W.certClue.setup('A')],
  ['Certificate holding a rare reading', W.cert('A'), W.certClue.rare],
  ['Dial cut short instead of rounded', W.dial('B'), W.dialClue.cut],
  ['Any other wrong dial', W.dial('B'), W.dialClue.other],
  ['Wall word of the wrong length', W.wallLength('A', 5, 3), W.wallLengthClue],
  ['Wall word in Latin letters', W.wallLatin('A'), W.wallLatinClue],
  ['Wrong Greek word, wall A', W.wallWord('A'), W.wallWordClue.a],
  ['Wrong Greek word, wall B', W.wallWord('B'), W.wallWordClue.b],
  ['A letter crossed out that belongs to no word', W.stray(1, 6), W.strayClue],
  ['A wrong seal', W.seal, W.sealClue],
  ['A refused reconstruction, two scans that do not clash', W.pair, W.pairClue],
  ['Refused, the third stone (copy C) still as found', W.ending, W.endingClue],
  ['Refused, the fourth stone (copy D) turned over', W.sweep, W.sweepClue],
  ['Refused, the wrong scanner named', W.scanner, W.scannerClue],
  ['A run lost with too few turns', W.few(400000), W.fewClue],
  ['A run lost with too many turns', W.many(1600000), W.manyClue],
  ['A lintel sign', W.sign('eye'), W.signClue('eye', 'rubbing D', false)],
  ['The torch', W.sign('torch'), W.signClue('torch', 'rubbing C', true)]
].map(([a, b, c]) => `${a} & \\emph{${tex(b)}} & ${tex(c)}\\\\`);
const table = (cols, head, body) => `% Written by hint_tables.cjs from src/content.js. Edit the hints there, then run it again.
\\begin{tsf}
\\begin{xltabular}{\\textwidth}{${cols}}
\\toprule\\hrow
${head}\\\\
\\midrule
\\endhead
${body}
\\bottomrule
\\end{xltabular}
\\end{tsf}
`;
require('fs').writeFileSync(path.join(__dirname, 'hint_rows.tex'), table('P{31mm}L', '\\textbf{Step, and when it is current} & \\textbf{Hints, in order}', rows.join('\n\\midrule\n')));
require('fs').writeFileSync(path.join(__dirname, 'warn_rows.tex'), table('P{36mm}P{52mm}L', '\\textbf{Wrong entry} & \\textbf{Red warning} & \\textbf{Clue}', warn.join('\n')));
console.log(rows.length, 'step rows,', warn.length, 'warning rows');
