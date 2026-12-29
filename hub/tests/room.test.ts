import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { closeDb, db } from '../server/db';
import { displayOf, openSession, teamOf, type HostWho } from '../server/auth';
import { acknowledge, askHint, help, play } from '../server/play';
import { claim, control, displayLink, join, openDisplay, roster } from '../server/rooms';
import { detail, message, overview, preview, request, send } from '../server/host';
import { display, mine, report, stageVisits, teamResults } from '../server/reports';
import { CONTENT as CLC } from '../server/rules/generated/cabinet-of-light.source.js';
import { CONTENT as LCC } from '../server/rules/generated/lost-city.source.js';
import { away, code, Crew, crew, DC, guest, host, order, pass, room, ROOM, solve, solveCabinet, solveCity } from './lib/stage';

let h: HostWho;
beforeAll(async () => { h = await host(); });
afterAll(closeDb);
const MIN = 60_000, secs = (ms: number) => Math.round(ms / 1000);
const knock = (r: { code: string }, name: string) => join({ code: r.code, name, size: 6, seatCode: null });
const opened = async (o: any = {}, ...names: string[]) => { const r = await room(h, o), teams: Crew[] = []; for (const n of names) teams.push(await crew(h, r, n)); await order(h, r.id, { do: 'start' }); for (const t of teams) await t.beat(); return { r, teams }; };
const ask = async (c: Crew, id = randomUUID(), quote = c.snap.hint.quote) => { const x = await askHint(c.who, c.hand, c.id, { actionId: id, quote }); c.keep(x.attempt); return x; };
/** What a list says about one story, wherever it stands in the list. */
const of = <T extends { game: string }>(list: T[] | undefined, game: string) => list!.find(x => x.game === game)!;
const now = async (id: string, name: string) => (await overview(h, id)).teams.find(t => t.name === name)!;

