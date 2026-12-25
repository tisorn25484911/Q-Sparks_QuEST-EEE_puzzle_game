import { afterAll, describe, expect, it } from 'vitest';
import { closeDb } from '../server/db';
import { decoherence as A } from '../server/rules/decoherence';
import { ENGINE as E, CONTENT as C } from '../server/rules/generated/decoherence.source.js';
// @ts-expect-error a plain script
import gates from '../games/decoherence/gates.mjs';
import { code, DC, guest, passAlone, solve } from './lib/stage';
afterAll(closeDb);

const ctx = { leftMs: 600_000, usedMs: 0, runMs: 0, random: Math.random }, go = (S: any, k: string, i: any = {}) => A.commands[k].run(S, i, ctx);
describe('Decoherence follows its own engine', () => {
  it('goes from the letter to the report on the authored way', () => {
    const S = A.fresh(); go(S, 'begin');
    for (const [k, i] of Object.values(DC).flat()) expect(['right', 'done'], `${k}`).toContain(go(S, k, i).outcome);
    expect(E.win(S)).toBe(true); expect(A.done(S)).toBe(true); expect(A.stagesDone(S)).toEqual(['storage', 'phase-bridge', 'contrast', 'last-run']);
  });
  it('agrees with the engine about every setting of the phase bridge', () => {
    for (let n = 0; n < 32; n++) { const flips = [0, 1, 2, 3, 4].map(k => (n >> k) & 1), S = A.fresh(); go(S, 'begin'); for (const [k, i] of [...DC.storage, ...DC['phase-bridge'].slice(0, 2)]) go(S, k, i); const r = go(S, 'testBridge', { flips }), why = E.bridgeProblem(flips); expect(r.outcome).toBe(why ? 'wrong' : 'right'); if (why) expect(r.text).toBe(C.bridge.wrong[why]); }
  });
  it('agrees with the engine about every case for the missing contrast', () => {
    for (const fault of E.CASE.fault) for (const evidence of E.CASE.evidence) for (const action of E.CASE.action) { const S = A.fresh(); go(S, 'begin'); for (const [k, i] of [...DC.storage, ...DC['phase-bridge'], ...DC.contrast.slice(0, 3)]) go(S, k, i); expect(go(S, 'commit', { fault, evidence, action }).outcome).toBe(E.caseProblem({ fault, evidence, action }) ? 'wrong' : 'right'); }
  });
  it('lets nobody skip ahead', () => { const S = A.fresh(); expect(go(S, 'testStore', DC.storage[0][1]).outcome).toBe('blocked'); go(S, 'begin'); for (const [k, i] of [['go', { step: 'count' }], ['sign', DC['last-run'][1][1]], ['run', {}], ['measure', { k: 'y' }], ['freshTest', {}], ['close', {}]] as const) expect(go(S, k, i).outcome).toBe('blocked'); });
  it('ignores a draft that tries to be more than a draft', () => { const S = A.fresh(); go(S, 'begin'); A.draft(S, { store: { place: { 28: 4, 99: 4 }, limit: 31, passed: true, request: 5 }, report: { counts: [1, 1, 1, 1, 1], signed: true }, phase: 'success', beats: ['store', 'count', 'x'] }); expect(S.store).toMatchObject({ place: { 28: 4 }, limit: 31, request: null, passed: false }); expect(S.report.signed).toBe(false); expect(S.phase).toBe('play'); expect(S.beats).toEqual(['store']); });
  it('gives hints rung by rung with the original words, and names no wrong part itself', () => {
    const S = A.fresh(); go(S, 'begin'); const t = C.hints.steps.store.tiers;
    expect(A.ask(S, 1e6)!.text).toEqual([t[0]]); expect(A.giveRung(S, 'host', 1e6)!.text).toEqual([t[1]]); expect(A.rung(S)!.text).toBe(t[2]); A.ask(S, 1e6); expect(A.rung(S)).toBeNull(); expect(A.giveRung(S, 'host', 1e6)).toBeNull(); expect(A.ask(S, 1e6)!.kind).toBe('progress');
  });
});
describe('what a crew may see', () => {
  const text = (S: any) => { const v = A.view(S); return JSON.stringify([v.S, v.K, v.packs.map(p => A.pack(p))]); };
  it('has no answer in it at the start of each stage', () => {
    const S = A.fresh(); let seen = text(S);
    for (const w of gates.never) expect(seen, w).not.toContain(w);
    go(S, 'begin'); const tiers = (steps: string[]) => steps.flatMap(s => C.hints.steps[s].tiers as string[]);
    for (const stage of A.stages) { seen = text(S); for (const t of tiers(E.STEPS)) expect(seen).not.toContain(t); for (const [k, i] of DC[stage.id]) go(S, k, i); }
  });
  it('brings a finished run home with the original debrief', () => { const S = A.fresh(); go(S, 'begin'); for (const [k, i] of Object.values(DC).flat()) go(S, k, i); expect(A.view(S).packs).toContain('debrief'); });
});
describe('alone, without a host or paper', () => {
  it('plays all the way, and time and wins come from the server', async () => {
    const c = await guest(); await c.play({ do: 'open', game: 'decoherence' }); expect(c.snap.clock).toEqual({ leftMs: 1_200_000, running: false }); expect(c.snap.kind).toBe('practice');
    await c.act('begin'); await passAlone(c, 300_000); await solve(c, 'storage', 'phase-bridge', 'contrast', 'last-run');
    expect(c.snap.status).toBe('finished'); expect(Math.round(c.snap.clock.leftMs / 1000)).toBe(900); expect(await code(c.act('sign', DC['last-run'][1][1]))).toBe('ok'); expect(c.snap.status).toBe('finished');
  });
  it('stops at zero, once, and practice goes on from the same evidence', async () => {
    const c = await guest(); await c.play({ do: 'open', game: 'decoherence' }); await c.act('begin'); await solve(c, 'storage'); await passAlone(c, 1_300_000);
    const r = await c.act('show', DC['phase-bridge'][0][1]); expect(r.outcome).toBe('blocked'); expect(c.snap.status).toBe('timed_out'); const old = c.id;
    await c.play({ do: 'continue', attempt: old }); expect(c.id).not.toBe(old); expect(c.snap.view.S.store.prepared).toBe(true); await solve(c, 'phase-bridge', 'contrast', 'last-run'); expect(c.snap.status).toBe('finished');
  });
});
