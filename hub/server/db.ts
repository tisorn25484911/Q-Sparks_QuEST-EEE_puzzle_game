import postgres, { type Sql, type TransactionSql } from 'postgres';
import { env } from './env';
import { line } from '../scripts/lib/line.mjs';

const connect = () => postgres(env.databaseUrl, {
  ...line(env.databaseUrl),
  prepare: false,                      // works behind Supabase's transaction pooler
  max: Number(process.env.DATABASE_POOL || 8),
  idle_timeout: 20,
  connect_timeout: 10,
  onnotice: () => {},
  types: { bigint: { to: 20, from: [20], serialize: (x: unknown) => String(x), parse: (x: string) => Number(x) } }   // milliseconds, far below 2^53
});
const g = globalThis as unknown as { __hubSql?: Sql };
export const db = (): Sql => (g.__hubSql ??= connect() as unknown as Sql);
export const closeDb = async () => { await g.__hubSql?.end({ timeout: 2 }); g.__hubSql = undefined; };

export type Tx = TransactionSql;
export type Q = Sql | TransactionSql;
export const tx = <T>(fn: (t: Tx) => Promise<T>): Promise<T> => db().begin(fn as never) as Promise<T>;
/** The time after every lock has been taken. now() would be the time when the transaction began, before it had to wait. */
export const clockNow = async (t: Q): Promise<Date> => new Date((await t`select clock_timestamp() as now`)[0].now);
export const json = (t: Q, v: unknown) => (t as Sql).json(v as never);
