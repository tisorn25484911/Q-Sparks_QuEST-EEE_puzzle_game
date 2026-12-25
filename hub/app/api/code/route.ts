import { email, limit, post, z } from '@/server/http';
import { sendCode } from '@/server/people';
export const POST = post(z.object({ email, host: z.boolean() }).strict(), async ({ body, ip }) => { await limit('mail', body.email, 4, 600); await limit('mail-ip', ip, 30, 600); return sendCode(body.email, body.host); });
