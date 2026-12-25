// The hosted page of Decoherence is the offline page with the decisions taken out. Every change is written down here, and each one
// must find its place in game.js exactly once, or the build stops. The offline game is never touched.
import { swap, swapBlock, dropCalls } from '../../scripts/lib/pack.mjs';

export const words = { wait: 'The lights are coming on in the harbour laboratory.', failed: 'The laboratory did not answer. Your place in the story is safe.', retry: 'Try again' };
// what the functions in content.js lean on
export const helpers = "const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`; const list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);";
export const colours = { back: '#12181d', ink: '#eef0ec' };

// the drawing of Nok's label has the finished count written in it, for the film
export const art = src => swap(src, '"29 of 35"', '""', 'decoherence/art3d.js');
export const files = root => ({
  fonts: [['Commissioner', 'commissioner-latin-full-normal', '100 900', 'normal'], ['Cardo', 'cardo-latin-400-normal', 400, 'normal'], ['Cardo', 'cardo-latin-400-italic', 400, 'italic'], ['Cardo', 'cardo-latin-700-normal', 700, 'normal'], ['Caveat', 'caveat-latin-400-normal', 400, 'normal'], ['Caveat', 'caveat-latin-600-normal', 600, 'normal']],
  logo: 'assets/quest-logo-clear.png',
  stills: { folder: 'assets/media', match: /^still-(.+)\.webp$/ },
  pack: { models: ['assets/models', '.glb'], textures: ['assets/textures', '.webp'] },
  scripts: ['charts.js']
});

