// Writes the words of the crew kit, the hints and the film's script for LaTeX, from the same files that the game and the film use,
// so paper and screen always agree.
//   node developer/behind-the-scenes/tools/make_packets.cjs            (build_papers.sh runs it for you)
//   node developer/behind-the-scenes/tools/make_packets.cjs --check    changes nothing, and fails if the files are out of date
const fs = require('fs'), path = require('path'), C = require('../games/decoherence/src/content.js').packets, E = require('../games/decoherence/src/engine.js');
const keep = (name, text) => { const f = path.join(__dirname, '../shared/latex', name); if (!process.argv.includes('--check')) { fs.writeFileSync(f, text); console.log(`shared/latex/${name} written`); } else if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== text) { console.log(`shared/latex/${name} and the game differ; run build_papers.sh`); process.exitCode = 1; } };
const tex = s => s.replace(/\\/g, '\\textbackslash ').replace(/([&%$#_{}])/g, '\\$1').replace(/\u201c/g, '``').replace(/\u201d/g, "''"), arg = a => a.map(s => `{${tex(String(s)).replace(/ (?=\d\d:\d\d )/g, '\\par ')}}`).join('');
const out = ['% Written by tools/make_packets.cjs from src/content.js. Change the words there, never here.', `\\newcommand{\\welcometitle}{${tex(C.welcome.title)}}\\newcommand{\\welcomesub}{${tex(C.welcome.sub)}}`, `\\newcommand{\\welcometext}{${C.welcome.text.map(t => tex(t) + '\\par').join('\n')}}`, `\\newcommand{\\covertext}{${tex(C.cover)}}`, `\\newcommand{\\quoteline}{${tex(C.IV[3])}}`, `\\newcommand{\\practicetext}{${tex(C.practice[1])}}`];
for (const f of ['I', 'II', 'III', 'IV']) out.push(`\\newcommand{\\title${f}}{${tex(C.folds[f].title)}}`);
out.push('\\newcommand{\\allcovers}{' + E.PAIRS.map(p => `\\cover{${p}}`).join('') + '}');
// two leaves to a landscape A4 sheet: I with II, III with IV
out.push('\\newcommand{\\allleaves}{%'); E.PAIRS.forEach(p => { const q = C.pairs[p]; out.push(`\\twoleaves{\\leafone{${p}}${arg(C.I(q.job))}}{\\leaftwo{${p}}{${q.link}}${arg(C.II(q.signal, q.link, q.target))}}%`, `\\twoleaves{\\leafthree{${p}}${arg([q.note, ...C.III])}}{\\leaffour{${p}}${arg(C.IV.slice(0, 3))}}%`); }); out.push('}');
keep('packets.tex', out.join('\n') + '\n');

// the hints, for the two books that organisers read
const H = require('../games/decoherence/src/content.js').hints.steps, rows = Object.entries(H).map(([k, h]) => `\\expandafter\\newcommand\\csname hints ${k}\\endcsname{${h.tiers.map((t, i) => `${i + 1}&${tex(t)}\\\\`).join('')}}`);
keep('hints.tex', ['% Written by tools/make_packets.cjs from src/content.js. Change the words there, never here.', '\\newcommand{\\hints}[1]{\\begin{tsf}\\begin{tabularx}{\\textwidth}{P{6mm}L}\\toprule\\hrow\\multicolumn{2}{l}{\\textbf{What the Hint button says}}\\\\\\midrule\\csname hints #1\\endcsname\\bottomrule\\end{tabularx}\\end{tsf}}', ...rows].join('\n') + '\n');

// the film, told in words, for the facilitator's guide
const F = JSON.parse(fs.readFileSync(path.join(__dirname, '../games/decoherence/art3d/film/words.json'), 'utf8')), mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const scene = (s, i) => { const next = F.scenes[i + 1]?.at ?? 60, said = F.cues.filter(c => c.from >= s.at && c.from < next).map((c, k, a) => `${k && a[k - 1].who === c.who ? '' : `\\textbf{${c.who}}\\enspace `}${tex(c.text)}`); return `${mmss(s.at)}&${tex(s.text)}&${said.join(' ')}\\\\`; };
keep('film.tex', ['% Written by tools/make_packets.cjs from art3d/film/words.json. Change the words there, never here.', '\\newcommand{\\filmscript}{\\begin{tsf}\\begin{tabularx}{\\textwidth}{P{9mm}P{62mm}L}\\toprule\\hrow&\\textbf{What you see}&\\textbf{What the captions say}\\\\\\midrule', F.scenes.map(scene).join('\\midrule\n'), '\\bottomrule\\end{tabularx}\\end{tsf}}'].join('\n') + '\n');
