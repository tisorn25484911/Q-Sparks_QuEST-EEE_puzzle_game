// The ways through the four stories, from the solution books that are published with the offline editions. The tests, the
// rehearsal and the practice room walk along them. A private variant brings a file of its own, and that file stays outside this repository.

// Decoherence: one list of moves for each stage.
export const DC = {
  storage: [['testStore', { place: { 28: 4, 29: 8, 30: 16, 31: 32, 32: 64 }, limit: 30, request: 16384 }], ['go', { step: 'recipe' }], ['prepare', { k: 'plus' }], ['go', { step: 'predict' }]],
  'phase-bridge': [['show', { guess: { AB: true, EA: false } }], ['go', { step: 'bridge' }], ['testBridge', { flips: [1, 0, 1, 1, 0] }], ['go', { step: 'measure' }]],
  contrast: [['measure', { k: 'y' }], ['measure', { k: 'p' }], ['go', { step: 'explain' }], ['commit', { fault: 'noise', evidence: 'joint', action: 'isolate' }], ['again', {}], ['freshTest', {}], ['go', { step: 'run' }]],
  'last-run': [['run', {}], ['sign', { counts: [6, 6, 5, 7, 5], booking: 'alternating' }]]
};
// The Cabinet of Light I: a move, what it says, and what stands on the benches while it is made.
export const CL = {
  tubes: [['look', { view: 'tubes.close', marks: {} }, { tubes: { held: 'third', coil: true, open: 2 } }], ['try', { bench: 'tubes', n: 2 }]],
  filters: [['look', { view: 'filters', marks: {} }, { filters: { place: 'rail', x: 0.04, turn: 45 } }], ['try', { bench: 'filters', n: 8 }]],
  plate: [['look', { view: 'plate', marks: {} }, { plate: { lamp: true, bright: 100, filter: 'green' } }], ['look', { view: 'plate', marks: {} }, { plate: { lamp: true, bright: 100, filter: 'yellow' } }], ['try', { bench: 'plate', n: 4 }]],
  slits: [['unveil', {}], ['look', { view: 'slits', marks: {} }, { slits: { gun: 2, a: true, b: true, lamp: 0 } }], ['look', { view: 'slits', marks: { '110': 2000 } }], ['try', { bench: 'slits', n: 5 }]],
  cabinet: [['pull', { dials: [4, 2, 8, 5] }]]
};
// The Cabinet of Light II in the same way. The cup swings from 55 to 6 degrees at one distance, and the glass is the one of the solution book.
export const SWING = Array.from({ length: 50 }, (_, i) => [110 - 2 * i, 340, 60]);
export const GLASS = [[110, 0], [125, 0], [146, 67], [160, 122], [162, 157], [150, 178], [110, 178]];
export const CL2 = {
  dg: [['look', { view: 'dg' }, { dg: { gun: true, beam: 60, angle: 55, reach: 3.4, held: false } }], ['look', { view: 'dg', path: SWING }], ['try', { bench: 'dg', n: 5 }]],
  helium: [['look', { view: 'helium' }, { helium: { coil: true, ring: 63 } }], ['try', { bench: 'helium', n: 6 }]],
  photo: [['look', { view: 'photo' }, { photo: { lamp: true, apart: true, candle: false, curtain: false, x: 1.1 } }], ['try', { bench: 'photo', n: 0 }]],
  lens: [['light', { shapes: [GLASS] }], ['try', { bench: 'lens', n: 18 }]],
  cabinet: [['pull', { dials: [5, 6, 0, 18] }]]
};
// The Lost City, stage by stage. go makes one move and gives the answer back, and S is what the crew sees after it.
export const LC = { frames: ['A', 'B', 'C', 'D'], couplings: ['000101', '100111', '010000', '110111'].map(m => [...m].map(Number)), starts: ['−287.7', '-281.6', '−289.4', '-284,2'], qubits: [25, 29, 26, 28], dials: ['3', '7', '2', '5'], account: { pick: ['mira', 'arun'], flip: { c: true, d: false }, fault: 'mira' }, letters: { l: 'Α', e: 'Σ', j: 'Π', c: 'Ι' } };
export const readLabels = run => { const n = new Map(); for (const [a, x] of run.seen) if (a) n.set(`${a} ${x}`, (n.get(`${a} ${x}`) ?? 0) + 1); const [best] = [...n].sort((x, y) => y[1] - x[1]); return best && best[1] > 1 ? +best[0].split(' ')[0] : 0; };
export const CITY = {
  laboratory: async go => { await go('gate', { lamps: [0, 0, 1, 0, 0, 1] }); },
  'marble-doorway': async go => {
    for (let i = 0; i < 4; i++) {
      await go('prep', { i, value: LC.starts[i] });
      const { out } = await go('run', { i, svc: 'quantum', t: LC.qubits[i] }, { fw: LC.frames, cpl: LC.couplings }), [bin] = out.readings.reduce((a, b) => (b[1] > a[1] ? b : a));
      await go('file', { bin });
    }
    await go('pull', { dials: LC.dials });
  },
  'hall-of-signs': async go => { await go('wake', { a: 'ΗΛΙΟΣ', b: 'ύδωρ' }); },
  'keepers-lock': async go => { await go('box'); await go('look', { n: 289 }); await go('seal', { v: '3436' }); },
  'last-shift': async (go, S) => {
    await go('submit', LC.account); await go('pass'); await go('test', { reg: 40, turns: 820_000 });
    // a run may name no shelf twice, and then an honest crew takes four more samples or runs again
    for (let n = 0; n < 40 && !S().slip; n++) { await go('grover', { reg: 40, turns: 820_000, n: 8 }); if (!readLabels(S().shift.run)) await go('more', { run: S().shift.run.id }); const aisle = readLabels(S().shift.run); if (aisle) await go('check', { run: S().shift.run.id, aisle }); }
  },
  'inner-door': async go => { for (const [s, l] of Object.entries(LC.letters)) await go('letter', { s, l }); await go('open', { pin: '744353' }); }
};
// A wrong try for each game that costs what the game says and gives nothing away.
export const SLIP = {
  decoherence: { stage: 'storage', kind: 'testStore', input: { place: { 28: 4, 29: 8, 30: 16, 31: 32, 32: 64 }, limit: 31, request: 16384 } },
  'cabinet-of-light': { stage: 'tubes', kind: 'try', input: { bench: 'tubes', n: 3 } },
  'cabinet-of-light-ii': { stage: 'dg', kind: 'try', input: { bench: 'dg', n: 3 } },
  'lost-city': { stage: 'laboratory', kind: 'gate', input: { lamps: [1, 0, 1, 0, 0, 1] } }
};
/** One story as a list of stages. Each is a function that makes its moves with go(kind, input, draft) and reads the room with S(). */
const listed = way => Object.entries(way).map(([stage, moves]) => [stage, async (go, S, rest) => { for (const [k, i, draft] of moves) { if (stage === 'slits' && k === 'look' && !draft) await rest?.(10_000); await go(k, i, draft); } }]);
export const WAYS = { decoherence: listed(DC), 'cabinet-of-light': listed(CL), 'cabinet-of-light-ii': listed(CL2), 'lost-city': Object.entries(CITY) };
