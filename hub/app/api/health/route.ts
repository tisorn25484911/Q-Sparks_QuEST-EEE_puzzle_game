import { db } from '@/server/db';
import { get } from '@/server/http';
export const GET = get(async () => { await db()`select 1`; return { ok: true }; });
