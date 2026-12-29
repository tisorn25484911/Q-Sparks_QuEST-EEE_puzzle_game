// The Cabinet of Light on the server. engine.js decides and content.js speaks, both unchanged.
//
// Three benches stand open at once, so there is no single step. A crew sets its lamps and filters on its own screen, and as soon as
// something would show that it has not seen yet, the page asks for it (look). What it has seen is kept here, and a drawer lets go only
// after that, exactly as in the hall of the offline game.
import { z } from 'zod';
import { ENGINE as E, CONTENT as C, DATA } from './generated/cabinet-of-light.source.js';
import packs from './generated/cabinet-of-light.packs.js';
import { again } from './again';
import type { Adapter, HintEntry, Ladder, Source } from './types';

type S = any;
type Bench = 'tubes' | 'filters' | 'plate' | 'slits';
const BENCHES: Bench[] = E.BENCHES, SCENES = ['title', 'letter', 'hall', ...BENCHES.flatMap(b => [b, `${b}.close`]), 'cabinet'];
const blocked = { outcome: 'blocked' as const }, nothing = z.object({}).strict(), digit = z.number().int().min(0).max(9);
const benchOf = (scene: string): Bench | null => { const b = scene.split('.')[0] as Bench; return BENCHES.includes(b) ? b : null; };
const playing = (s: S) => s.started && !s.done;
const fine = (n: unknown, lo: number, hi: number, step = 1) => typeof n === 'number' && Number.isFinite(n) && n >= lo && n <= hi && Math.abs(n / step - Math.round(n / step)) < 1e-9;

// ---------- bench IV: where the electrons go ----------
// The page draws every electron itself, but it learns the pattern of a setting only when the crew has switched the gun on with it.
const BINS = 250;
type Part = { p: number; seen: 'a' | 'b' | null; cdf: number[] };
const laws = new Map<string, { parts: Part[]; contrast: number }>(), keyOf = (q: any) => `${q.a ? 1 : 0}${q.b ? 1 : 0}${q.lamp}`;
function law(key: string) {
  const old = laws.get(key);
  if (old) return old;
  const a = key[0] === '1', b = key[1] === '1', lamp = E.LAMP[+key[2]], parts: Part[] = [], at = (i: number) => ((i + 0.5) / BINS * 2 - 1) * E.WIDE; let contrast = 0;
  const add = (p: number, seen: Part['seen'], f: (u: number) => number) => {
    if (!p) return;
    const w = Array.from({ length: BINS }, (_, i) => f(at(i))), all = w.reduce((x, y) => x + y, 0); let sum = 0;
    contrast += p * 2 * w.reduce((x, y, i) => x + y * Math.cos(2 * Math.PI * at(i)), 0) / all;
    parts.push({ p, seen, cdf: w.map(y => Math.round((sum += y) / all * 9999)) });
  };
  const one = (slit: string) => (u: number) => E.sinc2((u + (slit === 'a' ? E.OFF : -E.OFF)) / 8);
  if (a && b) { add(lamp / 2, 'a', one('a')); add(lamp / 2, 'b', one('b')); add(1 - lamp, null, u => E.sinc2(u / 8) * Math.cos(Math.PI * u) ** 2); }
  else if (a || b) { const k = a ? 'a' : 'b'; add(lamp, k, one(k)); add(1 - lamp, null, one(k)); }
  const l = { parts, contrast }; laws.set(key, l); return l;
}
/** What stands on the screen of bench IV, worked out from how many electrons arrived with each setting. */
function screen(s: S) {
  const m = Object.entries((s.slits.marks ?? {}) as Record<string, number>), count = m.reduce((n, [, k]) => n + k, 0);
  return { count, contrast: count ? m.reduce((n, [k, x]) => n + x * law(k).contrast, 0) / count : 0 };
}
/** No more electrons can have arrived than the gun has had time for. */
function arrive(s: S, marks: Record<string, number>, runMs: number) {
  const q = s.slits; if (q.gun) q.since ??= runMs;
  if (q.since == null) { q.marks = {}; return; }
  const most = Math.max(0, runMs - q.since) / 1000 * E.RATE[2] * 1.25 + 200, all = Object.values(marks).reduce((n, k) => n + k, 0), k = all > most ? most / all : 1;
  q.marks = Object.fromEntries(Object.entries(marks).map(([n, x]) => [n, Math.floor(x * k)]));
}

