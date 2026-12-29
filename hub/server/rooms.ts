// Rooms and seats: making one, letting teams in, moving a seat to another laptop, and the clock that everybody shares.
import { cleanName, nameKey } from '../lib/names';
import { roomDue, roomLeft, roomLive } from '../lib/clock';
import type { Room } from './attempts';
import { openSession, type HostWho, type TeamWho } from './auth';
import { clockNow, db, json, tx, type Tx } from './db';
import { fail } from './errors';
import { edition, honourSystem, open } from './rules';
import type { GameId } from './rules/types';
import { closeIfDue, finalise, type Seat } from './scene';
import { hash, spoken, tidyCode } from './secrets';

export const CODE_MINUTES = 180, TRANSFER_MINUTES = 10, SEAT_HOURS = 24;
export type NewRoom = { label: string; mode: 'festival' | 'competition'; capacity: number; minutes: number; approval: 'open' | 'approval' | 'seat_code'; paper: 'printed' | 'digital'; ranking: boolean; display: { names: boolean; progress: boolean }; hints: { scheduled: 'off' | 'suggest' | 'automatic'; cooldownSeconds: number }; retentionDays: number; suggest?: GameId | null };

const audit = (t: Tx, room: string, host: string, action: string, o: { reason?: string; seats?: string[]; detail?: unknown } = {}) => t`insert into hub.audit (room_id, actor, host_id, action, reason, seat_ids, detail) values (${room}, 'host', ${host}, ${action}, ${o.reason ?? ''}, ${o.seats ?? []}::uuid[], ${json(t, o.detail ?? {})})`;
async function newCode(t: Tx) { for (;;) { const c = spoken(6); if (!(await t`select 1 from hub.rooms where code = ${c}`).length) return c; } }
/** The room, with its row locked, for the one host who owns it. Anybody else hears that there is no such room. */
async function own<T>(host: HostWho, id: string, fn: (t: Tx, r: Room, now: Date) => Promise<T>): Promise<T> {
  await closeIfDue(id);
  return tx(async t => {
    const [r] = (await t`select * from hub.rooms where id = ${id} and host_id = ${host.hostId} for update`) as unknown as Room[];
    if (!r) return fail('not_found');
    return fn(t, r, await clockNow(t));
  });
}

/** A story that the host suggests. It is one line on the pages of the teams, and every other story stays open to them. */
async function suggest(t: Tx, r: Pick<Room, 'id' | 'suggested'>, game: GameId | null) {
  if (r.suggested === undefined) fail('not_allowed');
  if (game && !open().includes(game)) fail('story_closed');
  await t`update hub.rooms set suggested = ${game} where id = ${r.id}`;
}
export async function createRoom(host: HostWho, n: NewRoom) {
  return tx(async t => {
    const code = await newCode(t);
    const [r] = await t`insert into hub.rooms (host_id, label, mode, capacity, window_ms, code, code_expires_at, approval, paper_edition, edition, honour_system, ranking, display_policy, hint_policy, retention_days)
      values (${host.hostId}, ${n.label}, ${n.mode}, ${n.capacity}, ${n.minutes * 60_000}, ${code}, now() + make_interval(mins => ${CODE_MINUTES}), ${n.approval}, ${n.paper}, ${edition()}, ${honourSystem()}, ${n.ranking && n.mode === 'competition'}, ${json(t, n.display)}, ${json(t, n.hints)}, ${n.retentionDays}) returning *`;
    if (n.suggest) await suggest(t, r as unknown as Room, n.suggest);
    await audit(t, r.id, host.hostId, 'create', { detail: n });
    return { id: r.id as string, code, codeExpiresAt: r.code_expires_at as Date };
  });
}

