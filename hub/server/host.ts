// What the host sees and sends. Every query starts from the room that this host owns.
import { roomLeft, span } from '../lib/clock';
import { activeMs, clockOf, isOpen, leftMs, store, type Attempt, type Room, type Team } from './attempts';
import { axis } from '../lib/clock';
import type { HostWho } from './auth';
import { clockNow, db, json, tx } from './db';
import { fail } from './errors';
import { give, reviewed, target, type Target } from './hints';
import { adapterOf, info, listed, stageShort, unchanged } from './rules';
import { closeIfDue, type Seat } from './scene';

const STALE = 15_000, PREVIEW_SECONDS = 120;
type Row = { seat: Seat; team: Team | null; a: Attempt | null };
async function owned(host: HostWho, id: string): Promise<Room> {
  const [r] = await db()`select id from hub.rooms where id = ${id} and host_id = ${host.hostId}`;
  if (!r) return fail('not_found');
  await closeIfDue(id);
  return (await db()`select * from hub.rooms where id = ${id}`)[0] as unknown as Room;
}
async function rows(room: Room, all = false): Promise<Row[]> {
  const seats = (await db()`select * from hub.seats where room_id = ${room.id} and (${all} or status in ('reserved', 'pending', 'admitted')) order by requested_at, id`) as unknown as Seat[];
  const ids = seats.map(s => s.team_id).filter(Boolean) as string[];
  const teams = ids.length ? ((await db()`select * from hub.teams where id = any(${ids}::uuid[])`) as unknown as Team[]) : [], act = teams.map(t => t.active_attempt_id).filter(Boolean) as string[];
  const runs = act.length ? ((await db()`select * from hub.attempts where id = any(${act}::uuid[]) and room_id = ${room.id}`) as unknown as Attempt[]) : [];
  return seats.map(seat => { const team = teams.find(t => t.id === seat.team_id) ?? null; return { seat, team, a: runs.find(a => a.id === team?.active_attempt_id) ?? null }; });
}
const online = (t: Team | null, now: Date) => !!t?.last_seen && now.getTime() - new Date(t.last_seen).getTime() < STALE;
const doing = (r: Row, room: Room) => (r.seat.status !== 'admitted' ? 'Waiting' : room.status === 'lobby' ? 'In the lobby' : !r.a ? 'Choosing' : r.a.status === 'ready' ? 'In briefing' : r.a.status === 'running' ? 'Playing' : r.a.status === 'saved' ? 'Saved' : r.a.status === 'timed_out' ? 'Out of time' : r.a.status === 'frozen' ? 'Stopped by the end' : 'Finished');

export async function listRooms(host: HostWho) {
  return db()`select r.id, r.label, r.mode, r.status, r.created_at, r.ended_at, r.capacity, (select count(*) from hub.seats s where s.room_id = r.id and s.status = 'admitted') as seats from hub.rooms r where host_id = ${host.hostId} and purged_at is null order by created_at desc limit 40`;
}

