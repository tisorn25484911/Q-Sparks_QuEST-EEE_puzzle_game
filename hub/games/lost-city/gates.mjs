// Which words of The Lost City the browser may hold, and from when. See games/decoherence/gates.mjs for how it is read.
const under = (at, names) => names.split(' ').map(n => `${at}.${n}`);
export default {
  open: ['title', 'subtitle', 'build', 'span', 'mmss', 'dispatch', 'lab', 'time', 'passage.skip', 'passage.descent', 'hints.ui', 'shift.title',
    // functions: they are part of the program and hold no answer
    'chamber.scan.signs', 'shift.play', 'shift.compare.count', 'shift.scan.found', 'dawn.report.overNote', 'dawn.report.entry',
    ...under('chamber.archive', 'shelves.read problem.length pass.checking size'), ...under('chamber.archive.seal', 'stepOf folder leftCount tile row wrongCost'), ...under('shift.restore', 'turnName price'),
    ...under('shift.tune', 'stopped test ranFound ranMiss'), ...under('shift.tune.machine', 'samples waiting replace'),
    ...under('shift.tune.job', 'sub sampling nowhere bar shelf adding added how chosen check checking wrong spent only found')],
  packs: {
    hall: [...under('chamber', 'title intro walls notebook scan'), ...under('chamber.archive', 'title asleep prompt help walls wake wakeNo screen pass.name grover.name'), 'shift.restore.order'],
    awake: ['chamber.scan.pieces.door', ...under('chamber.scan.pieces.terminal', 'readAwake sayAwake'), ...under('chamber.archive', 'woke wordsIn shelves awake pass grover record.titles'), 'passage.survey'],
    box: ['chamber.archive.grover.lockedOpen', 'chamber.archive.seal'],
    shift: [...under('chamber.scan.pieces.terminal', 'readOpen sayOpen'), ...under('chamber.archive.grover', 'open toShift'), 'shift'],
    restored: [...under('shift.restore', 'found next'), 'shift.scan', 'shift.alt.scan'],
    sized: [...under('chamber.archive', 'forecast foundByPass'), ...under('shift.scan', 'review foundText next')],
    tune: ['chamber.manual', 'shift.tune', 'shift.alt.tune'],
    found: ['chamber.archive.record', 'shift.record', 'shift.alt.record', 'door', 'passage.leave'],
    dawn: ['dawn', 'passage.opens']
  },
  // the name of the reversed scanner goes out in one sentence of its own, once the machine has accepted it
  server: ['hints.steps', 'hints.warn', 'shift.restore.foundText', 'door.inspectLive'],
  // the films and pictures of a room, for a computer without 3D. The mission begins in the laboratory, so its own are open
  media: {
    hall: ['lab-open-loop', 'lab-open-poster', ...'intro start poster wallA wallB copyC copyD notebook terminal'.split(' ').map(n => `hall-${n}`)],
    awake: ['hall-lit', 'hall-awake', 'hall-door'],
    shift: ['hall-open', ...'needs copies cables woken compare restore turned'.split(' ').map(n => `shift-${n}`)],
    restored: ['shift-accepted', 'shift-scan'], tune: ['shift-tune'], found: ['shift-record', 'shift-gone', 'shift-door'], dawn: ['ending', 'ending-poster']
  },
  never: ['744353', 'ΔΙΟΔΩΡΟΣ', '"3436"', 'ΑΣΠΙΣ', 'aspis, the shield', 'ΗΛΙΟΣ', 'ΥΔΩΡ', 'ΓΑΙΑ', 'B7E151628A', 'WHItehall', 'Akira Kurosawa', 'Around 240 BC', '823,549', 'scanner had left and right', 'What lifts the harbour out of darkness and stands']
};
