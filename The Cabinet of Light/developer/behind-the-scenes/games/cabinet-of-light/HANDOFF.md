# The Cabinet of Light | Project handoff

**QuEST@EEE, Qsparks escape room games, edition 1.0, 24 December 2026**

**For the next collaborator. Contains every answer. Keep this file out of the player packet.**

## Start here

This is the first of the three games in the event, and the past of the three: Brussels, Sunday 23 October 1927, a quarter of an hour before midnight. Twenty-nine physicists arrive in the morning to argue about light and electrons. The instrument maker Theo Maes has set up four benches for them, locked his notes in a glass cabinet, and left on the night train, because his daughter is having her first child. Six to ten players open the cabinet in his place.

Each bench hides a number. The number opens the drawer under the bench, and in the drawer lies a page of Theo's notebook. The fourth bench is under a sheet, because it stopped working on Friday. Then the story turns: nothing is broken. On Friday Theo hung a lamp over the slits so that everybody could see which way each electron goes, and an electron that has been seen draws no bands.

1. Open [cabinet-of-light.html](../../../html/cabinet-of-light.html) and play it cold, before you read further.
2. Open [cabinet-of-light-inspector.html](../../../html/cabinet-of-light-inspector.html). The desk on the right opens any bench, shows the answers, sets the clock and plays every passage again.
3. Read the [organiser manual](../../../../organiser/manual/cabinet-of-light-organiser-manual.pdf) and the [solution book](../../../../organiser/solution-book/cabinet-of-light-solution-book.pdf).
4. Read [how the game looks and speaks](../../design-guide/README.md).

Paths below start in `games/cabinet-of-light/`.

## The game, with its answers

| Stage | What the crew does | Answer | Planned |
|---|---|---|---|
| I The three tubes | Lights the tube without a label, closes the opening until the lines stand apart, finds them in the atlas | Helium, **2** | 3 min |
| II The dark window | Puts the loose filter between the two fixed ones and turns it to 45 degrees | **8**. In poor light it looks like a 3 | 2 min |
| III The lamp and the plate | Tries six colours with the lamp turned up and finds the last one that moves the needle | Green, and its frame says **4**. In weak light a hasty crew stops at blue, 7 | 3 min |
| IV The two slits | Reads what Theo did on Friday, puts his lamp out, wipes the screen and counts the bands between the wires | **5** | 4 min |
| The cabinet | Puts the four pages in the order in which his daughter grew up | Benches III, I, II, IV: **4 2 8 5** | 1 min |
| The telegram | Tells Theo what was wrong with his bands. The clock has stopped | NOTHING STOP YOU WERE LOOKING | |

Benches I to III can be done in any order. Bench IV stays under its sheet until three drawers are open.

## Decisions to keep

- **A drawer cannot be guessed open.** It is held fast, free of charge, until its bench has shown the crew what they need (`notice` in `src/engine.js`). After that a wrong number costs 15 seconds, and so does a wrong order at the cabinet. The lock says how many dials have caught and never which.
- **Trying things is free.** Only a number that the crew commits to can cost time, and its price stands beside the button.
- **A quarter of an hour.** The three games together should take about 90 minutes, so this one has a 15-minute clock and is planned for 13. The tall clock in the hall shows the same time. One line in `src/engine.js` sets it, `CLOCK`, and `clockMinutes` in `game.json` has to say the same.
- **Midnight is not the end.** The caretaker sits down, the clock counts on behind the word *Overtime*, and the ending is the same but for one sentence.
- **The hall gets darker, the benches do not.** At ten, five and two minutes the caretaker puts out a lamp.
- **The turn stays a secret.** No hint, no paper before the end and no slide says that the lamp takes the bands away, or that nothing is broken.
- **The film belongs to the slides, and the game is silent.** Only the film has music.
- **The bar, the clock, the pause, the reset and the hint window are the same in all our games.** They are described in The Lost City's folder, in `games/_template/README.md`.
- **No real faces.** The famous photograph is told with nine empty chairs and a camera.
- **Only CC0 models.** The page carries them inside it, so everybody who gets the page gets them too.

## What changed from the club's demo

The demo of 17 December is in `developer/original-demo/`, unchanged. The hall, the four experiments, the four dials, the lever and the lamp over the slits come from there.

| In the demo | Now | Why |
|---|---|---|
| 35 minutes, and the game ends at zero | 15 minutes, with overtime | The three games together should take about 90 minutes, and nobody should miss the ending |
| 3 2 7 5 | 4 2 8 5 | 3725 opens a door in The Lost City. The same four figures would look like a clue. The window now shows 8 and the right filter says 4. The tubes and the slits kept their 2 and 5 |
| The slits come first | The slits come last, under a sheet | The best surprise belongs at the end |
| The order follows the years of the discoveries, which stand on a card at each bench | The order follows the life of Theo's daughter, in four pages from the drawers | The last puzzle needs reading and listening instead of dates, and it ties the benches together |
| The answer to a bench is typed in | It opens a drawer | There is something in it |
| The third hint often gives the method away | Three hints for each of 14 steps, then a report | A hint may go near the answer, never all the way |

If real props are ever built for this game, build them with the new numbers. All of them stand in `DIGITS` in `src/engine.js`. The number in the window is drawn from it by itself. The green frame has its number in `FILTERS`, and the notes, papers and solution book have to follow.

## Where things are

