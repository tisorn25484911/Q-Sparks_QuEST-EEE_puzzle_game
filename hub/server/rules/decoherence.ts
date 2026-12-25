// Decoherence on the server. The rules and the words are the game's own files, unchanged: engine.js decides and content.js speaks.
// This file only says which command calls which rule, and what a crew has earned so far.
import { z } from 'zod';
import { ENGINE as E, CONTENT as C } from './generated/decoherence.source.js';
import packs from './generated/decoherence.packs.js';
import type { Adapter, HintEntry, Ladder, Source } from './types';

type S = any;
const STAGES = ['storage', 'phase-bridge', 'contrast', 'last-run'];
const oneOf = (list: readonly unknown[]) => (v: unknown) => (list.includes(v) ? v : null);
const last = <T,>(a: T[]): T | undefined => a[a.length - 1];
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const playing = (s: S) => s.phase === 'play';
const at = (s: S, ...steps: string[]) => playing(s) && steps.includes(s.step);
const blocked = { outcome: 'blocked' as const };
const nothing = z.object({}).strict();
const place = z.object(Object.fromEntries(E.STORE.jobs.map((n: number) => [String(n), z.number().optional()]))).strict();

const said = (s: S, h: any): HintEntry => (h.kind === 'tier'
  ? { kind: 'tier', tier: h.tier, text: [C.hints.steps[h.type].tiers[h.tier]], left: h.left, source: h.source ?? 'team' }
  : { kind: h.kind, text: [h.text], clue: h.clue, left: h.left, source: h.source ?? 'team' });
// the same sentences as HINT.warning in the game's own page
const warning = (w: any): [string, string] => {
  const W = C.hints.warn;
  switch (w.w) {
    case 'sizes': return W.sizes(w.n, w.given);
    case 'recipe': return W.recipe[w.k];
    case 'link': return W.link(E.BRIDGE.links[w.i], w.n);
    case 'case': return W.case[w.v];
    case 'row': return W.row(E.PAIRS[w.i], w.way);
    default: return W[w.w]();
  }
};

function ladder(s: S): Ladder | null {
  const step = E.hintStep(s), def = C.hints.steps[step];
  return def ? { stage: STAGES[E.STAGE[s.step]], step, scope: step, name: def.name, read: s.hints[step] || 0, size: def.tiers.length, never: false } : null;
}
function giveRung(s: S, source: Source, leftMs: number): HintEntry | null {
  const l = ladder(s);
  if (!l || l.read >= l.size) return null;
  const h = { type: l.step, left: Math.round(leftMs / 1000), kind: 'tier', tier: l.read, source };
  s.hints[l.step] = l.read + 1;
  s.hintLog.push(h);
  return said(s, h);
}

