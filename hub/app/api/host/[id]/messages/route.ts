import { host, id, limit, post, words, z } from '@/server/http';
import { message } from '@/server/host';
export const POST = post(z.object({ commandId: id, seat: id.nullable(), text: words(400) }).strict(), async a => { const h = await host(a); await limit('message', a.params.id, 40, 60); return message(h, a.params.id, a.body); });
