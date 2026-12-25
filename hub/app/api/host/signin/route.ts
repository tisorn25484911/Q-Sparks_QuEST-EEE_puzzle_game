import { email, limit, pin, post, Reply, z } from '@/server/http';
import { hostIn } from '@/server/people';
export const POST = post(z.object({ email, code: pin }).strict(), async ({ body, ip }) => { await limit('verify', body.email, 8, 600); await limit('verify-ip', ip, 40, 600); return new Reply({}, { door: 'host', hours: 14, token: await hostIn(body.email, body.code) }); });
