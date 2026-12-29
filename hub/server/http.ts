// The one door for every request: where it came from, how big it is, what shape it has, and what the answer may say.
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { COOKIE, displayOf, guestOf, hostOf, longer, teamOf, type Door, type TeamWho } from './auth';
import { env } from './env';
import { fail, HubError, TEXT } from './errors';
import { limit } from './limits';
import registry from '../lib/generated/registry.json';
import type { GameId } from './rules/types';

type Cookie = { door: Door; token: string | null; hours?: number };
export class Reply { cookies: Cookie[]; constructor(public body: unknown, ...cookies: Cookie[]) { this.cookies = cookies; } }
export type Ask<B> = { req: NextRequest; params: Record<string, string>; body: B; ip: string };
type Ctx = { params: Promise<Record<string, string>> };   // a route without a name in its path is given nothing here
const PRIVATE = { 'cache-control': 'private, no-store', vary: 'cookie', 'x-content-type-options': 'nosniff' };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sameSite(req: NextRequest) {
  const from = req.headers.get('origin'), host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  let ok = false;
  try { ok = !!from && new URL(from).host === host; } catch { ok = false; }
  if (!ok || req.headers.get('x-qsparks') !== '1') fail('bad_origin');
}
async function read(req: NextRequest) {
  const raw = await req.text();
  if (raw.length > 60_000) fail('bad_input');
  try { return raw ? JSON.parse(raw) : {}; } catch { return fail('bad_input'); }
}
function answer(r: unknown) {
  if (r instanceof Response) return r;
  const rep = r instanceof Reply ? r : new Reply(r), res = NextResponse.json(rep.body ?? {}, { headers: PRIVATE });
  for (const c of rep.cookies) res.cookies.set(COOKIE[c.door], c.token ?? '', { httpOnly: true, sameSite: 'lax', secure: env.secureCookies, path: '/', maxAge: c.token ? (c.hours ?? 24) * 3600 : 0 });
  return res;
}
/** The line to the database was lost, or nothing came back on it. A page takes an answer without a reason as a lost connection, and asks again with the same id. */
const LINE = /_TIMEOUT$|^CONNECTION_|^E[A-Z]+$|^(08|53|57P)/;
function broken(e: unknown, req: NextRequest) {
  if (e instanceof HubError) return NextResponse.json({ error: { code: e.code, text: e.message, ...e.data } }, { status: e.status, headers: PRIVATE });
  // the kind of fault and the place, and nothing that was sent
  console.error('hub fault', req.method, req.nextUrl.pathname.replace(/[0-9a-f-]{36}/gi, ':id'), e instanceof Error ? `${e.name} ${env.local ? e.message : ''} ${(e as { code?: string }).code ?? ''} ${e.stack?.split('\n').slice(1, 4).join(' ')}` : 'unknown');
  if (LINE.test((e as { code?: string } | null)?.code ?? '')) return NextResponse.json({}, { status: 503, headers: PRIVATE });
  return NextResponse.json({ error: { code: 'server', text: TEXT.server } }, { status: 500, headers: PRIVATE });
}
async function params(c: Ctx) { const p = (await c.params) ?? {}; for (const k of ['id', 'seat']) if (p[k] && !uuid.test(p[k])) fail('not_found'); return p; }
const ipOf = (req: NextRequest) => req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local';

export const post = <T extends z.ZodType>(shape: T, fn: (a: Ask<z.infer<T>>) => Promise<unknown>) => async (req: NextRequest, c: Ctx) => {
  try {
    sameSite(req);
    const body = shape.safeParse(await read(req));
    if (!body.success) return fail('bad_input');
    return answer(await fn({ req, params: await params(c), body: body.data, ip: ipOf(req) }));
  } catch (e) { return broken(e, req); }
};
export const get = (fn: (a: Ask<null>) => Promise<unknown>) => async (req: NextRequest, c: Ctx) => { try { return answer(await fn({ req, params: await params(c), body: null, ip: ipOf(req) })); } catch (e) { return broken(e, req); } };

export const team = (a: { req: NextRequest }) => teamOf(a.req.cookies.get(COOKIE.team)?.value);
/** An explorer who takes a seat is put aside, and comes back when the seat is given up. */
export const aside = async (req: NextRequest): Promise<Cookie[]> => { const raw = req.cookies.get(COOKIE.team)?.value; return (await guestOf(raw)) ? [{ door: 'kept', token: raw!, hours: env.guestDays * 24 }] : []; };
/** The cookie of an explorer grows with every day that they come back. */
export const stay = async (req: NextRequest, who: TeamWho): Promise<Cookie[]> => { const raw = req.cookies.get(COOKIE.team)?.value; return who.kind === 'guest' && (await longer(raw, env.guestDays)) ? [{ door: 'team', token: raw!, hours: env.guestDays * 24 }] : []; };
export const kept = async (req: NextRequest) => { const raw = req.cookies.get(COOKIE.kept)?.value; return (await guestOf(raw)) ? raw! : null; };
export const host = (a: { req: NextRequest }) => hostOf(a.req.cookies.get(COOKIE.host)?.value);
export const projector = (a: { req: NextRequest }) => displayOf(a.req.cookies.get(COOKIE.display)?.value);
export const file = (body: string, name: string, type = 'text/csv; charset=utf-8') => new Response(body, { headers: { ...PRIVATE, 'content-type': type, 'content-disposition': `attachment; filename="${name}"` } });
export { limit, z };

// shapes that several doors share
export const id = z.string().regex(uuid), words = (max: number) => z.string().trim().min(1).max(max), hand = { tab: id, generation: z.number().int().min(0) };
export const email = z.string().trim().toLowerCase().max(200).regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/), pin = z.string().trim().regex(/^\d{6,10}$/);
export const draft = z.record(z.string(), z.unknown()).optional(), known = z.array(z.string().max(40)).max(80).optional();
export const gameId = z.enum(registry.games.map(g => g.id) as [GameId, ...GameId[]]);
