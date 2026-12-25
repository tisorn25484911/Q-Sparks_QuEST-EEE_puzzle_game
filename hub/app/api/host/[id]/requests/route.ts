import { host, id, post, z } from '@/server/http';
import { request } from '@/server/host';
export const POST = post(z.object({ seat: id, do: z.enum(['acknowledge', 'resolve']) }).strict(), async a => request(await host(a), a.params.id, a.body.seat, a.body.do));
