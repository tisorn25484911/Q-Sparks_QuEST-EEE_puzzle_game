# Decoherence | Project handoff

**QuEST@EEE, edition 1.0, 23 December 2026**

**For the next collaborator. Contains every answer. Keep this file out of the player packet.**

## Start here

Ten people in five pairs share one laboratory for twenty minutes. Nok is on the first ferry with a thin film called R17, and she has one booking at an instrument across the harbour. If neighbouring spins in the film tend to point opposite ways, she should book a scan that looks for that. The crew has to find out what a model of the film does, and tell her. The workstation runs out of memory, the quantum simulator's signal has faded, and the crew has to earn some trust in the machine before it believes the answer.

1. Open [decoherence.html](../../../html/decoherence.html) and play it cold, before you read further.
2. Open [decoherence-inspector.html](../../../html/decoherence-inspector.html). The desk on the right opens any step, shows the answers, sets the clock and plays both endings.
3. Read the [facilitator's guide](../../../../organiser/manual/Decoherence-Facilitator.pdf) and the [solution book](../../../../organiser/solution-book/decoherence-solution-book.pdf).
4. Read [how the game looks, sounds and speaks](../../design-guide/README.md), and [what has been tested](../../../Decoherence-Verification.md).

Paths below start in `games/decoherence/`.

## The game, with its answers

| Stage | What the crew does | Answer | Target |
|---|---|---|---|
| Storage | Matches five jobs to their memory, finds the largest that fits and what forty spins need. Then chooses a start for forty simulator sites | 4, 8, 16, 32, 64 GiB, 30 spins, 16 TiB, equal in phase | 4 min |
| Phase bridge | Says what two ports will show, then sets five switches from what five pairs hold | bright and dark, then FLIP KEEP FLIP FLIP KEEP | 6 min |
| Contrast | Takes two more readings, explains the fault in one sentence, repairs it and measures again | Y and survival. Random phase noise, X shrinks while Y stays near zero and P1 hardly moves, restore isolation. Prepare first, then test | 5 min |
| Last run | Counts the gaps where neighbours differ, and tells Nok what to book | 6, 6, 5, 7, 5, which is 29 of 35, alternating-order scan | 3 min |

## Decisions to keep

- **A crew commits a whole answer.** A refusal says what to look at again and never which part is wrong. Everything they chose stays on the desk.
- **Hints are free.** The Hint button first says a word about an answer that was tested and has not been changed. Then come three hints for the step, each sharper than the last. After that it reports how far the crew has come, as often as they ask. After 75 quiet seconds it offers itself.
- **The clock stops only for the facilitator.** A hidden tab or a reload does not stop it. A report signed in the last second counts.
- **Nothing is ever lost.** At zero Nok takes the broad survey and the crew may finish in practice.
- **Honest science.** The records are a prepared teaching set and no browser simulates forty spins. The game says so in its debrief. It never claims that the quantum computer was faster.
- **Captions, not voices.** Nobody has recorded the lines, and the game does not put a synthetic voice in their mouths. `assets/voices/README.md` says how to add recordings.
- **Nobody real.** Nok and Imani are original figures, seen from behind or as hands.

## Where things are

| File | What it does |
|---|---|
| `src/content.js` | Every word a player reads, the hints, and the packets. **Change words here and nowhere else** |
| `src/engine.js` | Every rule and number. It has no page in it, so Node can test it alone |
| `src/game.js` | The page: state, clock, steps, hints, film, endings, the facilitator's panel |
| `src/charts.js`, `src/sound.js`, `src/style.css` | Drawings, sound and looks |
| `src/director.js` | The desk. Only the inspector has it |
| `src/bridge.js` | Tells an event hub the stage, the clock and the hint count. It posts nothing when the game is opened on its own |
| `src/art3d.js` | Built from `art3d/src/`. Do not edit it |
| `art3d/src/` | The laboratory, its instruments, the harbour, the ferry and the people, in three.js |
| `art3d/film/` | The film's scenes and the script that draws it |
| `assets/media/` | The film, its first picture, and stills for browsers without 3D |
| `game.json` | Stage names, planned minutes and players |

After a change:

| If you change | Then run |
|---|---|
| Words, rules or looks in `src/` | `python3 build.py`, and then the papers and slides if the words are printed in them |
| A 3D scene in `art3d/src/` | `npm install` once in `art3d/`, then `node art3d/build-art.mjs`, `python3 art3d/make_stills.py` and `python3 build.py` |
| The film | `node art3d/build-art.mjs`, then `python3 art3d/film/make_film.py work-folder` (about four minutes) |

`developer/README.md` has the commands for the papers and the slides, in order. The solution book and the guide quote some of the game's lines by hand. Their hints and the packets come from `src/content.js` by themselves.

## How the picture works

One picture lives behind the whole page. It fills the page when somebody speaks and becomes a band when there is work to do. The page gives way with a view transition while the camera walks inside the picture. It opens on a still, and the live room fades in over it when it is ready. If 3D is missing or fails, the still stays and nothing else changes. `?no3d` turns the room off, and `?still3d` holds it still.

A redraw of the page shows the clock but never ends the game. Only the clock's own tick does that. Otherwise the last steps of a reading could write over the ending, which did happen in testing.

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
2. **No voices.** See above.
3. **Not joined to the event hub.** The game already sends the hub's messages, and `game.json` has its stages. Nobody has added it to `event.json` in The Lost City's folder. That needs a decision about the order of the games.
4. **Its place in the story.** The plan sets the game in a laboratory of our own time. Nothing in it mentions 2102, the *Wayfarer* or the Engineered. Decide whether a line should join the two.
5. **Not tried** on Windows, on a tablet, in the real Safari, on a projector, or on paper from a real printer.
