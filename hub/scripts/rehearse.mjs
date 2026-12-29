// npm run rehearse                                       six minutes against the hub on this laptop
// npm run rehearse -- --minutes 75                       a whole evening in real time, until the clock of the room runs out
// npm run rehearse -- --own-end                          a short one that also ends by the clock of its room
// npm run rehearse -- --freeze                           also holds the program of a local hub still for twenty seconds, in the middle of everything
// npm run rehearse -- --url https://… --minutes 15       against a hub that runs elsewhere. HUB_HOST_CODE has its hosting code, or it asks you
//
// Ten teams, a host and a projector that do not exist play an evening on which a lot goes wrong. Everybody keeps a book, and at the
// end the books are laid beside the exports. What was found is written to .local/rehearsal. This is a test of the hub. It is no trial in a hall.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Caller, hostCaller } from './lib/caller.mjs';
import { around, clock, Desk, GAMES, NAMES, ORDERS, sleep, table, Team } from './lib/teams.mjs';

const HUB = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const url = new URL(arg('url', 'http://localhost:3100')).origin, minutes = Number(arg('minutes', '6')), whole = minutes >= 60 || process.argv.includes('--own-end'), mode = arg('mode', 'festival'), local = /\/\/(localhost|127\.0\.0\.1)/.test(url), freeze = local && process.argv.includes('--freeze');
const registry = JSON.parse(readFileSync(path.join(HUB, 'lib/generated/registry.json'), 'utf8')), titleOf = Object.fromEntries(registry.games.flatMap(g => g.stages.map(s => [`${g.id} ${s.id}`, s.title.replace(/^The (.)/, (_, c) => c.toUpperCase())])));
if (!(minutes >= 4 && minutes <= 240)) { console.error('Between 4 and 240 minutes, please.'); process.exit(1); }

