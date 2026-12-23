// Writes the words of the crew kit for LaTeX, straight from the game's own content.js, so paper and screen always agree.
//   node developer/behind-the-scenes/tools/make_packets.cjs            (build_papers.sh runs it for you)
//   node developer/behind-the-scenes/tools/make_packets.cjs --check    changes nothing, and fails if the files are out of date
const fs = require('fs'), path = require('path'), C = require('../games/decoherence/src/content.js').packets, E = require('../games/decoherence/src/engine.js');
const keep = (name, text) => { const f = path.join(__dirname, '../shared/latex', name); if (!process.argv.includes('--check')) { fs.writeFileSync(f, text); console.log(`shared/latex/${name} written`); } else if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== text) { console.log(`shared/latex/${name} and the game differ; run build_papers.sh`); process.exitCode = 1; } };
const tex = s => s.replace(/\\/g, '\\textbackslash ').replace(/([&%$#_{}])/g, '\\$1').replace(/\u201c/g, '``').replace(/\u201d/g, "''"), arg = a => a.map(s => `{${tex(String(s))}}`).join('');
const out = ['% Written by tools/make_packets.cjs from src/content.js. Change the words there, never here.', `\\newcommand{\\welcometitle}{${tex(C.welcome.title)}}\\newcommand{\\welcomesub}{${tex(C.welcome.sub)}}`, `\\newcommand{\\welcometext}{${C.welcome.text.map(t => tex(t) + '\\par').join('\n')}}`, `\\newcommand{\\covertext}{${tex(C.cover)}}`, `\\newcommand{\\quoteline}{${tex(C.IV[3])}}`, `\\newcommand{\\practicetext}{${tex(C.practice[1])}}`];
for (const f of ['I', 'II', 'III', 'IV']) out.push(`\\newcommand{\\title${f}}{${tex(C.folds[f].title)}}`);
out.push('\\newcommand{\\allcovers}{' + E.PAIRS.map(p => `\\cover{${p}}`).join('') + '}');
// two leaves to a landscape A4 sheet: I with II, III with IV
out.push('\\newcommand{\\allleaves}{%'); E.PAIRS.forEach(p => { const q = C.pairs[p]; out.push(`\\twoleaves{\\leafone{${p}}${arg(C.I(q.job))}}{\\leaftwo{${p}}{${q.link}}${arg(C.II(q.signal, q.link, q.target))}}%`, `\\twoleaves{\\leafthree{${p}}${arg([q.note, ...C.III])}}{\\leaffour{${p}}${arg(C.IV.slice(0, 3))}}%`); }); out.push('}');
keep('packets.tex', out.join('\n') + '\n');

// the hints, for the two books that organisers read
const H = require('../games/decoherence/src/content.js').hints.steps, rows = Object.entries(H).map(([k, h]) => `\\expandafter\\newcommand\\csname hints ${k}\\endcsname{${h.tiers.map((t, i) => `${i + 1}&${tex(t)}\\\\`).join('')}}`);
keep('hints.tex', ['% Written by tools/make_packets.cjs from src/content.js. Change the words there, never here.', '\\newcommand{\\hints}[1]{\\begin{tsf}\\begin{tabularx}{\\textwidth}{P{6mm}L}\\toprule\\hrow\\multicolumn{2}{l}{\\textbf{What the Hint button says}}\\\\\\midrule\\csname hints #1\\endcsname\\bottomrule\\end{tabularx}\\end{tsf}}', ...rows].join('\n') + '\n');
