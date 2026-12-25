import { closeSession } from '@/server/auth';
import { env } from '@/server/env';
import { kept, post, Reply, team, z } from '@/server/http';
export const POST = post(z.object({}).strict(), async a => {
  const who = await team(a).catch(() => null), before = who?.kind === 'seat' ? await kept(a.req) : null;
  if (who) await closeSession(who.sessionId);
  return new Reply({}, { door: 'team', token: before, hours: env.guestDays * 24 }, { door: 'kept', token: null });
});
