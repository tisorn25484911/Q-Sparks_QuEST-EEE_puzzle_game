# Every stage, and how it moved onto the server

For whoever changes a story or a rule. It gives away the shape of the stories and no answer.

The rules are the games' own. `npm run build` puts `engine.js` and `content.js` of each offline game, unchanged, behind the server, and `server/rules/<story>.ts` only says which move calls which rule. So a change to a game reaches the hub with the next build, and the two editions cannot drift apart unseen.

| | The Cabinet of Light I | The Cabinet of Light II | Decoherence | The Lost City |
|---|---|---|---|---|
| Id | `cabinet-of-light` | `cabinet-of-light-ii` | `decoherence` | `lost-city` |
| Edition | 1.0 | 1.0 | 1.2 | 3.1 |
| Clock | 15 minutes | 40 minutes | 20 minutes | 60 minutes |
| At zero | Goes on, and counts as late | The same | Stops. The result is written first, and then the crew may go on for practice from the same evidence | Goes on, and counts as late |
| A hint | 30 seconds | 30 seconds | Free | 120 seconds |
| Order inside | The first three benches in any order | All four benches in any order | One way | One way. In the laboratory four trays stand open at once |
| When a hint is suggested to the host | After the minutes in the last column of its table | The same | The same, and after 75 seconds without progress. It is never sent by itself | After the minutes in the last column of its table |

The two rooms in Brussels are two stories. Neither needs the other, and nothing goes from one to the other. The minutes of The Cabinet of Light II are a first guess for forty minutes of play, because no crew has tried it yet.

## How to read the tables

*Moves* are the commands that the server accepts, each with a schema of its own. *First* is what the server wants to have seen before it accepts them. *Costs* are seconds that the server takes off the clock. *Earned* is what leaves the server only then, and `games/<story>/gates.mjs` lists it line by line. *Hints* are the steps, with three hints each unless it says otherwise. Under *Pages* stands the paper that belongs to the stage.

What a crew sets without committing itself is a draft, such as a lamp that is moved or a word that is half typed. Drafts travel with the heartbeat, cost nothing and are never judged. The server keeps only values that the controls of the page can produce.

**One press counts once.** In both Cabinets and in The Lost City the same wrong try within half a second is a key that is held down or a double click. The page lets only the first one through, and `server/rules/again.ts` catches what gets past it. The second one gets the same words and costs nothing. In Decoherence a try costs nothing anyway.

## The Cabinet of Light I

Rules in `server/rules/cabinet-of-light.ts`. Wrong numbers cost 15 seconds, right ones nothing.

| Stage | Moves | First | Costs | Earned | Hints | Pages | Minutes |
|---|---|---|---|---|---|---|---|
| `tubes`, The three tubes | `look`, `try` | The letter has been read | A wrong number 15. A drawer that holds fast, because the bench has shown nothing yet, 0 | The lines of the third gas when somebody has looked at it. The page in the drawer when it opens | `tubes.light`, `tubes.sharpen`, `tubes.match` | 3, 4 | 3, 4, 5 |
| `filters`, The dark window | `look`, `try` | The same | The same | The strokes on the glass, a few when it is faint and all of them when it is bright. The page | `filters.place`, `filters.turn`, `filters.read` | 5, 6 | 2, 3, 4 |
| `plate`, The lamp and the plate | `look`, `try` | The same | The same | The needle for each filter that was tried. The page | `plate.current`, `plate.edge`, `plate.frame` | 7, 8 | 3, 4, 5 |
| `slits`, The two slits | `unveil`, `look`, `try` | Three drawers are open | The same | The pattern of a setting while the gun is on with it. The page | `slits.open`, `slits.lamp`, `slits.wipe`, `slits.count` | 9, 10 | 4, 5, 6 |
| `cabinet`, The cabinet | `pull` | Four drawers are open | A wrong pull 15, and the crew hears how many dials have caught | The ending | `cabinet.order` | 11, 12 | 1, 2, 3 |

