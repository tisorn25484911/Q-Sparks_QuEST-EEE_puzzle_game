import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { closeDb, db } from '../server/db';
import { city as A } from '../server/rules/lost-city';
import { ENGINE as E, CONTENT as C, DATA } from '../server/rules/generated/lost-city.source.js';
// @ts-expect-error a plain script
import gates from '../games/lost-city/gates.mjs';
// @ts-expect-error a plain script
import * as page from '../games/lost-city/client.mjs';
import { CITY, code, guest, LC, passAlone, readLabels, solveCity } from './lib/stage';
afterAll(closeDb);

const STAGES = Object.keys(CITY), HOUR = 3600;
/** Dice that fall the same way on every run of these tests. */
const dice = (seed = 7) => { const next = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }; for (let i = 0; i < 9; i++) next(); return next; };
/** One mission without a room around it. The clock is only what has been charged, because no time goes by here. Between two moves lie ten seconds, unless later says otherwise. */
function mission(o: { left?: number; random?: () => number } = {}) {
  const S = A.fresh(), start = o.left ?? HOUR, random = o.random ?? dice(), left = () => (start - S.penalty) * 1000; let runMs = 0;
  const go = (k: string, i: any = {}, draft?: any, later = 10_000) => { if (draft) A.draft(S, draft); runMs += later; return A.commands[k].run(S, A.commands[k].input.parse(i), { leftMs: left(), usedMs: (HOUR - start + S.penalty) * 1000, runMs, random }); };
  const solve = async (...stages: string[]) => { for (const x of stages) await CITY[x]((k, i, d) => { const r = go(k, i, d); expect(['done', 'right'], `${x} ${k} ${r.text}`).toContain(r.outcome); return r; }, () => S); return S; };
  go('begin'); return { S, go, solve, left };
}
const seen = (S: any) => { const v = A.view(S); return JSON.stringify([v.S, v.K, v.packs.map(p => A.pack(p))]); };

