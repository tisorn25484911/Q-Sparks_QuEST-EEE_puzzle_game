'use strict';
// The stage sheets print the game's props. Checks that every clue, number, sign and letter on them is the game's own, that each
// appears once and only once, and that each story page is followed by a new page.
//   node tests/stage_sheets.cjs [path/to/marble-gate-stage-sheets.tex]
const fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, '..', 'src'), C = require(path.join(SRC, 'content.js')), D = require(path.join(SRC, 'fixture-data.json'));
const marks = new Function('return ' + fs.readFileSync(path.join(SRC, 'engine.js'), 'utf8').match(/marks: (\{arun[\s\S]*?\]\})/)[1])();
const tex = fs.readFileSync(path.resolve(process.argv[2] || path.join(__dirname, '../../../../../players/stage-sheets/latex/marble-gate-stage-sheets.tex')), 'utf8').replace(/^%.*$/gm, '');
const norm = s => String(s).replace(/<[^>]+>/g, '').replace(/\\par\b/g, ' ').replace(/’/g, "'").replace(/\s+/g, ' ').trim(), text = norm(tex);
const times = s => text.split(norm(s)).length - 1, lines = [], seal = C.chamber.archive.seal;
let bad = 0, n = 0;
const check = (ok, msg) => { n++; if (!ok) { bad++; console.log('FAIL ' + msg); } };

// ---- every line of every clue, once
C.lab.surveys.forEach((t, i) => lines.push([`survey ${i}`, t])); C.lab.verses.forEach((t, i) => lines.push([`verse ${i}`, t]));
C.lab.log.entries.forEach(([d, t]) => lines.push([`night log ${d}`, t]));
C.chamber.walls.forEach(w => { lines.push(['title', w.title]); (w.verse || []).forEach(t => lines.push([w.title, t])); });
C.chamber.notebook.poem.forEach((t, i) => lines.push([`conservator ${i + 1}`, t])); C.chamber.manual.poem.forEach((t, i) => lines.push([`manual ${i + 1}`, t]));
C.chamber.manual.note.forEach((t, i) => lines.push([`the note on the manual page ${i + 1}`, t]));
lines.push(['the broken coil', C.shift.tune.stabiliser]);
seal.note.forEach((t, i) => lines.push([`keeper ${i + 1}`, t]));
for (const w of Object.values(C.shift.crew)) lines.push([w.name, `{${w.name}}{${w.role}}`], [w.name, w.words]);
lines.push(['plaque', C.door.plaque], ['alphabet', D.seal.order], ['keeper title', seal.noteTitle], ['words title', seal.words], ['square title', seal.board]);
for (const m of D.molecules) lines.push([m.id, m.name], [m.id, m.shape], [m.id, `−${Math.abs(m.reference).toFixed(8)} GU`]);
for (const [name, t] of lines) check(times(t) === 1, `${name} appears ${times(t)} times, not once: ${norm(t).slice(0, 70)}`);

// ---- the signs, in the order they are carved, and the square of letters
const names = D.archive.glyphs.map(([name]) => name.toLowerCase()), word = w => [...w].map(c => names[c.charCodeAt(0) - 97]).join(' ');
const drawn = (re, s = tex) => [...s.matchAll(re)].map(m => m[1]), group = s => drawn(/\\signm?\{(\w+)\}/g, s).join(' ');
const after = (title, end) => { const i = tex.indexOf(title); return group(tex.slice(i, tex.indexOf(end, i))); };
C.chamber.walls.forEach((w, i) => check(after(w.title, i < 2 ? w.verse[0] : '\\end{tcolorbox}') === word(D.archive.rows[i]), `signs of ${w.title}`));
check(after('\\head{The lintel}', '\\end{tcolorbox}') === word(D.archive.target), 'signs of the lintel');
// the three recordings: the stone, the sign and the edge or end each worker marked
for (const [who, m] of Object.entries(marks)) {
  const card = tex.slice(tex.indexOf(`\\scan{${C.shift.crew[who].name}}`)).split('\n')[0], edge = m[0].edge;
  check(group(card) === m.map(x => word(x.sign)).join(' ') && card.includes(edge ? '\\strip' : '\\pair'), `the marks on ${who}'s scan`);
  if (edge) check(m[0].stone === 'D' && edge === 'left' && new RegExp(`\\\\strip\\}\\[1\\][^\\n]*\\n[^\\n]*${C.shift.stones.D}[^\\n]*${C.shift.leftEdge}`).test(tex), `where ${who}'s mark stands`);
  else check(m.map(x => x.stone).join() === 'C,D' && new RegExp(`\\\\pair\\}\\[2\\][^\\n]*${C.shift.stones.C},[^\\n]*${C.shift.stones.D}\\}[^\\n]*\\n[^\\n]*${C.shift.sameEnd}`).test(tex), `where ${who}'s marks stand`);
}
check(drawn(/\\signm\{(\w+)\}/g).join(' ') === word(D.archive.rows[2]), 'copy C, and nothing else, is mirrored');
const seven = [...tex.matchAll(/\\(?:five|four)((?:\{\w+\}){4,5})/g)].map(m => m[1].slice(1, -1).split('}{').join(' ')).sort();
check(JSON.stringify(seven) === JSON.stringify(D.seal.words.map(word).sort()), 'the seven words');
check(tex.includes('{' + D.seal.board.map(r => `{${[...r].join(',')}}`).join(',') + '}'), 'the square of letters');

// ---- a story page, then new pages for the game
const order = drawn(/^\\(story|sheet|survey)\{/gm).map(k => k === 'story' ? 'S' : 'g').join('');
check(/^(Sg+){6}$/.test(order), `six stages, each a story page and then game pages: ${order}`);
for (const m of ['story', 'sheet']) check(new RegExp(`\\\\newcommand\\{\\\\${m}\\}\\[\\d\\]\\{\\\\clearpage`).test(tex), `\\${m} starts a new page`);
// ---- the manual page belongs with the machine's settings, and the crew learns nothing about how many samples are enough
const last = tex.slice(tex.indexOf("{Find the maker's record}")), hall = tex.slice(tex.indexOf('\\story{3}'), tex.indexOf('\\story{5}'));
check(norm(last).includes(norm(C.chamber.manual.poem[0])) && !/manual/i.test(hall), 'the manual page stands only beside the machine');
for (const a of ['aisle 12', '0:50', '1:10', '5:50', '99.', '87.4', 'per cent', '%}', '40 qubits', 'enough samples']) check(!text.toLowerCase().includes(a), `the sheets give away "${a}"`);
console.log(`${n - bad} of ${n} stage sheet checks passed`);
if (bad) process.exitCode = 1;
