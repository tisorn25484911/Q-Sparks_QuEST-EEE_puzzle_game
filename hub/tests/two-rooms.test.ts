// The Cabinet of Light I and II are two games: the same rules and prices, and nothing of the one ever in the other.
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { closeDb, db } from '../server/db';
import { askHint } from '../server/play';
import { overview, preview, send } from '../server/host';
import { mine, report, teamResults } from '../server/reports';
import type { HostWho } from '../server/auth';
import { GAMES, LEVELS, sameAs } from '../lib/stories';
import { CL, CL2, code, Crew, crew, guest, host, order, pass, passAlone, room, solveCabinet, solveCabinetTwo } from './lib/stage';

const I = 'cabinet-of-light', II = 'cabinet-of-light-ii', BOTH = [
  { game: I, clock: 900, benches: ['tubes', 'filters', 'plate', 'slits'], solve: solveCabinet, first: CL.tubes, wrong: { bench: 'tubes', n: 5 } },
  { game: II, clock: 2400, benches: ['dg', 'helium', 'photo', 'lens'], solve: solveCabinetTwo, first: CL2.helium, wrong: { bench: 'helium', n: 2 } }
] as const;
const ask = async (c: Crew, id = randomUUID(), quote = c.snap.hint.quote) => { const x = await askHint(c.who, c.hand, c.id, { actionId: id, quote }); c.keep(x.attempt); return x; };
const charged = async (c: Crew) => (await db()`select debit_ms, fails, hints_team, hints_host from hub.attempts where id = ${c.id}`)[0], left = (c: Crew) => Math.round(c.snap.clock.leftMs / 1000), drawers = (c: Crew) => Object.entries(c.snap.view.S.drawers).filter(([, d]: any) => d.open).map(([k]) => k);
let h: HostWho;
beforeAll(async () => { h = await host(); });
afterAll(closeDb);

