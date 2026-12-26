import { host, id, limit, post, z } from '@/server/http';
import { preview } from '@/server/host';
export const POST = post(z.object({ seats: z.union([z.literal('all'), z.literal('help'), z.array(id).min(1).max(10)]), focus: z.record(id, z.string().max(80)).optional() }).strict(), async a => { const h = await host(a); await limit('preview', a.params.id, 90, 60); return preview(h, a.params.id, a.body); });
