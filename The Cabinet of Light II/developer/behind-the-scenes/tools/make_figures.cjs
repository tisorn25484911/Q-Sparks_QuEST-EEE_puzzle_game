#!/usr/bin/env node
// Write what the papers take from the game itself, so that nothing on paper can drift away from the screen.
//   node tools/make_figures.cjs
//   node tools/make_figures.cjs --check     writes nothing, and fails when one of the two files is older than the game
// shared/latex/words.tex    every sentence of src/content.js that a paper may quote: \word{letter.sign}, or \words{letter.text} for a whole list
//                           with a new paragraph for each item, and \hintrows{dg} with every hint of a bench
// shared/latex/figures.tex  every drawing and every reading: \drawing{slate} and \val{glass.A.width}. Lengths are in millimetres on paper
// The curves, angles, lines and rays are worked out with src/engine.js. Only her pen sketches are drawn by hand, and they are drawn here.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), GAME = path.join(ROOT, 'games/cabinet-of-light-ii/src'), OUT = path.join(ROOT, 'shared/latex');
const E = require(path.join(GAME, 'engine.js')), {C, H} = vm.runInNewContext(`${['content', 'charts'].map(f => fs.readFileSync(path.join(GAME, `${f}.js`), 'utf8')).join('\n')};({C: CONTENT, H: CHART})`, {ENGINE: E, Math, Float32Array});
const r = (x, n = 2) => +x.toFixed(n), at = (x, y) => `(${r(x)},${r(y)})`, rad = a => a * Math.PI / 180, range = (n, f) => Array.from({length: n}, (_, i) => f(i));

// a file is only written when something in it is new, so that its date says when the words or the drawings changed
let stale = 0;
const keep = (name, lines) => {
  const file = path.join(OUT, name), text = lines.join('\n') + '\n'; if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === text) return;
  if (process.argv.includes('--check')) { stale++; console.log(`shared/latex/${name} is older than the game; run build_papers.sh`); } else fs.writeFileSync(file, text);
};

