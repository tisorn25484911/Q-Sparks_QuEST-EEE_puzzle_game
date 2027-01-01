# Parity ledger of The Cabinet of Light II

For whoever checks that the second Cabinet has everything that the first one has, and nothing of its demo that it should not have. In short, I is The Cabinet of Light I in its folder `The Cabinet of Light`, and II is this game. The marks of the benches are not in this file.

## What comes from where

| What | Source | Made by | Who may see it | In II |
|---|---|---|---|---|
| The game, `developer/html/cabinet-of-light-ii.html` | `src/`, `assets/`, `fonts/` | `build.py` | Everybody. It has no desk and no answers on show | The page of I with four new benches |
| The inspector beside it | The same, and `src/director.js` | `build.py` | Organisers. It shows every answer | As in I |
| 3D rooms, `src/art3d.js` | `art3d/src/` | `art3d/build-art.mjs` | Everybody, inside the game | The house of I, one floor up |
| Still pictures | The 3D rooms | `art3d/tools/stills.py` | Everybody, inside the game | New |
| The plan of the room, `art3d/PLAN.md` and `plan.jpg` | The finished page | `art3d/tools/plan.py` | Developers | New |
| Stage sheets | `players/stage-sheets/latex/` and `shared/latex/` | `tools/build_papers.sh` | Players. Page 12 only when the cabinet opens | New, 12 pages as in I |
| Props | The same drawings | `tools/build_papers.sh` | Players. The four pages and the strip only when they are due | New |
| Who was there | `players/who-was-there/latex/` | `tools/build_papers.sh` | Players, at the end | New |
| Organiser manual | `organiser/manual/latex/` | `tools/build_papers.sh` | Organisers | New |
| Solution books | `organiser/solution-book/latex/` | `tools/build_papers.sh`, with pictures from `tools/solution_screens.py` | Organisers | New |
| Slides | `tools/briefing/` | `make_deck.py` | Shown to players. The notes are for the host | New |
| Film | `tools/briefing/story/` | `make_media.py` | Everybody | New, with subtitles and a version without sound |
| Stages and minutes, `game.json` | Written by hand | Read by the website and by `tools/check_repo.mjs` | Developers | New |
| The version on the website | `src/engine.js`, `src/content.js`, and `hub/games/cabinet-of-light-ii/` | `npm run games` in `hub/` | The browser gets the drawing part. The rules stay on the server | New, beside I. The id, the address and the saved games of I are as they were |

## What was taken over from I

- The page around the benches. The bar, the clock, the hint window, the drawers, the lock, the lever, the pause, the reset, the passages between places, and saving in the browser.
- The rules around the puzzles. The two prices, three hints and then a report, a warning about the last wrong mark, a drawer that waits for its bench, and going on after midnight.
- The house. The street, the gate, the door, the cabinet, the chair and the wall lamp, the brick, the panels and the plaster, the lamps that go out one by one, and the way the camera moves and the picture is finished.
- The fonts, the logo, the bridge to the website and the style of the papers.

## What is new

- Four benches with their rules, their drawings and their 3D. The third and the fourth mark are letters, so the dials can hold letters too.
- The workshop itself. A floor of boards, an old carpet, shelves, stools, crates, and tools on a board. None of it can be touched and none of it is a hint.
- A paper strip that keeps what the needle showed, two tests side by side, the best glass kept, undo and redo, and every corner of a glass as a number for whoever cannot use a mouse.
- The story of Élise Maes with her letter, her pages, the label, the morning and the telegram, and 42 hints.
- All papers, the slides and the film.
- A test that plays two minutes in both Cabinets and compares their clocks, `tests/timing.py`.

## What was left out of the demo

The demo is one HTML file. It was read for its four experiments and for nothing else, and no line of its page was copied.