export async function overview(host: HostWho, id: string) {
  const room = await owned(host, id), now = await clockNow(db()), at = axis(room, now), all = await rows(room), done = ['finished', 'timed_out', 'frozen'];
  // only the visits to the part where each team stands, because this is asked every two seconds
  const open = all.flatMap(r => (r.a ? [r.a] : [])), visits = await db()`select v.attempt_id, v.stage, v.active_ms, v.active_from, v.hints_team + v.hints_host + v.hints_scheduled as hints from unnest(${open.map(a => a.id)}::uuid[], ${open.map(a => a.stage)}::text[]) as w (id, stage) join hub.stage_visits v on v.attempt_id = w.id and v.stage = w.stage`;
  const runs = await db()`select team_id, game, status, stages_done, result from hub.attempts where room_id = ${id} and kind = 'official' and status <> 'abandoned'`;
  const helps = await db()`select seat_id, status, opened_at from hub.help_requests where room_id = ${id} and status in ('open', 'acknowledged')`;
  const links = await db()`select 1 from hub.display_links where room_id = ${id} and revoked_at is null and expires_at > now()`;
  const failed = await db()`select seat_id, count(*) as n from hub.hint_deliveries where room_id = ${id} and expired_at is not null and displayed_at is null and source = 'host' group by seat_id`;
  return {
    serverTime: now.toISOString(), games: listed({ begun: runs.map(x => x.game as string), pinned: ['ended', 'archived'].includes(room.status) ? room.edition : null }),
    room: { id: room.id, label: room.label, mode: room.mode, status: room.status, revision: room.revision, capacity: room.capacity, leftMs: Math.round(roomLeft(room, now)), windowMs: room.window_ms + room.extension_ms, code: room.code, codeExpiresAt: room.code_expires_at, open: room.admissions_open, locked: room.roster_locked, approval: room.approval, paper: room.paper_edition, ranking: room.ranking, honour: room.honour_system, hints: room.hint_policy, display: room.display_policy, projector: links.length > 0, changed: ['live', 'paused'].includes(room.status) && !unchanged(room.edition), startedAt: room.started_at, endedAt: room.ended_at, retentionDays: room.retention_days, suggested: room.suggested },
    teams: all.map(r => {
      const { seat, team, a } = r, A = a && adapterOf(a.game), g = a && info(a.game), p = a && isOpen(a) && a.started_at ? A!.place(a.state) : null, here = a ? visits.filter(v => v.attempt_id === a.id && v.stage === a.stage) : [];
      const stageMs = here.reduce((n, v) => n + span(v.active_ms, v.active_from, at), 0), h = helps.find(x => x.seat_id === seat.id), on = online(team, now), quiet = a?.last_progress_at ? now.getTime() - a.last_progress_at.getTime() : 0;
      const passed = a && a.status === 'running' ? reviewed(a.game, a.stage, stageMs) : 0, slow = passed > here.reduce((n, v) => n + v.hints, 0) || (!!g?.quietSeconds && a!.status === 'running' && room.status === 'live' && quiet > g.quietSeconds * 1000);
      return {
        seat: seat.id, name: seat.name, status: seat.status, size: seat.group_size, ready: seat.ready, requestedAt: seat.requested_at, online: on, lastSeen: team?.last_seen ?? null, doing: doing(r, room),
        game: a?.game ?? null, gameTitle: g?.short ?? null, stage: a && a.stage !== 'complete' ? stageShort(a.game, a.stage) : null, stageId: a?.stage ?? null, task: p?.label ?? null, stageMs: Math.round(stageMs), clock: a?.started_at ? clockOf(a, room, now) : null, lastProgressAt: a?.last_progress_at ?? null, stepFails: a?.step_fails ?? 0,
        hintsTeam: a?.hints_team ?? 0, hintsHost: (a?.hints_host ?? 0) + (a?.hints_scheduled ?? 0), help: h ? { status: h.status, since: h.opened_at } : null, suggest: room.status === 'live' && on && room.hint_policy.scheduled !== 'off' && !!slow, missed: failed.find(f => f.seat_id === seat.id)?.n ?? 0,
        games: runs.filter(x => x.team_id === team?.id).map(x => ({ game: x.game, status: x.status, done: x.stages_done.length, over: done.includes(x.status) }))
      };
    })
  };
}

