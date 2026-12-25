import { limit, post, team, z } from '@/server/http';
import { help } from '@/server/play';
export const POST = post(z.object({ up: z.boolean() }).strict(), async a => { const who = await team(a); await limit('help', who.teamId, 30, 60); return help(who, a.body.up); });
