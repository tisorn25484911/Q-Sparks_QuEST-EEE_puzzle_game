// The Lost City, edition 3.1: scenes, state and interaction.
'use strict';
const GAME = (() => {
  const FL = window.FLAGS || {inspect: false};
  const C = CONTENT, E = ENGINE, D = DRAW, M = DATA.molecules, AR = DATA.archive;
  const SLOT = 'lost-city-31-' + (FL.inspect ? 'inspector' : 'player');
  const SHIFT = 3600, OPT_COST = 5, HINT_COST = 120, PULL_COST = 15, PIN_COST = 15, GATE_COST = 15, PREP_COST = 15, LOOK_COST = 5, SEAL_COST = 10, CONFIRM_AT = 120;
  const rand = () => (typeof window.__rng === 'function' ? window.__rng() : Math.random());
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const gu = D.gu;
  const params = new URLSearchParams(location.search);
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function fresh() {
    return {v: 7, clock: SHIFT, scene: 'dispatch', started: false, done: false, remaining: SHIFT, last: Date.now(), paused: false,
      penalty: 0, hints: {}, hintCount: 0, hintLog: [], overruns: [], tray: 0, fw: ['', '', '', ''], cpl: M.map(() => Array(6).fill(null)),
      svc: ['', '', '', ''], qubits: [8, 8, 8, 8], runs: [0, 0, 0, 0], optLog: [[], [], [], []], certs: {}, dials: ['', '', '', ''], pulls: 0, gate: false,
      qpe: false, lamps: [0, 0, 0, 0, 0, 0], gateTries: 0, prep: [null, null, null, null], trial: ['', '', '', ''], prepTries: 0,
      arch: {in: {a: '', b: '', c: ['', '', ''], d: ['', '', '', '']}, woke: false, sized: false, reg: E.ARC.register.min, turns: E.ARC.turns.min, samples: E.ARC.samples.min}, searches: 0, slip: null,
      shift: {seen: false, view: '', pick: [], flip: {c: false, d: false}, fault: '', refused: [], owed: 0, restored: false, trials: [], run: null, farewell: false, time: 0},
      notebook: {}, lit: false, pin: '', presses: 0, finished: null, hall: {seen: false, focus: null, survey: false},
      seal: {looks: [], tried: '', broken: false, strike: [], box: false},
      assist: params.has('assist'), answers: false, frozen: false};
  }
  // A mission saved by an earlier build opens in this one. Fields it did not have take their starting values, and the clock
  // gains, once, the minutes the mission has gained. At Grover's machine a crew keeps what it had set and the estimates it had paid
  // for; settings nobody had touched start where they start now. A run that was paid for keeps its samples, however many.
  function revive(v) {
    const n = fresh(), was = v.arch || {};
    if (!v.shift && was.in) Object.assign(was.in, n.arch.in, {a: was.in.a, b: was.in.b});
    if (was.samples === undefined) {
      const old = (v.shift && v.shift.trials) || [], e = was.edit || {};
      if (!old.length && !e.reg && !e.turns) Object.assign(was, {reg: n.arch.reg, turns: n.arch.turns});
      if (v.shift) Object.assign(v.shift, {trials: old.filter(t => t.kind === 'test').map((t, i) => ({id: i + 1, kind: 'test', reg: t.reg, turns: t.turns, angle: t.angle})), rows: !!v.shift.restored});
    }
    was.samples = Math.min(was.samples || n.arch.samples, E.ARC.samples.max); delete was.edit;
    if (v.clock !== SHIFT) { if (!v.done) v.remaining += SHIFT - (v.clock || 2700); v.clock = SHIFT; }
    for (const k of ['arch', 'shift', 'hall', 'seal']) v[k] = Object.assign(n[k], v[k]);
    // The parts of the reconstruction used to be judged one by one. What the crew had chosen stays, and its next mistake is its first.
    // A run that waits to be read gets its shelf labels, which used to be nobody's business but the machine's.
    for (const k of ['tried', 'fits', 'pairs', 'conflict', 'tries', 'rows']) delete v.shift[k];
    if (v.shift.run && !v.shift.run.seen) { Object.assign(v.shift.run, E.labelled(v.shift.run, rand)); delete v.shift.run.u; }
    if (v.slip && !v.slip.ok) v.slip = null;
    if (v.seal.box || v.seal.broken) v.hall.survey = true;
    if (v.hall.focus && !(v.hall.focus in C.chamber.scan.pieces)) v.hall.focus = null;
    v.hintLog = (v.hintLog || []).filter(h => h.kind !== 'clear' && (h.kind === 'warn' || C.hints.steps[h.type]));
    return Object.assign(n, v);
  }
  let S = fresh();
  try { const v = JSON.parse(localStorage.getItem(SLOT)); if (v && v.v === 7) S = revive(v); } catch (e) { /* storage unavailable */ }
  let lastSave = 0;
  // A tab that hears another one save must not write its old state over the crew's progress on a clock tick or when it closes.
  // A move made here takes the lead again, just as it does in the two Cabinets.
  function save(force, alone) { if (alone && save.idle) return; if (!alone) save.idle = false; const t = Date.now(); if (!force && t - lastSave < 2000) return; lastSave = t; try { localStorage.setItem(SLOT, JSON.stringify(S)); } catch (e) { /* ignore */ } }
  window.addEventListener('storage', e => { if (e.key === SLOT) save.idle = true; });

  // ---------- small pieces ----------
  const icon = {
    cross: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    lock: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    check: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.1a.6.6 0 0 1 .9-.5l7.4 4.9a.6.6 0 0 1 0 1l-7.4 4.9a.6.6 0 0 1-.9-.5z" fill="currentColor"/></svg>',
    turn: '<svg viewBox="0 0 16 16" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.6 8.8A5.5 5.5 0 0 1 12 4.3l1.3 1.3"/><path d="M13.6 2.4v3.3h-3.3"/><path d="M13.4 7.2A5.5 5.5 0 0 1 4 11.7l-1.3-1.3"/><path d="M2.4 13.6v-3.3h3.3"/></g></svg>',
    solid: '<svg viewBox="0 0 34 8" aria-hidden="true"><path d="M2 4H32" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/></svg>',
    broken: '<svg viewBox="0 0 34 8" aria-hidden="true"><path d="M2 4H32" stroke="currentColor" stroke-width="3.2" stroke-dasharray="4.5 4"/></svg>'
  };
  const ans = t => `<span class="answer">${esc(t)}</span>`;
  const fwName = id => (M.find(g => g.id === id) || {}).name || '';
  const mmss = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  function clockHTML(sec) {
    const over = sec < 0, t = Math.ceil(Math.abs(sec)), m = String(Math.floor(t / 60)).padStart(2, '0'), s = String(t % 60).padStart(2, '0');
    return (over ? '<span class="over-label">Overtime</span>' : '') + [...m].map(d => `<span class="d">${d}</span>`).join('') + '<span class="colon">:</span>' + [...s].map(d => `<span class="d">${d}</span>`).join('');
  }
  function status(id, text, good) { const el = $('#' + id); if (!el) return; el.textContent = text; el.classList.toggle('good', !!good); }
  function penalise(sec) {
    S.remaining -= sec; S.penalty += sec;
    if (sec < 1) { tick(); return; }
    const tools = $('.tools'); if (!tools) return;
    const f = document.createElement('span'); f.className = 'flash'; f.textContent = `+${mmss(sec)}`; tools.appendChild(f);
    setTimeout(() => f.remove(), 2600);
    tick();
  }
  // ---------- time as a resource ----------
  // Every run or hint that uses mission time says so in red before it starts. When it would carry the clock past zero it
  // shows a larger warning and still goes ahead; the final report lists it. Cost lines carry their cost and kind, so the
  // clock keeps them current as time runs down.
  function costHTML(kind, sec) {
    const T = C.time, l = S.remaining;
    if (sec < 1) return `<span class="cost-free">${T.free}</span>`;
    return `<span class="cost-warn">${T[kind](sec, l)}</span>` + (l - sec < 0 ? `<span class="overrun"><strong class="overrun-title">${T.overTitle}</strong><span class="overrun-text">${T.over(sec, l)}</span></span>` : '');
  }
  function costLine(kind, sec, id) {
    const h = costHTML(kind, sec);
    return `<div class="cost-line"${id ? ` id="${id}"` : ''} data-kind="${kind}" data-cost="${sec}">${h}</div>`;
  }
  function setCost(el, sec, text) {
    if (!el) return;
    el.dataset.cost = text == null ? String(sec) : '';
    const h = text == null ? costHTML(el.dataset.kind, sec) : `<span class="fine">${text}</span>`;
    if (el._h !== h) { el.innerHTML = h; el._h = h; }
  }
  const refreshCosts = () => $$('.cost-line').forEach(el => { if (el.dataset.cost !== '') setCost(el, +el.dataset.cost); });
  function noteOverrun(what, sec) { if (sec >= 1 && S.remaining - sec < 0) S.overruns.push({what, cost: Math.round(sec), left: Math.round(S.remaining)}); }
  // Long runs, and any run that would carry the clock past zero, ask first; the crew can still go ahead.
  function confirmRun(what, sec, go) { if (sec >= CONFIRM_AT || (sec >= 1 && S.remaining - sec < 0)) CONFIRM.ask(what, sec, go); else go(); }
  // What a price would take from the time that is left, in the whole seconds the clock shows. key is the size of the bite.
  const onClock = () => (S.remaining >= 0 ? Math.ceil(S.remaining) : -Math.ceil(-S.remaining));
  function stake(sec) {
    const l = onClock(), after = l - sec, share = l > 0 ? sec / l : 1;
    return {left: l, after, share: Math.min(1, share), key: l <= 0 || after < 0 ? 'over' : !after ? 'all' : share >= 0.5 ? 'half' : share >= 0.25 ? 'quarter' : share >= 0.1 ? 'part' : 'low'};
  }
  // Grover's machine and the probability estimator also ask before a crew spends half of what it has left. also is a second thing the
  // crew should know before it goes ahead; it stands in the same window.
  function confirmStake(what, sec, go, also) { if (also || sec >= CONFIRM_AT || ['half', 'all', 'over'].includes(stake(sec).key)) CONFIRM.ask(what, sec, go, {live: true, also}); else go(); }
  // The door opens only once the archive has returned the maker's record.
  const open = scene => FL.inspect || scene === 'dispatch' || (scene === 'lab' && S.started) || (scene === 'chamber' && S.gate) || (scene === 'shift' && S.gate && S.seal.broken) || (scene === 'door' && S.gate && !!(S.slip && S.slip.ok)) || (scene === 'dawn' && S.done);

  // ---------- HUD ----------
  function hud() {
    const brand = `<div class="brand"><span class="badge"><img src="__LOGO__" alt="QuEST at EEE"></span><span class="brand-name">${C.title}</span></div>`;
    if (!S.started && !FL.inspect) return brand;
    const rooms = [['lab', 'Laboratory'], ['chamber', 'Hall of signs'], ['shift', C.shift.title], ['door', 'Inner door']];
    return brand + `<nav class="rooms" aria-label="Rooms">${rooms.map(([id, name]) => `<button class="room${S.scene === id ? ' on' : ''}" data-go="${id}" ${open(id) ? '' : 'disabled'} ${S.scene === id ? 'aria-current="page"' : ''}>${open(id) ? '' : icon.lock}<span>${name}</span></button>`).join('')}</nav>` +
      `<div class="tools"><button class="tool" data-act="hint" data-key="hint">Hint<span class="cost">+${HINT_COST / 60} min</span></button><button class="tool" data-act="pause" data-key="pause">Pause</button><div class="clock" id="clock" role="timer" aria-label="Mission time remaining"></div></div>`;
  }


  // ---------- Art ----------
  // Earth from orbit at night: a ruined city, the scout ship and the repeating signal. Decorative; still under reduced motion.
  // Torn paper edges, the same on every visit: a ragged top for the night log scrap, a ragged left edge for the
  // page from the conservator's spiral notebook, and a finer one for the page ripped from the manual's binding.
  const TORN = (() => {
    let seed = 2077; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const edge = (n, amp, deep) => Array.from({length: n + 1}, (_, i) => [i / n * 100, (r() < deep ? amp * 0.9 : 0) + r() * amp]);
    const top = edge(64, 6, .14).map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(1)}px`);
    const side = (n, amp, deep) => edge(n, amp, deep).map(([y, x]) => `${x.toFixed(1)}px ${y.toFixed(2)}%`);
    return {top: `polygon(${top.join(',')},100% 100%,0 100%)`, left: `polygon(${side(48, 6, .1).join(',')},100% 100%,100% 0)`,
      binding: `polygon(${side(96, 3.2, .06).join(',')},100% 100%,100% 0)`};
  })();
  const TILT = [-0.45, 0.3, -0.2, 0.4, -0.3];
  // The receiver's signal bars on the dispatch.
  const SIGNAL = '<svg class="tx-sig" viewBox="0 0 20 16" aria-hidden="true"><rect x="1" y="11" width="3" height="4" rx="1"/><rect x="6" y="8" width="3" height="7" rx="1"/><rect x="11" y="5" width="3" height="10" rx="1"/><rect class="faint" x="16" y="1" width="3" height="14" rx="1"/></svg>';
  // The marble doorway in the laboratory swings open when all four dials catch.
  const SUNG = `<circle r="34" fill="none"/>${Array.from({length: 16}, (_, k) => { const a = k * Math.PI / 8, r1 = 42, r2 = k % 2 ? 70 : 96; return `<path d="M${(r1 * Math.cos(a)).toFixed(1)} ${(r1 * Math.sin(a)).toFixed(1)}L${(r2 * Math.cos(a)).toFixed(1)} ${(r2 * Math.sin(a)).toFixed(1)}" stroke-width="${k % 2 ? 2.5 : 4}"/>`; }).join('')}`;
  const SUN = `<svg viewBox="-100 -100 200 200" aria-hidden="true"><g transform="translate(1.6 1.6)" stroke="#FFFFFF" stroke-opacity=".55" stroke-width="4" stroke-linecap="round">${SUNG}</g><g stroke="#4A5259" stroke-opacity=".7" stroke-width="4" stroke-linecap="round">${SUNG}</g></svg>`;
  function doorwayOpens() {
    if (reduced()) return;
    const o = document.createElement('div'); o.className = 'doorway'; o.setAttribute('aria-hidden', 'true');
    o.innerHTML = `<div class="dw-light"></div><div class="dw-leaf l"><div class="dw-sun">${SUN}</div></div><div class="dw-leaf r"><div class="dw-sun">${SUN}</div></div>`;
    document.body.appendChild(o); setTimeout(() => o.remove(), 3400);
  }
  // Pre-rendered art, filmed from the 3D scenes: capsule icons for the trays, and video of the laboratory and
  // the ending for browsers that cannot run the live 3D. Each file is turned into a blob URL once.
  const MEDIA = (() => {
    const M0 = typeof ART_MEDIA !== 'undefined' ? ART_MEDIA : {caps: {}};
    const urls = {}, vids = {};
    let current = null;
    const blob = key => {
      if (urls[key]) return urls[key];
      const src = key.startsWith('cap-') ? M0.caps[key.slice(4)] : key.startsWith('hallShot-') ? (M0.hallShots || {})[key.slice(9)] : key.startsWith('shiftShot-') ? (M0.shiftShots || {})[key.slice(10)] : M0[key];
      if (!src) return '';
      try {
        const [head, b64] = src.split(','), bin = atob(b64), u = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        urls[key] = URL.createObjectURL(new Blob([u], {type: head.slice(5).split(';')[0]}));
      } catch (e) { urls[key] = src; }
      return urls[key];
    };
    function video(kind) {
      if (vids[kind]) return vids[kind];
      const v = document.createElement('video');
      v.className = 'art-video'; v.muted = true; v.defaultMuted = true; v.playsInline = true; v.loop = kind !== 'finale'; v.preload = 'auto';
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.setAttribute('tabindex', '-1');
      v.poster = blob(kind + 'Poster'); v.src = blob(kind + 'Video');
      if (kind === 'finale') v.addEventListener('loadedmetadata', () => place(v));
      vids[kind] = v; return v;
    }
    // The ending film was shot on a 1360 by 500 frame; keep the stamp under its projector as the frame is cropped.
    function place(v) {
      const host = v.parentNode; if (!host) return;
      const W = host.clientWidth, H = host.clientHeight, k = Math.max(W / 1360, H / 500);
      host.style.setProperty('--ax', `${((W - 1360 * k) / 2 + (M0.anchor || [831, 470])[0] * k).toFixed(0)}px`);
      host.style.setProperty('--ay', `${((H - 500 * k) / 2 + (M0.anchor || [831, 470])[1] * k).toFixed(0)}px`);
    }
    return {
      blob, has: key => !!M0[key],
      icon: (j, filed) => blob(`cap-${DATA.molecules[j].id}${filed ? 1 : 0}`),
      earth: () => M0.earth || {},
      show(kind, host) {
        if (!M0[kind + 'Video']) return false;
        const v = video(kind), entering = current !== kind;
        current = kind;
        for (const [k, o] of Object.entries(vids)) if (k !== kind) { o.pause(); if (o.parentNode) o.remove(); }
        if (v.parentNode !== host) host.appendChild(v);
        host.classList.add('has-video');
        if (kind === 'finale') place(v);
        if (reduced()) { v.pause(); if (kind === 'finale') { const end = () => { try { v.currentTime = Math.max(0, (v.duration || 9) - 0.05); } catch (e) { /* not ready */ } }; if (v.readyState) end(); else v.addEventListener('loadedmetadata', end, {once: true}); } return true; }
        if (entering && kind === 'finale') { try { v.currentTime = 0; } catch (e) { /* not ready */ } }
        const pr = v.play(); if (pr && pr.catch) pr.catch(() => {});
        return true;
      },
      hide() { current = null; for (const v of Object.values(vids)) v.pause(); },
      resize() { if (vids.finale && vids.finale.parentNode) place(vids.finale); }
    };
  })();
  window.addEventListener('resize', () => { MEDIA.resize(); HALL.repin(); });

  // The hall's pieces, where their tabs open from, and the words its 3D surfaces are painted with. Without live 3D the
  // filmed way in plays once, then a still of the room; a close look swaps in that piece's still. The stills' pin
  // points are fractions of the filmed frame, carried through the same cover crop as the picture.
  const HALL = (() => {
    const PIECES = ['wallA', 'wallB', 'copyC', 'copyD', 'notebook', 'terminal', 'door'];
    const SIDES = {wallA: 'ne', wallB: 'nw', copyC: 'w', copyD: 'e', notebook: 'e', terminal: 'n', door: 'nw'};
    const A = C.chamber.archive, M0 = typeof ART_MEDIA !== 'undefined' ? ART_MEDIA : {};
    const ART = {walls: C.chamber.walls.slice(0, 2).map(w => ({verse: w.verse})), notebook: C.chamber.notebook,
      screen: {title: A.title, prompt: A.prompt, walls: [A.walls.a, A.walls.b], pass: A.pass.name, grover: A.grover.name, ...A.screen, rows: C.shift.restore.order, signs: E.rowsFor(E.ARC.conditions.mirror).map(r => [...r].join(''))}, mirror: E.ARC.conditions.mirror};
    // the 3D screen follows the story: asleep until the walls' words wake it, then Grover's machine locked, then open with
    // two of its four inscriptions missing, then with all four in place
    const screenMode = () => (!S.arch.woke ? 'asleep' : !S.seal.broken ? 'awake' : S.shift.restored || (S.slip && S.slip.ok) ? 'full' : 'needs');
    let vid = null, still = null, host = null;
    const frameSize = () => M0.hallFrame || [1280, 600];
    function repin() {
      if (!host || !host.isConnected) return;
      // a narrow stage shows the whole still (letterboxed), so every pin stays on its piece; a wide one fills the stage
      const [fw, fh] = frameSize(), W = host.clientWidth, H = host.clientHeight, contain = W / H < 1.6 || W / H > 2.6, P = M0.hallPins || {};
      const k = contain ? Math.min(W / fw, H / fh) : Math.max(W / fw, H / fh);
      host.classList.toggle('fit-contain', contain);
      const ox = (W - fw * k) / 2, oy = (H - fh * k) / 2;
      for (const el of host.querySelectorAll('[data-anchor]')) {
        const p = P[el.dataset.anchor]; if (!p) continue;
        el.style.setProperty('--x', `${(ox + p[0] * fw * k).toFixed(1)}px`); el.style.setProperty('--y', `${(oy + p[1] * fh * k).toFixed(1)}px`); el.dataset.off = '0';
      }
    }
    // one still over the other: the page is drawn again for each look, so the last picture comes along and fades under the next
    function showStill(src) {
      const was = still && still.isConnected !== undefined ? still : null, same = was && was.getAttribute('src') === src;
      if (same) { if (was.parentNode !== host) host.prepend(was); return; }
      const im = document.createElement('img'); im.className = 'art-still' + (was ? ' fade' : ''); im.alt = ''; im.setAttribute('aria-hidden', 'true'); im.decoding = 'async'; if (src) im.src = src;
      host.prepend(im); still = im; if (was) { host.prepend(was); setTimeout(() => was.remove(), 800); }
    }
    function film(h) {
      if (!h) { if (vid) vid.pause(); host = null; return; }
      host = h; h.classList.add('has-video');
      const f = S.hall.focus, intro = !S.hall.seen && !reduced() && MEDIA.has('hallVideo');
      if (intro) {
        if (!vid) {
          vid = document.createElement('video'); vid.className = 'art-video'; vid.muted = vid.defaultMuted = true; vid.playsInline = true; vid.preload = 'auto';
          vid.setAttribute('muted', ''); vid.setAttribute('playsinline', ''); vid.setAttribute('aria-hidden', 'true'); vid.setAttribute('tabindex', '-1');
          vid.poster = MEDIA.blob('hallStart'); vid.src = MEDIA.blob('hallVideo');
          // the film has ended: show the still and its tabs without rebuilding the page, so typing elsewhere is not disturbed
          vid.addEventListener('ended', () => { if (!S.hall.seen) { S.hall.seen = true; save(true); if (S.scene === 'chamber' && host && host.isConnected) { film(host); fresh(); } } });
        }
        if (vid.parentNode !== h) h.appendChild(vid);
        const a = h.clientWidth / Math.max(1, h.clientHeight); h.classList.toggle('fit-contain', a < 1.6 || a > 2.6);
        if (vid.ended) vid.currentTime = 0;
        if (vid.paused) { const pr = vid.play(); if (pr && pr.catch) pr.catch(() => {}); }
        h.dataset.phase = 'intro';
        return;
      }
      if (vid) { vid.pause(); if (vid.parentNode) vid.remove(); }
      // the terminal's screen and the light in the passage follow the story, as they do in 3D
      const shot = f === 'terminal' ? {asleep: 'terminal', awake: 'awake'}[screenMode()] || 'open' : f || (S.hall.survey ? 'lit' : '');
      showStill(M0.hallShots && M0.hallShots[shot] ? MEDIA.blob('hallShot-' + shot) : MEDIA.blob('hallPoster'));
      h.dataset.phase = f ? 'focus' : 'rest';
      repin();
      if (!h.dataset.ro) { h.dataset.ro = '1'; new ResizeObserver(() => { if (h === host) repin(); }).observe(h); }
    }
    function skip() { if (vid) { vid.pause(); if (vid.parentNode) vid.remove(); } }
    // once the way in has finished, the scanner settles: a sweep, then the tabs open in turn (style.css)
    function fresh() { const st = $('.hall-stage'); if (!st) return; st.classList.add('scan-fresh'); setTimeout(() => st.classList.remove('scan-fresh'), 1700); }
    return {PIECES, SIDES, ART, screenMode, film, skip, repin, fresh};
  })();

  // ---------- Dispatch ----------
  function dispatch() {
    const L = C.dispatch;
    return `<section class="dispatch">
      <div class="dispatch-art orbit-art" role="img" aria-label="The night side of Earth from orbit. Almost every city is dark, and one signal pulses from a ruined city on the coast. The scout ship comes in above the horizon."></div>
      <div class="dispatch-copy">
        <h1 class="title">${C.title}</h1>
        <p class="subtitle">${C.subtitle}</p>
        <article class="letter transmission"><header><span class="tx-from">${SIGNAL}<span>${L.from}</span></span><time>${L.time}</time></header>${L.body.map(p => `<p>${p}</p>`).join('')}</article>
        <div class="dispatch-actions"><button class="btn primary big" data-act="begin" data-key="begin">${S.started ? 'Return to the mission' : L.start}</button></div>
        <p class="crew">${L.crew}</p>
        <p class="build">${C.build}</p>
      </div></section>`;
  }

  // ---------- Lab ----------
  function lab() {
    const i = S.tray;
    return `<section class="scene lab">
      <div class="lab-banner${JUST.arrive ? ' arrive' : ''}"><header class="scene-head lab-head"><div data-mg3d-cover><h1 class="room-title">${C.lab.title}</h1><p class="room-intro">${C.lab.intro}</p></div><p class="lab-tip">${C.lab.tip}</p></header></div>
      <div class="trays" role="tablist" aria-label="Samples">${M.map((g, j) => `<button role="tab" aria-selected="${S.tray === j}" class="tray${S.tray === j ? ' on' : ''}${S.certs[j] ? ' filed' : ''}" data-act="tray" data-i="${j}" data-key="tray${j}"><span class="capsule" aria-hidden="true"><img src="${MEDIA.icon(j, !!S.certs[j])}" alt="" width="32" height="62"></span><span class="tray-letter">${g.id}</span><span class="tray-name">${C.lab.trays[j]}</span><span class="tray-meta">${S.certs[j] ? icon.check + 'Certificate filed' : 'Not certified'}</span></button>`).join('')}</div>
      <div class="bench">${film(i)}${instrument(i)}</div>
      <div class="desk">${catalogue()}${nightlog()}${lockplate()}</div>
    </section>`;
  }
  function film(i) {
    const f = M[i];
    const detail = f.id === 'B' ? `<div class="scan detail">${D.scan(i, {crop: D.probeBox(i)})}</div><p class="fine">Enlarged centre of the same ribbon, with the same six couplings.</p>` : '';
    const assist = S.assist ? `<ul class="assist">${f.mask.map((w, k) => `<li>Coupling ${k + 1} is ${w ? 'a broken, dashed line' : 'an unbroken line'}</li>`).join('')}</ul>` : '';
    return `<figure class="film paper"><figcaption class="film-head"><h2>Survey ${f.id}</h2><span class="film-sites">${f.n} carbon sites</span></figcaption>
      <p class="film-note">${C.lab.surveys[i]}</p><div class="scan${f.id === 'B' ? ' wide' : ''}">${D.scan(i)}</div>${detail}${assist}<p class="verse-line">${C.lab.verses[i]}</p></figure>`;
  }
  const clampQ = t => Math.max(E.QMIN, Math.min(E.QMAX, Math.round(t)));
  const stepper = (t, mode) => { const Q = C.lab.qubits, a = mode === 'act' ? 'data-act="qubits"' : 'data-j="qubits"'; return `<div class="stepper"><button class="step" ${a} data-step="-1" data-key="q${mode}minus" aria-label="${Q.fewer}" ${t <= E.QMIN ? 'disabled' : ''}>−</button><input class="qcount" type="number" inputmode="numeric" min="${E.QMIN}" max="${E.QMAX}" step="1" value="${t}" data-qin="${mode}" data-key="q${mode}in" aria-label="${Q.label}"><button class="step" ${a} data-step="1" data-key="q${mode}plus" aria-label="${Q.more}" ${t >= E.QMAX ? 'disabled' : ''}>+</button></div>`; };
  // Refresh a stepper and its cost line in place, without redrawing the bench or the dialog.
  function syncStepper(box, t) {
    if (!box) return;
    const inp = box.querySelector('.qcount'); if (inp && document.activeElement !== inp) inp.value = t;
    box.querySelectorAll('.step').forEach(x => { x.disabled = (x.dataset.step === '-1' && t <= E.QMIN) || (x.dataset.step === '1' && t >= E.QMAX); });
  }
  const spacingText = w => (w >= 1 ? String(w) : w.toFixed(E.dpFor(w)));
  function instrument(i) {
    const f = M[i], cpl = S.cpl[i], svc = S.svc[i];
    const fws = M.map((g, j) => `<button class="choice fw${S.fw[i] === g.id ? ' on' : ''}" aria-pressed="${S.fw[i] === g.id}" data-act="fw" data-v="${g.id}" data-key="fw${g.id}">${D.silhouette(j)}<span>${g.name}</span></button>`).join('');
    const rows = cpl.map((v, k) => `<div class="cpl-row" data-probe="${k}"><span class="cpl-num">${k + 1}</span><div class="seg" role="group" aria-label="Coupling ${k + 1}">${['Intact', 'Weakened'].map((t, b) => `<button class="${v === b ? 'on' : ''}" aria-pressed="${v === b}" data-act="cpl" data-j="${k}" data-v="${b}" data-key="cpl${k}${b}">${b ? icon.broken : icon.solid}${t}</button>`).join('')}</div>${ans(f.mask[k] ? 'W' : 'I')}</div>`).join('');
    const svcs = ['classical', 'quantum'].map(k => `<button class="choice svc${svc === k ? ' on' : ''}" aria-pressed="${svc === k}" data-act="svc" data-v="${k}" data-key="svc${k}"><span class="svc-name">${k === 'quantum' && !S.qpe ? `<span class="svc-lock" title="${C.lab.gate.locked}">${icon.lock}</span>` : ''}${C.lab.services[k].name}</span><span class="plate">${C.lab.services[k].plate}</span></button>`).join('');
    let extra = '';
    if (svc === 'classical') extra = costLine('run', OPT_COST) + results(i);
    else if (svc === 'quantum') extra = !S.qpe ? lamps() : prepField(i) + (S.prep[i] != null ? qubitField(i) : '');
    const ready = svc === 'classical' || (svc === 'quantum' && S.qpe && S.prep[i] != null);
    return `<div class="instrument enamel"><h2 class="inst-title">Certification bench</h2>
      <fieldset class="field"><legend>Framework ${ans(f.name)}</legend><div class="fws">${fws}</div></fieldset>
      <fieldset class="field"><legend>Couplings</legend><div class="cpls">${rows}</div></fieldset>
      <fieldset class="field"><legend>Service</legend><div class="svcs">${svcs}</div></fieldset>${extra}
      <div class="run-row"><button class="btn primary" data-act="run" data-key="run" ${ready ? '' : 'disabled'}>${svc ? C.lab.services[svc].run : 'Choose a service'}</button><p class="status" id="lab-status" role="status"></p></div></div>`;
  }
  const results = i => { const runs = S.optLog[i]; return runs.length ? `<div class="results"><p class="fine">${C.lab.results(M[i].id)}</p><ol class="runs">${runs.map(r => `<li>${gu(r.report, 1)}</li>`).join('')}</ol></div>` : ''; };
  function lamps() {
    const G = C.lab.gate;
    return `<fieldset class="field gate"><legend>${G.title} ${ans(E.gateCode())}</legend><p class="plate">${G.plate}</p>
      <div class="lamps" role="group" aria-label="${G.title}">${S.lamps.map((v, k) => `<button class="lamp${v ? ' on' : ''}" aria-pressed="${!!v}" data-act="lamp" data-k="${k}" data-key="lamp${k}" aria-label="${G.lamp(k + 1)}"><span class="bulb"></span><span class="num">${k + 1}</span></button>`).join('')}</div>
      <div class="run-row"><button class="btn" data-act="gate" data-key="gate">${G.open}</button><p class="status" id="gate-status" role="status"></p></div></fieldset>`;
  }
  function prepField(i) {
    const P = C.lab.prep, done = S.prep[i];
    return `<fieldset class="field prep"><legend>${P.title} ${ans(`${gu(E.average(i), 1)}, within ${E.TOL}`)}</legend><p class="plate">${P.plate}</p>${done != null ? `<p class="prep-done">${icon.check}<span>${P.done(gu(done, 1))}</span></p>` : `<div class="prep-row"><label><span class="fine">${P.label}</span><input class="trial" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" data-key="trial" value="${esc(S.trial[i])}"></label><button class="btn" data-act="prep" data-key="prep">${P.prepare}</button></div>`}<p class="status" id="prep-status" role="status"></p></fieldset>`;
  }
  function qubitField(i) {
    const Q = C.lab.qubits, t = S.qubits[i];
    return `<fieldset class="field"><legend>${Q.label} ${ans(`${DATA.encoding.samples[M[i].id].qubits} or more`)}</legend>${stepper(t, 'act')}${costLine('run', E.qpeCost(t), 'bench-qcost')}</fieldset>`;
  }
  const catalogue = () => `<section class="catalogue paper"><h2>Approved frameworks</h2><div class="cards">${M.map((g, j) => `<article class="cat"><div class="cat-sil">${D.silhouette(j, 150, 100)}</div><h3>${g.name}</h3><p>${g.shape}, ${g.n} carbon sites</p><p class="approved">Approved energy <strong>${gu(g.reference, 8)}&nbsp;GU</strong></p></article>`).join('')}</div></section>`;
  const nightlog = () => `<div class="scrap-wrap"><section class="nightlog scrap" style="clip-path:${TORN.top}"><h2>${C.lab.log.title}</h2><ol class="log">${C.lab.log.entries.map(([d, t], k) => `<li style="--tilt:${TILT[k % TILT.length]}deg"><span class="day">${d}</span><span>${t}</span></li>`).join('')}</ol></section></div>`;
  function lockplate() {
    const L = C.lab.lock;
    const shelf = M.map((g, j) => { const c = S.certs[j]; return `<li class="cert${c ? ' filed' : ''}"><span class="cert-id">${g.id}</span>${c ? `<span class="cert-e">${gu(c.E, c.dp ?? 4)} GU</span><span class="cert-meta">${fwName(c.fw)}, ${c.svc === 'quantum' ? `estimator, ${c.qubits || 16} qubits` : `optimiser, run ${c.run || 1}`}</span>` : '<span class="cert-meta">No certificate yet</span>'}</li>`; }).join('');
    const dials = M.map((g, j) => `<label class="dial"><span>${g.id}</span><input inputmode="numeric" maxlength="1" autocomplete="off" data-dial="${j}" data-key="dial${j}" value="${esc(S.dials[j])}" aria-label="Dial ${g.id}" ${S.gate && !FL.inspect ? 'disabled' : ''}>${ans(String(g.digit))}</label>`).join('');
    return `<section class="lockplate bronze"><h2>${L.title}</h2><p class="plate">${L.plate}</p><ul class="shelf" aria-label="Certificate shelf">${shelf}</ul>
      <div class="dials">${dials}</div><div class="pull-row"><button class="btn lever" data-act="pull" data-key="pull" ${S.gate ? 'disabled' : ''}>${S.gate ? 'The doorway is open' : L.pull}</button></div>
      <p class="status${S.gate ? ' good' : ''}" id="lock-status" role="status">${S.gate ? L.open : ''}</p></section>`;
  }

  // ---------- Chamber ----------
  // The hall is one picture and the archive's terminal under it. Everything carved, cast or written in the room is read by
  // looking closer in the picture itself.
  function chamber() {
    if (QUIET) return `<section class="scene chamber quiet">${hallStage()}</section>`;   // on the way to the last shift the room has the page to itself
    return `<section class="scene chamber"><header class="scene-head"><h1 class="room-title">${C.chamber.title}</h1><p class="room-intro">${C.chamber.intro}</p></header>${hallStage()}${archive()}</section>`;
  }
  // The hall in 3D, under the title: the room drawn live by art3d's hall scene, or its filmed way in and still views.
  // Each piece carries a square tab from the crew's field scanner (C.chamber.scan), pinned where the scene or the still
  // says the piece is. Picking a piece or its tab flies in for a close look with a reading panel, and Back or Esc steps out
  // again. The tabs say what a piece is, never what it means. The inner door joins them once the crew has seen it.
  function hallStage() {
    const Sc = C.chamber.scan, P = Sc.pieces, W = C.chamber.walls, f = S.hall.focus;
    const phase = f ? 'focus' : !S.hall.seen && !reduced() ? 'intro' : 'rest';
    const read = r => r.map(([a, b]) => `<span class="scan-row"><span class="scan-key">${a}</span><span class="scan-val">${b}</span></span>`).join('');
    const mode = HALL.screenMode(), reads = k => (k !== 'terminal' || mode === 'asleep' ? P[k].read : mode === 'awake' ? P[k].readAwake : P[k].readOpen);
    const says = k => (k !== 'terminal' || mode === 'asleep' ? P[k].say : mode === 'awake' ? P[k].sayAwake : P[k].sayOpen);
    // what the close look shows, in words: always there for a screen reader, and in sight where the picture is too small to read.
    // Only a screen reader is told that a sign is mirrored, because everyone else can see which way it faces
    const signs = k => Sc.signs([...AR.rows[k]].map(s => E.glyphName(s).toLowerCase() + (MIRRORED(k) && E.mirrorShows(s) ? '<span class="visually-hidden">, mirrored</span>' : '')).join(', ').replace(/, ([^,]*)$/, ' and $1'));
    const words = {wallA: [signs(0), ...W[0].verse], wallB: [signs(1), ...W[1].verse], copyC: [signs(2)], copyD: [signs(3)], notebook: C.chamber.notebook.poem, door: [Sc.signs([...AR.target].map(s => E.glyphName(s).toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' and $1'))]};
    const tab = (k, i) => `<button class="scan-tab" data-anchor="${k}" data-side="${HALL.SIDES[k]}" data-act="piece" data-k="${k}" data-key="scan-${k}" style="--i:${i}" aria-label="${esc(P[k].name)}, ${esc(P[k].kind)}. ${Sc.look}"><span class="scan-pin" aria-hidden="true"></span><span class="scan-card" aria-hidden="true"><span class="scan-top"><span class="scan-code">${P[k].code}</span><span class="scan-name">${P[k].name}</span></span><span class="scan-kind">${P[k].kind}</span><span class="scan-read">${read(reads(k))}</span></span></button>`;
    const use = {terminal: Sc.use, door: Sc.toArchive}[f];
    const panel = f && P[f] && !QUIET ? `<section class="scan-panel" data-k="${f}" aria-label="${esc(P[f].name)}"><p class="scan-device"><span class="scan-lock" aria-hidden="true"></span>${Sc.device}</p><div class="scan-top"><span class="scan-code">${P[f].code}</span><h2 class="scan-name">${P[f].name}</h2></div><p class="scan-kind">${P[f].kind}</p><div class="scan-read">${read(reads(f))}</div><p class="scan-say">${says(f)}</p>${P[f].goal ? `<p class="scan-say scan-goal">${P[f].goal}</p>` : ''}${words[f] ? `<div class="scan-words">${words[f].map(l => `<p>${l}</p>`).join('')}</div>` : ''}<div class="scan-actions">${use ? `<button class="btn small primary" data-act="hallUse" data-key="hallUse">${use}</button>` : ''}<button class="btn small" data-act="hallBack" data-key="hallBack">${Sc.back}</button></div></section>` : '';
    return `<div class="hall-stage" role="group" aria-label="${Sc.label}" data-phase="${phase}" data-focus="${f || ''}"><div class="scan-layer"><div class="scan-sweep" aria-hidden="true"></div>${HALL.PIECES.filter(k => k !== 'door' || S.hall.survey).map(tab).join('')}${panel}<button class="btn small scan-skip" data-act="hallSkip" data-key="hallSkip">${Sc.skip}</button><p class="scan-note">${Sc.note}</p></div></div>`;
  }
  const groupBits = (n, bits) => n.toString(2).padStart(bits, '0').replace(/(.{8})(?=.)/g, '$1 ');
  // The archive terminal tells its story in order. Asleep, it asks only for the two walls' words. Awake, its search
  // machine offers a record-by-record pass and Grover's machine, which the archive's last keeper locked; his notebook
  // page and his seal box sit below until the seal breaks. What happens then is the last shift (shift.js); here the panel
  // only points to it.
  function archive() {
    const A = C.chamber.archive, G = A.grover, IN = S.arch.in, T = E.archiveTruth(), woke = S.arch.woke, open = S.seal.broken;
    // Walls A and B: the crew keys in each word; its letters line up under the wall's signs as it types.
    const wall = (k, i) => { const w = [...E.greekWord(IN[k])];
      return `<div class="word-field"><div class="wf-head"><label class="wf-label" for="word-${k}">${A.walls[k]}</label>${ans(T[k])}</div>
        <div class="pairs" data-pairs="${k}" aria-hidden="true">${[...AR.rows[i]].map((s, j) => `<span class="pair">${D.sign(s)}<span class="greek let">${esc(w[j] || '')}</span></span>`).join('')}</div>
        <input id="word-${k}" class="wordin greek" data-w="${k}" data-key="word${k}" value="${esc(IN[k])}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></div>`; };
    // Once awake, the walls' words stand as accepted: the terminal keeps them.
    const kept = (k, i) => `<div class="word-kept"><span class="fine">${A.walls[k]}</span><span class="pairs">${[...AR.rows[i]].map((s, j) => `<span class="pair">${D.sign(s)}<span class="greek let">${esc([...E.greekWord(IN[k])][j] || '')}</span></span>`).join('')}</span></div>`;
    const head = `<div class="lang-head"><h2>${A.title}</h2></div>`;
    if (!woke) {
      return `<section class="archive enamel asleep" id="piece-terminal">${head}<p class="arch-story">${A.asleep}</p><p class="screen-line">${A.prompt}</p>
        <div class="request"><p class="fine arch-help">${A.help}</p>${wall('a', 0)}${wall('b', 1)}
        <div class="run-row"><button class="btn primary" data-act="wake" data-key="wake">${A.wake}</button><p class="status" id="arch-status" role="status"></p></div></div></section>`;
    }
    const pass = `<div class="mode"><h3>${A.pass.name}</h3><p class="fine">${A.pass.note}</p>${costLine('pass', E.ARC.pass)}<button class="btn" data-act="pass" data-key="pass">${A.pass.run}</button></div>`;
    const box = !!S.seal.box, tried = JUST.box ? ' tried' : '';
    const lockedPanel = `<div class="mode grover-mode locked${box ? ' has-box' : ''}${tried}"><h3><span class="gv-lock" aria-hidden="true">${icon.lock}</span>${G.name}</h3><p class="fine">${G.note}</p><p class="sealed-note">${box ? G.lockedOpen : G.locked}</p>${box ? '' : `<button class="btn lock-try" data-act="tryGrover" data-key="tryGrover">${icon.lock}<span>${G.tryOpen}</span></button>`}</div>`;
    const openPanel = `<div class="mode grover-mode open"><h3>${G.name}</h3><p class="arch-story">${G.open}</p><button class="btn primary" data-act="toShift" data-key="toShift">${G.toShift}</button></div>`;
    return `<section class="archive enamel awake${open ? ' unlocked' : ''}" id="piece-terminal">${head}<p class="arch-story">${A.woke} ${A.awake}</p>${SHELVES.html()}
      <div class="words-kept"><span class="wf-label">${A.wordsIn}</span>${kept('a', 0)}${kept('b', 1)}</div>
      <div class="arch-grid machine${!open && box ? ' boxed' : ''}">${pass}${open ? openPanel : lockedPanel}</div>${open || !box ? '' : sealBox()}<p class="status" id="arch-status" role="status"></p>${S.slip && S.slip.ok ? record() : ''}</section>`;
  }
  // The archive as the crew pictures it once the terminal wakes: a scroll of records unrolled from the terminal and
  // read one at a time by a bar that never meets the maker's record. It only illustrates a record-by-record search,
  // costs nothing and never shows the archive's size, which only a pass reports.
  const SHELVES = (() => {
    let n = 0, timer = 0, unrolled = false, reveal = false, live = false, failed = false, paused = false;
    const SUFFIX = ['volume', 'sheet', 'folio', 'box'];
    const addr = i => { const a = (Math.imul(i + 1, 2654435761) >>> 0).toString(16).toUpperCase().padStart(8, '0'), b = (Math.imul(i + 7, 40503) >>> 0).toString(16).toUpperCase().padStart(2, '0'); return (a + b).slice(0, 10); };
    const title = i => { const T = C.chamber.archive.record.titles; return `${T[(i * 7 + (i >> 3)) % T.length]}, ${SUFFIX[i % 4]} ${(i * 37) % 97 + 1}`; };
    const rows = () => { const L = C.chamber.archive.shelves, out = [];
      for (let i = Math.max(0, n - 3); i < Math.max(0, n - 3) + 7; i++) {
        const state = i < n ? 'read' : i === n ? 'now' : 'wait';
        out.push(`<li class="shelf-row ${state}"><span class="shelf-addr">${addr(i)}</span><span class="shelf-title">${esc(title(i))}</span><span class="shelf-mark">${state === 'read' ? L.notIt : state === 'now' ? L.reading : ''}</span></li>`);
      }
      return out.join(''); };
    const count = () => C.chamber.archive.shelves.read(n.toLocaleString('en-GB'));
    // drawn in 3D where the browser can, as the hall is; otherwise the page's own scroll of rows
    function html() {
      const L = C.chamber.archive.shelves, first = !unrolled; unrolled = true; if (first) reveal = true;
      return `<figure class="shelves${first && !reduced() ? ' unroll' : ''}${live ? ' has-3d' : ''}${paused ? ' paused' : ''}"><div class="roller" aria-hidden="true"></div>
        <div class="sheet"><figcaption><strong>${L.title}.</strong> <span>${L.note}</span></figcaption><div class="shelf-view" role="img" aria-label="${L.alt}"><div class="shelf-stage" aria-hidden="true"></div><ol class="shelf-rows" aria-hidden="true">${rows()}</ol></div><div class="shelf-foot"><p class="shelf-count" aria-hidden="true">${count()}</p>${reduced() ? '' : `<button class="btn small shelf-pause" data-act="shelfPause" data-key="shelfPause" aria-pressed="${paused}">${paused ? L.play : L.pause}</button>`}</div></div>
        <div class="roller" aria-hidden="true"></div></figure>`;
    }
    function step() {
      const ol = $('.shelf-rows');
      if (!ol) { clearInterval(timer); timer = 0; return; }
      if (document.hidden) return;
      n++; ol.innerHTML = rows(); ol.classList.remove('tick'); void ol.offsetWidth; if (n > 3) ol.classList.add('tick');
      const c = $('.shelf-count'); if (c) c.textContent = count();
      if (live) MG3D.scroll.step(n);
    }
    function start() {
      const stage = $('.shelf-stage');
      if (!stage) return;
      const first = reveal; reveal = false;
      if (!failed && typeof MG3D !== 'undefined' && MG3D.scroll && !params.has('no3d')) {
        const L = C.chamber.archive.shelves;
        live = MG3D.scroll.attach(stage, {row: i => ({addr: addr(i), title: title(i)}), labels: {reading: L.reading, notIt: L.notIt}, n, reveal: first});
        if (!live) failed = true;
        const fig = $('.shelves'); if (fig) fig.classList.toggle('has-3d', live);
      }
      // in 3D the reading waits until the scroll has risen and unrolled
      if (live) MG3D.scroll.pause(paused);
      run(first);
    }
    // the reading waits until the scroll has risen and unrolled in 3D, and stops while the scroll is paused
    function run(first) {
      if (!timer && !paused && !reduced()) timer = live && first ? setTimeout(() => { timer = setInterval(step, 520); }, 2300) : setInterval(step, 520);
    }
    function toggle() {
      const L = C.chamber.archive.shelves; paused = !paused;
      if (paused) { clearInterval(timer); clearTimeout(timer); timer = 0; } else run(false);
      if (live) MG3D.scroll.pause(paused);
      const b = $('.shelf-pause'); if (b) { b.textContent = paused ? L.play : L.pause; b.setAttribute('aria-pressed', String(paused)); }
      const fig = $('.shelves'); if (fig) fig.classList.toggle('paused', paused);
    }
    window.addEventListener('mg3d-scroll-failed', () => { live = false; failed = true; const fig = $('.shelves'); if (fig) fig.classList.remove('has-3d'); });
    return {html, start, toggle};
  })();
  // The keeper's seal, shown once the terminal wakes: his notebook page tells the crew what to do, beside his seven
  // words in the walls' signs, his 6 by 6 square of Greek letters (with the letters left over read out as they are
  // crossed off), the roll of a thousand keepers opened one entry at a time, and the seal that unlocks Grover's machine.
  // The keeper's lock box: it belongs to Grover's machine and opens below it the first time the crew tries the
  // locked machine. Inside are his notebook page and the three steps to his seal, each in its own block: the word
  // search that gives his name, the drawer of the keepers' roll where his seal stands beside it, and the seal itself.
  function sealBox() {
    const L = C.chamber.archive.seal, SE = E.SEAL, T = S.seal, n = SE.board.length, ST = L.steps, N = ST.length;
    const words = SE.words.map(w => `<li>${D.signs(w, 'ink')}</li>`).join('');
    const board = SE.board.map((row, r) => [...row].map((l, c) => { const i = r * n + c, x = T.strike.includes(i);
      return `<button class="seal-tile${x ? ' struck' : ''}" data-act="strike" data-i="${i}" data-key="st${i}" aria-pressed="${x}" aria-label="${L.tile(r + 1, c + 1, l, x)}"><span class="greek">${l}</span></button>`; }).join('')).join('');
    const left = [...SE.board.join('')].filter((l, i) => !T.strike.includes(i)).join('');
    const looks = T.looks.slice().sort((a, b) => a - b), total = SE.roll.length;
    const list = looks.length ? `<ol class="roll-list">${looks.map(m => { const e = E.rollEntry(m); return `<li${m === T.last ? ' class="last"' : ''}><span class="roll-n">${m.toLocaleString('en-GB')}</span><span class="greek roll-name">${e.name}</span><span class="roll-seal">${e.seal}</span></li>`; }).join('')}</ol>` : `<p class="fine">${L.none}</p>`;
    const strip = `<div class="roll-strip" title="${L.jump}"><span class="roll-end">1</span><span class="roll-bar" data-total="${total}">${looks.map(m => `<span class="roll-mark${m === T.last ? ' last' : ''}" style="left:${((m - 0.5) / total * 100).toFixed(2)}%"></span>`).join('')}<span class="roll-view" aria-hidden="true"></span></span><span class="roll-end">${total.toLocaleString('en-GB')}</span></div>`;
    const opened = new Set(T.looks);
    let folders = '';
    for (let m = 1; m <= total; m++) {
      const e = opened.has(m) ? E.rollEntry(m) : null;
      folders += `<li class="folder${e ? ' open' : ''}${m === T.last ? ' last' : ''}" style="--t:${(m * 7) % 5}"><button data-act="lookAt" data-n="${m}" aria-label="${L.folder(m, e)}"><span class="f-tab">${m}</span><span class="f-body">${e ? `<span class="greek f-name">${e.name}</span><span class="f-seal">${e.seal}</span>` : ''}</span></button></li>`;
    }
    const note = `<div class="keeper-note-wrap"><aside class="keeper-note sheet" style="clip-path:${TORN.left}"><h4>${L.noteTitle}</h4><p class="poem">${L.note.map(l => `<span>${l}</span>`).join('')}</p></aside></div>`;
    const step = (i, cls, body) => `<section class="lock-step ${cls}" aria-labelledby="lock-step-${i}"><header class="ls-head"><span class="ls-n" aria-hidden="true">${i}</span><div><p class="ls-of">${L.stepOf(i, N)}</p><h4 id="lock-step-${i}">${ST[i - 1].title}</h4><p class="fine">${ST[i - 1].sub}</p></div></header>${body}${ST[i - 1].next ? `<p class="ls-next">${ST[i - 1].next}</p>` : ''}</section>`;
    const s1 = step(1, 'seal-tiles', `<div class="ls-split"><div><h5>${L.words}</h5><ol class="seal-words">${words}</ol></div>
        <div><h5>${L.board}</h5><div class="seal-board" role="group" aria-label="${L.board}">${board}</div><p class="fine">${L.boardHelp}</p>
        <p class="seal-left"><span class="fine">${L.left}</span><span class="greek" id="seal-left">${left}</span></p><p class="fine seal-count" role="status">${L.leftCount([...left].length, n * n)}</p></div></div>`);
    const s2 = step(2, 'seal-roll', `<div class="ls-split roll-split"><div class="roll-side"><p class="fine">${L.rollNote}</p><p class="roll-order"><span class="fine">${L.order}</span><span class="greek-order"><span class="greek">${[...SE.order].slice(0, 12).join('')}</span><span class="greek">${[...SE.order].slice(12).join('')}</span></span></p>
          <div class="roll-ask"><label><span class="fine">${L.entry}</span><input id="roll-n" class="roll-in" type="text" inputmode="numeric" autocomplete="off" data-key="rolln" value="${esc(T.draft || '')}"></label><button class="btn" data-act="look" data-key="look">${L.open}</button></div>
          ${costLine('look', LOOK_COST)}<p class="status" id="roll-status" role="status"></p><h5>${L.opened}</h5>${list}</div>
        <div class="roll-drawer"><div class="drawer-front"><span class="drawer-label">${L.drawer}</span><span class="drawer-pull" aria-hidden="true"></span></div>
          <ol class="folders" id="folders" aria-label="${L.drawer}">${folders}</ol><p class="fine drawer-help">${L.drawerHelp}</p>${strip}<p class="fine">${L.jump}</p></div></div>`);
    const s3 = step(3, 'seal-seal', `<div class="seal-dial"><span class="sd-lock" aria-hidden="true">${icon.lock}</span><input id="seal-in" class="seal-in" type="text" inputmode="numeric" autocomplete="off" maxlength="6" aria-label="${L.sealLabel}" data-key="sealin" value="${esc(T.sealDraft || '')}"><button class="btn primary" data-act="breakSeal" data-key="breakSeal">${L.breakIt}</button>${ans(`${SE.keeper}, entry ${SE.place}, seal ${SE.seal}`)}</div><p class="fine">${L.wrongCost(SEAL_COST)}</p><p class="status" id="seal-status" role="status"></p>`);
    const lid = JUST.box && !reduced() ? `<div class="lock-lid" aria-hidden="true"><span class="lid l"></span><span class="lid r"></span><span class="lid-lock">${icon.lock}</span></div>` : '';
    return `<section class="seal-box lockbox${JUST.box ? ' opening' : ''}" aria-labelledby="lockbox-h">${lid}
      <header class="lockbox-head"><span class="lb-icon" aria-hidden="true">${icon.lock}</span><div><p class="lb-kicker">${L.kicker}</p><h3 id="lockbox-h">${L.title}</h3><p class="fine">${L.boxFor}</p></div></header>
      ${note}<div class="lock-steps">${s1}${s2}${s3}</div></section>`;
  }
  // The roll's drawer keeps its place between renders, and moves to a folder just opened or a spot on the bar.
  const ROLLVIEW = (() => {
    let top = 0, focus = 0;
    const H = () => { const f = $('#folders .folder'); return f ? f.offsetHeight : 30; };
    function mount() {
      const ol = $('#folders'); if (!ol) return;
      if (focus) { ol.scrollTop = Math.max(0, (focus - 1) * H() - ol.clientHeight / 2 + H() / 2); focus = 0; } else ol.scrollTop = top;
      top = ol.scrollTop; view();
      ol.addEventListener('scroll', () => { top = ol.scrollTop; view(); }, {passive: true});
      const bar = $('.roll-strip .roll-bar');
      if (bar) bar.addEventListener('click', e => { const r = bar.getBoundingClientRect(), m = Math.round((e.clientX - r.left) / r.width * +bar.dataset.total); ol.scrollTop = Math.max(0, (m - 1) * H() - ol.clientHeight / 2); });
    }
    // the bar shows which part of the roll the drawer has in view
    function view() {
      const ol = $('#folders'), v = $('.roll-view'); if (!ol || !v) return;
      const all = ol.scrollHeight || 1; v.style.left = (ol.scrollTop / all * 100).toFixed(2) + '%'; v.style.width = Math.max(1, ol.clientHeight / all * 100).toFixed(2) + '%';
    }
    return {mount, show(n) { focus = n; }};
  })();
  // one-off flags for the animations that play on the render after an action
  const JUST = {box: false, arrive: false, door: false};
  let QUIET = false;   // the camera is moving in on the terminal on its way to the last shift, so no reading panel opens
  function record() {
    const A = C.chamber.archive, R = A.record, r = S.slip;
    const addr = `<p class="addr"><span class="fine">${R.address}</span><span class="addr-bits">${groupBits(r.address, E.ARC.bits)}</span></p>`;
    return `<div class="slip printout hit" role="status"><p>${R.found}</p>${addr}<ol class="slip-words">${r.words.map((w, i) => `<li><span class="row-id">${'ABCD'[i]}</span><span class="greek">${w}</span>${i === 2 ? '<span class="fine">read from the right</span>' : ''}</li>`).join('')}</ol><button class="btn" data-go="door" data-key="toDoor">${R.toDoor}</button></div>`;
  }

  // ---------- Door ----------
  const clash = () => { const v = Object.values(S.notebook).filter(Boolean); return new Set(v).size !== v.length; };
  function door() {
    const key = E.trueKey();
    const tiles = [...'abcdefghijkl'].map(s => { const l = S.notebook[s] || ''; const dup = l && Object.entries(S.notebook).some(([t, x]) => t !== s && x === l); return `<button class="tile${l ? ' set' : ''}${dup ? ' clash' : ''}" data-act="tile" data-s="${s}" data-key="tile${s}" aria-label="${E.glyphName(s)}, ${l ? 'letter ' + l : 'no letter yet'}">${D.sign(s)}<span class="tile-letter greek">${l}</span><span class="tile-name">${E.glyphName(s)}</span>${ans(key[s])}</button>`; }).join('');
    const lintel = [...AR.target].map(s => `<span class="lt">${D.sign(s)}<span class="greek">${S.notebook[s] || ''}</span></span>`).join('');
    const rub = ['A', 'B', 'C', 'D'].map((k, i) => `<li><span class="row-id">${k}</span>${D.signs(AR.rows[i], 'ink', MIRRORED(i))}${S.slip && S.slip.ok ? `<span class="greek slipword">${S.slip.words[i]}</span>` : ''}</li>`).join('');
    return `<section class="scene door${JUST.door ? ' arrive' : ''}"><header class="scene-head door-head"><div data-mg3d-cover><h1 class="room-title">${C.door.title}</h1><p class="room-intro">${C.door.intro}</p></div></header>
      <div class="door-grid">
        <figure class="lintel marble framed${S.lit ? ' lit' : ''}"><figcaption>${C.door.lintel}</figcaption><div class="lintel-signs">${lintel}</div>${S.lit ? `<p class="lit-note">${C.door.lit}</p>` : ''}</figure>
        <div class="door-left">
          <section class="alphabet glass"><h2>${C.door.alphabet}</h2><p class="fine">${C.door.alphabetHelp}</p><div class="tiles">${tiles}</div><p class="status" id="nb-status" role="status">${clash() ? C.door.clash : ''}</p></section>
          <section class="rubbings paper" style="margin-top:18px"><h2>Rubbings from the chamber</h2><ol>${rub}</ol></section>
        </div>
        <div class="door-right">
          ${keypad()}
        </div>
      </div></section>`;
  }
  // The panel wakes when the lintel glows. Players see it dead until then; the inspector keeps it live so the keypad can be tested on its own.
  const padLive = () => S.lit || FL.inspect;
  function keypad() {
    const keys = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['clear', ''], ['0', ''], ['delete', '']];
    const live = padLive(), off = live ? '' : ' aria-disabled="true"', wake = S.lit && S.litAt && Date.now() - S.litAt < 2000 ? ' wake' : '';
    return `<section class="keypad bronze ${live ? 'live' : 'dead'}${wake}"><p class="plaque">${C.door.plaque}</p><output class="pin" id="pin" aria-live="polite">${live && S.pin ? esc(S.pin) : '&nbsp;'}</output>
      <div class="keys">${keys.map(([k, l]) => `<button class="key${k.length > 1 ? ' word' : ''}" data-act="key" data-v="${k}" data-key="key${k}" aria-label="${k.length > 1 ? k : k + (l ? ' ' + l : '')}"${off}><span>${k.length > 1 ? k[0].toUpperCase() + k.slice(1) : k}</span>${l ? `<small>${l}</small>` : ''}</button>`).join('')}</div>
      <button class="btn lever" data-act="restore" data-key="restore"${off}>${C.door.restore}</button> ${ans(DATA.codes[1])}<p class="status" id="pad-status" role="status"></p>${FL.inspect && !S.lit ? `<p class="fine pad-note">${C.door.inspectLive}</p>` : ''}</section>`;
  }

  // ---------- Dawn ----------
  function dawn() {
    const used = S.finished ? S.finished.used : SHIFT - S.remaining, over = used - SHIFT, R = C.dawn.report;
    const stats = [['Mission time used', mmss(used)], ['Hints taken', S.hintCount], ['Time added', mmss(S.penalty)], ['Runs of Grover’s machine', S.searches], ['Lever pulls', S.pulls]];
    if (over >= 1) stats.push([R.over, '+' + mmss(over), 'over']);
    // The final report notes any overtime, and every run or hint that carried the clock past zero.
    const late = (over >= 1 ? `<p class="overrun-note">${R.overNote(mmss(over))}</p>` : '') +
      (S.overruns.length ? `<section class="overrun-report"><h2>${R.runs}</h2><ul>${S.overruns.map(o => `<li>${R.entry(o.what, o.cost, o.left)}</li>`).join('')}</ul></section>` : '');
    return `<section class="scene dawn"><div class="finale" role="img" aria-label="A capsule of liquid metal rises from a marble pillar. Beside it stands the hologram of a scientist, recorded in 2077."><span class="fn-stamp">${C.dawn.recorded}</span></div>
      <header class="scene-head"><h1 class="room-title">${C.dawn.title}</h1><p class="room-intro">${C.dawn.body}</p></header>
      <blockquote class="speech">${C.dawn.speech.map(p => `<p>${p}</p>`).join('')}</blockquote>
      <div class="report"><dl class="stats">${stats.map(([k, v, c]) => `<div${c ? ` class="${c}"` : ''}><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${late}</div>
      <div class="debrief">${C.dawn.cards.map((c, i) => `<article class="card glass"><h2>${c.title}</h2><p>${c.body}</p>${i === 2 ? scaling() : ''}</article>`).join('')}</div>
      <button class="btn" data-act="again" data-key="again">${C.dawn.again}</button><p class="fine credits">${C.dawn.credits}</p></section>`;
  }
  function scaleText(k) {
    const digits = Math.floor(k * Math.LOG10E * Math.log(2)) + 1;
    return k <= 59 ? D.words(2 ** k) : `a number with ${digits} digits`;
  }
  const scaling = () => `<div class="scale"><label for="orbitals">Interacting orbitals <span id="k-out">40</span></label><input id="orbitals" type="range" min="10" max="300" value="40" data-key="orbitals"><dl><div><dt>Numbers a classical computer stores</dt><dd id="k-classical">${scaleText(40)}</dd></div><div><dt>Qubits a quantum computer uses</dt><dd id="k-qubits">40</dd></div></dl></div>`;

  // ---------- render ----------
  const SCENES = {dispatch, lab, chamber, shift: () => LS.scene(), door, dawn};
  let shown = '';
  function render() {
    const fk = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.key : null;
    if (!open(S.scene)) S.scene = S.started ? 'lab' : 'dispatch';
    if (shown && shown !== S.scene) { LS.leave(); LS.dropPassage(); }
    shown = S.scene;
    $('#hud').innerHTML = hud();
    $('#app').innerHTML = SCENES[S.scene]();
    $('#app').dataset.scene = S.scene;
    document.body.classList.toggle('show-answers', !!S.answers);
    if (S.scene === 'lab') linkProbes();
    if (fk) { const el = $(`[data-key="${fk}"]`); if (el) el.focus({preventScroll: true}); }
    tick(); save(true);
    if (typeof DIRECTOR !== 'undefined') DIRECTOR.refresh();
    art3d(); SHELVES.start(); ROLLVIEW.mount(); if (S.scene === 'shift') LS.mount();
    if (JUST.box || JUST.arrive || JUST.door) setTimeout(() => { JUST.box = JUST.arrive = JUST.door = false; }, 0);
  }
  // ---------- 3D art ----------
  // Every room is drawn live in 3D when the browser has WebGL 2; otherwise films and stills of the same scenes take its
  // place. The hall, the last shift and the inner door are one 3D scene: the camera only moves on.
  function art3d() {
    const kind = {lab: 'lab', dawn: 'finale', dispatch: 'orbit', chamber: 'hall', shift: 'hall', door: 'hall'}[S.scene];
    const host = kind && $({lab: '.lab-head', dawn: '.finale', dispatch: '.dispatch-art', chamber: '.hall-stage', shift: '.shift-stage', door: '.door-head'}[S.scene]);
    const hall = S.scene === 'chamber';
    let live = false;
    if (typeof MG3D !== 'undefined') {
      const state = kind === 'lab' ? {data: DATA, filed: M.map((g, j) => !!S.certs[j]), sel: S.tray, gate: !!S.gate} : kind === 'orbit' ? {data: DATA, media: MEDIA.earth()}
        : kind === 'hall' ? {data: DATA, hall: HALL.ART, focus: hall ? S.hall.focus : null, door: !!S.hall.survey, quiet: QUIET, intro: hall && !S.hall.seen && !reduced(), screen: HALL.screenMode(), shift: hall ? null : S.scene === 'shift' ? LS.state() : {view: 'door', lit: !!S.lit}} : {data: DATA};
      if (host && !params.has('no3d')) { try { live = MG3D.attach(kind, host, state); } catch (e) { console.warn('3D art skipped:', e); } }
      if (!live) MG3D.detach();
    }
    // the laboratory film has a second loop with the doorway open, for after the dials have caught
    if (host && !live && hall) { MEDIA.hide(); HALL.film(host); } else if (host && !live && kind === 'hall') { MEDIA.hide(); HALL.film(null); LS.still(host, S.scene === 'door' ? 'door' : LS.view()); } else if (host && !live) { HALL.film(null); MEDIA.show(kind === 'lab' && S.gate ? 'labOpen' : kind, host); } else { MEDIA.hide(); HALL.film(null); }
    if (hall && !S.hall.seen && reduced()) { S.hall.seen = true; save(true); }
  }
  // The hall's scene says when its way in has finished, and which piece a click picked.
  window.addEventListener('mg3d-phase', e => {
    const d = e.detail || {}; if (d.kind !== 'hall') return;
    if (d.was === 'intro') { if (!S.hall.seen) { S.hall.seen = true; save(true); } HALL.fresh(); }
    if (d.was === 'travel' && d.phase === 'focus' && document.activeElement === document.body) toPanel();   // the walk to the door has ended
  });
  window.addEventListener('mg3d-piece', e => { if (S.scene === 'chamber') ACT.piece({k: e.detail || ''}); else if (S.scene === 'shift') LS.piece(e.detail || ''); });
  // If live 3D stops (for example the graphics context is lost), the films take over.
  window.addEventListener('mg3d-failed', () => art3d());
  // Clicking a capsule in the 3D laboratory picks that sample, as its tray button does.
  window.addEventListener('mg3d-select', e => { if (S.scene === 'lab' && S.tray !== e.detail) { S.tray = e.detail; render(); } });
  function linkProbes() {
    const glow = (k, on) => { $$(`.coupling[data-probe="${k}"]`).forEach(g => g.classList.toggle('lit', on)); $$(`.cpl-row[data-probe="${k}"]`).forEach(r => r.classList.toggle('lit', on)); };
    $$('.coupling, .cpl-row').forEach(el => { const k = el.dataset.probe; el.addEventListener('pointerenter', () => glow(k, true)); el.addEventListener('pointerleave', () => glow(k, false)); });
    $$('.cpl-row button').forEach(b => { b.addEventListener('focus', () => glow(b.dataset.j, true)); b.addEventListener('blur', () => glow(b.dataset.j, false)); });
    $$('.coupling').forEach(g => g.addEventListener('click', () => { const b = $(`.cpl-row[data-probe="${g.dataset.probe}"] button`); if (b) { b.focus(); b.scrollIntoView({block: 'nearest', behavior: reduced() ? 'auto' : 'smooth'}); } }));
  }
  function go(scene) {
    if (!open(scene)) return;
    S.scene = scene; render(); window.scrollTo({top: 0, behavior: 'auto'});
  }
  // From one page of the hall to the next without a cut: the picture is one 3D scene, so its frame slides and resizes from
  // where it stands to where the next page has it, while the words around it change over, and the camera moves on once the
  // frame has settled. A picture that has scrolled out of sight does not travel. The next one fades in where it belongs.
  // Browsers without view transitions, and players who ask for less motion, simply get the next page.
  function change(how) {
    if (!document.startViewTransition || reduced() || params.has('still3d') || document.hidden) return how();
    const st = $('.hall-stage, .door-head'), r = st && st.getBoundingClientRect(), bar = $('#hud').getBoundingClientRect().bottom;
    if (st && Math.min(r.bottom, innerHeight) - Math.max(r.top, bar) < r.height / 2) st.style.viewTransitionName = 'none';
    const t = document.startViewTransition(() => { if (st) st.style.viewTransitionName = ''; if (typeof MG3D !== 'undefined' && MG3D.active === 'hall') MG3D.cue('hold'); how(); });
    t.finished.catch(() => {}); t.ready.catch(() => {});
  }
  function glide(scene) { JUST.door = scene === 'door' && S.scene === 'shift'; change(() => go(scene)); }
  const toStage = (block = 'center') => { const st = $('.hall-stage'); if (st) st.scrollIntoView({block, behavior: reduced() ? 'auto' : 'smooth'}); };
  const toPanel = () => { const b = $('.scan-actions button'); if (b) b.focus({preventScroll: true}); };
  // Both words are in and the terminal is awake. Before anything is searched, the crew sees what the search is for: the
  // camera leaves the hall by the arch, walks up to the inner door and stops under its five signs, and the panel there says
  // what is missing. Skip or Esc goes straight to the door; players who ask for less motion are taken there at once.
  const SURVEY_MS = 9200;
  function survey() {
    if (S.hall.survey) return;
    S.hall.survey = true; S.hall.seen = true; S.hall.focus = 'door'; save(true); render(); toStage();
    if (reduced()) return toPanel();
    if (typeof MG3D !== 'undefined' && MG3D.active === 'hall') MG3D.cue('survey');
    const host = $('.hall-stage'); if (host) host.classList.add('walking');
    LS.passage(host, C.passage.survey, SURVEY_MS, () => { if (host) host.classList.remove('walking'); if (typeof MG3D !== 'undefined' && MG3D.active === 'hall') MG3D.cue('skip'); toPanel(); });
  }
  // The seal has given way: the lock box fades, the room takes the whole page, the camera moves in on the terminal, and the last
  // shift opens on that same picture, in the same place and at the same size. A crew that has seen the opening goes straight over.
  function toShift() {
    if (S.shift.seen || reduced() || !$('.hall-stage') || params.has('still3d')) return glide('shift');
    QUIET = true; S.hall.focus = 'terminal';
    change(() => { render(); window.scrollTo({top: 0, behavior: 'auto'}); });
    setTimeout(() => { QUIET = false; S.hall.focus = null; if (S.scene === 'chamber') go('shift'); }, 2700);
  }
  function tick() {
    const now = Date.now();
    const dt = (now - S.last) / 1000, on = S.started && !S.done && !S.paused;
    if (on && !S.frozen) S.remaining -= dt;
    if (on && S.scene === 'shift') S.shift.time += dt;   // the inspector's stopwatch for this room, which a frozen clock does not stop
    S.last = now;
    const el = $('#clock'); if (el) { el.innerHTML = clockHTML(S.remaining); el.classList.toggle('over', S.remaining < 0); }
    refreshCosts(); if (S.scene === 'shift') LS.tick(); if (CONFIRM.live) CONFIRM.live();
    save(false, true);
  }

  // ---------- actions ----------
  // One press is paid for once. The same try again within half a second is the second half of a double click
  let pressedAt = {k: '', t: 0};
  function twice(k) {
    const now = performance.now(), again = pressedAt.k === k && now - pressedAt.t < 500;
    pressedAt = {k, t: now};
    return again;
  }
  // open entry n of the keepers' roll, at five seconds a look
  function openEntry(n, keyed) {
    const L = C.chamber.archive.seal, what = C.time.what.look(n.toLocaleString('en-GB'));
    confirmRun(what, LOOK_COST, () => {
      noteOverrun(what, LOOK_COST); penalise(LOOK_COST);
      if (!S.seal.looks.includes(n)) S.seal.looks.push(n);
      S.seal.last = n; if (keyed) S.seal.draft = ''; ROLLVIEW.show(n); save(true); render();
      const e = E.rollEntry(n), inp = $('#roll-n'); if (keyed && inp) inp.focus({preventScroll: true});
      status('roll-status', L.row(n.toLocaleString('en-GB'), e.name, e.seal), true);
    });
  }
  const ACT = {
    shelfPause() { SHELVES.toggle(); },
    // the lander goes down through the cloud before the laboratory; the clock starts when it has arrived
    begin() {
      if (S.started) return go('lab');
      const land = () => { S.started = true; S.last = Date.now(); JUST.arrive = true; go('lab'); }, art = $('.dispatch-art');
      if (typeof MG3D !== 'undefined' && MG3D.active === 'orbit') MG3D.cue('descend');
      if (art && !reduced()) { $('.dispatch').classList.add('descending'); art.scrollIntoView({block: 'nearest', behavior: 'smooth'}); }
      LS.passage(art, C.passage.descent, 5200, land);
    },
    tray(d) { S.tray = +d.i; render(); },
    fw(d) { S.fw[S.tray] = d.v; render(); },
    cpl(d) { S.cpl[S.tray][+d.j] = +d.v; render(); },
    svc(d) { S.svc[S.tray] = d.v; render(); },
    qubits(d) { S.qubits[S.tray] = clampQ(S.qubits[S.tray] + +d.step); render(); },
    run() {
      const i = S.tray, f = M[i], L = C.lab.errors;
      if (!S.fw[i]) return status('lab-status', L.framework);
      const g = M.find(x => x.id === S.fw[i]);
      if (g.n !== f.n) return status('lab-status', L.mismatch(g.name, f.n));
      if (S.cpl[i].some(v => v === null)) return status('lab-status', L.couplings);
      const mask = S.cpl[i].slice();
      if (S.svc[i] !== 'quantum') return confirmRun(C.time.what.optimiser(f.id), OPT_COST, () => JOB.optimise(i, mask));
      if (!S.qpe) return status('lab-status', L.gate);
      if (S.prep[i] == null) return status('lab-status', L.prep);
      const t = S.qubits[i];
      confirmRun(C.time.what.estimator(f.id, t), E.qpeCost(t), () => JOB.estimate(i, mask, t));
    },
    lamp(d) { const k = +d.k; S.lamps[k] = S.lamps[k] ? 0 : 1; render(); },
    gate() {
      const G = C.lab.gate;
      if (twice('lamps' + S.lamps)) return;
      if (S.lamps.join('') === E.gateCode()) { S.qpe = true; save(true); render(); status('lab-status', G.opened, true); return; }
      S.gateTries++; penalise(GATE_COST); status('gate-status', G.wrong);
    },
    prep() {
      const i = S.tray, P = C.lab.prep, inp = $('.trial'), raw = inp ? inp.value : S.trial[i];
      const x = parseFloat(String(raw).trim().replace(/[\u2212\u2013]/g, '-').replace(',', '.'));
      S.trial[i] = raw;
      if (twice('angle' + i + raw)) return;
      if (!Number.isFinite(x)) return status('prep-status', P.bad);
      if (E.prepOK(i, x)) { S.prep[i] = Math.round(x * 10) / 10; save(true); render(); status('lab-status', P.done(gu(S.prep[i], 1)), true); return; }
      S.prepTries++; penalise(PREP_COST); status('prep-status', P.wrong);
    },
    pull() {
      const L = C.lab.lock;
      if (twice('lever' + S.dials)) return;
      if (Object.keys(S.certs).length < 4) return status('lock-status', L.needCerts);
      S.pulls++;
      // A dial catches only when its digit is right and the certificate on the shelf can show it.
      const right = M.filter((g, j) => S.dials[j] === String(g.digit) && E.certSound(j, S.certs[j])).length;
      if (right === 4) {
        S.gate = true; save(true); render(); status('lock-status', L.open, true);
        const live3d = typeof MG3D !== 'undefined' && MG3D.active === 'lab' && !reduced();
        if (live3d) { window.scrollTo({top: 0, behavior: 'smooth'}); MG3D.cue('door'); } else doorwayOpens();
        setTimeout(() => { if (S.scene === 'lab') go('chamber'); }, reduced() ? 0 : live3d ? 3200 : 2300); return;
      }
      penalise(PULL_COST);
      status('lock-status', right ? L.some(right) : L.none);
    },
    // The terminal wakes only for both walls' true words, and says which word it does not know.
    wake() {
      const A = C.chamber.archive, IN = S.arch.in;
      if (!E.greekWord(IN.a) || !E.greekWord(IN.b)) return status('arch-status', A.wakeNo.empty);
      const bad = requestProblem(); if (bad) return status('arch-status', bad);
      const r = E.wallsRight(IN);
      if (!r.a || !r.b) return status('arch-status', !r.a && !r.b ? A.wakeNo.both : !r.a ? A.wakeNo.a : A.wakeNo.b);
      S.arch.woke = true; save(true); render(); status('arch-status', A.woke, true); survey();
    },
    pass() {
      if (!S.arch.woke) return;
      const bad = requestProblem(), what = C.time.what.pass;
      if (bad) return status('arch-status', bad);
      confirmRun(what, E.ARC.pass, () => { noteOverrun(what, E.ARC.pass); penalise(E.ARC.pass); save(true); JOB.pass(); });
    },
    tile(d) { PICK.open(d.s); },
    key(d) {
      if (!padLive()) return status('pad-status', C.door.dead);
      if (d.v === 'clear') S.pin = ''; else if (d.v === 'delete') S.pin = S.pin.slice(0, -1); else if (S.pin.length < 12) S.pin += d.v;
      S.presses++; const o = $('#pin'); if (o) o.innerHTML = S.pin ? esc(S.pin) : '&nbsp;'; status('pad-status', ''); save();
    },
    restore() {
      if (!padLive()) return status('pad-status', C.door.dead);
      if (twice('keypad' + S.pin)) return;
      if (S.pin === DATA.codes[1]) {
        // the word holds: the mission is over from this moment, and the door opens on the round chamber
        S.done = true; S.finished = {used: SHIFT - S.remaining, at: Date.now()}; save(true); tick();
        const live3d = typeof MG3D !== 'undefined' && MG3D.active === 'hall' && !reduced(), head = $('.door-head');
        if (reduced() || !head) return go('dawn');
        window.scrollTo({top: 0, behavior: 'smooth'}); $('.scene.door').classList.add('opening');
        if (live3d) MG3D.cue('open'); else doorwayOpens();
        LS.passage(head, C.passage.opens, live3d ? 3000 : 2300, () => go('dawn')); return;
      }
      pressedAt.k = 'keypad';   // the wrong word empties the keypad, so the second half of a double click finds it empty
      penalise(PIN_COST); S.pin = ''; const o = $('#pin'); if (o) o.innerHTML = '&nbsp;'; status('pad-status', C.door.wrong);
    },
    piece(d) {
      const k = HALL.PIECES.includes(d.k) && (d.k !== 'door' || S.hall.survey) ? d.k : null;
      if (S.hall.focus === k || QUIET) return;
      S.hall.focus = k; S.hall.seen = true; render(); if (k) { toPanel(); toStage('nearest'); }
    },
    // The keeper's seal: strike tiles as an aid, open roll entries at a cost, and try a seal.
    strike(d) { const i = +d.i, a = S.seal.strike, j = a.indexOf(i); if (j < 0) a.push(i); else a.splice(j, 1); save(); render(); },
    tryGrover() {
      if (!S.arch.woke || S.seal.broken) return;
      S.seal.box = true; JUST.box = true; save(true); render();
      const b = $('.lockbox'); if (b) setTimeout(() => b.scrollIntoView({block: 'start', behavior: reduced() ? 'auto' : 'smooth'}), reduced() ? 0 : 350);
    },
    look() {
      const L = C.chamber.archive.seal, raw = String(($('#roll-n') || {}).value || '').replace(/[,\s]/g, ''), n = /^\d+$/.test(raw) ? +raw : NaN;
      if (!E.rollEntry(n)) return status('roll-status', L.bad);
      openEntry(n, true);
    },
    lookAt(d) { const n = +d.n; if (!E.rollEntry(n)) return; if (S.seal.looks.includes(n)) { S.seal.last = n; ROLLVIEW.show(n); render(); return; } openEntry(n, false); },
    breakSeal() {
      const L = C.chamber.archive.seal, v = String(($('#seal-in') || {}).value || '').trim();
      if (!v || twice('seal' + v)) return;
      if (E.sealOk(v)) {
        // the lock box turns its lock, and the last shift begins where the light goes
        const done = () => { S.seal.broken = true; S.seal.tried = ''; S.seal.sealDraft = ''; save(true); if (S.scene === 'chamber') toShift(); };
        const box = $('.lockbox');
        if (box && !reduced()) { box.classList.add('unlocking'); status('seal-status', L.unlocking, true); setTimeout(done, 1100); } else done();
        return;
      }
      noteOverrun(C.time.what.seal, SEAL_COST); penalise(SEAL_COST); S.seal.tried = v; S.seal.sealDraft = v; save(true); render(); status('seal-status', L.wrong);
      const d = $('.seal-dial'); if (d && !reduced()) { d.classList.remove('wrong'); void d.offsetWidth; d.classList.add('wrong'); }
    },
    hallBack() { const was = S.hall.focus; S.hall.focus = null; render(); const t = was && $(`[data-key="scan-${was}"]`); if (t) t.focus({preventScroll: true}); },
    // from the terminal's or the door's reading panel down to the terminal itself
    hallUse() {
      S.hall.focus = null; render();
      const el = $('#piece-terminal'); if (!el) return;
      el.scrollIntoView({behavior: reduced() ? 'auto' : 'smooth', block: 'start'});
      el.classList.add('scan-target'); setTimeout(() => el.classList.remove('scan-target'), 1900);
      const b = el.querySelector('input, button'); if (b) b.focus({preventScroll: true});
    },
    toShift() { toShift(); },
    hallSkip() { if (typeof MG3D !== 'undefined' && MG3D.active === 'hall') MG3D.cue('skip'); HALL.skip(); S.hall.seen = true; save(true); render(); },
    hint() { HINT.open(); },
    pause() { PAUSE.open(); },
    again() { if (confirm('Start a new mission? This clears the current team’s progress.')) { S = fresh(); save(true); render(); window.scrollTo(0, 0); } }
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act],[data-go]');
    if (!b || b.disabled || b.closest('#job')) return;
    if (b.dataset.go) { go(b.dataset.go); return; }
    const fn = ACT[b.dataset.act] || LS.ACT[b.dataset.act]; if (fn) fn(b.dataset, b, e);
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.dial !== undefined) {
      const j = +t.dataset.dial; t.value = t.value.replace(/\D/g, '').slice(-1); S.dials[j] = t.value; save();
      if (t.value && j < 3) { const n = $(`[data-dial="${j + 1}"]`); if (n) { n.focus(); n.select(); } }
    } else if (t.id === 'orbitals') {
      const k = +t.value; $('#k-out').textContent = k; $('#k-classical').textContent = scaleText(k); $('#k-qubits').textContent = k;
    }
  });
  document.addEventListener('keydown', e => {
    // a key that is held presses once where a press costs time
    if (e.repeat && e.key === 'Enter' && e.target.closest && e.target.closest('[data-act="pull"], [data-dial], [data-act="gate"], [data-act="prep"], .trial, [data-act="restore"], [data-act="breakSeal"], #seal-in, [data-h="take"], [data-c="yes"]')) { e.preventDefault(); return e.stopImmediatePropagation(); }
    if (e.key === 'Escape' && !$('dialog[open]') && (LS.skipPassage() || (S.scene === 'shift' && LS.opening() && (LS.ACT.shiftSkip(), true)))) { e.preventDefault(); return; }
    if (e.key === 'Escape' && S.scene === 'chamber' && !$('dialog[open]')) {
      if (S.hall.focus) { e.preventDefault(); ACT.hallBack(); } else if ($('.hall-stage[data-phase="intro"]')) { e.preventDefault(); ACT.hallSkip(); }
    }
    if (e.key === 'Enter' && e.target.dataset && e.target.dataset.dial !== undefined) { e.preventDefault(); ACT.pull(); }
    if (e.key === 'Enter' && e.target.id === 'roll-n') { e.preventDefault(); ACT.look(); }
    if (e.key === 'Enter' && e.target.id === 'seal-in') { e.preventDefault(); ACT.breakSeal(); }
    if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('wordin') && !S.arch.woke) { e.preventDefault(); ACT.wake(); }
    if (S.scene === 'door' && !$('dialog[open]') && /^[0-9]$/.test(e.key) && !(e.target.tagName === 'INPUT')) ACT.key({v: e.key});
  });

  // ---------- dialogs ----------
  // The Hint button follows the crew's progress (ENGINE.hintStep) and checks the crew's entries in the order of play
  // (ENGINE.firstWrong). The window shows only the hints for the current step; hints for finished steps drop away.
  const HINT = {
    idOf: st => (st && st.i != null ? M[st.i].id : ''),
    tierHTML: (t, id) => (Array.isArray(t) ? `<p class="hint-verse">${t.map(l => `<span>${l}</span>`).join('')}</p>` : `<p>${typeof t === 'function' ? t(id) : t}</p>`),
    stepName(st) { const d = C.hints.steps[st.type]; return d ? (typeof d.name === 'function' ? d.name(HINT.idOf(st)) : d.name) : ''; },
    // The red warning for a wrong entry, and the clue that goes with it.
    warning(wr) {
      const W = C.hints.warn, id = HINT.idOf(wr), K = String(wr.k || '').toUpperCase();
      switch (wr.w) {
        case 'fw': return [W.fw(id), W.fwClue(id)];
        case 'cpl': return [W.cpl(id), W.cplClue];
        case 'lamps': return [W.lamps, W.lampsClue[wr.why]];
        case 'trial': return [W.trial(id), W.trialClue(wr.runs)];
        case 'cert': { const c = W.certClue[wr.why]; return [W.cert(id), typeof c === 'function' ? c(id) : c]; }
        case 'dial': return [W.dial(id), W.dialClue[wr.why]];
        case 'length': return [W.wallLength(K, wr.n, wr.m), W.wallLengthClue];
        case 'latin': return [W.wallLatin(K), W.wallLatinClue];
        case 'word': return [W.wallWord(K), W.wallWordClue[wr.k]];
        case 'pair': return [W.pair, W.pairClue];
        case 'ending': return [W.ending, W.endingClue];
        case 'sweep': return [W.sweep, W.sweepClue];
        case 'scanner': return [W.scanner, W.scannerClue];
        case 'stray': return [W.stray(wr.r, wr.c), W.strayClue];
        case 'seal': return [W.seal, W.sealClue];
        case 'few': return [W.few(wr.k), W.fewClue];
        case 'many': return [W.many(wr.k), W.manyClue];
        case 'sign': {
          const n = E.glyphName(wr.s).toLowerCase(), rows = E.signRows(wr.s);
          return [W.sign(n), W.signClue(n, `${rows.length > 1 ? 'rubbings' : 'rubbing'} ${rows.join(' and ')}`, rows.includes(E.ARC.conditions.mirror))];
        }
      }
      return ['', ''];
    },
    entryHTML(h, tiers, id) {
      const U = C.hints.ui;
      if (h.kind === 'tier') return `<li class="hint-tier">${HINT.tierHTML(tiers[h.tier], id)}</li>`;
      if (h.kind === 'progress') return `<li class="hint-progress"><p class="progress-head">${U.progressHead}</p><p>${h.text}</p><p class="fine">${U.when(h.left)}</p></li>`;
      return `<li class="hint-warn"><p class="warn-line">${h.text}</p><p>${h.clue}</p><p class="fine">${U.when(h.left)}</p></li>`;
    },
    open() {
      const st = E.hintStep(S), H = C.hints, U = H.ui, def = H.steps[st.type], dlg = $('#modal'); dlg.onclose = null;
      const id = HINT.idOf(st), tiers = def ? def.tiers : [];
      let body = '', button = '';
      if (!def) body = `<p>${U.over}</p>`;
      else {
        const seen = S.hintLog.filter(h => (h.kind === 'tier' ? h.type === st.type : h.key === st.key)), n = S.hints[st.type] || 0;
        body = seen.length ? `<ol class="hint-list">${seen.map(h => HINT.entryHTML(h, tiers, id)).join('')}</ol>` : `<p>${U.intro}</p>`;
        if (n >= tiers.length) body += `<p class="fine hint-spent">${U.spent}</p>`;
        body += costLine('hint', HINT_COST);
        button = `<button class="btn primary" data-h="take">${n >= tiers.length ? U.whereNow : seen.length ? U.another : U.take}</button>`;
      }
      const head = def ? `<p class="hint-step"><span class="fine">${U.step}</span><span class="hint-step-name">${HINT.stepName(st)}</span></p>` : '';
      dlg.innerHTML = `<div class="panel glass hint-panel"><h2>${U.title}</h2>${head}${body}<div class="actions">${button}<button class="btn" data-h="close">${U.back}</button></div></div>`;
      dlg.onclick = e => { const b = e.target.closest('[data-h]'); if (!b) return; if (b.dataset.h === 'take') HINT.take(); else dlg.close(); };
      if (!dlg.open) dlg.showModal();
      const last = dlg.querySelector('.hint-list > li:last-child'); if (last) last.scrollIntoView({block: 'nearest'});
    },
    // A hint: the first wrong entry if there is one, else the next hint for this step, else where the crew stands in it.
    take() {
      const st = E.hintStep(S), def = C.hints.steps[st.type];
      if (!def || twice('hint')) return;
      const wr = E.firstWrong(S), entry = {key: st.key, left: Math.round(S.remaining - HINT_COST)}, n = S.hints[st.type] || 0;
      // The same warning is not sold twice while the step still has hints nobody has read. It stands above them in the list.
      const [text, clue] = wr ? HINT.warning(wr) : [], last = S.hintLog.filter(h => h.kind === 'warn').pop(), said = last && last.text === text && n < def.tiers.length;
      if (wr && !said) Object.assign(entry, {kind: 'warn', type: wr.type, w: wr.w, text, clue});
      else {
        if (n < def.tiers.length) { Object.assign(entry, {kind: 'tier', type: st.type, tier: n}); S.hints[st.type] = n + 1; }
        else Object.assign(entry, {kind: 'progress', type: st.type, text: def.progress(E.progress(S, st.type, st.i), HINT.idOf(st), C.shift.crew)});
      }
      S.hintLog.push(entry); S.hintCount++;
      noteOverrun(C.time.what.hint, HINT_COST); penalise(HINT_COST); save(true); HINT.open();
    }
  };
  const PAUSE = {
    open() {
      S.paused = true; tick(); const dlg = $('#modal');
      dlg.innerHTML = `<div class="panel glass"><h2>Mission paused</h2><p>The clock has stopped, and nothing will change until you come back.</p><div class="actions"><button class="btn primary" data-p="resume">Resume the mission</button><button class="btn" data-p="reset">Reset for a new team</button></div></div>`;
      dlg.onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return;
        if (b.dataset.p === 'resume') { dlg.close(); }
        else if (b.dataset.p === 'reset') { if (b.dataset.armed) { S = fresh(); dlg.close(); save(true); render(); window.scrollTo(0, 0); } else { b.dataset.armed = '1'; b.textContent = 'Press again and all progress is lost'; } } };
      dlg.onclose = () => { S.paused = false; S.last = Date.now(); dlg.onclose = null; tick(); };
      if (!dlg.open) dlg.showModal();
    }
  };
  const CONFIRM = {
    live: null,
    // A press that comes while the window is still opening does not count, so a double tap on the button behind it buys nothing.
    // opt.live: the balance in the window follows the clock while it is open, and if the clock has run so low meanwhile that the
    // run would now end in overtime, the first press shows that warning and the next one accepts it.
    ask(what, sec, yes, opt = {}) {
      const T = C.time, dlg = $('#modal'); let over = false, seen = '', from = performance.now(), used = false;
      const text = () => {
        const k = stake(sec).key, l = opt.live ? onClock() : S.remaining; over = l - sec < 0;
        return `<h2${over ? ' class="warn-head"' : ''}>${over ? T.overTitle : !opt.live || (sec >= CONFIRM_AT && !opt.also) ? T.confirmTitle : opt.also && k !== 'half' && k !== 'all' && sec < CONFIRM_AT ? T.againTitle : T.worthTitle}</h2>${opt.also ? `<p>${opt.also}</p>` : ''}<p class="cost-warn">${T.confirm(what, sec, l)}${opt.live && !over && T.much[k] ? ` ${T.much[k]}` : ''}</p>${over ? `<p class="overrun"><span class="overrun-text">${T.over(sec, l)}</span></p>` : ''}`;
      };
      const draw = () => { const h = text(); if (h === seen) return; seen = h; $('#ask').innerHTML = h; $('#ask').parentNode.classList.toggle('past', over); };
      dlg.innerHTML = `<div class="panel enamel"><div id="ask"></div><div class="actions"><button class="btn primary" data-c="yes">Run it</button><button class="btn" data-c="no">Not now</button></div></div>`; draw();
      CONFIRM.live = opt.live ? draw : null; dlg.onclose = () => { if (!dlg.open) { CONFIRM.live = null; dlg.onclose = null; } };
      dlg.onclick = e => {
        const b = e.target.closest('[data-c]'); if (!b || used) return;
        if (b.dataset.c === 'yes') {
          const was = over, now = performance.now(); if (now - from < 350) return;
          if (opt.live) { draw(); if (over && !was) { from = now; return; } }
        }
        used = true; CONFIRM.live = null; dlg.close(); if (b.dataset.c === 'yes') yes();
      };
      if (!dlg.open) dlg.showModal();
    }
  };
  const PICK = {
    open(s) {
      const dlg = $('#modal'), cur = S.notebook[s] || '';
      dlg.innerHTML = `<div class="picker glass"><h2>${D.sign(s)}${E.glyphName(s)}</h2><div class="letters">${[...E.GREEK].map(l => `<button class="${cur === l ? 'on' : ''}" data-l="${l}" aria-label="${l}">${l}</button>`).join('')}</div><div class="actions" style="display:flex;gap:10px;margin-top:14px"><button class="btn" data-l="">No letter</button><button class="btn" data-l="close">Close</button></div></div>`;
      dlg.onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; const l = b.dataset.l; if (l !== 'close') { if (l) S.notebook[s] = l; else delete S.notebook[s]; const was = S.lit; S.lit = E.lintelLit(S.notebook); if (S.lit && !was) S.litAt = Date.now(); } dlg.close(); render(); };
      dlg.onclose = null; if (!dlg.open) dlg.showModal();
      const on = dlg.querySelector('.letters .on') || dlg.querySelector('.letters button'); if (on) on.focus();
    }
  };

  // A wall word with the wrong number of letters cannot be given to the archive.
  function requestProblem() {
    const p = E.archiveProblem(S.arch.in);
    return p && p.kind === 'length' ? C.chamber.archive.problem.length(p.line, p.n) : '';
  }
  function refreshLetters() {
    const IN = S.arch.in;
    ['a', 'b'].forEach(k => { const w = [...E.greekWord(IN[k])]; $$(`[data-pairs="${k}"] .let`).forEach((el, j) => { el.textContent = w[j] || ''; }); });
  }

  // The mirrored copy (copy C, the archive's true condition) is drawn as a true mirror image: its signs run right to left and each is flipped.
  function MIRRORED(k) { return 'ABCD'[k] === E.ARC.conditions.mirror; }

  // ---------- the service jobs ----------
  // Playback runs at 1×, 0.5× or 0.25×. Each job's length is given for the old 1×; the new 1× plays twice as fast.
  const JOB_PACE = 2;
  const JOB = {
    run: null,
    shell(title, sub, split) {
      const dlg = $('#job');
      dlg.innerHTML = `<div class="job enamel"><header class="job-head"><h2>${title}</h2><p class="job-sub" id="job-sub">${sub}</p></header>
        <div class="readout paper${split ? ' split' : ''}" id="job-plot"></div><p class="job-caption" id="job-cap" aria-live="polite"></p>
        <div class="transport" id="job-transport"><button class="btn small" data-j="hold">Pause</button><input type="range" min="0" max="1000" value="0" id="job-scrub" aria-label="Playback position"><div class="speeds" role="group" aria-label="Playback speed">${[0.25, 0.5, 1].map(v => `<button data-j="speed" data-v="${v}" class="${v === 1 ? 'on' : ''}">${v}×</button>`).join('')}</div><button class="btn small" data-j="cancel">Cancel</button></div>
        <div class="job-actions" id="job-actions"></div></div>`;
      dlg.oncancel = e => { e.preventDefault(); JOB.again = null; JOB.stop(); render(); };
      if (!dlg.open) dlg.showModal();
    },
    animate(seconds, draw, finish) {
      const st = {pos: 0, max: 0, prev: performance.now(), speed: 1, hold: false, draw, finish, seconds, done: false};
      JOB.run = st;
      const frame = now => {
        if (JOB.run !== st || st.done) return;
        if (!st.hold) { st.pos = Math.min(1, st.pos + Math.max(0, now - st.prev) * st.speed * JOB_PACE / (seconds * 1000)); st.max = Math.max(st.max, st.pos); draw(st.pos); const sc = $('#job-scrub'); if (sc) sc.value = String(Math.round(st.pos * 1000)); if (st.pos >= 1) return JOB.end(); }
        st.prev = now; requestAnimationFrame(frame);
      };
      draw(0);
      if (reduced()) JOB.end(); else requestAnimationFrame(frame);
    },
    end() { const st = JOB.run; if (!st || st.done) return; st.done = true; st.draw(1); const t = $('#job-transport'); if (t) t.hidden = true; st.finish(); },
    stop() { JOB.run = null; const d = $('#job'); if (d.open) d.close(); },
    // the run window that has found the record leads on to the maker's page; every other one gives the page back as it was
    close() { JOB.run = null; const d = $('#job'), on = S.scene === 'shift' && S.shift.view === 'record'; if (d.open) d.close(); if (on) glide('shift'); else render(); },

    optimise(i, mask) {
      const f = M[i], run = S.runs[i]++, o = E.optimise(i, mask, run), frames = o.frames;
      const prev = S.optLog[i].slice(-4), ghosts = prev.map(p => E.optimise(i, p.mask, p.run).frames.map(({k, E: e}) => ({k, E: e})));
      S.optLog[i].push({run, fw: S.fw[i], mask: mask.slice(), report: o.report});
      noteOverrun(C.time.what.optimiser(f.id), OPT_COST); penalise(OPT_COST); save(true);
      const earlier = prev.length ? ' ' + C.lab.earlier(prev.map(p => gu(p.report, 1))) : '';
      JOB.shell(C.lab.services.classical.name, `Sample ${f.id}, run ${run + 1}`, true);
      const ref = M.find(g => g.id === S.fw[i]).reference;
      const draw = p => {
        const idx = Math.min(frames.length - 1, Math.floor(p * (frames.length - 1))), fr = frames[idx];
        $('#job-plot').innerHTML = `<div class="scan">${D.scan(i, {probes: false, rho: fr.rho})}</div><div>${D.optimiser(frames, fr.k, ref, ghosts)}</div>`;
        $('#job-cap').textContent = p < 1 ? `Step ${fr.k} of ${o.steps}.` : `Finished after ${o.steps} steps at ${gu(o.report, 1)} GU.${earlier}`;
      };
      JOB.animate(6, draw, () => {
        $('#job-actions').innerHTML = `<button class="btn primary" data-j="file">File ${gu(o.report, 1)} GU for sample ${f.id}</button><button class="btn" data-j="cancel">Discard</button>`;
        JOB.onFile = () => { S.certs[i] = {E: o.report, dp: 1, svc: 'classical', fw: S.fw[i], mask: mask.slice(), run: run + 1}; save(true); JOB.close(); };
      });
    },
    estimate(i, mask, t) {
      const start = 'warm', f = M[i], rd = E.readings(i, mask, start, t).map(r => ({...r, n: Math.round(1000 * r.p)})).filter(r => r.n > 0);
      const ref = M.find(g => g.id === S.fw[i]).reference, width = 1024 / 2 ** t, dp = E.dpFor(width), Q = C.lab.qubits;
      noteOverrun(C.time.what.estimator(f.id, t), E.qpeCost(t)); penalise(E.qpeCost(t));
      JOB.shell(C.lab.services.quantum.name, `Sample ${f.id}, ${t} phase qubits, prepared from ${gu(S.prep[i], 1)} GU`, false);
      let sel = null;
      // Shots for the animation, drawn from the readings' own distribution.
      const cum = []; let acc = 0; rd.forEach(r => { acc += r.p; cum.push(acc); });
      const shot = () => { const u = Math.random() * acc; let lo = 0, hi = cum.length - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] < u) lo = mid + 1; else hi = mid; } return rd[lo].bin; };
      const bitsOf = m => Array.from({length: t}, (_, j) => Math.floor(m / 2 ** (t - 1 - j)) % 2);
      // When the selected bar is too thin to see in the overview, draw a close-up beside it.
      const core = rd.filter(r => r.n >= 5), spanAll = Math.max(...core.map(r => r.E), ref) - Math.min(...core.map(r => r.E), ref) + 6;
      const show = grow => {
        const plot = $('#job-plot'), zoom = sel != null && width * 620 / spanAll < 6;
        plot.classList.toggle('zoom', zoom);
        const narrow = window.innerWidth < 760;
        plot.innerHTML = zoom ? `<div>${D.readout(rd, {ref, refDp: 8, sel, grow, dp, W: narrow ? 440 : 600})}</div><div>${D.closeup(rd, sel, ref, dp, narrow ? 400 : 520)}</div>` : D.readout(rd, {ref, refDp: 8, sel, grow, dp});
      };
      // The circuit runs for the first part of the job; its last stretch shows single shots at the outputs,
      // a new one about every tenth of a second, then the readings pile up in the histogram.
      const CP = 0.66, PER = 70, SHOTS = Math.ceil((1 - D.SAMPLE) * PER);
      let shotK = -1, shotBits = null;
      const draw = p => {
        const cap = $('#job-cap');
        if (p < CP) {
          const cp = p / CP, sampling = cp >= D.SAMPLE;
          if (sampling) { const k = Math.floor((cp - D.SAMPLE) * PER); if (k !== shotK) { shotK = k; shotBits = bitsOf(shot()); } }
          $('#job-plot').classList.remove('zoom');
          $('#job-plot').innerHTML = D.circuit(t, cp, sampling ? shotBits : null);
          cap.textContent = sampling ? C.lab.sampling(shotK + 1) : '';
        } else {
          const g = Math.min(1, (p - CP) / 0.3); show(g);
          cap.textContent = p < 1 ? C.lab.sampling(Math.round(SHOTS + (1000 - SHOTS) * g)) : C.lab.readingsDone(spacingText(width));
        }
      };
      JOB.animate(8, draw, () => {
        const pick = bin => {
          sel = bin; show(1);
          const r = rd.find(x => x.bin === bin);
          $('#job-cap').textContent = `Selected ${gu(r.E, dp)} GU, seen in ${r.n} of 1,000 readings.`;
          $$('#job-list button').forEach(b => b.classList.toggle('on', +b.dataset.bin === bin));
          $('#job-file').innerHTML = `<button class="btn primary" data-j="file">File ${gu(r.E, dp)} GU for sample ${f.id}</button>`;
          JOB.onFile = () => { S.certs[i] = {E: r.E, dp, svc: 'quantum', qubits: t, fw: S.fw[i], mask: mask.slice(), share: r.n}; save(true); JOB.close(); };
        };
        $('#job-plot').insertAdjacentHTML('afterend', `<div class="reading-list" id="job-list" role="group" aria-label="Readings, lowest energy first">${rd.map(r => `<button data-bin="${r.bin}">${gu(r.E, dp)} GU, ${r.n}</button>`).join('')}</div>`);
        JOB.pick = pick;
        JOB.again = {i, mask};
        $('#job-actions').innerHTML = `<span id="job-file"></span><div class="job-qubits"><span class="fine">${Q.label}</span>${stepper(S.qubits[i], 'job')}<button class="btn small" data-j="again">${Q.again}</button>${costLine('run', E.qpeCost(S.qubits[i]), 'job-qcost')}</div><button class="btn" data-j="cancel">Discard</button>`;
      });
    },
    // The classical pass: records checked one at a time for a fixed stretch of the mission, then a forecast. Watching it
    // again costs nothing and finds nothing new.
    pass(again) {
      const A = C.chamber.archive, P = A.pass, f = E.forecast(S.remaining), found = !again && rand() < E.passChance(), total = E.ARC.pass * E.ARC.rate;
      S.arch.sized = true; save(true);
      JOB.shell(P.title, A.size(E.HALL.toLocaleString('en-GB')), false);
      const titles = A.record.titles, addrOf = n => (n * 2654435761 + 97) % E.HALL;
      const draw = p => {
        const n = Math.floor(p * 400), done = Math.round(total * Math.min(1, p));
        const rows = Array.from({length: 7}, (_, j) => { const m = n + j; return `<li><span class="addr-bits">${groupBits(addrOf(m), E.ARC.bits)}</span><span>${titles[m % titles.length]}</span><span class="no">${icon.cross}</span></li>`; }).join('');
        $('#job-plot').innerHTML = `<div class="pass"><p class="pass-count">${P.checking(done.toLocaleString('en-GB'))}</p><ol class="pass-rows">${rows}</ol></div>`;
        $('#job-cap').textContent = '';
      };
      JOB.animate(5, draw, () => {
        const hrs = Math.floor(f.expected / 3600), mins = Math.round((f.expected % 3600) / 60);
        const vals = [f.N.toLocaleString('en-GB'), f.rate.toLocaleString('en-GB'), `${hrs} hours ${mins} minutes`, mmss(f.remaining), `${(100 * f.chance).toFixed(2)}%`];
        $('#job-plot').innerHTML = `<table class="forecast"><tbody>${A.forecast.map((l, j) => `<tr><th>${l}</th><td>${vals[j]}</td></tr>`).join('')}</tbody></table>`;
        if (found) { S.slip = {ok: true, kind: 'found', via: 'pass', address: E.ADDRESS, words: E.trueWords()}; save(true); }
        $('#job-cap').textContent = found ? A.foundByPass : '';
        $('#job-actions').innerHTML = `<button class="btn primary" data-j="close">${S.scene === 'shift' ? 'Back to the search' : 'Back to the terminal'}</button>`;
      });
    },
    // One run of Grover's machine. The samples were drawn and paid for before this window opened (shift.js), and they wait in
    // S.shift.run until the crew has found the record or used its checks, so closing the window or reloading the page loses
    // nothing. The circuit turns, the samples pile up by aisle, and then the crew chooses a bar. That costs nothing and shows the
    // labels of the shelves behind it, one for each sample. Opening a shelf uses a check. Until the first one is opened the crew
    // may buy four more samples, which pile up on the ones it has. All bars look alike until one is chosen, and neither the
    // window nor a label says which aisle is right. seen: the samples have been watched already, so the bars stand at once. The
    // settings in the heading are those of the run, whatever the page behind it shows by now.
    grover(seen) {
      const T = C.shift.tune, L = T.job, run = S.shift.run, row = S.shift.trials.find(t => t.id === run.id), titles = C.chamber.archive.record.titles;
      // what stands on a wrong shelf: always the same page for one aisle of one run, and never the same page twice in a run
      const titleOf = a => { const at = x => (x * 7 + run.id * 3) % titles.length, was = run.wrong[0]; return titles[was && was !== a && at(was) === at(a) ? (at(a) + 1) % titles.length : at(a)]; };
      const text = {alt: L.alt, axis: L.axis, count: L.count, nowhere: n => L.nowhere(n, run.n), bar: L.bar}, CP = 0.5, empty = run.counts.every(k => !k);
      let sel = 0, crossed = run.wrong.slice();
      const left = () => E.ARC.checks - run.wrong.length;
      // the first m samples counted, in the order in which they came in
      const upTo = m => { const c = Array(run.counts.length).fill(0); let none = 0; for (const [a] of run.seen.slice(0, m)) if (a) c[a - 1]++; else none++; return {counts: c, none}; };
      const plot = (opts = {}) => { $('#job-plot').innerHTML = D.aisles(run, {sel, wrong: crossed, text, ...opts}); };
      let said = null;   // a caption is written once, however many pictures are drawn above it, so that a screen reader says it once
      const cap = (t, good) => { const c = $('#job-cap'); if (t !== said) c.innerHTML = said = t; c.classList.toggle('good', !!good); };
      const button = ([kind, label, main, extra]) => `<button class="btn${main ? ' primary' : ''}" data-j="${kind}">${label}${extra || ''}</button>`;
      const acts = list => { $('#job-actions').innerHTML = list.map(button).join(''); };
      // when the button that was pressed has gone, the keyboard goes on from the next thing to press
      const hand = to => { const a = document.activeElement, b = $(to); if (b && (!a || a === document.body || a === $('#job'))) b.focus({preventScroll: true}); };
      // what the crew can do while the samples are open: check the aisle it chose, add to the samples, or go back to the settings
      const offer = () => {
        const add = E.canAdd(run) && S.shift.run === run;
        acts([...(sel ? [['do', L.check(sel), true]] : []), ...(add ? [['more', L.more, false, `<span class="cost">+${mmss(E.moreCost(run.turns))}</span>`]] : []), ['cancel', L.later]]);
        if (add) $('#job-actions [data-j="more"]').insertAdjacentHTML('afterend', `<span class="fine job-until">${L.until}</span>`);
      };
      const bars = (off, counts = run.counts) => {
        const old = $('#job-list'), html = counts.map((n, i) => { const out = crossed.includes(i + 1); return n ? `<button data-bin="${i + 1}" class="${sel === i + 1 ? 'on' : ''}${out ? ' out' : ''}" ${out || off ? 'disabled' : ''}>${out ? icon.cross : ''}${L.bar(i + 1, n)}</button>` : ''; }).join('');
        if (old) old.innerHTML = html; else $('#job-shelves').insertAdjacentHTML('beforebegin', `<div class="reading-list grow" id="job-list" role="group" aria-label="${L.list}">${html}</div>`);
      };
      // the labels behind the chosen bar, on the plates that hang in the aisle: open is the shelf the terminal is opening
      const shelves = open => {
        const box = $('#job-shelves'), names = sel ? E.labelsIn(run, sel) : [];
        box.hidden = false; box.dataset.many = names.length > 24 ? 'yes' : '';
        box.innerHTML = sel ? `<header><h3>${L.shelf(sel)}</h3><p class="fine">${L.fresh}</p></header><ol class="plates${open ? ' still' : ''}">${names.map((x, i) => `<li class="plate-tag${x === open ? ' open' : ''}" style="--i:${Math.min(i, 24)}">${x}</li>`).join('')}</ol>` : `<p>${L.shelves}</p>`;
      };
      const pick = a => {
        if (!run.counts[a - 1] || run.wrong.includes(a) || S.shift.run !== run) return;
        sel = a; plot(run.before ? {before: run.before} : {}); $$('#job-list button').forEach(b => b.classList.toggle('on', +b.dataset.bin === a));
        shelves(); cap(L.chosen(a, run.counts[a - 1], run.n)); offer();
      };
      const choose = () => { JOB.pick = pick; JOB.onDo = () => { if (sel) check(sel); }; JOB.onMore = () => LS.addSamples(added); };
      const idle = () => { JOB.pick = JOB.onDo = JOB.onMore = null; };
      // A check is settled and saved the moment it is made. The window takes a second to open the shelf and show what is there.
      const check = a => {
        if (S.shift.run !== run || !run.counts[a - 1] || run.wrong.includes(a)) return;
        const right = E.aisleHolds(run, a), shelf = E.shelfIn(run, a), others = new Set(E.labelsIn(run, a)).size > 1, title = titleOf(a), me = JOB.run;
        if (right) {
          S.slip = {ok: true, kind: 'found', via: 'grover', address: E.ADDRESS, words: E.trueWords(), reg: run.reg, turns: run.turns, samples: run.n};
          S.shift.run = null; if (row) row.found = a; LS.found();
        } else { run.wrong.push(a); if (row) row.miss = run.wrong.slice(); if (!E.runOpen(run)) S.shift.run = null; }
        save(true); if (typeof DIRECTOR !== 'undefined') DIRECTOR.refresh();
        idle(); acts([]); bars(true); shelves(shelf); cap(L.checking(a, shelf)); $('#job-plot').classList.add('checking');
        setTimeout(() => {
          if (JOB.run !== me || !$('#job').open) return;   // the window was closed meanwhile, and the page behind it already knows
          $('#job-plot').classList.remove('checking'); crossed = run.wrong.slice(); if (!right) sel = 0; plot({found: right}); bars(right || !S.shift.run);
          if (right) { cap(L.found(a, shelf), true); acts([['close', L.read, true]]); hand('#job-actions button'); return; }
          if (S.shift.run) { shelves(); cap(L.wrong(a, title, shelf, others)); offer(); choose(); hand('#job-list button:not(:disabled)'); }
          else { cap(left() ? L.only(a, title, shelf, run.n) : L.spent(a, title, shelf)); acts([['close', L.rerun, true]]); hand('#job-actions button'); }
        }, reduced() ? 0 : 1000);
      };
      // The new samples pile up on the old ones. The chart changes its scale first where it has to, and a fine bronze line stays
      // at the height each bar had.
      const added = () => {
        const old = run.n - E.MORE, was = run.before; idle(); acts([]); sel = 0; bars(true, was); shelves(); $('#job-sub').textContent = L.sub(run.reg, run.turns, run.n);
        JOB.animate(5.2, p => {
          const u = Math.min(1, p / 0.22), m = Math.min(E.MORE, Math.floor(Math.max(0, p - 0.1) / 0.18));
          plot({shown: upTo(old + m), before: was, k: u * u * (3 - 2 * u)}); cap(L.adding(m, E.MORE));
        }, () => { plot({before: was}); bars(); shelves(); cap(`${L.added(run.n, was.filter(Boolean).length)} <strong>${L.ask}</strong>`); offer(); choose(); hand('#job-list button:not(:disabled)'); });
      };
      JOB.shell(T.machine.name, L.sub(run.reg, run.turns, run.n), false); idle(); $('#job .job').classList.add('run-window');
      $('#job-plot').insertAdjacentHTML('afterend', '<section class="shelf-tags grow" id="job-shelves" aria-live="polite" hidden></section>');
      $('#job-transport [data-j="cancel"]').textContent = L.later;   // the samples are kept, so leaving cancels nothing
      const draw = p => {
        if (p < CP) { $('#job-plot').innerHTML = D.groverCircuit(run.reg, p / CP, run.turns, false, L.stabiliser); cap(L.turning); return; }
        const m = Math.round(run.n * Math.min(1, (p - CP) / 0.42)); plot({shown: upTo(m)}); cap(L.sampling(m, run.n));
      };
      const ready = () => {
        plot(run.before ? {before: run.before} : {}); if (empty) { S.shift.run = null; save(true); cap(L.none); acts([['close', L.rerun, true]]); return; }
        bars(); shelves(); cap(`<strong>${L.ask}</strong> ${L.how(left())}`); offer(); choose();
      };
      if (seen) { JOB.run = {done: true, draw}; $('#job-transport').hidden = true; ready(); } else JOB.animate(11, draw, ready);
    }
  };
  document.addEventListener('click', e => {
    if (!e.target.closest('#job')) return;
    const b = e.target.closest('[data-j]'), st = JOB.run;
    const stem = e.target.closest('.stem'), lb = e.target.closest('#job-list button');
    if ((stem || lb) && JOB.pick) { JOB.pick(+(stem || lb).dataset.bin); return; }
    if (!b) return;
    const k = b.dataset.j;
    if (k === 'hold' && st) { st.hold = !st.hold; st.prev = performance.now(); b.textContent = st.hold ? 'Play' : 'Pause'; }
    else if (k === 'speed' && st) { st.speed = +b.dataset.v; $$('.speeds button').forEach(x => x.classList.toggle('on', x === b)); }
    else if (k === 'cancel') { JOB.pick = null; JOB.again = null; JOB.stop(); render(); }
    else if (k === 'do' && JOB.onDo) { const f = JOB.onDo; JOB.onDo = null; f(); }
    else if (k === 'more' && JOB.onMore) JOB.onMore();
    else if (k === 'file' && JOB.onFile) { const f = JOB.onFile; JOB.onFile = null; JOB.pick = null; f(); }
    else if (k === 'close') { JOB.pick = null; JOB.close(); }
    else if (k === 'qubits' && JOB.again) { const i = JOB.again.i; S.qubits[i] = clampQ(S.qubits[i] + +b.dataset.step); const inp = b.parentNode.querySelector('.qcount'); if (inp) inp.value = S.qubits[i]; syncStepper(b.parentNode, S.qubits[i]); setCost($('#job-qcost'), E.qpeCost(S.qubits[i])); save(); }
    else if (k === 'again' && JOB.again) {
      const a = JOB.again, tq = S.qubits[a.i];
      confirmRun(C.time.what.estimator(M[a.i].id, tq), E.qpeCost(tq), () => { JOB.pick = null; JOB.onFile = null; JOB.again = null; JOB.run = null; JOB.estimate(a.i, a.mask, tq); });
    }
  });
  // Typed qubit counts: take any whole number in range as it is typed; tidy the box when it loses focus.
  document.addEventListener('input', e => {
    const q = e.target.closest && e.target.closest('.qcount');
    if (!q) return;
    const v = +q.value, i = q.dataset.qin === 'job' ? (JOB.again ? JOB.again.i : null) : S.tray;
    if (i == null || !Number.isInteger(v) || v < E.QMIN || v > E.QMAX) return;
    S.qubits[i] = v; save();
    syncStepper(q.parentNode, v);
    setCost(q.dataset.qin === 'job' ? $('#job-qcost') : $('#bench-qcost'), E.qpeCost(v));
  });
  document.addEventListener('change', e => {
    const q = e.target.closest && e.target.closest('.qcount');
    if (!q) return;
    const i = q.dataset.qin === 'job' ? (JOB.again ? JOB.again.i : null) : S.tray;
    if (i != null) q.value = S.qubits[i];
  });
  document.addEventListener('keydown', e => {
    const q = e.target.closest && e.target.closest('.qcount');
    if (q && e.key === 'Enter') { e.preventDefault(); q.blur(); }
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.classList && t.classList.contains('trial')) { S.trial[S.tray] = t.value; save(); return; }
    if (t.classList && t.classList.contains('wordin')) {
      // A LaTeX name such as \Sigma (or /Sigma) becomes its letter as soon as the space after it is typed.
      const pos = t.selectionStart, before = t.value.slice(0, pos), m = before.match(/[\\/]([A-Za-z]+) $/);
      if (m) { const name = m[0].trimEnd(), g = E.latexToGreek(name); if (g !== name) { t.value = before.slice(0, -m[0].length) + g + t.value.slice(pos); const c = pos - m[0].length + g.length; t.setSelectionRange(c, c); } }
      S.arch.in[t.dataset.w] = t.value; save(); refreshLetters(); return;
    }
    if (t.id === 'roll-n') { S.seal.draft = t.value; return; }
    if (t.id === 'seal-in') { S.seal.sealDraft = t.value; return; }
  });
  document.addEventListener('keydown', e => {
    const t = e.target;
    if (e.key !== 'Enter' || !t.classList) return;
    if (t.classList.contains('trial')) { e.preventDefault(); ACT.prep(); }
  });
  document.addEventListener('input', e => {
    if (e.target.id !== 'job-scrub' || !JOB.run || JOB.run.done) return;
    // The slider rewinds to replay what has played; it cannot pass the furthest point reached, so no run can be skipped.
    const st = JOB.run, v = Math.min(+e.target.value / 1000, st.max);
    e.target.value = String(Math.round(v * 1000)); st.pos = v; st.hold = true; st.draw(st.pos); const h = $('[data-j="hold"]'); if (h) h.textContent = 'Play';
  });

  const LS = LAST_SHIFT({get S() { return S; }, $, $$, esc, reduced, save, render, go, status, icon, ans, costLine, confirmStake, stake, noteOverrun, penalise, mmss, groupBits, TORN, MIRRORED, rand, params, MEDIA, JOB, change, glide, art: art3d});
  setInterval(tick, 500);
  window.addEventListener('beforeunload', () => save(true, true));
  return {get S() { return S; }, set S(v) { S = v; }, fresh, render, go, save, survey, JOB, ACT, E, M, AR, SHIFT, HINT_COST, penalise, status, CONFIRM, HINT, LS, doorwayOpens};
})();
GAME.render();
