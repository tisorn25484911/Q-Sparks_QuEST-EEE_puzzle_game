// npm run migrate             brings DATABASE_URL up to date
// npm run migrate -- --down   goes back by one. What only the last step had room for goes with it, so make a backup first
import { migrate } from './lib/migrate.mjs';
if (!process.env.DATABASE_URL) { console.error('DATABASE_URL is not set.'); process.exit(1); }
await migrate(process.env.DATABASE_URL, { down: process.argv.includes('--down'), say: console.log });
