// The Cabinet of Light II on the server. engine.js decides and content.js speaks, both unchanged.
//
// All four benches stand open from the start, and a crew sets its switches, its cup and its bulb on its own screen. As soon as something
// would show that it has not seen yet, the page asks for it (look). The swing of the cup and every glass are worked out here once more,
// so a drawer lets go only after the bench has really shown something, exactly as in the workshop of the offline game.
import { z } from 'zod';
import { ENGINE as E, CONTENT as C, DATA } from './generated/cabinet-of-light-ii.source.js';
import packs from './generated/cabinet-of-light-ii.packs.js';
import { again } from './again';
import type { Adapter, HintEntry, Ladder, Source } from './types';

type S = any;
type Bench = 'dg' | 'helium' | 'photo' | 'lens';
const BENCHES: Bench[] = E.BENCHES, SCENES = ['title', 'letter', 'hall', ...BENCHES.flatMap(b => [b, `${b}.close`]), 'cabinet'];
const blocked = { outcome: 'blocked' as const }, nothing = z.object({}).strict(), place = z.number().int().min(0);
const benchOf = (scene: string): Bench | null => { const b = scene.split('.')[0] as Bench; return BENCHES.includes(b) ? b : null; };
const playing = (s: S) => s.started && !s.done;
const fine = (n: unknown, lo: number, hi: number, step = 1): n is number => typeof n === 'number' && Number.isFinite(n) && n >= lo && n <= hi && Math.abs(n / step - Math.round(n / step)) < 1e-9;
const onWheel = (b: Bench, n: unknown): n is number => fine(n, 0, E.size(b) - 1);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// ---------- what a page learns, and only when the crew has made it show ----------
// Bench I: how strongly the crystal sends electrons each way, for every half degree. It goes out when the gun has been on.
const SPRAY: number[] = Array.from({ length: 185 }, (_, i) => +E.spray(i / 2).toFixed(4));
// Bench III: how far the blind lifts along the rail, for the lights that are on and for no others.
const lights = (p: any) => [p.lamp, p.apart, p.candle, p.curtain].map(x => (x ? 1 : 0)).join('');
const lifts = new Map<string, { from: number; k: number[] }>();
function lift(key: string) {
  const old = lifts.get(key); if (old) return old;
  const [lamp, apart, candle, curtain] = [...key].map(x => x === '1'), lo = Math.round(E.RAIL.lo * 100), all = Array.from({ length: Math.round(E.RAIL.hi * 100) - lo + 1 }, (_, i) => +E.blind({ lamp, apart, candle, curtain, x: (lo + i) / 100 }).toFixed(3));
  const a = all.findIndex(k => k > 0), b = all.findLastIndex(k => k > 0), t = a < 0 ? { from: 0, k: [] } : { from: lo + a, k: all.slice(a, b + 1) };
  lifts.set(key, t); return t;
}
// The card behind the blind: only the part that has come into view, up to the next of these heights
const HEIGHTS = [0.02, E.GLIMPSE, 0.5, E.WIDE], height = (k: number) => HEIGHTS.filter(x => k >= x).length;
type Point = [number, number];
type Shape = { pts: Point[]; /** the width of a stroke, or nothing for an outline that is filled */ w: number };
function card(best: number): Shape[] {
  const n = height(best), top = 1 - [0, E.GLIMPSE, 0.5, 1, 1][n];
  if (!n) return [];
  return (DATA.card as Shape[]).flatMap(({ pts, w }) => {
    const out: Point[][] = [[]], cut = (a: Point, b: Point): Point => [+(a[0] + ((b[0] - a[0]) * (top - a[1])) / (b[1] - a[1])).toFixed(4), top];
    pts.forEach((q, i) => {
      const p = i ? pts[i - 1] : w ? undefined : pts[pts.length - 1];
      if (p && p[1] < top !== q[1] < top) { out[out.length - 1].push(cut(p, q)); if (w && q[1] < top) out.push([]); }
      if (q[1] >= top) out[out.length - 1].push(q);
    });
    return out.filter(l => l.length > (w ? 1 : 2)).map(l => ({ pts: l, w }));
  });
}
const SAYS = { photo: [0, 0.3, 0.7, 1].map(k => C.benches.photo.say(k) as string), lens: [false, true].map(on => C.benches.lens.say(on) as string) };

