// A Postgres of our own on this laptop, for rehearsals and tests. Its files are in hub/.local and nothing listens outside this machine.
import { existsSync } from 'node:fs';
import EmbeddedPostgres from 'embedded-postgres';

export async function startDatabase({ folder, port, keep = true, quiet = true }) {
  const password = 'local-only', pg = new EmbeddedPostgres({ databaseDir: folder, user: 'hub', password, port, persistent: keep, onLog: quiet ? () => {} : console.log, onError: e => { if (!quiet) console.error(e); }, initdbFlags: ['--encoding=UTF8', '--locale=C'], postgresFlags: ['-c', 'listen_addresses=127.0.0.1', '-c', 'max_connections=120'] });
  const fresh = !existsSync(`${folder}/PG_VERSION`);
  if (fresh) await pg.initialise();
  await pg.start();
  if (fresh) await pg.createDatabase('hub');
  return { url: `postgres://hub:${password}@127.0.0.1:${port}/hub`, stop: () => pg.stop() };
}
