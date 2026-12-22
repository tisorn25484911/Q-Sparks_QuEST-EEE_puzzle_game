#!/usr/bin/env python3
"""Write shared/latex/signs.tex, the Marble Gate's carved signs as TikZ, from the game's own data.

    python3 tools/make_signs.py

Gives \\sign{torch} and \\signm{torch} (mirrored), one line of text high."""
import json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
glyphs = json.loads((ROOT / 'games/marble-gate/src/fixture-data.json').read_text(encoding='utf-8'))['archive']['glyphs']
out = ['% Written by tools/make_signs.py from the game data. Do not edit by hand.',
       r'\newcommand{\signscale}{0.018}',
       r'\newcommand{\sign}[1]{\signdraw{1}{#1}}', r'\newcommand{\signm}[1]{\signdraw{-1}{#1}}',
       r'\newcommand{\signdraw}[2]{\tikz[baseline=-0.55ex,x=\signscale cm,y=-\signscale cm,line width=\signscale*48pt,line cap=round,line join=round]{\begin{scope}[shift={(0,-13)},xscale=#1]\csname sign@#2\endcsname\end{scope}\path (-12,-15) rectangle (12,15);}}']
for name, raw in glyphs:
    paths = ' '.join('\\draw ' + ' -- '.join(f'({float(x) - 10:g},{float(y):g})' for x, y in (pt.split(',') for pt in q.split())) + ';' for q in raw.split(';'))
    out.append(f'\\expandafter\\def\\csname sign@{name.lower()}\\endcsname{{{paths}}}')
(ROOT / 'shared/latex/signs.tex').write_text('\n'.join(out) + '\n', encoding='utf-8')