/** Everything that the crew has in front of it now, written down once. True when there was something new. */
const evidence = (s: S) => JSON.stringify([!!s.dg.on, E.steady(s.dg.swept) > 3, s.dg.seen, s.helium.looked, s.helium.seen, s.photo.tried ?? [], height(s.photo.best), s.photo.seen]);
type Step = [number, number, number] | null;
function observe(s: S, path: Step[] = []): boolean {
  const before = evidence(s), b = benchOf(s.scene), d = s.dg;
  if (d.gun && b === 'dg') d.on = true;
  // The way of the cup since the last look, with the gun on. null is a break in it. Then the cup stands where the crew has it now
  if (path.length && d.on) {
    const now = { gun: d.gun, angle: d.angle, reach: d.reach, beam: d.beam };
    d.gun = true;
    for (const q of path) { if (!q) { d.last = null; continue; } Object.assign(d, { angle: q[0] / 2, reach: q[1] / 100, beam: q[2] }); E.swing(d); }
    Object.assign(d, now);
    if (E.steady(d.swept) >= E.NEED) d.seen = true;
  }
  E.notice(s, s.scene);
  if (b === 'photo') { const k = lights(s.photo), t = (s.photo.tried ??= []); if (k !== '0000' && !t.includes(k)) t.push(k); }
  return before !== evidence(s);
}

// ---------- hints ----------
const openTasks = (s: S): string[] => (!playing(s) ? [] : E.allFound(s) ? ['cabinet'] : BENCHES.filter(b => !s.drawers[b].open));
/** The bench that a crew is at, or was at last while its drawer is shut. In between it is in the workshop. */
const working = (s: S): string => { const t = openTasks(s), here = s.scene.split('.')[0]; return t.includes(here) ? here : t.includes(s.at) ? s.at : t.length === 1 ? t[0] : 'hall'; };
function ladderAt(s: S, b: string): Ladder | null {
  const step = E.stepAt(s, b), def = C.hints.steps[step];
  return def ? { stage: b, step, scope: step, name: def.name, read: s.hints[step] || 0, size: def.tiers.length, never: false } : null;
}
function ladder(s: S, scope?: string): Ladder | null {
  if (!playing(s)) return null;
  if (!scope) return ladderAt(s, E.hintStep(s).bench);
  const b = scope.split('.')[0], l = openTasks(s).includes(b) ? ladderAt(s, b) : null;
  return l && l.scope === scope ? l : null;
}
const said = (h: any): HintEntry => ({ kind: h.kind, left: h.left, source: h.source ?? 'team', ...(h.kind === 'tier' ? { tier: h.tier, text: [C.hints.steps[h.key].tiers[h.tier]] } : h.kind === 'warn' ? { text: [h.text], clue: h.clue } : { text: h.text }) });
function giveRung(s: S, source: Source, leftMs: number, scope?: string): HintEntry | null {
  const l = ladder(s, scope);
  if (!l || l.read >= l.size) return null;
  const h = { key: l.step, bench: l.stage, left: Math.round(leftMs / 1000), kind: 'tier', tier: l.read, source };
  s.hints[l.step] = l.read + 1; s.hintLog.push(h);
  return said(h);
}
const report = (s: S, b: string): string[] => C.hints.report[b](s);

