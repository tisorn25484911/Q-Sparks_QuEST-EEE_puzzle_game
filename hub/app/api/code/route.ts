import { requestCode } from '@/server/auth';
import { email, limit, post, z } from '@/server/http';
export const POST = post(z.object({ email }).strict(), async ({ body, ip }) => { await limit('mail', body.email, 4, 600); await limit('mail-ip', ip, 30, 600); return requestCode(body.email); });