export function client(src) {
  const name = 'decoherence/game.js';
  const one = (from, to) => { src = swap(src, from, to, name); };
  const block = (from, until, to) => { src = swapBlock(src, from, until, to, name); };
  src = dropCalls(src, 'ans');

  // ---- keeping the state: the server has it, and the hub keeps what has only been set
  block('  function load() {', '  // ---------- timers', `  const drafts = () => ({store: {place: S.store.place, limit: S.store.limit, request: S.store.request, recipe: S.store.recipe}, bridge: {guess: S.bridge.guess, flips: S.bridge.flips}, contrast: {fault: S.contrast.fault, evidence: S.contrast.evidence, action: S.contrast.action, overlay: S.contrast.overlay}, report: {counts: S.report.counts, booking: S.report.booking}, beats: S.beats});
  function save(news) { S.rev++; if (news) { S.freshAt = Date.now(); idle(false); } HUB.draft(drafts()); }
  const setClock = c => { S.left = c.leftMs / 1000; S.deadline = c.running ? Date.now() + c.leftMs : null; };
  // What the server says. The time of the last news is kept, because only this page needs it.
  const take = () => { const at = S && S.freshAt; S = JSON.parse(JSON.stringify(HUB.now.view.S)); S.freshAt = at || Date.now(); setClock(HUB.now.clock); };
  // One command. While it is on its way the controls rest. A command that did not get through changes nothing on the page.
  async function send(kind, input = {}) {
    if (ui.busy || HUB.readOnly) return null;
    const was = S.phase; ui.busy = 'wire'; document.body.classList.add('hub-wait');
    const r = await HUB.act(kind, input, drafts());
    ui.busy = ''; document.body.classList.remove('hub-wait');
    if (!r) return null;
    take();
    if (was === 'play' && S.phase === 'timeout') { docked(); return null; }
    if (r.outcome !== 'open') { S.freshAt = Date.now(); idle(false); }
    return r;
  }

`);

  // ---- the clock belongs to the server
  block('  const pause = () => {', '  // The same face as', '');

  // ---- the picture and the pages show only what has been measured
  one('const q = E.bridge([0, 0, 0, 0, 0]); E.BRIDGE.ask.forEach(', 'const q = E.first(); E.BRIDGE.ask.forEach(');
  one('const q = E.bridge(t.flips), n = ui.sweep ?? 9;', 'const q = t, n = ui.sweep ?? 9;');
  one('b = S.bridge, q = E.bridge([0, 0, 0, 0, 0]), n = ui.sweep,', 'b = S.bridge, q = E.first(), n = ui.sweep,');
  one("top = S.phase === 'play' ? E.STAGE[S.step] : 3, F =", 'top = E.STAGE[S.step], F =');

  one("M[wide] || M[k] || M['desk']", "M[wide] || M[k] || M['desk'] || M['front-front']");

  // ---- from one place to the next
  block('  function go(step) {', '  // Something is at work:', `  async function go(step) {
    if (S.phase !== 'play' || S.step === step || !E.reach(S, step) || ui.busy) return;
    drop(); if (!await send('go', {step})) return render(); ui = blank(); beat(step);
  }

`);

  // ---- what the controls do: they ask, and show what the server answered
  block("    take() { if (S.phase !== 'ready') return;", '    beatSkip: endBeat,', "    async take() { if (S.phase !== 'ready' || !await send('begin')) return; told = {}; ui = blank(); beat('store'); },\n");
  block('    testStore() {', '    big() {', `    async testStore() {
      const s = S.store; if (E.STORE.jobs.some(n => s.place[n] == null) || s.limit == null || s.request == null) return status(C.store.open);
      const r = await send('testStore', {place: s.place, limit: s.limit, request: s.request}); if (!r) return;
      ui.sel = null; if (r.outcome !== 'right') return status(r.text);
      ui.msg = {text: C.store.testing, good: true}; work('store', 3400, () => { ui.msg = null; glide(() => { ui.reveal = true; }); }); render();
    },
    async small() { const r = await send('small'); if (!r) return; render(); status(r.text); },
`);
  block('    prepare() {', '    // 2. the phase bridge', `    async prepare() {
      if (S.store.prepared) return; if (!S.store.recipe) return status(C.recipe.open);
      const r = await send('prepare', {k: S.store.recipe}); if (!r) return;
      if (r.outcome !== 'right') return status(r.text); glide(() => { ui.msg = null; });
    },

`);
  block('    show() { const g', '    flip(d) {', `    async show() { const g = S.bridge.guess; if (E.BRIDGE.ask.some(i => g[E.BRIDGE.links[i]] == null)) return status(C.predict.open); if (!await send('show', {guess: {AB: g.AB, EA: g.EA}})) return; sweep(2, 900, () => {}); },
    async replay() { if (S.bridge.replayed || !await send('replay')) return; sweep(2, 900, () => {}); },
`);
  block('    testBridge() {', '    // 3. the missing contrast', `    async testBridge() {
      const b = S.bridge; if (b.flips.some(f => f == null)) return status(C.bridge.open);
      const r = await send('testBridge', {flips: b.flips}); if (!r) return; const why = r.outcome !== 'right';
      ui.msg = {text: C.bridge.testing, good: true}; sweep(6, 350, () => { if (why) status(r.text); else glide(() => { ui.msg = null; }); });
    },

`);
  block('    commit() {', '    // 4. the last run', `    async commit() {
      const c = S.contrast, T = C.explain; if (!c.fault || !c.evidence || !c.action) return status(T.open);
      const r = await send('commit', {fault: c.fault, evidence: c.evidence, action: c.action}); if (!r) return; if (r.outcome === 'open') return status(r.text);
      // The server has moved on already. The page stays where it is until the relay has closed.
      if (r.outcome === 'right') { S.step = 'explain'; ui.line = C.during.isolate; ui.msg = null; work('relay', 2600, () => { S.step = 'fresh'; glide(() => { ui = blank(); }); }); return render(); }
      ui.open = '-'; ui.msg = {text: r.text}; live(r.text); if (S.contrast.action === 'cool') glide(() => { ui.log = true; }); else { ui.log = false; render(); }
    },
    async again() { if (S.contrast.prepared || !await send('again')) return; ui.msg = null; render(); },
    async freshTest() {
      if (!S.contrast.prepared) return status(C.fresh.open); if (!await send('freshTest')) return;
      ui.msg = {text: C.fresh.testing, good: true}; work('fresh', 2600, () => glide(() => { ui.msg = null; })); render();
    },

`);
  block('    runR17() {', '    less(d) {', `    async runR17() {
      if (S.report.run || !E.reach(S, 'run') || !await send('run')) return; S.step = 'run'; ui.line = C.during.run; cue('montage');
      work('run', 3600, () => { drop(); S.step = 'count'; ui = blank(); beat('count'); }); render();
    },
`);
  block('    sign() {', '    // the end\n', `    async sign() {
      const r = S.report; if (S.phase !== 'play' || r.signed) return; if (r.counts.some(c => c == null) || !r.booking) return status(C.count.open);
      const a = await send('sign', {counts: r.counts, booking: r.booking}); if (!a) return; if (a.outcome !== 'right') return status(a.text);
      drop(); ENDING.play('success');
    },

`);
  block('    practice() {', '    debrief() {', `    async practice() { if (S.phase !== 'timeout' || !await HUB.act('@practise')) return; take(); ui = blank(); glide(() => {}); },
    async closeSession() { if (await send('close')) glide(() => {}); },
`);
  one(`clear() { twice($('[data-act="clear"]')); },`, 'clear() { HUB.leave(drafts()); },');
  one("function see(k) { const c = S.contrast; if (c.seen.includes(k)) return; c.seen.push(k); note('measure', {k}); save(true);", "async function see(k) { if (S.contrast.seen.includes(k) || !await send('measure', {k})) return;");

  // ---- zero: the server says when the ferry has docked
  block('  function timeout() {', '  const closeAll =', `  const docked = () => { closeAll(); drop(); ENDING.play('timeout'); };
  let asked = 0;
  async function timeout() {
    if (S.phase !== 'play' || S.mode !== 'scored' || ui.busy === 'wire' || Date.now() - asked < 2500) return;
    asked = Date.now(); if (!await HUB.refresh()) return; if (HUB.now.view.S.phase !== 'timeout') return setClock(HUB.now.clock);
    take(); docked();
  }
`);

  // ---- hints: the text of the next one is not in this page. It comes when somebody asks, or when the host sends it
  block('    warning(w) {', '  // ---------- the evidence drawer', `    entry(h) {
      const U = C.hints.ui, when = \`<p class="fine">\${U.when(mmss(Math.abs(h.left)), h.left < 0)}</p>\`, from = h.source === 'team' ? '' : \`<p class="fine">\${HUB.words.from}</p>\`;
      if (h.kind === 'tier') return \`<li>\${h.text[0]}\${from}</li>\`;
      if (h.kind === 'warn') return \`<li class="hint-warn"><p class="warn-line">\${h.text[0]}</p><p>\${h.clue}</p>\${when}</li>\`;
      return \`<li class="hint-progress"><p class="progress-head">\${U.progressHead}</p><p>\${h.text[0]}</p>\${when}</li>\`;
    },
    open() {
      const H = HUB.now.hint, U = C.hints.ui, def = H.ladder, d = $('#modal'); let body, button = ''; idle(false); if (S.freshAt) S.freshAt = Date.now();
      if (!def) body = \`<p>\${H.over ? U.over : U.next}</p>\`;
      else { const seen = H.log, spent = def.read >= def.size; body = (seen.length ? \`<ol class="hint-list">\${seen.map(HINT.entry).join('')}</ol>\` : \`<p>\${U.intro}</p>\`) + (spent ? \`<p class="fine hint-spent">\${U.spent}</p>\` : '') + \`<p class="cost-line">\${U.free}</p>\`; button = \`<button class="btn primary" data-x="take">\${spent ? U.whereNow : seen.length ? U.another : U.take}</button>\`; }
      d.innerHTML = \`<div class="panel glass hint-panel"><h2>\${U.title}</h2>\${def ? \`<p class="hint-step"><span class="fine">\${U.step}</span><strong>\${def.name}</strong></p>\` : ''}\${body}<div class="front-act">\${button}<button class="btn" data-x="close">\${U.back}</button></div></div>\`;
      d.onclick = e => { const b = e.target.closest('[data-x]'); if (b) { if (b.dataset.x === 'take') HINT.take(b); else d.close(); } }; d.onclose = null; if (!d.open) d.showModal(); d.dataset.what = 'hint'; const l = d.querySelector('.hint-list > li:last-child'); if (l) l.scrollIntoView({block: 'nearest'}); const b = d.querySelector('.btn'); if (b) b.focus({preventScroll: true});
    },
    async take(b) { b.disabled = true; if (await HUB.hint(drafts())) { S.hintLog = HUB.now.view.S.hintLog; HINT.open(); } else b.disabled = false; }
  };

`);

  // ---- the pause window: alone, the clock is the crew's own. In a room it is everybody's
  block('  const PAUSE = {', '  function settle() {', `  const PAUSE = {
    open() {
      const own = !HUB.hosted, W = HUB.words, P = C.pause, T = S.phase !== 'play' ? P.over : own ? P : W.roomClock, d = $('#modal'); if (own) { HUB.pause(true); hold(true); }
      d.innerHTML = \`<div class="panel glass"><h2>\${T.title}</h2><p>\${T.text}</p><div class="front-act"><button class="btn primary" data-p="go">\${T.go}</button>\${own ? \`<button class="btn" data-p="reset">\${P.reset}</button>\` : ''}</div><div class="extras"><button class="link" data-p="leave">\${W.leave}</button></div></div>\`;
      d.dataset.what = 'pause'; d.onclick = e => { const b = e.target.closest('[data-p]'), p = b && b.dataset.p; if (p === 'go') d.close(); if (p === 'reset') twice(b); if (p === 'leave') { d.onclose = null; d.close(); hold(false); HUB.leave(drafts()); } };
      d.onclose = () => { d.onclose = null; hold(false); if (own) HUB.pause(false); tick(); }; if (!d.open) d.showModal();
    }
  };
`);
  block('  function reset() {', '  // ---------- pointer and keys', `  async function reset() { if (!await HUB.act('@restart')) return; drop(); closeAll(); hold(false); take(); ui = blank(); told = {}; $('#print').innerHTML = ''; DRAWER.tab = 'found'; DRAWER.pair = 0; if (art3d() && DC3D.active) DC3D.detach(); render(); window.scrollTo(0, 0); }

`);
  src = src.replaceAll("act('clear', C.pause.reset", "act('clear', HUB.words.stories");

  // ---- open the page where the crew left it
  one('S = load() || E.fresh(); settle(); if (timed() && E.running(S) && left() <= 0) { S.left = 0; S.deadline = null; S.phase = \'timeout\'; settle(); } save(); render(); setInterval(() => tick(), 250); if (S.phase === \'play\' && S.mode !== \'rehearsal\' && !E.running(S)) PAUSE.open();',
    `take(); settle(); render(); setInterval(() => tick(), 250);
  HUB.on('clock', m => { if (S.phase === 'play') setClock(m.clock); });
  HUB.on('hold', m => hold(m.on));
  // A hint from the host changes only the list of hints. Anything else means that this page had fallen behind.
  HUB.on('view', m => { if (m.why === 'hint') { S.hintLog = HUB.now.view.S.hintLog; if ($('#modal').open && $('#modal').dataset.what === 'hint') HINT.open(); return; } drop(); closeAll(); hold(false); take(); settle(); render(); });`);
  block('  return {get S() { return S; }, set S(v)', '\n})();', '  return {get S() { return S; }, get ui() { return ui; }, E, C, ACT, render, left, mmss};');
  return src;
}
