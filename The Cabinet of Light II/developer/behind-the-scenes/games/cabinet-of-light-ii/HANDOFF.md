# The Cabinet of Light II | Project handoff

**QuEST@EEE, QSparks escape room games, edition 1.0, 28 December 2026**

**For the next collaborator. Contains every answer. Keep this file out of the player packet.**

## Start here

This is one of the four games in the event. It plays in the past, on the same night and in the same house as The Cabinet of Light I: Brussels, Sunday 23 October 1927, twenty past eleven at night. Theo Maes has gone for the night train, because his daughter Élise is having her first child. On the caretaker's desk he left the printer's label for a lens that will be shown in the morning, and it says that T. Maes made it. He did not. Élise did, and she signed the glass. It is locked in her cabinet upstairs. Six to ten players open that cabinet before the house is locked at midnight, so that the right name can stand on the label.

Each of the four benches in her workshop hides a mark, a number or a letter. The mark opens the drawer under the bench, and in the drawer lies a page in her hand. The four marks open the cabinet. At the last bench the crew has to design a lens of its own.

1. Open [cabinet-of-light-ii.html](../../../html/cabinet-of-light-ii.html) and play it cold, before you read further.
2. Open [cabinet-of-light-ii-inspector.html](../../../html/cabinet-of-light-ii-inspector.html). The desk on the right opens any bench, shows the answers, sets the clock and plays every passage again.
3. Read the [organiser manual](../../../../organiser/manual/cabinet-of-light-ii-organiser-manual.pdf) and the [solution book](../../../../organiser/solution-book/cabinet-of-light-ii-solution-book.pdf).
4. Read [how the game looks and speaks](../../design-guide/README.md), then the [decision log](../../design-guide/decision-log.md), which sets every rule beside those of the other three games. A [short film](../../design-guide/side-by-side.mp4) shows the same seventeen steps in both Cabinets at the same moment. Whoever changes a movement should compare it with that.

Paths below start in `games/cabinet-of-light-ii/`.

## The game, with its answers

| Stage | What the crew does | Answer | Planned |
|---|---|---|---|
| I The nickel crystal | Turns on the gun, keeps the cup at one distance and swings it round the crystal. Works out from her slate that the second scratched line stands at 54 degrees, and counts the bumps up to it | **5**. The sixth comes at 68 degrees, behind the line | 6 min |
| II The helium tube | Makes the lines thin, reads the red one at 656 and the green one beside it at 541, and tries her formula level by level | **6**. The ratio of the two is 0.825. From level 5 it would be 0.648, from level 7 it would be 0.898 | 8 min |
| III The quartz bulb | Finds that no colour lifts the blind, slides the bulb past the violet and pulls the contacts of the lamp apart until they spark | **A**. It hangs upside down on the card, and a hasty crew says V. The light from the yard lifts the blind only a little | 5 min |
| IV The ring lens | Draws a slice through a glass that turns the beam into a ring, 26 to 36 mm from the middle, 9 mm wide at most, with 60 of 100 parts of the light through the slot | The window on the box shows **S** | 11 min |
| The cabinet | Sets the marks from bench I to bench IV and pulls the lever | **5 6 A S** | 4 min |
| The morning | Puts the new strip into the label. The clock has stopped | Élise Maes | |

The benches can be done in any order, and four small groups can prepare them on paper at the same time.

A glass that passes has these corners in millimetres, first how far from the lantern and then how far above the middle: 22.0 and 0, 25.0 and 0, 29.2 and 13.4, 32.0 and 24.4, 32.4 and 31.4, 30.0 and 35.6, 22.0 and 35.6. It reads 29.6 mm, 7.4 mm and 85 in 100. The desk of the inspector has two that pass and one that does not.

## Decisions to keep