describe('coming in', () => {
  it('lets each team choose any of the stories first', async () => {
    const { teams: [a, b] } = await opened({}, 'Maple', 'Cedar'); await a.play({ do: 'open', game: 'decoherence' }); await b.play({ do: 'open', game: 'cabinet-of-light' }); expect([a.snap.game, b.snap.game]).toEqual(['decoherence', 'cabinet-of-light']); expect(a.snap.kind).toBe('official');
  });
  it('suggests a story in one line, which holds nobody and changes no run', async () => {
    const II = 'cabinet-of-light-ii', { r, teams: [a, b] } = await opened({ suggest: 'cabinet-of-light' }, 'Heath', 'Linden'), { teams: [plain] } = await opened({}, 'Alder'), told = async (c: Crew) => (await c.beat()).room!.suggested, doors = async (c: Crew) => (await c.beat({ cards: true })).cards!.map(x => [x.game, x.status, x.can]);
    expect([await told(a), await told(b), await told(plain)]).toEqual(['cabinet-of-light', 'cabinet-of-light', null]); expect(await doors(a)).toEqual(await doors(plain)); expect((await overview(h, r.id)).room.suggested).toBe('cabinet-of-light');
    await a.play({ do: 'open', game: 'lost-city' }); await a.act('begin'); await a.play({ do: 'save' }); const runs = () => db()`select * from hub.attempts where room_id = ${r.id}`, was = await runs();
    const say = (game: string | null) => order(h, r.id, { do: 'suggest', game }); await say(II); expect([await told(a), await told(b)]).toEqual([II, II]); expect(await runs()).toEqual(was); await b.play({ do: 'open', game: 'decoherence' }); await b.act('begin'); expect(b.snap.status).toBe('running'); await say(null); expect(await told(b)).toBe(null);
    const { room: { revision } } = await overview(h, r.id), other = await host('Another desk'); expect(await code(control(other, r.id, { do: 'suggest', revision, game: II }))).toBe('not_found'); expect(await code(control(h, r.id, { do: 'suggest', revision: revision - 1, game: II }))).toBe('stale');
    await order(h, r.id, { do: 'end' }); expect(await code(say(II))).toBe('room_ended');
  });
  it('starts with six, and gives the last seat to exactly one of two', async () => {
    const r = await room(h), ids: string[] = []; for (let i = 0; i < 9; i++) ids.push((await crew(h, r, `Team ${i}`)).seat);
    const [x, y] = [await teamOf((await knock(r, 'Late one')).token), await teamOf((await knock(r, 'Late two')).token)];
    const got = await Promise.all([x, y].map(w => code(roster(h, r.id, { do: 'admit', seat: w.seatId! })))); expect(got.sort()).toEqual(['ok', 'room_full']);
    const o = await overview(h, r.id); expect(o.teams.filter(t => t.status === 'admitted')).toHaveLength(10); expect(await code(knock(r, 'Eleventh'))).toBe('room_full');
    const small = await room(h); for (let i = 0; i < 6; i++) await crew(h, small, `Six ${i}`); expect((await order(h, small.id, { do: 'start' })).status).toBe('live');
    // a host who looks and a projector that shows take no seat
    const { key } = (await displayLink(h, r.id, true)) as { key: string }; await openDisplay(key); expect((await overview(h, r.id)).teams.filter(t => t.status === 'admitted')).toHaveLength(10);
  });
  it('keeps names apart, closes doors and forgets old codes', async () => {
    const r = await room(h); await crew(h, r, 'Orion'); expect(await code(knock(r, '  ORION '))).toBe('name_taken');
    await roster(h, r.id, { do: 'admissions', open: false }); expect(await code(knock(r, 'Vega'))).toBe('room_closed'); await roster(h, r.id, { do: 'admissions', open: true });
    await roster(h, r.id, { do: 'lock', on: true }); expect(await code(knock(r, 'Vega'))).toBe('room_locked'); await roster(h, r.id, { do: 'lock', on: false });
    await db()`update hub.rooms set code_expires_at = now() - interval '1 minute' where id = ${r.id}`; expect(await code(knock(r, 'Vega'))).toBe('code_expired');
    await roster(h, r.id, { do: 'rotate' }); expect(await code(knock(r, 'Vega'))).toBe('code_unknown'); const { room: { code: fresh } } = await overview(h, r.id); expect(await code(knock({ code: fresh! }, 'Vega'))).toBe('ok');
  });
  it('lets teams straight in through an open door, up to the last seat', async () => {
    const r = await room(h, { approval: 'open', capacity: 3 }), first = await knock(r, 'Ibis'); expect(first.status).toBe('admitted'); expect(await code(knock(r, ' IBIS'))).toBe('name_taken');
    const got = await Promise.all(['Heron', 'Egret', 'Stork', 'Crane'].map(n => code(knock(r, n)))); expect(got.sort()).toEqual(['ok', 'ok', 'room_full', 'room_full']);
    const o = await overview(h, r.id); expect(o.teams.map(t => t.status)).toEqual(['admitted', 'admitted', 'admitted']); expect((await order(h, r.id, { do: 'start' })).status).toBe('live');
    // whoever is late comes in as well while there is a seat, and nobody comes in when the host has closed the door
    await roster(h, r.id, { do: 'remove', seat: o.teams[1].seat }); await roster(h, r.id, { do: 'admissions', open: false }); expect(await code(knock(r, 'Late'))).toBe('room_closed'); await roster(h, r.id, { do: 'admissions', open: true });
    const late = new Crew(await teamOf((await knock(r, 'Late')).token), 'Late'); await late.beat(); await late.play({ do: 'open', game: 'decoherence' }); expect(late.snap.kind).toBe('official');
  });
  it('counts a laptop once when it comes in again before the start, and never takes a seat away after it', async () => {
    const r = await room(h, { approval: 'open' }), again = async (from: any, name: string) => { const token = (await join({ code: r.code, name, size: 4, seatCode: null, from })).token; return { token, who: await teamOf(token) }; }, names = async () => (await overview(h, r.id)).teams.map(t => t.name);
    const a = await again(null, 'Pufin'), b = await again(a.who, 'Puffin'); expect(await names()).toEqual(['Puffin']); expect(await code(teamOf(a.token))).toBe('signed_out'); expect((await again(b.who, 'Puffin')).who.teamId).not.toBe(b.who.teamId);
    // a name that is taken costs nobody the seat they have
    const c = await again(null, 'Gannet'); expect(await code(again(c.who, 'Puffin'))).toBe('name_taken'); expect(await code(teamOf(c.token))).toBe('ok'); expect((await names()).sort()).toEqual(['Gannet', 'Puffin']);
    await order(h, r.id, { do: 'start' }); await again(c.who, 'Second'); expect((await names()).sort()).toEqual(['Gannet', 'Puffin', 'Second']); expect(await code(teamOf(c.token))).toBe('ok');
    // the report has no ghosts in it
    expect((await report(h, r.id)).grid.map(x => x.name).sort()).toEqual(['Gannet', 'Puffin', 'Second']);
  });
  it('lets a seat code in once', async () => {
    const r = await room(h, { approval: 'seat_code' }), { seats } = (await roster(h, r.id, { do: 'reserve', names: ['Lyra', 'Draco'] })) as any; expect(await code(knock(r, 'Lyra'))).toBe('seat_code_needed');
    const j = () => join({ code: r.code, name: '', size: 5, seatCode: seats[0].code }); expect((await j()).status).toBe('admitted'); expect(await code(j())).toBe('seat_code_bad');
  });
});

