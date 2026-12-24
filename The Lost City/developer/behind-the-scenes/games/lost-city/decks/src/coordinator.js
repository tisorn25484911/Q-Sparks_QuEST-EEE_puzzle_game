// The Lost City, edition 3.1: coordinator briefing. How the game works, the answers and how to run a session.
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
  name: 'Lost City Paper',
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
pres.title = 'The Lost City: coordinator briefing';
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
    {placeholder: {options: {name: 'title', type: 'title', x: 0.7, y: 1.75, w: 6.0, h: 1.9, fontSize: 54, bold: true, color: C.background1, align: 'left', valign: 'bottom', margin: 0}, text: ''}},
    {placeholder: {options: {name: 'body', type: 'body', x: 0.7, y: 3.8, w: 6.0, h: 0.8, fontSize: 26, italic: true, color: C.accent2, align: 'left', valign: 'top', margin: 0}, text: ''}}
  ]
});
pres.defineSlideMaster({
  title: 'C_SECTION',
  background: {color: C.text2},
  objects: [
    {placeholder: {options: {name: 'title', type: 'title', x: 0.8, y: 2.55, w: 11.7, h: 1.2, fontSize: 44, bold: true, color: C.background1, align: 'left', valign: 'bottom', margin: 0}, text: ''}},
    {placeholder: {options: {name: 'body', type: 'body', x: 0.8, y: 3.9, w: 11.7, h: 0.7, fontSize: 20, color: C.accent2, align: 'left', valign: 'top', margin: 0}, text: ''}},
    {text: {text: 'The Lost City, coordinator briefing', options: {x: 0.6, y: 7.0, w: 6, h: 0.3, fontSize: 11, color: C.accent6, margin: 0}}}
  ],
  slideNumber: {x: 12.15, y: 7.0, w: 0.6, h: 0.3, fontSize: 11, color: 'DCE1DA', align: 'right'}
});
pres.defineSlideMaster({
  title: 'C_CONTENT',
  background: {color: C.background1},
  objects: [
    {placeholder: {options: {name: 'title', type: 'title', x: 0.6, y: 0.36, w: 12.1, h: 0.85, fontSize: 32, bold: true, color: C.text1, align: 'left', valign: 'middle', margin: 0}, text: ''}},
    {text: {text: 'The Lost City, coordinator briefing', options: {x: 0.6, y: 7.0, w: 6, h: 0.3, fontSize: 11, color: C.accent5, margin: 0}}}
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
// a bold label with a short text under it
const note = (s, label, body, o, size = 14) => text(s, [{text: label, options: {bold: true, fontSize: size + 2, color: C.text1, breakLine: true}}, {text: body, options: {fontSize: size, color: C.accent5}}], Object.assign({paraSpaceAfter: 2, objectName: label}, o));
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
const span = sec => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
const sumBits = E.bondSum().toString(2);
const SEAL = E.SEAL, KEY = E.trueKey(), sealWords = SEAL.words.map(w => [...w].map(x => KEY[x]).join(''));

// 1. Title
pres.addSection({title: 'Overview'});
let s = pres.addSlide({masterName: 'C_TITLE', sectionTitle: 'Overview'});
s.addImage({path: img('finale_title.jpg'), x: SW - 6.233, y: 0, w: 6.233, h: SH, altText: 'The ending: a liquid-metal capsule above a marble pillar, beside the scientist’s hologram', objectName: 'Ending'});
s.addShape(pres.shapes.ROUNDED_RECTANGLE, {x: 0.7, y: 0.6, w: 1.75, h: 1.0, rectRadius: 0.1, fill: {color: '000000'}, line: {color: '3E5365', width: 0.75}, objectName: 'Logo badge'});
s.addImage({path: img('logo_dark.png'), x: 0.76, y: 0.64, w: 1.63, h: 0.92, altText: 'QuEST@EEE logo', objectName: 'Logo'});
s.addText('The Lost City', {placeholder: 'title'});
s.addText('Coordinator briefing', {placeholder: 'body'});
text(s, 'Edition 3.1, 24 December 2026', {x: 0.7, y: 4.75, w: 6, h: 0.4, fontSize: 16, color: C.accent6, objectName: 'Edition'});
text(s, 'QuEST@EEE, Qsparks escape room games', {x: 0.7, y: 5.15, w: 6, h: 0.4, fontSize: 16, color: C.accent6, objectName: 'Organiser'});
text(s, 'Contains every answer. Keep it away from players.', {x: 0.7, y: 6.45, w: 6, h: 0.4, fontSize: 14, bold: true, color: C.accent3, objectName: 'Warning'});
text(s, 'Hologram head adapted from “Infinite, 3D Head Scan” by Lee Perry-Smith, CC BY 3.0', {x: 0.7, y: 6.95, w: 6.1, h: 0.28, fontSize: 10, color: 'B9C6CE', objectName: 'Image credit'});
s.addNotes('This deck is for coordinators and facilitators only. It explains how the game works, gives every answer and covers how to run a session. Players see q-sparks-briefing.pptx, which has no answers.');

// 2. At a glance
s = content('Overview', 'The game at a glance');
[['6 to 10', 'players around one screen'], ['60', 'minutes on the mission clock'], ['4', 'rooms, each opening the next'], ['2', 'quantum methods, phase estimation and Grover’s search']].forEach(([n, l], i) => {
  const x = 0.6 + i * 3.08, y = 1.45, w = 2.85, h = 1.85;
  card(s, x, y, w, h, C.background2, `Stat ${i + 1}`);
  text(s, n, {x: x + 0.25, y: y + 0.2, w: w - 0.5, h: 0.85, fontFace: SERIF, fontSize: 44, bold: true, color: C.accent1, objectName: `Stat ${i + 1} figure`});
  text(s, l, {x: x + 0.25, y: y + 1.05, w: w - 0.45, h: 0.75, fontSize: 14, color: C.text1, objectName: `Stat ${i + 1} label`});
});
text(s, 'A session, start to finish', {x: 0.6, y: 3.75, w: 8, h: 0.4, fontSize: 18, bold: true, color: C.text1, objectName: 'Flow heading'});
const flow = [['Briefing', 'Story, clock and hints, 5 minutes', C.background2], ['Laboratory', 'Lamps 001001, four averages, dials 3725', C.text2], ['Hall of signs', `ΗΛΙΟΣ, ΥΔΩΡ, ${SEAL.keeper}, seal ${SEAL.seal}`, C.text2], ['The last shift', 'Arun and Mira disagree. Turn copy C over. 40 qubits, 800,000 turns, 8 samples, aisle 12', C.text2], ['Inner door', 'ΑΣΠΙΣ, SHIELD, keypad 744353', C.text2], ['Debrief', 'Five questions, 10 minutes', C.background2]];
flow.forEach(([name, body, fill], i) => {
  const x = 0.6 + i * 2.067, y = 4.3, w = 1.765, h = 2.35, dark = fill === C.text2;
  card(s, x, y, w, h, fill, `Step ${i + 1}`);
  text(s, name, {x: x + 0.16, y: y + 0.2, w: w - 0.28, h: 0.4, fontSize: 17, bold: true, color: dark ? C.background1 : C.text1, objectName: `Step ${i + 1} name`});
  text(s, body, {x: x + 0.16, y: y + 0.72, w: w - 0.28, h: 1.5, fontSize: 14, color: dark ? C.accent6 : C.accent5, objectName: `Step ${i + 1} detail`});
  if (i < 5) chevron(s, x + w + 0.04, y + h / 2 - 0.15, `Arrow ${i + 1}`);
});
s.addNotes('Six to ten players share one screen, with sixty minutes on the mission clock. The four rooms take about fifty-two minutes to play. The other eight are there for what a crew spends on hints, probability estimates and runs, so an average crew should finish close to zero. With the briefing, the debrief and the change between teams, plan for 80 minutes per team.');

// 2b. The story
s = content('Overview', 'The story in brief');
[
  ['2078', 'War begins between humanity and the Engineered, artificial beings, on a colony world far from the Sun.'],
  ['2097', 'Three salvage workers scan two carved stones in a buried hall as its roof begins to fall. Nobody has seen those stones since.'],
  ['2100', 'Listening posts pick up a coded signal repeating from Earth, which no one has called home for a generation.'],
  ['2102', 'The scouts of the Wayfarer land in the ruins. The signal leads to a sealed laboratory, where a code is hidden in four molecules.'],
  ['The hall', 'Beyond the marble doorway stands a second door, with five signs above it that nobody aboard can read. The page that explains them lies in an archive that has lost its index.'],
  ['The end', 'A capsule of liquid metal rises from a pillar, and the hologram of the scientist who made the Engineered, recorded in 2077, explains why.']
].forEach(([k, t], i) => {
  const y = 1.4 + i * 0.91;
  text(s, k, {x: 0.6, y, w: 1.45, h: 0.5, fontFace: SERIF, fontSize: 20, bold: true, color: C.accent1, objectName: `Beat ${i + 1} key`});
  text(s, t, {x: 2.1, y: y + 0.03, w: 5.2, h: 0.84, fontSize: 14.5, color: C.text1, objectName: `Beat ${i + 1}`});
});
const fw = shot(s, 'finale_wide.jpg', 7.7, 1.45, 5.05, 2.85, {alt: 'The ending in 3D: the liquid-metal capsule above the pillar, and the hologram'});
text(s, 'He says that the capsule holds the part that makes a mind kind. In the race to sell the Engineered, their makers lost control of them. They learn from our machines and records and pass over anything ancient. So he hid his codes where they could not leak to them, the first inside four molecules and the second in ancient Greek, in signs of his own.', {x: 7.7, y: fw.y + fw.h + 0.2, w: 5.05, h: 2.3, fontSize: 14, color: C.accent5, objectName: 'Message'});
text(s, 'Hologram head adapted from a scan by Lee Perry-Smith, CC BY 3.0.', {x: 7.7, y: 6.62, w: 5.05, h: 0.28, fontSize: 10, color: C.accent5, objectName: 'Image credit'});
s.addNotes('The crew hears only the dispatch at the start. The laboratory text says that a code is hidden in the molecules. Before the ending, only the second hint on the wall words leads to Greek, and nothing explains the signs. The dispatch, the laboratory, the hall of signs, the last shift and the ending are drawn live in 3D on machines with WebGL 2, and elsewhere the game plays films of the same scenes. The dispatch screen ends with a build line, so you can tell an old copy of the file from the current one. In the laboratory, players can drag a capsule to turn its molecule and click it to look closer. This changes nothing in the puzzles.');

// 3. Learning goals
s = content('Overview', 'What players should leave with');
[
  ['Precision costs qubits', 'Each extra phase qubit halves the gap between readings and doubles the longest evolution. The lab code needs 25 to 29 qubits.', 'The estimator'],
  ['A classical start', 'The estimator builds its state around the optimiser’s average. Single runs scatter too widely, but their average is close enough.', 'State preparation'],
  ['Approximation is not measurement', 'The optimiser never falls below the floor and lands tenths of a GU apart, far too coarse to show the code.', 'The optimiser'],
  ['Honest records can disagree', 'Three workers told the truth and one scanner was reversed. What settles it is evidence the fault could not spoil.', 'The two stones'],
  ['Search with no order left', `The ordered roll falls to ten looks. The archive has no order, so it takes fifteen hours record by record, or about ${num(best)} turns of Grover’s machine.`, 'The roll and the archive'],
  ['How much evidence is enough', 'Three scans can seem to contradict each other and all be true. Three samples can seem to agree and be three different shelves.', 'The scans and the samples']
].forEach(([t, b, w], i) => {
  const y = 1.4 + i * 0.91;
  card(s, 0.6, y, 12.1, 0.79, C.background2, `Goal ${i + 1}`);
  text(s, t, {x: 0.9, y, w: 3.0, h: 0.79, fontFace: SERIF, fontSize: 16, bold: true, color: C.text1, valign: 'middle', objectName: `Goal ${i + 1} title`});
  text(s, b, {x: 4.1, y, w: 6.1, h: 0.79, fontSize: 14, color: C.accent5, valign: 'middle', objectName: `Goal ${i + 1} body`});
  text(s, w, {x: 10.45, y, w: 2.05, h: 0.79, fontSize: 14, bold: true, color: C.accent1, valign: 'middle', objectName: `Goal ${i + 1} where`});
});
s.addNotes('These six ideas are what the debrief should land. The game never states them. Players meet each one through a choice they make, in the place named on the right. The laboratory shows where quantum computing helps and what it needs. The two stones show how to weigh evidence. The archive shows when a quadratic speed-up matters. The last idea runs through the whole of the last shift. How much evidence is enough to trust a conclusion? The screen never asks it, so keep the question for the debrief.');

// 4. Before the event
section('Before the event', 'The kit, printing and the room', 'What to prepare before the first team arrives.');

// 5. Kit
s = content('Before the event', 'What is in the kit');
const kit = [
  ['lost-city.html', 'Players', 'The game. Rooms unlock as they are earned. Runs offline in a desktop browser, in 3D where WebGL 2 is available and with films and stills elsewhere.'],
  ['lost-city-inspector.html', 'You', 'Every room open, answers on demand, any moment set up, the props printed.'],
  ['lost-city-props.pdf', 'Players', 'Eleven A4 pages per team. Pages 6 to 8 stay sealed until the marble doorway opens. You keep pages 9, 10 and 11 and hand over each one when its moment comes.'],
  ['q-sparks-briefing.pptx', 'Players', 'The five-minute briefing on the story, the clock and the hints, with no answers.'],
  ['lost-city-crew-briefing.pptx', 'You', 'A longer tour of every screen, with no answers.'],
  ['lost-city-coordinator-manual.pdf', 'You', 'Every answer, all hints, what to ask when a team is stuck, screen messages and a one-page answer card.'],
  ['HANDOFF.md', 'Developers', 'The model behind each puzzle, the tests and the source.']
];
s.addTable([[head('File'), head('For'), head('What it is')], ...kit.map((r, i) => [cell(r[0], i, {bold: true}), cell(r[1], i), cell(r[2], i)])], Object.assign({x: 0.6, y: 1.5, w: 12.1, colW: [3.7, 1.4, 7.0], rowH: 0.62, objectName: 'Kit'}, TBL));
s.addNotes('Everything runs from local files with no network. Use the player build on the screen the crew sees and keep the inspector build for yourself. At the event the stage sheets replace the props. They hold the same props with a story page before each one, and the organiser manual gives their page numbers.');

// 6. Set up the room
s = content('Before the event', 'Set up the room');
[
  'One screen that the whole crew can see. No network is needed.',
  'Open lost-city.html and leave it on the dispatch screen.',
  'Print one props set per team. Seal pages 6 to 8 in an envelope, and keep pages 9, 10 and 11 yourself.',
  'Split the crew into four small groups and give each group its own survey sheet.',
  'Show the briefing slides, q-sparks-briefing.pptx, for about five minutes.',
  'Between teams, press Pause, then Reset for a new team.'
].forEach((t, i) => {
  const y = 1.5 + i * 0.84;
  marker(pres, s, i + 1, 0.8, y + 0.2, 0.36, C);
  text(s, t, {x: 1.2, y: y + 0.02, w: 5.6, h: 0.7, fontSize: 17, color: C.text1, objectName: `Step ${i + 1}`});
});
const ds = shot(s, 'p_dispatch.jpg', 7.2, 1.5, 5.55, 3.6, {alt: 'The dispatch screen players see first'});
text(s, 'What players see first: the dispatch and the Start the mission button. Earth imagery: Solar System Scope, CC BY 4.0.', {x: 7.2, y: ds.y + ds.h + 0.2, w: 5.55, h: 0.7, fontSize: 14, color: C.accent5, objectName: 'Dispatch caption'});
s.addNotes('Hand one survey sheet to each group. The four lines of the lamp verse are split across the sheets, so the groups have to talk. Reset through the Pause dialog. The page saves its state when it closes, so clearing storage alone can bring the last team back.');

// 6b. A first crew
s = content('Before the event', 'Watch a first crew');
card(s, 0.6, 1.45, 4.2, 5.3, C.text2, 'Aim card');
text(s, 'No crew has played this version yet', {x: 0.9, y: 1.7, w: 3.6, h: 0.95, fontFace: SERIF, fontSize: 22, bold: true, color: C.background1, objectName: 'Aim heading'});
text(s, 'Its times and prices are planned, not measured. Before the event, let a crew that has never seen the game play it without help.', {x: 0.9, y: 2.75, w: 3.6, h: 1.25, fontSize: 15, color: C.accent6, objectName: 'Aim text'});
text(s, '13 to 19', {x: 0.9, y: 4.2, w: 3.6, h: 0.85, fontFace: SERIF, fontSize: 44, bold: true, color: C.accent2, objectName: 'Aim figure'});
text(s, 'minutes is the aim for the last shift. A careful crew loses about 2 minutes of the clock to its machines. One that spends freely loses 5 to 8.', {x: 0.9, y: 5.1, w: 3.6, h: 1.35, fontSize: 15, color: C.accent6, objectName: 'Aim label'});
text(s, 'Write down', {x: 5.2, y: 1.45, w: 7.5, h: 0.4, fontSize: 18, bold: true, color: C.accent1, objectName: 'Write down heading'});
text(s, ['The clock when the crew enters and leaves the last shift, and how many reconstructions were turned down.', 'Its first settings at Grover’s machine, and how many estimates it pays for.', 'The samples and the price of every run, and whether anyone read the shelf labels before a check.', 'Whether anyone away from the keyboard talked the operator into changing a setting. That is the sign that the crew decides together.'].map((t, i) => ({text: t, options: {breakLine: i < 3}})), {x: 5.2, y: 1.9, w: 7.5, h: 2.15, fontSize: 15, color: C.text1, paraSpaceAfter: 5, objectName: 'Write down'});
s.addTable([[head('What you see'), head('What to change first')], ...[
  ['One reconstruction guessed after another', 'The sentence that turns it down, not its price.'],
  ['Nobody looks behind a bar before a check', 'The line under the chart, not the labels.'],
  ['The crew loses minutes clicking up from five qubits', 'The buttons and the number box, not the puzzle.'],
  ['Every crew buys the largest number of samples', 'Whether they saw the price and the time left. Make those plainer.'],
  ['Nobody pays for an estimate', 'The words and the price of the probability estimator, before anything gets harder.']
].map((r, i) => [cell(r[0], i, {bold: true}), cell(r[1], i)])], Object.assign({x: 5.2, y: 4.1, w: 7.5, colW: [3.75, 3.75], rowH: 0.38, objectName: 'What to change'}, TBL, {fontSize: 13}));
s.addNotes('The coordinator manual ends with a sheet for this, one row per crew. The estimates and runs stand in the log on the game screen under What you have tried, with their prices, so copy them once the record is found. The prices are in src/encoding.json, and HANDOFF.md says how to change them.');

// 7. Running the mission
section('Running the mission', 'Room by room, with the answers', 'The timings come first, then each room in turn.');

// 8. Run of show
s = content('Running the mission', 'Run of show');
const blocks = [['Briefing', 0, 7, C.background2], ['Laboratory', 7, 25, C.text2], ['Hall of signs', 25, 36, C.text2], ['The last shift', 36, 52, C.text2], ['Door', 52, 59, C.text2], ['To spend', 59, 67, C.accent2], ['Debrief, reset', 67, 80, C.background2]];
const X = m => 0.6 + m / 80 * 12.1;
blocks.forEach(([name, a, b, fill]) => {
  const dark = fill === C.text2, small = name === 'Briefing';
  card(s, X(a) + 0.03, 1.5, X(b) - X(a) - 0.06, 1.05, fill, `Block ${name}`, 0.04);
  text(s, name, {x: X(a) + (small ? 0.08 : 0.13), y: 1.55, w: X(b) - X(a) - (small ? 0.1 : 0.2), h: 0.5, fontSize: small ? 14 : 16, bold: true, color: dark ? C.background1 : C.text1, valign: 'middle', objectName: `Block ${name} name`});
  text(s, `${b - a} min`, {x: X(a) + (small ? 0.08 : 0.13), y: 2.0, w: X(b) - X(a) - (small ? 0.1 : 0.2), h: 0.4, fontSize: 14, color: dark ? C.accent6 : C.text1, objectName: `Block ${name} length`});
});
for (let m = 0; m <= 80; m += 5) text(s, String(m), {x: X(m) - 0.3, y: 2.62, w: 0.6, h: 0.3, fontSize: 12, color: C.accent5, align: 'center', objectName: `Tick ${m}`});
text(s, 'The mission clock runs from minute 7 to minute 67. The rooms take about 52 of its 60 minutes, and the rest is there for hints, estimates and runs.', {x: 0.6, y: 2.98, w: 12.1, h: 0.35, fontSize: 14, color: C.accent5, objectName: 'Clock note'});
s.addTable([
  ['Briefing and papers, 7 minutes', 'Show q-sparks-briefing.pptx and read the dispatch. Hand out props pages 1 to 5, one survey sheet to each group.'],
  ['Laboratory, about 18 minutes', 'Watch whether the groups pool their verse lines, and which qubit counts they try. Never suggest one.'],
  ['Hall of signs, about 11 minutes', 'Open the envelope with pages 6 to 8 when the marble doorway opens. Hand over page 9 when the keeper’s lock box opens.'],
  ['The last shift, about 16 minutes', 'Hand over page 10 when the three figures appear, and page 11 at the machine’s settings. Watch whether the crew tests its whole account before it submits, and who decides how much time a run is worth.'],
  ['Inner door, about 7 minutes', 'Watch for the torch read as rho (Ρ). Say nothing about what the lintel’s word means.'],
  ['Debrief and reset, 13 minutes', 'Ask the five questions and keep the physics honest. Then reset the game and the papers for the next team.']
].map((r, i) => [cell(r[0], i, {bold: true}), cell(r[1], i)]), Object.assign({x: 0.6, y: 3.5, w: 12.1, colW: [3.3, 8.8], rowH: 0.53, objectName: 'Jobs'}, TBL));
s.addNotes('The room timings are estimates until you have timed a crew. Page 9 shows Greek letters, so it must not reach the crew before the keeper’s lock box opens, which needs both walls’ words right and the locked machine tried. Page 11 holds the page from the engineering manual, which the game shows for the first time beside Grover’s machine.');

// 9. Room I: two codes
s = content('Running the mission', 'Room I: two codes open the estimator');
strip(s, ['Read the scans', 'Run the optimiser', 'Average the runs', 'Light the lamps', 'Prepare each sample'], 1.4, 'Code step');
s.addTable([[head('Sample'), head('Bond row'), head('First four optimiser runs'), head('Average'), head('Accepted')], ...MOL.map((f, i) => [
  cell(f.id, i, {bold: true}), cell(bonds[i], i), cell(runs[i].map(neg).join(', '), i), cell(neg(avgs[i]), i, {bold: true}), cell(`${neg(avgs[i] - E.TOL)} to ${neg(avgs[i] + E.TOL)}`, i)
])], Object.assign({x: 0.6, y: 2.5, w: 9.1, colW: [0.95, 1.3, 3.5, 1.25, 2.1], rowH: 0.55, objectName: 'Code answers'}, TBL));
card(s, 0.6, 5.45, 9.1, 1.25, C.background2, 'Lamp sum');
text(s, [
  {text: `${bonds.join(' + ')} = ${sumBits}`, options: {bold: true, fontSize: 17, color: C.text1, breakLine: true}},
  {text: 'An intact bond is 1 and a weakened one is 0, with coupling 1 on the left. The lamps keep the last six digits, 001001, so lamps 3 and 6 are lit.', options: {fontSize: 14, color: C.accent5}}
], {x: 0.85, y: 5.55, w: 8.6, h: 1.05, valign: 'middle', objectName: 'Lamp sum text'});
shot(s, 'bench_gate.jpg', 10.05, 2.5, 2.7, 4.2, {alt: 'The locked bench in the inspector, with the lamp code shown'});
s.addNotes(`Each survey carries one line of the lamp verse. A lamp burns where a bond holds. The first coupling is on the left. The four rows are added in twos. The door keeps six lamps, counted from the right. The likely wrong guess is the first six digits, ${sumBits.slice(0, 6)}. For each sample, the mean of the first one to three optimiser runs is refused and the mean of four or more is accepted. Wrong lamps or a refused energy each add 15 seconds.`);

// 10. Room I: dials
s = content('Running the mission', 'Room I: the dials');
strip(s, ['Raise the qubits', 'Watch the difference settle', 'File the certificate', 'Set the dial'], 1.4, 'Dial step');
const lab = MOL.map((f, i) => [f.id, f.name, f.mask.map(v => (v ? 'W' : 'I')).join(' '), D8(f.reference), D8(E.floorEnergy(i)), (DATA.encoding.samples[f.id].drift).toFixed(8), String(f.digit), String(DATA.encoding.samples[f.id].qubits)]);
function D8(x) { return (x < 0 ? '−' : '') + Math.abs(x).toFixed(8); }
s.addTable([[head('Sample'), head('Framework'), head('Couplings 1 to 6'), head('Approved, GU'), head('Floor, GU'), head('Drift, GU'), head('Dial'), head('Qubits')], ...lab.map((r, i) => r.map((v, j) => cell(v, i, {bold: j === 0 || j === 6, align: j >= 3 ? 'right' : 'left'})))], Object.assign({x: 0.6, y: 2.55, w: 12.1, colW: [0.95, 1.8, 2.05, 1.95, 1.95, 1.55, 0.8, 1.05], rowH: 0.56, objectName: 'Lab answers'}, TBL));
text(s, [
  {text: 'The code is 3725, in tray order. The last column gives the smallest number of qubits from which the most frequent reading keeps showing the right digit.', options: {breakLine: true}},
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
  ['The rule', 'A dial takes the distance from the approved energy, rounded to one significant figure. That gives A 3, B 7, C 2 and D 5.'],
  ['The search', 'Below the threshold the reading’s own spacing swamps the drift. Each line flattens once the register is fine enough.'],
  ['The false plateau', 'B reads a steady 8 from 25 to 28 qubits, then settles on 7 at 29.'],
  ['The cost', 'Free below 26 qubits, then doubling: 1 s at 26, 8 s at 29, 17 minutes at 36.']
].forEach(([l, t], i) => text(s, [{text: l, options: {bold: true, fontSize: 16, color: C.text1, breakLine: true}}, {text: t, options: {fontSize: 14, color: C.accent5}}], {x: 8.75, y: 1.5 + i * 1.32, w: 4.0, h: 1.2, objectName: `Decimals note ${i + 1}`}));
s.addNotes('Each line is the difference between the most frequent estimator reading and the approved energy, as a team would read it off the screen, from the prepared state. While the register is coarse the line jumps about. Once the spacing of the readings is finer than the drift, it flattens at the drift. Nobody tells the team where that happens.');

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
s.addNotes('The plate on each service gives only its kind and the year it was installed. The estimator’s preparation plate says only that it builds its start state around an energy you give it. Working out that the optimiser’s average is that energy is the point of the step.');

// 13. Success on the estimator
s = content('Running the mission', 'What success looks like on the estimator');
const est = shot(s, 'c_estimator_25.jpg', 0.6, 1.4, 7.9, 5.35, {alt: 'Sample A at 25 qubits: the selected reading beside the approved line in the close-up'});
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
const h3 = shot(s, 'hall3d.jpg', 0.6, 1.45, 8.3, 4.3, {alt: 'The hall in 3D after the way in, with a tab on each wall, copy, notebook and terminal'});
const hc = shot(s, 'hall_close.jpg', 9.2, 1.45, 3.55, 2.0, {alt: 'The scanner’s close look at wall A'});
text(s, 'A close look at wall A. The scanner reads what is there and never translates it.', {x: 9.2, y: hc.y + hc.h + 0.15, w: 3.55, h: 0.7, fontSize: 13, color: C.accent5, objectName: 'Close look caption'});
[
  ['The way in', 'The camera walks in, looks left and right, then rests. Skip or Esc ends it.'],
  ['Everything is in the room', 'The crew clicks a wall, a copy or the notebook in the picture to read it. A tab names each piece.'],
  ['Below the picture', 'Only the archive’s terminal stands there. Its tab, then Use the terminal, leads down to it.']
].forEach(([l, t], i) => note(s, l, t, {x: 0.6 + i * 2.8, y: 6.0, w: 2.62, h: 0.98}, 13));
note(s, 'Rehearse it', 'Replay the way in, on the desk, starts the walk again. Without WebGL 2 the hall plays a film of the same walk, then stills of each close look.', {x: 9.2, y: 4.35, w: 3.55, h: 1.6}, 13);
s.addNotes('The hall is drawn live in 3D on machines with WebGL 2. The view continues from the laboratory’s doorway, walks through it, looks at wall A and wall B, and rests where every piece can be seen. Each tab gives a name and a material, and each close look adds a count, never a meaning. Three field projectors stand behind the trestle without power. They matter in the last shift, which uses the same hall.');

// 14b. The inner door comes into view
s = content('Running the mission', 'Room II: the goal comes into view');
const hd = shot(s, 'hall_door.jpg', 0.6, 1.45, 8.3, 4.3, {alt: 'The inner door at the end of the passage, five signs above it, with the scanner’s reading beside it'});
[
  ['When', 'As soon as both wall words are right, the camera leaves the hall by the arch and stops at the inner door. It takes nine seconds.'],
  ['What the crew learns', 'What it came for lies behind this door, and the word above will open it. The eye and the torch are on neither wall.'],
  ['Why it matters', 'From here the crew knows what the search is for. The maker once wrote a page that sets every sign beside its letter. If it still exists, the archive has it.']
].forEach(([l, t], i) => note(s, l, t, {x: 9.2, y: 1.45 + i * 1.5, w: 3.55, h: 1.45}));
text(s, 'Search the archive for it leads back to the terminal. The door keeps its own tab in the hall, so a crew that loses the thread can look at it again.', {x: 0.6, y: hd.y + hd.h + 0.2, w: 8.3, h: 0.65, fontSize: 14, color: C.accent5, objectName: 'Door caption'});
s.addNotes('This is the reason for everything that follows, from the keeper’s seal to Grover’s machine. Listen for someone saying that the five signs have to be read. If nobody does, ask what they saw at the end of the passage. Page 8, in the envelope, shows the same door.');

// 14. Room II: the terminal, step by step
s = content('Running the mission', 'Room II: the terminal, step by step');
s.addTable([[head('Step'), head('What the screen asks'), head('Answer'), head('Where players find it')], ...[
  ['1. The walls', 'Name what the two walls name.', 'ΗΛΙΟΣ, ΥΔΩΡ', 'The riddles give sun and water. The words are Greek, one letter under each sign. A wrong word is named and costs nothing.'],
  ['2. The machine wakes', 'Search record by record, or with Grover’s machine, which is locked.', 'Try the locked machine', 'Press Try to open Grover’s machine, and the keeper’s lock box opens below it.'],
  ['3. The keeper’s seal', 'Find his name, find it in the roll, enter his seal.', `${SEAL.keeper}, entry ${SEAL.place}, seal ${SEAL.seal}`, 'His notebook page, his square and the roll’s drawer, in the lock box and on page 9.']
].map((r, i) => [cell(r[0], i, {bold: true}), cell(r[1], i), cell(r[2], i, {bold: true, color: C.accent1}), cell(r[3], i)])], Object.assign({x: 0.6, y: 1.45, w: 12.1, colW: [2.15, 3.15, 2.6, 4.2], rowH: 0.72, objectName: 'Hall steps'}, TBL, {fontSize: 13}));
[
  ['Record by record', `Nobody needs this yet. A pass takes 30 seconds and counts ${num(E.HALL)} records, 15 hours 16 minutes of reading. The last shift asks for the same scan and does not charge twice.`],
  ['The lock box', 'Nothing about the seal shows until the crew tries the locked machine. Hand over page 9 at that moment and not before, because its square is in Greek letters.'],
  ['The way on', `Seal ${SEAL.seal} wakes Grover’s machine, and the screen moves to the last shift by itself. Have page 10 ready. A wrong seal costs 10 seconds.`]
].forEach(([l, t], i) => {
  const x = 0.6 + i * 4.1, y = 4.7, w = 3.9, h = 2.05;
  card(s, x, y, w, h, C.background2, `${l} card`);
  text(s, l, {x: x + 0.25, y: y + 0.18, w: w - 0.5, h: 0.4, fontSize: 17, bold: true, color: C.accent1, objectName: `${l} title`});
  text(s, t, {x: x + 0.25, y: y + 0.6, w: w - 0.45, h: 1.4, fontSize: 14, color: C.text1, objectName: `${l} text`});
});
s.addNotes('Each step tells the crew where the last one led. The walls wake the terminal and light the passage to the inner door. The terminal explains that the archive lost its index, and that Grover’s machine is locked. The keeper’s page gives the next goal. The seal opens Grover’s machine, and the last shift begins. The terminal takes Greek letters typed directly or as LaTeX names followed by a space (\\Sigma gives Σ), and Latin capitals drawn like Greek ones count. Nothing in the hall says that a copy is mirrored or that the letters are Greek. The second hint on the wall words leads to Greek, and the last shift says that a plaster copy can come out back to front, but not which one did.');

// 14c. Room II: the keeper's seal
s = content('Running the mission', 'Room II: the keeper’s seal');
const cs = shot(s, 'c_seal_roll.jpg', 0.6, 1.45, 6.9, 5.3, {alt: 'Step 2 of the keeper’s lock box in the inspector, the keepers’ roll as a drawer of folders, halved down to entry 289'});
s.addTable([[head('Step'), head('Answer')], ...[
  ['The seven words', sealWords.join(', ')],
  ['Letters left over', `${SEAL.keeper}, read row by row`],
  ['The keeper in the roll', `Entry ${SEAL.place} of ${num(SEAL.roll.length)}, between ${E.rollEntry(SEAL.place - 1).name} and ${E.rollEntry(SEAL.place + 1).name}`],
  ['His seal', SEAL.seal]
].map((r, i) => [cell(r[0], i, {bold: true}), cell(r[1], i, {bold: i > 0, color: i > 0 ? C.accent1 : C.text1})])], Object.assign({x: 7.85, y: 1.45, w: 4.9, colW: [1.75, 3.15], rowH: 0.5, objectName: 'Seal answers'}, TBL, {fontSize: 13}));
note(s, 'What a look costs', 'Each look costs 5 seconds. Reading the roll from the top would take about 24 minutes. Opening the middle of what is left takes ten looks at most.', {x: 0.6, y: cs.y + cs.h + 0.25, w: 6.9, h: 1.1});
note(s, 'His square of letters', 'Two pairs of his words cross and share a letter, which is crossed out once. The eight letters in no word spell his name, and the screen counts them.', {x: 7.85, y: 4.6, w: 4.9, h: 1.2});
note(s, 'If a team reads from the top', 'Ask what the roll’s order lets them skip.', {x: 7.85, y: 5.95, w: 4.9, h: 0.75});
s.addNotes('The archive’s last keeper locked Grover’s machine so that the Engineered could not use it, and left a page from his notebook in the lock box. The page sets the goal. His seal is four digits and stands beside his name in the keepers’ roll. His name is hidden in his square of letters, among seven words written in the walls’ signs. The crew turns the words into letters with the walls’ words and crosses them out, in any of eight directions. The letters left, read as a page is read, name the keeper, and the screen shows them as they go. The roll lists a thousand keepers in the order of the Greek alphabet with no index. The entry before the keeper differs only where omicron meets omega. The hints lead from turning the words into letters, through lines carved as an ox ploughs, to halving the roll. The right seal takes the crew straight to the last shift.');

// 15a. Room III: the recordings
s = content('Running the mission', 'Room III: two honest scans disagree');
shot(s, 'shift.jpg', 0.6, 1.4, 5.2, 5.4, {alt: 'The last shift at its first step, three workers as holograms in the hall, with their words and marks on cards below'});
s.addTable([[head('Worker'), head('Mark on the scan')], ...[
  ['Arun, structural engineer', 'A fork at the left edge of the fourth stone'],
  ['Mira, conservator', 'An eye at the left edge of the fourth stone'],
  ['Sol, survey lead', 'The torch on the third stone and the fork on the fourth, at the same end']
].map((r, i) => [cell(r[0], i, {bold: true}), cell(r[1], i)])], Object.assign({x: 6.25, y: 1.4, w: 6.5, colW: [2.4, 4.1], rowH: 0.4, objectName: 'Marks'}, TBL));
card(s, 6.25, 3.4, 6.5, 0.78, C.text2, 'Clash card');
text(s, [{text: 'Arun and Mira cannot both be right', options: {bold: true, fontSize: 17, color: C.background1, breakLine: true}}, {text: 'Two different signs would stand in one place on one stone.', options: {fontSize: 14, color: C.accent6}}], {x: 6.5, y: 3.4, w: 6.0, h: 0.78, valign: 'middle', objectName: 'Clash'});
[
  ['Why the crew is here', 'Grover’s machine needs all four inscriptions, and the crew is sure of two. A plaster copy can come out back to front, so nobody can trust copies C and D yet.'],
  ['Sol', 'Sol says that the two signs share an end, but not which end. That scan fits beside either of the others.'],
  ['The twist', 'All three told the truth. One scanner had left and right the wrong way round, and nothing on screen gives it away.']
].forEach(([l, b], i) => note(s, l, b, {x: 6.25, y: [4.35, 5.2, 6.02][i], w: 6.5, h: 0.72}, 13));
text(s, 'Hologram heads adapted from a scan by Lee Perry-Smith, CC BY 3.0', {x: 6.25, y: 6.79, w: 6.5, h: 0.2, fontSize: 10, color: C.accent5, objectName: 'Image credit'});
s.addNotes('The room opens by itself when the seal breaks. Thirteen seconds of story come first, then three figures stand up behind the trestle. They are salvage workers recorded in 2097 as the roof began to fall, and they had scanned the real stones. Hand over page 10 now. Every word and mark stays on the cards, so nothing depends on pressing Play. The crew chooses the two scans it believes disagree, and the screen does not say whether it is right. If the crew argues about whom to believe, ask which two marks could not both be true of the same stone. If nobody knows what the room is for, point to the two paragraphs under its title, which are on page 10 as well.');

// 15b. Room III: the reconstruction
s = content('Running the mission', 'Room III: one reconstruction, submitted whole');
shot(s, 'stones.jpg', 0.6, 1.4, 6.1, 5.4, {alt: 'The second step, with both plaster copies on the trestle, all the evidence below them, and the four parts of the crew’s reconstruction beside it'});
[
  ['Arun and Mira disagree', 'They found two different signs at one edge of one stone. Sol names no edge.'],
  ['Turn the third stone over', 'The notebook says that the third word ends as the second ends. Wall B ends with the hook, so copy C has to read torch, waves, hook.'],
  ['Leave the fourth stone', 'Sol caught the torch and the fork at the same end, and the torch now stands at the left. Copy D already reads fork, eye, spindle, eye.'],
  ['Mira’s scanner was reversed', 'The fourth stone begins with the fork, as Arun’s scan shows. Mira’s eye belongs at the far end.']
].forEach(([l, b], i) => {
  const y = [1.42, 2.25, 3.3, 4.35][i];
  marker(pres, s, i + 1, 7.35, y + 0.2, 0.4, C);
  text(s, [{text: l, options: {bold: true, fontSize: 17, color: C.accent1, breakLine: true}}, {text: b, options: {fontSize: 14, color: C.text1}}], {x: 7.75, y, w: 5.0, h: i ? 1.0 : 0.8, objectName: `Part ${i + 1}`});
});
s.addShape(pres.shapes.ROUNDED_RECTANGLE, {x: 7.15, y: 5.4, w: 5.6, h: 1.3, rectRadius: 0.06, fill: {color: C.accent3, transparency: 72}, line: {color: C.accent3, width: 1}, objectName: 'Price card'});
text(s, [{text: 'All four parts at once', options: {bold: true, fontSize: 16, breakLine: true}}, {text: 'The machine never says which part is wrong. The first mistake is free, and every later one costs 15 seconds. Choosing, turning and naming cost nothing.', options: {fontSize: 14}}], {x: 7.37, y: 5.4, w: 5.2, h: 1.3, color: C.text1, valign: 'middle', objectName: 'Price'});
s.addNotes('Copy C was cast from the third stone and copy D from the fourth, and in this room the screen calls them by their stones. The order matters. The notebook settles the third stone, Sol’s sweep then settles the fourth, and the fourth stone settles the scanner. A reversed scanner would move both of Sol’s marks to the other end together, so the sweep holds whether or not Sol’s scanner was at fault. If the crew argues about whom to trust, ask what a reversed scanner cannot spoil. The walls, the notebook, and two marks caught in one sweep. If it submits one guess after another, ask what each part rests on. The machine keeps every choice, and it charges nothing for an empty part or for the same account sent again.');

// 15b2. Room III: the proof
s = content('Running the mission', 'Room III: the scans shine on the stones');
const pr = shot(s, 'proof.jpg', 0.6, 1.4, 12.1, 3.75, {alt: 'The three figures throw their marks onto the two plaster copies, and Mira’s mark has crossed to the far end of the fourth stone'});
[
  ['When it all fits', 'The marks turn to gold and the machine accepts all four parts. Mira’s mark has crossed to the eye at the far end.'],
  ['When it does not', 'The marks go out. The machine says that the account does not fit all of the evidence, and that the crew should look again at what stays the same when a scan is reversed.'],
  ['The near miss', 'The third stone as found, the fourth turned over and Arun’s scanner fit all three scans. That is the truth in a mirror, and only the notebook rules it out.']
].forEach(([l, b], i) => note(s, l, b, {x: 0.6 + i * 4.1, y: 5.35, w: 3.9, h: 1.5}));
s.addNotes('This takes six seconds and plays after every submission, right or wrong. The clock is charged only when the marks have gone out, so it never gives the answer away. The mark of the scanner the crew accuses crosses to the other end, because a reversed scanner puts it there. If a crew insists that all three scans fit, agree, and ask what else in the hall it has not used yet. When the account is right the screen says that all three told the truth, and that even so no scan was enough to trust by itself. That is the first half of the lesson. The second half comes with the samples.');

// 15c. Room III: what the machine needs
s = content('Running the mission', 'Room III: how much certainty can they afford?');
const dl = shot(s, 'dial.jpg', 0.6, 1.45, 7.2, 5.0, {alt: 'Grover’s machine in the inspector after two estimates, with 40 qubits, 800,000 turns and 8 samples, 8:00 on the clock, and the line about the broken coil under the turns'});
text(s, 'Hand over page 11 now. It holds the manual page and a table for what the crew tries.', {x: 0.6, y: dl.y + dl.h + 0.12, w: 7.2, h: 0.35, fontSize: 13, color: C.accent5, objectName: 'Machine caption'});
[
  ['Register, 40 qubits', 'It starts at 5, and every qubit doubles the places. Below 40 the needle stays at rest and no run can be bought. Each qubit above 40 adds 15 seconds.'],
  ['Turns, about 800,000', 'One probability estimate costs a minute and shows how far its turns moved the needle. The rest is division, because the record stands upright at 90°.'],
  ['Samples, about 8', 'The machine starts at 1, and the crew has to ask for more. Each one sends it through all its turns again.'],
  ['What you never say', 'A qubit count, a number of turns or a number of samples. The chance of success stands on your desk’s State list and never on the crew’s screen.']
].forEach(([l, b], i) => note(s, l, b, {x: 8.15, y: [1.45, 2.85, 4.25, 5.4][i], w: 4.6, h: [1.35, 1.35, 1.1, 1.4][i]}));
s.addNotes(`This is the decision the room is built around. A classical scan comes first. It costs 30 seconds, counts ${num(E.HALL)} records and says that reading them all would take 15 hours 16 minutes. The machine then starts at 5 qubits, 10,000 turns and a single sample, and changing them is free. The needle stands upright after a quarter of pi times the square root of the number of records, which is ${num(best)} turns. At 820,000 turns one sample names the record ${Math.round(100 * E.odds(g40, 820000))}% of the time with 40 qubits, ${Math.round(100 * E.odds(E.groverModel(Q, 41), 820000))}% with 41 and ${Math.round(100 * E.odds(E.groverModel(Q, 42), 820000))}% with 42. An estimate costs one minute whatever the settings, nearly as much as a run with the right turns and eight samples, and watching one again is free. The laboratory has a quantum estimator too, so call this one the probability estimator in full.`);

// 15c2. Room III: the slips
s = content('Running the mission', 'Room III: the machine makes mistakes');
const upTo = [...Array(31)].map((_, i) => i * 100000);   // as far as the slider goes
s.addChart(pres.charts.LINE, [['If nothing slipped, as the needle shows it', E.chance], ['The damaged machine', E.odds]].map(([name, f]) => ({name, labels: upTo.map(k => (k / 1e6).toFixed(1)), values: upTo.map(k => +f(g40, k).toFixed(4))})), {
  x: 0.5, y: 1.35, w: 7.9, h: 5.45, objectName: 'Slips chart',
  showTitle: true, title: 'How often one sample names the record, with 40 qubits', titleFontSize: 14, titleColor: HEX.ink, titleFontFace: '+mn-lt',
  chartColors: [HEX.ochre, HEX.night], lineSize: 2.5, lineDataSymbol: 'none',
  valAxisMinVal: 0, valAxisMaxVal: 1, valAxisMajorUnit: 0.25, valAxisLabelFormatCode: '0%', valAxisLabelFontSize: 12, valAxisLabelColor: HEX.slate, valAxisLabelFontFace: '+mn-lt',
  catAxisLabelFrequency: 5, catAxisLabelFontSize: 12, catAxisLabelColor: HEX.slate, catAxisLabelFontFace: '+mn-lt', showCatAxisTitle: true, catAxisTitle: 'Turns, in millions', catAxisTitleFontSize: 12, catAxisTitleColor: HEX.slate,
  valGridLine: {color: HEX.rule, size: 0.75}, catGridLine: {style: 'none'},
  showLegend: true, legendPos: 'b', legendFontSize: 13, legendFontFace: '+mn-lt', legendColor: HEX.ink
});
[
  ['What the crew reads', '“One coil of the stabiliser broke in the war. The machine can still search, but it may slip on any turn, and then the sample names any shelf at all. Nothing shows you when.”'],
  ['What it does', 'Even with the needle upright, three samples in five name a shelf at random. More turns bring more slips, so anything from 500,000 to 850,000 is about as good as the best.'],
  ['What to trust', 'A label that comes back. Two slips hardly ever name the same shelf out of a trillion.'],
  ['What you never say', 'That one sample is not enough, or how often the machine slips. The crew has to work that out.']
].forEach(([l, t], i) => text(s, [{text: l, options: {bold: true, fontSize: 16, color: C.text1, breakLine: true}}, {text: t, options: {fontSize: 14, color: C.accent5}}], {x: 8.75, y: [1.45, 3.05, 4.65, 5.7][i], w: 4.0, h: [1.5, 1.5, 0.95, 1.0][i], objectName: `Slips note ${i + 1}`}));
s.addNotes('The machine starts at a single sample, and what it names looks like an answer. Six times in ten it is the wrong shelf. The needle shows what a sound machine would do, so it can stand upright and the sample can still be wrong. The broken coil stands to the right of the dial and its light comes and goes, but that is only a picture and does not mark a slip. Nothing does. Listen for somebody who asks how the crew would know. The part of the samples that never slipped halves with every 600,000 turns a sample takes, so a run that turns too far finds almost nothing. In 36,894 simulated runs in which a label came back, it was the record’s every time.');

// 15d. Room III: what a run costs
s = content('Running the mission', 'Room III: what a run costs');
const right = t => { const h = head(t); h.options.align = 'right'; return h; };
const turn = [100000, 400000, 600000, 800000, 820000, 1000000, 1600000].map(k => [num(k), `${(E.lean(g40, k) * 180 / Math.PI).toFixed(1)}°`, E.odds(g40, k) < 0.01 ? 'under 1%' : `${Math.round(100 * E.odds(g40, k))}%`, ...[1, 8, 64].map(n => span(E.runCost(40, k, n).total))]);
s.addTable([['Turns, 40 qubits', 'Needle', 'One sample names the record', '1 sample', '8 samples', '64 samples'].map(right), ...turn.map((r, i) => { const good = /^8[02]0,000$/.test(r[0]); return r.map((v, j) => cell(v, i, {align: 'right', bold: good && j < 5, color: good && j < 5 ? C.accent1 : C.text1})); })], Object.assign({x: 0.6, y: 1.45, w: 7.4, colW: [1.35, 1.0, 1.75, 1.1, 1.1, 1.1], rowH: 0.4, objectName: 'Price table'}, TBL));
note(s, 'How the price is made', '30 seconds, plus 15 for each qubit above 40, plus 1 for each sample, plus 1 for every 200,000 turns of all the samples together. The screen shows each part, the total and the time left before anything is bought.', {x: 0.6, y: 5.35, w: 7.4, h: 1.35});
card(s, 8.4, 1.45, 4.35, 2.0, C.text2, 'Question card');
text(s, [{text: 'Is the extra evidence worth 4:40?', options: {bold: true, fontSize: 17, color: C.background1, breakLine: true}}, {text: 'With 8:00 on the clock, 8 samples at 800,000 turns leave 6:50 and 64 leave 2:10. Eight find the record nine times in ten. If they do not, eight more cost 1:10.', options: {fontSize: 14, color: C.accent6}}], {x: 8.65, y: 1.55, w: 3.9, h: 1.8, paraSpaceAfter: 4, valign: 'middle', objectName: 'Question'});
const wo = shot(s, 'worth.jpg', 8.4, 3.7, 4.35, 1.95, {alt: 'The machine asks before a long run, with the price and the time that would be left'});
text(s, 'The machine asks first when an estimate or a run takes two minutes, half of the time left, or the clock past zero.', {x: 8.4, y: wo.y + wo.h + 0.15, w: 4.35, h: 0.8, fontSize: 14, color: C.accent5, objectName: 'Ask caption'});
s.addNotes('A careful crew pays 2:40 for this part, for the scan, one estimate and one run of 800,000 turns with eight samples. Three estimates and 64 samples bring it to 9:20. Do not settle the question for the crew. If someone reaches for a large number of samples, ask what would have to come back before they believed it. The crew sees the needle and the price, and never the chance. That eight samples find the record nine times in ten is simulated, with two checks and the labels read.');

// 15e. Room III: the bars
s = content('Running the mission', 'Room III: sixteen bars and two checks');
const ba = shot(s, 'bars.jpg', 0.6, 1.45, 6.9, 4.5, {alt: 'Eight samples at 400,000 turns. Aisle 6 has the tallest bar, and the crew has looked behind aisle 12, where one shelf label stands twice'});
text(s, 'Eight samples at 400,000 turns. Aisle 6 is the tallest bar. The crew has looked behind aisle 12.', {x: 0.6, y: ba.y + ba.h + 0.15, w: 6.9, h: 0.35, fontSize: 13, color: C.accent5, objectName: 'Bars caption'});
card(s, 7.9, 1.45, 4.85, 0.75, C.text2, 'Aisle card');
text(s, 'The record is in aisle 12', {x: 8.15, y: 1.45, w: 4.4, h: 0.75, fontSize: 18, bold: true, color: C.background1, valign: 'middle', objectName: 'Aisle'});
note(s, 'An aisle is not a shelf', 'Choosing a bar is free and shows its shelf labels. Here aisle 6 is three different shelves, and aisle 12 is one shelf twice. That one is worth checking.', {x: 7.9, y: 2.35, w: 4.85, h: 1.25});
note(s, 'Two checks for each run', 'A check opens the shelf that came up most often in the aisle. After two wrong ones the machine has to run again.', {x: 7.9, y: 3.65, w: 4.85, h: 1.0});
s.addTable([['Turns', 'Samples', 'Price', 'Tallest bars', 'Labels first'].map(right), ...[[100000, 64, '33%', '62%'], [400000, 8, '78%', '79%'], [800000, 1, '40%', '40%'], [800000, 8, '90%', '91%'], [1600000, 64, 'under 1%', 'under 1%']].map(([k, n, a, b], i) => [num(k), String(n), span(E.runCost(40, k, n).total), a, b].map(x => cell(x, i, {align: 'right'})))], Object.assign({x: 7.9, y: 4.8, w: 4.85, colW: [1.05, 0.9, 0.75, 1.1, 1.05], rowH: 0.32, objectName: 'Simulated results'}, TBL, {fontSize: 13}));
text(s, 'How often two checks find the record, simulated 20,000 times for each row. One make-believe crew checks its tallest bars, the other goes first where a label comes back.', {x: 0.6, y: 6.4, w: 6.9, h: 0.55, fontSize: 13, color: C.accent5, objectName: 'Simulated note'});
s.addNotes('The bars stand in the order of the aisles and are all drawn alike, so nothing on screen points at a winner, and the screen never explains the labels. The only clue is a note somebody wrote on the manual page by hand. We returned to the same aisle three times yesterday. Three different shelves. Sol told me to write down the shelf numbers next time. Luck hardly ever names one shelf out of a trillion twice, so a label that comes back is strong evidence, and samples that slipped are spread over all sixteen aisles. The labels are new for every run. A crew may leave the samples, change the settings and come back to them. A new run replaces them, and the machine asks before it does. No real crew has played this version yet, so the figures say something about the model and nothing about people.');

// 15e2. Room III: more samples
s = content('Running the mission', 'Room III: is that enough evidence?');
const mo = shot(s, 'more.jpg', 0.6, 1.45, 6.9, 4.5, {alt: 'Eight samples, four of them taken later. A bronze line on each bar marks its height after the first four, and aisle 12 has grown from one to three'});
text(s, 'Four samples, then four more. The bronze lines show where the bars stood before.', {x: 0.6, y: mo.y + mo.h + 0.15, w: 6.9, h: 0.35, fontSize: 13, color: C.accent5, objectName: 'More caption'});
note(s, 'Four more samples', 'Until the crew opens a shelf, it can add four samples to the run it has. It can do so again and again, up to 128. After the first check the offer is gone.', {x: 7.9, y: 1.4, w: 4.85, h: 1.25});
note(s, 'What they cost', `10 seconds to start the machine again, and what four samples cost. That is ${E.moreCost(400000)} seconds at 400,000 turns and ${E.moreCost(800000)} at 800,000.`, {x: 7.9, y: 2.7, w: 4.85, h: 1.0});
card(s, 7.9, 3.9, 4.85, 2.05, C.text2, 'Worth card');
[['40%', 'from one sample'], ['76%', 'after four more']].forEach(([n, l], i) => {
  text(s, n, {x: 8.15 + i * 2.3, y: 4.0, w: 2.1, h: 0.8, fontFace: SERIF, fontSize: 40, bold: true, color: C.accent2, valign: 'middle', objectName: `Worth ${i + 1}`});
  text(s, l, {x: 8.15 + i * 2.3, y: 4.8, w: 2.05, h: 0.5, fontSize: 14, color: C.accent6, objectName: `Worth ${i + 1} label`});
});
text(s, 'Found within two checks at 800,000 turns, simulated', {x: 8.15, y: 5.45, w: 4.4, h: 0.35, fontSize: 13, color: C.accent6, objectName: 'Worth note'});
text(s, 'The first sample names a shelf, and the screen offers to open it. Listen for somebody who says that one answer is no evidence yet.', {x: 7.9, y: 6.12, w: 4.85, h: 0.8, fontSize: 14, bold: true, color: C.accent1, objectName: 'Moment'});
s.addNotes('This is the second half of the lesson. A few samples can look convincing and show very little. The old samples stay, the new ones pile up on them, and the crew sees its evidence grow. The same moment can come later. With 800,000 turns, 32 runs in 100 bring four samples from four different aisles. Two checks then find the record 36 times in 100, and after four more samples 81 times. A crew that takes one sample and then four more, twice at the most, until a label comes back finds the record in 94 of 100 runs and pays 1:15 on average. Eight samples bought at once are still ten seconds cheaper than four and then four more. All of these figures are simulated on the game’s own engine, and the crew never sees them.');

// 15f. Room III: the record
s = content('Running the mission', 'Room III: the maker’s record');
const re = shot(s, 'record.jpg', 0.6, 1.45, 12.1, 3.95, {alt: 'The maker’s record, the hall’s four words in signs with their letters below, beside Sol’s last recording'});
[
  ['What it gives', 'The hall’s four words beside their letters, ΗΛΙΟΣ, ΥΔΩΡ, ΠΥΡ and ΓΑΙΑ. The torch is Π, the fork is Γ and the eye is Α.'],
  ['Reversed on your rubbing', 'The crew’s own rubbing of copy C still faces the way it was found. A crew that misses this reads the torch as rho.'],
  ['Sol’s last recording', 'It plays once by itself, and says that all three workers got out. Then the crew takes the record to the inner door.']
].forEach(([l, t], i) => note(s, l, t, {x: 0.6 + i * 4.1, y: re.y + re.h + 0.3, w: 3.8, h: 1.35}));
text(s, 'Hologram head adapted from a scan by Lee Perry-Smith, CC BY 3.0', {x: 8.8, y: 6.79, w: 3.95, h: 0.2, fontSize: 10, color: C.accent5, objectName: 'Image credit'});
s.addNotes('The page is the maker’s own, from 2077, twenty years older than the recordings. It is what the crew saw it needed when it stood under the inner door. The words mean sun, water, fire and earth. The page does not say so, and the crew never needs the meanings to build its alphabet.');

// 16. Room IV
s = content('Running the mission', 'Room IV: the inner door');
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
[['Torch read as rho', 'The rubbing of copy C still faces the way it was found. Read forwards, it gives the torch rho (Ρ), and the lintel stays dark.'], ['The word is theirs to translate', 'Nothing on screen says what ΑΣΠΙΣ means. Three hints lead to it without naming it. ASPIS and ASP are refused.']].forEach(([l, t], i) => note(s, l, t, {x: 0.6 + i * 4.1, y: 5.05, w: 3.85, h: 1.4}));
const kpd = shot(s, 'c_keypad.jpg', 9.05, 1.45, 3.7, 3.55, {alt: 'The inspector keypad with 744353 entered'});
text(s, [{text: 'S 7, H 4, I 4, E 3, L 5 and D 3, one press for each letter on the old phone keys.', options: {breakLine: true}}, {text: 'Players see the keys dull and dead until the lintel glows. The inspector keeps them live.'}], {x: 9.05, y: kpd.y + kpd.h + 0.2, w: 3.7, h: 1.45, fontSize: 14, color: C.accent5, paraSpaceAfter: 6, objectName: 'Keypad mapping'});
s.addNotes('The crew builds its own alphabet from the record, laying each word under its wall or copy. Only the four lintel signs matter. The crew, which typed Greek at the archive, must read ΑΣΠΙΣ as a Greek word and translate it (aspis, the round shield) as SHIELD, then key it letter by letter. The Hint button has three nudges here. The word is a very old one, a mother in Sparta once handed the thing to her son, and the buttons are those of an old telephone. None of them names the language or the word. Spelling ASPIS, or reading it as asp, costs 15 seconds a try. Decide before the event whether teams may use phones or dictionaries, and tell every team the same.');

// 17. Time and penalties
s = content('Running the mission', 'Time and penalties');
s.addTable([[head('Action'), head('Mission time')], ...[
  ['A hint', '2 minutes'], ['An optimiser run', '5 seconds'], ['Wrong lamps, or a refused trial energy', '15 seconds each'], ['An estimator run', 'Free below 26 qubits, then it doubles'],
  ['A scan of the archive', '30 seconds, once'], ['An entry opened in the roll', '5 seconds'], ['A wrong keeper’s seal', '10 seconds'], ['A reconstruction turned down', 'The first is free, then 15 seconds each'], ['A new probability estimate', '1 minute'],
  ['A run of Grover’s machine', `${span(E.runCost(40, 800000, 8).total)} for 800,000 turns and 8 samples`], ['Four more samples, before a check', `${span(E.moreCost(400000))} at 400,000 turns, ${span(E.moreCost(800000))} at 800,000`], ['Looking behind a bar, checking an aisle', 'Free, two checks for each run'], ['A wrong pull of the lever, or a wrong code', '15 seconds each']
].map((r, i) => [cell(r[0], i), cell(r[1], i)])], Object.assign({x: 0.6, y: 1.45, w: 6.9, colW: [3.45, 3.45], rowH: 0.345, objectName: 'Costs'}, TBL, {fontSize: 13}));
text(s, 'Every price stands on the screen before a run starts. Nothing is refused for lack of time. A run that would pass zero shows a red warning and asks first, and then the clock runs on as Overtime.', {x: 7.9, y: 1.4, w: 4.85, h: 1.3, fontSize: 14, color: C.text1, objectName: 'Past zero rule'});
const pz = shot(s, 'confirm_past.jpg', 7.9, 2.55, 4.85, 2.15, {alt: 'The question before a run that would pass zero, headed Past the landing window'});
const ro = shot(s, 'report_over.jpg', 7.9, pz.y + pz.h + 0.22, 4.85, 0.9, {alt: 'The final report of a crew that ran past zero, with the run that caused it'});
text(s, 'The question before a run that would pass zero, and the final report of a crew that said yes.', {x: 7.9, y: ro.y + ro.h + 0.1, w: 4.85, h: 0.45, fontSize: 12, color: C.accent5, objectName: 'Overtime caption'});
text(s, 'Offer a hint when a team has made no progress for about four minutes. Only facilitators use Pause.', {x: 0.6, y: 6.55, w: 12.1, h: 0.35, fontSize: 15, bold: true, color: C.accent1, objectName: 'Hint advice'});
s.addNotes('Runs of two minutes or more ask first. At Grover’s machine so does anything that takes half of the time left, and any run that would carry the clock past zero asks as well. If the crew goes ahead, the clock runs on as Overtime and the game carries on. The final report adds a Past the landing window figure in red and lists every run or hint that went past zero, with what it cost and how much time was left when it began. Decide before the event whether a team may finish in overtime.');

// 18. Hints follow progress
s = content('Running the mission', 'Hints follow the crew’s progress');
shot(s, 'hint_warning.jpg', 0.6, 1.45, 6.0, 4.6, {alt: 'A hint window with one hint about the six lamps and a red warning that the lamps will not open the estimator'});
[
  ['The current step', 'Each hint is about the step the crew is on, judged only from what the screen already shows. Hints for finished steps drop away.'],
  ['The first wrong entry', 'If an entry is wrong, the hint names the earliest one in red and gives a clue that points back to its source. Empty boxes are never wrong.'],
  ['Three nudges for every step', 'First another way to look at it, then a true story or a verse, then a sharper nudge. None gives a code, a word, a sign or a setting.'],
  ['Where do we stand?', 'After the third hint the button changes its name. Each press then reports how far the crew has come within the step, for the same two minutes.']
].forEach(([l, b], i) => note(s, l, b, {x: 6.95, y: 1.45 + i * 1.2, w: 5.8, h: 1.12}));
text(s, 'The inspector’s State list shows the crew’s step and its first wrong entry at any moment.', {x: 0.6, y: 6.45, w: 12.1, h: 0.4, fontSize: 15, bold: true, color: C.accent1, objectName: 'Desk note'});
s.addNotes('The step comes from what the crew has filled in, accepted, filed or opened, so it never reveals whether an entry is right. A hint first checks every entry in the order of play. In the laboratory these are the surveys, the lamps, the trial energies, the certificates and the dials. In the hall they are the two wall words, a letter crossed out of the keeper’s square by mistake, and his seal. In the last shift they are the four parts of the last reconstruction the machine turned down, and the turns of a run that found nothing. The screen never says which part was wrong, so there a hint is worth its two minutes. At the door they are the four lintel signs. The first wrong one gets a red warning and a clue, and the hint ends there. At Grover’s machine a hint calls the turns too few or too many only after a run that was paid for and lost, so nobody can buy the answer with hints.');

// 19. The hints, step by step
const hints = (title, rows, notes) => {
  s = content('Running the mission', title);
  s.addTable([[head('Step'), head('Another way to look'), head('A story or a verse'), head('A sharper nudge')], ...rows.map((r, i) => r.map((v, j) => cell(v, i, {bold: j === 0})))], Object.assign({x: 0.6, y: 1.4, w: 12.1, colW: [2.4, 3.45, 3.05, 3.2], rowH: 0.45, objectName: 'Hints by step'}, TBL, {fontSize: 13}));
  s.addNotes(notes);
};
hints('Hints in the laboratory and the hall', [
  ['Reading a survey', 'Lay the scan beside the catalogue', 'A verse on sites and broken lines', 'Match the site count, then each line'],
  ['The six lamps', 'Read the four verse lines together', 'Leibniz and the Book of Changes', 'How a row of twos carries'],
  ['A start state', 'The night log, Thursday to Friday', 'Galton and the weight of an ox', 'The place around which the runs gather'],
  ['A certificate', 'A dial is the gap between two energies', 'Kepler and eight minutes of arc', 'Would it change on a finer look?'],
  ['The four dials', 'One digit for how far each sample strayed', 'A verse on two energies that part', 'Work out Tuesday’s lock for yourself'],
  ['The words on the walls', 'Keep the meaning, change the language', 'The sayings cut into Apollo’s temple', 'One letter under each sign'],
  ['The locked machine', 'A lock is worth trying', 'Ali Baba outside the cave', 'Press Try to open Grover’s machine'],
  ['The keeper’s square', 'Spell his words in letters first', 'Lines carved the way an ox ploughs', 'Cross out his words and read what is left'],
  ['The keepers’ roll', 'Order lets you skip names', 'Yes and No in A Christmas Carol', 'Open the middle of what is left']
], 'The full text of every hint, warning and clue is in the coordinator manual. In the laboratory the selected tray comes first, so a crew working on sample C gets hints about C. A hint read for one survey is not repeated for the next, and the crew moves on to the next hint of the same kind. After the third hint of any step, the button reports where the crew stands.');
hints('Hints in the last shift and at the door', [
  ['The three recordings', 'Nobody lied, so find two marks that clash', 'Four witnesses in the film Rashomon', 'The stone first, then the edge'],
  ['The two plaster copies', 'Three things that a mirror cannot fool', 'Leonardo’s mirror writing', 'Notebook for the third, Sol for the fourth'],
  ['The reversed scanner', 'Settle the stones first, then the scanner', 'Billy the Kid’s photograph', 'Read the left end of the fourth stone'],
  ['The size of the archive', 'Only a scan can say how large it is', 'Callimachus’s library at Alexandria', 'Run the classical scan'],
  ['The register', 'A rule on the page, two numbers on screen', 'Rice on the chessboard', 'Keep doubling, and not one too far'],
  ['How far to turn', 'One estimate shows the angle, paper is free', 'Eratosthenes and the well at Syene', 'How often it goes into a quarter circle'],
  ['How many samples', 'Yours slips, so what is one sample worth?', 'The twenty-two clocks of HMS Beagle', 'Take enough of them to see which agree'],
  ['Reading the samples', 'Slips scatter, and the others agree', 'Petersen and the fish he had marked', 'What is each bar made of?'],
  ['The lintel', 'The record is a key to the rubbings', 'Champollion and the Rosetta stone', 'Four signs, one rubbing still reversed'],
  ['The word above the door', 'It is a very old word', 'What a mother in Sparta said', 'The letters of an old telephone']
], 'Eight of the nineteen steps are in the last shift. At Grover’s machine the report under Where do we stand? reads back the last estimate, or sets the tallest bar beside the next one and says whether any shelf label has come up twice. No report gives a letter, a seal, a label or an aisle, and none says whether a setting is good enough.');

// 20. Where teams get stuck
const stuck = (title, rows, notes) => {
  s = content('Running the mission', title);
  s.addTable([[head('Where'), head('What you see'), head('Ask, without telling')], ...rows.map((r, i) => r.map((v, j) => cell(v, i, {bold: j === 0})))], Object.assign({x: 0.6, y: 1.4, w: 12.1, colW: [2.0, 4.0, 6.1], rowH: rows.length > 13 ? 0.355 : 0.38, objectName: 'Sticking points'}, TBL, {fontSize: 13}));
  s.addNotes(notes);
};
stuck('Stuck in the laboratory or the hall', [
  ['Lamps', 'Lamps set from the first six digits', 'Which end of the sum does the sea take?'],
  ['Lamps', 'Rows written right to left', 'Which coupling does the survey number first?'],
  ['Preparation', 'A single run typed as the trial energy', 'How many runs did Friday’s crew use?'],
  ['Estimator', 'A certificate filed at 8 to 20 qubits', 'Would that number move if you looked more finely?'],
  ['Lock', 'Right digits, dials not catching', 'Can every certificate on the shelf show its digit?'],
  ['Walls', 'Wall words in Latin letters', 'How many signs does the wall have? What do the letters under the signs look like?'],
  ['Hall', 'Nobody knows what the search is for', 'What did you see at the end of the passage?'],
  ['Locked machine', 'The team never tries it', 'What happens if you try the padlocked one?'],
  ['Square', 'Hunting for the signs themselves', 'What letters do the walls give these signs?'],
  ['Roll', 'Entries opened from the top, one by one', 'What does the roll’s order let you skip?'],
  ['Any step', 'A red warning in the hint window', 'Which entry does it name, and where does its clue send you?']
], 'Prompts are questions about what the team can already see. They never name a service, a trial energy or a qubit count.');
stuck('Stuck in the last shift or at the door', [
  ['Copies', 'Nobody knows why the copies matter', 'What must the machine be told, and which two of the four can you read for certain?'],
  ['Recordings', 'An argument about whom to believe', 'Which two marks could not both be true of the same stone?'],
  ['Reconstruction', 'One guess submitted after another', 'What does each of the four parts rest on? Which are you least sure of?'],
  ['Reconstruction', 'All three scans fit, and it still says no', 'They do fit. What else in this hall have you not used yet?'],
  ['Reconstruction', 'Copy D turned over as well', 'Could one sweep still catch both of Sol’s marks at one end?'],
  ['Machine', 'The needle does not move', 'Which of the two numbers under the register is larger?'],
  ['Machine', 'One estimate after another', 'How far did the first estimate move it, and where should it stand?'],
  ['Machine', 'Many samples, just to be safe', 'What would have to come back before you believed it?'],
  ['Bars', 'One sample, and its shelf opened at once', 'What did the machine say about itself? How would you know if it had slipped?'],
  ['Bars', 'The tallest bar checked at once', 'What is that bar made of?'],
  ['Bars', 'The bars are all much alike', 'Would you bet on any of them? What else could you buy with a few seconds?'],
  ['Bars', 'Two wrong aisles', 'Would you buy the same run again, or change something first?'],
  ['Door', 'Torch given rho (Ρ), lintel dark', 'Did you read every copy the same way round?'],
  ['Keypad', 'Lintel lit, the word not yet read', 'What have you called things in this alphabet so far?']
], 'Never name a number of qubits, turns or samples, or an aisle. At the keypad, do not name the language or say what the word means. The Hint button has three nudges for that step.');

// 21. Tools
section('Tools', 'Rehearse with the inspector build', 'The inspector build lets you set up any moment of the game.');

// 22. Inspector
s = content('Tools', 'The inspector build');
const dk = shot(s, 'c_desk_lab.jpg', 0.6, 1.45, 8.2, 5.2, {alt: 'The inspector build with the director’s desk and answers shown'});
const DB = dk.box;
[[1, DB.goto], [2, DB.shift], [3, DB.view], [4, DB.clock]].forEach(([n, b]) => { const q = dk.at(b[0] + b[2] - 12, b[1] + b[3] / 2); marker(pres, s, n, q.x, q.y, 0.3, C); });
legend(pres, s, [
  {label: 'Go to', text: 'Jump to any room or sample without earning it, or replay the way into the hall and the walk to the door.'},
  {label: 'The last shift', text: 'Start that room from its opening or at any step, with everything before it done.'},
  {label: 'View', text: 'Show answers or plain scan descriptions, or freeze the clock.'},
  {label: 'Set the clock', text: 'Put 60:00, 8:00, 1:40 or 0:20 on it, and see how the machine asks before a dear run.'}
], 9.15, 1.45, 3.6, C, ON_LIGHT, {rowH: 1.05, gap: 0.06, textSize: 13.5});
text(s, 'Further down you can set up a moment, run a service or an archive search, read the notes for the room, follow the State list and print the props.', {x: 9.15, y: 6.0, w: 3.6, h: 0.85, fontSize: 12, color: C.accent5, objectName: 'Desk note'});
s.addNotes('Rehearse every room here before the event. The archive searches on the desk include seven runs with their prices, among them a single sample, a good one, one with 64 samples that hardly turned and one turned too far. In the inspector the keypad stays live with the lintel dark, so it can be tested on its own.');

// 23. After the mission
section('After the mission', 'Debrief and record', 'Close each session with the debrief, then write down what happened.');

// 24. Debrief
s = content('After the mission', 'Debrief in five questions');
[
  ['How did you know when a difference was real?', 'It stopped changing as qubits were added.'],
  ['Why did the estimator need the optimiser’s average first?', 'Phase estimation needs a start state close to the one you want, and a classical method supplies it.'],
  ['When two honest scans disagreed, what settled it?', 'Evidence the fault could not spoil. The walls, the notebook, and two marks caught in one sweep.'],
  ['Why did ten looks find the keeper, when no scan could find the record?', 'The roll is in order, so each look halves what is left. The archive has no order.'],
  ['When did you know enough to open a shelf?', 'When the same shelf came back. One answer from a machine that slips can be anything.']
].forEach(([q, a], i) => {
  const x = 0.6 + (i % 3) * 4.1, y = 1.45 + Math.floor(i / 3) * 2.72, w = 3.9, h = 2.55;
  card(s, x, y, w, h, C.background2, `Question ${i + 1}`);
  marker(pres, s, i + 1, x + 0.42, y + 0.42, 0.38, C);
  text(s, q, {x: x + 0.75, y: y + 0.22, w: w - 0.95, h: 1.15, fontFace: SERIF, fontSize: 15.5, bold: true, color: C.text1, objectName: `Question ${i + 1} text`});
  text(s, [{text: 'Listen for: ', options: {bold: true, color: C.accent1}}, {text: a, options: {color: C.accent5}}], {x: x + 0.25, y: y + 1.42, w: w - 0.45, h: 1.05, fontSize: 14, objectName: `Question ${i + 1} answer`});
});
card(s, 8.8, 4.17, 3.9, 2.55, C.text2, 'How to run it');
text(s, [{text: 'Before you start', options: {bold: true, fontSize: 16, color: C.background1, breakLine: true}}, {text: 'Ask these before the crew reads the cards on the last screen. End with the question behind the last shift. How much evidence is enough to trust a conclusion?', options: {fontSize: 14, color: C.accent6}}], {x: 9.05, y: 4.42, w: 3.45, h: 2.1, paraSpaceAfter: 6, objectName: 'How to run it text'});
s.addNotes('The last screen carries three short cards that back these questions up, on the decimals, the search, and why we build quantum computers at all. The third question reaches beyond the game. A careful reader looks for evidence that a fault cannot touch before choosing whom to believe. The fifth is about trust. The machine sounded just as sure when it had slipped, and more samples were the only way to find out. The crew has met the last question twice, with three scans that seemed to contradict each other and with a sample that seemed to be an answer. Let the people who found each answer speak first.');

// 25. Honest physics
s = content('After the mission', 'Keep the physics honest');
[
  ['Solvable classically', 'Each material is a one-electron model that an ordinary computer solves exactly. The optimiser stands in for approximate methods on large molecules.'],
  ['Stylised costs', 'Mission costs and rates are game prices. Real phase estimation to five or six decimal places is expected to need error-corrected hardware.'],
  ['The broken stabiliser', 'A slip that names any shelf is the simplest textbook picture of noise. Real machines err in more ways and far more often, so a search this long needs error correction.'],
  ['A coherent archive', 'Grover’s search assumes the records can be queried in superposition through an oracle. Building that kind of memory is a hard open problem.'],
  ['A quadratic gain', 'The saving is about the square root of the number of checks, and each turn on real hardware is far slower than one classical check.'],
  ['Why simulation matters', 'Exact classical memory doubles with every interacting orbital. That is the honest case for quantum simulation.']
].forEach(([l, t], i) => {
  const y = 1.4 + i * 0.91;
  card(s, 0.6, y, 12.1, 0.8, C.background2, `Caveat ${i + 1}`);
  text(s, l, {x: 0.9, y, w: 3.0, h: 0.8, fontSize: 17, bold: true, color: C.accent1, valign: 'middle', objectName: `Caveat ${i + 1} label`});
  text(s, t, {x: 3.95, y, w: 8.5, h: 0.8, fontSize: 15, color: C.text1, valign: 'middle', objectName: `Caveat ${i + 1} text`});
});
s.addNotes('If a player asks whether a quantum computer could search a real archive this way today, the honest answer is no: the archive would need to be loaded into quantum memory, and the turns would be far slower than the game’s. Grover’s gain is real in the number of checks, and it is quadratic.');

// 26. Answer card
s = content('After the mission', 'Answer card');
[
  ['Laboratory', [...MOL.map(f => `${f.id} ${f.name}, ${f.mask.map(v => (v ? 'W' : 'I')).join(' ')}`), 'Lamps 001001', `Averages ${avgs.map(neg).join(', ')}`, 'Qubits from 25, 29, 26, 28', 'Dials 3725']],
  ['Hall of signs', ['Wall A: ΗΛΙΟΣ (sun)', 'Wall B: ΥΔΩΡ (water)', `Square leaves ${SEAL.keeper}`, `Roll entry ${SEAL.place}`, `Seal ${SEAL.seal}`]],
  ['The last shift', ['Arun and Mira disagree', 'Third stone (copy C) turned over', 'Fourth stone (copy D) as found', 'Mira’s scanner reversed', '40 register qubits', '800,000 to 820,000 turns', 'About 8 samples, for 1:10', 'Record in aisle 12, the label that repeats', 'ΗΛΙΟΣ, ΥΔΩΡ, ΠΥΡ, ΓΑΙΑ']],
  ['Inner door', ['Eye Α', 'Lyre Σ', 'Torch Π', 'Spindle Ι', 'Lintel ΑΣΠΙΣ, meaning SHIELD', 'Keypad 744353']]
].forEach(([t, rows], i) => {
  const x = 0.6 + i * 3.07, y = 1.45, w = 2.89, h = 5.3;
  card(s, x, y, w, h, C.background2, `${t} answers`);
  text(s, t, {x: x + 0.22, y: y + 0.25, w: w - 0.4, h: 0.5, fontFace: SERIF, fontSize: 20, bold: true, color: C.text1, objectName: `${t} title`});
  text(s, rows.map((r, j) => ({text: r, options: {breakLine: j < rows.length - 1, bold: /^Dials|^Keypad|^Record|^Lamps|^Seal|disagree$|reversed$|turns$/.test(r)}})), {x: x + 0.22, y: y + 0.9, w: w - 0.4, h: h - 1.1, fontSize: 14, color: C.text1, paraSpaceAfter: 6, objectName: `${t} list`});
});
s.addNotes('Print this slide and keep it face down beside you during the session.');

// 27. Record
s = content('After the mission', 'Record each session');
const cols = ['Date and device', 'Team size', 'Estimator opened', 'Doorway opened', 'Seal broken, looks', 'Reconstruction accepted, refusals', 'Record found, runs', 'Door opened, overtime', 'Hints', 'Wrong lamps or energies', 'First unclear moment'];
s.addTable([cols.map(c => ({text: c, options: {bold: true, fontSize: 11, color: C.background1, fill: {color: C.accent1}}})), ...[0, 1, 2, 3].map(i => cols.map(() => cell('', i)))], Object.assign({x: 0.6, y: 1.5, w: 12.1, colW: [1.3, 0.7, 1.0, 1.0, 1.0, 1.35, 1.1, 1.1, 0.65, 1.15, 1.75], rowH: [0.8, 0.75, 0.75, 0.75, 0.75], objectName: 'Session record'}, TBL));
text(s, 'The coordinator manual ends with this sheet to print, and a second one for the last shift. The first unclear moment matters most, with the looks in the roll, the reconstructions turned down, and the estimates and runs at Grover’s machine.', {x: 0.6, y: 5.55, w: 12.1, h: 0.8, fontSize: 15, color: C.accent5, objectName: 'Record note'});
s.addNotes('Fill one row per team. Note any moment where the crew asked you what to do. That is where a clue is too weak or too strong.');

(async () => {
  const out = require('path').join(__dirname, '..', 'lost-city-coordinator-briefing.pptx');
  await pres.writeFile({fileName: out});
  await applyTheme(out, THEME);
  console.log('wrote', out);
})();
