import { timingSafeEqual } from 'node:crypto';
import { env } from '@/server/env';
import { fail } from '@/server/errors';
import { get } from '@/server/http';
import { purge } from '@/server/people';
// Called once a day by the scheduler, which knows CRON_SECRET
export const GET = get(async a => { const want = Buffer.from(`Bearer ${env.cronSecret}`), got = Buffer.from(a.req.headers.get('authorization') ?? ''); if (!env.cronSecret || want.length !== got.length || !timingSafeEqual(want, got)) fail('forbidden'); return purge(); });
