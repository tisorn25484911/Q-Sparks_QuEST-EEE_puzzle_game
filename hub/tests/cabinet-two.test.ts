import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { afterAll, describe, expect, it } from 'vitest';
import { closeDb } from '../server/db';
import { cabinetTwo as A } from '../server/rules/cabinet-of-light-ii';
import { ENGINE as E, CONTENT as C, DATA } from '../server/rules/generated/cabinet-of-light-ii.source.js';
// @ts-expect-error a plain script
import gates from '../games/cabinet-of-light-ii/gates.mjs';
import { CL2, GLASS, SWING } from './lib/ways.mjs';
import { guest, passAlone, solveCabinetTwo } from './lib/stage';
afterAll(closeDb);

const ctx = { leftMs: 1_200_000, usedMs: 0, runMs: 60_000, random: Math.random };
/** One move, with what stands on the benches at that moment, as the page sends it. */
const go = (S: any, k: string, i: any = {}, draft?: any, later = 10_000) => { if (draft) A.draft(S, draft); ctx.runMs += later; return A.commands[k].run(S, A.commands[k].input.parse(i), ctx); };
const fresh = () => { const S = A.fresh(); go(S, 'enter'); return S; };
const solve = (S: any, ...b: string[]) => { for (const x of b) if (!S.drawers[x]?.open) for (const [k, i, d] of CL2[x]) { const r = go(S, k, i, d); expect(['done', 'right'], `${x} ${k} ${r.text}`).toContain(r.outcome); } };
/** Everything at a bench except the last move, which is the drawer. */
const show = (S: any, b: string) => { for (const [k, i, d] of CL2[b].slice(0, -1)) go(S, k, i, d); };
const HALL = ['dg', 'helium', 'photo', 'lens'], orders = (l: string[]): string[][] => (l.length < 2 ? [l] : l.flatMap((x, i) => orders([...l.slice(0, i), ...l.slice(i + 1)]).map(r => [x, ...r])));
const K = (S: any) => A.view(S).K as any;
const LIGHTS = Array.from({ length: 15 }, (_, i) => { const [lamp, apart, candle, curtain] = [...(i + 1).toString(2).padStart(4, '0')].map(x => x === '1'); return { lamp, apart, candle, curtain }; });
const key = (p: any) => [p.lamp, p.apart, p.candle, p.curtain].map(x => (x ? 1 : 0)).join('');
const FULL = [[110, 0], [120, 0], [143, 50], [157, 105], [162, 155], [155, 180], [110, 180]], POOR = [[110, 0], [160, 0], [160, 175], [110, 175]];

