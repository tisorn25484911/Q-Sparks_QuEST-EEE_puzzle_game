// npm run purge      asks a running hub to delete what is past its date. HUB_URL and CRON_SECRET have to be set
const { HUB_URL, CRON_SECRET } = process.env;
if (!HUB_URL || !CRON_SECRET) { console.error('HUB_URL and CRON_SECRET have to be set.'); process.exit(1); }
const r = await fetch(new URL('/api/cron/purge', HUB_URL), { headers: { authorization: `Bearer ${CRON_SECRET}` } });
console.log(r.status, await r.text());
if (!r.ok) process.exit(1);
