// The one ledger of hints. A crew that asks, a host who sends and the schedule all move the same cursor.
import type { Attempt, Room } from './attempts';
import { mark } from './attempts';
import { json, type Tx } from './db';
import { adapterOf, info } from './rules';
import type { HintEntry, Ladder, Source } from './rules/types';

export type Delivery = { id: string; attempt_id: string; seat_id: string | null; game: string; stage: string; step: string; scope: string; kind: string; tier: number | null; source: Source; cost_ms: number; text: string[]; created_at: Date; displayed_at: Date | null; acknowledged_at: Date | null; expired_at: Date | null };

export async function record(t: Tx, a: Attempt, seatId: string | null, l: Ladder, h: HintEntry, o: { source: Source; costMs: number; commandId?: string | null; shown?: boolean }): Promise<Delivery> {
  const [d] = await t`insert into hub.hint_deliveries (attempt_id, room_id, seat_id, game, stage, step, scope, kind, tier, source, cost_ms, text, command_id, step_revision, displayed_at)
    values (${a.id}, ${a.room_id}, ${seatId}, ${a.game}, ${l.stage}, ${l.step}, ${l.scope}, ${h.kind}, ${h.kind === 'tier' ? h.tier! : null}, ${o.source}, ${Math.round(o.costMs)}, ${json(t, h.clue ? [...h.text, h.clue] : h.text)}, ${o.commandId ?? null}, ${a.step_revision}, ${o.shown ? t`clock_timestamp()` : null}) returning *`;
  if (o.source === 'team') a.hints_team++; else if (o.source === 'host') a.hints_host++; else a.hints_scheduled++;
  await mark(t, a, { hint: o.source, costMs: o.costMs });
  return d as unknown as Delivery;
}
/** Gives exactly the next rung, free. Returns null when there is none, or when it is not the one that was meant. */
export async function give(t: Tx, a: Attempt, seatId: string | null, o: { source: 'host' | 'scheduled'; leftMs: number; scope?: string; tier?: number; commandId?: string }): Promise<Delivery | null> {
  const A = adapterOf(a.game), l = A.ladder(a.state, o.scope);
  if (!l || l.never || l.read >= l.size || (o.tier != null && l.read !== o.tier)) return null;
  const h = A.giveRung(a.state, o.source, o.leftMs, o.scope);
  return h ? record(t, a, seatId, l, h, { source: o.source, costMs: 0, commandId: o.commandId }) : null;
}
/** Where one team stands for a hint. The reason for leaving it out is in words for the host. */
export type Target = { ok: true; ladder: Ladder; tier: number; text: string } | { ok: false; why: string };
export function target(a: Attempt | null, o: { online: boolean; room: Room; view: string; focus?: string }): Target {
  if (o.room.status !== 'live') return { ok: false, why: o.room.status === 'paused' ? 'The room is paused' : 'The room is not running' };
  if (!o.online) return { ok: false, why: 'Offline' };
  if (!a) return { ok: false, why: 'Choosing a story' };
  if (a.status === 'ready') return { ok: false, why: 'In the briefing' };
  if (a.status !== 'running') return { ok: false, why: a.status === 'saved' ? 'Saved' : 'Finished' };
  const A = adapterOf(a.game), open = A.tasks(a.state);
  if (!open.length) return { ok: false, why: 'Between two tasks' };
  const focus = o.focus ?? (open.length > 1 ? A.facing?.(a.state) ?? undefined : undefined);
  if (open.length > 1 && !focus) return { ok: false, why: 'Choose a task' };
  if (focus && !open.some(l => l.scope === focus)) return { ok: false, why: 'Moved on' };
  const l = A.ladder(a.state, focus), r = A.rung(a.state, focus);
  if (!l) return { ok: false, why: 'Moved on' };
  if (l.never) return { ok: false, why: 'No hint belongs here' };
  if (!r) return { ok: false, why: 'Every hint has been read' };
  return { ok: true, ladder: l, tier: r.tier, text: r.text };
}
/** How many of the reviewed times in this stage have gone by. */
export const reviewed = (game: string, stage: string, activeMs: number) => (info(game).stages.find(s => s.id === stage)?.checkInMinutes ?? []).filter(m => m * 60_000 <= activeMs).length;