| In the demo | In the game |
|---|---|
| Header, tabs and look | The page of I |
| A clock of its own, with 35 minutes in the header and 40 in the program | The clock of I, 40 minutes everywhere |
| 60 seconds for a hint, its hints and their order | 30 seconds as in I, and hints written anew. None of them says the answer. The last hint of the demo's helium bench did |
| One typed sign made a bench count as solved | The bench remembers what it has shown |
| The cabinet opened for the right code before any experiment | The lever waits for all four drawers |
| Wrong pulls, pause, reset and saved state | As in I |
| A staff key, buttons for the clock, and the answers in the players' page | A file of its own for organisers, the inspector |
| Hooks for snapshots and tests | None. The tests of II reach the game by the same names as the tests of I, `GAME` and `ENGINE` |
| Its last page with results | The ending of I with a new story |
| Parts that nothing used any more. Two slits, a polariser, the atlas of gases, the old plate, the lines of hydrogen and the oil drops | None |
| The sums. Directions and strengths at the nickel crystal, the lines of helium, what the bulb takes from each light, and the way of a ray through glass | Kept, and written again in `src/engine.js`. On 29 December 2026 the same numbers went through both programs. The six peaks, 1,428 positions of the needle, 13 lines, 630 places of the bulb and 304 glasses agree |

## The two trees

I has 205 files and II has 230. 127 stand in the same place in both. 51 of these are the same to the last byte, and 76 were written anew or changed. 78 are only in I and 103 only in II. Counted by a script on 1 January 2027. In the paths `cabinet-of-light-ii` is read as `cabinet-of-light`.

