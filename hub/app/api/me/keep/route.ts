import { limit, post, team, z } from '@/server/http';
import { keepCode } from '@/server/people';
export const POST = post(z.object({}).strict(), async a => { const who = await team(a); await limit('keep', who.teamId, 6, 600); return keepCode(who); });
