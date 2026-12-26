import postgres, { type Sql, type TransactionSql } from 'postgres';
import { env } from './env';
import { line } from '../scripts/lib/line.mjs';

const connect = (o: { max?: number; query_timeout?: number } = {}) => postgres(env.databaseUrl, {
  ...line(env.databaseUrl),
  prepare: false,                      // works behind Supabase's transaction pooler
  max_pipeline: 1,                     // so does this. Before its version 2.10 that pooler loses answers when several questions stand on one line at once, and a page would wait for nothing
  max: Number(process.env.DATABASE_POOL || 8),
  idle_timeout: 20,
  connect_timeout: 8,
  queue_timeout: 8, query_timeout: 6, cancel_timeout: 2,   // seconds. If an answer is lost all the same, the page hears of it before it gives up, and asks again
  onnotice: () => {},
  types: { bigint: { to: 20, from: [20], serialize: (x: unknown) => String(x), parse: (x: string) => Number(x) } },   // milliseconds, far below 2^53
  ...o
});
const g = globalThis as unknown as { __hubSql?: Sql };
export const db = (): Sql => (g.__hubSql ??= connect() as unknown as Sql);
export const closeDb = async () => { await g.__hubSql?.end({ timeout: 2 }); g.__hubSql = undefined; };

export type Tx = TransactionSql;
export type Q = Sql | TransactionSql;
export const tx = <T>(fn: (t: Tx) => Promise<T>): Promise<T> => db().begin(fn as never) as Promise<T>;
/** The same on a line of its own and without a limit, for the work of the night. No page waits for it. */
export const slowly = async <T>(fn: (t: Tx) => Promise<T>): Promise<T> => { const own = connect({ max: 1, query_timeout: 0 }); try { return await (own.begin(fn as never) as Promise<T>); } finally { await own.end({ timeout: 2 }); } };
/** The time after every lock has been taken. now() would be the time when the transaction began, before it had to wait. */
export const clockNow = async (t: Q): Promise<Date> => new Date((await t`select clock_timestamp() as now`)[0].now);
export const json = (t: Q, v: unknown) => (t as Sql).json(v as never);
