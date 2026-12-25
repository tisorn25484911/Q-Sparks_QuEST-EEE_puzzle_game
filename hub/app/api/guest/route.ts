import { email, kept, limit, pin, post, Reply, z } from '@/server/http';
import { env } from '@/server/env';
import { fail } from '@/server/errors';
import { byAccount, byKeepCode, newGuest } from '@/server/people';
const shape = z.union([z.object({ name: z.string().max(80) }).strict(), z.object({ keep: z.string().max(40) }).strict(), z.object({ email, code: pin }).strict(), z.object({ back: z.literal(true) }).strict()]);
export const POST = post(shape, async ({ req, body, ip }) => {
  await limit('guest', ip, 400, 600);
  if ('email' in body) await limit('verify', body.email, 8, 600);
  if ('back' in body) return new Reply({}, { door: 'team', hours: env.guestDays * 24, token: (await kept(req)) ?? fail('signed_out') }, { door: 'kept', token: null });
  return new Reply({}, { door: 'team', hours: env.guestDays * 24, token: 'name' in body ? await newGuest(body.name) : 'keep' in body ? await byKeepCode(body.keep) : await byAccount(body.email, body.code) });
});