- **A drawer cannot be guessed open.** It is held fast, free of charge, until its bench has shown the crew what they need (`notice` in `src/engine.js`). After that a wrong mark costs 15 seconds, and so does a wrong pull of the lever. The lever says how many dials have caught and never which.
- **Trying things is free.** Swinging, drawing, lighting the lantern and undoing cost nothing. Only a mark that the crew commits to can cost time, and its price stands beside the button.
- **One press is paid for once.** A held Enter and a double click are one try at the drawers, at the lever and in the hint window. The same mark tried again after half a second is a new try, and another mark is paid for at once. `twice()` and the line with `e.repeat` in `src/game.js` see to that. The Cabinet of Light I has the same lines, so change them together.
- **A reload gives back no time.** The game is saved every five seconds and whenever the page is left. The time while the page is closed is not counted.
- **Prices are those of the first Cabinet**, 30 seconds for a hint and 15 for a wrong mark. `tests/timing.py` plays both games side by side to prove it.
- **Forty minutes.** One line in `src/engine.js` sets it, `CLOCK`, and `clockMinutes` in `game.json` has to say the same. The plan is 34 minutes.
- **Midnight is not the end.** The clock counts on behind the word *Overtime*, and the ending says how late it was.
- **The angle is never told as a number.** The handle of the cup names the scratched lines it stands between. Which line is at 54 degrees is the puzzle.
- **A swing only counts at one distance.** The needle climbs when the cup comes closer, so bumps made with the distance handle are no evidence. The strip still draws what the needle showed, right or wrong.
- **Readings are rounded away from their limit.** A ring of 9.04 mm must not say 9 and *not yet* at the same time (`shown` in `src/engine.js`).
- **A changed glass puts the window out.** The letter glows only for the glass that was tested last. The readings of the last two tests and the best glass so far stay.
- **The build line on the title page says 1 January 2027,** so the newest page can be told from older ones. The edition is still 1.0.
- **Numbers on ivory, letters on black.** Nobody shall take an O for a zero. A dial says in words what it does not take.
- **No mark stands in the open before it is earned.** The two letters are painted from one statement near the top of `src/charts.js`, `LETTERS`, and the marks stand in `MARKS` in `src/engine.js`. Whoever reads the source of the page finds them, as in the other games. On the website the server keeps them.
- **The bumps on bench I are made up for the game.** The last page says so. The real experiment found one, at 50 degrees.
- **The game is silent, there are no real faces, and all models are CC0.** As in the other games.
- **The demo stays out of this repository.** It shows every mark, and its brief says never to publish it.

## What changed from the club's demo

The four experiments and their sums come from the demo, a single page of December 2026. Nothing else does. The numbers were compared with the demo's own functions in a browser, and they agree: directions and strengths at the crystal, the lines and their sharpness, 8,336 settings of the bulb, and more than 3,500 glasses. The full list is in the [parity ledger](../../design-guide/parity-ledger.md).

| In the demo | Now | Why |
|---|---|---|
| A page of its own | The page of The Cabinet of Light I, with its bar, drawers, lock and passages | A crew that has played one Cabinet knows how the other works |
| 35 or 40 minutes, depending on where you look | 40, with overtime | One clock |
| A hint costs 60 seconds | 30 seconds, three hints for each of 14 steps, then a report | The same price as in the first Cabinet |
| The right code opens the cabinet at once | The lever waits for four drawers, and each drawer waits for its bench | The benches are the game |
| The last hint of the helium bench says the number | No hint says a mark | A hint may go near the answer, never all the way |
| The contacts stand behind glass | Behind quartz | Glass would stop the very light that this bench is about |
| Daylight from the yard | Men mending the tram line with an electric arc | It is night |
| A staff key inside the players' page | The inspector, a file of its own | Players look into everything |

If real props are ever built for this game, build them with the marks in `MARKS`. The letter on the card and the one in the window are painted from `LETTERS`, and the notes, papers and solution book have to follow.

## Where things are

| File | What it does |
|---|---|
| `src/content.js` | Every word a player reads, and the hints. **Change words here and nowhere else** |
| `src/engine.js` | Every rule and number. It has no page in it, so Node can test it alone |
| `src/game.js` | The page: state, clock, scenes, the tags in the picture, handles, hints, pause and reset |
| `src/frame.js` | The drawing frame of bench IV: corners, undo and redo, the keys, and the light that runs through the glass |
| `src/charts.js`, `src/style.css` | Everything painted: the slate, the strip, the meter, the board, the card, the window, the sheet and the cloth. And how the page looks |
| `src/director.js`, `src/director.css` | The desk. Only the inspector has it |
| `src/bridge.js` | Tells an event hub the stage, the clock and the hint count. It says nothing when the game is opened on its own |
| `src/art3d.js` | Built from `art3d/src/`. Do not edit it |
| `art3d/src/` | The street, the workshop, the four benches, the cabinet and the morning, in three.js |
| `art3d/models/` | Where every downloaded model came from, and the scripts that fetch and pack them |
| `art3d/tools/stills.py` | Takes the still pictures for browsers without 3D, and notes where their tags hang |
| `assets/` | The packed models and surfaces, the stills and the logo |
| `game.json` | Stage names, planned minutes and players |

After a change:

```sh
cd developer/behind-the-scenes/games/cabinet-of-light-ii
(cd art3d && npm install && node build-art.mjs)    # only after a change in art3d/src
python3 build.py                                    # writes both pages into developer/html/
```

If the picture itself has changed, run `python3 art3d/tools/stills.py` and `build.py` once more, then the screenshots, the papers, the film and the slides, as `developer/README.md` says.

## How the page works

