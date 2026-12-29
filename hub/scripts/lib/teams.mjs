// Teams that do not exist, and a desk to watch them from. They knock, play and ask for help over plain HTTP, in the rhythm of a real
// page. Each team keeps its own ledger and its own stopwatch, so whatever the hub says afterwards can be checked against somebody else.
import { randomUUID } from 'node:crypto';
import { SLIP, WAYS } from '../../tests/lib/ways.mjs';
import { Caller } from './caller.mjs';

/** Names that stand nowhere in the four stories, so one that turns up in the wrong place is a leak and nothing else. */
export const NAMES = ['Basalt', 'Cinnabar', 'Feldspar', 'Gypsum', 'Jasper', 'Malachite', 'Olivine', 'Pumice', 'Rhyolite', 'Tourmaline', 'Umber', 'Zircon'].map(n => `Crew ${n}`);
export const GAMES = ['decoherence', 'cabinet-of-light', 'cabinet-of-light-ii', 'lost-city'];
/** Ten orders in which all four stories are played from the first minute on, and in which the two Cabinets follow each other both ways. */
export const ORDERS = [[0, 1, 2, 3], [1, 2, 3, 0], [2, 1, 0, 3], [3, 0, 1, 2], [2, 3, 1, 0], [1, 0, 3, 2], [0, 2, 3, 1], [2, 0, 1, 3], [3, 1, 2, 0], [1, 2, 0, 3]].map(o => o.map(n => GAMES[n]));
export const sleep = ms => new Promise(r => setTimeout(r, Math.max(0, ms)));
export const around = (ms, by) => ms * (1 - by + Math.random() * 2 * by);
export const clock = () => performance.now();
const FIRST = { 'cabinet-of-light': 'enter', 'cabinet-of-light-ii': 'enter', decoherence: 'begin', 'lost-city': 'begin' }, OVER = ['finished', 'timed_out', 'frozen'];
/** Seconds that a middling team thinks about one move when a whole evening of 75 minutes is played. */
const THINK = { 'cabinet-of-light': 42, 'cabinet-of-light-ii': 150, decoherence: 52, 'lost-city': 84 };
export const STOP = Symbol('stop');

export class Team {
  /** said(what, detail) hears everything that somebody outside may want to measure. */
  constructor(url, name, { seen, said = () => {}, size = 5, pace = 1, runsOn = false } = {}) {
    Object.assign(this, { url, name, size, said, seen, pace, runsOn, tab: randomUUID(), gen: 0, snap: null, room: null, seat: null, id: null, hands: null, known: new Set(), got: new Map(), told: new Set(), books: new Map(), todo: [], waits: new Set(), faults: [], drops: 0, lost: 0, twice: 0, beats: 0, quiet: false, silent: false, gone: false, game: null, last: null, cards: [] });
    this.c = new Caller(url, { name, seen });
  }
  fault(text) { this.faults.push(`${this.name}: ${text}`); }
  async ask(where, body, o) {
    try { const r = await this.c.ask(where, body, o); this.said('text', { team: this, where, text: r.text }); return r; }
    catch { this.drops++; return { ok: false, status: 0, code: 'offline', data: null, text: '', ms: 0 }; }
  }