| Folder | I | II | Same place in both |
|---|---|---|---|
| `developer` | `README.md` | `README.md` | 1 of 1 |
| `developer/behind-the-scenes` | `CREDITS.md` | `CREDITS.md` | 1 of 1 |
| `developer/behind-the-scenes/design-guide` | `README.md` | `README.md`, `decision-log.md`, `parity-ledger.md`, `side-by-side.mp4` | 1 of 4 |
| `developer/behind-the-scenes/games/cabinet-of-light` | `HANDOFF.md`, `build.py`, `game.json` | `HANDOFF.md`, `build.py`, `game.json` | 3 of 3 |
| `developer/behind-the-scenes/games/cabinet-of-light/art3d` | `MESHOPTIMIZER-LICENSE.txt`, `THREE-LICENSE.txt`, `build-art.mjs`, `package-lock.json`, `package.json` | `MESHOPTIMIZER-LICENSE.txt`, `PLAN.md`, `THREE-LICENSE.txt`, `build-art.mjs`, `package-lock.json`, `package.json`, `plan.jpg` | 5 of 7 |
| `developer/behind-the-scenes/games/cabinet-of-light/art3d/models` | `README.md`, `fetch.py`, `pack.mjs` | `README.md`, `fetch.py`, `pack.mjs` | 3 of 3 |
| `developer/behind-the-scenes/games/cabinet-of-light/art3d/src` | 13 js files | 16 js files | 8 of 16 |
| `developer/behind-the-scenes/games/cabinet-of-light/art3d/tools` | `stills.py` | `plan.py`, `stills.py` | 1 of 2 |
| `developer/behind-the-scenes/games/cabinet-of-light/assets` | `logo.png` | `logo.png` | 1 of 1 |
| `developer/behind-the-scenes/games/cabinet-of-light/assets/models` | `cabinet.glb`, `chair.glb`, `chandelier.glb`, `clock.glb`, `gate.glb`, `wall_lamp.glb` | 16 glb files | 4 of 16 |
| `developer/behind-the-scenes/games/cabinet-of-light/assets/stills` | 44 jpg files, 1 json files | 24 jpg files, 1 json files | 6 of 45 |
| `developer/behind-the-scenes/games/cabinet-of-light/assets/textures` | 18 webp files | 20 webp files | 16 of 20 |
| `developer/behind-the-scenes/games/cabinet-of-light/fonts` | 3 txt files, 6 woff2 files | 3 txt files, 6 woff2 files | 9 of 9 |
| `developer/behind-the-scenes/games/cabinet-of-light/src` | 2 css files, 1 html files, 7 js files | 2 css files, 1 html files, 8 js files | 10 of 11 |
| `developer/behind-the-scenes/games/cabinet-of-light/tests` | `art3d.py`, `bridge.py`, `check.cjs`, `e2e.py`, `inspector.py` | `art3d.py`, `bridge.py`, `check.cjs`, `e2e.py`, `inspector.py`, `timing.py` | 5 of 6 |
| `developer/behind-the-scenes/shared/brand` | `logo-light.png`, `quest-logo-clear.png` | `logo-light.png`, `quest-logo-clear.png` | 2 of 2 |
| `developer/behind-the-scenes/shared/bridge` | `quest-bridge.js` | `quest-bridge.js` | 1 of 1 |
| `developer/behind-the-scenes/shared/latex` | `atlas.tex`, `quest.tex` | `figures.tex`, `quest.tex`, `words.tex` | 1 of 3 |
| `developer/behind-the-scenes/shared/latex/fonts` | 9 ttf files, 3 txt files | 9 ttf files, 3 txt files | 12 of 12 |
| `developer/behind-the-scenes/shared/latex/img` | 10 jpg files | 12 jpg files | 3 of 12 |
| `developer/behind-the-scenes/tools` | `build_papers.sh`, `check_repo.mjs`, `make_atlas.cjs`, `solution_screens.py` | `build_papers.sh`, `check_repo.mjs`, `make_figures.cjs`, `solution_screens.py` | 3 of 4 |
| `developer/behind-the-scenes/tools/briefing` | `make_deck.py`, `make_media.py` | `make_deck.py`, `make_media.py` | 2 of 2 |
| `developer/behind-the-scenes/tools/briefing/media` | `story-poster.jpg` | `story-poster.jpg`, `storyboard.jpg` | 1 of 2 |
| `developer/behind-the-scenes/tools/briefing/story` | 5 js files, 1 md files, 1 ogg files, 1 ttf files, 1 txt files | 8 js files, 2 md files, 1 ttf files, 1 txt files | 7 of 12 |
| `developer/behind-the-scenes/tools/briefing/story/hands` |  | `hands.json`, `make_hands.py`, `skin-caretaker.webp`, `skin-theo.webp` | 0 of 4 |
| `developer/behind-the-scenes/tools/briefing/story/sound` |  | `page.ogg`, `paper.ogg`, `prelude.ogg`, `rain.ogg`, `stairs.ogg`, `switch.ogg`, `train.ogg` | 0 of 7 |
| `developer/html` | `cabinet-of-light-inspector.html`, `cabinet-of-light.html` | `cabinet-of-light-ii-inspector.html`, `cabinet-of-light-ii.html` | 2 of 2 |
| `developer/original-demo` | `The Cabinet of Light_demo_Dec 17.html` |  | 0 of 1 |
| `organiser` | `README.md` | `README.md` | 1 of 1 |
| `organiser/briefing-slides` | `cabinet-of-light-briefing.pptx`, `story-film.mp4` | `cabinet-of-light-ii-briefing.pptx`, `story-film-silent.mp4`, `story-film-transcript.txt`, `story-film.en.vtt`, `story-film.mp4` | 2 of 5 |
| `organiser/manual` | `cabinet-of-light-organiser-manual.pdf` | `cabinet-of-light-ii-organiser-manual.pdf` | 1 of 1 |
| `organiser/manual/latex` | `cabinet-of-light-organiser-manual.tex` | `cabinet-of-light-ii-organiser-manual.tex` | 1 of 1 |
| `organiser/solution-book` | `cabinet-of-light-solution-book-screenshots.pdf`, `cabinet-of-light-solution-book.pdf` | `cabinet-of-light-ii-solution-book-screenshots.pdf`, `cabinet-of-light-ii-solution-book.pdf` | 2 of 2 |
| `organiser/solution-book/latex` | `cabinet-of-light-solution-book-screenshots.tex`, `cabinet-of-light-solution-book.tex` | `cabinet-of-light-ii-solution-book-screenshots.tex`, `cabinet-of-light-ii-solution-book.tex` | 2 of 2 |
| `organiser/solution-book/latex/screenshots` | 21 jpg files, 1 tex files | 22 jpg files, 1 tex files | 4 of 23 |
| `players` | `README.md` | `README.md` | 1 of 1 |
| `players/props` | `cabinet-of-light-props.pdf` | `cabinet-of-light-ii-props.pdf` | 1 of 1 |
| `players/props/latex` |  | `cabinet-of-light-ii-props.tex` | 0 of 1 |
| `players/stage-sheets` | `cabinet-of-light-stage-sheets.pdf` | `cabinet-of-light-ii-stage-sheets.pdf` | 1 of 1 |
| `players/stage-sheets/latex` | `cabinet-of-light-stage-sheets.tex` | `cabinet-of-light-ii-stage-sheets.tex` | 1 of 1 |
| `players/who-was-there` | `who-was-there.pdf` | `who-was-there.pdf` | 1 of 1 |
| `players/who-was-there/latex` | `who-was-there.tex` | `who-was-there.tex` | 1 of 1 |

