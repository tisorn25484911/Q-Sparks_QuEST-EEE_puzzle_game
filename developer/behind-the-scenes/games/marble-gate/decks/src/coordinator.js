// The Marble Gate, edition 3.1: coordinator briefing. How the game works, the answers and how to run a session.
// Numbers come from the game's own engine, so the deck cannot drift from the build.
'use strict';
const fs = require('fs');
const pptxgen = require('pptxgenjs');
// applyTheme writes the deck's theme colours; it comes with the pptx skill. Point APPLY_THEME at it.
const {applyTheme} = require(process.env.APPLY_THEME || './apply_theme.js');
const {SW, SH, img, shot, marker, legend} = require('./common');
const SETTLE = JSON.parse(fs.readFileSync(__dirname + '/img/settle.json', 'utf8'));
const MG = require('path').join(__dirname, '..', '..', 'src') + '/';
global.DATA = JSON.parse(fs.readFileSync(MG + 'fixture-data.json', 'utf8'));
DATA.encoding = JSON.parse(fs.readFileSync(MG + 'encoding.json', 'utf8'));
const E = require(MG + 'engine.js'), MOL = DATA.molecules;
const neg = x => (x < 0 ? '−' : '') + Math.abs(x).toFixed(1);
const num = n => n.toLocaleString('en-GB');

const THEME = {
  name: 'Marble Gate Paper',
  headFontFace: 'Century Schoolbook',
  bodyFontFace: 'Calibri',
  colors: {
    dk1: '222A31', lt1: 'FFFFFF', dk2: '22313F', lt2: 'ECEEE8',
    accent1: '2F7D6D', accent2: '9CCBBE', accent3: 'D2A04A', accent4: 'A58156', accent5: '56626C', accent6: 'DCE1DA',
    hlink: '2F7D6D', folHlink: '56626C'
  }
};
const HEX = {rule: 'DCE1DA', ink: '222A31', verd: '2F7D6D', ochre: 'D2A04A', bronze: 'A58156', slate: '56626C', night: '22313F'};

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE';
pres.title = 'The Marble Gate: coordinator briefing';
pres.subject = 'How the game works, the answers and how to run a session, edition 3.1';
pres.author = 'QuEST@EEE';
pres.company = 'QuEST@EEE';
pres.theme = {headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace};
const C = pres.SchemeColor;
const SERIF = '+mj-lt';
const ON_LIGHT = {label: C.text1, text: C.accent5};

pres.defineSlideMaster({
  title: 'C_TITLE',
  background: {color: C.text2},
  objects: [
    {placeholder: {options: {name: 'title', type: 'title', x: 0.7, y: 1.9, w: 6.0, h: 1.75, fontSize: 54, bold: true, color: C.background1, align: 'left', valign: 'bottom', margin: 0}, text: ''}},
    {placeholder: {options: {name: 'body', type: 'body', x: 0.7, y: 3.8, w: 6.0, h: 0.8, fontSize: 26, italic: true, color: C.accent2, align: 'left', valign: 'top', margin: 0}, text: ''}}
  ]
});
pres.defineSlideMaster({
  title: 'C_SECTION',
  background: {color: C.text2},
  objects: [
    {placeholder: {options: {name: 'title', type: 'title', x: 0.8, y: 2.55, w: 11.7, h: 1.2, fontSize: 44, bold: true, color: C.background1, align: 'left', valign: 'bottom', margin: 0}, text: ''}},
    {placeholder: {options: {name: 'body', type: 'body', x: 0.8, y: 3.9, w: 11.7, h: 0.7, fontSize: 20, color: C.accent2, align: 'left', valign: 'top', margin: 0}, text: ''}},
    {text: {text: 'The Marble Gate, coordinator briefing', options: {x: 0.6, y: 7.0, w: 6, h: 0.3, fontSize: 11, color: C.accent6, margin: 0}}}
  ],
  slideNumber: {x: 12.15, y: 7.0, w: 0.6, h: 0.3, fontSize: 11, color: 'DCE1DA', align: 'right'}
});
pres.defineSlideMaster({
  title: 'C_CONTENT',
  background: {color: C.background1},
  objects: [
    {placeholder: {options: {name: 'title', type: 'title', x: 0.6, y: 0.36, w: 12.1, h: 0.85, fontSize: 32, bold: true, color: C.text1, align: 'left', valign: 'middle', margin: 0}, text: ''}},
    {text: {text: 'The Marble Gate, coordinator briefing', options: {x: 0.6, y: 7.0, w: 6, h: 0.3, fontSize: 11, color: C.accent5, margin: 0}}}
  ],
  slideNumber: {x: 12.15, y: 7.0, w: 0.6, h: 0.3, fontSize: 11, color: '56626C', align: 'right'}
});

const text = (s, t, o) => s.addText(t, Object.assign({isTextBox: true, margin: 0, valign: 'top'}, o));
const card = (s, x, y, w, h, fill, name, radius = 0.06) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, {x, y, w, h, rectRadius: radius, fill: {color: fill}, line: {color: fill, width: 0.5}, objectName: name});
const chevron = (s, x, y, name) => s.addShape(pres.shapes.CHEVRON, {x, y, w: 0.22, h: 0.3, fill: {color: C.accent3}, line: {color: C.accent3, width: 0}, objectName: name});
const section = (title, body, notes) => {
  pres.addSection({title});
  const s = pres.addSlide({masterName: 'C_SECTION', sectionTitle: title});
  s.addText(title, {placeholder: 'title'});
  s.addText(body, {placeholder: 'body'});
  s.addNotes(notes);
  return s;
};
const content = (sec, title) => { const s = pres.addSlide({masterName: 'C_CONTENT', sectionTitle: sec}); s.addText(title, {placeholder: 'title'}); return s; };
const head = t => ({text: t, options: {bold: true, color: C.background1, fill: {color: C.accent1}}});
const cell = (t, i, o = {}) => ({text: t, options: Object.assign({color: C.text1, fill: {color: i % 2 ? C.background1 : C.background2}}, o)});
const TBL = {fontSize: 14, valign: 'middle', margin: [0.04, 0.1, 0.04, 0.12], border: {type: 'solid', pt: 0.75, color: HEX.rule}};
const strip = (s, steps, y, name) => steps.forEach((t, i) => {
  const n = steps.length, gap = 0.38, w = (12.1 - gap * (n - 1)) / n, x = 0.6 + i * (w + gap);
  card(s, x, y, w, 0.8, C.background2, `${name} ${i + 1}`);
  text(s, t, {x: x + 0.12, y, w: w - 0.24, h: 0.8, fontSize: 15, bold: true, color: C.text1, valign: 'middle', align: 'center', objectName: `${name} ${i + 1} text`});
  if (i < n - 1) chevron(s, x + w + 0.08, y + 0.25, `${name} arrow ${i + 1}`);
});

// numbers from the engine
const bonds = MOL.map(f => E.bondBits(f.mask));
const runs = MOL.map((f, i) => [0, 1, 2, 3].map(k => E.runValue(i, k)));
const avgs = MOL.map((f, i) => E.average(i));
const Q = {...E.ARC.conditions}, g40 = E.groverModel(Q, 40), best = E.bestTurns(g40);
const sumBits = E.bondSum().toString(2);
const SEAL = E.SEAL, KEY = E.trueKey(), sealWords = SEAL.words.map(w => [...w].map(x => KEY[x]).join(''));