  // ---------- coming in and staying in touch ----------
  async knock(code, seatCode = null) { return this.ask('/api/join', { code, name: this.name, size: this.size, seatCode }); }
  /** One heartbeat, with what a page would say in it. */
  async beat(more = {}) {
    const s = this.snap, c = this.c, now = [...this.got.keys()].filter(x => !this.told.has(x)).slice(0, 40);
    const r = await this.ask('/api/me/sync', { tab: this.tab, cards: !s, shown: now, have: s && { attemptId: s.attemptId, revision: s.revision, hintSeq: s.hintSeq, packs: [...this.known] }, ...(s && this.last && Math.random() < 0.4 ? { draft: this.last } : {}), after: 0, ...more });
    if (c !== this.c) return null;   // the team changed laptops while this was on its way, and it was the old one that asked
    if (!r.ok) { if (['seat_moved', 'seat_closed', 'signed_out'].includes(r.code)) this.gone = r.code; return null; }
    const b = r.data, at = clock(); this.beats++; this.heardAt = at; now.forEach(x => this.told.add(x));
    this.room = b.room; this.seat = b.seat; this.id = b.team.id; this.gen = b.hand.generation; this.mine = b.hand.mine; this.hands = b.help; this.clock = b.active?.clock ?? null; this.cards = b.cards ?? this.cards;
    if (b.attempt) this.keep(b.attempt); else if (!b.active && !this.quiet) this.snap = null;
    for (const x of [...b.clues.map(c => ({ ...c, kind: 'clue' })), ...b.notes]) if (!this.got.has(x.id)) {
      this.got.set(x.id, { ...x, at, game: this.game, stage: this.stage }); this.said(x.kind === 'clue' ? 'clue' : 'note', { team: this, x, at });
      if (x.kind === 'clue') this.book(this.game).clues++;
      setTimeout(() => { if (!this.gone) void this.ask('/api/me/receipts', { ids: [x.id] }); }, around(9000, 0.4)).unref?.();
    }
    for (const w of [...this.waits]) if (w.test(b, this)) { this.waits.delete(w); w.done(at); }
    return b;
  }
  /** When this team first saw something, or null if it never did. */
  until(test, ms = 60_000) { return new Promise(done => { const w = { test, done }; this.waits.add(w); setTimeout(() => { if (this.waits.delete(w)) done(null); }, ms).unref?.(); }); }
  async stay() {
    for (let bad = 0; !this.over;) {
      if (this.quiet || this.silent) { await sleep(300); continue; }
      const b = await this.beat(); if (this.gone) break; bad = b ? 0 : bad + 1;
      await sleep(bad ? around(Math.min(5000, 1000 * 2 ** bad), 0.3) : around(this.room && ['live', 'lobby', 'paused'].includes(this.room.status) ? 2000 : 4000, 0.1));
    }
  }
  keep(s) {
    if (!s || (this.snap?.attemptId === s.attemptId && s.revision < this.snap.revision)) return;   // an answer that was overtaken on the way
    if (this.snap?.attemptId !== s.attemptId) this.known.clear();
    this.snap = s; s.packs.forEach(p => this.known.add(p));
  }

  // ---------- one book for each story ----------
  book(game) { if (!this.books.has(game)) this.books.set(game, { game, attempt: null, costMs: 0, wrong: 0, asked: 0, clues: 0, moves: 0, solved: [], done: false, status: null, spans: [], from: null }); return this.books.get(game); }
  wake() { const k = this.book(this.game); if (k.attempt && k.begun && !k.done && k.from == null) k.from = clock(); }
  rest(at = clock()) { const k = this.game && this.book(this.game); if (k?.from != null) { k.spans.push([k.from, at]); k.from = null; } }

