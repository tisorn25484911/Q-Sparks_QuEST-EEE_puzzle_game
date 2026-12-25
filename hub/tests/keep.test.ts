// What is kept, for how long, and what goes when its day has come.
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { line } from '../scripts/lib/line.mjs';
import { closeDb, db } from '../server/db';
import { guestOf, longer, openSession, teamOf, type HostWho } from '../server/auth';
import { byAccount, byKeepCode, keepCode, link, newGuest, purge } from '../server/people';
import { mine } from '../server/reports';
import { crew, guest, host, order, room, solve } from './lib/stage';

let h: HostWho;
beforeAll(async () => { h = await host(); return closeDbLater; });
const closeDbLater = async () => { await closeDb(); };
const ago = (days: number) => db()`now() - make_interval(days => ${days})`, count = async (what: 'rooms' | 'teams' | 'actions' | 'seats' | 'attempts', id: string) => { const t = db(); const [r] = what === 'rooms' ? await t`select count(*) as n from hub.rooms where id = ${id}` : what === 'teams' ? await t`select count(*) as n from hub.teams where id = ${id}` : what === 'seats' ? await t`select count(*) as n from hub.seats where room_id = ${id}` : what === 'attempts' ? await t`select count(*) as n from hub.attempts where team_id = ${id}` : await t`select count(*) as n from hub.actions a join hub.attempts x on x.id = a.attempt_id where x.team_id = ${id}`; return r.n as number; };
const over = async (mail?: string) => { const r = await room(h), a = await crew(h, r, 'Plover'), b = await crew(h, r, 'Curlew'); await order(h, r.id, { do: 'start' }); for (const c of [a, b]) { await c.play({ do: 'open', game: 'decoherence' }); await c.act('begin'); await solve(c, 'storage'); } if (mail) await link(a.who, mail, '424242'); await order(h, r.id, { do: 'end' }); return { r, a, b }; };