// 1. Title
pres.addSection({title: 'Overview'});
let s = pres.addSlide({masterName: 'C_TITLE', sectionTitle: 'Overview'});
s.addImage({path: img('finale_title.jpg'), x: SW - 6.233, y: 0, w: 6.233, h: SH, altText: 'The ending: a liquid-metal capsule above a marble pillar, beside the scientist’s hologram', objectName: 'Ending'});
s.addShape(pres.shapes.ROUNDED_RECTANGLE, {x: 0.7, y: 0.6, w: 1.75, h: 1.0, rectRadius: 0.1, fill: {color: '000000'}, line: {color: '3E5365', width: 0.75}, objectName: 'Logo badge'});
s.addImage({path: img('logo_dark.png'), x: 0.76, y: 0.64, w: 1.63, h: 0.92, altText: 'QuEST@EEE logo', objectName: 'Logo'});
s.addText('The Marble Gate', {placeholder: 'title'});
s.addText('Coordinator briefing', {placeholder: 'body'});
text(s, 'Edition 3.1, 19 December 2026', {x: 0.7, y: 4.75, w: 6, h: 0.4, fontSize: 16, color: C.accent6, objectName: 'Edition'});
text(s, 'QuEST@EEE, Quantum City Recovery', {x: 0.7, y: 5.15, w: 6, h: 0.4, fontSize: 16, color: C.accent6, objectName: 'Organiser'});
text(s, 'Contains every answer. Keep it away from players.', {x: 0.7, y: 6.45, w: 6, h: 0.4, fontSize: 14, bold: true, color: C.accent3, objectName: 'Warning'});
text(s, 'Hologram head adapted from “Infinite, 3D Head Scan” by Lee Perry-Smith, CC BY 3.0', {x: SW - 6.233 + 0.25, y: SH - 0.42, w: 5.8, h: 0.3, fontSize: 10, color: 'B9C6CE', align: 'right', objectName: 'Image credit'});
s.addNotes('This deck is for coordinators and facilitators only. It explains how the game works, gives every answer and covers how to run a session. Players get the separate crew briefing deck, which has no answers.');

// 2. At a glance
s = content('Overview', 'The game at a glance');
[['6 to 8', 'players, working in pairs'], ['45', 'minutes on the mission clock'], ['3', 'rooms, each opening the next'], ['2', 'quantum methods: phase estimation and Grover search']].forEach(([n, l], i) => {
  const x = 0.6 + i * 3.08, y = 1.45, w = 2.85, h = 1.85;
  card(s, x, y, w, h, C.background2, `Stat ${i + 1}`);
  text(s, n, {x: x + 0.25, y: y + 0.2, w: w - 0.5, h: 0.85, fontFace: SERIF, fontSize: 44, bold: true, color: C.accent1, objectName: `Stat ${i + 1} figure`});
  text(s, l, {x: x + 0.25, y: y + 1.08, w: w - 0.5, h: 0.7, fontSize: 15, color: C.text1, objectName: `Stat ${i + 1} label`});
});
text(s, 'A session, start to finish', {x: 0.6, y: 3.75, w: 8, h: 0.4, fontSize: 18, bold: true, color: C.text1, objectName: 'Flow heading'});
const flow = [['Briefing', 'Story and screen tour, about 5 minutes', C.background2], ['Laboratory', 'Lamps 001001, four averages, dials 3725', C.text2], ['Hall of signs', `ΗΛΙΟΣ, ΥΔΩΡ, seal ${SEAL.seal}; 40 qubits, ${num(best)} turns`, C.text2], ['Inner door', 'ΑΣΠΙΣ, SHIELD, keypad 744353', C.text2], ['Debrief', 'Four questions, about 10 minutes', C.background2]];
flow.forEach(([name, body, fill], i) => {
  const x = 0.6 + i * 2.5, y = 4.3, w = 2.14, h = 2.25, dark = fill === C.text2;
  card(s, x, y, w, h, fill, `Step ${i + 1}`);
  text(s, name, {x: x + 0.2, y: y + 0.22, w: w - 0.4, h: 0.75, fontSize: 18, bold: true, color: dark ? C.background1 : C.text1, objectName: `Step ${i + 1} name`});
  text(s, body, {x: x + 0.2, y: y + 1.0, w: w - 0.4, h: 1.1, fontSize: 15, color: dark ? C.accent6 : C.accent5, objectName: `Step ${i + 1} detail`});
  if (i < 4) chevron(s, x + w + 0.07, y + h / 2 - 0.15, `Arrow ${i + 1}`);
});
s.addNotes('Six to eight players, forty-five minutes on the mission clock, three rooms and two quantum methods. Around the mission you add about five minutes of briefing and ten of debrief, so plan for about an hour per team.');

// 2b. The story
s = content('Overview', 'The story in brief');
[
  ['2078', 'War begins between humanity and the Engineered, artificial beings, on a colony world far from the Sun.'],
  ['2100', 'Listening posts pick up a coded signal repeating from Earth, which no one has called home for a generation.'],
  ['2102', 'The scouts of the Wayfarer land in the ruins. The signal leads to a sealed laboratory, where a code is hidden in four molecules.'],
  ['The hall', 'Beyond the marble doorway, signs that look like an ancient alphabet spell nothing anyone aboard can read.'],
  ['The end', 'A capsule of liquid metal rises from a pillar, and the hologram of the scientist who made the Engineered, recorded in 2077, explains why.']
].forEach(([k, t], i) => {
  const y = 1.45 + i * 1.04;
  text(s, k, {x: 0.6, y, w: 1.45, h: 0.5, fontFace: SERIF, fontSize: 20, bold: true, color: C.accent1, objectName: `Beat ${i + 1} key`});
  text(s, t, {x: 2.1, y: y + 0.03, w: 5.15, h: 0.95, fontSize: 15, color: C.text1, objectName: `Beat ${i + 1}`});
});
const fw = shot(s, 'finale_wide.jpg', 7.7, 1.45, 5.05, 2.85, {alt: 'The ending in 3D: the liquid-metal capsule above the pillar, and the hologram'});
text(s, 'His message: the capsule holds the part that makes a mind kind. In the race to sell the Engineered, their makers lost control of them. They learn from our machines and records and pass over anything ancient, so he hid the codes where they could not leak to them: the first inside four molecules, the second in ancient Greek written in signs of his own.', {x: 7.7, y: fw.y + fw.h + 0.2, w: 5.05, h: 2.3, fontSize: 14, color: C.accent5, objectName: 'Message'});
text(s, 'Hologram head adapted from a scan by Lee Perry-Smith, CC BY 3.0.', {x: 7.7, y: 6.62, w: 5.05, h: 0.28, fontSize: 10, color: C.accent5, objectName: 'Image credit'});
s.addNotes('The crew hears only the dispatch at the start. The laboratory text says a code is hidden in the molecules; before the ending only the second hint on the wall words names Greek, and nothing explains the signs. The dispatch, the laboratory, the hall of signs and the ending are drawn live in 3D on machines with WebGL 2; elsewhere the game plays films of the same scenes. The dispatch screen ends with a build line, so you can tell an old copy of the file from the current one. In the laboratory, players can drag a capsule to turn its molecule and click it to look closer; this changes nothing in the puzzles.');

// 3. Learning goals
s = content('Overview', 'What players should leave with');
[
  ['Precision costs qubits', 'Each extra phase qubit halves the gap between readings and doubles the longest evolution. The lab code needs 25 to 29 qubits.', 'Where: the estimator in the lab'],
  ['Quantum needs a classical start', 'The estimator builds its state around the optimiser’s average. Single classical runs scatter too widely; their average is close enough.', 'Where: the bench’s state preparation'],
  ['Approximation is not measurement', 'The optimiser never falls below the floor and lands tenths of a GU apart, far too coarse to show the code.', 'Where: the optimiser in the lab'],
  ['Search with no structure left', `The ordered roll falls to ten looks. The archive, with no order, takes fifteen hours record by record, or about ${num(best)} turns of Grover’s machine.`, 'Where: the keepers’ roll and the archive terminal']
].forEach(([t, b, w], i) => {
  const x = 0.6 + (i % 2) * 6.2, y = 1.45 + Math.floor(i / 2) * 2.7, cw = 5.9, ch = 2.45;
  card(s, x, y, cw, ch, C.background2, `Goal ${i + 1}`);
  text(s, t, {x: x + 0.3, y: y + 0.25, w: cw - 0.6, h: 0.5, fontFace: SERIF, fontSize: 20, bold: true, color: C.text1, objectName: `Goal ${i + 1} title`});
  text(s, b, {x: x + 0.3, y: y + 0.85, w: cw - 0.6, h: 1.0, fontSize: 15, color: C.accent5, objectName: `Goal ${i + 1} body`});
  text(s, w, {x: x + 0.3, y: y + 1.9, w: cw - 0.6, h: 0.4, fontSize: 14, bold: true, color: C.accent1, objectName: `Goal ${i + 1} where`});
});
s.addNotes('These four ideas are what the debrief should land. The game never states them; players meet each one through a choice they make. The lab shows where quantum computing helps and what it needs; the archive shows when a quadratic speed-up matters.');

