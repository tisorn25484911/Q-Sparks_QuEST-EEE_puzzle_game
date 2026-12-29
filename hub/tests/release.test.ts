// A site with three stories gets a fourth: the switch, a database that is still the old one, the way there and the way back.
import { randomUUID } from 'node:crypto';
import { readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import postgres from 'postgres';
import { closeDb, db } from '../server/db';
import { openDisplay, displayLink } from '../server/rooms';
import { displayOf, type HostWho } from '../server/auth';
import { detail, message, overview, preview } from '../server/host';
import { display, mine, report, stageVisits, teamResults } from '../server/reports';
import { edition, open, unchanged } from '../server/rules';
import { askHint } from '../server/play';
// @ts-expect-error a plain script
import { migrate } from '../scripts/lib/migrate.mjs';
// @ts-expect-error a plain script
import { backup, restore } from '../scripts/lib/backup.mjs';
import { CL, code, Crew, crew, guest, host, order, pass, passAlone, room, solve, solveCabinet, solveCabinetTwo, solveCity } from './lib/stage';

const II = 'cabinet-of-light-ii', THREE = ['cabinet-of-light', 'decoherence', 'lost-city'], FOUR = ['cabinet-of-light', II, 'decoherence', 'lost-city'];
const turn = (v?: string) => { if (v == null) delete process.env.CABINET_II_ENABLED; else process.env.CABINET_II_ENABLED = v; };
const games = async (c: Crew) => (await c.beat({ cards: true })).cards!.map(x => x.game);
/** Every row of every table, so that nothing can change unseen. Only the new empty column of a room may come and go. */
const everything = async () => { const out: Record<string, string> = {}; for (const { t } of await db()`select table_name as t from information_schema.tables where table_schema = 'hub' and table_type = 'BASE TABLE' order by 1`) { const [x] = await db()`select count(*)::int as n, md5(coalesce(string_agg(y::text, '|' order by y::text), '')) as m from ${db()(`hub.${t}`)} x cross join lateral (select case when to_jsonb(x) -> 'suggested' = 'null' then to_jsonb(x) - 'suggested' else to_jsonb(x) end as y) z`; out[t] = `${x.n} ${x.m}`; } return out; };

let h: HostWho, home = '', url = ''; const kept: Record<string, unknown> = {};
beforeAll(async () => {
  home = process.env.DATABASE_URL!; const name = `before_${randomUUID().slice(0, 8)}`, root = postgres(home, { max: 1 }); await root.unsafe(`create database ${name}`); await root.end();
  url = home.replace(/\/[^/]*$/, `/${name}`); await migrate(url); await migrate(url, { down: true }); await closeDb(); process.env.DATABASE_URL = url; h = await host();
});
beforeEach(() => turn());
afterAll(async () => { turn(); await closeDb(); process.env.DATABASE_URL = home; });

describe('before the new step of the database', () => {
  it('knows only three stories there, and runs them all with the switch off', async () => {
    turn('0'); expect(open()).toEqual(THREE); expect(edition()).not.toContain(II);
    const r = await room(h, { mode: 'competition', ranking: true }), a = await crew(h, r, 'Heron'), b = await crew(h, r, 'Otter'), c = await guest('Alone'); await order(h, r.id, { do: 'start' });
    expect(await games(a)).toEqual(THREE); expect(await games(c)).toEqual(THREE); for (const x of [a, c]) expect(await code(x.play({ do: 'open', game: II }))).toBe('story_closed');
    await a.play({ do: 'open', game: 'cabinet-of-light' }); await a.act('enter'); await solveCabinet(a, 'tubes', 'filters'); await a.play({ do: 'save' });
    await b.play({ do: 'open', game: 'decoherence' }); await b.act('begin'); await solve(b, 'storage'); await pass(r.id, 60_000); await order(h, r.id, { do: 'end' });
    await c.play({ do: 'open', game: 'cabinet-of-light' }); await c.act('enter'); await solveCabinet(c, 'tubes', 'filters'); for (const [k, i, draft] of CL.plate.slice(0, -1)) await c.act(k, i, draft ? { draft } : {}); await c.act('try', { bench: 'plate', n: 1 }); kept.cabinet = c.snap.view; await c.play({ do: 'save' });
    await c.play({ do: 'open', game: 'lost-city' }); await c.act('begin'); await solveCity(c, 'laboratory'); kept.city = c.snap.view; await c.play({ do: 'save' });
    expect(await code(room(h, { suggest: 'decoherence' }))).toBe('not_allowed'); expect(await code(order(h, (await room(h)).id, { do: 'suggest', game: 'decoherence' }))).toBe('not_allowed'); expect((await overview(h, r.id)).room.suggested).toBeUndefined();
    expect((await report(h, r.id)).games.map(g => g.id)).toEqual(THREE); expect((await overview(h, r.id)).games).toEqual(THREE); expect(Object.keys((await mine(c.who)).best)).toEqual(THREE);
  });
  it('says that the story is closed when somebody turned the switch on too early, and loses nothing', async () => {
    turn('1'); const c = await guest('Early'), was = await everything(); expect(await games(c)).toEqual(FOUR); expect(await code(c.play({ do: 'open', game: II }))).toBe('story_closed');
    const now = await everything(); expect(now.attempts).toBe(was.attempts); await c.play({ do: 'open', game: 'decoherence' }); await c.act('begin'); expect(c.snap.status).toBe('running');
  });
  it('keeps every row on the way there, back and there again, and every save opens where it was', async () => {
    turn('0'); const was = await everything(); expect(Number(was.attempts.split(' ')[0])).toBeGreaterThan(4);
    await migrate(url); expect(await everything()).toEqual(was); await migrate(url, { down: true }); expect(await everything()).toEqual(was); await migrate(url); expect(await everything()).toEqual(was);
    const [t] = await db()`select id from hub.teams where display_name = 'Alone'`, [s] = await db()`select id from hub.sessions where team_id = ${t.id}`, c = new Crew({ kind: 'guest', sessionId: s.id, teamId: t.id, seatId: null, roomId: null }, 'Alone'); await c.beat({ takeOver: true });
    for (const on of ['0', '1']) {
      turn(on); expect(await games(c)).toEqual(on === '1' ? FOUR : THREE); await c.play({ do: 'open', game: 'cabinet-of-light' }); const S = c.snap.view.S; expect(c.snap.view).toEqual(kept.cabinet);
      expect(S.drawers.tubes.open && S.drawers.filters.open && !S.drawers.plate.open).toBe(true); expect(S.drawers.plate.wrong).toEqual([1]); expect((await db()`select debit_ms from hub.attempts where id = ${c.id}`)[0].debit_ms).toBe(15_000); expect(c.snap.clock.leftMs).toBeGreaterThan(880_000 - 60_000);
      await c.play({ do: 'open', game: 'lost-city' }); expect(c.snap.view).toEqual(kept.city);
    }
    const [r] = await db()`select id from hub.rooms limit 1`, rep = await report(h, r.id); expect(rep.games.map(g => g.id)).toEqual(THREE); expect(rep.grid.map(g => [g.name, g.games.map(x => x.status)])).toEqual([['Heron', ['frozen', 'unplayed', 'unplayed']], ['Otter', ['unplayed', 'frozen', 'unplayed']]]);
    expect((await overview(h, r.id)).room).toMatchObject({ changed: false }); expect(await teamResults(h, r.id)).not.toContain(II); expect(unchanged((await db()`select edition from hub.rooms where id = ${r.id}`)[0].edition)).toBe(true);
  });
});

describe('a backup', () => {
  it('holds every row in one file, and puts all of them or none into empty tables', async () => {
    turn(); const file = path.join(tmpdir(), `hub-${randomUUID()}.backup`), was = await everything(), name = `copy_${randomUUID().slice(0, 8)}`, root = postgres(home, { max: 1 }), copy = home.replace(/\/[^/]*$/, `/${name}`); await root.unsafe(`create database ${name}`); await root.end();
    try {
      const rows = await backup(url, file); expect(statSync(file).mode & 0o777).toBe(0o600); expect(rows.attempts).toBe(Number(was.attempts.split(' ')[0])); await expect(backup(url, file)).rejects.toThrow(/exist/);
      await migrate(copy); await migrate(copy, { down: true }); await expect(restore(copy, file)).rejects.toThrow('0003_cabinet_two'); await migrate(copy);
      const half = `${file}.half`; writeFileSync(half, readFileSync(file).subarray(0, 900)); await expect(restore(copy, half)).rejects.toThrow(); rmSync(half);
      expect(await restore(copy, file)).toEqual(rows); await expect(restore(copy, file)).rejects.toThrow('already');
      await closeDb(); process.env.DATABASE_URL = copy; expect(await everything()).toEqual(was);
      // and the evening goes on from there, with every key and every number in its place
      const [s] = await db()`select s.id, s.team_id from hub.sessions s join hub.teams t on t.id = s.team_id where t.display_name = 'Alone'`, c = new Crew({ kind: 'guest', sessionId: s.id, teamId: s.team_id, seatId: null, roomId: null }, 'Alone'); await c.beat({ takeOver: true });
      await c.play({ do: 'open', game: 'lost-city' }); expect(c.snap.view).toEqual(kept.city); const r = await room(h), a = await crew(h, r, 'After'); expect(a.seat).toBeTruthy(); await message(h, r.id, { commandId: randomUUID(), seat: null, text: 'The numbers go on.' }); expect(Number((await db()`select seq from hub.messages order by seq desc limit 1`)[0].seq)).toBeGreaterThan(0);
      const [f] = await db()`select count(*)::int as n from pg_constraint c join pg_namespace n on n.oid = c.connamespace where n.nspname = 'hub' and c.contype = 'f' and c.convalidated`; await closeDb(); process.env.DATABASE_URL = url; const [g] = await db()`select count(*)::int as n from pg_constraint c join pg_namespace n on n.oid = c.connamespace where n.nspname = 'hub' and c.contype = 'f'`; expect(f.n).toBe(g.n);
    } finally { rmSync(file, { force: true }); await closeDb(); process.env.DATABASE_URL = url; }
  });
});

describe('the switch', () => {
  it('is on for a laptop without a setting, and on a site on the internet only when it says so', async () => {
    const was = process.env.NODE_ENV, set = (v: string) => { (process.env as any).NODE_ENV = v; }; const { env } = await import('../server/env'), { local } = env; expect(open()).toEqual(FOUR);
    try { env.local = false; set('production'); expect(open()).toEqual(THREE); for (const v of ['1', 'true', 'ON', ' yes ']) { turn(v); expect(open(), v).toEqual(FOUR); } for (const v of ['0', 'false', 'off', 'no', 'maybe', '']) { turn(v); expect(open(), v).toEqual(THREE); } turn(); env.local = true; expect(open()).toEqual(FOUR); }
    finally { env.local = local; set(was!); }
  });
  it('takes nothing from a team that is inside when it is turned off', async () => {
    const r = await room(h, { mode: 'competition', ranking: true }), a = await crew(h, r, 'Inside'), b = await crew(h, r, 'Outside'), c = await crew(h, r, 'Looked in'); expect(r).toBeTruthy(); await order(h, r.id, { do: 'start' });
    await a.play({ do: 'open', game: II }); await a.act('enter'); await solveCabinetTwo(a, 'helium', 'lens'); await a.play({ do: 'save' }); await c.play({ do: 'open', game: II });
    turn('0'); expect(await games(a)).toEqual(FOUR); expect(await games(b)).toEqual(THREE); expect(await games(c)).toEqual(THREE);
    expect(await code(b.play({ do: 'open', game: II }))).toBe('story_closed'); expect(await code(c.play({ do: 'open', game: II }))).toBe('story_closed'); expect(await code(c.act('enter'))).toBe('story_closed');
    const p = await preview(h, r.id, { seats: 'all' }); expect(p.items.map((i: any) => i.name).sort()).toEqual(['Inside', 'Looked in', 'Outside']);
    await a.play({ do: 'open', game: II }); expect(Object.entries(a.snap.view.S.drawers).filter(([, d]: any) => d.open).map(([k]) => k).sort()).toEqual(['helium', 'lens']); await askHint(a.who, a.hand, a.id, { actionId: randomUUID(), quote: a.snap.hint.quote }); await a.beat(); await solveCabinetTwo(a, 'dg', 'photo', 'cabinet'); expect(a.snap.status).toBe('finished');
    const o = await overview(h, r.id); expect(o.games).toEqual(FOUR); expect((await detail(h, r.id, a.seat)) as any).toBeTruthy(); const { key } = (await displayLink(h, r.id, true)) as any, wall = await display(await displayOf(await openDisplay(key))); expect(wall.games).toEqual(FOUR);
    await order(h, r.id, { do: 'end' }); const rep = await report(h, r.id); expect(rep.grid.find(g => g.name === 'Inside')!.games.map(g => g.status)).toEqual(['unplayed', 'finished', 'unplayed', 'unplayed']); expect(rep.standings.map(s => s.game)).toEqual([II]); expect(await teamResults(h, r.id)).toMatch(/Inside,5,cabinet-of-light-ii,The Cabinet of Light II.*on_time,yes/); expect(await stageVisits(h, r.id)).toContain(`,${II},`);
  });
  it('is suggested to nobody while it is closed', async () => {
    const r = await room(h, { suggest: II }), a = await crew(h, r, 'Listener'); expect((await a.beat()).room!.suggested).toBe(II); turn('0'); expect((await a.beat()).room!.suggested).toBe(null);
    expect(await code(room(h, { suggest: II }))).toBe('story_closed'); expect(await code(order(h, r.id, { do: 'suggest', game: II }))).toBe('story_closed'); await order(h, r.id, { do: 'suggest', game: 'decoherence' }); expect((await a.beat()).room!.suggested).toBe('decoherence');
  });
  it('lets a guest end a run and read it with the switch off, but not begin another', async () => {
    const c = await guest('Late'); await c.play({ do: 'open', game: II }); await c.act('enter'); await passAlone(c, 120_000); await solveCabinetTwo(c, 'dg', 'helium', 'photo'); await c.play({ do: 'save' }); turn('0');
    await c.play({ do: 'open', game: II }); await solveCabinetTwo(c, 'lens', 'cabinet'); expect(c.snap.status).toBe('finished'); const m = await mine(c.who); expect(m.runs.map(r => r.game)).toEqual([II]); expect(m.best[II]).toBeGreaterThanOrEqual(120_000);
    const card = (await c.beat({ cards: true })).cards!.find(x => x.game === II)!; expect(card.status).toBe('finished'); expect(card.can).not.toContain('replay'); expect(await code(c.play({ do: 'replay', game: II }))).toBe('story_closed');
    turn('1'); await c.play({ do: 'replay', game: II }); expect(c.snap.status).toBe('ready');
  });
  it('will not undo the step of the database while there are runs of the new story', async () => {
    const was = await everything(); await expect(migrate(url, { down: true })).rejects.toThrow(/CABINET_II_ENABLED/); expect(await everything()).toEqual(was); const [{ n }] = await db()`select count(*)::int as n from public.hub_migrations`; expect(n).toBe(3);
  });
});