describe('walls between rooms', () => {
  it('shows nothing of a room to another host, another team or an old laptop', async () => {
    const { r, teams: [a] } = await opened({}, 'Lynx'), other = await host('Other'), { teams: [b] } = await opened({}, 'Lynx'); await a.play({ do: 'open', game: 'decoherence' }); await a.act('begin');
    for (const p of [() => overview(other, r.id), () => detail(other, r.id, a.seat), () => roster(other, r.id, { do: 'remove', seat: a.seat }), () => control(other, r.id, { do: 'end', revision: 1 }), () => preview(other, r.id, { seats: 'all' }), () => message(other, r.id, { commandId: randomUUID(), seat: null, text: 'Hello' }), () => report(other, r.id), () => teamResults(other, r.id)] as (() => Promise<unknown>)[]) expect(await code(p())).toBe('not_found');
    b.id = a.id; b.rev = a.rev; expect(await code(b.act('testStore', DC.storage[0][1]))).toBe('not_found'); expect((await mine(b.who)).runs).toHaveLength(0);
  });
  it('ends a projector link when the host takes it away', async () => { const r = await room(h), { key } = (await displayLink(h, r.id, true)) as any, t = await openDisplay(key); await displayOf(t); await displayLink(h, r.id, false); expect(await code(displayOf(t))).not.toBe('ok'); expect(await code(openDisplay(key))).toBe('signed_out'); });
  it('moves a seat to a new laptop, with its run, and puts the old one out', async () => {
    const { r, teams: [a] } = await opened({}, 'Tern'); await a.play({ do: 'open', game: 'decoherence' }); await a.act('begin'); await solve(a, 'storage');
    const token = await openSession(db(), { kind: 'seat', teamId: a.who.teamId, seatId: a.seat, roomId: r.id, hours: 1 }), { code: moving } = (await roster(h, r.id, { do: 'transfer', seat: a.seat })) as any, c = new Crew(await teamOf((await claim(moving)).token), 'Tern');
    await c.beat(); expect(c.snap.view.S.store.prepared).toBe(true); expect(c.id).toBe(a.id); expect(await code(claim(moving))).toBe('transfer_bad'); expect(await code(teamOf(token))).toBe('seat_moved'); expect(await code(a.act('show', DC['phase-bridge'][0][1]))).toBe('read_only'); await solve(c, 'phase-bridge');
  });
  it('lets one tab lead and the others watch, until somebody takes over', async () => {
    const { teams: [a] } = await opened({}, 'Wren'), two = new Crew(a.who, 'Wren'); await a.play({ do: 'open', game: 'decoherence' }); const w = await two.beat(); expect(w.hand.mine).toBe(false); expect(await code(two.act('begin'))).toBe('read_only'); await two.beat({ takeOver: true }); await two.act('begin'); expect(await code(a.act('testStore', DC.storage[0][1]))).toBe('read_only');
  });
});