// 4. Before the event
section('Before the event', 'The kit, printing and the room', 'What to prepare before the first team arrives.');

// 5. Kit
s = content('Before the event', 'What is in the kit');
const kit = [
  ['marble-gate.html', 'Players', 'The game. Rooms unlock as they are earned. Runs offline in any modern browser; the dispatch, laboratory, hall and ending are drawn in 3D where WebGL 2 is available, and play as films elsewhere.'],
  ['marble-gate-inspector.html', 'You', 'Every room open, answers on demand, either lab code, any moment set up, the props printed.'],
  ['marble-gate-props.pdf', 'Players', 'Nine A4 pages per team. Each survey sheet carries one line of the lamp verse; pages 6 to 8 stay sealed until the marble doorway opens, and page 9, the keeper’s notebook page, waits until the keeper’s lock box opens.'],
  ['marble-gate-crew-briefing.pptx', 'Players', 'The story and a tour of the screen, with no answers. About five minutes.'],
  ['This deck', 'You', 'How the game works, the answers and how to run a session.'],
  ['marble-gate-coordinator-manual.pdf', 'You', 'A printable manual: every answer, all hints, what to ask when a team is stuck, screen messages and a one-page answer card.'],
  ['HANDOFF.md and the kit zip', 'You', 'Full answers, the model behind each puzzle, the tests and the source.']
];
s.addTable([[head('File'), head('For'), head('What it does')], ...kit.map((r, i) => [cell(r[0], i, {bold: true}), cell(r[1], i), cell(r[2], i)])], Object.assign({x: 0.6, y: 1.5, w: 12.1, colW: [3.6, 1.3, 7.2], rowH: 0.62, objectName: 'Kit'}, TBL));
s.addNotes('Everything runs from local files with no network. Use the player build on the screen the crew sees and keep the inspector build for yourself.');

// 6. Set up the room
s = content('Before the event', 'Set up the room');
[
  'One laptop on a projector, or one device per pair. No network is needed.',
  'Open marble-gate.html and leave it on the dispatch screen.',
  'Print one props set per team. Seal pages 6 to 8 in an envelope, and keep page 9 apart.',
  'Seat the crew in pairs and give each pair its own survey sheet.',
  'Run the crew briefing deck, about five minutes.',
  'Between teams, press Pause, then Reset for a new team.'
].forEach((t, i) => {
  const y = 1.5 + i * 0.84;
  marker(pres, s, i + 1, 0.8, y + 0.2, 0.36, C);
  text(s, t, {x: 1.2, y: y + 0.02, w: 5.6, h: 0.7, fontSize: 17, color: C.text1, objectName: `Step ${i + 1}`});
});
const ds = shot(s, 'p_dispatch.jpg', 7.2, 1.5, 5.55, 3.6, {alt: 'The dispatch screen players see first'});
text(s, 'What players see first: the dispatch and the Start the mission button. Earth imagery: Solar System Scope, CC BY 4.0.', {x: 7.2, y: ds.y + ds.h + 0.2, w: 5.55, h: 0.7, fontSize: 14, color: C.accent5, objectName: 'Dispatch caption'});
s.addNotes('Hand one survey sheet to each pair: the four lines of the lamp verse are split across them, so the pairs have to talk. Reset through the Pause dialog; the page saves its state when it closes, so clearing storage alone can bring the last team back.');

// 7. Running the mission
section('Running the mission', 'Room by room, with the answers', 'The timings, then each room in turn.');

// 8. Run of show
s = content('Running the mission', 'Run of show');
const blocks = [['Briefing', 0, 5, C.background2], ['Laboratory', 5, 23, C.text2], ['Hall', 23, 40, C.text2], ['Door', 40, 47, C.text2], ['Debrief', 47, 57, C.background2]];
const X = m => 0.6 + m / 60 * 12.1;
blocks.forEach(([name, a, b, fill]) => {
  const dark = fill === C.text2;
  card(s, X(a) + 0.03, 1.55, X(b) - X(a) - 0.06, 1.05, fill, `Block ${name}`, 0.04);
  text(s, name, {x: X(a) + 0.15, y: 1.6, w: X(b) - X(a) - 0.3, h: 0.5, fontSize: X(b) - X(a) < 1.3 ? 13 : 16, bold: true, color: dark ? C.background1 : C.text1, valign: 'middle', objectName: `Block ${name} name`});
  text(s, `${b - a} min`, {x: X(a) + 0.15, y: 2.05, w: X(b) - X(a) - 0.3, h: 0.4, fontSize: 14, color: dark ? C.accent6 : C.accent5, objectName: `Block ${name} length`});
});
for (let m = 0; m <= 60; m += 5) text(s, String(m), {x: X(m) - 0.3, y: 2.72, w: 0.6, h: 0.3, fontSize: 12, color: C.accent5, align: 'center', objectName: `Tick ${m}`});
text(s, 'minutes', {x: X(60) - 1.2, y: 3.02, w: 1.2, h: 0.3, fontSize: 12, color: C.accent5, align: 'right', objectName: 'Tick unit'});
s.addTable([
  ['Briefing', 'Run the crew briefing deck. Hand out props pages 1 to 5, one survey sheet per pair.'],
  ['Laboratory, about 18 minutes', 'Watch whether pairs pool their verse lines, and which qubit counts teams try. Never suggest one.'],
  ['Hall of signs, about 17 minutes', 'Open the envelope (pages 6 to 8) as soon as the marble doorway opens. Hand over page 9 once the keeper’s lock box opens.'],
  ['Inner door, about 7 minutes', 'Watch for the torch read as rho (Ρ). Say nothing about the lintel’s meaning.'],
  ['Debrief, about 10 minutes', 'Four questions, and keep the physics honest.']
].map((r, i) => [cell(r[0], i, {bold: true}), cell(r[1], i)]), Object.assign({x: 0.6, y: 3.55, w: 12.1, colW: [4.0, 8.1], rowH: 0.56, objectName: 'Jobs'}, TBL));
s.addNotes('The room timings are targets, and teams vary. A team that is quick in the lab often spends longer in the archive. The keeper’s seal adds about five minutes to the hall, and the mission clock has five more minutes for it. Page 9 shows Greek letters, so it must not reach the crew before the keeper’s lock box opens, which needs both walls’ words right and the locked machine tried.');

// 9. Room I: two codes
s = content('Running the mission', 'Room I: two codes open the estimator');
strip(s, ['Read the scans', 'Run the optimiser', 'Average the runs', 'Light the lamps', 'Prepare each sample'], 1.4, 'Code step');
s.addTable([[head('Sample'), head('Bond row'), head('First four optimiser runs'), head('Average'), head('Accepted')], ...MOL.map((f, i) => [
  cell(f.id, i, {bold: true}), cell(bonds[i], i), cell(runs[i].map(neg).join(', '), i), cell(neg(avgs[i]), i, {bold: true}), cell(`${neg(avgs[i] - E.TOL)} to ${neg(avgs[i] + E.TOL)}`, i)
])], Object.assign({x: 0.6, y: 2.5, w: 9.1, colW: [0.95, 1.3, 3.5, 1.25, 2.1], rowH: 0.55, objectName: 'Code answers'}, TBL));
card(s, 0.6, 5.45, 9.1, 1.25, C.background2, 'Lamp sum');
text(s, [
  {text: `${bonds.join(' + ')} = ${sumBits}`, options: {bold: true, fontSize: 17, color: C.text1, breakLine: true}},
  {text: 'Bond rows: intact 1, weakened 0, coupling 1 on the left. The lamps keep the last six digits: 001001, lamps 3 and 6 lit.', options: {fontSize: 14, color: C.accent5}}
], {x: 0.85, y: 5.55, w: 8.6, h: 1.05, valign: 'middle', objectName: 'Lamp sum text'});
const bg = shot(s, 'c_bench_gate.png', 10.05, 2.5, 2.7, 4.2, {alt: 'The locked bench in the inspector, with the lamp code shown'});
s.addNotes(`Each survey carries one line of the lamp verse: lit where a bond holds; the first coupling on the left; add the four rows in twos; the door keeps six lamps counted from the right. The likely wrong guess is the first six digits, ${sumBits.slice(0, 6)}. For each sample, the mean of the first one to three optimiser runs is refused and the mean of four or more is accepted. Wrong lamps or a refused energy each add 15 seconds.`);

