// A room full of teams that exist only for a test. Time is moved by shifting what is stored, never by waiting.
import { randomUUID } from 'node:crypto';
import { db } from '../../server/db';
import { hostOf, openSession, teamOf, type HostWho, type TeamWho } from '../../server/auth';
import { act, play, sync, type Move, type SyncIn } from '../../server/play';
import { control, createRoom, join, roster, type NewRoom } from '../../server/rooms';
import { overview } from '../../server/host';
import { newGuest } from '../../server/people';
import { CITY, CL, CL2, DC, LC, readLabels } from './ways.mjs';
export { CITY, CL, CL2, DC, LC, readLabels };

export async function host(name = 'Host'): Promise<HostWho> {
  const [h] = await db()`insert into hub.hosts (email, name) values (${randomUUID() + '@example.test'}, ${name}) returning id`;
  return hostOf(await openSession(db(), { kind: 'host', hostId: h.id, hours: 1 }));
}
export const ROOM: NewRoom = { label: 'Demo room', mode: 'festival', capacity: 10, minutes: 75, approval: 'approval', paper: 'printed', ranking: false, display: { names: true, progress: true }, hints: { scheduled: 'suggest', cooldownSeconds: 120 }, retentionDays: 30 };
export class Crew {
  tab = randomUUID(); gen = 0; rev = 0; id = ''; snap: any = null; seat = ''; seq = 0;
  constructor(public who: TeamWho, public name: string) { this.seat = who.seatId ?? ''; }
  get hand() { return { tab: this.tab, generation: this.gen }; }
  keep(s: any) { if (s) { this.snap = s; this.rev = s.revision; this.id = s.attemptId; } return s; }
  async beat(o: Partial<SyncIn> = {}) { const r = await sync(this.who, { tab: this.tab, ...o }); this.gen = r.hand.generation; this.keep(r.attempt); return r; }
  async play(w: any, draft?: unknown) { const r = await play(this.who, this.hand, w, draft); this.keep(r.attempt); return r; }
  async act(kind: string, input: unknown = {}, o: Partial<Move> = {}) { const r = await act(this.who, this.hand, this.id, { actionId: randomUUID(), expectedRevision: this.rev, kind, input, ...o }); this.keep(r.attempt); return r; }
}
export async function crew(h: HostWho, room: { id: string; code: string }, name: string) {
  const j = await join({ code: room.code, name, size: 5, seatCode: null }), who = await teamOf(j.token), c = new Crew(who, name);
  await roster(h, room.id, { do: 'admit', seat: who.seatId! }); await c.beat(); return c;
}
export async function guest(name = 'Wanderer') { const c = new Crew(await teamOf(await newGuest(name)), name); await c.beat(); return c; }
export async function room(h: HostWho, o: Partial<NewRoom> = {}) { return createRoom(h, { ...ROOM, ...o }); }
export async function order(h: HostWho, id: string, w: any) { const o = await overview(h, id); return control(h, id, { revision: o.room.revision, ...w }); }
/** Lets minutes go by for a room and everybody in it. */
export async function pass(roomId: string, ms: number) { await db()`update hub.rooms set live_ms = live_ms + case when live_since is null then 0 else ${ms}::bigint end where id = ${roomId}`; }
/** Lets minutes go by for somebody who plays alone and is there all the time. */
export async function passAlone(c: Crew, ms: number) { await db()`update hub.attempts set used_from = used_from - ${ms}::bigint, active_from = active_from - ${ms}::bigint where id = ${c.id}`; }
export async function away(c: Crew, ms = 60_000) { await db()`update hub.teams set last_seen = last_seen - make_interval(secs => ${ms / 1000}) where id = ${c.who.teamId}`; }
export const code = async (p: Promise<unknown>) => { try { await p; } catch (e: any) { return e.code ?? `threw ${e.message}`; } return 'ok'; };

export async function solve(c: Crew, ...stages: string[]) { for (const s of stages) for (const [k, i] of DC[s]) { const r = await c.act(k, i); if (!['right', 'done'].includes(r.outcome)) throw new Error(`${k}: ${r.outcome} ${r.text}`); } }
export async function solveCabinet(c: Crew, ...benches: string[]) {
  for (const b of benches) for (const [k, i, draft] of CL[b]) {
    if (b === 'slits' && k === 'look' && !draft) await db()`update hub.attempts set used_from = used_from - 10000, active_from = active_from - 10000 where id = ${c.id} and room_id is null`;
    const r = await c.act(k, i, draft ? { draft } : {}); if (!['right', 'done'].includes(r.outcome)) throw new Error(`${b} ${k}: ${r.outcome} ${r.text}`);
  }
}
export async function solveCabinetTwo(c: Crew, ...benches: string[]) { for (const b of benches) for (const [k, i, draft] of CL2[b]) { const r = await c.act(k, i, draft ? { draft } : {}); if (!['right', 'done'].includes(r.outcome)) throw new Error(`${b} ${k}: ${r.outcome} ${r.text}`); } }
export async function solveCity(c: Crew, ...stages: string[]) {
  for (const x of stages) await CITY[x](async (k, i = {}, draft) => { const r = await c.act(k, i, draft ? { draft } : {}); if (!['right', 'done'].includes(r.outcome)) throw new Error(`${x} ${k}: ${r.outcome} ${r.text}`); return r; }, () => c.snap.view.S);
}
