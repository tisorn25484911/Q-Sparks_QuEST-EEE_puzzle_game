// All the arithmetic of time, with no database and no page in it.
//
// A room has a time of its own: the milliseconds it has been running, without its pauses. Everything that happens in a room is
// measured in that time, so a pause stops every clock at once and nothing has to be added up afterwards. Outside a room the
// same sums run on the wall clock.
export type RoomClock = { status: string; window_ms: number; extension_ms: number; live_ms: number; live_since: Date | null };
export type MissionClock = { limit_ms: number; used_ms: number; used_from: number | null; debit_ms: number };

export const roomLength = (r: RoomClock) => r.window_ms + r.extension_ms;
/** Unpaused time behind the room. It never goes past the end of the window. */
export const roomLive = (r: RoomClock, now: Date) => Math.min(roomLength(r), r.live_ms + (r.live_since ? Math.max(0, now.getTime() - r.live_since.getTime()) : 0));
export const roomLeft = (r: RoomClock, now: Date) => roomLength(r) - roomLive(r, now);
export const roomDue = (r: RoomClock, now: Date) => (r.status === 'live' || r.status === 'paused') && roomLeft(r, now) <= 0;
/** The time that a run is measured in: the room's own, or the wall clock for somebody who plays without a room. */
export const axis = (r: RoomClock | null, now: Date) => (r ? roomLive(r, now) : now.getTime());

export const span = (acc: number, from: number | null, at: number) => acc + (from == null ? 0 : Math.max(0, at - from));
/** Mission time used: what has run, and what was charged. Charges are added here and nowhere else. */
export const missionUsed = (m: MissionClock, at: number) => span(m.used_ms, m.used_from, at) + m.debit_ms;
export const missionLeft = (m: MissionClock, at: number) => m.limit_ms - missionUsed(m, at);

export const mmss = (ms: number) => { const s = ms < 0 ? Math.floor(-ms / 1000) : Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), two = (n: number) => String(n).padStart(2, '0'); return h ? `${h}:${two(m)}:${two(s % 60)}` : `${two(m)}:${two(s % 60)}`; };