describe('the clocks', () => {
  for (const mode of ['festival', 'competition'] as const) it(`saves at 52:00 and 12:00, and five minutes later stands at 47:00 and ${mode === 'festival' ? '12:00' : '07:00'}`, async () => {
    const { r, teams: [a] } = await opened({ mode }, 'Heron'); await a.play({ do: 'open', game: 'decoherence' }); await pass(r.id, 15 * MIN); await a.act('begin'); await pass(r.id, 8 * MIN); await a.play({ do: 'save' }); let b = await a.beat({ cards: true }); expect(secs(b.room!.leftMs)).toBe(52 * 60); expect(secs(of(b.cards, 'decoherence').leftMs!)).toBe(12 * 60);
    await a.play({ do: 'open', game: 'cabinet-of-light' }); await a.act('enter'); await pass(r.id, 5 * MIN); await order(h, r.id, { do: 'pause' }); expect(await code(a.act('unveil'))).toBe('room_paused'); await db()`update hub.pauses set started_at = started_at - interval '2 minutes' where room_id = ${r.id}`; await order(h, r.id, { do: 'resume' });
    b = await a.beat({ cards: true }); expect(secs(b.room!.leftMs)).toBe(47 * 60); expect(secs(of(b.cards, 'decoherence').leftMs!)).toBe(mode === 'festival' ? 12 * 60 : 7 * 60); await a.play({ do: 'open', game: 'decoherence' }); expect(secs(a.snap.clock.leftMs)).toBe(mode === 'festival' ? 12 * 60 : 7 * 60);
  });
  it('adds the Cabinet up as the brief does: 12:10 at the table and 00:45 charged leave 02:05', async () => {
    const { r, teams: [a] } = await opened({}, 'Ibis'); await a.play({ do: 'open', game: 'cabinet-of-light' }); await a.act('enter'); await solveCabinet(a, 'tubes'); await a.act('look', { view: 'plate', marks: {} }, { draft: { plate: { lamp: true, bright: 100, filter: 'green' } } }); await a.act('look', { view: 'plate', marks: {} }, { draft: { plate: { lamp: true, bright: 100, filter: 'red' } } });
    await a.act('try', { bench: 'plate', n: 7 }); expect((await ask(a)).costMs).toBe(30_000);
    const p = await preview(h, r.id, { seats: [a.seat] }); await send(h, r.id, { commandId: randomUUID(), previewId: p.id }); await pass(r.id, 12 * MIN + 10_000); await a.beat();
    const { now: n, runs } = await detail(h, r.id, a.seat); expect(secs(n!.clock!.leftMs)).toBe(125); expect([secs(runs[0].usedMs), secs(runs[0].activeMs), runs[0].debitMs, runs[0].hintsTeam, runs[0].hintsHost]).toEqual([775, 730, 45_000, 1, 1]);
  });
  it('closes a competition run in the background at its own zero, and never starts it again', async () => {
    const { r, teams: [a] } = await opened({ mode: 'competition' }, 'Kestrel'); await a.play({ do: 'open', game: 'decoherence' }); await a.act('begin'); await solve(a, 'storage'); await a.play({ do: 'save' }); await pass(r.id, 21 * MIN);
    const { cards } = await a.beat({ cards: true }); expect(of(cards, 'decoherence')).toMatchObject({ status: 'timed_out', kind: 'official' }); expect(await code(a.play({ do: 'open', game: 'decoherence' }))).toBe('official_used'); const [{ result }] = await db()`select result from hub.attempts where team_id = ${a.who.teamId}`; expect(result).toMatchObject({ outcome: 'timed_out', usedMs: 1_200_000 });
    await a.play({ do: 'replay', game: 'decoherence' }); expect(a.snap.kind).toBe('practice'); const { grid } = await report(h, r.id); expect(of(grid[0].games, 'decoherence').status).toBe('timed_out');
  });
  it('ends the room by itself, and lets nothing in afterwards but the answer to an old move', async () => {
    const { r, teams: [a] } = await opened({}, 'Plover'); await a.play({ do: 'open', game: 'decoherence' }); await pass(r.id, 60 * MIN); await a.act('begin'); const id = randomUUID(), rev = a.rev; await a.act(DC.storage[0][0], DC.storage[0][1], { actionId: id }); await pass(r.id, 20 * MIN);
    expect(await code(a.act('go', { step: 'recipe' }))).toBe('room_ended'); expect((await a.act(DC.storage[0][0], DC.storage[0][1], { actionId: id, expectedRevision: rev })).repeated).toBe(true); const o = await overview(h, r.id); expect(o.room.status).toBe('ended'); expect(o.room.leftMs).toBe(0);
    const [x] = await db()`select status, result from hub.attempts where team_id = ${a.who.teamId}`; expect(x.status).toBe('frozen'); expect(x.result).toMatchObject({ outcome: 'partial', stagesDone: [] }); expect(secs(x.result.usedMs)).toBe(15 * 60);
  });
  it('agrees on one order when a pause or an end races a move', async () => {
    for (const what of ['pause', 'end']) for (let i = 0; i < 4; i++) {
      const { r, teams: [a] } = await opened({}, 'Swift'); await a.play({ do: 'open', game: 'decoherence' }); await a.act('begin'); const { room: { revision } } = await overview(h, r.id);
      const [m, c] = await Promise.all([code(a.act(DC.storage[0][0], DC.storage[0][1])), code(control(h, r.id, { do: what, revision } as any))]); expect(c).toBe('ok'); expect(['ok', what === 'pause' ? 'room_paused' : 'room_ended']).toContain(m);
      const [x] = await db()`select state->'store'->>'passed' as passed from hub.attempts where team_id = ${a.who.teamId}`; expect(x.passed).toBe(String(m === 'ok'));
    }
  });
  it('refuses an order that was given while looking at an older room', async () => { const { r } = await opened({}, 'Robin'); const { room: { revision } } = await overview(h, r.id); await control(h, r.id, { do: 'pause', revision }); expect(await code(control(h, r.id, { do: 'end', revision }))).toBe('stale'); });
  it('fixes the versions of the stories at the start, and tells the host when somebody changes them later', async () => {
    const r = await room(h), c = await crew(h, r, 'Kite'), at = async () => (await overview(h, r.id)).room; await db()`update hub.rooms set edition = 'older' where id = ${r.id}`; expect((await at()).changed).toBe(false);
    await order(h, r.id, { do: 'start' }); expect((await at()).changed).toBe(false); await c.beat(); await c.play({ do: 'open', game: 'decoherence' });
    const [was] = await db()`select edition from hub.rooms where id = ${r.id}`; expect(was.edition).toContain('decoherence@'); await db()`update hub.rooms set edition = 'older' where id = ${r.id}`; expect((await at()).changed).toBe(true); await order(h, r.id, { do: 'end' }); expect((await at()).changed).toBe(false);
  });
  it('gives the minutes of an outage back once, and marks the runs it touched', async () => {
    const { r, teams: [a] } = await opened({}, 'Stork'); await a.play({ do: 'open', game: 'decoherence' }); await a.act('begin'); await db()`update hub.rooms set started_at = now() - interval '20 minutes' where id = ${r.id}`; await db()`update hub.attempts set started_at = now() - interval '10 minutes' where id = ${a.id}`; await pass(r.id, 20 * MIN - 1000); const t = Date.now(), w = { from: new Date(t - 6 * MIN).toISOString(), to: new Date(t - 2 * MIN).toISOString(), reason: 'The Wi-Fi was down' };
    const before = (await overview(h, r.id)).room.leftMs; await order(h, r.id, { do: 'outage', ...w }); expect(secs((await overview(h, r.id)).room.leftMs - before)).toBe(240); expect(await code(order(h, r.id, { do: 'outage', ...w }))).toBe('overlap'); expect((await detail(h, r.id, a.seat)).runs[0].provisional).toBe(true);
  });
});

