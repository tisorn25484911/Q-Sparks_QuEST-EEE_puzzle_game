import { draft, hand, id, known, limit, post, team, z } from '@/server/http';
import { askHint } from '@/server/play';
export const POST = post(z.object({ ...hand, attemptId: id, actionId: id, quote: z.object({ scope: z.string().max(80), read: z.number().int().min(0), costMs: z.number().min(0) }).nullable(), draft, known }).strict(),
  async a => { const who = await team(a), { tab, generation, attemptId, ...m } = a.body; await limit('hint', who.teamId, 40, 60); return askHint(who, { tab, generation }, attemptId, m); });
