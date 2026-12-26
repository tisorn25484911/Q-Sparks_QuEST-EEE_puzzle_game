import { limit, post, Reply, z } from '@/server/http';
import { hostIn } from '@/server/people';
export const POST = post(z.object({ code: z.string().min(1).max(80) }).strict(), async ({ body, ip }) => { await limit('host', ip, 30, 600); return new Reply({}, { door: 'host', hours: 14, token: await hostIn(body.code) }); });
