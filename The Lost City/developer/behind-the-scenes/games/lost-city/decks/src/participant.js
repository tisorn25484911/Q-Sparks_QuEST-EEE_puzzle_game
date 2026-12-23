// The Lost City, edition 3.1: crew briefing for participants. The story, then a tour of the screen with no answers.
'use strict';
const pptxgen = require('pptxgenjs');
// applyTheme writes the deck's theme colours; it comes with the pptx skill. Point APPLY_THEME at it.
const {applyTheme} = require(process.env.APPLY_THEME || './apply_theme.js');
const {SW, SH, img, shot, marker, legend} = require('./common');

const THEME = {
  name: 'Lost City Night',
  headFontFace: 'Century Schoolbook',
  bodyFontFace: 'Calibri',
  colors: {
    dk1: '222A31', lt1: 'F2F4F0', dk2: '22313F', lt2: 'ECEEE8',
    accent1: '2F7D6D', accent2: '9CCBBE', accent3: 'D2A04A', accent4: 'A58156', accent5: '2B3C4C', accent6: 'B7C3CC',
    hlink: '9CCBBE', folHlink: 'B7C3CC'
  }
};

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE';
pres.title = 'The Lost City: crew briefing';
pres.subject = 'Story and screen tour for participants, edition 3.1';
pres.author = 'QuEST@EEE';
pres.company = 'QuEST@EEE';
pres.theme = {headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace};
const C = pres.SchemeColor;
const SERIF = '+mj-lt';
const ON_DARK = {label: C.background1, text: C.accent6};

pres.defineSlideMaster({
  title: 'P_TITLE',
  background: {color: C.text2},
  objects: [
    {placeholder: {options: {name: 'title', type: 'title', x: 0.7, y: 1.75, w: 6.0, h: 1.9, fontSize: 54, bold: true, color: C.background1, align: 'left', valign: 'bottom', margin: 0}, text: ''}},
    {placeholder: {options: {name: 'body', type: 'body', x: 0.7, y: 3.8, w: 6.0, h: 0.8, fontSize: 24, italic: true, color: C.accent2, align: 'left', valign: 'top', margin: 0}, text: ''}}
  ]
});
pres.defineSlideMaster({
  title: 'P_CONTENT',
  background: {color: C.text2},
  objects: [
    {placeholder: {options: {name: 'title', type: 'title', x: 0.6, y: 0.36, w: 12.1, h: 0.85, fontSize: 34, bold: true, color: C.background1, align: 'left', valign: 'middle', margin: 0}, text: ''}},
    {text: {text: 'The Lost City', options: {x: 0.6, y: 7.0, w: 4, h: 0.3, fontSize: 11, color: C.accent6, margin: 0}}}
  ],
  slideNumber: {x: 12.15, y: 7.0, w: 0.6, h: 0.3, fontSize: 11, color: 'B7C3CC', align: 'right'}
});

const text = (s, t, o) => s.addText(t, Object.assign({isTextBox: true, margin: 0, valign: 'top'}, o));
const card = (s, x, y, w, h, fill, name, radius = 0.08) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, {x, y, w, h, rectRadius: radius, fill: {color: fill}, line: {color: fill, width: 0.5}, objectName: name});
// marker positions from capture boxes (CSS px): top-right corner, right of, under, top-left
const tr = (b, dx = 16, dy = 14) => [b[0] + b[2] - dx, b[1] + dy];
const rightOf = (b, d = 20) => [b[0] + b[2] + d, b[1] + b[3] / 2];
const under = (b, d = 16) => [b[0] + b[2] / 2, b[1] + b[3] + d];
const mark = (s, p, n, [cx, cy], d = 0.3) => { const q = p.at(cx, cy); marker(pres, s, n, q.x, q.y, d, C); };

// 1. Title
pres.addSection({title: 'The story'});
let s = pres.addSlide({masterName: 'P_TITLE', sectionTitle: 'The story'});
s.addImage({path: img('lab_title.jpg'), x: SW - 6.233, y: 0, w: 6.233, h: SH, altText: 'Two sample capsules on a laboratory bench, with a marble doorway behind them', objectName: 'Laboratory'});
s.addShape(pres.shapes.ROUNDED_RECTANGLE, {x: 0.7, y: 0.6, w: 1.75, h: 1.0, rectRadius: 0.1, fill: {color: '000000'}, line: {color: '3E5365', width: 0.75}, objectName: 'Logo badge'});
s.addImage({path: img('logo_dark.png'), x: 0.76, y: 0.64, w: 1.63, h: 0.92, altText: 'QuEST@EEE logo', objectName: 'Logo'});
s.addText('The Lost City', {placeholder: 'title'});
s.addText('A signal from Earth, 2102', {placeholder: 'body'});
text(s, 'QuEST@EEE, Qsparks escape room games', {x: 0.7, y: 4.75, w: 6, h: 0.4, fontSize: 16, color: C.accent6, objectName: 'Organiser'});
text(s, 'Crew briefing for six to ten players', {x: 0.7, y: 6.45, w: 6, h: 0.4, fontSize: 14, color: C.accent6, objectName: 'Audience'});
s.addNotes('Welcome the crew. Tonight they are the scouts of the Wayfarer, sent back to a ruined Earth in 2102 to answer a coded signal. The story comes first, then a tour of the screen. The tour shows how the controls work and leaves the crew to decide what to do with them. For the event itself, use the shorter q-sparks-briefing.pptx.');