/** Everything that the crew has in front of it now, written down once. True when there was something new. */
function observe(s: S): boolean {
  const before = JSON.stringify([s.tubes.looked, s.tubes.seen, s.filters.best >= 0.02, s.filters.seen, s.filters.best >= 0.55, s.filters.best >= E.BRIGHT, s.plate.live, s.plate.dead, s.plate.tried, s.slits.both, s.slits.seen]), b = benchOf(s.scene);
  if (!b || (b === 'slits' && !s.bare)) return false;
  E.notice(s, s.scene, screen(s));
  if (b === 'plate' && s.plate.lamp) { const k = s.plate.filter ?? 'none', t = (s.plate.tried ??= []); if (!t.includes(k)) t.push(k); }
  return before !== JSON.stringify([s.tubes.looked, s.tubes.seen, s.filters.best >= 0.02, s.filters.seen, s.filters.best >= 0.55, s.filters.best >= E.BRIGHT, s.plate.live, s.plate.dead, s.plate.tried, s.slits.both, s.slits.seen]);
}

// ---------- hints ----------
const shut = (s: S) => BENCHES.filter(b => !s.drawers[b].open && (b !== 'slits' || E.threeFound(s)));
const openTasks = (s: S): string[] => (!playing(s) ? [] : E.allFound(s) ? ['cabinet'] : shut(s));
/** The bench that a crew is at, or was at last while its drawer is shut. In between it is in the hall. */
const working = (s: S): string => { const t = openTasks(s), here = s.scene.split('.')[0]; return t.includes(here) ? here : t.includes(s.at) ? s.at : t.length === 1 ? t[0] : 'hall'; };
function ladderAt(s: S, b: string): Ladder | null {
  const step = E.stepAt(s, b, screen(s)), def = C.hints.steps[step];
  return def ? { stage: b, step, scope: step, name: def.name, read: s.hints[step] || 0, size: def.tiers.length, never: false } : null;
}
function ladder(s: S, scope?: string): Ladder | null {
  if (!playing(s)) return null;
  if (!scope) return ladderAt(s, E.hintStep(s, screen(s)).bench);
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
const names = (l: string[]) => l.map(i => E.filter(i).name.toLowerCase()).reduce((a, x, i) => (!i ? x : i === l.length - 1 ? `${a} and ${x}` : `${a}, ${x}`), '');
const report = (s: S, b: string): string[] => C.hints.report[b](s, names);

export const cabinet: Adapter<S> = {
  id: 'cabinet-of-light', limitMs: E.CLOCK * 1000, hintCostMs: E.HINT_COST * 1000, atZero: 'overtime',
  stages: [...BENCHES.map(b => ({ id: b as string, title: C.benches[b].title, steps: Object.keys(C.hints.steps).filter(k => k.startsWith(b)) })), { id: 'cabinet', title: C.cabinet.title, steps: ['cabinet.order'] }],
  between: { hall: C.hall.title },
  fresh: () => E.fresh(),

  commands: {
    // the clock starts when the letter has been read
    enter: { input: nothing, run(s) { if (s.started) return blocked; s.started = true; s.told.hall = true; s.scene = 'hall'; return { outcome: 'done', begins: true, progress: true }; } },
    look: {
      input: z.object({ view: z.enum(SCENES as [string]), marks: z.record(z.string().regex(/^[01][01][0-3]$/), z.number().int().min(0).max(60_000)) }).strict(),
      run(s, { view, marks }, ctx) {
        if (!playing(s) || (benchOf(view) === 'slits' && !s.bare)) return blocked;
        s.scene = view; if (benchOf(view)) s.at = benchOf(view);
        arrive(s, marks, ctx.runMs);
        const news = observe(s);
        return { outcome: 'done', experiment: news, progress: news };
      }
    },
    try: {
      input: z.object({ bench: z.enum(BENCHES as [Bench]), n: digit }).strict(),
      run(s, { bench: b, n }: { bench: Bench; n: number }, ctx) {
        const d = s.drawers[b], D = C.drawer;
        if (!playing(s) || d.open || (b === 'slits' && !s.bare)) return blocked;
        if (benchOf(s.scene) !== b) s.scene = b;
        s.at = b; observe(s); d.dial = n;
        if (again(s, `${b} ${n}`, ctx.runMs) && d.wrong.at(-1) === n) return { outcome: 'open', text: D.wrong(E.WRONG_COST) };
        const r = E.tryDrawer(s, b);
        if (r === 'fast') return { outcome: 'open', text: D.fast };
        if (r === 'wrong') { s.penalty += E.WRONG_COST; return { outcome: 'wrong', text: D.wrong(E.WRONG_COST), costMs: E.WRONG_COST * 1000 }; }
        return { outcome: 'right', progress: true };
      }
    },
    unveil: { input: nothing, run(s) { if (!playing(s) || s.bare || !E.threeFound(s)) return blocked; s.bare = true; s.scene = s.at = 'slits'; return { outcome: 'done', progress: true }; } },
    pull: {
      input: z.object({ dials: z.array(digit).length(4) }).strict(),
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
    // after the cabinet nothing counts any more. The morning still has to come
    turn: { input: z.object({ to: z.enum(['morning', 'end']) }).strict(), run(s, { to }) { if (!s.done || (to === 'end' && !s.answered)) return blocked; s.scene = to; s.told.opened = true; return { outcome: 'done' }; } },
    reply: {
      input: z.object({ id: z.enum(C.morning.replies.map((r: any) => r.id)) }).strict(),
      run(s, { id }) { if (!s.done || s.answered || s.reply.includes(id)) return blocked; s.reply.push(id); s.scene = 'morning'; if (C.morning.replies.find((r: any) => r.id === id).right) s.answered = true; return { outcome: 'done' }; }
    }
  },

  draft(s, raw) {
    if (!playing(s) || !raw || typeof raw !== 'object') return;
    const d = raw as any, t = d.tubes, f = d.filters, p = d.plate, q = d.slits, R = E.RAIL;
    if (SCENES.includes(d.scene) && (benchOf(d.scene) !== 'slits' || s.bare)) { s.scene = d.scene; if (benchOf(d.scene)) s.at = benchOf(d.scene); }
    if (t) { if (t.held === null || Object.hasOwn(E.TUBES, t.held)) s.tubes.held = t.held; if (typeof t.coil === 'boolean') s.tubes.coil = t.coil; if (fine(t.open, 1, 10)) s.tubes.open = t.open; }
    if (f) { if (f.place === 'table' || f.place === 'rail') s.filters.place = f.place; if (typeof f.x === 'number' && f.x >= R.lo && f.x <= R.hi && Math.abs(f.x - R.one) > R.gap - 0.02 && Math.abs(f.x - R.two) > R.gap - 0.02) s.filters.x = f.x; if (fine(f.turn, 0, 175, 5)) s.filters.turn = f.turn; }
    if (p) { if (p.filter === null || (typeof p.filter === 'string' && E.filter(p.filter))) s.plate.filter = p.filter; if (typeof p.lamp === 'boolean') s.plate.lamp = p.lamp; if (fine(p.bright, 5, 100, 5)) s.plate.bright = p.bright; }
    if (q && s.bare) { if (fine(q.gun, 0, 2)) s.slits.gun = q.gun; if (fine(q.lamp, 0, 3)) s.slits.lamp = q.lamp; for (const k of ['a', 'b']) if (typeof q[k] === 'boolean') s.slits[k] = q[k]; }
    for (const b of BENCHES) { const x = s.drawers[b]; if (!x.open && fine(d.dials?.[b], 0, 9)) x.dial = d.dials[b]; if (x.open && Array.isArray(d.taken) && d.taken.includes(b)) x.taken = true; }
    if (Array.isArray(d.lock) && d.lock.length === 4 && d.lock.every((n: unknown) => fine(n, 0, 9))) s.cabinet.dials = [...d.lock];
    if (Array.isArray(d.told)) for (const k of ['gate', 'door', 't600', 't300', 't120', 't0']) if (d.told.includes(k)) s.told[k] = true;
  },

  place(s) { if (s.done) return { stage: 'complete', step: 'done', scope: 'done', label: C.cabinet.title }; const b = working(s); if (b === 'hall') return { stage: 'hall', step: 'hall', scope: 'hall', label: C.hall.title }; const step = E.stepAt(s, b, screen(s)); return { stage: b, step, scope: step, label: C.hints.steps[step].name }; },
  stagesDone: s => [...BENCHES.filter(b => s.drawers[b].open), ...(s.done ? ['cabinet'] : [])],

  view(s) {
    const { hints, hintLog, lately, slits, ...rest } = s, { marks, since, ...q } = slits, open = BENCHES.filter(b => s.drawers[b].open), key = keyOf(slits), shown = s.filters.best;
    return {
      S: { ...rest, slits: q, hints: {}, hintLog: [] },
      K: {
        digits: Object.fromEntries(open.map(b => [b, E.DIGITS[b]])),
        third: s.tubes.looked ? E.gas(E.TUBES.third).lines : null,
        gives: Object.fromEntries((s.plate.tried ?? []).map((k: string) => [k, E.current({ lamp: true, bright: 10, filter: k === 'none' ? null : k }) * 10])),
        glass: { deep: shown >= 0.02 ? DATA.glass.deep : [], thin: shown >= 0.55 ? DATA.glass.thin : [] },
        law: s.bare && slits.gun ? { key, parts: law(key).parts } : null
      },
      packs: packs.names.filter((n: string) => EARNED[n](s))
    };
  },
  pack: name => packs.of(C, name),

  tasks: s => openTasks(s).map(b => ladderAt(s, b)!),
  facing(s) { const t = openTasks(s), here = s.scene.split('.')[0]; return t.length === 1 || t.includes(here) ? E.stepAt(s, t.length === 1 ? t[0] : here, screen(s)) : null; },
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
  facts: s => ({ tests: BENCHES.reduce((n, b) => n + s.drawers[b].wrong.length + (s.drawers[b].open ? 1 : 0), 0) + s.cabinet.pulls, readings: (s.plate.tried ?? []).length + (s.tubes.looked ? 1 : 0) + (s.filters.seen ? 1 : 0) + (s.slits.seen ? 1 : 0) })
};

// When each pack of words and pictures may leave the server. The packs are listed in games/cabinet-of-light/gates.mjs.
const EARNED: Record<string, (s: S) => boolean> = {
  ...Object.fromEntries(BENCHES.map(b => [`page-${b}`, (s: S) => s.drawers[b].open])),
  third: s => s.tubes.looked, faint: s => s.filters.best >= 0.02, bright: s => s.filters.best >= 0.55,
  ...Object.fromEntries([...E.FILTERS.map((f: any) => f.id as string), 'none'].map(k => [`needle-${k}`, (s: S) => (s.plate.tried ?? []).includes(k)])),
  bare: s => s.bare, dark: s => s.bare && s.slits.lamp === 0, opened: s => s.done
};
