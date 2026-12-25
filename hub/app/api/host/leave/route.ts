import { closeSession } from '@/server/auth';
import { host, post, Reply, z } from '@/server/http';
export const POST = post(z.object({}).strict(), async a => { const h = await host(a).catch(() => null); if (h) await closeSession(h.sessionId); return new Reply({}, { door: 'host', token: null }); });
