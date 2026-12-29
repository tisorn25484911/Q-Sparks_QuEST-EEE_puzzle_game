// Checks that the settings, files, papers and links of The Cabinet of Light II agree, and that players/ gives nothing away.
//   node developer/behind-the-scenes/tools/check_repo.mjs
import {readFileSync, existsSync, readdirSync, statSync, lstatSync} from 'node:fs';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {inflateSync} from 'node:zlib';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const TOOLS = path.dirname(fileURLToPath(import.meta.url)), BACK = path.join(TOOLS, '..'), TOP = path.join(BACK, '..', '..'), GAME = path.join(BACK, 'games', 'cabinet-of-light-ii');
const FIRST = path.join(TOP, '..', 'The Cabinet of Light'), LOST = path.join(TOP, '..', 'The Lost City');   // some pages here point at these two folders
const require = createRequire(import.meta.url), read = f => readFileSync(f, 'utf8'), top = (...p) => path.join(TOP, ...p), list = d => (existsSync(d) ? readdirSync(d) : []);
let bad = 0, n = 0;
const check = (ok, msg) => { n++; if (!ok) { bad++; console.log('FAIL ' + msg); } };

// ---- the game's settings, its words and its two pages
const g = JSON.parse(read(path.join(GAME, 'game.json'))), C = require(path.join(GAME, g.hintSource)), E = require(path.join(GAME, 'src/engine.js')), steps = C.hints.steps;
const page = f => (existsSync(top('developer/html', f)) ? read(top('developer/html', f)) : ''), play = page(g.play), desk = page(g.inspector);
check(play, `developer/html/${g.play} is missing`); check(desk, `developer/html/${g.inspector} is missing`);
check(play.includes(`game: '${g.id}'`), 'the player page has no bridge; run build.py'); for (const {id} of g.stages) check(play.includes(`'${id}'`) || play.includes(`${id}:`), `the player page never reports stage ${id}`);
for (const f of ['content.js', 'engine.js', 'charts.js', 'frame.js', 'game.js', 'style.css', 'art3d.js']) for (const [name, text] of [[g.play, play], [g.inspector, desk]]) {
  const tail = read(path.join(GAME, 'src', f)).trim().slice(-300).replaceAll('</script', '<\\/script'); check(text.includes(tail), `${name} is older than src/${f}; run build.py`);
}
const DESK = read(path.join(GAME, 'src/director.js')).trim().slice(-300); check(!play.includes(DESK), 'the player page has the director\u2019s desk in it'); check(desk.includes(DESK), 'the inspector has no desk');
const planned = g.stages.reduce((t, s) => t + s.plannedMinutes, 0);
check(planned <= g.clockMinutes, 'the planned minutes are longer than the clock'); check(E.CLOCK === g.clockMinutes * 60, 'game.json and the engine have different clocks'); check(E.HINT_COST === g.hintCostSeconds, 'game.json and the engine charge differently for a hint');
check(C.build.includes(`Edition ${g.edition} `), 'the edition in content.js and in game.json differ');
const listed = g.stages.flatMap(s => s.hintSteps); check(listed.length === Object.keys(steps).length, 'game.json and content.js have different hint steps'); for (const k of listed) check(steps[k]?.tiers.length === 3, `step ${k} does not have three hints`);

