# Vision and future work

For anyone who clones this repository. It says what the event should become, how the pieces fit, what we have learned about building it, and what is still to do. It contains no codes, but it does give away the shape of the story.

## What we are making

The **Qsparks escape room games** are one story, played as three games in a row, in about 90 minutes. Every team plays at the same time. A team that finishes one game moves straight into the next, and the story carries on.

When it is finished:

- **One interface links all the games.** Teams open one page and never look for a file.
- **The organiser sees every team's progress** as it happens: the stage they are in, how long they have been there, and what they have spent.
- **A scoreboard** ranks the teams.
- **Hints arrive by schedule.** They appear on each team's screen while everyone plays, chosen by how far that team has got.
- **Each game has its papers:** sheets for players, a manual and a solution book for organisers, and a briefing.

## What exists and what does not

| Piece | State |
|---|---|
| The Lost City, edition 3.1 | Playable and tested by script. No crew has played this version yet |
| Decoherence, edition 1.1 | Playable and tested by script, with papers and slides, in a folder of its own. No crew has played it yet. Not joined to this story or to the hub |
| Progress reports from the game | Working. The game posts its state to any page that embeds it |
| The contract, stage list and hint times | Written, in `event-hub/` and `game.json` |
| Player papers, manual, solution book, briefing | Written for The Lost City |
| The event hub: linking page, organiser screen, scoreboard, scheduled hints | **Not started** |
| The third game | **Not started** |

## How the 90 minutes are divided

| Game | Playing time |
|---|---|
| The Lost City, the longest | 60 minutes |
| Decoherence | 20 minutes |
| The third game | 10 minutes |

The first two are the clocks those games have now. The third game gets what is left, so plan it as one short puzzle or two. If it needs more, take the minutes from The Lost City and balance that game again, because its prices and hints are set for a 60-minute clock.

Briefings, debriefs and resets come on top of the 90 minutes. The organiser of an event with all three should brief the teams once, at the start, and keep the long talk for the end.

## The overall game

In 2078 a war begins with the Engineered, artificial beings, on a colony world. In 2100 a coded signal repeats from ruined Earth. In 2102 the scouts of the *Wayfarer* follow it to a buried laboratory.

**The Lost City** has four rooms, six stages and a 60-minute clock, for six to ten players around one screen.

| Stage | What the crew does | What it opens |
|---|---|---|
| 1 The laboratory | Reads four molecule surveys and works out a lamp code | The quantum estimator |
| 2 The marble doorway | Measures four energies finely enough to see a hidden drift | The hall |
| 3 The hall of signs | Reads two riddles carved in unknown signs | The archive terminal, and a first look at the last door |
| 4 The keeper's lock box | Finds a hidden name, then finds it again in an ordered list | Grover's machine |
| 5 The last shift | Meets the last three people who stood in the hall, finds the one explanation that fits all of their scans, then decides how many answers from a damaged machine are enough to trust | The maker's record |
| 6 The inner door | Reads the last word and understands it | The ending |

Time is the currency. The clock always runs, and machine runs, hints and mistakes also cost time. A finer answer costs more, so the crew must decide how much precision it needs. In the last shift it must also decide how much evidence is enough, and what that is worth in minutes it could use at the door.

The next games start where the ending leaves off. Read the last part of `organiser/manual/` before you write one.

## How the structure works

Every game has a folder of its own at the top, and the folder has the game's name. The paths in this file start in `The Lost City`. Each of these folders has three doors, one for each kind of reader. The code sits behind the third.

| Folder | Who opens it | What goes in it |
|---|---|---|
| `organiser/` | People running the event | Manual, solution book, briefing slides. Everything here may contain answers |
| `players/` | Players, on paper | Stage sheets with the story and the props, spare props, reference sheets. Nothing here may contain an answer |
| `developer/html/` | Anyone who wants to play | One HTML file for each game, and later the page that links them |
| `developer/behind-the-scenes/` | People building it | Source, tests, settings, tools and the design guide |

Inside those three, things are sorted by what they are for. A new game brings one folder with the same three doors and nothing else at the top.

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
- **Turn the story, and turn it late.** Doors that open in a straight line lose people. Each game needs one moment that changes what the crew thinks it is looking at, and the hardest thinking belongs after it, near the end. Show the turn in the scene, then give the new goal in one sentence.
- **Show the locked door before the key.** A search means something only after the crew has seen what it is for.
- **One thing at a time.** Bring out a page or a rule when the crew needs it, and not before.
- **Exploring is cheap and committing is dear.** Changing a setting costs nothing, and the price of a run stands on the screen before anyone presses the button. The crew should have something to argue about.
- **Let the crew commit.** Do not confirm each small step on the way. Let the crew build a whole explanation, stand behind it, and see whether it holds. If it does not, say so in one sentence, keep every choice, and never say which part was wrong.
- **Let a machine be wrong.** The crew learns more about evidence from a machine that can fail than from one that is always right. Say in the story what is broken. Leave it to the crew to work out how far to trust it.
- **Join the rooms.** A few seconds of movement and a few short lines of story carry the crew from each room to the next. A Skip button, or Esc, always goes straight on.
- **Clues are found, not explained.** Put evidence in an object. State the goal and never the method. For an unfamiliar rule, give a small worked example with other values.
- **Three hints for a step, then a report.** Offer another way to look at it, then a true story or a verse, then a sharper nudge. After that, say how far the crew has come. Never give the answer.
- **Keep the science honest.** Say what is a game price and what is real. Never let an animation imply a speed-up.
- **A believable world.** Semi-realistic materials, one main light, motion with weight. Every object looks like it comes from its place in the story.
- **Type.** Commissioner for interface and instructions, Cardo for story, Caveat for handwriting.
- **No decorative dots.** No round bullets, dot separators or dot leaders. Use space, numbers and thin rules.
- **Everyone can play.** Keyboard and touch both work, every sound has a visible form, state is never shown by colour alone, and reduced motion is respected.

