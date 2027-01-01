# Changing it, releasing it, taking it back

For whoever looks after the hub once it runs. [staging.md](staging.md) says how it gets onto the internet the first time.

## Before every release

| | What | What has to come out |
|---|---|---|
| 1 | In the SQL editor, `select label, status from hub.rooms where status in ('live', 'paused');` | No row. Never release while a room is open |
| 2 | `npm run games`, then `npm run typecheck` and `npm test` | No error. The first one puts the games together. Without it the other two fail on a fresh copy, and look at the old games after a change. On 1 January 2027 there were 135 tests |
| 3 | `npm run build` and `npm run test:e2e` | No error. This takes about ten minutes. 17 walks through the pages run, and 5 long ones are skipped |
| 4 | `node "The Lost City/developer/behind-the-scenes/tools/check_repo.mjs"`, from the folder above | All checks passed |
| 5 | A big change goes to a staging first, if you have one. See [staging.md](staging.md) | |
| 6 | `npm run backup -- ~/hub-2026-12-29.backup` and then `npm run migrate`, if there is a new file in `migrations/` | `… rows of 21 tables are in …`, and `Applied …`. The tables come first and the program second, so the old program has to live with the new tables for a minute |
| 7 | `vercel build --prod`, then `npm run inspect` | Every one of the 19 checks passed. If one fails, nothing goes up |
| 8 | `vercel deploy --prebuilt --prod` | An address. Write it down |
| 9 | `npm run inspect -- --url https://…`, then open a story as one explorer | Every inspection check passed, and the story opens. Run multi-team rehearsals only on the local copy or an authorised staging, never on the live website |

A room is tied to the stories as they are when its host starts the clock. If somebody releases other stories in the middle of an evening, the host's desk says so. Take the release back then. Every run in the reports names the edition, the rules and the variant it was played with, so runs of two versions never share a list of best times.

## How a new story goes online

The Cabinet of Light II went this way on 1 January 2027. A website on the internet shows it only when it has been told to, so everything was in its place and looked at before the first team met it. Take the same order for the next story, on a day without an event.

A new story also needs a page that describes it. Write its words in `lib/reviews.ts`, name six pictures in the list `LOOKS` in `scripts/build-games.mjs`, and record a few seconds of play with `npm run clips`.

| | What | What has to come out |
|---|---|---|
| 1 | The first line of the list above | No room is open |
| 2 | Load the settings of the website as in [staging.md](staging.md), then `npm run backup -- ~/before-cabinet-ii.backup` | `… rows of 21 tables are in …`. The file has the names of teams in it. Keep it to yourself, and delete it after two weeks |
| 3 | `npm run migrate` | `Applied 0003_cabinet_two`. The website goes on as before. No row changes. The tables learn the name of the new story, and a room gets a place for the story that its host suggests |
| 4 | Lines 2 to 4 and 7 and 8 of the list above | A new version is online. It still shows three stories, and the first one is called The Cabinet of Light I |
| 5 | `npm run inspect -- --url https://…`. Then open a story that was saved before | Every check passed. The inspection says that The Cabinet of Light II is closed there. The save opens where it was. Keep multi-team rehearsals on the local copy or an authorised staging |
| 6 | Turn the switch on. At Vercel, open **Settings** and **Environment Variables** and add `CABINET_II_ENABLED` with the value `1` for Production. Then open **Deployments** and press **Redeploy** at the newest line | Four stories at the entrance. The hub reads the switch while it runs, so the build stays the same. Or run `vercel deploy --prebuilt --prod` once more, as it was done on 1 January |
| 7 | Step 5 once more. Then play the first drawer of the new story on a laptop | Every check passed, now with four stories |

The switch is on at the real website. Without a value it is off on a server and on everywhere else, so on a laptop and in the tests you see all four. `CABINET_II_ENABLED=0 npm run dev` shows a laptop the website without the story.

### Turning it off again

Take the setting away, or write `0`, and press **Redeploy**. From then on nobody can begin the story. A team that is inside plays on and can finish, and everything that was played stays in the reports. The other three stories notice nothing.

**Once somebody has begun the new story, this switch is the way back, and not an older version.** A version from before 28 December does not know the story. The pages of a team that has played it do not open there, and the reports of its room leave those runs out. For the same reason `npm run migrate -- --down` refuses to undo `0003_cabinet_two` as long as there is a single run of it.

## Taking it back

| What went wrong | What to do | What it costs |
|---|---|---|
| Only The Cabinet of Light II is broken | Turn it off, as above | Nobody can begin it. Everything else stays |
| The new program is broken | `vercel rollback`, and `vercel rollback status` to see that it is done. On the Hobby plan this reaches one release back. `vercel promote` goes forward again | Nothing. But read the last paragraph above if the older version knows only three stories |
| A secret got out | Put a new `HUB_SECRET` into the settings and release again | Everybody is signed out. Seat codes, moving codes and the codes of explorers stop working |
| The hosting code got out, or somebody should not host any more | At Vercel, change `HUB_HOST_CODE` under **Settings** and **Environment Variables**. Then press **Redeploy** at the newest line under **Deployments**. The new code counts only from then on | Every host is out at once and needs the new code. Rooms and teams stay as they are |
| The tables themselves are wrong | `npm run migrate -- --down` undoes the last file in `migrations/` | `0003_cabinet_two` only forgets which story a host suggested, and it refuses once somebody has begun the new one. `0002_open_door` only says how the doors of a room work, so nothing is lost either. **The step before it is `0001_init`, and that is everything.** Make a backup first |
| Rows are gone or wrong | Make a new database, run `npm run migrate` there, and then `npm run backup -- --restore ~/….backup`. Give Vercel its address as `DATABASE_URL`, and press **Redeploy** | What was played since the backup |

[Rollback](https://vercel.com/docs/cli/rollback) is described by Vercel.

## A backup

The free plan of Supabase keeps none. `npm run backup -- ~/name.backup` reads every row of the hub as it stands at one moment and writes them into one file, also while people play. `npm run backup -- --restore ~/name.backup` puts them into a database that has the same tables and nothing in them. It does all of it or nothing. The command refuses a place inside this repository, because the file has the names of teams in it.

## A new table or column

Add a pair of files to `migrations/`, such as `0004_name.up.sql` and `0004_name.down.sql`. Each runs in one transaction and only once. `public.hub_migrations` remembers which ones have run. Never change a file that has run somewhere already.

## Private puzzles for an event that counts

Whoever wants to look can find the answers of the public stories. For prizes, change the puzzles and keep them out of this repository.

1. Copy `src/` of a game's `behind-the-scenes` folder to a private place, and change `engine.js` and `content.js` there. Change the papers to match, and print them from there.
2. Put a file `never.json` beside that `src/`. It is a list of the new answers in the words of the game, such as `["the first answer", "the second one"]`. The build stops without it, and `npm run inspect` looks for every one.
3. Write a small file that names the variants, also in the private place.

```json
{ "decoherence": { "id": "jan-2027-a", "folder": "/private/decoherence" } }
```

4. Build with `HUB_VARIANTS=/private/variants.json` in front of the command. Without that word the public stories are built.

The pictures stay those of the public edition. A puzzle whose answer can be seen in a picture cannot be changed this way. The hub tells teams that answers can be found online for as long as one of the four stories is public.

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
