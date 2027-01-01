# Decoherence: what has been tested

Edition 1.2 of 24 December 2026, tested again on 1 January 2027. Contains answers, so keep it away from players.

**No crew has played this game.** Everything below was tested by script or looked at on one computer. The minutes, the difficulty and what people learn are targets from the plan, not results.

## The computer

A Mac with an Apple M3 Pro and 18 GB of memory, macOS 27.2.1, Google Chrome 159. Firefox and WebKit, which is Safari's engine, ran as Playwright's test copies.

## Results

| Suite | What it plays | Result |
|---|---|---|
| `tests/check.cjs` | Rules, numbers, hints, words and the names of the controls, without a browser | 2243 of 2243 |
| `tests/e2e.py` in Chrome | The whole game, wrong answers, the clock, pause and reset, accidents, one hint for one press, a job dropped on every memory size, and the keyboard alone | 112 of 112 |
| `tests/e2e.py` in Firefox and in WebKit | The same, without the 3D room, on 24 December 2026 | 104 of 104 in each |
| `tests/art3d.py` | The 3D room, the movement between places, and what happens when graphics fail | 29 of 29 |
| `tests/inspector.py` | The director's desk and the messages to an event hub | 28 of 28 |
| `tools/check_repo.mjs` | Settings, files and links agree, the film has sound and is only in the slides, the game makes none, every downloaded model and recording has its source, the books quote the game word for word, the guide names only controls that are on the screen, and `players/` has no answers | 309 of 309 |

The suites in Chrome ran on the page of 1 January 2027. Firefox and WebKit ran before the two small repairs of that day, which are in the last row of the table at the end. The rules, the words of the puzzles and the controls are those of edition 1.1, and only the picture is new. Every browser test also listens for a try to make a sound, and there was none.

## The plan's own checks

| Asked for | Found |
|---|---|
| The right memory with 31 as the limit fails, and 30 passes only with 16 TiB and the right preparation | Yes |
| All 32 settings of the bridge: two satisfy the five ports, and one passes with the house signal | Yes. The other one fails on the house signal alone |
| First reading: AB bright, EA dark | Yes |
| A wrong repair, the right repair without a new preparation, and a proper retest | Only the last one passes |
| Graph and text agree to two decimals | Yes. Both are drawn from the same numbers |
| Every gap counted again. Limits at 10, 11, 24 and 25 | 6, 6, 5, 7, 5, and the limits hold |
| A total of 29 from two errors that cancel | Refused, without saying where |
| The recommendation never shows before the report is signed | Yes |
| Signing in the last second, time running out during a movement, a hidden tab, a reload after a repair, quick double clicks, a reset during a call from the ferry, finishing in practice, a call cut short | Each one tested, and each behaves |
| No sound, no 3D, no network | Yes. The game makes no sound at all, and asks the network for nothing |
| The guide's steps for the first try, the pause, the reset and a checkpoint on another laptop | Followed as they are written, in the offline copy with the network off. The other laptop was a second browser |
| The bar, the pause window and the hint window beside The Lost City's | The same order, places and sizes at 1440 by 900 |
| No printed papers | Every section can be read on the screen under *Evidence*. Read by eye, not played through |
| Captions, keyboard and reduced motion | Yes. The game can be won with the keyboard alone |
| Magnified page | Every step fits a window of 960 by 600, which is a full HD laptop at about double size. An upright window gets one column that scrolls, and nothing in it is cut |
| Contrast | Ordinary text is at least 4.5 to 1, on every step, in every window and on every paper that can be opened there |
| Grey print | Looked at on the screen in grey. **Not printed** |
| Projection at the real distance | **Not done** |
| The slides leave out the staff key | Slides 1 to 4 and the audience PDF have no answers. Slides 5 to 7 do, by design, and start with a title alone |
| The last picture returns to the opening question | Yes |

## Found by testing, and mended

