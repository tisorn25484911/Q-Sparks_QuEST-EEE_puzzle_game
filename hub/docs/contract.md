# The contract, version 2

For whoever changes a story, a page or the server. Version 1 lives in `The Lost City/developer/behind-the-scenes/event-hub/CONTRACT.md` and stays true for the offline games. Two of its points no longer hold here. A message about progress proves nothing any more, because the server knows the progress itself. And no story opens by itself when another one ends, because every story is open from the start.

## Who decides what

| The browser | The server |
|---|---|
| How everything looks and moves | What time it is |
| What the crew has set and not yet tried | Whether a move is allowed, and whether it is right |
| | What a measurement shows, and what it costs |
| | Which hint comes next, and who gets it |
| | When a run is over, and how it ended |

The browser is never believed when it says that an answer is right, how much time is left, which team it is or what something costs.

## Between the page and the story

A story runs in a frame inside the page. Both sides send `{ quest: 2, game, type, … }`, and both take a message only from the other window, from the same site, with the right version and the right story.

| From the story | Carries | Means |
|---|---|---|
| `loading` | `share` from 0 to 1 | How much of it has arrived. **Go in** wakes at 1 |
| `hello` | | It is ready and wants the crew's own place |
| `act` | `id`, `kind`, `input`, `draft` | One move |
| `ask` | `id`, `draft`, `quote` | The next hint, for the price that stood on the button |
| `draft` | `draft` | What the crew has set. It goes along with the next heartbeat. The page sends it when something was set, and not by the clock |
| `refresh` | `id` | Tell me again where we are |
| `pause` | `on` | Only without a room |
| `leave` | `draft` | The crew wants to go back to the stories |
| `slow` | | This laptop cannot keep up. The page offers still pictures |

| To the story | Carries | Means |
|---|---|---|
| `open` | `snapshot` | The crew's place. The answer to `hello` |
| `result` | `id`, `outcome`, `text`, `out`, `costMs`, `snapshot`, or `failed` | The answer to `act`, `ask` and `refresh` |
| `view` | `why`, `snapshot` | Something changed without a move of this page. `why` is `hint` for a clue and `moved` for anything else |
| `clock` | `clock` | Milliseconds left, and whether they run |
| `hold` | `on` | The host has stopped the clock, or started it again |

Nothing in these messages can grant a stage. The offline games still send their version 1 reports when a page embeds them, and the hub does not use those.

## A move

```json
POST /api/attempts/<attempt>/actions
{
  "schemaVersion": 1,
  "actionId": "7ec9370d-7711-4ece-b3ac-13c8f9a2feb1",
  "expectedRevision": 17,
  "tab": "0b6f…",
  "controllerGeneration": 2,
  "kind": "measure",
  "input": { "k": "y" }
}
```

The answer has an `outcome`, the words of the game in `text`, what a measurement showed in `out`, the price in `costMs`, the new `revision`, and in `attempt` everything the crew may now see.

| Outcome | Means |
|---|---|
| `right`, `wrong` | It was judged |
| `done` | It was carried out, and there was nothing to judge |
| `open` | Something is still empty or not ready. It costs nothing |
| `blocked` | This move does not exist here and now. Nothing was stored |

`text` says what the offline game would say. The server never says which part of an explanation was wrong unless the game does.

**The same id counts once.** Whoever sends a move again with the same `actionId` and the same content gets the first answer again, marked `repeated`. With different content it is refused as a `conflict`. So a page may repeat a move for as long as the line is down.

**The same press counts once.** In both Cabinets and in The Lost City, a wrong try that comes again within half a second with the same values is a key that is held down or a double click, although it has an `actionId` of its own. It comes back as `open`, with the words of the first one and no price. See [stages.md](stages.md).

**An old picture is refused.** A move made on an older revision comes back as `stale`, with the state as it is now. The page shows that and lets the crew decide again. It never sends a changed move by itself.

**One order for everything.** A move and a pause, or a move and the end of the room, take the same lock in the database. One of them is first, and the other one finds out. What arrives after the end is refused, and a repeated move from before the end still gets its old answer.

## The operations

A cookie says who is asking, and every address checks it by itself. Everything that changes something is a `POST` from the hub's own pages, with the header `x-qsparks: 1`. No answer may be kept by a cache.

