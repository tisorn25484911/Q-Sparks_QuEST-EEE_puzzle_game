# For developers

## `html/`: the game

| File | For |
|---|---|
| `decoherence.html` | Players. Opens in a current desktop browser, with no network or server |
| `decoherence-inspector.html` | Organisers and testers. Every step open, answers shown, any moment set up from a desk. Never project it |

These files are built. Change the source and rebuild instead of editing them. Add `?no3d` to the address to play without the 3D room, or `?still3d` to hold it still.

## `behind-the-scenes/`: what it is built from

| Folder | What is in it |
|---|---|
| `games/decoherence/` | Source, 3D art, downloaded models, film, fonts and tests. **Read its `HANDOFF.md` first** |
| `shared/` | The progress bridge, the logo, and the LaTeX style, fonts and pictures that the papers use |
| `tools/` | Scripts that build the papers, the slides and the offline copy, and check the repository |
| `design-guide/` | How this game looks, sounds and speaks |
| `CREDITS.md` | Who made what, and the licences |

## Build

Run from the folder that holds `developer/`.

```sh
python3 developer/behind-the-scenes/games/decoherence/build.py          # the two HTML files (Python only)
python3 developer/behind-the-scenes/tools/solution_screens.py           # the solution book's screenshots (Playwright)
sh developer/behind-the-scenes/tools/build_papers.sh                    # every PDF (XeLaTeX, latexmk, Node)
python3 developer/behind-the-scenes/tools/briefing/make_media.py        # the pictures for the slides (Playwright, PyMuPDF, Pillow)
python3 developer/behind-the-scenes/tools/briefing/make_deck.py --pdf   # the slides and their PDFs (python-pptx, Playwright)
python3 developer/behind-the-scenes/tools/make_zip.py                   # Decoherence-Offline.zip, to carry to another laptop
```

Keep this order after a change to the words. The papers take the packets and the hints from the game's own `content.js`, and the slides take their pictures from the game and the printed kit.

To change the 3D room, a model or the film, run `npm install` once in `games/decoherence/art3d`. `HANDOFF.md` has the rest, and `games/decoherence/art3d/models/README.md` says where every downloaded model came from. The film goes to `organiser/briefing-slides/`, so make the slides again after it.

## Check

```sh
node developer/behind-the-scenes/tools/check_repo.mjs     # settings, files, links, and no answers in players/
```

The game has four test suites of its own, listed in `HANDOFF.md`. Their latest results are in [Decoherence-Verification.md](Decoherence-Verification.md).