## Every difference, and its reason

### Only in I

| What | Files | Why |
|---|---:|---|
| `filters.js`, `plate.js`, `slits.js`, `tubes.js` | 4 | The four benches of I. Each game has its own |
| `sheet.js` | 1 | The cloth over the fourth bench of I. No bench of II is covered |
| `chandelier.glb`, `clock.glb`, `parquet-relief.webp`, `parquet.webp` | 4 | The chandelier, the tall clock and the parquet belong to the hall. The workshop has desk lamps and boards |
| `developer/behind-the-scenes/games/cabinet-of-light/assets/stills` | 39 | Still pictures of the benches of I, for computers without 3D. II has its own set |
| `atlas.tex`, `make_atlas.cjs` | 2 | The atlas of gases belongs to the tubes of I. No bench of II needs it |
| `developer/behind-the-scenes/shared/latex/img` | 7 | Pictures of I for its papers. II has pictures of its own |
| `raindrop.ogg`, `train.js` | 2 | Shots and sounds of the film of I |
| `The Cabinet of Light_demo_Dec 17.html` | 1 | The first demo of I. The demo of II is not in the repository, because its brief says never to publish it |
| `organiser/solution-book/latex/screenshots` | 18 | Pictures of the solutions of I |

### Only in II

| What | Files | Why |
|---|---:|---|
| `decision-log.md`, `parity-ledger.md` | 2 | The brief of II asks for them |
| `side-by-side.mp4` | 1 | The same seventeen steps in both Cabinets at the same moment, without a sound. The brief of II asks for such a recording |
| `PLAN.md`, `plan.jpg`, `plan.py` | 3 | The workshop from above with every camera, and a table of every shot. The brief of II asks for both |
| `dress.js` | 1 | The carpet, shelves, tools and crates that make the workshop lived in. None of them is a hint |
| `helium.js`, `nickel.js`, `quartz.js`, `ring.js` | 4 | The four benches of II |
| `morning.js` | 1 | The morning after, with the white cloth, the chairs and the lantern |
| `sheets.js` | 1 | Painted faces that only these benches show, such as the scale of the meter |
| `things.js` | 1 | The small things that lie about in a workshop. The hall of I has none |
| `developer/behind-the-scenes/games/cabinet-of-light/assets/models` | 16 | Furniture, tools and surfaces that the hall does not have. Their makers are named in CREDITS.md |
| `developer/behind-the-scenes/games/cabinet-of-light/assets/stills` | 19 | Still pictures of the benches of II |
| `frame.js` | 1 | The frame in which a crew draws its glass. I has nothing like it |
| `timing.py` | 1 | The brief asks that both Cabinets count alike. This test plays both and compares their clocks |
| `figures.tex`, `words.tex`, `make_figures.cjs` | 3 | Drawings and words for the papers, made from the rules of the game, so that a page can never contradict a bench |
| `developer/behind-the-scenes/shared/latex/img` | 9 | Pictures of II for its papers |
| `developer/behind-the-scenes/tools/briefing/media` | 17 | Shots and sounds of the film of II |
| `story-film-silent.mp4`, `story-film-transcript.txt`, `story-film.en.vtt` | 3 | The brief asks for subtitles, a transcript and a version without sound. The film of I has none |
| `organiser/solution-book/latex/screenshots` | 19 | Pictures of the solutions of II |
| `cabinet-of-light-props.tex` | 1 | The source of the props. In I they are cut out of the stage sheets by the build |

