// Checks that the settings, files, papers and links of Decoherence agree, and that players/ gives nothing away.
//   node developer/behind-the-scenes/tools/check_repo.mjs
import {readFileSync, existsSync, readdirSync, statSync, lstatSync} from 'node:fs';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const BACK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), TOP = path.join(BACK, '..', '..'), GAME = path.join(BACK, 'games', 'decoherence');
const require = createRequire(import.meta.url), read = f => readFileSync(f, 'utf8'), top = (...p) => path.join(TOP, ...p);
let bad = 0, n = 0;
const check = (ok, msg) => { n++; if (!ok) { bad++; console.log('FAIL ' + msg); } };

// ---- the game's settings, its words and its two pages
const g = JSON.parse(read(path.join(GAME, 'game.json'))), C = require(path.join(GAME, g.hintSource)), E = require(path.join(GAME, 'src/engine.js')), steps = C.hints.steps;
const page = f => (existsSync(top('developer/html', f)) ? read(top('developer/html', f)) : ''), play = page(g.play), desk = page(g.inspector);
check(play, `developer/html/${g.play} is missing`); check(desk, `developer/html/${g.inspector} is missing`);
check(play.includes(`game: '${g.id}'`), 'the player page has no bridge; run build.py'); for (const {id} of g.stages) check(play.includes(`'${id}'`), `the player page never reports stage ${id}`);
for (const f of ['content.js', 'engine.js', 'game.js', 'style.css', 'charts.js', 'sound.js']) check(play.includes(read(path.join(GAME, 'src', f)).trim().slice(-300)) , `the player page is older than src/${f}; run build.py`);
check(!play.includes('Never project this page'), 'the player page has the director\u2019s desk in it'); check(desk.includes('Never project this page'), 'the inspector has no desk');
check(JSON.stringify(g.stages.flatMap(s => s.hintSteps)) === JSON.stringify(E.STEPS), 'game.json and the engine list different steps'); for (const k of E.STEPS) check(steps[k]?.tiers.length, `step ${k} has no hints`);
check(g.stages.reduce((t, s) => t + s.plannedMinutes, 0) <= g.clockMinutes, 'the planned minutes are longer than the clock');