// 10. Room I: dials
s = content('Running the mission', 'Room I: the dials');
strip(s, ['Raise the qubits', 'Watch the difference settle', 'File the certificate', 'Set the dial'], 1.4, 'Dial step');
const lab = MOL.map((f, i) => [f.id, f.name, f.mask.map(v => (v ? 'W' : 'I')).join(' '), D8(f.reference), D8(E.floorEnergy(i)), (DATA.encoding.samples[f.id].drift).toFixed(8), String(f.digit), String(DATA.encoding.samples[f.id].qubits)]);
function D8(x) { return (x < 0 ? '−' : '') + Math.abs(x).toFixed(8); }
s.addTable([[head('Sample'), head('Framework'), head('Couplings 1 to 6'), head('Approved, GU'), head('Floor, GU'), head('Drift, GU'), head('Dial'), head('Qubits')], ...lab.map((r, i) => r.map((v, j) => cell(v, i, {bold: j === 0 || j === 6, align: j >= 3 ? 'right' : 'left'})))], Object.assign({x: 0.6, y: 2.55, w: 12.1, colW: [0.95, 1.8, 2.05, 1.95, 1.95, 1.55, 0.8, 1.05], rowH: 0.56, objectName: 'Lab answers'}, TBL));
text(s, [
  {text: 'Code 3725, in tray order. Qubits: the smallest count from which the most frequent reading gives the right dial at every higher count.', options: {breakLine: true}},
  {text: 'A dial catches only when its certificate is an estimator reading on the right framework with at least those qubits. Optimiser certificates, and B’s false 8 from 25 to 28 qubits, never hold.'}
], {x: 0.6, y: 5.55, w: 12.1, h: 1.2, fontSize: 14, color: C.accent5, paraSpaceAfter: 6, objectName: 'Lab note'});
s.addNotes('The surveyed couplings are weakened by only a few parts per million, so each sample sits a tiny drift above its approved energy. The dial is that drift rounded to one significant figure. The lock now checks the certificate behind each dial, so the code cannot be guessed from the night log or brute forced with optimiser certificates.');

// 11. The decimals
s = content('Running the mission', 'The code sits in the decimals');
const series = ['A', 'B', 'C', 'D'].map(id => ({name: `Sample ${id}`, labels: SETTLE.t.map(String), values: SETTLE.series[id]}));
s.addChart(pres.charts.LINE, series, {
  x: 0.5, y: 1.35, w: 7.9, h: 5.45, objectName: 'Settling chart',
  showTitle: true, title: 'Gap between the most frequent reading and the approved energy, GU', titleFontSize: 14, titleColor: HEX.ink, titleFontFace: '+mn-lt',
  chartColors: [HEX.verd, HEX.ochre, HEX.night, HEX.bronze], lineSize: 2, lineDataSymbol: 'circle', lineDataSymbolSize: 6,
  valAxisLogScaleBase: 10, valAxisMinVal: 0.000001, valAxisMaxVal: 0.01, valAxisLabelFormatCode: '0.######', valAxisLabelFontSize: 12, valAxisLabelColor: HEX.slate, valAxisLabelFontFace: '+mn-lt',
  catAxisLabelFontSize: 12, catAxisLabelColor: HEX.slate, catAxisLabelFontFace: '+mn-lt', showCatAxisTitle: true, catAxisTitle: 'Phase qubits', catAxisTitleFontSize: 12, catAxisTitleColor: HEX.slate,
  valGridLine: {color: HEX.rule, size: 0.75}, catGridLine: {style: 'none'},
  showLegend: true, legendPos: 'b', legendFontSize: 13, legendFontFace: '+mn-lt', legendColor: HEX.ink
});
[
  ['The rule', 'Distance from the approved energy, rounded to one significant figure: A 3, B 7, C 2, D 5.'],
  ['The search', 'Below the threshold the reading’s own spacing swamps the drift. Each line flattens once the register is fine enough.'],
  ['The false plateau', 'B reads a steady 8 from 25 to 28 qubits, then settles on 7 at 29.'],
  ['The cost', 'Free below 26 qubits, then doubling: 1 s at 26, 8 s at 29, 17 minutes at 36.']
].forEach(([l, t], i) => text(s, [{text: l, options: {bold: true, fontSize: 16, color: C.text1, breakLine: true}}, {text: t, options: {fontSize: 14, color: C.accent5}}], {x: 8.75, y: 1.5 + i * 1.32, w: 4.0, h: 1.2, objectName: `Decimals note ${i + 1}`}));
s.addNotes('Each line is the difference between the most frequent estimator reading and the approved energy, as a team would read it off the screen, from the prepared state. While the register is coarse the line jumps about; once the reading spacing is finer than the drift it flattens at the drift. Nobody tells the team where that happens.');

// 12. Two services
s = content('Running the mission', 'Two services, no instructions');
[
  ['Classical optimiser', [['Shows', 'Its energy over 60 steps from a random start, to 0.1 GU.'], ['Behaves', 'Lands somewhere different each run; four or more runs average to within 0.2 GU.'], ['Costs', '5 seconds a run.'], ['Role', 'Its average opens each sample’s state preparation. It never shows the code.']]],
  ['Quantum estimator', [['Shows', '1,000 readings, 1024 ÷ 2^qubits GU apart, from the prepared state.'], ['Opens', 'Six lamps once, then a trial energy for each sample.'], ['Costs', 'Free below 26 qubits, then doubling with each qubit.'], ['Trap', 'Filing a coarse reading, or stopping at the first difference.']]]
].forEach(([name, rows], i) => {
  const x = 0.6 + i * 6.2, y = 1.45, w = 5.9, h = 3.95;
  card(s, x, y, w, h, C.background2, `${name} card`);
  text(s, name, {x: x + 0.3, y: y + 0.22, w: w - 0.6, h: 0.5, fontFace: SERIF, fontSize: 21, bold: true, color: C.text1, objectName: `${name} title`});
  rows.forEach(([l, t], j) => {
    text(s, l, {x: x + 0.3, y: y + 0.9 + j * 0.74, w: 1.15, h: 0.6, fontSize: 15, bold: true, color: C.accent1, objectName: `${name} ${l} label`});
    text(s, t, {x: x + 1.45, y: y + 0.9 + j * 0.74, w: w - 1.75, h: 0.7, fontSize: 15, color: C.text1, objectName: `${name} ${l}`});
  });
});
s.addShape(pres.shapes.ROUNDED_RECTANGLE, {x: 0.6, y: 5.7, w: 12.1, h: 0.9, rectRadius: 0.06, fill: {color: C.accent3, transparency: 72}, line: {color: C.accent3, width: 1}, objectName: 'Rule card'});
text(s, 'Never tell a team which service to trust, what the trial energy is for or how many qubits to try.', {x: 0.9, y: 5.7, w: 11.5, h: 0.9, fontSize: 18, bold: true, color: C.text1, valign: 'middle', objectName: 'Rule'});
s.addNotes('The services carry one-line plates only: the harbour’s old backup and the city’s civic service. The estimator’s preparation plate says only that it builds its start state around an energy you give it. Working out that the optimiser’s average is that energy is the point of the step.');

// 13. Success on the estimator
s = content('Running the mission', 'What success looks like on the estimator');
const est = shot(s, 'c_estimator_25.png', 0.6, 1.4, 7.9, 5.35, {alt: 'Sample A at 25 qubits: the selected reading beside the approved line in the close-up'});
const EB = est.box;
[[1, EB.close[0] + EB.close[2] - 30, EB.close[1] + 34], [2, EB.close[0] + 100, EB.close[1] + 70], [3, EB.cap[0] + 540, EB.cap[1] + EB.cap[3] / 2], [4, EB.stepper[0] + EB.stepper[2] / 2, EB.stepper[1] - 14]].forEach(([n, cx, cy]) => { const q = est.at(cx, cy); marker(pres, s, n, q.x, q.y, 0.3, C); });
legend(pres, s, [
  {label: 'Selected reading', text: '−290.519135 GU, sample A at 25 qubits, from the prepared state.'},
  {label: 'Approved energy', text: '−290.51916068 GU, the dashed line, now outside the shaded width of one reading.'},
  {label: 'The difference', text: '0.0000257 GU, which rounds to 3 at one significant figure.'},
  {label: 'Check it holds', text: 'At 24 qubits sample A reads −290.519104, which gives 6. From 25 upwards it stays at 3.'}
], 8.95, 1.5, 3.8, C, ON_LIGHT, {rowH: 1.05, gap: 0.16});
s.addNotes('This is the moment the lab is built around: the reading has pulled away from the approved line, beyond the shaded band that marks one reading’s width, and the gap stays put as qubits are added.');

