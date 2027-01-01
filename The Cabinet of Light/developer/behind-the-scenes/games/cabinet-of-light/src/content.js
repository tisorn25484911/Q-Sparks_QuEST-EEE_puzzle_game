// Every word the players read in The Cabinet of Light I.
//
// How the words are written:
//   Short, plain sentences that a person would say. British English. Sentence case.
//   No long dashes, middle dots, semicolons or colons in anything a player reads.
//   One name for one thing: hall, bench, drawer, page, tube, coil, spectroscope, opening, eyepiece, atlas, filter, rail, window,
//   lamp, plate, meter, gun, shutter, slit, screen, wires, bands, sheet, cabinet, dial, lever, caretaker.
//   Nothing here may say which place or angle the loose filter needs, which colour is the last that works, what took the bands
//   away, or how the pages are ordered. Hints may go near it, never all the way.
'use strict';
const CONTENT = {
  title: 'The Cabinet of Light I',
  subtitle: 'Brussels, the night of 23 October 1927',
  build: 'Edition 1.0 with live 3D art, build of 1 January 2027',
  loading: 'The lamps are being lit',
  no3d: 'This browser cannot draw the moving picture, so you see still ones. Nothing else changes.',

  // ---------- the bar ----------
  rooms: {hall: 'Hall', tubes: 'Three tubes', filters: 'Dark window', plate: 'Lamp and plate', slits: 'Two slits', cabinet: 'Cabinet'},
  bar: {rooms: 'Rooms', hint: 'Hint', pause: 'Pause', clock: 'Time until midnight', past: 'Time since midnight', late: 'Overtime'},

  // ---------- the title page ----------
  dispatch: {
    from: 'From the secretary of the conference',
    time: 'Sunday, half past eleven at night',
    alt: 'A street in Brussels on a wet night. Behind a park gate, steps lead up to a lit door.',
    body: [
      'Tomorrow morning the greatest physicists alive will walk into this building. Albert Einstein is coming, and so is Marie Curie. They have a week to argue about light and electrons.',
      'Theo Maes builds their instruments. He has set up four benches for the first day, and he has locked the programmes and his own notes in a glass cabinet. An hour ago a telegram called him away. His daughter is having her first child, and the night train would not wait.',
      'So tomorrow you will show his benches, and tonight somebody has to open that cabinet. The caretaker will let you in. She locks the hall at midnight.'
    ],
    crew: 'Six to ten players, one shared screen, pencils and the printed props.',
    start: 'Go in out of the rain',
    back: 'Back to the hall'
  },

  // ---------- the lines between the rooms ----------
  passage: {
    skip: 'Skip',
    way: ['It is a quarter to twelve, and still raining.', 'The caretaker already has the door open.', '“That is his cabinet,” she says. “And this is for you.”'],
    sheet: 'She takes the sheet by one corner and walks away with it.',
    open: ['“So that is what he keeps in there,” says the caretaker. She has forgotten her keys.', 'The programmes are here, and so are his notes. The morning can come.']
  },

  letter: {
    title: 'A letter from Theo Maes',
    intro: '“He wrote it standing up,” says the caretaker, “with his coat on.”',
    alt: 'A tall cabinet with glass doors and a brass lock at the end of a lecture hall.',
    text: [
      'To whoever shows my benches tomorrow,',
      'I could have left you the number of this lock. But then you would only have a number, and Madame Curie asks questions.',
      'So work the benches the way I did. Each one gives you a number, and the number opens the drawer under it. In the drawer lies a page from my notebook.',
      'When you have all four pages, set the four numbers on the cabinet in the order I lived them.',
      'The fourth bench is spoiled. On Thursday it showed the prettiest thing I ever built. On Friday it was gone, and I have cleaned everything twice. If you can make it work again, you are better than I am.'
    ],
    sign: 'Theo Maes',
    go: 'Look round the hall',
    note: 'The clock starts when you do.'
  },

  // ---------- the hall ----------
  hall: {
    title: 'The hall',
    alt: 'A lecture hall with four benches under brass lamps. A glass cabinet stands at the back beside a blackboard.',
    first: 'This is where they will all sit tomorrow. Three of the benches are ready. The fourth stands under a sheet, and his cabinet is at the back. Click a bench to walk up to it.',
    left: n => [null, 'One drawer is open, and its number stands on the blackboard.', 'Two drawers are open, and both numbers stand on the blackboard.'][n],
    three: '“Three numbers,” says the caretaker. “Then I may take the sheet off.”',
    four: '“That was the last drawer,” says the caretaker. “Now his lock.”',
    under: 'Under the sheet',
    sheet: '“Not that one,” says the caretaker. “He made me promise. The other three numbers first, then the sheet.”',
    again: 'Read his letter again',
    back: 'Back to the hall',
    bench: 'Back to the bench'
  },

  // ---------- the four benches ----------
  numerals: {tubes: 'I', filters: 'II', plate: 'III', slits: 'IV'},
  benches: {
    tubes: {
      title: 'The three tubes',
      alt: 'A bench with three glass tubes, a coil, a spectroscope and an open atlas.',
      note: [
        'Every gas glows in colours of its own, and no two gases are alike. The eye cannot tell, because it mixes the colours into one. The spectroscope spreads them out again.',
        'The label has come off the third tube. Find it in the atlas. The number beside its name opens the drawer.'
      ],
      papers: {note: 'His note', atlas: 'The atlas'},
      atlasLead: 'What each gas shows in a spectroscope, from violet to red.',
      pins: {hydrogen: 'Hydrogen', neon: 'Neon', third: 'No label', coil: on => (on ? 'Coil on' : 'Coil off'), eye: 'Eyepiece', atlas: 'Atlas'},
      rail: {open: 'Opening', openSay: n => `${n} of 10`, coil: 'Coil', tube: 'In the holder', tubes: {hydrogen: 'Hydrogen', neon: 'Neon', third: 'No label'}},
      dark: 'It is dark in there. Nothing is glowing in front of the spectroscope.',
      say: g => `You are looking at ${g}.`,
      seen: {hydrogen: 'the light of hydrogen', neon: 'the light of neon', third: 'the light of the tube without a label'}
    },
    filters: {
      title: 'The dark window',
      alt: 'A brass rail with a lamp at one end, two fixed filters and a small dark window at the other end. A third filter lies loose on the table.',
      note: [
        'Light shakes as it flies, and a filter lets through only the light that shakes its way. The first filter on the rail stands upright. The second lies level. Whatever passes the one cannot pass the other, so the window at the end stays dark.',
        'There is a number in that window all the same, etched into the glass. I have read it many times with this lamp and these three filters. Nobody believes me until they see it.'
      ],
      papers: {note: 'His note', table: 'His measurements'},
      tableLead: 'I turned one filter behind another and wrote down how much light was left.',
      tableHead: ['Angle between them', 'Light left'],
      angle: a => `${a} degrees`,
      light: p => (p ? `${p} in 100` : 'None'),
      pins: {loose: 'Loose filter', window: 'Window', lamp: 'Near the lamp', middle: 'In the middle', near: 'Near the window', table: 'Back on the table'},
      rail: {turn: 'Turn', turnSay: a => `${a} degrees from upright`, place: 'Loose filter', places: {table: 'On the table', lamp: 'Near the lamp', middle: 'In the middle', window: 'Near the window'}},
      say: b => (b < 0.02 ? 'The window is dark.' : b < 0.55 ? 'Something shows in the window. It is faint.' : b < 0.9 ? 'The window is bright.' : 'The window is as bright as it gets.')
    },
    plate: {
      title: 'The lamp and the plate',
      alt: 'A lamp, a holder for coloured glass, a metal plate in a glass bulb and a meter with a needle.',
      note: [
        'Light can knock electrons out of metal. The meter shows how many are leaving.',
        'A customer in Ghent wrote that his plate was broken. He had shone red light on it and the needle did not move. So he bought a brighter lamp, and it did not move then either. There was nothing wrong with his plate.',
        'Start at violet and go down towards red. One colour is the last that still works. The number on its frame opens the drawer.'
      ],
      papers: {note: 'His note'},
      pins: {lamp: on => (on ? 'Lamp on' : 'Lamp off'), meter: 'Meter'},
      rail: {bright: 'Brightness', brightSay: n => `${n} in 100`, lamp: 'Lamp', filter: 'Filter', none: 'None'},
      say: c => (c < 0.005 ? 'The needle rests at nothing.' : c >= 3 ? 'The needle stands at the end of its scale.' : `The needle shows ${c.toFixed(1)} microamperes.`)
    },
    slits: {
      title: 'The two slits',
      alt: 'A long glass tube with an electron gun at one end, a plate with two shuttered slits and a round glowing screen.',
      week: [
        ['Thursday', 'Both slits open, and the electrons draw bright bands on the screen. Nobody told them to. Counted the bands between the two brass wires, twice, and set the drawer to that number.'],
        ['Friday', 'New battery for the gun. Oiled the shutters. Moved the bench away from the tram line. Put a lamp over the slits, so that everybody can see which slit each electron takes.'],
        ['Saturday', 'No bands since yesterday. Cleaned the screen. Dried the slit plate on the stove. Sent the electrons one at a time, in case they were pushing each other.'],
        ['Sunday', 'Still none. Telegram at half past ten.']
      ],
      papers: {note: 'His week'},
      pins: {
        gun: g => ['Gun off', 'Gun, one at a time', 'Gun at full'][g], a: up => (up ? 'A open' : 'A shut'), b: up => (up ? 'B open' : 'B shut'),
        watch: l => ['Lamp out', 'Lamp low', 'Lamp half up', 'Lamp full'][l], wipe: 'Wipe', screen: 'Screen'
      },
      rail: {
        gun: 'Gun', guns: ['Off', 'One at a time', 'Full'], a: 'Shutter A', b: 'Shutter B', up: 'Open', down: 'Shut',
        lamp: 'Lamp', lamps: ['Out', 'Low', 'Half', 'Full'], wipe: 'Wipe the screen'
      },
      count: (n, a, b) => {
        const many = x => x.toLocaleString('en-GB');
        if (!n) return 'The screen is empty.';
        return `${many(n)} electrons since the last wipe.${a + b ? ` The lamp showed ${many(a)} at slit A and ${many(b)} at slit B.` : ''}`;
      }
    }
  },

  drawer: {
    title: 'The drawer', dial: 'Number', go: 'Try the drawer', up: 'One up', down: 'One down',
    cost: s => `A wrong number costs ${s} seconds.`,
    fast: 'The drawer is held fast. He has wired it to the bench, and it lets go when the bench has shown you something to read.',
    wrong: s => `The drawer stays shut. Freeing the dial took ${s} seconds.`,
    open: 'The drawer slides open, and there is a page in it.',
    take: 'Take the page'
  },
  // What lies in the drawers. life is the line that puts the pages in order.
  pages: {
    plate: {
      life: 'The week my daughter was born I polished this plate with one hand and rocked the cradle with the other.',
      work: 'Blue light throws electrons out of the metal however weak the lamp is. Red light never does, however strong. So light must come in grains, and what counts is the size of the grain, not how many there are.'
    },
    tubes: {
      life: 'She had just lost both her front teeth when I let her hold the prism. She put a rainbow on the cat.',
      work: 'An atom has a few colours and no others, the way a bell has its own note. Whoever knows the colours knows the atom.'
    },
    filters: {
      life: 'My right hand never mended after the war, so she held the file for this one and I told her where.',
      work: 'I used to think a filter only holds light back. It does more than that. Light that has come through the slanted one no longer knows that it ever stood upright.'
    },
    slits: {
      life: 'This summer she read me the articles while I turned the brass. She had to sit down a good deal.',
      work: 'Each electron lands in one place, like a grain of sand. All of them together draw bands, as only waves can. I built it, and I still do not understand it.'
    }
  },

  // ---------- the cabinet ----------
  cabinet: {
    title: 'The cabinet',
    alt: 'The brass lock of the cabinet, with four dials in a row and a lever under them.',
    text: 'He wants the four numbers in the order he lived them.',
    pages: 'The pages from the drawers',
    from: (b, d) => `Bench ${b}, number ${d}`,
    shut: b => `The drawer of bench ${b} is still shut.`,
    dial: i => `Dial ${i + 1}`, pull: 'Pull the lever',
    cost: s => `A wrong order costs ${s} seconds.`,
    fast: 'The lever does not move. Some of the drawers are still shut.',
    wrong: (n, s) => `The lever stops halfway. ${['None of the dials has caught.', 'One of the four dials has caught.', 'Two of the four dials have caught.', 'Three of the four dials have caught.'][n]} Setting it back took ${s} seconds.`,
    openAlt: 'The cabinet stands open. Inside are programmes, notebooks and small brass instruments under a warm light.',
    go: 'Let it be morning'
  },

  // ---------- the next morning ----------
  morning: {
    title: 'A quarter to nine',
    intro: 'Twenty-nine people are due on these steps to have their picture taken. A boy from the telegraph office gets here first.',
    alt: 'The steps in the morning, with a row of nine empty chairs and a camera on a tripod.',
    from: 'Telegram from Theo Maes',
    wire: ['GIRL STOP BOTH WELL STOP', 'WHAT WAS WRONG WITH MY BANDS STOP', 'THEO'],
    ask: 'The boy waits for an answer. What do you send?',
    replies: [
      {id: 'dirt', text: 'DIRT ON THE SCREEN', back: ['CLEANED IT TWICE STOP', 'TRY AGAIN STOP THEO']},
      {id: 'crowd', text: 'TOO MANY ELECTRONS AT ONCE', back: ['SENT THEM ONE AT A TIME STOP', 'NO DIFFERENCE STOP THEO']},
      {id: 'nothing', right: true, text: 'NOTHING STOP YOU WERE LOOKING', back: ['THEN WE MUST LEARN NOT TO LOOK STOP', 'THEO']},
      {id: 'damp', text: 'DAMP IN THE SLIT PLATE', back: ['DRIED IT ON THE STOVE STOP', 'BURNT MY THUMB STOP THEO']}
    ],
    answer: 'His answer comes back within the hour.',
    go: 'See what became of it'
  },

  // ---------- the ending ----------
  end: {
    title: 'What became of his benches',
    alt: 'The empty chairs on the steps, seen from behind the camera on its tripod.',
    time: (t, over) => (over ? `You opened the cabinet ${t} after midnight. The caretaker sat in the last row until the end. She says she has waited longer for professors.` : `You opened the cabinet with ${t} to spare, and the programmes lay ready before anybody came.`),
    stats: {left: 'Left before midnight', over: 'After midnight', hints: 'Hints taken', added: 'Time added', pulls: 'Lever pulls'},
    cards: [
      {year: '1905', title: 'Light comes in grains', body: 'Albert Einstein was 26 and worked in a patent office when he said so. The sensor in a phone camera counts those grains.'},
      {year: '1913', title: 'Atoms have colours of their own', body: 'Niels Bohr explained why. Your third tube was helium, which was seen in the light of the sun before anybody found it on earth.'},
      {year: '1922', title: 'Measuring changes what you measure', body: 'Otto Stern and Walther Gerlach sent silver atoms past a magnet, and each atom had to choose one of two ways. Theo could not afford such a magnet, so he shows it with light and three filters.'},
      {year: '1927', title: 'Electrons travel like waves', body: 'Clinton Davisson and Lester Germer saw it in New York and George Thomson saw it in Aberdeen, all in the year of this meeting.'}
    ],
    close: ['The bands on Theo’s screen are the reason a quantum computer works.', 'The lamp is the reason it is so hard to build.'],
    honest: 'Nobody had a bench like the fourth one in 1927. The first true experiment with electrons and slits was done by Claus Jönsson in 1961.',
    trail: [['The past', 'The Cabinet of Light I and II'], ['The present', 'Decoherence'], ['The future', 'The Lost City']],
    again: 'Start again for a new crew',
    credits: 'The 3D scenes are drawn with three.js (MIT licence). Some of the furniture and most of the surfaces come from Poly Haven (CC0). The lettering is set in Commissioner, Cardo and Caveat under the SIL Open Font Licence.'
  },

  // ---------- the caretaker and the clock ----------
  watch: {
    600: '“Ten minutes,” says the caretaker, and puts out a lamp.',
    300: '“Five,” she says, and puts out another.',
    120: '“Two minutes. I have the key in my hand.”',
    0: 'The clock strikes twelve. The caretaker sits down in the last row. “Go on,” she says. “I have waited for professors before.”'
  },
  pause: {title: 'The clock has stopped', text: 'Nobody will put out a lamp until you come back.', go: 'Carry on', reset: 'Reset for a new crew', sure: 'Press again and all progress is lost'},

  // ---------- hints ----------
  // Three for a step, then a report as often as the crew likes. A wrong number is named first.
  hints: {
    ui: {
      title: 'A hint', step: 'What you are working on',
      intro: 'Each hint is about the step you are on now. If the last number you tried was wrong, it says so first and gives you a clue.',
      cost: s => `A hint costs ${s} seconds.`,
      take: 'Take a hint', another: 'Take another hint', whereNow: 'Where do we stand?', back: 'Back to the bench', backHall: 'Back to the hall', backCabinet: 'Back to the cabinet',
      spent: 'You have read every hint for this step. Ask again and you will hear where you stand, as often as you need.',
      progressHead: 'Where you stand', over: 'There is nothing left to ask. The cabinet is open.',
      when: (t, past) => (past ? `Asked ${t} after midnight.` : `Asked with ${t} left.`)
    },
    steps: {
      'tubes.light': {
        name: 'The tube without a label',
        tiers: [
          'The holder takes one tube at a time, and nothing glows until the coil is on.',
          'You know what two of the tubes are. Try one of them first, look through the eyepiece and find it in the atlas. Then you know how the atlas works.',
          'Put the tube without a label in the holder, switch on the coil and look through the eyepiece while it glows.'
        ]
      },
      'tubes.sharpen': {
        name: 'Colours that run together',
        tiers: [
          'If one colour runs into the next, too much light is coming in at the front of the spectroscope.',
          'In 1860 Robert Bunsen and Gustav Kirchhoff looked at a little mineral water this way and saw two thin blue lines that were on nobody’s list. They had found a new metal and called it caesium. With wide, soft lines they would have missed it.',
          'There is a screw at the front that sets the opening. Close it until you see thin lines. They get dimmer, and that does not matter.'
        ]
      },
      'tubes.match': {
        name: 'Finding it in the atlas',
        tiers: [
          'Your gas must have all of its lines in the same places as in the atlas, with none missing and none left over.',
          'Begin with the brightest line and cross out every gas that has nothing there. Then do the same with the next one.',
          'Two gases have a bright yellow line in almost the same place. Look at what else they have, and above all at the red end.'
        ]
      },
      'filters.place': {
        name: 'The loose filter',
        tiers: [
          'He says he read the window with three filters. Two of them are fixed to the rail.',
          'In 1808 Étienne Louis Malus was looking through a crystal at the evening sun in the windows of the Luxembourg Palace. He turned the crystal, and the sun in the glass went dim and came back. What light can still do depends on what it has just passed.',
          'The loose filter can stand in three places on the rail. In two of them the window stays dark however you turn it.'
        ]
      },
      'filters.turn': {
        name: 'Turning the loose filter',
        tiers: [
          'It may stand in a good place and still be turned the wrong way. Turn it slowly and watch the window.',
          'His measurements help here. The light has to get from the upright filter to yours, and then from yours to the level one. For each angle, multiply the two numbers.',
          'If you can already make out a number, do not stop there. See whether the window can get any brighter.'
        ]
      },
      'filters.read': {
        name: 'Reading the window',
        tiers: [
          'Read the window when it is at its brightest.',
          'The number has thick strokes and thin ones, and the thin ones need the most light. Does it still look the way it did at first?',
          'Turn the filter a little to one side and back again. Every stroke that comes and goes belongs to the number.'
        ]
      },
      'plate.current': {
        name: 'A needle that does not move',
        tiers: [
          'The needle moves when electrons leave the plate. Red light does nothing to it. There are five more colours in the block.',
          'Robert Millikan was sure that Einstein was wrong about light. He measured for ten years to prove it, and in 1916 he had to write that Einstein’s sum was right every time.',
          'Start at the far end of the block, with violet. Once you have seen the needle move, you know what to look for.'
        ]
      },
      'plate.edge': {
        name: 'Where it stops',
        tiers: [
          'When the lamp is weak the needle moves so little that you can miss it. Turn the lamp up before you say that a colour does nothing.',
          'Make a list of the six colours and write down for each one whether the needle moves. Keep the lamp the same for all of them.',
          'Somewhere between violet and red it stops, all at once. You want the last colour before that.'
        ]
      },
      'plate.frame': {
        name: 'The last colour that works',
        tiers: [
          'The number you want is on a frame, not on the meter.',
          'Go back to the place where the needle stopped moving and try the colours on both sides of it once more.',
          'Turn the lamp all the way up for those two. One of them moves the needle. The other never will.'
        ]
      },
      'slits.open': {
        name: 'The way it stood on Thursday',
        tiers: [
          'On Thursday both slits were open. Look at the two shutters.',
          'The box counts the electrons. Set the gun to full and let a few thousand of them arrive.',
          'With both shutters open and the gun at full the screen fills in a few seconds. What you see then is what he saw on Friday.'
        ]
      },
      'slits.lamp': {
        name: 'What happened on Friday',
        tiers: [
          'Theo has tried everything that could be broken. Read his Friday once more. He did four things that day.',
          'In 1909 Geoffrey Taylor made the light in an experiment like this one so weak that a single picture took three months. The bands were as sharp as ever. So it does not matter how many arrive at once.',
          'Undo his Friday one thing at a time and wipe the screen after each. Three of the four things only happened once. One is still going on while the electrons fly.'
        ]
      },
      'slits.wipe': {
        name: 'Old marks',
        tiers: [
          'The screen keeps every mark until you wipe it, the old ones too.',
          'Change one thing, wipe the screen and let it fill again. Then you know what that one thing did.',
          'If the picture is still cloudy after a wipe, something is still different from Thursday.'
        ]
      },
      'slits.count': {
        name: 'Counting the bands',
        tiers: [
          'Count only the bright bands between the two brass wires.',
          'If you are not sure where one band ends, let more electrons arrive.',
          'One band stands exactly in the middle. There are as many on its left as on its right.'
        ]
      },
      'cabinet.order': {
        name: 'The order of the pages',
        tiers: [
          'He does not want them in the order of the benches. Read the end of his letter again.',
          'Each page says something about his daughter. There is no date on any of them, but she is not the same age on any two.',
          'Lay the pages in the order in which she grew up. Then look at which drawer each page came from, and set the numbers of those drawers.'
        ]
      }
    },
    // the warning in red about the last wrong number, and the clue that goes with it
    wrong: {
      tubes: n => [`The last number you tried on this drawer was ${n}. That is not it.`, 'More than one gas has a line where yours is brightest. Check all the others.'],
      filters: n => [`The last number you tried on this drawer was ${n}. That is not it.`, 'You may have read the window before it was at its brightest.'],
      plate: n => [`The last number you tried on this drawer was ${n}. That is not it.`, 'Try the colours next to the one you chose, with the lamp turned up.'],
      slits: n => [`The last number you tried on this drawer was ${n}. That is not it.`, 'Count again, and only between the two wires.'],
      cabinet: n => [['None of your dials has caught.', 'Only one of your dials has caught.', 'Two of your dials have caught.', 'Three of your dials have caught.'][n], 'The numbers may be right and still stand in the wrong places.']
    },
    // where the crew stands, one sentence for each thing it has done or not done yet
    report: {
      tubes: s => [
        `${{hydrogen: 'The hydrogen tube is', neon: 'The neon tube is', third: 'The tube without a label is'}[s.tubes.held] || 'No tube is'} in the holder, and the coil is ${s.tubes.coil ? 'on' : 'off'}.`,
        `The opening stands at ${s.tubes.open} of 10.`,
        s.tubes.seen ? 'You have seen the lines of the third tube clearly.' : 'You have not seen the lines of the third tube clearly yet.'
      ],
      filters: s => [
        s.filters.place === 'table' ? 'The loose filter lies on the table.' : `The loose filter stands on the rail, turned ${s.filters.turn} degrees from upright.`,
        s.filters.best < 0.02 ? 'The window has been dark all the time.' : s.filters.best < 0.9 ? 'The window has been bright, but not as bright as it can be.' : 'You have seen the window at its brightest.'
      ],
      plate: (s, names) => [
        `The lamp is ${s.plate.lamp ? `on, at ${s.plate.bright} in 100` : 'off'}.`,
        s.plate.live.length ? `The needle moved for ${names(s.plate.live)}.` : 'The needle has not clearly moved yet.',
        s.plate.dead.length ? `With a bright lamp it did not move for ${names(s.plate.dead)}.` : 'You have not tried a colour that does nothing with a bright lamp.'
      ],
      slits: s => [
        `Shutter A is ${s.slits.a ? 'open' : 'shut'} and shutter B is ${s.slits.b ? 'open' : 'shut'}.`,
        `The gun is ${['off', 'sending one at a time', 'at full'][s.slits.gun]}, and the lamp is ${['out', 'low', 'half up', 'full'][s.slits.lamp]}.`,
        s.slits.seen ? 'You have had clear bands on the screen.' : 'You have not had clear bands on the screen yet.'
      ],
      cabinet: s => ['You have all four pages.', s.cabinet.caught == null ? 'You have not pulled the lever yet.' : `At the last pull ${['none', 'one', 'two', 'three'][s.cabinet.caught]} of the four dials caught.`]
    }
  },

  // ---------- what stands on the printed props and nowhere on the screen ----------
  props: {
    letter: 'The letter from Theo Maes',
    seen: 'What you see in the eyepiece', draw: 'Draw a line for every colour you see, and make the bright ones thick.',
    tried: 'What you have tried', triedHead: ['Where the loose filter stood', 'Angle', 'What the window showed'],
    list: 'The customer from Ghent',
    ghent: ['Dear Mr Maes,', 'The plate you sold me does not work. I have shone red light on it for an hour and the needle has not moved. I then bought the strongest lamp in Ghent, and it still has not moved. I should like my money back.'],
    ghentSign: 'J. De Smet', ghentReply: 'There is nothing wrong with his plate. Sent him a piece of blue glass, free of charge.',
    six: 'Six filters', sixHead: ['Colour', 'The needle with a weak lamp', 'The needle with a strong lamp'],
    changed: 'What you have changed', changedHead: ['We changed', 'The screen showed'],
    pages: 'Pages from his notebook', pagesLead: 'For the organiser. Cut these four apart before the game and hand one over each time a drawer opens.',
    from: n => `From the drawer of bench ${n}`
  }
};
if (typeof module !== 'undefined') module.exports = CONTENT;
