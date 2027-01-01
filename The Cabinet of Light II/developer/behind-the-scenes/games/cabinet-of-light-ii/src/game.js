// The Cabinet of Light II, edition 1.0: scenes, state and interaction.
//
// Built on the page of The Cabinet of Light I. Bar, clock, hints, drawers, lock, passages and pause are the same.
//
// The picture is one 3D place that never leaves the page. A new scene writes new words around it and keeps an empty slot where the
// picture belongs. The frame slides to that slot and the camera glides to the next thing, both on the same clock.
'use strict';
const GAME = (() => {
  const FL = window.FLAGS || {inspect: false};
  const C = CONTENT, E = ENGINE;
  const SLOT = 'cabinet-of-light-ii-10-' + (FL.inspect ? 'inspector' : 'player');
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
    if (!E.sound(S.lens.shapes)) S.lens = fresh().lens;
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
  function status(id, text) { const el = $('#' + id); if (el) { el.textContent = text; fit(); } }
  // Writes a part of the page only when it has changed, and keeps the keyboard where it was
  function put(id, html) {
    const el = $('#' + id);
    if (!el || el._h === html) return;
    const a = document.activeElement, key = a && el.contains(a) ? a.dataset.key : null;
    el._h = html;
    el.innerHTML = html;
    const again = key && el.querySelector(`[data-key="${key}"]`);
    if (again) again.focus({preventScroll: true});
    if (id === 'note' || id === 'plate') fit();   // what the plate gains in height, the paper above it loses
  }
  // a long note is written a little smaller, so that the whole of it lies on the paper, and the four pages at the cabinet do the same
  function fit() {
    const el = $('#note') || $('.leaves');
    if (!el || small()) return;
    for (let k = 100; k >= 80; k -= 2) { el.style.setProperty('--fit', k / 100); if (el.scrollHeight <= el.clientHeight) return; }
  }

  // ---------- the bar ----------
  const bench = (s = S.scene) => { const b = s.split('.')[0]; return E.BENCHES.includes(b) ? b : null; };
  const close = (s = S.scene) => s.endsWith('.close');
  const mark = b => E.face(b, E.MARKS[b]);
  const open = () => FL.inspect || (S.started && !S.done);   // every bench can be visited from the start
  function hud() {
    const brand = `<div class="brand"><span class="badge"><img src="__LOGO__" alt="QuEST at EEE"></span><span class="brand-name">${C.title}</span></div>`;
    if (!S.started && !FL.inspect) return brand;
    const here = bench() || S.scene;
    const rooms = Object.entries(C.rooms).map(([id, name]) => {
      const d = S.drawers[id], n = d && d.open ? `<b class="chalk">${mark(id)}</b>` : '', on = here === id;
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

  // ---------- the workshop ----------
  function hall() {
    const H = C.hall, n = E.found(S).length, text = E.allFound(S) ? H.four : n ? H.left(n) : H.first;
    return `<section class="hall">
      <header class="scene-head"><h1 class="room-title">${H.title}</h1><p class="room-intro">${text}</p>${button('reread', H.again, {cls: 'btn small'})}</header>
      ${slot(H.alt)}</section>`;
  }

  // ---------- a bench: its picture, the handles under it, her note and the drawer ----------
  let tab = 'note';
  function benchPage() {
    const b = bench();
    return `<section class="bench">
      <div class="bench-left">${slot(C.benches[b].alt)}<p id="seen" class="unseen" aria-live="polite"></p><div class="walnut rail" id="rail"></div></div>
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
    return head + (desk() ? DIRECTOR.answer(S.scene) : '') + (SHEETS[t] ? SHEETS[t](B) : `<div class="hand">${ps(B.note)}</div>`);
  }
  const onStrip = B => (S.dg.trace.some(v => v != null) ? B.strip : B.stripNone);
  // The other papers of a bench: her slate and the strip, her formula, the readings of the lantern and the list of corners
  const mm = x => (x * E.FRAME.MM).toFixed(1);
  const SHEETS = {
    slate: B => `<canvas class="slate" id="slate" width="760" height="470" role="img" aria-label="${B.slateSay}"></canvas><p class="hand">${B.slate}</p>`,
    strip: B => `<canvas class="strip" data-strip width="760" height="420" role="img" aria-label="${B.strip}"></canvas><p class="hand">${onStrip(B)}</p>`,
    sum: B => `<canvas class="formula" id="formula" width="900" height="250" role="img" aria-label="${B.sumSay}"></canvas><dl class="hand sums">${B.sumList.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><div class="hand">${ps(B.sum)}</div>`,
    tests(B) {
      const T = B.tests, L = S.lens, now = L.tests[L.tests.length - 1], was = L.tests.length > 1 ? L.tests[0] : null, f = now && E.fits(now), a = now && E.shown(now), z = was && E.shown(was);
      const row = k => `<tr><th scope="row">${T.rows[k]}</th><td>${T.need[k]}</td><td class="${now ? (f[k] ? 'fits' : 'off') : ''}">${now ? `${T.unit[k](a[k])}<em>${f[k] ? T.yes : T.no}</em>` : ''}</td><td>${was ? T.unit[k](z[k]) : ''}</td></tr>`;
      const best = L.best && JSON.stringify(L.best.shapes) !== JSON.stringify(L.shapes) ? button('best', T.best, {cls: 'btn small'}) : L.best && L.lit ? `<p class="fine">${T.bestIs}</p>` : '';
      return `<table class="tests${now && !L.lit ? ' stale' : ''}"><thead><tr>${T.head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${['radius', 'width', 'share'].map(row).join('')}</tbody></table><p class="tests-say">${!now ? T.none : L.lit ? '' : T.stale}</p>${best}${now ? `<p class="fine">${T.how}</p>` : ''}`;
    },
    corners(B) {
      const T = B.corners, box = (s, i, k, v, label) => `<input type="number" step="0.2" value="${mm(v)}" data-corner="${s},${i},${k}" data-key="c${s},${i},${k}" aria-label="${label}">`;
      return `<div class="hand"><p>${S.lens.shapes.length ? T.lead : T.none}</p></div>${S.lens.shapes.map((P, s) => `<fieldset class="piece"><legend>${T.piece(s + 1)}</legend><ol>${P.map(([x, y], i) => `<li>${box(s, i, 0, x, T.along(s + 1, i + 1))}${box(s, i, 1, y, T.up(s + 1, i + 1))}<button class="btn small" data-act="corner" data-s="${s}" data-i="${i}" data-key="o${s},${i}" aria-label="${T.outSay(s + 1, i + 1)}">${T.out}</button></li>`).join('')}</ol><button class="btn small" data-act="corner" data-s="${s}" data-key="a${s}">${T.add}</button></fieldset>`).join('')}<button class="btn small" data-act="corner" data-key="new">${T.newPiece}</button>`;
    }
  };
  // b is the bench whose mark the dial takes. It says how many places the wheel has and what stands on them
  const dialHTML = (id, name, b, n) => {
    const step = (by, sign, say) => `<button class="step" data-act="turn" data-id="${id}" data-by="${by}" data-key="${id}${by}" aria-label="${name}, ${say.toLowerCase()}">${sign}</button>`;
    return `<div class="dial" role="group" aria-label="${name}">${step(1, '▲', C.drawer.up)}<input inputmode="${E.KIND[b] === 'letter' ? 'text' : 'numeric'}" autocapitalize="characters" autocomplete="off" spellcheck="false" value="${E.face(b, n)}" data-dial="${id}" data-key="${id}" aria-label="${name}">${step(-1, '▼', C.drawer.down)}</div>`;
  };
  function plate() {
    const b = bench(), d = S.drawers[b], D = C.drawer;
    if (d.open) return `<div class="plate-text"><h2>${D.title}</h2><p class="status">${d.taken ? '' : D.open}</p></div>${d.taken ? button('back', C.hall.back, {cls: 'btn lever', key: 'try'}) : button('take', D.take, {cls: 'btn lever', key: 'try'})}`;
    return `${dialHTML('drawer', D.dial[E.KIND[b]], b, d.dial)}<div class="plate-text"><h2>${D.title}</h2><p class="status" id="plate-status" role="status">${D.cost(E.WRONG_COST)}</p></div>${button('try', D.go, {cls: 'btn lever'})}`;
  }

  // The strip under the picture. In front of a bench it holds only what has to be turned slowly, because the things themselves can be
  // taken hold of. Close up, where they are out of sight, in a narrow window and without 3D it holds every handle
  const pick = (id, name, now, list, dots) => `<div class="set" role="radiogroup" aria-label="${name}"><span class="lab">${name}</span><div class="seg">${list.map(([v, t]) =>
    `<button role="radio" aria-checked="${String(v) === String(now)}" data-act="set" data-id="${id}" data-v="${v}" data-key="${id}-${v}">${dots && dots[v] ? `<i style="background:${dots[v]}"></i>` : ''}${t}</button>`).join('')}</div></div>`;
  const slide = (id, name, v, lo, hi, step, text, o = {}) =>
    `<label class="set slide"><span class="lab">${name}</span><input type="range" min="${lo}" max="${hi}" step="${step}" value="${v}" data-slide="${id}" data-key="${id}" aria-valuetext="${text}"${o.off ? ' disabled' : ''}><output>${text}</output></label>`;
  // two buttons that swing the cup by half a degree, and slowly on for as long as they are held
  const nudge = (id, by, sign, say) => `<button class="nudge" data-hold="${id}" data-by="${by}" data-key="${id}${by}" aria-label="${say}">${sign}</button>`;
  const full = () => close() || small() || !ART;
  const number = list => list.map((x, i) => [i, x]), onOff = () => [[false, C.power[0]], [true, C.power[1]]], two = l => [[false, l[0]], [true, l[1]]];
  // where the cup stands, told by the scratched lines and never in degrees
  const lineOf = a => { const i = E.SCRATCHES.findIndex(x => Math.abs(x - a) <= 0.5), R = C.benches.dg.rail; return i < 0 ? R.at(E.passed(a)) : R.on(i); };
  const RAILS = {
    dg(R, d, all) {
      return (all ? pick('gun', R.gun, d.gun, onOff()) : '') + `<div class="pair">${nudge('angle', -0.5, '◀', R.nearer)}${slide('angle', R.angle, d.angle, E.REACH.near, 180 - E.REACH.near, 0.5, lineOf(d.angle))}${nudge('angle', 0.5, '▶', R.further)}</div>` +
        `<div class="pair">${slide('reach', R.reach, d.reach, E.REACH.lo, E.REACH.hi, 0.05, R.reachSay(d.reach), {off: d.held})}${all ? pick('held', R.clamp, d.held, two(R.clamps)) : ''}</div>` + (all ? slide('beam', R.beam, d.beam, 10, 100, 5, R.beamSay(d.beam)) : '');
    },
    helium(R, h, all) { return (all ? pick('coil', R.coil, h.coil, onOff()) : '') + slide('ring', R.ring, h.ring, 0, 100, 1, R.ringSay(h.ring)); },
    photo(R, p, all) {
      return (all ? pick('lamp', R.lamp, p.lamp, onOff()) + pick('candle', R.candle, p.candle, two(R.candles)) + pick('curtain', R.curtain, p.curtain, two(R.curtains)) + pick('contacts', R.contacts, p.apart, two(R.apart)) : '') +
        slide('x', R.x, p.x, E.RAIL.lo, E.RAIL.hi, 0.02, R.xSay(E.colour(p.x)));
    },
    lens(R, l) {
      const go = button('light', R.light, {cls: 'btn brassy'});
      if (!close()) return button('look', R.draw, {cls: 'btn brassy', key: 'draw'}) + go;
      return go + button('undo', R.undo, {cls: 'btn small', off: !GLASS || !GLASS.canUndo}) + button('redo', R.redo, {cls: 'btn small', off: !GLASS || !GLASS.canRedo}) +
        (GLASS && GLASS.pen ? button('shut', R.shut, {cls: 'btn small', key: 'edit'}) : button('out', R.out, {cls: 'btn small', key: 'edit', off: !GLASS || !GLASS.chosen})) + button('clear', R.clear, {cls: 'btn small', off: !l.shapes.length});
    }
  };
  function rail() {
    const b = bench();
    if (b) return RAILS[b](C.benches[b].rail, S[b], full());
    return S.cabinet.dials.map((d, i) => dialHTML('dial' + i, C.cabinet.dial(i), E.BENCHES[i], d)).join('') + button('pull', C.cabinet.pull, {cls: 'btn brassy'});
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
    return S.drawers[b].open ? `<li class="paper"><p class="hand">${C.pages[b].life}</p><p class="from">${T.from(n, mark(b))}</p></li>` : `<li class="shut">${T.shut(n)}</li>`;
  };
  const opened = () => `<section class="opened">${slot(C.cabinet.openAlt)}</section>`;

  // ---------- the next morning, and what became of it ----------
  function morning() {
    const M = C.morning;
    return `<section class="dispatch morning">
      ${slot(M.alt)}
      <div class="dispatch-copy">
        <h1 class="room-title">${M.title}</h1>
        <p class="room-intro">${S.named ? M.done : M.intro}</p>
        <article class="paper label" id="label"><p>${M.label}</p><p class="name">${S.named ? M.is : M.was}</p></article>
        ${S.named ? `<article class="paper wire" id="wire"><header>${M.from}</header>${ps(M.wire, 'tape')}</article><p class="ask">${M.answer}</p><div class="dispatch-actions">${button('end', M.go, {cls: 'btn primary big'})}</div>`
          : `<p class="ask">${M.ask}</p><div class="dispatch-actions">${button('name', M.put, {cls: 'btn primary big'})}${button('name', M.leave, {key: 'leave'})}</div>`}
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
    }
    document.body.classList.toggle('show-answers', !!S.answers);
    parts();
  }
  function parts() {
    put('hud', hud());
    put('rail', $('#rail') ? rail() : '');
    if (bench()) { put('note', note()); put('plate', plate()); strips(); }
    fit();
    put('over', over());
    pins();
    lens();
    clock();
    if (desk()) DIRECTOR.refresh();
  }
  function strips() {
    for (const [id, draw] of [['slate', el => CHART.slate(el)], ['formula', el => CHART.formula(el, false)]]) { const el = $('#' + id); if (el && !el._d) { el._d = 1; draw(el); } }
    stripDue = true;
  }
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
  const VIEW = {title: 'out.street', letter: 'cabinet.locked', cabinet: 'cabinet.lock', opened: 'cabinet.open', morning: 'morning', end: 'last'}, viewOf = s => VIEW[s] || s;
  const sheet = (width, height) => Object.assign(document.createElement('canvas'), {width, height});
  // the pictures that lie on the 3D benches: slate, strip, board and formula, the card behind the blind, the box with its window, the cloth
  const PAINT = {slate: sheet(760, 470), strip: sheet(760, 420), board: sheet(1800, 620), formula: sheet(900, 520), card: sheet(360, 440), face: sheet(512, 512), window: sheet(256, 300), cloth: sheet(1200, 800)};
  let GLASS = null, rays = null, sweep = null;   // the drawing frame, the rays of the last test, and a test that is on its way
  let steps = {past: [], undone: []};   // what Undo and Redo can bring back. The frame comes and goes, and this stays
  const project = () => ({
    out: {gate: !!S.told.gate, door: !!S.told.door}, minutes: 20 + (E.CLOCK - S.remaining) / 60, lampsOut: S.lampsOut,
    found: Object.fromEntries(E.found(S).map(b => [b, mark(b)])), drawers: S.drawers,
    dg: {...S.dg, needle: E.needle(S.dg)}, helium: S.helium, photo: {...S.photo, blind: E.blind(S.photo), sparks: E.sparks(S.photo)},
    lens: {shapes: S.lens.shapes, lit: S.lens.lit || !!sweep, rays: S.lens.lit ? rays : null, glows: E.glows(S) && !sweep, bad: Object.keys(E.faults(S.lens.shapes)).length > 0},
    cabinet: {dials: S.cabinet.dials, open: S.cabinet.open, already: S.told.opened}, named: S.named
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
    const b = bench(), p = S.photo;
    if (b === 'dg') return `dg${S.dg.gun ? '.on' : ''}`;
    if (b === 'helium') return `helium${!S.helium.coil ? '' : E.blur(S.helium.ring) <= E.SHARP ? '.sharp' : '.on'}`;
    if (b === 'photo') return `photo${p.lamp ? (p.apart ? '.spark' : '.lamp') : p.curtain ? '.yard' : p.candle ? '.candle' : ''}`;
    if (b === 'lens') return `lens${E.glows(S) ? '.glow' : S.lens.lit ? '.lit' : ''}`;
    if (S.scene === 'morning' || S.scene === 'end') return `${viewOf(S.scene)}${S.named ? '.named' : ''}`;
    return viewOf(S.scene);
  }
  function still() {
    const M = window.STILLS || {}, src = M.shots && M.shots[shot()], old = [...$('#view').children], last = old.filter(e => e.src).pop();
    if (src && !(last && last.src === src)) {
      $('#view').append(Object.assign(new Image(), {src, alt: '', className: last ? 'new' : ''}));
      setTimeout(() => old.forEach(e => e.remove()), reduced() ? 0 : 700);
    }
    pinStill();
  }
  function pinStill() {
    const M = window.STILLS, q = M && M.pins && M.pins[shot()];
    if (!q) return;
    const f = where(), k = Math.max(f.w / q.w, f.h / q.h), x0 = f.x + (f.w - q.w * k) / 2, y0 = f.y + (f.h - q.h * k) / 2, o = {};
    for (const [n, p] of Object.entries(q.at)) o[n] = {x: x0 + p[0] * k, y: y0 + p[1] * k, fx: x0 + p[2] * k, fy: y0 + p[3] * k, on: true};
    pinAt(o);
    // the wheels on a still are blank. What the crew has set is written on them here, as soon as the still lies there
    const on = shot(), lies = $('#view img:last-of-type'), d = bench(), n = q.at.number, W = n ? [[d, S.drawers[d].dial, n[0] + 3, n[1] + 4, n[2] - 3, n[3] - 4]] : (q.drums || []).map(([l, t, r, b], i) => [E.BENCHES[i], S.cabinet.dials[i], l * q.w, t * q.h, r * q.w, b * q.h]);
    if (lies && lies.src === M.shots[on]) W.forEach(([b, at, l, t, r, u], i) => {
      let el = $$('#view .wheel').find(e => e.dataset.on === on + i);
      if (!el) $('#view').append(el = Object.assign(sheet(1, 1), {className: `wheel ${lies.className}`})), el.dataset.on = on + i;
      const w = (r - l) * k, h = (u - t) * k, z = Math.min(devicePixelRatio || 1, 2);
      Object.assign(el.style, {left: `${x0 + l * k}px`, top: `${y0 + t * k}px`, width: `${w}px`, height: `${h}px`});
      Object.assign(el, {width: Math.round(w * z), height: Math.round(h * z)});
      CHART.wheel(el.getContext('2d'), E.KIND[b], Array.from({length: E.size(b)}, (_, j) => E.face(b, j)), at, el.width, el.height);
    });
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
    E.notice(S, S.scene);
    if (focus) $('#page').focus({preventScroll: true});
  }
  function go(next, o = {}) {
    if (moving && !o.force) return;
    const same = bench(next) && bench(next) === bench(), cut = o.cut || reduced() || !ART;
    S.scene = next;
    if (!same) tab = 'note';
    calm();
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
    const change = () => { if (ART) { ART.cue('day', 1); tell(); paintCloth(); ART.view('morning', {cut: true}); ART.cue('dark', 0); } };
    passage([
      [0, now => { trip.skip = false; if (!now) ART.cue('dark', 1); }],
      [700, change],
      [760, now => { trip = null; render(true); place(true); if (!ART) still(); if (now) arrive(); }],
      [1500, now => { if (!now && moving) arrive(); }]
    ]);
  }

  // The strip in the label is changed. The lantern goes down for it, and when it comes up again her name stands on the cloth
  function named() {
    if (S.named) return;
    S.named = true; save();
    const on = () => { if (!S.named) return; paintCloth(); tell(); render(true); place(); if (!ART) still(); $('#label').classList.add('new'); $('[data-act="end"]').focus({preventScroll: true}); };
    if (!ART || reduced()) return on();
    ART.cue('lantern', 0);
    setTimeout(() => { on(); ART.cue('lantern', 1); }, 700);
  }
  function paintCloth() { const M = C.morning; CHART.cloth(PAINT.cloth, M.label, S.named ? M.is : M.was); if (ART) ART.fresh('cloth'); }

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
        const d = S.drawers[b].open;
        return door(b, `<i>${C.numerals[b]}</i><span>${C.benches[b].title}</span>${d ? `<b>${mark(b)}</b>` : ''}`, false, d);
      }).join('') + door('cabinet', `<span>${C.cabinet.title}</span>`, E.allFound(S) && !S.done);
    },
    dg(P, d) {
      return tag('meter', icon.look + P.meter, 'look', {foot: d.gun}) + handle('gun', P.gun(d.gun), 'gun', !d.gun) + handle('clamp', P.clamp(d.held), 'held', !d.held, {cls: 'mini', foot: true}) + tag('slate', icon.look + P.slate, 'paper', {data: ' data-tab="slate"'});
    },
    helium(P, h) {
      return tag('board', icon.look + P.board, 'look') + tag('formula', icon.look + P.formula, 'paper', {data: ' data-tab="sum"'}) + handle('coil', P.coil(h.coil), 'coil', !h.coil);
    },
    photo(P, p) {
      return tag('box', icon.look + P.box, 'look') + handle('lamp', P.lamp(p.lamp), 'lamp', !p.lamp) + handle('candle', P.candle(p.candle), 'candle', !p.candle) + handle('curtain', P.curtain(p.curtain), 'curtain', !p.curtain) +
        handle('contacts', P.contacts(p.apart), 'contacts', !p.apart, {foot: true, cls: 'mini'});
    },
    lens(P) { return tag('frame', icon.look + P.frame, 'look') + tag('lantern', P.lantern, 'light'); },
    cabinet() {
      const arrow = (d, i, up) => tag('dial:' + i, up ? '▲' : '▼', 'turn', {cls: 'arrow', foot: !up, name: `${C.cabinet.dial(i)}, ${(up ? C.drawer.up : C.drawer.down).toLowerCase()}, ${E.face(E.BENCHES[i], d)}`, data: ` data-id="dial${i}" data-by="${up ? 1 : -1}"`});
      return S.cabinet.dials.map((d, i) => arrow(d, i, true) + arrow(d, i, false)).join('') + tag('pull', C.cabinet.pull, 'pull', {cls: 'main', foot: true});
    }
  };
  function pins() {
    const b = bench(), quiet = trip || (b ? full() : S.scene === 'cabinet' && (small() || !ART));   // the names hang on what a hand can take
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

  // ---------- what the crew reads: meter and strip, board, card, frame and window ----------
  // The meter stays in the corner of the picture while the gun is on, so that a crew can read it from the back of the room. The drawing frame lies over the room. Without 3D the bench from above,
  // the board, the rail with its card and the side of the box are painted live over the still, so that they always show what the crew has done
  let seen = {}, stripDue = true;
  // the needle hangs on a spring, the same one as on the bench: it swings past once and settles
  const needle = {x: 0, v: 0, t: 0};
  function swung(goal) {
    const now = performance.now(), dt = Math.min(0.1, (now - needle.t) / 1000), n = Math.max(1, Math.ceil(dt / 0.004));
    needle.t = now;
    if (reduced() || Math.abs(goal - needle.x) < 0.0008 && Math.abs(needle.v) < 0.004) { needle.x = goal; needle.v = 0; return goal; }
    for (let i = 0; i < n; i++) { needle.v += ((goal - needle.x) * 70 - needle.v * 8.5) * dt / n; needle.x += needle.v * dt / n; }
    return needle.x;
  }
  const WIDE = {helium: [1800, 620], photo: [360, 440]};
  function lens() {
    const el = $('#lens'), b = trip || S.scene === 'opened' ? null : bench(), far = b && !close();
    const kind = !b ? '' : b === 'lens' && !far ? 'frame' : ART ? (b === 'dg' ? 'dg' : '') : {dg: 'plan', lens: 'box'}[b] || b;
    el.hidden = !kind;
    if (!kind) { el.innerHTML = ''; el._k = ''; GLASS = null; delete el.dataset.kind; return; }
    if (el._k !== kind) {
      el._k = el.dataset.kind = kind;
      seen = {};
      const cv = (cls, w, h, o = '') => `<canvas class="${cls}" width="${w}" height="${h}" role="img"${o}></canvas>`;
      GLASS = null;
      if (kind === 'frame') {
        el.innerHTML = `<canvas class="glass" tabindex="0" role="application" data-key="glass"></canvas><p class="under" role="status"></p>`;
        const say = k => { const t = C.benches.lens.rail && C.benches.lens.frame[k]; $('.under', el).textContent = t; $('.glass', el).setAttribute('aria-label', C.benches.lens.frame.say(S.lens.shapes.length, t)); };
        GLASS = new FRAME($('.glass', el), {
          words: C.benches.lens.frame, steps, calm: reduced, busy: () => !!sweep || S.drawers.lens.open, light: () => light(),
          stale() { if (S.lens.lit) { S.lens.lit = false; rays = null; tell(); } },
          changed(shapes) { glassIs(shapes); },
          tell(k) {
            say(k);
            const pen = GLASS.pen && E.round(GLASS.pen);
            if (JSON.stringify(pen) !== JSON.stringify(S.lens.pen)) { S.lens.pen = pen; save(); }
            if (!typing) put('rail', rail());
          }
        });
        GLASS.load(S.lens.shapes);
        if (S.lens.pen) GLASS.pen = JSON.parse(JSON.stringify(S.lens.pen));
        GLASS.draw();
        if (S.lens.lit && rays) { GLASS.rays = rays; GLASS.front = GLASS.dusk = 1; GLASS.draw(); }
        say(S.lens.lit && !GLASS.pen ? (E.glows(S) ? 'pass' : 'miss') : GLASS.word());
        put('rail', rail());
      } else if (kind === 'dg') el.innerHTML = cv('meter', CHART.CASE.w, CHART.CASE.h);
      else if (kind === 'plan') el.innerHTML = cv('plan', 1240, 660) + cv('meter', CHART.CASE.w, CHART.CASE.h) + '<p class="under"></p>';
      else if (kind === 'box') el.innerHTML = cv('face', 512, 512) + cv('window', 256, 300) + '<p class="under"></p>';
      else el.innerHTML = (kind === 'photo' ? cv('band', 1240, 380) : '') + cv(kind, ...WIDE[kind]) + '<p class="under"></p>';
    }
    // the desk and a restart set the glass behind the frame's back
    if (GLASS && JSON.stringify(GLASS.shapes) !== JSON.stringify(S.lens.shapes)) { GLASS.load(S.lens.shapes); if (S.lens.lit && rays) { GLASS.rays = rays; GLASS.front = GLASS.dusk = 1; } GLASS.draw(); GLASS.tell(S.lens.lit ? (E.glows(S) ? 'pass' : 'miss') : ''); }
    seen = {};
    evidence();
  }
  // paints a picture again when the numbers behind it have changed. k is what it depends on
  function fresh1(name, k, draw) {
    if (seen[name] === k) return;
    seen[name] = k;
    draw();
  }
  // Every picture that lies on a bench, painted from the state: at the start, for a new crew, and when the desk has set something. A bench that is not in
  // view shows what this crew has done there, and nothing of the crew before
  function paintAll() {
    const p = S.photo;
    CHART.strip(PAINT.strip, S.dg);
    CHART.board(PAINT.board, S.helium);
    CHART.card(PAINT.card, E.blind(p));
    CHART.window4(PAINT.window, E.glows(S) && !sweep);
    CHART.face(PAINT.face, S.lens.lit && !sweep ? rays : null);
    paintCloth();
    if (ART) for (const n of ['strip', 'board', 'card', 'window', 'face']) ART.fresh(n);
    seen = {};
  }
  const copyTo = (el, from) => { const c = el.getContext('2d'); c.drawImage(from, 0, 0, el.width, el.height); };
  function evidence(force) {
    const b = bench(), box = $('#lens'), B = C.benches[b], at = q => $(q, box);
    if (force) seen = {};
    const tellOf = (el, t) => { if (el) el.setAttribute('aria-label', t); const u = at('.under'); if (u && box._k !== 'frame' && u.textContent !== t) u.textContent = t; };
    if (b === 'dg') {
      const d = S.dg, v = E.needle(d), m = at('.meter'), x = swung(v);
      if (m) fresh1('meter', x.toFixed(4), () => CHART.meter(m, x));
      if (m) fresh1('meter words', v.toFixed(3), () => tellOf(m, B.say(v)));
      box.classList.toggle('off', !!ART && !d.gun);
      if (at('.plan')) fresh1('plan', `${d.angle}|${d.reach}|${d.gun}`, () => CHART.plan(at('.plan'), d));
      const strip = $('[data-strip]'), k = `${d.angle}|${d.reach}|${d.gun}|${d.beam}`;
      if (stripDue || seen.strip !== k) {
        seen.strip = k; stripDue = false;
        CHART.strip(PAINT.strip, d);
        if (strip) {
          copyTo(strip, PAINT.strip);
          const p = strip.nextElementSibling, t = onStrip(B);   // the words follow as soon as there is a line
          if (p.textContent !== t) p.textContent = t;
        }
        if (ART) ART.fresh('strip');
      }
    }
    if (b === 'helium') {
      const h = S.helium;
      fresh1('board', `${h.coil}|${h.ring}`, () => {
        CHART.board(PAINT.board, h);
        if (ART) ART.fresh('board');
        const el = at('.helium');
        if (el) { copyTo(el, PAINT.board); tellOf(el, B.say(h.coil, E.blur(h.ring))); }
      });
    }
    if (b === 'photo') {
      const p = S.photo, k = ART ? ART.lift() : E.blind(p);
      fresh1('card', k.toFixed(3), () => {
        CHART.card(PAINT.card, k);
        if (ART) ART.fresh('card');
        if (at('.photo')) copyTo(at('.photo'), PAINT.card);
      });
      if (at('.photo')) tellOf(at('.photo'), B.say(E.blind(p)));
      if (at('.band')) fresh1('band', JSON.stringify([p.x, p.lamp, p.candle, p.curtain, p.apart]), () => CHART.rail(at('.band'), p));
    }
    if (b === 'lens') {
      const on = E.glows(S) && !sweep;
      fresh1('box', `${on}|${S.lens.lit}|${S.lens.count}|${!!sweep}`, () => {
        CHART.window4(PAINT.window, on);
        CHART.face(PAINT.face, S.lens.lit && !sweep ? rays : null);
        if (ART) { ART.fresh('window'); ART.fresh('face'); }
        if (at('.face')) { copyTo(at('.face'), PAINT.face); copyTo(at('.window'), PAINT.window); tellOf(at('.window'), B.say(on)); }
      });
    }
    const s = $('#seen');
    if (s && B) { const t = b === 'dg' ? B.say(E.needle(S.dg)) : b === 'helium' ? B.say(S.helium.coil, E.blur(S.helium.ring)) : b === 'photo' ? B.say(E.blind(S.photo)) : B.say(E.glows(S) && !sweep); if (s.textContent !== t) s.textContent = t; }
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
  const flag = (b, k) => v => change(() => { S[b][k] = String(v) === 'true'; });
  const SET = {
    gun: flag('dg', 'gun'), held: flag('dg', 'held'), coil: flag('helium', 'coil'), lamp: flag('photo', 'lamp'), candle: flag('photo', 'candle'), curtain: flag('photo', 'curtain'),
    // the contacts come apart only while the lamp is on. They can be pushed together again at any time
    contacts(v) {
      if (String(v) === 'true' && !S.photo.lamp) return say(C.benches.photo.held);
      flag('photo', 'apart')(v);
    }
  };
  // The things that turn or slide slowly
  const at05 = v => Math.round(v * 2) / 2;
  const SLIDE = {
    angle: {get: () => S.dg.angle, set: v => { S.dg.angle = clamp(at05(v), 5, 175); }, say: v => lineOf(v)},
    reach: {get: () => S.dg.reach, set: v => { S.dg.reach = +clamp(v, E.REACH.lo, E.REACH.hi).toFixed(2); }, say: v => C.benches.dg.rail.reachSay(v)},
    beam: {get: () => S.dg.beam, set: v => { S.dg.beam = clamp(Math.round(v / 5) * 5, 10, 100); }, say: v => C.benches.dg.rail.beamSay(v)},
    ring: {get: () => S.helium.ring, set: v => { S.helium.ring = clamp(Math.round(v), 0, 100); }, say: v => C.benches.helium.rail.ringSay(v)},
    x: {get: () => S.photo.x, set: v => { S.photo.x = +clamp(v, E.RAIL.lo, E.RAIL.hi).toFixed(2); }, say: v => C.benches.photo.rail.xSay(E.colour(v))}
  };
  function slid(id, v, typed) {
    if (id === 'reach' && S.dg.held) return;
    const K = SLIDE[id], was = K.get(), el = $(`[data-slide="${id}"]`);
    K.set(v);
    const now = K.get(), t = K.say(now);
    if (el) { if (!typed) el.value = now; el.setAttribute('aria-valuetext', t); el.nextElementSibling.textContent = t; }
    if (was === now) return;
    if (!moving) E.notice(S, S.scene);
    tell();
    evidence();
    save();
  }
  // ---------- the glass of bench IV ----------
  // every way of changing it ends here: the frame, the list of corners and the best glass so far
  // from is '' for the frame, 'list' for a button and 'typed' for a number in the list. While somebody types, the list itself stays as it is, or the
  // next field would lose its marked number. The buttons beside it are drawn again when the pointer has done its work, or the click would be lost
  function glassIs(shapes, from) {
    const was = S.lens.shapes;
    calm();
    S.lens.shapes = shapes;
    S.lens.lit = false;
    rays = null;
    if (from) S.lens.pen = null;
    save();
    tell();
    if (!ART) still();
    typing = from === 'typed';
    if (from && GLASS) { GLASS.load(shapes, true); GLASS.tell(); }
    else if (from) { steps.past.push(was); steps.undone.length = 0; }
    const show = () => { if (bench() !== 'lens') return; if (from === 'typed' && tab === 'corners') $('#note')._h = note(); else if (tab !== 'note') put('note', note()); put('rail', rail()); evidence(); };
    if (typing) { $('#note')._h = ''; soon(show); } else show();   // Undo can come before show, and must not take the typed list for the one it drew
    typing = false;
  }
  let pressed = false, after = null, typing = false;
  const soon = f => { if (pressed) after = f; else setTimeout(f); };
  addEventListener('pointerdown', () => { pressed = true; }, true);
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { pressed = false; if (after) setTimeout(after); after = null; }, true);
  // Whatever ends a test before its light has arrived: a new glass, another room, a restart. Its readings have been written down already
  function calm() {
    clearTimeout(sweepT);
    sweep = null;
  }
  // The lantern. The test is written down before the light moves, so that nobody pays for a page that was closed too early
  function light() {
    const B = C.benches.lens, L = S.lens;
    if (sweep || S.drawers.lens.open) return;
    const say1 = k => { if (GLASS) GLASS.tell(k); else say(B.frame[k]); };
    if (GLASS ? GLASS.pen : L.pen) return say1('open');
    if (!L.shapes.length) return say1('empty');
    const wrong = Object.values(E.faults(L.shapes))[0];
    if (wrong) return say1(wrong);
    const r = E.light(S);
    save();
    rays = r.rays;
    tab = 'tests';
    const done = () => { if (sweep !== r) return; sweep = null; tell(); put('note', note()); put('rail', rail()); pins(); evidence(true); if (!ART) still(); say1(r.pass ? 'pass' : 'miss'); };
    sweep = r;
    if (GLASS) { say1('lit'); GLASS.light(r.rays, reduced() ? 0 : 1300, done); tell(); evidence(true); return; }
    tell();
    evidence(true);
    sweepT = setTimeout(done, reduced() ? 0 : 1300);
  }
  let sweepT = 0;
  function corner(d) {
    const l = JSON.parse(JSON.stringify(S.lens.shapes)), F = E.FRAME;
    if (d.s == null) l.push([[150, 0], [170, 0], [170, 60], [150, 60]]);
    else if (d.i == null) { const P = l[d.s], a = P[P.length - 1], b = P[0]; P.push([Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2)]); }
    else { l[d.s].splice(+d.i, 1); if (l[d.s].length < 3) l.splice(+d.s, 1); }
    if (l.length <= E.PIECES && l.every(P => P.length <= E.CORNERS)) return glassIs(l, 'list');
    if (GLASS) GLASS.tell('full'); else say(C.benches.lens.frame.full);
  }
  function cornerTo(el) {
    const [s, i, k] = el.dataset.corner.split(',').map(Number), F = E.FRAME, l = JSON.parse(JSON.stringify(S.lens.shapes)), v = Math.round(parseFloat(el.value) / F.MM);
    if (!l[s] || !l[s][i]) return;
    if (Number.isFinite(v)) l[s][i][k] = k ? clamp(v, 0, F.TOP) : clamp(v, F.LEFT, F.RIGHT);
    el.value = mm(l[s][i][k]);
    if (l[s][i][k] !== S.lens.shapes[s][i][k]) glassIs(l, 'typed');
  }

  // ---------- drawers and the lock ----------
  function setDial(id, n) {
    if (id === 'drawer') S.drawers[bench()].dial = n; else if (!S.cabinet.open) S.cabinet.dials[+id.slice(4)] = n;
    save();
    tell();
    const el = $(`[data-dial="${id}"]`);
    if (el) el.value = E.face(ofDial(id), n);
    if (id !== 'drawer') pins();
  }
  const ofDial = id => (id === 'drawer' ? bench() : E.BENCHES[+id.slice(4)]);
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
    if (id !== S.scene) go(id);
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
    look() { if (bench() === 'dg') tab = 'strip'; if (bench() === 'helium') tab = 'sum'; go(bench() + '.close'); },
    paper(d) { ACT.tab(d); },
    tab(d) { tab = d.tab; put('note', note()); strips(); },
    set(d) { SET[d.id](d.v); },
    turn(d) { const n = E.size(ofDial(d.id)); setDial(d.id, (dialOf(d.id) + +d.by + n) % n); },
    light, corner,
    undo() { if (GLASS && !sweep) GLASS.undo(); }, redo() { if (GLASS && !sweep) GLASS.redo(); }, shut() { if (GLASS) GLASS.close(); }, out() { if (GLASS && !sweep) GLASS.takeOut(); },
    clear(d, el) { if (sweep) return; if (el.dataset.armed) return GLASS ? GLASS.clear() : null; el.dataset.armed = '1'; el.textContent = C.benches.lens.rail.sure; },
    best() { if (!sweep && S.lens.best) glassIs(JSON.parse(JSON.stringify(S.lens.best.shapes)), 'list'); },
    try: tryDrawer,
    take() { S.drawers[bench()].taken = true; go('hall'); },
    pull, name: named,
    skip() { if (trip) trip.done(); },
    morning: toMorning,
    end() { go('end', {ms: 4200, arc: 0.1}); },
    again(d, el) { armed(el, restart); },
    hint() { HINT.open(); },
    pause() { PAUSE.open(); }
  };
  function restart() {
    halt();
    S = fresh();
    rays = null;
    steps = {past: [], undone: []};
    tab = 'note';
    if ($('#modal').open) $('#modal').close();
    paintAll();
    if (ART) { ART.cue('day', 0); ART.cue('dark', 0); tell(); ART.cue('board'); }
    go('title', {cut: true, force: true});
  }
  // everything that was still to come is called off, for a restart and for the desk
  function halt() {
    timers.forEach(clearTimeout);
    timers = [];
    if (trip) { trip.ids.forEach(clearTimeout); trip = null; }
    calm();
    hush();
    leave('');
    moving = false;
  }

  // ---------- taking hold of the things themselves ----------
  const flip = (id, b, k) => () => SET[id](String(!S[b][k]));
  const NEXT = {
    gun: flip('gun', 'dg', 'gun'), beam: () => slid('beam', S.dg.beam >= 100 ? 10 : S.dg.beam + 10), clamp: flip('held', 'dg', 'held'), slate: () => ACT.paper({tab: 'slate'}), strip: () => ACT.paper({tab: 'strip'}),
    coil: flip('coil', 'helium', 'coil'), ring: () => slid('ring', S.helium.ring >= 100 ? 0 : S.helium.ring + 5), formula: () => ACT.paper({tab: 'sum'}),
    lamp: flip('lamp', 'photo', 'lamp'), candle: flip('candle', 'photo', 'candle'), curtain: flip('curtain', 'photo', 'curtain'), contacts: flip('contacts', 'photo', 'apart'), lantern: () => light()
  };
  const TOUCH = {
    press(id, on, low) {
      if (moving) return;
      if (on === 'hall') return ACT.visit({id});
      if (on === 'cabinet') return id === 'pull' ? pull() : ACT.turn({id: 'dial' + id.split(':')[1], by: low ? -1 : 1});
      const b = bench();
      if (!b) return;
      if (['meter', 'board', 'box', 'frame'].includes(id)) return close() ? null : ACT.look();
      if (NEXT[id]) return NEXT[id]();
      if (id !== 'drawer') return;
      const d = S.drawers[b];
      if (!d.open) ACT.turn({id: 'drawer', by: low ? -1 : 1}); else if (!d.taken) ACT.take();
    },
    // The cup and the bulb follow the hand. p is the place on the bench: an angle and a distance for the cup, a point on the rail for the bulb
    drag(id, p) {
      if (moving) return;
      if (id === 'cup') { slid('reach', p.reach); slid('angle', p.angle); }
      if (id === 'bulb') slid('x', p.x);
    },
    turn(id, d) {
      const to = {ring: ['ring', 5, 1], beam: ['beam', 7, 5]}[id];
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
    entryHTML(h, tiers) {
      const U = C.hints.ui, when = `<p class="fine">${U.when(mmss(h.left), h.left < 0)}</p>`;
      if (h.kind === 'tier') return `<li class="hint-tier"><p>${tiers[h.tier]}</p></li>`;
      if (h.kind === 'progress') return `<li class="hint-progress"><p class="progress-head">${U.progressHead}</p>${ps(h.text)}${when}</li>`;
      return `<li class="hint-warn"><p class="warn-line">${h.text}</p><p>${h.clue}</p>${when}</li>`;
    },
    open() {
      const st = E.hintStep(S), H = C.hints, U = H.ui, def = S.done ? null : H.steps[st.key], dlg = $('#modal');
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
      const st = E.hintStep(S), def = C.hints.steps[st.key];
      if (!def || S.done || twice('hint')) return;
      const n = S.hints[st.key] || 0, entry = {key: st.key, bench: st.bench, left: Math.round(S.remaining - E.HINT_COST)};
      // one warning for each wrong try, so that nobody pays twice for the same sentence
      const wr = E.firstWrong(S, st.bench), tries = st.bench === 'cabinet' ? S.cabinet.pulls : S.drawers[st.bench].wrong.length;
      if (wr && !S.hintLog.some(h => h.kind === 'warn' && h.bench === st.bench && h.tries === tries)) {
        const [text, clue] = C.hints.wrong[wr.bench](wr.n);
        Object.assign(entry, {kind: 'warn', text, clue, tries});
      }
      else if (n < def.tiers.length) { Object.assign(entry, {kind: 'tier', tier: n}); S.hints[st.key] = n + 1; }
      else Object.assign(entry, {kind: 'progress', text: C.hints.report[st.bench](S)});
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
    if (!moving) E.notice(S, S.scene);
  }
  // Once for every picture: what the crew reads is painted, and frame and tags follow the camera
  function frame() {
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
    if (t.dataset.dial) typed(t, e);
  });
  document.addEventListener('change', e => { if (e.target.dataset.corner) cornerTo(e.target); });
  // A button that is held swings the cup on, ten degrees in a second, until it is let go
  let holding = 0;
  const letGo = () => { clearInterval(holding); holding = 0; };
  const nudged = el => slid(el.dataset.hold, SLIDE[el.dataset.hold].get() + +el.dataset.by);
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest('[data-hold]');
    if (!el || e.button || moving) return;
    letGo();
    nudged(el);
    const t0 = performance.now();
    holding = setInterval(() => { if (performance.now() - t0 > 350) nudged(el); }, 50);
  });
  for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, letGo);
  document.addEventListener('click', e => { const el = e.target.closest('[data-hold]'); if (el && !e.detail && !moving) nudged(el); });   // a click without a pointer comes from the keyboard
  // One sign for each dial. Anything else is refused in words, and the dial keeps what it had
  function typed(t, e) {
    const id = t.dataset.dial, b = ofDial(id), D = C.drawer, key = /^insert(Text|CompositionText)$/.test(e.inputType) && e.data ? [...e.data].pop() : '';
    if (t.value === '') return;
    const n = E.read(b, t.value) ?? (key ? E.read(b, key) : null);
    if (n != null) { setDial(id, n); return t.select(); }
    t.value = E.face(b, dialOf(id));
    t.select();
    if (id === 'drawer') status('plate-status', D.one[E.KIND[b]]); else say(D.one[E.KIND[b]]);
  }
  document.addEventListener('focusin', e => { if (e.target.dataset.dial) e.target.select(); });
  document.addEventListener('focusout', e => { const id = e.target.dataset.dial; if (id && (id !== 'drawer' || bench())) e.target.value = E.face(ofDial(id), dialOf(id)); });
  document.addEventListener('keydown', e => {
    const on = e.target.closest ? e.target : document.body, up = e.key === 'ArrowUp', arrow = up || e.key === 'ArrowDown';
    if (e.key === 'Escape' && !$('#modal').open) { if (trip) ACT.skip(); else if (!moving && $('#over .back')) ACT.back(); }
    if (on.dataset.dial && arrow) { e.preventDefault(); ACT.turn({id: on.dataset.dial, by: up ? 1 : -1}); on.select(); }
    if (e.repeat && e.key === 'Enter' && on.closest('[data-act="try"], [data-act="pull"], [data-dial="drawer"], [data-h="take"]')) return e.preventDefault();   // a key that is held presses once where a press costs time
    if (on.dataset.dial === 'drawer' && e.key === 'Enter') tryDrawer();
    // in front of the lock a mark can also be typed, dial after dial
    const lock = on.closest('.pin.arrow');
    if (lock && !e.ctrlKey && !e.metaKey && !e.altKey && E.read(E.BENCHES[+lock.dataset.id.slice(4)], e.key) != null) {
      const i = +lock.dataset.id.slice(4), next = $(`.pin.arrow[data-id="dial${(i + 1) % 4}"]`);
      setDial('dial' + i, E.read(E.BENCHES[i], e.key));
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
    await Promise.all([...faces, CHART.load()]).catch(() => {});
    if (S.lens.lit) rays = E.shine(S.lens.shapes).rays;
    CHART.slate(PAINT.slate);
    CHART.formula(PAINT.formula);
    CHART.meter(sheet(CHART.CASE.w, CHART.CASE.h), 0);   // its case takes a tenth of a second the first time, and the walk to bench I must not wait for it
    paintAll();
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
      fit();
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
      const pictures = Object.fromEntries(Object.entries(PAINT).map(([k, el]) => [k, CABINET3D.texture(el)]));
      await new Promise(r => setTimeout(r, 60));
      await CABINET3D.start($('#view'), {state: project(), pictures, pages: Object.fromEntries(E.BENCHES.map(b => [b, C.pages[b].life])), on: TOUCH, hold: params.has('still3d')});
      ART = CABINET3D;
    } catch (e) {
      console.warn('3D art skipped:', e);
      const c = $('#view canvas');
      if (c) c.remove();
    }
  }

  return {
    get S() { return S; }, set S(v) { S = v; }, get live() { return !!ART; }, get moving() { return moving; }, get picture() { return ART; },
    E, C, ACT, HINT, TOUCH, SET, PAINT, paintAll, start, go, render, tell, tick, save, place, say, restart, halt, evidence, project, light, glassIs, setDial, get rays() { return rays; }, set rays(v) { rays = v; }, get glass() { return GLASS; }, viewOf, mmss,
    tabTo(t) { tab = t; if (bench()) { put('note', note()); strips(); } }
  };
})();
GAME.start();
