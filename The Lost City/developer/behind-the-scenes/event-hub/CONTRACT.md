# The contract between games and the event hub

The hub does not exist yet. This page fixes what it can rely on, so games can be written first and need no change when the hub arrives.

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

## What the hub should do with it

1. Accept a message only if `event.source` is the iframe it opened and `quest` is 1.
2. Work out when each stage began from the first message that names it.
3. Send each team's latest state to the organiser's screen. A team counts as out of touch after 15 seconds of silence.
4. Rank teams as `scoreboard.rankBy` in `event.json` says. `used` already includes penalties.
5. Release scheduled hints by `scheduledHints` in `event.json`: once a team has spent the listed minutes in a stage, not counting pauses, show the next unread hint for its current `step`. The part of `step` before the colon is the key in the game's `hints.steps`, and the part after it is the sample. Leave out any step the game lists under `neverHint`.
6. Open the next game when a game reports `done`.

The hub draws hints over the iframe itself, so a game needs no code for them.

## Not settled yet

| Question | Current assumption |
|---|---|
| Does one screen serve a team or a single player? | A team. The Cabinet of Light and The Lost City are written for six to ten people on one screen. |
| Does Decoherence join the hub? | Undecided. It reports its progress like the others, so it needs only an entry in `event.json`. |
| Do scheduled hints cost time? | No. Hints a team asks for keep the cost they have in that game. |
| How do screens reach the organiser? | Undecided. The games are offline, so the hub needs a small server on one laptop or a hosted service. |
| May the organiser pause all teams at once? | Not possible in version 1, which only sends from game to hub. A command message would be version 2. |

## Changing the contract

Add fields freely. If a field changes meaning or goes away, raise `quest` and keep the hub able to read the old number until every game has moved.
