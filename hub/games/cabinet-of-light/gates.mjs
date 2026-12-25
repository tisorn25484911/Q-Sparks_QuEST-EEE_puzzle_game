// Which words of The Cabinet of Light the browser may hold, and from when. See games/decoherence/gates.mjs for how it is read.
export default {
  open: ['title', 'subtitle', 'build', 'loading', 'no3d', 'rooms', 'bar', 'dispatch', 'passage', 'letter', 'hall', 'numerals', 'benches', 'drawer', 'cabinet', 'watch', 'pause', 'hints.ui',
    'morning.title', 'morning.alt', 'end.title', 'end.alt', 'end.time'],
  packs: {
    'page-tubes': ['pages.tubes'], 'page-filters': ['pages.filters'], 'page-plate': ['pages.plate'], 'page-slits': ['pages.slits'],
    bare: ['benches.slits.week'],
    opened: ['passage.open', 'cabinet.openAlt', 'morning', 'end']
  },
  server: ['hints.steps', 'hints.wrong', 'hints.report', 'props'],
  // pictures for a computer without 3D that show what the crew has to see for itself
  media: {
    third: ['tubes.third.on'], faint: ['filters.middle.faint'], bright: ['filters.middle.edge', 'filters.middle.lit'],
    'needle-red': ['plate.red.on'], 'needle-orange': ['plate.orange.on'], 'needle-yellow': ['plate.yellow.on'], 'needle-green': ['plate.green.on'], 'needle-blue': ['plate.blue.on'], 'needle-violet': ['plate.violet.on'], 'needle-none': ['plate.none.on'],
    bare: ['hall.bare', 'slits.ab', 'slits.a', 'slits.b', 'slits.none'], dark: ['slits.ab.dark', 'slits.a.dark', 'slits.b.dark', 'slits.none.dark'],
    opened: ['cabinet.open', 'out.morning', 'out.last']
  },
  never: ['an 8 is a 3', "third: 'helium'", 'third:"helium"', 'YOU WERE LOOKING', 'polished this plate', 'both her front teeth', 'never mended after the war', 'read me the articles', 'Your third tube was helium', 'as only waves can', 'Undo his Friday', 'Two gases have a bright yellow line', 'Look at what else they have']
};