// 14a. Room II in 3D
s = content('Running the mission', 'Room II: the hall in 3D');
const h3 = shot(s, 'p_hall3d.jpg', 0.6, 1.45, 8.3, 4.2, {alt: 'The hall in 3D after the way in, with a scanner tab on each piece'});
const hc = shot(s, 'p_hall3d_close.jpg', 9.2, 1.45, 3.55, 2.0, {alt: 'The scanner’s close look at wall A'});
text(s, 'A close look: the scanner’s reading, Full view and Back.', {x: 9.2, y: hc.y + hc.h + 0.12, w: 3.55, h: 0.7, fontSize: 13, color: C.accent5, objectName: 'Close look caption'});
[
  ['The way in', 'The doorway’s camera move carries on into the hall, looks left and right, then rests. It plays once; Skip or Esc ends it.'],
  ['Scanner tabs', 'Each piece has a tab with its name and material. Tapping a piece or its tab moves in and shows a reading that never translates.'],
  ['Below the view', 'Every piece is laid out full size, then the archive terminal. All the work happens there.']
].forEach(([l, t], i) => text(s, [{text: l, options: {bold: true, fontSize: 15, color: C.text1, breakLine: true}}, {text: t, options: {fontSize: 13, color: C.accent5}}], {x: 0.6 + i * 2.8, y: h3.y + h3.h + 0.2, w: 2.62, h: 1.35, objectName: `Hall 3D ${i + 1}`}));
text(s, [{text: 'Rehearse it', options: {bold: true, fontSize: 15, color: C.text1, breakLine: true}}, {text: 'The desk’s Replay the way in starts the walk again. Without WebGL 2 the hall plays a film of the same walk, then stills of each close look.', options: {fontSize: 13, color: C.accent5}}], {x: 9.2, y: 4.35, w: 3.55, h: 1.6, objectName: 'Hall 3D rehearse'});
s.addNotes('The hall is drawn live in 3D on machines with WebGL 2. The view continues from the laboratory’s doorway, walks through it, looks at wall A and wall B, and rests where every piece can be seen. Each scanner tab gives a name, a material and a count, never a meaning. The 3D view is for looking: the walls’ words, the pass, the keeper’s seal, the sample words and Grover’s machine are all worked in the terminal below it.');

// 14. Room II: the terminal, step by step
s = content('Running the mission', 'Room II: the terminal, step by step');
s.addTable([[head('Step'), head('What the screen asks'), head('Answer'), head('Where players find it')], ...[
  ['1. The walls', 'Name what the two walls name.', 'ΗΛΙΟΣ, ΥΔΩΡ', 'The riddles give sun and water, in Greek, one letter under each sign. A wrong word is named, at no cost.'],
  ['2. The machine wakes', 'Record by record, or Grover’s machine, which is locked.', '2⁴⁰ records', 'A pass of 30 seconds reports the size. Trying the locked machine opens the keeper’s lock box.'],
  ['3. The keeper’s seal', 'Try the locked machine: its lock box sets out three steps.', `${SEAL.keeper}, entry ${SEAL.place}, seal ${SEAL.seal}`, 'His square and the roll’s drawer, in the lock box and on page 9.'],
  ['4. Grover’s machine', 'Two sample words, of three signs and four.', 'torch, waves, hook; fork, eye, spindle, eye', 'The plaster copies, never named. Copy C is mirrored: read from the right, hook and waves turned back.']
].map((r, i) => [cell(r[0], i, {bold: true}), cell(r[1], i), cell(r[2], i, {bold: true, color: C.accent1}), cell(r[3], i)])], Object.assign({x: 0.6, y: 1.45, w: 12.1, colW: [2.05, 3.05, 2.6, 4.4], rowH: 0.6, fontSize: 12, objectName: 'Hall steps'}, TBL));
[
  ['Record by record', `30 seconds. Reports ${num(E.HALL)} records at ten million a second: 15 hours 16 minutes expected, and under 1% in the time left.`],
  ['Grover’s machine', `Opens to the keeper’s seal and runs once both sample words are filled. 40 register qubits and about ${num(best)} turns find the record almost surely, for 1 min 37 s.`],
  ['What can go wrong', 'Copy C entered as it looks leaves the lean flat. Fewer than 40 qubits cannot reach the record. Too many turns lower the chance again.']
].forEach(([l, t], i) => {
  const x = 0.6 + i * 4.1, y = 5.0, w = 3.85, h = 1.8;
  card(s, x, y, w, h, C.background2, `${l} card`);
  text(s, l, {x: x + 0.25, y: y + 0.16, w: w - 0.5, h: 0.4, fontSize: 17, bold: true, color: C.accent1, objectName: `${l} title`});
  text(s, t, {x: x + 0.25, y: y + 0.58, w: w - 0.5, h: 1.2, fontSize: 13.5, color: C.text1, objectName: `${l} text`});
});
s.addNotes('The hall’s introduction gives the reason for the search: the door’s word has two signs, the torch and the eye, that no wall teaches, and the maker’s record sets the hall’s carved words beside their letters. Each step tells the crew where the last one led. The walls wake the terminal; the terminal explains that the archive lost its index, the catalogue of which shelf holds each record, and that Grover’s machine is locked; the keeper’s note gives the next goal; the seal opens Grover’s machine, which asks for two sample words. The terminal takes Greek letters typed directly or as LaTeX names followed by a space (\\Sigma gives Σ), and Latin capitals drawn like Greek ones count. Sample words are chosen sign by sign from every sign in the hall, copy C’s flipped hook and waves included. Nothing in the hall says that a copy is mirrored or that the letters are Greek: the second hint on the wall words leads to Greek, and the later hints on the sample words to a mirror. The notebook lists no words for the copies, so only the maker’s record gives ΠΥΡ and ΓΑΙΑ: the torch and eye letters need the search.');

// 14b. Room II: the keeper's seal
s = content('Running the mission', 'Room II: the keeper’s seal');
const cs = shot(s, 'c_seal_roll.png', 0.6, 1.45, 7.0, 5.35, {alt: 'Step 2 of the keeper’s lock box in the inspector: the keepers’ roll as a drawer of folders, opened by halving down to entry 289'});
s.addTable([[head('Step'), head('Answer')], ...[
  ['The seven words', sealWords.join(', ')],
  ['Letters left over', `${SEAL.keeper}, read row by row`],
  ['The keeper in the roll', `Entry ${SEAL.place} of ${num(SEAL.roll.length)}, between ${E.rollEntry(SEAL.place - 1).name} and ${E.rollEntry(SEAL.place + 1).name}`],
  ['His seal', SEAL.seal]
].map((r, i) => [cell(r[0], i, {bold: true}), cell(r[1], i, {bold: i > 0, color: i > 0 ? C.accent1 : C.text1})])], Object.assign({x: cs.x + cs.w + 0.45, y: 1.45, w: 12.75 - (cs.x + cs.w + 0.45), colW: [1.9, 12.75 - (cs.x + cs.w + 0.45) - 1.9], rowH: 0.52, fontSize: 13, objectName: 'Seal answers'}, TBL));
text(s, [
  {text: 'The lock box opens below Grover’s machine when the crew presses Try to open it; hand over page 9 then.', options: {breakLine: true}},
  {text: 'Two pairs of his words cross and share a letter, crossed out once. Left over means the eight letters in no word; the screen counts them.', options: {breakLine: true}},
  {text: 'Each look costs 5 seconds: reading the roll from the top takes about 24 minutes, and halving takes at most ten looks. A wrong seal costs 10 seconds.', options: {breakLine: true}},
  {text: 'If a team reads from the top, ask what the roll’s order lets them skip.'}
], {x: cs.x + cs.w + 0.45, y: 4.2, w: 12.75 - (cs.x + cs.w + 0.45), h: 2.6, fontSize: 14, color: C.accent5, paraSpaceAfter: 6, objectName: 'Seal notes'});
s.addNotes('The archive’s last keeper locked Grover’s machine so that the Engineered could not use it, and left a page from his notebook beside it. The note sets the goal: his seal is four digits; it stands beside his name in the keepers’ roll; his name is hidden in his square of letters among seven words written in the walls’ signs. The crew turns the words into letters with the walls’ words and crosses them out; words run in any of eight directions. The eight letters left, read as a page is read, name the keeper, and the screen shows them as they go. The roll lists a thousand keepers in the order of the Greek alphabet with no index; its line of the alphabet is the only order shown. The entry before the keeper differs only where omicron meets omega. The hints lead from turning the words into letters, through boustrophedon, to halving the roll. Page 9 of the props holds the same note, words and square for pencil work; hand it over only once the keeper’s lock box opens.');

