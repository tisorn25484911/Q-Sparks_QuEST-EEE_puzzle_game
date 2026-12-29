# For developers

This is **The Cabinet of Light II**. It shares its house, its look and its controls with The Cabinet of Light I, and no files. Each of the two can be changed, built and played without the other.

## `html/`: the game

| File | For |
|---|---|
| `cabinet-of-light-ii.html` | Players. Opens in any current desktop browser, with no network or server |
| `cabinet-of-light-ii-inspector.html` | Organisers and testers. Answers shown, and any moment set up from a desk. Never project it |

These files are built. Change the source and rebuild instead of editing them. Add `?no3d` to the address to play with still pictures, or `?still3d` to hold the 3D picture still.

## `behind-the-scenes/`: what it is built from

| Folder | What is in it |
|---|---|
| `games/cabinet-of-light-ii/` | Source, 3D art, downloaded furniture, fonts and tests. **Read its `HANDOFF.md` first** |
| `shared/` | The progress bridge, the logo, and the LaTeX style, fonts, words, drawings and pictures that the papers use |
| `tools/` | Scripts that build the papers, the slides and the story film, and check the repository. The film's code, font and sounds are in `tools/briefing/story/` |
| `design-guide/` | How this game looks and speaks, what was decided and why, and how it compares with the other three |
| `CREDITS.md` | Who made what, the licences, and where the history and the physics were looked up |

## Build

Run from the folder that holds `developer/`.

```sh
python3 developer/behind-the-scenes/games/cabinet-of-light-ii/build.py    # the two HTML files (Python only)
python3 developer/behind-the-scenes/tools/solution_screens.py             # the solution book's screenshots (Playwright, Pillow)
sh developer/behind-the-scenes/tools/build_papers.sh                      # every PDF (XeLaTeX, latexmk, Node)
python3 developer/behind-the-scenes/tools/briefing/make_media.py          # the story film (Playwright, ffmpeg, esbuild)
python3 developer/behind-the-scenes/tools/briefing/make_deck.py           # the briefing slides (python-pptx)
```

**No drawing on paper is made by eye.** `build_papers.sh` first runs `make_figures.cjs`. It takes her words from `content.js`, and every angle, line, reading and ray from `engine.js`, and writes them for LaTeX. The glasses in the solution book are tried with the engine each time, and the script stops if one of them no longer does what the book says. The hints in the manual are read from the game in the same way.

The two solution books share one text, `cabinet-of-light-ii-solution-book.tex`. The screenshots are taken from the game itself, and making them stops with an error if a highlighted word is no longer on its screen.

The story film is drawn from the game's own 3D rooms. Run `npm install` once in `games/cabinet-of-light-ii/art3d` before you make it. With the word `pictures` behind it, `make_media.py` draws the still pictures for the papers and the slides instead. Make the slides again after a new film, because they hold a copy of it.

## Check

```sh
node developer/behind-the-scenes/tools/check_repo.mjs     # settings, files, links, quotes, readings, and no answers in players/
```

The game has test files of its own, listed in its `HANDOFF.md`.

## The demo is not here

This game grew from a demo that the club made in December 2026. It shows every mark on its first page, and this repository is public, so it was left out. What was kept of it and what was changed stands in `behind-the-scenes/design-guide/parity-ledger.md`.
