# Changing it, releasing it, taking it back

For whoever looks after the hub once it runs. [staging.md](staging.md) says how it gets onto the internet the first time.

## Before every release

| | What | What has to come out |
|---|---|---|
| 1 | In the SQL editor, `select label, status from hub.rooms where status in ('live', 'paused');` | No row. Never release while a room is open |
| 2 | `npm run typecheck` and `npm test` | No error |
| 3 | `npm run build` and `npm run test:e2e` | No error. This takes about ten minutes |
| 4 | `node "The Lost City/developer/behind-the-scenes/tools/check_repo.mjs"`, from the folder above | All checks passed |
| 5 | A big change goes to a staging first, if you have one. See [staging.md](staging.md) | |
| 6 | `npm run migrate`, if there is a new file in `migrations/` | `Applied …`. The tables come first and the program second, so the old program has to live with the new tables for a minute |
| 7 | `vercel build --prod`, then `npm run inspect` | Every check passed. If one fails, nothing goes up |
| 8 | `vercel deploy --prebuilt --prod` | An address. Write it down |
| 9 | `npm run inspect -- --url https://…` and `npm run rehearse -- --url https://… --minutes 6` | Every check passed. One rehearsal at a time, because Vercel forbids load tests on its free plan |

A room is tied to the stories as they are when its host starts the clock. If somebody releases other stories in the middle of an evening, the host's desk says so. Take the release back then. Every run in the reports names the edition, the rules and the variant it was played with, so runs of two versions never share a list of best times.

## Taking it back

| What went wrong | What to do | What it costs |
|---|---|---|
| The new program is broken | `vercel rollback`, and `vercel rollback status` to see that it is done. On the Hobby plan this reaches one release back. `vercel promote` goes forward again | Nothing |
| A secret got out | Put a new `HUB_SECRET` into the settings and release again | Everybody is signed out. Seat codes, moving codes and the codes of explorers stop working |
| The hosting code got out, or somebody should not host any more | At Vercel, change `HUB_HOST_CODE` under **Settings** and **Environment Variables**. Then press **Redeploy** at the newest line under **Deployments**. The new code counts only from then on | Every host is out at once and needs the new code. Rooms and teams stay as they are |
| The tables themselves are wrong | `npm run migrate -- --down` undoes the last file in `migrations/` | **It takes the data of that file with it.** `0002_open_door` only says how the doors of a room work, so nothing is lost. The step before it is `0001_init`, and that is everything. Download the reports first |

[Rollback](https://vercel.com/docs/cli/rollback) is described by Vercel.

## A new table or column

Add a pair of files to `migrations/`, such as `0003_name.up.sql` and `0003_name.down.sql`. Each runs in one transaction and only once. `public.hub_migrations` remembers which ones have run. Never change a file that has run somewhere already.

## Private puzzles for an event that counts

Whoever wants to look can find the answers of the public stories. For prizes, change the puzzles and keep them out of this repository.

1. Copy `src/` of a game's `behind-the-scenes` folder to a private place, and change `engine.js` and `content.js` there. Change the papers to match, and print them from there.
2. Put a file `never.json` beside that `src/`. It is a list of the new answers in the words of the game, such as `["the first answer", "the second one"]`. The build stops without it, and `npm run inspect` looks for every one.
3. Write a small file that names the variants, also in the private place.

```json
{ "decoherence": { "id": "jan-2027-a", "folder": "/private/decoherence" } }
```

4. Build with `HUB_VARIANTS=/private/variants.json` in front of the command. Without that word the public stories are built.

The pictures stay those of the public edition. A puzzle whose answer can be seen in a picture cannot be changed this way. The hub tells teams that answers can be found online for as long as one of the three stories is public.

This was tried once, with an invented variant of Decoherence. The public answers failed in it, its own passed, and the reports named it. **No real variant exists yet.** Somebody has to write one, and play it, before an event with prizes.

## What is kept, and how to delete it

| What | How long |
|---|---|
| A room with everything that happened in it | As many days after its end as its host chose, 30 if nobody changed it |
| A room that was opened and never started | At least 30 days |
| An explorer | 30 days after the last visit |
| Somebody who linked an email address, which is switched off now | A year after the last visit. The hub keeps only a reference, and the address is with Supabase |

A clean-up runs every night and leaves one line in `hub.purges`, with the number of rooms and teams and nothing else. No name of a player is ever asked for.

If somebody asks to be deleted at once, make the date old and start the clean-up by hand. `select id, display_name, kind, last_seen from hub.teams where display_name = '…';` finds a team. A team that played in a room goes with its room.

```sql
-- a whole room
update hub.rooms set status = 'archived', ended_at = now() - interval '2 years' where id = '…';
-- one explorer, and everything that was kept for the same linked address
update hub.teams set created_at = now() - interval '2 years', last_seen = now() - interval '2 years' where id = '…' or owner_ref = (select owner_ref from hub.teams where id = '…');
```

```
HUB_URL=https://… CRON_SECRET=… npm run purge
```

An address that was linked is deleted in Supabase as well, under Authentication.
