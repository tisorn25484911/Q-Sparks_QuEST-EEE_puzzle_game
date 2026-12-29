# Handover, 29 December 2026

The entrance to the stories is online at https://qsparksquest.vercel.app. Anybody can explore, and whoever has the hosting code can run a room with ten teams and a projector. **No real team has played in a room yet.**

The website has three stories, and this folder has four. The Cabinet of Light II is finished here and **not online yet**. [release.md](release.md) has the seven steps, and a switch keeps the story closed until you want it.

To take the website over from somebody, read *Hand it to somebody else* in Part 4 of the [manual](../../mannual/qsparks-manual.pdf).

Read this with the plan beside it. The sections have the plan's numbers.

## What it can do

*Tested* means that a script did it and compared the result. *Waiting* means that it is built and cannot be tried without an account, a hall or people.

| Section | What was asked | State |
|---|---|---|
| 1 | Audit, one registry for all four games, wrong ids stop the build | Tested |
| | A table of every stage | [stages.md](stages.md) |
| | No story opens by itself, none is ever locked. The host may suggest one, and it stays a suggestion | Tested |
| | The two Cabinets are two stories. Each has its own run, clock, hints, film, papers and line in every list | Tested, also with rooms, saves and reports from before |
| | A switch for The Cabinet of Light II | Tested off, on, and turned off while teams are inside |
| 2 | Entrance, joining, lobby, four stories, briefing with film, result, own statistics, host's desk, projector | Tested in a real browser. Online the list of stories sometimes opens instead of a result, until the next release |
| | Three modes, 1 to 10 teams, an open door, approval or seat codes, late teams, moving to another laptop | Tested |
| | Hosting with one code that the organisers share | Tested, also online |
| | Exploring without a host, and with the papers on the screen | Tested, all four stories to the end |
| | Coming back on another device, with a code | Tested |
| | The same with an email address | Switched off, because the hub sends no mails. Tested with pretend ones |
| | Keyboard only, reduced motion, no 3D, words on the films | Tested on this laptop |
| 3 | Ten rows on one screen, raised hands first, one team in detail, pause, more time, end | Tested |
| | Projector with a link that can be taken away | Tested |
| 4 | One press, and each team gets its own next hint. Preview, skipped teams with a reason, one ledger | Tested, also as a race |
| | Hints by themselves, only if the host asks for them | Tested |
| 5 | Answers, measurements, prices and time only on the server | Tested. The inspection looks at every file that a browser can get |
| | A held key or a double click counts as one try, in both Cabinets and The Lost City | Tested in a browser and on the server. Online a held Enter still counts many times, until the next release |
| | Private puzzles for an event with prizes | The way is built and tried with an invented variant. **No real variant exists** |
| 6 | Sessions, one order for simultaneous moves, repeated moves, clocks, outages | Tested against a real Postgres |
| | On Vercel and Supabase | Online since 26 December. [staging.md](staging.md) has the figures |
| | A backup of the database in one file, and the way to put it back | Tested on a laptop |
| 7 | Reports, two files for a spreadsheet, best times for each story, deletion after 30 days | Tested. The clean-up works on the real website when somebody starts it. **Nobody has looked yet whether it starts by itself** |
| 8 | Ten teams for a whole evening | With three stories for 75 minutes, with four stories for six minutes at a time. [rehearsal.md](rehearsal.md) |
| | One real evening with volunteers | **Waiting** |
| 9 | The twelve scenarios | Below |
| 10 | Guide for the host, handover, way back | [host-guide.md](host-guide.md), this page, [release.md](release.md) |

## The twelve scenarios

| Scenario | How it is tested |
|---|---|
| First visit | *lets each team choose any of the stories first*, and four stories played as an explorer in `tests/e2e/` |
| Race for the last seat | *starts with six, and gives the last seat to exactly one of two* |
| Walls between rooms | The four tests under *walls between rooms*, and `npm run inspect -- --url …` |
| One press, different hints | *sends every team its own next hint, and none to a team that has moved on* |
| Fair hints | *charges once at most when a crew and its host reach for the same hint* |
| Asking for help | Both tests under *a raised hand* |
| Lost connection | Both tests under *over a line that drops*, *moves a seat to a new laptop …* |
| Changing the story | *saves at 52:00 and 12:00 …* in both modes, *closes a competition run in the background …*, *comes back to a finished game …* |
| Time | *ends the room by itself …*, *agrees on one order when a pause or an end races a move* |
| Inspection before a release | `npm run inspect` on the finished build |
| A story that comes later | The tests in `tests/release.test.ts` and `tests/two-rooms.test.ts`. A database from before gets the new step, goes back and gets it again, and every save opens where it was |
| Reports | *adds the Cabinet up as the brief does …*, *tells the same story in every place …* |
| Access | *from the entrance into a story without a mouse, and without movement*, *a competition with seat codes, run from the keyboard*, and the stories without 3D |

