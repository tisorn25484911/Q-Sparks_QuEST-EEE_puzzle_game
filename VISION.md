# Vision and future work

For anyone who clones this repository. It says what the event should become, how the pieces fit, what we have learned about building it, and what is still to do. It contains no codes, but it does give away the shape of the stories.

## What we are making

The **QSparks escape room games** are four games in three eras. They lead a team from the past through the present into the future. Two of them play in the same house in 1927, on the same night, one in an exhibition hall and one in the workshop upstairs, so either can come first. The third plays in a laboratory of our own time, and the fourth on a ruined Earth in 2102. One game from each era in a row takes about 90 minutes. Each has its own people and its own mystery, and one question runs through all of them. **When do you have enough evidence to trust what a machine tells you?**

Every team plays at the same time. A team that finishes one game moves straight into the next.

When it is finished:

- **One interface links all the games.** Teams open one page and never look for a file.
- **The organiser sees every team's progress** as it happens: the stage they are in, how long they have been there, and what they have spent.
- **A scoreboard** ranks the teams.
- **Hints arrive by schedule.** They appear on each team's screen while everyone plays, chosen by how far that team has got.
- **Each game has its papers:** sheets for players, a manual and a solution book for organisers, and a briefing.

## What exists and what does not

| Piece | State |
|---|---|
| The Cabinet of Light I, edition 1.0 | Playable and tested by script. No crew has played it yet |
| The Cabinet of Light II, edition 1.0 | New since 28 December 2026. Playable and tested by script. No crew has played it yet, so its 40 minutes are a guess |
| Decoherence, edition 1.2 | Playable and tested by script. No crew has played it yet |
| The Lost City, edition 3.1 | Playable and tested by script. No crew has played this version yet |
| Player papers, manual, solution book, briefing slides and film | Written for all four |
| Progress reports from the games | Working in all four. Each game posts its state to any page that embeds it |
| The contract, stage lists and hint times | Written, in `event-hub/` and in each game's `game.json`, for all four |
| The event hub: linking page, organiser screen, projector, hints from the host | Built in `hub/` and online at [qsparksquest.vercel.app](https://qsparksquest.vercel.app) since 26 December 2026, and with all four games since 1 January 2027. Tested by script, also on the internet. No host has used it with real teams yet. `hub/docs/handover.md` has the details |

## How the time is divided

| Game | When it plays | Clock | Planned play |
|---|---|---:|---:|
| The Cabinet of Light I | The past, 1927 | 15 minutes | 13 minutes |
| The Cabinet of Light II | The same night, upstairs | 40 minutes | 34 minutes |
| Decoherence | The present | 20 minutes | 18 minutes |
| The Lost City, the longest | The future, 2102 | 60 minutes | 52 minutes |
| One game from each era, with The Cabinet of Light I | | 95 minutes | 83 minutes |
| All four | | 135 minutes | 117 minutes |

The minutes between the plan and the clock are for hints and mistakes, so most teams should need about 90 for the three eras. Nobody has timed a crew yet. If the event has to be shorter, take the minutes from The Lost City and balance that game again, because its prices and hints are set for a 60-minute clock.

Briefings, debriefs and resets come on top of the 90 minutes. The organiser of an event with several games should brief the teams once, at the start, and keep the long talk for the end.

If everything has to fit into 90 minutes, with the welcome, the films and the talk, play The Cabinet of Light II and Decoherence. Their clocks add up to 60 minutes, and the two belong together. The first asks whether an experiment was fair, and the second whether the machine can be trusted at all. All four games with one welcome take about three hours.

## The overall game

### The Cabinet of Light I

It is a quarter to midnight in Brussels, on 23 October 1927. In the morning 29 physicists arrive to argue about light and electrons. Theo Maes has set up four benches for them, locked his notes in a glass cabinet and left on the night train, because his daughter is having her first child. The caretaker lets the crew in. Six to ten players have 15 minutes to open the cabinet in his place.

| Stage | What the crew does | What it opens |
|---|---|---|
| 1 The three tubes | Recognises a gas by the colours it gives out | A drawer, with a page of Theo's notebook in it |
| 2 The dark window | Gets light through two filters that let nothing pass | A second page |
| 3 The lamp and the plate | Finds the last colour that can knock electrons out of a metal | A third page |
| 4 The two slits | Finds out why a bench that worked all week stopped on Friday | The fourth page |
| 5 The cabinet | Puts the pages in order and sets the dials | The ending |

The first three benches can be done in any order, so small groups prepare them on paper while one has the screen. The fourth stays under a sheet until then.

### The Cabinet of Light II

It is twenty past eleven on the same night, one floor higher. The printer has put the wrong name on the lens that will be shown in the morning. Theo's daughter Élise made it. She signed the glass and locked it in the cabinet of her workshop, and tonight nobody can ask her how her benches work. Six to ten players have 40 minutes to open that cabinet, so that her name can go where it belongs.

| Stage | What the crew does | What it opens |
|---|---|---|
| 1 The nickel crystal | Swings a cup round a crystal and finds out where the electrons go | A drawer, with a page of Élise's notebook in it |
| 2 The helium tube | Works out how far an atom lets its light fall | A second page |
| 3 The quartz bulb | Finds a light that can knock electrons out of a metal | A third page |
| 4 The ring lens | Draws a glass of its own and tests it until it throws a thin bright ring | The fourth page |
| 5 The cabinet | Sets the four marks in the order of the benches | The signed glass, and the ending |

All four benches stand open from the start.

This room adds something that the other games do not have. The crew makes a thing of its own. It draws a glass, sees it fail, and has to learn from the way it failed. There is no single right glass, so two crews can leave with two different ones. Trying costs nothing but time, and the last test stands beside the one before it, because a change means something only when the crew can compare.

### Decoherence

Nok is on the first ferry with a thin film in her sample case, and she has one hour at an instrument across the harbour. Ten people in five pairs stay behind in the laboratory, with 20 minutes to tell her which scan to try first. The workstation is too small for the full calculation, and the signal of the quantum simulator has begun to fade. The crew has to repair the machine and then earn some trust in it before it believes the answer.

### The Lost City

In 2078 a war begins with the Engineered, artificial beings, on a colony world. In 2100 a coded signal repeats from ruined Earth. In 2102 the scouts of the *Wayfarer* follow it to a buried laboratory. The game has four rooms, six stages and a 60-minute clock, for six to ten players around one screen.

| Stage | What the crew does | What it opens |
|---|---|---|
| 1 The laboratory | Reads four molecule surveys and works out a lamp code | The quantum estimator |
| 2 The marble doorway | Measures four energies finely enough to see a hidden drift | The hall |
| 3 The hall of signs | Reads two riddles carved in unknown signs | The archive terminal, and a first look at the last door |
| 4 The keeper's lock box | Finds a hidden name, then finds it again in an ordered list | Grover's machine |
| 5 The last shift | Meets the last three people who stood in the hall, finds the one explanation that fits all of their scans, then decides how many answers from a damaged machine are enough to trust | The maker's record |
| 6 The inner door | Reads the last word and understands it | The ending |

Time is the currency here. The clock always runs, and machine runs, hints and mistakes also cost time. A finer answer costs more, so the crew must decide how much precision it needs. In the last shift it must also decide how much evidence is enough, and what that is worth in minutes it could use at the door.

### How one leads to the next

The Cabinet of Light I ends with a thought for the way home. The bands on Theo's screen are the reason a quantum computer works, and his lamp is the reason it is so hard to build. The Cabinet of Light II ends with a question. How would you know if the instrument itself had changed? Decoherence begins with that trouble, inside a machine that the world around it keeps disturbing. In The Lost City people have lived with such machines for a long time and still have to decide how far to trust one. None of the four needs another one to make sense.

## How the structure works

Every game has a folder of its own at the top, and the folder has the game's name. The Cabinet of Light I kept the folder it had before there was a second one, so old links and saved games still work. The paths in this file start in `The Lost City`, unless another game is named. Each of these folders has three doors, one for each kind of reader. The code sits behind the third.

| Folder | Who opens it | What goes in it |
|---|---|---|
| `organiser/` | People running the event | Manual, solution book, briefing slides. Everything here may contain answers |
| `players/` | Players, on paper | Stage sheets with the story and the props, spare props, reference sheets. Nothing here may contain an answer |
| `developer/html/` | Anyone who wants to play | The game in one HTML file, and the same game with answers for organisers |
| `developer/behind-the-scenes/` | People building it | Source, tests, settings, tools and the design guide |

Inside those three, things are sorted by what they are for. A new game brings one folder with the same three doors and nothing else at the top.

The hub fits in like this:

```
hub
  reads     event-hub/event.json                 the order of the story, and when to suggest a hint
  builds    behind-the-scenes/games/<game>/src   each game's own rules, words and pictures
  leaves    developer/html/<game>.html           as they are, for a day without a network
```

1. **A game stands alone.** It is one HTML file that works with no network and no hub. If the hub fails on the day, the event still runs.
2. **The hub changes nothing in a game.** It takes the rules and the words as they are, and its server keeps the answers. See `hub/docs/contract.md`.
3. **A stage is the unit of everything.** One stage id means one row on the organiser screen, one set of hint times, one player sheet and one chapter of the solution book.
4. **Each fact has one home.** Player text lives in the game's `src/content.js`, stages in `game.json`, hint times in `event-hub/event.json`. Papers quote them, so change the source first.
5. **Player and organiser material never mix.** `players/` holds no answers, so it is the one folder that can be shared. Its sheets still go out one stage at a time, because later ones give away earlier puzzles.

## Design principles

The full guide is `developer/behind-the-scenes/design-guide/SKILL.md`. Read it before drawing a screen or writing a clue. The other three games each have a page in the same place that says how they look and speak. In short:

- **The promise.** Quantum technology is ordinary infrastructure in this world. The players make a decision that matters, discover a relationship by trying things, and hear its scientific name only after they can explain it themselves.
- **Teach through a decision.** Give classical computing a useful first job. Let the crew meet its limit. Then offer a quantum method that answers that limit and has a cost of its own.
- **Turn the story, and turn it late.** Doors that open in a straight line lose people. Each game needs one moment that changes what the crew thinks it is looking at, and the hardest thinking belongs after it, near the end. Show the turn in the scene, then give the new goal in one sentence.
- **Show the locked door before the key.** A search means something only after the crew has seen what it is for.
- **One thing at a time.** Bring out a page or a rule when the crew needs it, and not before.
- **Exploring is cheap and committing is dear.** Changing a setting costs nothing, and the price of a run stands on the screen before anyone presses the button. The crew should have something to argue about.
- **Let the crew commit.** Do not confirm each small step on the way. Let the crew build a whole explanation, stand behind it, and see whether it holds. If it does not, say so in one sentence, keep every choice, and never say which part was wrong.
- **Let a machine be wrong.** The crew learns more about evidence from a machine that can fail than from one that is always right. Say in the story what is broken. Leave it to the crew to work out how far to trust it.
- **Use the whole table.** One screen serves up to ten people. Give the others something to work out on paper that the next pair of hands will try.
- **Join the rooms.** A few seconds of movement and a few short lines of story carry the crew from each room to the next. A Skip button, or Esc, always goes straight on.
- **Clues are found, not explained.** Put evidence in an object. State the goal and never the method. For an unfamiliar rule, give a small worked example with other values.
- **Three hints for a step, then a report.** Offer another way to look at it, then a true story or a verse, then a sharper nudge. After that, say how far the crew has come. Never give the answer.
- **Keep the science honest.** Say what is a game price and what is real. Never let an animation imply a speed-up. Look up every date and every anecdote, and write down where. Two good stories about famous physicists fell out of The Cabinet of Light I because nobody could confirm them.
- **Every game has the same controls.** A crew that has played one knows the next. `developer/behind-the-scenes/games/_template/README.md` describes the bar, the clock, the pause, the reset and the hint window.
- **The games are silent.** A noise could be taken for a clue. Only the briefing films have music.
- **No code in two games.** A number that opened a door an hour ago looks like a clue when it turns up again.
- **A believable world.** Semi-realistic materials, one main light, motion with weight. Every object looks like it comes from its place in the story.
- **Type.** Commissioner for interface and instructions, Cardo for story, Caveat for handwriting.
- **No decorative dots.** No round bullets, dot separators or dot leaders. Use space, numbers and thin rules.
- **Everyone can play.** Keyboard and touch both work, state is never shown by colour alone, and reduced motion is respected.

Rules that belong to The Lost City: never tell players which machine to trust, how many qubits, turns or samples they need, how often Grover's machine slips, or what the shelf labels are for, and never name the language of the signs until the crew has. The other three games may not name it either, because they are played first.

A rule that belongs to The Cabinet of Light I: nothing a player sees or hears before the end may say what is wrong with the fourth bench.

Rules that belong to The Cabinet of Light II: nothing a player sees or hears may say how many bumps there are, which scratched line is the right one, from which level the red line starts, which of the lights to use, or what a good glass looks like. A hint may go near it and never all the way.

## Implementation tips

What building The Lost City and the two Cabinets taught us about pictures, movement and story that run smoothly together. The tips hold for every game in the event. The timings are the ones in the games today, and no crew has tested them yet. The files named here are in `developer/behind-the-scenes/games/` of the game. If a tip names no game, its files belong to The Lost City.

### Depiction

- **Paint the evidence from the puzzle's own data.** The walls, the stone copies and the notebook are drawn from the same signs and texts that the puzzle checks, so a picture can never contradict an answer.
- **Let the object say it.** When something changes, change the thing itself. A terminal wakes, a coil flickers, a stone lifts and turns over. The hall once had a flat copy of every piece under its picture, and it became clearer when the copies went.
- **Keep glow rare.** Let only the brightest things bloom (`look` in `art3d/src/index.js`). Bright outlines on our cards and stones read as neon until we softened them.
- **Look for every effect in the reflections.** The signal's blue rings turned up on every shiny surface and confused the eye. They worked once they were half as bright and stayed in the sky.
- **Give a glitch something steady behind it.** The holograms move 12 times a second while the camera glides. If everything stutters, it only looks broken.
- **Keep a relief picture whole.** It tells the light which way a surface faces. Strong compression leaves squares in it, and polished wood under a lamp shows every one. Carving needs 1,024 pixels (`art3d/models/pack.mjs` in The Cabinet of Light I).
- **Give a small light a round glow.** Let the blur fade out to nothing. One that stops early leaves a square around the lamp, and nothing outside the frame may glow into it.

### Things to take hold of

- **Keep the thing under the hand.** The point that a hand takes hold of stays under the pointer until the hand lets go.
- **Let the whole thing answer.** People click on the coil and not on its small switch. Move the pointer over the whole picture in small steps, mark what answers, and look for holes. Whatever is hidden behind another thing must not answer.
- **Hang a name on a point that does not move.** When things travel, work out first where they will come to rest, and hang all the names for that moment. If the names make room for each other on the way, they hop. No name belongs in front of what the crew has to look at.
- **Never let a rounded number lie.** A crew that needs 9 millimetres and has 9.04 must not read 9. Round away from the limit that was missed (`shown` in `src/engine.js` of The Cabinet of Light II).

### Animation

- **Never cut inside one place.** The hall, the last shift and the inner door are one 3D scene. The laboratory and the hall share their doorway (`art3d/src/doorway.js`), and the second move starts on the exact view where the first one stops. Both jumps the club noticed broke this rule. One camera started further back than the last had stopped, and the other cut straight to its target.
- **Start from where the camera stands.** Read its position when the move begins and blend from there. Ease in, ease out, and let heavy things settle.
- **Change a page in a fixed order.** The old words fade in 0.2 seconds. The picture glides to its new place in 0.5 seconds while the new words come in. The camera waits until 0.78 seconds. That wait is set in two files, as `HOLD` in `art3d/src/hall.js` and as `stage-in` in `src/style.css`, so change both together.
- **Match the two pictures.** The new page must open on the same view, at the same size, as the old one. If it does not, the crew sees two doors for a moment.
- **Run words and pictures from one clock.** In the last shift's opening the picture tells the page when each beat begins, and the next line of the story appears with it (`OPENING` in `art3d/src/shift.js`).
- **Let Skip land where the movement would have ended.** Save the crew's progress before the movement starts. Then Skip, Esc and reduced motion all lead to the same place.

### Keeping it smooth

- **A picture has 16 milliseconds.** At 60 pictures a second there is no more time than that. The Cabinet of Light I first needed up to 21 on a laptop that was saving power. In some moves four of ten pictures came late, and the club saw a glitch although every movement was right.
- **Smooth the edges once** and do the rest of the finish in one step. That made each picture about 40 percent cheaper (`finish` in `art3d/src/core.js` of The Cabinet of Light I).
- **Draw 60 pictures a second for whatever moves and 30 for a room at rest.** An even 30 looks calm too. A rate that changes in the middle of a move does not.
- **Let the rate recover.** One hiccup used to keep the game at half speed until the page was loaded again.
- **Draw shadows again only when something moves that casts one.**
- **Change strengths, not switches.** Hiding a lamp makes the graphics card prepare its programs again in the middle of a move. Turn the lamp down to nothing instead.
- **Spare slower computers.** Stop while the picture is out of sight, and make it smaller before giving up an effect. Draw it again at once after changing its size. Keep films or still pictures for computers without 3D, and one for each thing that a crew can change. A still that goes on showing the wrong gas is a false clue.

### Storytelling

- **Carry one thread through every room.** Ours is the signal. The crew sees it from orbit, follows it down into the ruins and finds it again behind the last door.
- **Let nothing come out of nowhere.** If a person, a stone or a machine matters in the next room, point to it in this one.
- **Name every goal in the introduction.** Our first film left out the marble door, and the game seemed to be about molecules and nothing else.
- **Say what has changed and where the crew is going.** That is all a line between two rooms has to do. Cut whatever the picture already shows.
- **Leave time to read.** Television subtitles allow about three words a second. Six of the twelve lines between our rooms run at more than four, so watch whether the first crew can read them.
- **Let the last puzzle be about somebody.** The dials of the cabinet used to follow four dates in the history of physics. Now they follow a life, and the crew has somebody to think of.
- **Use one name for one thing,** on the screen, on paper and on the slides.
- **Write it as you would say it.** Read every line aloud before it goes in.

### Film and paper

- **A trailer may show rooms but nothing a crew works with.** No sign, number or setting from a puzzle belongs in the film.
- **Let a scene settle before the first picture of a shot,** and look along the edge of the picture from frame to frame.
- **Make all the films equally loud.** Nobody will turn the sound up or down between two games.
- **Look at every printed page in black and white.** Coloured lines are the first to disappear.
- **Never stretch handwriting to both margins.**

### Checking that it is smooth

- **Watch it move.** We once called two page changes smooth when they were not. The tests had looked at a stopped picture, and a stopped picture shows no jump. The `joins` part of `tests/art3d.py` now watches the pages while they change.
- **Count the pictures that were really drawn.** A camera can be in the right place at every moment while the screen shows only half of them. The `smooth` part of `tests/art3d.py` in The Cabinet of Light I counts them.
- **Run a new test on the old, faulty version first.** If it passes there, it tests nothing.
- **Make sure that a comparison compares two things.** One of ours loaded the same page four times, and of course everything looked equal.
- **Keep the computer busy on purpose,** and try a laptop that is saving power.
- **Film the change and lay its frames side by side.** A jump, a double image or words over words shows at once. `art3d/test/film.py` films a scene.
- **Try it in a narrow window, with reduced motion and without 3D.** Adding `?no3d` to the address shows the films or still pictures.

## What to do next

1. **Time each game with new players.** Each coordinator manual says what to watch for and has a sheet to fill in. Then correct `plannedMinutes` in `game.json` and the hint times in `event-hub/event.json`. The planned minutes add to 13 of 15 in The Cabinet of Light I, 34 of 40 in The Cabinet of Light II, 18 of 20 in Decoherence and 52 of 60 in The Lost City. Every one of these figures is planned, not measured. The Cabinet of Light II needs it most. Begin with three fresh teams of ten. If two of them finish without being told an answer, keep the 40 minutes. If not, find out where the time went before you change the clock.
2. **Play one game from each era in a row once,** with the briefings, the papers and the walk from screen to screen. Only that will show how long the whole evening takes.
3. **Run one evening with volunteers and the hub** in the hall where the event will be, on its Wi-Fi and its laptops. Only simulated teams have played on the website so far.
4. **Write private puzzles** if there will be prizes, because the answers of the public ones can be found. `hub/docs/release.md` says how they get into the hub.

## Before calling a game finished

1. Every step the crew must work out can be traced to something they can see.
2. Someone who does not know the science has tried it.
3. A wrong entry, a lucky guess, a reload and a reset have all been tried. A new team inherits nothing.
4. The game, the papers, the slides and the solution book agree.
5. `node developer/behind-the-scenes/tools/check_repo.mjs` and the game's own tests pass.