// ---- every paper has its PDF, and every document points at files that exist
const files = []; (function walk(d) { for (const f of readdirSync(d)) { const p = path.join(d, f); if (['node_modules', 'shots', '.git'].includes(f) || lstatSync(p).isSymbolicLink()) continue; if (statSync(p).isDirectory()) walk(p); else files.push(p); } })(TOP);
for (const f of files.filter(f => /\/latex\/[^/]+\.tex$/.test(f) && !f.includes('/shared/'))) { const pdf = path.join(path.dirname(f), '..', path.basename(f, '.tex') + '.pdf'); check(existsSync(pdf), `${path.relative(TOP, f)} has no PDF`); }
for (const f of ['organiser/briefing-slides/Decoherence-Briefing.pptx', 'organiser/briefing-slides/Decoherence-Briefing.pdf', 'organiser/briefing-slides/Decoherence-Briefing-Audience.pdf', 'organiser/briefing-slides/story-film.mp4', 'developer/Decoherence-Verification.md']) check(existsSync(top(f)), `${f} is missing`);
for (const f of files.filter(f => f.endsWith('.md'))) {
  const name = path.relative(TOP, f), text = read(f).replace(/```[\s\S]*?```/g, '');
  for (const [, link] of text.matchAll(/\]\((?!https?:|#)([^)#\s]+)\)/g)) check(existsSync(path.resolve(path.dirname(f), link)), `${name}: broken link ${link}`);
  for (const [, p] of text.matchAll(/`((?:organiser|players|developer|shared|games|tools|src|art3d|tests|assets)\/[^`\s*<]*)`/g)) check([TOP, BACK, GAME, path.dirname(f)].some(d => existsSync(path.join(d, p))) || /design-guide\/SKILL\.md$/.test(p), `${name}: no such path ${p}`);
}

// ---- the film belongs to the slides: it is silent, the slides hold this very file, and the page has none
const film = readFileSync(top('organiser/briefing-slides/story-film.mp4')), moov = film.indexOf('moov'), head = film.subarray(moov, moov + film.readUInt32BE(moov - 4));
check(head.includes('vide') && !head.includes('soun'), 'story-film.mp4 has a sound track, or no picture'); check(!/<video|video\/mp4/.test(play + desk), 'a page of the game has a film in it');
const deck = readFileSync(top('organiser/briefing-slides/Decoherence-Briefing.pptx')), inside = []; for (let i = deck.indexOf('PK\x01\x02'); i >= 0; i = deck.indexOf('PK\x01\x02', i + 46)) inside.push([deck.toString('utf8', i + 46, i + 46 + deck.readUInt16LE(i + 28)), deck.readUInt32LE(i + 24)]);
check(inside.some(([name, size]) => name.endsWith('.mp4') && size === film.length), 'the slides hold an older film; run make_deck.py');

// ---- every downloaded piece is listed with its source, and every packed file comes from a script that is here
const made = path.join(GAME, 'art3d/models'), sources = read(path.join(made, 'README.md')), scripts = ['fetch.py', 'pack.mjs', 'people.py', 'clouds.py'].map(n => read(path.join(made, n)));
for (const id of ['MODELS', 'SURFACES'].flatMap(k => scripts[0].match(new RegExp(`${k} = '([^']+)'`))[1].split(' ')).concat(scripts[0].match(/SKY = '([^']+)'/)[1])) check(sources.includes(`https://polyhaven.com/a/${id})`), `art3d/models/README.md does not say where ${id} came from`);
for (const kind of ['models', 'textures']) for (const n of readdirSync(path.join(GAME, 'assets', kind))) { const name = n.replace(/(-relief)?\.\w+$/, ''); check(scripts.some(t => new RegExp(`\\b${name}\\b`).test(t)), `no script makes assets/${kind}/${n}`); check(read(path.join(GAME, 'src/art3d.js')).includes(`"${name}`), `nothing in the room uses assets/${kind}/${n}`); }

// ---- the books quote the game: every line in quotation marks and every clue is on a screen or in a packet
const said = [], hear = v => { if (typeof v === 'string') said.push(v); else if (typeof v === 'function') { for (const a of [[], [1, 7], ['A', 'B']]) try { hear(v(...a)); } catch { /* it wants something else */ } } else if (v && typeof v === 'object') Object.values(v).forEach(hear); }; hear(C);
for (const p of E.PAIRS) { const q = C.packets.pairs[p]; hear([C.packets.I(q.job), C.packets.II(q.signal, q.link, q.target)]); }
const plain = t => t.replace(/\\key\{\d\}\{([^}]*)\}/g, '$1').replace(/\\(?:par|quad|ldots|enspace)\b ?/g, ' ').replace(/\\textbf\{(?:Pair )?(?:[A-E]|All)\}/g, ' ').replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').trim(), all = plain(said.join(' ')).toLowerCase();
for (const f of ['organiser/solution-book/latex/decoherence-solution-book.tex', 'organiser/manual/latex/Decoherence-Facilitator.tex']) {
  const t = read(top(f)).replace(/^%.*$/gm, ''), quoted = [...t.matchAll(/``([^`]*?)''/g)].map(m => m[1]), clues = [...t.matchAll(/\\begin\{clue\}\{[^}]*\}([\s\S]*?)\\end\{clue\}/g)].flatMap(m => plain(m[1]).split(/(?<=[.?]) (?=[A-Z0-9])/));
  for (const q of [...quoted, ...clues].map(q => plain(q).replace(/[.]$/, '').toLowerCase()).filter(Boolean)) check(all.includes(q), `${path.basename(f)} quotes something the game does not say: ${q}`);
}

// ---- the printed packets and the film's words are up to date, and nothing in players/ carries an answer
const r = spawnSync(process.execPath, [path.join(BACK, 'tools/make_packets.cjs'), '--check'], {encoding: 'utf8'}); check(r.status === 0, (r.stdout + r.stderr).trim());
const secret = [/29 of 35/i, /twenty-nine/i, /16 TiB/i, /16,384/, /random phase noise/i, /close the bypass/i, /FLIP,? KEEP,? FLIP/i, /6,? 6,? 5,? 7,? 5/, /largest job.{0,12}30/i, /equal in phase/i];
for (const f of files.filter(f => f.startsWith(top('players')) && /\.(tex|md|txt|vtt)$/.test(f)).concat(path.join(BACK, 'shared/latex/packets.tex'))) for (const a of secret) check(!a.test(read(f)), `${path.relative(TOP, f)}: gives away ${a}`);

console.log(`${n - bad} of ${n} repository checks passed`);
process.exit(bad ? 1 : 0);
