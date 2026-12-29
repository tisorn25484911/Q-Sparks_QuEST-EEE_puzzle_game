// What the hosted page of The Lost City does differently, because the server decides. client.mjs cuts this file at its marks and lays
// every piece in the place of the offline one. It is never run on its own.

//# state
  // ---------- the state of one mission: what the crew has set is this page's, and what it has paid for and found out is the server's
  let S = fresh(), until = null, left = SHIFT, owed = 0, held = false, busy = false, sent = '', writing = 0, queue = Promise.resolve();
  const copy = x => JSON.parse(JSON.stringify(x));
  const setClock = c => { left = c.leftMs / 1000; until = c.running ? Date.now() + c.leftMs : null; };
  // owed: what a reconstruction that was turned down has cost. The clock keeps it to itself until the crew has seen the verdict
  const timeLeft = () => (S.finished ? SHIFT - S.finished.used : (until == null ? left : (until - Date.now()) / 1000) + owed);
  const drafts = () => ({
    scene: S.scene, tray: S.tray, fw: S.fw, cpl: S.cpl, svc: S.svc, qubits: S.qubits, lamps: S.lamps, trial: S.trial, dials: S.dials, words: {a: S.arch.in.a, b: S.arch.in.b},
    reg: S.arch.reg, turns: S.arch.turns, samples: S.arch.samples, strike: S.seal.strike, hall: {seen: S.hall.seen, focus: S.hall.focus},
    shift: {seen: S.shift.seen, view: S.shift.view, pick: S.shift.pick, flip: S.shift.flip, fault: S.shift.fault, farewell: S.shift.farewell}
  });
  function save() {
    if (!S.started || S.done || HUB.readOnly) return;
    const d = JSON.stringify(drafts()); if (d === sent) return;
    sent = d; HUB.draft(JSON.parse(d));
  }
  // Everything that only the server can know. The handles stay as the crew has them now
  const TOLD = ['started', 'done', 'penalty', 'hintCount', 'overruns', 'runs', 'optLog', 'certs', 'open', 'pulls', 'gate', 'qpe', 'gateTries', 'prep', 'prepTries', 'searches', 'slip', 'lit', 'finished'];
  function learn() {
    const v = copy(HUB.now.view.S), h = S.shift, run = v.shift.run;
    for (const k of TOLD) S[k] = v[k];
    if (!writing) S.notebook = v.notebook;
    Object.assign(S.arch, {woke: v.arch.woke, sized: v.arch.sized}); if (v.arch.woke) S.arch.in = v.arch.in;
    S.hall.survey = v.hall.survey; Object.assign(S.seal, {looks: v.seal.looks, tried: v.seal.tried, broken: v.seal.broken, box: v.seal.box});
    h.run = run && h.run && h.run.id === run.id ? Object.assign(h.run, run) : run;   // the run window holds on to this very object
    Object.assign(h, {refused: v.shift.refused, restored: v.shift.restored, trials: v.shift.trials}); if (h.restored) Object.assign(h, {pick: v.shift.pick, flip: v.shift.flip, fault: v.shift.fault});
    setClock(HUB.now.clock); S.remaining = timeLeft();
  }
  function adopt() {
    S = Object.assign(fresh(), copy(HUB.now.view.S), {paused: held}); owed = 0; sent = ''; S.shift.time = 0;
    if (!S.started) S.scene = 'dispatch';
    if (S.slip && S.slip.ok && S.shift.view === 'tune') S.shift.view = 'record';
    learn();
  }
  // One command after another. quiet is for what must not take the controls out of anybody's hands
  function send(kind, input = {}, quiet) {
    if (HUB.readOnly || (busy && !quiet)) return Promise.resolve(null);
    if (!quiet) { busy = true; document.body.classList.add('hub-wait'); }
    const p = queue.then(() => HUB.act(kind, input, drafts())).then(r => { if (r) learn(); return r && r.outcome !== 'blocked' ? r : null; }).finally(() => { if (!quiet) { busy = false; document.body.classList.remove('hub-wait'); } });
    queue = p.catch(() => {});
    return p;
  }
  // A run that was paid for stays on the bench until the crew files it or puts it away. A page that closes meanwhile finds it again
  const letGo = () => { if (S.open) { S.open = null; send('drop', {}, true); } };
  async function reopen() {
    const o = S.open; if (!o || S.scene !== 'lab') return;
    const r = await send('show', {}, true); if (!r || !r.out || S.scene !== 'lab' || $('#job').open) return;
    if (o.svc === 'classical') JOB.optimise(o.i, null, r.out); else JOB.estimate(o.i, S.cpl[o.i].slice(), o.t, r.out);
  }
  async function fileIt(bin, back) { if (await send('file', bin == null ? {} : {bin})) JOB.close(); else back(); }
  // the whole page again, from what the server has
  function fromTheTop() { JOB.pick = JOB.again = null; JOB.stop(); LS.leave(); LS.dropPassage(); QUIET = false; adopt(); render(); window.scrollTo(0, 0); reopen(); }