| File | What it does |
|---|---|
| `src/content.js` | Every word a player reads, and the hints. **Change words here and nowhere else** |
| `src/engine.js` | Every rule and number. It has no page in it, so Node can test it alone |
| `src/game.js` | The page: state, clock, scenes, the tags in the picture, handles, hints, pause and reset |
| `src/charts.js`, `src/style.css` | The atlas, the eyepiece, the window, the needle and the green screen, and how the page looks |
| `src/director.js`, `src/director.css` | The desk. Only the inspector has it |
| `src/bridge.js` | Tells an event hub the stage, the clock and the hint count. It says nothing when the game is opened on its own |
| `src/art3d.js` | Built from `art3d/src/`. Do not edit it |
| `art3d/src/` | The street, the hall, the benches, the sheet and the cabinet, in three.js |
| `art3d/models/` | Where every downloaded model came from, and the scripts that fetch and pack them |
| `art3d/tools/stills.py` | Takes the still pictures for browsers without 3D, and notes where their tags hang |
| `assets/` | The packed models and surfaces, the stills and the logo |
| `game.json` | Stage names, planned minutes and players |

After a change:

```sh
cd developer/behind-the-scenes/games/cabinet-of-light
(cd art3d && npm install && node build-art.mjs)    # only after a change in art3d/src
python3 build.py                                    # writes both pages into developer/html/
```

If the picture itself has changed, run `python3 art3d/tools/stills.py` and `build.py` once more, then the screenshots, the papers, the film and the slides, as `developer/README.md` says.

## How the picture works

- **One picture that never leaves the page.** A new scene writes new words around an empty slot. The frame slides to that slot and the camera glides to the next thing, both on the same clock.
- **The page says what is true, and the picture shows it.** `project()` in `src/game.js` hands the state to `CABINET3D.state()`. Nothing is decided in the 3D code.
- **The camera starts from where it stands.** Every move blends from the last view. Skip, Esc and reduced motion land where the move would have ended, because the progress is saved before it begins.
- **Everything on a bench can be taken by hand.** A part has a kind: press, turn, spin or move. The point that a hand takes hold of stays under the pointer. What is in plain sight comes before the larger unseen shapes that help a finger. A big thing answers anywhere and not only on its switch, with the boxes that `whole` gives it in `art3d/src/bench.js`, and a part hidden behind such a box does not answer.
- **A tag hangs on a point that does not move by itself.** When a thing travels, `spots()` in `art3d/src/index.js` also says where it will come to rest. `arrange()` in `src/game.js` measures the strings for that place, so no tag hops on the way, and none ends up on another or in front of the number on the drawer.
- **Lamps go out by their strength and never by `visible`,** or the graphics card would prepare all its programs again in the middle of a move.
- **Edges are smoothed once.** `finish()` in `art3d/src/core.js` draws the scene into the buffer that smooths its edges, takes the glow from it in small pictures, and puts everything together in one last step. In the first build every step went through that buffer. A picture took up to 21 milliseconds on a laptop saving power, only 16.7 are allowed, and the club saw the movement stutter. The same picture now costs about 40 percent less.
- **The glow is round and stays inside the frame.** The blur fades out to nothing, because one that stops early leaves square halos round the lamps. Nothing outside the frame may glow into it. A golden smudge at the edge of the benches came from there.
- **Sixty pictures a second for whatever moves, thirty for a room at rest.** That holds for the camera, a drawer, the sheet and anything in a hand. If a computer cannot keep up, the rest of that one move gets thirty and the next move starts at sixty again with fewer pixels, three times at most (`quick` and `again` in `art3d/src/index.js`). One bad moment does not slow the whole evening.
- **Shadows are drawn again only when a thing moves that casts one.** A camera moves no shadow.
- **Slow computers get fewer pixels, never a broken picture.** `fine()` in `art3d/src/index.js` watches how long the pictures take. When it lowers the sharpness it changes the size before it draws, because a canvas is empty from the moment its size changes, and every buffer of the film finish gets the size of the canvas to the pixel. The first build got this wrong, and the picture was cut off on a busy computer. The part `busy` of `tests/art3d.py` watches for it.
- **Without WebGL 2 the picture is a still, and it still tells the truth.** `shot()` in `src/game.js` picks it by what the crew has done, so no gas ever glows that is not in the holder. `art3d/tools/stills.py` takes all 44 and notes where the tags hang in each. The electrons are not a still. `marks()` lays their live screen on the glass of the fourth bench. The stills also take over when a graphics card gives up, in the middle of a game or while the page is loading. `?no3d` shows them, and `?still3d` holds the live picture still.

## Tests

Run them from the game's folder. All but the first need Playwright, and `CHROME` can name an installed browser.

| Command | What it checks | 24 December 2026 |
|---|---|---|
| `node tests/check.cjs` | Rules, answers, hints and words | 1,576 checks |
| `python3 tests/e2e.py` | A whole game without live 3D: one crew, the hints, the clock, once more with the keyboard alone, and that every still shows what the crew has done | 81 checks |
| `python3 tests/art3d.py` | The live picture: every place, everything a hand can take, the name tags after every click and after a reload, every passage, sizes, a busy computer, a graphics card that gives up, and how smooth it runs | 142 checks. Of 2,905 pictures drawn while something moved, 2 came late |
| `python3 tests/inspector.py` | Every button of the desk, and every passage again. It also prints `players/props/` | 61 checks |
| `python3 tests/bridge.py` | What the game tells a page that embeds it | 5 checks |

The long ones have parts that can run side by side, named at the top of each file. Let `busy` and `smooth` run alone, because they measure time.

`node developer/behind-the-scenes/tools/check_repo.mjs`, from the game's top folder, checks that settings, files, links and quotes agree and that `players/` gives nothing away.

## Not done

- **No crew has played it.** Every minute in the plan is a guess. The manual says what to watch for and which line to change first.
- The slides have not been opened in PowerPoint, and nothing has been printed on paper.
- The tests ran in Chrome on a Mac. Safari, Firefox, Edge and touch screens have not been tried.
- The film's music was chosen by its bars and its loudness. Somebody should listen to it once before the day.