describe('The Cabinet of Light II follows its own engine', () => {
  it('opens in all twenty-four orders of the benches, and the cabinet last', () => {
    expect(orders(HALL)).toHaveLength(24);
    for (const order of orders(HALL)) { const S = fresh(); solve(S, ...order, 'cabinet'); expect(A.done(S)).toBe(true); expect(S.order).toEqual(order); expect(A.stagesDone(S)).toEqual([...HALL, 'cabinet']); expect(S.penalty).toBe(0); }
  });
  it('keeps a drawer fast until the bench has shown something, and takes nothing for it', () => {
    for (const b of HALL) { const S = fresh(), r = go(S, 'try', { bench: b, n: E.MARKS[b] }); expect(r).toMatchObject({ outcome: 'open', text: C.drawer.fast }); expect(r.costMs).toBeUndefined(); expect(S.drawers[b]).toMatchObject({ open: false, wrong: [] }); }
  });
  it('charges fifteen seconds for every wrong mark and nothing for the right one', () => {
    for (const b of HALL) for (let n = 0; n < E.size(b); n++) { const S = fresh(); show(S, b); const r = go(S, 'try', { bench: b, n }); expect(r.outcome, `${b} ${n}`).toBe(n === E.MARKS[b] ? 'right' : 'wrong'); expect(r.costMs ?? 0).toBe(n === E.MARKS[b] ? 0 : 15_000); expect(S.penalty).toBe(n === E.MARKS[b] ? 0 : 15); }
    for (const [b, n] of [['dg', 10], ['helium', -1], ['photo', 26], ['lens', 3.5]]) expect(A.commands.try.input.safeParse({ bench: b, n }).success).toBe(false);
  });
  it('charges once for a key that is held down, and again for a mark that is tried anew', () => {
    const S = fresh(); show(S, 'dg'); expect(go(S, 'try', { bench: 'dg', n: 3 }).costMs).toBe(15_000);
    for (let i = 0; i < 20; i++) expect(go(S, 'try', { bench: 'dg', n: 3 }, undefined, 90)).toEqual({ outcome: 'open', text: C.drawer.wrong(15) });
    expect(S.penalty).toBe(15); expect(S.drawers.dg.wrong).toEqual([3]); expect(go(S, 'try', { bench: 'dg', n: 4 }, undefined, 90).costMs).toBe(15_000); expect(go(S, 'try', { bench: 'dg', n: 3 }).costMs).toBe(15_000); expect(S.penalty).toBe(45);
    solve(S, ...HALL); expect(go(S, 'pull', { dials: [1, 1, 1, 1] }).costMs).toBe(15_000); for (let i = 0; i < 20; i++) expect(go(S, 'pull', { dials: [1, 1, 1, 1] }, undefined, 90).costMs).toBeUndefined(); expect(S.cabinet.pulls).toBe(1); expect(S.penalty).toBe(60); expect((A.view(S).S as any).lately).toBeUndefined();
  });
  it('says at the lever how many dials have caught and nothing more, and holds it until all four drawers are open', () => {
    const S = fresh(), right = E.CODE; solve(S, 'dg', 'helium', 'photo'); expect(go(S, 'pull', { dials: right })).toMatchObject({ outcome: 'open', text: C.cabinet.fast }); expect(S.penalty).toBe(0); solve(S, 'lens');
    for (const [dials, n] of [[[6, 5, 1, 17], 0], [[5, 5, 1, 17], 1], [[5, 6, 1, 0], 2], [[5, 6, 0, 17], 3]] as [number[], number][]) expect(go(S, 'pull', { dials })).toMatchObject({ outcome: 'wrong', costMs: 15_000, text: C.cabinet.wrong(n, 15) });
    expect(go(S, 'pull', { dials: right }).outcome).toBe('right'); expect(S.finished).toMatchObject({ penalty: 60 });
  });
  it('goes the way of the cup exactly as the workshop does', () => {
    const S = fresh(), T = E.fresh(), path: any[] = [];
    go(S, 'look', { view: 'dg' }, { dg: { gun: true, beam: 60, angle: 45, reach: 3.4 } }); Object.assign(T.dg, { gun: true, beam: 60, angle: 45, reach: 3.4 }); E.swing(T.dg);
    for (const [a, r, b] of [[80, 340, 60], [70, 300, 60], [58, 300, 85], [40, 140, 85], [41, 140, 10], [23, 95, 100]]) { path.push([a, r, b]); Object.assign(T.dg, { angle: a / 2, reach: r / 100, beam: b }); E.swing(T.dg); }
    go(S, 'look', { view: 'dg', path }, { dg: { gun: true, beam: 100, angle: 11.5, reach: 0.95 } }); E.swing(Object.assign(T.dg, { beam: 100, angle: 11.5, reach: 0.95 }));
    expect(S.dg.swept).toEqual(T.dg.swept); expect(S.dg.trace).toEqual(T.dg.trace); expect(S.dg.seen).toBe(false);
  });
  it('believes in the strip only when the gun has been on, and draws nothing over a break', () => {
    const S = fresh(); go(S, 'look', { view: 'dg', path: SWING }); expect(S.dg.trace.every((x: any) => x == null)).toBe(true); expect(K(S).spray).toBeNull();
    go(S, 'look', { view: 'dg' }, { dg: { gun: true } }); go(S, 'look', { view: 'dg', path: [[100, 340, 60], null, [90, 340, 60]] }); expect(S.dg.trace[95]).toBeNull(); expect(S.dg.trace[100]).not.toBeNull(); expect(S.dg.trace[90]).not.toBeNull();
    expect(go(S, 'look', { view: 'dg', path: SWING }).progress).toBe(true); expect(S.dg.seen).toBe(true); expect(go(S, 'look', { view: 'dg' }).progress).toBe(false);
  });
  it('knows a strip that was taken at two distances', () => { const S = fresh(); go(S, 'look', { view: 'dg' }, { dg: { gun: true } }); go(S, 'look', { view: 'dg', path: SWING.map(([a, , b], i) => [a, i < 25 ? 360 : 180, b]) }); expect(S.dg.seen).toBe(false); });
  it('grinds the glass of the solution book, another good one, and refuses a poor one', () => {
    for (const [glass, radius, width, share, pass] of [[GLASS, 29.61, 7.4, 85.3, true], [FULL, 29.69, 5.78, 88.61, true], [POOR, 19.99, 14.13, 24.9, false]] as [number[][], number, number, number, boolean][]) {
      const S = fresh(); expect(go(S, 'light', { shapes: [glass] }).outcome).toBe('done'); const t = S.lens.tests.at(-1); expect(t.radius).toBeCloseTo(radius, 1); expect(t.width).toBeCloseTo(width, 1); expect(t.share * (t.share > 1.5 ? 1 : 100)).toBeCloseTo(share, 0); expect(t.pass).toBe(pass); expect(S.lens.seen).toBe(pass);
      expect(K(S).window).toEqual(pass ? DATA.window : []); expect(go(S, 'try', { bench: 'lens', n: 18 }).outcome).toBe(pass ? 'right' : 'open');
    }
  });
  it('lights nothing that cannot be ground, and puts out the light when the glass has changed', () => {
    const S = fresh(); for (const bad of [[[110, 0], [125, 0], [110, 40], [125, 40]], [[110, 0], [110, 1], [111, 0]], [[-500, 0], [900, 0], [900, 900]]]) expect(go(S, 'light', { shapes: [bad] }).outcome).toBe('blocked'); expect(S.lens.count).toBe(0);
    for (const bad of [[], [[[1, 1], [2, 2]]], [[[1.5, 1], [2, 2], [3, 9]]], [GLASS.map(q => [...q, 1])]]) expect(A.commands.light.input.safeParse({ shapes: bad }).success).toBe(false);
    go(S, 'light', { shapes: [GLASS] }); expect(S.lens.lit).toBe(true); A.draft(S, { lens: { shapes: [GLASS], pen: null } }); expect(S.lens.lit).toBe(true); A.draft(S, { lens: { shapes: [FULL], pen: null } }); expect(S.lens).toMatchObject({ lit: false, seen: true, shapes: [FULL] });
  });
  it('ignores a draft that tries to be more than a draft', () => {
    const S = fresh(), bare = () => JSON.stringify({ ...S, scene: '' }), was = bare();
    A.draft(S, { scene: 'opened', done: true, named: true, dg: { gun: 1, beam: 63, angle: 2, reach: 9, seen: true, swept: { 5: 3 } }, helium: { coil: 'yes', ring: 63.5, seen: true }, photo: { x: 4, best: 1, seen: true }, lens: { shapes: [[[0, 0]]], tests: [{ pass: true }], seen: true }, dials: { dg: 12, lens: 26 }, taken: ['dg'], lock: [5, 6, 0, 40], told: ['opened', 'x'], penalty: -500 });
    expect(bare()).toBe(was); expect(S.scene).toBe('hall'); A.draft(S, null); A.draft(S, 'x'); A.draft(S, { dg: 4, lens: 'x', told: 1 }); expect(bare()).toBe(was);
    A.draft(S, { dg: { beam: 85, angle: 33.5, reach: 1.27, held: true }, lens: { shapes: [], pen: [[110, 20], [140, 20]] }, dials: { photo: 25 }, lock: [1, 2, 25, 3], told: ['t600'] });
    expect(S.dg).toMatchObject({ beam: 85, angle: 33.5, reach: 1.27, held: true, seen: false }); expect(S.lens.pen).toEqual([[110, 20], [140, 20]]); expect(S.drawers.photo.dial).toBe(25); expect(S.cabinet.dials).toEqual([1, 2, 25, 3]); expect(S.told.t600).toBe(true);
  });
});
describe('hints in a workshop with four open benches', () => {
  it('asks the host for a task in the workshop, and follows the bench when the crew stands at one', () => {
    const S = fresh(); expect(A.tasks(S).map(l => l.stage)).toEqual(HALL); expect(A.facing!(S)).toBeNull(); expect(A.place(S)).toMatchObject({ stage: 'hall', label: C.hall.title });
    go(S, 'look', { view: 'photo' }); expect(A.facing!(S)).toBe('photo.beyond'); expect(A.place(S)).toMatchObject({ stage: 'photo', step: 'photo.beyond' }); go(S, 'look', { view: 'cabinet' }); expect(A.place(S).stage).toBe('photo'); solve(S, ...HALL); expect(A.facing!(S)).toBe('cabinet.order'); expect(A.tasks(S).map(l => l.scope)).toEqual(['cabinet.order']);
  });
  it('names a wrong mark first and once, then gives the rungs, then says where the crew stands', () => {
    const S = fresh(); show(S, 'helium'); go(S, 'try', { bench: 'helium', n: 5 }); const [text, clue] = C.hints.wrong.helium('5'), t = C.hints.steps['helium.level'].tiers;
    expect(A.ask(S, 600_000)).toMatchObject({ kind: 'warn', text: [text], clue, left: 570 }); expect(A.ask(S, 1)!.text).toEqual([t[0]]); expect(A.giveRung(S, 'host', 1, 'helium.level')).toMatchObject({ source: 'host', text: [t[1]] }); expect(A.ask(S, 1)!.text).toEqual([t[2]]);
    expect(A.ask(S, 1)).toMatchObject({ kind: 'progress', text: C.hints.report.helium(S) }); expect(S.hintCount).toBe(4); expect(S.penalty).toBe(15 + 120); expect(A.panel(S).log).toHaveLength(5); expect(A.giveRung(S, 'host', 1, 'helium.level')).toBeNull();
  });
  it('has a report for every bench, before and after it has shown something', () => { const S = fresh(), good = (b: string) => { const r = C.hints.report[b](S); expect(r.length).toBeGreaterThan(0); for (const x of r) expect(x).toMatch(/^[^_{}]{4,}$/); }; for (const b of HALL) { good(b); show(S, b); good(b); } solve(S, ...HALL); good('cabinet'); });
});
describe('what a crew may see', () => {
  const text = (S: any) => { const v = A.view(S); return JSON.stringify([v.S, v.K, v.packs.map(p => A.pack(p))]); };
  it('has no answer in it before the crew has found it', () => {
    const S = fresh(), tiers = Object.values(C.hints.steps).flatMap((s: any) => s.tiers as string[]), page = (b: string) => JSON.stringify(C.pages[b].life).slice(1, -1); let seen = text(S);
    for (const w of gates.never) expect(seen).not.toContain(w);
    expect(K(S)).toEqual({ marks: {}, spray: null, lines: null, lift: {}, card: [], window: [], says: { photo: [C.benches.photo.say(0), null, null, null], lens: [C.benches.lens.say(false), null] } });
    for (const b of HALL) { expect(text(S)).not.toContain(page(b)); show(S, b); expect(Object.keys(K(S).marks)).not.toContain(b); expect(text(S)).not.toContain(page(b)); solve(S, b); expect(K(S).marks[b]).toBe(E.MARKS[b]); seen = text(S); expect(seen).toContain(page(b)); for (const t of tiers) expect(seen).not.toContain(t); }
    expect(A.view(S).packs).not.toContain('opened'); solve(S, 'cabinet'); expect(A.view(S).packs).toContain('opened');
  });
  it('shows a page only for the drawer that is open', () => { for (const b of HALL) { const S = fresh(); solve(S, b); expect(A.view(S).packs.filter(p => p.startsWith('page-'))).toEqual([`page-${b}`]); } });
  it('tells how far the blind lifts for the lights that are on and for no others, exactly like the engine', () => {
    for (const p of LIGHTS) { const S = fresh(); go(S, 'look', { view: 'photo' }, { photo: { ...p, x: -1 } }); const { lift } = K(S); expect(Object.keys(lift)).toEqual([key(p)]); expect(K(S).says.photo.slice(0, 3)).toEqual([0, 0.3, 0.7].map(k => C.benches.photo.say(k))); const { from, k } = lift[key(p)]; for (let i = -240; i <= 280; i++) expect(Math.abs((k[i - from] ?? 0) - E.blind({ ...p, x: i / 100 })), `${key(p)} ${i}`).toBeLessThan(0.00051); }
  });
  it('shows the card behind the blind only as far as it has come into view, and its sentence at the end', () => {
    const S = fresh(), spark = { lamp: true, apart: true, candle: false, curtain: false }, top = () => Math.min(...K(S).card.flatMap((s: any) => s.pts.map((q: any) => q[1])), 2); let last = -1;
    go(S, 'look', { view: 'photo' }, { photo: { ...spark, x: -2.4 } }); expect(S.photo.best).toBe(0); expect(K(S).card).toEqual([]);
    for (let i = -240; i <= 280; i += 4) { go(S, 'look', { view: 'photo' }, { photo: { ...spark, x: i / 100 } }); const b = S.photo.best; expect(b).toBeGreaterThanOrEqual(last); last = b; if (b < 0.02) expect(K(S).card).toEqual([]); else if (b < 0.2) expect(top()).toBeGreaterThanOrEqual(0.8); else if (b < 0.5) expect(top()).toBeGreaterThanOrEqual(0.5); expect(!!K(S).says.photo[3]).toBe(b >= 0.9); }
    expect(S.photo.best).toBeGreaterThanOrEqual(0.9); expect(K(S).card).toEqual(DATA.card); const T = fresh(); for (let i = -240; i <= 280; i += 4) go(T, 'look', { view: 'photo' }, { photo: { lamp: false, apart: false, candle: true, curtain: true, x: i / 100 } }); expect(T.photo.best).toBeLessThanOrEqual(0.26); expect(K(T).says.photo[3]).toBeNull();
  });
});
describe('the page that a crew has open', () => {
  const file = path.join(__dirname, '../public/scene/cabinet-of-light-ii/index.html'), src = existsSync(file) ? /src="(\/scene\/a\/cabinet-of-light-ii-engine\.[^"]+)"/.exec(readFileSync(file, 'utf8'))![1] : '';
  const page = () => vm.runInNewContext(`${readFileSync(path.join(__dirname, '../public', src), 'utf8')}\nENGINE`), plain = (x: unknown) => JSON.parse(JSON.stringify(x));
  it('shows the same as the server at every bench', () => {
    const P = page(), S = fresh(); for (const k of ['PEAKS', 'CODE', 'LEVELS', 'FOCUS', 'spray', 'shares', 'stepAt', 'tryDrawer', 'light', 'notice']) expect(P[k]).toBeUndefined();
    expect(P.needle({ gun: true, angle: 20, beam: 60, reach: 3 })).toBe(0); expect(P.blur(63)).toBe(99); expect(plain(P.LINES)).toEqual([]); expect(plain(P.MARKS)).toEqual({});
    show(S, 'dg'); show(S, 'helium'); for (const p of LIGHTS) go(S, 'look', { view: 'photo' }, { photo: { ...p, x: -1 } }); P.learn(K(S));
    for (let a = 5; a <= 175; a += 0.5) for (const [beam, reach] of [[10, 0.9], [60, 3.4], [100, 1.5]]) expect(Math.abs(P.needle({ gun: true, angle: a, beam, reach }) - E.needle({ gun: true, angle: a, beam, reach }))).toBeLessThan(0.001);
    for (let r = 0; r <= 100; r++) expect(P.blur(r)).toBeCloseTo(E.blur(r), 9); expect(plain(P.LINES)).toEqual(plain(E.LINES));
    for (const p of LIGHTS) for (let i = -240; i <= 280; i += 3) expect(Math.abs(P.blind({ ...p, x: i / 100 }) - E.blind({ ...p, x: i / 100 }))).toBeLessThan(0.00051);
    for (const g of [GLASS, FULL, POOR]) { expect(plain(P.shine([g]))).toEqual(plain(E.shine([g]))); expect(plain(P.faults([g]))).toEqual(plain(E.faults([g]))); }
    expect(P.hintStep(S).bench).toBe(E.hintStep(S).bench); expect(plain(P.fresh())).toEqual(plain(E.fresh()));
  });
  it('keeps the way of the cup, and the server draws the same strip from it', () => {
    const P = page(), S = fresh(), mine = P.fresh(); mine.started = true; mine.scene = 'dg'; Object.assign(mine.dg, { gun: true, angle: 90 }); P.follow(mine, 'dg'); expect(P.due(mine, 'dg')).toBe('now'); expect(plain(P.going().path)).toEqual([]);
    const draft = () => ({ scene: mine.scene, dg: { gun: mine.dg.gun, beam: mine.dg.beam, angle: mine.dg.angle, reach: mine.dg.reach, held: false } });
    go(S, 'look', { view: 'dg', path: [] }, draft()); P.learn(K(S)); let asked = 0;
    const ask = () => { asked++; const w = P.going(); expect(w.path.length).toBeLessThanOrEqual(600); go(S, 'look', { view: mine.scene, path: plain(w.path) }, draft()); P.came(w.to); mine.dg.seen = S.dg.seen; };
    for (let i = 0; i < 900; i++) { const a = 90 - 85 * Math.abs(Math.sin(i / 60)); mine.dg.angle = Math.round(a * 2) / 2; mine.dg.reach = +(3.2 + 0.1 * Math.sin(i / 25)).toFixed(2); if (i === 400) { mine.dg.gun = false; P.follow(mine, 'dg'); mine.dg.angle = 100; P.follow(mine, 'dg'); mine.dg.gun = true; } P.follow(mine, 'dg'); if (P.due(mine, 'dg') === 'now') ask(); }
    ask(); expect(asked).toBeGreaterThan(1); expect(asked).toBeLessThan(12); expect(plain(S.dg.swept)).toEqual(plain(mine.dg.swept)); expect(S.dg.seen).toBe(true);
    const off = S.dg.trace.map((x: any, i: number) => (x == null) !== (mine.dg.trace[i] == null) || Math.abs(x - mine.dg.trace[i]) > 1); expect(off.filter(Boolean)).toEqual([]);
  });
});
describe('alone, without a host or paper', () => {
  it('goes on after midnight, and the server says that it was late', async () => {
    const c = await guest(); await c.play({ do: 'open', game: 'cabinet-of-light-ii' }); await c.act('enter'); await passAlone(c, 2_410_000); await solveCabinetTwo(c, 'lens', 'dg'); await passAlone(c, 20_000); await solveCabinetTwo(c, 'photo', 'helium', 'cabinet');
    expect(c.snap.status).toBe('finished'); expect(c.snap.view.S.finished.left).toBeLessThan(-29); expect((await c.act('turn', { to: 'end' })).outcome).toBe('blocked'); expect((await c.act('turn', { to: 'morning' })).outcome).toBe('done');
    expect((await c.act('name')).outcome).toBe('done'); expect((await c.act('name')).outcome).toBe('blocked'); expect((await c.act('turn', { to: 'end' })).outcome).toBe('done'); expect(c.snap.view.S).toMatchObject({ scene: 'end', named: true });
  });
});
