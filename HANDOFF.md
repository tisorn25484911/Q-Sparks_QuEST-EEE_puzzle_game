# Handoff: what is done, what is open, who does what

**29 December 2026, 11:50.** Written after commit `69a59fe`, which is also on GitHub, from the files and tests of that morning.

This file gives no answers to the puzzles. They stand in the solution books and in the `HANDOFF.md` of each game.

1. [Where things stand](#1-where-things-stand)
2. [Rules that hold](#2-rules-that-hold)
3. [What is not done](#3-what-is-not-done)
4. [The work divided among subagents, a draft](#4-the-work-divided-among-subagents-a-draft)
5. [How to build and test](#5-how-to-build-and-test)

## 1. Where things stand

| Part | State |
|---|---|
| The Cabinet of Light II | Finished and playable, with film, slides, papers and tests. A cross-check found nothing that blocks it, and 17 small points. They are tasks 1 to 15 and 23 to 25 below |
| The Cabinet of Light I, Decoherence, The Lost City | Finished. Six small faults are known and wait for a yes |
| The website in `hub/` | Knows all four games, and its 129 tests pass. **The one online is still the old version with three games** |
| Manual, README, VISION | Written for four games. A few sentences and pictures have to follow, see tasks 23 to 25 |
| Real people | **No crew has played any of the four games yet** |

**Careful with the commit.** It was made in the middle of a repair. Six sources of The Cabinet of Light II are newer than its built page: `src/game.js`, `src/charts.js`, `art3d/src/hall.js`, `art3d/src/index.js`, and `rooms.js` and `story.js` of the film. The page in `developer/html/` is the complete build of 06:50 and plays well. It needs a new build (task 16), never a change by hand.

## 2. Rules that hold

- **The owner commits, pushes and uploads.** Nobody else does.
- The three older games are only changed after a yes. The puzzles and answers of all four stay as they are.
- The hosting code and every value from a settings file stay out of files, pictures and chats.
- No answer goes into anything a player can open.
- Words for players are short and British, without long dashes, semicolons or colons. One thing has one name. Hints lead, they never tell the answer.
- The art of II has to stand beside The Cabinet of Light I as if the same hand had made it. Put every new picture beside its counterpart at the same size.
- The games are silent. Only the film has sound. Models are CC0. The club's demo never comes into this repository.
- Never upload while a room is open, and never run a crowd test against the live website.

## 3. What is not done

`G` stands for `The Cabinet of Light II/developer/behind-the-scenes/games/cabinet-of-light-ii`.

### The page of The Cabinet of Light II

- [ ] **1. The end of her note is cut on a laptop.** After an early *Try the drawer* the plate grows, the note gets less room, and its last lines are gone. Call `fit()` when the plate changes, in `G/src/game.js`. *Done when* the whole note can be read on all four benches at 1366 x 768, 1280 x 720, 1440 x 900 and 1536 x 730, and `tests/e2e.py` checks it.
- [ ] **2. The width of the ring needs a sentence.** The picture shows more light than the number says. Add under the readings: "The width counts where most of the light falls, not the last stray ray." The numbers stay. `G/src/content.js`.
- [ ] **3. The line when the cabinet opens is the wrong way round.** It should be "She holds the lamp up to the glass." `G/src/content.js` line 40.
- [ ] **4. The first hint for *Where the red line starts* repeats her paper.** It costs 30 seconds, so it has to say something new. `G/src/content.js` line 310.
- [ ] **5. Three pages in the drawers speak of drawings that are not on them.** Change the words so that they point to nothing. `G/src/content.js` lines 176, 180 and 188. The website guards one of these sentences in `hub/games/cabinet-of-light-ii/gates.mjs` line 19, so change it there too.
- [ ] **6. Two things have two names.** Her number A is also "the long number": say both together where it first comes up. Film and slide 4 say "a page" for what the game calls her note.
- [ ] **7. The cloth jumps to white in the last scene.** It should go dark and come back with the new name. `named()` in `G/src/game.js` and `cloth()` in `G/src/charts.js`. Reduced motion and the stills stay as they are.

### The picture and the film

- [ ] **8. The label *The cabinet* hangs over the wall clock.** Hang it lower. `spots()` in `G/art3d/src/index.js`.
- [ ] **9. Two lanterns in the last scene.** Hide the one on bench IV there.
- [ ] **10. Two lamps look flat, with a dark edge.** *Begun:* the glow now follows the eye of the viewer, in `hall.js` and `index.js`. It still needs a build and a look beside I.
- [ ] **11. The last shot of the film is its weakest.** *Begun:* the title stands in two lines on the bare wall, and a hanging lamp goes out beside it, in `rooms.js` and `story.js`. It still needs a look at full size, and the line about this shot in `SCRIPT.md` and in the transcript.

### The papers

- [ ] **12. Scissors are missing in two lists.** `players/props/latex/`, line 190, and `organiser/README.md`, line 20.
- [ ] **13. The picture on stage sheet 3 shows an empty slate.**
- [ ] **14. A row about the width of the ring for the host**, in the solution book. Look at stage sheets 9 and 10 too.
- [ ] **15. The decision log.** Seven line numbers of `game.js` have moved. Line 25 says that the server knows a repeat for a second and a half. It is half a second, see `hub/server/rules/again.ts`.

### Build, test and look

- [ ] **16. One build of everything**, after tasks 1 to 11: the 3D picture, the page, the stills, the page again.
- [ ] **17. All six test files of II.** Write the new numbers into its `HANDOFF.md`.
- [ ] **18. Film, pictures, slides, screenshots and papers** from the new page.
- [ ] **19. A look at what has changed**, above all the slate, the strip, the board, the card and the window, because their pictures are loaded in a new way. Once more in the engine of Safari, after a reload.

### The website

- [ ] **20. A late start says too little.** "This story takes about 40 minutes, and the room has 29:54 left. You can still begin." `hub/components/play.tsx` line 111.
- [ ] **21. The release list misses a step.** On a fresh copy `npm run typecheck` fails until `npm run games` has run. `hub/docs/release.md`, row 2.
- [ ] **22. Take over the new build** and test again: `npm run games`, typecheck, tests, build, the browser walks, inspect.

### The manual

- [ ] **23. Four sentences.** `2-hosts.tex` line 512 (the papers do not appear in the game), line 569 (wrong tries count for the present step only) and line 236 (no crew has played, so nothing holds "some crews" up). `6-appendix.tex` line 19 (the place of the bulb, take it from the solution book).
- [ ] **24. A picture for players shows a hint of Decoherence**, on page 15. Cover the words when it is taken.
- [ ] **25. New pictures of II, the numbers of the tests in `5-developers.tex`, and a new PDF.**

### The end

- [ ] **26. A cross-check** of everything that has changed, by somebody who did not build it.
- [ ] **27. The last counts:** decision log and parity ledger of II, all four `check_repo.mjs`, the links in the README, and a search for private values.
- [ ] **28. Tidy up on this Mac:** stop the test copy of the website and delete the temporary files.

### These wait for a yes from the owner

| | What | Where |
|---|---|---|
| A | I: after midnight the clock covers *Hint* and *Pause* | `src/game.js` line 91 and `src/style.css` lines 69 and 297. Two things share the class `over` |
| B | I, only without 3D: the caretaker's line lies over the number wheels after the opening | The line of the story on the still |
| C | I: a second click into a drawer field swallows the next digit | `src/game.js` line 934 |
| D | I: the handle of the street gate stays in the air when the gate opens | 3D, stills, film and title slide |
| E | The Lost City: with two tabs open, the idle one writes its old state every two seconds. It only does harm if the crew's tab crashes | `src/game.js` |
| F | Decoherence: a held Enter on *Hint* shows ten hints at once. They cost nothing | `src/game.js` |
| G | **Put the four games online.** Until then the live site charges a held Enter many times, and after a finished game it can open the list instead of the result | `hub/docs/release.md` has the seven steps |
| H | A price for hints in Decoherence. They are free there, and cost time in the other three | |
| I | The demo video of an evening. It still shows three games and the old way of letting teams in | `mannual/qsparks-demo-evening.mp4` |
| J | Private puzzles, if there will be prizes. The answers of the public ones are in this repository | `hub/docs/release.md` |
| K | Who takes over the accounts of the website | Part 4 of the manual |

### These need people or a place

- [ ] **A test evening for each game** with a crew that knows nothing. For II with three teams of ten, and above all bench IV. Every planned minute is still a guess.
- [ ] **A rehearsal in the hall** with ten laptops, the host's desk, the projector and the hall's Wi-Fi.
- [ ] **Print every paper once** and cut and fold one set.
- [ ] **Open all four slide decks in PowerPoint**, with film and sound. Nobody has listened to the films, their sound was only measured.
- [ ] **Other computers:** Windows, Edge, Firefox, the real Safari, a tablet and a weak laptop with 3D.
- [ ] **The website after a quiet hour**, and whether its nightly clean-up ran.

### Later, or never

A second review of the same morning made a longer list with 37 points, `hub/docs/repo-audit-2026-12-29.md`. New in it are:

- a staging copy of the website before the next big change
- tests that run by themselves on GitHub
- a rehearsal of all four games over the whole length of an evening
- a manual for I that no longer calls the event screen "future" (lines 176 and 186)

## 4. The work divided among subagents, a draft

Three agents work at the same time at most. Each file has one owner, so nobody writes over somebody else. There is **one** build, and only the lead makes it.

| | Agent | Tasks | Only this agent writes in | Begins | Hands back |
|---|---|---|---|---|---|
| **Lead** | the main session | 1 to 11, 16 to 19, 27, 28 | `G/src`, `G/tests`, `G/art3d`, `tools/briefing/story`, `developer/html` | now | one finished build |
| **A** | Papers and manual | 12 to 15, 23, later 25 | `players/`, `organiser/`, `design-guide/` and `make_deck.py` of II, `mannual/latex/parts` | now | list of changed lines, looked at as pages |
| **B** | Website | 20, 21, then 22 and 24 | `hub/`, `mannual/latex/take_figures.mjs` and `figures/` | now, 22 and 24 after the build | numbers of all tests, new pictures |
| **C** | Cross-check | 26 | nothing | last | findings, most serious first |

```
now       Lead 1 to 11            A 12 to 15, 23            B 20, 21
          Lead 16 to 18  one build, all tests, film, slides, papers
then      Lead 19  a look         A 25 manual               B 22, 24 website
last      C 26 cross-check    ->  Lead repairs, 27, 28   ->  the owner reads, commits, uploads
```

Why the page, the picture and the film stay in one hand: they go into the same build, and tasks 7 to 11 have to be looked at together.

### For every agent

> You work in the repository of the QSparks escape rooms. Read sections 1 to 3 of `HANDOFF.md` first, then only the files of your own tasks. Write only where the table in section 4 lets you. Never commit, push or upload. Never stop a program that you did not start, and leave port 3100 alone. Never print the hosting code or a value from a settings file. Answers to the puzzles belong in staff files only. Words for players are short, British, and without long dashes, semicolons or colons. Hand back at most 25 lines: what has changed, with file and line, which checks ran, with their numbers, and what you did not check.

### A. Papers and manual

> Do tasks 12 to 15 and 23. For 14, read the readings of bench IV in `G/src/content.js` first, and use the same sentence as task 2. For 13, look at the picture on stage sheet 3, and at the slate in the game, before you choose a new one from the pictures that exist. For 15, open every place in `G/src/game.js` that the log names, and correct the line numbers only when the lead says that the file is final. Build the papers with `developer/behind-the-scenes/tools/build_papers.sh` into a copy, not into the repository, and look at every page that has changed. When the lead has built, do task 25 and run `mannual/latex/build.sh`.

### B. Website

> Do tasks 20 and 21 now. Look for every test and document that quotes the old sentence. Work in a copy of `hub/`, never build inside the folder itself, because the owner's own copy runs there on port 3100. When the lead has built, do task 22 in the copy: `npm run games`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e`, `npm run inspect`. Then do task 24, and take new pictures of II and of the website with `mannual/latex/take_figures.mjs`. Correct the numbers in `hub/docs` where they have changed. Say which tests failed first and why.

### C. Cross-check

> You did not build this, and you write nothing in the repository. Take tasks 1 to 25 one by one, open the finished page, paper, film or website, and say for each whether it is done, with what you saw. Then play The Cabinet of Light II once from the title to the last page, in 3D and with `?no3d`, and once on the copy of the website. Put the last shot of the film, the lamps and the cloth beside The Cabinet of Light I at the same size. Look for anything that broke on the way. Name the most serious finding first, with the place and what is right.

## 5. How to build and test

The commands of each game are in the `developer/README.md` and the `HANDOFF.md` of its folder. For The Cabinet of Light II, from its top folder:

```sh
cd developer/behind-the-scenes/games/cabinet-of-light-ii
(cd art3d && npm install && node build-art.mjs)   # after a change in art3d/src
python3 build.py                                  # the two pages
python3 art3d/tools/stills.py && python3 build.py # the still pictures, and the pages once more
node tests/check.cjs
python3 tests/e2e.py; python3 tests/timing.py; python3 tests/inspector.py; python3 tests/bridge.py; python3 tests/art3d.py
cd ../../tools/briefing
python3 make_media.py pictures && python3 make_media.py && python3 make_deck.py
cd ../../../..
sh developer/behind-the-scenes/tools/build_papers.sh
node developer/behind-the-scenes/tools/check_repo.mjs
```

What passed last, before the repairs in section 3:

| | Rules | Whole game | Repository |
|---|---|---|---|
| The Cabinet of Light I | 1,576 | 117 | 346 |
| The Cabinet of Light II | 1,815 | 168 | 562 |
| Decoherence | 2,242 | 104 | 309 |
| The Lost City | 2,345 | 186 | 373 |

Website: 129 tests, 21 browser walks, 29 checks of a running copy. Two rehearsals with ten simulated teams passed 32 of 32.
