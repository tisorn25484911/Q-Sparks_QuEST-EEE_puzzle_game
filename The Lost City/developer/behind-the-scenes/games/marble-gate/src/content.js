// Player-facing copy for The Marble Gate, edition 3.1.
// House style: British English, sentence case, no middle dots, no en or em dashes. Short plain sentences that sound like a
// person telling a story. A sentence that wants a semicolon or a colon is usually two sentences.
'use strict';
const CONTENT = (() => {
  const mmss = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const span = s => { const t = Math.round(s); return t < 120 ? `${t} ${t === 1 ? 'second' : 'seconds'}` : t % 60 ? `${Math.floor(t / 60)} min ${String(t % 60).padStart(2, '0')} s` : `${t / 60} minutes`; };
  const num = n => n.toLocaleString('en-GB'), samples = n => `${num(n)} ${n === 1 ? 'sample' : 'samples'}`;
  // Time that may have run past zero: 'm:ss left' before the window closes, 'm:ss into overtime' after.
  const left = s => (s >= 0 ? `${mmss(s)} left` : `${mmss(-s)} into overtime`);
  // 'a', 'a and b', 'a, b and c'; and a small number without an exponent, with two figures that count
  const listed = xs => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : String(xs[0]));
  const small = x => (x >= 1 ? String(x) : x.toFixed(Math.min(12, 1 - Math.floor(Math.log10(x)))));
  const tail = (s, l) => (l - s >= 0 ? ` and leaves ${mmss(l - s)} on the clock` : '');
  return {
    title: 'The Marble Gate',
    subtitle: 'A signal from Earth, 2102',
    build: 'Edition 3.1 with live 3D art, build of 23 December 2026',
    span, mmss,
    dispatch: {
      from: 'Fleet command to the scout crew of the Wayfarer',
      time: 'Earth orbit, 2102',
      body: [
        'The war with the Engineered began in 2078 on a colony world far from the Sun, and it has not stopped.',
        'Two years ago our listening posts picked up a coded signal repeating from Earth, which no one has called home for a generation. We sent you back in the hope that it leads to the key that ends the war.',
        'The city below is in ruins. The signal comes from a sealed laboratory beneath it. Four capsules stand there, each holding one molecule, beside machines built in 2055, the year quantum technology came of age. Whoever sent the signal hid a code inside those molecules. Find it, and find out why you were called home. Your landing window closes in sixty minutes.'
      ],
      crew: 'Six to ten players, one shared screen, pencils and the printed props.',
      start: 'Start the mission'
    },
    lab: {
      title: 'The laboratory',
      intro: 'The laboratory is half buried, but its power still runs. Four capsules wait in their trays. Each holds a molecule built a hair away from its catalogue design, and the surveys show where. Somewhere in these molecules a code is hidden. At the back stands a marble doorway, far older in style than anything around it, with four dials in its frame.',
      tip: 'Drag a capsule to turn its molecule. Click the selected capsule to look closer.',
      trays: ['Harbour filters', 'Grid reserve', 'Rooftop farms', 'Barrier ring'],
      surveys: [
        'Taken from the harbour’s water filters before the city fell. The capsule is still cold to the touch.',
        'Taken from the grid’s storage ribbon. This molecule is far longer than the other three.',
        'Taken from the catalyst of the rooftop farms. It carries a dense mesh of couplings.',
        'Taken from the rim of the old harbour barrier. The open centre is part of the approved design.'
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
      sampling: n => `Sampling, ${num(n)} of 1,000`,
      readingsDone: s => `1,000 readings, ${s} GU apart. Select one to file it.`,
      results: id => `Results so far on sample ${id}`,
      earlier: vals => `The grey lines are earlier runs on this sample, which ended at ${vals.length > 1 ? vals.slice(0, -1).join(', ') + ' and ' + vals[vals.length - 1] : vals[0]} GU.`,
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
        plate: 'Four dials stand in the order of the trays, one for each sample. A dial holds only what the shelf can prove.',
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
      over: (s, l) => `${l > 0 ? `Only ${mmss(l)} is left, so this uses up the landing window and carries the clock ${mmss(s - l)} into overtime.` : `The landing window has closed, so this adds ${span(s)} of overtime.`} The final report will note it.`,
      confirmTitle: 'A long run', worthTitle: 'Is it worth the time?', againTitle: 'Run it again?',
      much: {half: 'That is at least half of what you have left.', all: 'That is all the time you have left.'},
      confirm: (what, s, l) => `${what} uses ${span(s)} of mission time${tail(s, l)}.`,
      what: {
        optimiser: id => `An optimiser run on sample ${id}`,
        estimator: (id, t) => `An estimator run on sample ${id} with ${t} phase qubits`,
        pass: 'A classical pass',
        look: n => `A look at entry ${n} of the keepers’ roll`,
        seal: 'A wrong seal',
        estimate: 'A probability estimate',
        machine: n => `A run of Grover’s machine with ${samples(n)}`,
        more: 'Taking four more samples',
        refused: 'A reconstruction the machine turned down',
        hint: 'A hint'
      },
      left
    },
    chamber: {
      title: 'The hall of signs',
      intro: 'Beyond the doorway lies a hall of veined marble. Two of its walls are carved with signs that nobody aboard can read. Two plaster copies and a notebook lie on the trestle, and a terminal still glows in the corner. Click anything in the room to look at it closely.',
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
      // The manual page belongs to Grover's machine. The crew finds it there, once the machine has all four inscriptions.
      manual: {
        title: 'Page from a quantum engineering manual',
        folio: 214,
        poem: [
          'An archive with no index can still be asked all at once.',
          'The register needs a place for every shelf. A shelf without a place can never answer.',
          'Each turn moves the needle through the same small angle. At a quarter of a circle the record stands upright. Turn further and it begins to lean away.',
          'When you stop, the machine names one shelf. That is one sample. Every sample repeats the turns.'
        ],
        // written in the margin by one of the crew of 2097, who used the machine before its last keeper locked it
        note: ['We returned to the same aisle three times yesterday.', 'Three different shelves.', 'Sol told me to write down the shelf numbers next time.']
      },
      // The hall in 3D: each piece carries a square tab from the crew's field scanner, saying what it is and what is on
      // it, never what it means. Pick a piece or its tab to look closer. The inner door joins them once the crew has seen it.
      scan: {
        device: 'Field scanner',
        pieces: {
          wallA: {code: 'A', name: 'Wall A, east terrace', kind: 'Carved marble', read: [['Marks', '5 signs'], ['Text', '2 lines of verse']], say: 'Signs cut into the stone, with a verse carved beneath them.'},
          wallB: {code: 'B', name: 'Wall B, the cistern', kind: 'Carved marble', read: [['Marks', '4 signs'], ['Text', '2 lines of verse']], say: 'More signs cut into the stone, and another verse beneath them.'},
          copyC: {code: 'C', name: 'Copy C', kind: 'Plaster copy', read: [['Marks', '3 signs'], ['Size', '66 by 42 cm']], say: 'A plaster copy of three carved signs. The stone it was cast from is not in the hall.'},
          copyD: {code: 'D', name: 'Copy D', kind: 'Plaster copy', read: [['Marks', '4 signs'], ['Size', '86 by 42 cm']], say: 'A plaster copy of four carved signs. The stone it was cast from is not in the hall.'},
          notebook: {code: 'N', name: 'Conservator’s notebook', kind: 'Pencil on squared paper', read: [['Text', '4 handwritten lines'], ['Edge', 'torn from a spiral']], say: 'A page of the conservator’s notes on the signs and their words.'},
          // the terminal's tab follows the story: asleep until the walls' words wake it, then Grover's machine locked, then open
          terminal: {code: 'T', name: 'City archive terminal', kind: 'Search machine',
            read: [['Screen', 'asks for two words'], ['Archive', 'asleep']], readAwake: [['Archive', 'awake'], ['Grover', 'locked']], readOpen: [['Archive', 'awake'], ['Grover', 'unlocked']],
            say: 'The city archive’s terminal. Its screen asks for two words before it will open the archive.',
            sayAwake: 'The city archive’s search machine is awake. The maker’s record is somewhere on its shelves.',
            sayOpen: 'Grover’s machine is unlocked, and it has woken the recordings behind the trestle.'},
          door: {code: 'E', name: 'The inner door', kind: 'Marble, shut', read: [['Marks', '5 signs'], ['Signal', 'strongest here']],
            say: 'What you came for lies behind this door, and the word above it will open it. You have met three of its five signs on the walls. The eye and the torch are on neither.',
            goal: 'The maker once wrote a page that sets every sign beside its letter. If it still exists, the city archive has it.'}
        },
        note: 'Click a piece to look closer.',
        look: 'Look closer',
        use: 'Use the terminal',
        toArchive: 'Search the archive for it',
        back: 'Back to the hall',
        skip: 'Skip the way in',
        signs: list => `Its signs, from left to right, are ${list}.`,
        label: 'The hall of signs in 3D. Each piece has a tab. Pick one to look closer.'
      },
      // The archive terminal tells one story in order. It sleeps until the crew keys in the two walls' words. Then its
      // search machine wakes with Grover's machine locked, and a page from the keeper's notebook says how to open it.
      // Once his seal is broken, the last shift begins (C.shift).
      archive: {
        title: 'City archive terminal',
        asleep: 'The screen glows, but the machine behind it is asleep. Two empty boxes wait for two words.',
        prompt: 'To open the archive, name what the two walls name.',
        help: 'Key in each wall’s word with one letter for each sign. To type a symbol, write its LaTeX command, such as \\name, and then a space.',
        walls: {a: 'Wall A reads', b: 'Wall B reads'},
        wake: 'Give the terminal both words',
        wakeNo: {empty: 'Key in a word for each wall first.', both: 'The screen stays dark. It knows neither word.', a: 'The screen stays dark. It knows the word for wall B but not the one for wall A.', b: 'The screen stays dark. It knows the word for wall A but not the one for wall B.'},
        woke: 'The terminal knows both words, and the city archive’s search machine wakes.',
        wordsIn: 'The walls’ words',
        shelves: {
          title: 'The city archive',
          note: 'To search it record by record, the machine reads one, sets it aside and goes on to the next.',
          alt: 'A scroll of archive records unrolled from the terminal. A reading bar moves down it one record at a time, and every record it has read is marked as not fitting.',
          reading: 'Reading',
          notIt: 'Does not fit',
          read: n => `${n} records read so far, and none of them is the maker’s.`,
          pause: 'Pause the scroll',
          play: 'Play the scroll'
        },
        awake: 'Somewhere on these shelves is the maker’s record, the page that sets every sign beside its letter. The archive lost its index when the city fell, and its records lie in no order. The machine knows two ways to look for one.',
        screen: {asleep: 'Search machine asleep', awake: 'Search machine awake', locked: 'Locked', ready: 'Ready', unlocked: 'Unlocked', needs: 'It needs four inscriptions', held: 'Accepted', missing: 'Missing'},
        problem: {length: (w, n) => `Wall ${w} has ${n} signs. Key in one letter for each.`},
        pass: {name: 'Search record by record', note: 'Reads one record at a time.', run: 'Start a pass', title: 'Record by record', checking: n => `${n} records checked`},
        forecast: ['Records on the shelves', 'Checked per second', 'Expected time to find the record', 'Mission time left', 'Chance of finding it before the window closes'],
        foundByPass: 'Against all odds, the pass reached the maker’s record.',
        size: n => `${n} records on the shelves, with no index.`,
        grover: {name: 'Grover’s machine', note: 'Asks every shelf at once.',
          locked: 'The archive’s last keeper locked it.',
          tryOpen: 'Try to open Grover’s machine',
          lockedOpen: 'The archive’s last keeper locked it. His lock box has opened below, with a page from his notebook inside.',
          open: 'Grover’s machine is awake. Its power has woken the recordings of three people who scanned the last two stones. They are standing behind the trestle.',
          toShift: 'Go to the recordings'
        },
        // The keeper's seal: his note, his seven words in the walls' signs, his square of letters, the roll of keepers
        // (a thousand names in the order of the Greek alphabet, with no index) and the seal that unlocks Grover's machine.
        seal: {
          title: 'The keeper’s lock box',
          kicker: 'Part of Grover’s machine',
          boxFor: 'Find the keeper’s seal in three steps, and Grover’s machine opens.',
          steps: [
            {title: 'Find his name', sub: 'Cross his seven words out of his square of letters. The letters left over spell his name.', next: 'Take his name to the roll in step 2.'},
            {title: 'Find his name in the keepers’ roll', sub: 'His seal stands beside his name. Open one folder at a time. Click it in the drawer or key in its number.', next: 'The four digits beside his name are his seal. Take them to step 3.'},
            {title: 'Enter his seal', sub: 'Four digits open the lock.'}
          ],
          stepOf: (i, n) => `Step ${i} of ${n}`,
          drawer: 'Keepers’ roll, entries 1 to 1,000',
          drawerHelp: 'Scroll the drawer and click a closed folder to open it. A folder once opened stays open.',
          folder: (n, e) => e ? `Entry ${n}, ${e.name}, seal ${e.seal}` : `Entry ${n}, closed. Open it`,
          jump: 'The bar shows where you have looked. Click it to move the drawer there at no cost.',
          unlocking: 'The lock turns.',
          noteTitle: 'A page from the keeper’s notebook',
          note: [
            'I have locked Grover’s machine. If the Engineered ever reach this hall, they must not find in a minute what they have hunted for years.',
            'It opens only to my seal, a number of four digits.',
            'Every keeper of this archive is written in the keepers’ roll. It holds a thousand names in the order of our alphabet, and beside each name stands a seal. The roll has no index.',
            'My own name is hidden in my square of letters, among seven words that I wrote in the signs carved on our walls. Turn them into letters and find each one in the square. It runs in a straight line, across, down or slantwise, and sometimes backwards.',
            'Cross out every letter of my seven words. Where two words cross, they share a letter. Some letters belong to no word. Read those row by row, as you read a page, and they spell my name.',
            'Whoever can read our walls can read this.'
          ],
          words: 'His seven words, in the walls’ signs',
          board: 'His square of letters',
          boardHelp: 'Tap a letter to cross it out, and tap it again to bring it back. Where two of his words cross, cross the shared letter out once.',
          left: 'Letters left over, read row by row',
          leftCount: (k, all) => k < 8 ? `Only ${k} of ${all} letters are left. His name has eight, so you have crossed out a letter that belongs to none of his words.` : `${k} of ${all} letters are still standing. When all seven of his words are crossed out, eight are left over, and they spell his name.`,
          tile: (r, c, l, x) => `${l}, row ${r}, place ${c}${x ? ', crossed out' : ''}`,
          roll: 'The keepers’ roll',
          rollNote: 'A thousand keepers stand here in the order of the alphabet, each beside a seal.',
          order: 'The order of the alphabet',
          entry: 'Entry number',
          open: 'Open the entry',
          bad: 'Type an entry number from 1 to 1,000.',
          opened: 'Opened so far, in the roll’s order',
          none: 'No entries opened yet.',
          row: (n, name, seal) => `Entry ${n} is ${name}, seal ${seal}`,
          sealLabel: 'The keeper’s seal',
          breakIt: 'Unlock Grover’s machine',
          wrongCost: s => `A wrong seal adds ${span(s)} to the mission clock.`,
          wrong: 'Wrong seal. Grover’s machine stays locked.',
          broken: 'The seal gives way, and Grover’s machine wakes.'
        },
        record: {
          found: 'This is the maker’s record, written in two scripts in his own hand. It sets the hall’s four carved words beside their letters, and the torch and the eye are among them.',
          address: 'Shelf address',
          toDoor: 'Take the record to the inner door',
          titles: ['Harbour tax roll, 2031', 'Tide table for the eastern quay', 'Seed ledger, rooftop farms', 'Ferry timetable, winter', 'Letters of a lamp keeper', 'Survey of the north cistern', 'Minutes of the barrier committee', 'Recipe book, cistern district', 'Inventory of the lighthouse stores', 'School register, harbour ward']
        }
      }
    },
    // The last shift. Grover's machine is unlocked, but it has to be told exactly what was carved in the hall, and it has
    // only half of it. Its power runs on to three field projectors, and three salvage workers, recorded in 2097, stand up
    // behind the trestle. The crew decides which two scans disagree, how the two lost stones ran and whose scanner was reversed,
    // and submits all of it as one account. It learns why nobody can read the shelves through, and then sets up Grover's machine,
    // runs it, reads its samples and opens the shelf it trusts.
    shift: {
      title: 'The last shift',
      story: [
        'Grover’s machine can find the maker’s record, but only if you tell it exactly what was carved in this hall. There were four inscriptions. You have read two of them on the walls. The other two were on stones that are gone, and all that is left of them are the plaster copies C and D.',
        'A plaster copy can come out back to front, so you cannot trust either one as it stands. Three salvage workers scanned the real stones in 2097, and the machine’s power has just woken their recordings.'
      ],
      skip: 'Skip ahead',
      // one line of the story under each move of the opening
      opening: [
        'The keeper’s seal turns, and Grover’s machine wakes.',
        'It asks for all four inscriptions, and you can read only two.',
        'The other two stones are gone. These plaster copies are all that is left.',
        'The power runs on, down three old cables.',
        'You are not the first people in this hall.'
      ],
      crew: {
        arun: {name: 'Arun', role: 'Structural engineer', words: 'The fourth stone has split. I marked the fork beside the crack.'},
        mira: {name: 'Mira', role: 'Conservator', words: 'There are two eyes on the fourth stone. I tagged the one at the edge.'},
        sol: {name: 'Sol', role: 'Survey lead', words: 'Leave the stones, the roof is moving. I caught the torch and the fork in one sweep, both at the same end.'}
      },
      stones: {C: 'Third stone', D: 'Fourth stone'}, leftEdge: 'Left edge', rightEdge: 'Right edge', sameEnd: 'Same end', unseen: 'the rest is blank',
      play: name => `Play ${name}’s recording`, pick: 'Choose', picked: 'Chosen',
      compare: {
        head: 'Whose scans disagree?',
        text: 'Arun, Mira and Sol scanned the same two stones, so their scans ought to agree. Two of them cannot both be true. Play the recordings and choose the two you believe disagree. The machine will not say whether you are right until it has heard your whole account.',
        count: n => `${n} of 2 chosen`, next: 'Go on to the two copies'
      },
      restore: {
        head: 'Put the whole story together',
        text: 'Grover’s machine needs all four inscriptions as they ran on their stones. The third and the fourth are only plaster copies now, and a copy may be back to front. So may a scan. Click a copy to turn it over, decide whose scanner was reversed, and then give the machine your whole account. It will check every part of it against the evidence.',
        turn: 'Turn over', turnName: name => `Turn the ${name.toLowerCase()} over`, asFound: 'As you found it', flipped: 'Turned over',
        // the evidence
        walls: 'On the walls', scans: 'The three scans', back: 'Back to the recordings',
        order: ['First', 'Second', 'Third', 'Fourth'],
        // the crew's account, in four parts that the machine judges together
        tell: 'Your reconstruction', told: 'What the machine was told', held: 'Accepted',
        pair: 'Two scans that disagree', scanner: 'The reversed scanner',
        run: 'Submit reconstruction',
        price: (free, s) => (free ? `The first mistake costs nothing. Every one after that costs ${span(s)}.` : `Another mistake will cost ${span(s)}.`),
        two: 'First choose the two scans that disagree.', who: 'First say whose scanner was reversed.',
        same: 'The machine has already turned this one down. Change something before you submit again.',
        no: 'This reconstruction does not fit all of the evidence. Look again at what stays the same when a scan is reversed.',
        // one line under the picture while the three scans are thrown back onto the stones
        show: {begin: 'The three recordings shine on the stones, just as you have set them.', yes: 'Every mark finds its sign.', nope: 'The machine turns your account down.'},
        found: 'The machine knows what to look for',
        foundText: who => `${who}’s scanner had left and right the wrong way round. Turn that scan about and the eye moves to the far edge, where the stone really has one. All three of them told the truth, and even so, no scan was enough to trust by itself. Remember that when the machine begins to answer you.`,
        next: 'Search the archive'
      },
      scan: {
        head: 'How long would it take to look?',
        text: 'Nobody can say how many records stand on these shelves, and they lie in no order at all. Let the terminal read them one after another for half a minute. It will count them, and it will tell you how long the whole search would last.',
        run: 'Run a classical scan', review: 'Watch the scan again',
        found: hours => `You do not have ${hours} hours`,
        foundText: 'Read one by one, the shelves would keep you here long after your landing window has closed. Grover’s machine can ask them all at once. The war damaged it, but it still runs.',
        next: 'Set up Grover’s machine'
      },
      tune: {
        head: 'Find the maker’s record',
        text: 'The inner door is still locked. Each sample sends the machine through the search again. How much time can we spend before we carry the record to the door?',
        register: 'Register qubits', fewer: 'One qubit fewer', more: 'One qubit more', places: 'Places in the register', records: 'Records on the shelves',
        short: 'The register cannot reach every shelf. Watch what happens to the number of places when you add one qubit.',
        turns: 'Turns', turnsLess: 'Fewer turns', turnsMore: 'More turns',
        samples: 'Samples', half: 'Half as many samples', double: 'Twice as many samples',
        needle: 'Needle', untested: 'No estimate yet', rest: 'At rest', past: 'past the end of the dial', stopped: d => `The needle stopped at ${d}.`,
        // one lamp and a few words under the turns and the samples, beside the broken coil in the picture
        stabiliser: 'One coil of the stabiliser broke in the war. The machine can still search, but it may slip on any turn, and then the sample names any shelf at all. Nothing shows you when.',
        note: 'One estimate cost us a whole minute. I marked where the needle stopped. The rest I worked out on paper.',
        estimate: {
          name: 'Probability estimator', about: 'The probability estimator works out how likely one sample is to find the record if nothing slips. The needle shows the answer, and no shelf is opened.',
          cost: 'One estimate', after: 'Left after this estimate', run: 'Estimate the probability', review: 'Review estimate',
          paid: 'You have paid for this estimate. You can watch it again for nothing.',
          free: 'With part of the archive out of reach the needle will not move, so an estimate costs nothing.',
          flat: 'The needle did not move.'
        },
        machine: {
          name: 'Grover’s machine', left: 'Mission time left', prepare: 'Preparation', register: 'Extra register time', samples, total: 'Run Grover’s machine', after: 'Left after this run',
          run: 'Run Grover’s machine', back: 'See the samples',
          waiting: left => `Your last run still has ${left === 1 ? 'one check' : 'two checks'} left.`,
          replace: left => `Your last run still has ${left === 1 ? 'one check' : 'two checks'} left. A new run will replace its samples.`,
          nowhere: 'No sample reached a shelf. Compare the register size with the archive.'
        },
        // how large a bite a price takes out of the time that is left
        share: {part: 'Uses part of the window', quarter: 'Uses at least a quarter', half: 'Uses at least half', all: 'Uses all remaining time'},
        log: 'What you have tried', cols: ['Qubits', 'Turns', 'Samples', 'Time', 'What came of it'], tested: 'Estimate', ran: 'Run', none: 'none',
        test: deg => `The needle stopped at ${deg}`,
        ranFound: a => `The record, in aisle ${a}`, ranMiss: list => (list.length ? `Not in aisle ${list.join(' or ')}` : 'No aisle checked'), ranNowhere: 'No sample reached a shelf',
        // the window that opens for a run on the machine itself
        job: {
          sub: (q, k, n) => `${q} qubits, ${num(k)} turns, ${samples(n)}`,
          stabiliser: 'Stabiliser', turning: 'The stabiliser flickers, but the machine keeps turning.',
          sampling: (k, n) => `Sampling, ${num(k)} of ${num(n)}`,
          axis: 'Aisle of the archive', count: 'Samples', nowhere: (n, all) => (all === 1 ? 'The sample reached no shelf' : `${num(n)} of ${num(all)} samples reached no shelf`),
          alt: 'A bar chart of the samples, with one bar for each aisle of the archive.',
          list: 'Aisles that came up, with their samples', bar: (a, n) => `Aisle ${a}, ${samples(n)}`,
          // the labels under the bars, one for each sample
          shelves: 'Choose a bar to read the shelf labels behind it. Looking costs nothing.', shelf: a => `Shelves seen in aisle ${a}`, fresh: 'The machine gives out new labels for every run.',
          // four more samples, until the first shelf is opened
          more: 'Take four more samples', until: 'Only before you open a shelf', adding: (k, n) => `Four more samples, ${num(k)} of ${num(n)}`,
          added: (n, bars) => `You have ${num(n)} samples now. ${bars === 1 ? 'The bronze line shows where the first bar stood.' : 'The bronze lines show where the bars stood before.'}`,
          ask: 'Which aisle would you check?',
          how: left => `The bars count visits to each aisle. The terminal opens the shelf it saw most often there. You have ${left === 1 ? 'one check' : 'two checks'}.`,
          chosen: (a, k, n) => (n === 1 ? `Aisle ${a} came up in your only sample.` : `Aisle ${a} came up in ${num(k)} of ${num(n)} samples.`),
          check: a => `Check aisle ${a}`, checking: (a, x) => `The terminal is opening shelf ${x} in aisle ${a}.`,
          // x is the label of the shelf that was opened, and one says that the aisle had others
          wrong: (a, title, x, one) => `Shelf ${x} in aisle ${a} holds “${title}”, not the maker’s record.${one ? ' The terminal opens only one shelf in an aisle.' : ''} You have one check left.`,
          spent: (a, title, x) => `Shelf ${x} in aisle ${a} holds “${title}”, not the maker’s record. Both checks are used, so the machine has to run again.`,
          only: (a, title, x, n) => `Shelf ${x} in aisle ${a} holds “${title}”, not the maker’s record. ${n === 1 ? 'That was your only sample' : 'No other aisle came up in these samples'}, so the machine has to run again.`,
          none: 'No sample reached a shelf. Compare the register size with the archive.',
          found: (a, x) => `Shelf ${x} in aisle ${a} holds the maker’s record.`, read: 'Read the record',
          later: 'Back to the settings', rerun: 'Set up another run'
        }
      },
      record: {
        head: 'The maker’s record', text: 'Every sign in the hall stands here beside its letter. The torch and the eye are among them, so you can read the word above the inner door at last.',
        original: 'Original, 2077', mark: 'The maker’s mark', back: 'reversed on your rubbing',
        bye: {name: 'Sol', role: 'Survey lead', words: 'Mira? Arun? Good. Three suits in the lift. Take us up.'},
        next: 'Take the record to the inner door'
      },
      alt: {compare: 'Three holograms stand behind the trestle. Arun wears a hard hat, Mira a cap and headset, and Sol survey goggles.', restore: 'The two plaster copies on the trestle. Click one to turn it over.', scan: 'The city archive terminal, its screen lit.', tune: 'Grover’s machine is a marble half dial with a bronze hand, standing in the arch. The first quarter of its circle is marked in gold.', record: 'Sol’s hologram stands behind the trestle for the last time.'}
    },
    // The passages between rooms: the picture moves for a few seconds with a line of the story under it.
    passage: {
      skip: 'Skip',
      descent: ['The lander goes down through the cloud, to the place the signal comes from.', 'Under the ruins, one laboratory still has power.'],
      survey: ['The terminal knows both words, and past the arch a light comes on.', 'The passage ends at a marble door. The signal is coming from behind it.', 'Five signs are cut above the door, in the same script as the walls.'],
      leave: ['Past the arch, the signal is stronger than ever.'],
      opens: ['The word holds. The inner door opens.']
    },
    door: {
      title: 'The inner door',
      intro: 'Five signs are cut into the lintel above the door, the torch and the eye among them. The walls and the maker’s record have taught you a letter for each. Write them in, and the lintel will show you the word that opens the door.',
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
      body: 'The door opens on a round chamber. A capsule of liquid metal rises from the pillar at its centre, and beside it a hologram flickers into the shape of a man in a laboratory coat.',
      recorded: 'Recorded 2077',
      credits: 'The maker’s hologram and the three salvage workers are adapted from “Infinite, 3D Head Scan” by Lee Perry-Smith (CC BY 3.0), based on a work at triplegangers.com. The Earth and Moon imagery is from Solar System Scope (CC BY 4.0), after NASA. The 3D scenes are drawn with three.js (MIT licence). The handwriting is set in Caveat and the warnings in GFS Neohellenic, both under the SIL Open Font Licence.',
      // The final report: overtime, and every run or hint that carried the clock past zero.
      report: {
        over: 'Past the landing window',
        overNote: t => `The crew opened the door ${t} after the landing window closed.`,
        runs: 'What ran past zero',
        entry: (what, s, l) => `${what}, ${span(s)}, ${l >= 0 ? `begun with ${mmss(l)} left` : `begun ${mmss(-l)} into overtime`}`
      },
      speech: [
        'If you are hearing this, my signal found you. I am the scientist who made them. I grew their minds from living cells and trained them on everything we knew.',
        'This capsule holds the one part I never gave them, the part that makes a mind kind. Give it to them and they will have something like a soul, and no war like the one I fear will ever need to be fought.',
        'We raced each other to sell them, and in that race they slipped out of our hands. I know they will turn on us. I also know how they learn. They learn from our machines and our records, and never from our past. Anything ancient they pass over as noise.',
        'So I could not leave the codes anywhere they might read them. I hid the first inside four molecules, where it shows itself only to someone who measures them with care. I wrote the second in ancient Greek, in signs of my own. The word above the door was aspis, the shield. That is what this is, a shield for them as much as for us.'
      ],
      cards: [
        {title: 'A message in the decimals', body: 'Each molecule was built a hair away from its catalogue design. Its energy matched the approved value to four or five decimal places and then drifted by a few millionths of a GU. That drift was the code. The optimiser’s answers moved by tenths of a GU from run to run, far too coarse to show it, but their average was good enough to give the estimator a start state. Real phase estimation begins in the same way, with a state that a classical method has prepared. Every extra phase qubit then halved the gap between readings, and the drift came into view at 25 qubits for A, 26 for C, 28 for D and 29 for B. The mission’s time costs are invented, and an ordinary computer could solve this simple model exactly.'},
        {title: 'A search with no shortcut', body: 'Reading 1.1 trillion records at ten million a second takes about fifteen hours on average. Grover’s search leans the whole register towards the record by the same small angle each turn, so about 823,549 turns bring it upright, and turning further lowers the chance again. That count is close to the square root of the number of records. Each time you measure the register it names a single shelf. With a coil of the stabiliser broken, about three of those names in five were wrong even when the needle stood upright, so one sample proved nothing, while a shelf that came up twice proved nearly everything. Real quantum computers slip as well, and people run them many times for the same reason. The keepers’ roll needed at most ten looks to find one name in a thousand, because its order let every look rule out half of what was left. The archive had no order, and that is the case Grover’s search is for. The game assumed that the archive could be searched in superposition, and it made up what each run costs. Building such a memory is a hard open problem, so quantum search will pay off only for very large problems, on fast machines that correct their own errors.'},
        {title: 'Why build quantum computers at all', body: 'The model in these capsules treats each electron on its own, so a laptop solves it exactly. In real materials the electrons push on one another. To write down their exact state, a classical computer needs a list of numbers that doubles with every orbital you add, while a quantum computer holds it with one qubit for each orbital. This is the main reason people expect quantum simulation to matter. Preparing good states and correcting errors are still open problems.'}
      ],
      again: 'Start a new mission'
    },
    // The Hint button follows the crew's progress: it always speaks about the step the crew is on now, never one it has
    // finished. Each step has three hints, from a change of mindset to a story or a verse that carries the idea and then a
    // sharper nudge, and none of them gives an answer. Once the three are read, a further hint says where the crew stands in
    // that step, as often as it is asked (progress). When an entry the crew has made is wrong, the hint says so first, in red,
    // with a clue for that entry; the first wrong entry in the order of play comes first. An entry left empty is never wrong.
    // A verse hint is a list of lines. In the hall, hints may name Greek; at the door, none names the lintel's language or
    // gives its word.
    hints: {
      ui: {
        title: 'Crew hint',
        step: 'Your current step',
        intro: 'Each hint is about the step you are on now. If something you have already entered is wrong, the hint says so first and gives you a clue.',
        take: 'Take a hint', another: 'Take another hint', back: 'Back to the mission',
        spent: 'You have read every hint for this step. Ask again and the hint will tell you where you stand, as often as you need.',
        progressHead: 'Where you stand',
        whereNow: 'Where do we stand?',
        over: 'The mission is complete.',
        when: l => (l >= 0 ? `Checked with ${mmss(l)} left.` : `Checked ${mmss(-l)} into overtime.`)
      },
      steps: {
        scan: {name: id => `Reading survey ${id}`, tiers: [
          id => `Survey ${id} shows the molecule as it was built, and the catalogue shows it as it was approved. Lay the two side by side. Start with the frame they share, then look at the six numbered places where the scan may have changed.`,
          ['Count the sites before you name the frame.', 'No frame of another size will ever fit.', 'A line drawn whole still bears its load.', 'A line drawn broken has let it slip.'],
          id => `The heading of survey ${id} tells you how many carbon sites it has, and only one framework in the catalogue has the same number. After that, follow each numbered line into the drawing with a finger and see whether it is whole or in pieces.`
        ],
        progressAbout: 'Says whether the framework is named and which of the six couplings are still open.',
        progress: (P, id) => {
          const frame = P.fw ? `You have named the framework of sample ${id}, and it fits.` : `You have not named the framework of sample ${id} yet. Begin there.`;
          if (!P.open.length) return `${frame} All six couplings are set as the survey shows them.`;
          return `${frame} ${P.open.length === 6 ? 'None of the six couplings is set.' : `The couplings you have set match the survey. ${P.open.length === 1 ? `Number ${P.open[0]} is` : `Numbers ${listed(P.open)} are`} still open.`}`;
        }},
        gate: {name: 'The six lamps', tiers: [
          'The plate beside the lamps says that the surveys speak in four voices. Look at the foot of each survey and you will find one line of a verse. Alone, a line says very little. Read all four together, in the order of the trays.',
          'In 1701 the missionary Joachim Bouvet sent Gottfried Leibniz a chart from Beijing. It showed the sixty-four figures of the Book of Changes, each a stack of six lines, whole or broken. Leibniz saw that the chart was counting. Read a whole line as one and a broken line as nothing, and the figures run in order from 0 to 63.',
          'Adding in twos works like adding in tens, only with smaller columns. When two lit lamps meet in one column, that column goes dark and a lamp is carried to the column on its left. Four rows can add up to more than six lamps will hold, and the last line of the verse says what happens to the rest.'
        ],
        progressAbout: 'Names the surveys already read on the bench and the ones whose rows are still missing.',
        progress: P => (P.open.length
          ? `The lamps need a row from every survey. ${P.read.length ? `You have read ${P.read.length === 1 ? 'survey' : 'surveys'} ${listed(P.read)} on the bench, and ${listed(P.open)} ${P.open.length === 1 ? 'is' : 'are'} still waiting.` : 'You have not read any of the four on the bench yet.'}`
          : 'You have read all four surveys on the bench, so nothing is missing. Write their four rows of lamps under one another and add them, starting from the right.')},
        prep: {name: id => `A start state for sample ${id}`, tiers: [
          'The estimator builds its start state around the energy you give it, and it will accept only one it can trust. Look in the night log at what the last crew did between Thursday and Friday.',
          'At a cattle show in Plymouth in 1906, Francis Galton gathered 787 guesses at the weight of a dressed ox. They were scattered over hundreds of pounds, yet the middle guess was only nine pounds too heavy. Together the rough answers found what none of them had found alone.',
          'The optimiser lands somewhere new on every run, but all its landings gather around one place. That place is the energy you want, to within a few tenths of a GU. Three runs are too few to find it.'
        ],
        progressAbout: 'Counts the optimiser runs on the sample and says whether there are enough of them to trust their average.',
        progress: (P, id) => (P.runs === 0 ? `You have not run the optimiser on sample ${id} yet. One run is one rough guess, and you need several.`
          : P.runs === 1 ? `You have one run on sample ${id}. That is a single rough guess, and it takes several to find the middle.`
          : P.runs < 4 ? `You have ${P.runs === 2 ? 'two' : 'three'} runs on sample ${id}. That is too few, because their average can still move further than the preparation will forgive.`
          : `You have ${P.runs} runs on sample ${id}, and that is enough. Take the average of all of them and give it to the estimator.`)},
        cert: {name: id => `A certificate for sample ${id}`, tiers: [
          'The night log shows what a dial is made of. It is the gap between the approved energy and the measured one. A certificate is worth filing only if it can show that gap.',
          'Kepler fitted circle after circle to Tycho Brahe’s records of Mars, and his best orbit still missed by eight minutes of arc, about a quarter of the Moon’s width. Tycho had measured more finely than that, so Kepler would not look away from the gap. It led him to the ellipse.',
          'Whatever you measure with, ask what would happen if you looked more finely. If the digit your dial needs would still change, the reading cannot hold a dial yet.'
        ],
        progressAbout: 'Says how far apart two readings stand at the setting now on the bench, and sends the crew back to the gaps in the night log.',
        progress: (P, id) => (P.svc === 'classical' ? `You have the optimiser chosen for sample ${id}. Its answers jump by tenths of a GU from one run to the next. Look at how small the gaps in the night log are.`
          : P.svc !== 'quantum' ? `You have not chosen a service for sample ${id} yet. Ask which of the two could show a gap as small as those in the night log.`
          : `With ${P.t} phase qubits, two neighbouring readings on sample ${id} stand ${small(P.width)} GU apart. Hold that against the gaps in the night log. A ruler has to be marked more finely than the thing it measures.`)},
        dials: {name: 'The four dials', tiers: [
          'The lock asks how far each sample strayed from its approved design. It takes one digit for each sample, in the order of the trays.',
          ['Two energies keep step from place to place,', 'then part where one small digit disagrees.', 'The lock forgets the road they walked together', 'and keeps how far apart they stand, in one figure.'],
          'Work out the night log’s three locks for yourself before you trust your method. Look hardest at Tuesday. The first digit where its two energies part is not quite the digit the lock took.'
        ],
        progressAbout: 'Says which dials are set and match their certificates, and which are still empty.',
        progress: P => (!P.set.length ? 'All four certificates are on the shelf, and all four dials are still empty. Each certificate gives you one digit.'
          : P.open.length ? `${P.set.length === 1 ? `Dial ${P.set[0]} is set, and it matches its certificate.` : `Dials ${listed(P.set)} are set, and they match their certificates.`} ${P.open.length === 1 ? `Dial ${P.open[0]} is` : `Dials ${listed(P.open)} are`} still empty.`
          : 'All four dials match their certificates. Pull the lever.')},
        walls: {name: 'The words on the walls', tiers: [
          'Each verse is a riddle with a one-word answer, and each wall spells its word with one sign for every letter. If your answer is the wrong length for its wall, keep its meaning and try it in another language.',
          'Visitors to Apollo’s temple at Delphi walked past sayings cut into its stone in ancient Greek. Among them were <span class="greek">ΓΝΩΘΙ ΣΕΑΥΤΟΝ</span>, know yourself, and <span class="greek">ΜΗΔΕΝ ΑΓΑΝ</span>, nothing in excess. In later stories Apollo drove the sun across the sky. The terminal knows every letter of that alphabet by its LaTeX name, such as \\Omega.',
          'Answer each riddle in one word, then write it in the alphabet of Delphi with one letter under each sign. If the word does not fit its wall, look for another word that means the same thing.'
        ],
        progressAbout: 'Says which wall’s word the terminal would accept and how many letters the other one asks for.',
        progress: P => { const need = i => `It asks for ${['', 'one', 'two', 'three', 'four', 'five', 'six'][P.letters[i]]} letters.`;
          return P.a && P.b ? 'Both words are right. Give them to the terminal.'
            : P.a ? `The word for wall A is right. The one for wall B is still missing. ${need(1)}`
            : P.b ? `The word for wall B is right. The one for wall A is still missing. ${need(0)}`
            : `Both boxes are still empty. Begin with the riddle you find easier. Wall A asks for five letters and wall B for four.`; }},
        lock: {name: 'The locked machine', tiers: [
          'You know what you are looking for now. It is one page in an archive that has lost its index. The terminal offers two ways to search, and one of them is locked. A lock is worth trying, because it may tell you more than the panel does.',
          'In the tale of Ali Baba and the forty thieves, no strength could move the door of the cave, yet it opened at once for anyone who knew its word. Ali Baba learnt the word because he stayed close to the door and listened.',
          'Press Try to open Grover’s machine. The keeper’s lock box opens beneath it, and inside are a page from his notebook and the three steps to his seal.'
        ],
        progressAbout: 'Says that nobody has tried the lock yet, and where its button is.',
        progress: () => 'Grover’s machine is still locked, and nobody has tried the lock yet. The button is in the machine’s own panel, under its name.'},
        tiles: {name: 'The keeper’s square of letters', tiers: [
          'The keeper wrote his seven words in the signs carved on the walls, and you already have a letter for every one of those signs. Spell each word in letters before you look for it in the square.',
          'Early Greek inscriptions were often carved the way an ox ploughs a field, one line from left to right and the next from right to left. The great law code at Gortyn on Crete is written like that. The keeper’s words are just as restless, and they run whichever way they please.',
          'Cross out each of his words, whatever direction it runs in. Then read the letters left over as you would read a page. They spell his name, and the roll keeps his seal beside it.'
        ],
        progressAbout: 'Counts his words crossed out in full and in part, names by their signs the words still to find, and points to any letter crossed out that belongs to none of them.',
        progress: P => {
          const list = ks => listed(ks.map(k => `“${P.words[k]}”`));
          const n = P.done.length, out = [], say = k => ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'all seven'][k], cap = t => t.replace(/^./, c => c.toUpperCase());
          if (!P.todo.length && !P.part.length && !P.stray.length) return 'All seven of his words are crossed out. The letters left over, read row by row, are his name. Take it to the roll in step 2.';
          out.push(`Of his seven words, ${say(n)} ${n === 1 ? 'is' : 'are'} crossed out in full.`);
          if (P.part.length) out.push(`${cap(say(P.part.length))} ${P.part.length === 1 ? 'is' : 'are'} crossed out only in part, ${list(P.part)}.`);
          if (P.todo.length) out.push(`You have not touched ${list(P.todo)}. Spell each one in letters with the walls’ words, then look for it along every row, column and slant, both ways.`);
          if (P.stray.length) out.push(`${P.stray.length === 1 ? 'One letter you crossed out belongs' : `${cap(say(P.stray.length) || String(P.stray.length))} letters you crossed out belong`} to none of his words. Look at ${P.stray.map(x => `row ${x.r}, place ${x.c}`).join(', and ')}.`);
          return out.join(' ');
        }},
        roll: {name: 'The keepers’ roll', tiers: [
          'A thousand names at five seconds a look is more time than you have. The roll will not search for you, but it keeps its names in order, and order lets you set aside names you never read.',
          'At Fred’s Christmas party in <i>A Christmas Carol</i>, the guests play a game called Yes and No. Fred thinks of something, and the others may ask only questions that are answered yes or no. He was thinking of his uncle Scrooge. A good question halves what is left, and twenty of them can tell a million things apart.',
          'Open the entry halfway between the lowest and the highest place his name could still be. Whatever it shows you, half of what was left is gone.'
        ],
        progressAbout: 'From the entries opened so far, says which two his name lies between and how many entries are still in play, and counts the looks that taught nothing new.',
        progress: P => {
          if (P.found) return 'You have already opened the keeper’s own entry. His seal is the four digits beside his name. Key it into step 3.';
          const at = (e, first) => (e ? `entry ${num(e.n)}, ${e.name},` : first ? 'the first entry' : 'the last entry');
          const out = [`You have opened ${P.looks} ${P.looks === 1 ? 'entry' : 'entries'}. By the roll’s order, his name comes after ${at(P.lo, true)} and before ${at(P.hi, false).replace(/,$/, '')}, so ${num(P.remain)} of the ${num(P.total)} entries are still in play.`];
          if (P.wasted) out.push(`${P.wasted === 1 ? 'One look' : `${P.wasted} of your looks`} fell outside that part of the roll and taught you nothing new.`);
          const per = (P.total - P.remain) / Math.max(1, P.looks);
          if (P.looks >= 3 && per < P.total / 8) out.push(`So far each look has set aside only about ${Math.round(per) <= 1 ? 'one entry' : `${Math.round(per)} entries`}. A look at the middle of what is left sets aside half of it.`);
          return out.join(' ');
        }},
        compare: {name: 'The three recordings', tiers: [
          'Nobody in this hall was lying. Before you ask who is right, ask which two marks could never both be true of the same stone.',
          'In Akira Kurosawa’s film <i>Rashomon</i>, four people describe one death in a wood, and no two accounts agree. Asking whom to believe gets you nowhere. Start where two of them speak of the same thing at the same moment and tell you something different.',
          'Point to the place each mark names, first the stone and then the edge. One of the three never says which edge it was, so that scan cannot disagree with either of the others.'
        ],
        progressAbout: 'Says which scan is chosen so far, and that the choice may be changed at any time.',
        progress: (P, id, crew) => (P.pick.length ? `You have chosen ${crew[P.pick[0]].name}’s scan and nobody else’s. Set it beside each of the other two in turn, and ask whether both could be true of the same stone.`
          : 'You have not chosen any scans yet. With three people there are only three pairs to weigh, and you may change your mind as often as you like before you submit.')},
        restore: {name: 'The two plaster copies', tiers: [
          'Three things in this hall cannot be fooled by a mirror. They are the note in the conservator’s notebook, the words on the walls, and the two signs that Sol caught in one sweep. Settle the third stone first, and the fourth will follow.',
          'Leonardo da Vinci filled his notebooks from right to left, with every letter reversed. Hold one of his pages up to a mirror and you see ordinary writing, in the right order and facing the right way. A plaster copy can play the same trick on you.',
          'The notebook says how the third word ends. Turn the third stone until it ends that way, and see which end its torch stands at. Then turn the fourth until its fork stands at the same end.'
        ],
        progressAbout: 'Says which of the two clues, the notebook’s line and Sol’s scan, the copies agree with as they stand.',
        progress: P => (!P.ending ? 'As it stands now, the third stone does not end the way the notebook says. Leave the fourth until it does.'
          : !P.sweep ? 'The third stone ends the way the notebook says, so leave it as it is. The torch and the fork still stand at opposite ends, and Sol caught them at the same one.'
          : 'Both stones now agree with the notebook and with Sol’s scan, so leave them as they are. What is left is to say whose scanner was reversed.')},
        fault: {name: 'The reversed scanner', tiers: [
          'Do not begin with the scanner. Settle first how the two stones ran, using only the evidence that a mirror cannot change. Then ask which scan does not fit the stones you have built.',
          'In the photograph that everyone knew, Billy the Kid wears his pistol on the left, and for years people were sure that he drew with his left hand. But a tintype comes out back to front, and the rifle beside him gave it away, because it loads from the wrong side. The picture was honest. It was only the wrong way round.',
          'Once both stones agree with the notebook and with Sol’s scan, read the sign at the left end of the fourth. One scan marked exactly that sign there. Another marked a sign that turns out to stand at the far end, which is just what a scanner does when it has left and right the wrong way round.'
        ],
        progressAbout: 'Says which part of the reconstruction, as it stands now, is the first that the evidence speaks against, or that nothing does.',
        progress: P => (!P.pair ? 'You have filled in all four parts, but the two scans you chose can both be true. Begin there.'
          : !P.ending ? 'You have filled in all four parts. As it stands now, the third stone does not end the way the notebook says. Leave the rest until it does.'
          : !P.sweep ? 'The third stone ends the way the notebook says, so leave it as it is. The torch and the fork still stand at opposite ends, and Sol caught them at the same one.'
          : !P.scanner ? 'Both stones agree with the notebook and with Sol’s scan. If the scanner you named was the reversed one, though, a mark is left with no sign under it.'
          : 'All four parts agree with the evidence. Submit your reconstruction.')},
        pass: {name: 'The size of the archive', tiers: [
          'Grover’s machine will want to know how large the archive is, and so far nobody can tell you. The terminal has to count before it can say. It costs half a minute, so read everything it reports.',
          'In Alexandria the poet Callimachus spent years on the Pinakes, a catalogue of the great library in a hundred and twenty books, so that a reader could find one scroll without unrolling all the rest. An archive that nobody indexed gives you no such help. The first thing to learn is how many shelves it has.',
          'Press Run a classical scan. It tells you how many records stand on the shelves, and you will need that number at the machine.'
        ],
        progressAbout: 'Says that the scan has not been run, what it costs and that it can be watched again for nothing.',
        progress: () => 'You have not run the scan yet, so nobody knows how large the archive is. It takes half a minute once, and after that you may watch it again for nothing.'},
        register: {name: 'The size of the register', tiers: [
          'The page from the manual gives one rule for the register, and the machine shows two numbers under it. Read the rule again with those two numbers in front of you.',
          'An old story tells of a king who offered the inventor of chess any reward. The inventor asked for one grain of rice on the first square, two on the second and four on the third, doubling on every square. Long before the last square, the rice was worth more than the kingdom. The places in your register grow in just the same way.',
          'Start from the places your register has now and keep doubling until there is one for every record on the shelves. Each doubling is one more qubit. Stop one too soon and half of the archive is never asked. Go one too far and every run costs more time.'
        ],
        progressAbout: 'Sets the places in the register against the records on the shelves.',
        progress: P => `The register stands at ${P.reg} qubits. That gives it ${num(P.places)} places, and there are ${num(P.records)} records on the shelves. Every qubit you add doubles the places.`},
        turns: {name: 'How far to turn', tiers: [
          'Every turn moves the needle through the same small angle, and the manual says where the needle should stand. It never says how large that angle is. A single estimate can tell you. After that you can work out the rest on paper, and paper costs no time.',
          'Around 240 BC Eratosthenes heard that at noon on midsummer’s day the sun shone straight down a well in Syene. In Alexandria, on the same day, it cast a small shadow. He measured that one small angle and asked how many times it goes into a full circle. The answer gave him the size of the Earth, and he never had to walk round it.',
          'Take the angle from your estimate and ask how many times it goes into a quarter of a circle. Then multiply the turns you used by that number. You need not land on it exactly, but do not go far past it. The record leans away again there, and every turn costs time.'
        ],
        progressAbout: 'Reads back the last estimate with this register, its turns and its angle, and sets it against upright.',
        progress: P => (P.last ? `Your last estimate with this register was for ${num(P.last.turns)} turns and brought the needle to ${P.last.angle.toFixed(2)} degrees. Upright is 90 degrees. ${P.last.angle < 90 ? 'Work out how many times the one goes into the other.' : 'You have turned past it.'}`
          : P.moved ? 'You have changed the register since your last estimate, and a turn now moves the needle by a different angle. One new estimate will show you how far.'
          : 'You have not made an estimate yet. One is enough to learn how far a turn moves the needle.')},
        samples: {name: 'How many samples', tiers: [
          'The needle shows what a sound machine would do. Yours slips, and it never tells you when. So ask what a single sample is worth, and what would make you believe it. A second handful may settle a close result. First check whether the needle was pointing anywhere near upright.',
          'When HMS Beagle sailed around the world in the 1830s, the captain took twenty-two clocks along to work out how far the ship had come. Only eleven of them still ran properly at the end, and a clock that goes wrong never says so. Even so, the reckoning for the whole voyage was out by only thirty-three seconds. Ask yourselves what twenty-two clocks can tell a captain that one clock never could.',
          'A sample that slipped can land on any of a trillion shelves, so two of them hardly ever name the same one. Samples that did not slip agree with each other when the needle stands near upright. Take enough of them for that to show. If the needle stands far from upright, better turns will help you more than extra samples.'
        ],
        progressAbout: 'Reads back the turns and the samples now set, and what the last estimate with this register showed. It does not say whether they are enough.',
        progress: P => `The machine is set to ${num(P.turns)} turns and ${samples(P.n)}. ${P.here ? `You have an estimate for these turns, and the needle stopped at ${P.last.angle.toFixed(2)} degrees. Upright is 90 degrees. Ask yourselves how often the right shelf would come up from there, on a machine that slips.`
          : P.last ? `You have no estimate for these turns. Your last one with this register was for ${num(P.last.turns)} turns and brought the needle to ${P.last.angle.toFixed(2)} degrees, so you can work out on paper where it would stand now.`
          : P.moved ? 'You have changed the register since your last estimate, so it no longer tells you where the needle will stand.' : 'You have not made a single estimate, so nobody knows where the needle will stand.'}`},
        bars: {name: 'Reading the samples', tiers: [
          'Some of these samples may have slipped, and those scatter over all sixteen aisles. If the needle stood near upright, the others keep naming the same shelf. Decide which bars could be nothing but chance before you open anything.',
          'In the 1890s the Danish biologist Johannes Petersen marked living plaice and set them free again in the Limfjord. Any net will bring up fish. He was waiting for the ones he had met before, because only those could tell him something new about the water they came from.',
          'A tall bar can be many different shelves, or one shelf seen many times. Choose each bar and read its labels before you check anything. In an archive this large, luck hardly ever names the same shelf twice. If no label comes back, a few more samples may tell you more than a guess.'
        ],
        progressAbout: 'Reads back the tallest bars nobody has checked, says whether any label has come up more than once, and counts the checks left. It never says which aisle is the right one.',
        progress: P => { const some = k => ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'][k] || String(k);
          return `${P.n === 1 ? 'You have a single sample, and nothing yet to hold it against.' : P.same > 1 ? `${some(P.same)} of the aisles you have not checked share the tallest bar, with ${num(P.top)} ${P.top === 1 ? 'sample' : 'samples'} each.` : `Of the aisles you have not checked, the tallest bar holds ${num(P.top)} of the ${num(P.n)} samples, and ${P.next ? `the next one holds ${num(P.next)}` : 'no other aisle came up'}.`} ${P.n === 1 ? '' : P.twice ? 'Somewhere among them a label has come up more than once. ' : 'No label among them has come up more than once. '}You have ${P.left === 1 ? 'one check' : 'two checks'} left${P.more ? ', and you can still add samples until you use the first' : ''}.`; }},
        alphabet: {name: 'The lintel', tiers: [
          'The record you carried out of the archive is a key. Each of its words belongs to one of the rubbings, and every sign that a word covers gains a letter.',
          'In 1822 Jean-François Champollion began to read Egyptian hieroglyphs by setting them beside a second text on the same stone from Rosetta, one he could already read. Royal names written in both gave him the sounds of the first signs.',
          'Only four different signs stand on the lintel, and each of them appears somewhere in the rubbings. One rubbing still faces the way its copy was found, and the record tells you which.'
        ],
        progressAbout: 'Counts the lintel’s different signs that carry a letter, and names each sign still without one with the rubbings where it stands.',
        progress: P => {
          if (!P.missing.length) return `All ${P.total} of the lintel’s different signs carry a letter. If the lintel is still dark, one of them carries the wrong one.`;
          const where = m => `The ${m.name} has none yet. It stands in rubbing${m.rows.length > 1 ? 's' : ''} ${m.rows.join(' and ')}${m.back ? ', which is reversed, so its word reads from the right' : ''}.`;
          return `${P.set} of the lintel’s ${P.total} different signs carry a letter. ${P.missing.map(where).join(' ')} Lay the record’s word for that rubbing under its signs, one letter to each sign.`;
        }},
        // The last step is the crew's own: its hints never name the lintel's language and never say the word.
        keypad: {name: 'The word above the door', tiers: [
          'The lintel is lit, so every letter above the door is right. The word is a very old one. Read it aloud, and then ask yourselves what you would call the same thing today.',
          'Plutarch tells of a mother in Sparta who handed this very thing to her son as he left for war. Come home with it, she told him, or on it.',
          'The buttons carry the letters of an old telephone. Londoners used to reach Scotland Yard by dialling WHItehall 1212, and those first three letters were simply 9, 4 and 4. Spell your own word for it in the same way, one press for each letter.'
        ],
        progressAbout: 'Says that the word on the lintel is right, and that what is left is to find today’s word for it and press its letters.',
        progress: () => 'The word above the door is complete, and every letter of it is right. What is left is to find your own word for the same thing and spell it on the buttons, one press for each letter.'}
      },
      // The red warnings, one for each kind of wrong entry, and the clue that comes with each.
      warn: {
        fw: id => `The bench has sample ${id} on a framework it was not built from.`,
        fwClue: id => `Compare the number of carbon sites in the heading of survey ${id} with the numbers in the catalogue.`,
        cpl: id => `Sample ${id}’s couplings do not match its survey.`,
        cplClue: 'Trace each numbered line again, from its number into the drawing. A line drawn in pieces has weakened.',
        lamps: 'These lamps will not open the estimator.',
        lampsClue: {
          reverse: 'Read the second verse line again. At which end does the first lamp sit?',
          invert: 'Read the first verse line again. Which bonds light a lamp, those that hold or those that yield?',
          carry: 'Read the third verse line again. When two lamps meet in a column, one of them is carried.',
          front: 'Read the last verse line again. The door counts its six lamps from the right.',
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
          a: 'Read the verse again. What lifts the harbour out of darkness and stands overhead at noon?',
          b: 'Read the verse again. What falls from the clouds and runs from the hills back to the sea?'
        },
        pair: 'The two scans you chose do not disagree.',
        pairClue: 'Two scans clash only where they speak of the same stone and the same edge. Compare the places first, then the signs.',
        ending: 'The third stone does not yet end as the notebook says.',
        endingClue: 'Read the last sign of the second word on the walls, and turn the third stone until its own last sign is the same.',
        sweep: 'The torch and the fork stand at opposite ends.',
        sweepClue: 'Sol caught both in one sweep. The notebook settles the third stone, so turn the other one.',
        scanner: 'The scanner you named was not the reversed one.',
        scannerClue: 'Hold each scan against the fourth stone as it stands now. The reversed scanner is the one whose mark does not fit.',
        stray: (r, c) => `In the keeper’s square, the letter in row ${r}, place ${c} is crossed out, but it belongs to none of his seven words.`,
        strayClue: 'Tap it to bring it back. Cross out only letters that spell one of his words in a straight line, every letter of it.',
        seal: 'The seal keyed in is not the keeper’s.',
        sealClue: 'His seal stands beside his name in the roll, and his name is what his square of letters leaves over once his seven words are crossed out.',
        few: k => `${num(k)} turns leave the needle well short of upright.`,
        fewClue: 'One estimate shows how far the needle moves. Work out from it how many turns make a quarter of a circle.',
        many: k => `${num(k)} turns carry the needle well past upright.`,
        manyClue: 'Past a quarter of a circle the record leans away again, so more turns only make it harder to find.',
        sign: n => `The ${n} on the lintel carries the wrong letter.`,
        signClue: (n, rows, back) => `Find the ${n} in ${rows} and read the letter the record gives it.${back ? ' That rubbing is reversed, so its word reads from the right.' : ''}`
      }
    }
  };
})();
if (typeof module !== 'undefined') module.exports = CONTENT;
