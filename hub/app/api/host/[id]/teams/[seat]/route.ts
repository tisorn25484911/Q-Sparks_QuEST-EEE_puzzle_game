import { get, host } from '@/server/http';
import { detail } from '@/server/host';
export const GET = get(async a => detail(await host(a), a.params.id, a.params.seat));
