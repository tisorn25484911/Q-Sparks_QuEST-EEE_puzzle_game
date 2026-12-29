// Checks that the settings, files, papers and links of The Cabinet of Light I agree, and that players/ gives nothing away.
//   node developer/behind-the-scenes/tools/check_repo.mjs
import {readFileSync, existsSync, readdirSync, statSync, lstatSync} from 'node:fs';
import {createRequire} from 'node:module';
import {inflateSync} from 'node:zlib';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const BACK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), TOP = path.join(BACK, '..', '..'), GAME = path.join(BACK, 'games', 'cabinet-of-light');
const LOST = path.join(TOP, '..', 'The Lost City');   // some pages here point at that game's folder
const require = createRequire(import.meta.url), read = f => readFileSync(f, 'utf8'), top = (...p) => path.join(TOP, ...p);
let bad = 0, n = 0;
const check = (ok, msg) => { n++; if (!ok) { bad++; console.log('FAIL ' + msg); } };

// ---- the game's settings, its words and its two pages
const g = JSON.parse(read(path.join(GAME, 'game.json'))), C = require(path.join(GAME, g.hintSource)), E = require(path.join(GAME, 'src/engine.js')), steps = C.hints.steps;
const page = f => (existsSync(top('developer/html', f)) ? read(top('developer/html', f)) : ''), play = page(g.play), desk = page(g.inspector);
check(play, `developer/html/${g.play} is missing`); check(desk, `developer/html/${g.inspector} is missing`);
check(play.includes(`game: '${g.id}'`), 'the player page has no bridge; run build.py'); for (const {id} of g.stages) check(play.includes(`'${id}'`) || play.includes(`${id}:`), `the player page never reports stage ${id}`);
for (const f of ['content.js', 'engine.js', 'game.js', 'charts.js', 'style.css', 'art3d.js']) for (const [name, text] of [[g.play, play], [g.inspector, desk]]) {
  const tail = read(path.join(GAME, 'src', f)).trim().slice(-300).replaceAll('</script', '<\\/script'); check(text.includes(tail), `${name} is older than src/${f}; run build.py`);
}
const DESK = read(path.join(GAME, 'src/director.js')).trim().slice(-300); check(!play.includes(DESK), 'the player page has the director\u2019s desk in it'); check(desk.includes(DESK), 'the inspector has no desk');
check(g.stages.reduce((t, s) => t + s.plannedMinutes, 0) <= g.clockMinutes, 'the planned minutes are longer than the clock'); check(E.CLOCK === g.clockMinutes * 60, 'game.json and the engine have different clocks'); check(E.HINT_COST === g.hintCostSeconds, 'game.json and the engine charge differently for a hint');
check(C.build.includes(`Edition ${g.edition} `), 'the edition in content.js and in game.json differ');
const listed = g.stages.flatMap(s => s.hintSteps); check(listed.length === Object.keys(steps).length, 'game.json and content.js have different hint steps'); for (const k of listed) check(steps[k]?.tiers.length === 3, `step ${k} does not have three hints`);

