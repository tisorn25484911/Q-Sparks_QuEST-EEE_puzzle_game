# The contract between games and the event hub

**Version 1, for the offline games.** This page says what an offline game tells a page that embeds it. The hub in `hub/` does not use these messages as proof of anything, because its server knows the progress itself. What it uses is version 2, in `hub/docs/contract.md`.

## How a game is embedded

`event.json` names each game and the folder it lives in at the top of the repository. The hub loads the game's `play` file (named in its `game.json`, found in that folder's `developer/html/`) in an iframe. The game runs offline as it does alone. Once embedded, it posts its progress to the page around it. Opened on its own, it posts nothing.

## The message

```js
{
  quest: 1,                    // contract version
  type: 'progress',
  game: 'lost-city',         // folder name in games/
  at: 1790000000000,           // when it was sent, in ms
  state: {
    stage: 'marble-doorway',   // a stage id from game.json, or 'complete'
    step: 'cert:B',            // the hint step the crew is on
    started: true, done: false, paused: false,
    remaining: 2530,           // seconds left, negative in overtime
    used: 1070,                // mission time used, penalties included
    penalty: 95,               // seconds added by runs, hints and mistakes
    hints: 1                   // hints the crew asked for
  }
}
```

A game sends a message within half a second of any change, and at least every five seconds otherwise. Every message carries the whole state, so a lost one does no harm. Messages never carry answers or anything the crew typed.

## What a page can do with it

1. Accept a message only if `event.source` is the iframe it opened and `quest` is 1.
2. Work out when each stage began from the first message that names it.
3. Send each team's latest state to the organiser's screen. A team counts as out of touch after 15 seconds of silence.
4. Rank teams within one story only, as `scoreboard.rankBy` in `event.json` says. `used` already includes penalties. Never compare or add up the times of two stories, also not those of the two Cabinets.
5. Release scheduled hints by `scheduledHints` in `event.json`: once a team has spent the listed minutes in a stage, not counting pauses, show the next unread hint for its current `step`. The part of `step` before the colon is the key in the game's `hints.steps`, and the part after it is the sample. Leave out any step the game lists under `neverHint`.

An earlier version of this page had a sixth point, to open the next game when a game reports `done`. **That is no longer so.** Every story is open from the start, their order is only a suggestion, and a team that finishes one goes back to all four.

The page draws hints over the iframe itself, so a game needs no code for them.

## Settled since

| Question | Answer |
|---|---|
| Does one screen serve a team or a single player? | A team. All four games are written for six to ten people on one screen. |
| Does Decoherence join the hub? | Yes, since 25 December 2026. |
| Is The Cabinet of Light II a second part of The Cabinet of Light I? | No. It is a game of its own since 28 December 2026, with its own id, clock and saves. The id of the first one is still `cabinet-of-light`. |
| Do scheduled hints cost time? | No. Hints a team asks for keep the cost they have in that game. Nothing is sent by the clock alone unless the host of a room has asked for it, and never in Decoherence. |
| How do screens reach the organiser? | Through a server, either on the internet or on one laptop in the hall. The offline games stay as they are for the day when neither works. |
| May the organiser pause all teams at once? | Yes, in version 2. Version 1 only sends from game to page. |

## Changing the contract

Add fields freely. If a field changes meaning or goes away, raise `quest` and keep the hub able to read the old number until every game has moved.
