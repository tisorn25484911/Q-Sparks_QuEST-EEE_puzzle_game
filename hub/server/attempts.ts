// One run of one game by one team: its clocks, its visits to each stage, and what is written down when it ends.
import { axis, missionLeft, missionUsed, span, type RoomClock } from '../lib/clock';
import { json, type Q, type Tx } from './db';
import { mediaOf } from './media';
import { fail } from './errors';
import { adapterOf, info, released, sourceOf } from './rules';
import type { Adapter, GameId, HintEntry } from './rules/types';

export type Room = RoomClock & {
  id: string; host_id: string; label: string; mode: 'festival' | 'competition'; capacity: number; started_at: Date | null; ended_at: Date | null; end_reason: string | null; revision: number; code: string | null; code_expires_at: Date | null;
  admissions_open: boolean; roster_locked: boolean; approval: 'open' | 'approval' | 'seat_code'; paper_edition: 'printed' | 'digital'; edition: string; honour_system: boolean; ranking: boolean;
  display_policy: { names: boolean; progress: boolean }; hint_policy: { scheduled: 'off' | 'suggest' | 'automatic'; cooldownSeconds: number }; retention_days: number; created_at: Date; purged_at: Date | null;
  suggested?: GameId | null;   // missing in a database that has not had the third migration yet
};
export type Team = { id: string; kind: 'guest' | 'event'; display_name: string; group_size: number | null; active_attempt_id: string | null; view: string; view_game: string | null; controller_tab: string | null; controller_generation: number; controller_until: Date | null; last_seen: Date | null };
export type Attempt = {
  id: string; team_id: string; room_id: string | null; game: GameId; kind: 'official' | 'practice'; number: number; continued_from: string | null; game_version: string; rules_version: string; variant: string;
  status: 'ready' | 'running' | 'saved' | 'finished' | 'timed_out' | 'frozen' | 'abandoned'; state: any; draft: any; revision: number; step_revision: number; stage: string; step: string; scope: string; step_fails: number; stages_done: string[];
  limit_ms: number; used_ms: number; used_from: number | null; active_ms: number; active_from: number | null; debit_ms: number; started_at: Date | null; finished_at: Date | null; last_progress_at: Date | null; result: Result | null; provisional: boolean;
  fails: number; experiments: number; hints_team: number; hints_host: number; hints_scheduled: number; scheduled_at: Date | null; created_at: Date;
};
export type Result = { outcome: 'on_time' | 'overtime' | 'timed_out' | 'partial'; usedMs: number; activeMs: number; debitMs: number; stagesDone: string[]; stage: string; complete: boolean };

export const OPEN = ['ready', 'running', 'saved'];
export const isOpen = (a: Attempt) => OPEN.includes(a.status);
export const usedMs = (a: Attempt, at: number) => missionUsed(a, at);
export const leftMs = (a: Attempt, at: number) => missionLeft(a, at);
export const activeMs = (a: Attempt, at: number) => span(a.active_ms, a.active_from, at);

/** Every run begins here, so this is where a story that is held back stays closed. */
export async function create(t: Tx, o: { teamId: string; roomId: string | null; game: GameId; kind: 'official' | 'practice'; from?: Attempt }): Promise<Attempt> {
  if (!released(o.game)) fail('story_closed');
  const A = adapterOf(o.game), src = sourceOf(o.game), S = o.from ? structuredClone(o.from.state) : A.fresh(), p = A.place(S);
  const [{ n }] = await t`select coalesce(max(number), 0) + 1 as n from hub.attempts where team_id = ${o.teamId} and game = ${o.game}`;
  const [a] = await t`insert into hub.attempts (team_id, room_id, game, kind, number, continued_from, game_version, rules_version, variant, state, stage, step, scope, limit_ms, stages_done)
    values (${o.teamId}, ${o.roomId}, ${o.game}, ${o.kind}, ${n}, ${o.from?.id ?? null}, ${src.edition}, ${src.rules}, ${src.variant}, ${json(t, S)}, ${p.stage}, ${p.step}, ${p.scope}, ${A.limitMs}, ${A.stagesDone(S)}) returning *`.catch(e => { if (e.code === '23514' && e.constraint_name === 'attempts_game_check') fail('story_closed'); throw e; });   // the database has not heard of this story yet
  return a as unknown as Attempt;
}

