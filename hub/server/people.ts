// Guests, their ways back to what they played, and the hosting code.
import { cleanName } from '../lib/names';
import { guestOf, openSession, teamOf, verifyCode, type TeamWho } from './auth';
import { db, slowly, tx } from './db';
import { env } from './env';
import { fail } from './errors';
import { hash, lasting, tidyCode } from './secrets';

const HOURS = env.guestDays * 24;
export async function newGuest(raw: string) {
  const name = cleanName(raw) ?? fail('name_bad');
  return tx(async t => { const [m] = await t`insert into hub.teams (kind, display_name, view) values ('guest', ${name}, 'choosing') returning id`; return openSession(t, { kind: 'guest', teamId: m.id, hours: HOURS }); });
}
/** Whose laptop this is, for the page where explorers come in. */
export async function whoIs(team: string | undefined, kept: string | undefined) {
  const name = async (id: string) => (await db()`select t.display_name as name, r.label as room, r.status from hub.teams t left join hub.seats s on s.team_id = t.id and s.status = 'admitted' left join hub.rooms r on r.id = s.room_id where t.id = ${id}`)[0];
  const [a, b] = [team ? await teamOf(team).catch(() => null) : null, await guestOf(kept)], x = a && (await name(a.teamId)), y = b && b.teamId !== a?.teamId ? await name(b.teamId) : null;
  return { here: x ? { name: x.name as string, room: x.status && !['ended', 'archived'].includes(x.status) ? (x.room as string) : null } : null, before: y ? (y.name as string) : null };
}
export async function rename(who: TeamWho, raw: string) { if (who.kind !== 'guest') fail('forbidden'); await db()`update hub.teams set display_name = ${cleanName(raw) ?? fail('name_bad')} where id = ${who.teamId}`; return {}; }
/** The way back to a guest's own stories on another device. It is the same code every time. */
export async function keepCode(who: TeamWho) { if (who.kind !== 'guest') fail('forbidden'); const code = lasting(12, `keep ${who.teamId}`); await db()`update hub.teams set keep_code_hash = ${hash(code)} where id = ${who.teamId}`; return { code: code.replace(/(.{4})(?=.)/g, '$1 ') }; }
// whoever comes in with a code or an address wants to play here, so this device leads from now on
const here = () => db()`controller_tab = null, controller_until = null, controller_generation = controller_generation + 1`;
export async function byKeepCode(code: string) {
  const [m] = await db()`update hub.teams set ${here()} where keep_code_hash = ${hash(tidyCode(code))} and purged_at is null returning id`;
  return m ? openSession(db(), { kind: 'guest', teamId: m.id, hours: HOURS }) : fail('keep_bad');
}
export async function link(who: TeamWho, email: string, code: string) { const ref = await verifyCode(email, code); await db()`update hub.teams set owner_ref = ${ref} where id = ${who.teamId}`; return {}; }
export async function byAccount(email: string, code: string) {
  const ref = await verifyCode(email, code), [m] = await db()`update hub.teams set ${here()} where id = (select id from hub.teams where owner_ref = ${ref} and kind = 'guest' and purged_at is null order by created_at desc limit 1) returning id`;
  if (m) return openSession(db(), { kind: 'guest', teamId: m.id, hours: HOURS });
  return tx(async t => { const [n] = await t`insert into hub.teams (kind, display_name, view, owner_ref) values ('guest', 'Explorer', 'choosing', ${ref}) returning id`; return openSession(t, { kind: 'guest', teamId: n.id, hours: HOURS }); });
}
/** The organisers share one code, so they share one desk as well. Each of them sees every room and can take over from another. */
export async function hostIn(code: string) {
  if (!env.hostCode) return fail('host_off');
  if (hash(code.trim()) !== hash(env.hostCode)) return fail('host_bad');
  await db()`insert into hub.hosts (email, name) select 'host', 'Host' where not exists (select 1 from hub.hosts where active) on conflict do nothing`;
  const [h] = await db()`select id from hub.hosts where active order by created_at, id limit 1`;
  return h ? openSession(db(), { kind: 'host', hostId: h.id, hours: 14 }) : fail('host_off');
}
/** Removes what a room said it would remove, when it said it would. What is left is a line that says that it happened.
    A team that keeps its runs with an account keeps the results, without the room and without the log of what was done in it. */
export async function purge() {
  return slowly(async t => {
    // a room that was opened and forgotten goes as well. It gets a month at least, because a careful host opens one early
    const rooms = await t`select id from hub.rooms where case when status in ('ended', 'archived') then ended_at < now() - make_interval(days => retention_days) else coalesce(started_at, created_at) < now() - make_interval(days => greatest(retention_days, 30)) end for update skip locked`, ids = rooms.map(r => r.id);
    const seated = ids.length ? await t`select s.team_id as id, m.owner_ref is not null as linked from hub.seats s join hub.teams m on m.id = s.team_id where s.room_id = any(${ids}::uuid[])` : [], kept = seated.filter(x => x.linked).map(x => x.id), teams = seated.filter(x => !x.linked).map(x => x.id);
    const old = (await t`select id from hub.teams where kind = 'guest' and coalesce(last_seen, created_at) < now() - make_interval(days => ${env.guestDays}) and owner_ref is null`).map(x => x.id);
    // an account that nobody has used for a year is forgotten as well
    const left = (await t`select m.id from hub.teams m where m.owner_ref is not null and not exists (select 1 from hub.teams o where o.owner_ref = m.owner_ref and coalesce(o.last_seen, o.created_at) > now() - make_interval(days => ${env.accountDays})) and not exists (select 1 from hub.seats s where s.team_id = m.id and not (s.room_id = any(${ids}::uuid[])))`).map(x => x.id);
    if (kept.length) {
      await t`delete from hub.actions where attempt_id in (select id from hub.attempts where team_id = any(${kept}::uuid[]))`;
      await t`delete from hub.hint_deliveries where attempt_id in (select id from hub.attempts where team_id = any(${kept}::uuid[]))`;
      await t`update hub.teams set active_attempt_id = null where id = any(${kept}::uuid[])`;
      await t`update hub.attempts set room_id = null, state = '{}', draft = '{}' where team_id = any(${kept}::uuid[]) and result is not null`;
    }
    const gone = [...new Set([...teams, ...old, ...left])];
    if (ids.length) await t`delete from hub.rooms where id = any(${ids}::uuid[])`;
    if (gone.length) await t`delete from hub.teams where id = any(${gone}::uuid[])`;
    await t`delete from hub.sessions where expires_at < now() - interval '1 day'`;
    await t`delete from hub.rate_limits where window_start < now() - interval '1 day'`;
    await t`delete from hub.hint_previews where expires_at < now() - interval '7 days' and not exists (select 1 from hub.hint_commands c where c.preview_id = hub.hint_previews.id)`;
    await t`insert into hub.purges (rooms, teams) values (${ids.length}, ${gone.length})`;
    return { rooms: ids.length, teams: gone.length };
  });
}
