import { draft, id, limit, post, Reply, stay, team, z } from '@/server/http';
import { sync } from '@/server/play';
// The heartbeat of a team's page. It is a POST because it keeps a lease alive, and it carries the whole answer in one request.
export const POST = post(z.object({ tab: id, takeOver: z.boolean().optional(), have: z.object({ attemptId: id, revision: z.number().int(), hintSeq: z.number().int(), packs: z.array(z.string().max(40)).max(80) }).nullish(), draft, cards: z.boolean().optional(), after: z.number().int().min(0).optional(), shown: z.array(id).max(40).optional() }).strict(),
  async a => { const who = await team(a); await limit('sync', who.teamId, 200, 60); return new Reply(await sync(who, a.body), ...(await stay(a.req, who))); });
