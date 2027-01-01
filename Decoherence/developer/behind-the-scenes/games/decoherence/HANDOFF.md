# Decoherence | Project handoff

**QuEST@EEE, edition 1.2, 24 December 2026**

**For the next collaborator. Contains every answer. Keep this file out of the player packet.**

## Start here

Ten people in five pairs share one laboratory for twenty minutes. Nok is on the first ferry with a thin film called R17, and she has one hour on the beamline across the harbour. If neighbouring spins in the film tend to point opposite ways, she should start with a scan that looks for that. The crew has to find out what a model of the film does, and tell her. The workstation runs out of memory, the quantum simulator's signal has faded, and the crew has to earn some trust in the machine before it believes the answer.

1. Open [decoherence.html](../../../html/decoherence.html) and play it cold, before you read further.
2. Open [decoherence-inspector.html](../../../html/decoherence-inspector.html). The desk on the right opens any step, shows the answers, sets the clock and plays both endings.
3. Read the [facilitator's guide](../../../../organiser/manual/Decoherence-Facilitator.pdf) and the [solution book](../../../../organiser/solution-book/decoherence-solution-book.pdf).
4. Read [how the game looks and speaks](../../design-guide/README.md), and [what has been tested](../../../Decoherence-Verification.md).

Paths below start in `games/decoherence/`.

## The game, with its answers

| Stage | What the crew does | Answer | Target |
|---|---|---|---|
| Workstation | Matches five jobs to their memory, finds the largest that fits and what forty spins need. Then chooses a start for forty qubits | 4, 8, 16, 32, 64 GiB, 30 spins, 16 TiB, equal in phase | 4 min |
| Phase bridge | Says what two ports will show, then sets five switches from what five pairs hold | bright and dark, then FLIP KEEP FLIP FLIP KEEP | 6 min |
| Qubit monitor | Takes two more readings, explains the fault in one sentence, repairs it and measures again | Y and survival. Random phase noise, different in every run. X shrinks, Y stays near zero and survival hardly moves. Close the bypass on the motor line. Prepare first, then test | 5 min |
| Last run | Counts the gaps where neighbours differ, and tells Nok what to book | 6, 6, 5, 7, 5, which is 29 of 35, alternating scan | 3 min |

## Decisions to keep

- **A crew commits a whole answer.** A refusal says what to look at again and never which part is wrong. Everything they chose stays on the desk.
- **Hints are free.** The Hint button first says a word about an answer that was tested and has not been changed. Then come three hints for the step, each sharper than the last. After that it reports how far the crew has come, as often as they ask. After 75 quiet seconds the word beside the button changes from *free* to *ready*.
- **A hint needs a press of its own.** Until 1 January 2027 a held Enter opened the hint window and then took one hint after the other. The other three games have the same rule, so change them together.
- **Only *Pause* stops the clock.** A hidden tab or a reload does not stop it. A report signed in the last second counts.
- **The bar, the clock, the pause, the reset and the hint window are the same in all our games.** The [design guide](../../design-guide/README.md) says where they are described and what is different here.
- **Nothing is ever lost.** At zero Nok takes the broad survey and the crew may finish in practice.
- **Honest science.** The records are a prepared teaching set and no browser simulates forty spins. The game says so in its debrief. It never claims that the quantum computer was faster.
- **Captions, not voices.** Every line is written on the picture, and no synthetic voice reads it.
- **The film belongs to the slides.** It lasts sixty seconds, and slide 4 plays it, with music. The game opens on Imani's letter and never needs it.
- **The game is silent.** A noise could be taken for a clue, so everything that happens is shown and written. Only the film has sound.
- **Hands and faces only.** Nobody is shown whole. The picture cuts between a close face or a pair of hands and what that person sees. Nok and Imani are not modelled on anyone.
- **Only CC0 models.** The page carries its models inside it, so everybody who gets the page gets them too.

## Where things are

| File | What it does |
|---|---|
| `src/content.js` | Every word a player reads, the hints, and the packets. **Change words here and nowhere else** |
| `src/engine.js` | Every rule and number. It has no page in it, so Node can test it alone |
| `src/game.js` | The page: state, clock, steps, hints, pause and reset, calls from the ferry, endings |
| `src/charts.js`, `src/style.css` | Drawings and looks |
| `src/director.js` | The desk. Only the inspector has it |
| `src/bridge.js` | Tells an event hub the stage, the clock and the hint count. It posts nothing when the game is opened on its own |
| `src/art3d.js` | Built from `art3d/src/`. Do not edit it |
| `art3d/src/` | The laboratory, its instruments, the harbour, the ferry and the people, in three.js. `stuff.js` has the materials, and `lab.js` has the lamps and the places where the camera stands |
| `art3d/light/`, `art3d/make_light.py` | Works out how the light falls in the laboratory and writes it into `assets/textures/` |
| `art3d/models/` | Where every downloaded model came from, and the scripts that fetch and pack them. **Read its `README.md` before you add one** |
| `art3d/film/` | The film's scenes, its words in `words.json`, and the script that draws it |
| `assets/models/`, `assets/textures/` | The packed models and surfaces, ready for the page |
| `assets/media/` | A still of every place, for browsers without 3D |
| `game.json` | Stage names, planned minutes and players |

After a change:

| If you change | Then run |
|---|---|
| Words, rules or looks in `src/` | `python3 build.py`, and then the papers and slides if the words are printed in them |
| Something that stands still in the laboratory: a wall, a lamp, a machine | `python3 art3d/make_light.py` (about five minutes), and then the line below. Without it the thing leaves its old shadow behind |
| A 3D scene in `art3d/src/` | `npm install` once in `art3d/`, then `node art3d/build-art.mjs`, `python3 art3d/make_stills.py` and `python3 build.py` |
| A model or a surface | The commands in `art3d/models/README.md`, and then the line above |
| The film | `node art3d/build-art.mjs`, then `python3 art3d/film/make_film.py work-folder` (a minute or two). It writes `organiser/briefing-slides/story-film.mp4`. Then make the slides again |

`developer/README.md` has the commands for the papers and the slides, in order. The solution book and the guide quote some of the game's lines by hand. Their hints and the packets come from `src/content.js` by themselves.

## How the picture works

One picture serves the whole page. It fills the page when somebody speaks, hangs in a frame above the work, and stands beside the words on the first page and the last ones. The page gives way with a view transition while the camera walks inside the picture. It opens on a still, and the live room fades in over it when it is ready. If 3D is missing or fails, the still stays and nothing else changes. `?no3d` turns the room off, and `?still3d` holds it still.

A redraw of the page shows the clock but never ends the game. Only the clock's own tick does that. Otherwise the last steps of a reading could write over the ending, which did happen in testing.

The laboratory's light has two parts. The lamps shine live, so that a lever or an arrow has its own shadow. The soft light that comes back from the walls is worked out beforehand, one picture for each source: ceiling, lamp, sky and sun. The page mixes the four as the morning comes. Metal and glass mirror the room itself, which is drawn once by night and once by day.

The first start of a new page is the slow one, because the graphics card has to prepare about a hundred small programs. The page does that in slices behind the still, so that it never stands still itself. A program that is missing from the list in `programs()` in `index.js` shows up as a jerk the first time its thing comes into view.

## Tests

```sh
node tests/check.cjs           # rules and words, no browser
python3 tests/e2e.py           # whole, wrong, clock, safe, keys
python3 tests/art3d.py         # room, joins, lost
python3 tests/inspector.py     # desk, hub
```

The last three need Playwright with Google Chrome. Each runs its parts side by side, and a name runs one part alone. Leave the computer idle for `art3d.py`, because it measures pace. `BROWSER=firefox` or `BROWSER=webkit` before `e2e.py` plays the game in the other two engines.

## Not done

1. **No crew has played it.** Every minute and every difficulty is a target from the plan. Watch three crews of beginners first. The guide has a sheet for it.
2. **In the event hub since 25 December 2026.** It stands in `event.json` in The Lost City's folder, between the two Cabinets and The Lost City. The order is only a suggestion, because the hub leaves every story open from the start. No crew has played it there either.
3. **Its place in the story.** The four games play in the past, the present and the future, and this one is the present. Only its look says so. Nothing in it mentions 1927, 2102, the *Wayfarer* or the Engineered. Decide whether a line should join them.
4. **Not tried** on Windows, on a tablet, in the real Safari, on a projector, or on paper from a real printer.