- If time ran out while the bridge was being read, the last steps of the reading could wipe Nok's words. Safari's engine showed it both times it was watched.
- *Sign report* signed twice on a quick double click.
- The + button of a count switched itself off at seven, and the keyboard lost its place.
- Every page was one pixel too tall, which would have put a scroll bar on Windows.
- The first page was 43 pixels too tall with reduced motion.
- The picture flared up for a moment whenever one page gave way to the next, because its dark side belonged to the words and left with them.
- In a small window two readings ran into each other, and *Take control* lay below the edge.
- The new reset button had the same name inside the program as *Prepare the qubit again*, so preparing the qubit would have asked for a reset. Every control has a name of its own now, and a check looks for twins.
- In the evidence window the heading of every paper was white on white, so nobody could read it. The contrast test had never opened that window, and now it does.
- With the new light, the very first start stood still for almost nine seconds while the graphics card prepared the room. It now does that work in small slices behind the still picture.
- At the end the sun is supposed to reach the pencil line on the sill, and nobody could see that it did. Now its light grows along the line while the last words stand there.
- In the film Nok's hand jumped from the end of one line of writing to the start of the next. Now it travels.
- Round parts, from the foot of the lamp to the rings of the bridge, were built inside out, so their light came from the wrong side.
- A job that was dragged to a memory size could land on its neighbour. In a test 8 of 21 drops did. While the job hung over a column, the column jumped out of its row, because it shared a name inside the program with the words over the picture. It has a name of its own now, and a test drops jobs on every size.
- Seen from close by: a fingertip came through the phone, the pencil through the glove, daylight through Nok's head, and the corners of the mouth opened when she smiled.

## Known limits

- **No voices.** The film has music, and its words are captions. The game is silent, so that no noise is taken for a clue. The plan asked for two actors.
- **The film's sound was measured, not judged by ear.** It is as loud as the film of The Lost City, about 21 LUFS below full scale. Each small sound starts within a tenth of a second of the picture it belongs to, and a sound recogniser names the water and the pencil for what they are. Listen to it once in the room.
- **Not tried** on Windows, on a tablet, in the real Safari, or with the 3D room in Firefox or Safari.
- **Speed.** The 3D room draws about 30 pictures a second on the computer above. The very first time a laptop opens the page, a still picture stands there for about six seconds before the live room takes its place, and the page can be used all the while. Later starts take one or two. Open the game once before the crew comes. Nothing slower than this computer has been measured. `?no3d` is the way out.
- **The slides** pass a check of the file format and were looked at as PDF. They have **not been opened in PowerPoint or Keynote**, so play them once from start to end before the day, with the film.
- **The page is 8.4 MB** and may take a moment to open from a slow USB stick.

## Playtest record

Watch at least three crews of ten beginners. The plan hopes for a median of 16 to 18 minutes, at least eight people contributing, and most crews done within 20 minutes without a rescue.

| Crew | Date | Workstation | Phase bridge | Qubit monitor | Last run | Total | Hints | People who contributed | First wrong idea |
|---|---|---|---|---|---|---|---|---|---|
| 1 | | | | | | | | | |
| 2 | | | | | | | | | |
| 3 | | | | | | | | | |

## Revisions

| Edition | Date | What changed |
|---|---|---|
| 1.0 | 23 December 2026 | First complete build |
| 1.1 | 23 December 2026 | New room, harbour, ferry and faces, with downloaded CC0 models. People are seen only as hands and close faces. The film lives in the slides and has CC0 music and a few recorded sounds. The game is silent. One name for each thing, and the story and the papers rewritten to match. The bar, the clock, the pause, the reset and the hint window are now those of The Lost City |
| 1.2 | 24 December 2026 | The picture drawn again, so that the game looks like the present between The Cabinet of Light and The Lost City: a cold blue hour before sunrise, concrete and dark glass, instruments of today, the light worked out beforehand, a new harbour, ferry and pier. The pages, the film, the stills, the slides and the papers follow it. No rule and no answer has changed |
| 1.2, repaired | 1 January 2027 | A held Enter takes one hint and no longer one after the other. A job that is dragged lands on the memory size it is dropped on. Nothing else has changed |
