// Which words of Decoherence the browser may hold, and from when. The longest path that fits a line decides about it, and the
// build stops when a line fits none, so a new sentence in content.js cannot slip out unseen.
//   open     in the page from the start
//   packs    sent by the server once the crew has earned them (EARNED in server/rules/decoherence.ts says when)
//   server   never sent as they stand: refusals, warnings and hints go out one at a time, as the answer to a command
export default {
  open: ['title', 'subtitle', 'plural', 'list', 'PEOPLE', 'rooms', 'ready', 'skip', 'next', 'prev', 'close', 'evidence.open', 'evidence.title', 'evidence.close', 'evidence.tabs', 'evidence.none', 'evidence.papersNote', 'evidence.pair', 'evidence.fold', 'evidence.tries', 'evidence.print',
    'evidence.bridgeText', 'evidence.fresh', 'hud', 'pause', 'hints.ui', 'alt.desk', 'alt.front', 'alt.shore', 'alt.face', 'alt.dock', 'packets.welcome', 'packets.cover', 'packets.folds', 'ending.debrief', 'ending.rehearsal', 'debrief.stats',
    // functions: they are part of the program and hold no answer
    'measure.rows', 'store.job', 'store.stop', 'store.size', 'predict.port', 'predict.between', 'bridge.channel', 'count.strip', 'count.text', 'count.less', 'count.more', 'count.of', 'ending.strip', 'debrief.at', 'packets.I', 'packets.II'],
  packs: {
    store: ['store', 'beats.store', 'alt.store', 'evidence.headings.store', 'packets.pairs.*.job'],
    stored: ['store.found', 'store.foundText', 'store.receipt', 'store.fits', 'store.spills', 'store.line', 'store.whatNow', 'store.small', 'store.big', 'evidence.headings.small', 'evidence.smallText'],
    recipe: ['recipe', 'alt.recipe', 'evidence.headings.recipe'],
    recipeDone: ['recipe.found', 'recipe.foundText', 'recipe.go', 'evidence.recipeText'],
    predict: ['predict', 'beats.predict', 'alt.bridge', 'packets.pairs.*.signal', 'packets.pairs.*.link', 'packets.pairs.*.target'],
    bridge: ['bridge', 'evidence.headings.bridge'],
    bridgeDone: ['bridge.found', 'bridge.foundText', 'bridge.go'],
    measure: ['measure', 'measure.axis', 'beats.measure', 'alt.monitor', 'evidence.headings.contrast', 'packets.III', 'packets.pairs.*.note'],
    measured: ['measure.both', 'measure.bothText', 'measure.go'],
    explain: ['explain'],
    repaired: ['fresh', 'during.isolate', 'evidence.headings.repair', 'evidence.repairText'],
    freshDone: ['fresh.found', 'fresh.foundText', 'fresh.go'],
    run: ['run', 'beats.run', 'during.run', 'packets.IV', 'packets.practice'],
    ran: ['count', 'count.bookings', 'alt.reader', 'evidence.headings.report'],
    signed: ['ending', 'alt.end', 'alt.window', 'alt.sill', 'alt.label'],
    late: ['timeout'],
    debrief: ['debrief', 'store.receipt', 'store.fits', 'store.spills', 'store.line', 'measure.axis', 'count.bookings']
  },
  server: ['hints.steps', 'hints.warn', 'hints.progress', 'store.wrong', 'store.smallSaid', 'recipe.wrong', 'bridge.wrong', 'explain.wrong', 'explain.retune', 'explain.cool', 'explain.same', 'count.wrong'],
  // pictures for a computer without 3D that show something a crew has to find out first. They come from the server as well
  media: { stored: ['store', 'store-band', 'store-front', 'desk', 'desk-band'], signed: ['label', 'label-front', 'reader', 'reader-band', 'end-front'], measure: ['monitor', 'monitor-band', 'monitor-front'] },
  // whatever is on this list must never turn up in anything a stranger can download. inspect-release.mjs looks for every one
  never: ['30 spins', '16 TiB', 'alternating scan recommended', 'random phase noise', 'FLIP KEEP FLIP FLIP KEEP', 'UDUDUDDU', 'DUUDUDUD', 'UDUUDUUD', 'DUDUDUDU', 'UUDUDDUD', '0.82 long', 'Twenty-nine out of thirty-five']
};
