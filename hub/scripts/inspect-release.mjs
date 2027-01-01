// npm run inspect                              reads everything that a browser may download from this build
// npm run inspect -- --url http://…            also knocks at a running hub as a stranger and as a guest
//
// It looks for answers, clues that nobody has earned yet, papers for the staff, secrets and stray files. It stops with an error
// if it finds one. A clean result says that the files hold no answer key. It does not say that nobody can be told an answer.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { userInfo } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { sort, read } from './lib/pack.mjs';
import { Caller } from './lib/caller.mjs';

const HUB = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), TOP = path.join(HUB, '..'), hub = (...p) => path.join(HUB, ...p), DIST = hub(process.env.HUB_DIST || '.next');
const arg = n => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? null : process.argv[i + 1]; }, url = arg('url'), json = f => JSON.parse(readFileSync(f, 'utf8'));
const digest = b => createHash('sha256').update(b).digest('hex'), rel = f => path.relative(TOP, f);
const walk = d => (existsSync(d) ? readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(path.join(d, e.name)) : e.isFile() ? [path.join(d, e.name)] : [])) : []);
const results = [], check = (name, bad, note = '') => { bad = [...new Set(bad)]; results.push({ name, bad }); console.log(`${bad.length ? 'FAIL' : 'ok  '}  ${name}${note ? `, ${note}` : ''}`); for (const b of bad.slice(0, 12)) console.log(`        ${b}`); if (bad.length > 12) console.log(`        and ${bad.length - 12} more`); };

// ---------------------------------------------------------------- what a browser may download
const prerendered = walk(path.join(DIST, 'server/app')).filter(f => /\.(html|rsc|body|txt)$/.test(f)), vercel = walk(hub('.vercel/output/static'));
const files = [...walk(hub('public')), ...walk(path.join(DIST, 'static')), ...prerendered, ...vercel];
if (!existsSync(path.join(DIST, 'static'))) { console.error('There is no build here yet. Run npm run build first.'); process.exit(1); }
const TEXT = /\.(html|js|css|json|rsc|body|txt|map|mjs|svg|webmanifest)$/, ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const plain = s => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ENT[e] ?? m)));
const unescape = s => s.replace(/\\(u\{([0-9a-f]+)\}|u([0-9a-f]{4})|x([0-9a-f]{2})|(.))/gis, (m, _, a, b, c, d) => (a || b || c ? String.fromCodePoint(parseInt(a || b || c, 16)) : d === 'n' || d === 't' || d === 'r' ? ' ' : d));
const flat = s => s.normalize('NFC').replace(/[\s\u00a0\u202f\u2009]+/g, ' ');
const books = files.filter(f => TEXT.test(f)).map(f => { const raw = readFileSync(f, 'utf8'); return { f: rel(f), raw, all: flat(`${raw}\n${unescape(plain(raw))}`) }; });
// models and textures travel as text inside one file for each game, so they are opened as well
for (const b of [...books]) if (/-art\.[0-9a-f]+\.json$/.test(b.f)) for (const [kind, set] of Object.entries(JSON.parse(b.raw).ART_FILES ?? {})) for (const [n, v] of Object.entries(set)) { const raw = Buffer.from(v, 'base64').toString('latin1'); books.push({ f: `${b.f} › ${kind}/${n}`, raw, all: flat(raw) }); }
// the server writes the descriptions of the stories for every stranger who asks, so they are read where they stand
for (const f of ['lib/reviews.ts', 'lib/stories.ts']) { const raw = readFileSync(hub(f), 'utf8'); books.push({ f: rel(hub(f)), raw, all: flat(`${raw}\n${unescape(raw)}`) }); }
const holds = s => books.filter(b => b.all.includes(s)).map(b => b.f);
console.log(`${files.length} files, ${(files.reduce((n, f) => n + statSync(f).size, 0) / 1e6).toFixed(1)} MB, ${books.length} of them read as text\n`);