  // ---------- one move, which is sent until somebody answers and counts once ----------
  async send(where, body, { lose = false, twice = false } = {}) {
    this.quiet = true;
    try {
      // the answer gets lost on the way, so the same request goes out again
      if (lose) { this.lost++; await this.c.ask(where, body, { timeout: Math.ceil(Math.random() * 30), what: 'an answer that got lost' }).catch(() => {}); }
      for (let n = 0; ; n++) {
        const [r, other] = await Promise.all([this.ask(where, body), twice && !n ? this.ask(where, body, { what: 'the same request again' }) : null]);
        if (r.status === 0 || r.status >= 500) { this.said('drop', { team: this, r }); if (this.over || n > 40) return r; await sleep(around(Math.min(5000, 600 * 2 ** n), 0.3)); continue; }
        if (r.code === 'slow_down') { this.fault('was told to slow down'); await sleep(5000); continue; }
        if (other?.ok && r.ok) { this.twice++; if (!!r.data.repeated === !!other.data.repeated && !lose && r.data.outcome !== 'blocked') this.fault(`two equal requests were both ${r.data.repeated ? 'repeats' : 'counted'}`); if (r.data.costMs !== other.data.costMs || r.data.revision !== other.data.revision) this.fault('two equal requests got different answers'); }
        return r;
      }
    } finally { this.quiet = false; }
  }
  async act(kind, input = {}, draft, o) {
    const s = this.snap, k = this.book(this.game), r = await this.send(`/api/attempts/${s.attemptId}/actions`, { schemaVersion: 1, actionId: randomUUID(), expectedRevision: s.revision, tab: this.tab, controllerGeneration: this.gen, kind, input, ...(draft ? { draft } : {}), known: [...this.known] }, o);
    if (!r.ok) { if (r.data?.error?.attempt) this.keep(r.data.error.attempt); return { outcome: r.code ?? 'offline' }; }
    const a = r.data; this.keep(a.attempt); k.moves++; k.costMs += a.costMs; if (a.outcome === 'wrong') k.wrong++; if (draft) this.last = draft;
    if (OVER.includes(a.attempt.status)) { this.rest(); k.status = a.attempt.status; }
    return a;
  }
  async hint(o) {
    const s = this.snap; if (!s?.hint.quote) return { outcome: 'nothing' };
    const k = this.book(this.game), r = await this.send('/api/me/hints', { tab: this.tab, generation: this.gen, attemptId: s.attemptId, actionId: randomUUID(), quote: s.hint.quote, known: [...this.known] }, o);
    if (!r.ok) return { outcome: r.code ?? 'offline' };
    this.keep(r.data.attempt); if (r.data.outcome === 'done') { k.asked++; k.costMs += r.data.costMs; } else if (r.data.costMs) this.fault('paid for a hint that it did not get');
    return r.data;
  }
  async play(what) { const r = await this.send('/api/me/play', { tab: this.tab, generation: this.gen, what }); if (r.ok) { this.snap = null; this.keep(r.data.attempt); this.cards = r.data.cards; } return r; }
  async open(game) {
    const r = await this.play({ do: 'open', game }); if (!r.ok) return r;
    this.game = game; this.last = null; const k = this.book(game); if (k.attempt && k.attempt !== this.snap.attemptId) this.fault(`${game} came back as another run`); k.attempt = this.snap.attemptId;
    // whatever stood there before has to stand there still
    const card = this.cards.find(c => c.game === game); if (card.stagesDone < k.solved.length) this.fault(`${game} came back with ${card.stagesDone} solved stages of ${k.solved.length}`); this.wake(); return r;
  }
  /** In a competition the clock of a story runs on while its crew is away. */
  async save() { const r = await this.play({ do: 'save' }); if (r.ok) { if (!this.runsOn) this.rest(); this.game = null; } return r; }
  raise(up = true) { return this.ask('/api/me/help', { up }); }
  ready(ready = true) { return this.ask('/api/me/ready', { ready }); }

