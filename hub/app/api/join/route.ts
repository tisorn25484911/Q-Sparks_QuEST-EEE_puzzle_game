import { aside, limit, post, Reply, team, z } from '@/server/http';
import { join, SEAT_HOURS } from '@/server/rooms';
export const POST = post(z.object({ code: z.string().min(1).max(20), name: z.string().max(80), size: z.number().int().min(1).max(30).nullable(), seatCode: z.string().max(20).nullable() }).strict(), async ({ req, body, ip }) => {
  // A whole lecture theatre may arrive from one address, so the limit is on guessing and not on arriving
  await limit('join', ip, 300, 600);
  const { token, ...r } = await join({ ...body, from: await team({ req }).catch(() => null) });
  return new Reply(r, { door: 'team', token, hours: SEAT_HOURS }, ...(await aside(req)));
});