Rules that belong to The Lost City: never tell players which machine to trust, how many qubits, turns or samples they need, how often Grover's machine slips, or what the shelf labels are for, and never name the language of the signs until the crew has.

## Implementation tips

What building The Lost City taught us about pictures, movement and story that run smoothly together. The tips hold for every game in the event. The timings are the ones in the game today, and no crew has tested them yet. The files named here are in `developer/behind-the-scenes/games/lost-city/`.

### Depiction

- **Paint the evidence from the puzzle's own data.** The walls, the stone copies and the notebook are drawn from the same signs and texts that the puzzle checks, so a picture can never contradict an answer.
- **Let the object say it.** When something changes, change the thing itself. A terminal wakes, a coil flickers, a stone lifts and turns over. The hall once had a flat copy of every piece under its picture, and it became clearer when the copies went.
- **Keep glow rare.** Let only the brightest things bloom (`look` in `art3d/src/index.js`). Bright outlines on our cards and stones read as neon until we softened them.
- **Look for every effect in the reflections.** The signal's blue rings turned up on every shiny surface and confused the eye. They worked once they were half as bright and stayed in the sky.
- **Give a glitch something steady behind it.** The holograms move 12 times a second while the camera glides. If everything stutters, it only looks broken.

### Animation

- **Never cut inside one place.** The hall, the last shift and the inner door are one 3D scene. The laboratory and the hall share their doorway (`art3d/src/doorway.js`), and the second move starts on the exact view where the first one stops. Both jumps the club noticed broke this rule. One camera started further back than the last had stopped, and the other cut straight to its target.
- **Start from where the camera stands.** Read its position when the move begins and blend from there. Ease in, ease out, and let heavy things settle.
- **Change a page in a fixed order.** The old words fade in 0.2 seconds. The picture glides to its new place in 0.5 seconds while the new words come in. The camera waits until 0.78 seconds. That wait is set in two files, as `HOLD` in `art3d/src/hall.js` and as `stage-in` in `src/style.css`, so change both together.
- **Match the two pictures.** The new page must open on the same view, at the same size, as the old one. If it does not, the crew sees two doors for a moment.
- **Run words and pictures from one clock.** In the last shift's opening the picture tells the page when each beat begins, and the next line of the story appears with it (`OPENING` in `art3d/src/shift.js`).
- **Let Skip land where the movement would have ended.** Save the crew's progress before the movement starts. Then Skip, Esc and reduced motion all lead to the same place.
- **Spare slower computers.** Draw about 30 frames a second, stop while the picture is out of sight, and lower the resolution before giving up an effect. Keep a filmed copy for computers without 3D.

### Storytelling

- **Carry one thread through every room.** Ours is the signal. The crew sees it from orbit, follows it down into the ruins and finds it again behind the last door.
- **Let nothing come out of nowhere.** If a person, a stone or a machine matters in the next room, point to it in this one.
- **Name every goal in the introduction.** Our first film left out the marble door, and the game seemed to be about molecules and nothing else.
- **Say what has changed and where the crew is going.** That is all a line between two rooms has to do. Cut whatever the picture already shows.
- **Leave time to read.** Television subtitles allow about three words a second. Six of the twelve lines between our rooms run at more than four, so watch whether the first crew can read them.
- **Use one name for one thing,** on the screen, on paper and on the slides.
- **Write it as you would say it.** Read every line aloud before it goes in.

### Checking that it is smooth

- **Watch it move.** We once called two page changes smooth when they were not. The tests had looked at a stopped picture, and a stopped picture shows no jump. The `joins` part of `tests/art3d.py` now watches the pages while they change.
- **Film the change and lay its frames side by side.** A jump, a double image or words over words shows at once. `art3d/test/film.py` films a scene.
- **Try it in a narrow window, with reduced motion and without 3D.** Adding `?no3d` to the address plays the films.

## What to do next

1. **Time the game with new players.** The coordinator manual says what to watch for and has a sheet to fill in. Then correct `plannedMinutes` in `game.json` and the hint times in `event-hub/event.json`. The planned minutes add to 52 of the clock's 60, which leaves eight for hints, probability estimates, runs and mistakes. Every one of these figures is planned, not measured.
2. **Answer the open questions** in `event-hub/CONTRACT.md`, above all how the screens will reach the organiser.
3. **Build the hub**, starting with the organiser screen. It is useful even before the games are linked.
4. **Add scheduled hints** to the team screen. Until then, facilitators can follow the table in the manual by hand.
5. **Add the third game**, planned for 10 minutes, with `developer/behind-the-scenes/games/_template/README.md`.

## Before calling a game finished

1. Every step the crew must work out can be traced to something they can see.
2. Someone who does not know the science has tried it.
3. A wrong entry, a lucky guess, a reload and a reset have all been tried. A new team inherits nothing.
4. The game, the papers, the slides and the solution book agree.
5. `node developer/behind-the-scenes/tools/check_repo.mjs` and the game's own tests pass.
