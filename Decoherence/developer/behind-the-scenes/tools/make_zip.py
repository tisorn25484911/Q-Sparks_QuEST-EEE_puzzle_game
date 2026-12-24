#!/usr/bin/env python3
"""Pack developer/Decoherence-Offline.zip: everything a laptop needs to run the game with no network. Python only.

    python3 developer/behind-the-scenes/tools/make_zip.py
"""
import pathlib, zipfile

TOP = pathlib.Path(__file__).resolve().parents[3]; HTML = TOP / 'developer/html'; G = TOP / 'developer/behind-the-scenes/games/decoherence'; OUT = TOP / 'developer/Decoherence-Offline.zip'
START = """DECOHERENCE, edition 1.2
The last run before dawn. QuEST@EEE

To play
  1. Unpack this folder. Do not run the game from inside the zip.
  2. Double-click decoherence.html. It opens in your browser and needs no network.
  3. Press F11, or Control Command F on a Mac, to fill the screen.
  4. To try it before the crew comes, press Take control and skip the call.
     Then press Pause, and press Reset for a new crew twice.

The game makes no sound. Only the film in the slides has music.

If the picture moves badly
  Add ?no3d to the end of the address and press Return. The game is the same without the 3D room.

If the pause window says that the browser is not saving
  Save a checkpoint there after each stage.

For the facilitator only
  The folder "organisers only" holds the same game with every answer and a director's desk. Never project it.

Tested in Chrome, Firefox and Safari's engine on a Mac. Not yet tried on Windows or on a tablet.
"""
files = {'START-HERE.txt': START, 'decoherence.html': HTML / 'decoherence.html', 'organisers only/decoherence-inspector.html': HTML / 'decoherence-inspector.html',
         'licences/CREDITS.md': G.parents[1] / 'CREDITS.md', 'licences/three.js.txt': G / 'art3d/THREE-LICENSE.txt', 'licences/meshoptimizer.txt': G / 'art3d/MESHOPTIMIZER-LICENSE.txt', 'licences/models.md': G / 'art3d/models/README.md', **{f'licences/{f.name}': f for f in sorted((G / 'fonts').glob('LICENSE-*.txt'))}}
with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED) as z:
    for name, f in files.items(): z.writestr('Decoherence/' + name, f if isinstance(f, str) else f.read_bytes())
print(OUT.name, round(OUT.stat().st_size / 1e6, 1), 'MB,', len(files), 'files')