describe('hints', () => {
  it('sends every team its own next hint, and none to a team that has moved on', async () => {
    const { r, teams: [helix, orion, atlas, mira] } = await opened({}, 'Helix', 'Orion', 'Atlas', 'Mira'); const nova = await crew(h, r, 'Nova');
    await helix.play({ do: 'open', game: 'cabinet-of-light' }); await helix.act('enter'); await solveCabinet(helix, 'tubes', 'filters', 'plate'); await helix.act('unveil'); await helix.act('look', { view: 'slits', marks: {} }, { draft: { slits: { gun: 2, a: true, b: true, lamp: 0 } } });
    await orion.play({ do: 'open', game: 'decoherence' }); await orion.act('begin'); await solve(orion, 'storage'); await atlas.play({ do: 'open', game: 'lost-city' }); await atlas.act('begin'); await solveCity(atlas, 'laboratory', 'marble-doorway', 'hall-of-signs', 'keepers-lock'); await mira.play({ do: 'open', game: 'decoherence' }); await mira.act('begin'); await away(mira);
    const p = await preview(h, r.id, { seats: 'all' }), by = Object.fromEntries(p.items.map((i: any) => [i.name, i])); expect([by.Helix.stage, by.Orion.stage, by.Atlas.stage]).toEqual(['Two slits', 'Phase bridge', 'Last shift']); expect(new Set([by.Helix.text, by.Orion.text, by.Atlas.text]).size).toBe(3); expect(by.Mira).toMatchObject({ ok: false, why: 'Offline' }); expect(by.Nova).toMatchObject({ ok: false, why: 'Choosing a story' });
    await pass(r.id, 10_000); await helix.act('look', { view: 'slits', marks: { '110': 3000 } }); await helix.act('try', { bench: 'slits', n: 5 });
    const command = randomUUID(), out = await send(h, r.id, { commandId: command, previewId: p.id }), res = Object.fromEntries(out.results.map(x => [x.name, x.outcome])); expect(res).toEqual({ Helix: 'Moved on', Orion: 'Sent', Atlas: 'Sent', Mira: 'Offline', Nova: 'Choosing a story' });
    expect(await send(h, r.id, { commandId: command, previewId: p.id })).toEqual(out); expect((await helix.beat()).clues).toEqual([]); const c = (await orion.beat()).clues; expect(c.map(x => x.text)).toEqual([[by.Orion.text]]); expect(orion.snap.hint.log).toHaveLength(1); expect((await atlas.beat()).clues.map(x => x.text)).toEqual([[LCC.hints.steps.compare.tiers[0]]]); expect(atlas.snap.hint.log).toMatchObject([{ kind: 'tier', source: 'host' }]); await nova.beat();
    await acknowledge(orion.who, [c[0].id]); expect((await orion.beat()).clues).toEqual([]); expect((await now(r.id, 'Orion')).hintsHost).toBe(1);
  });
  it('asks which bench is meant while a crew stands in the hall, and takes the word of the host', async () => {
    const { r, teams: [a] } = await opened({}, 'Finch'); await a.play({ do: 'open', game: 'cabinet-of-light' }); await a.act('enter'); const p = await preview(h, r.id, { seats: [a.seat] }), i: any = p.items[0]; expect(i.why).toBe('Choose a task'); expect(i.tasks).toHaveLength(3);
    const q = await preview(h, r.id, { seats: [a.seat], focus: { [a.seat]: i.tasks[1].scope } }); expect((q.items[0] as any).text).toBe(CLC.hints.steps['filters.place'].tiers[0]); await send(h, r.id, { commandId: randomUUID(), previewId: q.id }); expect((await a.beat()).clues[0].title).toBe(CLC.hints.steps['filters.place'].name);
  });
  it('charges once at most when a crew and its host reach for the same hint', async () => {
    for (let i = 0; i < 6; i++) {
      const { r, teams: [a] } = await opened({}, 'Egret'); await a.play({ do: 'open', game: 'cabinet-of-light' }); await a.act('enter'); await a.act('look', { view: 'plate', marks: {} }); const p = await preview(h, r.id, { seats: [a.seat] }), id = randomUUID(), q = a.snap.hint.quote, cmd = randomUUID();
      await Promise.all([ask(a, id, q), send(h, r.id, { commandId: cmd, previewId: p.id })]); await ask(a, id, q); await send(h, r.id, { commandId: cmd, previewId: p.id });
      const d = await db()`select tier, source, cost_ms from hub.hint_deliveries where attempt_id = ${a.id}`; expect(d).toHaveLength(1); expect(d[0].tier).toBe(0); const [x] = await db()`select debit_ms, hints_team, hints_host from hub.attempts where id = ${a.id}`; expect(x.debit_ms).toBe(d[0].source === 'team' ? 30_000 : 0); expect(x.hints_team + x.hints_host).toBe(1);
    }
  });
  it('gives nothing and charges nothing when the story has moved on under the button', async () => { const { teams: [a] } = await opened({}, 'Crane'); await a.play({ do: 'open', game: 'cabinet-of-light' }); await a.act('enter'); const old = a.snap.hint.quote; await solveCabinet(a, 'tubes'); const x = await ask(a, randomUUID(), old); expect([x.outcome, x.costMs]).toEqual(['changed', 0]); });
  it('never lets the schedule speak in Decoherence, and only suggests elsewhere unless the host said otherwise', async () => {
    const { r, teams: [a] } = await opened({}, 'Quail'); await a.play({ do: 'open', game: 'cabinet-of-light' }); await a.act('enter'); await a.act('look', { view: 'tubes', marks: {} }); await pass(r.id, 6 * MIN); await a.beat(); expect((await now(r.id, 'Quail'))).toMatchObject({ suggest: true, hintsHost: 0 });
    const { r: s, teams: [b, c] } = await opened({ hints: { scheduled: 'automatic', cooldownSeconds: 60 } }, 'Snipe', 'Knot'); await b.play({ do: 'open', game: 'cabinet-of-light' }); await b.act('enter'); await b.act('look', { view: 'tubes', marks: {} }); await c.play({ do: 'open', game: 'decoherence' }); await c.act('begin'); await pass(s.id, 6 * MIN); await b.beat(); await b.beat(); await c.beat(); expect((await now(s.id, 'Snipe')).hintsHost).toBe(1); expect((await now(s.id, 'Knot')).hintsHost).toBe(0);
  });
});