// 2. The dispatch, as the crew's receiver shows it: a transmission panel over Earth from orbit
s = pres.addSlide({masterName: 'P_CONTENT', sectionTitle: 'The story'});
s.addImage({path: img('orbit_wide.jpg'), x: 0, y: 0, w: SW, h: SH, altText: 'The night side of Earth from orbit, with one signal pulsing from a ruined city and the scout ship above the horizon', objectName: 'Backdrop'});
s.addShape(pres.shapes.RECTANGLE, {x: 0, y: 0, w: SW, h: SH, fill: {color: '05090D', transparency: 45}, line: {color: '05090D', width: 0}, objectName: 'Shade'});
s.addText('Earth orbit, 2102', {placeholder: 'title'});
{
  const X = 0.6, Y = 1.45, W = 7.4, H = 4.15, T = 'A9D3DE', L = 0.22;
  s.addShape(pres.shapes.RECTANGLE, {x: X, y: Y, w: W, h: H, fill: {color: '0E1822', transparency: 8}, line: {color: '96C4D6', width: 0.75, transparency: 55}, objectName: 'Transmission panel'});
  [[X + 0.07, Y + 0.07, 1, 1], [X + W - 0.07, Y + 0.07, -1, 1], [X + 0.07, Y + H - 0.07, 1, -1], [X + W - 0.07, Y + H - 0.07, -1, -1]].forEach(([x, y, dx, dy], i) => {
    s.addShape(pres.shapes.LINE, {x: dx > 0 ? x : x - L, y, w: L, h: 0, line: {color: T, width: 1.25}, objectName: `Bracket ${i + 1}a`});
    s.addShape(pres.shapes.LINE, {x, y: dy > 0 ? y : y - L, w: 0, h: L, line: {color: T, width: 1.25}, objectName: `Bracket ${i + 1}b`});
  });
  [0.06, 0.1, 0.14, 0.18].forEach((h, i) => s.addShape(pres.shapes.RECTANGLE, {x: 0.98 + i * 0.07, y: 2.02 - h, w: 0.045, h, fill: {color: T, transparency: i === 3 ? 70 : 0}, line: {color: T, width: 0, transparency: 100}, objectName: `Signal bar ${i + 1}`}));
  text(s, 'Fleet command to the scout crew of the Wayfarer', {x: 1.35, y: 1.78, w: 5.2, h: 0.32, fontSize: 15, bold: true, color: 'A9C2CC', objectName: 'Dispatch from'});
  text(s, '2102', {x: 6.55, y: 1.78, w: 1.1, h: 0.32, fontSize: 15, bold: true, color: 'C9D9DF', align: 'right', objectName: 'Dispatch time'});
  s.addShape(pres.shapes.LINE, {x: 0.95, y: 2.22, w: 6.7, h: 0, line: {color: '96C4D6', width: 0.75, transparency: 55}, objectName: 'Header rule'});
}
text(s, [
  {text: 'The war with the Engineered began in 2078 on a colony world far from the Sun, and it has not stopped.', options: {breakLine: true}},
  {text: 'Two years ago our listening posts picked up a coded signal repeating from Earth, which no one has called home for a generation. We sent you back in the hope that it leads to the key that ends the war.', options: {breakLine: true}},
  {text: 'The city below is in ruins. The signal comes from a sealed laboratory beneath it. Four capsules stand there, each holding one molecule, beside machines built in 2055, the year quantum technology came of age. Whoever sent the signal hid a code inside those molecules. Find it, and find out why you were called home. Your landing window closes in sixty minutes.'}
], {x: 0.95, y: 2.38, w: 6.7, h: 3.05, fontSize: 16, color: 'DDE7EB', paraSpaceAfter: 9, objectName: 'Dispatch text'});
text(s, 'Earth and Moon imagery: Solar System Scope, CC BY 4.0', {x: 7.5, y: 6.98, w: 4.33, h: 0.28, fontSize: 10, color: 'B9C6CE', align: 'right', objectName: 'Image credit'});
s.addNotes('Read the dispatch aloud. Humanity has been at war with the Engineered, artificial beings, since 2078. A coded signal from Earth has brought the crew home to a sealed laboratory with four capsules, each holding one molecule. Whoever sent the signal hid a code inside them.');

// 3. Tonight's task
s = pres.addSlide({masterName: 'P_CONTENT', sectionTitle: 'The story'});
s.addText('Your task', {placeholder: 'title'});
s.addImage({path: img('marble_panel.jpg'), x: 0.6, y: 1.5, w: 7.0, h: 4.9, altText: 'Veined marble', objectName: 'Marble'});
s.addShape(pres.shapes.RECTANGLE, {x: 0.6, y: 1.5, w: 7.0, h: 4.9, fill: {color: C.background1, transparency: 60}, line: {color: C.background1, width: 0}, objectName: 'Marble light'});
// one sentence on each course of the stone, clear of the joints between them
[
  ['Find the code hidden in the four molecules and open the marble doorway.', 1.5, 1.86],
  ['Read the signs in the hall beyond it.', 3.36, 1.96],
  ['Give their word to the inner door and learn why you were called home.', 5.34, 1.06]
].forEach(([t, y, h], i) => text(s, t, {x: 1.0, y, w: 6.2, h, fontFace: SERIF, fontSize: 22, color: C.text1, valign: 'middle', objectName: `Task ${i + 1}`}));
text(s, '60:00', {x: 8.3, y: 1.75, w: 4.4, h: 1.5, fontFace: SERIF, fontSize: 88, bold: true, color: C.background1, objectName: 'Clock figure'});
text(s, 'on the mission clock', {x: 8.35, y: 3.3, w: 4.3, h: 0.45, fontSize: 18, color: C.accent2, objectName: 'Clock label'});
text(s, 'Hints, wrong tries and runs of the machines all take time off it. Past zero it runs on into overtime, and the final report notes it.', {x: 8.35, y: 4.05, w: 4.3, h: 1.6, fontSize: 16, color: C.accent6, objectName: 'Clock note'});
s.addNotes('Three things to do in sixty minutes. The whole crew shares the clock, and some actions cost time. The screen always says how much before you commit.');

