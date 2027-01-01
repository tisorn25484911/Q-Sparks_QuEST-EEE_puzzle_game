// What the description page of each story says, in the voice of somebody who writes about films.
//
//   Strangers read this before they play. Say where a story comes from and which ideas wait in it, and stop before anything that a crew has
//   to find out. Never say why the fourth bench of The Cabinet of Light I stopped, which of two machines to trust, or what the signs are.
//   The voice is made up, and the facts are not. Every date is in the CREDITS.md of its game, with a source, and every
//   inspiration is in the handoff or the design guide of its game.
//   Plain sentences in British English, without long dashes, semicolons or colons, as in the games.
//   npm run inspect reads this file too, and stops when it holds an answer or a line that has to be earned.
import type { GameId } from './stories';

export type Review = {
  /** The picture behind the title, for somebody who cannot see it, and the story in a few lines. */
  alt: string; intro: string;
  /** Where the story comes from, and the ideas that a crew explores. */
  from: { head: string; text: string[]; alt: string };
  ideas: { head: string; text: string[]; alt: string; list: [plain: string, name: string][] };
  /** A clip of real play and three pictures, each with a line under it. */
  play: { alt: string; line: string }; shots: { alt: string; line: string }[];
  /** Who and what should be at the table. */
  table: string;
};
export const REVIEWS: Record<GameId, Review> = {
  'cabinet-of-light': {
    alt: 'Brussels on a wet night. Behind an open gate, steps lead up to a red door with a lamp beside it.',
    intro: 'Tomorrow morning the greatest physicists alive will sit down in a lecture hall in Brussels. Theo Maes has built four experiments for them. Then a telegram calls him to the night train, and his notes stay behind in a locked glass cabinet. You have until midnight to open it.',
    from: {
      head: 'You never see Einstein',
      text: [
        'You see his chair. It is the cleverest thing about The Cabinet of Light I, and it sets the tone for the rest. In October 1927 twenty-nine of the best minds in physics really did come to Brussels, to argue for a week about light and electrons. Einstein and Bohr began at breakfast and were still at it over dinner. Somebody took a photograph of them all on the steps, and you may well have seen it.',
        'This story has the nerve to turn up one night early. The chairs are empty, rain runs down the windows, and the man who built the experiments is on his way to the station. Theo Maes never lived, and neither did his night train. But if you have ever had something work on Thursday and fail on Friday for no reason at all, you will believe in him at once.'
      ],
      alt: 'Three rows of empty wooden chairs in a lecture hall, under one warm lamp.'
    },
    ideas: {
      head: 'What did humanity discover about nature that made quantum computing possible?',
      text: [
        'Nobody gives a lecture. There is a coil to switch on, a filter to turn and a lamp that you can make as bright as you like. You try something, you frown, you try it again, and before long you have seen for yourself what those twenty-nine people were arguing about.',
        'The fourth bench stands under a sheet. I promised the caretaker not to say what is on it. I can only tell you that quantum computers begin there.'
      ],
      alt: 'A metal plate inside a glass bulb, lit by a violet beam. Squares of coloured glass stand in front of it.',
      list: [['Why every gas glows in colours of its own', 'Atomic spectra'], ['What a filter does to light', 'Polarisation'], ['Why a brighter lamp is not always enough', 'The photoelectric effect'], ['What stands under the sheet', 'Find out for yourself']]
    },
    play: { alt: 'The game on a laptop. Somebody walks up to a bench and switches on a coil, and a tube glows pink. At another bench the lamp is turned up as far as it goes, and the needle of the meter does not move.', line: 'You turn the lamp up, and the needle does not care.' },
    shots: [
      { alt: 'A glass tube on a stand, between a green coil and a brass spectroscope.', line: 'Three tubes of gas. One has lost its label.' },
      { alt: 'A bench hidden under a pale sheet. Behind it, squares of coloured glass stand on another bench.', line: 'The fourth bench. “Not that one,” says the caretaker.' },
      { alt: 'A tall dark cabinet with glass doors and a brass lock. A tall clock stands beside it.', line: 'His cabinet, and the clock you play against.' }
    ],
    table: 'Six to ten people, one laptop, pencils and scrap paper.'
  },
  'cabinet-of-light-ii': {
    alt: 'A brick house in Brussels on a wet night. High under the roof one wide window is lit.',
    intro: 'It is the same night, one floor higher. The printer has sent the label for tomorrow’s lens, and it says that Theo Maes made it. He did not. His daughter Élise did. She signed the glass and locked it in her cabinet, and somebody has to get it out before midnight, so that her name can go where it belongs.',
    from: {
      head: 'Why go back?',
      text: [
        'Every sequel has to answer that question, and this one answers it by climbing the stairs. It is the same wet night, with the same caretaker and the same keys. But now we are in the workshop under the roof, where the work was really done, and the name on the label is wrong.',
        'Élise Maes is invented. What nearly happens to her is not. In 1896 Williamina Fleming found lines in the light of a star that nobody could explain, and they are still called the Pickering series, after the man who ran her observatory. Lester Germer stood at the bench where electrons were first seen to behave like waves, and the Nobel Prize went to his partner. You can feel both of them in this room.'
      ],
      alt: 'A hand in a white cuff holds up a printed label. It says Projection lens, T. Maes. Beside it lies a page of sums in another hand.'
    },
    ideas: {
      head: 'How many bad lenses does it take to make a good one?',
      text: [
        'It is a longer evening than the first, and a harder one. Four benches stand open from the start, and on each of them lies a note from Élise that is half instruction and half apology. The crystal, the gas, the bulb and the glass all belong to real discoveries.',
        'The last bench is the brave one. No answer is hidden in it. You draw a glass of your own, hold it in the light and watch it go wrong. Then you draw another. “Do not be sad if the first one is no good,” she writes. “Ten of mine were not.” Few puzzles are this kind about failure.'
      ],
      alt: 'A black lantern and an empty brass ring on a workbench, with a drawing board in front of them.',
      list: [['Where electrons go when they hit a crystal', 'Electron diffraction'], ['What the colours of a gas say about its atoms', 'Energy levels'], ['Which light can knock electrons out of metal', 'The photoelectric effect'], ['How a piece of glass sends light where you want it', 'Refraction']]
    },
    play: { alt: 'The game on a laptop. Somebody walks up to the bench with the lantern, draws a piece of glass and lights it. The beam goes straight on, and a line says that the window stays dark.', line: 'Your first glass goes wrong. So did hers.' },
    shots: [
      { alt: 'An electron gun, a small crystal on a stand and a brass cup on an arm. Behind them stands a slate with a half circle in chalk.', line: 'A gun for electrons, and a cup to catch them.' },
      { alt: 'A clear bulb on a rail, in front of a band of colours from red to violet.', line: 'One lamp, spread out into all its colours.' },
      { alt: 'A workshop under wooden beams, with four benches, a rocking chair and a tall cabinet at the back.', line: 'Her workshop, just as she left it.' }
    ],
    table: 'Six to ten people, one laptop, pencils, rulers and a calculator.'
  },
  decoherence: {
    alt: 'A dark harbour before sunrise, seen from the deck of a ferry. One window is lit on the far side. A hand holds a phone that is calling the Harbour Materials Lab.',
    intro: 'The phone rings at twenty to six, while it is still dark. Nok is on the first ferry with a magnetic film that took six weekends to make. She has one hour at an instrument on the far shore, and she has to choose what to look for. The machine that could tell her stands in the room behind you, and its signal is fading.',
    from: {
      head: 'Nobody is the villain',
      text: [
        'There is a ferry, a phone call and a machine that will not hold still, and that turns out to be plenty. The two Cabinets look back to 1927. Decoherence looks out of the window. It happens now, in a week like this one, to people you could meet at the coffee machine.',
        'Its light owes something to The Three-Body Problem. The harbour is a cold blue, a single window is lit, and something very large seems to hang on a very small signal. Nok and her teacher Imani are invented, but their trouble is real. The quantum computers of today do lose the thread, and finding out why is a good part of the job.'
      ],
      alt: 'A harbour at night through a laboratory window. A ferry with lit windows crosses the water.'
    },
    ideas: {
      head: 'If quantum computing is possible, why is it so difficult to build a reliable machine?',
      text: [
        'The answer comes in pieces. Five pairs sit round the table, and each of them holds something that the other four need. It is written so that nobody can play the hero. Whoever has the clue must speak up, and whoever has the keyboard must listen.',
        'Then the machine seems to work again, and the story asks its best question. Do you believe it?'
      ],
      alt: 'A concrete laboratory before dawn. A screen says Out of memory, a ferry passes the window, and a steel cylinder hangs beside a clock at twenty to six.',
      list: [['Why an ordinary computer runs out of room', 'Quantum simulation'], ['How two waves add up or cancel out', 'Interference'], ['How a quantum state fades away', 'Decoherence'], ['When to trust a machine you have just repaired', 'Evidence']]
    },
    play: { alt: 'The game on a laptop. Nok calls from the ferry. Then jobs are dragged to the memory they might need, and somebody sets the switches of the bridge.', line: 'One laptop, and five pairs who have to talk.' },
    shots: [
      { alt: 'A dark panel called Phase bridge, with five switches marked A to E. Each can stand at keep or at flip.', line: 'Five switches, and no pair knows them all.' },
      { alt: 'Two hands at an open notebook. It says, ask what the neighbours do. Under the words one arrow points up and one points down.', line: 'Nok’s whole question, in five words.' },
      { alt: 'Nok in a green hat and a yellow coat, looking straight at you.', line: 'She wants to know what you saw, even if you are unsure.' }
    ],
    table: 'Ten people in five pairs, or as few as six, with one laptop and some pencils.'
  },
  'lost-city': {
    alt: 'The scout ship Wayfarer above the night side of Earth. Below it a signal pulses in the dark.',
    intro: 'Nobody has called Earth home for a generation. Then a signal begins to repeat from under a ruined city, and you are the scouts who are sent to answer it. Below the streets four molecules wait in glass, beside a marble door that looks far older than the room around it. Your landing window closes in an hour.',
    from: {
      head: 'The ship turns round',
      text: [
        'Most stories about the end of the world are about getting out. This one is about being called back. You come in over the night side of the Earth, drawn after the photographs that astronauts take from the Space Station, with a green glow along the rim and the first thin line of dawn. It is lovely. Then you notice how few of the lights are on.',
        'Under the ground it becomes another kind of story. If you have played Horizon Zero Dawn or Assassin’s Creed, you know what it is to walk into a ruin where one machine is still running and somebody has left word for whoever comes next. The Lost City belongs to that family. It is quiet and strange, there is dust in the light, and it expects you to read the small print.'
      ],
      alt: 'The night side of Earth from space. Most of it is dark, dawn stands on the rim, and one signal pulses on a coast.'
    },
    ideas: {
      head: 'If humanity finally succeeds in building a quantum computer, what problems would we use it to solve?',
      text: [
        'In 2102 nobody asks that question for fun. You are given an ordinary computer, a quantum one, and four molecules that will not give up their secret at a glance. Every answer costs you minutes. A finer answer costs more.',
        'The story will not tell you which machine to ask, or when you have asked often enough. The clock simply runs on while you argue. It is a cruel idea and a very good one, because real research feels just like that.'
      ],
      alt: 'Four molecules in glass capsules on a dark bench. Beside them stands a marble door with a carved sun and four dials.',
      list: [['What the energy of a molecule can give away', 'Quantum phase estimation'], ['How fine an answer has to be', 'Precision and its price'], ['How to find one thing among very many', 'Quantum search'], ['When you have seen enough to be sure', 'Statistics']]
    },
    play: { alt: 'The game on a laptop. The lander goes down through the cloud. Then the laboratory opens, and somebody looks at one glass capsule after another.', line: 'Down through the cloud, and into the one room that still has power.' },
    shots: [
      { alt: 'A listening dish on a grey moon. Rings spread from a small bright point in the sky, and a planet with rings hangs at the edge.', line: 'Two years ago a listening post heard from home.' },
      { alt: 'A golden quantum processor hangs from the ceiling of a dark laboratory. Beside it a molecule glows in a glass capsule.', line: 'The quantum computer of 2055. It still runs.' },
      { alt: 'A molecule made of many small rings glows inside a glass capsule.', line: 'Somebody hid a code in here.' }
    ],
    table: 'Six to ten people, one laptop, pencils and plenty of scrap paper.'
  }
};