export const decoherence: Adapter<S> = {
  id: 'decoherence', limitMs: E.LIMIT * 1000, hintCostMs: 0, atZero: 'stop',
  stages: [
    { id: 'storage', title: C.rooms[0], steps: ['store', 'recipe'] }, { id: 'phase-bridge', title: C.rooms[1], steps: ['predict', 'bridge'] },
    { id: 'contrast', title: C.rooms[2], steps: ['measure', 'explain', 'fresh'] }, { id: 'last-run', title: C.rooms[3], steps: ['run', 'count'] }
  ],
  fresh: () => E.fresh(),

  commands: {
    begin: { input: nothing, run(s) { if (s.phase !== 'ready') return blocked; s.phase = 'play'; return { outcome: 'done', begins: true, progress: true }; } },
    go: { input: z.object({ step: z.enum(E.STEPS) }).strict(), run(s, { step }) { if (!playing(s) || s.step === step || !E.reach(s, step)) return blocked; s.step = step; return { outcome: 'done', progress: true }; } },

    testStore: {
      input: z.object({ place, limit: z.number().nullable(), request: z.number().nullable() }).strict(),
      run(s, i) {
        const c = s.store;
        if (!at(s, 'store') || c.passed) return blocked;
        Object.assign(c, { place: { ...i.place }, limit: i.limit, request: i.request });
        const why = E.storeProblem(c);
        if (why === 'open') return { outcome: 'open', text: C.store.open };
        c.tests.push({ place: { ...c.place }, limit: c.limit, request: c.request, why });
        c.passed = !why;
        return why ? { outcome: 'wrong', text: C.store.wrong[why] } : { outcome: 'right', progress: true };
      }
    },
    small: { input: nothing, run(s) { if (!s.store.passed) return blocked; s.store.small = true; return { outcome: 'done', text: C.store.smallSaid, experiment: true }; } },
    prepare: {
      input: z.object({ k: z.enum(E.STORE.recipes) }).strict(),
      run(s, { k }) {
        const c = s.store;
        if (!at(s, 'recipe') || c.prepared) return blocked;
        c.recipe = k; c.tries.push(k); c.prepared = k === E.STORE.recipe;
        return c.prepared ? { outcome: 'right', progress: true } : { outcome: 'wrong', text: C.recipe.wrong[k] };
      }
    },

    show: {
      input: z.object({ guess: z.object({ AB: z.boolean().nullable(), EA: z.boolean().nullable() }).strict() }).strict(),
      run(s, { guess }) {
        const b = s.bridge;
        if (!at(s, 'predict') || b.shown) return blocked;
        b.guess = guess;
        if (E.BRIDGE.ask.some((k: number) => guess[E.BRIDGE.links[k]] == null)) return { outcome: 'open', text: C.predict.open };
        b.shown = true;
        return { outcome: 'done', experiment: true, progress: true };
      }
    },
    replay: { input: nothing, run(s) { if (!s.bridge.shown || s.bridge.replayed) return blocked; s.bridge.replayed = true; return { outcome: 'done' }; } },
    testBridge: {
      input: z.object({ flips: z.array(z.union([z.literal(0), z.literal(1), z.null()])).length(5) }).strict(),
      run(s, { flips }) {
        const b = s.bridge;
        if (!at(s, 'bridge') || b.passed) return blocked;
        b.flips = [...flips];
        const why = E.bridgeProblem(b.flips);
        if (why === 'open') return { outcome: 'open', text: C.bridge.open };
        const r = E.bridge(b.flips);
        b.tests.push({ flips: [...b.flips], bright: r.bright, house: r.house, agree: r.agree });
        b.stale = false; b.passed = !why;
        return why ? { outcome: 'wrong', text: C.bridge.wrong[why] } : { outcome: 'right', progress: true };
      }
    },

    measure: { input: z.object({ k: z.enum(['y', 'p']) }).strict(), run(s, { k }) { if (!at(s, 'measure') || s.contrast.seen.includes(k)) return blocked; s.contrast.seen.push(k); return { outcome: 'done', experiment: true, progress: true }; } },
    commit: {
      input: z.object({ fault: z.enum(['', ...E.CASE.fault]), evidence: z.enum(['', ...E.CASE.evidence]), action: z.enum(['', ...E.CASE.action]) }).strict(),
      run(s, now) {
        const c = s.contrast, T = C.explain;
        if (!at(s, 'explain') || c.isolated) return blocked;
        Object.assign(c, now);
        const why = E.caseProblem(c);
        if (why === 'open') return { outcome: 'open', text: T.open };
        const tried = { fault: c.fault, evidence: c.evidence, action: c.action };
        if (c.tries.length && same(last(c.tries), tried)) return { outcome: 'open', text: T.same };
        c.tries.push(tried);
        c.isolated = !why;
        if (!why) { s.step = 'fresh'; return { outcome: 'right', progress: true }; }
        const did = c.action === 'retune' ? T.retune : c.action === 'cool' ? T.cool : '';
        return { outcome: 'wrong', text: `${did} ${T.wrong}`.trim() };
      }
    },
    again: { input: nothing, run(s) { const c = s.contrast; if (!at(s, 'fresh') || c.prepared) return blocked; c.prepared = true; return { outcome: 'done', progress: true }; } },
    freshTest: {
      input: nothing,
      run(s) {
        const c = s.contrast;
        if (!at(s, 'fresh') || c.passed) return blocked;
        if (!c.prepared) return { outcome: 'open', text: C.fresh.open };
        if (!E.freshOK(c)) return blocked;
        c.passed = true;
        return { outcome: 'right', experiment: true, progress: true };
      }
    },

    run: { input: nothing, run(s) { if (!at(s, 'run') || s.report.run || !E.reach(s, 'run')) return blocked; s.report.run = true; s.step = 'count'; return { outcome: 'done', experiment: true, progress: true }; } },
    sign: {
      input: z.object({ counts: z.array(z.number().int().min(0).max(E.GAPS).nullable()).length(5), booking: z.enum(['', ...E.BOOKINGS]) }).strict(),
      run(s, i, ctx) {
        const r = s.report;
        if (!at(s, 'count') || r.signed) return blocked;
        Object.assign(r, { counts: [...i.counts], booking: i.booking });
        const why = E.reportProblem(r);
        if (why === 'open') return { outcome: 'open', text: C.count.open };
        r.tries.push({ counts: [...r.counts], booking: r.booking });
        if (why) return { outcome: 'wrong', text: C.count.wrong[why] };
        r.signed = true; s.phase = 'success'; s.usedAtSign = ctx.usedMs / 1000;
        return { outcome: 'right', progress: true };
      }
    },
    // after the ferry has docked, a crew that will not go on may read the debrief
    close: { input: nothing, run(s) { if (s.phase !== 'timeout') return blocked; s.closed = true; return { outcome: 'done' }; } }
  },

  draft(s, raw) {
    if (!playing(s) || !raw || typeof raw !== 'object') return;
    const d = raw as any, st = s.store, b = s.bridge, c = s.contrast, r = s.report, size = oneOf(E.STORE.sizes);
    if (at(s, 'store') && !st.passed && d.store) {
      st.place = Object.fromEntries(E.STORE.jobs.filter((n: number) => size(d.store.place?.[n]) != null).map((n: number) => [n, d.store.place[n]]));
      st.limit = oneOf(E.STORE.jobs)(d.store.limit); st.request = oneOf(E.STORE.requests)(d.store.request);
    }
    if (at(s, 'recipe') && !st.prepared && d.store) st.recipe = oneOf(E.STORE.recipes)(d.store.recipe) ?? '';
    if (at(s, 'predict') && !b.shown && d.bridge) for (const k of ['AB', 'EA']) b.guess[k] = oneOf([true, false])(d.bridge.guess?.[k]);
    if (at(s, 'bridge') && !b.passed && Array.isArray(d.bridge?.flips)) { b.flips = b.flips.map((_: unknown, i: number) => oneOf([0, 1])(d.bridge.flips[i])); b.stale = b.tests.length > 0 && !same(last<any>(b.tests)!.flips, b.flips); }
    if (at(s, 'measure') && d.contrast) c.overlay = !!d.contrast.overlay;
    if (at(s, 'explain') && d.contrast) for (const k of ['fault', 'evidence', 'action']) c[k] = oneOf(E.CASE[k])(d.contrast[k]) ?? '';
    if (at(s, 'count') && d.report) { r.counts = r.counts.map((_: unknown, i: number) => { const v = d.report.counts?.[i]; return Number.isInteger(v) && v >= 0 && v <= E.GAPS ? v : null; }); r.booking = oneOf(E.BOOKINGS)(d.report.booking) ?? ''; }
    if (Array.isArray(d.beats)) s.beats = Object.keys(C.beats).filter(k => d.beats.includes(k) && E.reach(s, k));
  },

  place(s) {
    const l = ladder(s), stage = s.phase === 'success' ? 'complete' : STAGES[E.STAGE[s.step]];
    return { stage, step: s.step, scope: l?.scope ?? s.step, label: C.hints.steps[s.step].name };
  },
  stagesDone: s => STAGES.filter((_, i) => E.STEPS.filter((k: string) => E.STAGE[k] === i).every((k: string) => E.done(s, k))),

  view(s) {
    const st = s.store, b = s.bridge, c = s.contrast, r = s.report, T = E.TRACE, has = (k: string) => c.seen.includes(k), q = E.bridge([0, 0, 0, 0, 0]).bright;
    const { log, hintLog, hints, ...rest } = s, over = r.signed || !!s.closed;
    return {
      S: { ...rest, hintLog: hintLog.map(() => 0) },
      K: {
        gib: st.passed || over ? Object.fromEntries(E.STORE.jobs.map((n: number) => [n, E.gib(n)])) : {},
        first: b.shown ? q.map((v: boolean, i: number) => (E.BRIDGE.ask.includes(i) ? v : null)) : null,
        live: { x: T.live.x, ...(has('y') ? { y: T.live.y } : {}), ...(has('p') ? { p: T.live.p } : {}) },
        fresh: c.passed || over ? T.fresh : {},
        shots: r.run || over ? E.SHOTS : [],
        changes: over ? E.SHOTS.map(E.changes) : [],
        total: over ? E.TOTAL : null
      },
      packs: packs.names.filter((n: string) => EARNED[n](s))
    };
  },
  pack: name => packs.of(C, name),

  tasks: s => { const l = ladder(s); return l ? [l] : []; },
  ladder,
  rung(s) { const l = ladder(s); return l && l.read < l.size ? { tier: l.read, text: C.hints.steps[l.step].tiers[l.read] } : null; },
  giveRung,
  ask(s, leftMs) {
    const l = ladder(s);
    if (!l) return null;
    const w = E.firstWrong(s), [text, clue] = w ? warning(w) : [], before = s.hintLog.filter((x: any) => x.kind === 'warn').pop();
    const h: any = { type: l.step, left: Math.round(leftMs / 1000), source: 'team' };
    if (w && !(before && before.type === l.step && before.text === text)) Object.assign(h, { kind: 'warn', text, clue });
    else if (l.read < l.size) return giveRung(s, 'team', leftMs);
    else Object.assign(h, { kind: 'progress', text: this.standing(s).join(' ') });
    s.hintLog.push(h);
    return said(s, h);
  },
  panel(s) { const l = ladder(s); return { ladder: l, log: l ? s.hintLog.filter((h: any) => h.type === l.step).map((h: any) => said(s, h)) : [], over: s.phase !== 'play' }; },
  standing: s => (s.phase === 'play' ? (E.done(s, s.step) ? [C.hints.ui.next] : C.hints.progress[s.step](E.progress(s)).filter(Boolean)) : []),
  done: s => s.report.signed,
  expire(s) { if (s.phase === 'play') { s.phase = 'timeout'; s.left = 0; } },
  practise(s) { s.phase = 'play'; s.mode = 'practice'; s.closed = false; },
  facts: s => ({ tests: s.store.tests.length + s.store.tries.length + s.bridge.tests.length + s.contrast.tries.length + (s.contrast.passed ? 1 : 0) + s.report.tries.length, readings: s.contrast.seen.length })
};

// When each pack of words may leave the server. The packs themselves are listed in games/decoherence/gates.mjs.
const reached = (step: string) => (s: S) => s.phase !== 'ready' && E.reach(s, step);
const EARNED: Record<string, (s: S) => boolean> = {
  store: s => s.phase !== 'ready', stored: s => s.store.passed, recipe: s => s.store.passed, recipeDone: s => s.store.prepared,
  predict: reached('predict'), bridge: reached('bridge'), bridgeDone: s => s.bridge.passed,
  measure: reached('measure'), measured: s => E.done(s, 'measure'), explain: reached('explain'), repaired: s => s.contrast.isolated, freshDone: s => s.contrast.passed,
  run: reached('run'), ran: s => s.report.run, signed: s => s.report.signed, late: s => s.phase === 'timeout' || s.mode === 'practice', debrief: s => s.report.signed || !!s.closed
};