// 4. Four rooms. The third keeps its secret: this deck must not give away what the crew finds there.
s = pres.addSlide({masterName: 'P_CONTENT', sectionTitle: 'The story'});
s.addText('Four rooms stand between you and the answer', {placeholder: 'title'});
const rooms = [
  ['The laboratory', 'Four capsules with their surveys, a certification bench with two services, and a marble doorway with four dials.', 'Its dials open the marble doorway.'],
  ['The hall of signs', 'Two carved walls, two plaster copies, a conservator’s notebook and the city archive’s terminal.', 'Its terminal holds a machine that somebody locked.'],
  ['The last shift', 'The same hall, once that machine has power. Nobody aboard knows what else the power will wake.', 'It ends with what you need for the last door.'],
  ['The inner door', 'Five signs cut into a lintel, and a bronze keypad.', 'Its keypad opens the door.']
];
rooms.forEach(([name, body, opens], i) => {
  const x = 0.6 + i * 3.1, y = 1.65, w = 2.8, h = 4.9;
  card(s, x, y, w, h, C.accent5, `Room ${i + 1} card`);
  marker(pres, s, i + 1, x + 0.5, y + 0.55, 0.5, C);
  text(s, name, {x: x + 0.25, y: y + 1.0, w: w - 0.35, h: 0.5, fontFace: SERIF, fontSize: 18, bold: true, color: C.background1, objectName: `Room ${i + 1} name`});
  text(s, body, {x: x + 0.25, y: y + 1.6, w: w - 0.5, h: 1.85, fontSize: 15, color: C.accent6, objectName: `Room ${i + 1} contents`});
  text(s, opens, {x: x + 0.25, y: y + 3.75, w: w - 0.5, h: 0.95, fontSize: 15, bold: true, color: C.accent2, objectName: `Room ${i + 1} opens`});
  if (i < 3) s.addShape(pres.shapes.CHEVRON, {x: x + w + 0.05, y: y + h / 2 - 0.14, w: 0.2, h: 0.28, fill: {color: C.accent3}, line: {color: C.accent3, width: 0}, objectName: `Arrow ${i + 1}`});
});
s.addNotes('The mission has four rooms, and each one opens the next. Only the laboratory is open at the start, and the hall opens when the marble doorway does. Say nothing more about the third room. The crew should meet it without warning.');

// 5. Crew and pack
s = pres.addSlide({masterName: 'P_CONTENT', sectionTitle: 'The story'});
s.addText('Your crew and your pack', {placeholder: 'title'});
text(s, [
  {text: 'Split into four small groups, one to each capsule in the laboratory.', options: {breakLine: true}},
  {text: 'Share one screen. One person drives, and everyone decides.', options: {breakLine: true}},
  {text: 'Your pack holds four survey sheets, the approved frameworks and the night log of the laboratory’s last crew.', options: {breakLine: true}},
  {text: 'Each survey sheet holds something the other groups will need.', options: {breakLine: true}},
  {text: 'A sealed envelope opens when the marble doorway does, and more sheets come later.'}
], {x: 0.6, y: 1.65, w: 5.4, h: 4.8, fontSize: 18, color: C.background1, paraSpaceAfter: 12, objectName: 'Crew notes'});
const trays = [['A', 'Harbour filters', 'From the harbour’s water filters. Still cold to the touch.'], ['B', 'Grid reserve', 'From the grid’s storage ribbon. Far longer than the rest.'], ['C', 'Rooftop farms', 'From the catalyst of the rooftop farms.'], ['D', 'Barrier ring', 'From the rim of the old harbour barrier.']];
trays.forEach(([k, name, note], i) => {
  const x = 6.55 + (i % 2) * 3.15, y = 1.65 + Math.floor(i / 2) * 2.4, w = 2.95, h = 2.2;
  card(s, x, y, w, h, C.accent5, `Tray ${k}`);
  text(s, k, {x: x + 0.25, y: y + 0.18, w: 0.8, h: 0.75, fontFace: SERIF, fontSize: 40, bold: true, color: C.accent3, objectName: `Tray ${k} letter`});
  text(s, name, {x: x + 0.25, y: y + 0.95, w: w - 0.5, h: 0.4, fontSize: 18, bold: true, color: C.background1, objectName: `Tray ${k} name`});
  text(s, note, {x: x + 0.25, y: y + 1.38, w: w - 0.5, h: 0.75, fontSize: 14, color: C.accent6, objectName: `Tray ${k} note`});
});
s.addNotes('Six to ten players make four small groups, one to each sample. Hand each group its own survey sheet, and put the approved frameworks and the night log in the middle. Keep the envelope with pages 6 to 8 sealed until the marble doorway opens. Pages 9, 10 and 11 stay with you, and the coordinator manual says when to hand them over.');

// 6. The screen
pres.addSection({title: 'The screen'});
s = pres.addSlide({masterName: 'P_CONTENT', sectionTitle: 'The screen'});
s.addText('Finding your way around the screen', {placeholder: 'title'});
let p = shot(s, 'p_lab_top.jpg', 0.6, 1.45, 7.9, 5.3, {alt: 'The laboratory screen with the 3D view, the top bar and the four sample trays'});
let B = p.box;
mark(s, p, 1, under(B.rooms, 22)); mark(s, p, 2, under(B.hint, 22)); mark(s, p, 3, under(B.pause, 22)); mark(s, p, 4, under(B.clock, 22)); mark(s, p, 5, [B.trays[0] + 4, B.trays[1] - 4]);
legend(pres, s, [
  {label: 'Rooms', text: 'Each room opens once you earn it. You can step back into an open room.'},
  {label: 'Hint', text: 'Follows your progress and flags wrong entries in red. Each costs 2 minutes.'},
  {label: 'Pause', text: 'For the facilitator. It stops the clock.'},
  {label: 'Mission clock', text: 'Sixty minutes, less anything your choices cost.'},
  {label: 'Sample trays', text: 'One for each surveyed material. A tray shows when its certificate is filed.'}
], 8.95, 1.5, 3.8, C, ON_DARK, {rowH: 0.86, gap: 0.16});
s.addNotes('This is the top of the laboratory. The bar along the top stays the same in every room. In the 3D view, a crew can drag a capsule to turn its molecule, and click the selected capsule to look closer. This is for looking only, and the work happens below.');

