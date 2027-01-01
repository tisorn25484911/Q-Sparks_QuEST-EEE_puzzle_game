// Every word the players read in The Cabinet of Light II.
//
// How the words are written:
//   Short, plain sentences that a person would say. British English. Sentence case.
//   No long dashes, middle dots, semicolons or colons in anything a player reads.
//   One name for one thing: workshop, bench, drawer, page, mark, gun, crystal, cup, needle, line, slate, strip, tube, coil, ring, board,
//   level, bulb, rail, blind, card, lamp, candle, curtain, contacts, glass, corner, lantern, slot, box, cabinet, dial, lever, label, caretaker.
//   Nothing here gives an answer away. Hints may go near it, never all the way.
'use strict';
const CONTENT = {
  title: 'The Cabinet of Light II',
  subtitle: 'Brussels, the night of 23 October 1927',
  build: 'Edition 1.0 with live 3D art, build of 1 January 2027',
  loading: 'The lamps are being lit',
  no3d: 'This browser cannot draw the moving picture, so you see still ones. Nothing else changes.',

  // ---------- the bar ----------
  rooms: {hall: 'Workshop', dg: 'Nickel crystal', helium: 'Helium tube', photo: 'Quartz bulb', lens: 'Ring lens', cabinet: 'Cabinet'},
  bar: {rooms: 'Rooms', hint: 'Hint', pause: 'Pause', clock: 'Time until midnight', past: 'Time since midnight', late: 'Overtime'},

  // ---------- the title page ----------
  dispatch: {
    from: 'From the caretaker',
    time: 'Sunday, twenty past eleven at night',
    alt: 'A brick house in Brussels on a wet night. Behind a gate, steps lead up to the door, and high under the roof one wide window is lit.',
    body: [
      'Theo Maes has gone for the night train. His daughter Élise is having her first child, and he promised her he would be there.',
      'He left this on my desk. It is the printer’s label for the lens they will show tomorrow, and it says that T. Maes made it. He did not. Élise did.',
      'She signed the glass herself. It is locked in the cabinet upstairs, in the workshop. If you can open that cabinet tonight, I can put her name where it belongs. I lock the house at midnight.'
    ],
    crew: 'Six to ten players, one shared screen, pencils, rulers, a calculator and the printed props.',
    start: 'Go in out of the rain',
    back: 'Back to the workshop'
  },

  // ---------- the lines between the rooms ----------
  passage: {
    skip: 'Skip',
    way: ['It is twenty past eleven, and still raining.', 'The caretaker already has the door open. “Up the stairs,” she says.', '“That is her cabinet,” she says. “And this is for you.”'],
    open: ['“So that is where she keeps it,” says the caretaker. She holds the lamp up to the glass.', '“Élise Maes,” she reads. “In her own hand.”']
  },

  letter: {
    title: 'A letter from Élise Maes',
    intro: '“She left it when the stairs got too much for her,” says the caretaker.',
    alt: 'A tall cabinet with glass doors and a brass lock at the end of a workshop.',
    text: [
      'To whoever shows my benches,',
      'I cannot manage the stairs any more, so the workshop is yours. There are four benches. Begin wherever you like.',
      'Each bench gives you one mark, a number or a letter, and the mark opens the drawer under it. There is a page of mine in every drawer.',
      'When you have all four marks, set them on the cabinet from bench I to bench IV and pull the lever.',
      'My ring lens is in the cabinet with the rest. For bench IV you will have to draw a glass of your own. Do not be sad if the first one is no good. Ten of mine were not.'
    ],
    sign: 'Élise Maes',
    go: 'Look round the workshop',
    note: 'The clock starts when you do.'
  },

  // ---------- the workshop ----------
  hall: {
    title: 'The workshop',
    alt: 'An upstairs workshop with four benches under brass lamps and rain on tall windows. A glass cabinet stands at the back beside a blackboard.',
    first: 'Four benches, and the rain on the windows. Her cabinet is at the back. Click any bench to walk up to it.',
    left: n => [null, 'One drawer is open, and its mark stands on the blackboard.', 'Two drawers are open, and both marks stand on the blackboard.', 'Three drawers are open. One bench is left.'][n],
    four: '“That was the last drawer,” says the caretaker. “Now her lock.”',
    again: 'Read her letter again',
    back: 'Back to the workshop',
    bench: 'Back to the bench'
  },

  // ---------- the four benches ----------
  numerals: {dg: 'I', helium: 'II', photo: 'III', lens: 'IV'},
  benches: {
    dg: {
      title: 'The nickel crystal',
      alt: 'A bench with an electron gun, a small nickel crystal in the middle, a brass cup on a foot and a meter with a needle. Four lines are scratched into the bench.',
      note: [
        'The gun throws electrons at a crystal of nickel. They come off it strongly in some directions and hardly at all in others. Swing the cup round the crystal and the needle shows how many it catches.',
        'Every time the needle climbs and falls again, that is one bump. Count the bumps from the line of the gun to 54 degrees. That number opens the drawer.',
        'There are four lines scratched into the bench. I drew them on my slate, but I never wrote the degrees on either.',
        'Careful. The needle always climbs when the cup comes closer.'
      ],
      papers: {note: 'Her note', slate: 'Her slate', strip: 'The strip'},
      slate: 'The same half circle, cut into equal parts. The number in each piece says how many parts it has.',
      slateSay: 'A half circle with the gun at the left end, cut by four lines. Counted from the gun the pieces have 2, 1, 3, 2 and 2 parts.',
      strip: 'The strip draws what the needle showed at each place. The upright lines are the four scratches.',
      stripNone: 'The strip is empty. It draws while the gun is on and the cup is moving.',
      pins: {gun: on => (on ? 'Gun on' : 'Gun off'), beam: 'Beam', cup: 'Cup', clamp: on => (on ? 'Distance held' : 'Distance free'), meter: 'Meter', slate: 'Slate'},
      rail: {
        gun: 'Gun', angle: 'Swing', reach: 'Distance', beam: 'Beam', beamSay: n => `${n} in 100`, nearer: 'Swing towards the gun', further: 'Swing away from the gun', clamp: 'Hold it', clamps: ['Free', 'Held'],
        reachSay: r => (r < 1.5 ? 'Very close' : r < 2.3 ? 'Close' : r < 3 ? 'Middle' : 'Far out'),
        at: n => ['Before the first line', 'Past the first line', 'Past the second line', 'Past the third line', 'Past the fourth line'][n],
        on: n => ['On the first line', 'On the second line', 'On the third line', 'On the fourth line'][n]
      },
      say: v => (v < 0.005 ? 'The needle rests at nothing.' : `The needle stands at ${Math.round(v * 100)} of 100.`)
    },
    helium: {
      title: 'The helium tube',
      alt: 'A glowing glass tube on a stand beside a coil. A brass projector throws its colours on a blackboard with a scale.',
      note: [
        'This is helium that has lost one of its two electrons. The one that is left can only stand on certain levels. Whenever it drops from a higher level to a lower one it gives off light of one colour.',
        'The projector shows only the drops that end on level 4. From red to violet none is left out, and each one starts one level higher than the one before.',
        'From which level does the red line start? That number opens the drawer.',
        'To do. Focus the projector.'
      ],
      papers: {note: 'Her note', sum: 'Her formula'},
      sum: ['The long number A is the same for every line, and nobody has told me what it is. I got there without it.'],
      sumList: [['λ', 'where the line stands on the scale'], ['n₁', 'the lower level, a whole number'], ['n₂', 'the upper level, a whole number'], ['A', 'a number that is the same for every line']],
      sumSay: 'One over lambda is A times the difference between one over n one squared and one over n two squared.',
      pins: {coil: on => (on ? 'Coil on' : 'Coil off'), ring: 'Ring', board: 'Board', formula: 'Formula'},
      rail: {coil: 'Coil', ring: 'Ring', ringSay: n => `${n} of 100`},
      say: (on, wide) => (!on ? 'The board is dark.' : wide <= 4 ? 'Thin lines stand on the board, from red to violet.' : wide < 15 ? 'The lines are soft at the edges.' : 'Broad smears of colour lie on the board.')
    },
    photo: {
      title: 'The quartz bulb',
      alt: 'A desk lamp, a candle and a curtained window beside a long rail with a clear bulb on it. A wire leads from the bulb to a box with a small blind.',
      note: [
        'Light knocks electrons out of the metal in this bulb, and the current they make lifts the blind on the box. Behind the blind hangs a card with a letter. That letter opens the drawer.',
        'The prism spreads the light along the rail. Slide the bulb to the light you want to try.',
        'The prism and the bulb are quartz. Papa asked whether glass would not have been cheaper.',
        'They are mending the tram line in the yard by arc light, so I keep the curtain shut.',
        'To do. New contacts for the desk lamp. The old ones spit sparks when it is on. I have put them behind quartz, with a knob to pull them apart.'
      ],
      papers: {note: 'Her note'},
      pins: {lamp: on => (on ? 'Lamp on' : 'Lamp off'), candle: on => (on ? 'Candle lit' : 'Candle out'), curtain: on => (on ? 'Curtain open' : 'Curtain shut'), contacts: on => (on ? 'Contacts apart' : 'Contacts together'), bulb: 'Bulb', box: 'Blind'},
      rail: {
        lamp: 'Lamp', candle: 'Candle', candles: ['Out', 'Lit'], curtain: 'Curtain', curtains: ['Shut', 'Open'], contacts: 'Contacts', apart: ['Together', 'Apart'], x: 'Bulb',
        xSay: nm => (nm > 700 ? 'Before the red' : nm > 620 ? 'In the red' : nm > 590 ? 'In the orange' : nm > 565 ? 'In the yellow' : nm > 495 ? 'In the green' : nm > 445 ? 'In the blue' : nm > 385 ? 'In the violet' : nm > 200 ? 'Past the violet' : 'Far past the violet')
      },
      held: 'The contacts are only warm enough to pull apart while the lamp is on.',
      say: k => (k < 0.02 ? 'The blind is shut.' : k < 0.5 ? 'The blind has lifted a little. Something is on the card behind it.' : k < 0.9 ? 'The blind is more than half up.' : 'The blind is all the way up. On the card two strokes meet at the bottom, with a bar between them higher up.')
    },
    lens: {
      title: 'The ring lens',
      alt: 'A lantern, a stand for a lens and a wooden box with a round slot in its side and a small window on top.',
      note: [
        'My ring lens turns a wide beam into one thin bright ring. The ring passes through the round slot in the box and lights a window on top of it. There is a letter in the window. That letter opens the drawer.',
        'Draw a slice through your glass in the frame. You draw the half above the middle line, and the half below is its mirror. Then light the lantern.',
        'The ring must stand 26 to 36 millimetres from the middle. It may be 9 millimetres wide and no wider. Of every 100 parts of light, 60 have to go through the slot.'
      ],
      papers: {note: 'Her note', tests: 'Readings', corners: 'Corners'},
      tests: {
        rows: {radius: 'From the middle', width: 'Width of the ring', share: 'Through the slot'}, need: {radius: '26 to 36 mm', width: '9 mm or less', share: '60 in 100 or more'},
        head: ['', 'Needed', 'This glass', 'The one before'], unit: {radius: v => `${v} mm`, width: v => `${v} mm`, share: v => `${v} in 100`}, yes: 'fits', no: 'not yet',
        how: 'The width counts where most of the light falls, not the last stray ray.',
        none: 'The lantern has not been lit yet.', stale: 'The glass has changed since this test. Light the lantern again.', best: 'Bring back your best glass', bestIs: 'This is your best glass so far.'
      },
      corners: {
        lead: 'Every corner in millimetres. The first number is how far it stands from the lantern, the second how far above the middle.', none: 'There is no glass yet.', piece: n => `Piece ${n}`, along: (p, n) => `Piece ${p}, corner ${n}, from the lantern`, up: (p, n) => `Piece ${p}, corner ${n}, above the middle`,
        add: 'Add a corner', out: 'Take out', newPiece: 'New piece', outSay: (p, n) => `Take out corner ${n} of piece ${p}`
      },
      pins: {frame: 'Drawing frame', lantern: 'Light the lantern', box: 'Window'},
      rail: {draw: 'Draw the glass', light: 'Light the lantern', undo: 'Undo', redo: 'Redo', shut: 'Close the piece', out: 'Take out the corner', clear: 'Clear the glass', sure: 'Press again to clear it'},
      frame: {
        lantern: 'lantern', slot: 'slot', axis: 'middle', say: (n, t) => `The drawing frame. ${n === 1 ? 'One piece of glass is' : `${n || 'No'} pieces of glass are`} drawn. ${t}${n ? ' With the keyboard, space picks the next corner and the arrow keys move it.' : ' With the keyboard, use the list of corners.'}`,
        empty: 'Click in the frame to set the first corner of your glass.', going: 'Click to add corners. Click the first one again to close the piece.', ready: 'Drag a corner to move it. Click an edge to add one.', lit: 'The lantern is lit.',
        open: 'Close the piece first. Click its first corner again.', few: 'A piece of glass needs three corners or more.', full: 'There is no room for more in the frame. Take something out first.', thin: 'That piece is too thin to be ground.', cross: 'The edge of this piece crosses itself.', overlap: 'Two pieces of glass stand in the same place.',
        pass: 'The ring goes through the slot, and the window on the box is glowing.', miss: 'The window stays dark.'
      },
      say: on => (on ? 'The window on the box glows. The letter in it is an S.' : 'The window on the box is dark.')
    }
  },
  power: ['Off', 'On'],

  drawer: {
    title: 'The drawer', dial: {number: 'Number', letter: 'Letter'}, go: 'Try the drawer', up: 'One up', down: 'One down',
    cost: s => `A wrong mark costs ${s} seconds.`,
    one: {number: 'This dial takes one number.', letter: 'This dial takes one letter.'},
    fast: 'The drawer is held fast. She has wired it to the bench, and it lets go when the bench has shown you something to read.',
    wrong: s => `The drawer stays shut. Freeing the dial took ${s} seconds.`,
    open: 'The drawer slides open, and there is a page in it.',
    take: 'Take the page'
  },
  // What lies in the drawers. The pages can be read in any order, and none of them holds a mark.
  pages: {
    dg: {
      life: 'I drew the arc on the bench in pencil, and Papa scratched the four lines. He held the rule and I told him where.',
      work: 'Throw sand at a wall and it goes everywhere. Throw electrons at a crystal and they choose a few directions. Sand cannot do that. A wave can, and the faster the electron the shorter the wave.'
    },
    helium: {
      life: 'Papa did the sum three times and got three answers. I did it once and then went over it in ink.',
      work: 'I never learned what the long number A is. Divide one line by another and it is gone. After that there are only whole numbers left to try.'
    },
    photo: {
      life: 'The blind stuck every morning until I put a hairpin through the hinge. It has not stuck since March.',
      work: 'A candle is bright and does nothing. One small spark does everything, with light that nobody can see. It is not how much light you have. It is what each grain of it carries.'
    },
    lens: {
      life: 'I drew eleven curves for this lens and crossed out ten. Papa kept them all. He says the crossed ones are the lesson.',
      work: 'Everybody wants a lens to make a point. But light only follows the glass, and glass can be thick wherever you like it. So I asked for a ring.'
    }
  },

  // ---------- the cabinet ----------
  cabinet: {
    title: 'The cabinet',
    alt: 'The brass lock of the cabinet, with two dials of numbers, two dials of letters and a lever.',
    text: 'She wants the four marks from bench I to bench IV.',
    pages: 'The pages from the drawers',
    from: (b, d) => `Bench ${b}, mark ${d}`,
    shut: b => `The drawer of bench ${b} is still shut.`,
    dial: i => `Dial ${['I', 'II', 'III', 'IV'][i]}`, pull: 'Pull the lever',
    cost: s => `A wrong pull costs ${s} seconds.`,
    fast: 'The lever does not move. Some of the drawers are still shut.',
    wrong: (n, s) => `The lever springs back. ${['None of the dials has caught.', 'One of the four dials has caught.', 'Two of the four dials have caught.', 'Three of the four dials have caught.'][n]} Setting it back took ${s} seconds.`,
    openAlt: 'The cabinet stands open. Inside stand four glass plates in felt sleeves, and one of them has a name written on it.',
    go: 'Let it be morning'
  },

  // ---------- the next morning ----------
  morning: {
    title: 'Nine in the morning',
    intro: 'They are coming up the stairs to see the ring of light. The label from the printer is already in the lantern.',
    alt: 'The workshop in the morning. A lantern throws a bright ring and a line of writing on a white cloth.',
    label: 'Projection lens', was: 'T. Maes', is: 'Élise Maes',
    ask: 'The caretaker has cut a new strip for the label.',
    put: 'Put in the new strip', leave: 'Let her do it',
    done: 'Nobody says a word for a moment. Then somebody at the back reads the name out loud.',
    from: 'Telegram from Theo Maes',
    wire: ['BOTH WELL STOP', 'DID THEY PUT HER NAME ON IT STOP', 'THEO'],
    answer: 'The caretaker takes the pencil. “The whole room saw it,” she writes.',
    go: 'See what became of it'
  },

  // ---------- the ending ----------
  end: {
    title: 'What became of her benches',
    alt: 'The empty workshop in daylight. The ring of light and her name still stand on the cloth.',
    time: (t, over) => (over ? `You opened the cabinet ${t} after midnight. The caretaker had laid your pages out for the morning shift, and then she did not need to.` : `You opened the cabinet with ${t} to spare, and the label was changed before anybody else had read it.`),
    stats: {left: 'Left before midnight', over: 'After midnight', hints: 'Hints taken', added: 'Time added', pulls: 'Lever pulls'},
    cards: [
      {year: '1927', title: 'Electrons bounce like waves', body: 'Clinton Davisson and Lester Germer swung a cup round a nickel crystal in New York and found one clear bump, at 50 degrees. Your electrons were faster. Faster electrons have shorter waves, so there were more bumps.'},
      {year: '1913', title: 'The lines that were not hydrogen', body: 'Alfred Fowler made these lines in a tube in London, and people took them for hydrogen. Niels Bohr did the same sum as you did and said that they came from helium with one electron left.'},
      {year: '1887', title: 'Light that nobody sees', body: 'Heinrich Hertz noticed that a spark jumps more easily in the light of another spark. It was the ultraviolet. Albert Einstein explained in 1905 why no amount of red light would have done it.'},
      {year: '1954', title: 'A lens that makes a ring', body: 'John McLeod gave such lenses a name and called them axicons. People drill with them now, and light up living cells one thin sheet at a time.'}
    ],
    close: ['Tomorrow somebody will trust what these benches show.', 'How would you know if the instrument itself had changed?'],
    honest: 'Theo and Élise Maes are invented, and so are their benches. The people and the years on the cards are real. The bumps on bench I are worked out for this game and were never measured. The ring lens is ordinary optics and proves nothing about quanta.',
    trail: [['The past', 'The Cabinet of Light I and II'], ['The present', 'Decoherence'], ['The future', 'The Lost City']],
    again: 'Start again for a new crew',
    credits: 'The 3D scenes are drawn with three.js (MIT licence). Some of the furniture and most of the surfaces come from Poly Haven (CC0). The lettering is set in Commissioner, Cardo and Caveat under the SIL Open Font Licence.'
  },

  // ---------- the caretaker and the clock ----------
  // the few words that charts.js and frame.js paint into the pictures
  painted: {gun: 'gun', meter: 'Galvanometer', maker: 'T. MAES, BRUXELLES', nm: 'nm', ion: 'He', level: 'level', constant: 'A is the same for every line'},
  watch: {
    600: '“Ten minutes,” the caretaker calls up the stairs, and a lamp goes out.',
    300: '“Five,” she calls, and another one goes out.',
    120: '“Two minutes,” she says at the door. “I have the key in my hand.”',
    0: 'The clock strikes twelve. The caretaker puts a blotter between your pages. “Go on,” she says. “What you do not finish I will leave for the morning shift.”'
  },
  pause: {title: 'The clock has stopped', text: 'Nobody will put out a lamp until you come back.', go: 'Carry on', reset: 'Reset for a new crew', sure: 'Press again and all progress is lost'},

  // ---------- hints ----------
  // Three for a step, then a report as often as the crew likes. A wrong mark is named first.
  hints: {
    ui: {
      title: 'A hint', step: 'What you are working on',
      intro: 'Each hint is about the step you are on now. If the last mark you tried was wrong, it says so first and gives you a clue.',
      cost: s => `A hint costs ${s} seconds.`,
      take: 'Take a hint', another: 'Take another hint', whereNow: 'Where do we stand?', back: 'Back to the bench', backHall: 'Back to the workshop', backCabinet: 'Back to the cabinet',
      spent: 'You have read every hint for this step. Ask again and you will hear where you stand, as often as you need.',
      progressHead: 'Where you stand', over: 'There is nothing left to ask. The cabinet is open.',
      when: (t, past) => (past ? `Asked ${t} after midnight.` : `Asked with ${t} left.`)
    },
    steps: {
      'dg.gun': {
        name: 'Getting a reading',
        tiers: [
          'Nothing reaches the cup until the gun is on. After that the needle shows how many electrons it catches.',
          'In 1925 a bottle burst in Clinton Davisson’s laboratory and spoiled his piece of nickel. He baked it clean, and afterwards electrons came off it in a few directions only. The heat had grown big crystals. The accident made his name.',
          'Switch the gun on, put the cup close to the line of the gun and swing it away slowly. Watch the needle and not the cup.'
        ]
      },
      'dg.swing': {
        name: 'A fair swing',
        tiers: [
          'Did the cup stay the same distance from the crystal all the way?',
          'The needle climbs whenever the cup comes closer, whatever the direction. A bump that you made with your hand does not count. Hold the distance and only change the direction.',
          'Swing once from the line of the gun as far round as the cup goes and let the strip draw it. If a piece is missing, swing over that piece again.'
        ]
      },
      'dg.count': {
        name: 'Where to stop counting',
        tiers: [
          'Four lines are scratched into the bench, and one of them stands at 54 degrees. The slate can tell you which.',
          'A half circle has 180 degrees. Add up all the parts on the slate and work out how many degrees one part has.',
          'Count the tops on the strip between the line of the gun and your line. A low one counts as much as a high one, and one may stand close to the end.'
        ]
      },
      'helium.light': {
        name: 'A dark board',
        tiers: [
          'The board stays dark until the coil is on.',
          'In 1896 Williamina Fleming found lines like these on a photograph of a star’s light. They were named after Edward Pickering, who ran the observatory. He took them for a strange kind of hydrogen, and for sixteen years nobody could make them in a tube.',
          'Switch the coil on and walk up to the board.'
        ]
      },
      'helium.focus': {
        name: 'Smears instead of lines',
        tiers: [
          'The light is right, but the projector is not in focus.',
          'There is a ring on the projector. Turn it a little and see whether the smears grow or shrink.',
          'Turn past the best place until the lines grow again, and then come back to where they were thinnest.'
        ]
      },
      'helium.level': {
        name: 'Where the red line starts',
        tiers: [
          'One line alone will not tell you its level, so compare two of them.',
          'Read two lines off the scale and divide one by the other. The long number A is gone, and only the levels are left.',
          'Guess a level for the red line and one level more for the green line. Work out what the two lines should divide to and compare it with what you read. Then try the next guess. A third line will tell you whether you are right.'
        ]
      },
      'photo.beyond': {
        name: 'A blind that does not move',
        tiers: [
          'Try the bulb in every colour first. It does not matter how bright a colour looks.',
          'In 1801 Johann Ritter laid paper with silver salt in the colours of a prism. It turned black fastest in a place where he could see no light at all.',
          'Does the light end where the colour ends? The rail is longer than the colours are.'
        ]
      },
      'photo.more': {
        name: 'A blind that only lifts a little',
        tiers: [
          'The blind has moved, so the bulb has found something. Now you need more of the same light.',
          'You have three lights here, and each of them is made in another way. Leave the bulb where the blind moved and change the light.',
          'Read her list of things to do once more. She wants to get rid of the very thing that you need.'
        ]
      },
      'photo.read': {
        name: 'What is on the card',
        tiers: [
          'It is a letter, even if it does not look like one at first.',
          'Nobody has said that the card hangs the right way up.',
          'Draw what you see on a piece of paper and turn the paper round.'
        ]
      },
      'lens.draw': {
        name: 'A first glass',
        tiers: [
          'Set a few corners in the frame, close the piece and light the lantern. It does not have to be good.',
          'Light bends where it goes into glass and where it comes out. If both sides stand upright, it goes straight on.',
          'Give your glass one side that leans, light the lantern and see which way the light goes.'
        ]
      },
      'lens.ring': {
        name: 'Bringing the ring to the slot',
        tiers: [
          'Which reading changed when you moved just that corner? Move one at a time and test after each.',
          'Light bends towards the side where the glass is thicker. In a burning glass that is the middle, and so everything goes to the middle.',
          'You do not want the light in the middle. Think about where your glass has to be thick, and where it has to be thin.'
        ]
      },
      'lens.sharp': {
        name: 'Making the ring thin',
        tiers: [
          'The ring stands in the right place, and too much of the light still misses the slot. Some of the rays bend too little, and others too much.',
          'Find a ray that misses the slot and follow it back to the glass. The side that it came through is the one to change.',
          'One straight side bends every ray by the same amount, but some rays have further to go to the slot than others. Click an edge to give it another corner, and let the glass lean more where the way is longer.'
        ]
      },
      'lens.read': {
        name: 'The window on the box',
        tiers: [
          'The window glows as long as the lantern shines through this glass.',
          'Go back to the bench and look at the top of the box.',
          'If you have changed the glass since, light the lantern again. Your best glass is kept with the readings.'
        ]
      },
      'cabinet.order': {
        name: 'The four dials',
        tiers: [
          'Compare the marks on the blackboard with the numerals above the dials.',
          'It does not matter which bench you did first. Her letter says in which order she wants them.',
          'Two of the dials have numbers and two have letters. Set each mark on the dial with the numeral of its bench.'
        ]
      }
    },
    // the warning in red about the last wrong mark, and the clue that goes with it
    wrong: {
      dg: n => [`The last mark you tried on this drawer was ${n}. That is not it.`, 'Check which line you stopped at. Then look for a low bump that you may have missed.'],
      helium: n => [`The last mark you tried on this drawer was ${n}. That is not it.`, 'Try your level in the formula with the red line and the green line together.'],
      photo: n => [`The last mark you tried on this drawer was ${n}. That is not it.`, 'Look at the card again with the blind all the way up.'],
      lens: n => [`The last mark you tried on this drawer was ${n}. That is not it.`, 'Look at the window on the box again while it glows.'],
      cabinet: n => [['None of your dials has caught.', 'Only one of your dials has caught.', 'Two of your dials have caught.', 'Three of your dials have caught.'][n], 'The marks may be right and still stand under the wrong numerals.']
    },
    // where the crew stands, one sentence for each thing it has done or not done yet
    report: {
      dg: s => [
        `The gun is ${s.dg.gun ? 'on' : 'off'}.`,
        s.dg.seen ? 'You have swung the cup over the whole piece that counts, at one distance.' : Object.keys(s.dg.swept).length ? 'You have swung the cup over a part of the piece that counts, or the distance has changed on the way.' : 'You have not swung the cup with the gun on yet.'
      ],
      helium: s => [
        `The coil is ${s.helium.coil ? 'on' : 'off'}.`,
        s.helium.seen ? 'You have seen the lines sharp.' : 'You have not seen the lines sharp yet.'
      ],
      photo: s => [
        `The lamp is ${s.photo.lamp ? 'on' : 'off'}, the candle is ${s.photo.candle ? 'lit' : 'out'} and the curtain is ${s.photo.curtain ? 'open' : 'shut'}.`,
        s.photo.best < 0.02 ? 'The blind has not moved yet.' : s.photo.best < 0.9 ? 'The blind has lifted a little, but never all the way.' : 'You have had the blind all the way up.'
      ],
      lens: s => {
        const t = s.lens.tests[s.lens.tests.length - 1], n = s.lens.count;
        return [
          n ? `You have lit the lantern ${n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`}.` : 'You have not lit the lantern yet.',
          s.lens.seen ? 'One of your glasses has lit the window.' : t ? 'The window has stayed dark. The readings say what is still missing.' : 'Your readings are empty.'
        ];
      },
      cabinet: s => ['You have all four marks.', s.cabinet.caught == null ? 'You have not pulled the lever yet.' : `At the last pull ${['none', 'one', 'two', 'three'][s.cabinet.caught]} of the four dials caught.`]
    }
  },

  // ---------- what stands on the printed props and nowhere on the screen ----------
  props: {
    letter: 'The letter from Élise Maes',
    proof: 'The label from the printer', proofLead: 'Set in type on Friday. Correct it in pencil and send it back.',
    pages: 'Pages from her notebook', pagesLead: 'For the organiser. Cut these four apart before the game and hand one over each time a drawer opens.',
    strip: 'The new strip for the label', stripLead: 'For the organiser. Keep it back and hand it over when the cabinet opens.',
    from: n => `From the drawer of bench ${n}`
  }
};
if (typeof module !== 'undefined') module.exports = CONTENT;
