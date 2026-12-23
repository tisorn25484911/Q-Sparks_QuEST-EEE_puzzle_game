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
for (const f of ['organiser/briefing-slides/Decoherence-Briefing.pptx', 'organiser/briefing-slides/Decoherence-Briefing.pdf', 'organiser/briefing-slides/Decoherence-Briefing-Audience.pdf', 'players/film/Decoherence-Intro.mp4', 'players/film/Decoherence-Intro.vtt', 'players/film/Decoherence-Intro.txt', 'developer/Decoherence-Verification.md']) check(existsSync(top(f)), `${f} is missing`);
for (const f of files.filter(f => f.endsWith('.md'))) {
  const name = path.relative(TOP, f), text = read(f).replace(/```[\s\S]*?```/g, '');
  for (const [, link] of text.matchAll(/\]\((?!https?:|#)([^)#\s]+)\)/g)) check(existsSync(path.resolve(path.dirname(f), link)), `${name}: broken link ${link}`);
  for (const [, p] of text.matchAll(/`((?:organiser|players|developer|shared|games|tools|src|art3d|tests|assets)\/[^`\s*<]*)`/g)) check([TOP, BACK, GAME, path.dirname(f)].some(d => existsSync(path.join(d, p))) || /design-guide\/SKILL\.md$/.test(p), `${name}: no such path ${p}`);
}

// ---- the printed packets and the captions say what the game says, and nothing in players/ carries an answer
const r = spawnSync(process.execPath, [path.join(BACK, 'tools/make_packets.cjs'), '--check'], {encoding: 'utf8'}); check(r.status === 0, (r.stdout + r.stderr).trim());
const vtt = read(top('players/film/Decoherence-Intro.vtt')); for (const [, , , line] of C.film.cues) check(vtt.replace(/\s+/g, ' ').includes(line.slice(0, 30)), `the captions miss: ${line.slice(0, 40)}`);
const secret = [/29 of 35/i, /twenty-nine/i, /16 TiB/i, /16,384/, /random phase noise/i, /restore isolation/i, /FLIP,? KEEP,? FLIP/i, /6,? 6,? 5,? 7,? 5/, /largest job.{0,12}30/i, /equal in phase/i];
for (const f of files.filter(f => f.startsWith(top('players')) && /\.(tex|md|txt|vtt)$/.test(f)).concat(path.join(BACK, 'shared/latex/packets.tex'))) for (const a of secret) check(!a.test(read(f)), `${path.relative(TOP, f)}: gives away ${a}`);

console.log(`${n - bad} of ${n} repository checks passed`);
process.exit(bad ? 1 : 0);