// ---- every paper has its PDF, the PDF is newer than its LaTeX, its words, its drawings and its pictures, and every document points at files that exist
const files = []; (function walk(d) { for (const f of readdirSync(d)) { const p = path.join(d, f); if (['node_modules', 'shots', 'out-3d', '.git', '__pycache__'].includes(f) || lstatSync(p).isSymbolicLink()) continue; if (statSync(p).isDirectory()) walk(p); else files.push(p); } })(TOP);
const age = f => statSync(f).mtimeMs, shared = files.filter(f => f.startsWith(path.join(BACK, 'shared/latex')) && /\.(tex|jpg)$/.test(f)), papers = files.filter(f => /\/latex\/[^/]+\.tex$/.test(f) && !f.includes('/shared/'));
check(papers.length === 6, `there are ${papers.length} papers, and there should be six`);
for (const f of papers) {
  const name = path.basename(f, '.tex'), pdf = path.join(path.dirname(f), '..', `${name}.pdf`), text = read(f); check(existsSync(pdf), `${path.relative(TOP, f)} has no PDF`); if (!existsSync(pdf)) continue;
  const from = [f, ...shared.filter(s => s.endsWith('.tex') || text.includes(`{${path.basename(s, '.jpg')}}`)), ...files.filter(s => s.startsWith(path.dirname(f)) && /\.(tex|jpg)$/.test(s) && name.endsWith('screenshots'))];
  for (const s of from) check(age(pdf) >= age(s), `${name}.pdf is older than ${path.relative(TOP, s)}; run build_papers.sh`);
  const editions = [...text.matchAll(/[Ee]dition (\d+(?:\.\d+)*)/g)].map(m => m[1]); check(name.endsWith('screenshots') || (text.includes(`pdfsubject={Edition ${g.edition}}`) && editions.every(v => v === g.edition)), `${path.relative(TOP, f)} does not carry edition ${g.edition}`);
}
check(spawnSync('node', [path.join(TOOLS, 'make_figures.cjs'), '--check']).status === 0, 'the words and drawings for the papers are older than the game; run build_papers.sh');
const SLIDES = 'organiser/briefing-slides/cabinet-of-light-ii-briefing.pptx', FILM = 'organiser/briefing-slides/story-film.mp4';
for (const f of [SLIDES, FILM, 'players/README.md', 'organiser/README.md', 'developer/README.md']) check(existsSync(top(f)), `${f} is missing`);
check(!files.some(f => /original-demo|_demo_/i.test(f)), 'the demo is in this folder. It shows every mark, and this repository is public');
for (const f of files.filter(f => f.endsWith('.md'))) {
  const name = path.relative(TOP, f), text = read(f).replace(/```[\s\S]*?```/g, '');
  for (const [, link] of text.matchAll(/\]\((?!https?:|#)([^)#\s]+)\)/g)) check(existsSync(path.resolve(path.dirname(f), decodeURIComponent(link))), `${name}: broken link ${link}`);
  if (!/decision-log|parity-ledger/.test(name)) for (const [, p] of text.matchAll(/`((?:organiser|players|developer|shared|games|tools|src|art3d|tests|assets)\/[^`\s*<]*)`/g)) check([TOP, BACK, GAME, path.dirname(f), FIRST, LOST, path.join(LOST, 'developer/behind-the-scenes')].some(d => existsSync(path.join(d, p))) || !existsSync(LOST), `${name}: no such path ${p}`);
}
// the number of pages that the README files promise
const pages = f => {
  const b = readFileSync(f), t = b.toString('latin1'); let most = 0;
  const look = s => { for (const m of s.matchAll(/\/Type\s*\/Pages\b/g)) { const count = s.slice(s.lastIndexOf('<<', m.index), s.indexOf('>>', m.index)).match(/\/Count\s+(\d+)/); if (count) most = Math.max(most, +count[1]); } };
  look(t); for (const m of t.matchAll(/\/ObjStm[\s\S]*?stream\r?\n/g)) { const at = m.index + m[0].length; try { look(inflateSync(b.subarray(at, t.indexOf('endstream', at))).toString('latin1')); } catch { /* not packed that way */ } }
  return most;
};
for (const [f, line] of [['organiser/README.md', /`([\w-]+\.pdf)`.*?\b(\d+) pages/g], ['players/README.md', /`([\w-]+)\/`[^\n]*?\b(\d+) pages/g]]) for (const [, what, k] of read(top(f)).matchAll(line)) {
  const pdf = files.find(p => (what.endsWith('.pdf') ? path.basename(p) === what : p.startsWith(top('players', what) + path.sep) && p.endsWith('.pdf'))); check(pdf && pages(pdf) === +k, `${f} promises ${k} pages for ${what}, and there are ${pdf ? pages(pdf) : 'none'}`);
}

// ---- the manual: its minutes, its clock and its schedule of hints are those of the game and of the event
const manual = read(top('organiser/manual/latex/cabinet-of-light-ii-organiser-manual.tex')), row = (...cells) => cells.join('&'), mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; let left = g.clockMinutes;
g.stages.forEach(s => { left -= s.plannedMinutes; check(manual.includes(row(s.title, s.plannedMinutes, s.endsWhen.replace(/^The (first|second|third|fourth) drawer opens$/, 'Its drawer opens'), ...(s.idea === 'None' ? [] : [s.idea]))), `the manual's table of stages has something else for ${s.title}`); check(manual.includes(`\n${mmss(left * 60)}&`), `the manual does not say what a crew has done when the clock reads ${mmss(left * 60)}`); });
check(manual.includes(`The planned minutes add to ${planned}.`) && manual.includes(`The clock starts at ${mmss(E.CLOCK)}`), 'the manual has another clock'); check(manual.includes(row('A hint', `${E.HINT_COST} seconds`)) && manual.includes(row('A wrong mark at a drawer', `${E.WRONG_COST} seconds`)) && manual.includes(row('A wrong pull of the lever', `${E.WRONG_COST} seconds`)), 'the manual has other prices');
const hub = path.join(LOST, 'developer/behind-the-scenes/event-hub/event.json');
if (existsSync(hub)) { const plan = JSON.parse(read(hub)).scheduledHints.minutesIntoStage[g.id] || {}; for (const s of g.stages) check(manual.includes(row(s.title, ...(plan[s.id] || ['?']).map(m => `${m} min`))), `the manual's hints by the clock for ${s.title} are not those of event.json`); }
for (const [name, dir] of [['The Cabinet of Light~I', FIRST], ['Decoherence', path.join(TOP, '..', 'Decoherence')], ['The Lost City', LOST]]) for (const j of list(path.join(dir, 'developer/behind-the-scenes/games')).map(d => path.join(dir, 'developer/behind-the-scenes/games', d, 'game.json')).filter(f => existsSync(f) && !f.includes('_template'))) {
  const o = JSON.parse(read(j)), line = manual.split('\n').find(l => l.startsWith(`${name.replace('~', ' ')}&The `) || l.startsWith(`${name}&The `)) || ''; check(line.includes(`&${o.clockMinutes} minutes&${o.stages.reduce((t, s) => t + s.plannedMinutes, 0)} minutes&`), `the manual's table of the four games is wrong about ${o.title}`);
}
for (const b of [...E.BENCHES, 'cabinet']) check(new RegExp(`\\\\hints\\{[^}]*\\}\\{${b}\\}`).test(manual), `the manual does not print the hints of ${b}`);

// ---- the solution book has the right marks, quotes the game word for word, and every picture in the second book is one that solution_screens.py takes
const said = [], hear = v => { if (typeof v === 'string') said.push(v); else if (Array.isArray(v)) v.forEach(hear); else if (v && typeof v === 'object') Object.values(v).forEach(hear); }; hear(C);
const plain = t => t.replace(/\\key\{\d\}\{([^{}]*)\}/g, '$1').replace(/\\(?:textbf|emph)\{([^{}]*)\}/g, '$1').replace(/``|''/g, '"').replace(/[\u201c\u201d]/g, '"').replace(/[\u2018\u2019]/g, "'").replace(/\\(?:par|quad|enspace|vspace\{[^}]*\})\s?/g, '\n').replace(/[ \t]+/g, ' ').trim(), all = plain(said.join(' ').replace(/\n/g, ' '));
const book = read(top('organiser/solution-book/latex/cabinet-of-light-ii-solution-book.tex')); let quotes = 0;
const new0 = E.fresh(), {dg, helium, photo, lens} = new0, dials = new0.cabinet.dials.map((v, i) => (i < 2 ? v : String.fromCharCode(65 + v))).join(' ');   // the table that says how each bench stands at the start
check(!dg.gun && !dg.held && dg.reach > (E.REACH.lo + E.REACH.hi) / 2 && book.includes('Gun off, distance free, the cup far out'), 'the solution book is wrong about the start of bench I');
check(!helium.coil && Math.abs(helium.ring - E.FOCUS) > 15 && book.includes('Coil off, and the projector out of focus'), 'the solution book is wrong about the start of bench II');
check(![photo.curtain, photo.lamp, photo.candle, photo.apart].some(Boolean) && E.colour(photo.x) > 590 && E.colour(photo.x) <= 620 && book.includes('Curtain shut, lamp off, candle out, contacts together, the bulb in the orange'), 'the solution book is wrong about the start of bench III');
check(!lens.lit && !lens.shapes.length && book.includes('Lantern off, the frame empty') && book.includes(`${dials} on the dials`), 'the solution book is wrong about the start of bench IV or of the cabinet');
for (const [, text] of book.matchAll(/\\key\{\d\}\{([^{}]*)\}/g)) if (text !== 'Highlighted words') { quotes++; check(all.includes(plain(text)), `the solution book highlights something the game does not say: ${text}`); }
for (const [, , text] of book.matchAll(/\\begin\{clue\}(\[[^\]]*\])?\{[^}]*\}([\s\S]*?)\\end\{clue\}/g)) for (const line of plain(text.replace(/\\shot\{[^{}]*\}\{[^{}]*\}/g, '')).split('\n').map(s => s.trim()).filter(s => s.split(' ').length > 4 && !/[\\&]/.test(s))) for (const s of line.split(/(?<=[.?!]"?) (?=["A-Z])/)) { quotes++; check(all.includes(s), `the solution book quotes something the game does not say: ${s}`); }
check(quotes > 40, `only ${quotes} quoted sentences were found in the solution book`);
const figures = read(path.join(BACK, 'shared/latex/figures.tex')), val = k => figures.match(new RegExp(`v@${k.replaceAll('.', '\\.')}\\\\endcsname\\{([^}]*)\\}`))?.[1], letter = i => String.fromCharCode(65 + E.CODE[i]);
check(val('peaks.54') === String(E.CODE[0]) && val('from.1') === String(E.CODE[1]), 'the drawings give other numbers for benches I and II than the engine'); check(new RegExp(`\\[card\\]\\\\textbf\\{${letter(2)}\\}`).test(book) && new RegExp(`\\[ring\\]\\\\textbf\\{${letter(3)}\\}`).test(book), 'the solution book has another letter for bench III or IV than the engine');
const shots = top('organiser/solution-book/latex/screenshots'), layout = read(path.join(shots, 'layout.tex')), taken = read(path.join(TOOLS, 'solution_screens.py'));
for (const f of readdirSync(shots).filter(f => f.endsWith('.jpg'))) { const name = path.basename(f, '.jpg'); check(layout.includes(`{${name}}`), `no page of the second solution book uses ${f}`); check(taken.includes(`'${name}'`), `solution_screens.py does not take ${f}`); }