## What stays private

A browser gets the pages, the pictures of the stories, and the lines that a team may read from the start. Everything else stays on the server until it has been earned. That is every solution, every later line and picture, every hint before it is given, and every rule that decides. `games/<story>/gates.mjs` sorts the words of the stories line by line, and the build stops at a line that nobody has sorted.

**The answers of the public stories can still be found**, because the offline games and their solution books are in this repository. The hub tells every team in the lobby, and every host who chooses a competition. And whatever a team can read, it can also show to somebody else or ask a machine about. Nothing here can prevent that.

The offline games are for the staff, for the day when no network works. The hub has no link to them, and no result from them goes into a ranking.

## The database

`migrations/0001_init.up.sql` makes 21 tables in a schema of their own. `0002_open_door.up.sql` adds rooms that let teams straight in. `0003_cabinet_two.up.sql` adds the name of the fourth story and a place for the story that a host suggests. Each has a way back beside it, and the way back of the first one deletes everything. The first two have run on Supabase, the third and the ways back only on a laptop.

## Where this differs from the plan

| The plan | Here | Why |
|---|---|---|
| `GET /api/me/terminal` and `GET /api/me/sync` | One `POST /api/me/sync` | It keeps the seat of a tab alive, so it changes something. See [contract.md](contract.md) |
| Supabase Realtime if it is needed | Asking every two seconds | It is fast enough so far. See the figures in [rehearsal.md](rehearsal.md) |
| A host's own order of the stories | One suggestion, or none | Few words, and no story should look closed |
| Cards that also name the kit and the rules | Place, title, one sentence and the minutes | The owner asked for less on 25 December. The rest stands in the briefing |
| Q-Sparks | QSparks | The same, after the event's own page |
| A host proves who they are | One hosting code for all organisers, and one desk | The owner asked for it on 26 December. No mails, no accounts |
| Teams wait until the host lets them in | They are in as soon as they have typed the code. The host can still choose the other way | The owner asked for it on 26 December |
| Nothing about large screens | The pages grow with the window and look the same in full screen. The first lines of `app/globals.css` do it | The owner asked for it on 26 December |
| Hints by the clock are off at first | The host is told when a team is slow, and nothing is sent | The plan names both as the default |

## Known limits

- Nothing is known about the first visit after a quiet hour or the time on the hall's Wi-Fi. [staging.md](staging.md) has the exact tests.
- Everything ran in Chrome on one Mac. Safari's engine on the same Mac opened the first page, the stories and the first bench of The Cabinet of Light II, and showed no fault. Safari itself, Windows, Firefox, a tablet and the hall's projector have not been tried.
- Two halls need two rooms. A host cannot see both on one screen.
- The room code works for three hours. After that the host makes a new one.
- An outage gives the room its minutes back, not the stories. The runs it touched are marked, and the host decides about them.
- The code of an explorer is always the same and cannot be taken back. Whoever has it can play on in that place.
- Whoever guesses the hosting code can open rooms and read the hints. Nobody can be shut out alone, only everybody at once, with a new code.
- The minutes at which a hint is suggested are planned and not measured. So are the 40 minutes of The Cabinet of Light II.

## Left out on purpose

Statistics about single students, rankings beyond a room, live video, an open chat and coaching by a machine. The plan puts them off, and nothing here prepares for them.

## What comes next

1. The Cabinet of Light II goes online, when the owner says so. [release.md](release.md) has the steps.
2. One evening with volunteers in the real hall. [host-guide.md](host-guide.md) has the procedure.
3. A shared address for the accounts, so that the next committee can take them over.
4. Private puzzles, if there will be prizes.
