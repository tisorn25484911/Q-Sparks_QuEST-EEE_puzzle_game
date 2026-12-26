import { host, id, limit, post, z } from '@/server/http';
import { roster } from '@/server/rooms';
const what = z.discriminatedUnion('do', [z.object({ do: z.enum(['admit', 'deny', 'remove', 'transfer']), seat: id }), z.object({ do: z.literal('reserve'), names: z.array(z.string().max(80)).min(1).max(10) }), z.object({ do: z.literal('admissions'), open: z.boolean() }), z.object({ do: z.literal('lock'), on: z.boolean() }), z.object({ do: z.literal('rotate') })]);
export const POST = post(what, async a => { const h = await host(a); await limit('roster', a.params.id, 200, 60); return roster(h, a.params.id, a.body); });