- **One picture that never leaves the page.** A new scene writes new words around an empty slot. The frame slides to that slot and the camera glides to the next thing, both on the same clock. This part, the tags and the passages are those of the first Cabinet, and its `HANDOFF.md` explains them.
- **The page says what is true, and the picture shows it.** `project()` in `src/game.js` hands the state to `CABINET3D.state()`. Nothing is decided in the 3D code.
- **What a crew reads as evidence is painted once.** `src/charts.js` paints the slate, the strip, the board, the card and the window from the numbers in `src/engine.js`. The same eight pictures lie on the 3D benches, stand in the page and go on paper, so they cannot contradict each other. Whoever sets the state from outside calls `GAME.paintAll()` and `GAME.render(true)`.
- **The light takes 1.3 seconds, and the state knows at once.** `light()` writes the test into the state and then lets the light run. Whoever walks away in the middle loses nothing. While it runs, the glass cannot be changed.
- **The sheet in the frame has its own unit, a fifth of a millimetre.** `FRAME` in `src/engine.js` has its size and the place of the slot. The crew draws the half above the middle line, and everything below it is a mirror. A glass has room for eight pieces with forty corners each.
- **Every corner is also a number.** The tab *Corners* lists them in millimetres, so the glass can be made without a mouse. In the frame itself Space picks the next corner and the arrows move it. While somebody types, the list is not drawn again, because the Tab key has already marked the number in the next field and the new digits have to take its place (`glassIs` in `src/game.js`). Until 1 January 2027 it was drawn again, and a crew that typed fast got mixed numbers. The row of buttons under the frame waits for the same moment, so *Undo* and the lantern also work straight after a number has been typed.
- **The big meter comes with the gun.** The meter on bench I is too small for the back row. While the gun is on, a large one hangs in the corner of the picture and shows the same needle.
- **Her notes shrink a little before they are cut.** `fit()` measures the paper and makes the writing smaller, down to four fifths. Only the list of corners may be longer than its paper, and then it shows a scroll bar at all times.
- **A press never gets lost while the lamps are being lit.** The page can be read before the picture is ready. A button pressed in that time grows pale, and it does its work as soon as the lamps burn (`early` in `src/game.js`).
- **Without WebGL 2 the picture is a still, and it still tells the truth.** `shot()` picks one of 22 by what the crew has done. The wheels on the stills are blank, and `pinStill()` writes on them what the crew has set. The stills also take over when a graphics card gives up. `?no3d` shows them, and `?still3d` holds the live picture still.

## Tests

Run them from the game's folder. All but the first need Playwright, and `CHROME` can name an installed browser.

| Command | What it checks | 1 January 2027 |
|---|---|---|
| `node tests/check.cjs` | Rules, answers, all 24 orders of the benches, hints, prices and words, and that neither page shows what it should not | 1,821 checks |
| `python3 tests/e2e.py` | A whole game without live 3D: one crew, the drawing frame, the hints, the clock, what one press costs, that two tabs of one game leave each other alone, once more with the keyboard alone, five sizes of window, and that every still shows what the crew has done | 179 checks |
| `python3 tests/timing.py` | Two minutes of play, two hints and one wrong pull in both Cabinets. 36:45 is left here and 11:45 in the first | 14 checks |
| `python3 tests/inspector.py` | Every button of the desk, and every passage again. It also prints the props of the desk | 59 checks |
| `python3 tests/bridge.py` | What the game tells a page that embeds it, and that it never tells what a crew has found or typed | 7 checks |
| `python3 tests/art3d.py` | The live picture: every place, everything a hand can take, the name tags after every click and after a reload, every passage, sizes, a graphics card that gives up, the stills without 3D, a busy computer, and how smooth it runs | 172 checks. Of 2,868 pictures drawn while something moved, none came late |

The long ones have parts that can run side by side, named at the top of each file. Let `busy` and `smooth` run alone, because they measure time.

`node developer/behind-the-scenes/tools/check_repo.mjs`, from the game's top folder, checks that settings, files, links and quotes agree and that `players/` gives nothing away.

## Not done

- **No crew has played it.** Every minute in the plan is a guess, and bench IV is the greatest one. The manual says what to watch for and which line to change first.
- Nothing has been printed on paper, and the slides have not been opened in PowerPoint.
- The tests ran in Chrome on a Mac. On 29 December 2026 the game was also played once in Safari's engine on the same Mac, from its file, with a mouse and after a reload. That showed one fault, a letter that was gone after a reload, and it is repaired. On 1 January 2027 the slate, the strip, the board, the card, the window and a glass typed with Tab were looked at there again, each after a reload, and all were right. Safari itself, Firefox, Edge and Windows have not been tried, and touch only as Chrome imitates it.
- One mark of this game is also a number in the first Cabinet. The whole codes differ. If the puzzles are ever opened again, change it here.
