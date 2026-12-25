import { post, team, z } from '@/server/http';
import { setReady } from '@/server/play';
export const POST = post(z.object({ ready: z.boolean() }).strict(), async a => setReady(await team(a), a.body.ready));
