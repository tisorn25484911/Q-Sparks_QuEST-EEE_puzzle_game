import { afterAll, describe, expect, it } from 'vitest';
import { closeDb } from '../server/db';
import { cabinet as A } from '../server/rules/cabinet-of-light';
import { ENGINE as E, CONTENT as C } from '../server/rules/generated/cabinet-of-light.source.js';
// @ts-expect-error a plain script
import gates from '../games/cabinet-of-light/gates.mjs';
import { CL, guest, passAlone, solveCabinet } from './lib/stage';
afterAll(closeDb);

const ctx = { leftMs: 600_000, usedMs: 0, runMs: 60_000, random: Math.random };
/** One move, with what stands on the benches at that moment, as the page sends it. */
const go = (S: any, k: string, i: any = {}, draft?: any) => { if (draft) A.draft(S, draft); ctx.runMs += 10_000; return A.commands[k].run(S, A.commands[k].input.parse(i), ctx); };
const fresh = () => { const S = A.fresh(); go(S, 'enter'); return S; };
const solve = (S: any, ...b: string[]) => { for (const x of b) for (const [k, i, d] of CL[x]) { const r = go(S, k, i, d); expect(['done', 'right'], `${x} ${k} ${r.text}`).toContain(r.outcome); } };
const HALL = ['tubes', 'filters', 'plate'];