describe('a raised hand', () => {
  it('stays up until it has been dealt with, and is nobody else’s business', async () => {
    const { r, teams: [a, b] } = await opened({}, 'Dove', 'Rook'); await help(a.who, true); await help(a.who, true); expect((await now(r.id, 'Dove')).help?.status).toBe('open'); expect((await b.beat()).help).toBeNull();
    await request(h, r.id, a.seat, 'acknowledge'); expect((await a.beat()).help?.status).toBe('acknowledged'); await request(h, r.id, a.seat, 'resolve'); expect((await a.beat()).help).toBeNull(); expect((await now(r.id, 'Dove')).hintsHost).toBe(0);
  });
  it('brings the same words to everybody, and a private note to one', async () => {
    const { r, teams: [a, b] } = await opened({}, 'Lark', 'Teal'), id = randomUUID(); await message(h, r.id, { commandId: id, seat: null, text: 'Ten minutes left.' }); await message(h, r.id, { commandId: id, seat: null, text: 'Ten minutes left.' }); await message(h, r.id, { commandId: randomUUID(), seat: a.seat, text: 'Just for you.' });
    const [x, y] = [await a.beat(), await b.beat()]; expect(y.notes.map(n => n.text)).toEqual(['Ten minutes left.']); expect(x.notes.map(n => n.text)).toEqual(['Ten minutes left.', 'Just for you.']); expect(await code(message(h, r.id, { commandId: id, seat: null, text: 'Five.' }))).toBe('conflict');
  });
});

