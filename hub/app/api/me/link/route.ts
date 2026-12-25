import { email, limit, pin, post, team, z } from '@/server/http';
import { link } from '@/server/people';
export const POST = post(z.object({ email, code: pin }).strict(), async a => { const who = await team(a); await limit('verify', a.body.email, 8, 600); return link(who, a.body.email, a.body.code); });