describe('The Lost City follows its own engine', () => {
  it('leads from the laboratory to the maker’s message, whatever the dice say', async () => {
    for (let seed = 1; seed <= 12; seed++) { const { S, solve } = mission({ random: dice(seed) }); for (const [n, x] of STAGES.entries()) { expect(A.place(S).stage).toBe(x); await solve(x); expect(A.stagesDone(S)).toEqual(STAGES.slice(0, n + 1)); } expect(A.done(S)).toBe(true); expect(A.place(S).stage).toBe('complete'); expect(S.finished.used).toBeCloseTo(S.penalty, 6); }
  });
  it('charges what the offline game charges', async () => {
    const { S, go, solve } = mission(), cost = (k: string, i?: any) => (go(k, i).costMs ?? 0) / 1000, both = { fw: LC.frames, cpl: LC.couplings };
    expect(cost('gate', { lamps: [1, 0, 0, 0, 0, 1] })).toBe(15); A.draft(S, both); expect(cost('run', { i: 0, svc: 'classical' })).toBe(5); await solve('laboratory'); expect(cost('prep', { i: 0, value: '-280' })).toBe(15); expect(cost('prep', { i: 0, value: '−287.4' })).toBe(0);
    for (const [t, sec] of [[8, 0], [25, 0], [26, 1], [29, 8], [31, 32]]) expect(cost('run', { i: 0, svc: 'quantum', t })).toBe(sec);
    await solve(); for (let i = 1; i < 4; i++) go('prep', { i, value: LC.starts[i] });
    for (let i = 0; i < 4; i++) { const { out } = go('run', { i, svc: 'quantum', t: LC.qubits[i] }) as any; go('file', { bin: out.readings.reduce((a: number[], b: number[]) => (b[1] > a[1] ? b : a))[0] }); }
    expect(cost('pull', { dials: ['3', '7', '2', '4'] })).toBe(15); expect(go('pull', { dials: LC.dials }).outcome).toBe('right'); expect(cost('wake', { a: 'ΑΝΘΟΣ', b: 'ΥΔΩΡ' })).toBe(0); await solve('hall-of-signs'); go('box'); expect(cost('look', { n: 500 })).toBe(5); expect(cost('look', { n: 500 })).toBe(5); expect(cost('seal', { v: '1234' })).toBe(10); expect(go('seal', { v: ' 3436' }).outcome).toBe('right');
    // the first reconstruction that is turned down is free, the next one is not, and the same one is never charged at all
    const wrong = { ...LC.account, fault: 'arun' }; expect(cost('submit', wrong)).toBe(0); expect(go('submit', wrong)).toEqual({ outcome: 'open', text: C.shift.restore.same }); expect(cost('submit', { ...LC.account, flip: { c: false, d: false } })).toBe(15); expect(go('submit', LC.account).outcome).toBe('right');
    expect(cost('pass')).toBe(30); expect(cost('test', { reg: 40, turns: 100_000 })).toBe(60); expect(cost('test', { reg: 40, turns: 100_000 })).toBe(0); expect(cost('test', { reg: 41, turns: 100_000 })).toBe(60); expect(go('test', { reg: 39, turns: 100_000 }).outcome).toBe('blocked'); expect(go('grover', { reg: 39, turns: 100_000, n: 1 }).outcome).toBe('blocked');
    for (const [reg, turns, n] of [[40, 820_000, 8], [42, 600_000, 1], [E.ARC.register.max, E.ARC.turns.min, E.ARC.samples.max]]) { expect(cost('grover', { reg, turns, n })).toBe(E.runCost(reg, turns, n).total); if (E.canAdd(S.shift.run)) expect(cost('more', { run: S.shift.run.id })).toBe(E.moreCost(turns)); }
    expect(S.shift.trials.filter((t: any) => t.kind === 'test')).toHaveLength(2);
    const before = S.penalty; expect(A.ask(S, 1_000_000)).not.toBeNull(); expect(S.penalty - before).toBe(120);
  });
  it('counts a held key or a double click once at the lamps, the angle, the lever, the seal and the keypad, and a new try anew', async () => {
    const { S, go, solve } = mission(), P = DATA.price as any, paid = (f: () => void) => { const was = S.penalty; f(); return S.penalty - was; };
    const once = (k: string, i: any, cost: number, text: string, then: any) => {
      expect(paid(() => { expect(go(k, i)).toMatchObject({ outcome: 'wrong', text }); for (let n = 0; n < 20; n++) expect(go(k, i, undefined, 90)).toEqual({ outcome: 'open', text }); }), k).toBe(cost);
      expect(paid(() => go(k, i, undefined, 90)), k).toBe(0); expect(paid(() => go(k, i, undefined, 500)), k).toBe(cost); expect(paid(() => go(k, then, undefined, 90)), k).toBe(cost);
    };
    const L = C.lab, dials = ['9', '9', '9', '9']; once('gate', { lamps: [1, 1, 1, 1, 1, 1] }, P.GATE_COST, L.gate.wrong, { lamps: [1, 1, 1, 1, 1, 0] }); expect(S.gateTries).toBe(3); await solve('laboratory');
    once('prep', { i: 0, value: '-999' }, P.PREP_COST, L.prep.wrong, { i: 0, value: '-998' }); expect(S.prepTries).toBe(3); await CITY['marble-doorway']((k, i, d) => (k === 'pull' ? { outcome: 'done' } : go(k, i, d)), () => S); expect(S.gate).toBe(false);
    once('pull', { dials }, P.PULL_COST, L.lock.none, { dials: ['9', '9', '9', '8'] }); expect(S.pulls).toBe(3); expect(go('pull', { dials: LC.dials }).outcome).toBe('right');
    await solve('hall-of-signs'); go('box'); once('seal', { v: '1111' }, P.SEAL_COST, C.chamber.archive.seal.wrong, { v: '1112' }); await go('look', { n: 289 }); expect(go('seal', { v: '3436' }).outcome).toBe('right'); await solve('last-shift'); for (const [s, l] of Object.entries(LC.letters)) go('letter', { s, l });
    once('open', { pin: '123456' }, P.PIN_COST, C.door.wrong, { pin: '123457' }); expect(paid(() => { go('open', { pin: '55' }); go('open', { pin: '' }, undefined, 90); go('open', { pin: '' }, undefined, 90); })).toBe(P.PIN_COST); expect(paid(() => go('open', { pin: '' }, undefined, 600))).toBe(P.PIN_COST);
    expect(go('open', { pin: '744353' }).outcome).toBe('right'); expect(JSON.stringify(A.view(S).S)).not.toContain('lately');
  });
  it('writes into the final report what ran past the landing window, and no fine', () => {
    const { S, go } = mission({ left: 3 }); A.draft(S, { fw: LC.frames, cpl: LC.couplings }); go('gate', { lamps: [1, 1, 1, 1, 1, 1] }); expect(S.overruns).toEqual([]);
    go('run', { i: 2, svc: 'classical' }); expect(S.overruns).toEqual([{ what: C.time.what.optimiser('C'), cost: 5, left: -12 }]); A.ask(S, 60_000); expect(S.overruns[1]).toEqual({ what: C.time.what.hint, cost: 120, left: 60 }); A.ask(S, 121_000); expect(S.overruns).toHaveLength(2);
  });
  it('shows the same runs and readings as the page of the offline game', () => {
    const { S, go } = mission(); A.draft(S, { fw: LC.frames, cpl: LC.couplings });
    for (let run = 0; run < 14; run++) { const r = (go('run', { i: 3, svc: 'classical' }) as any).out, was = E.optimise(3, LC.couplings[3], run); expect([r.run, r.report, r.frames.length]).toEqual([run, was.report, was.frames.length]); r.frames.forEach(([e, rho]: [number, string], k: number) => { const f = was.frames[k], top = Math.max(...f.rho); expect(e).toBeCloseTo(f.E, 3); expect(rho).toHaveLength(f.rho.length); for (let j = 0; j < rho.length; j += 7) expect((rho.charCodeAt(j) - 48) / 63).toBeCloseTo(f.rho[j] / top, 1); }); expect(r.before).toEqual(S.optLog[3].slice(0, run).slice(-4).map((x: any) => x.report)); }
    go('gate', { lamps: [0, 0, 1, 0, 0, 1] }); go('prep', { i: 3, value: LC.starts[3] });
    for (const t of [4, 8, 16, 28, 40]) { const r = (go('run', { i: 3, svc: 'quantum', t }) as any).out, was = E.readings(3, LC.couplings[3], 'warm', t).map((x: any) => [x.bin, Math.round(1000 * x.p)]).filter((x: number[]) => x[1] > 0); expect(r.readings.map((x: number[]) => x.slice(0, 2))).toEqual(was); }
  });
  it('files only a reading that the run has shown, and keeps the run until then', () => {
    const { S, go } = mission(); go('gate', { lamps: [0, 0, 1, 0, 0, 1] }); go('prep', { i: 1, value: LC.starts[1] }); expect(go('run', { i: 1, svc: 'quantum', t: 29 })).toMatchObject({ outcome: 'open', text: C.lab.errors.framework });
    const a = (go('run', { i: 1, svc: 'quantum', t: 29 }, { fw: LC.frames, cpl: LC.couplings }) as any).out; expect((go('show') as any).out).toEqual(a); expect(go('file', { bin: 5 }).outcome).toBe('blocked'); expect(go('file', {}).outcome).toBe('blocked'); go('file', { bin: a.readings[0][0] }); expect(S.open).toBeNull(); expect(S.certs[1]).toMatchObject({ svc: 'quantum', qubits: 29, fw: 'B', share: a.readings[0][1] }); expect(go('show').outcome).toBe('blocked');
  });
  it('opens a shelf only while the run has checks left, and never says which samples slipped', async () => {
    const { S, go, solve } = mission({ random: dice(3) }); await solve(...STAGES.slice(0, 4)); go('submit', LC.account); go('pass');
    for (let n = 0; n < 6 && !S.slip; n++) {
      go('grover', { reg: 40, turns: 200_000, n: 16 }); const run = S.shift.run, before = [...run.counts]; go('more', { run: run.id }); expect(S.shift.run.before).toEqual(before); expect(S.shift.run.n).toBe(20); const v = A.view(S).S as any; expect(Object.keys(v.shift.run)).not.toContain('own'); expect(Object.keys(v.shift.run)).not.toContain('hits'); expect(v.shift.trials.every((t: any) => !('q' in t))).toBe(true);
      const bars = run.counts.map((k: number, i: number) => (k ? i + 1 : 0)).filter((a: number) => a && !E.aisleHolds(run, a)); expect(go('check', { run: run.id, aisle: bars[0] }).outcome).toBe('wrong'); expect(go('more', { run: run.id }).outcome).toBe('blocked'); expect(go('check', { run: run.id, aisle: bars[0] }).outcome).toBe('blocked'); go('check', { run: run.id, aisle: bars[1] }); expect(S.shift.run).toBeNull(); expect(go('check', { run: run.id, aisle: bars[2] }).outcome).toBe('blocked');
    }
  });
  it('lets a lucky pass find the record before the keeper’s lock is open', async () => {
    let lucky = false; const { S, go, solve } = mission({ random: () => (lucky ? 0 : 0.5) }); await solve(...STAGES.slice(0, 3)); expect((go('pass') as any).out).toEqual({ found: false }); lucky = true; expect((go('pass') as any).out).toEqual({ found: true }); expect(A.place(S).stage).toBe('inner-door'); expect(A.stagesDone(S)).toEqual(['laboratory', 'marble-doorway', 'hall-of-signs', 'last-shift']); await solve('inner-door'); expect(A.stagesDone(S)).toEqual(STAGES);
  });
  it('ignores a draft that tries to be more than a draft', () => {
    const { S } = mission(), was = JSON.stringify(S);
    A.draft(S, { scene: 'door', tray: 7, fw: ['E', 'F', 'G', 'H'], cpl: [[2, 0, 0, 0, 0, 0], [0], 'x', null], svc: ['luck', 0, null, {}], qubits: [3, 41, 8.5, '9'], lamps: [2, 0, 0, 0, 0, '1'], dials: ['12', 'x', 5, null], trial: ['1'.repeat(61), 4, null, {}], words: { a: 'ΗΛΙΟΣ' }, reg: 40, turns: 5, samples: 3, strike: [1], hall: { seen: true, focus: 'door' }, shift: { seen: true, fault: 'mira', restored: true }, gate: true, qpe: true, done: true, slip: { ok: true }, seal: { broken: true } });
    expect(JSON.stringify(S)).toBe(was); A.draft(S, 'x'); A.draft(S, null); A.draft(S, { hall: null, shift: 5, words: 3, fw: {} }); expect(JSON.stringify(S)).toBe(was);
  });
});

