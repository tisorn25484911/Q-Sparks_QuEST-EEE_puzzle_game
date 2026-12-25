import { host, id, post, z } from '@/server/http';
import { send } from '@/server/host';
export const POST = post(z.object({ commandId: id, previewId: id }).strict(), async a => send(await host(a), a.params.id, a.body));