// ---------- coming in ----------
const taken = async (t: Tx, room: string) => (await t`select count(*) as n from hub.seats where room_id = ${room} and status in ('admitted', 'reserved')`)[0].n as number;
export type Joined = { token: string; status: 'pending' | 'admitted'; label: string };
/** from is whoever sits at this laptop already. */
export async function join(i: { code: string; name: string; size: number | null; seatCode: string | null; from?: TeamWho | null }): Promise<Joined> {
  const code = tidyCode(i.code), [found] = await db()`select id from hub.rooms where code = ${code}`;
  if (!found) return fail('code_unknown');
  await closeIfDue(found.id);
  return tx(async t => {
    const [r] = (await t`select * from hub.rooms where id = ${found.id} for update`) as unknown as Room[], now = await clockNow(t);
    if (r.status === 'ended' || r.status === 'archived') fail('room_ended');
    if (r.code !== code) fail('code_unknown');
    if (!r.code_expires_at || r.code_expires_at < now) fail('code_expired');
    if (r.roster_locked) fail('room_locked');
    if (!r.admissions_open) fail('room_closed');
    await dropOld(t, r.id);
    // a laptop that comes in again before the start gives its old seat back, so a name can be put right and nobody counts twice
    if (r.status === 'lobby' && i.from?.seatId && i.from.roomId === r.id) {
      await t`update hub.seats set status = 'expired', closed_at = ${now}, admitted_at = null, transfer_hash = null where id = ${i.from.seatId} and status in ('pending', 'admitted')`;
      await t`update hub.sessions set revoked_at = now(), revoked_why = 'signed_out' where seat_id = ${i.from.seatId} and revoked_at is null`;
    }
    const enter = async (seatId: string, name: string, status: 'pending' | 'admitted'): Promise<Joined> => {
      const [team] = await t`insert into hub.teams (kind, display_name, group_size) values ('event', ${name}, ${i.size}) returning id`;
      await t`update hub.seats set team_id = ${team.id}, group_size = ${i.size}, status = ${status}, seat_code_hash = null, admitted_at = ${status === 'admitted' ? now : null} where id = ${seatId}`;
      return { token: await openSession(t, { kind: 'seat', teamId: team.id, seatId, roomId: r.id, hours: SEAT_HOURS }), status, label: r.label };
    };
    if (i.seatCode) {
      const [seat] = await t`select * from hub.seats where room_id = ${r.id} and seat_code_hash = ${hash(tidyCode(i.seatCode))} and status = 'reserved' for update`;
      return seat ? enter(seat.id, seat.name, 'admitted') : fail('seat_code_bad');
    }
    if (r.approval === 'seat_code') fail('seat_code_needed');
    const name = cleanName(i.name) ?? fail('name_bad');
    if ((await taken(t, r.id)) >= r.capacity) fail('room_full');
    if ((await t`select count(*) as n from hub.seats where room_id = ${r.id} and status = 'pending'`)[0].n >= 30) fail('room_full');
    if ((await t`select 1 from hub.seats where room_id = ${r.id} and name_key = ${nameKey(name)} and status in ('reserved', 'pending', 'admitted')`).length) fail('name_taken');
    const [seat] = await t`insert into hub.seats (room_id, name, name_key, status) values (${r.id}, ${name}, ${nameKey(name)}, 'pending') returning id`;
    return enter(seat.id, name, r.approval === 'open' ? 'admitted' : 'pending');
  });
}
/** Somebody who knocked and went away does not keep a name for ever. */
const dropOld = (t: Tx, room: string) => t`update hub.seats s set status = 'expired', closed_at = now() from hub.teams m where m.id = s.team_id and s.room_id = ${room} and s.status = 'pending' and s.requested_at < now() - interval '20 minutes' and coalesce(m.last_seen, s.requested_at) < now() - interval '5 minutes'`;

/** Moves a seat to the device that has the moving code. The old device is out before the new one is in. */
export async function claim(code: string): Promise<{ token: string }> {
  return tx(async t => {
    const [seat] = await t`select * from hub.seats where transfer_hash = ${hash(tidyCode(code))} and transfer_expires_at > now() and status = 'admitted' for update`;
    if (!seat) return fail('transfer_bad');
    await t`update hub.seats set transfer_hash = null, transfer_expires_at = null where id = ${seat.id}`;
    await t`update hub.sessions set revoked_at = now(), revoked_why = 'moved' where seat_id = ${seat.id} and revoked_at is null`;
    await t`update hub.teams set controller_tab = null, controller_until = null, controller_generation = controller_generation + 1 where id = ${seat.team_id}`;
    await t`insert into hub.audit (room_id, actor, action, seat_ids) values (${seat.room_id}, 'team', 'seat moved', ${[seat.id]}::uuid[])`;
    return { token: await openSession(t, { kind: 'seat', teamId: seat.team_id, seatId: seat.id, roomId: seat.room_id, hours: SEAT_HOURS }) };
  });
}