describe('the browser’s half of the rules', () => {
  it('agrees with the server about prices, signs and shelves once the crew has found them out', async () => {
    const src = path.resolve('../The Lost City/developer/behind-the-scenes/games/lost-city/src'); page.data(src);
    const box: any = vm.createContext({ CONTENT: {}, HUB: { now: null } }), learn = (S: any) => { const v = A.view(S); for (const p of v.packs) Object.assign(box.CONTENT, A.pack(p)); box.K = v.K; vm.runInContext('E.learn(K)', box); };
    vm.runInContext(`${page.engine(readFileSync('games/lost-city/engine.client.js', 'utf8'), E)}\nglobalThis.E = ENGINE;`, box); const B = box.E, { S, solve } = mission(), out = (x: unknown) => JSON.parse(JSON.stringify(x));
    learn(S); expect([B.HALL, B.ARC.bits, B.runCost(50, 1000, 1), B.found, B.SEAL.board, B.SURVEY.marks]).toEqual([Infinity, Infinity, null, '', [], {}]);
    await solve(...STAGES.slice(0, 5)); learn(S);
    expect([B.HALL, B.ARC.bits, B.GREEK, B.QMIN, B.QMAX, B.MORE, out(B.SAMPLES)]).toEqual([E.HALL, E.ARC.bits, E.GREEK, E.QMIN, E.QMAX, E.MORE, E.SAMPLES]);
    for (let t = 4; t <= 40; t++) { expect(B.qpeCost(t)).toBe(E.qpeCost(t)); expect(B.dpFor(1024 / 2 ** t)).toBe(E.dpFor(1024 / 2 ** t)); }
    for (const reg of [30, 39, 40, 41, 50]) for (const turns of [1000, 820_000]) for (const n of [1, 16]) { expect(out(B.runCost(reg, turns, n))).toEqual(E.runCost(reg, turns, n)); expect(B.moreCost(turns)).toBe(E.moreCost(turns)); }
    for (const flip of [{ c: true, d: false }, { c: false, d: true }]) for (const fault of ['', 'mira', 'arun']) { expect(out(B.projected({ flip, fault }))).toEqual(out(E.projected({ flip, fault }))); expect(B.accountKey({ pick: ['mira', 'arun'], flip, fault })).toBe(E.accountKey({ pick: ['mira', 'arun'], flip, fault })); }
    for (const s of 'abcdefghijkl') { expect(B.glyphName(s)).toBe(E.glyphName(s)); expect(B.mirrorShows(s)).toBe(E.mirrorShows(s)); } expect(out(B.rowsFor('C'))).toEqual(E.rowsFor('C')); expect(out(B.forecast(900))).toEqual(out(E.forecast(900)));
    for (const w of ['\\Sigma\\iota', 'ήλιος', 'HΛIOΣ', 'water']) { expect(B.greekWord(w)).toBe(E.greekWord(w)); expect(out(B.archiveProblem({ a: w, b: '' }))).toEqual(E.archiveProblem({ a: w, b: '', c: [], d: [] })); }
    expect(out(B.rollEntry(289))).toEqual(E.rollEntry(289)); expect(B.rollEntry(1001)).toBeNull(); const run = E.sampleRun({ a: 1, b: 2, mirror: 'C', repeat: 'ok' }, 40, 820_000, 16, dice(5)); for (let a = 1; a <= 16; a++) { expect(out(B.labelsIn(run, a))).toEqual(E.labelsIn(run, a)); expect(B.shelfIn(run, a)).toBe(E.shelfIn(run, a)); }
  });
});

