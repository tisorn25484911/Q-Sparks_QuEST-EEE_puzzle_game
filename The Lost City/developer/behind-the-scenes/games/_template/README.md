# Adding a game

Copy this folder to `games/game-name/` and work through the list. Use one short name everywhere: the folder, the HTML file, the papers and the settings.

1. Read `VISION.md` at the top of the repository and `behind-the-scenes/design-guide/SKILL.md`.
2. Fill in `game.json`. Stage ids are lower case with hyphens, and must not change once the hub uses them.
3. Build one offline HTML file to `developer/html/game-name.html`. No network, account or server.
4. Give the game the controls that every game has, so that a crew who has played one knows the next. `hud()` and the hint and pause windows in `../lost-city/src/game.js` are the model.
   - **The bar.** The logo and the name stand on the left, then the rooms or stages, with a lock on each closed one. *Hint* with its price, *Pause* and the framed clock stand on the right, in that order. A game may add one button of its own to them. The rooms, *Hint*, *Pause* and the clock appear when the clock starts.
   - **The clock.** Past zero it counts on in ochre, behind a word such as *Overtime*.
   - **Pause.** It stops the clock and opens a window with two buttons. The first goes on. The second resets the game for a new crew. Its first press only changes its words to *Press again and all progress is lost*.
   - **Hint.** The window names the current step, lists the hints taken for it and says what the next one costs. After three hints it reports where the crew stands.

   Colours, fonts and the look of the windows belong to the period of the game. The order and the places stay the same.
5. Inline `behind-the-scenes/shared/bridge/quest-bridge.js` after the game's own scripts, then connect it. This is the whole integration:

   ```js
   QuestBridge.connect({
     game: 'game-name',
     read: () => ({
       stage: 'first-stage',   // a stage id from game.json, or 'complete'
       step: 'first-step',     // the hint step the crew is on
       started: true, done: false, paused: false,
       remaining: 1500,        // seconds on the mission clock, negative in overtime
       used: 300,              // seconds of mission time used, penalties included
       penalty: 0, hints: 0
     })
   });
   ```

   `../lost-city/src/bridge.js` is a working example.
6. Keep hints as `hints.steps[step].tiers` in the file named by `hintSource`, so scheduled hints can use them.
7. Add the game to `games` in `behind-the-scenes/event-hub/event.json`, in story order, with the name of its folder and its hint times.
8. Give the game a folder of its own at the top of the repository, with `organiser/`, `players/` and `developer/` inside. Copy The Lost City's `.tex` files as a start for its papers:
   - `players/stage-sheets/latex/game-name-stage-sheets.tex`
   - `organiser/solution-book/latex/game-name-solution-book.tex`
   - a section in `organiser/manual/latex/organiser-manual.tex`
9. Run `tools/build_papers.sh`, then `tools/check_repo.mjs`.

Give the game its own storage key, so games opened from one address do not overwrite each other.
