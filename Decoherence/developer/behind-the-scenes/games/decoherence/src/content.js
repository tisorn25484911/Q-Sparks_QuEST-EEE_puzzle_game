// Decoherence, every word a player reads. British English, sentence case, no middle dots, no long dashes, no Greek.
// Write short plain sentences that sound like a person telling a story. A sentence that wants a semicolon or a colon is usually
// two sentences. Say what the crew is trying to find out before saying what to press. Nothing here may give an answer away.
// The printed crew kit is made from CONTENT.packets, so the paper and the evidence drawer always say the same thing.
'use strict';
const CONTENT = (() => {
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
  const PEOPLE = {imani: {name: 'Dr Imani Qubit', where: 'message from the beamline'}, nok: {name: 'Nok', where: 'on the first ferry'}, nokBench: {name: 'Nok', where: 'yesterday, at this bench'}};
  return {
    title: 'Decoherence', subtitle: 'The last run before dawn', plural, list, PEOPLE,
    rooms: ['Storage', 'Phase bridge', 'Contrast', 'Last run'],

    // ---------- before the clock starts ----------
    ready: {
      from: 'Harbour Materials Lab, to the morning crew', time: '05:40',
      letter: [
        'Nok is on the first ferry with a thin film called R17. She has one booking left at the beamline, and she has to choose what to do with it.',
        'If neighbouring spins in the film point in opposite directions, she should look for that pattern. If they do not, a broad survey is safer. She is waiting for you to tell her.',
        'Our workstation ran out of memory on her question. The quantum simulator can run it, but its signal faded this morning and nobody knows why.'
      ],
      goal: 'Find out why the signal faded, run the model, and tell Nok what you saw.',
      play: 'Play the message', skip: 'Go straight to the desk', note: 'Ten people, five pairs, about 18 minutes.'
    },
    film: {
      title: 'A message from the harbour', skip: 'Skip the film', replay: 'Watch it again', captions: 'Captions', transcript: 'Read the transcript', missing: 'The film could not be played on this computer. This is what it says.', on: 'Captions on', off: 'Captions off', play: 'Play', pause: 'Pause', done: 'Go to the desk', close: 'Close',
      brief: 'Nok has one slot at the beamline. Does R17 favour opposite neighbours? Our forty-spin job exceeded the workstation\u2019s memory. The quantum simulator\u2019s signal has faded. Check the machine, run the model and send Nok your evidence before maintenance begins.',
      place: 'Harbour Materials Lab   05:40', tags: ['Bench recording, yesterday', 'Message from Dr Imani Qubit, 05:38', 'Call from the first ferry'],
      // [from, to, who, words]. The same table makes the captions, the .vtt file and the transcript.
      cues: [
        [6.6, 10.2, 'nokBench', 'Six weekends. I finally got one thin enough.'],
        [10.4, 13.8, 'nokBench', 'And now they\u2019ve given us one hour on the beamline.'],
        [14.6, 18.0, 'nokBench', 'We keep asking for a map of the whole thing.'],
        [18.2, 21.8, 'nokBench', 'What if we just ask what the neighbours do?'],
        [22.6, 26.6, 'imani', 'She was right. I asked the workstation to evolve forty spins.'],
        [26.8, 30.6, 'imani', 'It ran out of memory before the first step.'],
        [31.6, 34.8, 'imani', 'The quantum simulator can run our model.'],
        [35.0, 40.6, 'imani', 'But this morning the signal washed out. I don\u2019t trust the result yet.'],
        [41.6, 45.8, 'nok', 'Do I set up for alternating order, or take the broad survey?'],
        [46.0, 50.6, 'nok', 'Tell me what you saw. Even if you\u2019re unsure.'],
        [51.4, 56.8, 'imani', 'Maintenance takes the stage at six. You have twenty minutes once you take control.']
      ],
      scenes: [
        [0, 'Before dawn, a ferry crosses the harbour below the laboratory window. A pencil line marks the sill.'],
        [6, 'A recording from yesterday. Two gloved hands close a sample carrier and test its latch.'],
        [14, 'A pencil draws two arrows side by side, pointing in opposite directions.'],
        [22, 'On the workstation the two arrows become a lattice. It grows until a storage warning covers it.'],
        [31, 'Past the microwave rack stands the closed refrigerator. A clear trace on the monitor fades to a weak one.'],
        [41, 'A call from the ferry. Nok stands at the rail with the carrier on the seat beside her.'],
        [51, 'Back at the desk, a maintenance notice slides into the booking rail.'],
        [57, 'The title, Decoherence, over the desk where the crew will sit.']
      ]
    },
    armed: {
      head: 'The desk is yours', text: 'Give out the five packets first. When every pair has one, take control. The clock starts then, and it runs for twenty minutes.',
      go: 'Take control', replay: 'Watch the film again', transcript: 'Transcript'
    },

    // ---------- lines spoken over the picture, on the way from one place to the next ----------
    beats: {
      store: {who: 'imani', lines: ['The workstation is on your left. It did nothing wrong. It ran out of room.', 'Start there, and find out how much room we needed.']},
      predict: {who: 'imani', lines: ['The register is ready.', 'Before we trust the run, check whether the channels still agree.']},
      measure: {who: 'imani', lines: ['The signals agree at the rack.', 'This is another instrument. It watches one of the qubits. Look what happens after we wait.']},
      run: {who: 'nok', lines: ['I can see the pier.', 'Do the neighbours agree?']}
    },
    skip: 'Skip', next: 'Go on',
    // lines that pass over the picture while a machine is at work
    during: {isolate: 'The relay closes. The motor line is isolated again.', run: 'Prepare. Let the spins act on one another. Look. Then all of it again.'},

    // ---------- 1. storage ----------
    store: {
      room: 'Storage', story: 'Nok\u2019s forty-spin job is paused on the workstation. The rack beside it still holds the trace of a small job that ran last week.',
      head: 'Find the workstation\u2019s limit', ask: 'Work out how much memory each job needs. Then say which is the largest that fits, and what Nok\u2019s forty spins would take.',
      order: {title: 'Work order R17', lines: ['Model 40 interacting spins. Our solver stores 16 bytes per amplitude.', 'At 28 spins it uses 4 GiB. Every extra spin doubles that memory.', 'The rack has 16 GiB for the job. Leave everything else out of the sum.', '1 TiB equals 1,024 GiB.']},
      rail: 'Put each job on the memory it needs', job: n => `${n} spins`, tray: 'Not placed yet', stop: g => `${g} GiB`, move: 'Drag a job, or choose it and then choose a size. The arrow keys move it too.',
      limit: 'Largest job that fits', request: '40 spins would need', size: g => (g >= 1024 ? `${g / 1024} TiB` : `${g} GiB`),
      test: 'Test all the answers', testing: 'The rack is filling.',
      open: 'Place all five jobs and answer both questions first.',
      wrong: {sizes: 'Follow the change from one spin count to the next.', limit: 'A job may fill the rack exactly.', request: 'Count doublings from the last job that fits, then convert units.'},
      found: 'The workstation stops at 30 spins', foundText: 'One more spin and the job spills out of the rack. Nok\u2019s forty would need 16 TiB, which is more than a thousand racks like this one.',
      receipt: 'Memory receipt', fits: 'fits', spills: 'does not fit', line: 'The rack ends here, at 16 GiB', whatNow: 'Nok still needs an answer. What will you do?',
      small: 'Run a smaller model', smallSaid: 'Useful control. Nok needs the full 40-site model.', big: 'Prepare 40 simulator qubits'
    },
    recipe: {
      room: 'Storage', story: 'The quantum simulator does not store the state as a list of numbers. It holds it in forty real qubits, set out in five banks of eight.',
      head: 'Give all forty the same start', ask: 'Read Imani\u2019s recipe and choose the setting that matches it. Each one is shown on an example qubit first.',
      card: {title: 'Recipe', text: 'Start every site in an equal, in-phase combination of up and down.', by: 'Imani'},
      options: {up: ['All up', 'Every qubit simply points up.'], plus: ['Equal in phase', 'Up and down together, with the same sign.'], minus: ['Equal with opposite phase', 'Up and down together, with opposite signs.']},
      up: 'up', down: 'down', none: 'none', same: 'same sign', against: 'opposite sign', apply: 'Prepare all forty', open: 'Choose a setting first.',
      wrong: {up: 'This one has no down part. The recipe asks for both.', minus: 'Both parts are there in equal amounts, but the down part carries the opposite sign.'},
      found: 'Forty sites, ready', foundText: 'This was a rehearsal. Every measurement that counts will start again from a fresh register.', go: 'Follow the cable to the rack'
    },

    // ---------- 2. the phase bridge ----------
    predict: {
      room: 'Phase bridge', story: 'Five microwave channels drive the qubits. This rack compares them two at a time, so you can see whether they still march in step.',
      head: 'Before you touch a switch, say what you expect', ask: 'All five switches are at KEEP. Pairs A, B and E have the arrows you need. Will these two ports be bright or dark?',
      port: l => `Port ${l}`, between: (a, b) => `compares ${a} with ${b}`, bright: 'Bright', dark: 'Dark', rule: 'Two matching signals give a bright port. Two opposite signals give a dark one.',
      show: 'Show the reading', open: 'Say what you expect at both ports first.', as: 'As you expected', not: 'Not what you expected. Talk about why.', replay: 'Show it once more', shown: 'This is what the rack shows',
      shownText: 'Nothing here is marked. If a port surprised you, find out why before you go on.', go: 'Set the switches'
    },
    bridge: {
      room: 'Phase bridge', story: 'Last week every port matched the archive. This morning they do not.',
      head: 'Bring the ports back to the archive', ask: 'Each pair knows one arrow and one archived port. Agree on all five switches, then test them together. Channel A must also match the house signal, which points UP.',
      rules: ['KEEP passes the arrow on as it is. FLIP turns it round.', 'Each channel feeds two ports, so one switch changes two readings.'],
      keep: 'KEEP', flip: 'FLIP', unset: 'not set', channel: c => `Channel ${c}`, house: 'House signal', houseUp: 'UP', up: 'UP', down: 'DOWN', bright: 'BRIGHT', dark: 'DARK',
      test: 'Test complete bridge', open: 'Set all five switches first.', testing: 'The bridge is reading its ports one after another.',
      reading: 'Reading', now: 'This test', before: 'The test before', aHouse: 'A against the house', matches: 'MATCHES', opposite: 'OPPOSITE', stale: 'You have changed a switch since this reading.', none: 'Nothing has been tested yet.',
      wrong: {links: 'Trace which two readings share the channel you just changed.', house: 'The pairs agree. Which way is the whole rack facing relative to the house signal?'},
      found: 'The rack agrees with the archive', foundText: 'All five ports read as they did last week, and channel A faces the same way as the house.', go: 'Go to the qubit monitor'
    },

    // ---------- 3. the missing contrast ----------
    measure: {
      room: 'Contrast', story: 'The monitor starts a qubit off as a sideways arrow, waits, and looks again. The longer it waits, the less it sees.',
      head: 'Is the arrow turning, or is it fading?', ask: 'The X reading has nearly gone. One reading cannot tell you why. What else would you measure?',
      note: {title: 'Field note', text: ['X and Y are two views of the same sideways arrow. If it turns, one view can vanish while the arrow stays long.', 'When both views shrink towards zero the sideways signal is fading.', 'A separate excited-state test checks whether energy is being lost.']},
      y: 'Measure Y', yWhy: 'The same arrow, seen from the side', p: 'Test survival', pWhy: 'How much energy the qubit keeps', overlay: 'Show an arrow that only turns', overlayOff: 'Hide the turning arrow', took: 'Added to the log',
      axis: 'Wait in microseconds', live: 'Live reading', rows: {x: 'X', y: 'Y', p: 'Survival P1', length: 'Length'}, turnRows: {x: 'Turning X', y: 'Turning Y'}, old: {x: 'X before'},
      both: 'Now you have all three', bothText: 'Three readings over the same wait. Say aloud what each one does, and then what could cause it.', go: 'Explain the fault'
    },
    explain: {
      room: 'Contrast', head: 'Tell us what happened', ask: 'Pair C chooses the fault and pair D chooses what to do. Hear pair B and pair D\u2019s service record first. All three parts go in together.',
      parts: {fault: 'The fault is', evidence: 'We know because', action: 'So we should'},
      fault: {drift: 'a steady phase drift', loss: 'energy leaking out of the qubit', noise: 'random phase noise, different in every run'},
      evidence: {xonly: 'X became small', joint: 'X shrinks, Y stays near zero and P1 hardly moves', drop: 'P1 falls quickly'},
      action: {retune: 'retune the phase', cool: 'cool the refrigerator further', isolate: 'restore isolation on the motor line'},
      choose: 'choose', commit: 'Commit all three', open: 'Fill in all three parts first.', same: 'You have tried exactly this already. Change one part.',
      wrong: 'Which trace would your explanation change?', retune: 'The arrow turned. It is as short as it was before.', cool: 'The temperature log is flat. It has not moved since 05:31.',
      wall: 'Service log on the wall', wallLines: [['05:31', 'temperature steady'], ['05:32', 'motor on, bypass opened'], ['05:33', 'rack fringe clear, qubit contrast poor']]
    },
    fresh: {
      room: 'Contrast', head: 'Line isolated', ask: 'Earlier data still failed. Prepare a fresh test.', need: 'To pass, the arrow must keep a length of 0.75 or more after 40 microseconds, and survival must stay at 0.90 or more.',
      prepare: 'Prepare the qubit again', prepared: 'Prepared afresh', test: 'Run the fresh test', open: 'The qubit still carries the failed run. Prepare it again first.', testing: 'Waiting, then looking. Again and again.',
      found: 'The arrow stays long', foundText: 'After 40 microseconds its length is 0.82 and survival is 0.96. The faint line is this morning\u2019s failed run, and it stays in the log.', go: 'Take the strip to the sample reader'
    },

    // ---------- 4. the last run ----------
    run: {
      room: 'Last run', story: 'The same desk, the same question. The storage warning is still lit on the left.', head: 'Now ask Nok\u2019s question', ask: 'Do neighbouring spins in the R17 model tend to point in opposite directions? Everything you checked was for this.',
      checks: ['40 sites ready', 'Phase reference verified', 'Fresh test passed'], go: 'Run R17', running: 'Prepare. Let the spins act on one another. Look. Then all of it again.', aboutRun: 'Each run gives one answer, so we take five.'
    },
    count: {
      room: 'Last run', head: 'Count where neighbours differ', ask: 'Each pair reads the strip with its own letter. Count the gaps where the two sides point different ways. Stop at the last site.',
      key: 'Up and down arrows', strip: p => `Shot ${p}`, text: s => [...s].join(' '), count: 'Changes', less: p => `Fewer changes for ${p}`, more: p => `More changes for ${p}`, unset: 'not counted', total: 'Total', of: n => `out of ${n}`,
      rule: {title: 'Nok\u2019s booking rule', rows: [['0 to 10', 'Same-direction scan'], ['11 to 24', 'Broad survey'], ['25 to 35', 'Alternating-order scan']], quote: 'Ask what the neighbours do.'},
      booking: 'We recommend', bookings: {same: 'Same-direction scan', broad: 'Broad survey', alternating: 'Alternating-order scan'}, sign: 'Sign report', open: 'Fill in five counts and choose a booking first.',
      wrong: {rows: 'Compare adjacent gaps. Eight sites give seven comparisons.', booking: 'Read Nok\u2019s booking rule against your total.'}
    },

    // ---------- the end ----------
    ending: {
      strip: (n, of, b) => `R17   ${n} of ${of}   ${b} recommended`, who: 'nok',
      lines: ['Twenty-nine out of thirty-five. I\u2019ll start with the alternating scan.', 'Thanks for checking the instrument first.'],
      caption: 'A prediction sent. An experiment still to do.', head: 'Your report has reached Nok', late: 'Training report completed after docking',
      text: 'She has the alternating-order scan set up and the carrier in her hands. You gave her a reason to choose it, and you checked the machine before you believed it.',
      lateText: 'Nok has taken the broad survey. Your report still tells her what to look for in the data.', rehearsal: 'Rehearsal. This run was not scored.',
      evidence: 'View evidence', debrief: 'Debrief', print: 'Print the report', again: 'New crew'
    },
    timeout: {
      who: 'nok', lines: ['We\u2019ve docked. I\u2019ll take the broad survey.', 'Send the data when you\u2019re ready.'], head: 'The ferry has docked', text: 'Nok has had to choose without you. The sample is safe, and everything you found is saved. Would you like to finish the report for her?',
      practice: 'Continue in practice', close: 'Close session', closed: 'Session closed', closedText: 'Your evidence stays in the log until the next crew begins.'
    },
    debrief: {
      head: 'What did we learn?', stats: {time: 'Time used', tests: 'Tests', hints: 'Hints'},
      cards: [
        ['What broke first?', ['Every spin we added doubled the list of numbers our solver keeps. Thirty filled the rack. Forty would have needed 16 TiB.', 'That is a limit of this solver. Cleverer classical methods can handle some models, and the simple state you prepared is itself easy to store. The room was needed for what the spins do to one another afterwards.']],
        ['A turning signal, or a fading one?', ['X alone could not tell you. With Y beside it you saw that the arrow was not turning away. It was getting shorter, because its phase came out differently in every run.', 'That is decoherence. No single rotation could have mended it. You had to quiet the line, and then prepare the qubit again.']],
        ['What could we tell Nok?', ['In 29 of 35 gaps the two neighbours pointed opposite ways. You never needed the whole state for that. You needed a pattern you could count.', 'Five short records are a hint about a model. They do not prove what the real film does, and that is why Nok is still going to the beamline.']]
      ],
      contract: 'This is a teaching simulation with prepared, made-up data. It does not show that a quantum computer is faster, and it says nothing about a real material. The minutes on the clock were your booking. The coherence you measured lasts millionths of a second.',
      last: 'What would you measure next?', back: 'Back to the report'
    },

    // ---------- the evidence drawer ----------
    evidence: {
      open: 'Evidence', title: 'Evidence', close: 'Back to the lab', tabs: {found: 'What we have found', papers: 'Our papers', said: 'What was said'}, none: 'Nothing yet. What you test will be kept here.',
      papersNote: 'The same pages as the printed packets. Open only the section you have been asked to open.', pair: p => `Pair ${p}`, fold: f => `Section ${f}`,
      tries: n => plural(n, 'test', 'tests'), headings: {store: 'Memory receipt', small: 'Smaller model', recipe: 'Register', bridge: 'Phase bridge', contrast: 'Qubit monitor', repair: 'Repair', report: 'Report to Nok'},
      smallText: '28 spins ran to the end on the workstation. Nok needs the full 40-site model.', recipeText: '40 sites prepared, up and down in equal parts and in phase.', repairText: 'Motor line isolated. Earlier data still failed.', bridgeText: (n, house) => `${n} of 5 ports matched the archive. Channel A ${house ? 'matched' : 'was opposite to'} the house.`,
      closest: 'Every test you made is listed, the newest first.', print: 'Print this page'
    },

    // ---------- hints: three for each step, and after those a report on how far the crew has come ----------
    // Tier 1 is another way to look. Tier 2 is a true story. Tier 3 is a sharper nudge.
    hints: {
      ui: {
        title: 'Crew hint', step: 'You are here', intro: 'Hints are free, and they do not count against you. Each one is a little sharper than the last.', take: 'Take a hint', another: 'Take another hint', whereNow: 'Where do we stand?', back: 'Back to the lab',
        progressHead: 'Where you stand', spent: 'Those are all the hints for this step. The button now tells you how far you have come in it.', when: s => `Checked with ${s} left.`, late: 'Checked in practice.', next: 'You have finished this step. Read the result together, then go on.', over: 'There is nothing left to solve. Well done.', idle: 'A hint is ready'
      },
      steps: {
        store: {name: 'Where the workstation stops', tiers: [
          'What changes each time you add one spin? Say it aloud for 28, and then for 29.',
          'In 2002 a school student in California folded one long strip of paper in half twelve times. The first folds were easy. Each fold doubles what the one before it made, and by the end the strip had to be more than a kilometre long. Your jobs grow the same way.',
          'Exactly filling the rack is allowed. Start from 16 GiB at 30. Ten more doublings multiply that by 1,024.'
        ]},
        recipe: {name: 'The recipe for forty qubits', tiers: [
          'The recipe asks for two things. One is how much of up and how much of down. The other is whether the two have the same sign.',
          'In the 1930s an inventor named Paul Lueg patented a way to silence a sound with a second sound. The second was exactly as loud as the first. Only its phase was turned round. Equal is not the same as in phase.',
          'Look at the two bars on each card. You want them the same height, and on the same side of the line.'
        ]},
        predict: {name: 'What two ports will show', tiers: [
          'KEEP changes nothing. Ask A and B to hold up their arrows side by side. Then ask E and A.',
          'In 1803 Thomas Young held a thin card in a beam of sunlight, so that light passed on both sides of it. Where the two halves arrived in step he saw bright bands. Where they arrived out of step he saw dark ones. When he covered one side, the bands were gone.',
          'Same direction gives bright. Opposite directions give dark. Nothing here is marked, so say what you think and look.'
        ]},
        bridge: {name: 'Five switches, tested together', tiers: [
          'Which channel has an absolute direction?',
          'In 1802 William Lambton measured one straight line on the ground near Madras. The whole great survey of India was carried on from that line, one triangle at a time. The house signal is your line. Write A as UP. Then carry each bright or dark relation round the ring.',
          'A is UP, B and C are DOWN. Derive D and E before comparing to the source cards.'
        ]},
        measure: {name: 'What else to measure', tiers: [
          'Could X disappear while the arrow is still long?',
          'The star Algol loses most of its light every three days. In 1783 John Goodricke, who was eighteen, suggested that the star was not failing. Something was passing in front of it. One reading going down can have more than one cause.',
          'Two readings are left to take. Y looks at the same arrow from the side. The survival test asks whether the qubit is losing energy. You need both.'
        ]},
        explain: {name: 'The fault, the evidence and the repair', tiers: [
          'Take the three faults one at a time. If the arrow were only turning, what would Y have done? If energy were leaking away, what would P1 have done?',
          'In 1964 two radio astronomers in New Jersey heard a hiss they could not explain. They checked the wiring, turned the antenna and moved out a pair of pigeons. Each time they asked what would change if that were the cause. Compare Y and the survival reading. Which service event occurred at the same time?',
          'If every run ends with its arrow pointing somewhere else, the average is short, although each arrow is long. Pair D\u2019s page says what was opened at 05:32. Try the isolation relay.'
        ]},
        fresh: {name: 'A fresh test', tiers: [
          'You repaired the line. Can that change a reading you took before the repair?',
          'When astronauts corrected the Hubble telescope in December 1993, the old photographs stayed blurred. The astronomers pointed it at the same galaxy and took a new one.',
          'A repaired line needs a new preparation. Prepare first, and then run the test.'
        ]},
        run: {name: 'Nok\u2019s question', tiers: ['You prepared the register, brought the channels into step and passed a fresh test. There is nothing left to repair. Run R17.']},
        count: {name: 'Neighbours that differ', tiers: [
          'Are you counting arrows or gaps?',
          'Two thousand years ago Vitruvius complained about builders who confused columns with the spaces between them. Eight columns have only seven spaces. Score U U D U aloud. The first pair agrees, so it scores nothing.',
          'The five shots have 35 gaps. Compare your sum with the range beginning at 25.'
        ]}
      },
      // The red warning speaks only about an answer that the crew has already tested and not changed since.
      warn: {
        sizes: (n, given) => [`The memory for ${n} spins was wrong in your last test.`, given ? 'The work order tells you that one outright.' : 'Follow the change from one spin count to the next.'],
        limit: () => ['The largest job that fits was wrong in your last test.', 'A job may fill the rack exactly.'],
        request: () => ['The memory for 40 spins was wrong in your last test.', 'Count doublings from the last job that fits, then convert units.'],
        recipe: {up: ['There is no down part in this setting.', 'The recipe asks for up and down in equal amounts.'], minus: ['The down part has the opposite sign.', 'In phase means that both parts have the same sign.']},
        link: (l, n) => [n > 1 ? `${n} ports were wrong in your last test. The first is ${l}.` : `Port ${l} was wrong in your last test.`, 'Trace which two readings share the channel you just changed.'],
        house: () => ['Channel A faces the wrong way.', 'The pairs agree. Which way is the whole rack facing relative to the house signal?'],
        case: {
          drift: ['A steady drift does not fit the traces.', 'It would turn the arrow. What would Y have to do then?'], loss: ['Energy loss does not fit the traces.', 'It would pull P1 down. How far did P1 really fall?'],
          xonly: ['X alone is not enough evidence.', 'X also becomes small when an arrow only turns away.'], drop: ['P1 did not fall quickly.', 'Read the survival row again, from 0 to 40.'],
          retune: ['Retuning will not mend this.', 'It turns the arrow. Does turning a short arrow make it longer?'], cool: ['Cooling will not mend this.', 'The temperature was steady all along. What else happened in that minute?']
        },
        row: (p, way) => [`Shot ${p} was miscounted in your last report.`, way === 'same' ? 'You may have counted the gaps that match. Nok wants the gaps where the two sides differ.' : 'Compare adjacent gaps. Eight sites give seven comparisons.'],
        booking: () => ['The five counts are right, but the booking does not follow from them.', 'Read Nok\u2019s booking rule against your total.']
      },
      // Where the crew stands inside its step, from ENGINE.progress.
      progress: {
        store: p => [p.placed === 5 ? 'All five jobs have a place.' : p.placed ? `${plural(p.placed, 'job has', 'jobs have')} a place, and ${5 - p.placed} still ${p.placed === 4 ? 'waits' : 'wait'}.` : 'No job has a place yet. The work order gives you the first one.', p.limit && p.request ? 'Both questions are answered.' : p.limit || p.request ? 'One of the two questions is still open.' : 'Both questions below them are still open.', p.best === 'limit' ? 'Your last test found all five sizes right.' : p.best === 'request' ? 'Your last test found the five sizes and the largest job right. Only the forty spins were wrong.' : p.tests ? 'Your last test stopped at the sizes.' : ''],
        recipe: p => [p.tried ? `You have tried ${plural(p.tried, 'setting', 'settings')} out of three.` : 'You have not prepared the register yet.', 'Compare each example with the two things that the recipe asks for.'],
        predict: p => [p.said === 2 ? 'You have an answer for both ports. Press the button and see.' : p.said ? 'You have an answer for one of the two ports.' : 'Neither port has an answer yet. Pairs A, B and E have what you need.'],
        bridge: p => [p.set.length === 5 ? 'All five switches are set.' : p.set.length ? `${list(p.open)} ${p.open.length === 1 ? 'has' : 'have'} no setting yet.` : 'No switch is set yet.', p.tests ? `You have tested the bridge ${p.tests === 1 ? 'once' : p.tests === 2 ? 'twice' : p.tests + ' times'}. Last time ${p.agree} of 5 ports matched the archive, and channel A ${p.house ? 'matched the house' : 'did not match the house'}.` : 'You have not tested the bridge yet.'],
        measure: p => [p.y && p.p ? 'You have all three readings.' : p.y ? 'You have X and Y. The survival test is still to do.' : p.p ? 'You have X and survival. Y is still to do.' : 'You have X, and two readings are still to do.'],
        explain: p => [p.parts.length === 3 ? 'All three parts are filled in.' : p.parts.length ? `${plural(p.parts.length, 'part is', 'parts are')} filled in, out of three.` : 'None of the three parts is filled in yet.', p.tries ? `You have committed ${plural(p.tries, 'explanation', 'explanations')} so far. The traces are the same as before, so hold each part against all three of them.` : 'Hold each part against all three traces before you commit.'],
        fresh: p => [p.prepared ? 'The line is isolated and the qubit is prepared. Only the test itself is left.' : 'The line is isolated. The qubit still has to be prepared again.'],
        run: () => ['Every check has passed. The run is waiting for you.'],
        count: p => [p.rows === 5 ? `All five shots are counted, and your total is ${p.total}.` : p.rows ? `${plural(p.rows, 'shot is', 'shots are')} counted. ${list(p.open)} ${p.open.length === 1 ? 'is' : 'are'} missing.` : 'No shot is counted yet. Each pair has one to read.', p.booking ? 'You have chosen a booking.' : 'No booking is chosen yet.', p.tries ? `You have tried to sign ${p.tries === 1 ? 'once' : p.tries === 2 ? 'twice' : p.tries + ' times'}.` : '']
      }
    },

    // ---------- the bar, the clock and the facilitator's menu ----------
    hud: {hint: 'Hint', evidence: 'Evidence', host: 'Host', practice: 'Practice', rehearsal: 'Rehearsal', paused: 'Paused', locked: 'not open yet', five: 'Five minutes left. Maintenance is on its way.', one: 'One minute left. Sign what you can support.'},
    host: {
      title: 'For the facilitator', paused: 'The clock is stopped', pausedText: 'Nothing changes until you resume.', running: 'The clock is running', idle: 'The clock has not started', pause: 'Stop the clock', resume: 'Resume', back: 'Back to the lab',
      sound: 'Sound', master: 'All sound', room: 'Room and machines', speech: 'Voices', captions: 'Captions over the picture', on: 'on', off: 'off', reset: 'Hold to reset for a new crew', keep: 'Keep holding', sure: 'All evidence of this crew will be cleared.', sureYes: 'Clear it and start again', sureNo: 'Keep this session',
      save: 'Save a checkpoint', load: 'Load a checkpoint', loaded: 'The checkpoint is open. The clock is stopped.', badFile: 'That file is not a checkpoint of this game.', noStore: 'This browser is not saving progress. If the page closes, the session is lost. Save a checkpoint now and then.'
    },
    alt: {
      desk: 'A harbour laboratory before dawn. A workstation on the left, a closed refrigerator behind a glass screen, a rack of microwave channels on the right, and the first ferry in the window.',
      store: 'The classical workstation and the memory rack beside it.', recipe: 'An example qubit in a glass sphere, and the panel of forty sites behind it.', bridge: 'The microwave rack with five levers and five ports.', monitor: 'The qubit monitor, a glass sphere with an arrow in it, and the relay of the motor line.',
      reader: 'An amber crystal in its reader on the bench.', ferry: 'Nok at the rail of the ferry, with the sample carrier on the seat.'
    },

    // ---------- the five packets, as printed ----------
    packets: {
      welcome: {title: 'Harbour Materials Lab', sub: 'Incoming crew', text: [
        'Nok has one booking left. Find out whether nearby spins in the R17 model tend to point in opposite directions. Check the instrument before you trust it.',
        'Form pairs A through E. One person reads and one records. Swap after the phase bridge. Take turns at the console. Only open the section named on screen. All evidence stays available in the log. You can ask for a hint at any time.',
        'No outside knowledge needed. Handle only the packets, pencil, keyboard and mouse. The archive token stays with the facilitator until the report is signed.']},
      cover: 'When you are ready, tell another pair what you expect to see and why.',
      folds: {
        I: {title: 'Storage order', step: ['store', 'recipe']}, II: {title: 'Phase bridge', step: ['predict', 'bridge']}, III: {title: 'Service record', step: ['measure', 'explain', 'fresh']}, IV: {title: 'Nok\u2019s field note', step: ['run', 'count']}
      },
      I: job => [`Your test job has ${job} spins. At 28 spins the dense solver needs 4 GiB. Double for each added spin. Circle your predicted requirement in GiB.`, 'Does it fit within 16 GiB?', 'Compare your result with the next pair. How many doublings remain between the largest fitting job and 40?'],
      II: (signal, link, target) => [`Your source points ${signal}. Your archived comparison ${link} reads ${target}.`, 'KEEP preserves direction. FLIP reverses direction. Matching directions give BRIGHT. Opposite directions give DARK. The house signal points UP and A must match it.'],
      III: ['What observation supports your explanation?', 'What would contradict it?', 'Tell the console team before they commit.'],
      IV: ['Read only the shot labelled with your pair. Write U or D in eight boxes. Mark a change in each gap where the two sides differ. Leave matching gaps blank. Stop at the last site.', 'My number of changes, out of seven.', 'Add all five counts. Choose a same-direction scan for 0 to 10, a broad survey for 11 to 24, or an alternating-order scan for 25 to 35.', 'Ask what the neighbours do.'],
      practice: ['U U D U', 'This practice row has two changes.'],
      pairs: {
        A: {job: 28, signal: 'DOWN', link: 'AB', target: 'DARK', note: 'If the arrow merely turns, its shadow on X can disappear while its shadow on Y grows. Ask for Y.'},
        B: {job: 29, signal: 'DOWN', link: 'BC', target: 'BRIGHT', note: 'An excited test qubit quickly returning to its ground state would cause P1 to fall sharply. Ask for the survival test.'},
        C: {job: 30, signal: 'UP', link: 'CD', target: 'DARK', note: 'Unpredictable phase changes from run to run can wash out the average arrow even while the excited population barely changes.'},
        D: {job: 31, signal: 'DOWN', link: 'DE', target: 'BRIGHT', note: '05:31 temperature steady. 05:32 service motor on. Motor-line isolation bypass opened. 05:33 reference fringe still clear at the rack. Qubit contrast poor.'},
        E: {job: 32, signal: 'UP', link: 'EA', target: 'BRIGHT', note: 'Acceptance at 40 microseconds requires sideways length at least 0.75 and excited survival at least 0.90. After any repair discard the failed run and prepare again.'}
      }
    }
  };
})();
if (typeof module !== 'undefined') module.exports = CONTENT;
