import { NextRequest } from 'next/server';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { closeDb, db, slowly } from '../server/db';
import { fail } from '../server/errors';
import { post, z } from '../server/http';

afterAll(closeDb);
const ask = async (e: () => never) => { const r = await post(z.object({}), async () => e())(new NextRequest('http://localhost/api/x', { method: 'POST', headers: { origin: 'http://localhost', host: 'localhost', 'x-qsparks': '1' }, body: '{}' }), { params: Promise.resolve({}) }); return [r.status, await r.json()]; };
const broken = (code?: string) => () => { throw Object.assign(new Error('in a test'), { code }); };
describe('the line to the database', () => {
  // On 26 December 2026 one request in two hundred waited for nothing on the real website. The pooler of Supabase had lost the answer.
  it('has one question on it at a time, and none waits for ever', () => { const o = db().options as unknown as Record<string, number>; expect(o.max_pipeline).toBe(1); for (const k of ['queue_timeout', 'query_timeout', 'connect_timeout']) { expect(o[k]).toBeGreaterThan(0); expect(o[k]).toBeLessThan(12); } });
  it('gives the work of the night a line without a limit, and closes it again', async () => {
    const mine = await db()`select pg_backend_pid() as pid`, lines = async () => (await db()`select count(*)::int as n from pg_stat_activity where datname = current_database() and pid = any(${pids}::int[])`)[0].n, pids: number[] = [];
    expect(await slowly(async t => { pids.push((await t`select pg_backend_pid() as pid`)[0].pid); return 'done'; })).toBe('done'); expect(pids[0]).not.toBe(mine[0].pid);
    await expect(slowly(async t => { pids.push((await t`select pg_backend_pid() as pid`)[0].pid); throw new Error('on purpose'); })).rejects.toThrow('on purpose'); await vi.waitFor(async () => expect(await lines()).toBe(0));
  });
  it('is quiet about its trouble, so a page asks again by itself', async () => {
    const say = vi.spyOn(console, 'error').mockImplementation(() => {});
    for (const c of ['QUERY_TIMEOUT', 'QUEUE_TIMEOUT', 'CONNECT_TIMEOUT', 'CONNECTION_CLOSED', 'CONNECTION_DESTROYED', 'ECONNRESET', '08006', '53300', '57P01']) expect(await ask(broken(c))).toEqual([503, {}]);
    expect(say).toHaveBeenCalledTimes(9); say.mockRestore();
  });
  it('does not hide a mistake of ours, or a rule', async () => {
    const say = vi.spyOn(console, 'error').mockImplementation(() => {});
    for (const c of [undefined, '23505', '42P01', 'ERR_ASSERTION']) { const [status, body] = await ask(broken(c)); expect(status).toBe(500); expect(body.error.code).toBe('server'); }
    say.mockRestore(); const [status, body] = await ask(() => fail('room_full')); expect(status).toBe(409); expect(body.error.code).toBe('room_full');
  });
});