// 15. Room II: the search and the record
s = content('Running the mission', 'Room II: Grover’s machine and the record');
shot(s, 'c_grover_best.png', 0.6, 1.4, 6.4, 5.35, {alt: 'The best run of Grover’s machine: lean 90 degrees, chance about 100%'});
const tab = [100000, 200000, 500000, best, 1000000, 2 * best + 1].map(k => [num(k), `${(100 * E.chance(g40, k)).toFixed(k === best || k === 2 * best + 1 ? 0 : 2)}%`, C_span(E.groverCost(k))]);
function C_span(sec) { const t = Math.round(sec); return t < 120 ? `${t} s` : `${Math.floor(t / 60)} min ${String(t % 60).padStart(2, '0')} s`; }
s.addTable([[head('Turns, 40 qubits'), head('Chance'), head('Mission time')], ...tab.map((r, i) => [cell(r[0], i, {align: 'right', bold: r[0] === num(best)}), cell(r[1], i, {align: 'right'}), cell(r[2], i, {align: 'right'})])], Object.assign({x: 7.3, y: 1.4, w: 5.45, colW: [2.25, 1.5, 1.7], rowH: 0.4, fontSize: 13, objectName: 'Grover table'}, TBL));
text(s, '39 qubits cannot reach the record, so nothing is marked and the lean stays flat; the manual page says so. 41 give 80% at the same turns, 42 give 50%.', {x: 7.3, y: 4.35, w: 5.45, h: 0.62, fontSize: 13, color: C.accent5, objectName: 'Register note'});
shot(s, 'c_record.png', 7.3, 4.95, 3.3, 1.85, {alt: 'The maker’s record with its four words'});
text(s, 'The record opens the door.', {x: 10.8, y: 5.05, w: 1.95, h: 1.0, fontSize: 14, bold: true, color: C.accent1, objectName: 'Record note'});
s.addNotes('Teams can compute the turns as a quarter of π times the square root of the number of records, or run a short search, read the lean, and scale it up to 90 degrees: 100,000 turns lean the archive about 10.9 degrees. Each turn costs 0.1 ms of mission time and each run 15 seconds more. A run of two minutes or more asks for confirmation.');

// 16. Room III
s = content('Running the mission', 'Room III: the inner door');
const li = shot(s, 'p_lintel.jpg', 0.6, 1.45, 8.0, 1.6, {alt: 'The lintel, with the right letters shown under its five signs'});
['Α', 'Σ', 'Π', 'Ι', 'Σ'].forEach((g, i) => {
  const cx = li.x + [0.328, 0.414, 0.4996, 0.585, 0.671][i] * li.w;
  text(s, g, {x: cx - 0.3, y: li.y + 0.62 * li.h, w: 0.6, h: 0.42, fontSize: 24, bold: true, color: C.accent1, align: 'center', objectName: `Lintel letter ${i + 1}`});
});
[['Alphabet', 'Eye Α, lyre Σ, torch Π, spindle Ι'], ['Lintel', 'ΑΣΠΙΣ'], ['Translation', 'SHIELD'], ['Keypad', '744353']].forEach(([l, v], i) => {
  const x = 0.6 + i * 2.06, w = 1.78;
  card(s, x, 3.4, w, 1.3, C.background2, `Door step ${i + 1}`);
  text(s, l, {x: x + 0.15, y: 3.5, w: w - 0.3, h: 0.35, fontSize: 14, bold: true, color: C.accent1, objectName: `Door step ${i + 1} label`});
  text(s, v, {x: x + 0.15, y: 3.88, w: w - 0.3, h: 0.75, fontSize: i === 0 ? 14 : 19, bold: i > 0, color: C.text1, objectName: `Door step ${i + 1} value`});
  if (i < 3) chevron(s, x + w + 0.03, 3.9, `Door arrow ${i + 1}`);
});
[['Torch read as rho', 'Reading copy C forwards gives the torch rho (Ρ), and the lintel stays dark. Its flipped signs match the alphabet once turned back.'], ['No help with the word', 'The crew has typed Greek at the archive, but nothing translates ΑΣΠΙΣ, and the keypad has no hints. ASPIS and ASP are refused.']].forEach(([l, t], i) => text(s, [{text: l, options: {bold: true, fontSize: 16, color: C.text1, breakLine: true}}, {text: t, options: {fontSize: 14, color: C.accent5}}], {x: 0.6 + i * 4.1, y: 5.05, w: 3.85, h: 1.4, objectName: `Door trap ${i + 1}`}));
const kpd = shot(s, 'c_keypad.jpg', 9.05, 1.45, 3.7, 3.55, {alt: 'The inspector keypad with 744353 entered'});
text(s, [{text: 'S 7, H 4, I 4, E 3, L 5, D 3: one press per letter on the phone keys.', options: {breakLine: true}}, {text: 'Players see the keys dull and dead until the lintel glows. The inspector keeps them live.'}], {x: 9.05, y: kpd.y + kpd.h + 0.2, w: 3.7, h: 1.45, fontSize: 14, color: C.accent5, paraSpaceAfter: 6, objectName: 'Keypad mapping'});
s.addNotes('The crew builds its own alphabet from the record, lining each word up under its copy. Only the four lintel signs matter. Nothing in the room translates the word, and the Hint button offers nothing at the keypad. The crew, which typed Greek at the archive, must read ΑΣΠΙΣ as a Greek word and translate it (aspis, the round shield) as SHIELD, then key it letter by letter. Spelling ASPIS, or reading it as asp, costs 15 seconds a try. Decide before the event whether teams may use phones or dictionaries, and tell every team the same.');

// 17. Time and penalties
s = content('Running the mission', 'Time and penalties');
s.addTable([[head('Action'), head('Mission time')], ...[
  ['A hint', '2 minutes'], ['An optimiser run', '5 seconds'], ['Wrong lamps', '15 seconds'], ['A refused trial energy', '15 seconds'], ['An estimator run', 'Free below 26 qubits, then 1 s doubling'],
  ['A record-by-record pass', '30 seconds'], ['An entry opened in the roll', '5 seconds'], ['A wrong keeper’s seal', '10 seconds'], ['A run of Grover’s machine', '15 s plus 0.1 ms a turn'], ['A wrong pull of the lever', '15 seconds'], ['A wrong keypad entry', '15 seconds']
].map((r, i) => [cell(r[0], i), cell(r[1], i)])], Object.assign({x: 0.6, y: 1.45, w: 5.6, colW: [2.7, 2.9], rowH: 0.4, fontSize: 12, objectName: 'Costs'}, TBL));
text(s, 'Every cost shows in red before a run starts. Nothing is refused for lack of time: a run or a hint that would pass zero shows a framed red warning, and a run asks first. The clock then runs on as Overtime, and the final report lists the overtime and what caused it.', {x: 6.6, y: 1.4, w: 6.15, h: 1.35, fontSize: 15, color: C.text1, objectName: 'Past zero rule'});
const pz = shot(s, 'c_confirm_past.png', 6.6, 2.95, 3.9, 2.05, {alt: 'The question before a run that would pass zero: Past the landing window'});
text(s, 'The question before a run that would pass zero.', {x: pz.x + pz.w + 0.25, y: 3.0, w: 12.75 - (pz.x + pz.w + 0.25), h: 1.0, fontSize: 13, color: C.accent5, objectName: 'Confirm caption'});
shot(s, 'c_report_over.png', 6.6, 5.2, 6.15, 1.1, {alt: 'The final report with 12 seconds past the landing window and the run that caused it'});
text(s, 'Offer a hint when a team has made no progress for about four minutes. Only facilitators use Pause.', {x: 0.6, y: 6.45, w: 12.1, h: 0.4, fontSize: 15, bold: true, color: C.accent1, objectName: 'Hint advice'});
s.addNotes('Every run that costs time says so in red before it starts, with the time it would leave. Runs of two minutes or more ask first, and so does any run that would carry the clock past zero. Nothing is refused: if the crew goes ahead, the clock runs on as Overtime and the game carries on. The final report adds a Past the landing window figure in red and lists every run or hint that went past zero, with what it cost and how much time was left when it began. Decide before the event whether a team may finish in overtime.');