// 7. A survey
s = pres.addSlide({masterName: 'P_CONTENT', sectionTitle: 'The screen'});
s.addText('Reading a survey', {placeholder: 'title'});
p = shot(s, 'p_survey.jpg', 0.6, 1.45, 5.6, 5.4, {alt: 'Survey A with its scan, six numbered couplings and a line of verse'});
B = p.box;
mark(s, p, 1, [B.head[0] + B.head[2] / 2, B.head[1] + B.head[3] / 2], 0.32); mark(s, p, 2, rightOf(B.note, 40), 0.32); mark(s, p, 3, [B.scan[0] + 40, B.scan[1] + 40], 0.32); mark(s, p, 4, rightOf(B.verse, 40), 0.32);
legend(pres, s, [
  {label: 'Sample and size', text: 'Each survey names its sample and counts its carbon sites.'},
  {label: 'The crew’s note', text: 'A line from the survey crew about the material.'},
  {label: 'The scan', text: 'The framework as surveyed, with six numbered couplings drawn as the crew found them.'},
  {label: 'A line of verse', text: 'One line on each survey. The other groups hold the rest.'}
], 6.7, 1.55, 6.05, C, ON_DARK, {rowH: 0.9, gap: 0.12});
text(s, 'Your printed survey sheets carry the same scan and verse, with a table to note each coupling. Sample B’s long ribbon also comes with an enlarged view of its centre.', {x: 6.7, y: 5.75, w: 6.05, h: 1.05, fontSize: 16, color: C.accent2, objectName: 'Survey note'});
s.addNotes('Every sample has a survey, with a scan of its framework, six numbered couplings and one line of a verse. The same scans and verses are on the printed survey sheets, one for each group.');

// 8. The bench, estimator locked
s = pres.addSlide({masterName: 'P_CONTENT', sectionTitle: 'The screen'});
s.addText('The certification bench', {placeholder: 'title'});
p = shot(s, 'p_bench_locked.jpg', 1.0, 1.42, 4.0, 5.45, {alt: 'The certification bench with the quantum estimator locked behind six lamps'});
B = p.box;
mark(s, p, 1, tr(B.fw, 30, 12)); mark(s, p, 2, tr(B.cpl, 30, 12)); mark(s, p, 3, tr(B.svc, 30, 12)); mark(s, p, 4, rightOf(B.lamps, 40)); mark(s, p, 5, rightOf(B.open, 26)); mark(s, p, 6, rightOf(B.run, 26));
legend(pres, s, [
  {label: 'Framework', text: 'Choose the catalogue framework this scan was made from.'},
  {label: 'Couplings', text: 'Mark each numbered coupling as Intact or Weakened.'},
  {label: 'Service', text: 'Two services can certify a sample. The quantum estimator starts locked.'},
  {label: 'Six lamps', text: 'Tap a lamp to light it or put it out.'},
  {label: 'Open the estimator', text: 'Tries the lamps. A pattern it refuses adds 15 seconds.'},
  {label: 'Run', text: 'Sends the sample to the chosen service.'}
], 5.55, 1.5, 7.2, C, ON_DARK, {rowH: 0.72, gap: 0.14});
s.addNotes('One bench serves all four samples, so pick a tray first. The classical optimiser is open from the start. The quantum estimator answers to six lamps, and once they are right it stays open for every sample.');

// 9. The bench, estimator open
s = pres.addSlide({masterName: 'P_CONTENT', sectionTitle: 'The screen'});
s.addText('Preparing the estimator', {placeholder: 'title'});
p = shot(s, 'p_bench_open.jpg', 1.0, 1.42, 4.0, 5.45, {alt: 'The certification bench with the estimator open and a trial energy box'});
B = p.box;
mark(s, p, 1, tr(B.svc, 30, 12)); mark(s, p, 2, tr(B.prep, 30, 12)); mark(s, p, 3, rightOf(B.prepare, 26)); mark(s, p, 4, rightOf(B.run, 26));
legend(pres, s, [
  {label: 'Service', text: 'Once the lamps are right, the estimator stays open for every sample.'},
  {label: 'State preparation', text: 'Each sample needs its own start state before the estimator will run.'},
  {label: 'Trial energy', text: 'Type an energy in GU, then press Prepare. An energy it refuses adds 15 seconds.'},
  {label: 'Run', text: 'Phase qubits appear once a sample is prepared. The line beneath shows what a run adds and the time left.'}
], 5.55, 1.5, 7.2, C, ON_DARK, {rowH: 0.9, gap: 0.18});
s.addNotes('The estimator builds each sample’s start state around an energy the crew gives it. The screen says no more than that. Once a sample is prepared, its phase qubit box appears, with a line that shows what a run will cost and how much time it would leave.');