The page may not claim more electrons on the screen of the fourth bench than the gun had time for. In the hall, where three benches stand open, the server does not guess which one a crew means. The host chooses.

## The Cabinet of Light II

Rules in `server/rules/cabinet-of-light-ii.ts`. Wrong marks cost 15 seconds, right ones nothing.

| Stage | Moves | First | Costs | Earned | Hints | Pages | Minutes |
|---|---|---|---|---|---|---|---|
| `dg`, The nickel crystal | `look`, `try` | The letter has been read | A wrong mark 15. A drawer that holds fast, because the bench has shown nothing yet, 0 | What the needle shows each way, once the gun has been on. The page in the drawer when it opens | `dg.gun`, `dg.swing`, `dg.count` | 3, 4 | 6, 8, 10 |
| `helium`, The helium tube | `look`, `try` | The same | The same | The lines, once somebody has looked at the lit tube. The page | `helium.light`, `helium.focus`, `helium.level` | 5, 6 | 8, 10, 12 |
| `photo`, The quartz bulb | `look`, `try` | The same | The same | How far the blind lifts, for the lights that are on and for no others. The card, only as far as it has come into view. The page | `photo.beyond`, `photo.more`, `photo.read` | 7, 8 | 5, 7, 9 |
| `lens`, The ring lens | `light`, `try` | The same | The same | The three readings of a glass, each time one is lit. The window on the box when the light is sharp enough. The page | `lens.draw`, `lens.ring`, `lens.sharp`, `lens.read` | 9, 10 | 11, 13, 15 |
| `cabinet`, The cabinet | `pull` | Four drawers are open | A wrong pull 15, and the crew hears how many dials have caught | The ending | `cabinet.order` | 11, 12 | 4, 5, 6 |

The page sends the way of the cup and the corners of the glass. The server goes the same way once more and traces every ray itself, with the engine of the offline game, and only its own result counts. In the workshop, where four benches stand open, it does not guess either. The host chooses.

## Decoherence

Rules in `server/rules/decoherence.ts`. Nothing costs time but the clock itself.

| Stage | Moves | First | Refused | Earned | Hints | Pages | Minutes |
|---|---|---|---|---|---|---|---|
| `storage`, Workstation | `testStore`, `small`, `prepare` | The clock runs | An empty field is only named. A wrong plan is refused as a whole, in the words of the game | The sizes, when the plan holds | `store`, `recipe` | Section I | 3, 4, 5 |
| `phase-bridge`, Phase bridge | `show`, `replay`, `testBridge` | The film is prepared | The same | The first two links when the crew has guessed them, the pattern of each test | `predict`, `bridge` | Section II | 4, 5.5, 7 |
| `contrast`, Qubit monitor | `measure`, `commit`, `again`, `freshTest` | The bridge holds | The same. The same explanation twice in a row is not counted | Each signal when it has been measured. The fresh reading only after a new preparation | `measure`, `explain`, `fresh` | Section III | 3.5, 5, 6.5 |
| `last-run`, Last run | `run`, `sign` | The fresh reading is there | The same | The five readings when the run is done. The report and the debrief when it is signed | `run` with one hint, `count` | Section IV and the crew log | 2, 3, 4 |

The five pairs share one report, and it is checked as a whole. After zero the first result stands. What comes later is a practice run that begins with the same evidence.

## The Lost City

Rules in `server/rules/lost-city.ts`. The server draws every measurement, keeps it and charges for it in one step. A page that closes in the middle finds the same run again, paid once.

