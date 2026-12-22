#!/usr/bin/env node
// Write shared/latex/molecules.tex, the Marble Gate's surveys and catalogue shapes as TikZ, from the game's own drawing code.
//   node tools/make_molecules.cjs
// Gives \molecule{survey-A}{140mm} and shape-A for A to D, and enlarged-B, the middle of the ribbon, each at the width asked for.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'games/marble-gate/src');
const DATA = JSON.parse(fs.readFileSync(path.join(SRC, 'fixture-data.json'), 'utf8'));
const DRAW = new Function('DATA', fs.readFileSync(path.join(SRC, 'charts.js'), 'utf8') + '\nreturn DRAW;')(DATA);

const colour = c => (c === 'currentColor' ? '222A31' : c.slice(1).toUpperCase());
function tikz(svg, crop) {
  const box = crop && crop.split(' ').map(Number), inside = ([x, y], m = 24) => !box || (x > box[0] - m && x < box[0] + box[2] + m && y > box[1] - m && y < box[1] + box[3] + m);
  const out = []; let style = '', shapes = [];
  const flush = () => { if (shapes.length) out.push(`\\path[${style}] ${shapes.join(' ')};`); shapes = []; };
  const add = (st, shape) => { if (st !== style) { flush(); style = st; } shapes.push(shape); };   // neighbours drawn alike become one path
  for (const [, tag, raw, label] of svg.matchAll(/<(path|circle|text)\b([^>]*?)\/?>(?:(\d)<\/text>)?/g)) {
    const a = Object.fromEntries([...raw.matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1], m[2]]));
    const ink = (a.fill ? `fill={rgb,255:red,${rgb(a.fill)}},` : '') + (a.stroke ? `draw={rgb,255:red,${rgb(a.stroke)}},line width=${a['stroke-width']}bp` + (a['stroke-dasharray'] ? `,dash pattern=${a['stroke-dasharray'].split(' ').map((v, i) => `${i ? 'off' : 'on'} ${v}bp`).join(' ')}` : '') : '');
    if (tag === 'path') { const p = [...a.d.matchAll(/[ML](\S+) ([^ML]+)/g)].map(m => [+m[1], +m[2]]); if (p.some(q => inside(q, 60))) add(ink, p.map(q => `(${q})`).join(' -- ')); }
    else if (tag === 'circle') { if (inside([+a.cx, +a.cy])) add(ink, `(${a.cx},${a.cy}) circle[radius=${a.r}bp]`); }
    else { flush(); style = ''; out.push(`\\node[inner sep=0,font=\\sffamily\\bfseries\\fontsize{16bp}{16bp}\\selectfont] at (${a.x},${a.y}) {${label}};`); }
  }
  flush();
  return (box ? [`\\clip (${box[0]},${box[1]}) rectangle ++(${box[2]},${box[3]});`] : []).concat(out).join('\n');
}
const rgb = c => { const h = colour(c); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).map((v, i) => ['', 'green,', 'blue,'][i] + v).join(';'); };

const drawings = {'enlarged-B': tikz(DRAW.scan(1), DRAW.probeBox(1))};
DATA.molecules.forEach((m, i) => { drawings[`survey-${m.id}`] = tikz(DRAW.scan(i)); drawings[`shape-${m.id}`] = tikz(DRAW.silhouette(i, 300, 180)); });
fs.writeFileSync(path.join(ROOT, 'shared/latex/molecules.tex'), ['% Written by tools/make_molecules.cjs from the game data. Do not edit by hand.',
  '\\newcommand{\\molecule}[2]{\\resizebox{#2}{!}{\\begin{tikzpicture}[x=1bp,y=-1bp]\\csname molecule@#1\\endcsname\\end{tikzpicture}}}',
  ...Object.entries(drawings).map(([k, v]) => `\\expandafter\\def\\csname molecule@${k}\\endcsname{%\n${v}}`)].join('\n') + '\n');
