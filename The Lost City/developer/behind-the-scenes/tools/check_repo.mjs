// Checks that the settings, stage ids, files and links in the repository agree.
//   node developer/behind-the-scenes/tools/check_repo.mjs
import {readFileSync, existsSync, readdirSync, statSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const BACK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), TOP = path.join(BACK, '..', '..');
const require = createRequire(import.meta.url), read = f => readFileSync(f, 'utf8'), json = f => JSON.parse(read(f)), top = (...p) => path.join(TOP, ...p);
let bad = 0, n = 0;
const check = (ok, msg) => { n++; if (!ok) { bad++; console.log('FAIL ' + msg); } };

// ---- each game against the event's settings
const event = json(path.join(BACK, 'event-hub', 'event.json')), H = event.scheduledHints;
for (const {id, folder} of event.games) {
  const home = existsSync(path.join(BACK, 'games', id)) ? TOP : path.join(TOP, '..', folder), dir = path.join(home, 'developer/behind-the-scenes/games', id), pages = path.join(home, 'developer/html');
  if (!existsSync(home)) { console.log(`${folder} is not beside this folder, so its settings were not compared`); continue; }
  const g = json(path.join(dir, 'game.json')), ids = g.stages.map(s => s.id), times = H.minutesIntoStage[id];
  check(g.id === id, `${id}: game.json has id ${g.id}`);
  for (const f of [g.play, g.inspector].filter(Boolean)) check(existsSync(path.join(pages, f)), `${id}: developer/html/${f} is missing`);
  check(new Set(ids).size === ids.length, `${id}: repeated stage id`);
  check(JSON.stringify(Object.keys(times)) === JSON.stringify(ids), `${id}: hint times and stages differ`);
  for (const [s, t] of Object.entries(times)) check(t.every((m, i) => m > 0 && (!i || m > t[i - 1])), `${id}: hint times for ${s} must rise`);
  const steps = require(path.join(dir, g.hintSource)).hints.steps, play = read(path.join(pages, g.play));
  for (const s of g.stages) for (const k of s.hintSteps) {
    check(steps[k], `${id}: no hint step ${k}`);
    check(steps[k]?.tiers.length || H.neverHint[id].includes(k), `${id}: step ${k} has no hints and is not in neverHint`);
  }
  check(play.includes(`game: '${id}'`), `${id}: the player build has no bridge; rebuild it`);
  for (const s of ids) check(play.includes(`'${s}'`), `${id}: the player build never reports stage ${s}`);
  check(existsSync(path.join(home, 'organiser/solution-book', `${id}-solution-book.pdf`)), `${id}: organiser/solution-book has no PDF for it`);
  check([`stage-sheets/${id}-stage-sheets.pdf`, 'crew-kit/Decoherence-Crew.pdf'].some(f => existsSync(path.join(home, 'players', f))), `${id}: players has no sheets for it`);   // Decoherence has packets for its pairs and not stage sheets
}

// ---- every paper has its PDF, and every document points at files that exist
const SKIP = new Set(['original-kit-local-only', 'node_modules', 'shots', 'out-3d', '.git']), files = [];
(function walk(d) { for (const f of readdirSync(d)) { const p = path.join(d, f); if (statSync(p).isDirectory()) { if (!SKIP.has(f)) walk(p); } else files.push(p); } })(TOP);
if (!files.includes(top('VISION.md'))) for (const f of ['README.md', 'VISION.md'].map(f => path.join(TOP, '..', f))) if (existsSync(f)) files.push(f);   // the two that stay at the top when a game has a folder of its own
for (const f of files.filter(f => /\/latex\/[^/]+\.tex$/.test(f) && !f.includes('/shared/'))) check(existsSync(path.join(path.dirname(f), '..', path.basename(f, '.tex') + '.pdf')), `${path.relative(TOP, f)} has no PDF`);
for (const f of files.filter(f => f.endsWith('.md') && !f.includes('design-guide'))) {
  const name = path.relative(TOP, f), text = read(f).replace(/```[\s\S]*?```/g, '');
  for (const [, link] of text.matchAll(/\]\((?!https?:|#)([^)#\s]+)\)/g)) check(existsSync(path.resolve(path.dirname(f), decodeURIComponent(link))), `${name}: broken link ${link}`);
  if (name.includes('_template')) continue;   // its paths are for a game that does not exist yet
  for (const [, p] of text.matchAll(/`((?:organiser|players|developer|event-hub|shared|games|tools)\/[^`\s*<]*)`/g))
    check(p.endsWith('index.html') || existsSync(top(p)) || existsSync(path.join(BACK, p)) || (name.startsWith('..') && readdirSync(top('..')).some(d => existsSync(top('..', d, p)))), `${name}: no such path ${p}`);   // the two at the top may name a file in any game's folder
}
// ---- nothing in the players' folder may carry an answer
const papers = files.filter(f => f.startsWith(top('players')) && /\.(tex|md)$/.test(f)).map(f => [path.relative(TOP, f), read(f)]);
for (const [name, text] of papers) for (const a of ['3725', '3436', '744353', '823,549', '800,000', '820,000', '40 qubits', 'aisle 12', '001001', 'ΗΛΙΟΣ', 'ΥΔΩΡ', 'ΠΥΡ', 'ΓΑΙΑ', 'ΑΣΠΙΣ', 'ΔΙΟΔΩΡΟΣ', 'aspis', 'shield']) check(!text.toLowerCase().includes(a.toLowerCase()), `${name}: gives away ${a}`);

console.log(`${n - bad} of ${n} repository checks passed`);
process.exit(bad ? 1 : 0);
