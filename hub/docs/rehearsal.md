# What the rehearsals showed

Most of this happened on 25 December 2026 **on one laptop, by script**. The section *On the internet* is from the day after. The teams were programs. Nobody sat at a table, and nobody used the Wi-Fi of a hall. The last section says what is still to be tried.

There are two kinds of rehearsal. In one, ten simulated teams talk to the server directly, and a lot goes wrong on purpose. In the other, ten real browsers click through the stories with a host's page and a projector beside them.

## In short

| The plan asks for | Simulated, 75 minutes | Ten browsers, 75 minutes |
|---|---|---|
| 95 of 100 updates and hints within 3 seconds | Within 2.0 seconds, of 213 | Within 2.0 seconds, of 59 |
| Offline after 15 seconds without a word | 15.0 seconds after its last word | 13.9 seconds after its connection was cut |
| No team told something about another | None | Not looked for here |
| No clue shown after its task was solved | None of 13 | None. 24 were shown, and one came too late and was held back |
| Nothing charged twice | None, with 74 answers lost and 52 requests doubled on purpose | Not looked for here |
| Nothing lost that was solved | 27 runs agree with the exports | All 30 agree with the exports |

## Ten simulated teams

`npm run rehearse -- --minutes 75 --freeze`. A team goes silent, moves to another laptop and opens a second tab. Two raise their hands. The host sends hints to everybody three times, once in the same moment as a team buys one. The clock stands still for a minute. Then the whole hub stands still for twenty seconds. At the end every team compares its own notes with the reports.

| Run | Checks | Updates and hints | Load |
|---|---|---|---|
| Festival, 75 minutes | 30 of 31 | 213 timed, half within 0.9 s, 95 of 100 within 2.0 s, slowest 2.2 s | 30,124 requests, 55 MB, 139 s of processor time |
| Competition, 6 minutes, ends by its own clock | 31 of 31 | 232 timed, half within 0.8 s, 95 of 100 within 2.0 s, slowest 2.2 s | 4,420 requests, 9 MB, 20 s |
| Festival, 6 minutes, on the finished build | 30 of 30 | 222 timed, half within 1.1 s, 95 of 100 within 2.0 s, slowest 2.2 s | 3,177 requests, 6 MB, 16 s |

The check that failed on the long evening was the stopwatch of the script. It had given up before the evening was over, so it missed how fast the end reached the teams. That was measured in the short competition afterwards, where all ten knew within 2.1 seconds. Since 26 December the stopwatch starts when the end is near. Three short runs before it also ended with a failed check. Those were mistakes of the script too, and each was corrected and run again.

A request to the server took 10 thousandths of a second for half of them and 19 for 95 of 100, on this laptop. The internet will add its own time.

## Ten real browsers

`TEN=75 npm run test:e2e -- ten --trace off`. Ten pages play with real clicks on still pictures, and think in between. One of them loses its connection for 25 seconds. Hands go up twice, and hints go to everybody three times.

| What | Times | Half within | 95 of 100 within | Slowest |
|---|---|---|---|---|
| The start is on the team's screen | 10 | 1.6 s | 1.9 s | 1.9 s |
| A raised hand is on the host's desk | 4 | 1.8 s | 2.0 s | 2.0 s |
| A clue is on the team's screen | 24 | 1.2 s | 1.9 s | 2.0 s |
| A pause is on the team's screen | 10 | 0.9 s | 1.8 s | 1.8 s |
| An announcement is on the team's screen | 10 | 1.3 s | 2.0 s | 2.0 s |

27 of the 30 stories were finished in time, and three were still open when the evening ended. No page showed an error. Each held 7 MB of memory at the start and between 6 and 16 MB after 75 minutes, so nothing piles up. The twelve pages asked 30,872 times. Six requests failed, all on the laptop whose connection was cut. Together they loaded 199 MB, about 19 MB for each team.

The thinking time of these teams is invented, so their times say nothing about how long people will need.