/** Writes back everything that a rule, a clock or a hint can have changed. */
export async function store(t: Tx, a: Attempt) {
  await t`update hub.attempts set status = ${a.status}, state = ${json(t, a.state)}, draft = ${json(t, a.draft)}, revision = ${a.revision}, step_revision = ${a.step_revision}, stage = ${a.stage}, step = ${a.step}, scope = ${a.scope}, step_fails = ${a.step_fails},
    stages_done = ${a.stages_done}, used_ms = ${Math.round(a.used_ms)}, used_from = ${a.used_from == null ? null : Math.round(a.used_from)}, active_ms = ${Math.round(a.active_ms)}, active_from = ${a.active_from == null ? null : Math.round(a.active_from)}, debit_ms = ${Math.round(a.debit_ms)}, started_at = ${a.started_at}, finished_at = ${a.finished_at},
    last_progress_at = ${a.last_progress_at}, result = ${a.result ? json(t, a.result) : null}, provisional = ${a.provisional}, fails = ${a.fails}, experiments = ${a.experiments}, hints_team = ${a.hints_team}, hints_host = ${a.hints_host}, hints_scheduled = ${a.hints_scheduled}, scheduled_at = ${a.scheduled_at}
    where id = ${a.id}`;
}

// ---------- the visits ----------
type Mark = { solved?: boolean; fails?: number; costMs?: number; hint?: 'team' | 'host' | 'scheduled' };
export async function mark(t: Tx, a: Attempt, m: Mark) {
  await t`update hub.stage_visits set solved = solved or ${!!m.solved}, fails = fails + ${m.fails ?? 0}, cost_ms = cost_ms + ${Math.round(m.costMs ?? 0)},
    hints_team = hints_team + ${m.hint === 'team' ? 1 : 0}, hints_host = hints_host + ${m.hint === 'host' ? 1 : 0}, hints_scheduled = hints_scheduled + ${m.hint === 'scheduled' ? 1 : 0} where attempt_id = ${a.id} and left_at is null`;
}
async function leaveStage(t: Tx, a: Attempt, at: number, now: Date) {
  await t`update hub.stage_visits set left_at = ${now}, active_ms = active_ms + case when active_from is null then 0 else greatest(0, ${Math.round(at)}::bigint - active_from) end, active_from = null where attempt_id = ${a.id} and left_at is null`;
}
async function enterStage(t: Tx, a: Attempt, at: number, now: Date) {
  await t`insert into hub.stage_visits (attempt_id, stage, number, entered_at, active_from) values (${a.id}, ${a.stage}, (select count(*) + 1 from hub.stage_visits where attempt_id = ${a.id} and stage = ${a.stage}), ${now}, ${a.active_from == null ? null : Math.round(at)})`;
}
/** After a rule has run: where is the crew now, and has it moved? */
export async function relocate(t: Tx, a: Attempt, at: number, now: Date) {
  const A = adapterOf(a.game), p = A.place(a.state), before = a.stages_done, done = A.stagesDone(a.state);
  if (done.length > before.length) { await t`update hub.stage_visits set solved = true where attempt_id = ${a.id} and left_at is null and stage = any(${done})`; a.last_progress_at = now; }
  a.stages_done = done;
  if (p.scope !== a.scope || p.step !== a.step) { a.step_revision++; a.step_fails = 0; }
  a.step = p.step; a.scope = p.scope;
  if (p.stage !== a.stage) {
    if (a.started_at) await leaveStage(t, a, at, now);
    a.stage = p.stage;
    if (a.started_at && p.stage !== 'complete') await enterStage(t, a, at, now);
  }
}