describe('lost and repeated messages', () => {
  it('counts one move once, whatever the line does', async () => {
    const { teams: [a] } = await opened({}, 'Gull'); await a.play({ do: 'open', game: 'cabinet-of-light' }); await a.act('enter'); await a.act('look', { view: 'tubes.close', marks: {} }, { draft: { tubes: { held: 'third', coil: true, open: 2 } } });
    const id = randomUUID(), rev = a.rev, go = () => a.act('try', { bench: 'tubes', n: 9 }, { actionId: id, expectedRevision: rev }); const all = await Promise.all([go(), go(), go()]); expect(all.filter(x => !x.repeated)).toHaveLength(1); const [x] = await db()`select debit_ms, fails from hub.attempts where id = ${a.id}`; expect(x).toEqual({ debit_ms: 15_000, fails: 1 });
    expect(await code(a.act('try', { bench: 'tubes', n: 2 }, { actionId: id, expectedRevision: rev }))).toBe('conflict'); expect(await code(a.act('try', { bench: 'tubes', n: 2 }, { expectedRevision: rev }))).toBe('stale');
  });
  it('comes back to a finished game without touching its result', async () => {
    const { teams: [a] } = await opened({}, 'Coot'); await a.play({ do: 'open', game: 'decoherence' }); await a.act('begin'); await solve(a, 'storage', 'phase-bridge', 'contrast', 'last-run'); const [one] = await db()`select result from hub.attempts where id = ${a.id}`; expect(one.result.outcome).toBe('on_time');
    await a.play({ do: 'save' }); expect(await code(a.play({ do: 'open', game: 'decoherence' }))).toBe('official_used'); await a.play({ do: 'replay', game: 'decoherence' }); await a.act('begin'); const [two] = await db()`select result from hub.attempts where team_id = ${a.who.teamId} and kind = 'official'`; expect(two).toEqual(one);
  });
});

