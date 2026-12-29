// The Lost City on the server. engine.js decides and content.js speaks, both unchanged.
//
// Everything that costs time is drawn, kept and paid for in one move, and what it showed goes out with the answer. A run on the
// bench stays there until the crew files it or puts it away, so a page that closes in the middle finds the same run again.
import { z } from 'zod';
import { ENGINE as E, CONTENT as C, DATA } from './generated/lost-city.source.js';
import packs from './generated/lost-city.packs.js';
import type { Adapter, HintEntry, Ladder, Outcome, Source } from './types';
import { again } from './again';

type S = any;
type Step = { type: string; key: string; i?: number };
const M = DATA.molecules as any[], P = DATA.price as Record<string, number>, ARC = E.ARC, CREW = E.SURVEY.crew as string[], WHAT = C.time.what, STEPS = C.hints.steps;
const PIECES = ['wallA', 'wallB', 'copyC', 'copyD', 'notebook', 'terminal', 'door'], IDS = ['laboratory', 'marble-doorway', 'hall-of-signs', 'keepers-lock', 'last-shift', 'inner-door'], CELLS = E.SEAL.board.length ** 2;

const nothing = z.object({}).strict(), tray = z.number().int().min(0).max(3), id = z.number().int().min(1), word = z.string().max(60), bit = z.union([z.literal(0), z.literal(1)]);
const whole = (v: unknown, lo: number, hi: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi;
const isTurns = (k: unknown) => whole(k, ARC.turns.min, ARC.turns.max) && k % ARC.turns.step === 0, isRegister = (r: unknown) => whole(r, ARC.register.min, ARC.register.max), isSamples = (n: unknown) => E.SAMPLES.includes(n);
const register = z.number().refine(isRegister), turns = z.number().refine(isTurns), many = z.number().refine(isSamples);

const blocked: Outcome = { outcome: 'blocked' }, open = (text: string): Outcome => ({ outcome: 'open', text });
const playing = (s: S): boolean => s.started && !s.done, found = (s: S): boolean => !!s.slip?.ok, inBox = (s: S): boolean => playing(s) && s.seal.box && !s.seal.broken;
const atMachine = (s: S): boolean => playing(s) && s.shift.restored && s.arch.sized && !found(s);
const nextId = (s: S): number => s.shift.trials.reduce((n: number, t: any) => Math.max(n, t.id), 0) + 1;
/** Takes seconds off the clock. A run or a hint that carries it past zero goes into the final report, and a plain fine has no name there. */
function pay(s: S, sec: number, leftMs: number, name?: string) {
  const left = leftMs / 1000;
  if (name && sec >= 1 && left - sec < 0) s.overruns.push({ what: name, cost: Math.round(sec), left: Math.round(left) });
  s.penalty += sec;
  return sec * 1000;
}
const win = (s: S, via: string, more = {}) => { s.slip = { ok: true, kind: 'found', via, address: E.ADDRESS, words: E.trueWords(), ...more }; };
// A lucky record-by-record pass can find the record before the seal is broken, so the story is read from its end
const stageOf = (s: S): string => (s.done ? 'complete' : s.gate && found(s) ? 'inner-door' : s.seal.broken ? 'last-shift' : s.arch.woke ? 'keepers-lock' : s.gate ? 'hall-of-signs' : s.qpe ? 'marble-doorway' : 'laboratory');

// ---------- what a run on the bench shows ----------
// Where a run lands goes round every twelve runs, so after two rounds the same curves may come again and the memory stays small.
const curve = (i: number, mask: number[], run: number) => E.optimise(i, mask, run % 24);
const readings = (i: number, mask: number[], t: number): [number, number, number][] => E.readings(i, mask, 'warm', t).map((r: any) => [r.bin, Math.round(1000 * r.p), +r.p.toFixed(5)]).filter((r: number[]) => r[1] > 0);
/** The evidence of the run that is open, the same for as long as it is open. The density of each step travels as one letter for each site. */
function shown(s: S) {
  const o = s.open;
  if (o.svc === 'quantum') return { fw: o.fw, prep: s.prep[o.i], readings: readings(o.i, o.mask, o.t) };
  const c = curve(o.i, o.mask, o.run), past = s.optLog[o.i].filter((r: any) => r.run < o.run).slice(-4), height = (f: any) => +f.E.toFixed(3);
  return {
    fw: o.fw, run: o.run, steps: c.steps, report: E.runValue(o.i, o.run), before: past.map((r: any) => r.report), ghosts: past.map((r: any) => curve(o.i, r.mask, r.run).frames.map(height)),
    frames: c.frames.map((f: any) => { const top = Math.max(...f.rho); return [height(f), f.rho.map((x: number) => String.fromCharCode(48 + Math.round(63 * x / top))).join('')]; })
  };
}

// ---------- hints ----------
const nameOf = (st: { i?: number }): string => (st.i != null ? M[st.i].id : ''), said = (t: any, id: string) => (typeof t === 'function' ? t(id) : t);
/** For everywhere but the hint window of the game itself, where a line of Greek may have a dress of its own. */
const plain = (t: string) => t.replace(/<[^>]*>/g, '');
/** In the laboratory every tray is a task of its own, and the one in view comes first. After that the story has one task at a time. */
function openSteps(s: S): Step[] {
  if (!playing(s)) return [];
  if (s.gate) return [E.hintStep(s)];
  const all: Step[] = [s.tray, 0, 1, 2, 3].map(i => E.hintStep({ ...s, tray: i }));
  return all.filter((x, n) => all.findIndex(y => y.key === x.key) === n);
}
const stepAt = (s: S, scope?: string): Step | undefined => { const all = openSteps(s); return scope ? all.find(x => x.key === scope) : all[0]; };
const title = (st: Step): string => said(STEPS[st.type].name, nameOf(st));
const rungs = (s: S, st: Step): Ladder => ({ stage: stageOf(s), step: st.type, scope: st.key, name: title(st), read: s.hints[st.type] || 0, size: STEPS[st.type].tiers.length, never: false });
const tier = (type: string, n: number, id: string): string[] => { const t = STEPS[type].tiers[n]; return Array.isArray(t) ? t : [said(t, id)]; };
// the same sentences as HINT.warning in the game's own page
function warning(w: any): [string, string] {
  const W = C.hints.warn, id = nameOf(w), K = String(w.k ?? '').toUpperCase();
  switch (w.w) {
    case 'fw': return [W.fw(id), W.fwClue(id)];
    case 'cpl': return [W.cpl(id), W.cplClue];
    case 'lamps': return [W.lamps, W.lampsClue[w.why]];
    case 'trial': return [W.trial(id), W.trialClue(w.runs)];
    case 'cert': return [W.cert(id), said(W.certClue[w.why], id)];
    case 'dial': return [W.dial(id), W.dialClue[w.why]];
    case 'length': return [W.wallLength(K, w.n, w.m), W.wallLengthClue];
    case 'latin': return [W.wallLatin(K), W.wallLatinClue];
    case 'word': return [W.wallWord(K), W.wallWordClue[w.k]];
    case 'stray': return [W.stray(w.r, w.c), W.strayClue];
    case 'few': case 'many': return [W[w.w](w.k), W[`${w.w}Clue`]];
    case 'sign': { const n = E.glyphName(w.s).toLowerCase(), rows: string[] = E.signRows(w.s); return [W.sign(n), W.signClue(n, `${rows.length > 1 ? 'rubbings' : 'rubbing'} ${rows.join(' and ')}`, rows.includes(ARC.conditions.mirror))]; }
    default: return [W[w.w], W[`${w.w}Clue`]];   // pair, ending, sweep, scanner and seal
  }
}
const whereNow = (s: S, st: Step): string => STEPS[st.type].progress(E.progress(s, st.type, st.i), nameOf(st), C.shift.crew);
const entry = (h: any, id: string): HintEntry => (h.kind === 'tier' ? { kind: 'tier', tier: h.tier, text: tier(h.type, h.tier, id), left: h.left, source: h.source } : { kind: h.kind, text: [h.text], ...(h.clue ? { clue: h.clue } : {}), left: h.left, source: h.source });
const bare = (h: HintEntry): HintEntry => ({ ...h, text: h.text.map(plain), ...(h.clue ? { clue: plain(h.clue) } : {}) });
function giveRung(s: S, source: Source, leftMs: number, scope?: string): HintEntry | null {
  const st = stepAt(s, scope), n = st ? s.hints[st.type] || 0 : 0;
  if (!st || n >= STEPS[st.type].tiers.length) return null;
  const h = { key: st.key, type: st.type, left: Math.round(leftMs / 1000), kind: 'tier', tier: n, source };
  s.hints[st.type] = n + 1; s.hintLog.push(h);
  return bare(entry(h, nameOf(st)));
}

export const city: Adapter<S> = {
  id: 'lost-city', limitMs: P.SHIFT * 1000, hintCostMs: P.HINT_COST * 1000, atZero: 'overtime',
  stages: [
    { id: 'laboratory', title: C.lab.title, steps: ['scan', 'gate'] }, { id: 'marble-doorway', title: C.lab.lock.title, steps: ['scan', 'prep', 'cert', 'dials'] }, { id: 'hall-of-signs', title: C.chamber.title, steps: ['walls'] },
    { id: 'keepers-lock', title: C.chamber.archive.seal.title, steps: ['lock', 'tiles', 'roll'] }, { id: 'last-shift', title: C.shift.title, steps: ['compare', 'restore', 'fault', 'pass', 'register', 'turns', 'samples', 'bars'] }, { id: 'inner-door', title: C.door.title, steps: ['alphabet', 'keypad'] }
  ],
  // the same shape as fresh() in the game's own page, without what only a page can know
  fresh: () => ({
    scene: 'dispatch', started: false, done: false, penalty: 0, hints: {}, hintCount: 0, hintLog: [], overruns: [], tray: 0, fw: ['', '', '', ''], cpl: M.map(() => Array(6).fill(null)), svc: ['', '', '', ''], qubits: [8, 8, 8, 8],
    runs: [0, 0, 0, 0], optLog: [[], [], [], []], certs: {}, open: null, dials: ['', '', '', ''], pulls: 0, gate: false, qpe: false, lamps: [0, 0, 0, 0, 0, 0], gateTries: 0, prep: [null, null, null, null], trial: ['', '', '', ''], prepTries: 0,
    arch: { in: { a: '', b: '', c: ['', '', ''], d: ['', '', '', ''] }, woke: false, sized: false, reg: ARC.register.min, turns: ARC.turns.min, samples: ARC.samples.min }, searches: 0, slip: null,
    shift: { seen: false, view: '', pick: [], flip: { c: false, d: false }, fault: '', refused: [], restored: false, trials: [], run: null, farewell: false },
    notebook: {}, lit: false, finished: null, hall: { seen: false, focus: null, survey: false }, seal: { looks: [], tried: '', broken: false, strike: [], box: false }
  }),

  commands: {
    // the clock starts when the lander has touched down
    begin: { input: nothing, run(s) { if (s.started) return blocked; s.started = true; s.scene = 'lab'; return { outcome: 'done', begins: true, progress: true }; } },
    // the crew opens the hint window, and the draft that comes along says which tray or step it stands at
    here: { input: nothing, run: s => (playing(s) ? { outcome: 'done' } : blocked) },

    // ---- the laboratory
    run: {
      input: z.object({ i: tray, svc: z.enum(['classical', 'quantum']), t: z.number().int().min(E.QMIN).max(E.QMAX).optional() }).strict(),
      run(s, { i, svc, t }, ctx) {
        if (!playing(s)) return blocked;
        const L = C.lab.errors, f = M[i], g = M.find(x => x.id === s.fw[i]);
        if (!g) return open(L.framework);
        if (g.n !== f.n) return open(L.mismatch(g.name, f.n));
        if (s.cpl[i].some((v: unknown) => v === null)) return open(L.couplings);
        const mask = [...s.cpl[i]], fw = s.fw[i];
        s.tray = i; s.svc[i] = svc;
        if (svc === 'classical') {
          const run = s.runs[i]++;
          s.optLog[i].push({ run, fw, mask, report: E.runValue(i, run) }); s.open = { i, svc, fw, mask, run };
          return { outcome: 'done', experiment: true, progress: run < 6, costMs: pay(s, P.OPT_COST, ctx.leftMs, WHAT.optimiser(f.id)), out: shown(s) };
        }
        if (!s.qpe) return open(L.gate);
        if (s.prep[i] == null) return open(L.prep);
        if (t == null) return blocked;
        s.qubits[i] = t; s.open = { i, svc, fw, mask, t };
        return { outcome: 'done', experiment: true, costMs: pay(s, E.qpeCost(t), ctx.leftMs, WHAT.estimator(f.id, t)), out: shown(s) };
      }
    },
    show: { input: nothing, run: s => (playing(s) && s.open ? { outcome: 'done', out: shown(s) } : blocked) },
    drop: { input: nothing, run(s) { if (!playing(s) || !s.open) return blocked; s.open = null; return { outcome: 'done' }; } },
    file: {
      input: z.object({ bin: z.number().int().min(0).optional() }).strict(),
      run(s, { bin }) {
        const o = s.open;
        if (!playing(s) || !o) return blocked;
        if (o.svc === 'classical') s.certs[o.i] = { E: E.runValue(o.i, o.run), dp: 1, svc: o.svc, fw: o.fw, mask: o.mask, run: o.run + 1 };
        else {
          const r = readings(o.i, o.mask, o.t).find(x => x[0] === bin), width = 1024 / 2 ** o.t;
          if (!r) return blocked;
          s.certs[o.i] = { E: -512 + r[0] * width, dp: E.dpFor(width), svc: o.svc, qubits: o.t, fw: o.fw, mask: o.mask, share: r[1] };
        }
        s.open = null;
        return { outcome: 'done', progress: true };
      }
    },
    gate: {
      input: z.object({ lamps: z.array(bit).length(6) }).strict(),
      run(s, { lamps }, ctx) {
        if (!playing(s) || s.qpe) return blocked;
        s.lamps = [...lamps];
        if (lamps.join('') === E.gateCode()) { s.qpe = true; return { outcome: 'right', text: C.lab.gate.opened, progress: true }; }
        if (again(s, `lamps ${lamps}`, ctx.runMs)) return open(C.lab.gate.wrong);
        s.gateTries++;
        return { outcome: 'wrong', text: C.lab.gate.wrong, costMs: pay(s, P.GATE_COST, ctx.leftMs) };
      }
    },
    prep: {
      input: z.object({ i: tray, value: word }).strict(),
      run(s, { i, value }, ctx) {
        const T = C.lab.prep, x = E.parseEnergy(value);
        if (!playing(s) || !s.qpe || s.prep[i] != null) return blocked;
        s.tray = i; s.trial[i] = value;
        if (!Number.isFinite(x)) return open(T.bad);
        if (E.prepOK(i, x)) { s.prep[i] = Math.round(x * 10) / 10; return { outcome: 'right', text: T.done(E.fix(s.prep[i], 1)), progress: true }; }
        if (again(s, `angle ${i} ${value}`, ctx.runMs)) return open(T.wrong);
        s.prepTries++;
        return { outcome: 'wrong', text: T.wrong, costMs: pay(s, P.PREP_COST, ctx.leftMs) };
      }
    },
    pull: {
      input: z.object({ dials: z.array(z.string().regex(/^\d?$/)).length(4) }).strict(),
      run(s, { dials }, ctx) {
        const L = C.lab.lock;
        if (!playing(s) || s.gate) return blocked;
        s.dials = [...dials];
        if (Object.keys(s.certs).length < 4) return open(L.needCerts);
        // A dial catches only when its digit is right and the certificate on the shelf can show it
        const right = M.filter((g, j) => dials[j] === String(g.digit) && E.certSound(j, s.certs[j])).length, no = right ? L.some(right) : L.none;
        if (right < 4 && again(s, `lever ${dials}`, ctx.runMs)) return open(no);
        s.pulls++;
        if (right === 4) { s.gate = true; s.open = null; return { outcome: 'right', text: L.open, progress: true }; }
        return { outcome: 'wrong', text: no, costMs: pay(s, P.PULL_COST, ctx.leftMs) };
      }
    },

    // ---- the hall and the archive's terminal
    wake: {
      input: z.object({ a: word, b: word }).strict(),
      run(s, { a, b }) {
        const T = C.chamber.archive, IN = s.arch.in;
        if (!playing(s) || !s.gate || s.arch.woke) return blocked;
        IN.a = a; IN.b = b;
        if (!E.greekWord(a) || !E.greekWord(b)) return open(T.wakeNo.empty);
        const p = E.archiveProblem(IN);
        if (p) return open(T.problem.length(p.line, p.n));
        const r = E.wallsRight(IN);
        if (!r.a || !r.b) return { outcome: 'wrong', text: !r.a && !r.b ? T.wakeNo.both : !r.a ? T.wakeNo.a : T.wakeNo.b };
        s.arch.woke = true; Object.assign(s.hall, { survey: true, seen: true, focus: 'door' });
        return { outcome: 'right', text: T.woke, progress: true };
      }
    },
    pass: {
      input: nothing,
      run(s, _, ctx) {
        if (!playing(s) || !s.arch.woke || found(s)) return blocked;
        const lucky = ctx.random() < E.passChance(), first = !s.arch.sized;
        s.arch.sized = true; if (lucky) win(s, 'pass');
        return { outcome: 'done', experiment: true, progress: first || lucky, costMs: pay(s, ARC.pass, ctx.leftMs, WHAT.pass), out: { found: lucky } };
      }
    },
    box: { input: nothing, run(s) { if (!playing(s) || !s.arch.woke || s.seal.box || s.seal.broken) return blocked; s.seal.box = true; return { outcome: 'done', progress: true }; } },
    look: {
      input: z.object({ n: z.number().int().min(1).max(E.SEAL.roll.length) }).strict(),
      run(s, { n }, ctx) {
        if (!inBox(s)) return blocked;
        if (!s.seal.looks.includes(n)) s.seal.looks.push(n);
        return { outcome: 'done', experiment: true, progress: true, costMs: pay(s, P.LOOK_COST, ctx.leftMs, WHAT.look(n.toLocaleString('en-GB'))) };
      }
    },
    seal: {
      input: z.object({ v: z.string().min(1).max(12) }).strict(),
      run(s, { v }, ctx) {
        const L = C.chamber.archive.seal;
        if (!inBox(s)) return blocked;
        if (E.sealOk(v)) { s.seal.broken = true; s.seal.tried = ''; return { outcome: 'right', text: L.unlocking, progress: true }; }
        if (again(s, `seal ${v}`, ctx.runMs)) return open(L.wrong);
        s.seal.tried = v;
        return { outcome: 'wrong', text: L.wrong, costMs: pay(s, P.SEAL_COST, ctx.leftMs, WHAT.seal) };
      }
    },

    // ---- the last shift
    submit: {
      input: z.object({ pick: z.array(z.enum(CREW as [string, ...string[]])).length(2).refine(p => p[0] !== p[1]), flip: z.object({ c: z.boolean(), d: z.boolean() }).strict(), fault: z.enum(CREW as [string, ...string[]]) }).strict(),
      run(s, { pick, flip, fault }, ctx) {
        const h = s.shift, R = C.shift.restore;
        if (!playing(s) || !s.seal.broken || h.restored) return blocked;
        Object.assign(h, { pick: [...pick], flip: { ...flip }, fault });
        const key = E.accountKey(h);
        if (h.refused.includes(key)) return open(R.same);
        if (!E.surveyProblem(h)) { const t = E.archiveTruth(); h.restored = true; Object.assign(s.arch.in, { c: [...t.c], d: [...t.d] }); return { outcome: 'right', progress: true }; }
        const fee = E.refusalCost(h.refused.length); h.refused.push(key);
        return { outcome: 'wrong', text: R.no, costMs: pay(s, fee, ctx.leftMs, WHAT.refused) };
      }
    },
    // The same register and turns are never charged for twice
    test: {
      input: z.object({ reg: register, turns }).strict(),
      run(s, q, ctx) {
        if (!atMachine(s) || q.reg < ARC.bits) return blocked;
        s.arch.reg = q.reg; s.arch.turns = q.turns;
        if (E.testAt(s, q.reg, q.turns)) return { outcome: 'done' };
        const fee = E.estimateCost(), IN = s.arch.in;
        s.shift.trials.push({ id: nextId(s), kind: 'test', q: E.queryKey(IN), reg: q.reg, turns: q.turns, angle: E.lean(E.groverModel(E.archiveQuery(IN), q.reg), q.turns) * 180 / Math.PI, fee });
        return { outcome: 'done', experiment: true, progress: true, costMs: pay(s, fee, ctx.leftMs, WHAT.estimate) };
      }
    },
    grover: {
      input: z.object({ reg: register, turns, n: many }).strict(),
      run(s, q, ctx) {
        const cost = E.runCost(q.reg, q.turns, q.n), IN = s.arch.in;
        if (!atMachine(s) || !cost) return blocked;
        Object.assign(s.arch, { reg: q.reg, turns: q.turns, samples: q.n });
        const out = E.sampleRun(E.archiveQuery(IN), q.reg, q.turns, q.n, ctx.random), id = nextId(s), fee = cost.total;
        s.searches++; s.shift.trials.push({ id, kind: 'run', q: E.queryKey(IN), ...q, fee, none: out.none, miss: [] }); s.shift.run = { id, ...q, fee, wrong: [], ...out };
        return { outcome: 'done', experiment: true, progress: true, costMs: pay(s, fee, ctx.leftMs, WHAT.machine(q.n)) };
      }
    },
    more: {
      input: z.object({ run: id }).strict(),
      run(s, { run }, ctx) {
        const r = s.shift.run, row = r && s.shift.trials.find((t: any) => t.id === r.id);
        if (!atMachine(s) || r?.id !== run || !E.canAdd(r)) return blocked;
        const fee = E.moreCost(r.turns), before = r.counts;
        Object.assign(r, E.sampleRun(E.archiveQuery(s.arch.in), r.reg, r.turns, E.MORE, ctx.random, r), { before, n: r.n + E.MORE, fee: r.fee + fee });
        Object.assign(row, { n: r.n, fee: r.fee, none: r.none });
        return { outcome: 'done', experiment: true, costMs: pay(s, fee, ctx.leftMs, WHAT.more) };
      }
    },
    check: {
      input: z.object({ run: id, aisle: z.number().int().min(1).max(ARC.aisles) }).strict(),
      run(s, { run, aisle }) {
        const h = s.shift, r = h.run, row = r && h.trials.find((t: any) => t.id === r.id);
        if (!atMachine(s) || r?.id !== run || !E.runOpen(r) || !r.counts[aisle - 1] || r.wrong.includes(aisle)) return blocked;
        if (E.aisleHolds(r, aisle)) { win(s, 'grover', { reg: r.reg, turns: r.turns, samples: r.n }); h.run = null; h.view = 'record'; row.found = aisle; return { outcome: 'right', progress: true }; }
        r.wrong.push(aisle); row.miss = [...r.wrong]; if (!E.runOpen(r)) h.run = null;
        return { outcome: 'wrong' };
      }
    },

    // ---- the inner door
    letter: {
      input: z.object({ s: z.string().regex(/^[a-l]$/), l: z.string().refine(l => l === '' || (l.length === 1 && E.GREEK.includes(l))) }).strict(),
      run(s, q) {
        if (!playing(s) || !s.gate || !found(s)) return blocked;
        if (q.l) s.notebook[q.s] = q.l; else delete s.notebook[q.s];
        const was = s.lit; s.lit = E.lintelLit(s.notebook);
        return { outcome: 'done', progress: s.lit && !was };
      }
    },
    open: {
      input: z.object({ pin: z.string().regex(/^\d{0,12}$/) }).strict(),
      run(s, { pin }, ctx) {
        if (!playing(s) || !s.gate || !found(s) || !s.lit) return blocked;
        if (pin !== DATA.codes[1]) {
          // the page empties the keypad after a wrong word, so the second half of a double click comes with nothing in it
          const last = s.lately?.what ?? '', what = !pin && last.startsWith('keypad ') ? last : `keypad ${pin}`;
          if (again(s, what, ctx.runMs)) return open(C.door.wrong);
          return { outcome: 'wrong', text: C.door.wrong, costMs: pay(s, P.PIN_COST, ctx.leftMs) };
        }
        s.done = true; s.scene = 'dawn'; s.finished = { used: P.SHIFT - ctx.leftMs / 1000 };
        return { outcome: 'right', progress: true };
      }
    }
  },

  draft(s, raw) {
    if (!playing(s) || !raw || typeof raw !== 'object') return;
    const d = raw as any, h = s.shift, each = (list: unknown, n: number, fits: (x: any, i: number) => boolean, put: (x: any, i: number) => void) => { if (Array.isArray(list) && list.length === n) list.forEach((x, i) => { if (fits(x, i)) put(x, i); }); };
    const rooms: Record<string, boolean> = { lab: true, chamber: s.gate, shift: s.gate && s.seal.broken, door: s.gate && found(s) }, text = (x: unknown): x is string => typeof x === 'string' && x.length <= 60;
    if (typeof d.scene === 'string' && Object.hasOwn(rooms, d.scene) && rooms[d.scene]) s.scene = d.scene;
    if (whole(d.tray, 0, 3)) s.tray = d.tray;
    each(d.fw, 4, x => x === '' || M.some(g => g.id === x), (x, i) => { s.fw[i] = x; });
    each(d.cpl, 4, x => Array.isArray(x) && x.length === 6 && x.every((v: unknown) => v === null || v === 0 || v === 1), (x, i) => { s.cpl[i] = [...x]; });
    each(d.svc, 4, x => ['', 'classical', 'quantum'].includes(x), (x, i) => { s.svc[i] = x; });
    each(d.qubits, 4, x => whole(x, E.QMIN, E.QMAX), (x, i) => { s.qubits[i] = x; });
    if (!s.qpe) each(d.lamps, 6, x => x === 0 || x === 1, (x, i) => { s.lamps[i] = x; });
    each(d.trial, 4, (x, i) => text(x) && s.prep[i] == null, (x, i) => { s.trial[i] = x; });
    if (!s.gate) { each(d.dials, 4, x => typeof x === 'string' && /^\d?$/.test(x), (x, i) => { s.dials[i] = x; }); return; }
    if (!s.arch.woke) for (const k of ['a', 'b']) if (text(d.words?.[k])) s.arch.in[k] = d.words[k];
    if (d.hall) { if (d.hall.seen === true) s.hall.seen = true; const f = d.hall.focus; if (f === null || (PIECES.includes(f) && (f !== 'door' || s.hall.survey))) s.hall.focus = f; }
    if (s.seal.box && !s.seal.broken && Array.isArray(d.strike) && d.strike.length <= CELLS && new Set(d.strike).size === d.strike.length && d.strike.every((x: unknown) => whole(x, 0, CELLS - 1))) s.seal.strike = [...d.strike];
    if (h.restored && s.arch.sized) { if (isRegister(d.reg)) s.arch.reg = d.reg; if (isTurns(d.turns)) s.arch.turns = d.turns; if (isSamples(d.samples)) s.arch.samples = d.samples; }
    const w = d.shift, views: Record<string, boolean> = { compare: !h.restored, restore: true, scan: h.restored, tune: h.restored && s.arch.sized, record: found(s) };
    if (!s.seal.broken || !w || typeof w !== 'object') return;
    if (w.seen === true) h.seen = true;
    if (w.farewell === true && found(s)) h.farewell = true;
    if (typeof w.view === 'string' && Object.hasOwn(views, w.view) && views[w.view]) h.view = w.view;
    if (h.restored) return;
    if (Array.isArray(w.pick) && w.pick.length <= 2 && new Set(w.pick).size === w.pick.length && w.pick.every((x: any) => CREW.includes(x))) h.pick = [...w.pick];
    if (w.flip && typeof w.flip.c === 'boolean' && typeof w.flip.d === 'boolean') h.flip = { c: w.flip.c, d: w.flip.d };
    if (w.fault === '' || CREW.includes(w.fault)) h.fault = w.fault;
  },

  place(s) {
    if (s.done) return { stage: 'complete', step: 'done', scope: 'done', label: C.dawn.title };
    const st: Step = s.started ? stepAt(s)! : E.hintStep(s);
    return { stage: stageOf(s), step: st.type, scope: st.key, label: title(st) };
  },
  stagesDone: s => (s.done ? [...IDS] : IDS.filter((_, n) => [s.qpe, s.gate, s.arch.woke, s.seal.broken, found(s), false][n])),

  view(s) {
    const { hints, hintLog, lately, open: o, shift: h, ...rest } = s;
    // which of its samples have slipped is something the machine does not say, and neither does this
    const run = h.run && (({ own, hits, ...r }) => r)(h.run), trials = h.trials.map(({ q, ...t }: any) => t);
    return {
      S: { ...rest, hints: {}, hintLog: [], open: o && { i: o.i, svc: o.svc, run: o.run, t: o.t }, shift: { ...h, run, trials } },
      K: {
        arc: s.arch.sized ? { hall: E.HALL } : null,
        roll: Object.fromEntries(s.seal.looks.map((n: number) => { const e = E.rollEntry(n); return [n, [e.name, e.seal]]; })),
        box: s.seal.box ? { board: E.SEAL.board, words: E.SEAL.words } : null,
        marks: s.seal.broken ? E.SURVEY.marks : null,
        say: h.restored ? C.shift.restore.foundText(C.shift.crew[h.fault].name) : ''
      },
      packs: packs.names.filter((n: string) => EARNED[n](s))
    };
  },
  // the signs carved in the hall stand in the game's data and not among its words
  pack: name => { const p = packs.of(C, name), A = DATA.archive; return name === 'hall' ? { ...p, signs: { glyphs: A.glyphs, rows: A.rows, target: A.target, mirror: ARC.conditions.mirror } } : p; },

  tasks: s => openSteps(s).map(st => rungs(s, st)),
  facing: s => stepAt(s)?.key ?? null,
  ladder(s, scope) { const st = stepAt(s, scope); return st ? rungs(s, st) : null; },
  rung(s, scope) { const st = stepAt(s, scope), n = st ? s.hints[st.type] || 0 : 0; return st && n < STEPS[st.type].tiers.length ? { tier: n, text: plain(tier(st.type, n, nameOf(st)).join(' ')) } : null; },
  giveRung,
  // The first wrong entry if there is one, else the next hint for this step, else where the crew stands in it. The same warning is
  // not sold twice while the step still has hints that nobody has read.
  ask(s, leftMs) {
    const st = stepAt(s);
    if (!st) return null;
    const left = leftMs - pay(s, P.HINT_COST, leftMs, WHAT.hint), w = E.firstWrong(s), n = s.hints[st.type] || 0, more = n < STEPS[st.type].tiers.length, [text, clue] = w ? warning(w) : ['', ''];
    s.hintCount++;
    const last = s.hintLog.filter((h: any) => h.kind === 'warn').pop(), h: any = { key: st.key, left: Math.round(left / 1000), source: 'team' };
    if (w && !(last?.text === text && more)) Object.assign(h, { kind: 'warn', type: w.type, text, clue });
    else if (more) return giveRung(s, 'team', left);
    else Object.assign(h, { kind: 'progress', type: st.type, text: whereNow(s, st) });
    s.hintLog.push(h);
    return bare(entry(h, nameOf(st)));
  },
  panel(s) {
    const st = stepAt(s);
    return { ladder: st ? rungs(s, st) : null, log: st ? s.hintLog.filter((h: any) => (h.kind === 'tier' ? h.type === st.type : h.key === st.key)).map((h: any) => entry(h, nameOf(st))) : [], over: !!s.done };
  },
  standing(s) { const st = stepAt(s); if (!st) return []; const w = E.firstWrong(s); return [plain(w ? warning(w)[0] : whereNow(s, st))]; },
  done: s => s.done,
  expire() { /* the landing window closes, and the crew flies on in overtime */ },
  practise() { /* the same evidence goes on as it is */ },
  facts: s => ({ runs: s.runs.reduce((n: number, k: number) => n + k, 0), looks: s.seal.looks.length, estimates: s.shift.trials.filter((t: any) => t.kind === 'test').length, searches: s.searches })
};

// When each pack of words and pictures may leave the server. The packs are listed in games/lost-city/gates.mjs.
const EARNED: Record<string, (s: S) => boolean> = {
  hall: s => s.gate, awake: s => s.arch.woke, box: s => s.seal.box, shift: s => s.seal.broken, restored: s => s.shift.restored, sized: s => s.arch.sized, tune: s => s.arch.sized && s.shift.restored, found, dawn: s => s.done
};
