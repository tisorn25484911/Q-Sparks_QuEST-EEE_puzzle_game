# For developers

## `html/`: the games

| File | For |
|---|---|
| `lost-city.html` | Players. Opens in any current desktop browser, with no network or server |
| `lost-city-inspector.html` | Organisers and testers. Every room open, answers shown, any moment set up from a desk |

These files are built. Change the source and rebuild instead of editing them. Every other game has a folder of its own, and the website that links them all is in `hub/` at the top of the repository.

## `behind-the-scenes/`: what they are built from

| Folder | What is in it |
|---|---|
| `games/lost-city/` | Source, art, fonts, tests and the two longer slide decks for The Lost City. **Read its `HANDOFF.md` first** |
| `games/_template/` | How to add the next game |
| `event-hub/` | What the games share with the hub in `hub/` at the top of the repository: its settings, and what an offline game reports |
| `shared/` | Used by every game and paper: the progress bridge, the logo, fonts and the LaTeX style |
| `tools/` | Scripts that build the papers, the slides and their films, and check the repository. The story film's code, font and music are in `tools/briefing/story/` |
| `design-guide/` | `SKILL.md`, the QuEST@EEE guide to art, type, clues and honest science. Copy it into `.claude/skills/` to use it in Claude Code |

## Build

Run from the folder that holds `developer/`.

```sh
python3 developer/behind-the-scenes/games/lost-city/build.py     # the two HTML files
python3 developer/behind-the-scenes/tools/solution_screens.py      # the solution book's screenshots (Playwright, Pillow)
python3 developer/behind-the-scenes/games/lost-city/docs/manual/figures.py   # the coordinator manual's pictures (Playwright, Pillow)
python3 developer/behind-the-scenes/games/lost-city/decks/src/shots.py       # the two longer decks' own pictures (Playwright, Pillow)
sh developer/behind-the-scenes/tools/build_papers.sh               # every PDF (XeLaTeX, latexmk, Node)
python3 developer/behind-the-scenes/tools/briefing/make_media.py   # the two briefing films (Playwright, ffmpeg, esbuild)
python3 developer/behind-the-scenes/tools/briefing/make_deck.py    # the briefing slides (python-pptx)
```

The two solution books share one text, `lost-city-solution-book.tex`. The screenshots are taken from the game itself, and making them stops with an error if a highlighted word is no longer on its screen.

The story film is drawn from the game's own 3D scenes. Run `npm install` once in `games/lost-city/art3d` before you make it. `tools/briefing/story/SOURCES.md` says where its music, font and pictures come from.

The props PDF is printed by the game itself, when `tests/inspector.py` runs. The stage sheets draw the same signs and molecules from the game's data.

## Check

```sh
node developer/behind-the-scenes/tools/check_repo.mjs    # stages, settings, files and links agree
```

The game has eight test suites of its own, listed in its `HANDOFF.md`. The long ones run in parts, side by side. Leave the computer idle meanwhile: `tests/e2e.py` times an animation, and a busy machine makes that one check fail.

To change what a probability estimate or a run of Grover's machine costs, read *Grover's machine* in the same file.

## `original-kit-local-only/`

The files as they were before this repository was made. Git ignores the folder, so it is only on the computer where the repository was set up.

**Back it up before you delete it.** It has the only untouched copies of the kit's zip, `HANDOFF.md`, the coordinator manual and the player build. The game as it was just before the last shift was added is also in the repository's first commits, under its older name.
