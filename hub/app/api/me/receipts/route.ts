import { id, post, team, z } from '@/server/http';
import { acknowledge } from '@/server/play';
export const POST = post(z.object({ ids: z.array(id).min(1).max(40) }).strict(), async a => acknowledge(await team(a), a.body.ids));
