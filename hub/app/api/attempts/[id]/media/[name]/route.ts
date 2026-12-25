import { get, team } from '@/server/http';
import { fail } from '@/server/errors';
import { still } from '@/server/play';

export const GET = get(async a => {
  if (!/^[a-zA-Z0-9.-]{1,60}$/.test(a.params.name)) fail('not_found');
  const f = await still(await team(a), a.params.id, a.params.name), body = new Uint8Array(f.body), all = body.length;
  const head = { 'content-type': f.type, 'cache-control': 'private, max-age=600', 'x-content-type-options': 'nosniff', 'accept-ranges': 'bytes' };
  // Safari asks for a film in pieces and plays nothing without them
  const m = /^bytes=(\d*)-(\d*)$/.exec(a.req.headers.get('range') ?? '');
  if (!m || (!m[1] && !m[2])) return new Response(body, { headers: head });
  const from = m[1] ? +m[1] : Math.max(0, all - +m[2]), to = m[1] && m[2] ? Math.min(+m[2], all - 1) : all - 1;
  if (from > to) return new Response(null, { status: 416, headers: { ...head, 'content-range': `bytes */${all}` } });
  return new Response(body.subarray(from, to + 1), { status: 206, headers: { ...head, 'content-range': `bytes ${from}-${to}/${all}` } });
});
