# Event hub

**The hub is in the folder `hub/` at the top of the repository.** This folder holds what the hub and the games share.

| File | What it is |
|---|---|
| `CONTRACT.md` | What an offline game tells a page around it. That is version 1. Version 2 is in `hub/docs/contract.md` |
| `event.json` | The games in the order of the story, with the short names for a host's lists, and when a hint is suggested to the host. The hub reads this file when it is built, and stops if it does not fit the games |

The hub has three views:

1. **Team screen.** All four stories to choose from, the clock of the room, and clues from the host.
2. **Host's desk.** Every team's stage, minutes in that stage, hints and clock, with teams that need somebody at the top.
3. **Projector.** No stage names that give the story away.

`../games/lost-city/tests/bridge.py` shows a page that embeds the game and listens to it.