//# acts
    async gate() {
      if (twice('lamps' + S.lamps)) return;
      const r = await send('gate', {lamps: S.lamps}); if (!r) return;
      if (r.outcome === 'right') { render(); status('lab-status', r.text, true); return; }
      if (r.costMs) penalise(GATE_COST);
      status('gate-status', r.text);
    },
    async prep() {
      const i = S.tray, P = C.lab.prep, inp = $('.trial'), raw = inp ? inp.value : S.trial[i], x = parseFloat(String(raw).trim().replace(/[\u2212\u2013]/g, '-').replace(',', '.'));
      S.trial[i] = raw;
      if (twice('angle' + i + raw)) return;
      if (!Number.isFinite(x)) return status('prep-status', P.bad);
      const r = await send('prep', {i, value: raw}); if (!r) return;
      if (r.outcome === 'right') { render(); status('lab-status', r.text, true); return; }
      if (r.outcome === 'wrong') penalise(PREP_COST);
      status('prep-status', r.text);
    },
    async pull() {
      if (twice('lever' + S.dials)) return;
      if (Object.keys(S.certs).length < 4) return status('lock-status', C.lab.lock.needCerts);
      const r = await send('pull', {dials: S.dials}); if (!r) return;
      if (r.outcome !== 'right') { if (r.outcome === 'wrong') penalise(PULL_COST); status('lock-status', r.text); return; }
      render(); status('lock-status', r.text, true);
      const live3d = typeof MG3D !== 'undefined' && MG3D.active === 'lab' && !reduced();
      if (live3d) { window.scrollTo({top: 0, behavior: 'smooth'}); MG3D.cue('door'); } else doorwayOpens();
      setTimeout(() => { if (S.scene === 'lab') go('chamber'); }, reduced() ? 0 : live3d ? 3200 : 2300);
    },
    // The terminal wakes only for both walls' true words, and says which word it does not know.
    async wake() {
      const A = C.chamber.archive, IN = S.arch.in;
      if (!E.greekWord(IN.a) || !E.greekWord(IN.b)) return status('arch-status', A.wakeNo.empty);
      const bad = requestProblem(); if (bad) return status('arch-status', bad);
      const r = await send('wake', {a: IN.a, b: IN.b}); if (!r) return;
      if (r.outcome !== 'right') return status('arch-status', r.text);
      render(); status('arch-status', A.woke, true); survey();
    },
    pass() {
      if (!S.arch.woke) return;
      const bad = requestProblem();
      if (bad) return status('arch-status', bad);
      confirmRun(C.time.what.pass, E.ARC.pass, async () => { const r = await send('pass'); if (!r) return; penalise(E.ARC.pass); JOB.pass(false, !!r.out.found); });
    },

//# restore
    async restore() {
      if (!padLive()) return status('pad-status', C.door.dead);
      if (twice('keypad' + S.pin)) return;
      const r = await send('open', {pin: S.pin}); if (!r) return;
      if (r.outcome === 'right') {
        // the word holds: the mission is over from this moment, and the door opens on the round chamber
        tick();
        const live3d = typeof MG3D !== 'undefined' && MG3D.active === 'hall' && !reduced(), head = $('.door-head');
        if (reduced() || !head) return go('dawn');
        window.scrollTo({top: 0, behavior: 'smooth'}); $('.scene.door').classList.add('opening');
        if (live3d) MG3D.cue('open'); else doorwayOpens();
        LS.passage(head, C.passage.opens, live3d ? 3000 : 2300, () => go('dawn')); return;
      }
      pressedAt.k = 'keypad';   // the wrong word empties the keypad, so the second half of a double click finds it empty
      if (r.costMs) penalise(PIN_COST);
      S.pin = ''; const o = $('#pin'); if (o) o.innerHTML = '&nbsp;'; status('pad-status', r.text);
    },

