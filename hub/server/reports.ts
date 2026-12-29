// What happened, in numbers. The team sees its own, the host sees the room, and a spreadsheet gets clean cells.
import { roomLeft } from '../lib/clock';
import type { Attempt, Room } from './attempts';
import type { DisplayWho, HostWho, TeamWho } from './auth';
import { clockNow, db } from './db';
import { env } from './env';
import { fail } from './errors';
import { ids, info, listed, stageShort, stageTitle } from './rules';
import { closeIfDue } from './scene';

type Visit = { id: string; attempt_id: string; stage: string; number: number; entered_at: Date; left_at: Date | null; active_ms: number; solved: boolean; fails: number; cost_ms: number; hints_team: number; hints_host: number; hints_scheduled: number };
const iso = (d: Date | null) => (d ? new Date(d).toISOString() : '');
const sec = (ms: number | null | undefined) => (ms == null ? '' : Math.round(ms / 1000));
/** A cell that a spreadsheet will show and never run. */
export const cell = (v: unknown) => { let s = v == null ? '' : String(v); if (typeof v === 'string' && /^[\s]*[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export const csv = (head: string[], lines: unknown[][]) => '\ufeff' + [head, ...lines].map(l => l.map(cell).join(',')).join('\r\n') + '\r\n';

const run = (a: Attempt, visits: Visit[]) => ({
  id: a.id, game: a.game, title: info(a.game).title, kind: a.kind, number: a.number, status: a.status, continued: !!a.continued_from, edition: a.game_version, variant: a.variant, startedAt: a.started_at, finishedAt: a.finished_at, result: a.result, provisional: a.provisional, limitMs: a.limit_ms,
  debitMs: a.debit_ms, fails: a.fails, experiments: a.experiments, hintsTeam: a.hints_team, hintsHost: a.hints_host, hintsScheduled: a.hints_scheduled, stages: info(a.game).stages.map(s => ({ id: s.id, title: s.title, done: a.stages_done.includes(s.id) })),
  visits: visits.filter(v => v.attempt_id === a.id).map(v => ({ stage: stageTitle(a.game, v.stage) ?? v.stage, number: v.number, enteredAt: v.entered_at, activeMs: v.active_ms, solved: v.solved, fails: v.fails, costMs: v.cost_ms, hints: v.hints_team + v.hints_host + v.hints_scheduled }))
});
export type Run = ReturnType<typeof run>;
/** Own history. Runs of another team belong here only if both were linked to the same verified account. The same name is not enough. */
export async function mine(who: TeamWho) {
  if (who.roomId) await closeIfDue(who.roomId);
  const [me] = await db()`select * from hub.teams where id = ${who.teamId}`;
  const runs = (await db()`select a.* from hub.attempts a join hub.teams t on t.id = a.team_id where (t.id = ${who.teamId} or (t.owner_ref is not null and t.owner_ref = ${me.owner_ref})) and a.started_at is not null order by a.started_at desc limit 200`) as unknown as Attempt[];
  const visits = runs.length ? ((await db()`select * from hub.stage_visits where attempt_id = any(${runs.map(r => r.id)}::uuid[]) order by entered_at`) as unknown as Visit[]) : [];
  const list = runs.map(r => run(r, visits)), best = Object.fromEntries(listed({ begun: list.map(r => r.game) }).map(g => { const t = list.filter(r => r.game === g && r.result?.outcome === 'on_time' && !r.continued).map(r => r.result!.usedMs); return [g, t.length ? Math.min(...t) : null]; }));
  return { name: me.display_name as string, kind: me.kind as string, linked: !!me.owner_ref, mail: env.mail, runs: list, best };
}
export async function result(who: TeamWho, id: string) { const m = await mine(who); return m.runs.find(r => r.id === id) ?? fail('not_found'); }

const median = (a: number[]) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };
/** The stories of a room: those that somebody has begun, and those that could be begun while it was open. */
const storiesOf = (room: Room, runs: { game: string; started_at?: Date | null }[]) => listed({ begun: runs.filter(r => r.started_at).map(r => r.game), pinned: ['ended', 'archived'].includes(room.status) ? room.edition : null });
async function load(host: HostWho, id: string) {
  const [own] = await db()`select id from hub.rooms where id = ${id} and host_id = ${host.hostId}`;
  if (!own) return fail('not_found');
  await closeIfDue(id);
  const [room] = (await db()`select * from hub.rooms where id = ${id}`) as unknown as Room[], seats = await db()`select * from hub.seats where room_id = ${id} and admitted_at is not null order by admitted_at, id`;
  const runs = (await db()`select * from hub.attempts where room_id = ${id} and status <> 'abandoned' order by created_at`) as unknown as Attempt[], visits = (await db()`select v.* from hub.stage_visits v join hub.attempts a on a.id = v.attempt_id where a.room_id = ${id} order by v.entered_at`) as unknown as Visit[];
  return { room, seats, runs, visits };
}
/** What a list of best times has to know about a run. */
type Known = Pick<Attempt, 'team_id' | 'game' | 'kind' | 'started_at' | 'stages_done' | 'result' | 'provisional' | 'game_version' | 'variant' | 'rules_version' | 'hints_host' | 'hints_scheduled'>;
/** Runs that can be compared: on time, not marked for review, with the same edition, rules and variant. The same time shares a place. */
export function standings(runs: { team: string; name: string; a: Known }[]) {
  const groups = new Map<string, { team: string; name: string; usedMs: number; assisted: boolean }[]>();
  for (const { team, name, a } of runs) if (a.kind === 'official' && a.result?.outcome === 'on_time' && !a.provisional) { const k = `${a.game} ${a.game_version} ${a.variant} ${a.rules_version}`, g = groups.get(k) ?? []; g.push({ team, name, usedMs: a.result.usedMs, assisted: a.hints_host + a.hints_scheduled > 0 }); groups.set(k, g); }
  return [...groups].map(([k, g]) => { const s = g.sort((x, y) => x.usedMs - y.usedMs); return { game: k.split(' ')[0], places: s.map(x => ({ place: s.findIndex(y => y.usedMs === x.usedMs) + 1, name: x.name, usedMs: x.usedMs, assisted: x.assisted })) }; }).sort((a, b) => ids.findIndex(i => i === a.game) - ids.findIndex(i => i === b.game));
}
export async function report(host: HostWho, id: string) {
  const { room, seats, runs, visits } = await load(host, id), official = runs.filter(r => r.kind === 'official'), games = storiesOf(room, runs);
  const of = (team: string, game: string) => official.find(r => r.team_id === team && r.game === game);
  return {
    room: { label: room.label, mode: room.mode, status: room.status, startedAt: room.started_at, endedAt: room.ended_at, honour: room.honour_system, ranking: room.ranking },
    games: games.map(g => ({ id: g, title: info(g).short })),
    grid: seats.map(s => ({ seat: s.id, name: s.name, size: s.group_size, games: games.map(g => { const a = of(s.team_id, g); return { game: g, title: info(g).short, status: a?.started_at ? a.status : 'unplayed', result: a?.result ?? null, done: a?.stages_done.length ?? 0, stages: info(g).stages.length, hintsTeam: a?.hints_team ?? 0, hintsHost: (a?.hints_host ?? 0) + (a?.hints_scheduled ?? 0), provisional: a?.provisional ?? false }; }) })),
    stages: games.flatMap(g => info(g).stages.map(s => {
      const inside = official.filter(a => a.game === g && visits.some(v => v.attempt_id === a.id && v.stage === s.id)), time = (a: Attempt) => visits.filter(v => v.attempt_id === a.id && v.stage === s.id).reduce((n, v) => n + v.active_ms, 0), solved = inside.filter(a => a.stages_done.includes(s.id)), open = inside.filter(a => !a.stages_done.includes(s.id)), helped = inside.filter(a => visits.some(v => v.attempt_id === a.id && v.stage === s.id && v.hints_team + v.hints_host + v.hints_scheduled > 0));
      return { game: g, title: info(g).short, stage: stageShort(g, s.id)!, entered: inside.length, solved: solved.length, medianSolvedMs: median(solved.map(time)), medianOpenMs: median(open.map(time)), fails: visits.filter(v => v.stage === s.id && inside.some(a => a.id === v.attempt_id)).reduce((n, v) => n + v.fails, 0), helped: helped.length, helpedSolved: helped.filter(a => a.stages_done.includes(s.id)).length };
    })),
    standings: room.ranking && ['ended', 'archived'].includes(room.status) ? standings(official.map(a => ({ team: a.team_id, name: seats.find(s => s.team_id === a.team_id)?.name ?? '', a }))) : []
  };
}
export async function teamResults(host: HostWho, id: string): Promise<string> {
  const { room, seats, runs } = await load(host, id), order = (a: Attempt) => runs.filter(r => r.team_id === a.team_id && r.kind === 'official' && r.started_at).sort((x, y) => x.started_at!.getTime() - y.started_at!.getTime()).indexOf(a) + 1;
  const lines: unknown[][] = [];
  for (const s of seats) for (const g of storiesOf(room, runs)) {
    const a = runs.find(r => r.team_id === s.team_id && r.game === g && r.kind === 'official' && r.started_at), out = a ? (a.result?.outcome ?? a.status) : 'unplayed';
    lines.push([room.id, room.label, room.mode, s.id, s.name, s.group_size, g, info(g).title, a?.id, a ? 'official' : '', a?.game_version ?? info(g).edition, a?.rules_version, a?.variant, a ? order(a) : '', iso(a?.started_at ?? null), iso(a?.finished_at ?? null), out, a?.result ? (a.result.outcome === 'on_time' ? 'yes' : 'no') : '', a?.stages_done.length ?? '', info(g).stages.length, a?.stage, sec(a?.result?.usedMs), sec(a?.result?.activeMs), a ? sec(a.debit_ms) : '', a?.fails, a?.experiments, a?.hints_team, a?.hints_host, a?.hints_scheduled, a ? (a.hints_host + a.hints_scheduled > 0 ? 'yes' : 'no') : '', a ? (a.provisional ? 'yes' : 'no') : '', runs.filter(r => r.team_id === s.team_id && r.game === g && r.kind === 'practice').length, 'UTC']);
  }
  return csv(['room_id', 'room', 'mode', 'seat_id', 'team', 'group_size', 'game', 'game_title', 'attempt_id', 'attempt_type', 'edition', 'rules', 'variant', 'order_played', 'started_at', 'ended_at', 'outcome', 'on_time', 'stages_solved', 'stages_total', 'last_stage', 'mission_seconds_used', 'active_seconds', 'charged_seconds', 'wrong_answers', 'experiments', 'hints_asked', 'hints_host', 'hints_scheduled', 'assisted', 'under_review', 'practice_runs', 'time_zone'], lines);
}
export async function stageVisits(host: HostWho, id: string): Promise<string> {
  const { room, seats, runs, visits } = await load(host, id);
  return csv(['room_id', 'seat_id', 'team', 'attempt_id', 'attempt_type', 'game', 'edition', 'rules', 'variant', 'visit_id', 'stage', 'visit_number', 'entered_at', 'left_at', 'active_seconds', 'solved_during_visit', 'wrong_answers', 'charged_seconds', 'hints_asked', 'hints_host', 'hints_scheduled', 'time_zone'],
    visits.flatMap(v => { const a = runs.find(r => r.id === v.attempt_id), s = seats.find(x => x.team_id === a?.team_id); return a && s ? [[room.id, s.id, s.name, a.id, a.kind, a.game, a.game_version, a.rules_version, a.variant, v.id, v.stage, v.number, iso(v.entered_at), iso(v.left_at), sec(v.active_ms), v.solved ? 'yes' : 'no', v.fails, sec(v.cost_ms), v.hints_team, v.hints_host, v.hints_scheduled, 'UTC']] : []; }));
}

/** The wall. It is built from nothing but these fields, so a private one cannot slip in. */
export async function display(who: DisplayWho) {
  await closeIfDue(who.roomId);
  const [r] = (await db()`select * from hub.rooms where id = ${who.roomId}`) as unknown as Room[], now = await clockNow(db());
  if (!r || r.status === 'archived') return fail('signed_out');
  const seats = await db()`select s.name, s.team_id from hub.seats s where s.room_id = ${r.id} and s.status = 'admitted' order by s.admitted_at, s.id`;
  const runs = (await db()`select team_id, game, kind, started_at, stages_done, result, provisional, game_version, variant, rules_version, hints_host, hints_scheduled from hub.attempts where room_id = ${r.id} and kind = 'official' and status <> 'abandoned'`) as unknown as Known[], over = r.status === 'ended', games = storiesOf(r, runs);
  const [say] = await db()`select text from hub.messages where room_id = ${r.id} and kind = 'announcement' and created_at > now() - interval '90 seconds' order by seq desc limit 1`;
  return {
    label: r.label, mode: r.mode, status: r.status, leftMs: Math.round(roomLeft(r, now)), serverTime: now.toISOString(), code: r.admissions_open && !r.roster_locked && r.code_expires_at && r.code_expires_at > now ? r.code : null, joined: seats.length, capacity: r.capacity, announcement: over ? null : (say?.text ?? null), games,
    teams: r.display_policy.names ? seats.map(s => ({ name: s.name as string, games: r.display_policy.progress ? games.map(g => { const a = runs.find(x => x.team_id === s.team_id && x.game === g); return { game: g, share: a ? a.stages_done.length / info(g).stages.length : 0, open: !!a && !a.result, done: !!a?.result?.complete }; }) : [] })) : [],
    standings: over && r.ranking ? standings(runs.map(a => ({ team: a.team_id, name: seats.find(s => s.team_id === a.team_id)?.name ?? '', a }))) : []
  };
}
