# Handover, 25 December 2026

The entrance to the three stories is built, and it works on one laptop with ten teams, a host and a projector. **It is not on the internet, and no real team has played in it.** Both are the owner's to decide.

Read this with the plan beside it. The sections have the plan's numbers.

## What it can do

*Tested* means that a script did it and compared the result. *Waiting* means that it is built and cannot be tried without an account, a hall or people.

| Section | What was asked | State |
|---|---|---|
| 1 | Audit, one registry for all three games, wrong ids stop the build | Tested. Decoherence is in the event's settings now |
| | A table of every stage | [stages.md](stages.md) |
| | No story opens by itself, none is ever locked | Tested |
| 2 | Entrance, joining, lobby, three stories, briefing with film, result, own statistics, host's desk, projector | Tested in a real browser |
| | Three modes, 1 to 10 teams, approval or seat codes, late teams, moving to another laptop | Tested |
| | Exploring without a host, and with the papers on the screen | Tested, all three stories to the end |
| | Coming back on another device, with a code | Tested |
| | The same with an email address | Tested with the laptop's own code. **Real mails are waiting** |
| | Keyboard only, reduced motion, no 3D, words on the films | Tested on this laptop |
| 3 | Ten rows on one screen, raised hands first, one team in detail, pause, more time, end | Tested |
| | Projector with a link that can be taken away | Tested |
| 4 | One press, and each team gets its own next hint. Preview, skipped teams with a reason, one ledger | Tested, also as a race |
| | Hints by themselves, only if the host asks for them | Tested |
| 5 | Answers, measurements, prices and time only on the server | Tested. The inspection looks at every file that a browser can get |
| | Private puzzles for an event with prizes | The way is built and tried with an invented variant. **No real variant exists** |
| 6 | Sessions, one order for simultaneous moves, repeated moves, clocks, outages | Tested against a real Postgres |
| | On Vercel and Supabase | The build works. **Everything else is waiting** |
| 7 | Reports, two files for a spreadsheet, best times for each story, deletion after 30 days | Tested. **The nightly start on Vercel is waiting** |
| 8 | Ten teams for a whole evening | [rehearsal.md](rehearsal.md) |
| | One real evening with volunteers | **Waiting** |
| 9 | The twelve scenarios | Below |
| 10 | Guide for the host, handover, way back | [host-guide.md](host-guide.md), this page, [release.md](release.md) |

## The twelve scenarios

| Scenario | How it is tested |
|---|---|
| First visit | *lets each team choose any of the stories first*, and three stories played as an explorer in `tests/e2e/` |
| Race for the last seat | *starts with six, and gives the last seat to exactly one of two* |
| Walls between rooms | The four tests under *walls between rooms*, and `npm run inspect -- --url …` |
| One press, different hints | *sends every team its own next hint, and none to a team that has moved on* |
| Fair hints | *charges once at most when a crew and its host reach for the same hint* |
| Asking for help | Both tests under *a raised hand* |
| Lost connection | Both tests under *over a line that drops*, *moves a seat to a new laptop …* |
| Changing the story | *saves at 52:00 and 12:00 …* in both modes, *closes a competition run in the background …*, *comes back to a finished game …* |
| Time | *ends the room by itself …*, *agrees on one order when a pause or an end races a move* |
| Inspection before a release | `npm run inspect` on the finished build |
| Reports | *adds the Cabinet up as the brief does …*, *tells the same story in every place …* |
| Access | *from the entrance into a story without a mouse, and without movement*, *a competition with seat codes, run from the keyboard*, and the stories without 3D |

## What stays private

A browser gets the pages, the pictures of the stories, and the lines that a team may read from the start. Everything else stays on the server until it has been earned. That is every solution, every later line and picture, every hint before it is given, and every rule that decides. `games/<story>/gates.mjs` sorts the words of the stories line by line, and the build stops at a line that nobody has sorted.

**The answers of the public stories can still be found**, because the offline games and their solution books are in this repository. The hub tells every team in the lobby, and every host who chooses a competition. And whatever a team can read, it can also show to somebody else or ask a machine about. Nothing here can prevent that.

The offline games are for the staff, for the day when no network works. The hub has no link to them, and no result from them goes into a ranking.

## The database

One file, `migrations/0001_init.up.sql`, makes 21 tables in a schema of their own. The way back is `0001_init.down.sql`, and it deletes everything. Both have only run against databases on this laptop, never on Supabase. All unit tests pass on Postgres 15, 17 and 19.

## Where this differs from the plan

| The plan | Here | Why |
|---|---|---|
| `GET /api/me/terminal` and `GET /api/me/sync` | One `POST /api/me/sync` | It keeps the seat of a tab alive, so it changes something. See [contract.md](contract.md) |
| Supabase Realtime if it is needed | Asking every two seconds | It is fast enough so far. See the figures in [rehearsal.md](rehearsal.md) |
| Cards that also name the kit and the rules | Place, title, one sentence and the minutes | The owner asked for less on 25 December. The rest stands in the briefing |
| Q-Sparks | QSparks | The same, after the event's own page |
| Hints by the clock are off at first | The host is told when a team is slow, and nothing is sent | The plan names both as the default |

## Known limits

- Nothing is known about the first visit after a quiet hour, the time on the hall's Wi-Fi, or real mails. [staging.md](staging.md) has the exact tests.
- Everything ran in Chrome on one Mac. Windows, Safari, Firefox, a tablet and the hall's projector have not been tried.
- Two halls need two rooms. A host cannot see both on one screen.
- An outage gives the room its minutes back, not the stories. The runs it touched are marked, and the host decides about them.
- The code of an explorer is always the same and cannot be taken back. Whoever has it can play on in that place.
- A host is added and removed by a line of SQL. There is no page for it.
- The minutes at which a hint is suggested are planned and not measured.

## Left out on purpose

Statistics about single students, rankings beyond a room, live video, an open chat and coaching by a machine. The plan puts them off, and nothing here prepares for them.

## What comes next

1. Decide about accounts and who pays, then go through [staging.md](staging.md).
2. One evening with volunteers in the real hall. [host-guide.md](host-guide.md) has the procedure.
3. Private puzzles, if there will be prizes.