describe('hints in the laboratory and after it', () => {
  it('offers one task for each tray, the one in view first, and one task at a time after that', async () => {
    const { S, solve } = mission(); expect(A.tasks(S).map(l => l.scope)).toEqual(['scan:A', 'scan:B', 'scan:C', 'scan:D']); A.draft(S, { tray: 2, fw: ['', '', 'C', ''], cpl: [LC.couplings[0], LC.couplings[1], LC.couplings[2], LC.couplings[3]] }); expect(A.tasks(S).map(l => l.scope)).toEqual(['gate', 'scan:A', 'scan:B', 'scan:D']); expect(A.facing!(S)).toBe('gate'); expect(A.ladder(S, 'scan:B')!.name).toBe('Reading survey B'); expect(A.ladder(S, 'cert:B')).toBeNull();
    expect(A.giveRung(S, 'host', 1, 'scan:B')!.text[0]).toContain('Survey B'); await solve('laboratory', 'marble-doorway'); expect(A.tasks(S).map(l => [l.scope, l.stage])).toEqual([['walls', 'hall-of-signs']]);
  });
  it('names the first wrong entry once, then gives the rungs, then says where the crew stands', async () => {
    const { S, go, solve } = mission(), T = C.hints.steps.walls.tiers; await solve('laboratory', 'marble-doorway'); go('wake', { a: 'ΑΝΘΟΣ', b: '' }); A.draft(S, { words: { a: 'ΑΝΘΟΣ', b: '' } });
    expect(A.ask(S, 1_000_000)).toMatchObject({ kind: 'warn', text: [C.hints.warn.wallWord('A')], clue: C.hints.warn.wallWordClue.a, left: 880 }); expect(A.ask(S, 1)!.text).toEqual([T[0]]);
    // words in Greek have a dress of their own in the game's window, and none anywhere else
    expect(T[1]).toContain('<span'); expect(A.rung(S)!.text).not.toContain('<'); expect(A.giveRung(S, 'host', 1)!.text[0]).toContain('ΓΝΩΘΙ ΣΕΑΥΤΟΝ'); expect(A.panel(S).log.map(h => h.kind)).toEqual(['warn', 'tier', 'tier']); expect(A.panel(S).log[2]).toMatchObject({ source: 'host', text: [T[1]] });
    A.ask(S, 1); A.draft(S, { words: { a: 'ΗΛΙΟΣ', b: '' } }); expect(A.ask(S, 1)).toMatchObject({ kind: 'progress' }); expect(A.standing(S)[0]).toContain('The word for wall A is right'); expect(S.hintCount).toBe(4);
  });
  it('has a sentence of its own for every step of the way', async () => {
    const { S, go, solve } = mission(), steps = new Set<string>(), look = () => { for (const l of A.tasks(S)) { steps.add(l.step); expect(l.name.length).toBeGreaterThan(3); expect(A.rung(S, l.scope)!.text.length).toBeGreaterThan(40); } expect(A.standing(S).join('').length).toBeGreaterThan(20); expect(A.standing(S).join('')).not.toMatch(/undefined|NaN|</); };
    look(); A.draft(S, { fw: LC.frames, cpl: LC.couplings }); look(); await solve('laboratory'); look(); go('prep', { i: 0, value: LC.starts[0] }); look(); await CITY['marble-doorway'](async (k, i, d) => { const r: any = k === 'prep' && i.i === 0 ? { outcome: 'done' } : go(k, i, d); look(); return r; }, () => S);
    look(); await solve('hall-of-signs'); look(); go('box'); look(); go('look', { n: 500 }); look(); go('seal', { v: '3436' }); look(); A.draft(S, { shift: { pick: ['arun', 'sol'] } }); look(); A.draft(S, { shift: { pick: ['arun', 'sol'], fault: 'sol' } }); look(); go('submit', { ...LC.account, fault: 'arun' }); look(); go('submit', LC.account); look(); go('pass'); look(); A.draft(S, { reg: 40, turns: 820_000 }); look(); go('test', { reg: 40, turns: 820_000 }); look(); go('grover', { reg: 40, turns: 820_000, n: 16 }); look();
    while (!S.slip) { const a = readLabels(S.shift.run); if (a) go('check', { run: S.shift.run.id, aisle: a }); else go('grover', { reg: 40, turns: 820_000, n: 16 }); } look(); for (const [s, l] of Object.entries(LC.letters)) go('letter', { s, l }); look(); expect([...steps].sort()).toEqual(Object.keys(C.hints.steps).sort());
  });
});

