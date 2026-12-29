// Everything that a team's own browser can ask for: choose, start, move, ask for a hint, leave, come back, and say that it is still there.
import { roomLeft } from '../lib/clock';
import { activeMs, begin, clockOf, create, expire, hintSeq, isOpen, leftMs, mark, relocate, rest, settle, snapshot, store, usedMs, wake, type Attempt, type Snapshot } from './attempts';
import type { TeamWho } from './auth';
import { db, json } from './db';
import { fail } from './errors';
import { give, record, reviewed } from './hints';
import { mediaFile, packOf } from './media';
import { adapterOf, GAMES, info, listed, open as openStories, released, stageTitle } from './rules';
import type { GameId } from './rules/types';
import { free, inCharge, mustBeLive, mustLead, renew, scene, type Hand, type Scene } from './scene';
import { fingerprint } from './secrets';

const STALE = 15_000;
const mode = (s: Scene, a: Attempt | null) => (s.room && (!a || a.room_id) ? s.room.mode : 'explore');
const runsOn = (s: Scene, a: Attempt) => mode(s, a) === 'competition';
const find = async (s: Scene, id: string) => ((await s.t`select * from hub.attempts where id = ${id} and team_id = ${s.team.id} for update`)[0] as unknown as Attempt | undefined) ?? fail('not_found');
const setView = (s: Scene, view: string, attempt: string | null, game: string | null) => s.t`update hub.teams set view = ${view}, active_attempt_id = ${attempt}, view_game = ${game} where id = ${s.team.id}`;
const show = (s: Scene, a: Attempt, known?: string[], readOnly = false) => snapshot(a, s.room, s.now, { known, readOnly });

// ---------- the terminal ----------
export type Card = { game: GameId; title: string; clockMinutes: number; hintSeconds: number; status: 'new' | 'ready' | 'running' | 'saved' | 'finished' | 'timed_out' | 'frozen'; attemptId: string | null; kind: 'official' | 'practice' | null; stage: string | null; stagesDone: number; stages: number; leftMs: number | null; onTime: boolean | null; can: ('start' | 'resume' | 'replay' | 'continue')[] };
async function cards(s: Scene): Promise<Card[]> {
  const rows = (await s.t`select * from hub.attempts where team_id = ${s.team.id} and status <> 'abandoned' order by created_at`) as unknown as Attempt[];
  const inRoom = !!s.room && !['ended', 'archived'].includes(s.room.status);
  // a clock that ran on in the background may have reached zero without anybody looking
  for (const a of rows) if (a.id !== s.attempt?.id && (await expire(s.t, a, s.at(a), s.now))) await store(s.t, a);
  // a story that is held back is there only for a team that has begun it, and nothing new begins in it
  return listed({ begun: rows.filter(a => a.started_at).map(a => a.game) }).map(game => {
    const g = info(game), on = released(game), mine = rows.filter(a => a.game === game && (on || a.started_at)), official = mine.find(a => a.kind === 'official'), a = mine.filter(isOpen).pop() ?? official ?? mine[mine.length - 1];
    const can: Card['can'] = !on ? (a && isOpen(a) ? ['resume'] : []) : !a ? ['start'] : isOpen(a) ? [a.started_at ? 'resume' : 'start'] : ['replay', ...(a.status === 'timed_out' || a.status === 'frozen' ? ['continue' as const] : [])];
    return { game, title: g.title, clockMinutes: g.clockMinutes, hintSeconds: g.hintCostSeconds, status: (a?.status ?? 'new') as Card['status'], attemptId: a?.id ?? null, kind: a?.kind ?? null, stage: a && a.stage !== 'complete' ? stageTitle(a.game, a.stage) : null, stagesDone: a?.stages_done.length ?? 0, stages: g.stages.length, leftMs: a?.started_at ? Math.round(leftMs(a, s.at(a))) : null, onTime: a?.result ? a.result.outcome === 'on_time' : null, can: inRoom && s.room!.status === 'lobby' ? [] : can };
  });
}