### Same place, other content

| File | Lines that also stand in I |
|---|---:|
| `developer/README.md` | 43 in 100 |
| `developer/behind-the-scenes/CREDITS.md` | 15 in 100 |
| `developer/behind-the-scenes/design-guide/README.md` | 37 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/HANDOFF.md` | 35 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/art3d/build-art.mjs` | 86 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/art3d/models/README.md` | 44 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/art3d/models/fetch.py` | 91 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/art3d/models/pack.mjs` | 85 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/art3d/package-lock.json` | 100 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/art3d/package.json` | 90 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/art3d/src/bench.js` | 86 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/art3d/src/cabinet.js` | 45 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/art3d/src/core.js` | 100 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/art3d/src/hall.js` | 28 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/art3d/src/index.js` | 78 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/art3d/src/kit.js` | 72 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/art3d/src/models.js` | 98 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/art3d/src/outside.js` | 59 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/art3d/tools/stills.py` | 39 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/assets/stills/pins.json` | 0 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/build.py` | 88 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/game.json` | 59 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/src/art3d.js` | 95 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/src/bridge.js` | 86 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/src/charts.js` | 10 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/src/content.js` | 37 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/src/director.css` | 89 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/src/director.js` | 63 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/src/engine.js` | 18 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/src/game.js` | 67 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/src/style.css` | 81 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/tests/art3d.py` | 53 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/tests/bridge.py` | 63 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/tests/check.cjs` | 24 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/tests/e2e.py` | 31 in 100 |
| `developer/behind-the-scenes/games/cabinet-of-light-ii/tests/inspector.py` | 56 in 100 |
| `developer/behind-the-scenes/tools/briefing/make_deck.py` | 76 in 100 |
| `developer/behind-the-scenes/tools/briefing/make_media.py` | 19 in 100 |
| `developer/behind-the-scenes/tools/briefing/story/SOURCES.md` | 18 in 100 |
| `developer/behind-the-scenes/tools/briefing/story/lettering.js` | 93 in 100 |
| `developer/behind-the-scenes/tools/briefing/story/look.js` | 100 in 100 |
| `developer/behind-the-scenes/tools/briefing/story/rooms.js` | 21 in 100 |
| `developer/behind-the-scenes/tools/briefing/story/story.js` | 53 in 100 |
| `developer/behind-the-scenes/tools/build_papers.sh` | 67 in 100 |
| `developer/behind-the-scenes/tools/check_repo.mjs` | 40 in 100 |
| `developer/behind-the-scenes/tools/solution_screens.py` | 69 in 100 |
| `developer/html/cabinet-of-light-ii-inspector.html` | 65 in 100 |
| `developer/html/cabinet-of-light-ii.html` | 65 in 100 |
| `organiser/README.md` | 35 in 100 |
| `organiser/manual/latex/cabinet-of-light-ii-organiser-manual.tex` | 31 in 100 |
| `organiser/solution-book/latex/cabinet-of-light-ii-solution-book-screenshots.tex` | 57 in 100 |
| `organiser/solution-book/latex/cabinet-of-light-ii-solution-book.tex` | 20 in 100 |
| `organiser/solution-book/latex/screenshots/layout.tex` | 60 in 100 |
| `players/README.md` | 33 in 100 |
| `players/stage-sheets/latex/cabinet-of-light-ii-stage-sheets.tex` | 18 in 100 |
| `players/who-was-there/latex/who-was-there.tex` | 35 in 100 |

A high figure means that the file was taken over and a name or a price changed. A low one means that it was written for II.