const KINDS = { public: /\.(js|css|json|jpg|webp|png|woff2|mp4)$/, static: /\.(js|css|json|woff2|ico|png|svg|txt)$/ };
check('only the kinds of files that belong to a page', files.filter(f => { const r = path.relative(hub('public'), f).replaceAll('\\', '/'); return !r.startsWith('..') ? !(KINDS.public.test(r) || /^scene\/([a-z-]+\/index\.html|a\/licences\.[0-9a-f]+\.txt)$/.test(r)) : prerendered.includes(f) || vercel.includes(f) ? /\.(map|md|pdf|zip|tex|ts|mjs|env)$/.test(f) : !KINDS.static.test(f); }).map(rel));
check('no source maps', [...files.filter(f => f.endsWith('.map')).map(rel), ...books.filter(b => /[#@]\s*sourceMappingURL=(?!data:application\/json;base64,$)/.test(b.raw)).map(b => b.f)]);

const names = ['The Cabinet of Light', 'The Cabinet of Light II', 'Decoherence', 'The Lost City'], approved = f => /\/behind-the-scenes\/games\/[^/]+\/(assets\/|fonts\/|src\/art3d\.js$)/.test(f) || /\/(briefing-slides\/story-film\.mp4|shared\/brand\/quest-logo-clear\.png)$/.test(f), held = walk(hub('server/rules/generated/media'));
const heldSums = new Map(held.map(f => [digest(readFileSync(f)), rel(f)])), staff = new Map(names.flatMap(n => walk(path.join(TOP, n))).filter(f => !approved(f)).map(f => [digest(readFileSync(f)), rel(f)])), sums = files.map(f => [rel(f), digest(readFileSync(f))]);
check('no file of the staff, of the offline editions or of the tests', sums.filter(([, s]) => staff.has(s)).map(([f, s]) => `${f} is ${staff.get(s)}`), `${staff.size} compared`);
check('no picture that a crew has to earn', sums.filter(([, s]) => heldSums.has(s)).map(([f, s]) => `${f} is ${heldSums.get(s)}`), `${heldSums.size} compared`);

// ---------------------------------------------------------------- the words of the games
/** The sentences inside a line of content, which may be a text, a list or a small function. */
const parts = v => (typeof v === 'string' ? [v] : typeof v === 'function' ? [...v.toString().matchAll(/'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)].flatMap(m => (m[1] ?? m[2] ?? m[3]).split(/\$\{[^}]*\}/)).map(unescape) : v && typeof v === 'object' ? Object.values(v).flatMap(parts) : []);
const LONG = 24, tidy = s => flat(plain(s.replace(/<[^>]+>/g, '\u0000'))).split('\u0000').map(x => x.trim()).filter(x => x.length >= LONG), gated = {}, never = {}, first = {};
for (const g of json(hub('lib/generated/registry.json')).games) {
  const source = await import(pathToFileURL(hub('server/rules/generated', `${g.id}.source.js`))), { CONTENT } = source, gates = (await import(pathToFileURL(hub('games', g.id, 'gates.mjs')))).default, homes = sort(CONTENT, gates), open = [], shut = [];
  for (const [p, h] of homes) (h.includes('open') ? open : shut).push(...parts(read(CONTENT, p)).flatMap(tidy).map(s => [s, p, h]));
  const free = open.map(([s]) => s).join('\n');
  gated[g.id] = shut.filter(([s]) => !free.includes(s)); first[g.id] = (gates.first ?? []).flatMap(tidy); const own = hub('server/rules/generated', `${g.id}.never.json`); never[g.id] = [...gates.never, ...(existsSync(own) ? JSON.parse(readFileSync(own, 'utf8')) : [])];
  check(`${g.title}: no line that a crew has to earn`, gated[g.id].flatMap(([s, p]) => holds(s).map(f => `${p} stands in ${f}`)), `${gated[g.id].length} lines looked for`);
  check(`${g.title}: nothing from the list of answers`, never[g.id].flatMap(s => holds(flat(s)).map(f => `“${s}” stands in ${f}`)), `${never[g.id].length} looked for`);
  if (gates.numbers) {
    const plainly = s => s.replace(/[\s[\](){}]/g, '').replace(/(?<![\d.])0+(?=\.\d)/g, ''), own = books.filter(b => b.f.includes(g.id)).map(b => ({ f: b.f, raw: `,${plainly(b.raw)},` })), looked = Object.entries(gates.numbers(source));
    check(`${g.title}: no numbers that are answers`, looked.flatMap(([n, l]) => own.filter(b => b.raw.includes(`${plainly(JSON.stringify(l))},`)).map(b => `${n} stand in ${b.f}`)), `${looked.length} looked for in ${own.length} files`);
  }
}

// ---------------------------------------------------------------- secrets, names and strays
const secrets = [...['HUB_SECRET', 'HUB_HOST_CODE', 'HUB_LOCAL_CODE', 'DATABASE_URL', 'CRON_SECRET', 'SUPABASE_SECRET_KEY', 'SUPABASE_SERVICE_ROLE_KEY', 'HUB_PREVIEW_PASS'].map(k => [k, process.env[k]]), ...(existsSync(hub('.local/settings.json')) ? Object.entries(json(hub('.local/settings.json'))).map(([k, v]) => [`the local ${k}`, v]) : [])].filter(([, v]) => v && v.length > 5);
const shapes = [['the address of a database', /postgres(ql)?:\/\/[^\s"'`]*@/], ['a private key', /-----BEGIN [A-Z ]*PRIVATE KEY/], ['a secret key of Supabase', /sb_secret_[A-Za-z0-9_-]{8}|service_role/], ['a signed token', /eyJ[A-Za-z0-9_-]{16,}\.eyJ[A-Za-z0-9_-]{16,}\./], ['a key of a cloud', /AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{30}/]];
check('no secret', [...secrets.flatMap(([k, v]) => books.filter(b => b.raw.includes(v)).map(b => `${k} stands in ${b.f}`)), ...shapes.flatMap(([n, r]) => books.filter(b => r.test(b.raw)).map(b => `${n} in ${b.f}`))], `${secrets.length} values and ${shapes.length} shapes`);
check('nothing of the server in the pages', books.filter(b => /\.next|\/static\//.test(b.f) && !/\.(rsc|html)$/.test(b.f) && /\b(from|into|update) hub\.[a-z_]+|HUB_SECRET|HUB_HOST_CODE|CRON_SECRET|DATABASE_URL/.test(b.raw)).map(b => b.f));
const who = userInfo().username, binary = files.filter(f => !TEXT.test(f)).map(f => ({ f: rel(f), raw: readFileSync(f).toString('latin1') }));
check('no folder and no name of the laptop it was built on', [...books, ...binary].filter(b => /\/Users\/|\/home\/[a-z]|[A-Z]:\\Users\\/.test(b.raw) || (who.length > 4 && b.raw.toLowerCase().includes(who.toLowerCase()))).map(b => b.f));
check('no notes inside the pictures', binary.filter(b => /\.(jpg|png|webp)$/.test(b.f) && /Exif\0\0|<x:xmpmeta|http:\/\/ns\.adobe\.com\/xap|(tEXt|iTXt|zTXt)[A-Za-z]/.test(b.raw)).map(b => b.f));
const scene = walk(hub('public/scene')), said = [...books.filter(b => /public\/scene/.test(b.f)).map(b => b.raw), readFileSync(hub('lib/generated/scenes.json'), 'utf8')].join('\n');
check('every file of the games is used by something', scene.filter(f => !/\/index\.html$/.test(f) && !said.includes(path.basename(f))).map(rel), `${scene.length} files`);

const says = (test, ...words) => { const b = books.filter(b => test.test(b.f)); return b.length ? b.flatMap(b => words.filter(w => !b.raw.includes(w)).map(w => `${b.f} no longer says “${w}”`)) : [`there is no file like ${test}`]; };
check('whatever was borrowed names its makers', [...says(/-art3d\.[0-9a-f]+\.js$/, 'three.js', 'MIT'), ...says(/lost-city-art3d\.[0-9a-f]+\.js$/, 'Lee Perry-Smith (CC BY 3.0'), ...says(/licences\.[0-9a-f]+\.txt$/, 'three.js authors', 'Arseny Kapoulkine', 'Ashima Arts', 'SIL OPEN FONT LICENSE', 'Cardo', 'Commissioner', 'Literata', 'Tektur', 'Caveat', 'Neohellenic'), ...says(/app\/credits\.html$/, 'Lee Perry-Smith', 'Solar System Scope', 'creativecommons.org/licenses/by/4.0', 'creativecommons.org/licenses/by/3.0', 'licences.')]);

// ---------------------------------------------------------------- a running hub
if (url) {
  console.log(`\n${new URL(url).origin}`);
  const out = new Caller(url), some = '00000000-0000-4000-8000-000000000000', chunks = walk(path.join(DIST, 'static')).filter(f => f.endsWith('.js')).slice(0, 6).map(f => `/_next/static/${path.relative(path.join(DIST, 'static'), f)}.map`);
  const shut = ['/server/rules/generated/decoherence.source.js', '/server/rules/generated/cabinet-of-light-ii.source.js', '/server/rules/decoherence.ts', '/server/rules/cabinet-of-light-ii.ts', '/games/decoherence/gates.mjs', '/games/cabinet-of-light-ii/gates.mjs', '/games/lost-city/client.mjs', '/migrations/0001_init.up.sql', '/scripts/build-games.mjs', '/tests/lib/ways.mjs', '/lib/generated/registry.json', '/package.json', '/next.config.ts', '/.env', '/.env.local', '/.env.example', '/.git/config', '/.local/settings.json', '/.next/server/app-paths-manifest.json', '/scene/', '/scene/a/', '/scene/decoherence/../../server/rules/generated/decoherence.source.js', '/scene/%2e%2e/%2e%2e/package.json', '/_next/server/app/page.js', '/_next/image?url=%2F.local%2Fsettings.json&w=640&q=75', ...scene.filter(f => f.endsWith('.js')).slice(0, 4).map(f => `/scene/a/${path.basename(f)}.map`), ...chunks, ...names.map(n => `/${encodeURIComponent(n)}/developer/html/`), '/Decoherence/developer/html/decoherence-inspector.html', '/decoherence-inspector.html', '/lost-city.html'];
  const got = []; for (const p of shut) { const r = await out.ask(p); if (r.ok) got.push(`${p} answered ${r.status}`); } check('private paths lead nowhere', got, `${shut.length} tried`);

  const gets = ['/api/rooms', '/api/me/results', '/api/me/results?file=csv', '/api/display', `/api/host/${some}/overview`, `/api/host/${some}/reports`, `/api/host/${some}/reports?file=team-results`, `/api/host/${some}/teams/${some}`, `/api/attempts/${some}/media/label`, '/api/cron/purge'];
  const posts = [['/api/rooms', { label: 'x', mode: 'festival', capacity: 10, minutes: 75, approval: 'approval', paper: 'printed', ranking: false, display: { names: true, progress: true }, hints: { scheduled: 'off', cooldownSeconds: 120 }, retentionDays: 30 }], [`/api/rooms/${some}/control`, { do: 'end', revision: 1 }], [`/api/rooms/${some}/roster`, { do: 'rotate' }], [`/api/rooms/${some}/display`, { on: true }], ['/api/me/sync', { tab: some }], ['/api/me/play', { tab: some, generation: 1, what: { do: 'open', game: 'decoherence' } }], ['/api/me/hints', { tab: some, generation: 1, attemptId: some, actionId: some, quote: null }], ['/api/me/help', { up: true }], ['/api/me/ready', { ready: true }], ['/api/me/receipts', { ids: [some] }], ['/api/me/keep', {}], [`/api/attempts/${some}/actions`, { schemaVersion: 1, actionId: some, expectedRevision: 0, tab: some, controllerGeneration: 1, kind: 'begin' }], [`/api/host/${some}/hints/preview`, { seats: 'all' }], [`/api/host/${some}/hints/send`, { commandId: some, previewId: some }], [`/api/host/${some}/messages`, { commandId: some, seat: null, text: 'x' }], [`/api/host/${some}/requests`, { seat: some, do: 'resolve' }], ['/api/seat/claim', { code: 'AAAAAAAA' }], ['/api/display', { key: 'nothing' }], ['/api/host/signin', { code: 'nothing' }]];
  const loose = [], cached = [];
  for (const [p, b] of [...gets.map(p => [p]), ...posts]) { const r = await out.ask(p, b); if (r.ok || r.status >= 500) loose.push(`${p} answered ${r.status}`); if (!/no-store/.test(r.headers.get('cache-control') ?? '')) cached.push(p); }
  check('nothing private without a session', loose, `${gets.length + posts.length} doors tried`); check('no private answer may be kept by a cache', cached);
  const strange = []; for (const [n, headers] of [['another site', { origin: 'https://example.com' }], ['no origin', { origin: '' }], ['a plain form', { 'x-qsparks': '' }]]) { const r = await out.ask('/api/guest', { name: 'Inspection' }, { headers }); if (r.status !== 403) strange.push(`${n} got ${r.status}`); } check('requests from another site are refused', strange);
  const page = await out.ask('/'), want = { 'content-security-policy': /frame-ancestors 'self'/, 'x-content-type-options': /nosniff/, 'referrer-policy': /no-referrer/, 'x-frame-options': /SAMEORIGIN/ }; check('the pages carry their guards', Object.entries(want).filter(([k, r]) => !r.test(page.headers.get(k) ?? '')).map(([k]) => k));

  const told = []; for (const id of Object.keys(gated)) { const r = await out.ask(`/stories/${id}`), all = flat(unescape(plain(r.text))); if (r.status !== 200 && r.status !== 404) told.push(`${id} answered ${r.status}`); for (const s of [...gated[id].map(([s]) => s), ...never[id]]) if (r.ok && all.includes(flat(s))) told.push(`${id}: “${s.slice(0, 60)}”`); } check('no description gives a story away', told);

  // a guest who opens every story at its first page and asks for more than that
  const g = new Caller(url), tab = crypto.randomUUID(); await g.must('/api/guest', { name: 'Inspection' });
  const met = await g.must('/api/me/sync', { tab, cards: true }), here = met.cards.map(c => c.game); let hand = met.hand; const words = [], pics = [], claims = [], doors = [];
  for (const id of Object.keys(gated)) {
    // a story that is held back has no card, and nobody can talk the server into opening it
    if (!here.includes(id)) { const r = await g.ask('/api/me/play', { tab, generation: hand.generation, what: { do: 'open', game: id } }); if (r.code !== 'story_closed') doors.push(`${id} answered ${r.status} ${r.code ?? ''}`); continue; }
    const packs = (await import(pathToFileURL(hub('server/rules/generated', `${id}.packs.js`)))).default, r = await g.ask('/api/me/play', { tab, generation: hand.generation, what: { do: 'open', game: id } }), a = r.data.attempt, all = flat(unescape(r.text));
    const early = gated[id].filter(([s, , h]) => !first[id].includes(s) && !h.some(x => a.packs.includes(x.replace('pack:', '')))); words.push(...early.filter(([s]) => all.includes(s)).map(([, p]) => `${id}: ${p}`), ...never[id].filter(s => all.includes(flat(s))).map(s => `${id}: ${s}`));
    for (const n of packs.names) if (!a.packs.includes(n)) for (const m of packs.media(n)) { const x = await g.ask(`/api/attempts/${a.attemptId}/media/${m}`); if (x.status !== 404) pics.push(`${id}: ${m} answered ${x.status}`); }
    const say = (kind, input = {}, more = {}) => g.ask(`/api/attempts/${a.attemptId}/actions`, { schemaVersion: 1, actionId: crypto.randomUUID(), expectedRevision: a.revision, tab, controllerGeneration: hand.generation, kind, input, ...more });
    for (const [k, i] of [['complete'], ['finish'], ['win'], ['solved'], ['constructor'], ['toString'], ['go', { step: 'count' }], ['open', { pin: '000000' }], ['sign', { counts: [1, 1, 1, 1, 1], booking: 'alternating' }], ['pull', { dials: [0, 0, 0, 0] }]]) { const x = await say(k, i), d = x.data; if (x.status >= 500 || (x.ok && !['blocked', 'wrong'].includes(d.outcome))) claims.push(`${id}: ${k} was ${x.status} ${d?.outcome ?? ''}`); }
    for (const more of [{ correct: true }, { leftMs: 9e9 }, { stage: 'complete' }, { costMs: 0 }, { role: 'host' }]) { const x = await say('begin', {}, more); if (x.status !== 400) claims.push(`${id}: ${Object.keys(more)[0]} was taken, ${x.status}`); }
  }
  check('every story here is open or shut', doors, `${here.length} open${here.length < Object.keys(gated).length ? `, ${Object.keys(gated).filter(id => !here.includes(id)).join(' ')} closed` : ''}`);
  check('a guest is told nothing early', words); check('a guest gets no picture early', pics); check('no claim is believed', claims);
  const walls = []; for (const p of ['/api/rooms', `/api/host/${some}/overview`, '/api/display']) { const r = await g.ask(p); if (r.ok) walls.push(`${p} answered ${r.status}`); } check('a guest is no host and no projector', walls);
  await g.ask('/api/me/leave', {});
}
const bad = results.filter(r => r.bad.length);
console.log(`\n${results.length - bad.length} of ${results.length} checks passed${url ? '' : ', files only'}`);
process.exit(bad.length ? 1 : 0);
