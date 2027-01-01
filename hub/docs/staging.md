# Putting the hub on the internet

For whoever has the accounts. **It was done for the first time on 26 December 2026.** The hub runs at https://qsparksquest.vercel.app, on the free plans of Vercel and Supabase, both in Singapore. It has cost nothing so far.

This page is for building a second one, and for understanding the first. Part 4 of the [manual](../../mannual/qsparks-manual.pdf) says the same in more words. It also says how to hand the website to somebody else.

The facts about Vercel and Supabase were read on their own pages in December 2026. Prices and limits change, so look again.

## Two of everything

So far there is only the real thing. Before a big change, make a staging beside it, with one Vercel project and one Supabase project of its own. They share nothing, not even a secret. The first deployment of a new project always goes live as production, and the nightly clean-up only runs there, so staging is simply the production of a project of its own.

## What the free plans hold

| | Free plan | What it means here |
|---|---|---|
| Vercel Hobby | 1,000,000 calls, 4 hours of processor time and 100 GB of transfer a month. Whoever goes over is paused, for up to 30 days | See the figures in [rehearsal.md](rehearsal.md) |
| Supabase Free | 500 MB of data, 5 GB of transfer a month, two projects | An evening with ten teams takes about 330 MB of the transfer, so about 15 evenings a month, rehearsals included. See [rehearsal.md](rehearsal.md) |
| | 200 lines at the pooler, and 15 to the database behind it | `DATABASE_POOL` says how many lines one copy of the hub may hold. See [sizes](https://supabase.com/docs/guides/platform/compute-and-disk) |
| | **Paused after a week without use** | Open it the day before, and wake it in the dashboard if it sleeps |
| | **No backups** | Download the reports straight after the evening. `npm run backup` writes everything into one file, see [release.md](release.md) |

Sources are [Hobby](https://vercel.com/docs/plans/hobby), [fair use](https://vercel.com/docs/limits/fair-use-guidelines), [function limits](https://vercel.com/docs/functions/limitations), [Supabase prices](https://supabase.com/pricing) and [pausing](https://supabase.com/docs/guides/platform/free-project-pausing). Check with Vercel whether the Hobby plan suits a club at a university. The pages we read do not say.

## 1. The database

1. Make a Supabase project in Singapore.
2. Copy the address of the **transaction pooler**, the one with port 6543, and put the password into it.
3. Write the settings into a file **outside this repository**, for example `~/qsparks-staging.env`. A settings file inside `hub/` can end up in the functions.

```
DATABASE_URL=postgresql://…:6543/postgres
DATABASE_POOL=8
HUB_HOST_CODE=
HUB_SECRET=
CRON_SECRET=
CABINET_II_ENABLED=
```

`openssl rand -hex 32` makes a good secret. Make two different ones. `CABINET_II_ENABLED` with the value `1` opens the fourth story. Leave it empty until everything else works, because a server without a value shows three stories.

4. Set up the tables.

```
cd hub
npm install
set -a; source ~/qsparks-staging.env; set +a
npm run migrate
```

It prints one `Applied …` for each file in `migrations/`, and a second time only that the database is up to date. The hub keeps everything in a schema called `hub`. Browsers have no way into it, and neither have the public keys of Supabase.

## 2. The hosting code

Whoever types the hosting code is a host. It is the setting `HUB_HOST_CODE`, the same for all organisers, and they share one desk. Capital letters count. Take one that no player would guess, because the desk shows the hints.

**This repository is public, so never write the code into it.** [release.md](release.md) says how to change it.

## 3. No mails

The hub sends no mail, and nobody needs an address. An explorer who wants to go on at another device gets a code under **My statistics**.

The program can also keep an explorer's stories under an email address. This is switched off, and nobody has tried it with real mails. To switch it on, set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`, enter a [mail sender](https://supabase.com/docs/guides/auth/auth-smtp) of your own at Supabase, and put `{{ .Token }}` into the templates **Confirm sign up** and **Magic link or OTP**.

## 4. The settings on Vercel

```
vercel link
vercel env add DATABASE_URL --environment production
```

`vercel link` is run inside `hub/`, and it makes the project if there is none. Say no when it offers to connect the Git repository. With `--yes` it connects it without asking. If it leaves a file `.env.local` in `hub/`, delete it before you build. Then add every other name from the file that has a value in the same way. The program asks for each value, so none of them ends up in the history of the terminal. A changed setting only counts from the next deployment on.

`HUB_LOCAL` and `HUB_LOCAL_CODE` belong to a laptop. Never set them here. A server would ignore them.

## 5. Build, look, upload

```
vercel pull --environment=production
vercel build --prod
npm run inspect
vercel deploy --prebuilt --prod
```

The build has to happen on a computer that has the four game folders, because they lie outside `hub/`. That is why the finished build is uploaded and not the source. **Upload only if `npm run inspect` found nothing.** Do not connect the repository to Vercel so that it builds by itself, or every push goes live without anybody looking. Do not import it on the page of Vercel either. That puts every file online as it is, the solution books too.

## 6. See that it works

1. Open `/api/health`. It says `{"ok":true}` when the database answers.
2. `npm run inspect -- --url https://…` knocks at every door as a stranger.
3. Choose **Host a room**, type the hosting code, and open a room. Join it with a second device.
4. Ten simulated teams belong on a laptop, with `npm run rehearse` beside a hub that runs there. Vercel allows no load tests on a free plan.
5. Look at Usage on Vercel and write the figures into [rehearsal.md](rehearsal.md).
6. The next morning, look for a new row in `hub.purges`. The clean-up runs at three in the morning in Singapore.

If Vercel protects the address with a login, `HUB_PREVIEW_PASS` takes the secret that lets a script through. [This page](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/protection-bypass-automation) says where it comes from.

## What it told, and what is still open

On 26 December 2026 ten simulated teams played on it for 15 minutes, and every request was answered. [rehearsal.md](rehearsal.md) has the figures. Real browsers hosted a room with five teams, the code on the wall was read from a picture, and `npm run inspect -- --url` passed.

The first try that day had lost one request in two hundred, which no laptop had shown. The pooler of Supabase loses answers when several questions stand on one line at once. So the hub asks one question at a time on each line now, and gives up after a few seconds, so that the page can ask again. See `server/db.ts`.

| Still open | How to find out |
|---|---|
| Does the first visitor after a quiet hour wait long? | Open the entrance after an hour without anybody |
| Is it as fast on the Wi-Fi of the hall? | Step 3 from there, with two laptops, and every story opened once |
| Do the stories run on the laptops of the hall? | One real evening with volunteers |

## Since then

The clean-up runs by itself. It has left its line in `hub.purges` every night since 26 December.

On 1 January 2027 the version with The Cabinet of Light II came online, in the order of [release.md](release.md). Nobody was playing. The rows of the website had been tried with the new program on a laptop first, and every saved story opened.

## Before the real evening

[release.md](release.md) has the list to go through before every upload, and [host-guide.md](host-guide.md) the one for the host.
