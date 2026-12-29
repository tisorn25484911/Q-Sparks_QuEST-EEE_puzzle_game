// npm run backup -- ~/hub.backup              writes every row of DATABASE_URL into one file
// npm run backup -- --restore ~/hub.backup    puts it into a database that has the tables and nothing in them yet
//
// The free plan of Supabase keeps no backups. The file has the names of teams in it, so it belongs outside this repository.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { backup, restore } from './lib/backup.mjs';
const back = process.argv.includes('--restore'), name = process.argv.slice(2).find(a => !a.startsWith('--')), stop = text => { console.error(text); process.exit(1); };
if (!process.env.DATABASE_URL) stop('DATABASE_URL is not set.');
if (!name) stop(`Say which file, such as npm run backup -- ${back ? '--restore ' : ''}~/hub.backup`);
const file = path.resolve(name), top = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
if (!back && !path.relative(top, file).startsWith('..')) stop('The file has the names of teams in it. Give it a place outside this repository.');
if (!back && existsSync(file)) stop('There is a file of this name already.');
if (back && !existsSync(file)) stop('There is no file of this name.');
try { const kept = await (back ? restore : backup)(process.env.DATABASE_URL, file), n = Object.values(kept); console.log(`${n.reduce((a, b) => a + b, 0)} rows of ${n.length} tables ${back ? 'are back' : `are in ${file}`}`); }
catch (e) { stop(e.message); }