describe('reports', () => {
  it('tells the same story in every place, keeps a formula harmless, and shows the wall nothing private', async () => {
    const r = await room(h, { mode: 'competition', ranking: true }), a = await crew(h, r, '=SUM(A1)'), b = await crew(h, r, 'Puffin'); await order(h, r.id, { do: 'start' }); await a.play({ do: 'open', game: 'cabinet-of-light' }); await a.act('enter');
    for (const v of ['tubes', 'plate', 'tubes']) { await a.act('look', { view: v, marks: {} }); await pass(r.id, MIN); } await solveCabinet(a, 'tubes'); await a.act('try', { bench: 'filters', n: 1 }); await b.play({ do: 'open', game: 'decoherence' }); await b.act('begin'); await solve(b, 'storage', 'phase-bridge', 'contrast', 'last-run'); await help(a.who, true); await message(h, r.id, { commandId: randomUUID(), seat: a.seat, text: 'A private word' });
    const { key } = (await displayLink(h, r.id, true)) as any, wall = JSON.stringify(await display(await displayOf(await openDisplay(key)))); for (const w of ['private word', a.seat, a.id, a.who.teamId, 'help', 'hint', 'fails', '"n"']) expect(wall).not.toContain(w);
    await order(h, r.id, { do: 'end' }); const t = await teamResults(h, r.id), v = await stageVisits(h, r.id), rep = await report(h, r.id); expect(t.startsWith('\ufeff')).toBe(true); expect(t).toContain("'=SUM(A1)"); expect(t).not.toMatch(/(^|,)=SUM/m); expect(t).toMatch(/Puffin,5,lost-city,The Lost City,,,.*unplayed/); expect(t).toMatch(/Puffin,5,decoherence.*on_time,yes/); expect(t).toMatch(/SUM\(A1\),5,cabinet-of-light.*partial,no/);
    const rows = v.split('\r\n').filter(l => l.includes(',cabinet-of-light,') && l.includes(',tubes,')); expect(rows.map(l => l.split(',')[11])).toEqual(['1', '2']); expect(rep.stages.find(s => s.game === 'cabinet-of-light' && s.stage === 'Three tubes')).toMatchObject({ entered: 1, solved: 1 }); expect(secs(rep.stages.find(s => s.stage === 'Three tubes')!.medianSolvedMs!)).toBe(120);
    expect(rep.standings).toHaveLength(1); expect(JSON.stringify([t, v, rep])).not.toContain('private word');
  });
});
void [guest, play, ROOM];
