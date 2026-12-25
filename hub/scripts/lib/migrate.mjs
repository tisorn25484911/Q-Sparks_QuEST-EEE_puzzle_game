import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';
import { line } from './line.mjs';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../migrations');
/** Runs what has not run yet, each file in a transaction of its own. down goes back by one. */
export async function migrate(url, { down = false, say = () => {} } = {}) {
  const sql = postgres(url, { ...line(url), max: 1, prepare: false, onnotice: () => {} });
  try {
    await sql`create table if not exists public.hub_migrations (name text primary key, at timestamptz not null default now())`;
    await sql`alter table public.hub_migrations enable row level security`;
    const done = (await sql`select name from public.hub_migrations order by name`).map(r => r.name);
    const all = readdirSync(DIR).filter(f => f.endsWith('.up.sql')).map(f => f.replace('.up.sql', '')).sort();
    if (down) {
      const last = done.at(-1);
      if (!last) return say('Nothing to undo.');
      await sql.begin(async t => { await t.unsafe(readFileSync(path.join(DIR, `${last}.down.sql`), 'utf8')); await t`delete from public.hub_migrations where name = ${last}`; });
      return say(`Undid ${last}`);
    }
    for (const name of all.filter(n => !done.includes(n))) { await sql.begin(async t => { await t.unsafe(readFileSync(path.join(DIR, `${name}.up.sql`), 'utf8')); await t`insert into public.hub_migrations (name) values (${name})`; }); say(`Applied ${name}`); }
    say('The database is up to date.');
  } finally { await sql.end(); }
}