// ---- the film belongs to the slides: it has sound, and the slides hold this very file. The game's pages have no film and make no sound
if (existsSync(top(FILM)) && existsSync(top(SLIDES))) {
  const film = readFileSync(top(FILM)), moov = film.indexOf('moov'), head = film.subarray(moov, moov + film.readUInt32BE(moov - 4)); check(head.includes('vide') && head.includes('soun'), 'story-film.mp4 has no sound or no picture; run make_media.py');
  const deck = readFileSync(top(SLIDES)), inside = []; for (let i = deck.indexOf('PK\x01\x02'); i >= 0; i = deck.indexOf('PK\x01\x02', i + 46)) inside.push([deck.toString('utf8', i + 46, i + 46 + deck.readUInt16LE(i + 28)), deck.readUInt32LE(i + 24)]);
  check(inside.some(([name, size]) => name.endsWith('.mp4') && size === film.length), 'the slides hold an older film; run make_deck.py');
  const count = inside.filter(([name]) => /^ppt\/slides\/slide\d+\.xml$/.test(name)).length, told = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][count]; check(new RegExp(`\\b${told} slides`, 'i').test(read(top('organiser/README.md'))), `organiser/README.md has another number of slides than ${count}`);
}
check(!/<(video|audio)\b|data:(video|audio)\//.test(play + desk), 'a page of the game has a film or a recording in it');
for (const f of list(path.join(GAME, 'src')).filter(f => f.endsWith('.js'))) check(!/AudioContext|new Audio\b|speechSynthesis/.test(read(path.join(GAME, 'src', f))), `src/${f} makes a sound, and the game is silent`);
const story = path.join(TOOLS, 'briefing/story'), whence = existsSync(path.join(story, 'SOURCES.md')) ? read(path.join(story, 'SOURCES.md')) : ''; for (const f of [...list(story), ...list(path.join(story, 'sound'))].filter(f => /\.(ogg|mp3|ttf|woff2|jpg|png)$/.test(f))) check(whence.includes(`${f}\``), `the film's SOURCES.md does not say where ${f} came from`);

// ---- every downloaded piece is used, is listed with its source, and comes from a script that is here
const made = path.join(GAME, 'art3d/models'), told = path.join(made, 'README.md'), sources = existsSync(told) ? read(told) : '', fetcher = read(path.join(made, 'fetch.py')), packer = read(path.join(made, 'pack.mjs')), art = list(path.join(GAME, 'art3d/src')).map(f => read(path.join(GAME, 'art3d/src', f))).join('\n');
const fetched = ['MODELS', 'SURFACES'].flatMap(k => fetcher.match(new RegExp(`${k} = '+([^']+)'`))[1].trim().split(/\s+/)); for (const id of fetched) check(sources.includes(`https://polyhaven.com/a/${id})`), `art3d/models/README.md does not say where ${id} came from`);
check((sources.match(/polyhaven\.com\/a\//g) || []).length === fetched.length, 'art3d/models/README.md lists something that fetch.py does not fetch');
for (const f of list(path.join(GAME, 'assets/models'))) { const m = path.basename(f, '.glb'); check(new RegExp(`['"]${m}['"]`).test(art), `nothing in the picture uses assets/models/${f}, and it still travels in the page`); check(new RegExp(`\\b${m}: P\\(`).test(packer), `pack.mjs does not make ${f}`); }
for (const f of list(path.join(GAME, 'assets/textures'))) { const m = f.replace(/(-relief)?\.webp$/, ''); check(new RegExp(`['"]${m}(-relief)?['"]`).test(art), `nothing in the picture uses assets/textures/${f}`); check(new RegExp(`\\b${m}: \\[`).test(packer), `pack.mjs does not make ${f}`); }

// ---- nothing in players/ carries a mark, or says before the end what the benches turn out to be
const secret = [/\b5\W{0,3}6\W{0,3}A\W{0,3}S\b/, /\b(five|5) bumps/i, /red line[^.]{0,30}(level )?(six|6)\b/i, /\b(from|level) (six|6) to (level )?(four|4)\b/i, /\bletter (is |was )?(an? )?["\u201c]?[AS]\b/, /upside down/i], turn = [/ultra-?violet/i, /invisible/i, /hydrogen[^.]{0,60}helium that has lost/i];
for (const f of files.filter(f => f.startsWith(top('players')) && /\.(tex|md|txt)$/.test(f))) for (const a of f.includes('who-was-there') ? secret : [...secret, ...turn]) check(!a.test(read(f)), `${path.relative(TOP, f)}: gives away ${a}`);
// the sheets take her words from the game. What they take must not be a hint, a thought from a drawer or the last page
for (const f of files.filter(f => f.startsWith(top('players/stage-sheets')) && f.endsWith('.tex'))) for (const [, key] of read(f).matchAll(/\\words?\{([\w.]+)\}/g)) check(!/^(hints|drawer|cabinet|pages)\b/.test(key) && !/\.slateSay$|\.alt$/.test(key), `${path.relative(TOP, f)} prints ${key}`);
// nor may any page here say which language the signs in The Lost City are written in
for (const f of files.filter(f => /\.(tex|md|js|cjs|mjs|py|html)$/.test(f) && !f.endsWith('art3d.js') && !f.includes('/art3d/') && !f.endsWith('check_repo.mjs'))) check(!/\bgreek\b/i.test(read(f)), `${path.relative(TOP, f)} names a language that is a secret of The Lost City`);

console.log(`${n - bad} of ${n} repository checks passed`);
process.exitCode = bad ? 1 : 0;   // and not process.exit(), which can hang for ever in Node 26 while it still compiles in the background