export async function detail(host: HostWho, id: string, seatId: string) {
  const room = await owned(host, id), now = await clockNow(db()), at = axis(room, now), r = (await rows(room, true)).find(x => x.seat.id === seatId);
  if (!r) return fail('not_found');
  const runs = r.seat.team_id ? ((await db()`select * from hub.attempts where team_id = ${r.seat.team_id} and room_id = ${id} and status <> 'abandoned' order by created_at`) as unknown as Attempt[]) : [], ids = runs.map(x => x.id);
  const visits = ids.length ? await db()`select * from hub.stage_visits where attempt_id = any(${ids}::uuid[]) order by entered_at` : [];
  // outcomes only. What the crew typed is not in here, because it was never stored
  const moves = ids.length ? await db()`select attempt_id, kind, outcome, stage, step, cost_ms, at from hub.actions where attempt_id = any(${ids}::uuid[]) and outcome <> 'done' and kind <> '@hint' order by at desc limit 30` : [];
  const hints = ids.length ? await db()`select id, attempt_id, stage, step, kind, tier, source, cost_ms, text, created_at, displayed_at, acknowledged_at, expired_at from hub.hint_deliveries where attempt_id = any(${ids}::uuid[]) order by created_at desc` : [];
  const notes = await db()`select m.id, m.kind, m.text, m.created_at, r.displayed_at, r.acknowledged_at from hub.messages m left join hub.message_receipts r on r.message_id = m.id and r.seat_id = ${seatId} where m.room_id = ${id} and (m.seat_id = ${seatId} or m.seat_id is null) order by m.seq desc limit 20`;
  const a = r.a, A = a && adapterOf(a.game), live = !!a && a.status === 'running', t = target(a, { online: online(r.team, now), room, view: r.team?.view ?? '' });
  return {
    seat: r.seat.id, name: r.seat.name, status: r.seat.status, size: r.seat.group_size, online: online(r.team, now), lastSeen: r.team?.last_seen ?? null, doing: doing(r, room),
    now: a && { game: a.game, title: info(a.game).short, stage: stageShort(a.game, a.stage), task: A!.place(a.state).label, standing: a.started_at ? A!.standing(a.state) : [], facts: A!.facts(a.state), clock: a.started_at ? clockOf(a, room, now) : null },
    tasks: live ? A!.tasks(a!.state).map(l => ({ scope: l.scope, name: l.name, read: l.read, size: l.size })) : [], hint: t,
    runs: runs.map(x => ({ id: x.id, game: x.game, title: info(x.game).short, kind: x.kind, status: x.status, usedMs: x.started_at ? Math.round(x.limit_ms - leftMs(x, at)) : 0, activeMs: Math.round(activeMs(x, at)), debitMs: x.debit_ms, result: x.result, provisional: x.provisional, fails: x.fails, experiments: x.experiments, hintsTeam: x.hints_team, hintsHost: x.hints_host, hintsScheduled: x.hints_scheduled,
      visits: visits.filter(v => v.attempt_id === x.id).map(v => ({ stage: stageShort(x.game, v.stage) ?? v.stage, number: v.number, enteredAt: v.entered_at, leftAt: v.left_at, activeMs: Math.round(span(v.active_ms, v.active_from, at)), solved: v.solved, fails: v.fails })) })),
    moves: moves.map(m => ({ outcome: m.outcome, stage: stageShort(runs.find(x => x.id === m.attempt_id)!.game, m.stage) ?? m.stage, costMs: m.cost_ms, at: m.at })), hints, notes
  };
}

// ---------- the hands that are up, and words for everybody ----------
export async function request(host: HostWho, id: string, seat: string, what: 'acknowledge' | 'resolve') {
  await owned(host, id);
  if (what === 'acknowledge') await db()`update hub.help_requests set status = 'acknowledged', acknowledged_at = now() where room_id = ${id} and seat_id = ${seat} and status = 'open'`;
  else await db()`update hub.help_requests set status = 'resolved', closed_at = now() where room_id = ${id} and seat_id = ${seat} and status in ('open', 'acknowledged')`;
  return {};
}
export async function message(host: HostWho, id: string, m: { commandId: string; seat: string | null; text: string }) {
  const room = await owned(host, id);
  if (room.status === 'ended' || room.status === 'archived') fail('room_ended');
  if (m.seat && !(await db()`select 1 from hub.seats where id = ${m.seat} and room_id = ${id} and status = 'admitted'`).length) fail('not_found');
  await db()`insert into hub.messages (room_id, seat_id, kind, text, command_id) values (${id}, ${m.seat}, ${m.seat ? 'note' : 'announcement'}, ${m.text}, ${m.commandId}) on conflict (room_id, command_id) do nothing`;
  const [old] = await db()`select text, seat_id from hub.messages where room_id = ${id} and command_id = ${m.commandId}`;
  if (old.text !== m.text || old.seat_id !== m.seat) fail('conflict');
  return {};
}

