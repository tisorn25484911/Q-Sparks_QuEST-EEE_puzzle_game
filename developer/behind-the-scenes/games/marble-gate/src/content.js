// Player-facing copy for The Marble Gate, edition 3.1.
// House style: British English, sentence case, no middle dots, no en or em dashes.
'use strict';
const CONTENT = (() => {
  const mmss = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const span = s => { const t = Math.round(s); return t < 120 ? `${t} ${t === 1 ? 'second' : 'seconds'}` : t % 60 ? `${Math.floor(t / 60)} min ${String(t % 60).padStart(2, '0')} s` : `${t / 60} minutes`; };
  // Time that may have run past zero: 'm:ss left' before the window closes, 'm:ss into overtime' after.
  const left = s => (s >= 0 ? `${mmss(s)} left` : `${mmss(-s)} into overtime`);
  const tail = (s, l) => (l - s >= 0 ? ` and leaves ${mmss(l - s)} on the clock` : '');
  const SAMPLE = {C: 1, D: 2, c: 1, d: 2};   // the plaster copies, as Grover's machine numbers them: never named as copies
  return {
    title: 'The Marble Gate',
    subtitle: 'A signal from Earth, 2102',
    build: 'Edition 3.1 with live 3D art, build of 19 December 2026',
    span, mmss,
    dispatch: {
      from: 'Fleet command to the scout crew of the Wayfarer',
      time: 'Earth orbit, 2102',
      body: [
        'The war with the Engineered began in 2078 on a colony world far from the Sun, and it has not stopped.',
        'Two years ago our listening posts picked up a coded signal repeating from Earth, which no one has called home for a generation. We sent you back in the hope that it leads to the key that ends the war.',
        'The city below is in ruins. The signal comes from a sealed laboratory beneath it: four capsules, each holding one molecule, beside machines built in 2055, the year quantum technology came of age. Whoever sent the signal hid a code inside those molecules. Find it, and find out why you were called home. Your landing window closes in forty-five minutes.'
      ],
      crew: 'Six to eight players, one shared screen, pencils and the printed props.',
      start: 'Start the mission'
    },
    lab: {
      title: 'The laboratory',
      intro: 'The laboratory is half buried, but its power still runs. Four capsules wait in their trays, each holding a molecule built a hair away from its catalogue design; the surveys show where. Somewhere in these molecules a code is hidden. At the back stands a marble doorway, far older in style than anything around it, with four dials in its frame.',
      tip: 'Drag a capsule to turn its molecule. Click the selected capsule to look closer.',
      trays: ['Harbour filters', 'Grid reserve', 'Rooftop farms', 'Barrier ring'],
      surveys: [
        'Sealed from the harbour’s water filters before the city fell. The capsule is still cold to the touch.',
        'Sealed from the grid’s storage ribbon. This molecule is far longer than the other three.',
        'Sealed from the catalyst of the rooftop farms. It carries a dense mesh of couplings.',
        'Sealed from the rim of the old harbour barrier. The open centre is part of the approved design.'
      ],
      // One line of the six-lamp verse on each survey, so each pair holds a part of it.
      verses: [
        'Where a bond holds, a lamp burns. Where it yields, the lamp sleeps.',
        'Read the lamps as the survey numbers them, the first on the left.',
        'Each row of lamps is a number counted in twos. Add the four as twos are added, carrying whenever two lamps meet.',
        'The estimator’s door has room for six lamps, counted from the right. Whatever climbs past the sixth falls into the sea.'
      ],
      services: {
        classical: {name: 'Classical optimiser', plate: 'Classical workstation, installed 2055.', run: 'Run the optimiser', short: 'optimiser'},
        quantum: {name: 'Quantum estimator', plate: 'Quantum processor, installed 2055.', run: 'Run the estimator', short: 'estimator'}
      },
      qubits: {label: 'Phase qubits', fewer: 'One fewer phase qubit', more: 'One more phase qubit', again: 'Run again'},
      sampling: n => `Sampling: ${n.toLocaleString('en-GB')} of 1,000`,
      readingsDone: s => `1,000 readings, ${s} GU apart. Select one to file it.`,
      results: id => `Results so far on sample ${id}`,
      earlier: vals => `Earlier runs on this sample, in grey: ${vals.length > 1 ? vals.slice(0, -1).join(', ') + ' and ' + vals[vals.length - 1] : vals[0]} GU.`,
      gate: {
        title: 'Six lamps',
        plate: 'The estimator answers to six lamps. The surveys speak in four voices.',
        lamp: k => `Lamp ${k}`,
        open: 'Open the estimator',
        wrong: 'The lamps flicker and go dark.',
        opened: 'The estimator wakes.',
        locked: 'Locked'
      },
      prep: {
        title: 'State preparation',
        plate: 'The estimator builds its start state around an energy you give it.',
        label: 'Trial energy, GU',
        prepare: 'Prepare',
        wrong: 'The preparation will not settle on that energy.',
        bad: 'Type an energy in GU, such as −250.0.',
        done: x => `Prepared from ${x} GU.`,
        redo: 'Prepare again'
      },
      log: {
        title: 'Night log, the laboratory’s last crew, 2077',
        entries: [
          ['Mon', 'Practice sample K. Approved −120.41736218, ours −120.41739218. The lock took 3.'],
          ['Tue', 'Sample M. Approved −88.10294107, ours −88.10293447. The lock took 7.'],
          ['Wed', 'Sample P. Approved −51.20004981, ours −51.19891850. The lock took 1.'],
          ['Thu', 'Optimiser gave −49.6 for P. Ran it again an hour later and got −50.0.'],
          ['Fri', 'The preparation turned down −49.6, then −50.0. It took −49.8 after six runs.']
        ]
      },
      lock: {
        title: 'The marble doorway',
        plate: 'Four dials, one for each sample, in the order of the trays. A dial holds only what the shelf can prove.',
        pull: 'Pull the lever',
        needCerts: 'The lever will not move until a certificate for every sample is on the shelf.',
        none: 'No dial catches. The lever springs back.',
        some: n => `${n} of 4 dials catch. The lever springs back.`,
        open: 'All four dials catch and the marble doors swing open.'
      },
      errors: {
        framework: 'Choose the framework this scan was made from.',
        mismatch: (name, n) => `The service cannot fit the ${name} onto a ${n}-site scan.`,
        couplings: 'Set all six couplings first.',
        gate: 'The estimator is locked behind its six lamps.',
        prep: 'The estimator has no start state for this sample yet.'
      }
    },
    // Every run that costs mission time says so in red before it starts. A run that would carry the clock past zero
    // still goes ahead, after a larger warning, and the final report lists it.
    time: {
      run: (s, l) => `A run uses ${span(s)} of mission time${tail(s, l)}.`,
      pass: (s, l) => `A pass uses ${span(s)} of mission time${tail(s, l)}.`,
      look: (s, l) => `Each look uses ${span(s)} of mission time${tail(s, l)}.`,
      hint: (s, l) => `A hint uses ${span(s)} of mission time${tail(s, l)}.`,
      free: 'A run this size takes only a moment of the mission.',
      overTitle: 'Past the landing window',
      over: (s, l) => `${l > 0 ? `Only ${mmss(l)} is left, so this uses up the landing window and carries the clock into overtime.` : `The landing window has closed, so this adds ${span(s)} of overtime.`} The final report will note it.`,
      confirmTitle: 'A long run',
      confirm: (what, s, l) => `${what} uses ${span(s)} of mission time${tail(s, l)}.`,
      what: {
        optimiser: id => `An optimiser run on sample ${id}`,
        estimator: (id, t) => `An estimator run on sample ${id} with ${t} phase qubits`,
        pass: 'A classical pass',
        look: n => `A look at entry ${n} of the keepers’ roll`,
        seal: 'A wrong seal',
        grover: (r, k) => `A run of Grover’s machine with ${r} register qubits and ${k.toLocaleString('en-GB')} turns`,
        hint: 'A hint'
      },
      left
    },
    chamber: {
      title: 'The hall of signs',
      intro: 'Beyond the doorway lies a hall of veined marble. Two walls are carved with signs that look like an ancient alphabet, yet spell nothing anyone aboard can read. Two plaster copies lie on a trestle, with a conservator’s notebook and a page torn from an engineering manual. The inner door beyond this hall is locked by a word carved in the same signs, and two of its signs, a torch and an eye, are on neither wall: they appear only on the plaster copies, whose words no one can read. The maker left a key, a record that sets the hall’s carved words beside their letters. It lies in the city archive, whose terminal still glows in the corner.',
      walls: [
        {title: 'Wall A, east terrace', verse: ['At dawn I lift the harbour out of darkness.', 'At noon the mast casts its shortest shadow beneath me.']},
        {title: 'Wall B, the cistern', verse: ['I fall from clouds and fill the jars below.', 'From the hills I find my way back to the sea.']},
        {title: 'Copy C, three signs'},
        {title: 'Copy D, four signs'}
      ],
      notebook: {
        title: 'From the conservator’s notebook',
        poem: [
          'Each sign stands for one letter, and no two signs share one.',
          'Where a sign comes back, its letter comes back.',
          'The third word ends as the second ends.',
          'Their words lie in the city archive, on a shelf nobody indexed.'
        ]
      },
      manual: {
        title: 'Page from a quantum engineering manual',
        poem: [
          'An archive with no index can still be asked all at once.',
          'Give the register one qubit for every doubling of its shelves,',
          'or part of the archive lies out of reach.',
          'A record out of reach is never marked: with no phase to amplify,',
          'the archive does not lean at all, however long you turn.',
          'Each turn marks the records you named and leans the archive towards them,',
          'always by the same small angle.',
          'At a quarter of a circle they stand upright.',
          'Turn on past upright and they lean away again.'
        ]
      },
      // The hall in 3D: each piece carries a square tab from the crew's field scanner, saying what it is and what is on
      // it, never what it means. Pick a piece or its tab to look closer; the full view is the panel further down.
      scan: {
        device: 'Field scanner',
        pieces: {
          wallA: {code: 'A', name: 'Wall A, east terrace', kind: 'Carved marble', read: [['Marks', '5 signs'], ['Text', '2 lines of verse']], say: 'Signs cut into the stone, with a verse carved beneath them.'},
          wallB: {code: 'B', name: 'Wall B, the cistern', kind: 'Carved marble', read: [['Marks', '4 signs'], ['Text', '2 lines of verse']], say: 'More signs cut into the stone, and another verse beneath them.'},
          copyC: {code: 'C', name: 'Copy C', kind: 'Plaster copy', read: [['Marks', '3 signs'], ['Size', '66 by 42 cm']], say: 'A plaster copy of three carved signs.'},
          copyD: {code: 'D', name: 'Copy D', kind: 'Plaster copy', read: [['Marks', '4 signs'], ['Size', '86 by 42 cm']], say: 'A plaster copy of four carved signs.'},
          notebook: {code: 'N', name: 'Conservator’s notebook', kind: 'Pencil on squared paper', read: [['Text', '4 handwritten lines'], ['Edge', 'torn from a spiral']], say: 'A page of the conservator’s notes on the signs and their words.'},
          manual: {code: 'M', name: 'Manual page', kind: 'Printed paper', read: [['Text', '9 lines'], ['Page', '214']], say: 'A page torn from a quantum engineering manual.'},
          // the terminal's tab follows the story: asleep until the walls' words wake it, then Grover's machine locked, then open
          terminal: {code: 'T', name: 'City archive terminal', kind: 'Search machine',
            read: [['Screen', 'asks for two words'], ['Archive', 'asleep']], readAwake: [['Archive', 'awake'], ['Grover', 'locked']], readOpen: [['Archive', 'awake'], ['Grover', 'unlocked']],
            say: 'The city archive’s terminal. Its screen asks for two words before it will open the archive; its controls are on the panel below.',
            sayAwake: 'The city archive’s search machine, awake. Grover’s machine is locked, and a page from the keeper’s notebook lies on the panel below.',
            sayOpen: 'The city archive’s search machine, with Grover’s machine unlocked. Its controls are on the panel below.'}
        },
        note: 'Pick a piece, or its tab, to look closer.',
        look: 'Look closer',
        full: 'Full view',
        back: 'Back to the hall',
        skip: 'Skip the way in',
        label: 'The hall of signs in 3D. Each piece has a tab; pick one to look closer.'
      },
      // The archive terminal tells one story in order. It sleeps until the crew keys in the two walls' words; then its
      // search machine wakes with Grover's machine locked, and a page from the keeper's notebook says how to open it.
      // Once his seal is broken, Grover's machine asks for two sample words, never named as the plaster copies.
      archive: {
        title: 'City archive terminal',
        asleep: 'The screen is lit, but the archive’s search machine sleeps. Wake it, and it can look for the maker’s record. One line waits above two empty boxes.',
        prompt: 'To open the archive, name what the two walls name.',
        help: 'Key in each wall’s word, one letter for each sign. Typing a LaTeX command such as \\name, then a space, enters that symbol.',
        walls: {a: 'Wall A reads', b: 'Wall B reads'},
        wake: 'Give the terminal both words',
        wakeNo: {empty: 'Key in a word for each wall first.', both: 'The screen stays dark: it knows neither word.', a: 'The screen stays dark: it knows the word for wall B, but not the one for wall A.', b: 'The screen stays dark: it knows the word for wall A, but not the one for wall B.'},
        woke: 'The terminal takes the walls’ words, and the city archive’s search machine wakes.',
        wordsIn: 'The walls’ words',
        shelves: {
          title: 'The city archive',
          note: 'Records past counting, shelved in no order since the index was lost. Searched record by record, the machine reads them one at a time, each checked and set aside, until it meets the maker’s record.',
          alt: 'A scroll of archive records unrolled from the terminal. A reading bar moves down it one record at a time, and every record it has read is marked as not fitting.',
          reading: 'Reading',
          notIt: 'Does not fit',
          read: n => `Records read so far: ${n}. None of them is the maker’s record.`,
          pause: 'Pause the scroll',
          play: 'Play the scroll'
        },
        awake: 'Its index, the catalogue that said which shelf holds each record, was lost when the city fell, and the records lie in no order, so the maker’s record cannot be looked up. The machine has two ways to find it: read the archive record by record, or ask every shelf at once with Grover’s machine.',
        screen: {asleep: 'Search machine asleep', awake: 'Search machine awake', locked: 'Locked', ready: 'Ready', size: 'Records on the shelves'},
        slot: (n, i) => `Sample word ${n}, sign ${i}`,
        pick: (n, i) => `Sample word ${n}, sign ${i}`,
        mirrored: 'mirrored', noSign: 'No sign', close: 'Close', clear: 'Clear',
        repeated: 'Good! A repeated letter. This makes the search size a bit smaller!',
        problem: {length: (w, n) => `Wall ${w} has ${n} signs: key in one letter for each.`, partial: (n, k) => `Sample word ${n} has ${k} signs: fill every place.`},
        pass: {name: 'Search record by record', note: 'Reads one record at a time.', run: 'Start a pass', title: 'Record by record', checking: n => `Records checked: ${n}`},
        forecast: ['Records on the shelves', 'Checked per second', 'Expected time to find the record', 'Mission time left', 'Chance of finding it before the window closes'],
        foundByPass: 'Against all odds, the pass reached the maker’s record.',
        size: n => `${n} records on the shelves, unindexed.`,
        grover: {name: 'Grover’s machine', note: 'Asks every shelf at once.', reg: 'Register qubits', turns: 'Turns', run: 'Run Grover’s machine', title: 'Grover’s machine',
          locked: 'Locked by the archive’s last keeper.',
          tryOpen: 'Try to open Grover’s machine',
          lockedOpen: 'Locked by the archive’s last keeper. Trying it opened his lock box below: his notebook page and the three steps to his seal are inside.',
          unlocked: 'Unlocked with the keeper’s seal.',
          open: 'Grover’s machine finds the one record whose words fit every condition you give it. The walls’ two words are in. To single out the maker’s record, give it two sample words more, of three signs and four, sign by sign: words that record must hold, the ones that carry the torch and the eye. Where you cannot read a sign, the machine reads its letter from the record it finds.',
          samples: {c: 'Sample word 1, three signs', d: 'Sample word 2, four signs'},
          samplesHelp: 'Tap a place to choose its sign from every sign in the hall. Letters your walls’ words give appear beneath.',
          needSamples: 'Fill every place of both sample words to complete the search.',
          unsized: 'Grover’s machine needs the archive’s size, which only a record-by-record pass reports.',
          badTurns: 'Type a whole number of turns.'},
        // The keeper's seal: his note, his seven words in the walls' signs, his square of letters, the roll of keepers
        // (a thousand names in the order of the Greek alphabet, with no index) and the seal that unlocks Grover's machine.
        seal: {
          title: 'The keeper’s lock box',
          kicker: 'Part of Grover’s machine',
          boxFor: 'This lock belongs to Grover’s machine, not to the search above. Find the keeper’s seal in three steps, and the machine opens.',
          steps: [
            {title: 'Find his name', sub: 'Cross his seven words out of his square of letters. The letters left over spell his name.', next: 'Take his name to the roll, step 2.'},
            {title: 'Find his name in the keepers’ roll', sub: 'His seal stands beside his name. Open the roll’s folders one at a time: click a folder in the drawer, or key in its number.', next: 'The four digits beside his name are his seal, for step 3.'},
            {title: 'Enter his seal', sub: 'Four digits open the lock.'}
          ],
          stepOf: (i, n) => `Step ${i} of ${n}`,
          drawer: 'Keepers’ roll, entries 1 to 1,000',
          drawerHelp: 'Scroll the drawer and click a closed folder to open it. A folder once opened stays open.',
          folder: (n, e) => e ? `Entry ${n}: ${e.name}, seal ${e.seal}` : `Entry ${n}, closed. Open it`,
          jump: 'Where you have looked. Click the bar to move the drawer there; moving costs nothing.',
          unlocking: 'The lock turns.',
          noteTitle: 'A page from the keeper’s notebook',
          note: [
            'I have locked Grover’s machine. If the Engineered ever reach this hall, they must not find in a minute what they have hunted for years.',
            'It opens only to my seal, a number of four digits.',
            'Every keeper of this archive is written in the keepers’ roll, a thousand names in the order of our alphabet, each beside his seal. The roll has no index.',
            'I have hidden my name in my square of letters, among seven words of mine, which I wrote in the signs carved on our walls. Turn them into letters and find each one in the square: it runs in a straight line, across, down or slantwise, forwards or backwards.',
            'Cross out every letter of my seven words; where two words cross, they share a letter. The letters that belong to no word are left over, and read row by row, as a page is read, they spell my name.',
            'Whoever can read our walls can read this.'
          ],
          words: 'His seven words, in the walls’ signs',
          board: 'His square of letters',
          boardHelp: 'Tap a letter to cross it out, and tap it again to bring it back. Where two of his words cross, cross the shared letter out once.',
          left: 'Letters left over, read row by row',
          leftCount: (k, all) => k < 8 ? `Only ${k} of ${all} letters are left. His name has eight, so a letter is crossed out that belongs to none of his words.` : `${k} of ${all} letters are not crossed out. When all seven of his words are crossed out, eight letters are left over, and they spell his name.`,
          tile: (r, c, l, x) => `${l}, row ${r}, place ${c}${x ? ', crossed out' : ''}`,
          roll: 'The keepers’ roll',
          rollNote: 'A thousand keepers of the archive in the order of the alphabet, each beside his seal. Open one entry at a time by its number.',
          order: 'The order of the alphabet',
          entry: 'Entry number',
          open: 'Open the entry',
          bad: 'Type an entry number from 1 to 1,000.',
          opened: 'Opened so far, in the roll’s order',
          none: 'No entries opened yet.',
          row: (n, name, seal) => `Entry ${n}: ${name}, seal ${seal}`,
          sealLabel: 'The keeper’s seal',
          breakIt: 'Unlock Grover’s machine',
          wrongCost: s => `A wrong seal adds ${span(s)} to the mission clock.`,
          wrong: 'Wrong seal. Grover’s machine stays locked.',
          broken: 'The seal gives way, and Grover’s machine wakes.'
        },
        record: {
          found: 'The maker’s record: a bilingual inscription in his hand, with his mark. It sets the hall’s four carved words beside their letters, the torch and the eye among them. With it, the word on the inner door can be read.',
          decoy: 'A bilingual inscription that fits every condition you gave, but it is a later copy without the maker’s mark.',
          miss: title => `${title}. Its words do not fit your conditions.`,
          address: 'Shelf address',
          toDoor: 'Take the record to the inner door',
          titles: ['Harbour tax roll, 2031', 'Tide table for the eastern quay', 'Seed ledger, rooftop farms', 'Ferry timetable, winter', 'Letters of a lamp keeper', 'Survey of the north cistern', 'Minutes of the barrier committee', 'Recipe book, cistern district', 'Inventory of the lighthouse stores', 'School register, harbour ward']
        }
      }
    },
    door: {
      title: 'The inner door',
      intro: 'Five signs are cut into the lintel above the door, the torch and the eye among them. Beside it hangs a bronze panel with twelve keys. Give every sign the letter the walls and the maker’s record taught you, and the lintel will show the word that opens the door.',
      alphabet: 'Your alphabet',
      alphabetHelp: 'Tap a sign to give it a letter.',
      clash: 'Two signs share a letter.',
      lintel: 'The lintel',
      lit: 'The lintel glows.',
      plaque: 'Speak the word above the door, one press for each letter.',
      restore: 'Open the door',
      dead: 'The panel stays dead until the lintel glows.',
      inspectLive: 'Live here for inspection. In the player build this panel stays dead until the lintel glows.',
      wrong: 'The bolts shudder and hold.'
    },
    dawn: {
      title: 'The maker’s message',
      body: 'The door opens on a round chamber. From the pillar at its centre rises a capsule of liquid metal, and beside it a hologram flickers into the shape of a man in a laboratory coat, recorded in 2077.',
      recorded: 'Recorded 2077',
      credits: 'The hologram is adapted from “Infinite, 3D Head Scan” by Lee Perry-Smith (CC BY 3.0), based on a work at triplegangers.com. The Earth and Moon imagery is from Solar System Scope (CC BY 4.0), after NASA. The 3D scenes are drawn with three.js (MIT licence). The handwriting is set in Caveat and the warnings in GFS Neohellenic, both under the SIL Open Font Licence.',
      // The final report: overtime, and every run or hint that carried the clock past zero.
      report: {
        over: 'Past the landing window',
        overNote: t => `The crew opened the door ${t} after the landing window closed.`,
        runs: 'What ran past zero',
        entry: (what, s, l) => `${what}, ${span(s)}, ${l >= 0 ? `begun with ${mmss(l)} left` : `begun ${mmss(-l)} into overtime`}`
      },
      speech: [
        'If you are hearing this, my signal found you. I am the scientist who made them: minds grown from living cells and trained on everything we knew.',
        'This capsule holds the part I never gave them, the part that makes a mind kind. Give it to them and they will have something like a soul, and no war like the one I fear will ever need to be fought.',
        'We raced each other to sell them, and in that race for profit they slipped out of our hands. I know they will turn on us. I also know how they learn: from our machines and our records, never from our past. Anything ancient they pass over as noise.',
        'So I could not leave the codes anywhere they might read them. I hid the first inside four molecules, where it appears only to someone who measures them with care, and I wrote the second in ancient Greek, in signs of my own. The word above the door was aspis, the shield. That is what this is: a shield for them as much as for us.'
      ],
      cards: [
        {title: 'A message in the decimals', body: 'Each molecule was built a hair away from its catalogue design. Its energy matched the approved value to four or five decimal places, then drifted by a few millionths of a GU, and that drift was the code. Single optimiser answers moved by tenths of a GU, far too coarse to show it, but their average gave the estimator an energy to build its start state around. Real phase estimation starts the same way: a classical method supplies a state close to the one you want. Each extra phase qubit then halved the gap between readings, and the drift appeared once the gap fell below it: 25 qubits for A, 26 for C, 28 for D and 29 for B. The mission costs are stylised, and this simple model could also be solved exactly on an ordinary computer.'},
        {title: 'A search with no shortcut', body: 'Checking 1.1 trillion records one at a time, at ten million a second, takes about fifteen hours on average. Grover’s machine, running Grover’s search, leans the whole register towards the records that fit by the same small angle each turn, so about 823,549 turns reach a quarter of a circle, and turning further lowers the chance again. That count is close to the square root of the number of records: a quadratic saving in checks. The keepers’ roll needed at most ten looks to find one name in a thousand, because its order let each look rule out half of what was left; the archive had no order to use, which is the case Grover’s search is for. The keeper’s seal only kept the machine from strangers; finding it was an ordinary, ordered search. The game assumed that the archive could be searched in superposition and gave each turn a fictional time. Building that kind of memory and oracle is a hard open problem, so real quantum search pays off only for very large problems on fast, error-corrected machines.'},
        {title: 'Why build quantum computers at all', body: 'The model in these capsules treats each electron on its own, so a laptop solves it exactly. In real materials the electrons interact. Writing down their exact state on a classical computer takes a list of numbers that doubles with every orbital you add, while a quantum computer holds it with one qubit per orbital. This is the main reason quantum simulation is expected to matter. Preparing good states and correcting errors are still open problems.'}
      ],
      again: 'Start a new mission'
    },
    // The Hint button follows the crew's progress: it always speaks about the step the crew is on now, never one it has
    // finished. Each step has up to three hints, from a change of mindset to a story or a verse that carries the idea,
    // and none of them gives an answer. When an entry the crew has made is wrong, the hint says so first, in red, with a
    // clue for that entry; the first wrong entry in the order of play comes first. An entry left empty is never wrong.
    // A verse hint is a list of lines. In the hall, hints may name Greek; at the door, nothing names the lintel's
    // language or its meaning, and the keypad has no hints at all.
    hints: {
      ui: {
        title: 'Crew hint',
        step: 'Your current step',
        intro: 'Each hint is about the step you are on now. If something you have already entered is wrong, the hint says so first and gives a clue for it.',
        take: 'Take a hint', another: 'Take another hint', check: 'Check our entries', back: 'Back to the mission',
        spent: 'You have read every hint for this step. A further hint checks what you have entered so far.',
        spentProgress: 'You have read every hint for this step. A further hint checks what you have entered and says where you stand in it, as often as you need.',
        progressHead: 'Where you stand',
        whereNow: 'Where do we stand?',
        clear: 'Nothing you have entered so far is wrong, and there are no more hints for this step.',
        none: 'There are no hints for this step.',
        over: 'The mission is complete.',
        when: l => (l >= 0 ? `Checked with ${mmss(l)} left.` : `Checked ${mmss(-l)} into overtime.`)
      },
      steps: {
        scan: {name: id => `Reading survey ${id}`, tiers: [
          id => `Survey ${id} records what was built, and the catalogue records what was approved. Read the two side by side: first the frame they share, then the six numbered places where the scan has changed.`,
          ['Count the sites before you name the frame:', 'no frame of another size will fit.', 'A line drawn whole still bears its load;', 'a line drawn broken has let it slip.'],
          id => `The heading of survey ${id} gives its number of carbon sites, and only one framework in the catalogue has the same number. Then follow each numbered line from its number into the drawing and ask whether it is drawn whole or in pieces.`
        ]},
        gate: {name: 'The six lamps', tiers: [
          'The plate beside the lamps says that the surveys speak in four voices. A verse torn into four parts makes sense only when the parts are read together, in the order of the trays.',
          'In 1701 the missionary Joachim Bouvet sent Gottfried Leibniz a chart from Beijing: the sixty-four figures of the Book of Changes, each a stack of six lines, whole or broken. Both men saw that the chart was counting. Read a whole line as one and a broken line as nothing, and the figures run in order from 0 to 63.',
          'Adding in twos works like adding in tens, with smaller columns. Two lit lamps in one column leave that column dark and carry one lamp to the column on their left, and six lamps cannot hold everything that four rows add up to.'
        ]},
        prep: {name: id => `A start state for sample ${id}`, tiers: [
          'The estimator builds its start state around the energy you give it, and it accepts only an energy it can trust. Look at what the laboratory’s last crew did between Thursday and Friday.',
          'At a cattle show in Plymouth in 1906, Francis Galton gathered 787 guesses at the weight of an ox once it was dressed. The guesses were scattered over hundreds of pounds, yet the middle guess was only nine pounds too heavy. Together the rough answers found what none of them found alone.',
          'The optimiser lands somewhere new on every run, but its landings gather around one place. The preparation wants that place to within a few tenths of a GU, and three runs are too few to find it.'
        ]},
        cert: {name: id => `A certificate for sample ${id}`, tiers: [
          'The night log shows what a dial is made from: the gap between an approved energy and a measured one. A certificate is worth filing only if it can show that gap.',
          'Kepler fitted circle after circle to Tycho Brahe’s records of Mars, and his best orbit still missed by eight minutes of arc, about a quarter of the Moon’s width. Tycho had measured more finely than that, so Kepler would not ignore the gap, and it led him to the ellipse.',
          'Whatever you measure with, ask whether the digit your dial needs would change if you looked more finely. A reading that is still moving cannot hold a dial.'
        ]},
        dials: {name: 'The four dials', tiers: [
          'The lock asks how far each sample strayed from its approved design, one digit for each sample, in the order of the trays.',
          ['Two energies keep step from place to place,', 'then part where one small digit disagrees.', 'The lock forgets the road they walked together', 'and keeps how far apart they stand, in one figure.'],
          'Work the night log’s three locks yourself before you trust your method. Check Tuesday most carefully: the first digit where its two energies part is not quite the digit the lock took.'
        ]},
        walls: {name: 'The words on the walls', tiers: [
          'Each verse is a riddle with a one-word answer, and each wall spells its word with one sign for each letter. If your answer has the wrong number of letters for its wall, keep its meaning and try it in another language.',
          'Visitors to Apollo’s temple at Delphi passed sayings cut into its stone in ancient Greek, among them <span class="greek">ΓΝΩΘΙ ΣΕΑΥΤΟΝ</span>, know yourself, and <span class="greek">ΜΗΔΕΝ ΑΓΑΝ</span>, nothing in excess. In later stories Apollo drove the sun across the sky. The terminal knows every letter of that alphabet by its LaTeX name, such as \\Omega.',
          'Answer each riddle in one word, then write it in the alphabet of Delphi with one letter under each sign. If the word will not fit its wall, the riddle has another word for the same thing.'
        ]},
        lock: {name: 'The locked machine', tiers: [
          'Two ways to search stand on the screen, and one of them is locked. A lock is worth trying: it may tell you more than the panel does.',
          'In the tale of Ali Baba and the forty thieves, the cave’s door would not move for any force, but it opened to whoever stood before it and spoke its word. Ali Baba learnt the word by watching others try the door.',
          'Press Try to open Grover’s machine. The keeper’s lock box opens below it, with his notebook page and the three steps to his seal.'
        ]},
        tiles: {name: 'The keeper’s square of letters', tiers: [
          'Each of the keeper’s seven words is written in the walls’ signs, and the walls’ words have given you a letter for every one of those signs. Spell each word in letters before you look for it in the square.',
          'Early Greek inscriptions were often carved boustrophedon, “as the ox turns” when ploughing: one line left to right, the next right to left. The great law code at Gortyn on Crete reads this way. The keeper’s words run whichever way they please.',
          'Cross out each of his words, in whatever direction it runs. The letters left over, read as you read a page, spell his name, and the roll gives the seal beside it.'
        ],
        progressAbout: 'Counts his words crossed out in full and in part, names by their signs the words still to find, and points to any letter crossed out that belongs to none of them.',
        progress: P => {
          const list = ks => ks.map(k => P.words[k]).join('; '), n = P.done.length, out = [], say = k => ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'all seven'][k];
          if (!P.todo.length && !P.part.length && !P.stray.length) return 'All seven of his words are crossed out. The letters left over, read row by row, are his name: take it to the roll in step 2.';
          out.push(`Of his seven words, ${say(n)} ${n === 1 ? 'is' : 'are'} crossed out in full${P.part.length ? `, and ${say(P.part.length)} only in part: ${list(P.part)}` : ''}.`);
          if (P.todo.length) out.push(`Not yet touched: ${list(P.todo)}. Spell each in letters with the walls’ words, then look for it along every row, column and slant, both ways.`);
          if (P.stray.length) out.push(`${P.stray.length === 1 ? 'One letter you crossed out belongs' : `${say(P.stray.length).replace(/^./, c => c.toUpperCase())} letters you crossed out belong`} to none of his words: ${P.stray.map(x => `row ${x.r}, place ${x.c}`).join('; ')}.`);
          return out.join(' ');
        }},
        roll: {name: 'The keepers’ roll', tiers: [
          'A thousand names at five seconds a look is more time than you have. The roll cannot search for you, but it keeps its names in order, and order lets you set aside names you never read.',
          'At Fred’s Christmas party in <i>A Christmas Carol</i>, the guests play Yes and No: one thinks of something, and the rest may ask only questions answered yes or no. Fred was thinking of his uncle Scrooge. A good question halves what is left, and twenty of them tell apart about a million things.',
          'Open the entry halfway between the lowest and highest places the name could still hold. Whatever it shows, half of what was left is gone.'
        ],
        progressAbout: 'From the entries opened so far, says which two his name lies between and how many entries are still in play, and counts the looks that taught nothing new.',
        progress: P => {
          if (P.found) return 'You have already opened the keeper’s own entry. His seal is the four digits beside his name; key it into step 3.';
          const at = (e, first) => (e ? `entry ${e.n.toLocaleString('en-GB')}, ${e.name},` : first ? 'the first entry' : 'the last entry');
          const out = [`You have opened ${P.looks} ${P.looks === 1 ? 'entry' : 'entries'}. By the roll’s order, his name comes after ${at(P.lo, true)} and before ${at(P.hi, false).replace(/,$/, '')}, so ${P.remain.toLocaleString('en-GB')} of the ${P.total.toLocaleString('en-GB')} entries are still in play.`];
          if (P.wasted) out.push(`${P.wasted === 1 ? 'One look' : `${P.wasted} of your looks`} fell outside that part of the roll and taught you nothing new.`);
          const per = (P.total - P.remain) / Math.max(1, P.looks);
          if (P.looks >= 3 && per < P.total / 8) out.push(`So far each look has set aside only about ${Math.round(per) <= 1 ? 'one entry' : `${Math.round(per)} entries`}. A look at the middle of what is left sets aside half of it.`);
          return out.join(' ');
        }},
        copies: {name: 'The sample words', tiers: [
          'Grover’s machine wants two words written in the hall’s signs, one of three signs and one of four. Look around the hall for words of those lengths that you have not used yet.',
          'Leonardo da Vinci filled his notebooks in a hand that ran from right to left, with every letter reversed. A reader who holds a page up to a mirror finds plain writing, in the right order and facing the right way.',
          'The plaster copies on the trestle hold a word of three signs and a word of four. One of them came off its stone reversed: compare each sign with its twin on the walls, and ask what else a mirror turns round besides the signs.'
        ]},
        pass: {name: 'The size of the archive', tiers: [
          'Grover’s machine cannot be set up until the archive’s size is known, and only a record-by-record pass reports it. A pass costs half a minute; read all that it reports before you decide how to spend the rest of the window.',
          'In Alexandria the poet Callimachus spent years compiling the Pinakes, a catalogue of the great library in a hundred and twenty books, so that a reader could find a scroll without unrolling the rest. An archive nobody indexed offers no such help, and the first thing to learn is how many shelves it has.',
          'Press Start a pass under Search record by record. Its forecast gives the number of records on the shelves, which the manual page needs to size the register and count the turns, and Grover’s machine waits for it.'
        ]},
        search: {name: 'Grover’s machine', tiers: [
          'The page torn from the manual was written for this machine: its first half sizes the register, and its second half counts the turns. Read it line by line beside the size the pass reported.',
          'An old story tells of a king who offered the inventor of chess any reward. The inventor asked for one grain of rice on the first square, two on the second and four on the third, doubling on every square, and long before the last square the rice outweighed the kingdom. Count how many doublings take one shelf to the whole archive.',
          'Think of a heavy door that each push opens by the same small angle. It stands fully open at a quarter of a circle, and every push after that starts to close it again. A short, cheap run shows how far each push moves it.'
        ]},
        alphabet: {name: 'The lintel', tiers: [
          'The record you carried from the archive is a key. Each of its words belongs to one rubbing, and every sign a word covers gains a letter.',
          'In 1822 Jean-François Champollion began to read Egyptian hieroglyphs by setting them beside a second text on the same stone from Rosetta, one he could already read. Royal names written in both gave him the sounds of the first signs.',
          'Only four different signs stand on the lintel, and each of them appears somewhere in the rubbings. The record says which of its words reads from the right.'
        ],
        progressAbout: 'Counts the lintel’s different signs that carry a letter, and names each sign still without one with the rubbings where it stands.',
        progress: P => {
          if (!P.missing.length) return `All ${P.total} of the lintel’s different signs carry a letter. If the lintel is still dark, one of them carries the wrong one.`;
          const where = m => `the ${m.name}, in rubbing${m.rows.length > 1 ? 's' : ''} ${m.rows.join(' and ')}${m.back ? ', whose word in the record reads from the right' : ''}`;
          return `${P.set} of the lintel’s ${P.total} different signs carry a letter. Still without one: ${P.missing.map(where).join('; ')}. Lay the record’s word for that rubbing under its signs, one letter to each sign.`;
        }},
        // The last step is the crew's own: no hint names the lintel's language or its meaning.
        keypad: {name: 'The word above the door', tiers: []}
      },
      // The red warnings, one for each kind of wrong entry, and the clue that comes with each.
      warn: {
        fw: id => `The bench has sample ${id} on a framework it was not built from.`,
        fwClue: id => `Compare the number of carbon sites in the heading of survey ${id} with the numbers in the catalogue.`,
        cpl: id => `Sample ${id}’s couplings do not match its survey.`,
        cplClue: 'Trace each numbered line again, from its number into the drawing. A line drawn in pieces has weakened.',
        lamps: 'These lamps will not open the estimator.',
        lampsClue: {
          reverse: 'Read the second verse line again: at which end does the first lamp sit?',
          invert: 'Read the first verse line again: which bonds light a lamp, those that hold or those that yield?',
          carry: 'Read the third verse line again: when two lamps meet in a column, one of them is carried.',
          front: 'Read the last verse line again: the door counts its six lamps from the right.',
          other: 'Work the four verse lines through on paper, one at a time, before you touch the lamps again.'
        },
        trial: id => `The trial energy typed for sample ${id} is too far from where the runs settle.`,
        trialClue: n => (n < 4 ? `You have ${n === 0 ? 'no runs' : n === 1 ? 'one run' : `${n} runs`} on this sample. Run it a few more times and let every run count.` : 'Take the average of every run on this sample, the earliest included.'),
        cert: id => `The certificate filed for sample ${id} cannot prove its dial.`,
        certClue: {
          coarse: 'A ruler marked in tenths cannot measure a hair. This certificate stops at the first decimal place.',
          moving: 'Its readings were still moving. Look more finely and see whether the digit the dial needs changes.',
          setup: id => `It was measured on a molecule set up differently from survey ${id}.`,
          rare: 'It holds a reading that few of the thousand agreed on.'
        },
        dial: id => `Dial ${id} does not match what its certificate can prove.`,
        dialClue: {
          cut: 'Round the gap to one figure, as Tuesday’s lock did, instead of cutting it short.',
          other: 'Take the gap between the approved energy and the certificate, whichever way it points, and keep one figure.'
        },
        wallLength: (w, n, m) => `Wall ${w} has ${n} signs, and the word keyed in for it has ${m} ${m === 1 ? 'letter' : 'letters'}.`,
        wallLengthClue: 'Each sign carries one letter. If the answer will not fit, keep its meaning and try it in another language.',
        wallLatin: w => `Wall ${w}’s word uses letters its carvers never cut.`,
        wallLatinClue: 'The sayings at Apollo’s temple in Delphi were cut in ancient Greek, and the terminal knows every Greek letter by its LaTeX name.',
        wallWord: w => `Wall ${w} does not read as the word keyed in for it.`,
        wallWordClue: {
          a: 'Read the verse again: what lifts the harbour out of darkness and stands overhead at noon?',
          b: 'Read the verse again: what falls from the clouds and runs from the hills back to the sea?'
        },
        copyPartial: (c, n, m) => `Sample word ${SAMPLE[c]} has ${n} signs, and ${m} of its places ${m === 1 ? 'is' : 'are'} filled.`,
        copyPartialClue: 'Fill every place: Grover’s machine needs both sample words whole.',
        copyShown: c => `Sample word ${SAMPLE[c]} is keyed in just as the plaster shows it.`,
        copyShownClue: 'Compare its signs with the walls, stroke by stroke. A plaster copy can come away from the stone reversed.',
        copyOrder: c => `Sample word ${SAMPLE[c]}’s signs face the right way, but they stand in the plaster’s order.`,
        copyOrderClue: 'A mirror turns the order round as well as each sign.',
        copyFlip: c => `Sample word ${SAMPLE[c]} runs in the right order, but some of its signs still face the wrong way.`,
        copyFlipClue: 'Turn each sign back until it matches its twin on the walls.',
        copyOther: c => `Sample word ${SAMPLE[c]} does not match any word in this hall.`,
        copyOtherClue: 'Find a word of the same length in the hall and match each sign, stroke by stroke. Where a sign comes back, choose the same sign again.',
        stray: (r, c) => `In the keeper’s square, the letter in row ${r}, place ${c} is crossed out, but it belongs to none of his seven words.`,
        strayClue: 'Tap it to bring it back. Cross out only letters that spell one of his words in a straight line, every letter of it.',
        seal: 'The seal keyed in is not the keeper’s.',
        sealClue: 'His seal stands beside his name in the roll, and his name is what his square of letters leaves over once his seven words are crossed out.',
        reg: r => `A register of ${r} ${r === 1 ? 'qubit' : 'qubits'} cannot reach every shelf.`,
        regClue: 'The manual asks for one qubit for every doubling of the shelves. Count the doublings in the size the pass reported.',
        few: k => `After ${k.toLocaleString('en-GB')} turns the archive has not leaned far enough.`,
        fewClue: 'See how far a short run leans it, then scale the turns up to a quarter of a circle.',
        many: k => `After ${k.toLocaleString('en-GB')} turns the archive has leaned past upright.`,
        manyClue: 'Turning on past a quarter of a circle leans the archive away again.',
        sign: n => `The ${n} on the lintel carries the wrong letter.`,
        signClue: (n, rows, back) => `Find the ${n} in ${rows} and read the letter the record gives it.${back ? ' That word in the record reads from the right.' : ''}`
      }
    }
  };
})();
if (typeof module !== 'undefined') module.exports = CONTENT;