// ---------- the clocks ----------
/** The mission begins, at the point where its story begins it. */
export async function begin(t: Tx, a: Attempt, at: number, now: Date) {
  Object.assign(a, { status: 'running', started_at: now, used_from: at, active_from: at, last_progress_at: now });
  await enterStage(t, a, at, now);
}
/** The team has the game in front of it again. */
export async function wake(t: Tx, a: Attempt, at: number) {
  if (!a.started_at || !isOpen(a)) return;
  a.status = 'running'; a.used_from ??= at; a.active_from ??= at;
  await t`update hub.stage_visits set active_from = coalesce(active_from, ${Math.round(at)}) where attempt_id = ${a.id} and left_at is null`;
}
/** The team has left the game. In a competition the mission clock runs on without them. */
export async function rest(t: Tx, a: Attempt, at: number, keepsRunning: boolean) {
  a.active_ms = activeMs(a, at); a.active_from = null;
  if (a.status === 'running' && !keepsRunning) { a.used_ms = span(a.used_ms, a.used_from, at); a.used_from = null; a.status = 'saved'; }
  await t`update hub.stage_visits set active_ms = active_ms + case when active_from is null then 0 else greatest(0, ${Math.round(at)}::bigint - active_from) end, active_from = null where attempt_id = ${a.id} and left_at is null`;
}
/** Closes a run for good. This happens once: a run that has a result keeps it. */
export async function settle(t: Tx, a: Attempt, status: 'finished' | 'timed_out' | 'frozen', at: number, now: Date) {
  if (a.result) return;
  await rest(t, a, at, false);
  await leaveStage(t, a, at, now);
  const complete = status === 'finished', used = a.used_ms + a.debit_ms;
  a.status = status; a.finished_at = now;
  a.result = { outcome: complete ? (used <= a.limit_ms && !a.continued_from ? 'on_time' : 'overtime') : status === 'timed_out' ? 'timed_out' : 'partial', usedMs: Math.round(used), activeMs: Math.round(a.active_ms), debitMs: Math.round(a.debit_ms), stagesDone: a.stages_done, stage: a.stage, complete };
}
/** A game that stops at zero stops there, even if nobody was looking. The moment it happened is worked out and not guessed. */
export async function expire(t: Tx, a: Attempt, at: number, now: Date): Promise<boolean> {
  const A = adapterOf(a.game);
  if (A.atZero !== 'stop' || a.status === 'ready' || !isOpen(a) || a.continued_from || missionLeft(a, at) > 0) return false;
  const over = -missionLeft(a, at), zero = at - over;
  A.expire(a.state);
  await settle(t, a, 'timed_out', Math.max(zero, a.used_from ?? zero), new Date(now.getTime() - over));
  a.revision++;
  return true;
}

// ---------- what the team may see of it ----------
export type Snapshot = {
  attemptId: string; game: GameId; kind: string; status: string; mode: 'explore' | 'festival' | 'competition'; revision: number; hintSeq: number; clock: { leftMs: number; running: boolean };
  view: { S: unknown; K: unknown }; words: unknown; stills: Record<string, string>; packs: string[]; readOnly: boolean; paused: boolean;
  hint: { ladder: { name: string; read: number; size: number } | null; log: HintEntry[]; over: boolean; costMs: number; quote: { scope: string; read: number; costMs: number } | null };
};
const lay = (to: any, from: any) => { for (const [k, v] of Object.entries(from)) if (v && typeof v === 'object' && !Array.isArray(v)) lay((to[k] ??= {}), v); else to[k] = v; return to; };
export const hintSeq = (a: Attempt) => a.hints_team + a.hints_host + a.hints_scheduled;
export function clockOf(a: Attempt, room: Room | null, now: Date) { const at = a.room_id && room ? axis(room, now) : now.getTime(); return { leftMs: Math.round(missionLeft(a, at)), running: a.used_from != null && !(a.room_id && room && room.status !== 'live') }; }
export function snapshot(a: Attempt, room: Room | null, now: Date, o: { known?: string[]; readOnly?: boolean } = {}): Snapshot {
  const A: Adapter = adapterOf(a.game), { S, K, packs } = A.view(a.state), fresh = packs.filter(p => !o.known?.includes(p)), panel = A.panel(a.state), l = panel.ladder, paused = !!a.room_id && !!room && room.status !== 'live';
  const pk = fresh.reduce((w, n) => lay(w, A.pack(n)), {}), costMs = A.askCostMs ? A.askCostMs(a.state) : A.hintCostMs;
  return {
    attemptId: a.id, game: a.game, kind: a.kind, status: a.status, mode: a.room_id && room ? room.mode : 'explore', revision: a.revision, hintSeq: hintSeq(a), clock: clockOf(a, room, now),
    view: { S, K }, words: pk, stills: Object.fromEntries(fresh.flatMap(n => mediaOf(a.game, n)).map(n => [n, `/api/attempts/${a.id}/media/${n}`])), packs, readOnly: !!o.readOnly, paused,
    hint: { ladder: l && { name: l.name, read: l.read, size: l.size }, log: panel.log, over: panel.over, costMs, quote: l && { scope: l.scope, read: l.read, costMs } }
  };
}
export const titleOf = (id: string) => info(id).title;
export const readRoom = async (q: Q, id: string) => (await q`select * from hub.rooms where id = ${id}`)[0] as unknown as Room | undefined;
