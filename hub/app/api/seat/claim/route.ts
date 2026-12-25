import { aside, limit, post, Reply, z } from '@/server/http';
import { claim, SEAT_HOURS } from '@/server/rooms';
export const POST = post(z.object({ code: z.string().min(1).max(20) }).strict(), async ({ req, body, ip }) => { await limit('claim', ip, 30, 600); return new Reply({}, { door: 'team', token: (await claim(body.code)).token, hours: SEAT_HOURS }, ...(await aside(req))); });
