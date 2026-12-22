# For developers

## `html/`: the games

| File | For |
|---|---|
| `marble-gate.html` | Players. Opens in any current desktop browser, with no network or server |
| `marble-gate-inspector.html` | Organisers and testers. Every room open, answers shown, any moment set up from a desk |

These files are built. Change the source and rebuild instead of editing them. New games go here too, and so will the page that links them all.

## `behind-the-scenes/`: what they are built from

| Folder | What is in it |
|---|---|
| `games/marble-gate/` | Source, art, fonts, tests and older slide decks for The Marble Gate. **Read its `HANDOFF.md` first** |
| `games/_template/` | How to add the next game |
| `event-hub/` | The future interface that links the games: its settings, what games report to it, and what it must show |
| `shared/` | Used by every game and paper: the progress bridge, the logo, fonts and the LaTeX style |
| `tools/` | Scripts that build the papers, the slides and their films, and check the repository. The story film's code, font and music are in `tools/briefing/story/` |
| `design-guide/` | `SKILL.md`, the QuEST@EEE guide to art, type, clues and honest science. Copy it into `.claude/skills/` to use it in Claude Code |

## Build

Run from the top of the repository.

```sh
python3 developer/behind-the-scenes/games/marble-gate/build.py     # the two HTML files
python3 developer/behind-the-scenes/tools/solution_screens.py      # the solution book's screenshots (Playwright, Pillow)
sh developer/behind-the-scenes/tools/build_papers.sh               # every PDF (XeLaTeX, latexmk, Node)
python3 developer/behind-the-scenes/tools/briefing/make_media.py   # the two briefing films (Playwright, ffmpeg, esbuild)
python3 developer/behind-the-scenes/tools/briefing/make_deck.py    # the briefing slides (python-pptx)
```

The two solution books share one text, `marble-gate-solution-book.tex`. The screenshots are taken from the game itself, and making them stops with an error if a highlighted word is no longer on its screen.

The story film is drawn from the game's own 3D scenes. Run `npm install` once in `games/marble-gate/art3d` before you make it. `tools/briefing/story/SOURCES.md` says where its music, font and pictures come from.

The props PDF is printed by the game itself, when `tests/inspector.py` runs. The stage sheets draw the same signs and molecules from the game's data.

## Check

```sh
node developer/behind-the-scenes/tools/check_repo.mjs    # stages, settings, files and links agree
```

The game has seven test suites of its own, listed in its `HANDOFF.md`. Run `tests/e2e.py` when the computer is otherwise idle. It times an animation, and a busy machine makes that one check fail.

## `original-kit-local-only/`

The files as they were before this repository was made. Git ignores the folder, so it is only on the computer where the repository was set up.

**Back it up before you delete it.** Ten of its files have been changed since, and this is the only copy of how they were: the player's `marble-gate.html`, the coordinator manual and its source, `HANDOFF.md`, `build.py`, three test scripts and two screenshot scripts.
