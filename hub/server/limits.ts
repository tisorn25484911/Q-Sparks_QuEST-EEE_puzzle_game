import { db } from './db';
import { fail } from './errors';
import { hash } from './secrets';

/** Counts how often something was tried in one stretch of time. The key is hashed, so no address is stored. */
export async function limit(what: string, who: string, max: number, seconds: number) {
  const key = `${what}:${hash(who).slice(0, 24)}`;
  const [r] = await db()`insert into hub.rate_limits (key, window_start) values (${key}, to_timestamp(floor(extract(epoch from now()) / ${seconds}::int) * ${seconds}::int))
    on conflict (key, window_start) do update set hits = hub.rate_limits.hits + 1 returning hits`;
  if (r.hits > max) fail('slow_down', { seconds });
}