// ---------- the list of teams ----------
export type RosterDo = { do: 'admit' | 'deny' | 'remove' | 'transfer'; seat: string } | { do: 'reserve'; names: string[] } | { do: 'admissions'; open: boolean } | { do: 'lock'; on: boolean } | { do: 'rotate' };
export const roster = (host: HostWho, id: string, w: RosterDo) => own(host, id, async (t, r, now) => {
  if (r.status === 'ended' || r.status === 'archived') fail('room_ended');
  const bump = () => t`update hub.rooms set revision = revision + 1 where id = ${r.id}`;
  if ('seat' in w) {
    const [seat] = (await t`select * from hub.seats where id = ${w.seat} and room_id = ${r.id} for update`) as unknown as Seat[];
    if (!seat) return fail('not_found');
    if (w.do === 'admit') {
      if (seat.status === 'admitted') return {};
      if (seat.status !== 'pending') fail('stale');
      if ((await taken(t, r.id)) >= r.capacity) fail('room_full');
      await t`update hub.seats set status = 'admitted', admitted_at = ${now} where id = ${seat.id}`;
    } else if (w.do === 'transfer') {
      if (seat.status !== 'admitted') fail('stale');
      const code = spoken(8);
      await t`update hub.seats set transfer_hash = ${hash(code)}, transfer_expires_at = now() + make_interval(mins => ${TRANSFER_MINUTES}) where id = ${seat.id}`;
      await audit(t, r.id, host.hostId, 'transfer code', { seats: [seat.id] });
      return { code, minutes: TRANSFER_MINUTES };
    } else {
      if (!['pending', 'admitted', 'reserved'].includes(seat.status)) return {};
      // the runs stay. A removed team is out of the room, and what it did is still in the report
      const runs = await t`select * from hub.attempts where team_id = ${seat.team_id} and room_id = ${r.id} and status in ('ready', 'running', 'saved') for update`;
      if (runs.length) { const { settle, store } = await import('./attempts'); for (const a of runs as any[]) if (a.started_at) { await settle(t, a, 'frozen', roomLive(r, now), now); a.revision++; await store(t, a); } else await t`update hub.attempts set status = 'abandoned' where id = ${a.id}`; }
      await t`update hub.seats set status = ${w.do === 'deny' ? 'denied' : 'removed'}, closed_at = ${now}, seat_code_hash = null, transfer_hash = null where id = ${seat.id}`;
      await t`update hub.help_requests set status = 'withdrawn', closed_at = ${now} where seat_id = ${seat.id} and status in ('open', 'acknowledged')`;
      if (w.do === 'remove') await t`update hub.sessions set revoked_at = now(), revoked_why = 'removed' where seat_id = ${seat.id} and revoked_at is null`;
    }
    await audit(t, r.id, host.hostId, w.do, { seats: [seat.id] });
    return {};
  }
  if (w.do === 'reserve') {
    const made: { name: string; code: string }[] = [];
    for (const raw of w.names) {
      const name = cleanName(raw) ?? fail('name_bad', { name: raw });
      if ((await taken(t, r.id)) >= r.capacity) fail('room_full');
      if ((await t`select 1 from hub.seats where room_id = ${r.id} and name_key = ${nameKey(name)} and status in ('reserved', 'pending', 'admitted')`).length) fail('name_taken', { name });
      const code = spoken(6);
      await t`insert into hub.seats (room_id, name, name_key, status, seat_code_hash) values (${r.id}, ${name}, ${nameKey(name)}, 'reserved', ${hash(code)})`;
      made.push({ name, code });
    }
    await audit(t, r.id, host.hostId, 'reserve', { detail: { count: made.length } });
    return { seats: made };
  }
  if (w.do === 'admissions') await t`update hub.rooms set admissions_open = ${w.open}, revision = revision + 1 where id = ${r.id}`;
  else if (w.do === 'lock') await t`update hub.rooms set roster_locked = ${w.on}, revision = revision + 1 where id = ${r.id}`;
  else { await t`update hub.rooms set code = ${await newCode(t)}, code_expires_at = now() + make_interval(mins => ${CODE_MINUTES}) where id = ${r.id}`; await bump(); }
  await audit(t, r.id, host.hostId, w.do === 'admissions' ? (w.open ? 'open doors' : 'close doors') : w.do === 'lock' ? (w.on ? 'lock' : 'unlock') : 'new code');
  return {};
});