| Stage | Moves | First | Costs | Earned | Hints | Pages | Minutes |
|---|---|---|---|---|---|---|---|
| `laboratory`, The laboratory | `run`, `show`, `drop`, `file`, `gate` | The lander is down | A run of the optimiser 5. Wrong lamps 15 | Each run and its curve | `scan`, `gate` | 1 to 6 | 8, 11, 14 |
| `marble-doorway`, The marble doorway | `prep`, `run`, `file`, `pull` | The lamps are right | A wrong starting value 15. A run of the estimator what its button says, twice as much with every qubit. A wrong lever 15 | The readings of a run. The hall | `scan`, `prep`, `cert`, `dials` | 7, 8 | 10, 13, 16 |
| `hall-of-signs`, The hall of signs | `wake` | The doors are open | Nothing | The terminal | `walls` | 9, 10 | 4, 7, 10 |
| `keepers-lock`, The keeper’s lock box | `box`, `look`, `seal`, `pass` | The terminal is awake | A look at the roll 5. A wrong seal 10. A pass through the whole archive 30 | The board of the box. Each line of the roll that was looked at | `lock`, `tiles`, `roll` | 11 to 13 | 7, 10, 13 |
| `last-shift`, The last shift | `submit`, `pass`, `test`, `grover`, `more`, `check` | The seal is broken | The first refused explanation 0, each later one 15. An estimate 60, and nothing for the same settings again. A run and four more samples what their buttons say. Looking on a shelf 0 | The marks, the settings, each sample. The record when it is found | `compare`, `restore`, `fault`, `pass`, `register`, `turns`, `samples`, `bars` | 14 to 16 | 8, 12, 16 |
| `inner-door`, The inner door | `letter`, `open` | The record has been found | A wrong code 15 | The ending | `alphabet`, `keypad` | 17, 18 | 7, 10, 13 |

A hint for a tray belongs to that tray, so `cert:B` is not `cert:C`. Which samples of a run have slipped is something the server never says, because the machine in the story does not say it either.

## How it is tested

| What | Where |
|---|---|
| The whole way through, move by move, against the game's own engine | `tests/cabinet.test.ts`, `tests/cabinet-two.test.ts`, `tests/decoherence.test.ts`, `tests/lost-city.test.ts` |
| Readings, curves and patterns are the same as on the page of the offline game | The same four. For the bridge every setting is compared, for the missing contrast every case, and for the blind every set of lights along the whole rail |
| Every price | *charges fifteen seconds for every wrong number*, *charges fifteen seconds for every wrong mark*, *charges what the offline game charges* |
| One press counts once | *charges once for a key that is held down* in both Cabinets, *counts a held key or a double click once …* in The Lost City |
| The two rooms in Brussels know nothing of each other | `tests/two-rooms.test.ts` |
| Nobody skips ahead, and a draft stays a draft | *lets nobody skip ahead*, *ignores a draft that tries to be more than a draft* |
| No answer leaves before it is earned | *has no answer in it before the crew has found it*, `npm run inspect` |
| The first bench can be any | *opens in any order of the first three benches*, *opens in all twenty-four orders of the benches* |
| At zero | *stops at zero, once, and practice goes on from the same evidence*, *goes on after midnight*, *goes on after the landing window* |
| A lost answer | *gives back the same evidence for a paid run, with one charge and one event* |
| Hints in the words of the games, one step at a time | *gives hints rung by rung with the original words*, *offers one task for each tray* |
| Real clicks in a real browser, with 3D and without | `tests/e2e/cabinet.spec.ts`, `cabinet-two.spec.ts`, `decoherence.spec.ts`, `lost-city.spec.ts` |
| The papers | Not by a test. The hosted stories use the same words as the offline ones, and those are compared with the papers by the games' own tests |

## If you change a story

1. Change it in the game's own folder, and let its own tests pass.
2. Run `npm run build` here. It stops at a line of text that `gates.mjs` does not know, and at a part of a page that is no longer where the hub expects it. Put a new line under `open`, under a pack or under `server`.
3. Run `npm test` and `npm run test:e2e`.
4. Raise the edition in the game's `game.json`, so the reports can tell the two apart.
