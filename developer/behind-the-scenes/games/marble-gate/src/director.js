// Inspector build only: the director's desk. Every room is open, answers can be shown,
// any moment of the game can be set up and any service run without finishing earlier rooms.
'use strict';
const DIRECTOR = (() => {
  const G = GAME, C = CONTENT, E = ENGINE, D = DRAW, M = DATA.molecules, AR = DATA.archive;
  const $ = (s, r = document) => r.querySelector(s);
  const NOTES = {
    dispatch: ['Read the dispatch aloud, then hand out the printed props: one survey sheet to each pair, the approved frameworks and the night log. Keep the hall props in a sealed envelope.',
      'Split a crew of six to eight into pairs, one pair per sample. Each survey carries one line of the six-lamp verse, so the pairs must pool them. The console is the only shared instrument, so pairs queue for it.',
      'The Hint button costs 2 minutes a hint and follows the crew’s progress: it shows only the hints for the step the crew is on, never for a step already done. If something the crew has entered is wrong, the hint names the first wrong entry in red, with a clue, instead of giving the next hint. The State list below shows the step and the first wrong entry at any moment.',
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
      'Nothing in the hall says that a copy is mirrored or that the letters are Greek. The second hint on the wall words tells of Apollo’s temple at Delphi and its sayings in ancient Greek; the later hints on the copies bring in a mirror. No hint gives a word, a sign or a number.',
      'The notebook lists no words for copies C and D. Only the maker’s record gives ΠΥΡ and ΓΑΙΑ, so the torch and eye letters need the search.',
      `Once awake, the search machine offers a record-by-record pass and Grover’s machine, which the archive’s last keeper locked. When the crew presses Try to open Grover’s machine, his lock box opens below it, joined to the machine by a bronze rail, with a page from his notebook and three steps in their own blocks: the word search, the roll as a drawer of 1,000 folders (click one, or key in its number) and the seal. Hand over props page 9 then. The note says what to do: his seal (four digits) opens the machine; it stands beside his name in the keepers’ roll; his name is what his square of letters leaves over once his seven words, written in the walls’ signs, are crossed out. The seven words are ΔΗΛΟΣ, ΥΙΟΣ, ΣΩΡΟΣ, ΗΡΩΣ, ΟΔΟΣ, ΩΙΔΗ and ΟΛΟΣ, running in any of eight directions; the letters left over read ${E.SEAL.keeper}, and the screen shows them as letters are crossed off. The roll lists 1,000 names in Greek order with no index, and each look costs 5 seconds: ${E.SEAL.keeper} is entry ${E.SEAL.place}, so reading from the top would cost about 24 minutes, while halving the range finds him in at most ten looks. His seal is ${E.SEAL.seal}; a wrong seal costs 10 seconds. Hand over page 9 of the props when the note appears.`,
      'When the seal breaks, Grover’s machine asks for two sample words to complete the search, never named as the plaster copies: sample word 1 has three signs and sample word 2 four. They are copies C and D. Copy C is a mirror image, so it must be entered read from the right with its signs turned back: torch, waves, hook. Copy D is fork, eye, spindle, eye. The run button waits until both are filled.',
      'The picture at the top of the hall is drawn live in 3D. The first time a crew comes in, the camera walks through the open doorway and down its steps, looks left to wall A and right to wall B, and stops where every piece is in view; Skip the way in, or Esc, goes straight there. Each piece carries a tab from the crew’s field scanner saying what it is and what is on it, never what it means: no tab names the script or says a copy is mirrored. Clicking a piece or its tab flies in close enough to read it, with a reading panel; Full view scrolls to that piece’s panel further down, above the archive terminal where all the work is done, and Back to the hall or Esc steps out. Replay the way in, under Go to, shows it again. If the Art line says films, a film of the walk-in plays, then stills of the room and of each piece.',
      'A record-by-record pass costs 30 seconds and reports the archive’s size: 1,099,511,627,776 records, 15 hours 16 minutes expected at ten million a second, and a chance of under 1% in the time left. Grover’s machine needs that size before it runs, so the pass can come at any point after the terminal wakes.',
      'Grover’s machine: 40 register qubits and about 823,549 turns find the record almost surely; each turn costs 0.1 ms of mission time plus 15 seconds a run, so the best run costs about 1 min 37 s. Too many turns lower the chance (1,000,000 gives 89%, 1,647,099 gives almost nothing). Fewer than 40 qubits cannot reach the record. A wrong sample word leaves nothing to amplify, so the lean stays flat.',
      'A short run shows the lean growing at a steady angle per turn; teams can scale it up to a quarter of a circle. Ask which part of the console told them the size of the archive.'],
    door: ['The inner door opens only after the archive has returned the maker’s record. The crew lines the record’s words up under the signs to build its own alphabet.',
      'The lintel lights only when the eye, lyre, torch and spindle all carry the right letters. In the player build the keypad stays dead until then. Here it stays live so you can test it alone.',
      'Copy C is a mirror image, so its word runs right to left and each of its signs must be turned back the right way round to match the alphabet. Watch for the torch read as Ρ when copy C is lined up forwards.',
      'Nothing in the room names the lintel’s language or translates it, and the Hint button offers nothing at this step. The crew must recognise the letters as Greek and translate ΑΣΠΙΣ (aspis) as SHIELD, 744353. Transliterating it as ASPIS, or reading it as asp, costs 15 seconds a try.'],
    dawn: ['Debrief in four questions: How did you know when a difference was real? Why did the estimator need the optimiser’s average before it could start? Why could no classical pass find the record in time, and what did Grover’s search assume? What would make a quantum computer worth using here?']
  };
  function fillSample(i) {
    const S = G.S, f = M[i];
    S.fw[i] = f.id; S.cpl[i] = f.mask.slice(); S.svc[i] = S.svc[i] || 'quantum';
    S.qpe = true; S.lamps = [...E.gateCode()].map(Number); S.prep[i] = E.average(i);
  }
  function fileAll() { const S = G.S; M.forEach((f, i) => { fillSample(i); S.svc[i] = 'quantum'; S.certs[i] = {E: E.floorEnergy(i), dp: 9, svc: 'quantum', qubits: 32, fw: f.id, mask: f.mask.slice()}; }); }
  const TRUE_IN = () => { const t = E.archiveTruth(); return {a: t.a, b: t.b, c: [...t.c], d: [...t.d]}; };
  const goodRecord = () => ({ok: true, kind: 'found', via: 'grover', address: E.ADDRESS, words: E.trueWords(), reg: 40, turns: 823549});
  const KEY = () => E.trueKey();
  const toChamber = () => { G.S.gate = true; G.S.started = true; if (G.S.scene !== 'chamber') G.go('chamber'); };
  const ACTIONS = {
    jump: d => { if (d.tray !== undefined) G.S.tray = +d.tray; G.S.started = true; G.go(d.v); },
    answers: () => { G.S.answers = !G.S.answers; G.render(); },
    assist: () => { G.S.assist = !G.S.assist; G.render(); },
    freeze: () => { G.S.frozen = !G.S.frozen; G.render(); },
    openGate: () => { G.S.qpe = true; G.S.lamps = [...E.gateCode()].map(Number); G.render(); },
    prepAll: () => { G.S.qpe = true; M.forEach((f, i) => { G.S.prep[i] = E.average(i); }); G.render(); },
    fillSample: () => { const i = G.S.tray; fillSample(i); G.S.qubits[i] = Math.max(G.S.qubits[i], DATA.encoding.samples[M[i].id].qubits); G.render(); },
    fileAll: () => { fileAll(); G.render(); },
    openStair: () => { fileAll(); G.S.dials = [...DATA.codes[0]]; G.S.gate = true; G.go('chamber'); },
    fillConds: () => { G.S.arch.in = TRUE_IN(); G.S.arch.woke = true; G.render(); },
    openBox: () => { toChamber(); if (!G.S.arch.woke) { const t = TRUE_IN(); G.S.arch.in.a = t.a; G.S.arch.in.b = t.b; G.S.arch.woke = true; } G.S.seal.box = true; G.render(); },
    goodRecord: () => { G.S.gate = true; G.S.arch.in = TRUE_IN(); G.S.arch.woke = true; G.S.seal.box = true; G.S.seal.broken = true; G.S.arch.sized = true; G.S.slip = goodRecord(); G.render(); },
    fillAlphabet: () => { const k = KEY(); G.S.notebook = {...k}; G.S.lit = true; G.render(); },
    lintelOnly: () => { const k = KEY(); G.S.notebook = {}; [...new Set(AR.target)].forEach(s => { G.S.notebook[s] = k[s]; }); G.S.lit = true; G.render(); },
    pin: () => { G.S.pin = DATA.codes[1]; G.render(); },
    // the hall's walk-in again, from the laboratory's open doorway (the camera starts where the laboratory left off)
    hallIntro: () => { G.S.gate = true; G.S.started = true; G.S.hall = {seen: false, focus: null}; if (typeof MG3D !== 'undefined') MG3D.detach(); G.go('chamber'); },
    finish: () => { fileAll(); G.S.gate = true; G.S.slip = goodRecord(); G.S.lit = true; G.S.started = true; G.S.done = true; G.S.finished = {used: G.SHIFT - G.S.remaining, at: Date.now()}; G.go('dawn'); },
    optimise: () => { const i = G.S.tray; if (G.S.scene !== 'lab') G.go('lab'); G.S.fw[i] = M[i].id; G.S.cpl[i] = M[i].mask.slice(); G.S.svc[i] = 'classical'; G.render(); G.ACT.run(); },
    qubits: d => { G.S.qubits[G.S.tray] = +d.v; G.render(); },
    estimate: () => { const i = G.S.tray; if (G.S.scene !== 'lab') G.go('lab'); fillSample(i); G.S.svc[i] = 'quantum'; G.render(); G.ACT.run(); },
    breakSeal: () => { toChamber(); if (!G.S.arch.woke) { const t = TRUE_IN(); G.S.arch.in.a = t.a; G.S.arch.in.b = t.b; G.S.arch.woke = true; } G.S.seal.box = true; G.S.seal.broken = true; G.render(); },
    pass: () => { toChamber(); if (!G.S.arch.woke || E.archiveProblem(G.S.arch.in)) { const t = TRUE_IN(); G.S.arch.in.a = t.a; G.S.arch.in.b = t.b; G.S.arch.woke = true; } G.render(); G.ACT.pass(); },
    grover: d => { toChamber(); G.S.arch.woke = true; G.S.seal.box = true; G.S.seal.broken = true; const inp = TRUE_IN(); if (d.v === 'shown') inp.c = [...DATA.archive.rows[2]].map(x => (E.mirrorShows(x) ? x + '~' : x)); G.S.arch.in = inp; G.S.arch.sized = true; G.S.arch.reg = +d.reg; G.S.arch.turns = +d.turns; G.render(); G.ACT.grover(); },
    print: () => { buildPrint(); window.print(); },
    reset: () => { if (confirm('Clear the inspector’s state?')) { G.S = G.fresh(); G.S.answers = true; G.render(); } },
    toggle: () => { document.body.classList.toggle('director-open'); refresh(); }
  };
  function panel() {
    const S = G.S, scene = S.scene, b = (act, label, extra = '') => `<button class="dbtn" data-d="${act}" ${extra}>${label}</button>`;
    const on = v => (v ? ' on' : '');
    return `<div class="dhead"><h2>Director’s desk</h2>${b('toggle', 'Hide')}</div>
      <p class="dnote">Every room is open here. Players use marble-gate.html, which keeps each room locked until it is earned.</p>
      <h3>Go to</h3><div class="dgrid">${b('jump', 'Dispatch', 'data-v="dispatch"')}${M.map((f, i) => b('jump', 'Lab ' + f.id, `data-v="lab" data-tray="${i}"`)).join('')}${b('jump', 'Hall', 'data-v="chamber"')}${b('jump', 'Inner door', 'data-v="door"')}${b('jump', 'Ending', 'data-v="dawn"')}${b('hallIntro', 'Replay the way in')}</div>
      <h3>View</h3><div class="dgrid"><button class="dbtn${on(S.answers)}" data-d="answers" aria-pressed="${!!S.answers}">Show answers</button><button class="dbtn${on(S.assist)}" data-d="assist" aria-pressed="${!!S.assist}">Scan descriptions</button><button class="dbtn${on(S.frozen)}" data-d="freeze" aria-pressed="${!!S.frozen}">Freeze the clock</button></div>
      <h3>Set up a moment</h3><div class="dgrid">${b('openGate', 'Open the estimator')}${b('prepAll', 'Prepare every sample')}${b('fillSample', 'Fill this sample')}${b('fileAll', 'File four certificates')}${b('openStair', 'Open the doorway')}${b('fillConds', 'Fill the walls and samples')}${b('openBox', 'Open the lock box')}${b('breakSeal', 'Break the seal')}${b('goodRecord', 'Return the record')}${b('lintelOnly', 'Light the lintel')}${b('fillAlphabet', 'Fill the whole alphabet')}${b('pin', 'Enter the keypad code')}${b('finish', 'Finish the mission')}</div>
      <h3>Run a service on sample ${M[S.tray].id}</h3><div class="dgrid">${b('optimise', 'Optimiser')}${b('estimate', 'Estimator')}</div>
      <h3>Estimator qubits on sample ${M[S.tray].id}</h3><div class="dgrid">${[8, 16, 24, 26, 28, 29, 30, 32].map(t => `<button class="dbtn${on(S.qubits[S.tray] === t)}" data-d="qubits" data-v="${t}" aria-pressed="${S.qubits[S.tray] === t}">${t} qubits</button>`).join('')}</div>
      <h3>Run an archive search</h3><div class="dgrid">${b('pass', 'Classical pass')}${b('grover', 'Grover, best run', 'data-reg="40" data-turns="823549"')}${b('grover', 'Grover, 1,000,000 turns', 'data-reg="40" data-turns="1000000"')}${b('grover', 'Grover, twice too many', 'data-reg="40" data-turns="1647099"')}${b('grover', 'Grover, 39 qubits', 'data-reg="39" data-turns="582337"')}${b('grover', 'Grover, sample 1 as the plaster shows it', 'data-v="shown" data-reg="40" data-turns="823549"')}</div>
      <h3>Notes for this room</h3><ul class="dnotes">${(NOTES[scene] || []).map(n => `<li>${n}</li>`).join('')}</ul>
      <h3>State</h3><dl class="dstate">
        <div><dt>Art</dt><dd>${typeof MG3D !== 'undefined' ? MG3D.status() : 'films'}</dd></div>
        <div><dt>Certificates</dt><dd>${M.map((f, i) => S.certs[i] ? `${f.id} ${D.gu(S.certs[i].E, S.certs[i].dp ?? 4)}` : `${f.id} none`).join('<br>')}</dd></div>
        <div><dt>Optimiser runs</dt><dd>${S.runs.join(', ')}</dd></div>
        <div><dt>Estimator</dt><dd>${S.qpe ? 'open' : 'locked'}, prepared ${M.filter((f, i) => S.prep[i] != null).map(f => f.id).join(' ') || 'none'}</dd></div>
        <div><dt>Terminal</dt><dd>${!S.arch.woke ? 'asleep, waiting for the walls’ words' : S.seal.broken ? 'awake, Grover’s machine unlocked' : S.seal.box ? 'awake, Grover’s machine locked, lock box open' : 'awake, Grover’s machine locked, lock box shut'}</dd></div>
        <div><dt>Seal</dt><dd>${S.seal.broken ? 'broken' : 'whole'}, ${S.seal.looks.length} ${S.seal.looks.length === 1 ? 'look' : 'looks'} in the roll${S.seal.tried ? `, last tried ${S.seal.tried}` : ''}</dd></div>
        <div><dt>Hall view</dt><dd>${S.hall.seen ? 'way in seen' : 'way in not yet seen'}, ${S.hall.focus ? 'close look at ' + C.chamber.scan.pieces[S.hall.focus].name : 'resting view'}</dd></div>
        <div><dt>Archive</dt><dd>${S.arch.sized ? 'sized' : 'not sized'}, ${S.searches} searches, ${S.slip ? (S.slip.ok ? 'record found' : S.slip.kind) : 'no record'}</dd></div>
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
    const nb = page(C.chamber.notebook.title, `<p class="hand">${C.chamber.notebook.poem.join('<br>')}</p><h2 style="margin-top:12mm">${C.chamber.manual.title}</h2><p><i>${C.chamber.manual.poem.join('<br>')}</i></p>`);
    const door = page('The inner door', `<h2>The lintel</h2><div class="stone">${D.signs(AR.target)}</div><h2>Bronze panel</h2><p><i>${C.door.plaque}</i></p><div class="pp-key">${[['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['*', ''], ['0', ''], ['#', '']].map(([k, l]) => `<div>${k}<small>${l || '&nbsp;'}</small></div>`).join('')}</div>`);
    // Page 9 goes out on its own, once the keeper's lock box opens on screen: its square is in Greek letters.
    const SE = E.SEAL, SL = C.chamber.archive.seal;
    const seal = page(SL.noteTitle, `<div class="pp-keeper">${SL.note.map(l => `<p>${l}</p>`).join('')}</div><h2>${SL.words}</h2><ol class="pp-words">${SE.words.map(w => `<li>${D.signs(w, '')}</li>`).join('')}</ol><h2>${SL.board}</h2><table class="pp-tiles">${SE.board.map(r => `<tr>${[...r].map(l => `<td>${l}</td>`).join('')}</tr>`).join('')}</table><p class="pp-order">${SL.order}: <span>${SE.order}</span></p>`);
    pr.innerHTML = scans + cat + walls + nb + door + seal;
  }
  return {refresh, buildPrint, ACTIONS};
})();
DIRECTOR.refresh();
