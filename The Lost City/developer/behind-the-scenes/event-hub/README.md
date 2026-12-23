# Event hub

**Not built yet.** This folder holds what is already decided about it.

| File | What it is |
|---|---|
| `CONTRACT.md` | What a game tells the hub, and what the hub does with it |
| `event.json` | The order of the games, how to rank teams, and when hints appear |

The hub needs three views:

1. **Team screen.** The current game, the event clock, and scheduled hints shown over it. Build it to `developer/html/index.html`, beside the games it opens.
2. **Organiser screen.** Every team's stage, minutes in that stage, hints and clock, with teams that are stuck at the top.
3. **Scoreboard.** For the projector. No stage names that give the story away.

`../games/marble-gate/tests/bridge.py` shows a page that embeds the game and listens to it.
