// One request, one locked scene. The order of the locks is always the same: room, team, run. Actions share the room's row and the
// host's controls take it alone, so a pause, an end and a move always happen one after another and everybody agrees on the order.
import { axis, roomDue, roomLive } from '../lib/clock';
import { expire, isOpen, settle, store, type Attempt, type Room, type Team } from './attempts';
import type { TeamWho } from './auth';
import { clockNow, tx, type Tx } from './db';
import { fail } from './errors';

export type Seat = { id: string; room_id: string; team_id: string | null; name: string; name_key: string; group_size: number | null; status: 'reserved' | 'pending' | 'admitted' | 'denied' | 'removed' | 'expired'; ready: boolean; requested_at: Date; admitted_at: Date | null };
export type Scene = { t: Tx; now: Date; room: Room | null; seat: Seat | null; team: Team; attempt: Attempt | null; at: (a: Attempt) => number };

/** Ends a room once. Every open run is frozen as it stood at that moment, and a second call changes nothing. */
export async function finalise(t: Tx, room: Room, reason: string, now: Date): Promise<number> {
  if (room.status === 'ended' || room.status === 'archived') return 0;
  const over = roomDue(room, now) && room.live_since ? room.live_ms + (now.getTime() - room.live_since.getTime()) - (room.window_ms + room.extension_ms) : 0, end = new Date(now.getTime() - Math.max(0, over)), live = roomLive(room, end);
  let frozen = 0;
  for (const row of await t`select * from hub.attempts where room_id = ${room.id} and status in ('ready', 'running', 'saved') order by id for update`) {
    const a = row as unknown as Attempt;
    if (!a.started_at) { await t`update hub.attempts set status = 'abandoned', finished_at = ${end} where id = ${a.id}`; continue; }
    if (!(await expire(t, a, live, end))) { await settle(t, a, 'frozen', live, end); a.revision++; frozen++; }
    await store(t, a);
  }
  await t`update hub.pauses set ended_at = ${end} where room_id = ${room.id} and ended_at is null`;
  await t`update hub.help_requests set status = 'withdrawn', closed_at = ${end} where room_id = ${room.id} and status in ('open', 'acknowledged')`;
  await t`update hub.hint_deliveries set expired_at = ${end} where room_id = ${room.id} and displayed_at is null and expired_at is null`;
  await t`update hub.hint_previews set expires_at = ${end} where room_id = ${room.id} and expires_at > ${end}`;
  await t`update hub.seats set status = 'expired', closed_at = ${end}, seat_code_hash = null, transfer_hash = null where room_id = ${room.id} and status in ('reserved', 'pending')`;
  await t`update hub.rooms set status = 'ended', live_ms = ${Math.round(live)}, live_since = null, ended_at = ${end}, end_reason = ${reason}, admissions_open = false, code = null, revision = revision + 1 where id = ${room.id}`;
  await t`insert into hub.audit (room_id, actor, action, reason, detail) values (${room.id}, ${reason === 'time' ? 'clock' : 'host'}, 'end', ${reason}, ${t.json({ frozen } as never)})`;
  return frozen;
}
/** Nobody has to be watching when the time is up. Whoever looks next finds the room closed at the right moment. */
export async function closeIfDue(roomId: string) {
  await tx(async t => {
    const [r] = await t`select * from hub.rooms where id = ${roomId} for update`, now = await clockNow(t);
    if (r && roomDue(r as unknown as Room, now)) await finalise(t, r as unknown as Room, 'time', now);
  });
}

const DUE = Symbol('due');
export async function scene<T>(who: TeamWho, fn: (s: Scene) => Promise<T>, o: { waiting?: boolean } = {}): Promise<T> {
  for (let go = 0; go < 3; go++) {
    const r = await tx(async t => {
      const room = who.roomId ? ((await t`select * from hub.rooms where id = ${who.roomId} for share`)[0] as unknown as Room) : null;
      const [team] = (await t`select * from hub.teams where id = ${who.teamId} for update`) as unknown as Team[];
      if (!team) return fail('signed_out');
      const seat = who.seatId ? ((await t`select * from hub.seats where id = ${who.seatId}`)[0] as unknown as Seat) : null;
      const now = await clockNow(t);
      if (room && roomDue(room, now)) return DUE;
      if (seat && seat.status !== 'admitted' && !o.waiting) return fail('forbidden');
      const attempt = team.active_attempt_id ? ((await t`select * from hub.attempts where id = ${team.active_attempt_id} for update`)[0] as unknown as Attempt) ?? null : null;
      return fn({ t, now, room, seat, team, attempt, at: a => (a.room_id && room ? axis(room, now) : now.getTime()) });
    });
    if (r !== DUE) return r as T;
    await closeIfDue(who.roomId!);
  }
  return fail('server');
}

// ---------- which tab is in charge ----------
export type Hand = { tab: string; generation: number };
const LEASE = 15_000;
export const inCharge = (team: Team, hand: Hand, now: Date) => team.controller_generation === hand.generation && team.controller_tab === hand.tab;
export const free = (team: Team, now: Date) => !team.controller_tab || !team.controller_until || team.controller_until < now;
export function mustLead(s: Scene, hand: Hand) { if (!inCharge(s.team, hand, s.now)) fail('read_only', { generation: s.team.controller_generation }); }
export async function renew(s: Scene, tab: string) { await s.t`update hub.teams set controller_tab = ${tab}, controller_until = ${new Date(s.now.getTime() + LEASE)}, last_seen = ${s.now} where id = ${s.team.id}`; }
/** A run in a room can only move while the room is live. */
export function mustBeLive(s: Scene, a: Attempt | null) {
  if (!s.room || (a && !a.room_id)) return;
  if (s.room.status === 'lobby') fail('room_not_live');
  if (s.room.status === 'paused') fail('room_paused');
  if (s.room.status !== 'live') fail('room_ended');
}
export { isOpen };