// ---------- the notebook ----------
const T0 = clock(), requests = [], delays = {}, events = [], checks = [], stops = [], pauses = [], leaks = [], drops = [], stale = [];
const stamp = (t = clock()) => { const s = Math.max(0, Math.round((t - T0) / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const say = text => { events.push(`${stamp()} ${text}`); console.log(`${stamp()}  ${text}`); };
const seen = r => requests.push({ ...r, t: clock() });
const later = (what, from, at, limit = 3000) => { (delays[what] ??= []).push({ ms: at == null ? null : at - from, held: stops.some(([a, b]) => from < b + 3000 && (at ?? clock()) > a), limit }); };
const check = (name, ok, note = '') => { checks.push({ name, ok: !!ok, note: String(note) }); console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${note ? `, ${note}` : ''}`); };
const rank = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.ceil(p * s.length) - 1)] : NaN; };

// ---------- who is there ----------
const marks = new Map(), sent = new Map(), offsets = [];
const heard = {
  text({ team, where, text }) { for (const [m, owner] of marks) if (owner !== team && text.includes(m)) leaks.push(`${team.name} was told ${owner.name}'s ${m === owner.name ? 'name' : 'number'} by ${where.replace(/[0-9a-f-]{36}/g, ':id')}`); },
  drop() { drops.push(clock()); },
  clue({ team, x, at }) {
    const w = sent.get(team.name)?.find(s => !s.at && s.item.text && x.text.some(t => s.item.text.includes(t) || t.includes(s.item.text)));
    if (!w) return void leaks.push(`${team.name} was shown a clue that was not meant for it`);
    w.at = at; later('a clue is on the team’s screen', w.from, at);
    // a clue may only be shown while its task is still open. A task can outlast a stage, and in both Cabinets several benches stand open at once
    const q = team.snap?.hint.quote, solved = team.book(team.game).solved.map(s => titleOf[`${team.game} ${s}`]);
    if (team.game.startsWith('cabinet') ? solved.includes(w.item.stage) : q && q.scope !== w.item.scope) stale.push(`${team.name} was shown a clue for ${w.item.stage}, ${w.item.scope}, while it stood at ${q?.scope}`);
  },
  note({ team, x, at }) { const w = notes.find(n => n.text === x.text); if (w) { later(w.all ? 'an announcement is on the team’s screen' : 'a note is on the team’s screen', w.from, at); w.got.push(team.name); } },
  stage({ team, game, solved, at }) { void desk.until(o => (o.teams.find(t => t.name === team.name)?.games.find(g => g.game === game)?.done ?? 0) >= solved).then(t => later('a solved stage is on the host’s desk', at, t)); }
}, notes = [];
const said = (what, detail) => heard[what]?.(detail);
const teams = NAMES.slice(0, 10).map((n, i) => new Team(url, n, { seen, said, size: 4 + (i % 3), runsOn: mode === 'competition' }));

// ---------- the evening ----------
const h = await hostCaller(url, { seen });
const R = await h.must('/api/rooms', { label: 'Rehearsal', mode, capacity: 10, minutes: whole ? minutes : 75, approval: 'approval', paper: 'printed', ranking: mode === 'competition', display: { names: true, progress: true }, hints: { scheduled: 'suggest', cooldownSeconds: 120 }, retentionDays: 1 });
const desk = new Desk(h, R.id), wall = new Caller(url, { name: 'projector', seen });
say(`A ${mode} room for ten teams at ${url}, ${whole ? `for ${minutes} minutes` : `which its host ends after ${minutes} minutes`}`);
const program = () => { try { const pid = execFileSync('lsof', ['-nP', `-iTCP:${new URL(url).port}`, '-sTCP:LISTEN', '-t'], { encoding: 'utf8' }).trim().split('\n')[0], [time, rss] = execFileSync('ps', ['-o', 'time=,rss=', '-p', pid], { encoding: 'utf8' }).trim().split(/\s+/); return { pid: +pid, cpu: time.split(':').reduce((n, x) => n * 60 + Number(x), 0), mb: Math.round(rss / 1024) }; } catch { return null; } };
const before = local ? program() : null;

let wallNow = null, wallBad = [], over = false; const wallWaits = new Set(), KEYS = ['label', 'mode', 'status', 'leftMs', 'serverTime', 'code', 'joined', 'capacity', 'announcement', 'games', 'teams', 'standings'];
const wallUntil = (test, ms = 20_000) => new Promise(done => { const w = { test, done }; wallWaits.add(w); setTimeout(() => { if (wallWaits.delete(w)) done(null); }, ms).unref(); });
await wall.must('/api/display', { key: (await h.must(`/api/rooms/${R.id}/display`, { on: true })).key });
const projector = (async () => { while (!over) { const r = await wall.ask('/api/display').catch(() => null); if (r?.ok) { wallNow = r.data; const extra = Object.keys(r.data).filter(k => !KEYS.includes(k)); if (extra.length) wallBad.push(...extra); for (const [m, t] of marks) if (m !== t.name && r.text.includes(m)) wallBad.push(`a number of ${t.name}`); for (const w of [...wallWaits]) if (w.test(r.data)) { wallWaits.delete(w); w.done(clock()); } } await sleep(around(2500, 0.05)); } })();
const loops = [desk.stay(), desk.watch(), projector];

{ // eleven teams knock at the same moment, and there are ten seats
  const extra = new Team(url, NAMES[10], { seen, said }), from = clock(), all = [...teams, extra], r = await Promise.all(all.map(t => t.knock(R.code)));
  check('eleven teams may knock at once', r.every(x => x.ok), r.filter(x => !x.ok).map(x => x.code).join(' '));
  later('a knock is on the host’s desk', from, await desk.until(o => o.teams.filter(t => t.status === 'pending').length === 11));
  for (const t of all) await t.beat();
  loops.push(...teams.map(t => t.stay()));
  const wait = teams.map(t => [t, t.until(b => b.seat?.status === 'admitted')]);
  for (const [t, w] of wait) { const at = clock(); await desk.roster({ do: 'admit', seat: desk.team(t.name).seat }); void w.then(x => later('a team knows that it is in', at, x)); await sleep(250); }
  const last = await desk.roster({ do: 'admit', seat: desk.team(extra.name).seat }); check('the eleventh team finds no seat', last.code === 'room_full', last.code);
  await desk.roster({ do: 'deny', seat: desk.team(extra.name).seat });
  const twelfth = new Team(url, NAMES[11], { seen, said }), same = new Team(url, NAMES[0], { seen, said });
  check('a full room turns a twelfth team away', (await twelfth.knock(R.code)).code === 'room_full'); check('a name is given once', ['name_taken', 'room_full'].includes((await same.knock(R.code)).code));
  await Promise.all(wait.map(([, w]) => w)); await desk.look();
  for (const t of teams) { t.seatId = desk.team(t.name).seat; marks.set(t.name, t); marks.set(t.seatId, t); marks.set(t.id, t); sent.set(t.name, []); }
  await Promise.all(teams.map(async t => { await sleep(Math.random() * 1500); await t.ready(); }));
  check('all ten say that they are ready', await desk.until(o => o.teams.filter(t => t.ready).length === 10));
}
const shut = GAMES.filter(g => !teams[0].cards.some(c => c.game === g)); for (const g of shut) say(`${registry.games.find(x => x.id === g).title} is closed on this hub, so nobody plays it`);
check('every team finds the same stories', teams.every(t => GAMES.every(g => shut.includes(g) !== t.cards.some(c => c.game === g))));
const start = await (async () => { const w = teams.map(t => t.until(b => b.room?.status === 'live')), v = wallUntil(d => d.status === 'live'), from = clock(); await desk.control({ do: 'start' }); for (const x of w) void x.then(at => later('the start is on the team’s screen', from, at)); void v.then(at => later('the start is on the projector', from, at)); await Promise.all(w); return from; })();
say('The host starts the room');
const length = minutes * 60_000, upTo = async f => sleep(start + f * length - clock()), base = Math.min(1, minutes / 75), PACE = [0.62, 0.7, 0.8, 0.85, 0.95, 1, 1.1, 1.2, 1.35, 1.5];
const evenings = teams.map((t, i) => { t.pace = PACE[i] * base; return sleep(Math.random() * 4000).then(() => t.evening(ORDERS[i], { slip: 1 + (i % 2) })); });
const soon = (t, fn, ms = whole ? 240_000 : 45_000) => Promise.race([t.soon(fn), sleep(ms).then(() => undefined)]);
const busy = (test = () => true, not = []) => teams.find(t => t.walking && t.game && t.snap?.status === 'running' && !t.silent && !not.includes(t) && test(t));
const event = async (f, name, fn) => { await upTo(f); try { await fn(); } catch (e) { check(name, false, e.message); } };

/** What the host does with the hint button: look, read it, send it. Some teams go on while the host is reading. */
async function hints(seats, movers = []) {
  const p = await desk.preview(seats);
  movers.forEach(t => t.hurry()); await sleep(movers.length ? 3500 : 1500);
  const from = clock(), fresh = p.items.filter(i => i.ok).map(item => { const w = { item, from, at: null }; sent.get(item.name).push(w); return w; }), command = crypto.randomUUID();
  // the button is pressed twice, as buttons are
  const [r, again] = await Promise.all([desk.send(p.id, command), desk.send(p.id, command)]);
  for (const x of r.results) if (again.results.find(y => y.seat === x.seat).outcome !== x.outcome) check('one click counts once', false, `${x.name} ${x.outcome}`);
  for (const w of fresh) { w.outcome = r.results.find(x => x.seat === w.item.seat).outcome; if (w.outcome !== 'Sent') sent.set(w.item.name, sent.get(w.item.name).filter(x => x !== w)); }
  const count = r.results.reduce((m, x) => ({ ...m, [x.outcome]: (m[x.outcome] ?? 0) + 1 }), {});
  say(`Hints for ${seats === 'all' ? 'everybody' : seats === 'help' ? 'the raised hands' : 'one team'}. ${Object.entries(count).map(([k, n]) => `${k} ${n}`).join(', ')}`);
}
async function hands(who) {
  who = who.filter(Boolean); if (!who.length) return;
  for (const t of who) { const from = clock(); await t.raise(); void desk.until(o => o.teams.find(x => x.name === t.name)?.help).then(at => later('a raised hand is on the host’s desk', from, at)); }
  say(`${who.map(t => t.name).join(' and ')} raise a hand`); await sleep(3000);
  for (const t of who) { const from = clock(), w = t.until(b => b.help?.status === 'acknowledged'); await desk.must('requests', { seat: t.seatId, do: 'acknowledge' }); void w.then(at => later('“on the way” is on the team’s screen', from, at)); }
  await sleep(2000); await hints('help'); await sleep(2500);
  for (const t of who) await desk.must('requests', { seat: t.seatId, do: 'resolve' });
}

await event(0.07, 'a silent team', async () => {
  const t = busy(); t.silent = true; await sleep(1200); const from = t.heardAt; say(`${t.name} goes silent for twenty seconds`);
  void desk.until(o => o.teams.find(x => x.name === t.name)?.online === false, 30_000).then(at => check('a silent team is shown as offline after fifteen seconds', at && at - from >= 15_000 && at - from < 18_500, at ? `${((at - from) / 1000).toFixed(1)} s after its last word` : 'never'));
  await sleep(17_500); const p = await desk.preview([t.seatId]); check('no hint is offered to a team that is away', p.items[0]?.ok === false && p.items[0].why === 'Offline', p.items[0]?.why);
  await sleep(2000); const back = clock(); t.silent = false; later('a team that is back is on the host’s desk', back, await desk.until(o => o.teams.find(x => x.name === t.name)?.online));
});
await event(0.14, 'another laptop', async () => {
  const t = busy(), { data } = await desk.roster({ do: 'transfer', seat: t.seatId }); say(`${t.name} moves to another laptop`); desk.panel = t.seatId;
  const m = await soon(t, () => t.move(data.code)); if (!m) return check('another laptop', false, 'the team never got to it');
  check('another laptop goes on in the same run', m.ok && m.same && m.leads, m.code ?? ''); check('the clock does not jump when a laptop changes', m.drift < 1500, `${Math.round(m.drift)} ms`); check('the old laptop is out', m.old === 'seat_moved', m.old);
  check('a moving code works once', (await new Caller(url, { seen }).ask('/api/seat/claim', { code: data.code })).code === 'transfer_bad');
});
await event(0.2, 'a second tab', async () => { const t = busy(); say(`${t.name} opens a second tab`); const s = await soon(t, () => t.second()); check('a second tab may only look on until it takes over', s && s.looksOn && s.refused === 'read_only' && s.takes && s.loses && s.back, JSON.stringify(s)); });
await event(0.26, 'raised hands', async () => { const a = busy(); await hands([a, busy(() => true, [a])]); });
await event(0.34, 'hints for everybody', async () => { await hints('all', teams.filter(t => t.walking).slice(0, 3)); });
await event(0.4, 'a race for one hint', async () => {
  const t = busy(t => t.game !== 'decoherence' && t.snap.hint.quote?.costMs > 0 && t.snap.hint.quote.read < (t.snap.hint.ladder?.size ?? 0)); if (!t) return say('Nobody could race for a hint');
  await soon(t, async () => {
    const q = t.snap.hint.quote, p = await desk.preview([t.seatId], { [t.seatId]: q.scope }); if (!p.items[0]?.ok) return say(`No race, because of ${p.items[0]?.why}`);
    const w = { item: p.items[0], from: clock(), at: null }; sent.get(t.name).push(w);
    const [host, own] = await Promise.all([desk.send(p.id), t.hint()]), mine = host.results[0].outcome === 'Sent'; if (!mine) sent.set(t.name, sent.get(t.name).filter(x => x !== w));
    await sleep(2600); const now = t.snap.hint.quote, steps = now?.scope === q.scope ? now.read - q.read : null;
    say(`${t.name} asks for a hint in the same moment as its host sends one. The host reads “${host.results[0].outcome}”, the team ${own.outcome === 'done' ? `pays ${own.costMs / 1000} s` : 'pays nothing'}`);
    check('two hints at once are never one hint for two prices', steps == null || steps === (mine ? 1 : 0) + (own.outcome === 'done' ? 1 : 0) || (own.outcome === 'done' && steps === (mine ? 1 : 0)), `${steps} read, host ${mine}, team ${own.outcome}`);
  });
});
await event(0.47, 'a pause', async () => {
  const wait = teams.map(t => t.until(b => b.room?.status === 'paused')), from = clock(); await desk.control({ do: 'pause', reason: 'Rehearsal' }); const a = clock(); say('The host stops the clock');
  for (const w of wait) void w.then(at => later('a pause is on the team’s screen', from, at)); await Promise.all(wait);
  const t = busy(), r = t && (await t.ask(`/api/attempts/${t.snap.attemptId}/actions`, { schemaVersion: 1, actionId: crypto.randomUUID(), expectedRevision: t.snap.revision, tab: t.tab, controllerGeneration: t.gen, kind: 'begin', input: {} })); check('nobody can move while the clock stands', !r || r.code === 'room_paused', r?.code);
  await Promise.all(teams.map(t => t.until(() => true))); const was = teams.map(t => [t.clock?.leftMs, t.room.leftMs]); await sleep(whole ? 60_000 : 12_000); await Promise.all(teams.map(t => t.until(() => true)));
  check('every clock stands still in a pause', teams.every((t, i) => t.clock?.leftMs === was[i][0] && t.room.leftMs === was[i][1]));
  const back = teams.map(t => t.until(b => b.room?.status === 'live')), on = clock(); await desk.control({ do: 'resume' }); pauses.push([a, clock()]); say('The clock runs again'); for (const w of back) void w.then(at => later('the end of a pause is on the team’s screen', on, at));
});
await event(0.55, 'saving and switching', async () => {
  const two = [busy()]; two.push(busy(() => true, two));
  await Promise.all(two.filter(Boolean).map(async t => { const other = GAMES.find(g => g !== t.game && !t.book(g).done && t.cards.some(c => c.game === g)); if (!other) return; const was = t.snap.revision, d = await soon(t, () => t.detour(other)); if (!d) return check('a story waits while a team looks into another', false, `${t.name} never came back`); say(`${t.name} left ${d.game} for ${d.other} and came back`); check('a story waits while a team looks into another', t.snap?.revision >= was, t.name); }));
});
if (freeze) await event(0.64, 'the hub stands still', async () => {
  const { pid } = program(), from = clock(); process.kill(pid, 'SIGSTOP'); say('The hub stands still for twenty seconds'); teams.forEach(t => t.hurry());
  try { await sleep(20_000); } finally { process.kill(pid, 'SIGCONT'); } stops.push([from, clock()]); say('The hub answers again'); await sleep(6000); check('everybody is back after the hub stood still', (await desk.look())?.teams.filter(t => t.online).length === 10);
});
await event(0.72, 'words from the host', async () => {
  const t = teams[4], one = { text: `${t.name}, your notes are on the front desk.`, from: clock(), got: [] }; notes.push(one); await desk.say(one.text, t.seatId);
  const all = { all: true, text: 'A quarter of the evening is left.', from: clock(), got: [] }, v = wallUntil(d => d.announcement === all.text); notes.push(all); const id = crypto.randomUUID(); await Promise.all([desk.say(all.text, null, id), desk.say(all.text, null, id)]); void v.then(at => later('an announcement is on the projector', all.from, at)); say('A note for one team, and a word for everybody');
  await sleep(6000); check('a note reaches one team', one.got.join() === t.name, one.got.join(' ')); check('an announcement reaches everybody once', all.got.length === 10 && new Set(all.got).size === 10, all.got.length);
});
await event(0.78, 'more time', async () => { const was = teams.map(t => t.room.windowMs), w = teams.map((t, i) => t.until(b => b.room.windowMs === was[i] + 120_000)), from = clock(); await desk.control({ do: 'extend', minutes: 2, reason: 'Rehearsal' }); say('The host gives two more minutes'); const at = await Promise.all(w); at.forEach(x => later('more time is on the team’s screen', from, x)); });
await event(0.83, 'hints for everybody again', async () => { await hints('all', teams.filter(t => t.walking).slice(-3)); });
await event(0.89, 'raised hands again', async () => { const a = busy(); await hands([a]); });

// ---------- the end, with moves on their way ----------
let ending; const wait = () => { ending = teams.map(t => t.until(b => b.room?.status === 'ended', 60_000)); };
if (whole) { let o = await desk.look(); while (!o || o.room.leftMs > 4000) { await sleep(1500); o = await desk.look(); } wait(); await sleep(o.room.leftMs - 250); teams.forEach(t => t.hurry()); say('The time runs out'); }
else { await upTo(1); wait(); teams.forEach(t => t.hurry()); await sleep(Math.random() * 300); }
const last = clock(), ended = whole ? { frozen: null } : await desk.control({ do: 'end' }); if (!whole) say(`The host ends the room, and ${ended.frozen} runs stop where they are`);
(await Promise.all(ending)).forEach(at => later('the end is on the team’s screen', last, at));
await Promise.race([Promise.all(evenings), sleep(15_000)]); await sleep(4000); await desk.look(); teams.forEach(t => { t.over = true; }); desk.over = true;
const results = table((await h.ask(`/api/host/${R.id}/reports?file=team-results`)).text), firstExport = JSON.stringify(results), visits = table((await h.ask(`/api/host/${R.id}/reports?file=stage-visits`)).text);
for (const w of Object.values(delays).flat()) if (w.ms === undefined) w.ms = null;

// ---------- the books beside the exports ----------
const wrong = [], beside = (name, a, b, by = 0) => { if (Math.abs(Number(a) - Number(b)) > by) wrong.push(`${name}: the team counted ${b}, the export says ${a}`); }, drift = [];
const offset = Date.parse(desk.now.serverTime) - (performance.timeOrigin + clock()), at = iso => Date.parse(iso) - offset - performance.timeOrigin;
for (const t of teams) for (const g of GAMES) {
  const row = results.find(r => r.team === t.name && r.game === g), k = t.books.get(g), name = `${t.name} in ${g}`;
  if (!row) { if (shut.includes(g) ? k?.begun : true) wrong.push(`${name}: there is no row`); continue; }
  if (!k?.begun) { if (row.outcome !== 'unplayed') wrong.push(`${name}: never played, and the export says ${row.outcome}`); continue; }
  if (row.attempt_id !== k.attempt) wrong.push(`${name}: another run was exported`);
  // no solved stage may be missing. One more is right where a crew was stopped between the deciding move and the last one
  if (+row.stages_solved < k.solved.length || +row.stages_solved > k.solved.length + (k.done ? 0 : 1)) wrong.push(`${name}: the team solved ${k.solved.length} stages, the export says ${row.stages_solved}`);
  beside(`${name}, wrong answers`, row.wrong_answers, k.wrong); beside(`${name}, hints asked`, row.hints_asked, k.asked); beside(`${name}, charged seconds`, row.charged_seconds, k.costMs / 1000, 0.6);
  beside(`${name}, hints from the host`, row.hints_host, sent.get(t.name).filter(s => s.item.id === g).length);
  const end = row.ended_at ? at(row.ended_at) : clock(), spans = [...k.spans, ...(k.from != null ? [[k.from, end]] : [])].map(([a, b]) => [a, Math.min(b, end)]);
  const held = spans.reduce((n, [a, b]) => n + pauses.reduce((m, [x, y]) => m + Math.max(0, Math.min(b, y) - Math.max(a, x)), 0), 0), own = (spans.reduce((n, [a, b]) => n + Math.max(0, b - a), 0) - held) / 1000;
  if (row.mission_seconds_used) { const d = row.mission_seconds_used - row.charged_seconds - own; drift.push(d); if (Math.abs(d) > 3) wrong.push(`${name}: the team's own stopwatch says ${own.toFixed(1)} s, the export ${row.mission_seconds_used - row.charged_seconds} s`); }
  const v = visits.filter(x => x.attempt_id === row.attempt_id), sum = c => v.reduce((n, x) => n + Number(x[c]), 0);
  for (const [a, b] of [['wrong_answers', 'wrong_answers'], ['hints_asked', 'hints_asked'], ['hints_host', 'hints_host']]) if (sum(a) !== Number(row[b])) wrong.push(`${name}: the visits say ${sum(a)} ${a}, the results ${row[b]}`);
  const want = k.done ? ['on_time', 'overtime'] : k.status === 'timed_out' ? ['timed_out'] : ['partial', 'timed_out']; if (!want.includes(row.outcome)) wrong.push(`${name}: ended as ${row.outcome}, expected ${want.join(' or ')}`);
}
// every team opens its own statistics, and one plays again for fun. That may not touch what has been written down
for (const t of teams) { const r = await t.ask('/api/me/results'); if (r.data.runs.length !== [...t.books.values()].filter(k => k.begun).length) wrong.push(`${t.name} finds ${r.data.runs.length} runs in its statistics`); }
{ const t = teams.find(t => t.books.get(GAMES[0])?.begun), r = await t.play({ do: 'replay', game: GAMES[0] }); check('the event can be played again for fun', r.ok && t.snap.kind === 'practice', r.code); t.game = GAMES[0]; const b = await t.act('begin'); check('and the official results stay as they were', b.outcome === 'done' && JSON.stringify(table((await h.ask(`/api/host/${R.id}/reports?file=team-results`)).text)) === firstExport); }
await h.must(`/api/rooms/${R.id}/display`, { on: false }); over = true; await projector; check('the projector goes dark when its link is taken away', (await wall.ask('/api/display')).status === 401);
const [o] = [await desk.look()]; await h.ask(`/api/rooms/${R.id}/control`, { do: 'archive', revision: o.room.revision });
const after = local ? program() : null;

// ---------- what came out ----------
const calm = Object.values(delays).flat().filter(d => !d.held), bad = calm.filter(d => d.ms == null), all = calm.filter(d => d.ms != null).map(d => d.ms), inStop = r => stops.some(([a, b]) => r.t > a && r.t - r.ms < b + 3000), usual = requests.filter(r => !inStop(r) && r.what !== 'an answer that got lost');
const deliveries = [...sent.values()].flat(), missed = deliveries.filter(s => !s.at), listed = o.teams.reduce((n, t) => n + t.missed, 0), counted = teams.reduce((n, t) => n + t.lost, 0), doubled = teams.reduce((n, t) => n + t.twice, 0), moves = teams.reduce((n, t) => n + [...t.books.values()].reduce((m, k) => m + k.moves, 0), 0), faults = [...teams.flatMap(t => t.faults), ...desk.faults];
check('95 of 100 updates and hints arrive within three seconds', rank(all, 0.95) <= 3000 && !bad.length, `${all.length} timed, half within ${(rank(all, 0.5) / 1000).toFixed(1)} s, 95 of 100 within ${(rank(all, 0.95) / 1000).toFixed(1)} s, the slowest ${(Math.max(...all) / 1000).toFixed(1)} s${bad.length ? `, ${bad.length} never` : ''}`);
check('no team is told anything about another', !leaks.length, leaks.slice(0, 4).join('. ')); check('the projector shows nothing private', !wallBad.length, [...new Set(wallBad)].join(' '));
check('no clue is shown after its task is solved', !stale.length, stale.slice(0, 4).join('. ')); check('every clue that was sent was shown, or was marked as too late', missed.length === listed, `${deliveries.length} sent, ${missed.length} too late, ${listed} marked`);
check('nothing is charged twice', !wrong.some(w => /charged|asked/.test(w)) && !faults.some(f => /equal|paid/.test(f)), `${moves} moves, ${counted} answers lost on the way, ${doubled} sent twice`);
check('the books of the teams agree with the exports', !wrong.length, wrong.slice(0, 8).join('. ') || `${results.filter(r => r.outcome !== 'unplayed').length} runs, stopwatches apart by ${Math.max(...drift.map(Math.abs)).toFixed(1)} s at most`);
check('no team ran into anything unexpected', !faults.length, faults.slice(0, 8).join('. ')); check('the server never failed', !requests.some(r => r.status >= 500), requests.filter(r => r.status >= 500).length);

const kinds = [...new Set(usual.map(r => r.what))].map(what => { const a = usual.filter(r => r.what === what), ms = a.map(r => r.ms); return { what, count: a.length, p50: rank(ms, 0.5), p95: rank(ms, 0.95), max: Math.max(...ms), kb: a.reduce((n, r) => n + r.bytes, 0) / 1024 }; }).sort((a, b) => b.count - a.count);
const n = x => Math.round(x).toLocaleString('en-GB'), sec = x => (x / 1000).toFixed(1), outcomes = results.reduce((m, r) => ({ ...m, [r.outcome]: (m[r.outcome] ?? 0) + 1 }), {});
const md = `# Rehearsal of ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC

Ten simulated teams, one host and one projector against ${local ? 'a hub on one laptop' : url}. ${mode[0].toUpperCase()}${mode.slice(1)}, ${minutes} minutes${freeze ? ', with the hub held still for twenty seconds' : ''}. ${checks.filter(c => c.ok).length} of ${checks.length} checks passed.

| Check | Result |
| --- | --- |
${checks.map(c => `| ${c.name} | ${c.ok ? 'passed' : '**failed**'}${c.note ? `, ${c.note}` : ''} |`).join('\n')}

## How long it takes until somebody sees it

| What | Times | Half within | 95 of 100 within | Slowest |
| --- | --- | --- | --- | --- |
${Object.entries(delays).map(([k, v]) => { const a = v.filter(d => !d.held && d.ms != null).map(d => d.ms); return a.length ? `| ${k} | ${a.length} | ${sec(rank(a, 0.5))} s | ${sec(rank(a, 0.95))} s | ${sec(Math.max(...a))} s |` : null; }).filter(Boolean).join('\n')}

## What the hub was asked

${n(requests.length)} requests, ${(requests.reduce((s, r) => s + r.bytes, 0) / 1e6).toFixed(1)} MB of answers, ${drops.length} requests without an answer${before && after ? `, ${(after.cpu - before.cpu).toFixed(0)} s of processor time, ${after.mb} MB of memory at the end` : ''}.

| Request | Times | Half within | 95 of 100 within | Slowest | Sent back |
| --- | --- | --- | --- | --- | --- |
${kinds.map(k => `| ${k.what} | ${n(k.count)} | ${n(k.p50)} ms | ${n(k.p95)} ms | ${n(k.max)} ms | ${n(k.kb)} KB |`).join('\n')}

## How the stories ended

${Object.entries(outcomes).map(([k, v]) => `${k} ${v}`).join(', ')}

## The evening

${events.map(e => `- ${e}`).join('\n')}
`;
const folder = path.join(HUB, '.local/rehearsal'), name = `${new Date().toISOString().slice(0, 16).replace(/[-:]/g, '')}-${mode}-${minutes}`; mkdirSync(folder, { recursive: true });
writeFileSync(path.join(folder, `${name}.md`), md); writeFileSync(path.join(folder, `${name}.json`), JSON.stringify({ url, mode, minutes, freeze, checks, delays, kinds, outcomes, events, wrong, faults, leaks, stale, requests: requests.length, bytes: requests.reduce((s, r) => s + r.bytes, 0), drops: drops.length, lost: counted, doubled, moves, drift, before, after, results }, null, 1));
console.log(`\n${checks.filter(c => c.ok).length} of ${checks.length} checks passed. ${path.join(folder, `${name}.md`)}`);
process.exit(checks.every(c => c.ok) ? 0 : 1);