// 10. The optimiser
s = pres.addSlide({masterName: 'P_CONTENT', sectionTitle: 'The screen'});
s.addText('Running the classical optimiser', {placeholder: 'title'});
p = shot(s, 'p_job_optimiser.jpg', 0.6, 1.45, 7.9, 5.3, {alt: 'The classical optimiser window after a run'});
B = p.box;
mark(s, p, 1, [B.scan[0] + 24, B.scan[1] + 20]); mark(s, p, 2, tr(B.chart, 24, 20)); mark(s, p, 3, [B.cap[0] - 22, B.cap[1] + B.cap[3] / 2], 0.26); mark(s, p, 4, rightOf(B.discard, 26));
legend(pres, s, [
  {label: 'The sample', text: 'Where the trial state sits on the framework as the run goes.'},
  {label: 'Energy by step', text: 'Sixty steps from a random start. The dashed line is the approved energy.'},
  {label: 'The answer', text: 'Where this run finished, to one decimal place.'},
  {label: 'File or discard', text: 'Filing puts the energy on the shelf as this sample’s certificate.'}
], 8.95, 1.5, 3.8, C, ON_DARK, {rowH: 0.9, gap: 0.12});
text(s, 'Each run starts afresh and adds 5 seconds. The bench lists every result on the sample.', {x: 8.95, y: 5.65, w: 3.8, h: 1.1, fontSize: 14, color: C.accent2, objectName: 'Optimiser note'});
s.addNotes('The optimiser shows its run as it goes, with the sample on the left and the energy step by step on the right. Earlier runs on the same sample stay on the chart in grey, and the bench keeps a list of every result.');

// 11. The estimator at work
s = pres.addSlide({masterName: 'P_CONTENT', sectionTitle: 'The screen'});
s.addText('The quantum estimator at work', {placeholder: 'title'});
p = shot(s, 'p_job_sampling.jpg', 0.6, 1.45, 7.9, 5.3, {alt: 'The phase estimation circuit drawn as patterned blocks, with one sampled reading'});
B = p.box;
const sv = B.svg, k = sv[2] / 760, vx = v => sv[0] + v * k, vy = v => sv[1] + v * k;
mark(s, p, 1, [vx(44), vy(4)], 0.28); mark(s, p, 2, [vx(96), vy(262)], 0.28); mark(s, p, 3, [vx(615), vy(4)], 0.28); mark(s, p, 4, [vx(670), vy(4)], 0.28); mark(s, p, 5, [vx(712), vy(4)], 0.28); mark(s, p, 6, [B.scrub[0] + B.scrub[2] * 0.55, B.scrub[1] - 14], 0.28);
legend(pres, s, [
  {label: 'Hatched: superposition', text: 'Each phase qubit starts in an even superposition.'},
  {label: 'Striped: controlled evolutions', text: 'The sample evolves under one qubit at a time, each time twice as long.'},
  {label: 'Chequered: inverse Fourier transform', text: 'Turns the phases the qubits picked up into a number.'},
  {label: 'Dotted: measurement', text: 'Reads the register.'},
  {label: 'Squares: one shot', text: 'One reading in binary. The run repeats a thousand times.'},
  {label: 'Playback', text: 'Pause, rewind, change speed or cancel.'}
], 8.95, 1.45, 3.8, C, ON_DARK, {rowH: 0.74, gap: 0.12, labelSize: 15, textSize: 14});
s.addNotes('The circuit has one wire for every phase qubit you asked for, so it grows when you add qubits. The blocks light up from left to right as the circuit runs. Then single shots appear at the outputs before the readings pile up.');

// 12. Reading the estimator
s = pres.addSlide({masterName: 'P_CONTENT', sectionTitle: 'The screen'});
s.addText('Reading the estimator', {placeholder: 'title'});
p = shot(s, 'p_job_readout.jpg', 0.6, 1.45, 7.9, 5.3, {alt: 'Estimator readings with a selected reading and its close-up'});
B = p.box;
mark(s, p, 1, tr(B.over, 18, 26), 0.28); mark(s, p, 2, tr(B.close, 18, 26), 0.28); mark(s, p, 3, [B.list[0] + B.list[2] - 18, B.list[1] + B.list[3] + 6], 0.28); mark(s, p, 4, [B.file[0] + B.file[2] - 10, B.file[1] - 6], 0.28); mark(s, p, 5, [B.stepper[0] + B.stepper[2] / 2, B.stepper[1] - 10], 0.28); mark(s, p, 6, [B.cost[0] + B.cost[2] / 2, B.cost[1] + B.cost[3] + 30], 0.26);
legend(pres, s, [
  {label: 'All readings', text: 'How often each energy came up. The dashed line is the approved energy.'},
  {label: 'Close-up', text: 'Shows a fine reading up close. The shaded band is one reading’s width.'},
  {label: 'Every reading', text: 'Select one here, or click its bar.'},
  {label: 'File', text: 'Puts the selected energy on the shelf as the certificate.'},
  {label: 'Phase qubits', text: 'Change the count and run again from this window.'},
  {label: 'Cost line', text: 'What the next run adds, and the time it would leave.'}
], 8.95, 1.45, 3.8, C, ON_DARK, {rowH: 0.74, gap: 0.12, labelSize: 15, textSize: 14});
s.addNotes('After a run, the estimator lists every reading it saw. Select one to see it close up and to file it. You can change the phase qubits and run again without going back to the bench.');

// 13. Certificates and the doorway
s = pres.addSlide({masterName: 'P_CONTENT', sectionTitle: 'The screen'});
s.addText('Certificates and the doorway', {placeholder: 'title'});
p = shot(s, 'p_lock.jpg', 0.6, 1.45, 3.7, 5.35, {alt: 'The marble doorway’s lock with its certificate shelf, four dials and lever'});
B = p.box;
mark(s, p, 1, tr(B.shelf, 10, 14)); mark(s, p, 2, rightOf(B.dials, -14)); mark(s, p, 3, rightOf(B.pull, 26));
const nl = shot(s, 'p_nightlog.jpg', 4.75, 1.45, 3.75, 4.4, {alt: 'The previous crew’s night log'});
marker(pres, s, 4, nl.x + nl.w - 0.02, nl.y + 0.1, 0.3, C);  // on the paper's corner, clear of the title
legend(pres, s, [
  {label: 'The shelf', text: 'One certificate for each sample. Filing again replaces it.'},
  {label: 'Four dials', text: 'One digit for each sample, in tray order.'},
  {label: 'The lever', text: 'Tells you how many dials caught. A wrong pull adds 15 seconds.'},
  {label: 'Night log', text: 'Left by the laboratory’s last crew in 2077. It is also in your pack.'}
], 8.95, 1.5, 3.8, C, ON_DARK, {rowH: 0.9, gap: 0.14});
s.addNotes('Each sample needs a certificate on the shelf before the lever will move. The lock reports how many of its four dials caught, never which ones. Its plate says that a dial holds only what the shelf can prove.');

