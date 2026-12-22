# Vision and future work

For anyone who clones this repository. It says what the event should become, how the pieces fit, and what is still to do. It contains no codes, but it does give away the shape of the story.

## What we are making

Q-Sparks is one story, played as two or three games in a row. Every team plays at the same time. A team that finishes one game moves straight into the next, and the story carries on.

When it is finished:

- **One interface links all the games.** Teams open one page and never look for a file.
- **The organiser sees every team's progress** as it happens: the stage they are in, how long they have been there, and what they have spent.
- **A scoreboard** ranks the teams.
- **Hints arrive by schedule.** They appear on each team's screen while everyone plays, chosen by how far that team has got.
- **Each game has its papers:** sheets for players, a manual and a solution book for organisers, and a briefing.

## What exists and what does not

| Piece | State |
|---|---|
| The Marble Gate, edition 3.1 | Playable and tested by script. Not yet timed with new players |
| Progress reports from the game | Working. The game posts its state to any page that embeds it |
| The contract, stage list and hint times | Written, in `event-hub/` and `game.json` |
| Player papers, manual, solution book, briefing | Written for The Marble Gate |
| The event hub: linking page, organiser screen, scoreboard, scheduled hints | **Not started** |
| Games 2 and 3 | **Not started** |

## The overall game

In 2078 a war begins with the Engineered, artificial beings, on a colony world. In 2100 a coded signal repeats from ruined Earth. In 2102 the scouts of the *Wayfarer* follow it to a buried laboratory.

**The Marble Gate** has three rooms, six stages and a 45-minute clock.

| Stage | What the crew does | What it opens |
|---|---|---|
| 1 The laboratory | Reads four molecule surveys and works out a lamp code | The quantum estimator |
| 2 The marble doorway | Measures four energies finely enough to see a hidden drift | The hall |
| 3 The hall of signs | Reads two riddles carved in unknown signs | The archive terminal |
| 4 The keeper's lock box | Finds a hidden name, then finds it again in an ordered list | Grover's machine |
| 5 The lost archive | Searches a list that has no order | The maker's record |
| 6 The inner door | Reads the last word and understands it | The ending |

Time is the currency. The clock always runs, and machine runs, hints and mistakes also cost time. A finer answer costs more, so the crew must decide how much precision it needs.

The next games start where the ending leaves off. Read the last part of `organiser/manual/` before you write one.

## How the structure works

The repository has three doors, one for each kind of reader. The code sits behind the third.

| Folder | Who opens it | What goes in it |
|---|---|---|
| `organiser/` | People running the event | Manual, solution book, briefing slides. Everything here may contain answers |
| `players/` | Players, on paper | Stage sheets with the story and the props, spare props, reference sheets. Nothing here may contain an answer |
| `developer/html/` | Anyone who wants to play | One HTML file for each game, and later the page that links them |
| `developer/behind-the-scenes/` | People building it | Source, tests, settings, tools and the design guide |

Inside those folders things are sorted by what they are, not by game. A new game adds files beside the old ones and no new folders at the top.

The future hub fits in like this:

```
event hub
  reads     event-hub/event.json          the order of games, hint times, how to rank
  embeds    developer/html/<game>.html    each game, whole and offline
  listens   shared/bridge                 each game's stage, step, clock and hints
```

1. **A game stands alone.** It is one HTML file that works with no network and no hub. If the hub fails on the day, the event still runs.
2. **Games and hub share only the contract.** The hub never reaches into a game. See `event-hub/CONTRACT.md`.
3. **A stage is the unit of everything.** One stage id means one row on the organiser screen, one set of hint times, one player sheet and one chapter of the solution book.
4. **Each fact has one home.** Player text lives in the game's `src/content.js`, stages in `game.json`, hint times in `event-hub/event.json`. Papers quote them, so change the source first.
5. **Player and organiser material never mix.** `players/` holds no answers, so it is the one folder that can be shared. Its sheets still go out one stage at a time, because later ones give away earlier puzzles.

## Design principles

The full guide is `developer/behind-the-scenes/design-guide/SKILL.md`. Read it before drawing a screen or writing a clue. In short:

- **The promise.** Quantum technology is ordinary infrastructure in this world. The players make a decision that matters, discover a relationship by trying things, and hear its scientific name only after they can explain it themselves.
- **Teach through a decision.** Give classical computing a useful first job. Let the crew meet its limit. Then offer a quantum method that answers that limit and has a cost of its own.
- **Clues are found, not explained.** Put evidence in an object. State the goal and never the method. For an unfamiliar rule, give a small worked example with other values.
- **Three hints for a step.** Point to an object, name a relationship, then sharpen it. Never give the answer.
- **Keep the science honest.** Say what is a game price and what is real. Never let an animation imply a speed-up.
- **A believable world.** Semi-realistic materials, one main light, motion with weight. Every object looks like it comes from its place in the story.
- **Type.** Commissioner for interface and instructions, Cardo for story, Caveat for handwriting.
- **No decorative dots.** No round bullets, dot separators or dot leaders. Use space, numbers and thin rules.
- **Everyone can play.** Keyboard and touch both work, every sound has a visible form, state is never shown by colour alone, and reduced motion is respected.

Rules that belong to The Marble Gate: never tell players which machine to trust or how many qubits or turns they need, and never name the language of the signs until the crew has.

## What to do next

1. **Time the game with new players.** Correct `plannedMinutes` in `game.json` and the hint times in `event-hub/event.json`. The present split inside each room is an estimate.
2. **Answer the open questions** in `event-hub/CONTRACT.md`, above all how the screens will reach the organiser.
3. **Build the hub**, starting with the organiser screen. It is useful even before the games are linked.
4. **Add scheduled hints** to the team screen. Until then, facilitators can follow the table in the manual by hand.
5. **Add games 2 and 3** with `developer/behind-the-scenes/games/_template/README.md`.

## Before calling a game finished

1. Every step the crew must work out can be traced to something they can see.
2. Someone who does not know the science has tried it.
3. A wrong entry, a lucky guess, a reload and a reset have all been tried. A new team inherits nothing.
4. The game, the papers, the slides and the solution book agree.
5. `node developer/behind-the-scenes/tools/check_repo.mjs` and the game's own tests pass.
