import { closeSync, createReadStream, openSync, writeSync } from 'node:fs';
import { createGunzip, createGzip } from 'node:zlib';
import { once } from 'node:events';
import postgres from 'postgres';
import { line } from './line.mjs';

const q = n => `"${n.replaceAll('"', '""')}"`, open = url => postgres(url, { ...line(url), max: 1, prepare: false, onnotice: () => {} });
/** The tables of the hub with the columns that hold something of their own. */
async function shape(t) {
  const out = {};
  for (const { table_name: n, column_name: c } of await t`select c.table_name, c.column_name from information_schema.columns c join information_schema.tables x using (table_schema, table_name) where c.table_schema = 'hub' and x.table_type = 'BASE TABLE' and c.is_generated = 'NEVER' order by c.table_name, c.ordinal_position`) (out[n] ??= []).push(c);
  return out;
}
const steps = async t => (await t`select name from public.hub_migrations order by name`).map(r => r.name);

/** Writes every row of the hub into one file, all of them as they were at one moment. It only reads. */
export async function backup(url, file) {
  const sql = open(url), f = openSync(file, 'wx', 0o600), z = createGzip(), kept = {}; z.on('data', b => writeSync(f, b));
  try {
    await sql.begin('isolation level repeatable read read only', async t => {
      const tables = await shape(t); z.write(`${JSON.stringify({ hub: 1, at: new Date().toISOString(), steps: await steps(t), tables })}\n`);
      for (const [n, cols] of Object.entries(tables)) {
        z.write(`${JSON.stringify({ table: n })}\n`); kept[n] = 0;
        for await (const b of await t.unsafe(`copy hub.${q(n)} (${cols.map(q).join(', ')}) to stdout`).readable()) { for (const x of b) if (x === 10) kept[n]++; if (!z.write(b)) await once(z, 'drain'); }
        z.write('\\.\n');
      }
    });
    z.end(`${JSON.stringify({ end: kept })}\n`); await once(z, 'end');
  } finally { closeSync(f); await sql.end(); }
  return kept;
}

/** Puts such a file into a database that has the same tables and nothing in them. All of it or nothing. */
export async function restore(url, file) {
  const sql = open(url), kept = {}; let head = null, now = null, out = null, end = null;
  try {
    await sql.begin(async t => {
      const keys = await t`select c.conrelid::regclass::text as tab, quote_ident(c.conname) as name, pg_get_constraintdef(c.oid) as def from pg_constraint c join pg_namespace n on n.oid = c.connamespace where n.nspname = 'hub' and c.contype = 'f'`;
      const one = async raw => {
        const s = raw.toString('utf8');
        if (!head) {
          head = JSON.parse(s); if (head.hub !== 1) throw new Error('This is no backup of the hub.');
          if (JSON.stringify(await shape(t)) !== JSON.stringify(head.tables) || JSON.stringify(await steps(t)) !== JSON.stringify(head.steps)) throw new Error(`The tables here are not those of the backup. It was made after ${head.steps.at(-1)}.`);
          for (const n of Object.keys(head.tables)) if ((await t.unsafe(`select 1 from hub.${q(n)} limit 1`)).length) throw new Error(`There is something in hub.${n} already. A backup goes only into empty tables.`);
          for (const k of keys) await t.unsafe(`alter table ${k.tab} drop constraint ${k.name}`);
        } else if (out && s === '\\.') { out.end(); await once(out, 'finish'); out = null; }
        else if (out) { kept[now]++; if (!out.write(Buffer.concat([raw, Buffer.from('\n')]))) await once(out, 'drain'); }
        else { const x = JSON.parse(s); if (x.end) end = x.end; else { now = x.table; kept[now] = 0; out = await t.unsafe(`copy hub.${q(now)} (${head.tables[now].map(q).join(', ')}) from stdin`).writable(); } }
      };
      let rest = Buffer.alloc(0);
      for await (const b of createReadStream(file).pipe(createGunzip())) { rest = Buffer.concat([rest, b]); for (let i; (i = rest.indexOf(10)) >= 0; rest = rest.subarray(i + 1)) await one(rest.subarray(0, i)); }
      if (!end || JSON.stringify(end) !== JSON.stringify(kept)) throw new Error('The file is not whole, so nothing was put back.');
      for (const k of keys) await t.unsafe(`alter table ${k.tab} add constraint ${k.name} ${k.def}`);
      for (const { t: n, c } of await t`select table_name as t, column_name as c from information_schema.columns where table_schema = 'hub' and is_identity = 'YES'`) await t.unsafe(`select setval(pg_get_serial_sequence('hub.${n}', '${c}'), coalesce(max(${q(c)}), 0) + 1, false) from hub.${q(n)}`);
    });
  } finally { await sql.end(); }
  return kept;
}