  // ---------- an evening ----------
  /** Something for this team to do between two moves, as soon as it can. */
  soon(fn) { const run = () => fn().catch(e => { if (e !== STOP) this.fault(e.message); return null; }); return this.walking ? new Promise(done => { this.todo.push(async () => done(await run())); }) : run(); }
  hurry() { this.rush = true; }
  async think(game, share = 1) {
    const until = clock() + around(THINK[game] * 1000 * this.pace * share, 0.55); this.rush = false;
    while (clock() < until && !this.rush && !this.todo.length) { if (this.over || this.gone) throw STOP; await sleep(Math.min(200, until - clock())); }
    while (this.todo.length) await this.todo.shift()();
    while (this.room?.status === 'paused' || this.silent) { await sleep(200); if (this.over || this.gone) throw STOP; }
    if (this.over || this.gone || (this.room && this.room.status !== 'live')) throw STOP;
  }
  /** Plays a story from where it stands, for as many stages as it is told. slip is a stage in which the crew gets something wrong first. */
  async walk(game, { stages = 99, slip = 0, share = 1, before } = {}) {
    const k = this.book(game), way = WAYS[game];
    const go = async (kind, input, draft) => {
      if (before && k.begun) await before(this);
      for (let n = 0; ; n++) {
        await this.think(game, n ? 0.05 : share);
        if (this.game !== game) { this.fault(`stood in ${this.game} and not in ${game}`); throw STOP; }
        const r = await this.act(kind, input, draft, { lose: Math.random() < 0.12, twice: Math.random() < 0.1 });
        if (['room_paused', 'stale', 'offline'].includes(r.outcome) && n < 40) continue;
        if (['room_ended', 'seat_closed', 'seat_moved', 'no_attempt'].includes(r.outcome) || (r.outcome === 'blocked' && OVER.includes(r.attempt.status))) { k.status = r.attempt?.status ?? k.status; throw STOP; }
        return r;
      }
    };
    if (!k.begun) { await go(FIRST[game]); k.begun = true; this.wake(); this.said('begun', { team: this, game }); }
    for (let done = 0; done < stages && k.solved.length < way.length; done++) {
      const [stage, play] = way[k.solved.length]; this.stage = stage;
      if (SLIP[game].stage === stage) for (k.slips ??= 0; k.slips < slip; k.slips++) await go(SLIP[game].kind, SLIP[game].input);
      await play(async (kind, input, draft) => { const r = await go(kind, input, draft); if (!['done', 'right'].includes(r.outcome)) { this.fault(`${game} ${stage} ${kind} was ${r.outcome} ${r.text ?? ''}`); throw STOP; } return r; }, () => this.snap.view.S, sleep);
      k.solved.push(stage); this.said('stage', { team: this, game, stage, solved: k.solved.length, at: clock() });
    }
    if (k.solved.length === way.length) { k.done = true; k.status = this.snap.status; if (this.snap.status !== 'finished') this.fault(`${game} was solved and is ${this.snap.status}`); }
  }
  /** All stories in the order that this team likes, until they are done or the evening is over. A story that is closed here has no card. */
  async evening(order, o = {}) {
    this.walking = true; order = order.filter(g => this.cards.some(c => c.game === g));
    try { for (const g of order) { let r = await this.open(g); while (r.code === 'room_paused' && !this.over && !this.gone) { await sleep(500); r = await this.open(g); } if (!r.ok) { if (r.code !== 'room_ended') this.fault(`${g} did not open: ${r.code}`); break; } await this.walk(g, o); await this.save(); } this.said('finished', { team: this }); }
    catch (e) { if (e !== STOP) this.fault(e.stack ?? String(e)); }
    this.walking = false; for (const f of this.todo.splice(0)) await f();
  }
  /** Saves, looks into another story for a stage, and comes back to where it was. */
  async detour(other) {
    const { game, stage } = this; await this.save(); if ((await this.open(other)).ok) { await this.walk(other, { stages: 1 }); await this.save(); }
    await this.open(game); this.stage = stage; return { game, other };
  }
  /** The seat moves to another laptop. The old one keeps its cookies and finds out that it is out. */
  async move(code) {
    const old = this.c, before = this.snap, left = this.clock?.leftMs, then = this.heardAt, from = clock(); this.quiet = true; this.c = new Caller(this.url, { name: this.name, seen: this.seen });
    const r = await this.ask('/api/seat/claim', { code }); if (!r.ok) { this.c = old; this.quiet = false; return { ok: false, code: r.code }; }
    this.tab = randomUUID(); this.snap = null; this.known.clear(); await this.beat(); this.quiet = false;
    const last = await old.ask('/api/me/sync', { tab: randomUUID() }), drift = before && this.snap ? Math.abs(left - (this.heardAt - then) - this.clock.leftMs) : 0;
    return { ok: true, same: this.snap?.attemptId === before?.attemptId && (this.snap?.revision ?? 0) >= (before?.revision ?? 0), drift, old: last.code, leads: this.mine, ms: clock() - from };
  }
  /** The same browser opens the page a second time. That tab may look on, and it may take over if somebody says so. */
  async second() {
    const tab = randomUUID(), look = async (t, more) => (await this.ask('/api/me/sync', { tab: t, ...more })).data, a = await look(tab), s = this.snap;
    const r = s && (await this.ask(`/api/attempts/${s.attemptId}/actions`, { schemaVersion: 1, actionId: randomUUID(), expectedRevision: s.revision, tab, controllerGeneration: a.hand.generation, kind: 'begin', input: {} }));
    const b = await look(tab, { takeOver: true }), c = await look(this.tab); await this.beat({ takeOver: true });
    return { looksOn: !a.hand.mine, refused: r?.code ?? null, takes: b.hand.mine, loses: !c.hand.mine, back: this.mine };
  }
}