// ---------- the clock everybody shares ----------
export type ControlDo = { do: 'start' | 'pause' | 'resume' | 'archive'; revision: number; reason?: string } | { do: 'end'; revision: number } | { do: 'extend'; revision: number; minutes: number; reason: string } | { do: 'outage'; revision: number; from: string; to: string; reason: string } | { do: 'suggest'; revision: number; game: GameId | null };
export const control = (host: HostWho, id: string, w: ControlDo) => own(host, id, async (t, r, now) => {
  // An order that was given while looking at an older room is refused, whatever it says
  if (w.revision !== r.revision) fail('stale', { revision: r.revision, status: r.status });
  const need = (...st: string[]) => { if (!st.includes(r.status)) fail(r.status === 'ended' || r.status === 'archived' ? 'room_ended' : 'not_allowed'); };
  let frozen: number | undefined;
  if (w.do === 'start') {
    need('lobby');
    if (!(await t`select 1 from hub.seats where room_id = ${r.id} and status = 'admitted' limit 1`).length) fail('not_allowed');
    // the versions are fixed here. Whatever was put on the server while the room was waiting counts, and nothing that comes later
    await t`update hub.rooms set status = 'live', started_at = ${now}, live_since = ${now}, edition = ${edition()}, honour_system = ${honourSystem()} where id = ${r.id}`;
    await t`update hub.teams set view = 'choosing' where id in (select team_id from hub.seats where room_id = ${r.id} and status = 'admitted') and view = 'lobby'`;
  } else if (w.do === 'pause') {
    need('live');
    await t`update hub.rooms set status = 'paused', live_ms = ${Math.round(roomLive(r, now))}, live_since = null where id = ${r.id}`;
    await t`insert into hub.pauses (room_id, started_at, reason) values (${r.id}, ${now}, ${w.reason ?? ''})`;
  } else if (w.do === 'resume') {
    need('paused');
    await t`update hub.rooms set status = 'live', live_since = ${now} where id = ${r.id}`;
    await t`update hub.pauses set ended_at = ${now} where room_id = ${r.id} and ended_at is null`;
  } else if (w.do === 'extend') { need('lobby', 'live', 'paused'); await t`update hub.rooms set extension_ms = extension_ms + ${w.minutes * 60_000} where id = ${r.id}`; }
  else if (w.do === 'suggest') { need('lobby', 'live', 'paused'); await suggest(t, r, w.game); }
  else if (w.do === 'end') { need('live', 'paused'); frozen = await finalise(t, r, 'host', now); }
  else if (w.do === 'archive') { need('ended', 'lobby'); await t`update hub.rooms set status = 'archived', code = null, admissions_open = false, ended_at = coalesce(ended_at, ${now}) where id = ${r.id}`; }
  else if (w.do === 'outage') {
    // The server did not notice the outage itself. A person says when it was, and the runs it touched are marked for a second look.
    need('live', 'paused');
    const from = new Date(w.from), to = new Date(w.to);
    if (!(from < to) || to > now || !r.started_at || from < r.started_at) fail('bad_input');
    if ((await t`select 1 from hub.outages where room_id = ${r.id} and from_at < ${to} and to_at > ${from}`).length) fail('overlap');
    const [{ paused }] = await t`select coalesce(sum(extract(epoch from (least(coalesce(ended_at, ${now}::timestamptz), ${to}::timestamptz) - greatest(started_at, ${from}::timestamptz))) * 1000) filter (where started_at < ${to}::timestamptz and coalesce(ended_at, ${now}::timestamptz) > ${from}::timestamptz), 0)::bigint as paused from hub.pauses where room_id = ${r.id}`;
    const credit = Math.max(0, to.getTime() - from.getTime() - paused);
    await t`insert into hub.outages (room_id, from_at, to_at, credited_ms, reason, host_id) values (${r.id}, ${from}, ${to}, ${credit}, ${w.reason}, ${host.hostId})`;
    await t`update hub.rooms set extension_ms = extension_ms + ${credit} where id = ${r.id}`;
    await t`update hub.attempts set provisional = true where room_id = ${r.id} and started_at < ${to} and (finished_at is null or finished_at > ${from})`;
  }
  if (w.do !== 'end') { await t`update hub.rooms set revision = revision + 1 where id = ${r.id}`; await audit(t, r.id, host.hostId, w.do, { reason: 'reason' in w ? (w.reason ?? '') : '', detail: 'minutes' in w ? { minutes: w.minutes } : 'game' in w ? { game: w.game } : {} }); }
  const [f] = (await t`select * from hub.rooms where id = ${r.id}`) as unknown as Room[];
  return { revision: f.revision, status: f.status, leftMs: Math.round(roomLeft(f, now)), serverTime: now.toISOString(), ...(frozen != null ? { frozen } : {}) };
});

// ---------- the projector ----------
export const displayLink = (host: HostWho, id: string, on: boolean) => own(host, id, async (t, r) => {
  await t`update hub.display_links set revoked_at = now() where room_id = ${r.id} and revoked_at is null`;
  await t`update hub.sessions set revoked_at = now(), revoked_why = 'signed_out' where room_id = ${r.id} and kind = 'display' and revoked_at is null`;
  await audit(t, r.id, host.hostId, on ? 'projector on' : 'projector off');
  if (!on) return {};
  const key = spoken(24);
  await t`insert into hub.display_links (room_id, token_hash, expires_at) values (${r.id}, ${hash(key)}, now() + interval '12 hours')`;
  return { key };
});
export async function openDisplay(key: string): Promise<string> {
  return tx(async t => {
    const [l] = await t`select * from hub.display_links where token_hash = ${hash(tidyCode(key))} and revoked_at is null and expires_at > now()`;
    return l ? openSession(t, { kind: 'display', roomId: l.room_id, hours: 12 }) : fail('signed_out');
  });
}
export { roomDue };
