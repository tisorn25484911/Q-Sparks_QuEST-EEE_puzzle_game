// Inspector build only: the director's desk. Every room is open, answers can be shown,
// any moment of the game can be set up and any service run without finishing earlier rooms.
'use strict';
const DIRECTOR = (() => {
  const G = GAME, C = CONTENT, E = ENGINE, D = DRAW, M = DATA.molecules, AR = DATA.archive;
  const $ = (s, r = document) => r.querySelector(s);
  const NOTES = {
    dispatch: ['Read the dispatch aloud, then hand out the printed props: one survey sheet to each group, the approved frameworks and the night log. Keep the hall props in a sealed envelope.',
      'Split a crew of six to ten into four small groups, one for each sample. Each survey carries one line of the six-lamp verse, so the groups must pool them. The console is the only shared instrument, so the groups queue for it.',
      'The Hint button costs 2 minutes a hint and follows the crew’s progress. It speaks only about the step the crew is on, never about one already done. If something the crew has entered is wrong, the hint names the first wrong entry in red, with a clue, instead of giving the next hint. Once the three hints of a step are read, a further hint says where the crew stands in it, as often as it is asked. The State list below shows the step and the first wrong entry at any moment.',
      'Nothing refuses to run for lack of time. Runs of two minutes or more ask first, and so does any run or hint that would carry the clock past zero; it still goes ahead after a red warning, the clock runs on into overtime, and the final report lists the overtime and what caused it.',
      'The picture beside the dispatch is drawn live in 3D: the night side of Earth from orbit, with the signal pulsing from the ruined city at the tip of the Malay Peninsula and the Wayfarer coming in. It is for looking only. If the Art line says films, a film of the same scene plays instead.'],
    lab: ['Two access codes stand between the crew and the quantum estimator. The six lamps open it for every sample: write each sample’s couplings as six binary digits (intact 1, weakened 0, coupling 1 on the left), add the four and keep the last six digits. Today that is 111010 + 011000 + 101111 + 001000 = 10001001, so the lamps read 001001. A wrong try adds 15 seconds.',
      'The state preparation opens one sample at a time. It accepts a trial energy within 0.3 GU of that sample’s optimiser average: A −287.7, B −281.6, C −289.4, D −284.2. Single runs and the mean of up to three runs always miss; the mean of any first four or more runs always lands within 0.2 GU. A wrong try adds 15 seconds. Optimiser runs add 5 seconds each.',
      'The code sits in the decimals. Each weakened coupling is weakened by only a few parts per million, so each sample matches its approved energy to four or five decimal places and then drifts upwards: A by 0.00003000 GU, B by 0.00000700, C by 0.00002000 and D by 0.00000500. Each dial is that drift rounded to one significant figure, which gives 3725.',
      'Readings are 1024 ÷ 2^qubits GU apart. The most frequent reading gives the right dial from 25 qubits for A, 26 for C, 28 for D and 29 for B, and stays right above that; B shows a false 8 from 25 to 28 qubits. The close-up shades one reading’s width, so a team can see when the approved line still sits inside it. Nothing on screen says how many qubits are needed.',
      'A dial catches only when its digit is right and the certificate on the shelf is an estimator reading on the right framework with at least the needed qubits. Optimiser certificates never count, so the code cannot be guessed from the night log. The lock reports how many dials caught; each wrong pull adds 15 seconds.',
      'Estimator runs below 26 qubits are free; from there each qubit doubles the cost (1 s at 26, 8 s at 29, 32 s at 31). Every run that costs time says so in red; runs of two minutes or more, and any run that would pass zero, ask first and then go ahead if the crew agrees.',
      'The 3D view at the top is for looking only: players can drag a capsule to turn its molecule, click one to select its sample and click it again to look closer. When the dials catch, the camera moves into the opening doorway. If the Art line in the State list says films, this browser has no WebGL 2 and plays a film of the same scene.'],
    chamber: ['The hall runs in the order of its story. The archive terminal sleeps and asks only for the two walls’ words: wall A reads ΗΛΙΟΣ (the sun, from its riddle) and wall B ΥΔΩΡ (water), one Greek letter for each sign. Letters can be typed directly or as LaTeX names followed by a space (\\Sigma gives Σ), and Latin capitals that look the same, such as H for eta, count. Give the terminal both words wakes it only when both are right, and otherwise says which word it does not know, at no cost.',
      'As soon as the terminal wakes, the camera leaves the hall by the arch, walks up the passage and stops under the five signs of the inner door. This is where the crew learns what the search is for: the word above that door opens it, three of its signs stand on the walls, and the eye and the torch stand only on the copies. Skip, or Esc, goes straight to the door. From then on the door has its own tab, E, and the crew can go back to it at any time.',
      'Nothing in the hall says that a copy is mirrored or that the letters are Greek. The second hint on the wall words tells of Apollo’s temple at Delphi and its sayings in ancient Greek. The story and the later hints on the copies bring in a mirror. No hint gives a word, a sign or a number.',
      'The notebook lists no words for copies C and D. Only the maker’s record gives ΠΥΡ and ΓΑΙΑ, so the torch and eye letters need the search.',
      `Once awake, the search machine offers a record-by-record pass and Grover’s machine, which the archive’s last keeper locked. When the crew presses Try to open Grover’s machine, his lock box opens below it, joined to the machine by a bronze rail, with a page from his notebook and three steps in their own blocks: the word search, the roll as a drawer of 1,000 folders (click one, or key in its number) and the seal. Hand over props page 9 then. The note says what to do: his seal (four digits) opens the machine; it stands beside his name in the keepers’ roll; his name is what his square of letters leaves over once his seven words, written in the walls’ signs, are crossed out. The seven words are ΔΗΛΟΣ, ΥΙΟΣ, ΣΩΡΟΣ, ΗΡΩΣ, ΟΔΟΣ, ΩΙΔΗ and ΟΛΟΣ, running in any of eight directions; the letters left over read ${E.SEAL.keeper}, and the screen shows them as letters are crossed off. The roll lists 1,000 names in Greek order with no index, and each look costs 5 seconds: ${E.SEAL.keeper} is entry ${E.SEAL.place}, so reading from the top would cost about 24 minutes, while halving the range finds him in at most ten looks. His seal is ${E.SEAL.seal}, and a wrong seal costs 10 seconds.`,
      'When the seal breaks, the story moves to the last shift, which has its own room and its own notes. The hall stays open, and the terminal’s panel points back to that room.',
      'The hall itself is the picture at the top, drawn live in 3D. The first time a crew comes in, the camera walks through the open doorway and down its steps, looks left to wall A and right to wall B, and stops where every piece is in view. Skip the way in, or Esc, goes straight there. Each piece carries a tab from the crew’s field scanner saying what it is and what is on it, never what it means: no tab names the script or says a copy is mirrored. Clicking a piece or its tab flies in close enough to read it, with a reading panel, and Back to the hall or Esc steps out. The walls, the copies and the notebook are read there and nowhere else, so nothing is repeated below the picture. The terminal’s own work is done in the panel under it. Replay the way in, under Go to, shows the walk again. If the Art line says films, a film of the walk-in plays, then stills of the room and of each piece.',
      'A record-by-record pass costs 30 seconds and reports the archive’s size: 1,099,511,627,776 records, 15 hours 16 minutes expected at ten million a second, and a chance of 3 in 100 at best in the time left. A crew that runs it here, before the seal breaks, is not asked to pay for it again in the last shift.'],
    shift: ['The last shift opens by itself when the keeper’s seal breaks. The camera moves in on the terminal, and thirteen seconds of story follow in one unbroken move. Grover’s machine wakes and asks for four inscriptions, the crew can read only two, the stones of the other two are gone and only the plaster copies C and D are left of them. From here on the page calls those two the third and the fourth stone. Last of all, three salvage workers recorded in 2097 stand up behind the trestle: Arun, Mira and Sol. Skip ahead, or Esc, goes straight on. Hand over props page 10 when the figures appear.',
      'Why this room matters: the machine finds the maker’s record only if it is told exactly what was carved, a plaster copy can come out back to front, and the three workers scanned the real stones. If a crew asks why it is here, point it to those two paragraphs under the title.',
      'One question runs through the whole room, and you can ask it whenever a crew is stuck or too sure of itself. How much evidence is enough to trust a conclusion? In the first half three honest scans seem to contradict each other. In the second half a machine that was damaged in the war names one shelf after another, and it cannot say which of its answers are any good.',
      'Recordings: Arun and Mira clash. Both marked the left edge of the fourth stone, and one saw a fork there and the other an eye. Sol says only that the torch and the fork are at the same end, so Sol’s scan can be true beside either of the others. Nothing is judged on this page. The choice is the first part of the crew’s reconstruction, and it can be changed on the next page too. The play buttons are there for the story. Every word and every mark stays on the cards, so a crew that never presses them can still finish. Clicking a figure in the picture chooses its scan.',
      'The reconstruction has four parts, and the crew submits them together with one button. Arun and Mira disagree, the third stone is turned over, the fourth stays as found, and Mira’s scanner was the reversed one. The notebook says that the third word ends as the second ends, so the third stone must end with the hook, as wall B does. Turned over, it reads torch, waves, hook. Turning a scan round changes left into right but cannot part the torch from the fork, so Sol’s scan holds either way. With the torch at the left, the fork must be at the left of the fourth stone, where it already is. That makes Arun right about the edge, and Mira’s eye belongs at the far end.',
      'When the crew submits, the three figures throw their marks onto the copies as the crew has set them, and the mark of the accused scanner crosses to the other end. A crew that watches closely can see which mark misses its sign. The machine gives the same answer to every mistake and never says which part is wrong. All four choices stay as they were. The first refusal is free and each later one costs 15 seconds, but the same reconstruction is never charged twice and an unfinished one is not judged at all. One of the 36 ways to fill in the panel is right. The nearest wrong one has both copies the wrong way round and accuses Arun. It fits all three scans, and only the notebook rules it out.',
      'Search: the classical scan costs 30 seconds, once, and shows why nobody can read the shelves through: 1,099,511,627,776 records in no order, 15 hours 16 minutes at ten million a second. Ask why ten looks were enough for 1,000 names. The roll is in order, so every look rules out half of what is left. The archive’s index is lost, so no look says anything about the next.',
      'Grover’s machine starts at 5 qubits, 10,000 turns and a single sample. The crew works out the first two from the manual page beside it, which it sees here for the first time, and the third from what is wrong with the machine. The number of places in the register stands above the number of records on the shelves. Below 40 qubits the screen says that the register cannot reach every shelf, the needle stays at rest and no run can be bought. Sizing the register costs nothing, and a button that is held down goes on stepping, so let the crew watch the places double. 40 qubits is the smallest register that covers the archive. Every qubit beyond it adds 15 seconds to a run and makes each turn count for less.',
      'Every turn moves the needle through the same small angle, and upright is a quarter of a circle. With 40 qubits, 10,000 turns bring it to 1.09°, 100,000 to 10.93°, 400,000 to 43.71°, 600,000 to 65.57° and 800,000 to 87.43°. The slider goes on to 3,000,000 turns. The right number lies a little past its first quarter, and a crew that stops in the middle, at 1,500,000 turns, finds next to nothing.',
      'The machine makes mistakes, and the crew is told so. The war broke one of the four coils of its stabiliser. The broken coil stands to the right of the dial, and a few words under the turns say what it does. On every turn there is the same small risk of a slip, and a sample that has slipped names a shelf at random. After 600,000 turns half of all samples have slipped. The needle leaves this out, because the probability estimator works for a machine that never slips. One sample therefore finds the record with a chance of 3% at 100,000 turns, 30% at 400,000, 41% at 600,000 and 40% at 800,000, where a sound machine would find it nearly every time. Nothing on the screen gives a chance, says which samples slipped or advises how many to take. If a crew is ready to trust a single sample, ask what else could have put that shelf on the screen. The chance for the settings now on the screen stands in the State list below.',
      'This is the decision the room is built around. The probability estimator charges one minute for each new pair of qubits and turns, watching an estimate again is free, and one is enough because the rest is division. A run costs 30 seconds of preparation, 15 for every qubit beyond 40, and for each sample one second and its share of the turns. With 800,000 turns, 1 sample costs 0:35, 4 cost 0:50, 8 cost 1:10, 16 cost 1:50 and 64 cost 5:50. If a crew reaches for 128 samples, ask what its needle showed before you say a word about the time.',
      'After a run the samples stand as sixteen bars, one for each aisle, always in the same order and all drawn alike. Choosing a bar costs nothing and shows the shelf label of every sample behind it. A shelf that came up twice says far more than a tall bar of different shelves, because samples that slipped are spread over a trillion shelves and hardly ever meet. The handwritten note at the foot of the manual page is the clue to that. The labels are new for every run, so they cannot be compared from one run to the next, and they say nothing about the maker’s address. Checking an aisle opens the shelf that came up most often there and uses one of the two checks. The record is in aisle 12. Two wrong checks use the samples up, and the next run has to be paid for.',
      'Until it opens the first shelf, the crew may take four more samples, up to 128 in all. They cost 10 seconds and their share of the turns, which makes 22 seconds with 400,000 turns and 30 with 800,000. The new samples pile up on the old ones, and a fine bronze line shows how high each bar stood before. A crew that runs 800,000 turns with one sample and adds four until a label comes back, twice at most, found the record in 94% of the simulated runs and paid 1:15 on average. No player has been timed or watched on this yet.',
      'In 40,000 simulated runs of each kind, with two checks and the labels read, a crew found the record with 800,000 turns 40% of the time from one sample, 69% from four, 91% from eight and more than 99% from sixteen. With 400,000 turns it was 30%, 56%, 79% and 98%. With 1,600,000 turns it was under 1%, even from 64 samples. Reading the labels matters most when a crew buys many samples at few turns. With 100,000 turns and 64 samples the tallest bars found the record 33% of the time and the labels 62%.',
      'The record: each sign stands above its letter. Sol’s last recording plays once by itself, and the play button shows it again. On the door page the crew’s rubbing of copy C still faces the way they found it, so its word runs from right to left there.'],
    door: ['The crew saw this door from outside when the terminal woke. Its page opens only after the archive has returned the maker’s record. The crew lines the record’s words up under the signs to build its own alphabet.',
      'The lintel lights only when the eye, lyre, torch and spindle all carry the right letters. In the player build the keypad stays dead until then. Here it stays live so you can test it alone.',
      'Copy C is a mirror image, so its word runs right to left and each of its signs must be turned back the right way round to match the alphabet. Watch for the torch read as Ρ when copy C is lined up forwards.',
      'Nothing in the room names the lintel’s language or translates it. The three hints for this last step point at the thing itself and at the old telephone letters on the keys, and never at the language or the word. The crew must recognise the letters as Greek and translate ΑΣΠΙΣ (aspis) as SHIELD, 744353. Transliterating it as ASPIS, or reading it as asp, costs 15 seconds a try.'],
    dawn: ['Debrief in five questions: How did you know when a difference was real? Why did the estimator need the optimiser’s average before it could start? When two honest scans disagreed, what settled it? Why did ten looks find the keeper, when no scan could find the record in time? What told you how many samples were enough?',
      'If someone asks what the game assumed: the archive can be asked in superposition, and the turns are fast. Both are hard on real hardware, and the mission’s prices are invented.']
  };
  function fillSample(i) {
    const S = G.S, f = M[i];
    S.fw[i] = f.id; S.cpl[i] = f.mask.slice(); S.svc[i] = S.svc[i] || 'quantum';
    S.qpe = true; S.lamps = [...E.gateCode()].map(Number); S.prep[i] = E.average(i);
  }
  function fileAll() { const S = G.S; M.forEach((f, i) => { fillSample(i); S.svc[i] = 'quantum'; S.certs[i] = {E: E.floorEnergy(i), dp: 9, svc: 'quantum', qubits: 32, fw: f.id, mask: f.mask.slice()}; }); }
  const TRUE_IN = () => { const t = E.archiveTruth(); return {a: t.a, b: t.b, c: [...t.c], d: [...t.d]}; };
  const goodRecord = () => ({ok: true, kind: 'found', via: 'grover', address: E.ADDRESS, words: E.trueWords(), reg: 40, turns: 820000});
  // The last shift at the start of any step, with everything before that step done and nothing after it.
  const STEPS = ['opening', 'compare', 'restore', 'account', 'scan', 'tune', 'record'];   // account: the right reconstruction, filled in and not yet submitted
  function setShift(v) {
    const S = G.S, at = STEPS.indexOf(v), f = G.fresh(), t = TRUE_IN(), R = G.LS.RIGHT, B = G.LS.BACK;
    S.gate = S.started = S.arch.woke = S.seal.box = S.seal.broken = S.hall.survey = S.hall.seen = true; S.hall.focus = null;
    S.arch.in = {a: t.a, b: t.b, c: at > 3 ? t.c : f.arch.in.c, d: at > 3 ? t.d : f.arch.in.d};
    S.arch.sized = at > 4; Object.assign(S.arch, {reg: f.arch.reg, turns: f.arch.turns, samples: f.arch.samples}); S.slip = at > 5 ? goodRecord() : null;
    S.shift = Object.assign(f.shift, {seen: at > 0, view: at ? (v === 'account' ? 'restore' : v) : ''}, at > 1 ? {pick: E.suspects()} : {}, at > 2 ? {flip: {...R}, fault: B} : {}, at > 3 ? {restored: true} : {});
  }
  const KEY = () => E.trueKey();
  const toChamber = () => { G.S.gate = true; G.S.started = true; if (G.S.scene !== 'chamber') G.go('chamber'); };
  const ACTIONS = {
    jump: d => { if (d.tray !== undefined) G.S.tray = +d.tray; G.S.started = true; G.go(d.v); },
    answers: () => { G.S.answers = !G.S.answers; G.render(); },
    assist: () => { G.S.assist = !G.S.assist; G.render(); },
    freeze: () => { G.S.frozen = !G.S.frozen; G.render(); },
    clock: d => { G.S.remaining = +d.s; G.render(); },
    openGate: () => { G.S.qpe = true; G.S.lamps = [...E.gateCode()].map(Number); G.render(); },
    prepAll: () => { G.S.qpe = true; M.forEach((f, i) => { G.S.prep[i] = E.average(i); }); G.render(); },
    fillSample: () => { const i = G.S.tray; fillSample(i); G.S.qubits[i] = Math.max(G.S.qubits[i], DATA.encoding.samples[M[i].id].qubits); G.render(); },
    fileAll: () => { fileAll(); G.render(); },
    openStair: () => { fileAll(); G.S.dials = [...DATA.codes[0]]; G.S.gate = true; G.go('chamber'); },
    fillConds: () => { const t = TRUE_IN(); Object.assign(G.S.arch.in, {a: t.a, b: t.b}); G.S.arch.woke = true; G.render(); },
    openBox: () => { toChamber(); if (!G.S.arch.woke) { const t = TRUE_IN(); G.S.arch.in.a = t.a; G.S.arch.in.b = t.b; G.S.arch.woke = true; } G.S.seal.box = true; G.render(); },
    goodRecord: () => { const s = G.S.started; setShift('record'); G.S.started = s; G.render(); },
    shift: d => { G.LS.leave(); setShift(d.v); G.go('shift'); },
    fillAlphabet: () => { const k = KEY(); G.S.notebook = {...k}; G.S.lit = true; G.render(); },
    lintelOnly: () => { const k = KEY(); G.S.notebook = {}; [...new Set(AR.target)].forEach(s => { G.S.notebook[s] = k[s]; }); G.S.lit = true; G.render(); },
    pin: () => { G.S.pin = DATA.codes[1]; G.render(); },
    // the hall's walk-in again, from the laboratory's open doorway (the camera starts where the laboratory left off)
    hallIntro: () => { G.S.gate = true; G.S.started = true; G.S.hall = {seen: false, focus: null, survey: false}; if (typeof MG3D !== 'undefined') MG3D.detach(); G.go('chamber'); },
    // the walk to the inner door again, as it plays when the terminal wakes
    surveyAgain: () => { toChamber(); const t = TRUE_IN(); Object.assign(G.S.arch.in, {a: t.a, b: t.b}); G.S.arch.woke = true; G.S.hall = {seen: true, focus: null, survey: false}; G.render(); G.survey(); },
    finish: () => { fileAll(); G.S.gate = true; G.S.slip = goodRecord(); G.S.lit = true; G.S.started = true; G.S.done = true; G.S.finished = {used: G.SHIFT - G.S.remaining, at: Date.now()}; G.go('dawn'); },
    optimise: () => { const i = G.S.tray; if (G.S.scene !== 'lab') G.go('lab'); G.S.fw[i] = M[i].id; G.S.cpl[i] = M[i].mask.slice(); G.S.svc[i] = 'classical'; G.render(); G.ACT.run(); },
    qubits: d => { G.S.qubits[G.S.tray] = +d.v; G.render(); },
    estimate: () => { const i = G.S.tray; if (G.S.scene !== 'lab') G.go('lab'); fillSample(i); G.S.svc[i] = 'quantum'; G.render(); G.ACT.run(); },
    breakSeal: () => ACTIONS.shift({v: 'opening'}),
    pass: () => { toChamber(); if (!G.S.arch.woke || E.archiveProblem(G.S.arch.in)) { const t = TRUE_IN(); G.S.arch.in.a = t.a; G.S.arch.in.b = t.b; G.S.arch.woke = true; } G.render(); G.ACT.pass(); },
    // a probability estimate, or a run on Grover's machine itself, at a given setting
    grover: d => { G.LS.leave(); setShift('tune'); Object.assign(G.S.arch, {reg: +d.reg, turns: +d.turns}); G.go('shift'); G.LS.ACT.tuneTest(); },
    search: d => { G.LS.leave(); setShift('tune'); Object.assign(G.S.arch, {reg: +d.reg, turns: +d.turns, samples: +d.n}); G.go('shift'); G.LS.ACT.tuneRun(); },
    print: () => { buildPrint(); window.print(); },
    reset: () => { if (confirm('Clear the inspector’s state?')) { G.S = G.fresh(); G.S.answers = true; G.render(); } },
    toggle: () => { document.body.classList.toggle('director-open'); refresh(); }
  };
  // What the engine knows about the settings on the screen and about a run that waits to be read. None of it is shown to players.
  function odds(S) {
    const m = E.groverModel(E.archiveQuery(S.arch.in), S.arch.reg), k = S.arch.turns, n = S.arch.samples, p = E.odds(m, k), c = E.runCost(S.arch.reg, k, n), r = S.shift.run, pc = x => (x > 0.99995 ? 'over 99.99' : (100 * x).toFixed(2));
    return `${!m.reach ? 'register out of reach, no run can be bought' : `needle ${(E.lean(m, k) * 180 / Math.PI).toFixed(2)}°, one sample finds the record ${pc(p)}% of the time (${pc(E.chance(m, k))}% if nothing slipped), ${(p * n).toFixed(1)} of ${n} expected, a run costs ${C.mmss(c.total)}`}${E.runOpen(r) ? `<br>waiting run: record read ${r.hits} ${r.hits === 1 ? 'time' : 'times'} on label ${r.own}, aisle ${E.AISLE} holds ${r.counts[E.AISLE - 1]} of ${r.n}${r.counts[E.AISLE - 1] ? ` and would open ${E.shelfIn(r, E.AISLE)}` : ''}, ${E.ARC.checks - r.wrong.length} of ${E.ARC.checks} checks left` : ''}`;
  }
  function lastShift(S) {
    const s = S.shift, T = C.shift, crew = k => (T.crew[k] || {}).name, side = f => (f ? 'turned over' : 'as found');
    if (!S.seal.broken) return 'not yet open';
    const tests = s.trials.filter(x => x.kind === 'test').length, runs = s.trials.length - tests, n = (k, w) => `${k} ${k === 1 ? w : w + 's'}`;
    return `${s.seen ? 'opening seen' : 'opening not yet seen'}, ${s.pick.length ? `${s.pick.map(crew).join(' and ')} chosen` : 'no scan chosen'}<br>third stone ${side(s.flip.c)}, fourth stone ${side(s.flip.d)}, scanner ${s.fault ? crew(s.fault) : 'not named'}, ${s.restored ? 'reconstruction accepted' : n(s.refused.length, 'refusal')}<br>${S.arch.reg} qubits, ${S.arch.turns.toLocaleString('en-GB')} turns, ${n(S.arch.samples, 'sample')}, ${n(tests, 'estimate')} and ${n(runs, 'run')} in the log<br>${odds(S)}<br><span id="shift-time">${C.mmss(s.time)}</span> in this room`;
  }
  function panel() {
    const S = G.S, scene = S.scene, b = (act, label, extra = '') => `<button class="dbtn" data-d="${act}" ${extra}>${label}</button>`;
    const on = v => (v ? ' on' : '');
    return `<div class="dhead"><h2>Director’s desk</h2>${b('toggle', 'Hide')}</div>
      <p class="dnote">Every room is open here. Players use marble-gate.html, which keeps each room locked until it is earned.</p>
      <h3>Go to</h3><div class="dgrid">${b('jump', 'Dispatch', 'data-v="dispatch"')}${M.map((f, i) => b('jump', 'Lab ' + f.id, `data-v="lab" data-tray="${i}"`)).join('')}${b('jump', 'Hall', 'data-v="chamber"')}${b('jump', 'Inner door', 'data-v="door"')}${b('jump', 'Ending', 'data-v="dawn"')}${b('hallIntro', 'Replay the way in')}${b('surveyAgain', 'Replay the walk to the door')}</div>
      <h3>The last shift</h3><div class="dgrid">${[['opening', 'From the opening'], ['compare', 'Recordings'], ['restore', 'Reconstruction'], ['account', 'Reconstruction, filled in'], ['scan', 'Classical scan'], ['tune', 'Grover’s machine'], ['record', 'The maker’s record']].map(([v, n]) => b('shift', n, `data-v="${v}"`)).join('')}</div>
      <h3>View</h3><div class="dgrid"><button class="dbtn${on(S.answers)}" data-d="answers" aria-pressed="${!!S.answers}">Show answers</button><button class="dbtn${on(S.assist)}" data-d="assist" aria-pressed="${!!S.assist}">Scan descriptions</button><button class="dbtn${on(S.frozen)}" data-d="freeze" aria-pressed="${!!S.frozen}">Freeze the clock</button></div>
      <h3>Set the clock</h3><div class="dgrid">${[[3600, '60:00'], [480, '8:00'], [100, '1:40'], [20, '0:20']].map(([s, n]) => b('clock', n, `data-s="${s}"`)).join('')}</div>
      <h3>Set up a moment</h3><div class="dgrid">${b('openGate', 'Open the estimator')}${b('prepAll', 'Prepare every sample')}${b('fillSample', 'Fill this sample')}${b('fileAll', 'File four certificates')}${b('openStair', 'Open the doorway')}${b('fillConds', 'Wake the terminal')}${b('openBox', 'Open the lock box')}${b('breakSeal', 'Break the seal')}${b('goodRecord', 'Return the record')}${b('lintelOnly', 'Light the lintel')}${b('fillAlphabet', 'Fill the whole alphabet')}${b('pin', 'Enter the keypad code')}${b('finish', 'Finish the mission')}</div>
      <h3>Run a service on sample ${M[S.tray].id}</h3><div class="dgrid">${b('optimise', 'Optimiser')}${b('estimate', 'Estimator')}</div>
      <h3>Estimator qubits on sample ${M[S.tray].id}</h3><div class="dgrid">${[8, 16, 24, 26, 28, 29, 30, 32].map(t => `<button class="dbtn${on(S.qubits[S.tray] === t)}" data-d="qubits" data-v="${t}" aria-pressed="${S.qubits[S.tray] === t}">${t} qubits</button>`).join('')}</div>
      <h3>Run an archive search</h3><div class="dgrid">${b('pass', 'Classical pass')}${[1e4, 1e5, 15e5].map(k => b('grover', `Estimate at ${k.toLocaleString('en-GB')} turns, ${C.mmss(E.estimateCost())}`, `data-reg="40" data-turns="${k}"`)).join('')}${[[40, 8e5, 1], [40, 8e5, 8], [40, 4e5, 4], [40, 1e5, 64], [40, 8e5, 64], [40, 15e5, 4], [44, 1e4, 4]].map(([q, k, n]) => b('search', `Run ${q} qubits, ${k.toLocaleString('en-GB')} turns, ${n} ${n === 1 ? 'sample' : 'samples'}, ${C.mmss(E.runCost(q, k, n).total)}`, `data-reg="${q}" data-turns="${k}" data-n="${n}"`)).join('')}</div>
      <h3>Notes for this room</h3><ul class="dnotes">${(NOTES[scene] || []).map(n => `<li>${n}</li>`).join('')}</ul>
      <h3>State</h3><dl class="dstate">
        <div><dt>Art</dt><dd>${typeof MG3D !== 'undefined' ? MG3D.status() : 'films'}</dd></div>
        <div><dt>Certificates</dt><dd>${M.map((f, i) => S.certs[i] ? `${f.id} ${D.gu(S.certs[i].E, S.certs[i].dp ?? 4)}` : `${f.id} none`).join('<br>')}</dd></div>
        <div><dt>Optimiser runs</dt><dd>${S.runs.join(', ')}</dd></div>
        <div><dt>Estimator</dt><dd>${S.qpe ? 'open' : 'locked'}, prepared ${M.filter((f, i) => S.prep[i] != null).map(f => f.id).join(' ') || 'none'}</dd></div>
        <div><dt>Terminal</dt><dd>${!S.arch.woke ? 'asleep, waiting for the walls’ words' : S.seal.broken ? 'awake, Grover’s machine unlocked' : S.seal.box ? 'awake, Grover’s machine locked, lock box open' : 'awake, Grover’s machine locked, lock box shut'}</dd></div>
        <div><dt>Seal</dt><dd>${S.seal.broken ? 'broken' : 'whole'}, ${S.seal.looks.length} ${S.seal.looks.length === 1 ? 'look' : 'looks'} in the roll${S.seal.tried ? `, last tried ${S.seal.tried}` : ''}</dd></div>
        <div><dt>Hall view</dt><dd>${S.hall.seen ? 'way in seen' : 'way in not yet seen'}, ${S.hall.survey ? 'inner door seen' : 'inner door not yet seen'}, ${S.hall.focus ? 'close look at ' + C.chamber.scan.pieces[S.hall.focus].name : 'resting view'}</dd></div>
        <div><dt>Last shift</dt><dd>${lastShift(S)}</dd></div>
        <div><dt>Archive</dt><dd>${S.arch.sized ? 'sized' : 'not sized'}, ${S.searches} ${S.searches === 1 ? 'run' : 'runs'} of Grover’s machine, ${S.slip ? (S.slip.ok ? 'record found' : S.slip.kind) : 'no record'}</dd></div>
        <div><dt>Dials</dt><dd>${S.dials.map(x => x || '_').join(' ')}</dd></div>
        <div><dt>Alphabet</dt><dd class="greek">${[...'abcdefghijkl'].map(s => S.notebook[s] || '_').join(' ')}</dd></div>
        <div><dt>Time added</dt><dd>${Math.round(S.penalty)} s, ${S.hintCount} hints</dd></div>
        <div><dt>Overtime</dt><dd>${S.remaining < 0 ? `${C.mmss(-S.remaining)} past zero` : 'none'}${S.overruns.length ? `, ${S.overruns.length} past zero` : ''}</dd></div>
        <div><dt>Hint step</dt><dd>${(st => G.HINT.stepName(st) || 'none')(E.hintStep(S))}</dd></div>
        <div><dt>First wrong entry</dt><dd>${(wr => (wr ? G.HINT.warning(wr)[0] : 'none'))(E.firstWrong(S))}</dd></div></dl>
      <h3>Print and reset</h3><div class="dgrid">${b('print', 'Print the player props')}${b('reset', 'Reset this desk')}</div>`;
  }
  function refresh() {
    let p = $('#director');
    if (!p) {
      p = document.createElement('aside'); p.id = 'director'; p.className = 'director'; p.setAttribute('aria-label', 'Director’s desk');
      document.body.appendChild(p);
      const t = document.createElement('button'); t.id = 'director-tab'; t.className = 'director-tab'; t.textContent = 'Director’s desk'; t.dataset.d = 'toggle';
      document.body.appendChild(t);
      document.body.classList.add('director-open');
      document.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; const fn = ACTIONS[b.dataset.d]; if (fn) fn(b.dataset); });
    }
    p.innerHTML = panel();
  }
  // Printable props for paper play, built from the same data as the console.
  function buildPrint() {
    let pr = $('#print'); if (!pr) { pr = document.createElement('div'); pr.id = 'print'; document.body.appendChild(pr); }
    const page = (title, body) => `<section class="pp"><h1>${title}</h1>${body}</section>`;
    const record = `<table class="record"><tr><th>Coupling</th>${[1, 2, 3, 4, 5, 6].map(k => `<th>${k}</th>`).join('')}</tr><tr><td>Intact</td>${'<td>&#9633;</td>'.repeat(6)}</tr><tr><td>Weakened</td>${'<td>&#9633;</td>'.repeat(6)}</tr><tr><td>Lamp</td>${'<td>&#9633;</td>'.repeat(6)}</tr></table><p class="certline">Framework ____________________ &nbsp; Certificate ____________ GU</p>`;
    const scans = M.map((f, i) => page(`Survey ${f.id}, ${f.n} carbon sites`, `<p>${C.lab.surveys[i]}</p><div class="scan">${D.scan(i)}</div>${f.id === 'B' ? `<h2>Enlarged centre</h2><div class="scan">${D.scan(i, {crop: D.probeBox(i)})}</div>` : ''}${record}<p class="pp-verse"><i>${C.lab.verses[i]}</i></p>`)).join('');
    const cat = page('Approved frameworks', `<div class="pp-grid">${M.map((f, i) => `<div><div class="scan">${D.silhouette(i, 300, 180)}</div><h2>${f.name}</h2><p>${f.shape}, ${f.n} carbon sites<br>Approved energy ${D.gu(f.reference, 8)} GU</p></div>`).join('')}</div><h2 class="hand">${C.lab.log.title}</h2><ol class="lines hand">${C.lab.log.entries.map(([d, t]) => `<li><b>${d}</b> ${t}</li>`).join('')}</ol>`);
    const walls = page('The hall of signs', [0, 1].map(k => `<h2>${C.chamber.walls[k].title}</h2><div class="stone">${D.signs(AR.rows[k], '', 'ABCD'[k] === E.ARC.conditions.mirror)}<p>${C.chamber.walls[k].verse.join('<br>')}</p></div>`).join('') + `<div class="pp-grid">${[2, 3].map(k => `<div><h2>${C.chamber.walls[k].title}</h2><div class="stone">${D.signs(AR.rows[k], '', 'ABCD'[k] === E.ARC.conditions.mirror)}</div></div>`).join('')}</div>`);
    const nb = page(C.chamber.notebook.title, `<div class="hand pp-note">${C.chamber.notebook.poem.map(l => `<p>${l}</p>`).join('')}</div>`);
    const door = page('The inner door', `<h2>The lintel</h2><div class="stone">${D.signs(AR.target)}</div><h2>Bronze panel</h2><p><i>${C.door.plaque}</i></p><div class="pp-key">${[['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['*', ''], ['0', ''], ['#', '']].map(([k, l]) => `<div>${k}<small>${l || '&nbsp;'}</small></div>`).join('')}</div>`);
    // Page 9 goes out on its own, once the keeper's lock box opens on screen: its square is in Greek letters.
    const SE = E.SEAL, SL = C.chamber.archive.seal;
    const seal = page(SL.noteTitle, `<div class="pp-keeper">${SL.note.map(l => `<p>${l}</p>`).join('')}</div><h2>${SL.words}</h2><ol class="pp-words">${SE.words.map(w => `<li>${D.signs(w, '')}</li>`).join('')}</ol><h2>${SL.board}</h2><table class="pp-tiles">${SE.board.map(r => `<tr>${[...r].map(l => `<td>${l}</td>`).join('')}</tr>`).join('')}</table><p class="pp-order">${SL.order}: <span>${SE.order}</span></p>`);
    // Page 10 goes out when the three recordings appear: their marks and words, and room for the four parts of the reconstruction.
    const T = C.shift, R = T.restore, boxes = n => `<span class="pp-boxes">${'<i></i>'.repeat(n)}</span>`, gap = '<span class="pp-gap"></span>';
    const shift = page(T.title, `${T.story.map(p => `<p>${p}</p>`).join('')}${E.SURVEY.crew.map(w => `<div class="pp-scan"><div><h2>${T.crew[w].name}</h2><p class="pp-role">${T.crew[w].role}</p></div>${G.LS.mark(w)}<p class="pp-said">${T.crew[w].words}</p></div>`).join('')}
      <h2>${R.tell}</h2><div class="pp-rows"><p>${R.pair} ${gap}</p><p>${T.stones.C} ${boxes(3)}</p><p>${T.stones.D} ${boxes(4)}</p><p>${R.scanner} ${gap}</p></div>`);
    // Page 11 is the page taped to Grover's machine. It goes out once the machine has all four inscriptions and the archive is counted.
    const MN = C.chamber.manual, manual = page(MN.title, `<div class="pp-manual">${MN.poem.map(l => `<p>${l}</p>`).join('')}<p class="pp-hand">${MN.note.join(' ')}</p><span>${MN.folio}</span></div><p>${T.tune.stabiliser}</p>
      <h2>${T.tune.log}</h2><table class="pp-trials"><thead><tr>${T.tune.cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${`<tr>${'<td>&nbsp;</td>'.repeat(T.tune.cols.length)}</tr>`.repeat(7)}</tbody></table>`);
    pr.innerHTML = scans + cat + walls + nb + door + seal + shift + manual;
  }
  return {refresh, buildPrint, ACTIONS};
})();
DIRECTOR.refresh();