/** The host's page without a page. */
export class Desk {
  constructor(caller, id, { said = () => {} } = {}) { Object.assign(this, { h: caller, id, said, waits: new Set(), now: null, faults: [], panel: null }); }
  async look() {
    const r = await this.h.ask(`/api/host/${this.id}/overview`).catch(() => null); if (!r?.ok) return null;
    this.now = r.data; const at = clock(); this.said('desk', { o: r.data, at });
    for (const w of [...this.waits]) if (w.test(r.data)) { this.waits.delete(w); w.done(at); }
    return r.data;
  }
  until(test, ms = 60_000) { return new Promise(done => { const w = { test, done }; this.waits.add(w); setTimeout(() => { if (this.waits.delete(w)) done(null); }, ms).unref?.(); }); }
  async stay() { while (!this.over) { await this.look(); await sleep(around(2000, 0.08)); } }
  /** The panel of one team, which asks a little less often. */
  async watch() { while (!this.over) { if (this.panel) await this.h.ask(`/api/host/${this.id}/teams/${this.panel}`).catch(() => null); await sleep(3000); } }
  async must(where, body) { return this.h.must(`/api/host/${this.id}/${where}`, body); }
  roster(what) { return this.h.ask(`/api/rooms/${this.id}/roster`, what); }
  /** An order carries the revision that the host was looking at. If the room has moved on, a person looks and presses again. */
  async control(what) { for (let n = 0; n < 4; n++) { const o = await this.look(), r = await this.h.ask(`/api/rooms/${this.id}/control`, { ...what, revision: o.room.revision }); if (r.ok) return r.data; if (r.code !== 'stale') throw new Error(`${what.do} was ${r.code}`); } throw new Error(`${what.do} never went through`); }
  team(name) { return this.now.teams.find(t => t.name === name); }
  preview(seats, focus) { return this.must('hints/preview', { seats, ...(focus ? { focus } : {}) }); }
  send(previewId, commandId = randomUUID()) { return this.must('hints/send', { commandId, previewId }); }
  say(text, seat = null, commandId = randomUUID()) { return this.must('messages', { commandId, seat, text }); }
}
/** A spreadsheet back into rows. */
export function table(text) {
  const rows = [[]], s = text.replace(/^\ufeff/, ''); let cell = '', quoted = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) { if (c !== '"') cell += c; else if (s[i + 1] === '"') { cell += c; i++; } else quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === ',' || c === '\n') { rows.at(-1).push(cell.replace(/\r$/, '')); cell = ''; if (c === '\n') rows.push([]); }
    else cell += c;
  }
  const [head, ...body] = rows.filter(r => r.length > 1); return body.map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