// ---- every paper has its PDF, and every document points at files that exist
const files = []; (function walk(d) { for (const f of readdirSync(d)) { const p = path.join(d, f); if (['node_modules', 'shots', 'out-3d', '.git', '__pycache__'].includes(f) || lstatSync(p).isSymbolicLink()) continue; if (statSync(p).isDirectory()) walk(p); else files.push(p); } })(TOP);
for (const f of files.filter(f => /\/latex\/[^/]+\.tex$/.test(f) && !f.includes('/shared/'))) { const pdf = path.join(path.dirname(f), '..', path.basename(f, '.tex') + '.pdf'); check(existsSync(pdf), `${path.relative(TOP, f)} has no PDF`); if (existsSync(pdf)) check(statSync(pdf).mtimeMs >= statSync(f).mtimeMs, `${path.basename(pdf)} is older than its LaTeX; run build_papers.sh`); }
const SLIDES = 'organiser/briefing-slides/cabinet-of-light-briefing.pptx', FILM = 'organiser/briefing-slides/story-film.mp4', PROPS = 'players/props/cabinet-of-light-props.pdf';
for (const f of [SLIDES, FILM, PROPS, 'developer/original-demo/The Cabinet of Light_demo_Dec 17.html']) check(existsSync(top(f)), `${f} is missing`);
for (const f of files.filter(f => f.endsWith('.md'))) {
  const name = path.relative(TOP, f), text = read(f).replace(/```[\s\S]*?```/g, '');
  for (const [, link] of text.matchAll(/\]\((?!https?:|#)([^)#\s]+)\)/g)) check(existsSync(path.resolve(path.dirname(f), decodeURIComponent(link))), `${name}: broken link ${link}`);
  for (const [, p] of text.matchAll(/`((?:organiser|players|developer|shared|games|tools|src|art3d|tests|assets)\/[^`\s*<]*)`/g)) check([TOP, BACK, GAME, path.dirname(f), LOST, path.join(LOST, 'developer/behind-the-scenes')].some(d => existsSync(path.join(d, p))) || (!existsSync(LOST) && /SKILL\.md$|_template\//.test(p)), `${name}: no such path ${p}`);
}
// the number of pages that the README files promise
const pages = f => {
  const b = readFileSync(f), t = b.toString('latin1'); let most = 0;
  const look = s => { for (const m of s.matchAll(/\/Type\s*\/Pages\b/g)) { const count = s.slice(s.lastIndexOf('<<', m.index), s.indexOf('>>', m.index)).match(/\/Count\s+(\d+)/); if (count) most = Math.max(most, +count[1]); } };
  look(t); for (const m of t.matchAll(/\/ObjStm[\s\S]*?stream\r?\n/g)) { const at = m.index + m[0].length; try { look(inflateSync(b.subarray(at, t.indexOf('endstream', at))).toString('latin1')); } catch { /* not packed that way */ } }
  return most;
};
for (const [f, line] of [['organiser/README.md', /`([\w-]+\.pdf)`.*?\b(\d+) pages/g], ['players/README.md', /`([\w-]+)\/`[^\n]*?\b(\d+) pages/g]]) for (const [, what, k] of read(top(f)).matchAll(line)) {
  const pdf = files.find(p => (what.endsWith('.pdf') ? path.basename(p) === what : p.startsWith(top('players', what)) && p.endsWith('.pdf'))); check(pdf && pages(pdf) === +k, `${f} promises ${k} pages for ${what}, and there are ${pdf ? pages(pdf) : 'none'}`);
}

// ---- the film belongs to the slides: it has sound, and the slides hold this very file. The game's pages have no film and make no sound
const film = readFileSync(top(FILM)), moov = film.indexOf('moov'), head = film.subarray(moov, moov + film.readUInt32BE(moov - 4));
check(head.includes('vide') && head.includes('soun'), 'story-film.mp4 has no sound or no picture; run make_media.py'); check(!/<(video|audio)\b|data:(video|audio)\//.test(play + desk), 'a page of the game has a film or a recording in it');
for (const f of readdirSync(path.join(GAME, 'src')).filter(f => f.endsWith('.js'))) check(!/AudioContext|new Audio\b|speechSynthesis/.test(read(path.join(GAME, 'src', f))), `src/${f} makes a sound, and the game is silent`);
const deck = readFileSync(top(SLIDES)), inside = []; for (let i = deck.indexOf('PK\x01\x02'); i >= 0; i = deck.indexOf('PK\x01\x02', i + 46)) inside.push([deck.toString('utf8', i + 46, i + 46 + deck.readUInt16LE(i + 28)), deck.readUInt32LE(i + 24)]);
check(inside.some(([name, size]) => name.endsWith('.mp4') && size === film.length), 'the slides hold an older film; run make_deck.py');
const story = path.join(BACK, 'tools/briefing/story'), whence = read(path.join(story, 'SOURCES.md')); for (const f of readdirSync(story).filter(f => /\.(ogg|mp3|ttf|woff2|jpg|png)$/.test(f))) check(whence.includes(`\`${f}\``), `the film's SOURCES.md does not say where ${f} came from`);

// ---- every downloaded piece is used, is listed with its source, and comes from a script that is here
const made = path.join(GAME, 'art3d/models'), sources = read(path.join(made, 'README.md')), fetcher = read(path.join(made, 'fetch.py')), packer = read(path.join(made, 'pack.mjs')), art = readdirSync(path.join(GAME, 'art3d/src')).map(f => read(path.join(GAME, 'art3d/src', f))).join('\n');
const fetched = ['MODELS', 'SURFACES'].flatMap(k => fetcher.match(new RegExp(`${k} = '([^']+)'`))[1].split(' ')); for (const id of fetched) check(sources.includes(`https://polyhaven.com/a/${id})`), `art3d/models/README.md does not say where ${id} came from`);
check(sources.match(/polyhaven\.com\/a\//g).length === fetched.length, 'art3d/models/README.md lists something that fetch.py does not fetch');
for (const f of readdirSync(path.join(GAME, 'assets/models'))) { const m = path.basename(f, '.glb'); check(new RegExp(`\\b(prop|many)\\('${m}'`).test(art), `nothing in the picture uses assets/models/${f}, and it still travels in the page`); check(new RegExp(`\\b${m}: P\\(`).test(packer), `pack.mjs does not make ${f}`); }
for (const f of readdirSync(path.join(GAME, 'assets/textures'))) { const m = f.replace(/(-relief)?\.webp$/, ''); check(new RegExp(`['"]${m}(-relief)?['"]`).test(art), `nothing in the picture uses assets/textures/${f}`); check(new RegExp(`\\b${m}: \\[`).test(packer), `pack.mjs does not make ${f}`); }

// ---- the solution book quotes the game word for word, and every picture in the second book is one that solution_screens.py takes
const said = [], hear = v => { if (typeof v === 'string') said.push(v); else if (Array.isArray(v)) v.forEach(hear); else if (v && typeof v === 'object') Object.values(v).forEach(hear); }; hear(C);
const plain = t => t.replace(/\\key\{\d\}\{([^{}]*)\}/g, '$1').replace(/\\(?:textbf|emph)\{([^{}]*)\}/g, '$1').replace(/``|''/g, '"').replace(/[\u201c\u201d]/g, '"').replace(/[\u2018\u2019]/g, "'").replace(/\\(?:par|quad|enspace|vspace\{[^}]*\})\s?/g, '\n').replace(/[ \t]+/g, ' ').trim(), all = plain(said.join(' ').replace(/\n/g, ' '));
const book = read(top('organiser/solution-book/latex/cabinet-of-light-solution-book.tex')); let quotes = 0;
for (const [, , text] of book.matchAll(/\\begin\{clue\}(\[[^\]]*\])?\{[^}]*\}([\s\S]*?)\\end\{clue\}/g)) for (const line of plain(text.replace(/\\begin\{tabular[\s\S]*?\\end\{tabularx?\}/g, '')).split('\n').map(s => s.trim()).filter(s => s.split(' ').length > 4 && !/[\\&]/.test(s))) for (const s of line.split(/(?<=[.?!]"?) (?=["A-Z])/)) { quotes++; check(all.includes(s), `the solution book quotes something the game does not say: ${s}`); }
check(quotes > 20, `only ${quotes} quoted sentences were found in the solution book`);
const shots = top('organiser/solution-book/latex/screenshots'), layout = read(path.join(shots, 'layout.tex')), taken = read(path.join(BACK, 'tools/solution_screens.py'));
for (const f of readdirSync(shots).filter(f => f.endsWith('.jpg'))) { const name = path.basename(f, '.jpg'); check(layout.includes(`{${name}}`), `no page of the second solution book uses ${f}`); check(taken.includes(`'${name}'`), `solution_screens.py does not take ${f}`); }

// ---- nothing in players/ carries an answer. The sheet to take home may tell how the story turned, because it goes out at the very end
const secret = [/\b4 ?2 ?8 ?5\b/, /III, I, II/, /third tube (is|holds|was) helium/i, /green is the last/i, /five bands/i, /45 degrees (is|opens|shows)/i, /between the two (fixed|other)/i], turn = [/you were looking/i, /nothing is broken/i, /put (his|the) lamp out/i, /lamp (takes|took) the bands/i];
for (const f of files.filter(f => f.startsWith(top('players')) && /\.(tex|md|txt)$/.test(f))) for (const a of f.includes('who-was-there') ? secret : [...secret, ...turn]) check(!a.test(read(f)), `${path.relative(TOP, f)}: gives away ${a}`);
// nor may any page here say which language the signs in The Lost City are written in
for (const f of files.filter(f => /\.(tex|md|js|html)$/.test(f) && !f.includes('original-demo') && !f.endsWith('art3d.js') && !f.includes('/art3d/'))) check(!/\bgreek\b/i.test(read(f)), `${path.relative(TOP, f)} names a language that is a secret of The Lost City`);

console.log(`${n - bad} of ${n} repository checks passed`);
process.exit(bad ? 1 : 0);
