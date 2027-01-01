// The Cabinet of Light I, edition 1.0: scenes, state and interaction.
//
// The picture is one 3D place that never leaves the page. A new scene writes new words around it and keeps an empty slot where the
// picture belongs. The frame slides to that slot and the camera glides to the next thing, both on the same clock.
'use strict';
const GAME = (() => {
  const FL = window.FLAGS || {inspect: false};
  const C = CONTENT, E = ENGINE;
  const SLOT = 'cabinet-of-light-10-' + (FL.inspect ? 'inspector' : 'player');
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const params = new URLSearchParams(location.search);
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const small = () => $('#app').clientWidth <= 860;   // the page may stand beside the open desk, so its own width counts and not the window's
  const desk = () => FL.inspect && typeof DIRECTOR !== 'undefined';

  // ---------- the state of one game, kept in this browser ----------
  const fresh = () => Object.assign(E.fresh(), FL.inspect ? {answers: true, frozen: false} : {});
  let S = fresh();
  try {
    const v = JSON.parse(localStorage.getItem(SLOT));
    if (v && v.v === S.v) S = Object.assign(fresh(), v, {paused: false});
  } catch (e) { /* storage unavailable */ }
  // The same game can be open in two tabs. The one that has saved last is the one in use, and the other one keeps quiet: what is saved without the crew
  // (every five seconds, when a lamp goes out, when the page is closed) would wipe out with its old state what the crew has done in the meantime.
  // Every step of the crew is saved, so a tab is in use again as soon as somebody does something in it
  function save(alone) {
    if (alone && tick.idle) return;
    tick.idle = false;
    try { localStorage.setItem(SLOT, JSON.stringify(S)); } catch (e) { /* ignore */ }
  }
  addEventListener('storage', e => { if (e.key === SLOT) tick.idle = true; });

  // ---------- small pieces ----------
  const line = d => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const icon = {
    lock: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    back: line('M16 10H4M9 5l-5 5 5 5'),
    look: line('M12.6 8.4a4.2 4.2 0 1 1-8.4 0 4.2 4.2 0 0 1 8.4 0zM11.6 11.4l4.4 4.4')
  };
  const ps = (list, cls) => list.map(t => `<p${cls ? ` class="${cls}"` : ''}>${t}</p>`).join('');
  const button = (act, text, o = {}) =>
    `<button class="${o.cls || 'btn'}" data-act="${act}" data-key="${o.key || act}"${o.data || ''}${o.off ? ' disabled' : ''}${o.label ? ` aria-label="${o.label}"` : ''}>${text}</button>`;
  const slot = alt => `<div class="slot" role="img" aria-label="${alt}"></div>`;
  // whole seconds as the clock shows them, before midnight and after it
  const whole = s => (s < 0 ? Math.floor(-s) : Math.ceil(s));
  const mmss = s => { s = whole(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  function spoken(s) {
    const t = whole(s), m = Math.floor(t / 60), r = t % 60, n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;
    return m && r ? `${n(m, 'minute')} and ${n(r, 'second')}` : m ? n(m, 'minute') : n(r, 'second');
  }
  function clockHTML(sec) {
    const over = sec < 0, t = whole(sec), m = String(Math.floor(t / 60)).padStart(2, '0'), s = String(t % 60).padStart(2, '0');
    const d = x => [...x].map(c => `<span class="d">${c}</span>`).join('');
    return `${over ? `<span class="over-label">${C.bar.late}</span>` : ''}${d(m)}<span class="colon">:</span>${d(s)}`;
  }
  function status(id, text) { const el = $('#' + id); if (el) el.textContent = text; }
  // Writes a part of the page only when it has changed, and keeps the keyboard where it was
  function put(id, html) {
    const el = $('#' + id);
    if (!el || el._h === html) return;
    const a = document.activeElement, key = a && el.contains(a) ? a.dataset.key : null;
    el._h = html;
    el.innerHTML = html;
    const again = key && el.querySelector(`[data-key="${key}"]`);
    if (again) again.focus({preventScroll: true});
  }

  // ---------- the bar ----------
  const bench = (s = S.scene) => { const b = s.split('.')[0]; return E.BENCHES.includes(b) ? b : null; };
  const close = (s = S.scene) => s.endsWith('.close');
  const open = id => FL.inspect || (S.started && !S.done && (id !== 'slits' || S.bare || E.threeFound(S)));
  function hud() {
    const brand = `<div class="brand"><span class="badge"><img src="__LOGO__" alt="QuEST at EEE"></span><span class="brand-name">${C.title}</span></div>`;
    if (!S.started && !FL.inspect) return brand;
    const here = bench() || S.scene;
    const rooms = Object.entries(C.rooms).map(([id, name]) => {
      const d = S.drawers[id], n = d && d.open ? `<b class="chalk">${E.DIGITS[id]}</b>` : '', on = here === id;
      return `<button class="room${on ? ' on' : ''}" data-act="visit" data-id="${id}" data-key="room-${id}"${open(id) ? '' : ' disabled'}${on ? ' aria-current="page"' : ''}>${open(id) ? '' : icon.lock}${name}${n}</button>`;
    }).join('');
    const hint = S.done ? '' : button('hint', `${C.bar.hint}<span class="cost">+${E.HINT_COST} s</span>`, {cls: 'tool'}), pause = S.done ? '' : button('pause', C.bar.pause, {cls: 'tool'});
    return `${brand}${S.done && !FL.inspect ? '' : `<nav class="rooms" aria-label="${C.bar.rooms}">${rooms}</nav>`}<div class="tools">${hint}${pause}<div class="clock" id="clock" role="timer"></div></div>`;
  }
  function clock() {
    const el = $('#clock');
    if (!el) return;
    const h = clockHTML(S.remaining);
    if (el._h === h) return;
    el._h = h;
    el.innerHTML = h;
    el.classList.toggle('late', S.remaining < 0);
    el.setAttribute('aria-label', S.remaining < 0 ? C.bar.past : C.bar.clock);
  }
  function penalise(sec) {
    S.remaining -= sec; S.penalty += sec;
    const tools = $('.tools');
    if (tools) {
      const f = document.createElement('span');
      f.className = 'flash'; f.textContent = `+${mmss(sec)}`;
      tools.appendChild(f);
      setTimeout(() => f.remove(), 2600);
    }
    tick();
  }

  // ---------- the title page and the letter ----------
  function title() {
    const L = C.dispatch;
    return `<section class="dispatch">
      ${slot(L.alt)}
      <div class="dispatch-copy">
        <h1 class="title">${C.title}</h1>
        <p class="subtitle">${C.subtitle}</p>
        <article class="letter paper"><header><span>${L.from}</span><time>${L.time}</time></header>${ps(L.body)}</article>
        <div class="dispatch-actions">${button('begin', S.started ? L.back : L.start, {cls: 'btn primary big'})}</div>
        <p class="crew">${L.crew}</p>
        <p class="build">${C.build}</p>
        ${params.has('no3d') || ART || !started ? '' : `<p class="build">${C.no3d}</p>`}
      </div></section>`;
  }
  function letter() {
    const L = C.letter;
    return `<section class="dispatch theo">
      ${slot(L.alt)}
      <div class="dispatch-copy">
        <h1 class="room-title">${L.title}</h1>
        <p class="room-intro">${L.intro}</p>
        <article class="letter paper hand">${ps(L.text)}<p class="sign">${L.sign}</p></article>
        <div class="dispatch-actions">${button('enter', S.started ? C.hall.back : L.go, {cls: 'btn primary big'})}${S.started ? '' : `<span class="fine">${L.note}</span>`}</div>
      </div></section>`;
  }

  // ---------- the hall ----------
  function hall() {
    const H = C.hall, n = E.found(S).length, text = E.allFound(S) ? H.four : E.threeFound(S) ? (S.bare ? '' : H.three) : n ? H.left(n) : H.first;
    return `<section class="hall">
      <header class="scene-head"><h1 class="room-title">${H.title}</h1><p class="room-intro">${text}</p>${button('reread', H.again, {cls: 'btn small'})}</header>
      ${slot(H.alt)}</section>`;
  }

  // ---------- a bench: its picture, the handles under it, his note and the drawer ----------
  let tab = 'note';
  function benchPage() {
    const b = bench();
    return `<section class="bench">
      <div class="bench-left">${slot(C.benches[b].alt)}<div class="walnut rail" id="rail"></div></div>
      <div class="bench-copy">
        <h1 class="room-title"><span class="numeral">${C.numerals[b]}</span>${C.benches[b].title}</h1>
        <div class="paper note" id="note"></div>
        <div class="brass plate" id="plate"></div>
      </div></section>`;
  }
  const pageHTML = b => `<div class="hand notebook"><p>${C.pages[b].life}</p><p>${C.pages[b].work}</p></div>`;
  function note() {
    const b = bench(), B = C.benches[b], tabs = Object.entries(B.papers), t = B.papers[tab] ? tab : 'note';
    if (S.drawers[b].open) return pageHTML(b);
    const head = tabs.length < 2 ? '' : `<div class="tabs" role="tablist">${tabs.map(([k, n]) => `<button role="tab" class="tab" aria-selected="${k === t}" data-act="tab" data-tab="${k}" data-key="tab-${k}">${n}</button>`).join('')}</div>`;
    return head + (desk() ? DIRECTOR.answer(S.scene) : '') + (t === 'atlas' ? atlas(B) : t === 'table' ? table(B) : B.week ? week(B) : `<div class="hand">${ps(B.note)}</div>`);
  }
  const atlas = B => `<ul class="atlas" aria-label="${B.atlasLead}">${E.GASES.map(g => `<li><b>${g.n}</b><span>${g.name}</span><canvas data-gas="${g.id}" width="420" height="30"></canvas></li>`).join('')}</ul>`;
  const table = B => `<div class="hand"><p>${B.tableLead}</p></div><table class="angles"><thead><tr>${B.tableHead.map(h => `<th>${h}</th>`).join('')}</tr></thead>
      <tbody>${E.TABLE.map(([a, p]) => `<tr><td>${B.angle(a)}</td><td>${B.light(p)}</td></tr>`).join('')}</tbody></table>`;
  const week = B => `<div class="hand week">${B.week.map(([day, x]) => `<p><b>${day}</b> ${x}</p>`).join('')}</div>`;
  const dialHTML = (id, name, n) => {
    const step = (by, sign, say) => `<button class="step" data-act="turn" data-id="${id}" data-by="${by}" data-key="${id}${by}" aria-label="${name}, ${say.toLowerCase()}">${sign}</button>`;
    return `<div class="dial" role="group" aria-label="${name}">${step(1, '▲', C.drawer.up)}<input inputmode="numeric" maxlength="1" autocomplete="off" value="${n}" data-dial="${id}" data-key="${id}" aria-label="${name}">${step(-1, '▼', C.drawer.down)}</div>`;
  };
  function plate() {
    const b = bench(), d = S.drawers[b], D = C.drawer;
    if (d.open) return `<div class="plate-text"><h2>${D.title}</h2><p class="status">${d.taken ? '' : D.open}</p></div>${d.taken ? button('back', C.hall.back, {cls: 'btn lever', key: 'try'}) : button('take', D.take, {cls: 'btn lever', key: 'try'})}`;
    return `${dialHTML('drawer', D.dial, d.dial)}<div class="plate-text"><h2>${D.title}</h2><p class="status" id="plate-status" role="status">${D.cost(E.WRONG_COST)}</p></div>${button('try', D.go, {cls: 'btn lever'})}`;
  }

  // The strip under the picture. In front of a bench it holds only what has to be turned slowly, because the things themselves can be
  // taken hold of. Close up, where they are out of sight, and in a narrow window it holds every handle
  const pick = (id, name, now, list, dots) => `<div class="set" role="radiogroup" aria-label="${name}"><span class="lab">${name}</span><div class="seg">${list.map(([v, t]) =>
    `<button role="radio" aria-checked="${String(v) === String(now)}" data-act="set" data-id="${id}" data-v="${v}" data-key="${id}-${v}">${dots && dots[v] ? `<i style="background:${dots[v]}"></i>` : ''}${t}</button>`).join('')}</div></div>`;
  const slide = (id, name, v, lo, hi, step, text) =>
    `<label class="set slide"><span class="lab">${name}</span><input type="range" min="${lo}" max="${hi}" step="${step}" value="${v}" data-slide="${id}" data-key="${id}" aria-valuetext="${text}"><output>${text}</output></label>`;
  const full = () => close() || small();
  const number = list => list.map((x, i) => [i, x]);
  const standsAt = () => { const f = S.filters; return f.place === 'table' ? 'table' : f.x > E.RAIL.one ? 'lamp' : f.x < E.RAIL.two ? 'window' : 'middle'; };
  const RAILS = {
    tubes(R, t, all) {
      return (all ? pick('held', R.tube, t.held, Object.entries(R.tubes)) + pick('coil', R.coil, t.coil, [[false, 'Off'], [true, 'On']]) : '') + slide('open', R.open, t.open, 1, 10, 1, R.openSay(t.open));
    },
    filters(R, f, all) { return (all ? pick('place', R.place, standsAt(), Object.entries(R.places)) : '') + slide('turn', R.turn, f.turn, 0, 175, 5, R.turnSay(f.turn)); },
    plate(R, p, all) {
      const colours = Object.fromEntries(E.FILTERS.map(x => [x.id, x.hex]));
      return (all ? pick('filter', R.filter, p.filter || '', E.FILTERS.map(x => [x.id, x.name]), colours) + pick('lamp', R.lamp, p.lamp, [[false, 'Off'], [true, 'On']]) : '') + slide('bright', R.bright, p.bright, 5, 100, 5, R.brightSay(p.bright));
    },
    slits(R, q, all) {
      if (!all) return '';
      const shutter = id => pick(id, R[id], q[id], [[true, R.up], [false, R.down]]);
      return pick('gun', R.gun, q.gun, number(R.guns)) + shutter('a') + shutter('b') + pick('watch', R.lamp, q.lamp, number(R.lamps)) + button('wipe', R.wipe, {cls: 'btn brassy'});
    }
  };
  function rail() {
    const b = bench();
    if (b) return RAILS[b](C.benches[b].rail, S[b], full());
    return S.cabinet.dials.map((d, i) => dialHTML('dial' + i, C.cabinet.dial(i), d)).join('') + button('pull', C.cabinet.pull, {cls: 'btn brassy'});
  }

  // ---------- the cabinet ----------
  function cabinet() {
    const T = C.cabinet, strip = small() || !ART;
    return `<section class="bench cabinet">
      <div class="bench-left">${slot(T.alt)}${strip ? '<div class="walnut rail" id="rail"></div>' : ''}</div>
      <div class="bench-copy">
        <h1 class="room-title">${T.title}</h1>
        <p class="room-intro">${T.text}</p>
        ${desk() ? DIRECTOR.answer(S.scene) : ''}
        <ul class="leaves" aria-label="${T.pages}">${E.BENCHES.map(leaf).join('')}</ul>
        ${E.allFound(S) ? `<p class="fine">${T.cost(E.WRONG_COST)}</p>` : ''}
      </div></section>`;
  }
  const leaf = b => {
    const T = C.cabinet, n = C.numerals[b];
    return S.drawers[b].open ? `<li class="paper"><p class="hand">${C.pages[b].life}</p><p class="from">${T.from(n, E.DIGITS[b])}</p></li>` : `<li class="shut">${T.shut(n)}</li>`;
  };
  const opened = () => `<section class="opened">${slot(C.cabinet.openAlt)}</section>`;

  // ---------- the next morning, and what became of it ----------
  function morning() {
    const M = C.morning, last = M.replies.find(x => x.id === S.reply[S.reply.length - 1]), wire = last ? last.back : M.wire;
    const choice = x => button('reply', x.text, {cls: 'btn tape', key: 'reply-' + x.id, off: S.reply.includes(x.id), data: ` data-id="${x.id}"`});
    return `<section class="dispatch morning">
      ${slot(M.alt)}
      <div class="dispatch-copy">
        <h1 class="room-title">${M.title}</h1>
        <p class="room-intro">${last ? M.answer : M.intro}</p>
        <article class="paper wire" id="wire"><header>${M.from}</header>${ps(wire, 'tape')}</article>
        ${S.answered ? `<div class="dispatch-actions">${button('end', M.go, {cls: 'btn primary big'})}</div>` : `<p class="ask">${M.ask}</p><div class="replies">${M.replies.map(choice).join('')}</div>`}
      </div></section>`;
  }
  function end() {
    const D = C.end, F = S.finished || {left: S.remaining, penalty: S.penalty, hints: S.hintCount}, over = F.left < 0;
    const stats = [[over ? D.stats.over : D.stats.left, mmss(F.left), over ? 'late' : ''], [D.stats.hints, F.hints], [D.stats.added, mmss(F.penalty)], [D.stats.pulls, S.cabinet.pulls]];
    return `<section class="dawn">
      <div class="finale">${slot(D.alt)}</div>
      <header class="scene-head"><h1 class="room-title">${D.title}</h1><p class="room-intro">${D.time(spoken(F.left), over)}</p></header>
      <dl class="stats">${stats.map(([k, v, c]) => `<div${c ? ` class="${c}"` : ''}><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      <div class="debrief">${D.cards.map(c => `<article class="card paper"><p class="year">${c.year}</p><h2>${c.title}</h2><p>${c.body}</p></article>`).join('')}</div>
      <blockquote class="speech">${ps(D.close)}</blockquote>
      <p class="fine honest">${D.honest}</p>
      <ol class="trail">${D.trail.map(([when, name], i) => `<li${i ? '' : ' class="on"'}><span>${when}</span><b>${name}</b></li>`).join('')}</ol>
      ${button('again', D.again)}
      <p class="fine credits">${D.credits}</p></section>`;
  }

  // ---------- render ----------
  const SCENES = {title, letter, hall, bench: benchPage, cabinet, opened, morning, end};
  const kind = (s = S.scene) => (bench(s) ? 'bench' : s);
  let shown = '', started = false;
  // Writes the page of the scene. A bench keeps its page when the crew looks closer, and only the parts that differ are written again
  function render(again) {
    const id = kind() + (bench() || '');
    if (shown !== id || again) {
      shown = id;
      $('#page').innerHTML = SCENES[kind()]();
      $('#app').dataset.scene = kind();
      $('#app').dataset.small = small() ? '1' : '';
      $('#app').dataset.picture = ART ? 'live' : 'still';
    }
    document.body.classList.toggle('show-answers', !!S.answers);
    parts();
  }
  function parts() {
    put('hud', hud());
    put('rail', $('#rail') ? rail() : '');
    if (bench()) { put('note', note()); put('plate', plate()); strips(); }
    put('over', over());
    pins();
    lens();
    clock();
    if (desk()) DIRECTOR.refresh();
  }
  const strips = () => $$('canvas[data-gas]').forEach(el => { if (!el._d) { el._d = 1; CHART.strip(el, E.gas(el.dataset.gas)); } });
  // What stands on the picture itself: the way back, Skip while it moves by itself, and the way on when the cabinet is open
  function over() {
    if (trip) return trip.skip ? button('skip', C.passage.skip, {cls: 'btn small skip'}) : '';
    if (S.scene === 'opened') return button('morning', C.cabinet.go, {cls: 'btn primary big on'});
    if (bench() || S.scene === 'cabinet') return button('back', icon.back + (close() ? C.hall.bench : C.hall.back), {cls: 'btn small back'});
    return '';
  }

  // ---------- the picture and its frame ----------
  // Every place is one live 3D scene when the browser has WebGL 2. Otherwise stills of the same places take its place
  let ART = null;
  const VIEW = {title: 'out.street', letter: 'cabinet.locked', cabinet: 'cabinet.lock', opened: 'cabinet.open', morning: 'out.morning', end: 'out.last'}, viewOf = s => VIEW[s] || s;
  const screen = new CHART.Screen(), glass = Object.assign(document.createElement('canvas'), {width: 512, height: 512}), atlasPage = Object.assign(document.createElement('canvas'), {width: 1200, height: 870});
  const project = () => ({
    out: {gate: !!S.told.gate, door: !!S.told.door}, minutes: 45 + (E.CLOCK - S.remaining) / 60, lampsOut: S.lampsOut,
    found: Object.fromEntries(E.found(S).map(b => [b, E.DIGITS[b]])), drawers: S.drawers, tubes: S.tubes, filters: S.filters, plate: {...S.plate, current: E.current(S.plate)},
    slits: {open: S.bare, gun: S.slits.gun, a: S.slits.a, b: S.slits.b, lamp: S.slits.lamp, count: screen.count, seenA: screen.a, seenB: screen.b, glow: screen.glow()},
    cabinet: {dials: S.cabinet.dials, open: S.cabinet.open, already: S.told.opened}
  });
  const tell = calm => { if (ART) ART.state(project(), calm); };
  // The slot on the page says where the picture belongs. While the picture tells the story by itself it takes the whole width
  function where() {
    const b = $('#picture').getBoundingClientRect(), el = trip && trip.wide ? null : $('#page .slot'), r = el ? el.getBoundingClientRect() : b;
    return {x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height};
  }
  function place(now) {
    const f = where(), st = $('#picture').style, tags = kind() === 'bench' || S.scene === 'cabinet' ? 12 : 0, text = S.scene === 'opened' ? 116 : 0;
    for (const k of ['x', 'y', 'w', 'h']) st.setProperty('--' + k, `${f[k].toFixed(1)}px`);
    if (ART) ART.area({x: f.x, y: f.y + tags, w: f.w, h: f.h - tags * 2 - text}, now, f); else edge(f);
  }
  // Cuts the picture to its frame. With 3D this runs once for every picture drawn, so the edge and the view move as one
  function edge(f) {
    const b = $('#picture'), W = b.clientWidth, H = b.clientHeight, k = [f.x, f.y, f.w, f.h, W, H].map(v => v.toFixed(1)).join();
    if (k === edge.k) return;
    edge.k = k;
    $('#clip').style.clipPath = `inset(${f.y.toFixed(1)}px ${(W - f.x - f.w).toFixed(1)}px ${(H - f.y - f.h).toFixed(1)}px ${f.x.toFixed(1)}px round 4px)`;
    Object.assign($('#frame').style, {transform: `translate(${f.x.toFixed(1)}px, ${f.y.toFixed(1)}px)`, width: `${f.w.toFixed(1)}px`, height: `${f.h.toFixed(1)}px`});
  }
  // Without 3D: a still for each place, and at a bench one for everything that the crew can see change. Each is laid over the last one
  function shot() {
    const b = bench(), light = E.windowLight(S.filters);
    if (b === 'tubes') return `tubes.${S.tubes.held || 'none'}${E.glowing(S) ? '.on' : ''}`;
    if (b === 'filters') return `filters.${standsAt()}${light > 0.85 ? '.lit' : light > 0.7 ? '.edge' : light > 0.1 ? '.faint' : ''}`;
    if (b === 'plate') return `plate.${S.plate.filter || 'none'}${S.plate.lamp && S.plate.bright > 12 ? '.on' : ''}`;
    if (b === 'slits') return `slits.${(S.slits.a ? 'a' : '') + (S.slits.b ? 'b' : '') || 'none'}${S.slits.lamp ? '' : '.dark'}`;
    return S.scene === 'hall' && S.bare ? 'hall.bare' : viewOf(S.scene);
  }
  function still() {
    const M = window.STILLS || {}, src = M.shots && M.shots[shot()], old = $('#view img:last-of-type');
    if (src && !(old && old.src === src)) {
      const im = Object.assign(new Image(), {src, alt: '', className: old ? 'new' : ''});
      $('#view').append(im);
      setTimeout(() => { if (old) old.remove(); }, reduced() ? 0 : 700);
    }
    pinStill();
  }
  function pinStill() {
    const M = window.STILLS, q = M && M.pins && M.pins[shot()];
    if (!q) return;
    const f = where(), k = Math.max(f.w / q.w, f.h / q.h), x0 = f.x + (f.w - q.w * k) / 2, y0 = f.y + (f.h - q.h * k) / 2, o = {};
    for (const [n, p] of Object.entries(q.at)) o[n] = {x: x0 + p[0] * k, y: y0 + p[1] * k, fx: x0 + p[2] * k, fy: y0 + p[3] * k, on: true};
    pinAt(o);
    marks(q.glass, k, x0, y0);
  }
  // The electrons arrive in the still as well. Their screen is laid on the glass and turned the way the glass stands (H, from stills.py)
  function marks(H, k, x0, y0) {
    const el = screen.el;
    if (!H) { el.remove(); return; }
    const [a, b, c, d, e, f, g, h] = H, n = screen.n;
    el.className = 'marks';
    el.style.transform = `matrix3d(${[(a * k + g * x0) / n, (d * k + g * y0) / n, 0, g / n, (b * k + h * x0) / n, (e * k + h * y0) / n, 0, h / n, 0, 0, 1, 0, c * k + x0, f * k + y0, 0, 1].join()})`;
    $('#view').append(el);
  }

  // ---------- from one scene to the next ----------
  // The old words fade in 0.2 seconds. Then the next page is written, still out of sight, so that the picture knows where it belongs.
  // Frame and camera glide there together, and the new words come in late in the glide.
  const OFF = 200, EARLY = 420;
  let moving = false, trip = null, timers = [];
  const wait = (ms, f) => timers.push(setTimeout(f, ms));
  const leave = what => { $('#app').dataset.leaving = what; };
  function arrive(focus = true) {
    moving = false;
    leave('');
    arrange();
    E.notice(S, S.scene, screen);
    if (focus) $('#page').focus({preventScroll: true});
  }
  function go(next, o = {}) {
    if (moving && !o.force) return;
    const same = bench(next) && bench(next) === bench(), cut = o.cut || reduced() || !ART;
    S.scene = next;
    if (!same) tab = 'note';
    save();
    hush();
    moving = true;
    leave(same ? 'part' : 'all');
    const glide = () => {
      tell();
      render(!same);
      place(cut);
      if (ART) return ART.view(viewOf(next), {cut, ms: o.ms, arc: o.arc});
      still();
      return 0;
    };
    if (!same && scrollY > 0) scrollTo({top: 0, behavior: cut ? 'auto' : 'smooth'});
    if (cut) { glide(); arrive(!same); return; }
    wait(OFF, () => { wait(Math.max(160, glide() - EARLY), () => arrive(!same)); });
  }

  // ---------- passages ----------
  // The picture opens to the whole width and moves for a few seconds with a line of the story under it. steps is a list of times and of
  // what happens then. Skip or Esc makes up at once for whatever is left (now is true), and so does reduced motion. The last step lands
  // on the next page. What the crew has done is saved before a passage begins.
  function passage(steps) {
    const p = {left: steps, skip: true, wide: true};
    const step = (f, now) => { p.left = p.left.filter(x => x[1] !== f); f(now); };
    p.done = () => { p.ids.forEach(clearTimeout); const rest = p.left; p.left = []; rest.forEach(([, f]) => f(true)); };
    moving = true;
    trip = p;
    leave('all');
    hush();
    p.ids = steps.map(([ms, f]) => setTimeout(() => step(f, false), ms));
    if (reduced() || !ART) p.done();
  }
  // the last step of every passage: the page of the scene, with the picture in its slot
  function land(now, o = {}) {
    trip = null;
    hush();
    tell();
    render(true);
    place(now);
    if (!ART) still(); else if (now || o.view) ART.view(viewOf(S.scene), {cut: now, ms: o.ms});
    if (now) return arrive();
    wait(o.words || 700, arrive);
  }
  const wide = (view, o) => { put('over', over()); place(); if (view) ART.view(view, o); };

  // From the street through the park gate, up the steps, past the caretaker and across the hall to the cabinet
  function wayIn() {
    const W = C.passage.way;
    S.told.gate = true; S.scene = 'letter'; save();
    passage([
      [OFF, now => { if (now) return; tell(); put('over', over()); place(); ART.walk(['out.gate', 'out.steps', 'out.door'], {ms: 7700, frame: 1500, lift: 0.24, land: 0.06}); }],
      [900, now => { if (!now) say(W[0], 3500); }],
      [3700, now => { S.told.door = true; save(); if (!now) tell(); }],
      [4800, now => { if (!now) say(W[1], 2500); }],
      [7100, now => { if (!now) ART.cue('dark', 1); }],
      [7900, now => { if (now) { if (ART) ART.cue('dark', 0); return; } ART.view('enter', {cut: true}); ART.cue('dark', 0); ART.view('cabinet.locked', {ms: 4300, arc: 0.1}); }],
      [8500, now => { if (!now) say(W[2], 3600); }],
      [12300, land]
    ]);
  }
  // The caretaker takes the sheet away while the camera walks over to the fourth bench
  function unveil() {
    S.bare = true; S.scene = 'slits'; tab = 'note'; save();
    passage([
      [OFF, now => { tell(); if (!now) wide('slits', {ms: 2500, frame: 1300}); }],
      [1300, now => { if (!now) say(C.passage.sheet, 4000); }],
      [1900, now => { if (ART) ART.cue(now ? 'bare' : 'sheet'); }],
      [5300, now => land(now, {words: 620})]
    ]);
  }
  // The lever has gone all the way down. The doors swing open, the lamps inside come on, and the picture stays as wide as it is
  function openCabinet() {
    const L = C.passage.open;
    S.done = true; S.finished = {left: S.remaining, penalty: S.penalty, hints: S.hintCount}; S.scene = 'opened'; save();
    tell();
    passage([
      [650, now => { if (!now) wide('cabinet.open', {ms: 3000}); }],
      [3000, now => { if (!now) say(L[0], 4600); }],
      [7900, now => { S.told.opened = true; save(); land(now, {words: 100}); say(L[1], 1e6); }]
    ]);
  }
  function toMorning() {
    S.scene = 'morning'; S.told.opened = true; save();
    const change = () => { if (ART) { ART.cue('day', 1); tell(); ART.view('out.morning', {cut: true}); ART.cue('dark', 0); } };
    passage([
      [0, now => { trip.skip = false; if (!now) ART.cue('dark', 1); }],
      [700, change],
      [760, now => { trip = null; render(true); place(true); if (!ART) still(); if (now) arrive(); }],
      [1500, now => { if (!now && moving) arrive(); }]
    ]);
  }

  // ---------- lines of the story, on the picture ----------
  let lineT = 0;
  function say(text, stay) {
    const el = $('#line');
    clearTimeout(lineT);
    el.classList.remove('in');
    void el.offsetWidth;
    el.textContent = text;
    el.classList.add('in');
    lineT = setTimeout(hush, stay || Math.max(4200, text.split(' ').length * 330 + 1800));
  }
  function hush() { clearTimeout(lineT); $('#line').classList.remove('in'); }

  // ---------- tags ----------
  // Paper tags hang on the things in the room. Each one names its thing and is its handle as well. at is its name in the picture, and side is for
  // two things that stand close together, so that their tags hang to the left and to the right
  const tag = (at, text, act, o = {}) =>
    `<button class="pin ${o.cls || ''}" data-at="${at}"${o.foot ? ' data-foot="1"' : ''}${o.side ? ` data-side="${o.side}"` : ''} data-act="${act}" data-key="pin-${at}${o.foot ? '-f' : ''}"${o.name ? ` aria-label="${o.name}"` : ''}${o.data || ''}>${text}</button>`;
  const handle = (at, text, id, v, o = {}) => tag(at, text, 'set', {...o, data: ` data-id="${id}" data-v="${v}"`});
  const PINS = {
    hall() {
      const door = (id, text, call, done) => tag(id, text, 'visit', {cls: `door${done ? ' done' : ''}${call ? ' call' : ''}`, data: ` data-id="${id}"`});
      return E.BENCHES.map(b => {
        const shut = b === 'slits' && !S.bare, d = S.drawers[b].open;
        return door(b, `<i>${C.numerals[b]}</i><span>${shut ? C.hall.under : C.benches[b].title}</span>${d ? `<b>${E.DIGITS[b]}</b>` : ''}`, shut && E.threeFound(S), d);
      }).join('') + door('cabinet', `<span>${C.cabinet.title}</span>`, E.allFound(S) && !S.done);
    },
    tubes(P, t) {
      return tag('eye', icon.look + P.eye, 'look') + tag('atlas', icon.look + P.atlas, 'atlas') + handle('coil', P.coil(t.coil), 'coil', !t.coil) + Object.keys(C.benches.tubes.rail.tubes).map(k => handle('tube:' + k, P[k], 'held', k, {cls: 'mini'})).join('');
    },
    filters(P, f) {
      const to = k => handle('place:' + k, P[k === 'window' ? 'near' : k], 'place', k, {cls: 'mini', foot: true});
      return tag('window', icon.look + P.window, 'look') + handle('loose', P.loose, 'place', 'next') + ['lamp', 'middle', 'window'].filter(k => k !== standsAt()).map(to).join('') + (f.place === 'table' ? '' : to('table'));
    },
    plate(P, p) {
      return tag('meter', icon.look + P.meter, 'look') + handle('lamp', P.lamp(p.lamp), 'lamp', !p.lamp) + E.FILTERS.map(x => handle('filter:' + x.id, x.name, 'filter', x.id, {cls: 'mini', foot: true})).join('');
    },
    slits(P, q) {
      return tag('screen', icon.look + P.screen, 'look') + handle('gun', P.gun(q.gun), 'gun', (q.gun + 1) % 3) + handle('a', P.a(q.a), 'a', !q.a, {side: -1}) + handle('b', P.b(q.b), 'b', !q.b, {side: 1}) +
        handle('watch', P.watch(q.lamp), 'watch', (q.lamp + 1) % 4) + tag('wipe', P.wipe, 'wipe', {foot: true, cls: 'mini'});
    },
    cabinet() {
      const arrow = (d, i, up) => tag('dial:' + i, up ? '▲' : '▼', 'turn', {cls: 'arrow', foot: !up, name: `${C.cabinet.dial(i)}, ${(up ? C.drawer.up : C.drawer.down).toLowerCase()}, ${d}`, data: ` data-id="dial${i}" data-by="${up ? 1 : -1}"`});
      return S.cabinet.dials.map((d, i) => arrow(d, i, true) + arrow(d, i, false)).join('') + tag('pull', C.cabinet.pull, 'pull', {cls: 'main', foot: true});
    }
  };
  function pins() {
    const b = bench(), quiet = trip || (b ? full() : S.scene === 'cabinet' && (small() || !ART));
    put('pins', quiet ? '' : b ? PINS[b](C.benches[b].pins, S[b]) : PINS[S.scene] ? PINS[S.scene]() : '');
    if (ART) pinAt(ART.spots()); else pinStill();
    arrange();
  }
  let spots = {};
  // where a tag hangs. With end it is the place where its thing will come to rest
  const spotOf = (el, end) => { const s = spots[el.dataset.at], p = (end && s && s.to) || s; return s && s.on ? (el.dataset.foot ? [p.fx, p.fy] : [p.x, p.y]) : null; };
  function pinAt(list) {
    spots = list;
    for (const el of $('#pins').children) {
      const p = spotOf(el);
      el.style.visibility = p ? '' : 'hidden';
      if (p) el.style.transform = `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px)`;
    }
  }
  // Strings are measured for the place where each thing will come to rest, and again when that place has changed. In a hand a thing has no such
  // place, and then they are measured on the way as soon as it is far from where its tag was hung
  let hung = {};
  const off = (old, d) => Object.entries(spots).some(([n, s]) => { const p = s.to || s, o = old[n] && (old[n].to || old[n]); return s.on && !(o && Math.hypot(o.x - p.x, o.y - p.y) < d); });
  const drifted = last => off(hung, 14) || (off(hung, 1) && !off(last, 0.05));
  // No tag lies on another, over the edge of the picture or in front of the number on the drawer. A string gets longer, or its tag hangs a little
  // to one side. With soft the tags glide to their new places, because the crew is looking at them
  function arrange(soft) {
    const f = where(), done = [], all = [], n = spots.number, number = n && {l: n.x, t: n.y, r: n.fx, b: n.fy};
    $('#pins').classList.toggle('soft', !!soft);
    hung = {...spots};
    for (const el of $('#pins').children) {
      const p = spotOf(el, true);
      if (p && !el.classList.contains('arrow')) {
        const w = el.offsetWidth;
        all.push({el, up: !el.dataset.foot, x: p[0], y: p[1], w, h: el.offsetHeight, s: el.classList.contains('mini') ? 9 : 20, dx: (+el.dataset.side || 0) * (w / 2 - 8)});
      }
    }
    const box = t => ({l: t.x + t.dx - t.w / 2, r: t.x + t.dx + t.w / 2, t: t.up ? t.y - t.s - t.h : t.y + t.s, b: t.up ? t.y - t.s : t.y + t.s + t.h});
    for (const t of all.sort((a, b) => a.up - b.up || (a.up ? b.y - a.y : a.y - b.y))) {
      t.dx = clamp(t.x + t.dx, f.x + 10 + t.w / 2, Math.max(f.x + 10 + t.w / 2, f.x + f.w - 10 - t.w / 2)) - t.x;
      for (let k = 0; k < 12; k++) {
        const q = box(t), over = o => q.l < o.r + 5 && q.r > o.l - 5 && q.t < o.b + 4 && q.b > o.t - 4, hit = done.map(box).find(over);
        if (hit) { t.s = t.up ? t.y - hit.t + 11 : hit.b + 11 - t.y; continue; }
        if (!number || !over(number)) break;
        const right = number.r + 6 - q.l, left = q.r - number.l + 6, d = right < left ? right : -left;
        if (Math.abs(t.dx + d) < t.w / 2 - 5) t.dx += d; else t.s = t.up ? t.y - number.t + 6 : number.b + 6 - t.y;
      }
      done.push(t);
      t.el.style.setProperty('--s', `${t.s}px`);
      t.el.style.setProperty('--dx', `${t.dx}px`);
    }
  }

  // ---------- what the crew reads: eyepiece, window, meter and screen ----------
  // The round picture of the eyepiece lies over the room. Without 3D the other three are shown the same way
  let lit = -1, mark = '';
  function lens() {
    const el = $('#lens'), b = close() && !trip ? bench() : null, on = b === 'tubes' || (b && !ART);
    el.hidden = !on;
    el.dataset.kind = on ? b : '';
    if (!on) { el.innerHTML = ''; el._k = ''; return; }
    if (el._k !== b) {
      el._k = b;
      el.innerHTML = `<canvas width="${b === 'plate' ? 1024 : 1040}" height="${b === 'plate' ? 736 : 1040}" role="img"></canvas><p class="under"></p>`;
    }
    lit = -1; mark = '';
    evidence();
  }
  function evidence(force) {
    const b = bench(), el = $('#lens canvas'), under = $('#lens .under'), B = C.benches[b];
    const tellOf = t => { if (el) el.setAttribute('aria-label', t); };
    if (b === 'tubes' && el) {
      const g = E.glowing(S), k = `${g ? g.id : ''}|${S.tubes.open}`;
      if (k !== mark || force) {
        mark = k;
        CHART.eyepiece(el, g, S.tubes.open);
        under.textContent = g ? '' : B.dark;
        tellOf(g ? B.say(B.seen[S.tubes.held]) : B.dark);
      }
    }
    if (b === 'filters') {
      const k = ART ? Math.min(1, ART.light() / E.FULL) : E.windowLight(S.filters);
      if (Math.abs(k - lit) > 0.003 || force) {
        lit = k;
        CHART.windowGlass(glass, k);
        if (ART) ART.fresh('window'); else if (el) { el.width = el.height = 640; el.getContext('2d').drawImage(glass, 0, 0, 640, 640); }
      }
      if (under) { const t = B.say(E.windowLight(S.filters)); if (under.textContent !== t) { under.textContent = t; tellOf(t); } }
    }
    if (b === 'plate' && el) {
      const v = E.current(S.plate), k = v.toFixed(3);
      if (k !== mark || force) { mark = k; CHART.meter(el, v); under.textContent = B.say(v); tellOf(B.say(v)); }
    }
    if (screen.draw() && ART) ART.fresh('screen');
    if (b === 'slits' && el) { CHART.face(el, screen); under.textContent = B.count(screen.count, screen.a, screen.b); }
  }

  // ---------- what the crew does at a bench ----------
  function change(f) {
    f();
    save();
    tell();
    if (!ART) still();
    put('rail', $('#rail') ? rail() : '');
    pins();
    evidence();
  }
  const SET = {
    held: v => change(() => { S.tubes.held = S.tubes.held === v ? null : v; }),
    coil: v => change(() => { S.tubes.coil = v === 'true'; }),
    place(v) {
      const l = ['table', 'lamp', 'middle', 'window'], to = v === 'next' ? l[(l.indexOf(standsAt()) + 1) % 4] : v;
      change(() => { S.filters.place = to === 'table' ? 'table' : 'rail'; if (to !== 'table') S.filters.x = E.PLACES[to]; });
    },
    filter: v => change(() => { S.plate.filter = S.plate.filter === v ? null : v; }),
    lamp: v => change(() => { S.plate.lamp = v === 'true'; }),
    gun: v => change(() => { S.slits.gun = +v; }),
    a: v => change(() => { S.slits.a = v === 'true'; }),
    b: v => change(() => { S.slits.b = v === 'true'; }),
    watch: v => change(() => { S.slits.lamp = +v; })
  };
  // The three things that turn slowly: the opening, the loose filter and the brightness
  const SLIDE = {
    open: {get: () => S.tubes.open, set: v => { S.tubes.open = clamp(Math.round(v), 1, 10); }, say: v => C.benches.tubes.rail.openSay(v)},
    turn: {get: () => S.filters.turn, set: v => { S.filters.turn = ((Math.round(v / 5) * 5) % 180 + 180) % 180; }, say: v => C.benches.filters.rail.turnSay(v)},
    bright: {get: () => S.plate.bright, set: v => { S.plate.bright = clamp(Math.round(v / 5) * 5, 5, 100); }, say: v => C.benches.plate.rail.brightSay(v)}
  };
  function slid(id, v, typed) {
    const K = SLIDE[id], was = K.get(), el = $(`[data-slide="${id}"]`);
    K.set(v);
    const now = K.get(), t = K.say(now);
    if (el) { if (!typed) el.value = now; el.setAttribute('aria-valuetext', t); el.nextElementSibling.textContent = t; }
    if (was === now) return;
    tell();
    evidence();
    save();
  }
  function wipe() {
    screen.wipe();
    if (ART) { ART.cue('wipe'); ART.fresh('screen'); }
    tell();
    evidence(true);
  }

  // ---------- drawers and the lock ----------
  function setDial(id, n) {
    if (id === 'drawer') S.drawers[bench()].dial = n; else if (!S.cabinet.open) S.cabinet.dials[+id.slice(4)] = n;
    save();
    tell();
    const el = $(`[data-dial="${id}"]`);
    if (el) el.value = n;
    if (id !== 'drawer') pins();
  }
  const dialOf = id => (id === 'drawer' ? S.drawers[bench()].dial : S.cabinet.dials[+id.slice(4)]);
  // One press is paid for once. The same try again within half a second is the second half of a double click
  let pressedAt = {k: '', t: 0};
  function twice(k) {
    const now = performance.now(), again = pressedAt.k === k && now - pressedAt.t < 500;
    pressedAt = {k, t: now};
    return again;
  }
  // The drawer says its price again as soon as the bench has let it go
  function freed() {
    const b = bench(), el = b && S[b].seen && $('#plate-status');
    if (el && el.textContent === C.drawer.fast) status('plate-status', C.drawer.cost(E.WRONG_COST));
  }
  function tryDrawer() {
    const b = bench();
    if (twice(b + S.drawers[b].dial)) return;
    const r = E.tryDrawer(S, b), D = C.drawer;
    if (r === 'fast') return status('plate-status', D.fast);
    if (r === 'wrong') { penalise(E.WRONG_COST); status('plate-status', D.wrong(E.WRONG_COST)); return save(); }
    save();
    tell();
    if (ART) ART.cue('board');
    if (close()) return go(b);
    parts();
    place();
  }
  function pull() {
    if (twice(`lever${S.cabinet.dials}`)) return;
    const r = E.pull(S), T = C.cabinet;
    if (r === 'open') return openCabinet();
    if (ART) ART.cue('refuse');
    if (r === 'wrong') { penalise(E.WRONG_COST); save(); }
    say(r === 'fast' ? T.fast : T.wrong(S.cabinet.caught, E.WRONG_COST));
  }
  function visit(id) {
    if (id !== 'hall' && id !== 'cabinet' && bench() === id && !close()) return;
    if (id === S.scene) return;
    if (id !== 'slits' || S.bare) return go(id);
    if (E.threeFound(S)) return unveil();
    say(C.hall.sheet);
  }

  // ---------- actions ----------
  const armed = (el, f) => { if (el.dataset.armed) return f(); el.dataset.armed = '1'; el.textContent = C.pause.sure; };
  const ACT = {
    begin() { if (S.started) go('hall', {ms: 2600}); else wayIn(); },
    // the clock starts when the letter has been read
    enter() {
      const first = !S.told.hall;
      if (!S.started) { S.started = true; S.last = Date.now(); }
      S.told.hall = true;
      go('hall', first ? {ms: 2900, arc: 0.3} : {});
    },
    reread() { go('letter'); },
    visit(d) { visit(d.id); },
    back() { go(close() ? bench() : 'hall'); },
    look() { if (bench() === 'tubes') tab = 'atlas'; go(bench() + '.close'); },
    atlas() { ACT.tab({tab: 'atlas'}); },
    tab(d) { tab = d.tab; put('note', note()); strips(); },
    set(d) { SET[d.id](d.v); },
    turn(d) { setDial(d.id, (dialOf(d.id) + +d.by + 10) % 10); },
    try: tryDrawer,
    take() { S.drawers[bench()].taken = true; go('hall'); },
    wipe, pull,
    skip() { if (trip) trip.done(); },
    morning: toMorning,
    reply(d) {
      S.reply.push(d.id);
      if (C.morning.replies.find(x => x.id === d.id).right) S.answered = true;
      save();
      render(true);
      place();
      $('#wire').classList.add('new');
      const b = $('[data-act="end"], .replies button:not(:disabled)');
      if (b) b.focus({preventScroll: true});
    },
    end() { go('end', {ms: 4200, arc: 0.1}); },
    again(d, el) { armed(el, restart); },
    hint() { HINT.open(); },
    pause() { PAUSE.open(); }
  };
  function restart() {
    halt();
    S = fresh();
    screen.wipe();
    if ($('#modal').open) $('#modal').close();
    if (ART) { ART.cue('day', 0); ART.cue('cover'); ART.cue('dark', 0); tell(); ART.cue('board'); }
    go('title', {cut: true, force: true});
  }
  // everything that was still to come is called off, for a restart and for the desk
  function halt() {
    timers.forEach(clearTimeout);
    timers = [];
    if (trip) { trip.ids.forEach(clearTimeout); trip = null; }
    hush();
    leave('');
    moving = false;
  }

  // ---------- taking hold of the things themselves ----------
  const NEXT = {
    coil: () => SET.coil(String(!S.tubes.coil)), slit: () => slid('open', S.tubes.open - 1 || 10), atlas: () => ACT.atlas(), loose: () => SET.place('next'), turn: () => slid('turn', S.filters.turn + 5),
    lamp: () => SET.lamp(String(!S.plate.lamp)), bright: () => slid('bright', S.plate.bright >= 100 ? 5 : S.plate.bright + 10), gun: () => SET.gun((S.slits.gun + 1) % 3),
    a: () => SET.a(String(!S.slits.a)), b: () => SET.b(String(!S.slits.b)), watch: () => SET.watch((S.slits.lamp + 1) % 4), wipe: () => wipe()
  };
  const TOUCH = {
    press(id, on, low) {
      if (moving) return;
      if (on === 'hall') return ACT.visit({id});
      if (on === 'cabinet') return id === 'pull' ? pull() : ACT.turn({id: 'dial' + id.split(':')[1], by: low ? -1 : 1});
      const b = bench(), [k, v] = id.split(':');
      if (!b) return;
      if (k === 'tube') return SET.held(v);
      if (k === 'filter') return SET.filter(v);
      if (['eye', 'window', 'meter', 'screen'].includes(id)) return close() ? null : ACT.look();
      if (NEXT[id]) return NEXT[id]();
      if (id !== 'drawer') return;
      const d = S.drawers[b];
      if (!d.open) ACT.turn({id: 'drawer', by: low ? -1 : 1}); else if (!d.taken) ACT.take();
    },
    // a tube, a coloured glass or the loose filter has been let go. d.pos is where, on the bench
    drop(id, d) {
      const [k, v] = id.split(':'), p = d.pos, near = (x, y) => Math.hypot(p.x - x, p.y - y) < 0.24;
      if (k === 'tube') change(() => { if (near(-0.16, 0.285)) S.tubes.held = v; else if (S.tubes.held === v) S.tubes.held = null; }, 'glass');
      if (k === 'filter') change(() => { if (near(0.755, 0.3)) S.plate.filter = v; else if (S.plate.filter === v) S.plate.filter = null; }, 'glass');
      if (id !== 'loose') return;
      change(() => {
        const R = E.RAIL, f = S.filters;
        f.place = d.onRail ? 'rail' : 'table';
        if (!d.onRail) return;
        const zones = [[R.one + R.gap, R.hi], [R.two + R.gap, R.one - R.gap], [R.lo, R.two - R.gap]].map(([a, b]) => clamp(p.x, a, b));
        f.x = +zones.reduce((a, x) => (Math.abs(x - p.x) < Math.abs(a - p.x) ? x : a)).toFixed(3);
      }, 'slide');
    },
    turn(id, d) {
      const to = {slit: ['open', 22, 1], turn: ['turn', 5, 5], bright: ['bright', 7, 5]}[id];
      TOUCH.sum = (TOUCH.last === id ? TOUCH.sum || 0 : 0) + d;
      TOUCH.last = id;
      const n = Math.trunc(TOUCH.sum / to[1]);
      if (!n) return;
      TOUCH.sum -= n * to[1];
      slid(to[0], SLIDE[to[0]].get() + n * to[2]);
    },
    hover(id) { $$('#pins .pin').forEach(p => p.classList.toggle('hot', !!id && p.dataset.at === id)); },
    frame,
    // If the graphics card gives up, the stills take over. Whatever was moving lands at once
    lost() {
      ART = null;
      $('#view canvas').remove();
      setInterval(frame, 33);
      if (trip) trip.done();
      timers.forEach(clearTimeout);
      timers = [];
      render(true);
      place(true);
      still();
      if (moving) arrive();
    }
  };

  // ---------- hints ----------
  const backTo = () => C.hints.ui[bench() ? 'back' : S.scene === 'cabinet' ? 'backCabinet' : 'backHall'];
  // Every request costs the same. It gives a warning about the last wrong number, else the next hint for this step, else where the crew stands
  const HINT = {
    names: l => l.map(i => E.filter(i).name.toLowerCase()).reduce((a, x, i) => (!i ? x : i === l.length - 1 ? `${a} and ${x}` : `${a}, ${x}`), ''),
    entryHTML(h, tiers) {
      const U = C.hints.ui, when = `<p class="fine">${U.when(mmss(h.left), h.left < 0)}</p>`;
      if (h.kind === 'tier') return `<li class="hint-tier"><p>${tiers[h.tier]}</p></li>`;
      if (h.kind === 'progress') return `<li class="hint-progress"><p class="progress-head">${U.progressHead}</p>${ps(h.text)}${when}</li>`;
      return `<li class="hint-warn"><p class="warn-line">${h.text}</p><p>${h.clue}</p>${when}</li>`;
    },
    open() {
      const st = E.hintStep(S, screen), H = C.hints, U = H.ui, def = S.done ? null : H.steps[st.key], dlg = $('#modal');
      let body = `<p>${U.over}</p>`, take = '';
      if (def) {
        const seen = S.hintLog.filter(h => (h.kind === 'tier' ? h.key === st.key : h.bench === st.bench)), n = S.hints[st.key] || 0;
        body = seen.length ? `<ol class="hint-list">${seen.map(h => HINT.entryHTML(h, def.tiers)).join('')}</ol>` : `<p>${U.intro}</p>`;
        if (n >= def.tiers.length) body += `<p class="fine hint-spent">${U.spent}</p>`;
        body += `<p class="cost-line">${U.cost(E.HINT_COST)}</p>`;
        take = `<button class="btn primary" data-h="take">${n >= def.tiers.length ? U.whereNow : seen.length ? U.another : U.take}</button>`;
      }
      const step = def ? `<p class="hint-step"><span class="fine">${U.step}</span><span class="hint-step-name">${def.name}</span></p>` : '';
      dlg.innerHTML = `<div class="panel paper hint-panel"><h2>${U.title}</h2>${step}${body}<div class="actions">${take}<button class="btn" data-h="close">${backTo()}</button></div></div>`;
      dlg.onclick = e => { const b = e.target.closest('[data-h]'); if (!b) return; if (b.dataset.h === 'take') HINT.take(); else dlg.close(); };
      if (!dlg.open) dlg.showModal();
      const last = $('.hint-list > li:last-child', dlg);
      if (last) last.scrollIntoView({block: 'nearest'});
    },
    take() {
      const st = E.hintStep(S, screen), def = C.hints.steps[st.key];
      if (!def || S.done || twice('hint')) return;
      const n = S.hints[st.key] || 0, entry = {key: st.key, bench: st.bench, left: Math.round(S.remaining - E.HINT_COST)};
      // one warning for each wrong try, so that nobody pays twice for the same sentence
      const wr = E.firstWrong(S, st.bench), tries = st.bench === 'cabinet' ? S.cabinet.pulls : S.drawers[st.bench].wrong.length;
      if (wr && !S.hintLog.some(h => h.kind === 'warn' && h.bench === st.bench && h.tries === tries)) {
        const [text, clue] = C.hints.wrong[wr.bench](wr.n);
        Object.assign(entry, {kind: 'warn', text, clue, tries});
      }
      else if (n < def.tiers.length) { Object.assign(entry, {kind: 'tier', tier: n}); S.hints[st.key] = n + 1; }
      else Object.assign(entry, {kind: 'progress', text: C.hints.report[st.bench](S, HINT.names)});
      S.hintLog.push(entry);
      S.hintCount++;
      penalise(E.HINT_COST);
      save();
      HINT.open();
    }
  };
  const PAUSE = {
    open() {
      const dlg = $('#modal'), P = C.pause;
      tick();
      S.paused = true;
      document.body.dataset.paused = '1';
      dlg.innerHTML = `<div class="panel paper"><h2>${P.title}</h2><p>${P.text}</p><div class="actions"><button class="btn primary" data-p="resume">${P.go}</button><button class="btn" data-p="reset">${P.reset}</button></div></div>`;
      dlg.onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; if (b.dataset.p === 'resume') dlg.close(); else armed(b, restart); };
      dlg.showModal();
    },
    over() {
      if (S.paused) { S.paused = false; S.last = Date.now(); }
      delete document.body.dataset.paused;
      save();
    }
  };

  // ---------- time ----------
  // At ten, five and two minutes the caretaker puts out a lamp. At midnight the clock strikes, and the crew may still go on
  const LAMPS = {600: 1, 300: 2, 120: 3};
  function tick() {
    const now = Date.now(), on = S.started && !S.done && !S.paused;
    if (on && !S.frozen) {
      S.remaining -= clamp((now - (S.last || now)) / 1000, 0, 5);
      for (const t of [600, 300, 120, 0]) {
        if (S.remaining > t || S.told['t' + t]) continue;
        S.told['t' + t] = true;
        if (LAMPS[t]) S.lampsOut = LAMPS[t];
        tell();
        say(C.watch[t], 7000);
        save(true);
      }
    }
    S.last = now;
    if (tick.idle) tick.saved = now;   // another tab is in use
    // a page that is closed or loaded again gives no time back
    if (on && now - (tick.saved || 0) > 5000) { tick.saved = now; save(); }
    clock();
    if (S.started) tell(true);
    freed();
    if (!moving) E.notice(S, S.scene, screen);
  }
  // Once for every picture: electrons arrive, what the crew reads is painted, and frame and tags follow the camera
  let due = 0, at = 0;
  function frame() {
    const t = performance.now(), dt = Math.min(0.1, (t - at) / 1000);
    at = t;
    if (S.bare && S.slits.gun && bench() === 'slits' && !S.paused && !trip && screen.count < 60000) {
      due += E.RATE[S.slits.gun] * dt;
      const q = {a: S.slits.a, b: S.slits.b, lamp: S.slits.lamp};
      for (; due >= 1; due--) screen.add(E.land(q));
      tell(true);
    }
    evidence();
    if (ART) {
      edge(ART.frame());
      const last = spots;
      pinAt(ART.spots());
      if (!moving && !ART.moving() && drifted(last)) arrange(true);
    }
  }

  // ---------- listening ----------
  let early = '';   // what somebody pressed while the lamps were still being lit. It is done as soon as they burn
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    if (!started && el.dataset.act !== 'pause') { const was = $('.waits'); if (was) was.classList.remove('waits'); el.classList.add('waits'); early = el.dataset.key; return; }
    if (moving && !['skip', 'pause'].includes(el.dataset.act)) return;
    ACT[el.dataset.act](el.dataset, el);
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.slide) slid(t.dataset.slide, +t.value, true);
    if (t.dataset.dial) { const n = t.value.replace(/\D/g, '').slice(-1); if (n === '') t.value = ''; else { setDial(t.dataset.dial, +n); t.select(); } }
  });
  document.addEventListener('focusin', e => { if (e.target.dataset.dial) e.target.select(); });
  document.addEventListener('focusout', e => { const id = e.target.dataset.dial; if (id && (id !== 'drawer' || bench())) e.target.value = dialOf(id); });
  document.addEventListener('keydown', e => {
    const on = e.target.closest ? e.target : document.body, up = e.key === 'ArrowUp', arrow = up || e.key === 'ArrowDown';
    if (e.key === 'Escape' && !$('#modal').open) { if (trip) ACT.skip(); else if (!moving && $('#over .back')) ACT.back(); }
    if (on.dataset.dial && arrow) { e.preventDefault(); ACT.turn({id: on.dataset.dial, by: up ? 1 : -1}); on.select(); }
    if (on.dataset.dial && /^\d$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); setDial(on.dataset.dial, +e.key); on.select(); }
    if (e.repeat && e.key === 'Enter' && on.closest('[data-act="try"], [data-act="pull"], [data-dial="drawer"], [data-h="take"]')) return e.preventDefault();   // a key that is held presses once where a press costs time
    if (on.dataset.dial === 'drawer' && e.key === 'Enter') tryDrawer();
    // in front of the lock a number can also be typed, dial after dial
    const lock = on.closest('.pin.arrow');
    if (lock && /^\d$/.test(e.key)) {
      const i = +lock.dataset.id.slice(4), next = $(`.pin.arrow[data-id="dial${(i + 1) % 4}"]`);
      setDial('dial' + i, +e.key);
      if (next) next.focus({preventScroll: true});
    }
    const r = on.closest('[role="radio"]');
    if (r && (arrow || /^Arrow(Left|Right)$/.test(e.key))) {
      const l = $$('[role="radio"]', r.parentNode), n = l[(l.indexOf(r) + (/Right|Down/.test(e.key) ? 1 : -1) + l.length) % l.length], key = n.dataset.key;
      e.preventDefault();
      if (n.getAttribute('aria-checked') !== 'true') n.click();
      const again = $(`[data-key="${key}"]`);
      if (again) again.focus();
    }
  });

  // ---------- start ----------
  async function start() {
    const T = typeof ART_FILES !== 'undefined' ? ART_FILES.textures : {}, st = document.documentElement.style;
    for (const n of ['walnut', 'mahogany', 'linen']) if (T[n]) st.setProperty(`--${n}`, `url(data:image/webp;base64,${T[n]})`);
    $('#modal').addEventListener('close', PAUSE.over);
    if (S.scene === 'opened') S.told.opened = true;
    S.last = Date.now();
    moving = true;
    render();
    $('#view').innerHTML = `<p class="loading">${C.loading}</p>`;
    place(true);
    edge(where());
    const faces = ['700 40px Cardo', '400 30px Cardo', '600 40px Caveat', '600 40px Commissioner'].map(f => document.fonts.load(f));
    await Promise.all(faces).catch(() => {});
    CHART.atlasPage(atlasPage);
    CHART.windowGlass(glass, 0);
    if (!params.has('no3d')) await live();
    if (!ART) setInterval(frame, 33);
    if (ART && ['morning', 'end'].includes(S.scene)) ART.cue('day', 1);
    started = true;
    render(true);
    place(true);
    if (ART) { ART.view(viewOf(S.scene), {cut: true}); ART.redraw(); ART.cue('dark', 0); } else still();
    const l = $('#view .loading');
    if (l) l.remove();
    if (S.scene === 'opened') say(C.passage.open[1], 1e6);
    evidence(true);
    arrive(false);
    setInterval(tick, 250);
    addEventListener('pagehide', save);
    addEventListener('beforeunload', save);
    // A page that only gets longer or shorter leaves the picture alone, or the frame would jump in the middle of a glide
    let slim = small(), size = '';
    const resized = () => {
      const now = `${$('#app').clientWidth} ${innerHeight}`;
      if (now === size) return;
      size = now;
      if (slim !== small()) { slim = small(); render(true); } else edge.k = '';
      place(true);
      if (!ART) pinStill();
      clearTimeout(arrange.t);
      arrange.t = setTimeout(arrange, 300);
    };
    new ResizeObserver(resized).observe($('#app'));
    addEventListener('resize', resized);
    GAME.ready = true;
    document.dispatchEvent(new Event('game-ready'));
    const first = early && $(`[data-key="${early}"]`);
    if (first) first.click();
  }
  async function live() {
    const c = document.createElement('canvas');
    if (typeof CABINET3D === 'undefined' || !c.getContext('webgl2')) return;
    try {
      const pictures = {atlas: CABINET3D.texture(atlasPage), window: CABINET3D.texture(glass), screen: CABINET3D.texture(screen.el)};
      await new Promise(r => setTimeout(r, 60));
      await CABINET3D.start($('#view'), {state: project(), pictures, filters: E.FILTERS, pages: Object.fromEntries(E.BENCHES.map(b => [b, C.pages[b].life])), on: TOUCH, hold: params.has('still3d')});
      ART = CABINET3D;
    } catch (e) {
      console.warn('3D art skipped:', e);
      const c = $('#view canvas');
      if (c) c.remove();
    }
  }

  return {
    get S() { return S; }, set S(v) { S = v; }, get live() { return !!ART; }, get moving() { return moving; }, get picture() { return ART; },
    E, C, ACT, HINT, screen, start, go, render, tell, tick, save, place, say, restart, halt, evidence, project, viewOf, mmss,
    tabTo(t) { tab = t; if (bench()) { put('note', note()); strips(); } }
  };
})();
GAME.start();