// ---------- choosing, switching and leaving ----------
export type PlayDo = { do: 'open'; game: GameId } | { do: 'save' } | { do: 'replay'; game: GameId } | { do: 'continue'; attempt: string } | { do: 'restart' } | { do: 'pause'; on: boolean };
/** Leaves whatever is open. It happens in the same transaction as what follows, so a team is never left between two games. */
async function leave(s: Scene, draft?: unknown) {
  const a = s.attempt;
  if (!a) return;
  if (isOpen(a)) {
    const gone = await expire(s.t, a, s.at(a), s.now);
    if (!gone) { if (draft && a.started_at) { adapterOf(a.game).draft(a.state, draft); a.draft = {}; } await rest(s.t, a, s.at(a), runsOn(s, a)); }
    await store(s.t, a);
  }
  s.attempt = null;
}
export function play(who: TeamWho, hand: Hand, what: PlayDo, draft?: unknown): Promise<{ attempt: Snapshot | null; cards: Card[] }> {
  return scene(who, async s => {
    mustLead(s, hand);
    const enter = async (a: Attempt) => { if (a.started_at) { if (!(await expire(s.t, a, s.at(a), s.now))) await wake(s.t, a, s.at(a)); await store(s.t, a); } await setView(s, a.started_at ? 'playing' : 'briefing', a.id, a.game); s.attempt = a; };
    const ended = !!s.room && ['ended', 'archived'].includes(s.room.status), roomId = s.room && !ended ? s.room.id : null;
    if ('game' in what && !GAMES[what.game]) fail('not_found');
    if (what.do === 'pause') {
      const a = s.attempt ?? fail('no_attempt');
      if (a.room_id) fail('not_allowed');
      if (isOpen(a) && a.started_at) { if (what.on) await rest(s.t, a, s.at(a), false); else await wake(s.t, a, s.at(a)); await store(s.t, a); }
    } else if (what.do === 'save') {
      if (s.attempt) mustBeLive(s, s.attempt.result ? null : s.attempt);
      await leave(s, draft); await setView(s, 'choosing', null, null);
    } else {
      if (roomId) mustBeLive(s, null);
      if (what.do === 'open') {
        const [open] = (await s.t`select * from hub.attempts where team_id = ${s.team.id} and game = ${what.game} and status in ('ready', 'running', 'saved') order by (kind = 'official') desc, created_at desc limit 1 for update`) as unknown as Attempt[];
        if (open && !open.started_at && !released(what.game)) fail('story_closed');
        if (s.attempt && open && s.attempt.id === open.id) { await enter(s.attempt); return { attempt: show(s, s.attempt), cards: await cards(s) }; }
        // the first run of a game in a room is the one that counts, and it is never started again by accident
        const [used] = roomId && !open ? await s.t`select 1 from hub.attempts where team_id = ${s.team.id} and room_id = ${roomId} and game = ${what.game} and kind = 'official'` : [];
        if (used) fail('official_used');
        await leave(s, draft);
        await enter(open ?? (await create(s.t, { teamId: s.team.id, roomId, game: what.game, kind: roomId ? 'official' : 'practice' })));
      } else if (what.do === 'replay') {
        const [official] = roomId ? await s.t`select 1 from hub.attempts where team_id = ${s.team.id} and room_id = ${roomId} and game = ${what.game} and kind = 'official' and result is not null` : [1];
        if (!official) fail('not_allowed');
        await leave(s, draft);
        await s.t`update hub.attempts set status = 'abandoned' where team_id = ${s.team.id} and game = ${what.game} and kind = 'practice' and status in ('ready', 'running', 'saved')`;
        await enter(await create(s.t, { teamId: s.team.id, roomId, game: what.game, kind: 'practice' }));
      } else if (what.do === 'continue') {
        const from = await find(s, what.attempt);
        if (from.status !== 'timed_out' && from.status !== 'frozen') fail('not_allowed');
        if (s.attempt?.id !== from.id) await leave(s, draft);
        const [again] = (await s.t`select * from hub.attempts where continued_from = ${from.id} and status in ('ready', 'running', 'saved') limit 1 for update`) as unknown as Attempt[];
        const a = again ?? (await create(s.t, { teamId: s.team.id, roomId, game: from.game, kind: 'practice', from }));
        if (!again) {
          // the same evidence goes on. The time that was spent stays spent, and the official result is not touched
          adapterOf(a.game).practise(a.state); await relocate(s.t, a, s.at(a), s.now); a.used_ms = usedMs(from, 0) - from.debit_ms; a.debit_ms = from.debit_ms; await begin(s.t, a, s.at(a), s.now); await store(s.t, a);
        }
        await enter(a);
      } else {
        const a = s.attempt ?? fail('no_attempt');
        if (a.kind === 'official') fail('not_allowed');
        await rest(s.t, a, s.at(a), false); a.status = 'abandoned'; await store(s.t, a);
        await enter(await create(s.t, { teamId: s.team.id, roomId: a.room_id && roomId, game: a.game, kind: 'practice' }));
      }
    }
    await renew(s, hand.tab);
    return { attempt: s.attempt && show(s, s.attempt), cards: await cards(s) };
  });
}

