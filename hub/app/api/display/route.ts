import { get, limit, post, projector, Reply, z } from '@/server/http';
import { display } from '@/server/reports';
import { openDisplay } from '@/server/rooms';
export const GET = get(async a => display(await projector(a)));
export const POST = post(z.object({ key: z.string().max(60) }).strict(), async ({ body, ip }) => { await limit('display', ip, 30, 600); return new Reply({}, { door: 'display', hours: 12, token: await openDisplay(body.key) }); });