Other builds and tests ran on the same laptop during both long evenings, so their times are on the slow side.

## On the internet

On 26 December 2026 the same ten teams, with a host and a projector, played on the real website. `npm run rehearse -- --url https://qsparksquest.vercel.app --minutes 15` ran on one Mac at home.

| Run | Checks | Updates and hints | Load |
|---|---|---|---|
| Festival, 15 minutes | 29 of 29 | 221 timed, half within 1.1 s, 95 of 100 within 2.2 s, slowest 2.7 s | 6,137 requests, 11 MB |
| Festival, 6 minutes, on the version that stayed online | 30 of 30 | 214 timed, half within 1.3 s, 95 of 100 within 2.2 s, slowest 3.2 s | 3,017 requests, 6 MB |

The first try that day lost one request in two hundred. No laptop had shown that. The pooler of Supabase stands between Vercel and the database, and it loses answers when several questions stand on one line at once. Since then the hub asks one question at a time on each line (`max_pipeline` in `server/db.ts`). It also gives up after a few seconds, so that the page can ask again.

In both runs above every request was answered. In the longer one the heartbeat of a team took 139 thousandths of a second for half of them, and 212 for 95 of 100. All ten teams came from one address, as they would in a hall.

**Never send more than one room of simulated teams to the real website.** Vercel permits [load tests](https://vercel.com/docs/production-checklist/load-testing) only on its Enterprise plan, and only with permission. One room is what an ordinary evening asks for.

So nobody knows how many rooms it can carry at once. On one Mac, with the way to its database as narrow as the real one, ten rooms with a hundred teams passed all 300 checks, and 95 of 100 updates took less than 2.1 seconds. Twenty rooms lost nothing, but 95 of 100 updates took up to 9.4 seconds there, and that is too slow to play. Plan for five rooms until a real event has shown more.

## Which build

Both long evenings used builds of that afternoon. Afterwards small things changed. They were words, the size of the best times on the projector, how clues that come by themselves are counted, and how much the database is asked for. The finished build then went through all 76 unit tests, all 13 browser tests and one more short rehearsal.

## What a laptop loads

| Page | The first time |
|---|---|
| Entrance | 0.7 MB |
| Joining and the three stories | 0.3 MB |
| The Cabinet of Light | 2.7 MB |
| Decoherence | 3.4 MB |
| The Lost City | 1.2 MB, and more with each room |
| A film | 6.5 to 8.4 MB, only if somebody plays it |

A story is loaded when a team chooses it, and never before. The clock of a story starts after it has arrived.

## What an evening would use

Worked out from the runs on the laptop. The bills of Vercel and Supabase have not been compared with it yet. What the database sends was counted on its line during six minutes, and then for each kind of request.

| | One evening with ten teams | Free each month | So about |
|---|---|---|---|
| Function calls at Vercel | 30,000 | 1,000,000 | 30 evenings |
| Processor time | 139 s here, perhaps three times as much there | 4 hours | 30 evenings |
| Transfer from Vercel | 200 MB, and twice that if every team watches every film | 100 GB | hundreds |
| Transfer from Supabase | 330 MB | 5 GB | 15 evenings |

So the free plans would carry the event and its rehearsals. Whether the free plans are allowed for it, and whether a paused database or missing backups are acceptable, is another question, and [staging.md](staging.md) has it.

## What nobody has tried yet

| What | How | Who |
|---|---|---|
| The same from the Wi-Fi of the hall | `npm run rehearse -- --url https://… --minutes 15` from there | The host |
| More than one room at a time on the real website | Only a real event can show it. See *On the internet* | The hosts |
| Ten real laptops in the hall, with their graphics | One evening of 75 minutes from [host-guide.md](host-guide.md) | A host and volunteers |
| Whether the stories take as long as planned | The same evening. Afterwards compare the usual times in the report with `event.json` | The host |
| Safari, Firefox, Windows, a tablet | Play the first room of each story | Anybody |
| The projector of the hall | Open the projector page and read it from the last row | The host |