// ---------- one move ----------
export type Move = { actionId: string; expectedRevision: number; kind: string; input?: unknown; draft?: unknown; known?: string[] };
export type Moved = { outcome: string; text?: string; out?: unknown; costMs: number; revision: number; repeated?: boolean; attempt: Snapshot };
export function act(who: TeamWho, hand: Hand, attemptId: string, m: Move): Promise<Moved> {
  return scene(who, async s => {
    mustLead(s, hand);
    const a = s.attempt?.id === attemptId ? s.attempt : await find(s, attemptId), print = fingerprint({ k: m.kind, i: m.input ?? {} });
    const [old] = await s.t`select request_hash, response from hub.actions where attempt_id = ${a.id} and action_id = ${m.actionId}`;
    if (old) { if (old.request_hash !== print) fail('conflict'); return { ...old.response, repeated: true, attempt: show(s, a, m.known) }; }
    if (s.attempt?.id !== a.id) fail('no_attempt');
    mustBeLive(s, a);
    if (!a.started_at && !released(a.game)) fail('story_closed');
    const A = adapterOf(a.game), at = s.at(a);
    if (await expire(s.t, a, at, s.now)) { await store(s.t, a); return { outcome: 'blocked', costMs: 0, revision: a.revision, attempt: show(s, a, m.known) }; }
    if (m.expectedRevision !== a.revision) return fail('stale', { attempt: show(s, a, m.known) });
    const C = Object.hasOwn(A.commands, m.kind) ? A.commands[m.kind] : fail('bad_input'), input = C.input.safeParse(m.input ?? {});
    if (!input.success) return fail('bad_input');
    if (!a.started_at || a.status === 'running' || a.result) { if (m.draft && isOpen(a)) A.draft(a.state, m.draft); } else fail('not_allowed');
    const { stage, step } = a, o = C.run(a.state, input.data, { leftMs: leftMs(a, at), usedMs: usedMs(a, at), runMs: usedMs(a, at) - a.debit_ms, random: Math.random }), cost = isOpen(a) ? (o.costMs ?? 0) : 0;
    if (o.outcome !== 'blocked') {
      a.revision++;
      if (o.begins && !a.started_at) { await begin(s.t, a, at, s.now); await setView(s, 'playing', a.id, a.game); }
      if (isOpen(a) && a.started_at) {
        a.debit_ms += cost;
        if (o.outcome === 'wrong') { a.fails++; a.step_fails++; }
        if (o.experiment) a.experiments++;
        if (o.progress) a.last_progress_at = s.now;
        await mark(s.t, a, { fails: o.outcome === 'wrong' ? 1 : 0, costMs: cost });
        await relocate(s.t, a, at, s.now);
        if (A.done(a.state)) await settle(s.t, a, 'finished', at, s.now);
      }
      await store(s.t, a);
    }
    const answer = { outcome: o.outcome, ...(o.text ? { text: o.text } : {}), ...(o.out !== undefined ? { out: o.out } : {}), costMs: cost, revision: a.revision };
    // Kept without what was typed. The answer is one that this crew has already seen.
    if (o.outcome !== 'blocked') await s.t`insert into hub.actions (attempt_id, action_id, request_hash, kind, outcome, stage, step, cost_ms, revision, response) values (${a.id}, ${m.actionId}, ${print}, ${m.kind}, ${o.outcome}, ${stage}, ${step}, ${Math.round(cost)}, ${a.revision}, ${json(s.t, answer)})`;
    await renew(s, hand.tab);
    return { ...answer, attempt: show(s, a, m.known) };
  });
}