describe('what a crew may see', () => {
  it('has no answer in it before the crew has found it', async () => {
    const { S, solve } = mission(), tiers = Object.values(C.hints.steps).flatMap((s: any) => s.tiers.filter((t: unknown) => typeof t === 'string') as string[]);
    for (const w of gates.never) expect(seen(S)).not.toContain(w); expect(A.view(S).packs).toEqual([]); expect(A.view(S).K).toEqual({ arc: null, roll: {}, box: null, marks: null, say: '' });
    const first: Record<string, string[]> = { laboratory: ['ΗΛΙΟΣ'], 'marble-doorway': ['ΗΛΙΟΣ', 'ΥΔΩΡ', '1099511627776'], 'hall-of-signs': ['ΔΙΟΔΩΡΟΣ', '3436', 'ΗΣΟΡΩΣ'], 'keepers-lock': ['B7E151628A', '1099511627776', 'scanner had left'], 'last-shift': ['744353', 'shield'] };
    for (const [x, words] of Object.entries(first)) { await solve(x); const t = seen(S); for (const w of words) expect(t, `${w} after ${x}`).not.toContain(w); for (const h of tiers) expect(t).not.toContain(h); }
    await solve('inner-door'); expect(A.view(S).packs).toContain('dawn');
  });
  it('holds pictures of a room back until the crew stands in it', async () => {
    const c = await guest(); await c.play({ do: 'open', game: 'lost-city' }); expect(c.snap.stills).toEqual({}); await c.act('begin'); await solveCity(c, 'laboratory'); const { still } = await import('../server/play'); expect(await code(still(c.who, c.id, 'hall-lit'))).toBe('not_found'); expect(await code(still(c.who, c.id, 'ending'))).toBe('not_found');
    await solveCity(c, 'marble-doorway'); expect(Object.keys(c.snap.stills)).toContain('hall-intro'); expect((await still(c.who, c.id, 'hall-intro')).type).toBe('video/mp4'); expect(await code(still(c.who, c.id, 'hall-lit'))).toBe('not_found'); expect(await code(still((await guest()).who, c.id, 'hall-intro'))).toBe('not_found');
  });
});