// 18. Hints follow progress
s = content('Running the mission', 'Hints follow the crew’s progress');
shot(s, 'c_hint_warn.png', 0.6, 1.45, 6.0, 4.95, {alt: 'A hint window with one hint about the six lamps and a red warning that the lamps will not open the estimator'});
text(s, [
  {text: 'The current step', options: {bold: true, fontSize: 16, color: C.text1, breakLine: true}},
  {text: 'Each hint is about the step the crew is on, judged only from what the screen already shows. Hints for finished steps drop away.', options: {fontSize: 14, color: C.accent5, breakLine: true}},
  {text: 'The first wrong entry', options: {bold: true, fontSize: 16, color: C.text1, breakLine: true}},
  {text: 'If an entry is wrong, the hint names the earliest one in red Greek-style capitals, with a clue that points back to its source, such as the verse line behind a lamp slip. Empty boxes are never wrong.', options: {fontSize: 14, color: C.accent5, breakLine: true}},
  {text: 'Nudges, not answers', options: {bold: true, fontSize: 16, color: C.text1, breakLine: true}},
  {text: 'Three hints a step: a change of mindset, a story or a verse, then a sharper nudge. None gives a code, a word, a sign or a number. After the last, a hint checks the entries; in the square, the roll and at the lintel it also says where the crew stands. The keypad has none.', options: {fontSize: 14, color: C.accent5}}
], {x: 6.95, y: 1.45, w: 5.8, h: 4.95, paraSpaceAfter: 6, objectName: 'How hints work'});
text(s, 'The inspector’s State list shows the crew’s step and its first wrong entry at any moment.', {x: 0.6, y: 6.45, w: 12.1, h: 0.4, fontSize: 15, bold: true, color: C.accent1, objectName: 'Desk note'});
s.addNotes('The step comes from what the crew has filled in, accepted, filed or opened, so it never reveals whether an entry is right. A hint first checks every entry in the order of play: the surveys, the lamps, the trial energies, the certificates and the dials in the laboratory; the two wall words, the keeper’s seal, the two sample words, then the register and turns in the hall; the four lintel signs at the door. The first wrong one gets a red warning and a clue, and the hint ends there. Only when nothing is wrong does the crew get the next hint for its step. Here the crew read one hint about the lamps, then set 100010, the first six digits of the sum; the warning points to the last verse line. Each hint, warning or check costs 2 minutes.');

// 19. The hints, step by step
s = content('Running the mission', 'What each step’s hints do');
s.addTable([[head('Step'), head('Current when'), head('Its hints, in order')], ...[
  ['Reading a survey', 'A framework or coupling unset', 'Built against approved; a verse on counts and lines; trace each line'],
  ['The six lamps', 'Surveys read, estimator locked', 'The four voices together; Leibniz and the Book of Changes; adding in twos'],
  ['A start state', 'Estimator open, not prepared', 'What the last crew did on Friday; Galton’s ox; where the runs gather'],
  ['A certificate', 'Prepared, no certificate filed', 'A dial is a gap; Kepler’s eight minutes of arc; looking more finely'],
  ['The four dials', 'Four certificates, doorway shut', 'How far each sample strayed; a verse on two energies parting; Tuesday’s lock'],
  ['The words on the walls', 'Terminal asleep', 'Keep the meaning, change the language; Apollo at Delphi, in Greek; a letter a sign'],
  ['The locked machine', 'Terminal awake, lock box shut', 'A lock is worth trying; Ali Baba’s cave; press Try to open'],
  ['The keeper’s square', 'Lock box open, no look yet', 'Words into letters first; boustrophedon at Gortyn; cross out, read the rest; where you stand'],
  ['The keepers’ roll', 'An entry opened, seal whole', 'Order lets you skip names; Yes and No at Fred’s party; open the middle; where you stand'],
  ['The sample words', 'Seal broken, samples unfilled', 'Words of three and four signs; Leonardo’s mirror writing; the copies and a mirror'],
  ['The size of the archive', 'Samples filled, no pass yet', 'Read all that a pass reports; Callimachus and the Pinakes; press Start a pass'],
  ['Grover’s machine', 'Archive sized', 'The manual page line by line; rice on the chessboard; a door pushed open'],
  ['The lintel', 'Record found, lintel dark', 'The record as a key; Champollion at Rosetta; four signs, one read backwards; where you stand'],
  ['The keypad', 'Lintel lit', 'None, by design']
].map((r, i) => [cell(r[0], i, {bold: true}), cell(r[1], i), cell(r[2], i)])], Object.assign({x: 0.6, y: 1.35, w: 12.1, colW: [2.1, 2.7, 7.3], rowH: 0.33, fontSize: 11, objectName: 'Hints by step'}, TBL));
s.addNotes('The full text of every hint, warning and clue is in the coordinator manual. In the laboratory the selected tray comes first, so a crew working on sample C gets hints about C. A hint read for one survey is not repeated for the next: the crew moves on to the next hint of the same kind.');

// 20. Where teams get stuck
s = content('Running the mission', 'Where teams get stuck, and what to ask');
s.addTable([[head('Moment'), head('What you see'), head('Ask, without telling')], ...[
  ['Lab, lamps', 'Lamps set from the first six digits', 'Which end of the sum does the sea take?'],
  ['Lab, lamps', 'Bits written right to left', 'Which coupling does the survey number first?'],
  ['Lab, preparation', 'A single run typed as the trial energy', 'How many runs did Friday’s crew use?'],
  ['Lab, estimator', 'A certificate filed at 8 to 20 qubits', 'Would that number move if you looked more finely?'],
  ['Lab, lock', 'Right digits, dials not catching', 'Can every certificate on the shelf show its digit?'],
  ['Hall', 'Wall words in Latin letters', 'How many signs does the wall have, and what do its letters look like?'],
  ['Hall, lock', 'The team never tries the locked machine', 'What happens if you try the padlocked one?'],
  ['Hall, square', 'Hunting the square for the signs themselves', 'What letters do the walls give these signs?'],
  ['Hall, roll', 'Entries opened from the top, one by one', 'What does the roll’s order let you skip?'],
  ['Hall, samples', 'Sample word 1 gets only question marks', 'Which word of three signs have you seen, and does it face the same way as the walls?'],
  ['Archive', 'The lean stays flat during a run', 'What does the manual page say about a record out of reach?'],
  ['Archive', 'The chance rose, then fell', 'Where did the lean pass upright?'],
  ['Door', 'Torch given rho (Ρ), lintel dark', 'Did you read every copy the same way round?'],
  ['Keypad', 'Lintel lit, the word not yet read', 'Nothing. This step has no hints, so say nothing about its meaning.'],
  ['Any step', 'A red warning in the hint window', 'Which entry does it name, and where does its clue send you?']
].map((r, i) => [cell(r[0], i, {bold: true}), cell(r[1], i), cell(r[2], i)])], Object.assign({x: 0.6, y: 1.4, w: 12.1, colW: [1.9, 3.7, 6.5], rowH: 0.34, fontSize: 11.5, objectName: 'Sticking points'}, TBL));
s.addNotes('Prompts are questions about what the team can already see. They never name a service, a trial energy, a qubit count or a number of turns. At the keypad there is no prompt at all: the translation is the crew’s to work out.');

// 21. Tools
section('Tools', 'Rehearse with the inspector build', 'The inspector build lets you set up any moment of the game.');

