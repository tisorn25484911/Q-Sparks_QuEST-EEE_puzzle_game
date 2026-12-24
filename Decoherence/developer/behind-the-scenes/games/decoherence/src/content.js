// Decoherence, every word a player reads. British English, sentence case, no middle dots, no long dashes, no Greek.
// Write short plain sentences that sound like a person telling a story. A sentence that wants a semicolon or a colon is usually
// two sentences. Say what the crew is trying to find out before saying what to press. Nothing here may give an answer away.
// One name for one thing, on the page, in the room and on paper: workstation, rack, quantum simulator, qubit, phase bridge,
// channel (A to E), port (AB to EA), house signal, qubit monitor, X, Y, survival, motor line, bypass, strip, change, report.
// The printed crew kit is made from CONTENT.packets, so the paper and the evidence drawer always say the same thing.
'use strict';
const CONTENT = (() => {
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
  const PEOPLE = {imani: {name: 'Imani'}, nok: {name: 'Nok'}};
  return {
    title: 'Decoherence', subtitle: 'The last run before dawn', plural, list, PEOPLE,
    rooms: ['Workstation', 'Phase bridge', 'Qubit monitor', 'Last run'],

    // ---------- before the clock starts ----------
    ready: {
      to: 'To the morning crew', time: '05:40',
      letter: [
        'Good morning. The lab is yours until six, when the cold is switched off.',
        'My student Nok is on the first ferry with a magnetic film thinner than a soap bubble. It took her six weekends to make. She has one hour on the beamline to test it, and she must choose what to look for.',
        'Every atom in the film is a tiny magnet, called a spin, that points up or down. If neighbours mostly point opposite ways, she should scan for that pattern. If they do not, a broad survey is safer.',
        'My workstation ran out of memory on the question. The quantum simulator can answer it, but its signal faded this morning and I do not trust it.'
      ],
      goal: 'Find out why the signal faded, run the model, and tell Nok what you saw before her ferry docks.', by: 'Imani', role: 'Dr Imani Qubit, at the beamline',
      go: 'Take control', note: 'Give out the five packets first. The clock starts when you take control, and it runs for twenty minutes.'
    },

    // ---------- on the way from one place to the next ----------
    // Each line has somebody who says it and, on the ferry, something to look at: her face, or what she sees.
    beats: {
      store: [
        {who: 'nok', see: 'shore', line: 'Hello? I can see your window from the water.'},
        {who: 'nok', see: 'face', line: 'I get one hour, and I have to choose. Do the neighbours point opposite ways?'},
        {who: 'imani', line: 'The workstation gave up on her question. Start there, and find out how far it can go.'}],
      predict: [
        {who: 'imani', line: 'Good. They are all ready.'},
        {who: 'imani', line: 'Now look at the five channels that steer them. They should still be in step.'}],
      measure: [
        {who: 'imani', line: 'So the channels are fine. Something goes wrong after that.'},
        {who: 'imani', line: 'Watch a single qubit, and see what happens while it waits.'}],
      run: [
        {who: 'nok', see: 'dock', line: 'I can see the pier.'},
        {who: 'nok', see: 'face', line: 'Do the neighbours point opposite ways?'}]
    },
    skip: 'Skip', next: 'Go on', prev: 'Back', close: 'Close',
    // lines that pass over the picture while a machine is at work
    during: {isolate: 'The bypass closes. The motor line is quiet again.', run: 'Prepare all forty. Let them act on one another. Look. Then do it all again.'},

    // ---------- 1. the workstation ----------
    store: {
      room: 'The workstation', story: 'Nok\u2019s model has forty spins. To follow them, the workstation writes down one number for every pattern they could make. Each extra spin doubles the patterns, and last night it ran out of memory.',
      head: 'How far can the workstation go?', ask: 'Put each job on the memory it needs. Then say which is the largest that fits, and what Nok\u2019s forty spins would take.',
      order: {title: 'Work order R17', lines: ['A job of 28 spins takes 4 GiB of memory.', 'Every extra spin doubles that.', 'The rack has 16 GiB for one job.', '1 TiB is 1,024 GiB.']},
      rail: 'Drag each job to the memory it needs.', job: n => `${n} spins`, tray: 'Not placed yet', stop: g => `${g} GiB`, move: 'Drag a job, or choose it and then choose a size. The arrow keys move it too.',
      limit: 'Largest job that fits, in spins', request: 'Forty spins would need', size: g => (g >= 1024 ? `${g / 1024} TiB` : `${g} GiB`),
      test: 'Test all the answers', testing: 'The rack is filling.',
      open: 'Place all five jobs and answer both questions first.',
      wrong: {sizes: 'Follow the change from one spin count to the next.', limit: 'A job may fill the rack exactly.', request: 'Count doublings from the last job that fits, then convert units.'},
      found: 'The workstation stops at 30 spins', foundText: 'One more spin and the job spills out of the rack. Nok\u2019s forty would need 16 TiB, and that is more than a thousand racks like this one.',
      receipt: 'Memory receipt', fits: 'fits', spills: 'does not fit', line: 'The rack ends here, at 16 GiB', whatNow: 'Nok still needs an answer. What will you do?',
      small: 'Run a smaller model', smallSaid: 'A useful check, but Nok needs all forty.', big: 'Use the quantum simulator'
    },
    recipe: {
      room: 'The quantum simulator', story: 'The simulator keeps no list of numbers. It has forty real qubits in the cold, one for each of Nok\u2019s spins. A qubit can be up, or down, or both at once.',
      head: 'Give all forty the same start', ask: 'Read Imani\u2019s recipe and choose the setting that matches it. The glass sphere shows your choice on one qubit.',
      card: {title: 'Recipe', text: 'Start every qubit with equal parts of up and down, in phase.', by: 'Imani'},
      options: {up: ['All up', 'There is only the up part.'], plus: ['Equal in phase', 'Up and down in equal parts, with the same sign.'], minus: ['Equal with opposite phase', 'Up and down in equal parts, with opposite signs.']},
      up: 'up', down: 'down', none: 'none', same: 'same sign', against: 'opposite sign', apply: 'Prepare all forty', open: 'Choose a setting first.',
      wrong: {up: 'This one has no down part. The recipe asks for both.', minus: 'The two parts are equal, but the down part has the opposite sign.'},
      found: 'All forty are ready', foundText: 'This was a rehearsal. When you run the model, every run will start from forty fresh qubits.', go: 'Follow the cable to the phase bridge'
    },

    // ---------- 2. the phase bridge ----------
    predict: {
      room: 'The phase bridge', story: 'Five microwave channels, A to E, steer the qubits. Each one carries a wave, and an arrow shows its phase, up or down. The bridge adds two channels at a time. In step, they light a port. Out of step, they cancel.',
      head: 'What will these two ports show?', ask: 'Every switch is at KEEP. Pairs A, B and E hold the arrows you need. Say what you expect before you look.',
      port: l => `Port ${l}`, between: (a, b) => `adds ${a} and ${b}`, bright: 'Bright', dark: 'Dark', rule: 'Two arrows the same way make a bright port. Two arrows opposite ways make a dark one.',
      show: 'Show the reading', open: 'Say what you expect at both ports first.', as: 'As you expected.', not: 'Not what you expected. Talk about why.', replay: 'Show it once more', shown: 'This is what the bridge shows',
      shownText: 'Nobody is keeping score here. If a port surprised you, find out why before you go on.', go: 'Set the switches'
    },
    bridge: {
      room: 'The phase bridge', story: 'Last week everything worked, and each pair wrote down what one port showed. This morning the ports show something else.',
      head: 'Put the channels back in step', ask: 'Each pair knows one arrow and one port from last week. Agree on all five switches, then test them together. Channel A must also match the house signal, which points UP.',
      rules: ['KEEP lets the arrow through as it is. FLIP turns it round.', 'Each channel feeds two ports, so one switch changes two readings.'],
      keep: 'KEEP', flip: 'FLIP', unset: 'not set', channel: c => `Channel ${c}`, house: 'House signal', houseUp: 'UP', up: 'UP', down: 'DOWN', bright: 'BRIGHT', dark: 'DARK',
      test: 'Test the whole bridge', open: 'Set all five switches first.', testing: 'The bridge is reading its ports one after another.',
      reading: 'Port', now: 'This test', before: 'The test before', aHouse: 'A and the house', matches: 'MATCH', opposite: 'OPPOSITE', stale: 'You have changed a switch since this reading.', none: 'Nothing has been tested yet.',
      wrong: {links: 'Trace which two readings share the channel you just changed.', house: 'The pairs agree. Which way is the whole rack facing relative to the house signal?'},
      found: 'All five channels are in step', foundText: 'Every port shows what it showed last week, and channel A matches the house signal. So this is not why the signal faded.', go: 'Go to the qubit monitor'
    },

    // ---------- 3. the qubit monitor ----------
    measure: {
      room: 'The qubit monitor', story: 'This screen watches one qubit. It starts the qubit as a sideways arrow, waits, and looks. It does that hundreds of times and shows the average.',
      head: 'Is the arrow turning, or is it fading?', ask: 'After 40 microseconds the X reading has almost gone. One reading cannot tell you why. What else would you measure?',
      note: {title: 'Field note', text: ['X and Y are two views of the same sideways arrow. If it only turns, one view can vanish while the other grows.', 'If both views shrink, the arrow itself is fading.', 'Survival is a separate test. It shows whether the qubit is losing energy.']},
      y: 'Measure Y', yWhy: 'The same arrow, seen from the side', p: 'Test survival', pWhy: 'Does the qubit keep its energy?', overlay: 'Show an arrow that only turns', overlayOff: 'Hide the turning arrow', took: 'Added to the log.',
      axis: 'Wait in microseconds', live: 'Live reading', rows: {x: 'X', y: 'Y', p: 'Survival', length: 'Length'}, turnRows: {x: 'X, turning', y: 'Y, turning'}, old: {x: 'X before'},
      both: 'Now you have all three readings', bothText: 'Say aloud what each one does while the qubit waits. Then ask what could cause that.', go: 'Explain the fault'
    },
    explain: {
      room: 'The qubit monitor', head: 'What went wrong?', ask: 'Pair C names the fault and pair D chooses the repair. Let pairs B and D read out their notes first. All three parts go in together.',
      parts: {fault: 'The fault is', evidence: 'We know because', action: 'So we should'},
      fault: {drift: 'a steady drift that turns the phase', loss: 'energy leaking out of the qubit', noise: 'random phase noise, different in every run'},
      evidence: {xonly: 'X became small', joint: 'X shrinks, Y stays near zero and survival hardly moves', drop: 'survival falls quickly'},
      action: {retune: 'retune the phase', cool: 'make the refrigerator colder', isolate: 'close the bypass on the motor line'},
      choose: 'choose', commit: 'Commit all three', open: 'Fill in all three parts first.', same: 'You have tried exactly this already. Change one part.',
      wrong: 'Which trace would your explanation change?', retune: 'The arrow turned. It is as short as it was before.', cool: 'The temperature has not moved since 05:31.',
      wall: 'Service log', wallLines: [['05:31', 'temperature steady'], ['05:32', 'motor on, bypass opened'], ['05:33', 'all ports at the bridge clear, qubit signal weak']]
    },
    fresh: {
      room: 'The qubit monitor', head: 'The bypass is closed', ask: 'The readings you already have are still bad. A repair cannot change them. Prepare the qubit again and take new ones.', need: 'To pass, the arrow must still be 0.75 long or more after 40 microseconds, and survival must be 0.90 or more.',
      prepare: 'Prepare the qubit again', prepared: 'Prepared', test: 'Run the fresh test', open: 'This qubit still carries the failed run. Prepare it again first.', testing: 'Waiting, then looking. Again and again.',
      found: 'The arrow stays long', foundText: 'After 40 microseconds it is still 0.82 long, and survival is 0.96. The faint line is the failed run from this morning. It stays in the log.', go: 'Go back to Nok\u2019s question'
    },

    // ---------- 4. the last run ----------
    run: {
      room: 'The last run', story: 'You are back where you started. The workstation still shows its warning, but the simulator is ready.', head: 'Now ask Nok\u2019s question', ask: 'In the model of her film, do neighbours point opposite ways? Each run gives one answer, so take five.',
      checks: ['Forty qubits ready', 'Channels in step', 'Fresh test passed'], go: 'Run the model'
    },
    count: {
      room: 'The last run', story: 'Five runs, five strips of paper. The amber crystal beside them will keep your report once you sign it.', head: 'Count where neighbours differ', ask: 'Each pair reads the strip with its own letter. Count the gaps where the two sides point different ways. Stop at the last arrow.',
      key: 'Up and down arrows', strip: p => `Strip ${p}`, text: s => [...s].join(' '), count: 'Changes', less: p => `Fewer changes for ${p}`, more: p => `More changes for ${p}`, unset: 'not counted', total: 'Total', of: n => `out of ${n}`,
      rule: {title: 'Nok\u2019s booking rule', rows: [['0 to 10', 'Same-direction scan'], ['11 to 24', 'Broad survey'], ['25 to 35', 'Alternating scan']], quote: 'Ask what the neighbours do.'},
      booking: 'We recommend', bookings: {same: 'Same-direction scan', broad: 'Broad survey', alternating: 'Alternating scan'}, sign: 'Sign the report', open: 'Fill in five counts and choose a booking first.',
      wrong: {rows: 'Compare adjacent gaps. Eight sites give seven comparisons.', booking: 'Read Nok\u2019s booking rule against your total.'}
    },

    // ---------- the end ----------
    ending: {
      strip: (n, of, b) => `R17   ${n} of ${of}   ${b} recommended`, who: 'nok',
      lines: ['Twenty-nine out of thirty-five. I\u2019ll start with the alternating scan.', 'Thanks for checking the instrument first.'],
      caption: 'A prediction sent. An experiment still to do.', head: 'Your report has reached Nok', late: 'Training report completed after docking',
      text: 'She will scan for the alternating pattern as soon as the beamline opens. You gave her a reason to choose it, and you checked the machine before you believed it.',
      lateText: 'Nok had already chosen the broad survey. Your report still tells her what to look for in the data.', rehearsal: 'Rehearsal. This run was not scored.',
      reply: ['I can see your window from the pier.', 'The sun is on it. Thank you.'], lateReply: ['It is in my notebook now.', 'I know what to look for. Thank you.'],
      debrief: 'Debrief', print: 'Print the report'
    },
    timeout: {
      who: 'nok', lines: ['We\u2019ve docked. I\u2019ll take the broad survey.', 'Send the data when you\u2019re ready.'], head: 'The ferry has docked', text: 'Nok had to choose without you. Her film is safe, and so is everything you found. Would you like to finish the report for her?',
      far: 'How far you came', done: 'done', begun: 'begun', todo: 'still to do',
      practice: 'Continue in practice', close: 'Close session', closed: 'Session closed', closedText: 'Your evidence stays in the log until the next crew begins.'
    },
    debrief: {
      head: 'What did we learn?', at: (i, n) => `${i} of ${n}`, stats: {time: 'Time used', tests: 'Tests', hints: 'Hints'},
      cards: [
        ['What broke first?', ['The workstation keeps one number for every pattern of spins, and each new spin doubles the patterns. Thirty spins filled the rack. Forty would need 16 TiB.', 'That is a limit of this way of storing them. Cleverer programs can handle some models, and the simple start you prepared is easy to store. What fills the memory is what the spins do to one another afterwards.']],
        ['A turning signal, or a fading one?', ['X alone could not tell you. With Y beside it you saw that the arrow was not turning away. It was getting shorter, because its phase came out differently in every run.', 'That is decoherence. Turning the arrow back could not mend it. You had to quiet the line, and then start again with a fresh qubit.']],
        ['What could we tell Nok?', ['In 29 of 35 gaps the neighbours pointed opposite ways. You never needed to know everything about forty spins. You needed one pattern that you could count.', 'Five short strips are a hint about a model. They do not prove what the real film does, and that is why Nok is still going to the beamline.']]
      ],
      contract: 'This is a teaching game, and its readings were prepared in advance. It does not show that a quantum computer is faster, and it says nothing about a real material. The minutes on the clock were your booking. The coherence you measured lasts millionths of a second.',
      last: 'What would you measure next?', back: 'Back to the report',
      credits: 'Nok and Imani were made with MakeHuman. The notebook, the concrete and the morning sky come from Poly Haven, and the chair from The Base Mesh. All three give their work away freely (CC0). The pictures are drawn with three.js (MIT licence). The letters are Commissioner, Cardo and Caveat (SIL Open Font Licence).'
    },

    // ---------- the evidence drawer ----------
    evidence: {
      open: 'Evidence', title: 'Evidence', close: 'Back to the lab', tabs: {found: 'What we have found', papers: 'Our papers', said: 'The letter and the calls'}, none: 'Nothing yet. What you test will be kept here.',
      papersNote: 'The same pages as the printed packets. Open only the section you have been asked to open.', pair: p => `Pair ${p}`, fold: f => `Section ${f}`,
      tries: n => plural(n, 'test', 'tests'), headings: {store: 'Memory receipt', small: 'Smaller model', recipe: 'Forty qubits', bridge: 'Phase bridge', contrast: 'Qubit monitor', repair: 'Motor line', report: 'Report to Nok'},
      smallText: '28 spins ran to the end on the workstation. Nok needs all forty.', recipeText: 'All forty prepared, with up and down in equal parts and in phase.', repairText: 'The bypass is closed. Readings from before the repair are still bad.', bridgeText: (n, house) => `${n} of 5 ports matched last week\u2019s readings. Channel A ${house ? 'matched' : 'was opposite to'} the house signal.`,
      fresh: k => `${k}, fresh`, print: 'Print this page'
    },

    // ---------- hints: three for each step, and after those a report on how far the crew has come ----------
    // Tier 1 is another way to look. Tier 2 is a true story. Tier 3 is a sharper nudge.
    hints: {
      ui: {
        title: 'Crew hint', step: 'Your current step', intro: 'Each hint is about the step you are on now. If the answer you tested last is wrong, the hint says so first and gives you a clue.', free: 'A hint costs no time here.', take: 'Take a hint', another: 'Take another hint', whereNow: 'Where do we stand?', back: 'Back to the lab',
        progressHead: 'Where you stand', spent: 'You have read every hint for this step. Ask again and the hint will tell you where you stand, as often as you need.', when: (t, late) => (late ? `Checked ${t} into practice.` : `Checked with ${t} left.`), next: 'You have finished this step. Read the result together, then go on.', over: 'There is nothing left to solve. Well done.', ready: 'A hint is ready.'
      },
      steps: {
        store: {name: 'Where the workstation stops', tiers: [
          'What changes each time you add one spin? Say it aloud for 28, and then for 29.',
          'In 2002 a school student in California folded one long strip of paper in half twelve times. The first folds were easy. Each fold doubles what the one before it made, and by the end the strip had to be more than a kilometre long. Your jobs grow the same way.',
          'Exactly filling the rack is allowed. Start from 16 GiB at 30 spins. Ten more doublings multiply that by 1,024.'
        ]},
        recipe: {name: 'The recipe for forty qubits', tiers: [
          'The recipe asks for two things. One is how much of up and how much of down. The other is whether the two have the same sign.',
          'In the 1930s an inventor named Paul Lueg patented a way to silence a sound with a second sound. The second was exactly as loud as the first. Only its phase was turned round. Equal is not the same as in phase.',
          'Look at the two bars on each card. You want them the same height, and on the same side of the line.'
        ]},
        predict: {name: 'What two ports will show', tiers: [
          'KEEP changes nothing. Ask pairs A and B to hold up their arrows side by side. Then ask E and A.',
          'In 1803 Thomas Young held a thin card in a beam of sunlight, so that light passed on both sides of it. Where the two halves arrived in step he saw bright bands. Where they arrived out of step he saw dark ones. When he covered one side, the bands were gone.',
          'The same direction gives bright. Opposite directions give dark. Nobody is keeping score, so say what you think and look.'
        ]},
        bridge: {name: 'Five switches, tested together', tiers: [
          'Which channel has a direction that does not depend on its neighbours?',
          'In 1802 William Lambton measured one straight line on the ground near Madras. The whole great survey of India was carried on from that line, one triangle at a time. The house signal is your line. Write A as UP. Then carry each bright or dark port round the ring.',
          'A is UP, B and C are DOWN. Work out D and E. Then compare every channel with the arrow it started with.'
        ]},
        measure: {name: 'What else to measure', tiers: [
          'Could X disappear while the arrow is still long?',
          'The star Algol loses most of its light every three days. In 1783 John Goodricke, who was eighteen, suggested that the star was not failing. Something was passing in front of it. One reading going down can have more than one cause.',
          'Two readings are left to take. Y looks at the same arrow from the side. The survival test asks whether the qubit is losing energy. You need both.'
        ]},
        explain: {name: 'The fault, the evidence and the repair', tiers: [
          'Take the three faults one at a time. If the arrow were only turning, what would Y have done? If energy were leaking away, what would survival have done?',
          'In 1964 two radio astronomers in New Jersey heard a hiss they could not explain. They checked the wiring, turned the antenna and moved out a pair of pigeons. Each time they asked what would change if that were the cause. Do the same with Y and survival. Then ask what happened in the lab at the same minute.',
          'If every run ends with its arrow pointing somewhere else, the average is short, although each arrow is long. Pair D\u2019s note says what was opened at 05:32.'
        ]},
        fresh: {name: 'A fresh test', tiers: [
          'You closed the bypass. Can that change a reading you took before?',
          'When astronauts corrected the Hubble telescope in December 1993, the old photographs stayed blurred. The astronomers pointed it at the same galaxy and took a new one.',
          'After a repair you need a new start. Prepare first, and then run the test.'
        ]},
        run: {name: 'Nok\u2019s question', tiers: ['The qubits are ready, the channels are in step and the fresh test has passed. There is nothing left to repair. Run the model.']},
        count: {name: 'Neighbours that differ', tiers: [
          'Are you counting arrows or gaps?',
          'Two thousand years ago Vitruvius complained about builders who confused columns with the spaces between them. Eight columns have only seven spaces. Score U U D U aloud. The first two agree, so that gap scores nothing.',
          'The five strips have 35 gaps. Compare your sum with the range that begins at 25.'
        ]}
      },
      // The red warning speaks only about an answer that the crew has already tested and not changed since.
      warn: {
        sizes: (n, given) => [`The memory for ${n} spins was wrong in your last test.`, given ? 'The work order tells you that one outright.' : 'Follow the change from one spin count to the next.'],
        limit: () => ['The largest job that fits was wrong in your last test.', 'A job may fill the rack exactly.'],
        request: () => ['The memory for forty spins was wrong in your last test.', 'Count doublings from the last job that fits, then convert units.'],
        recipe: {up: ['There is no down part in this setting.', 'The recipe asks for up and down in equal parts.'], minus: ['The down part has the opposite sign.', 'In phase means that both parts have the same sign.']},
        link: (l, n) => [n > 1 ? `${n} ports were wrong in your last test. The first is ${l}.` : `Port ${l} was wrong in your last test.`, 'Trace which two readings share the channel you just changed.'],
        house: () => ['Channel A faces the wrong way.', 'The pairs agree. Which way is the whole rack facing relative to the house signal?'],
        case: {
          drift: ['A steady drift does not fit the readings.', 'It would turn the arrow. What would Y have to do then?'], loss: ['Energy loss does not fit the readings.', 'It would pull survival down. How far did survival really fall?'],
          xonly: ['X alone is not enough evidence.', 'X also becomes small when an arrow only turns away.'], drop: ['Survival did not fall quickly.', 'Read the survival row again, from 0 to 40.'],
          retune: ['Retuning will not mend this.', 'It turns the arrow. Does turning a short arrow make it longer?'], cool: ['More cold will not mend this.', 'The temperature was steady all along. What else happened in that minute?']
        },
        row: (p, way) => [`Strip ${p} was miscounted in your last report.`, way === 'same' ? 'You may have counted the gaps that match. Nok wants the gaps where the two sides differ.' : 'Compare adjacent gaps. Eight sites give seven comparisons.'],
        booking: () => ['The five counts are right, but the booking does not follow from them.', 'Read Nok\u2019s booking rule against your total.']
      },
      // Where the crew stands inside its step, from ENGINE.progress.
      progress: {
        store: p => [p.placed === 5 ? 'All five jobs have a place.' : p.placed ? `${plural(p.placed, 'job has', 'jobs have')} a place, and ${5 - p.placed} still ${p.placed === 4 ? 'waits' : 'wait'}.` : 'No job has a place yet. The work order gives you the first one.', p.limit && p.request ? 'Both questions are answered.' : p.limit || p.request ? 'One of the two questions is still open.' : 'Both questions below them are still open.', p.best === 'limit' ? 'Your last test found all five sizes right.' : p.best === 'request' ? 'Your last test found the five sizes and the largest job right. Only the forty spins were wrong.' : p.tests ? 'Your last test stopped at the sizes.' : ''],
        recipe: p => [p.tried ? `You have tried ${plural(p.tried, 'setting', 'settings')} out of three.` : 'You have not prepared the qubits yet.', 'Compare each setting with the two things that the recipe asks for.'],
        predict: p => [p.said === 2 ? 'You have an answer for both ports. Press the button and see.' : p.said ? 'You have an answer for one of the two ports.' : 'Neither port has an answer yet. Pairs A, B and E have what you need.'],
        bridge: p => [p.set.length === 5 ? 'All five switches are set.' : p.set.length ? `${list(p.open)} ${p.open.length === 1 ? 'has' : 'have'} no setting yet.` : 'No switch is set yet.', p.tests ? `You have tested the bridge ${p.tests === 1 ? 'once' : p.tests === 2 ? 'twice' : p.tests + ' times'}. Last time ${p.agree} of 5 ports matched last week\u2019s readings, and channel A ${p.house ? 'matched the house signal' : 'did not match the house signal'}.` : 'You have not tested the bridge yet.'],
        measure: p => [p.y && p.p ? 'You have all three readings.' : p.y ? 'You have X and Y. The survival test is still to do.' : p.p ? 'You have X and survival. Y is still to do.' : 'You have X, and two readings are still to do.'],
        explain: p => [p.parts.length === 3 ? 'All three parts are filled in.' : p.parts.length ? `${plural(p.parts.length, 'part is', 'parts are')} filled in, out of three.` : 'None of the three parts is filled in yet.', p.tries ? `You have committed ${plural(p.tries, 'explanation', 'explanations')} so far. The readings are the same as before, so hold each part against all three of them.` : 'Hold each part against all three readings before you commit.'],
        fresh: p => [p.prepared ? 'The bypass is closed and the qubit is prepared. Only the test itself is left.' : 'The bypass is closed. The qubit still has to be prepared again.'],
        run: () => ['Every check has passed. The run is waiting for you.'],
        count: p => [p.rows === 5 ? `All five strips are counted, and your total is ${p.total}.` : p.rows ? `${plural(p.rows, 'strip is', 'strips are')} counted. ${list(p.open)} ${p.open.length === 1 ? 'is' : 'are'} missing.` : 'No strip is counted yet. Each pair has one to read.', p.booking ? 'You have chosen a booking.' : 'No booking is chosen yet.', p.tries ? `You have tried to sign ${p.tries === 1 ? 'once' : p.tries === 2 ? 'twice' : p.tries + ' times'}.` : '']
      }
    },

    // ---------- the bar, the clock and the pause window, which are the same in every game of the event ----------
    hud: {hint: 'Hint', free: 'free', ready: 'ready', evidence: 'Evidence', pause: 'Pause', left: 'Time left', since: 'Time in practice', practice: 'Practice', rehearsal: 'Rehearsal', locked: 'not open yet', five: 'Five minutes left. Maintenance is on its way.', one: 'One minute left. Sign what you can support.'},
    pause: {
      title: 'The clock is paused', text: 'The ferry waits where it is until you come back.', go: 'Resume', reset: 'Reset for a new crew', sure: 'Press again and all progress is lost',
      over: {title: 'The clock has stopped', text: 'Everything you found stays here until the next crew begins.', go: 'Close'},
      save: 'Save a checkpoint', load: 'Load a checkpoint', loaded: 'The checkpoint is open. Resume when everybody is ready.', badFile: 'That file is not a checkpoint of this game.', noStore: 'This browser is not saving progress. If the page closes, the session is lost. Save a checkpoint now and then.'
    },
    alt: {
      desk: 'A harbour laboratory before dawn. A workstation under the window on the left, a closed refrigerator in the middle, the phase bridge on the right, and the first ferry outside.',
      front: 'A small warm lamp shines on a notebook in a dark laboratory. Outside the window, under a thin moon, the first ferry crosses the harbour.', end: 'The amber crystal glows on the bench. Behind it the sun comes up over the harbour.',
      store: 'The workstation and the memory rack beside it.', recipe: 'An example qubit in a glass sphere, and the refrigerator that holds the forty qubits.', bridge: 'The phase bridge, with five levers and five ports.', monitor: 'The qubit monitor, a glass sphere with an arrow in it, and the bypass of the motor line.',
      reader: 'An amber crystal in its reader on the bench.', window: 'The harbour at sunrise, seen from the laboratory window.', sill: 'A pencil mark on the window sill, with the word sunrise beside it.',
      shore: 'From the rail of the ferry, one window of the dark harbour front is lit. A phone rings in Nok\u2019s hand.', face: 'Nok\u2019s face, close, in the first light.', label: 'Nok\u2019s hand writes on the label of the sample case.', dock: 'The pier of the beamline comes nearer. Nok\u2019s hand rests on the sample case.'
    },

    // ---------- the five packets, as printed ----------
    packets: {
      welcome: {title: 'Harbour Materials Lab', sub: 'Incoming crew', text: [
        'Nok has one hour on the beamline. Find out whether neighbouring spins in the model of her film point opposite ways. Check the quantum simulator before you trust it.',
        'Form pairs A to E. One person reads and one writes. Swap after the phase bridge, and take turns at the keyboard. Open only the section named on the screen. All your evidence stays in the log. You can ask for a hint at any time.',
        'You need no quantum physics. Handle only the packets, the pencils, the keyboard and the mouse. The amber crystal stays with the facilitator until the report is signed.']},
      cover: 'When you are ready, tell another pair what you expect to see and why.',
      folds: {
        I: {title: 'Work order', step: ['store', 'recipe']}, II: {title: 'Phase bridge', step: ['predict', 'bridge']}, III: {title: 'Service note', step: ['measure', 'explain', 'fresh']}, IV: {title: 'Nok\u2019s rule', step: ['run', 'count']}
      },
      I: job => [`Your job has ${job} spins. A job of 28 spins takes 4 GiB of memory, and every extra spin doubles that. Circle what your job needs, in GiB.`, 'Does it fit in the rack, which has 16 GiB?', 'Compare your answer with the next pair. How many doublings are left between the largest job that fits and forty spins?'],
      II: (signal, link, target) => [`Your channel starts with its arrow pointing ${signal}. Last week, port ${link} was ${target}.`, 'KEEP lets the arrow through as it is. FLIP turns it round. Two arrows the same way make a port BRIGHT. Two arrows opposite ways make it DARK. The house signal points UP, and channel A must match it.'],
      III: ['What have you seen that supports your explanation?', 'What would prove it wrong?', 'Tell the pair at the keyboard before they commit.'],
      IV: ['Read only the strip with your own letter. Write U or D in the eight boxes. Mark every gap where the two sides differ, and leave the other gaps blank. Stop at the last box.', 'My number of changes, out of seven.', 'Add all five counts. For 0 to 10 choose the same-direction scan, for 11 to 24 the broad survey, and for 25 to 35 the alternating scan.', 'Ask what the neighbours do.'],
      practice: ['U U D U', 'This practice row has two changes.'],
      pairs: {
        A: {job: 28, signal: 'DOWN', link: 'AB', target: 'DARK', note: 'If the arrow only turns, X can disappear while Y grows. Ask for Y.'},
        B: {job: 29, signal: 'DOWN', link: 'BC', target: 'BRIGHT', note: 'If the qubit were losing its energy, survival would fall quickly. Ask for the survival test.'},
        C: {job: 30, signal: 'UP', link: 'CD', target: 'DARK', note: 'If the phase comes out differently in every run, the average arrow shrinks, although the qubit keeps nearly all its energy.'},
        D: {job: 31, signal: 'DOWN', link: 'DE', target: 'BRIGHT', note: '05:31 Temperature steady. 05:32 Service motor on. A filter keeps its electrical noise away from the qubits, and somebody opened the bypass round that filter. 05:33 All ports at the bridge clear. Qubit signal weak.'},
        E: {job: 32, signal: 'UP', link: 'EA', target: 'BRIGHT', note: 'To pass, the arrow must be 0.75 long or more after 40 microseconds, and survival must be 0.90 or more. After any repair, throw the failed run away and prepare again.'}
      }
    }
  };
})();
if (typeof module !== 'undefined') module.exports = CONTENT;