describe('what a room leaves behind', () => {
  it('is all still there on the last day, and gone on the next one', async () => {
    const { r, a, b } = await over(); await db()`update hub.rooms set ended_at = ${ago(29)} where id = ${r.id}`; await purge(); expect(await count('rooms', r.id)).toBe(1); expect((await mine(a.who)).runs).toHaveLength(1);
    await db()`update hub.rooms set ended_at = ${ago(31)} where id = ${r.id}`; const [{ n: before }] = await db()`select count(*) as n from hub.purges`; await purge();
    for (const [what, id] of [['rooms', r.id], ['seats', r.id], ['teams', a.who.teamId], ['teams', b.who.teamId], ['actions', a.who.teamId], ['attempts', b.who.teamId]] as const) expect(await count(what, id), what).toBe(0);
    const [{ n: after }] = await db()`select count(*) as n from hub.purges`; expect(after).toBe(before + 1);
  });
  it('leaves the results with a team that asked for it, and not the log of what it did', async () => {
    const mail = 'plover@example.test', { r, a, b } = await over(mail), had = (await mine(a.who)).runs[0]; await db()`update hub.rooms set ended_at = ${ago(31)} where id = ${r.id}`; await purge();
    expect(await count('teams', b.who.teamId)).toBe(0); expect(await count('actions', a.who.teamId)).toBe(0); expect(await count('attempts', a.who.teamId)).toBe(1);
    const back = await teamOf(await byAccount(mail, '424242')), [run] = (await mine(back)).runs; expect(run).toMatchObject({ kind: 'official', game: 'decoherence', result: had.result, debitMs: had.debitMs }); expect(run.visits.map(v => v.stage)).toEqual(had.visits.map(v => v.stage));
    // a year without a visit, and the account is forgotten too
    await db()`update hub.teams set last_seen = ${ago(364)}, created_at = ${ago(400)} where owner_ref is not null`; await purge(); expect(await count('teams', a.who.teamId)).toBe(1);
    await db()`update hub.teams set last_seen = ${ago(366)} where owner_ref is not null`; await purge(); expect(await count('teams', a.who.teamId)).toBe(0); expect(await count('teams', back.teamId)).toBe(0);
  });
  it('goes as well when a room was opened and forgotten, but never while it may still be waited for', async () => {
    const early = await room(h, { retentionDays: 1 }), lost = await room(h, { retentionDays: 1 }); await db()`update hub.rooms set created_at = ${ago(9)} where id = ${early.id}`; await db()`update hub.rooms set created_at = ${ago(31)} where id = ${lost.id}`; await purge();
    expect(await count('rooms', early.id)).toBe(1); expect(await count('rooms', lost.id)).toBe(0);
  });
});
describe('an explorer', () => {
  it('is kept for thirty days after the last visit, and every visit counts', async () => {
    const raw = await newGuest('Sandpiper'), who = await teamOf(raw); expect(await longer(raw, 30)).toBe(false);   // it is as fresh as it can be
    await db()`update hub.sessions set expires_at = now() + interval '3 days' where id = ${who.sessionId}`; expect(await longer(raw, 30)).toBe(true); expect(await longer(raw, 30)).toBe(false);
    const [s] = await db()`select expires_at > now() + interval '29 days' as far from hub.sessions where id = ${who.sessionId}`; expect(s.far).toBe(true);
    await db()`update hub.teams set last_seen = ${ago(29)}, created_at = ${ago(90)} where id = ${who.teamId}`; await purge(); expect(await count('teams', who.teamId)).toBe(1);
    await db()`update hub.teams set last_seen = ${ago(31)} where id = ${who.teamId}`; await purge(); expect(await count('teams', who.teamId)).toBe(0); expect(await guestOf(raw)).toBeNull();
  });
  it('does not lengthen a session that is over, or one that belongs to a seat', async () => {
    const raw = await newGuest('Dunlin'), who = await teamOf(raw); await db()`update hub.sessions set expires_at = now() - interval '1 minute' where id = ${who.sessionId}`; expect(await longer(raw, 30)).toBe(false);
    const r = await room(h), c = await crew(h, r, 'Knot'), seat = await openSession(db(), { kind: 'seat', teamId: c.who.teamId, seatId: c.who.seatId!, roomId: r.id, hours: 24 }); expect(await longer(seat, 30)).toBe(false);
  });
  it('has one code for good, and nobody else’s code opens the door', async () => {
    const c = await guest('Turnstone'), { code } = await keepCode(c.who); expect((await keepCode(c.who)).code).toBe(code); expect((await teamOf(await byKeepCode(` ${code.toLowerCase()} `))).teamId).toBe(c.who.teamId); await expect(byKeepCode('AAAA AAAA AAAA')).rejects.toMatchObject({ code: 'keep_bad' });
  });
});
describe('somebody who wants to be deleted now', () => {
  // the lines are read from the paper, so what stands there is what was tested
  const [forRoom, forPerson] = readFileSync('docs/release.md', 'utf8').split('```sql\n')[1].split('```')[0].split('\n').filter(l => l.startsWith('update')), run = async (sql: string, id: string) => { await db().unsafe(sql.replaceAll('…', id)); await purge(); };
  it('is gone after the lines in docs/release.md, and nobody else is', async () => {
    const one = await over(), other = await over(); await run(forRoom, one.r.id); expect(await count('rooms', one.r.id)).toBe(0); expect(await count('teams', one.a.who.teamId)).toBe(0); expect(await count('rooms', other.r.id)).toBe(1);
    const lone = await guest('Godwit'), near = await guest('Dotterel'); await run(forPerson, lone.who.teamId); expect(await count('teams', lone.who.teamId)).toBe(0); expect(await count('teams', near.who.teamId)).toBe(1);
  });
  it('is gone with everything that a linked address had kept', async () => {
    const mail = 'godwit@example.test', { r, a } = await over(mail); await db()`update hub.rooms set ended_at = ${ago(31)} where id = ${r.id}`; await purge(); expect(await count('teams', a.who.teamId)).toBe(1);
    const back = await teamOf(await byAccount(mail, '424242')); await run(forPerson, back.teamId); expect(await count('teams', back.teamId)).toBe(0); expect(await count('teams', a.who.teamId)).toBe(0); expect(await count('attempts', a.who.teamId)).toBe(0);
  });
});
describe('the line to the database', () => {
  it('is encrypted as soon as it leaves the laptop', () => {
    expect(line('postgres://hub:x@127.0.0.1:54329/hub')).toEqual({}); expect(line('postgres://hub:x@localhost/hub')).toEqual({});
    for (const end of ['', '?sslmode=disable', '?sslmode=prefer', '?application_name=hub']) expect(line(`postgresql://postgres.abc:x@db.example.com:6543/postgres${end}`)).toEqual({ ssl: 'require' });
    expect(line('postgresql://postgres.abc:x@db.example.com:6543/postgres?sslmode=verify-full')).toEqual({}); expect(line('postgres://localhost:x@db.example.com/hub')).toEqual({ ssl: 'require' });
  });
});
