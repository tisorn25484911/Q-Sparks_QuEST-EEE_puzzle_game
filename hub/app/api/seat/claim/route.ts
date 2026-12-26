import { aside, limit, post, Reply, z } from '@/server/http';
import { claim, SEAT_HOURS } from '@/server/rooms';
export const POST = post(z.object({ code: z.string().min(1).max(20) }).strict(), async ({ req, body, ip }) => {
  // Many rooms with seat codes can arrive from the one address of a hall, just as in join
  await limit('claim', ip, 300, 600);
  return new Reply({}, { door: 'team', token: (await claim(body.code)).token, hours: SEAT_HOURS }, ...(await aside(req)));
});
