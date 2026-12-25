// npm run seed                              a practice room for a host. Eight pretend teams knock, and everything after that is up to you
// npm run seed -- --teams 4 --pace 1        fewer of them, and as slow as people. Without it they are about three times as fast
//
// They play the real stories by the published solutions, get things wrong, raise a hand and wait for you. Nothing they do counts anywhere.
import { hostCaller } from './lib/caller.mjs';
import { around, clock, GAMES, NAMES, sleep, Team } from './lib/teams.mjs';

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const url = new URL(arg('url', 'http://localhost:3100')).origin, count = Math.min(10, Math.max(1, Number(arg('teams', '8')) || 8)), pace = Number(arg('pace', '0.35')) || 0.35;
const h = await hostCaller(url), room = await h.must('/api/rooms', { label: 'Practice room', mode: 'festival', capacity: 10, minutes: 75, approval: 'approval', paper: 'digital', ranking: false, display: { names: true, progress: true }, hints: { scheduled: 'suggest', cooldownSeconds: 120 }, retentionDays: 1 });
console.log(`\n  ${url}/host/rooms/${room.id}\n\n  ${count} pretend teams are on their way. Let them in and start the room, and they will need you.\n  Ctrl-C sends them home.\n`);

const teams = NAMES.slice(0, count).map((n, i) => new Team(url, n, { size: 3 + (i % 5), pace: pace * (0.8 + i * 0.07) })), at = () => new Date().toLocaleTimeString('en-GB');
/** Now and then a team is stuck. It raises a hand, and after three minutes without a word it finds the way by itself. */
const before = async t => {
  if (Math.random() > 0.1) return;
  await t.raise(); console.log(`  ${at()}  ${t.name} raises a hand`);
  const had = t.got.size, until = clock() + 180_000;
  while (clock() < until && t.got.size === had && !t.over && t.room?.status !== 'ended') await sleep(500);
  if (t.got.size > had) console.log(`  ${at()}  ${t.name} has your answer`);
  await sleep(around(7000, 0.5)); await t.raise(false);
};
const HOUR = 3_600_000, ORDERS = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [1, 0, 2], [2, 1, 0]];
await Promise.all(teams.map(async (t, i) => {
  await sleep(i * 1800 + Math.random() * 1200);
  if (!(await t.knock(room.code)).ok) return;
  void t.stay();
  if ((await t.until(b => b.seat?.status === 'admitted', 4 * HOUR)) == null) return;
  await sleep(around(6000, 0.6)); await t.ready();
  if ((await t.until(b => b.room?.status === 'live', 4 * HOUR)) == null) return;
  await t.evening(ORDERS[i % 6].map(n => GAMES[n]), { slip: i % 3, before });
  await t.until(b => b.room?.status === 'ended', 4 * HOUR); t.over = true;
  for (const f of t.faults) console.log(`  ${f}`);
}));
console.log('\n  The evening is over, and the report is on your desk.\n');
process.exit(0);