describe('The Cabinet of Light follows its own engine', () => {
  it('opens in any order of the first three benches, then the slits, then the cabinet', () => {
    for (const order of [HALL, ['plate', 'tubes', 'filters'], ['filters', 'plate', 'tubes']]) { const S = fresh(); expect(go(S, 'unveil').outcome).toBe('blocked'); solve(S, ...order, 'slits', 'cabinet'); expect(A.done(S)).toBe(true); expect(A.stagesDone(S)).toEqual(['tubes', 'filters', 'plate', 'slits', 'cabinet']); expect(S.finished.left).toBe(600); }
  });
  it('keeps a drawer fast until the bench has shown something, and takes nothing for it', () => {
    for (const b of HALL) { const S = fresh(), r = go(S, 'try', { bench: b, n: E.DIGITS[b] }); expect(r).toMatchObject({ outcome: 'open', text: C.drawer.fast }); expect(r.costMs).toBeUndefined(); expect(S.drawers[b].open).toBe(false); }
  });
  it('charges fifteen seconds for every wrong number and for no right one', () => {
    for (const b of HALL) for (let n = 0; n < 10; n++) { const S = fresh(); for (const [k, i, d] of CL[b].slice(0, -1)) go(S, k, i, d); const r = go(S, 'try', { bench: b, n }); expect(r.outcome).toBe(n === E.DIGITS[b] ? 'right' : 'wrong'); expect(r.costMs ?? 0).toBe(n === E.DIGITS[b] ? 0 : 15_000); }
  });
  it('charges once for a key that is held down, and again for a number that is tried anew', () => {
    const S = fresh(); for (const [k, i, d] of CL.tubes.slice(0, -1)) go(S, k, i, d);
    const quick = (k: string, i: any) => { ctx.runMs += 90; return A.commands[k].run(S, A.commands[k].input.parse(i), ctx); };
    expect(go(S, 'try', { bench: 'tubes', n: 3 }).costMs).toBe(15_000); for (let i = 0; i < 20; i++) expect(quick('try', { bench: 'tubes', n: 3 })).toEqual({ outcome: 'open', text: C.drawer.wrong(15) }); expect(S.penalty).toBe(15); expect(S.drawers.tubes.wrong).toEqual([3]);
    expect(quick('try', { bench: 'tubes', n: 4 }).costMs).toBe(15_000); expect(go(S, 'try', { bench: 'tubes', n: 3 }).costMs).toBe(15_000); expect(S.penalty).toBe(45); expect((A.view(S).S as any).lately).toBeUndefined();
    solve(S, ...HALL, 'slits'); expect(go(S, 'pull', { dials: [1, 1, 1, 1] }).costMs).toBe(15_000); for (let i = 0; i < 20; i++) expect(quick('pull', { dials: [1, 1, 1, 1] }).costMs).toBeUndefined(); expect(S.cabinet.pulls).toBe(1); expect(quick('pull', { dials: E.CODE }).outcome).toBe('right');
  });
  it('says at the lever how many dials have caught and nothing more', () => {
    const S = fresh(); solve(S, ...HALL, 'slits'); const right = E.CODE;
    expect(go(S, 'pull', { dials: [...right].reverse() })).toMatchObject({ outcome: 'wrong', costMs: 15_000, text: C.cabinet.wrong(right.filter((d: number, i: number) => d === right[3 - i]).length, 15) }); expect(go(S, 'pull', { dials: right }).outcome).toBe('right');
  });
  it('has the same reading as the engine for every colour and brightness', () => {
    for (const f of [null, ...E.FILTERS.map((x: any) => x.id)]) { const S = fresh(); go(S, 'look', { view: 'plate', marks: {} }, { plate: { lamp: true, bright: 100, filter: f } }); const g = (A.view(S).K as any).gives[f ?? 'none']; for (let b = 5; b <= 100; b += 5) expect(Math.min(E.SCALE, g * b / 100)).toBeCloseTo(E.current({ lamp: true, bright: b, filter: f }), 9); }
  });
  it('counts bands on the screen only when they are there, and only as many electrons as had time to fly', () => {
    const at = (lamp: number, n: number, c = ctx) => { const S = fresh(); solve(S, ...HALL); go(S, 'unveil'); const d = { slits: { gun: 2, a: true, b: true, lamp } }; A.draft(S, d); A.commands.look.run(S, { view: 'slits', marks: {} }, { ...ctx, runMs: 0 }); A.draft(S, d); A.commands.look.run(S, { view: 'slits', marks: { [`11${lamp}`]: n } }, c); return S.slits; };
    expect(at(0, 1000).seen).toBe(true); expect(at(1, 1000).seen).toBe(true); expect(at(3, 5000)).toMatchObject({ seen: false, both: true }); expect(at(0, 300).seen).toBe(false); expect(at(0, 50_000, { ...ctx, runMs: 100 }).seen).toBe(false);
  });
  it('draws the same pattern as the engine', () => {
    const S = fresh(); solve(S, ...HALL); go(S, 'unveil');
    for (const [a, b, lamp] of [[true, true, 0], [true, true, 2], [true, false, 3], [false, true, 0]] as const) {
      go(S, 'look', { view: 'slits', marks: {} }, { slits: { gun: 2, a, b, lamp } }); const { parts } = (A.view(S).K as any).law, mix = (x: number) => parts.reduce((n: number, p: any) => n + p.p * p.cdf[Math.min(249, Math.floor(x * 250))] / 9999, 0);
      const N = 40_000, hits = Array.from({ length: N }, () => (E.land({ a, b, lamp }).u / E.WIDE + 1) / 2).sort((x: number, y: number) => x - y); let gap = 0; for (let i = 0; i < N; i += 97) gap = Math.max(gap, Math.abs(mix(hits[i]) - i / N)); expect(gap).toBeLessThan(0.025);
    }
  });
  it('ignores a draft that tries to be more than a draft', () => { const S = fresh(); A.draft(S, { scene: 'slits', done: true, bare: true, plate: { filter: 'infrared', bright: 500, live: ['green'] }, filters: { turn: 47, x: 9, best: 1 }, dials: { tubes: 11 }, taken: ['tubes'], told: ['opened', 't600'], slits: { gun: 2 } }); expect(S).toMatchObject({ scene: 'hall', done: false, bare: false, plate: { filter: 'red', bright: 5, live: [] }, filters: { turn: 0, best: 0 }, slits: { gun: 0 } }); expect(S.told.opened).toBeUndefined(); expect(S.told.t600).toBe(true); expect(S.drawers.tubes).toMatchObject({ dial: 0, taken: false }); });
});
describe('hints in a hall with three open benches', () => {
  it('asks the host for a task in the hall, and follows the bench when the crew stands at one', () => { const S = fresh(); expect(A.tasks(S).map(l => l.stage)).toEqual(HALL); expect(A.facing!(S)).toBeNull(); go(S, 'look', { view: 'plate', marks: {} }); expect(A.facing!(S)).toMatch(/^plate\./); expect(A.ladder(S, 'filters.place')!.stage).toBe('filters'); expect(A.ladder(S, 'filters.read')).toBeNull(); });
  it('names a wrong number first and once, then gives the rungs, then says where the crew stands', () => {
    const S = fresh(); for (const [k, i, d] of CL.plate.slice(0, -1)) go(S, k, i, d); go(S, 'try', { bench: 'plate', n: 7 }); const [text, clue] = C.hints.wrong.plate(7), t = C.hints.steps['plate.frame'].tiers;
    expect(A.ask(S, 600_000)).toMatchObject({ kind: 'warn', text: [text], clue, left: 570 }); expect(A.ask(S, 1)!.text).toEqual([t[0]]); expect(A.giveRung(S, 'host', 1, 'plate.frame')!.text).toEqual([t[1]]); expect(A.ask(S, 1)!.text).toEqual([t[2]]); expect(A.ask(S, 1)!.kind).toBe('progress'); expect(S.penalty).toBe(15 + 4 * 30); expect(S.hintCount).toBe(4);
  });
});
describe('what a crew may see', () => {
  const text = (S: any) => { const v = A.view(S); return JSON.stringify([v.S, v.K, v.packs.map(p => A.pack(p))]); };
  it('has no answer in it before the crew has found it', () => {
    const S = fresh(), tiers = Object.values(C.hints.steps).flatMap((s: any) => s.tiers as string[]); let seen = text(S);
    for (const w of gates.never) expect(seen).not.toContain(w);
    expect(A.view(S).K).toEqual({ digits: {}, third: null, gives: {}, glass: { deep: [], thin: [] }, law: null });
    for (const b of [...HALL, 'slits']) { solve(S, b); seen = text(S); for (const t of tiers) expect(seen).not.toContain(t); expect(seen).not.toContain('YOU WERE LOOKING'); }
    expect(seen).not.toContain(JSON.stringify(E.CODE)); solve(S, 'cabinet'); expect(text(S)).toContain('YOU WERE LOOKING');
  });
  it('shows the thin strokes in the window only when it is bright', () => { const S = fresh(), K = () => (A.view(S).K as any).glass; go(S, 'look', { view: 'filters', marks: {} }, { filters: { place: 'rail', x: 0.04, turn: 15 } }); expect([K().deep.length, K().thin.length]).toEqual([2, 0]); go(S, 'look', { view: 'filters', marks: {} }, { filters: { place: 'rail', x: 0.04, turn: 45 } }); expect(K().thin.length).toBe(2); });
});
describe('alone, without a host or paper', () => {
  it('goes on after midnight, and the server says that it was late', async () => {
    const c = await guest(); await c.play({ do: 'open', game: 'cabinet-of-light' }); await c.act('enter'); await passAlone(c, 910_000); await solveCabinet(c, ...HALL); await passAlone(c, 20_000); await solveCabinet(c, 'slits', 'cabinet');
    expect(c.snap.status).toBe('finished'); expect(c.snap.view.S.finished.left).toBeLessThan(-29); expect((await c.act('reply', { id: 'dirt' })).outcome).toBe('done'); expect((await c.act('turn', { to: 'end' })).outcome).toBe('blocked'); await c.act('reply', { id: 'nothing' }); expect((await c.act('turn', { to: 'end' })).outcome).toBe('done');
  });
});