//# seal
    async breakSeal() {
      const L = C.chamber.archive.seal, v = String(($('#seal-in') || {}).value || '').trim();
      if (!v || twice('seal' + v)) return;
      const r = await send('seal', {v}); if (!r) return;
      if (r.outcome === 'right') {
        // the lock box turns its lock, and the last shift begins where the light goes
        S.seal.sealDraft = '';
        const done = () => { if (S.scene === 'chamber') toShift(); }, box = $('.lockbox');
        if (box && !reduced()) { box.classList.add('unlocking'); status('seal-status', L.unlocking, true); setTimeout(done, 1100); } else done();
        return;
      }
      S.seal.sealDraft = v;
      if (!r.costMs) return status('seal-status', r.text);
      penalise(SEAL_COST); render(); status('seal-status', r.text);
      const d = $('.seal-dial'); if (d && !reduced()) { d.classList.remove('wrong'); void d.offsetWidth; d.classList.add('wrong'); }
    },

//# pick
      dlg.onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; dlg.close(); if (b.dataset.l !== 'close') letter(s, b.dataset.l); };

//# letter
  // A letter stands on its sign at once. Whether the lintel glows is for the server to say
  async function letter(s, l) {
    const was = S.lit; if (l) S.notebook[s] = l; else delete S.notebook[s];
    render(); writing++;
    await send('letter', {s, l}, true);
    if (!--writing) S.notebook = copy(HUB.now.view.S.notebook);
    if (S.lit && !was) S.litAt = Date.now();
    if (S.scene === 'door' && !S.done) render();
  }

//# hint
  // Hints arrive one at a time, when somebody asks or when the host sends one. The window is about the step in hand, so the server
  // hears first where the crew stands.
  const HINT = {
    async open() { if (S.started && !S.done && !HUB.readOnly) await send('here', {}, true); HINT.show(); },
    entryHTML(h) {
      const U = C.hints.ui, when = `<p class="fine">${U.when(h.left)}</p>`, from = h.source === 'team' ? '' : `<p class="fine">${HUB.words.from}</p>`;
      if (h.kind === 'tier') return `<li class="hint-tier">${h.text.length > 1 ? `<p class="hint-verse">${h.text.map(l => `<span>${l}</span>`).join('')}</p>` : `<p>${h.text[0]}</p>`}${from}</li>`;
      if (h.kind === 'progress') return `<li class="hint-progress"><p class="progress-head">${U.progressHead}</p><p>${h.text[0]}</p>${when}</li>`;
      return `<li class="hint-warn"><p class="warn-line">${h.text[0]}</p><p>${h.clue}</p>${when}</li>`;
    },
    show() {
      const H = HUB.now.hint, U = C.hints.ui, def = S.done ? null : H.ladder, dlg = $('#modal'); let body = `<p>${U.over}</p>`, button = ''; dlg.onclose = null;
      if (def) {
        const spent = def.read >= def.size;
        body = (H.log.length ? `<ol class="hint-list">${H.log.map(HINT.entryHTML).join('')}</ol>` : `<p>${U.intro}</p>`) + (spent ? `<p class="fine hint-spent">${U.spent}</p>` : '') + costLine('hint', H.costMs / 1000);
        button = `<button class="btn primary" data-h="take">${spent ? U.whereNow : H.log.length ? U.another : U.take}</button>`;
      }
      const head = def ? `<p class="hint-step"><span class="fine">${U.step}</span><span class="hint-step-name">${def.name}</span></p>` : '';
      dlg.innerHTML = `<div class="panel glass hint-panel"><h2>${U.title}</h2>${head}${body}<div class="actions">${button}<button class="btn" data-h="close">${U.back}</button></div></div>`;
      dlg.dataset.what = 'hint';
      dlg.onclick = e => { const b = e.target.closest('[data-h]'); if (!b) return; if (b.dataset.h === 'take') HINT.take(b); else dlg.close(); };
      if (!dlg.open) dlg.showModal();
      const last = dlg.querySelector('.hint-list > li:last-child'); if (last) last.scrollIntoView({block: 'nearest'});
    },
    async take(b) {
      if (twice('hint')) return;
      b.disabled = true;
      const r = await HUB.hint(drafts());
      if (!r) { b.disabled = false; return; }
      learn();
      if (r.costMs) penalise(r.costMs / 1000);
      HINT.show();
    }
  };

