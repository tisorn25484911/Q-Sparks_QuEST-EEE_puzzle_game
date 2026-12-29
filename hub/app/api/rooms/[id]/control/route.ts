import { gameId, host, limit, post, words, z } from '@/server/http';
import { control } from '@/server/rooms';
const revision = z.number().int(), when = z.iso.datetime({ offset: true });
const what = z.discriminatedUnion('do', [z.object({ do: z.enum(['start', 'pause', 'resume', 'archive']), revision, reason: z.string().max(200).optional() }), z.object({ do: z.literal('end'), revision }), z.object({ do: z.literal('extend'), revision, minutes: z.number().int().min(1).max(60), reason: words(200) }), z.object({ do: z.literal('outage'), revision, from: when, to: when, reason: words(200) }), z.object({ do: z.literal('suggest'), revision, game: gameId.nullable() })]);
export const POST = post(what, async a => { const h = await host(a); await limit('control', a.params.id, 60, 60); return control(h, a.params.id, a.body); });