// ---------- a hint that the team asks for ----------
export type HintAsk = { actionId: string; quote: { scope: string; read: number; costMs: number } | null; draft?: unknown; known?: string[] };
export function askHint(who: TeamWho, hand: Hand, attemptId: string, m: HintAsk): Promise<Moved> {
  return scene(who, async s => {
    mustLead(s, hand);
    const a = s.attempt?.id === attemptId ? s.attempt : fail('no_attempt'), print = fingerprint({ k: '@hint', q: m.quote });
    const [old] = await s.t`select request_hash, response from hub.actions where attempt_id = ${a.id} and action_id = ${m.actionId}`;
    if (old) { if (old.request_hash !== print) fail('conflict'); return { ...old.response, repeated: true, attempt: show(s, a, m.known) }; }
    mustBeLive(s, a);
    const A = adapterOf(a.game), at = s.at(a);
    if (await expire(s.t, a, at, s.now)) { await store(s.t, a); return { outcome: 'blocked', costMs: 0, revision: a.revision, attempt: show(s, a, m.known) }; }
    if (a.status !== 'running') fail('not_allowed');
    if (m.draft) A.draft(a.state, m.draft);
    const l = A.ladder(a.state), free = (outcome: string) => ({ outcome, costMs: 0, revision: a.revision, attempt: show(s, a, m.known) });
    if (!l || !m.quote || l.scope !== m.quote.scope) return free('changed');   // the story has moved on, so nothing is given and nothing is charged
    if (l.read > m.quote.read) return free('already');                         // somebody else's clue was quicker. It is in the list, free
    const cost = A.askCostMs ? A.askCostMs(a.state) : A.hintCostMs;
    if (cost > m.quote.costMs) return free('changed');
    const { stage, step } = a, h = A.ask(a.state, leftMs(a, at));
    if (!h) return free('changed');
    a.debit_ms += cost;
    const d = await record(s.t, a, s.seat?.id ?? null, l, h, { source: 'team', costMs: cost, shown: true });
    await store(s.t, a);
    const answer = { outcome: 'done', costMs: cost, revision: a.revision };
    await s.t`insert into hub.actions (attempt_id, action_id, request_hash, kind, outcome, stage, step, cost_ms, revision, response) values (${a.id}, ${m.actionId}, ${print}, '@hint', ${d.kind}, ${stage}, ${step}, ${Math.round(cost)}, ${a.revision}, ${json(s.t, answer)})`;
    await renew(s, hand.tab);
    return { ...answer, attempt: show(s, a, m.known) };
  });
}