| Address | Who | What it does |
|---|---|---|
| `POST /api/join` | Anybody with a room code | Comes in, or knocks if the host lets each team in. The answer never lists other teams |
| `POST /api/seat/claim` | Whoever has a moving code | Takes over a seat on another laptop, once |
| `POST /api/guest` | Anybody | Begins as an explorer, comes back with a code or an email address |
| `POST /api/me/sync` | A team | Heartbeat and news in one. Clock, cards, clues, notes, help and the run that is open |
| `POST /api/me/play` | A team | Opens, saves, plays again, goes on for practice |
| `POST /api/attempts/[id]/actions` | The tab in charge | A move |
| `GET /api/attempts/[id]/media/[name]` | A team | A picture that the crew has earned |
| `POST /api/me/hints` | The tab in charge | Buys the hint that was quoted, or says that it has changed |
| `POST /api/me/help`, `/ready`, `/receipts`, `/keep`, `/link`, `/leave` | A team | Raises a hand, says it is ready, tells what was shown, keeps or ends the session |
| `GET /api/me/results` | A team | Its own runs, and with `?file=csv` a file |
| `POST /api/host/signin`, `/api/host/leave` | Whoever has the hosting code | Opens the desk that all organisers share, and closes it on this laptop |
| `POST /api/code` | Anybody | Mails a code to an explorer who wants to keep their stories under an address. Refused unless mails are set up |
| `GET` and `POST /api/rooms` | A host | Lists the own rooms, opens one. The answer also names the stories that teams can begin here |
| `POST /api/rooms/[id]/roster` | Its host | Lets in, says no, takes out, moves, sets seats aside, opens and closes the doors |
| `POST /api/rooms/[id]/control` | Its host | Starts, pauses, goes on, adds time, gives back an outage, suggests a story, ends. A suggestion is one line for the teams and closes nothing |
| `POST /api/rooms/[id]/display` | Its host | Turns the projector on and off |
| `GET /api/host/[id]/overview`, `/teams/[seat]` | Its host | Everybody at a glance, one team in detail |
| `POST /api/host/[id]/hints/preview`, `/hints/send` | Its host | Shows what each team would get, then sends exactly that |
| `POST /api/host/[id]/messages`, `/requests` | Its host | A note or an announcement, and answers to raised hands |
| `GET /api/host/[id]/reports` | Its host | The report, and the files `team-results` and `stage-visits` |
| `POST` and `GET /api/display` | A projector | Trades the link for a session, then shows the approved summary |
| `GET /api/health` | Anybody | Whether the database answers |
| `GET /api/cron/purge` | The scheduler | The nightly clean-up |

The brief asked for `GET /api/me/terminal` and `GET /api/me/sync?after=…`. Both are `POST /api/me/sync` here. It keeps the tab in charge alive and tells what was shown, so it changes something, and one request does the work of two. It answers in full whenever the page says nothing about what it has.

## When something is refused

The answer is `{ "error": { "code", "text" } }`. The text is written for the person in front of the screen. `server/errors.ts` has all of them.

| Status | Codes | What the page does |
|---|---|---|
| 401 | `signed_out` | Asks a host for the hosting code, and takes a team back to the entrance |
| 403 | `host_bad` | Asks for the hosting code again |
| 403 | `forbidden`, `bad_origin` | Nothing. It should not happen |
| 404 | `not_found`, `code_unknown` | Says so. A room that belongs to somebody else looks the same as one that does not exist |
| 409 | `stale`, `conflict`, `read_only`, `seat_moved`, `room_full`, `name_taken` and others | Shows where things stand now |
| 409 | `story_closed` | Says that this story is not open. It comes when somebody wants to begin The Cabinet of Light II on a server that keeps it closed |
| 410 | `room_ended` | Goes to the result |
| 423 | `room_paused` | Waits behind the curtain |
| 429 | `slow_down` | Waits a moment |
| 500 | `server` | Tries again with the same id |
| 503 | None, the answer is empty | The database did not answer in time. The page takes it for a lost connection and tries again with the same id |

A whole hall can share one address, so the hub takes 300 tries to join, 300 seat codes and 30 hosting codes from one address in ten minutes. The buttons of a host are counted for each room.

## Which stories there are

The server says so, and no page has a list of its own. `CABINET_II_ENABLED` decides whether The Cabinet of Light II can be begun, and `server/env.ts` reads it again for every request. The cards of a team, the lobby, the host's desk, the reports and the projector name a story when it can be begun there, or when a run of it exists. So a run that has begun can always be played to its end and read, also after the switch was turned off. It cannot be played again then.

In lists for hosts the stories have short names, such as Cabinet II, and the stages too. Both come from `event.json` and the rules. Every run is a row of its own, and times are only compared within one story.

## Rhythm

A team's page asks every two seconds while it is in a room, and every four outside. The host's desk asks every two seconds with one request for all ten teams, and the projector every two and a half. Nobody asks exactly on the beat, so the requests spread out. After fifteen seconds without a word a team counts as offline, and its tab is no longer in charge.

## Clocks

| Clock | Runs |
|---|---|
| The room | From the start until its time is used up, except in a pause |
| A story | While its team is in it. In a competition also after the team has left |
| At the table | While its team has the story open. It is in the reports and never decides anything |

All three are counted from the time of the database. A price is taken off the story's clock in the same step in which the move is stored.

## Hints

There is one ledger for hints that a crew asks for, hints from the host and hints by schedule. The database allows each hint of a step only once for a run. If a crew and its host reach for the same hint, one of them is first, and the crew never pays for what the host has given. A clue is checked again at the moment when the team's page fetches it. If the team has moved on, it is marked as too late and never shown.
