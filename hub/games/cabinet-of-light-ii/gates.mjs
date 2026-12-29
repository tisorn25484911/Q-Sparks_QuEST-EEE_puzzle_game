// Which words of The Cabinet of Light II the browser may hold, and from when. See games/decoherence/gates.mjs for how it is read.
export default {
  open: ['title', 'subtitle', 'build', 'loading', 'no3d', 'rooms', 'bar', 'dispatch', 'passage', 'letter', 'hall', 'numerals', 'benches', 'power', 'drawer', 'cabinet', 'watch', 'painted', 'pause', 'hints.ui',
    'morning.title', 'morning.alt', 'morning.label', 'morning.was', 'morning.is', 'end.title', 'end.alt', 'end.time'],
  packs: {
    'page-dg': ['pages.dg'], 'page-helium': ['pages.helium'], 'page-photo': ['pages.photo'], 'page-lens': ['pages.lens'],
    opened: ['passage.open', 'cabinet.openAlt', 'cabinet.go', 'morning', 'end']
  },
  // what the card behind the blind and the window on the box look like is said by the rules, as soon as it has been seen
  // what the server says at the start about two benches that nobody has touched
  first: ['The blind is shut.', 'The window on the box is dark.'],
  server: ['hints.steps', 'hints.wrong', 'hints.report', 'props', 'benches.photo.say', 'benches.lens.say'],
  // pictures for a computer without 3D that show what the crew has to see for itself
  media: {
    lines: ['helium.on'], sharp: ['helium.sharp'], yard: ['photo.yard'], spark: ['photo.spark'], glow: ['lens.glow'],
    opened: ['cabinet.open', 'morning', 'morning.named', 'last', 'last.named']
  },
  never: ['The letter in it is an S', 'two strokes meet at the bottom', 'hangs the right way up', 'turn the paper round', 'the very thing that you need', 'one of them stands at 54 degrees', 'a low bump that you may have missed', 'The rail is longer than the colours are',
    'You do not want the light in the middle', 'After that there are only whole numbers left', 'I drew eleven curves for this lens', 'put a hairpin through the hinge', 'Throw sand at a wall', 'DID THEY PUT HER NAME', 'has a name written on it', 'In her own hand', 'Guess a level for the red line', 'hand one over each time a drawer opens', 'dg:5,', 'dg: 5,'],
  // the four marks, the bumps, the lines and the outlines of both letters are numbers and no words. No file for a browser may have them in this order
  numbers: ({ ENGINE: E, DATA }) => ({ 'the four marks': E.CODE, 'the bumps': E.PEAKS.slice(0, 2), 'the lines': E.LINES.slice(0, 2).flat(), ...Object.fromEntries([...DATA.card.map(s => s.pts.slice(0, 3).flat()), ...DATA.window.map(a => a.slice(0, 4))].map((l, i) => [`the letters, part ${i + 1}`, l])) })
};