describe('over a line that drops', () => {
  it('gives back the same evidence for a paid run, with one charge and one event', async () => {
    const c = await guest(); await c.play({ do: 'open', game: 'lost-city' }); await c.act('begin'); await solveCity(c, ...STAGES.slice(0, 4)); await c.act('submit', LC.account); await c.act('pass');
    const read = async () => { const [x] = await db()`select debit_ms, revision, state from hub.attempts where id = ${c.id}`, [n] = await db()`select count(*)::int as n from hub.actions where attempt_id = ${c.id} and kind = 'grover'`; return { debit: x.debit_ms, revision: x.revision, seen: x.state.shift.run?.seen, runs: n.n }; }, was = await read();
    const m = { actionId: randomUUID(), expectedRevision: c.rev }, first = await c.act('grover', { reg: 40, turns: 820_000, n: 8 }, m), paid = await read(); expect(paid.debit - was.debit).toBe(E.runCost(40, 820_000, 8).total * 1000); expect(paid.runs).toBe(1);
    // the answer never arrived, so the page sends the same command again, twice and at once
    const again = await Promise.all([c.act('grover', { reg: 40, turns: 820_000, n: 8 }, m), c.act('grover', { reg: 40, turns: 820_000, n: 8 }, m)]); for (const r of again) { expect(r.repeated).toBe(true); expect(r.costMs).toBe(first.costMs); expect((r.attempt.view.S as any).shift.run.seen).toEqual(paid.seen); } expect(await read()).toEqual(paid);
    expect(await code(c.act('grover', { reg: 40, turns: 820_000, n: 16 }, m))).toBe('conflict'); expect(await read()).toEqual(paid);
  });
  it('finds a run on the bench again after the page was closed', async () => {
    const c = await guest(); await c.play({ do: 'open', game: 'lost-city' }); await c.act('begin'); const r = await c.act('run', { i: 0, svc: 'classical' }, { draft: { fw: LC.frames, cpl: LC.couplings } }); await c.play({ do: 'save' }); await c.play({ do: 'open', game: 'lost-city' }); expect(c.snap.view.S.open).toEqual({ i: 0, svc: 'classical', run: 0 }); expect((await c.act('show')).out).toEqual(r.out); await c.act('file'); expect(c.snap.view.S.certs[0]).toMatchObject({ svc: 'classical', run: 1 });
  });
});
describe('alone, without a host or paper', () => {
  it('goes on after the landing window, and the server says that it was late', async () => {
    const c = await guest(); await c.play({ do: 'open', game: 'lost-city' }); await c.act('begin'); await solveCity(c, ...STAGES.slice(0, 3)); await passAlone(c, 3_590_000); await solveCity(c, ...STAGES.slice(3)); expect(c.snap.status).toBe('finished'); expect(c.snap.view.S.finished.used).toBeGreaterThan(HOUR); expect(c.snap.view.S.overruns.length).toBeGreaterThan(0); const [x] = await db()`select result from hub.attempts where id = ${c.id}`; expect(x.result).toMatchObject({ outcome: 'overtime', complete: true, stagesDone: STAGES });
  });
});
