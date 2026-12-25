# Putting the hub on the internet

For whoever has the accounts. **None of this has been done yet.** No account was opened, nothing was uploaded, and nothing costs money so far. Each step below that spends money or shows something to the world is the owner's decision.

What was tried is the build itself. On 25 December 2026 `vercel build` ran on a laptop with an invented project. It made three functions, the largest 12 MB, and a simulated team played all three stories against the packed function on that laptop. What the accounts add is listed at the end, and only a real staging can test it.

The facts about Vercel and Supabase were read on their own pages that day. Prices and limits change, so look again.

## Two of everything

Use one Vercel project and one Supabase project for staging, and two others for the real thing. They share nothing, not even a secret. The first deployment of a new project always goes live as production, and the nightly clean-up only runs there, so staging is simply the production of a project of its own.

## What the free plans hold

| | Free plan | What it means here |
|---|---|---|
| Vercel Hobby | 1,000,000 calls, 4 hours of processor time and 100 GB of transfer a month. Whoever goes over is paused, for up to 30 days | See the figures in [rehearsal.md](rehearsal.md) |
| Supabase Free | 500 MB of data, 5 GB of transfer a month, two projects | An evening with ten teams takes about 330 MB of the transfer, so about 15 evenings a month, rehearsals included. See [rehearsal.md](rehearsal.md) |
| | **Paused after a week without use** | Open it the day before, and wake it in the dashboard if it sleeps |
| | **No backups** | Download the reports straight after the evening |
| | **Two sign-in mails an hour, and only to members of the project** | Set up a mail sender of your own before anybody else hosts |

Sources are [Hobby](https://vercel.com/docs/plans/hobby), [fair use](https://vercel.com/docs/limits/fair-use-guidelines), [function limits](https://vercel.com/docs/functions/limitations), [Supabase prices](https://supabase.com/pricing), [pausing](https://supabase.com/docs/guides/platform/free-project-pausing) and [mail senders](https://supabase.com/docs/guides/auth/auth-smtp). Check with Vercel whether the Hobby plan suits a club at a university. The pages we read do not say.

## 1. The database

1. Make a Supabase project in Singapore.
2. Copy the address of the **transaction pooler**, the one with port 6543, and put the password into it.
3. Write the settings into a file **outside this repository**, for example `~/qsparks-staging.env`. A settings file inside `hub/` can end up in the functions.

```
DATABASE_URL=postgresql://…:6543/postgres
DATABASE_POOL=4
HUB_SECRET=
CRON_SECRET=
SUPABASE_URL=https://….supabase.co
SUPABASE_PUBLISHABLE_KEY=
```

`openssl rand -hex 32` makes a good secret. Make two different ones.

4. Set up the tables.

```
cd hub
set -a; source ~/qsparks-staging.env; set +a
npm run migrate
```

It prints `Applied 0001_init`, and a second time only that the database is up to date. The hub keeps everything in a schema called `hub`. Browsers have no way into it, and neither has the publishable key.

## 2. Who may be a host

In the SQL editor of Supabase:

```sql
insert into hub.hosts (email, name) values ('name@example.com', 'Name on the desk');
```

To take somebody off the list at once, set `active = false` in that row.

## 3. The mails

1. Under Authentication, open the templates **Confirm sign up** and **Magic link or OTP**. Both need `{{ .Token }}` in their text, because the hub asks for a code and not for a click. Nobody can sign in while one of them lacks it.
2. Enter a mail sender of your own under SMTP. Without it only members of the project get mail, two an hour.
3. Leave sign-ups on. The first code for a new address counts as one.

[Codes by mail](https://supabase.com/docs/guides/auth/auth-email-passwordless) explains both.

## 4. The settings on Vercel

```
vercel link
vercel env add DATABASE_URL --environment production
```

`vercel link` is run inside `hub/`, and it makes the project if there is none. Then add every other name from the file in the same way. The program asks for each value, so none of them ends up in the history of the terminal. A changed setting only counts from the next deployment on.

`HUB_LOCAL` and `HUB_LOCAL_CODE` belong to a laptop. Never set them here. A server would ignore them.

## 5. Build, look, upload

```
vercel pull --environment=production
vercel build --prod
npm run inspect
vercel deploy --prebuilt --prod
```

The build has to happen on a computer that has the three game folders, because they lie outside `hub/`. That is why the finished build is uploaded and not the source. **Upload only if `npm run inspect` found nothing.** Do not connect the repository to Vercel so that it builds by itself, or every push goes live without anybody looking.

## 6. See that it works

1. Open `/api/health`. It says `{"ok":true}` when the database answers.
2. `npm run inspect -- --url https://…` knocks at every door as a stranger.
3. Sign in as a host, with a real mail.
4. `HUB_HOST_EMAIL=… npm run rehearse -- --url https://… --minutes 15` sends ten simulated teams, and asks you for the code from the mail.
5. Look at Usage on Vercel and write the figures into [rehearsal.md](rehearsal.md).
6. The next morning, look for a new row in `hub.purges`. The clean-up runs at three in the morning in Singapore.

If Vercel protects the address with a login, `HUB_PREVIEW_PASS` takes the secret that lets a script through. [This page](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/protection-bypass-automation) says where it comes from.

## What only this can tell

| Question | How |
|---|---|
| Does the first visitor after a quiet hour wait long? | Open the entrance after an hour without anybody |
| Do 95 of 100 updates and hints arrive within three seconds over the internet? | Step 4, and again from the Wi-Fi of the hall |
| Do the mails arrive, and how fast? | Step 3, with an address outside the club |
| Can ten teams come in from one address of the campus network? | Ten laptops in the hall, or step 4 from there |
| Does the clean-up run by itself? | Step 6 |
| Do the stories run on the laptops of the hall? | One real evening with volunteers |

## Before the real thing

The owner decides about the plans, the address and the day. Everything else is the same as above with the second pair of projects, and [release.md](release.md) has the list to go through.