// 14. The hall of signs, in 3D after the way in
s = pres.addSlide({masterName: 'P_CONTENT', sectionTitle: 'The screen'});
s.addText('The hall of signs', {placeholder: 'title'});
p = shot(s, 'p_hall3d.jpg', 0.6, 1.45, 8.5, 5.2, {alt: 'The hall in 3D, with two carved walls, two plaster copies on a trestle, the notebook and the archive terminal, each with a tab'});
B = p.box;
mark(s, p, 1, [B.wallA[0] - 18, B.wallA[1] + 16]); mark(s, p, 2, [B.copyD[0] + B.copyD[2] + 8, B.copyD[1] - 4]); mark(s, p, 3, [B.terminal[0] + B.terminal[2] + 8, B.terminal[1] - 4]);
legend(pres, s, [
  {label: 'A tab on every piece', text: 'It names the wall, the copy or the page, and what it is made of.'},
  {label: 'Look closer', text: 'Click a piece in the room, or its tab, and the scanner moves in to read it.'},
  {label: 'The archive terminal', text: 'You work it below the picture. Its tab takes you there.'}
], 9.55, 1.5, 3.2, C, ON_DARK, {rowH: 1.18, gap: 0.14, labelSize: 16, textSize: 14});
text(s, 'The way in plays once as you enter. Everything there is to read is in the room itself, and on paper in the envelope.', {x: 0.6, y: 6.0, w: 8.5, h: 0.7, fontSize: 15, color: C.accent2, objectName: 'Hall note'});
s.addNotes('When the marble doorway opens, the view walks the crew through it, looks left and right, and settles in the hall. Open the envelope then. The crew reads the room by clicking the pieces in it. The scanner reads what is there and never translates it.');

// 15. A closer look
s = pres.addSlide({masterName: 'P_CONTENT', sectionTitle: 'The screen'});
s.addText('A closer look', {placeholder: 'title'});
p = shot(s, 'p_hall3d_close.jpg', 0.6, 1.45, 8.5, 5.2, {alt: 'The scanner’s close look at wall A, with its reading beside the carved signs'});
B = p.box;
mark(s, p, 1, tr(B.name, 14, 14)); mark(s, p, 2, tr(B.read, 14, 12)); mark(s, p, 3, rightOf(B.back, 20));
legend(pres, s, [
  {label: 'The piece', text: 'Its letter is the same as on its tab.'},
  {label: 'The reading', text: 'What the piece is and what is on it. The scanner reads, and it does not translate.'},
  {label: 'Back to the hall', text: 'Returns to the whole room. Esc does the same.'}
], 9.55, 1.5, 3.2, C, ON_DARK, {rowH: 1.18, gap: 0.14, labelSize: 16, textSize: 14});
s.addNotes('Clicking a piece moves the scanner in and shows its reading on the left. The reading says what the piece is, how many signs or lines it holds and what it is made of, and nothing about what it means.');

// 16. The archive terminal, asleep
s = pres.addSlide({masterName: 'P_CONTENT', sectionTitle: 'The screen'});
s.addText('The city archive terminal', {placeholder: 'title'});
p = shot(s, 'p_archive.jpg', 0.6, 1.45, 7.9, 5.0, {alt: 'The archive terminal asleep, with a line asking for the two walls’ words, a box for each wall, and a button to give the terminal both words'});
B = p.box;
mark(s, p, 1, [B.prompt[0] + B.prompt[2] + 22, B.prompt[1] + B.prompt[3] / 2], 0.28); mark(s, p, 2, [B.wallA[0] + 345, B.wallA[1] + 118], 0.28); mark(s, p, 3, [B.wallB[0] + 345, B.wallB[1] + 118], 0.28); mark(s, p, 4, rightOf(B.wake, 22), 0.28);
legend(pres, s, [
  {label: 'The screen’s question', text: 'The terminal sleeps until it hears what the two walls name.'},
  {label: 'Wall A', text: 'Key in its word, one letter for each sign. Each letter appears under its sign.'},
  {label: 'Wall B', text: 'The same for the second wall.'},
  {label: 'Give the terminal both words', text: 'Wakes the archive’s search machine, or says which word it does not know. It costs nothing.'}
], 8.95, 1.45, 3.8, C, ON_DARK, {rowH: 1.0, gap: 0.14, labelSize: 15, textSize: 14});
s.addNotes('The archive’s terminal sleeps until the crew names what the two carved walls name, with one letter under each sign. It says which word it does not know, so the crew can keep trying at no cost.');

