#!/usr/bin/env node
// Write shared/latex/atlas.tex, the atlas of the gases as TikZ, from the game's own data.
//   node tools/make_atlas.cjs
// Gives \gas{helium}, a dark strip with the lines of one gas, \gas{none} with the empty strip to draw on, and \nanometres, the scale under them.
// All are \atlaswidth wide. The colours are the ones of the printed props, light enough to be seen in black and white.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..'), GAME = path.join(ROOT, 'games/cabinet-of-light/src');
const ENGINE = require(path.join(GAME, 'engine.js'));
const CHART = vm.runInNewContext(fs.readFileSync(path.join(GAME, 'charts.js'), 'utf8') + ';CHART', {ENGINE, Math, Float32Array});
const {LO, HI} = CHART, r = (x, n = 2) => +x.toFixed(n), at = nm => r(nm - LO);
const rgb = c => `{rgb,255:red,${Math.round(c[0] * 255)};green,${Math.round(c[1] * 255)};blue,${Math.round(c[2] * 255)}}`;
const out = ['% Written by tools/make_atlas.cjs from the game data. Do not edit by hand.',
  '\\newlength{\\atlaswidth}\\setlength{\\atlaswidth}{120mm}\\newlength{\\stripheight}\\setlength{\\stripheight}{8mm}',
  `\\newcommand{\\gas}[1]{\\begin{tikzpicture}[x=\\atlaswidth/${HI - LO},y=\\stripheight]\\csname gas@#1\\endcsname\\end{tikzpicture}}`,
  `\\expandafter\\def\\csname gas@none\\endcsname{\\draw[line width=0.6pt] (0,0) rectangle (${HI - LO},1);}`];
for (const g of ENGINE.GASES) {
  const top = Math.max(...g.lines.map(l => l[1])), d = [`\\fill[black] (0,0) rectangle (${HI - LO},1);`];
  for (const [nm, k] of g.lines) {
    const a = Math.pow(k / top, 0.42), c = rgb(CHART.lift(CHART.hue(nm)));
    for (const [w, o] of [[2.1, 0.22], [1.45, 0.4], [0.85, 1]]) d.push(`\\fill[fill=${c},opacity=${r(Math.min(1, o * (0.35 + 0.75 * a)))}] (${r(at(nm) - w * (0.55 + 0.6 * a))},0) rectangle (${r(at(nm) + w * (0.55 + 0.6 * a))},1);`);
  }
  out.push(`\\expandafter\\def\\csname gas@${g.id}\\endcsname{${d.join('')}}`);
}
const ticks = [];
for (let nm = 400; nm <= 710; nm += 10) ticks.push(`\\draw[line width=${nm % 50 ? 0.3 : 0.6}pt] (${at(nm)},0) -- (${at(nm)},${nm % 50 ? -1.1 : -1.8}mm);${nm % 50 ? '' : `\\node[anchor=north,font=\\sffamily\\footnotesize,inner sep=0] at (${at(nm)},-2.6mm) {${nm}};`}`);
out.push(`\\newcommand{\\nanometres}{\\begin{tikzpicture}[x=\\atlaswidth/${HI - LO}]\\path (0,0) (${HI - LO},0);${ticks.join('')}\\end{tikzpicture}}`);
fs.writeFileSync(path.join(ROOT, 'shared/latex/atlas.tex'), out.join('\n') + '\n');