// ---------- the heartbeat, which carries everything back ----------
export type SyncIn = { tab: string; takeOver?: boolean; have?: { attemptId: string; revision: number; hintSeq: number; packs: string[] } | null; draft?: unknown; cards?: boolean; after?: number; shown?: string[] };
export type Clue = { id: string; title: string; text: string[]; source: string };
export type Synced = {
  serverTime: string; seat: { status: string; ready: boolean; name: string } | null; team: { id: string; name: string; view: string; linked: boolean }; hand: { mine: boolean; generation: number; free: boolean };
  room: { label: string; mode: string; status: string; leftMs: number; windowMs: number; paper: string; honour: boolean; ranking: boolean; approval: string; joined: number; ready: number; retentionDays: number; stories: GameId[]; suggested: GameId | null } | null;
  attempt: Snapshot | null; active: { id: string; game: string; status: string; clock: { leftMs: number; running: boolean } } | null; cards?: Card[]; help: { status: string } | null; notes: { id: string; seq: number; kind: string; text: string; read: boolean }[]; clues: Clue[]; savedAt: string | null;
};
export function sync(who: TeamWho, i: SyncIn): Promise<Synced> {
  return scene(who, async s => {
    const { t, now, room, seat, team } = s;
    let hand = team.controller_generation, mine = team.controller_tab === i.tab;
    if (!mine && (free(team, now) || i.takeOver)) { hand++; mine = true; await t`update hub.teams set controller_generation = ${hand} where id = ${team.id}`; team.controller_generation = hand; team.controller_tab = i.tab; }
    const a = s.attempt, gap = team.last_seen ? now.getTime() - team.last_seen.getTime() : 0;
    let changed = false;
    if (a && mine) {
      // Alone, the time while the page was closed is not counted. In a room it is, because the room went on.
      if (!a.room_id && a.active_from != null && gap > STALE) { await rest(t, a, now.getTime() - gap, false); await wake(t, a, now.getTime()); changed = true; }
      if (await expire(t, a, s.at(a), now)) changed = true;
      else if (i.draft && a.status === 'running' && (!a.room_id || room?.status === 'live')) { adapterOf(a.game).draft(a.state, i.draft); await relocate(t, a, s.at(a), now); changed = true; }
      if (a.status === 'running' && a.room_id && room?.status === 'live' && room.hint_policy.scheduled === 'automatic' && info(a.game).automaticHints && (await scheduled(s, a))) changed = true;
      if (changed) await store(t, a);
    }
    if (mine) await renew(s, i.tab);
    if (i.shown?.length && seat) {
      await t`update hub.hint_deliveries set displayed_at = coalesce(displayed_at, ${now}) where id = any(${i.shown}::uuid[]) and seat_id = ${seat.id} and expired_at is null`;
      await t`insert into hub.message_receipts (message_id, seat_id, displayed_at) select id, ${seat.id}, ${now} from hub.messages where id = any(${i.shown}::uuid[]) and room_id = ${seat.room_id} and (seat_id is null or seat_id = ${seat.id}) on conflict do nothing`;
    }
    const clues = a && seat ? await waiting(s, a) : [];
    const have = i.have && a && i.have.attemptId === a.id ? i.have : null, news = !!a && (!have || have.revision !== a.revision || have.hintSeq !== hintSeq(a));
    const [count] = room ? await t`select count(*) as joined, count(*) filter (where ready) as ready from hub.seats where room_id = ${room.id} and status = 'admitted'` : [];
    const [help] = seat ? await t`select status from hub.help_requests where seat_id = ${seat.id} and status in ('open', 'acknowledged')` : [];
    const notes = seat?.status === 'admitted' ? await t`select m.id, m.seq, m.kind, m.text, (r.acknowledged_at is not null) as read from hub.messages m left join hub.message_receipts r on r.message_id = m.id and r.seat_id = ${seat.id}
      where m.room_id = ${seat.room_id} and m.seq > ${i.after ?? 0} and r.acknowledged_at is null and (m.seat_id = ${seat.id} or (m.seat_id is null and m.created_at >= ${seat.requested_at})) order by m.seq desc limit 20` : [];
    const [{ linked }] = await t`select owner_ref is not null as linked from hub.teams where id = ${team.id}`;
    const view = a && news ? show(s, a, have?.packs, !mine) : null, live = a && clockOf(a, room, now);
    return {
      serverTime: now.toISOString(), seat: seat && { status: seat.status, ready: seat.ready, name: seat.name }, team: { id: team.id, name: team.display_name, view: team.view, linked }, hand: { mine, generation: hand, free: free(team, now) },
      room: room && { label: room.label, mode: room.mode, status: room.status, leftMs: Math.round(roomLeft(room, now)), windowMs: room.window_ms + room.extension_ms, paper: room.paper_edition, honour: room.honour_system, ranking: room.ranking, approval: room.approval, joined: count!.joined, ready: count!.ready, retentionDays: room.retention_days, stories: openStories(), suggested: openStories().find(g => g === room.suggested) ?? null },
      attempt: view, active: a && live && { id: a.id, game: a.game, status: a.status, clock: live }, ...(i.cards && (!seat || seat.status === 'admitted') ? { cards: await cards(s) } : {}), help: help ? { status: help.status } : null, notes: [...notes].reverse() as never, clues, savedAt: mine ? now.toISOString() : null
    };
  }, { waiting: true });
}
/** Clues from the host that this team has not put away. One that has come too late is marked and never shown. */
async function waiting(s: Scene, a: Attempt): Promise<Clue[]> {
  const rows = await s.t`select * from hub.hint_deliveries where seat_id = ${s.seat!.id} and source <> 'team' and acknowledged_at is null and expired_at is null order by created_at`;
  const A = adapterOf(a.game), open = a.status === 'running' ? A.tasks(a.state).map(l => l.scope) : [], late = rows.filter(d => (d.attempt_id !== a.id || !open.includes(d.scope)) && !d.displayed_at).map(d => d.id);
  if (late.length) await s.t`update hub.hint_deliveries set expired_at = ${s.now} where id = any(${late}::uuid[])`;
  return rows.filter(d => d.attempt_id === a.id && open.includes(d.scope)).map(d => ({ id: d.id, title: A.tasks(a.state).find(l => l.scope === d.scope)!.name, text: d.text, source: d.source }));
}
async function scheduled(s: Scene, a: Attempt): Promise<boolean> {
  const A = adapterOf(a.game), open = A.tasks(a.state), wait = s.room!.hint_policy.cooldownSeconds * 1000;
  const focus = open.length === 1 ? open[0].scope : A.facing?.(a.state);
  if (!focus || (a.scheduled_at && s.now.getTime() - a.scheduled_at.getTime() < wait)) return false;
  const at = s.at(a), rows = await s.t`select active_ms, active_from, hints_scheduled from hub.stage_visits where attempt_id = ${a.id} and stage = ${a.stage}`;
  const here = rows.reduce((n, v) => n + v.active_ms + (v.active_from == null ? 0 : Math.max(0, at - v.active_from)), 0), given = rows.reduce((n, v) => n + v.hints_scheduled, 0);
  if (reviewed(a.game, a.stage, here) <= given) return false;
  const d = await give(s.t, a, s.seat?.id ?? null, { source: 'scheduled', leftMs: leftMs(a, at), scope: focus });
  if (d) a.scheduled_at = s.now;
  return !!d;
}