const piece = z.array(z.tuple([z.number().int(), z.number().int()])).min(3).max(E.CORNERS);
export const cabinetTwo: Adapter<S> = {
  id: 'cabinet-of-light-ii', limitMs: E.CLOCK * 1000, hintCostMs: E.HINT_COST * 1000, atZero: 'overtime',
  stages: [...BENCHES.map(b => ({ id: b as string, title: C.benches[b].title, steps: Object.keys(C.hints.steps).filter(k => k.startsWith(b)) })), { id: 'cabinet', title: C.cabinet.title, steps: ['cabinet.order'] }],
  between: { hall: C.hall.title },
  fresh: () => E.fresh(),

  commands: {
    // the clock starts when the letter has been read
    enter: { input: nothing, run(s) { if (s.started) return blocked; s.started = true; s.told.hall = true; s.scene = 'hall'; return { outcome: 'done', begins: true, progress: true }; } },
    look: {
      input: z.object({ view: z.enum(SCENES as [string]), path: z.array(z.tuple([z.number().int().min(E.REACH.near * 2).max(360 - E.REACH.near * 2), z.number().int().min(E.REACH.lo * 100).max(E.REACH.hi * 100), z.number().int().min(10).max(100).multipleOf(5)]).nullable()).max(600).optional() }).strict(),
      run(s, { view, path }: { view: string; path?: Step[] }) {
        if (!playing(s)) return blocked;
        s.scene = view; if (benchOf(view)) s.at = benchOf(view);
        const news = observe(s, path);
        return { outcome: 'done', experiment: news, progress: news };
      }
    },
    // The lantern of bench IV. Every ray is traced here, and the readings and the window come from nowhere else
    light: {
      input: z.object({ shapes: z.array(piece).min(1).max(E.PIECES) }).strict(),
      run(s, { shapes }) {
        if (!playing(s) || s.drawers.lens.open || !E.sound(shapes)) return blocked;
        const was = s.lens.seen; s.lens.shapes = shapes; s.lens.lit = false;
        if (!E.light(s)) return blocked;
        if (benchOf(s.scene) !== 'lens') s.scene = 'lens';
        s.at = 'lens';
        return { outcome: 'done', experiment: true, progress: s.lens.count === 1 || was !== s.lens.seen };
      }
    },
    try: {
      input: z.object({ bench: z.enum(BENCHES as [Bench]), n: place }).strict().refine(x => onWheel(x.bench, x.n)),
      run(s, { bench: b, n }: { bench: Bench; n: number }, ctx) {
        const d = s.drawers[b], D = C.drawer;
        if (!playing(s) || d.open) return blocked;
        if (benchOf(s.scene) !== b) s.scene = b;
        s.at = b; observe(s); d.dial = n;
        if (again(s, `${b} ${n}`, ctx.runMs) && d.wrong.at(-1) === n) return { outcome: 'open', text: D.wrong(E.WRONG_COST) };
        const r = E.tryDrawer(s, b);
        if (r === 'fast') return { outcome: 'open', text: D.fast };
        if (r === 'wrong') { s.penalty += E.WRONG_COST; return { outcome: 'wrong', text: D.wrong(E.WRONG_COST), costMs: E.WRONG_COST * 1000 }; }
        return { outcome: 'right', progress: true };
      }
    },
    pull: {
      input: z.object({ dials: z.array(place).length(4).refine(l => l.every((n, i) => onWheel(BENCHES[i], n))) }).strict(),
      run(s, { dials }, ctx) {
        if (!playing(s)) return blocked;
        s.cabinet.dials = [...dials];
        const T = C.cabinet;
        if (again(s, `cabinet ${dials}`, ctx.runMs) && s.cabinet.pulls) return { outcome: 'open', text: T.wrong(s.cabinet.caught, E.WRONG_COST) };
        const r = E.pull(s);
        if (r === 'fast') return { outcome: 'open', text: T.fast };
        if (r === 'wrong') { s.penalty += E.WRONG_COST; return { outcome: 'wrong', text: T.wrong(s.cabinet.caught, E.WRONG_COST), costMs: E.WRONG_COST * 1000 }; }
        s.done = true; s.scene = 'opened'; s.remaining = ctx.leftMs / 1000; s.finished = { left: s.remaining, penalty: s.penalty, hints: s.hintCount };
        return { outcome: 'right', progress: true };
      }
    },
    // after the cabinet nothing counts any more. The morning still has to come, and her name on the label
    turn: { input: z.object({ to: z.enum(['morning', 'end']) }).strict(), run(s, { to }) { if (!s.done || (to === 'end' && !s.named)) return blocked; s.scene = to; s.told.opened = true; return { outcome: 'done' }; } },
    name: { input: nothing, run(s) { if (!s.done || s.named) return blocked; s.named = true; s.scene = 'morning'; s.told.opened = true; return { outcome: 'done' }; } }
  },

  draft(s, raw) {
    if (!playing(s) || !raw || typeof raw !== 'object') return;
    const d = raw as any, { dg: g, helium: h, photo: p, lens: l } = d, R = E.REACH, flags = (to: any, from: any, ...keys: string[]) => { for (const k of keys) if (typeof from[k] === 'boolean') to[k] = from[k]; };
    if (SCENES.includes(d.scene)) { s.scene = d.scene; if (benchOf(d.scene)) s.at = benchOf(d.scene); }
    if (g) { flags(s.dg, g, 'gun', 'held'); if (fine(g.beam, 10, 100, 5)) s.dg.beam = g.beam; if (fine(g.angle, R.near, 180 - R.near, 0.5)) s.dg.angle = g.angle; if (fine(g.reach, R.lo, R.hi, 0.01)) s.dg.reach = g.reach; }
    if (h) { flags(s.helium, h, 'coil'); if (fine(h.ring, 0, 100)) s.helium.ring = h.ring; }
    if (p) { flags(s.photo, p, 'lamp', 'apart', 'candle', 'curtain'); if (fine(p.x, E.RAIL.lo, E.RAIL.hi, 0.01)) s.photo.x = p.x; }
    if (l) {
      // a glass that has been changed is not the one that was lit
      if (E.sound(l.shapes) && !same(l.shapes, s.lens.shapes)) { s.lens.shapes = l.shapes.map((P: number[][]) => P.map(q => [q[0], q[1]])); s.lens.lit = false; }
      if (l.pen === null) s.lens.pen = null; else if (Array.isArray(l.pen) && l.pen.length && l.pen.length <= E.CORNERS && E.sound([[...l.pen, l.pen[0], l.pen[0]].slice(0, Math.max(3, l.pen.length))])) s.lens.pen = l.pen.map((q: number[]) => [q[0], q[1]]);
    }
    for (const b of BENCHES) { const x = s.drawers[b]; if (!x.open && onWheel(b, d.dials?.[b])) x.dial = d.dials[b]; if (x.open && Array.isArray(d.taken) && d.taken.includes(b)) x.taken = true; }
    if (Array.isArray(d.lock) && d.lock.length === 4 && d.lock.every((n: unknown, i: number) => onWheel(BENCHES[i], n))) s.cabinet.dials = [...d.lock];
    if (Array.isArray(d.told)) for (const k of ['gate', 'door', 't600', 't300', 't120', 't0']) if (d.told.includes(k)) s.told[k] = true;
  },

  place(s) { if (s.done) return { stage: 'complete', step: 'done', scope: 'done', label: C.cabinet.title }; const b = working(s); if (b === 'hall') return { stage: 'hall', step: 'hall', scope: 'hall', label: C.hall.title }; const step = E.stepAt(s, b); return { stage: b, step, scope: step, label: C.hints.steps[step].name }; },
  stagesDone: s => [...BENCHES.filter(b => s.drawers[b].open), ...(s.done ? ['cabinet'] : [])],

  view(s) {
    const { hints, hintLog, lately, ...rest } = s, best = s.photo.best, n = height(best);
    return {
      S: { ...rest, hints: {}, hintLog: [] },
      K: {
        marks: Object.fromEntries(BENCHES.filter(b => s.drawers[b].open).map(b => [b, E.MARKS[b]])),
        spray: s.dg.on ? SPRAY : null,
        lines: s.helium.looked ? { at: E.LINES, focus: E.FOCUS } : null,
        lift: Object.fromEntries((s.photo.tried ?? []).map((k: string) => [k, lift(k)])),
        card: card(best), window: s.lens.seen ? DATA.window : [],
        says: { photo: SAYS.photo.map((t, i) => (i === 0 || (i < 3 && s.photo.tried?.length) || n > 3 ? t : null)), lens: [SAYS.lens[0], s.lens.seen ? SAYS.lens[1] : null] }
      },
      packs: packs.names.filter((k: string) => EARNED[k](s))
    };
  },
  pack: name => packs.of(C, name),

  tasks: s => openTasks(s).map(b => ladderAt(s, b)!),
  facing(s) { const t = openTasks(s), here = s.scene.split('.')[0]; return t.length === 1 || t.includes(here) ? E.stepAt(s, t.length === 1 ? t[0] : here) : null; },
  ladder,
  rung(s, scope) { const l = ladder(s, scope); return l && l.read < l.size ? { tier: l.read, text: C.hints.steps[l.step].tiers[l.read] } : null; },
  giveRung,
  ask(s, leftMs) {
    const l = ladder(s);
    if (!l) return null;
    const left = leftMs - E.HINT_COST * 1000, w = E.firstWrong(s, l.stage), tries = l.stage === 'cabinet' ? s.cabinet.pulls : s.drawers[l.stage].wrong.length;
    s.penalty += E.HINT_COST; s.hintCount++;
    const h: any = { key: l.step, bench: l.stage, left: Math.round(left / 1000), source: 'team' };
    // one warning for each wrong try, so that nobody pays twice for the same sentence
    if (w && !s.hintLog.some((x: any) => x.kind === 'warn' && x.bench === l.stage && x.tries === tries)) { const [text, clue] = C.hints.wrong[w.bench](w.n); Object.assign(h, { kind: 'warn', text, clue, tries }); }
    else if (l.read < l.size) return giveRung(s, 'team', left);
    else Object.assign(h, { kind: 'progress', text: report(s, l.stage) });
    s.hintLog.push(h);
    return said(h);
  },
  panel(s) { const l = ladder(s); return { ladder: l, log: l ? s.hintLog.filter((h: any) => (h.kind === 'tier' ? h.key === l.step : h.bench === l.stage)).map(said) : [], over: !!s.done }; },
  standing: s => (playing(s) && working(s) !== 'hall' ? report(s, working(s)) : []),
  done: s => s.done,
  expire() { /* the caretaker waits, so nothing stops at midnight */ },
  practise() { /* the same evidence goes on as it is */ },
  facts: s => ({ tests: BENCHES.reduce((n, b) => n + s.drawers[b].wrong.length + (s.drawers[b].open ? 1 : 0), 0) + s.cabinet.pulls, readings: (s.dg.seen ? 1 : 0) + (s.helium.seen ? 1 : 0) + (s.photo.tried ?? []).length + s.lens.count })
};

// When each pack of words and pictures may leave the server. The packs are listed in games/cabinet-of-light-ii/gates.mjs.
const EARNED: Record<string, (s: S) => boolean> = {
  ...Object.fromEntries(BENCHES.map(b => [`page-${b}`, (s: S) => s.drawers[b].open])),
  lines: s => s.helium.looked, sharp: s => s.helium.seen, yard: s => s.photo.best >= 0.02, spark: s => s.photo.best >= E.WIDE, glow: s => s.lens.seen, opened: s => s.done
};
