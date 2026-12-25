import { get, host } from '@/server/http';
import { overview } from '@/server/host';
export const GET = get(async a => overview(await host(a), a.params.id));