// 17. The terminal awake
s = pres.addSlide({masterName: 'P_CONTENT', sectionTitle: 'The screen'});
s.addText('When the terminal wakes', {placeholder: 'title'});
p = shot(s, 'p_awake.jpg', 0.6, 1.45, 7.3, 5.4, {alt: 'The archive terminal awake, with a scroll of the archive read one record at a time, the walls’ words kept in a strip, a record-by-record search and a padlocked Grover’s machine'});
B = p.box;
mark(s, p, 1, tr(B.shelves, 24, 22), 0.28); mark(s, p, 2, tr(B.kept, 24, 22), 0.28); mark(s, p, 3, tr(B.scan, 18, 18), 0.28); mark(s, p, 4, [B.cost[0] + B.cost[2] + 2, B.cost[1] + B.cost[3] / 2], 0.26); mark(s, p, 5, tr(B.grover, 18, 18), 0.28);
legend(pres, s, [
  {label: 'The city archive', text: 'A scroll of its records, read one at a time, as a record-by-record search would.'},
  {label: 'The walls’ words', text: 'The terminal keeps them once it wakes.'},
  {label: 'Search record by record', text: 'Reads one record after another and tells you how large the archive is.'},
  {label: 'The price', text: 'What a run takes off the mission clock, and the time it would leave.'},
  {label: 'Grover’s machine', text: 'Locked by the archive’s last keeper. Try to open it.'}
], 8.35, 1.45, 4.4, C, ON_DARK, {rowH: 0.86, gap: 0.12, labelSize: 15, textSize: 14});
s.addNotes('Once the walls’ words are in, the search machine wakes and says why the archive is hard to search. The crew gets a goal at this moment. Do not give it away here. Whatever stands on this screen costs nothing to read, so read it before you act.');

// 18. Grover's machine at work
s = pres.addSlide({masterName: 'P_CONTENT', sectionTitle: 'The screen'});
s.addText('Grover’s machine', {placeholder: 'title'});
p = shot(s, 'p_machine.jpg', 0.6, 1.45, 8.0, 5.2, {alt: 'Grover’s machine as the crew finds it, with its register, turns and samples at their lowest and a marble half dial with a bronze hand at rest'});
B = p.box;
mark(s, p, 1, [B.reg[0] + 172, B.reg[1] - 22], 0.28); mark(s, p, 2, [B.turns[0] + 94, B.turns[1] - 22], 0.28); mark(s, p, 3, [B.samples[0] + 116, B.samples[1] - 22], 0.28); mark(s, p, 4, [B.estimate[0] + 241, B.estimate[1] + B.estimate[3] - 27], 0.28); mark(s, p, 5, [B.run[0] + 226, B.run[1] + B.run[3] - 27], 0.28); mark(s, p, 6, tr(B.dial, 20, 20), 0.28);
legend(pres, s, [
  {label: 'Register qubits', text: 'How many places it can look in.'},
  {label: 'Turns', text: 'How long it searches for each sample.'},
  {label: 'Samples', text: 'How many times it searches and names a shelf.'},
  {label: 'The probability estimator', text: 'Works out beforehand what a run would do.'},
  {label: 'The machine itself', text: 'The price of a run and the time it leaves stand here before you press.'},
  {label: 'The needle', text: 'Shows what the estimator found.'}
], 9.0, 1.45, 3.75, C, ON_DARK, {rowH: 0.76, gap: 0.12, labelSize: 15, textSize: 14});
text(s, 'Changing a setting is free. Estimates and runs are not. Agree on how much time a result is worth before anyone presses the button.', {x: 0.6, y: p.y + p.h + 0.25, w: 8.0, h: 0.75, fontSize: 15, color: C.accent2, objectName: 'Machine note'});
s.addNotes('This is Grover’s machine as the crew finds it. The page that explains it appears on the screen when the crew gets there, and you hand over the same page on paper. After a run, the samples come back as bars, one for each aisle of the archive. The crew chooses which aisle to check, and each run comes with two checks. Before the first check it may take four more samples. Do not say which settings are good, how large the archive is, what the shelf labels under the bars are for, or that the machine is damaged. The screen tells them that when they get there.');

// 19. The door
s = pres.addSlide({masterName: 'P_CONTENT', sectionTitle: 'The screen'});
s.addText('The door', {placeholder: 'title'});
const li = shot(s, 'p_lintel.jpg', 0.6, 1.4, 7.6, 1.6, {alt: 'The lintel with five carved signs'});
const al = shot(s, 'p_alphabet.jpg', 0.6, 3.25, 4.5, 2.4, {alt: 'The alphabet, twelve signs waiting for letters'});
const pk = shot(s, 'p_picker.jpg', 5.35, 3.25, 2.85, 2.4, {alt: 'Choosing a letter for a sign'});
const kp = shot(s, 'p_keypad.jpg', 8.75, 1.4, 4.0, 4.25, {alt: 'The bronze keypad, dull until the lintel glows'});
[[1, li.x + li.w - 0.25, li.y + 0.25], [2, al.x + al.w - 0.25, al.y + 0.28], [3, pk.x + pk.w - 0.25, pk.y + 0.28], [4, kp.x + kp.w - 0.35, kp.y + kp.h - 0.45]].forEach(([n, x, y]) => marker(pres, s, n, x, y, 0.3, C));
[['The lintel', 'Letters appear under its five signs as you assign them.'], ['Your alphabet', 'Twelve signs. Tap one to give it a letter.'], ['Choosing a letter', 'Pick a letter for the sign, or clear it.'], ['The keypad', 'Dull and dead until the lintel glows. Then enter a code and press Open the door.']].forEach(([label, body], i) => {
  const x = 0.6 + i * 3.08;
  marker(pres, s, i + 1, x + 0.15, 6.08, 0.3, C);
  text(s, [{text: label, options: {bold: true, fontSize: 15, color: C.background1, breakLine: true}}, {text: body, options: {fontSize: 14, color: C.accent6}}], {x: x + 0.42, y: 5.9, w: 2.55, h: 1.0, objectName: `Door legend ${i + 1}`});
});
s.addNotes('The crew builds its own alphabet here. Tap a sign and choose a letter. The lintel shows the letters as they are assigned. The keypad looks dull and ignores every press until the lintel glows, which is normal.');