//# pause
  // Alone, the clock is the crew's own. In a room it is everybody's, and only the host can stop it
  const PAUSE = {
    own: false,
    open() {
      const own = !HUB.hosted, W = HUB.words, dlg = $('#modal'), P = own ? {title: 'Mission paused', text: 'The clock has stopped, and nothing will change until you come back.', go: 'Resume the mission'} : W.roomClock;
      if (own) { PAUSE.own = true; stop(true); HUB.pause(true); }
      dlg.innerHTML = `<div class="panel glass"><h2>${P.title}</h2><p>${P.text}</p><div class="actions"><button class="btn primary" data-p="resume">${P.go}</button><button class="btn" data-p="leave">${W.leave}</button>${own ? '<button class="btn" data-p="reset">Reset for a new team</button>' : ''}</div></div>`;
      dlg.dataset.what = 'pause';
      dlg.onclick = e => {
        const b = e.target.closest('[data-p]'); if (!b) return;
        if (b.dataset.p === 'reset') { if (b.dataset.armed) restart(); else { b.dataset.armed = '1'; b.textContent = 'Press again and all progress is lost'; } return; }
        dlg.close(); if (b.dataset.p === 'leave') HUB.leave(drafts());
      };
      dlg.onclose = () => { dlg.onclose = null; if (PAUSE.own) { PAUSE.own = false; stop(held); HUB.pause(false); } save(); };
      if (!dlg.open) dlg.showModal();
    }
  };
  function stop(on) { S.paused = on; S.last = Date.now(); tick(); }
  async function restart() { if (!await HUB.act('@restart')) return; const d = $('#modal'); if (d.open) d.close(); fromTheTop(); }

//# play
    // a result that was paid for before the page was opened again stands there at once
    play(old, seconds, draw, finish) { if (!old) { JOB.animate(seconds, draw, finish); return; } JOB.run = {done: true, draw}; draw(1); $('#job-transport').hidden = true; finish(); },