// ---------- one click, a different hint for every team ----------
type Item = { seat: string; name: string } & ({ ok: false; why: string; tasks?: { scope: string; name: string }[] } | { ok: true; attempt: string; stepRevision: number; scope: string; tier: number; size: number; id: string; game: string; stage: string; task: string; text: string });
export async function preview(host: HostWho, id: string, w: { seats: string[] | 'all' | 'help'; focus?: Record<string, string> }) {
  const room = await owned(host, id), now = await clockNow(db()), all = (await rows(room)).filter(r => r.seat.status === 'admitted');
  const up = w.seats === 'help' ? (await db()`select seat_id from hub.help_requests where room_id = ${id} and status in ('open', 'acknowledged')`).map(x => x.seat_id) : [];
  const items: Item[] = all.filter(r => w.seats === 'all' || (w.seats === 'help' ? up : w.seats).includes(r.seat.id)).map(r => {
    const focus = w.focus?.[r.seat.id], t: Target = target(r.a, { online: online(r.team, now), room, view: r.team?.view ?? '', focus }), base = { seat: r.seat.id, name: r.seat.name };
    if (!t.ok) return { ...base, ok: false, why: t.why, ...(t.why === 'Choose a task' ? { tasks: adapterOf(r.a!.game).tasks(r.a!.state).map(l => ({ scope: l.scope, name: l.name })) } : {}) };
    return { ...base, ok: true, attempt: r.a!.id, stepRevision: r.a!.step_revision, scope: t.ladder.scope, tier: t.tier, size: t.ladder.size, id: r.a!.game, game: info(r.a!.game).short, stage: stageShort(r.a!.game, t.ladder.stage) ?? '', task: t.ladder.name, text: t.text };
  });
  const [p] = await db()`insert into hub.hint_previews (host_id, room_id, items, expires_at) values (${host.hostId}, ${id}, ${json(db(), items)}, now() + make_interval(secs => ${PREVIEW_SECONDS})) returning id, expires_at`;
  return { id: p.id as string, expiresAt: p.expires_at as Date, items };
}
export type Sent = { seat: string; name: string; outcome: string };
/** Sends only what was reviewed. Every team is looked at again on its own, and one that has moved on does not hold up the others. */
export async function send(host: HostWho, id: string, w: { commandId: string; previewId: string }): Promise<{ sent: number; results: Sent[] }> {
  await owned(host, id);
  const [p] = await db()`select * from hub.hint_previews where id = ${w.previewId} and room_id = ${id} and host_id = ${host.hostId}`;
  if (!p) return fail('not_found');
  const [known] = await db()`select preview_id from hub.hint_commands where id = ${w.commandId}`;
  if (known && known.preview_id !== p.id) fail('conflict');
  if (!known) {
    if (p.expires_at < (await clockNow(db()))) fail('preview_expired');
    await db()`insert into hub.hint_commands (id, preview_id, room_id, host_id) values (${w.commandId}, ${p.id}, ${id}, ${host.hostId}) on conflict do nothing`;
  }
  const items = p.items as Item[], out: Sent[] = [];
  for (const i of items) out.push({ seat: i.seat, name: i.name, outcome: await one(host, id, w.commandId, i) });
  if (!known) await db()`insert into hub.audit (room_id, actor, host_id, action, seat_ids, detail) values (${id}, 'host', ${host.hostId}, 'hint', ${out.filter(o => o.outcome === 'Sent').map(o => o.seat)}::uuid[], ${json(db(), { command: w.commandId })})`;
  return { sent: out.filter(o => o.outcome === 'Sent').length, results: out };
}
const one = (host: HostWho, id: string, command: string, i: Item) => tx(async t => {
  const [room] = (await t`select * from hub.rooms where id = ${id} and host_id = ${host.hostId} for share`) as unknown as Room[];
  const [seat] = (await t`select * from hub.seats where id = ${i.seat} and room_id = ${id}`) as unknown as Seat[];
  const [team] = (await t`select * from hub.teams where id = ${seat.team_id} for update`) as unknown as Team[];
  const [old] = await t`select outcome from hub.hint_command_items where command_id = ${command} and seat_id = ${i.seat}`;
  if (old) return old.outcome as string;
  const write = async (outcome: string, delivery: string | null = null) => { await t`insert into hub.hint_command_items (command_id, seat_id, outcome, delivery_id) values (${command}, ${i.seat}, ${outcome}, ${delivery})`; return outcome; };
  if (!i.ok) return write(i.why);
  const [a] = (await t`select * from hub.attempts where id = ${i.attempt} for update`) as unknown as Attempt[], now = await clockNow(t);
  if (seat.status !== 'admitted') return write('Not in the room');
  if (team.active_attempt_id !== i.attempt) return write('Changed story');
  const v = target(a, { online: online(team, now), room, view: team.view, focus: i.scope });
  if (!v.ok) return write(v.why);
  if (v.tier !== i.tier) return write('Has read it already');
  const d = await give(t, a, i.seat, { source: 'host', leftMs: leftMs(a, axis(room, now)), scope: i.scope, tier: i.tier, commandId: command });
  if (!d) return write('Has read it already');
  await store(t, a);
  return write('Sent', d.id);
});