// 20. Time
s = pres.addSlide({masterName: 'P_CONTENT', sectionTitle: 'The screen'});
s.addText('Time is the only currency', {placeholder: 'title'});
text(s, '60:00', {x: 0.6, y: 1.5, w: 4.6, h: 1.45, fontFace: SERIF, fontSize: 88, bold: true, color: C.background1, objectName: 'Clock figure'});
text(s, 'on the mission clock, for the whole crew', {x: 0.65, y: 3.0, w: 4.6, h: 0.45, fontSize: 18, color: C.accent2, objectName: 'Clock label'});
shot(s, 'p_overrun.jpg', 0.6, 3.75, 4.6, 1.9, {alt: 'A red warning under Phase qubits, because the run would carry the clock past zero'});
text(s, 'Nothing is refused for lack of time. A run that would pass zero warns you like this, asks first, and then goes ahead.', {x: 0.6, y: 5.85, w: 4.6, h: 0.95, fontSize: 14, color: C.accent6, objectName: 'Past zero note'});
const rows = [
  ['Take a hint', '2 minutes'], ['Run the optimiser', '5 seconds'], ['Light the wrong lamps', '15 seconds'], ['Offer a trial energy it refuses', '15 seconds'],
  ['Run the estimator', 'Shown before you run it'], ['Scan the archive record by record', '30 seconds, once'], ['Open an entry in the keepers’ roll', '5 seconds'],
  ['Try a wrong keeper’s seal', '10 seconds'], ['Make a new probability estimate', '1 minute'], ['Run Grover’s machine, or take more samples', 'Shown before you run it'], ['Give a machine an account it turns down', '15 seconds, the first is free'], ['Pull the lever with a wrong code', '15 seconds'], ['Enter a wrong keypad code', '15 seconds']
];
s.addTable([
  [{text: 'What you do', options: {bold: true, color: C.background1, fill: {color: C.accent1}}}, {text: 'Mission time', options: {bold: true, color: C.background1, fill: {color: C.accent1}}}],
  ...rows.map(([a, b], i) => [{text: a, options: {color: C.background1, fill: {color: i % 2 ? C.text2 : C.accent5}}}, {text: b, options: {color: C.background1, fill: {color: i % 2 ? C.text2 : C.accent5}}}])
], {x: 5.7, y: 1.5, w: 7.05, colW: [4.15, 2.9], fontSize: 14, rowH: 0.34, valign: 'middle', margin: [0.02, 0.14, 0.02, 0.16], border: {type: 'solid', pt: 0.75, color: '3E5365'}, objectName: 'Costs'});
text(s, 'Long runs ask before they start. Pause is for the facilitator.', {x: 5.7, y: 6.35, w: 7.05, h: 0.45, fontSize: 16, color: C.accent2, objectName: 'Pause note'});
s.addNotes('Everything that costs time says so before you commit, and long runs ask first. Nothing is refused for lack of time. If a run would carry the clock past zero, a framed red warning says so and the run asks first. Go ahead and the clock runs on into overtime, which the final report records along with the run that caused it.');

// 21. Hints
s = pres.addSlide({masterName: 'P_CONTENT', sectionTitle: 'The screen'});
s.addText('Hints follow your progress', {placeholder: 'title'});
shot(s, 'p_hint_warn.jpg', 0.6, 1.45, 6.3, 4.9, {alt: 'The hint window with a red warning that sample A stands on a framework it was not built from'});
text(s, [
  {text: 'The step you are on', options: {bold: true, fontSize: 18, color: C.background1, breakLine: true}},
  {text: 'Each hint is about the step you are working on now. Hints for steps you have finished drop away.', options: {fontSize: 16, color: C.accent6, breakLine: true}},
  {text: 'Wrong entries first', options: {bold: true, fontSize: 18, color: C.background1, breakLine: true}},
  {text: 'If something you have entered is wrong, the hint says so in red and gives a clue, starting with the earliest wrong entry. Empty boxes are never wrong.', options: {fontSize: 16, color: C.accent6, breakLine: true}},
  {text: 'Nudges, never answers', options: {bold: true, fontSize: 18, color: C.background1, breakLine: true}},
  {text: 'Every step has three hints, and each one costs 2 minutes. After the third, the button asks Where do we stand? and tells you how far you have come.', options: {fontSize: 16, color: C.accent6}}
], {x: 7.4, y: 1.5, w: 5.35, h: 4.9, paraSpaceAfter: 8, objectName: 'How hints work'});
s.addNotes('The Hint button always speaks about the step the crew is on, so a hint is never spent on something already done. Here the crew had set sample A on the wrong framework. The hint says so first, in red, with a clue, before it would give the next hint for the survey. Hints never give a code, a word or a number, and each one costs 2 minutes, so take one when the crew is stuck, not as a check after every step.');

// 22. Start
pres.addSection({title: 'Start'});
s = pres.addSlide({masterName: 'P_TITLE', sectionTitle: 'Start'});
s.addImage({path: img('lab_wide.jpg'), x: 0, y: 0, w: SW, h: SH, altText: 'The buried laboratory: four capsules on a bench beside a marble doorway', objectName: 'Backdrop'});
s.addShape(pres.shapes.RECTANGLE, {x: 0, y: 0, w: SW, h: SH, fill: {color: C.text2, transparency: 30}, line: {color: C.text2, width: 0}, objectName: 'Shade'});
s.addText('Start the mission', {placeholder: 'title'});
s.addText('A code is hidden in four molecules beneath the ruins.', {placeholder: 'body'});
text(s, 'Press Start the mission when your crew is ready.', {x: 0.7, y: 4.85, w: 6.5, h: 0.5, fontSize: 18, color: C.background1, objectName: 'Start note'});
s.addNotes('Hand over the screen. The clock starts when the crew presses Start the mission.');

(async () => {
  const out = require('path').join(__dirname, '..', 'lost-city-crew-briefing.pptx');
  await pres.writeFile({fileName: out});
  await applyTheme(out, THEME);
  console.log('wrote', out);
})();
