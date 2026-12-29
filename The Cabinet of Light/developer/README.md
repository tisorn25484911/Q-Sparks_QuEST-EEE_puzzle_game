# For developers

This is **The Cabinet of Light I**. The folder and its files keep the name they had before there was a second one.

## `html/`: the game

| File | For |
|---|---|
| `cabinet-of-light.html` | Players. Opens in any current desktop browser, with no network or server |
| `cabinet-of-light-inspector.html` | Organisers and testers. Every bench open, answers shown, any moment set up from a desk. Never project it |

These files are built. Change the source and rebuild instead of editing them. Add `?no3d` to the address to play with still pictures, or `?still3d` to hold the 3D picture still.

## `behind-the-scenes/`: what it is built from

| Folder | What is in it |
|---|---|
| `games/cabinet-of-light/` | Source, 3D art, downloaded furniture, fonts and tests. **Read its `HANDOFF.md` first** |
| `shared/` | The progress bridge, the logo, and the LaTeX style, fonts and pictures that the papers use |
| `tools/` | Scripts that build the papers, the slides and the story film, and check the repository. The film's code, font and music are in `tools/briefing/story/` |
| `design-guide/` | How this game looks and speaks |
| `CREDITS.md` | Who made what, the licences, and where the history was looked up |

## Build

Run from the folder that holds `developer/`.

```sh
python3 developer/behind-the-scenes/games/cabinet-of-light/build.py    # the two HTML files (Python only)
python3 developer/behind-the-scenes/tools/solution_screens.py          # the solution book's screenshots (Playwright, Pillow)
sh developer/behind-the-scenes/tools/build_papers.sh                   # every PDF but the props (XeLaTeX, latexmk, Node)
python3 developer/behind-the-scenes/tools/briefing/make_media.py       # the story film (Playwright, ffmpeg, esbuild)
python3 developer/behind-the-scenes/tools/briefing/make_deck.py        # the briefing slides (python-pptx)
```

The two solution books share one text, `cabinet-of-light-solution-book.tex`. The screenshots are taken from the game itself, and making them stops with an error if a highlighted word is no longer on its screen.

The story film is drawn from the game's own 3D rooms. Run `npm install` once in `games/cabinet-of-light/art3d` before you make it. With the word `pictures` behind it, `make_media.py` draws the still pictures for the papers and the slides instead. Make the slides again after a new film, because they hold a copy of it.

The props PDF is printed by the game itself, when `tests/inspector.py` runs.

## Check

```sh
node developer/behind-the-scenes/tools/check_repo.mjs     # settings, files, links, quotes, and no answers in players/
```

The game has five test files of its own, listed in its `HANDOFF.md`.

## `original-demo/`

The club's own demo of 17 December 2026, unchanged. It is where the hall, the four benches and the cabinet come from. Its numbers are older than the ones in the game, and it shows them all, so do not use it on the day.
