import type { Q } from './db';
import { db } from './db';
import { env } from './env';
import { fail } from './errors';
import { hash, token } from './secrets';

/** `kept` remembers an explorer while the same laptop sits in a room, so an event never costs anybody what they had played before. */
export const COOKIE = { team: 'qs_team', kept: 'qs_guest', host: 'qs_host', display: 'qs_display' } as const;
export type Door = keyof typeof COOKIE;
export type TeamWho = { kind: 'guest' | 'seat'; sessionId: string; teamId: string; seatId: string | null; roomId: string | null };
export type HostWho = { kind: 'host'; sessionId: string; hostId: string; name: string };
export type DisplayWho = { kind: 'display'; sessionId: string; roomId: string };

type Fresh = { kind: 'guest' | 'seat' | 'host' | 'display'; teamId?: string; seatId?: string; roomId?: string; hostId?: string; hours: number };
/** A host's session holds for as long as the hosting code does. With a new code, everybody who came in with the old one is out at once. */
const mark = (kind: Fresh['kind'], raw: string) => hash(kind === 'host' ? `${raw} ${env.hostCode ?? ''}` : raw);
/** Makes a session and returns the token that goes into the cookie. Only its hash is kept. */
export async function openSession(t: Q, s: Fresh): Promise<string> {
  const raw = token();
  await t`insert into hub.sessions (token_hash, kind, team_id, seat_id, room_id, host_id, expires_at)
    values (${mark(s.kind, raw)}, ${s.kind}, ${s.teamId ?? null}, ${s.seatId ?? null}, ${s.roomId ?? null}, ${s.hostId ?? null}, now() + make_interval(hours => ${s.hours}))`;
  return raw;
}
const find = async (raw: string | undefined, kind: Fresh['kind'] = 'seat') => (raw && raw.length < 100 ? (await db()`select * from hub.sessions where token_hash = ${mark(kind, raw)}`)[0] : undefined);

export async function teamOf(raw: string | undefined): Promise<TeamWho> {
  const s = await find(raw);
  if (!s || !s.team_id || (s.kind !== 'guest' && s.kind !== 'seat')) return fail('signed_out');
  if (s.revoked_at) return fail(s.revoked_why === 'moved' ? 'seat_moved' : s.revoked_why === 'removed' ? 'seat_closed' : 'signed_out');
  if (new Date(s.expires_at) < new Date()) return fail('signed_out');
  return { kind: s.kind, sessionId: s.id, teamId: s.team_id, seatId: s.seat_id, roomId: s.room_id };
}
export const guestOf = async (raw: string | undefined) => { const w = raw ? await teamOf(raw).catch(() => null) : null; return w?.kind === 'guest' ? w : null; };
/** An explorer who comes back within the thirty days gets thirty new ones. Once a day is enough. */
export async function longer(raw: string | undefined, days: number): Promise<boolean> {
  if (!raw) return false;
  return (await db()`update hub.sessions set expires_at = now() + make_interval(days => ${days}) where token_hash = ${hash(raw)} and kind = 'guest' and revoked_at is null and expires_at between now() and now() + make_interval(days => ${days - 1}) returning id`).length > 0;
}
export async function hostOf(raw: string | undefined): Promise<HostWho> {
  const s = await find(raw, 'host');
  if (!s || s.kind !== 'host' || s.revoked_at || new Date(s.expires_at) < new Date()) return fail('signed_out');
  const [h] = await db()`select id, name from hub.hosts where id = ${s.host_id} and active`;
  return h ? { kind: 'host', sessionId: s.id, hostId: h.id, name: h.name || 'Host' } : fail('signed_out');
}
export async function displayOf(raw: string | undefined): Promise<DisplayWho> {
  const s = await find(raw);
  if (!s || s.kind !== 'display' || s.revoked_at || new Date(s.expires_at) < new Date()) return fail('signed_out');
  return { kind: 'display', sessionId: s.id, roomId: s.room_id };
}
export const closeSession = async (id: string) => { await db()`update hub.sessions set revoked_at = now(), revoked_why = 'signed_out' where id = ${id} and revoked_at is null`; };

// ---------- an address, for explorers who want to keep their stories under one ----------
// Supabase Auth proves that somebody reads the mail of an address. Without its settings nobody is offered this, and no mail is ever sent.
export async function requestCode(email: string): Promise<{ sent: boolean }> {
  if (env.local) { console.log(`\n  Sign-in code for ${email}: ${env.localCode ?? '(HUB_LOCAL_CODE is not set)'}\n`); return { sent: true }; }
  if (!env.supabaseUrl || !env.supabaseKey) return fail('auth_off');
  const { createClient } = await import('@supabase/supabase-js');
  const c = createClient(env.supabaseUrl, env.supabaseKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await c.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  if (error) { console.error('sign-in mail failed', error.status, error.code); return fail(error.status === 429 ? 'slow_down' : 'server'); }
  return { sent: true };
}
/** Returns a stable reference for a verified address. The address itself is not kept for players. */
export async function verifyCode(email: string, code: string): Promise<string> {
  if (env.local) { if (!env.localCode || code !== env.localCode) return fail('code_wrong'); return `local:${hash(email.toLowerCase())}`; }
  if (!env.supabaseUrl || !env.supabaseKey) return fail('auth_off');
  const { createClient } = await import('@supabase/supabase-js');
  const c = createClient(env.supabaseUrl, env.supabaseKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await c.auth.verifyOtp({ email, token: code, type: 'email' });
  if (error || !data.user) return fail('code_wrong');
  return `supabase:${data.user.id}`;
}