// 22. Inspector
s = content('Tools', 'The inspector build');
const dk = shot(s, 'c_desk_lab.jpg', 0.6, 1.45, 8.2, 5.2, {alt: 'The inspector build with the director’s desk and answers shown'});
const DB = dk.box;
[[1, DB.goto], [2, DB.view], [3, DB.moment], [4, DB.run]].forEach(([n, b]) => { const q = dk.at(b[0] + b[2] - 12, b[1] + b[3] / 2); marker(pres, s, n, q.x, q.y, 0.3, C); });
legend(pres, s, [
  {label: 'Go to', text: 'Jump to any room or sample without earning it, or replay the way into the hall.'},
  {label: 'View', text: 'Show answers or plain scan descriptions, or freeze the clock.'},
  {label: 'Set up a moment', text: 'Open the estimator, prepare samples, file certificates, open the doorway, wake the terminal, break the seal or return the record.'},
  {label: 'Run a service', text: 'Optimiser or estimator on the selected sample, at a chosen qubit count.'}
], 9.15, 1.45, 3.6, C, ON_LIGHT, {rowH: 1.1, gap: 0.12, textSize: 14});
text(s, 'Further down: archive searches (a pass, the best run, too many turns, 39 qubits, sample word 1 as the plaster shows it), the State list with the hint step and first wrong entry, and props printing.', {x: 9.15, y: 6.0, w: 3.6, h: 0.9, fontSize: 12, color: C.accent5, objectName: 'Desk note'});
s.addNotes('Rehearse every room here before the event. In the inspector the keypad stays live with the lintel dark, so it can be tested on its own.');

// 23. After the mission
section('After the mission', 'Debrief and record', 'Close each session with the debrief, then write down what happened.');

// 24. Debrief
s = content('After the mission', 'Debrief in four questions');
[
  ['How did you know when a difference was real?', 'It stopped changing as qubits were added.'],
  ['Why did the estimator need the optimiser’s average first?', 'Phase estimation needs a start state close to the one you want; a classical method supplies it.'],
  ['Why did ten looks find the keeper, when no pass could find the record?', 'The roll is in order, so each look halves what is left. The archive has no order: 1.1 trillion records one by one take fifteen hours on average.'],
  ['What did Grover’s machine assume?', 'That the archive can be queried in superposition, and that turns are fast. Both are hard on real hardware.']
].forEach(([q, a], i) => {
  const x = 0.6 + (i % 2) * 6.2, y = 1.45 + Math.floor(i / 2) * 2.7, w = 5.9, h = 2.45;
  card(s, x, y, w, h, C.background2, `Question ${i + 1}`);
  marker(pres, s, i + 1, x + 0.45, y + 0.45, 0.4, C);
  text(s, q, {x: x + 0.85, y: y + 0.25, w: w - 1.15, h: 1.05, fontFace: SERIF, fontSize: 18, bold: true, color: C.text1, objectName: `Question ${i + 1} text`});
  text(s, [{text: 'Listen for: ', options: {bold: true, color: C.accent1}}, {text: a, options: {color: C.accent5}}], {x: x + 0.85, y: y + 1.35, w: w - 1.15, h: 0.95, fontSize: 15, objectName: `Question ${i + 1} answer`});
});
s.addNotes('The dawn screen carries three short cards that back these questions up. Ask the questions before the crew reads the cards.');

// 25. Honest physics
s = content('After the mission', 'Keep the physics honest');
[
  ['Solvable classically', 'Each material is a one-electron model that an ordinary computer solves exactly. The optimiser stands in for approximate methods on large molecules.'],
  ['Stylised costs', 'Mission costs and rates are game prices. Real phase estimation to five or six decimal places is expected to need error-corrected hardware.'],
  ['A coherent archive', 'Grover’s search assumes the records can be queried in superposition through an oracle. Building that kind of memory is a hard open problem.'],
  ['A quadratic gain', 'The saving is about the square root of the number of checks, and each turn on real hardware is far slower than one classical check.'],
  ['Why simulation matters', 'Exact classical memory doubles with every interacting orbital. That is the honest case for quantum simulation.']
].forEach(([l, t], i) => {
  const y = 1.45 + i * 1.04;
  card(s, 0.6, y, 12.1, 0.9, C.background2, `Caveat ${i + 1}`);
  text(s, l, {x: 0.9, y, w: 3.0, h: 0.9, fontSize: 17, bold: true, color: C.accent1, valign: 'middle', objectName: `Caveat ${i + 1} label`});
  text(s, t, {x: 3.95, y, w: 8.5, h: 0.9, fontSize: 15, color: C.text1, valign: 'middle', objectName: `Caveat ${i + 1} text`});
});
s.addNotes('If a player asks whether a quantum computer could search a real archive this way today, the honest answer is no: the archive would need to be loaded into quantum memory, and the turns would be far slower than the game’s. Grover’s gain is real in the number of checks, and it is quadratic.');

// 26. Answer card
s = content('After the mission', 'Answer card');
[
  ['Laboratory', [...MOL.map(f => `${f.id} ${f.name}, ${f.mask.map(v => (v ? 'W' : 'I')).join(' ')}`), 'Lamps 001001', `Averages ${avgs.map(neg).join(', ')}`, 'Qubits from 25, 29, 26, 28', 'Dials 3725']],
  ['Hall of signs', ['Wall A: ΗΛΙΟΣ (sun)', 'Wall B: ΥΔΩΡ (water)', `Square leaves ${SEAL.keeper}`, `Roll entry ${SEAL.place}, seal ${SEAL.seal}`, 'Sample word 1: torch, waves, hook', 'Sample word 2: fork, eye, spindle, eye', '40 register qubits', `About ${num(best)} turns`, 'Record: ΗΛΙΟΣ, ΥΔΩΡ, ΠΥΡ, ΓΑΙΑ']],
  ['Inner door', ['Eye Α', 'Lyre Σ', 'Torch Π', 'Spindle Ι', 'Lintel ΑΣΠΙΣ, meaning SHIELD', 'Keypad 744353']]
].forEach(([t, rows], i) => {
  const x = 0.6 + i * 4.1, y = 1.45, w = 3.85, h = 5.3;
  card(s, x, y, w, h, C.background2, `${t} answers`);
  text(s, t, {x: x + 0.3, y: y + 0.25, w: w - 0.6, h: 0.5, fontFace: SERIF, fontSize: 20, bold: true, color: C.text1, objectName: `${t} title`});
  text(s, rows.map((r, j) => ({text: r, options: {breakLine: j < rows.length - 1, bold: /^Dials|^Keypad|^Record|^Lamps|^Roll/.test(r)}})), {x: x + 0.3, y: y + 0.9, w: w - 0.6, h: h - 1.1, fontSize: 15, color: C.text1, paraSpaceAfter: 6, objectName: `${t} list`});
});
s.addNotes('Print this slide and keep it face down beside you during the session.');

// 27. Record
s = content('After the mission', 'Record each session');
const cols = ['Date and device', 'Team size', 'Estimator opened', 'Doorway opened', 'Seal broken, looks', 'Record found', 'Door opened, overtime', 'Hints', 'Wrong lamps or energies', 'Grover runs and turns', 'First unclear moment'];
s.addTable([cols.map(c => ({text: c, options: {bold: true, fontSize: 11, color: C.background1, fill: {color: C.accent1}}})), ...[0, 1, 2, 3].map(i => cols.map(() => cell('', i)))], Object.assign({x: 0.6, y: 1.5, w: 12.1, colW: [1.35, 0.7, 1.05, 1.0, 1.05, 0.95, 1.1, 0.65, 1.2, 1.2, 1.75], rowH: [0.8, 0.75, 0.75, 0.75, 0.75], objectName: 'Session record'}, TBL));
text(s, 'The same record sits at the end of HANDOFF.md. The time the estimator opened, the looks teams took in the roll, the turns they tried and the first unclear moment matter most for the next draft.', {x: 0.6, y: 5.55, w: 12.1, h: 0.8, fontSize: 15, color: C.accent5, objectName: 'Record note'});
s.addNotes('Fill one row per team. Note any moment where the crew asked you what to do; that is where a clue is too weak or too strong.');

(async () => {
  const out = require('path').join(__dirname, '..', 'marble-gate-coordinator-briefing.pptx');
  await pres.writeFile({fileName: out});
  await applyTheme(out, THEME);
  console.log('wrote', out);
})();
