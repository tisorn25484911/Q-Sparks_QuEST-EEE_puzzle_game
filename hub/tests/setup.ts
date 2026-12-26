import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
// @ts-expect-error a plain script
import { startDatabase } from '../scripts/lib/database.mjs';
// @ts-expect-error a plain script
import { migrate } from '../scripts/lib/migrate.mjs';

export default async function () {
  const folder = mkdtempSync(path.join(tmpdir(), 'qs-hub-test-')), port = 54700 + Math.floor(Math.random() * 200);
  const pg = await startDatabase({ folder: path.join(folder, 'pg'), port, keep: false });
  // up, down and up again, so the way back is tried every time as well
  await migrate(pg.url); for (let i = 0; i < 2; i++) await migrate(pg.url, { down: true }); await migrate(pg.url);
  Object.assign(process.env, { DATABASE_URL: pg.url, HUB_SECRET: 'only-for-tests-only-for-tests', HUB_LOCAL: '1', HUB_LOCAL_CODE: '424242', HUB_HOST_CODE: 'Only_For_Tests', DATABASE_POOL: '30' });
  return async () => { await pg.stop(); rmSync(folder, { recursive: true, force: true }); };
}
