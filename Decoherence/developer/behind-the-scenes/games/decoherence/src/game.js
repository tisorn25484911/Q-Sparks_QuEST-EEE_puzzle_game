// Decoherence, the page. It keeps the state, runs the clock, draws each step and tells the picture what to show.
// Right and wrong live in engine.js, words in content.js, drawings in charts.js, the 3D room in art3d.js.
//   #view   one picture that never leaves the page. It fills the screen on the way between steps, hangs in a frame above the work
//           while a crew is busy, and stands beside the words on the first page and the last
//   #work   the step in hand: the goal and a paper on the left, one console on the right, one main button
'use strict';
const GAME = (() => {
  const E = ENGINE, C = CONTENT, D = DRAW, FL = window.FLAGS || {}, params = new URLSearchParams(location.search), MEDIA = typeof ART_MEDIA !== 'undefined' ? ART_MEDIA : {};
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const KEY = FL.inspect ? 'decoherence.desk.v1' : 'decoherence.v1', reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let S, ui = {}, storeOK = true;
  const blank = () => ({page: '', beat: null, scene: null, busy: '', sel: null, msg: null, open: '', sweep: null, reveal: false, end: 0, card: 0, flash: '', levers: null, big: null});

  // ---------- saving ----------
  function load() { try { return E.revive(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { return null; } }
  function save(news) { S.rev++; if (news) { S.freshAt = Date.now(); idle(false); } try { localStorage.setItem(KEY, JSON.stringify(S)); storeOK = true; } catch (e) { storeOK = false; } }
  const note = (kind, data) => { S.log.push({kind, step: S.step, left: Math.round(left()), ...data}); };

  // ---------- timers: every one of them ends when the step, the crew or the clock moves on ----------
  let jobs = [];
  const later = (fn, ms) => { const id = setTimeout(() => { jobs = jobs.filter(j => j !== id); fn(); }, ms); jobs.push(id); return id; };
  const drop = () => { jobs.forEach(clearTimeout); jobs = []; };

  // ---------- the clock ----------
  const left = () => E.secondsLeft(S, Date.now()), timed = () => S.phase === 'play' && S.mode === 'scored', mmss = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const pause = () => { if (E.running(S)) { S.left = left(); S.deadline = null; save(); } }, resume = () => { if (timed() && !E.running(S)) { S.deadline = Date.now() + S.left * 1000; save(); } };
  let told = {};
  function tick(drawing) {   // drawing the page may show the clock but never ends the game: the steps of a reading would go on over the ending
    const l = left(), el = $('#clock');
    if (el) { const t = Math.max(0, Math.ceil(l)), s = String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); if (el.dataset.t !== s) { el.dataset.t = s; el.innerHTML = [...s].map(c => `<span class="${c === ':' ? 'colon' : 'd'}">${c}</span>`).join(''); } el.classList.toggle('low', timed() && l <= 60); }
    const menu = $('.host-state span'); if (menu && timed()) menu.textContent = mmss(l);
    if (!E.running(S)) return;
    if (l <= 0) return drawing ? undefined : timeout();
    for (const [at, k] of [[60, 'one'], [300, 'five']]) if (l <= at && !told[k]) { if (told.ready) { toast(C.hud[k]); if (k === 'one') SOUND.cue('chime'); } told[k] = true; if (k === 'one') told.five = true; }
    told.ready = true; idle(S.freshAt && Date.now() - S.freshAt > 75000 && !E.done(S, S.step));
  }
  function toast(t) { const o = document.createElement('p'); o.className = 'toast'; o.textContent = t; $('#hud').append(o); live(t); setTimeout(() => o.remove(), 7000); }
  const idle = on => { const b = $('.tool.hint'); if (b && b.classList.contains('waiting') !== !!on) { b.classList.toggle('waiting', !!on); b.firstChild.textContent = on ? C.hints.ui.idle : C.hud.hint; } };
  let liveT = ''; const live = t => { liveT = liveT === t ? t + '\u00a0' : t; $('#live').textContent = liveT; };

  // ---------- the picture ----------
  // The page opens on a still picture. The live room is built a moment later and fades in over it, so a slow laptop never shows a blank page.
  let awake = false;
  const art3d = () => awake && typeof DC3D !== 'undefined' && !params.has('no3d');
  const hour = () => Math.min(1, 1 - left() / E.LIMIT);
  function picture(more = {}) {
    if (ui.scene) return {...ui.scene, ...more}; const lesson = ui.page === 'debrief'; if (lesson && LESSON(ui.card).kind) return LESSON(ui.card);
    const st = S.store, b = S.bridge, c = S.contrast, r = S.report, step = S.step, play = S.phase === 'play' && ui.page !== 'debrief', at = play ? {store: 'store', recipe: 'recipe', predict: 'bridge', bridge: 'bridge', measure: 'monitor', explain: 'monitor', fresh: 'monitor', run: 'desk', count: 'reader'}[step] : 'front';
    const p = {place: at, dawn: S.phase === 'play' && S.mode === 'scored' ? 0.05 + hour() * 0.75 : S.mode === 'practice' ? 0.85 : 0.05, hour: S.phase === 'play' && S.mode === 'practice' ? 1 : hour(), ferry: 0.42 + (play ? hour() * 0.46 : 0), guess: {}, real: {}, recipe: st.recipe || 'up', prepared: st.prepared, cut: step === 'recipe' && st.prepared, isolated: c.isolated, levers: step === 'bridge' && !b.passed && !ui.busy, lit: 0, strip: null, scope: {}};
    if (E.STEPS.indexOf(step) || st.passed) for (const n of E.STORE.jobs) p.guess[n] = E.gib(n); else Object.assign(p.guess, st.place);
    if (st.passed) for (const n of E.STORE.jobs) p.real[n] = E.gib(n);
    p.sphere = step === 'recipe' ? {mode: 'recipe', kind: st.recipe || 'up'} : step === 'measure' || step === 'explain' || step === 'fresh' ? {mode: 'decay', isolated: step === 'fresh' && c.passed, turn: step === 'measure' && c.overlay} : {mode: 'rest'};
    // the bridge shows only what has been measured
    p.flips = step === 'predict' ? [0, 0, 0, 0, 0] : b.flips; p.ports = [null, null, null, null, null];
    if (step === 'predict' && (b.shown || ui.sweep != null)) { const q = E.bridge([0, 0, 0, 0, 0]); E.BRIDGE.ask.forEach((k, i) => { if (ui.sweep == null || i <= ui.sweep) p.ports[k] = q.bright[k]; }); const k = E.BRIDGE.ask[Math.min(1, ui.sweep ?? 1)]; p.scope = scope(k, q); }
    const t = b.tests[b.tests.length - 1]; if ((step === 'bridge' || E.STEPS.indexOf(step) > 3) && t && (!b.stale || ui.sweep != null)) { const q = E.bridge(t.flips), n = ui.sweep ?? 9; p.ports = q.bright.map((v, i) => (i <= n ? v : null)); p.scope = scope(Math.min(4, n), q); }
    const T = E.TRACE.live, F = E.TRACE.fresh, g = []; const add = (k, v, o = {}) => g.push({pts: v, col: {x: '#9CE0CF', y: '#DCE9ED', p: '#F0B65A'}[k], name: C.measure.rows[k], dash: k === 'y' ? [18, 12] : null, ...o});
    if (step === 'fresh') { add('x', T.x, {faint: 1, name: '', col: '#9FB3BE'}); if (c.passed) { add('x', F.x); add('p', F.p); } } else { add('x', T.x); if (c.seen.includes('y') && at === 'monitor') add('y', T.y); if (c.seen.includes('p') && at === 'monitor') add('p', T.p); if (c.overlay && step === 'measure') { add('x', E.TRACE.turn.x, {faint: 1, name: ''}); add('y', E.TRACE.turn.y, {faint: 1, name: ''}); } }
    p.graph = {series: g, lo: c.overlay && step === 'measure' ? -1 : 0}; if (ui.beat) p.travel = 2.8; return Object.assign(p, ui.art || {}, lesson ? {dawn: 1, lit: 1, ...LESSON(ui.card)} : {}, more);
  }
  // on the ferry: Nok's face, or what she sees
  const boat = (view, more = {}) => ({kind: 'ferry', view, dawn: 0.95, smile: 0, words: '', done: 0, ...more});
  // two signals and their sum. The first is drawn at zero, so the scope never gives away which way either channel really points
  const scope = (i, q) => ({a: 0, b: q.bright[i] ? 0 : 1, names: [E.PAIRS[i], E.PAIRS[(i + 1) % 5]]});
  // Until a live scene is ready, and on a computer that cannot draw one, a still picture of the same place stands in for it.
  let stillKey = '';
  const unstill = () => { stillKey = ''; for (const i of $$('#art .still:not(.off)')) { i.classList.add('off'); setTimeout(() => i.remove(), 900); } };
  function paint(more) {
    const host = $('#art'), p = picture(more), kind = p.kind || 'lab'; host.setAttribute('role', 'img'); host.setAttribute('aria-label', C.alt[kind === 'ferry' ? p.view : p.place] || C.alt.desk);
    if (art3d() && DC3D.attach(kind, host, p) && DC3D.loaded) return unstill();
    const k = kind === 'ferry' ? p.view : p.place, view = document.body.dataset.view, wide = view === 'full' ? k : `${k}-${view}`, M = MEDIA.stills || {}, src = M[wide] || M[k] || M['desk']; if (wide === stillKey) return; stillKey = wide; $$('.still', host).forEach(i => i.remove()); if (src) host.insertAdjacentHTML('afterbegin', `<img class="still" src="${src}" alt="">`);
  }
  const cue = n => { if (art3d()) DC3D.cue(n); };

  // ---------- the bar ----------
  function hud() {
    const brand = `<div class="brand"><span class="badge"><img src="__LOGO__" alt="QuEST at EEE"></span><span class="brand-name">${C.title}</span></div>`, host = `<button class="tool quiet" data-act="host" data-key="host">${C.hud.host}</button>`;
    if (S.phase !== 'play') { $('#hud').innerHTML = `${brand}<div class="tools">${host}</div>`; return; }
    const at = E.STAGE[S.step], tag = S.mode === 'practice' ? C.hud.practice : S.mode === 'rehearsal' ? C.hud.rehearsal : E.running(S) ? '' : C.hud.paused;
    $('#hud').innerHTML = brand + `<nav class="rooms" aria-label="Stages">${C.rooms.map((n, i) => `<button class="room${i === at ? ' on' : ''}" data-act="room" data-i="${i}" data-key="room${i}" ${i > at ? `disabled title="${C.hud.locked}"` : ''} ${i === at ? 'aria-current="step"' : ''}>${i < at ? D.icon.done : i > at ? D.icon.lock : ''}<span>${n}</span></button>`).join('')}</nav>
      <div class="tools"><button class="tool hint" data-act="hint" data-key="hint"><span>${C.hud.hint}</span></button><button class="tool" data-act="evidence" data-key="evidence">${C.hud.evidence}</button>${host}${tag ? `<span class="mode">${tag}</span>` : ''}${S.mode === 'scored' ? '<div class="clock" id="clock" role="timer" aria-label="Time left"></div>' : ''}</div>`;
    tick(true);
  }

  // ---------- the pieces that every step is made of ----------
  const goal = (head, ask, extra = '') => `<div class="goal"><h1 tabindex="-1">${head}</h1><p class="ask">${ask}</p>${extra}</div>`;
  // a note in somebody's handwriting, torn from a pad and taped down
  const scrap = (title, body, cls = '') => `<aside class="scrap-wrap ${cls}"><div class="scrap">${title ? `<h2>${title}</h2>` : ''}${body}</div></aside>`;
  const words = (room, story) => `<div class="words" data-cover><p class="place">${room}</p>${story ? `<p class="story">${story}</p>` : ''}</div>`;
  const said = () => `<p class="status${ui.msg && ui.msg.good ? ' good' : ''}" id="status">${ui.msg ? ui.msg.text : ''}</p>`;
  const act = (a, label, o = {}) => `<button class="btn ${o.cls ?? 'primary'}" data-act="${a}" data-key="${o.key || a}" ${o.data || ''} ${ui.busy || o.off ? 'disabled' : ''}>${label}</button>`;
  const foot = (...a) => `<div class="foot">${a.join('')}${said()}</div>`;
  const console_ = (body, cls = '') => `<div class="console ${cls}">${body}</div>`;
  const choice = (a, v, label, on, o = {}) => `<button class="choice${on ? ' on' : ''}" data-act="${a}" data-v="${v}" ${o.data || ''} data-key="${o.key || a + v}" aria-pressed="${!!on}" ${ui.busy ? 'disabled' : ''}>${label}</button>`;
  const ans = t => (FL.inspect ? `<span class="answer">${t}</span>` : '');
  const paper = (title, body, cls = '') => `<aside class="sheet ${cls}">${title ? `<h2>${title}</h2>` : ''}${body}</aside>`;

  // ---------- the steps ----------
  const STEP = {
    store() {
      const T = C.store, s = S.store;
      if (s.passed && ui.reveal) return [words(T.room, ''), goal(T.found, T.foundText, `<p class="ask">${T.whatNow}</p>`) + console_(`<h2 class="ctitle">${T.receipt}</h2>${D.receipt({job: T.job, spills: T.spills, line: T.line})}${foot(act('big', T.big), act('small', T.small, {cls: '', off: s.small}))}`)];
      const tab = n => `<button class="job${ui.sel === n ? ' on' : ''}" data-act="job" data-n="${n}" data-key="job${n}" aria-pressed="${ui.sel === n}" aria-label="${T.job(n)}, ${s.place[n] ? T.stop(s.place[n]) : T.tray}">${T.job(n)}</button>`, free = E.STORE.jobs.filter(n => s.place[n] == null);
      const ask = (k, list, label) => `<fieldset class="field"><legend>${label}${ans(k === 'limit' ? E.largest() : '16 TiB')}</legend><div class="row">${list.map(v => choice(k, v, k === 'limit' ? v : T.size(v), s[k] === v)).join('')}</div></fieldset>`;
      return [words(T.room, T.story), goal(T.head, T.ask, paper(T.order.title, `<ul>${T.order.lines.map(l => `<li>${l}</li>`).join('')}</ul>`, 'form')) + console_(
        `<div class="tray" data-stop=""><span class="tray-name">${free.length ? T.rail : T.move}</span><span class="tabs">${free.map(tab).join('')}</span></div>
         <div class="rail">${E.STORE.sizes.map(g => `<div class="stop${ui.sel ? ' ask' : ''}" data-stop="${g}"><div class="tabs">${E.STORE.jobs.filter(n => s.place[n] === g).map(tab).join('')}</div><button class="size" data-act="stop" data-g="${g}" data-key="stop${g}" ${ui.busy ? 'disabled' : ''}>${T.stop(g)}</button></div>`).join('')}</div>${FL.inspect ? `<p>${ans('4, 8, 16, 32, 64 GiB')}</p>` : ''}
         <div class="pair">${ask('limit', E.STORE.jobs, T.limit)}${ask('request', E.STORE.requests, T.request)}</div>${foot(act('testStore', T.test))}`)];
    },
    recipe() {
      const T = C.recipe, s = S.store;
      if (s.prepared) return [words(T.room, ''), goal(T.found, T.foundText) + console_(`<div class="banks" role="img" aria-label="${T.found}">${'<i></i>'.repeat(40)}</div>${foot(act('go', T.go, {data: 'data-v="predict"'}))}`)];
      return [words(T.room, T.story), goal(T.head, T.ask, scrap(T.card.title, `<p>${T.card.text}</p><p class="by">${T.card.by}</p>`)) + console_(
        `<div class="cards" role="group" aria-label="Settings">${E.STORE.recipes.map(k => `<button class="pick${s.recipe === k ? ' on' : ''}" data-act="recipe" data-v="${k}" data-key="recipe${k}" aria-pressed="${s.recipe === k}">${D.parts(k, T)}<strong>${T.options[k][0]}</strong><span>${T.options[k][1]}</span></button>`).join('')}</div>${foot(act('prepare', T.apply), ans(T.options.plus[0]))}`)];
    },
    predict() {
      const T = C.predict, b = S.bridge, q = E.bridge([0, 0, 0, 0, 0]), n = ui.sweep, seen = i => b.shown && (n == null || i <= n);
      const port = (k, i) => { const l = E.BRIDGE.links[k], g = b.guess[l], real = q.bright[k]; return `<div class="ask-port"><h2>${T.port(l)}</h2><p class="fine">${T.between(E.PAIRS[k], E.PAIRS[(k + 1) % 5])}</p>${b.shown ? `<p class="reading${seen(i) ? '' : ' wait'}">${D.port(seen(i) ? real : null)}<strong>${seen(i) ? (real ? C.bridge.bright : C.bridge.dark) : ''}</strong></p><p class="fine">${seen(i) ? (g === real ? T.as : T.not) : ''}</p>` : `<div class="row two">${choice('guess', 1, T.bright, g === true, {data: `data-l="${l}"`, key: 'g1' + l})}${choice('guess', 0, T.dark, g === false, {data: `data-l="${l}"`, key: 'g0' + l})}</div>`}</div>`; };
      return [words(T.room, T.story), goal(b.shown && n == null ? T.shown : T.head, b.shown && n == null ? T.shownText : T.ask, paper('', `<p>${T.rule}</p>${D.rule([[1, 1, 1, T.bright], [1, 0, 0, T.dark]])}`, 'form')) + console_(`<div class="ports2">${E.BRIDGE.ask.map(port).join('')}</div>${b.shown ? foot(act('go', T.go, {data: 'data-v="bridge"'}), b.replayed ? '' : act('replay', T.replay, {cls: ''})) : foot(act('show', T.show))}`)];
    },
    bridge() {
      const T = C.bridge, b = S.bridge, open = b.passed && ui.sweep == null;
      const last = b.tests[b.tests.length - 1], before = b.tests[b.tests.length - 2], cell = (t, i, n) => { if (!t || (n != null && i > n)) return '<td></td>'; const v = i < 5 ? t.bright[i] : t.house; return `<td>${i < 5 ? D.port(v) : ''}<span>${i < 5 ? (v ? T.bright : T.dark) : v ? T.matches : T.opposite}</span></td>`; };
      const table = `<table class="reads"><thead><tr><th scope="col">${T.reading}</th>${E.BRIDGE.links.map(l => `<th scope="col">${l}</th>`).join('')}<th scope="col">${T.aHouse}</th></tr></thead><tbody><tr class="${b.stale ? 'stale' : ''}"><th scope="row">${T.now}</th>${[0, 1, 2, 3, 4, 5].map(i => cell(last, i, ui.sweep)).join('')}</tr><tr class="old"><th scope="row">${T.before}</th>${[0, 1, 2, 3, 4, 5].map(i => cell(before, i)).join('')}</tr></tbody></table>`;
      const sw = E.PAIRS.map((p, i) => `<div class="switch${b.flips[i] == null ? ' unset' : ''}" role="group" aria-label="${T.channel(p)}"><strong>${p}</strong>${[0, 1].map(v => `<button class="throw${b.flips[i] === v ? ' on' : ''}" data-act="flip" data-i="${i}" data-v="${v}" data-key="f${i}${v}" aria-pressed="${b.flips[i] === v}" ${ui.busy || b.passed ? 'disabled' : ''}>${v ? T.flip : T.keep}</button>`).join('')}${ans(E.BRIDGE.archive && ['FLIP', 'KEEP', 'FLIP', 'FLIP', 'KEEP'][i])}</div>`).join('');
      return [words(T.room, open ? '' : T.story), goal(open ? T.found : T.head, open ? T.foundText : T.ask, open ? '' : paper('', T.rules.map(r => `<p>${r}</p>`).join(''), 'form')) + console_(`<div class="switches">${sw}</div>${table}${open ? foot(act('go', T.go, {data: 'data-v="measure"'})) : foot(act('testBridge', T.test))}`)];
    },
    measure() {
      const T = C.measure, c = S.contrast, L = E.TRACE.live, U = E.TRACE.turn, R = T.rows, both = E.done(S, 'measure'), rows = [{k: 'x', name: R.x, v: L.x}], line = [{k: 'x', name: R.x, v: L.x}];
      if (c.seen.includes('y')) { rows.push({k: 'y', name: R.y, v: L.y}); line.push({k: 'y', name: R.y, v: L.y, fresh: ui.flash === 'y'}); } if (c.seen.includes('p')) { rows.push({k: 'p', name: R.p, v: L.p}); line.push({k: 'p', name: R.p, v: L.p, fresh: ui.flash === 'p'}); }
      if (c.overlay) { rows.push({k: 'x', old: 1, name: T.turnRows.x, v: U.x}, {k: 'y', old: 1, name: T.turnRows.y, v: U.y}); line.unshift({k: 'x', old: 1, v: U.x}, {k: 'y', old: 1, v: U.y}); }
      const more = (a, k, t, w) => (c.seen.includes(k) ? '' : `<button class="btn tall" data-act="${a}" data-key="${a}"><strong>${t}</strong><span>${w}</span></button>`);
      return [words(T.room, T.story), goal(both ? T.both : T.head, both ? T.bothText : T.ask, paper(T.note.title, T.note.text.map(t => `<p>${t}</p>`).join(''), 'form')) + console_(`<div class="beside">${D.trace(line, {lo: c.overlay ? -1 : 0})}${D.table(rows, T.axis)}</div>${foot(both ? act('go', T.go, {data: 'data-v="explain"'}) : more('seeY', 'y', T.y, T.yWhy) + more('seeP', 'p', T.p, T.pWhy), `<button class="link" data-act="overlay" data-key="overlay">${c.overlay ? T.overlayOff : T.overlay}</button>`)}`)];
    },
    explain() {
      const T = C.explain, c = S.contrast, L = E.TRACE.live, R = C.measure.rows, open = ui.open || ['fault', 'evidence', 'action'].find(k => !c[k]) || '', all = [{k: 'x', name: R.x, v: L.x}, {k: 'y', name: R.y, v: L.y}, {k: 'p', name: R.p, v: L.p}];
      const part = k => `<div class="part${open === k ? ' open' : ''}"><button class="part-head" data-act="part" data-k="${k}" data-key="part${k}" aria-expanded="${open === k}"><span>${T.parts[k]}</span><strong class="${c[k] ? '' : 'none'}">${c[k] ? T[k][c[k]] : T.choose}</strong></button>${open === k ? `<div class="part-body">${E.CASE[k].map(v => choice('say', v, T[k][v], c[k] === v, {data: `data-k="${k}"`, key: 'say' + v})).join('')}${ans(T[k][E.CASE.key[k]])}</div>` : ''}</div>`;
      return [words(T.room, ''), goal(T.head, T.ask, ui.log ? paper(T.wall, T.wallLines.map(([a, b]) => `<p><b>${a}</b> ${b}</p>`).join(''), 'form log') : `<div class="mini">${D.trace(all, {w: 448, h: 198, room: 140, ends: true, axis: C.measure.axis})}</div>`) + console_(
        `<div class="sentence">${['fault', 'evidence', 'action'].map(part).join('')}</div>${foot(act('commit', T.commit))}`)];
    },
    fresh() {
      const T = C.fresh, M = C.measure, c = S.contrast, L = E.TRACE.live, F = E.TRACE.fresh, ok = c.passed && !ui.busy, line = [{k: 'x', old: 1, v: L.x}], rows = [];
      if (c.passed) { line.push({k: 'x', name: M.rows.x, v: F.x, fresh: 1}, {k: 'p', name: M.rows.p, v: F.p, fresh: 1}); rows.push({k: 'x', name: M.rows.x, v: F.x}, {k: 'y', name: M.rows.y, v: F.y}, {k: 'p', name: M.rows.p, v: F.p}); }
      rows.push({old: 1, k: 'x', name: M.old.x, v: L.x});
      return [words(T.room, ''), goal(ok ? T.found : T.head, ok ? T.foundText : T.ask, paper('', `<p>${T.need}</p>`, 'form')) + console_(`<div class="beside">${D.trace(line, {need: E.PASS.length})}${D.table(rows, M.axis)}</div>${ok ? foot(act('go', T.go, {data: 'data-v="run"'})) : foot(act('again', c.prepared ? T.prepared : T.prepare, {cls: c.prepared ? '' : 'primary', off: c.prepared}), act('freshTest', T.test, {cls: c.prepared ? 'primary' : ''}))}`)];
    },
    run() {
      const T = C.run; return [words(T.room, T.story), goal(T.head, T.ask) + console_(`<ul class="checks">${T.checks.map(t => `<li>${D.icon.done}<span>${t}</span></li>`).join('')}</ul>${foot(act('runR17', T.go, {cls: 'primary big'}))}`)];
    },
    count() {
      const T = C.count, r = S.report, total = E.sum(r.counts), any = r.counts.some(v => v != null);
      return [words(T.room, T.story), goal(T.head, T.ask, scrap(T.rule.title, `<table class="rule">${T.rule.rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table><p class="quote">${T.rule.quote}</p>`, 'nok')) + console_(
        `<div class="counting"><div class="shots">${E.SHOTS.map((s, i) => { const p = E.PAIRS[i], v = r.counts[i]; return `<div class="shot"><strong class="who" aria-hidden="true">${p}</strong><button class="look" data-act="look" data-i="${i}" data-key="look${i}" title="${T.strip(p)}">${D.strip(s, {label: `${T.strip(p)}. ${T.text(s)}`})}</button><div class="stepper" role="group" aria-label="${T.count} ${p}"><button data-act="less" data-i="${i}" data-key="less${i}" aria-label="${T.less(p)}" ${v === 0 || ui.busy ? 'aria-disabled="true"' : ''}>${D.icon.minus}</button><output class="${v == null ? 'none' : ''}" aria-label="${v == null ? T.unset : v}">${v == null ? '' : v}</output><button data-act="more" data-i="${i}" data-key="more${i}" aria-label="${T.more(p)}" ${v === E.GAPS || ui.busy ? 'aria-disabled="true"' : ''}>${D.icon.plus}</button></div>${ans(E.changes(s))}</div>`; }).join('')}</div>
         <div class="totals"><p class="total"><span>${T.total}</span><strong>${any ? total : ''}</strong><span>${T.of(E.OUT_OF)}</span></p><fieldset class="field"><legend>${T.booking}${ans(T.bookings.alternating)}</legend><div class="row">${E.BOOKINGS.map(k => choice('booking', k, T.bookings[k], r.booking === k)).join('')}</div></fieldset>${foot(act('sign', T.sign))}</div></div>`)];
    }
  };

  // ---------- the pages before and after the clock: a picture on the left, the words on the right ----------
  const front = (body, cls = '') => `<div class="front ${cls}">${body}</div>`, buttons = (...a) => `<div class="front-act">${a.join('')}</div>`;
  const stats = () => { const T = C.debrief.stats, tile = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`; return `<dl class="stats">${tile(T.time, S.usedAtSign == null || S.mode !== 'scored' ? C.hud[S.mode === 'rehearsal' ? 'rehearsal' : 'practice'] : mmss(S.usedAtSign))}${tile(T.tests, tests())}${tile(T.hints, S.hintLog.length)}</dl>`; };
  const tests = () => S.store.tests.length + S.store.tries.length + S.bridge.tests.length + S.contrast.tries.length + (S.contrast.passed ? 1 : 0) + S.report.tries.length;
  const letter = T => `<article class="sheet letter"><header><span>${T.to}</span><time>${T.time}</time></header>${T.letter.map(p => `<p>${p}</p>`).join('')}<p class="mission">${T.goal}</p><p class="sign"><strong>${T.by}</strong><span>${T.role}</span></p></article>`;
  // what Nok writes back, with the hour that the clock in the laboratory showed
  const message = (text, time) => `<aside class="message"><header><strong>${C.PEOPLE.nok.name}</strong>${time ? `<time>${time}</time>` : ''}</header><p>${text}</p></aside>`;
  const oclock = s => { const m = 40 + Math.ceil(s / 60); return m >= 60 ? '06:00' : `05:${m}`; };
  const PAGE = {
    ready() { const T = C.ready; return front(`<h1 class="title" tabindex="-1">${C.title}</h1><p class="subtitle">${C.subtitle}</p>${letter(T)}${buttons(act('take', T.go, {cls: 'primary big'}), `<p class="fine">${T.note}</p>`)}`, 'open'); },
    success() {
      const T = C.ending, late = S.mode === 'practice';
      return front(`<p class="eyebrow">${T.caption}</p><h1 tabindex="-1">${S.mode === 'rehearsal' ? T.rehearsal : late ? T.late : T.head}</h1><p class="lead">${late ? T.lateText : T.text}</p><div class="slip"><p>${T.strip(E.TOTAL, E.OUT_OF, C.count.bookings.alternating).split('   ').map(s => `<span>${s}</span>`).join('')}</p></div>${message((late ? T.lateReply : T.reply).join('<br>'), S.mode === 'scored' && S.usedAtSign != null ? oclock(S.usedAtSign) : '')}${stats()}${buttons(act('debrief', T.debrief), act('evidence', T.evidence, {cls: ''}), act('printOut', T.print, {cls: ''}))}`);
    },
    timeout() {
      const T = C.timeout; if (S.closed) return front(`<h1 tabindex="-1">${T.closed}</h1><p class="lead">${T.closedText}</p>${buttons(act('evidence', C.ending.evidence), act('debrief', C.ending.debrief, {cls: ''}))}`);
      return front(`<h1 tabindex="-1">${T.head}</h1><p class="lead">${T.text}</p><ul class="far" aria-label="${T.far}">${C.rooms.map((n, i) => { const at = E.STAGE[S.step], ok = i < at || (i === at && E.STEPS.filter(k => E.STAGE[k] === i).every(k => E.done(S, k))); return `<li class="${ok ? 'ok' : ''}">${ok ? D.icon.done : '<i></i>'}<span>${n}</span><span>${ok ? T.done : i === at ? T.begun : T.todo}</span></li>`; }).join('')}</ul>${buttons(act('practice', T.practice), act('closeSession', T.close, {cls: ''}))}`);
    },
    debrief() {
      const T = C.debrief, n = T.cards.length, i = Math.min(ui.card, n), last = i === n, L = E.TRACE, R = C.measure.rows;
      const pic = [() => D.receipt({job: C.store.job, spills: C.store.spills, line: C.store.line}, 620), () => D.trace([{k: 'x', old: 1, v: L.live.x}, {k: 'x', name: R.x, v: L.fresh.x}, {k: 'y', name: R.y, v: L.fresh.y}], {w: 600, h: 214, room: 40, axis: C.measure.axis}), () => `<div class="shots quiet">${E.SHOTS.map((s, k) => `<div class="shot"><strong class="who">${E.PAIRS[k]}</strong>${D.strip(s, {plain: true, label: C.count.text(s)})}<output>${E.changes(s)}</output></div>`).join('')}</div>`][i];
      return front(`<p class="eyebrow">${T.head}${last ? '' : ` <span>${T.at(i + 1, n)}</span>`}</p><h1 tabindex="-1">${last ? T.last : T.cards[i][0]}</h1>${last ? `<p class="lead">${T.contract}</p>${stats()}<p class="fine credits">${T.credits}</p>` : `<div class="lead">${T.cards[i][1].map(p => `<p>${p}</p>`).join('')}</div><div class="pic">${pic()}</div>`}${buttons(last ? act('back', T.back) : act('card', C.next, {data: `data-i="${i + 1}"`}), i ? act('card', C.prev, {cls: '', key: 'cardb', data: `data-i="${i - 1}"`}) : act('back', T.back, {cls: ''}))}`, 'lesson');
    }
  };
  // what the picture shows beside each question of the debrief
  const LESSON = i => { const F = E.TRACE.fresh, L = E.TRACE.live; return [{place: 'store'}, {place: 'monitor', isolated: true, sphere: {mode: 'decay', isolated: true}, graph: {series: [{pts: L.x, col: '#9FB3BE', name: '', faint: 1}, {pts: F.x, col: '#9CE0CF', name: 'X'}], lo: 0}}, boat('label', {words: `${E.TOTAL} of ${E.OUT_OF}`, dawn: 0.9, done: 1}), {place: 'window', ferry: 0.92}][i]; };

  // ---------- drawing the page ----------
  const pageName = () => (ui.page === 'debrief' ? 'debrief' : S.phase === 'play' ? (ui.beat ? 'beat' : S.step) : S.phase);
  function render(focus) {
    const b = document.body, page = pageName(), debrief = ui.page === 'debrief', step = S.phase === 'play' && !debrief, moving = !debrief && (ui.beat || ui.end), keep = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.key : '';
    const [over, work] = moving ? [`<p class="caption" id="caption"></p><button class="btn small skip" data-act="${ui.beat ? 'beatSkip' : 'endSkip'}" data-key="skip">${C.skip}</button>`, ''] : debrief ? ['', PAGE.debrief()] : step ? STEP[S.step]() : ['', PAGE[S.phase]()];
    b.dataset.page = page; b.dataset.view = moving ? 'full' : step ? 'band' : 'front'; b.classList.toggle('busy', !!ui.busy);
    hud(); $('#over').innerHTML = over + (ui.line ? `<p class="caption mid">${ui.line}</p>` : ''); $('#work').innerHTML = work; fit(); paint();
    const f = focus ? $('h1[tabindex]') || $('#work .btn') : keep && $(`[data-key="${keep}"]`); if (f) f.focus({preventScroll: true});
  }
  // The framed picture takes the height that the work leaves over. Inside one step it may give way to a longer page, but it never jumps back.
  let fitted = {key: '', px: 0};
  function fit() {
    if (document.body.dataset.view !== 'band') return;
    const key = [document.body.dataset.page, ui.reveal, E.done(S, S.step), innerWidth, innerHeight, document.body.classList.contains('director-open')].join(), h = Math.ceil($('#work').getBoundingClientRect().height), px = fitted.key === key ? Math.max(fitted.px, h) : h;
    if (fitted.key !== key || fitted.px !== px) { fitted = {key, px}; document.documentElement.style.setProperty('--work', px + 'px'); }
  }
  // One page gives way to the next while the picture stays: it grows, shrinks or simply travels.
  function glide(change) {
    const go = () => { const was = $('#over').innerHTML; change(); render(true); window.scrollTo(0, 0); document.documentElement.classList.toggle('same-words', $('#over').innerHTML === was); };
    if (!document.startViewTransition || reduced() || document.hidden) return go();
    try { const v = document.startViewTransition(go); v.ready.catch(() => {}); v.finished.catch(() => {}); } catch (e) { go(); }
  }
  const status = (text, good) => { ui.msg = text ? {text, good} : null; const el = $('#status'); if (el) { el.textContent = text || ''; el.classList.toggle('good', !!good); fit(); } if (text) live(text); };

  // ---------- from one place to the next ----------
  // Somebody speaks over the picture. A line may bring its own thing to look at, and it stays for as long as it takes to read.
  function say(line, who) { const b = $('#caption'); if (b) { b.classList.remove('in'); void b.offsetWidth; b.innerHTML = `${who ? `<b>${C.PEOPLE[who].name}</b> ` : ''}${line}`; b.classList.add('in'); } live(line); return Math.max(2700, 1300 + line.length * 52); }
  const sail = q => (q.see ? boat(q.see, {dawn: S.mode === 'practice' ? 0.85 : 0.12 + hour() * 0.7}) : null);
  function beat(step) {
    const B = C.beats[step], first = B && !S.beats.includes(step); if (first) S.beats.push(step);
    if (!first) return glide(() => { ui.beat = ui.scene = null; });
    glide(() => { ui.beat = {step}; ui.scene = sail(B[0]); }); let i = 0;
    const next = () => {
      if (i >= B.length) return endBeat(); const q = B[i], before = B[i - 1]; i++;
      // back from the ferry the camera stands where the room is seen whole, and walks to the work from there
      if (before && q.see !== before.see) { if (q.see) { ui.scene = sail(q); paint(); } else { ui.scene = null; paint({place: 'desk', instant: true}); later(() => paint(), 700); } }
      later(next, say(q.line, q.who));
    };
    later(next, reduced() ? 0 : 500);
  }
  function endBeat() { drop(); cue('settle'); glide(() => { ui.beat = ui.scene = null; }); }
  function go(step) {
    if (S.phase !== 'play' || S.step === step || !E.reach(S, step) || ui.busy) return;
    drop(); S.step = step; ui = blank(); save(true); beat(step);
  }

  // Something is at work: the controls rest until it is done. What it found is already saved, so a reload loses nothing.
  function work(name, ms, then) { ui.busy = name; later(() => { ui.busy = ''; then(); }, reduced() ? Math.min(ms, 500) : ms); }

  // ---------- what the controls do ----------
  const ACT = {
    // before the clock
    take() { if (S.phase !== 'ready') return; SOUND.start(); S.phase = 'play'; S.startedAt = Date.now(); S.deadline = S.mode === 'scored' ? Date.now() + S.left * 1000 : null; told = {}; ui = blank(); save(true); beat('store'); },
    beatSkip: endBeat,
    go(d) { go(d.v); },
    room(d) { if (+d.i < E.STAGE[S.step]) DRAWER.open('found', +d.i); },

    // 1. storage
    job(d) { if (S.store.passed) return; const n = +d.n; ui.sel = ui.sel === n ? null : n; SOUND.cue('touch'); render(); },
    stop(d) { if (ui.sel == null) return status(C.store.move); place(ui.sel, +d.g); },
    limit(d) { S.store.limit = +d.v; edited(); }, request(d) { S.store.request = +d.v; edited(); },
    testStore() {
      const s = S.store, why = E.storeProblem(s); if (why === 'open') return status(C.store.open);
      s.tests.push({place: {...s.place}, limit: s.limit, request: s.request, why}); note('store', {why}); s.passed = !why; save(true); ui.sel = null; SOUND.cue('fill');
      if (why) return status(C.store.wrong[why]);
      ui.msg = {text: C.store.testing, good: true}; work('store', 3400, () => { ui.msg = null; glide(() => { ui.reveal = true; }); }); render();
    },
    small() { S.store.small = true; note('small', {}); save(true); render(); status(C.store.smallSaid); },
    big() { ui.reveal = false; go('recipe'); },
    recipe(d) { S.store.recipe = d.v; SOUND.cue('touch'); edited(); },
    prepare() {
      const s = S.store; if (s.prepared) return; if (!s.recipe) return status(C.recipe.open);
      s.tries.push(s.recipe); note('recipe', {k: s.recipe}); s.prepared = s.recipe === E.STORE.recipe; save(true); SOUND.cue('relay');
      if (!s.prepared) return status(C.recipe.wrong[s.recipe]); glide(() => { ui.msg = null; });
    },

    // 2. the phase bridge
    guess(d) { S.bridge.guess[d.l] = d.v === '1'; SOUND.cue('touch'); edited(); },
    show() { const g = S.bridge.guess; if (E.BRIDGE.ask.some(i => g[E.BRIDGE.links[i]] == null)) return status(C.predict.open); S.bridge.shown = true; note('predict', {guess: {...g}}); save(true); sweep(2, 900, () => {}); },
    replay() { if (S.bridge.replayed) return; S.bridge.replayed = true; save(); sweep(2, 900, () => {}); },
    flip(d) {
      const b = S.bridge, i = +d.i, v = +d.v; if (b.passed || ui.busy || b.flips[i] === v) return;
      b.flips[i] = v; b.stale = b.tests.length > 0; SOUND.cue('lever'); save(); ui.msg = b.stale ? {text: C.bridge.stale} : null; render();
    },
    testBridge() {
      const b = S.bridge, why = E.bridgeProblem(b.flips); if (why === 'open') return status(C.bridge.open);
      const r = E.bridge(b.flips); b.tests.push({flips: [...b.flips], bright: r.bright, house: r.house, agree: r.agree}); b.stale = false; b.passed = !why; note('bridge', {agree: r.agree, house: r.house}); save(true);
      ui.msg = {text: C.bridge.testing, good: true}; sweep(6, 350, () => { if (why) status(C.bridge.wrong[why]); else glide(() => { ui.msg = null; }); });
    },

    // 3. the missing contrast
    seeY() { see('y'); }, seeP() { see('p'); },
    overlay() { S.contrast.overlay = !S.contrast.overlay; save(); render(); },
    part(d) { ui.open = ui.open === d.k ? '' : d.k; render(); },
    say(d) { const c = S.contrast; c[d.k] = d.v; ui.open = ['fault', 'evidence', 'action'].find(k => !c[k]) || d.k; ui.log = false; SOUND.cue('touch'); edited(); const n = $(`[data-key="part${ui.open}"]`); if (n) n.focus({preventScroll: true}); },
    commit() {
      const c = S.contrast, T = C.explain, why = E.caseProblem(c); if (why === 'open') return status(T.open);
      const now = {fault: c.fault, evidence: c.evidence, action: c.action}, was = c.tries[c.tries.length - 1]; if (was && JSON.stringify(was) === JSON.stringify(now)) return status(T.same);
      c.tries.push(now); note('explain', now); c.isolated = !why; save(true);
      if (!why) { SOUND.cue('relay'); ui.line = C.during.isolate; ui.msg = null; work('relay', 2600, () => { S.step = 'fresh'; save(true); glide(() => { ui = blank(); }); }); return render(); }
      // The crew sees what the machine did with its repair. It is not told which part of the explanation to change.
      const did = c.action === 'retune' ? T.retune : c.action === 'cool' ? T.cool : ''; const text = `${did} ${T.wrong}`.trim(); ui.open = '-'; ui.msg = {text}; live(text); if (c.action === 'cool') glide(() => { ui.log = true; }); else { ui.log = false; render(); }
    },
    again() { const c = S.contrast; if (c.prepared) return; c.prepared = true; note('prepare', {}); save(true); SOUND.cue('relay'); ui.msg = null; render(); },
    freshTest() {
      const c = S.contrast; if (!c.prepared) return status(C.fresh.open); if (!E.freshOK(c)) return;
      c.passed = true; note('fresh', {}); save(true); ui.msg = {text: C.fresh.testing, good: true}; work('fresh', 2600, () => { SOUND.cue('paper'); glide(() => { ui.msg = null; }); }); render();
    },

    // 4. the last run
    runR17() {
      if (S.report.run || !E.reach(S, 'run')) return; S.report.run = true; note('run', {}); save(true); ui.line = C.during.run; cue('montage'); for (let i = 0; i < 5; i++) later(() => SOUND.cue('shot'), i * 500);
      work('run', 3600, () => { SOUND.cue('paper'); go('count'); }); render();
    },
    less(d) { count(+d.i, -1); }, more(d) { count(+d.i, 1); }, look(d) { LOOK(+d.i); },
    booking(d) { S.report.booking = d.v; SOUND.cue('touch'); edited(); },
    sign() {
      if (S.phase !== 'play' || S.report.signed) return; const r = S.report, why = E.reportProblem(r), now = Date.now(), l = E.secondsLeft(S, now); if (why === 'open') return status(C.count.open); if (timed() && l <= 0) return timeout();
      r.tries.push({counts: [...r.counts], booking: r.booking}); note('sign', {ok: !why}); if (why) { save(true); return status(C.count.wrong[why]); }
      r.signed = true; if (S.mode === 'scored') { S.usedAtSign = E.LIMIT - l; S.left = l; S.deadline = null; } drop(); S.phase = 'success'; save(true); SOUND.cue('paper'); ENDING.play('success');
    },

    // the end
    endSkip() { ENDING.stop(); },
    practice() { if (S.phase !== 'timeout') return; S.phase = 'play'; S.mode = 'practice'; S.deadline = null; ui = blank(); save(true); glide(() => {}); },
    closeSession() { S.closed = true; save(); glide(() => {}); },
    debrief() { glide(() => { ui.page = 'debrief'; ui.card = 0; }); }, card(d) { glide(() => { ui.card = +d.i; }); }, back() { glide(() => { ui.page = ''; }); },
    printOut() { DRAWER.print(); },
    // the bar
    hint() { HINT.open(); }, evidence() { DRAWER.open(); }, host() { HOST.open(); }
  };
  const edited = () => { ui.msg = null; save(); render(); };
  function place(n, g) { const s = S.store; if (s.passed || ui.busy) return; if (g) s.place[n] = g; else delete s.place[n]; ui.sel = null; SOUND.cue('touch'); edited(); const b = $(`[data-key="job${n}"]`); if (b) b.focus({preventScroll: true}); }
  function count(i, by) { const r = S.report, v = r.counts[i]; r.counts[i] = Math.max(0, Math.min(E.GAPS, v == null ? (by > 0 ? 1 : 0) : v + by)); SOUND.cue('touch'); edited(); }
  function see(k) { const c = S.contrast; if (c.seen.includes(k)) return; c.seen.push(k); note('measure', {k}); save(true); ui.flash = k; SOUND.cue('port'); render(); status(C.measure.took, true); later(() => { ui.flash = ''; }, 1500); }
  function sweep(n, ms, then) { ui.sweep = -1; ui.busy = 'sweep'; const one = i => { ui.sweep = i; SOUND.cue('port'); render(); if (i < n - 1) later(() => one(i + 1), ms); else later(() => { ui.sweep = null; ui.busy = ''; ui.msg = null; render(); then(); }, ms + 350); }; render(); later(() => one(0), 250); }

  // ---------- the two endings ----------
  const REPORT = () => [`R17   ${E.TOTAL} of ${E.OUT_OF}`, `${C.count.bookings.alternating} recommended`], DAWN = () => ({place: 'end', dawn: 1, lit: 1, ferry: 0.95, strip: REPORT()});
  const ENDING = {
    play(kind) {
      const q = reduced() ? 0.7 : 1, at = (s, fn) => later(fn, s * 1000 * q), set = p => { ui.scene = p; ui.end++; paint(); };
      if (kind === 'timeout') { const T = C.timeout; glide(() => { ui = blank(); ui.end = 1; ui.scene = boat('dock'); }); SOUND.cue('horn'); at(0.9, () => say(T.lines[0], T.who)); at(4.8, () => { set(boat('face')); say(T.lines[1], T.who); }); at(8.8, ENDING.stop); return; }
      // the strip goes into the crystal, the count goes onto the label, she looks up, and the sun reaches the pencil mark
      const T = C.ending, room = {...picture(), prepared: true, recipe: 'plus', isolated: true, dawn: 0.8, ferry: 0.9, strip: REPORT()};
      glide(() => { ui = blank(); ui.end = 1; ui.scene = {...room, place: 'reader', lit: 0}; }); at(1.7, () => { SOUND.cue('glow'); set({...room, place: 'reader', lit: 1}); });
      at(4.8, () => { set(boat('label', {dawn: 0.9, words: `${E.TOTAL} of ${E.OUT_OF}`})); SOUND.cue('pencil'); say(T.lines[0], T.who); }); at(11, () => { set(boat('face', {smile: 1})); say(T.lines[1], T.who); });
      at(15.4, () => { set({...room, place: 'sill', lit: 1}); say(T.caption); }); at(16, () => set({...room, place: 'sill', lit: 1, dawn: 1})); at(20, ENDING.stop);
    },
    stop() { if (!ui.end) return; drop(); glide(() => { ui = blank(); ending(); }); }
  };
  // the picture that stays beside the last words
  const ending = () => { if (S.phase === 'success') ui.art = DAWN(); if (S.phase === 'timeout') ui.scene = boat('dock'); };
  function timeout() { if (S.phase !== 'play' || S.mode !== 'scored') return; S.left = 0; S.deadline = null; S.phase = 'timeout'; save(true); closeAll(); drop(); ENDING.play('timeout'); }
  const closeAll = () => $$('dialog[open]').forEach(d => { d.onclose = null; d.close(); });

  // ---------- one strip, as large as the screen allows ----------
  function LOOK(i) { const d = $('#modal'), T = C.count; d.innerHTML = `<div class="panel glass bigstrip"><h2>${T.strip(E.PAIRS[i])}</h2>${D.strip(E.SHOTS[i], {label: T.text(E.SHOTS[i])})}<div class="front-act"><button class="btn primary" data-x="close">${C.close}</button></div></div>`; d.onclick = e => { if (e.target.closest('[data-x]') || e.target === d) d.close(); }; d.onclose = null; d.showModal(); }

  // ---------- hints: they follow the step, cost nothing, and end in a report on how far the crew has come ----------
  const HINT = {
    warning(w) { const W = C.hints.warn; switch (w.w) { case 'sizes': return W.sizes(w.n, w.given); case 'recipe': return W.recipe[w.k]; case 'link': return W.link(E.BRIDGE.links[w.i], w.n); case 'case': return W.case[w.v]; case 'row': return W.row(E.PAIRS[w.i], w.way); default: return W[w.w](); } },
    entry(h, def) {
      const U = C.hints.ui, when = `<p class="fine">${h.left == null ? U.late : U.when(mmss(h.left))}</p>`;
      if (h.kind === 'tier') return `<li>${def.tiers[h.tier]}</li>`;
      if (h.kind === 'warn') return `<li class="hint-warn"><p class="warn-line">${h.text}</p><p>${h.clue}</p>${when}</li>`;
      return `<li class="hint-progress"><p class="progress-head">${U.progressHead}</p><p>${h.text}</p>${when}</li>`;
    },
    open() {
      const st = E.hintStep(S), U = C.hints.ui, def = C.hints.steps[st], d = $('#modal'); let body, button = ''; idle(false); if (S.freshAt) S.freshAt = Date.now();
      if (!def) body = `<p>${st === 'next' ? U.next : U.over}</p>`;
      else { const seen = S.hintLog.filter(h => h.type === st), n = S.hints[st] || 0, spent = n >= def.tiers.length; body = (seen.length ? `<ol class="hint-list">${seen.map(h => HINT.entry(h, def)).join('')}</ol>` : `<p>${U.intro}</p>`) + (spent ? `<p class="fine hint-spent">${U.spent}</p>` : ''); button = `<button class="btn primary" data-x="take">${spent ? U.whereNow : seen.length ? U.another : U.take}</button>`; }
      d.innerHTML = `<div class="panel glass hint-panel"><h2>${U.title}</h2>${def ? `<p class="hint-step"><span class="fine">${U.step}</span><strong>${def.name}</strong></p>` : ''}${body}<div class="front-act">${button}<button class="btn" data-x="close">${U.back}</button></div></div>`;
      d.onclick = e => { const b = e.target.closest('[data-x]'); if (b) { if (b.dataset.x === 'take') HINT.take(); else d.close(); } }; d.onclose = null; if (!d.open) d.showModal(); const l = d.querySelector('.hint-list > li:last-child'); if (l) l.scrollIntoView({block: 'nearest'}); const b = d.querySelector('.btn'); if (b) b.focus({preventScroll: true});
    },
    // First a wrong answer that the crew has tested and left standing. Then the next hint for the step. Then the report.
    take() {
      const st = E.hintStep(S), def = C.hints.steps[st]; if (!def) return; const w = E.firstWrong(S), n = S.hints[st] || 0, h = {type: st, left: S.mode === 'scored' ? Math.round(left()) : null}, [text, clue] = w ? HINT.warning(w) : [], last = S.hintLog.filter(x => x.kind === 'warn').pop(), said = last && last.type === st && last.text === text;
      if (w && !said) Object.assign(h, {kind: 'warn', text, clue}); else if (n < def.tiers.length) { Object.assign(h, {kind: 'tier', tier: n}); S.hints[st] = n + 1; } else Object.assign(h, {kind: 'progress', text: C.hints.progress[st](E.progress(S)).filter(Boolean).join(' ')});
      S.hintLog.push(h); save(); HINT.open();
    }
  };

  // ---------- the evidence drawer: everything found, the papers, and what was said ----------
  const DRAWER = {
    tab: 'found', pair: 0, fold: 'I',
    open(tab, stage) { if (tab) DRAWER.tab = tab; const d = $('#drawer'); DRAWER.fold = ['I', 'II', 'III', 'IV'][Math.min(3, stage ?? E.STAGE[S.step])]; DRAWER.draw(); d.onclick = e => { if (e.target === d) return d.close(); const b = e.target.closest('[data-x]'); if (!b) return; const k = b.dataset.x; if (k === 'close') return d.close(); if (k === 'print') return DRAWER.print(); DRAWER[k] = k === 'pair' ? +b.dataset.v : b.dataset.v; DRAWER.draw(); const f = d.querySelector(`[data-x="${k}"][data-v="${b.dataset.v}"]`); if (f) f.focus(); }; if (!d.open) d.showModal(); if (stage != null) { const s = d.querySelector(`[data-stage="${stage}"]`); if (s) s.scrollIntoView(); } },
    draw() {
      const T = C.evidence, t = DRAWER.tab; $('#drawer').innerHTML = `<div class="drawer glass"><div class="dhead"><h2>${T.title}</h2><button class="btn small" data-x="close">${T.close}</button></div><div class="tabs-row" role="group">${Object.entries(T.tabs).map(([k, n]) => `<button class="tab${k === t ? ' on' : ''}" data-x="tab" data-v="${k}" aria-pressed="${k === t}">${n}</button>`).join('')}</div><div class="scroll">${t === 'found' ? DRAWER.found() || `<p>${T.none}</p>` : t === 'papers' ? DRAWER.papers() : DRAWER.said()}</div></div>`;
    },
    found() {
      const T = C.evidence, H = T.headings, s = S.store, b = S.bridge, c = S.contrast, r = S.report, R = C.measure.rows, out = [], box = (stage, h, body) => out.push(`<section data-stage="${stage}"><h3>${h}</h3>${body}</section>`), L = E.TRACE;
      if (s.tests.length) box(0, H.store, (s.passed ? D.receipt({job: C.store.job, spills: C.store.spills, line: C.store.line}, 700) + `<p>${C.store.foundText}</p>` : '') + `<p class="fine">${T.tries(s.tests.length)}</p>`);
      if (s.small) box(0, H.small, `<p>${T.smallText}</p>`); if (s.prepared) box(0, H.recipe, `<p>${T.recipeText}</p>`);
      if (b.tests.length) box(1, H.bridge, b.tests.slice().reverse().map((t, i) => `<div class="try"><p class="fine">${b.tests.length - i}. ${T.bridgeText(t.agree, t.house)}</p><table class="reads small"><tr>${E.BRIDGE.links.map((l, k) => `<td>${l}</td>`).join('')}</tr><tr>${t.bright.map(v => `<td>${D.port(v)}<span>${v ? C.bridge.bright : C.bridge.dark}</span></td>`).join('')}</tr></table></div>`).join(''));
      if (E.STAGE[S.step] >= 2) { const rows = [{k: 'x', name: R.x, v: L.live.x}]; if (c.seen.includes('y')) rows.push({k: 'y', name: R.y, v: L.live.y}); if (c.seen.includes('p')) rows.push({k: 'p', name: R.p, v: L.live.p}); if (c.passed) for (const k of ['x', 'y', 'p']) rows.push({k, name: T.fresh(R[k]), v: L.fresh[k]}); box(2, H.contrast, D.table(rows, C.measure.axis)); }
      if (c.isolated) box(2, H.repair, `<p>${T.repairText}</p>`);
      if (r.run) box(3, H.report, `<div class="shots quiet">${E.SHOTS.map((x, i) => `<div class="shot"><strong class="who">${E.PAIRS[i]}</strong>${D.strip(x, {label: C.count.text(x)})}<output>${r.counts[i] ?? ''}</output></div>`).join('')}</div>${r.signed ? `<p>${C.ending.strip(E.TOTAL, E.OUT_OF, C.count.bookings.alternating)}</p>` : ''}`);
      return out.join('');
    },
    papers() {
      const T = C.evidence, P = C.packets, p = E.PAIRS[DRAWER.pair], v = P.pairs[p], top = S.phase === 'play' ? E.STAGE[S.step] : 3, F = ['I', 'II', 'III', 'IV'], f = DRAWER.fold, line = t => `<p>${t}</p>`;
      const body = {I: () => P.I(v.job).map(line).join('') + `<p class="sizes">${E.STORE.sizes.map(g => `<span>${g}</span>`).join('')}</p>`, II: () => P.II(v.signal, v.link, v.target).map(line).join('') + D.ring(v.link), III: () => `<p class="note">${v.note}</p>` + P.III.map(line).join(''), IV: () => P.IV.map(line).join('') + D.strip(P.practice[0].replace(/ /g, '')) + line(P.practice[1])}[f]();
      return `<p class="fine">${T.papersNote}</p><div class="tabs-row">${E.PAIRS.map((q, i) => `<button class="tab${i === DRAWER.pair ? ' on' : ''}" data-x="pair" data-v="${i}">${T.pair(q)}</button>`).join('')}</div><div class="tabs-row">${F.map((q, i) => `<button class="tab${q === f ? ' on' : ''}" data-x="fold" data-v="${q}" ${i > top ? 'disabled' : ''}>${T.fold(q)}</button>`).join('')}</div><article class="sheet leaf"><h2>${P.folds[f].title}</h2>${body}</article>`;
    },
    said() { const line = (w, t) => `<p><b>${C.PEOPLE[w].name}</b> ${t}</p>`; return letter(C.ready) + E.STEPS.filter(k => S.beats.includes(k)).map(k => C.beats[k].map(q => line(q.who, q.line)).join('')).join('') + (S.report.signed ? C.ending.lines.map(l => line('nok', l)).join('') : ''); },
    print() { const r = S.report; $('#print').innerHTML = `<h1>${C.title}</h1><p>${C.subtitle}</p>${r.signed ? `<h2>${C.ending.strip(E.TOTAL, E.OUT_OF, C.count.bookings.alternating)}</h2>` : ''}<p>${S.mode === 'scored' && S.usedAtSign != null ? `${C.debrief.stats.time} ${mmss(S.usedAtSign)}` : C.hud[S.mode === 'rehearsal' ? 'rehearsal' : 'practice']}</p>${DRAWER.found()}<p>${C.debrief.contract}</p>`; window.print(); }
  };

  // ---------- the facilitator's menu ----------
  const HOST = {
    open() {
      const T = C.host, d = $('#modal'), P = SOUND.pref, tog = (k, n) => `<button class="switch-row" data-x="pref" data-k="${k}" aria-pressed="${P[k]}"><span>${n}</span><strong>${P[k] ? T.on : T.off}</strong></button>`, on = E.running(S), clock = timed();
      d.innerHTML = `<div class="panel glass host"><h2>${T.title}</h2><p class="host-state"><strong>${!clock ? T.idle : on ? T.running : T.paused}</strong>${clock ? `<span>${mmss(left())}</span>` : ''}</p>${clock && !on ? `<p class="fine">${T.pausedText}</p>` : ''}${storeOK ? '' : `<p class="warn-line">${T.noStore}</p>`}
        <div class="toggles">${tog('master', T.master)}${tog('room', T.room)}</div>
        <div class="front-act"><button class="btn" data-x="save">${T.save}</button><button class="btn" data-x="load">${T.load}</button></div><p class="status" id="hstat"></p>
        <div class="front-act">${clock ? `<button class="btn primary" data-x="${on ? 'pause' : 'resume'}">${on ? T.pause : T.resume}</button>` : ''}<button class="btn ${clock ? '' : 'primary'}" data-x="close">${T.back}</button><button class="btn hold" data-x="hold"><i></i><span>${T.reset}</span></button></div></div>`;
      d.onclick = e => { const b = e.target.closest('[data-x]'); if (!b) return; const x = b.dataset.x; if (x === 'close') d.close(); if (x === 'pref') { SOUND.set(b.dataset.k, !P[b.dataset.k]); HOST.open(); d.querySelector(`[data-k="${b.dataset.k}"]`).focus(); } if (x === 'pause') { pause(); hud(); HOST.open(); } if (x === 'resume') { resume(); hud(); d.close(); } if (x === 'save') HOST.save(); if (x === 'load') HOST.load(); };
      const h = d.querySelector('.hold'); let id = 0; const go = e => { if (e.type === 'keydown' && (e.repeat || (e.key !== ' ' && e.key !== 'Enter'))) return; h.style.width = `${h.offsetWidth}px`; h.classList.add('on'); h.lastChild.textContent = T.keep; clearTimeout(id); id = setTimeout(HOST.sure, 2000); }, off = () => { clearTimeout(id); h.classList.remove('on'); h.lastChild.textContent = T.reset; }; for (const n of ['pointerdown', 'keydown']) h.addEventListener(n, go); for (const n of ['pointerup', 'pointerleave', 'pointercancel', 'keyup', 'blur']) h.addEventListener(n, off);
      d.onclose = null; if (!d.open) d.showModal();
    },
    sure() { const T = C.host, d = $('#modal'); d.innerHTML = `<div class="panel glass"><h2>${T.sure}</h2><div class="front-act"><button class="btn primary" data-x="no">${T.sureNo}</button><button class="btn" data-x="yes">${T.sureYes}</button></div></div>`; d.onclick = e => { const b = e.target.closest('[data-x]'); if (!b) return; d.close(); if (b.dataset.x === 'yes') reset(); }; d.querySelector('.btn').focus(); },
    save() { const o = JSON.stringify({game: 'decoherence', state: {...S, left: left(), deadline: null}}), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([o], {type: 'application/json'})); a.download = 'decoherence-checkpoint.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); },
    load() { const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json'; f.onchange = async () => { const t = await f.files[0].text(); if (restore(t)) { HOST.open(); $('#hstat').textContent = C.host.loaded; } else $('#hstat').textContent = C.host.badFile; }; f.click(); }
  };
  // A checkpoint always opens with the clock stopped, so nobody loses time while the room settles.
  function restore(text) { let o; try { o = JSON.parse(text); } catch (e) { return false; } const n = o && o.game === 'decoherence' && E.revive(o.state); if (!n) return false; drop(); n.deadline = null; S = n; settle(); save(); render(); return true; }
  function settle() { ui = blank(); told = {}; ending(); if (S.phase === 'play') { if (S.step === 'store' && S.store.passed) ui.reveal = true; if (S.step === 'explain' && S.contrast.isolated) S.step = 'fresh'; if (S.step === 'run' && S.report.run) S.step = 'count'; } }
  function reset() { drop(); closeAll(); SOUND.hush(); S = E.fresh(); ui = blank(); told = {}; $('#print').innerHTML = ''; DRAWER.tab = 'found'; DRAWER.pair = 0; if (art3d() && DC3D.active) DC3D.detach(); save(); render(); window.scrollTo(0, 0); }

  // ---------- pointer and keys ----------
  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled || (dragged && Date.now() - dragged < 250)) return; const f = ACT[b.dataset.act]; if (!f || (ui.busy && !['hint', 'evidence', 'host', 'endSkip', 'beatSkip', 'room'].includes(b.dataset.act))) return; SOUND.start(); f(b.dataset); });
  // a job tab may be dragged to its size, with a mouse or a finger
  let drag = null, dragged = 0;
  document.addEventListener('pointerdown', e => { const b = e.target.closest('.job'); if (b && !ui.busy && !S.store.passed && e.button === 0) drag = {n: +b.dataset.n, b, x: e.clientX, y: e.clientY, on: false, id: e.pointerId}; });
  document.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.on && Math.hypot(dx, dy) < 7) return; drag.on = true; drag.b.classList.add('drag'); drag.b.style.transform = `translate(${dx}px, ${dy}px)`; const t = stopAt(e); $$('.stop').forEach(s => s.classList.toggle('over', s === t)); });
  const stopAt = e => document.elementsFromPoint(e.clientX, e.clientY).map(x => x.closest && x.closest('[data-stop]')).find(Boolean);
  const letGo = e => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (!d.on) return; dragged = Date.now(); d.b.classList.remove('drag'); d.b.style.transform = ''; const t = e.type === 'pointerup' && stopAt(e); if (t) place(d.n, +t.dataset.stop || null); else render(); };
  document.addEventListener('pointerup', letGo); document.addEventListener('pointercancel', letGo);
  document.addEventListener('keydown', e => {
    if ($('dialog[open]')) return;
    if (e.key === 'Escape') { if (ui.end) ENDING.stop(); else if (ui.beat) endBeat(); return; }
    const b = document.activeElement; if (!b || !b.dataset || ui.busy) return;
    if (b.classList.contains('job') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); const Z = E.STORE.sizes, n = +b.dataset.n, at = Z.indexOf(S.store.place[n]), to = Math.max(-1, Math.min(Z.length - 1, at + (e.key === 'ArrowRight' ? 1 : -1))); place(n, to < 0 ? null : Z[to]); }
    if (b.closest('.stepper') && /^[0-7]$/.test(e.key)) { S.report.counts[+b.dataset.i] = +e.key; edited(); }
  });
  window.addEventListener('dc3d-lever', e => { const i = e.detail; if (S.phase === 'play' && S.step === 'bridge' && !S.bridge.passed && !ui.busy) ACT.flip({i, v: S.bridge.flips[i] === 1 ? 0 : 1}); });
  window.addEventListener('dc3d-failed', () => { stillKey = ''; paint(); }); window.addEventListener('dc3d-loaded', unstill);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  window.addEventListener('resize', () => { fit(); if (window.DC3D && DC3D.active) paint(); }); if (document.fonts) document.fonts.ready.then(fit);

  // ---------- open the page where the crew left it ----------
  S = load() || E.fresh(); settle(); if (E.running(S) && left() <= 0) { S.left = 0; S.deadline = null; S.phase = 'timeout'; settle(); } save(); render(); setInterval(() => tick(), 250);
  const wake = () => { awake = true; window.addEventListener('dc3d-loaded', () => setTimeout(() => DC3D.warm('ferry'), 400), {once: true}); paint(); }; const soon = () => requestAnimationFrame(() => setTimeout(wake, 60)); if (document.readyState === 'complete') soon(); else window.addEventListener('load', soon);
  return {get S() { return S; }, set S(v) { S = v; settle(); save(); render(); }, get ui() { return ui; }, E, C, ACT, HINT, DRAWER, HOST, ENDING, render, glide, save, go, beat, reset, restore, pause, resume, tick, left, mmss, timeout, drop, blank, set clock(v) { S.left = v; if (E.running(S)) S.deadline = Date.now() + v * 1000; told = {}; save(); tick(); }};
})();
