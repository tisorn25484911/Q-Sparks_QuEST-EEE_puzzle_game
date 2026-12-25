// npm run dev                    a whole hub on this laptop: a database of its own, one host, and pages that reload
// npm run dev -- --built         the same with the finished build, as it would run in the hall
// npm run dev -- --built --lan   and other laptops in the same Wi-Fi may come in. Without this nobody else can reach it
import { randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { connect } from 'node:net';
import { networkInterfaces } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';
import { migrate } from './lib/migrate.mjs';

const HUB = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), LOCAL = path.join(HUB, '.local'), arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const port = arg('port', '3100'), pgPort = Number(arg('db-port', '54329')), built = process.argv.includes('--built'), lan = process.argv.includes('--lan'), folder = arg('data', 'pg');
mkdirSync(LOCAL, { recursive: true });
const file = path.join(LOCAL, 'settings.json'), keep = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { secret: randomBytes(32).toString('base64url'), code: String(100000 + (randomBytes(4).readUInt32BE() % 900000)), host: 'host@hub.local' };
writeFileSync(file, JSON.stringify(keep, null, 1), { mode: 0o600 });
const near = lan ? Object.values(networkInterfaces()).flat().filter(n => n.family === 'IPv4' && !n.internal).map(n => `http://${n.address}:${port}`) : [];
const doors = () => console.log(`\n  Teams   http://localhost:${port}${near.map(n => `\n          ${n}`).join('')}\n  Host    http://localhost:${port}/host   ${keep.host}   code ${keep.code}\n`);
// two hubs never share a database, so a second start looks around first
const taken = p => new Promise(ok => { const c = connect(p, '127.0.0.1', () => { c.destroy(); ok(true); }); c.on('error', () => ok(false)); });
const lock = path.join(LOCAL, folder, 'postmaster.pid'), held = existsSync(lock) && (await taken(Number(readFileSync(lock, 'utf8').split('\n')[3])));
const leave = (text, code = 1) => { console.error(`\n  ${text}\n`); process.exit(code); };
if (await taken(Number(port))) {
  const hub = held && (await fetch(`http://localhost:${port}/api/health`, { signal: AbortSignal.timeout(3000) }).then(r => r.json()).catch(() => null));
  if (hub?.ok) { doors(); leave('The hub is running already.', 0); }
  leave(`Another program is using port ${port}. Try npm run dev -- --port ${Number(port) + 10}`);
}
if (held) leave('Another hub is using this database. Stop it, and start again.');
if (await taken(pgPort)) leave(`Another program is using port ${pgPort}. Try npm run dev -- --db-port ${pgPort + 10}`);

if (!existsSync(path.join(HUB, 'lib/generated/registry.json'))) { const r = spawn(process.execPath, ['scripts/build-games.mjs'], { cwd: HUB, stdio: 'inherit' }); await new Promise(ok => r.on('exit', ok)); }
const { startDatabase } = await import('./lib/database.mjs'), pg = await startDatabase({ folder: path.join(LOCAL, folder), port: pgPort });
await migrate(pg.url, { say: console.log });
const sql = postgres(pg.url, { max: 1 });
await sql`insert into hub.hosts (email, name) values (${keep.host}, 'Local host') on conflict do nothing`;
await sql.end();
const app = spawn(path.join(HUB, 'node_modules/.bin/next'), [built ? 'start' : 'dev', '--port', port, '--hostname', lan ? '0.0.0.0' : '127.0.0.1'], { cwd: HUB, stdio: 'inherit', env: { ...process.env, DATABASE_URL: pg.url, HUB_SECRET: keep.secret, HUB_LOCAL: '1', HUB_LOCAL_CODE: keep.code, NEXT_TELEMETRY_DISABLED: '1' } });
doors();
let done = false;
const stop = async () => { if (done) return; done = true; app.kill('SIGTERM'); await pg.stop(); process.exit(0); };
process.on('SIGINT', stop); process.on('SIGTERM', stop); app.on('exit', stop);