describe('the doors', () => {
  it('say how hard each story is, and no two are equally hard', () => { expect(Object.fromEntries(GAMES.map(g => [g.id, g.level]))).toEqual({ [I]: 2, [II]: 4, decoherence: 3, 'lost-city': 5 }); expect(Math.max(...GAMES.map(g => g.level))).toBe(LEVELS); });
});
describe('the same prices in both rooms', () => {
  for (const { game, clock, benches, solve } of BOTH) it(`takes 195 seconds from ${game} for two minutes, two hints and one wrong lock`, async () => {
    const r = await room(h), a = await crew(h, r, 'Heron'); await order(h, r.id, { do: 'start' }); await a.play({ do: 'open', game }); await a.act('enter');
    if (game === I) { await solve(a, 'tubes', 'filters', 'plate'); for (const [k, i, draft] of CL.slits as any[]) { if (k === 'look' && !draft) await pass(r.id, 10_000); await a.act(k, i, draft ? { draft } : {}); } } else await solve(a, ...benches);
    expect(drawers(a).sort()).toEqual([...benches].sort()); await pass(r.id, game === I ? 110_000 : 120_000);
    await a.beat(); expect(left(a)).toBe(clock - 120); expect((await ask(a)).costMs).toBe(30_000); expect((await ask(a)).costMs).toBe(30_000); const m = await a.act('pull', { dials: [1, 1, 1, 1] }); expect(m).toMatchObject({ outcome: 'wrong', costMs: 15_000 });
    expect(left(a)).toBe(clock - 195); expect(left(a)).toBe(game === I ? 11 * 60 + 45 : 36 * 60 + 45);
    // reading again costs nothing, and neither does a clue from the host
    await a.beat({ cards: true }); const p = await preview(h, r.id, { seats: [a.seat] }), out = await send(h, r.id, { commandId: randomUUID(), previewId: p.id }); expect(out.results.map(x => x.outcome)).toEqual(['Sent']); await a.beat(); expect(a.snap.hint.log).toHaveLength(3); expect(left(a)).toBe(clock - 195); expect(await charged(a)).toMatchObject({ debit_ms: 75_000, fails: 1, hints_team: 2, hints_host: 1 });
  });
  for (const { game, first, wrong } of BOTH) it(`counts a key that is held down once in ${game}, whatever id each repeat has`, async () => {
    const a = await guest(); await a.play({ do: 'open', game }); await a.act('enter'); for (const [k, i, draft] of first.slice(0, -1)) await a.act(k, i, draft ? { draft } : {});
    const costs: number[] = []; for (let n = 0; n < 12; n++) costs.push((await a.act('try', wrong)).costMs); expect(costs).toEqual([15_000, ...Array(11).fill(0)]); expect(await charged(a)).toMatchObject({ debit_ms: 15_000, fails: 1 });
    await passAlone(a, 600); expect((await a.act('try', wrong)).costMs).toBe(15_000); expect((await a.act('try', { ...wrong, n: wrong.n + 1 })).costMs).toBe(15_000); expect(await charged(a)).toMatchObject({ debit_ms: 45_000, fails: 3 });
  });
  for (const { game } of BOTH) it(`gives a clue in ${game} once and charges it at most once when the host and the team ask at the same moment`, async () => {
    const r = await room(h), a = await crew(h, r, 'Crossed'); await order(h, r.id, { do: 'start' }); await a.play({ do: 'open', game }); await a.act('enter');
    await a.act('look', game === I ? { view: 'tubes', marks: {} } : { view: 'dg' });
    for (let n = 0; n < 2; n++) {
      const p = await preview(h, r.id, { seats: [a.seat] }), command = randomUUID(), id = randomUUID(), q = a.snap.hint.quote, was = await charged(a), said = a.snap.hint.log.length;
      const [paid, sent] = await Promise.all([ask(a, id, q), send(h, r.id, { commandId: command, previewId: p.id })]); await ask(a, id, q); await send(h, r.id, { commandId: command, previewId: p.id }); await a.beat(); const now = await charged(a), texts = a.snap.hint.log.map((x: any) => JSON.stringify(x.text));
      expect(new Set(texts).size, String(n)).toBe(texts.length); expect(now.debit_ms - was.debit_ms).toBe(paid.costMs); expect(a.snap.hint.log.length - said).toBe((paid.costMs ? 1 : 0) + (sent.results[0].outcome === 'Sent' ? 1 : 0));
    }
  });
});
describe('two rooms that know nothing of each other', () => {
  it('keeps evidence, drawers, clocks, clues and history apart when a new team goes back and forth', async () => {
    const a = await guest('Both rooms'); expect((await a.beat({ cards: true })).cards!.map(c => [c.game, c.status])).toEqual([[I, 'new'], [II, 'new'], ['decoherence', 'new'], ['lost-city', 'new']]);
    await a.play({ do: 'open', game: II }); await a.act('enter'); await solveCabinetTwo(a, 'helium'); await ask(a); await passAlone(a, 300_000); await a.beat(); const two = { view: a.snap.view, log: a.snap.hint.log, left: left(a), id: a.id }; expect(two.left).toBe(2400 - 330);
    await a.play({ do: 'open', game: I }); expect(a.snap.hint.log).toEqual([]); expect(a.id).not.toBe(two.id); await a.act('enter'); await solveCabinet(a, 'tubes'); await passAlone(a, 60_000); await a.act('try', { bench: 'plate', n: 1 }); await a.beat(); const one = { view: a.snap.view, log: a.snap.hint.log, left: left(a), id: a.id }; expect(one.left).toBe(840); expect(drawers(a)).toEqual(['tubes']);
    await a.play({ do: 'open', game: II }); expect(a.id).toBe(two.id); expect(a.snap.view).toEqual(two.view); expect(a.snap.hint.log).toEqual(two.log); expect(left(a)).toBe(two.left); expect(drawers(a)).toEqual(['helium']); expect(a.snap.packs).toContain('page-helium'); expect(a.snap.packs.every((p: string) => !/tubes|plate/.test(p))).toBe(true);
    await a.play({ do: 'open', game: I }); expect(a.id).toBe(one.id); expect(a.snap.view).toEqual(one.view); expect(left(a)).toBe(one.left); expect(await code(a.act('try', { bench: 'helium', n: 6 }))).not.toBe('ok'); expect(await code(a.act('turn', { to: 1 }))).not.toBe('ok');
    await a.play({ do: 'open', game: II }); await solveCabinetTwo(a, 'dg', 'photo', 'lens', 'cabinet'); expect(a.snap.status).toBe('finished'); const m = await mine(a.who); expect(m.runs.map(r => [r.game, r.status]).sort()).toEqual([[I, 'saved'], [II, 'finished']]); expect(m.best[I]).toBeNull(); expect(m.best[II]).toBeGreaterThan(0);
    await a.play({ do: 'open', game: I }); expect(a.snap.view).toEqual(one.view); expect((await a.beat({ cards: true })).cards!.map(c => [c.game, c.status, c.stagesDone])).toEqual([[I, 'running', 1], [II, 'finished', 5], ['decoherence', 'new', 0], ['lost-city', 'new', 0]]);
  });
  it('names the hall and the workshop once on the desk, and a bench with its task', async () => {
    const r = await room(h), a = await crew(h, r, 'Heron'), b = await crew(h, r, 'Otter'), place = async (n: string) => { const t = (await overview(h, r.id)).teams.find(x => x.name === n)!; return [t.stage, sameAs(t.task!, t.stage!)]; }; await order(h, r.id, { do: 'start' });
    await a.play({ do: 'open', game: I }); await a.act('enter'); await b.play({ do: 'open', game: II }); await b.act('enter'); expect(await place('Heron')).toEqual(['Hall', true]); expect(await place('Otter')).toEqual(['Workshop', true]);
    await b.act('look', { view: 'helium' }); expect(await place('Otter')).toEqual(['Helium tube', false]);
  });
  it('gives each its own row and its own list of times in a room', async () => {
    const r = await room(h, { mode: 'competition', ranking: true }), a = await crew(h, r, 'Heron'), b = await crew(h, r, 'Otter'); await order(h, r.id, { do: 'start' });
    for (const [c, ms] of [[a, 60_000], [b, 30_000]] as [Crew, number][]) { await c.play({ do: 'open', game: II }); await c.act('enter'); await pass(r.id, ms); await solveCabinetTwo(c, 'dg', 'helium', 'photo', 'lens', 'cabinet'); }
    await a.play({ do: 'open', game: I }); await a.act('enter'); await solveCabinet(a, 'filters'); const o = await overview(h, r.id); expect(o.teams.find(t => t.name === 'Heron')).toMatchObject({ gameTitle: 'Cabinet I', stage: 'Hall' }); expect(o.teams.find(t => t.name === 'Otter')).toMatchObject({ gameTitle: 'Cabinet II', stage: null });
    await order(h, r.id, { do: 'end' }); const rep = await report(h, r.id); expect(rep.standings).toHaveLength(1); expect(rep.standings[0]).toMatchObject({ game: II, places: [{ place: 1, name: 'Otter' }, { place: 2, name: 'Heron' }] }); expect(rep.stages.filter(s => s.game === II).map(s => s.stage)).toEqual(['Nickel crystal', 'Helium tube', 'Quartz bulb', 'Ring lens', 'Cabinet']);
    const rows = (await teamResults(h, r.id)).split('\r\n').filter(l => l.includes(',Heron,')); expect(rows).toHaveLength(4); expect(rows[0]).toMatch(/,cabinet-of-light,The Cabinet of Light I,.*partial/); expect(rows[1]).toMatch(/,cabinet-of-light-ii,The Cabinet of Light II,.*on_time/);
  });
});