//# optimise
    async optimise(i, mask, old) {
      const f = M[i], r = old ? {out: old} : await send('run', {i, svc: 'classical'});
      if (!r || !r.out) { if (r) status('lab-status', r.text); return; }
      const o = r.out, frames = o.frames.map(([e, rho], k) => ({k, E: e, rho: [...rho].map(c => c.charCodeAt(0) - 48)})), ghosts = o.ghosts.map(g => g.map((e, k) => ({k, E: e})));
      if (!old) penalise(OPT_COST);
      const earlier = o.before.length ? ' ' + C.lab.earlier(o.before.map(x => gu(x, 1))) : '';
      JOB.shell(C.lab.services.classical.name, `Sample ${f.id}, run ${o.run + 1}`, true);
      const ref = M.find(g => g.id === o.fw).reference;

//# estimate
    async estimate(i, mask, t, old) {
      const f = M[i], r = old ? {out: old} : await send('run', {i, svc: 'quantum', t});
      if (!r || !r.out) { if (r) status('lab-status', r.text); if ($('#job').open) { JOB.stop(); render(); reopen(); } return; }
      const o = r.out, width = 1024 / 2 ** t, dp = E.dpFor(width), Q = C.lab.qubits, rd = o.readings.map(([bin, n, p]) => ({bin, n, p, E: -512 + bin * width, width})), ref = M.find(g => g.id === o.fw).reference;
      if (!old) penalise(E.qpeCost(t));
      JOB.shell(C.lab.services.quantum.name, `Sample ${f.id}, ${t} phase qubits, prepared from ${gu(o.prep, 1)} GU`, false);

//# check
      const check = async a => {
        if (S.shift.run !== run || !run.counts[a - 1] || run.wrong.includes(a)) return;
        const shelf = E.shelfIn(run, a), others = new Set(E.labelsIn(run, a)).size > 1, title = titleOf(a), me = JOB.run, r = await send('check', {run: run.id, aisle: a});
        if (!r) return choose();
        const right = r.outcome === 'right';
        if (right) LS.found(); else if (!run.wrong.includes(a)) run.wrong.push(a);

//# hub
  HUB.on('clock', m => { if (!S.done) setClock(m.clock); });
  HUB.on('hold', m => { if (held === m.on) return; held = m.on; stop(held || PAUSE.own); });
  // A clue from the host changes only the list of hints. Anything else means that this page had fallen behind
  HUB.on('view', m => {
    const dlg = $('#modal');
    if (m.why === 'hint') { learn(); if (dlg.open && dlg.dataset.what === 'hint') HINT.show(); return; }
    if (dlg.open) dlg.close();
    fromTheTop();
  });
  $('#modal').addEventListener('close', () => { delete $('#modal').dataset.what; });
  return {get S() { return S; }, render, go, reopen, JOB, ACT, SHIFT, LS};
})();

//# submit
  // The machine's judgement. The whole account is judged and kept the moment it arrives, so a page closed during the show loses
  // nothing. The clock would give the answer away, so what a refusal has cost is shown only after the verdict.
  async function submit() {
    const s = st(), R = T.restore; if (s.restored || proof) return;
    const stop = (t, part) => { status('shift-status', t); point($(`.told[data-part="${part}"] .chips`)); };
    if (s.pick.length !== 2) return stop(R.two, 'pair');
    if (!s.fault) return stop(R.who, 'who');
    if (s.refused.includes(E.accountKey(s))) return status('shift-status', R.same);
    const r = await g.send('submit', {pick: s.pick, flip: {c: !!s.flip.c, d: !!s.flip.d}, fault: s.fault}); if (!r) return;
    if (r.outcome === 'open') return status('shift-status', r.text);
    fee = r.costMs / 1000; g.owe(fee); proof = {id: ++shows, right: r.outcome === 'right'}; stopPlay();
    if (reduced()) verdict(); else prove();
  }

//# settle
  function settle() { const f = fee; if (!f) return; fee = 0; g.owe(0); penalise(f); }

//# test
  // An estimate is worked out, kept and paid for before the needle moves. The same register and turns are never charged for twice.
  function test() {
    const a = g.S.arch, s = st(), set = {reg: a.reg, turns: a.turns}, was = tested(), sec = E.estimateCost(); if (got()) return;
    if (!reaches()) return flat();
    if (was) return replay(was);
    g.confirmStake(C.time.what.estimate, sec, async () => {
      if (st() !== s || got() || E.testAt(g.S, set.reg, set.turns)) return;   // another mission, or a press that came too late
      const r = await g.send('test', set), t = r && E.testAt(g.S, set.reg, set.turns); if (!t) return;
      if (r.costMs) penalise(r.costMs / 1000);
      if ($('.tune-desk')) { $('#t-log').innerHTML = trials(); replay(t); syncTune(); }
    });
  }

//# machine
  // A run on the machine itself, with the settings as they stood when the button was pressed. Its samples wait in S.shift.run to be
  // read. A new run takes the place of one that was still waiting, and the crew is told so first.
  function runMachine() {
    const a = g.S.arch, s = st(), set = {reg: a.reg, turns: a.turns, n: a.samples}, cost = E.runCost(set.reg, set.turns, set.n), old = waiting(); if (got() || !cost) return;
    g.confirmStake(C.time.what.machine(set.n), cost.total, async () => {
      if (st() !== s || got() || waiting() !== old) return;
      const r = await g.send('grover', set); if (!r) return;
      penalise(r.costMs / 1000); g.JOB.grover();
    }, old ? T.tune.machine.replace(E.ARC.checks - old.wrong.length) : '');
  }
  // Four more samples for a run nobody has opened a shelf of. The run remembers how high its bars stood, for the bronze lines.
  function addSamples(then) {
    const s = st(), run = waiting(); if (!run || !E.canAdd(run)) return;
    const n = run.n;
    g.confirmStake(C.time.what.more, E.moreCost(run.turns), async () => {
      if (st() !== s || waiting() !== run || run.n !== n || !E.canAdd(run)) return;
      const r = await g.send('more', {run: run.id}); if (!r) return;
      penalise(r.costMs / 1000); then();
    });
  }
