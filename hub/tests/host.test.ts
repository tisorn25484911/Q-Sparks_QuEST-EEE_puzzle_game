import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { hostOf } from '../server/auth';
import { closeDb, db } from '../server/db';
import { env } from '../server/env';
import { listRooms } from '../server/host';
import { hostIn } from '../server/people';
import { createRoom } from '../server/rooms';
import { code, ROOM } from './lib/stage';

const CODE = 'Only_For_Tests';
afterEach(() => { env.hostCode = CODE; });
afterAll(closeDb);
describe('the hosting code', () => {
  it('opens for the code and for nothing that looks like it', async () => {
    expect((await hostOf(await hostIn(CODE))).kind).toBe('host'); expect(await code(hostIn(`  ${CODE} `))).toBe('ok');
    for (const x of ['only_for_tests', 'Only For Tests', 'OnlyForTests', 'Only_For_Test', 'Only_For_Testss', ' ', '%', 'undefined']) expect(await code(hostIn(x))).toBe('host_bad');
  });
  it('gives all organisers one desk, so each of them sees every room', async () => {
    const [a, b] = await Promise.all([hostIn(CODE), hostIn(CODE)].map(async t => hostOf(await t))); expect(b.hostId).toBe(a.hostId); expect(b.sessionId).not.toBe(a.sessionId);
    const r = await createRoom(a, { ...ROOM, label: 'Shared' }); expect((await listRooms(b)).map(x => x.id)).toContain(r.id);
  });
  it('puts everybody out when the code changes, and keeps the rooms', async () => {
    const old = await hostIn(CODE), r = await createRoom(await hostOf(old), { ...ROOM, label: 'Kept' }); env.hostCode = 'A_New_One';
    expect(await code(hostOf(old))).toBe('signed_out'); expect(await code(hostIn(CODE))).toBe('host_bad'); expect((await listRooms(await hostOf(await hostIn('A_New_One')))).map(x => x.id)).toContain(r.id);
  });
  it('lets nobody host while there is no code', async () => { const old = await hostIn(CODE); env.hostCode = undefined; for (const x of ['', ' ', 'undefined', CODE]) expect(await code(hostIn(x))).toBe('host_off'); expect(await code(hostOf(old))).toBe('signed_out'); });
  it('stands nowhere in the database', async () => { await hostIn(CODE); for (const { t } of await db()`select table_name as t from information_schema.tables where table_schema = 'hub'`) expect((await db()`select count(*)::int as n from ${db()(`hub.${t}`)} x where x::text like ${'%' + CODE + '%'}`)[0].n).toBe(0); });
});