// ---------- small things in a room ----------
export const setReady = (who: TeamWho, ready: boolean) => scene(who, async s => { if (!s.seat) fail('forbidden'); await s.t`update hub.seats set ready = ${ready} where id = ${s.seat!.id}`; return { ready }; });
export const help = (who: TeamWho, up: boolean) => scene(who, async s => {
  const seat = s.seat ?? fail('forbidden');
  if (!s.room || ['ended', 'archived'].includes(s.room.status)) fail('room_ended');
  if (up) await s.t`insert into hub.help_requests (room_id, seat_id, attempt_id, game, stage) values (${seat.room_id}, ${seat.id}, ${s.attempt?.id ?? null}, ${s.attempt?.game ?? null}, ${s.attempt?.stage ?? null}) on conflict do nothing`;
  else await s.t`update hub.help_requests set status = 'withdrawn', closed_at = ${s.now} where seat_id = ${seat.id} and status in ('open', 'acknowledged')`;
  const [h] = await s.t`select status from hub.help_requests where seat_id = ${seat.id} and status in ('open', 'acknowledged')`;
  return { help: h ? { status: h.status as string } : null };
});
/** Putting a clue or a note away. It says that somebody closed it. It does not prove that anybody read it. */
export const acknowledge = (who: TeamWho, ids: string[]) => scene(who, async s => {
  const seat = s.seat ?? fail('forbidden');
  await s.t`update hub.hint_deliveries set acknowledged_at = coalesce(acknowledged_at, ${s.now}), displayed_at = coalesce(displayed_at, ${s.now}) where id = any(${ids}::uuid[]) and seat_id = ${seat.id} and expired_at is null`;
  await s.t`insert into hub.message_receipts (message_id, seat_id, displayed_at, acknowledged_at) select id, ${seat.id}, ${s.now}, ${s.now} from hub.messages where id = any(${ids}::uuid[]) and room_id = ${seat.room_id} and (seat_id is null or seat_id = ${seat.id})
    on conflict (message_id, seat_id) do update set acknowledged_at = coalesce(hub.message_receipts.acknowledged_at, excluded.acknowledged_at)`;
  return {};
});
export { activeMs, inCharge };
/** A picture that a crew has earned. Asking for one that it has not is the same as asking for one that does not exist. */
export async function still(who: TeamWho, id: string, name: string) {
  const [a] = (await db()`select * from hub.attempts where id = ${id} and team_id = ${who.teamId}`) as unknown as Attempt[], pack = a && packOf(a.game, name);
  if (!pack || !adapterOf(a.game).view(a.state).packs.includes(pack)) return fail('not_found');
  return (await mediaFile(a.game, name)) ?? fail('not_found');
}