// ---------- the words ----------
const tex = t => String(t).replace(/[\\{}$&#%_^~]/g, c => ({'\\': '\\textbackslash{}', '^': '\\^{}', '~': '\\~{}'}[c] || `\\${c}`));
const words = ['% Written by tools/make_figures.cjs from src/content.js. Do not edit by hand.',
  '\\newcommand{\\word}[1]{\\ifcsname w@#1\\endcsname\\csname w@#1\\endcsname\\else\\errmessage{content.js has no words called #1}\\fi}\\newcommand{\\words}[1]{\\word{#1.all}}\\newcommand{\\hintrows}[1]{\\csname h@#1\\endcsname}'];
const put = (key, text) => words.push(`\\expandafter\\def\\csname w@${key}\\endcsname{${text}}`);
(function walk(o, key) {
  for (const [k, v] of Object.entries(o)) {
    const name = key ? `${key}.${k}` : k;
    if (typeof v === 'string') put(name, tex(v));
    else if (Array.isArray(v) && v.every(x => typeof x === 'string')) { v.forEach((x, i) => put(`${name}.${i + 1}`, tex(x))); put(`${name}.all`, v.map(tex).join('\\par ')); }
    else if (v && typeof v === 'object') walk(v, name);
  }
})(C, '');
for (const b of [...E.BENCHES, 'cabinet']) words.push(`\\expandafter\\def\\csname h@${b}\\endcsname{${Object.entries(C.hints.steps).filter(([k]) => k.startsWith(`${b}.`)).map(([, s]) => `${tex(s.name)}&${s.tiers.map(tex).join('&')}\\\\`).join('')}}`);
keep('words.tex', words);

// ---------- the drawings ----------
const out = ['% Written by tools/make_figures.cjs from the game data. Do not edit by hand.',
  '\\providefontfamily\\hand{Caveat}[Path=\\shared/fonts/,Extension=.ttf,UprightFont=*-Regular,BoldFont=*-SemiBold,Scale=1.12]',
  '\\definecolor{bluepen}{HTML}{26375A}\\definecolor{board}{HTML}{15201D}\\definecolor{chalk}{HTML}{E9EBDF}',
  '\\tikzset{base/.style={x=1mm,y=1mm,line cap=round,line join=round},line/.style={draw=night,line width=0.7pt},thin line/.style={draw=edge,line width=0.35pt},strong/.style={draw=night,line width=1pt},body/.style={draw=night,fill=paper,line width=0.7pt},',
  '  small/.style={font=\\sffamily\\footnotesize,inner sep=0,text=ink},pen/.style={fill=bluepen},written/.style={font=\\hand\\fontsize{12.5}{12.5}\\selectfont,text=bluepen,inner sep=0}}',
  '\\newcommand{\\drawing}[2][]{\\ifcsname d@#2\\endcsname\\begin{tikzpicture}[base,#1]\\csname d@#2\\endcsname\\end{tikzpicture}\\else\\errmessage{No drawing called #2}\\fi}\\newcommand{\\val}[1]{\\ifcsname v@#1\\endcsname\\csname v@#1\\endcsname\\else\\errmessage{No reading called #1}\\fi}'];
const draw = (name, parts) => out.push(`\\expandafter\\def\\csname d@${name}\\endcsname{${parts.flat(9).join('')}}`), val = (name, v) => out.push(`\\expandafter\\def\\csname v@${name}\\endcsname{${v}}`);
const line = (pts, style = 'line') => `\\draw[${style}] ${pts.map(p => at(...p)).join(' -- ')};`, label = (x, y, text, o = '') => `\\node[small,${o}] at ${at(x, y)} {${text}};`;
const rgb = c => `{rgb,255:red,${Math.round(c[0] * 255)};green,${Math.round(c[1] * 255)};blue,${Math.round(c[2] * 255)}}`;
// On paper a violet line on black is as dark as the black. Every colour is lifted to the same grey, as in the atlas of the first Cabinet
const lift = (c, to = 0.52) => { const y = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2], k = y < to ? (to - y) / (1 - y) : 0; return c.map(v => v + (1 - v) * k); };

// Her pen. A line through the given points that breathes a little, as thick as her handwriting, and thinner where the pen comes down and lifts off
let seed = 23; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function through(pts, step) {   // a smooth curve through the points, in even steps
  const P = [pts[0], ...pts, pts[pts.length - 1]], fine = [];
  for (let i = 1; i < P.length - 2; i++) for (let q = 0; q < 24; q++) {
    const t = q / 24, [a, b, c, d] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    fine.push([0, 1].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)));
  }
  fine.push(P[P.length - 2]);
  const run = [0]; for (let i = 1; i < fine.length; i++) run.push(run[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const long = run[run.length - 1], n = Math.max(2, Math.round(long / step)), even = [];
  for (let i = 0, j = 0; i <= n; i++) { const s = long * i / n; while (j < run.length - 2 && run[j + 1] < s) j++; const t = (s - run[j]) / (run[j + 1] - run[j] || 1); even.push([0, 1].map(k => fine[j][k] + (fine[j + 1][k] - fine[j][k]) * t)); }
  return {pts: even, long};
}
const curve = P => P.map((p, i) => {   // the same points as one path of cubic curves
  if (!i) return at(...p); const a = P[i - 2] || P[i - 1], b = P[i - 1], d = P[i + 1] || p;
  return `.. controls ${at(b[0] + (p[0] - a[0]) / 6, b[1] + (p[1] - a[1]) / 6)} and ${at(p[0] - (d[0] - b[0]) / 6, p[1] - (d[1] - b[1]) / 6)} .. ${at(...p)}`;
}).join('');
function pen(pts, o = {}) {
  const w = (o.w || 0.27) / 2, {pts: P, long} = through(pts, o.step || 1.6), a = chance() * 6, b = chance() * 6, shake = o.shake ?? 0.11;
  const side = s => P.map((p, i) => {
    const q = P[Math.min(P.length - 1, i + 1)], k0 = P[Math.max(0, i - 1)], L = Math.hypot(q[0] - k0[0], q[1] - k0[1]) || 1, nx = -(q[1] - k0[1]) / L, ny = (q[0] - k0[0]) / L, t = i / (P.length - 1) * long;
    const off = shake * (Math.sin(t / 3.1 + a) + 0.6 * Math.sin(t / 7.3 + b)) * Math.min(1, long / 14), k = w * (0.86 + 0.2 * Math.sin(t / 5.7 + b)) * Math.min(1, 0.45 + Math.min(t, long - t) / 1.1);
    return [p[0] + nx * (off + s * k), p[1] + ny * (off + s * k)];
  });
  return `\\fill[pen] ${curve(side(1))} -- ${curve(side(-1).reverse())} -- cycle;`;
}
const sides = (pts, o) => pts.slice(1).map((p, i) => pen([pts[i], p], {step: 3, ...o})), box = (x, y, w, h, o) => sides([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], o);
const oval = (x, y, a, b, o = {}) => pen(range(o.n || 14, i => { const t = rad((o.from ?? 100) + ((o.sweep ?? 366) * i) / ((o.n || 14) - 1)); return [x + a * Math.cos(t), y + b * Math.sin(t)]; }), {shake: 0.05, step: 1.1, ...o});
const arrow = (pts, o = {}) => { const e = pts[pts.length - 1], q = pts[pts.length - 2], a = Math.atan2(e[1] - q[1], e[0] - q[0]), tip = s => [e[0] - 2.1 * Math.cos(a + s), e[1] - 2.1 * Math.sin(a + s)]; return [pen(pts, o), pen([tip(0.45), e], {shake: 0, step: 1}), pen([tip(-0.45), e], {shake: 0, step: 1})]; };
const say = (x, y, text, o = '') => `\\node[written,${o}] at ${at(x, y)} {${text}};`, white = pts => `\\fill[white] ${pts.map(p => at(...p)).join(' -- ')} -- cycle;`;

// ---------- the floor of the workshop, from the places in the 3D picture ----------
const HALL = fs.readFileSync(path.join(GAME, '../art3d/src/hall.js'), 'utf8'), find = re => { const m = HALL.match(re); if (!m) throw Error(`the 3D room has changed: ${re}`); return m.slice(1).map(Number); };
{
  const [W, N] = find(/ROOM = \{w: ([\d.]+), n: (-[\d.]+)/), k = 66 / (2 * W), S = 4.1, X = x => x * k, Y = y => -y * k, bench = ([x, y], n) => `\\draw[body] ${at(X(x - 1.45), Y(y + 0.5))} rectangle ${at(X(x + 1.45), Y(y - 0.5))};\\node[font=\\sffamily\\bfseries] at ${at(X(x), Y(y))} {${n}};`;
  const wall = pts => `\\draw[draw=night,line width=1.6pt] ${pts.map(p => at(X(p[0]), Y(p[1]))).join(' -- ')};`, glass = (x, y, long, up) => { const h = long / 2, b = up ? [[x - 0.09, y - h], [x + 0.09, y + h]] : [[x - h, y - 0.09], [x + h, y + 0.09]]; return `\\draw[draw=night,line width=0.5pt,fill=white] ${at(X(b[0][0]), Y(b[0][1]))} rectangle ${at(X(b[1][0]), Y(b[1][1]))};`; };
  const tall = [...HALL.matchAll(/windowIn\(room, ([\d.]+), [\d.]+, \[(-?W?[-+ \d.]+), [\d.]+, ([-N+ \d.]+)\]/g)].map(m => [m[2].includes('W') ? (m[2].trim().startsWith('-') ? -W : W) : +m[2], m[3].includes('N') ? N : +m[3], +m[1], m[2].includes('W')]), [board] = find(/bk = new Kit\(room, \{at: \[(-?[\d.]+), [\d.]+, N/); if (tall.length !== 4) throw Error('the workshop has other windows now');
  draw('floor', [wall([[-0.8, S], [-W, S], [-W, N], [W, N], [W, S], [0.8, S]]), line([[X(-0.8), Y(S)], [X(-0.8), Y(S - 0.7)]]), line([[X(0.8), Y(S)], [X(0.8), Y(S - 0.7)]]), tall.map(w => glass(...w)),
    range(5, i => line([[X(-0.8), Y(S + 0.22 + i * 0.24)], [X(0.8), Y(S + 0.22 + i * 0.24)]], 'thin line')), `\\draw[fill=night,draw=night] ${at(X(-0.95), Y(N + 0.75))} rectangle ${at(X(0.95), Y(N + 0.1))};`, label(0, Y(N + 0.92), 'Her cabinet', 'anchor=north'),
    `\\draw[draw=night,line width=2pt] ${at(X(board - 0.65), Y(N + 0.19))} -- ${at(X(board + 0.65), Y(N + 0.19))};`, label(X(board), Y(N - 0.25), 'Blackboard', 'anchor=south'), E.BENCHES.map(b => bench(find(new RegExp(`\\b${b}: \\{at: \\[(-?[\\d.]+), 0, (-?[\\d.]+)\\]`)), C.numerals[b])), label(X(1.05), Y(S + 0.72), 'The stairs', 'anchor=west')]);
}

// ---------- bench I ----------
// Chalk: one firm stroke, and a wider and paler one beside it that does not cover everywhere
const chalk = (pts, w = 1) => [`\\draw[draw=chalk,opacity=0.3,line width=${r(w * 1.9)}pt,dash pattern=on 5pt off 1.4pt on 9pt off 0.8pt] ${pts.map(p => at(p[0] + 0.12, p[1] - 0.09)).join(' -- ')};`, `\\draw[draw=chalk,opacity=0.95,line width=${w}pt] ${pts.map(p => at(...p)).join(' -- ')};`];
{
  const w = 72, h = 42, R = 31, x0 = w / 2, y0 = h - 7.5, on = (a, q) => [x0 - Math.cos(rad(a)) * q, y0 - Math.sin(rad(a)) * q]; let from = 0;
  draw('slate', [`\\draw[draw=night,line width=0.7pt,fill=paper,rounded corners=1mm] (-2.6,-2.6) rectangle ${at(w + 2.6, h + 2.6)};\\fill[board] (0,0) rectangle ${at(w, h)};\\draw[thin line] (0,0) rectangle ${at(w, h)};`, [[0, 0, -1, -1], [w, 0, 1, -1], [0, h, -1, 1], [w, h, 1, 1]].map(([x, y, a, b]) => line([[x, y], [x + a * 2.2, y + b * 2.2]], 'thin line')),
    chalk([on(0, R), on(180, R)]), chalk(range(61, i => on(i * 3, R))), E.SCRATCHES.map(a => chalk([on(0, 0), on(a, R)], 1.1)),
    E.PARTS.map(n => { const a = from + n * 9; from += n * 18; return `\\node[font=\\hand\\bfseries\\fontsize{15}{15}\\selectfont,text=chalk,inner sep=0] at ${at(...on(a, R * (n === 1 ? 0.8 : 0.66)))} {${n}};`; }), `\\fill[chalk] ${at(x0, y0)} circle (0.75);`, `\\node[font=\\hand\\fontsize{11}{11}\\selectfont,text=chalk,inner sep=0] at ${at(x0 - R * 0.86, y0 + 3.2)} {gun};`]);
}
{   // The bench from above, with the four lines at their true angles. Nothing is filled in
  const u = 16.6, R = 3.9 * u, on = (a, q) => [-Math.cos(rad(a)) * q * u, -Math.sin(rad(a)) * q * u], arc = (q, style) => `\\draw[${style}] ${at(-q * u, 0)} arc[start angle=180,end angle=360,radius=${r(q * u)}];`, c = 3.4 * u;
  draw('swing', [[1.5, 2.3, 3, 3.6].map(q => arc(q, 'thin line')), arc(3.9, 'line'), line([[-R, 0], [R, 0]]), E.SCRATCHES.map(a => line([on(a, 0.32), on(a, 3.9)], 'strong')),
    `\\begin{scope}[rotate=310]\\draw[body] ${at(0.3 * u, -0.75)} rectangle ${at(c - 3, 0.75)};\\draw[body,rounded corners=0.9mm] ${at(c - 3.4, -3.3)} -- ${at(c + 3.2, -3.3)} -- ${at(c + 3.2, 3.3)} -- ${at(c - 3.4, 3.3)};\\draw[line] ${at(c - 3.4, -3.8)} -- ${at(c - 3.4, 3.8)} ${at(c - 2.4, -3.3)} -- ${at(c - 2.4, 3.3)};\\draw[thin line] ${at(c + 1.4, -3.3)} -- ${at(c + 1.4, 3.3)};\\end{scope}`,
    '\\draw[body] (0,3.4) -- (2.7,0.5) -- (0,-3.4) -- (-2.7,0.5) -- cycle;', line([[0, 3.4], [0.7, -0.2], [0, -3.4]], 'thin line'), line([[-2.7, 0.5], [0.7, -0.2], [2.7, 0.5]], 'thin line'),
    `\\begin{scope}[shift={${at(-R - 1.5, 0)}}]\\draw[body] (-10.5,-2.6) -- (-12.6,-2) .. controls (-15.6,-1.8) and (-15.6,1.8) .. (-12.6,2) -- (-10.5,2.6) -- cycle;\\draw[body] (-10.5,-3.2) rectangle (-1.4,3.2);\\draw[body] (-1.4,-1.7) rectangle (0,1.7);\\draw[thin line] (-9.2,-3.2) -- (-9.2,3.2) (-7.9,-3.2) -- (-7.9,3.2) (-3.4,-3.2) -- (-3.4,3.2) (-2.5,-3.2) -- (-2.5,3.2);\\end{scope}`,
    label(-R - 8, 5.2, 'Gun', 'anchor=south'), label(0, 5.2, 'Crystal', 'anchor=south'), label(...on(130, 4.02), 'Cup', 'anchor=north west'), [[1.2, 'Very\\\\close'], [1.9, 'Close'], [2.65, 'Middle'], [3.3, 'Far\\\\out']].map(([q, s]) => label(q * u, 1.6, s, 'anchor=south,align=center')), [1.5, 2.3, 3, 3.6].map(q => line([[q * u, 0], [q * u, 1.4]], 'thin line'))]);
}
// The strip: empty for the sheets, and for the solution book with what the needle shows at a steady middle distance
const STRIP = {w: 156, h: 26}, along = a => a / 180 * STRIP.w, dish = {gun: true, beam: 60, reach: 3}, needle = a => E.needle({...dish, angle: a});
const strip = h => [range(11, i => line([[0, i / 10 * h], [STRIP.w, i / 10 * h]], 'draw=edge!45,line width=0.2pt')), `\\draw[line] (0,0) rectangle ${at(STRIP.w, h)};`, E.SCRATCHES.map(a => line([[along(a), 0], [along(a), h]], 'draw=night,line width=0.9pt'))];
const beside = h => [label(-1.6, h, '100', 'anchor=north east'), label(-1.6, 0, '0', 'anchor=south east'), label(0, -1.8, 'The line of the gun', 'anchor=north west'), label(STRIP.w, -1.8, 'Away from the gun', 'anchor=north east')];
draw('strip', [strip(STRIP.h), beside(STRIP.h)]);
{
  const h = 31, tops = []; for (let i = 5; i <= 900; i++) { const a = i / 10; if (needle(a) > needle(a - 0.1) && needle(a) >= needle(a + 0.1)) tops.push(a); }
  draw('sweep', [`\\fill[mark!55] (0,0) rectangle ${at(along(E.END), h)};`, strip(h), beside(h), `\\draw[draw=bluepen,line width=1.1pt] ${range(361, i => at(along(i / 2), needle(i / 2) * h)).join(' -- ')};`,
    tops.map((a, i) => a > E.END ? '' : `\\node[font=\\sffamily\\bfseries\\footnotesize,text=white,fill=night,rounded corners=0.6mm,inner sep=1mm] at ${at(along(a), needle(a) * h - 5)} {${i + 1}};`), E.SCRATCHES.map(a => label(along(a), h + 1.4, `${a}°`, 'anchor=south'))]);
  tops.forEach((a, i) => { val(`peak.${i + 1}`, a.toFixed(1)); val(`peak.${i + 1}.needle`, Math.round(needle(a) * 100)); }); val('peaks', tops.filter(a => a <= E.END).length);
  for (const a of E.SCRATCHES) val(`peaks.${a}`, tops.filter(t => t <= a).length);
  for (const d of [1, 2, 3, 3.6]) val(`near.${d}`, Math.round(E.needle({...dish, reach: d, angle: 23}) * 100));
}

// ---------- bench II ----------
const NM = 0.52, [LO, HI] = E.RULE, wave = nm => (nm - LO) * NM;   // about half a millimetre for a nanometre
const waves = range((HI - LO) / 10 + 1, i => LO + i * 10).map(nm => [line([[wave(nm), 0], [wave(nm), nm % 50 ? -1.1 : -1.8]], `draw=ink,line width=${nm % 50 ? 0.3 : 0.6}pt`), nm % 50 ? '' : label(wave(nm), -2.6, nm, 'anchor=north')]);
draw('waves', [`\\draw[draw=night,line width=0.7pt] (0,0) rectangle ${at(wave(HI), 11.5)};`, waves]);
draw('lines', [`\\fill[black] (0,0) rectangle ${at(wave(HI), 8)};`, E.LINES.filter(l => l[1] > 0.1).map(([nm, k]) => { const a = Math.pow(k, 0.42), c = rgb(lift(H.hue(nm))); return [[2.1, 0.22], [1.45, 0.4], [0.85, 1]].map(([w, o]) => `\\fill[fill=${c},opacity=${r(Math.min(1, o * (0.35 + 0.75 * a)))}] ${at(wave(nm) - w * (0.55 + 0.6 * a) * NM, 0)} rectangle ${at(wave(nm) + w * (0.55 + 0.6 * a) * NM, 8)};`); }), waves]);
E.LINES.slice(0, 5).forEach(([nm], i) => { val(`nm.${i + 1}`, nm.toFixed(1)); val(`from.${i + 1}`, E.LEVELS[i]); });
for (const n of [5, 6, 7, 8]) { val(`share.${n}`, E.share(n).toFixed(3)); val(`bracket.${n}`, (1 / 16 - 1 / n ** 2).toFixed(5)); }
val('board.2', (E.LINES[1][0] / E.LINES[0][0]).toFixed(3)); val('board.3', (E.LINES[2][0] / E.LINES[0][0]).toFixed(3)); val('share.6.3', E.share(6, 8).toFixed(3)); val('long', (4 * 0.010972227).toFixed(4));
{   // Her formula, with fractions as she writes them. Caveat has no lambda, so this one comes from the pen
  const y = 9, big = '\\fontsize{17}{17}\\selectfont', tiny = '\\fontsize{9}{9}\\selectfont', word = (x, q, t, f = big) => `\\node[font=\\hand${f},text=bluepen,inner sep=0,anchor=base] at ${at(x, q)} {${t}};`, bar = (a, b) => pen([[a, y], [b, y + 0.2]], {step: 2, w: 0.3});
  const under = (x, n) => [word(x, y + 1.6, '1'), bar(x - 3.4, x + 3.6), word(x - 0.7, y - 6, 'n'), word(x + 2, y - 7.3, n, tiny), word(x + 2.1, y - 3.6, '2', tiny)];
  const lambda = (x, q) => [pen([[x - 1.6, q + 4.6], [x - 0.7, q + 5], [x + 0.2, q + 3], [x + 1, q + 0.6], [x + 1.9, q + 0.2]], {w: 0.32, step: 0.8, shake: 0.02}), pen([[x + 0.25, q + 2.9], [x - 0.6, q + 1.3], [x - 1.5, q]], {w: 0.3, step: 0.8, shake: 0.02})];
  draw('formula', [word(4, y + 1.6, '1'), bar(0.6, 7.8), lambda(4.1, y - 6.4), word(13, y - 2, '='), word(20.5, y - 2, 'A'), pen([[27.6, y + 7.4], [25.8, y + 3], [25.7, y - 3], [27.4, y - 7.6]], {w: 0.32, step: 1}), under(33, '1'), word(41.5, y - 2, '−'), under(49.5, '2'), pen([[55.6, y + 7.4], [57.4, y + 3], [57.5, y - 3], [55.8, y - 7.6]], {w: 0.32, step: 1})]);
  draw('lambda', [lambda(2, 0)]);
}

// ---------- bench III ----------
const RAILW = 156, onRail = x => (x - E.RAIL.lo) * RAILW / (E.RAIL.hi - E.RAIL.lo), placeOf = nm => (700 - nm) / 150 - 1.6;
{   // The rail with the colours as they lie on it. It is longer than they are
  const n = 160, a = onRail(placeOf(700)), b = onRail(placeOf(400)); if (Math.abs(E.colour(placeOf(550)) - 550) > 1e-6) throw Error('the rail has another scale now');
  const bar = [`\\fill[paper] (0,0) rectangle ${at(RAILW, 7)};`, range(n, i => `\\fill[fill=${rgb(lift(H.hue(700 - 300 * (i + 0.5) / n), 0.3))}] ${at(a + (b - a) * i / n, 0)} rectangle ${at(a + (b - a) * (i + 1) / n + 0.12, 7)};`), `\\draw[line] (0,0) rectangle ${at(RAILW, 7)};`, range(27, i => line([[i * RAILW / 26, 0], [i * RAILW / 26, i % 5 ? -1.1 : -1.8]], `draw=ink,line width=${i % 5 ? 0.3 : 0.6}pt`))];
  draw('rail', [bar, label(a, 8.2, 'Red', 'anchor=south west'), label(b, 8.2, 'Violet', 'anchor=south east')]);
  const dose = (f, s) => `\\draw[draw=bluepen,line width=1.1pt,${s}] ${range(313, i => { const x = E.RAIL.lo + i / 312 * (E.RAIL.hi - E.RAIL.lo); return at(onRail(x), 10 + 16 * f(E.shares(x))); }).join(' -- ')};`;
  draw('answer rail', [bar, range(5, i => line([[0, 10 + 4 * i], [RAILW, 10 + 4 * i]], 'draw=edge!45,line width=0.2pt')), dose(k => k.yard, 'dash pattern=on 4pt off 2.4pt'), dose(k => k.spark, ''), `\\draw[line] (0,10) rectangle ${at(RAILW, 26)};`, label(-1.6, 26, 'Up', 'anchor=north east'), label(-1.6, 10, 'Shut', 'anchor=south east')]);
  val('yard.most', Math.round(100 * Math.max(...range(521, i => E.shares(E.RAIL.lo + i / 100).yard))));
}
{   // Her sketch of the bench, with what has to be mended on it
  const P = [];
  P.push(pen([[0, 0.2], [52, 0], [104, 0.3], [164, 0]], {step: 4}), pen([[1, -2.6], [60, -2.8], [120, -2.5], [163, -2.7]], {step: 4}));
  // the window behind the bench, with the curtains drawn
  P.push(pen([[47, 58.6], [73, 58.9], [100, 58.5]], {step: 3, w: 0.34}), oval(45.9, 58.6, 1, 1.1, {n: 9}), oval(101.2, 58.5, 1, 1.1, {n: 9}));
  P.push(range(9, i => { const x = 49 + i * 6.1, d = i % 2 ? 0.5 : -0.5; return pen([[x, 57.8], [x + d, 50], [x - d, 42], [x + d * 0.6, 34.4]], {step: 3}); }), pen(range(17, i => [49 + i * 3.05, 34.2 + (i % 2 ? 0.75 : -0.35)]), {step: 1.2, shake: 0.04}), range(9, i => oval(49 + i * 6.1, 58.3, 0.75, 1, {n: 8})), range(8, i => pen([[51.6 + i * 6.1, 55.6], [52 + i * 6.1, 47 + (i * 5) % 7]], {w: 0.18, step: 3})));
  // the desk lamp
  P.push(oval(13, 2.3, 7.2, 1.7), pen([[5.9, 1.9], [6.4, 0.9], [13, 0.3], [19.4, 0.9], [20.1, 2]], {step: 1.2}), pen([[12.4, 3.8], [12.5, 26], [12.6, 33], [14.6, 38.4], [19, 41.2]]), pen([[13.7, 3.8], [13.8, 26], [13.9, 32.6], [15.6, 37], [19.4, 39.8]]));
  P.push(white([[18.4, 40.4], [20.8, 42.8], [28, 40.8], [34.6, 31.8], [21.4, 26.6]]), pen([[18.6, 40], [20.4, 42.6], [23, 42.5], [29.6, 39.4], [34.8, 31.4]]), pen([[18.6, 40], [19, 34], [21.2, 26.2]]), pen([[21.2, 26.2], [25, 26.3], [30.6, 28.6], [34.8, 31.4], [31.6, 32], [25.6, 29.8], [21.2, 26.2]], {step: 1.1, shake: 0.04}), pen([[26.4, 27.2], [25.8, 24.8], [27.6, 23.4], [29.6, 24.8], [29.8, 28]], {step: 0.9, shake: 0.03}), range(4, i => pen([[21 + i * 1.5, 40.8 - i * 0.3], [20.8 + i * 2.2, 35.6 - i * 0.6]], {w: 0.17, step: 2})), pen([[17, 3.7], [18.2, 5.8]], {step: 1, w: 0.42}));
  // the contacts under their quartz cover, with the knob
  P.push(box(24.5, 0.4, 20.5, 3.4), pen([[27, 4], [26.8, 9], [27.4, 14], [31.6, 17.6], [35.8, 14], [36.4, 9], [36.2, 4]]), pen([[29, 4], [29, 10.4]], {w: 0.36}), pen([[29, 10.4], [30.9, 10.3]], {w: 0.36, step: 1}), pen([[32.2, 10.3], [41.6, 10.2]], {w: 0.36}), pen([[38.6, 4], [38.6, 10.2]], {w: 0.36}), oval(43.4, 10.2, 1.7, 2.1, {n: 10}), range(5, i => { const a = rad(20 + i * 72); return pen([[31.55 + 0.9 * Math.cos(a), 10.3 + 0.9 * Math.sin(a)], [31.55 + 2 * Math.cos(a), 10.3 + 2 * Math.sin(a)]], {step: 0.6, shake: 0, w: 0.18}); }), pen([[8.2, 1.2], [8, -1.3], [18, -1.5], [24, 1.2]], {w: 0.22, step: 1.4}));
  // the candle
  P.push(oval(51.4, 1.8, 5, 1.3), pen([[46.5, 1.4], [51.4, 0.3], [56.3, 1.4]], {step: 1.2}), oval(57.4, 2.6, 1.3, 1.5, {n: 9}), pen([[49.6, 3], [49.7, 17.6]]), pen([[53.2, 3], [53.1, 17.3]]), oval(51.4, 17.5, 1.75, 0.55, {n: 9}), pen([[51.4, 17.6], [51.7, 19], [51.3, 20]], {step: 0.8}), pen([[53.1, 16.6], [54, 13.6], [53.3, 12]], {step: 1}));
  // the screen with the prism, and the light fanned out along the rail
  P.push(box(59.8, 0.3, 7.6, 1.5), sides([[62.3, 1.8], [62.3, 29.2], [66.5, 30.9], [66.6, 1.9]]), pen([[61.2, 1.9], [61.2, 29.3]], {step: 3}), pen([[61.2, 29.3], [65.3, 31], [66.5, 30.9]], {step: 1.2, shake: 0.04}), pen([[61.2, 29.3], [62.3, 29.2]], {step: 0.8, shake: 0}), sides([[63.7, 17.4], [63.7, 23], [65, 23.5], [65, 17.9]], {step: 1, shake: 0.03, w: 0.3}), range(4, i => pen([[63.8, 18.4 + i * 1.3], [64.9, 19.3 + i * 1.3]], {w: 0.15, step: 0.8, shake: 0})), sides([[67.8, 17.6], [71.9, 24.6], [75.6, 17.5], [67.8, 17.6]], {step: 1.6}), pen([[71.8, 17.5], [71.7, 6.6]]), range(6, i => pen([[74.4, 20.6 - i * 0.2], [84 + i * 8.8, 9.4 + 0.12 * i]], {w: 0.17, step: 4, shake: 0.05})));
  // the rail and the bulb
  P.push(pen([[77, 7.2], [110, 7.4], [142, 7.1]], {step: 4}), pen([[77, 5.2], [110, 5.3], [142, 5.1]], {step: 4}), pen([[77, 7.2], [77, 5.2]], {step: 1}), pen([[142, 7.1], [142, 5.1]], {step: 1}), range(13, i => pen([[79.5 + i * 5, 7.2], [79.5 + i * 5, i % 3 ? 6.4 : 5.5]], {w: 0.18, step: 1, shake: 0})), [[80, 83], [108.4, 111.4], [136, 139]].map(([a, b]) => [pen([[a, 5.1], [a - 0.4, 0.4]], {step: 2}), pen([[b, 5.1], [b + 0.4, 0.4]], {step: 2})]));
  P.push(white([[117, 7.6], [125.6, 7.6], [125.6, 11.6], [127.8, 17], [127, 23], [121.4, 27.2], [115.6, 23], [114.8, 17], [117, 11.6]]), box(117.2, 7.5, 8.2, 2.4), pen([[119.2, 10], [119, 12.6], [115.4, 16.2], [115.2, 21], [117.8, 24.6], [121.2, 25.9], [121.5, 27.6], [121.9, 25.9], [125.4, 24.4], [127.7, 20.6], [127.2, 16], [123.7, 12.6], [123.6, 10]], {step: 1.3, shake: 0.05}), pen([[124, 15.6], [125.4, 18.8], [124.4, 22.4]], {w: 0.42, step: 1}), pen([[124.2, 15.6], [122.4, 12.8], [122.3, 10.2]], {step: 1.2}), oval(119.4, 18.8, 1.15, 1.9, {n: 9}), pen([[119.6, 16.8], [120.6, 12.6], [120.7, 10.2]], {step: 1.2}), pen([[116.9, 21.4], [118.4, 23.4]], {w: 0.17, step: 1}), arrow([[113.4, 11.6], [107.2, 11.7]]), arrow([[129.4, 11.6], [135.6, 11.7]]));
  // the box with the blind, and the wire that leads to it
  P.push(box(147, 0.3, 17, 35), box(145.8, 35.4, 19.4, 2.2), box(149.4, 10.4, 12.2, 21.4), range(12, i => pen([[149.8, 12 + i * 1.62], [161.2, 12.1 + i * 1.62]], {w: 0.2, step: 4, shake: 0.06})), pen([[152, 31.6], [152.1, 11]], {w: 0.17}), pen([[159, 31.6], [158.9, 11]], {w: 0.17}), oval(155.5, 33.6, 0.9, 0.9, {n: 8}), pen([[153.4, 6.4], [157.8, 6.3]], {w: 0.3, step: 1.4}), pen([[122.6, 9.4], [127, 3], [135, 1.6], [143, 1.7], [147, 3.4]], {w: 0.24}), range(5, i => pen([[163.2, 3 + i * 1.5], [161.6, 1.4 + i * 1.5]], {w: 0.17, step: 1})));
  // what she wrote beside it
  P.push([[13, 'Desk lamp'], [51.6, 'Candle'], [109.6, 'Rail'], [155.6, 'Blind']].map(([x, s]) => say(x, -7.7, s, 'anchor=base')), say(35.6, 24.4, 'New contacts!', 'anchor=west'), arrow([[36.4, 22.4], [34.6, 21], [33.2, 18.8]], {step: 1.2}), say(105.6, 51.6, 'Leave this shut', 'anchor=west'), arrow([[104.8, 51.2], [100.6, 48.6]]), say(80.6, 28.8, 'Prism, quartz', 'anchor=west'), arrow([[80, 28], [75.4, 24]]), say(121.4, 36.6, 'Bulb, quartz as well'), arrow([[121.4, 34.2], [121.5, 29.2]]));
  draw('repairs', P);
  const [, window, metal, spark, same] = fs.readFileSync(path.join(GAME, 'engine.js'), 'utf8').match(/overlap\(c, (\d+), (\d+)\)[\s\S]*?overlap\(c, (\d+), (\d+)\)/).map(Number); if (metal !== same) throw Error('the metal has two limits');
  val('cut', metal); val('cut.ev', (1239.84 / metal).toFixed(1)); val('yard.low', window); val('spark.low', spark);   // the metal answers below the first, the window glass stops what lies below the third, and the sparks end at the last
}

// ---------- bench IV ----------
const F = E.FRAME, M = F.MM, WIDE = F.W * M, HIGH = F.AXIS * M, WALL = F.BOX * M, EDGE = F.WALL * M;
const lantern = '\\draw[body] (-13.5,-13) rectangle (-3.6,12);\\draw[body] (-12.4,12) -- (-11,16.4) -- (-6.2,16.4) -- (-4.8,12) -- cycle;\\draw[body] (-10.4,16.4) rectangle (-6.8,18.6);\\draw[body] (-14.3,-13) rectangle (-2.8,-15);\\draw[body] (-3.6,-6.4) rectangle (-1.7,6.4);\\draw[thin line] (-11.6,8.4) -- (-5.6,8.4) (-11.6,6.6) -- (-5.6,6.6) (-11.6,4.8) -- (-5.6,4.8);\\draw[line] (-8.6,-4.4) circle (2.5);\\draw[thin line] (-8.6,-4.4) circle (1);';
const boxSide = [[-EDGE - 0.8, -E.SLOT.hi], [-E.SLOT.lo, E.SLOT.lo], [E.SLOT.hi, EDGE + 0.8]].map(([a, b]) => `\\draw[draw=night,line width=0.4pt,fill=night] ${at(WALL, a)} rectangle ${at(WALL + 1.6, b)};`);
const frame = [`\\draw[line] ${at(0, -HIGH)} rectangle ${at(WIDE, HIGH)};`, `\\draw[draw=night,line width=0.7pt,dash pattern=on 6pt off 2pt on 1.4pt off 2pt] (0,0) -- ${at(WALL, 0)};`];
{   // The drawing frame at its true size. One small square is two millimetres
  const x0 = F.LEFT * M, x1 = F.RIGHT * M, grid = [], fine = q => q % 10 ? 'draw=edge!42,line width=0.2pt' : 'draw=edge!85,line width=0.35pt';
  for (let x = x0; x <= x1 + 1e-6; x++) if (x % 2 === 0) grid.push(line([[x, 0], [x, 36]], fine(x)));
  for (let y = 2; y <= 36; y += 2) grid.push(line([[x0, y], [x1, y]], fine(y)));
  draw('frame', [`\\fill[paper!55] ${at(0, -HIGH)} rectangle ${at(WALL, 0)};`, grid, frame, `\\draw[thin line,dash pattern=on 3pt off 2pt] ${at(0, F.BEAM * M)} -- ${at(WALL, F.BEAM * M)} ${at(0, -F.BEAM * M)} -- ${at(WALL, -F.BEAM * M)};`, boxSide,
    range(13, i => [line([[i * 10, -HIGH], [i * 10, -HIGH - 1.5]], 'draw=ink,line width=0.5pt'), label(i * 10, -HIGH - 2.3, i * 10, 'anchor=north')]), range(3, i => label(x0 - 1, i * 10 + 10, i * 10 + 10, 'anchor=east,fill=white,inner sep=0.4mm')),
    label(62, -10, 'The mirror of what you draw', 'text=edge'), label(1.2, -F.BEAM * M + 1, 'Beam', 'anchor=south west'), label(1.2, -1, 'Middle', 'anchor=north west'), label(WALL + 2.4, 31, 'Slot', 'anchor=west'), label(WALL + 2.4, -31, 'Slot', 'anchor=west'), label(WALL + 2.4, 0, 'Box', 'anchor=west'), lantern]);
}
{   // The ring that the box wants, at its true size, seen from the lantern
  const {lo, hi} = E.SLOT, dim = (R, a, text) => { const c = Math.cos(rad(a)), q = Math.sin(rad(a)); return [`\\draw[draw=edge,line width=0.5pt,-stealth] (0,0) -- ${at(R * c, R * q)};`, label(14.5 * c, 14.5 * q, text, 'fill=white,inner sep=0.8mm')]; };
  draw('ring', [`\\draw[body] (0,0) circle (${hi});`, `\\draw[draw=night,line width=0.7pt,fill=white] (0,0) circle (${lo});`, dim(lo, 152, `${lo} mm`), dim(hi, 28, `${hi} mm`), '\\draw[line] (-1.4,0) -- (1.4,0) (0,-1.4) -- (0,1.4);', label(0, -4, 'The middle', 'anchor=north')]);
}
{   // What she wanted, in her own pen. The glass is left out
  const P = [], y = 21;
  P.push(pen([[0, 0.2], [60, 0], [126, 0.2]], {step: 4}), box(4, 1.2, 15, 25), sides([[5.6, 26.4], [8, 31], [15, 31.1], [17.4, 26.4]], {step: 2}), box(9, 31.2, 5, 2.6), box(2.6, 0.2, 17.8, 1.2), box(19.2, y - 6, 2.6, 12), range(3, i => pen([[7, 23.4 - i * 1.7], [12.4, 23.3 - i * 1.7]], {w: 0.2, step: 2})), oval(11.4, 12.4, 3, 3));
  P.push([-5, -2.5, 0, 2.5, 5].map(d => pen([[22.6, y + d * 0.9], [44, y + d * 1.9]], {w: 0.18, step: 4, shake: 0.05})), pen([[49.6, 3.4], [49.6, 6.8]], {step: 1.4}), pen([[52, 3.4], [52, 6.8]], {step: 1.4}), box(45.4, 0.3, 11, 3), oval(50.8, y, 5.6, 14.6, {n: 20, step: 1.5}), oval(50.8, y, 4.7, 13.4, {n: 20, step: 1.5, w: 0.18}), `\\node[font=\\hand\\fontsize{25}{25}\\selectfont,text=bluepen,inner sep=0] at ${at(50.7, y)} {?};`);
  P.push(sides([[91, 0.3], [91, 37.6], [98.6, 40.6], [122, 40.4], [122, 2.6], [114.6, 0.3]]), sides([[91, 37.6], [114.6, 37.5], [122, 40.4]]), pen([[114.6, 37.5], [114.6, 0.3]], {step: 3}), oval(102.8, y - 1.4, 9.4, 12.4, {n: 22, step: 1.5}), oval(102.8, y - 1.4, 7, 9.6, {n: 20, step: 1.4}), range(11, i => { const a = rad(200 + i * 13), c = Math.cos(a), s = Math.sin(a); return pen([[102.8 + 7.3 * c, y - 1.4 + 9.9 * s], [102.8 + 9.1 * c, y - 1.4 + 12 * s]], {w: 0.17, step: 1, shake: 0}); }), sides([[101.4, 41], [103.2, 47.4], [114.8, 47.2], [113.4, 40.9]], {step: 2}), sides([[103.8, 42.2], [105, 46], [113, 45.9], [112, 42.1], [103.8, 42.2]], {step: 1.6, w: 0.2}));
  P.push([[11.2, 100.2, 10.4], [9.4, 98.4, 8.6]].map(([d, x, e]) => [pen([[57.2, y + d], [x, y - 1.4 + e + 0.6]], {w: 0.18, step: 4, shake: 0.05}), pen([[57.2, y - d], [x, y - 1.4 - e - 0.6]], {w: 0.18, step: 4, shake: 0.05})]));
  P.push(say(11.6, 38.6, 'Lantern'), say(50.8, 41.6, 'Your glass'), say(73.6, 25.8, 'A ring,'), say(73.6, 21, 'and nothing'), say(73.6, 16.2, 'in the middle'), say(125.6, 32, 'Slot', 'anchor=west'), arrow([[125, 31.4], [112.2, 26.2]]), say(117.6, 45, 'Window', 'anchor=west'));
  draw('wish', P);
}
// Glasses for the solution book. Every one is tried with the engine, and the readings beside it are the ones that the board in the game would show
const GLASSES = {
  A: [[[110, 0], [125, 0], [146, 67], [160, 122], [162, 157], [150, 178], [110, 178]]],
  front: [[[160, 0], [140, 0], [120, 55], [106, 110], [104, 155], [112, 178], [160, 178]]],
  two: [[[80, 0], [88, 0], [98, 60], [106, 120], [108, 175], [80, 175]], [[180, 0], [188, 0], [198, 60], [206, 120], [208, 178], [180, 178]]],
  burning: [[[110, 0], [170, 0], [160, 60], [145, 110], [120, 170], [110, 170]]],
  straight: [[[110, 0], [120, 0], [160, 175], [110, 175]]],
  slab: [[[110, 0], [160, 0], [160, 175], [110, 175]]]
}, WORKS = ['A', 'front', 'two'];
for (const [name, S] of Object.entries(GLASSES)) {
  if (Object.keys(E.faults(S)).length || !E.sound(S)) throw Error(`the glass ${name} cannot be ground`);
  const t = E.shine(S), q = E.shown(t); if (t.pass !== WORKS.includes(name)) throw Error(`the glass ${name} no longer does what the solution book says`);
  for (const k of ['radius', 'width', 'share']) val(`glass.${name}.${k}`, q[k]);
  val(`glass.${name}.corners`, S.map(P => P.map(p => `${r(p[0] * M, 1).toFixed(1)}, ${r(p[1] * M, 1).toFixed(1)}`).join('\\quad ')).join('\\par '));
  const inFrame = (a, b) => { let k = 1; if (b[0] > WIDE) k = Math.min(k, (WIDE - a[0]) / (b[0] - a[0])); if (b[0] < 0) k = Math.min(k, -a[0] / (b[0] - a[0])); if (Math.abs(b[1]) > HIGH) k = Math.min(k, (Math.sign(b[1]) * HIGH - a[1]) / (b[1] - a[1])); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
  const rays = t.rays.filter((_, i) => i % 26 < 2).map(x => { const P = x.pts.map(p => [p[0] * M, p[1] * M]); if (x.hit === null) P[P.length - 1] = inFrame(P[P.length - 2], P[P.length - 1]); return line(P, x.hit === null ? 'draw=edge!70,line width=0.3pt,dash pattern=on 2pt off 1.4pt' : 'draw=attend,line width=0.4pt'); });
  const solid = S.map(P => [1, -1].map(s => `\\draw[draw=night,line width=0.8pt,fill=edge!22] ${P.map(p => at(p[0] * M, s * p[1] * M)).join(' -- ')} -- cycle;`));
  draw(`glass.${name}`, [frame, solid, rays, boxSide, S.map(P => P.map(p => `\\fill[night] ${at(p[0] * M - 0.55, p[1] * M - 0.55)} rectangle ++(1.1,1.1);`))]);
}
keep('figures.tex', out);

process.exitCode = stale ? 1 : 0;
