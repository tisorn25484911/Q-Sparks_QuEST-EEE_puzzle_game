import { host, post, z } from '@/server/http';
import { displayLink } from '@/server/rooms';
export const POST = post(z.object({ on: z.boolean() }).strict(), async a => displayLink(await host(a), a.params.id, a.body.on));
