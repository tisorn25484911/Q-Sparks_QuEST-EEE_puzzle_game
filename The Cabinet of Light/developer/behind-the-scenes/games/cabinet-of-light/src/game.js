// The Cabinet of Light: the page around the picture. The picture never leaves. Words, a paper on the right, a strip of handles at the
// foot and small tags in the room come and go over it, and the camera glides from one place to the next.
'use strict';
const GAME = (() => {
  const C = CONTENT, E = ENGINE, FL = window.FLAGS || {}, params = new URLSearchParams(location.search), $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const KEY = FL.inspect ? 'quest-cabinet-of-light-inspector' : 'quest-cabinet-of-light', quiet = () => matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const VIEW = {title: 'out.street', gate: 'out.gate', steps: 'out.steps', letter: 'cabinet.locked', hall: 'hall', cabinet: 'cabinet.lock', opened: 'cabinet.open', morning: 'out.morning', end: 'out.morning', last: 'out.last'}, viewOf = s => VIEW[s] || s;
  const STORY = ['title', 'gate', 'steps'], bench = (s = S.scene) => (E.BENCHES.includes(s.split('.')[0]) ? s.split('.')[0] : null), close = (s = S.scene) => s.endsWith('.close');
  const begin = () => { const s = E.fresh(); if (FL.inspect) Object.assign(s, {answers: true, frozen: false}); return s; }, desk = () => FL.inspect && typeof DIRECTOR !== 'undefined';
  let S = load() || begin(), V3 = null, live = false, moving = false, timers = [], end = null, tab = 'note', lit = -1, mark = '', since = 0, frameAt = 0, sayT = 0, letterOpen = false, justOpened = null;
  const screen = new CHART.Screen(), glassC = Object.assign(document.createElement('canvas'), {width: 512, height: 512}), atlasC = Object.assign(document.createElement('canvas'), {width: 1200, height: 870});

  // ---------- keeping a game ----------
  function load() { try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.v === 1) { const f = begin(); for (const k of Object.keys(f)) if (o[k] === undefined) o[k] = f[k]; o.paused = false; return o; } } catch {} return null; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} }
  const mmss = s => { const a = Math.abs(Math.round(s)); return `${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}`; }, spoken = s => { const a = Math.abs(Math.round(s)), m = Math.floor(a / 60), q = a % 60, one = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`; return m && q ? `${one(m, 'minute')} and ${one(q, 'second')}` : m ? one(m, 'minute') : one(q, 'second'); };

  // ---------- what the picture needs to know ----------
  const project = () => ({out: {gate: S.scene !== 'title', door: !!S.told.door}, minutes: 45 + (E.CLOCK - S.remaining) / 60, lampsOut: S.lampsOut, found: Object.fromEntries(E.found(S).map(b => [b, E.DIGITS[b]])), drawers: S.drawers, tubes: S.tubes, filters: S.filters, plate: {...S.plate, current: E.current(S.plate)},
    slits: {open: S.bare, gun: S.slits.gun, a: S.slits.a, b: S.slits.b, lamp: S.slits.lamp, count: screen.count, seenA: screen.a, seenB: screen.b, glow: screen.glow()}, cabinet: {dials: S.cabinet.dials, open: S.cabinet.open, already: S.told.opened}});
  const tell = calm => { if (live) V3.state(project(), calm); };

  // ---------- timing: words out, camera, words in. A press on Skip runs what is left at once ----------
  function later(list) { stop(); const all = list.map(([t, f]) => ({t, f})); end = () => { const rest = all.filter(a => !a.done); stop(); rest.forEach(a => { a.done = true; a.f(true); }); }; all.forEach(a => timers.push(setTimeout(() => { a.done = true; a.f(false); if (all.every(x => x.done)) { end = null; skipper(false); } }, a.t))); }
  function stop() { timers.forEach(clearTimeout); timers = []; end = null; }
  const skipper = on => { const b = $('#skip'); if (on && !b) $('#stage').insertAdjacentHTML('beforeend', '<button id="skip" class="ghost skip" data-act="skip">Skip</button>'); else if (!on && b) b.remove(); };

  // Which part of the window the picture may fill, so that nothing important lies under a paper
  function area() {
    const b = $('#stage').getBoundingClientRect(), W = b.width, H = b.height, sc = S.scene, rail = $('#rail').offsetHeight || 0; if (innerWidth <= 860) return {x: 0, y: 0, w: W, h: $('#view').offsetHeight}; if (STORY.includes(sc)) return {x: W * 0.36, y: 0, w: W * 0.64, h: H}; if (sc === 'letter') return letterOpen ? {x: 0, y: 0, w: W - $('#paper').offsetWidth - 20, h: H} : {x: W * 0.4, y: 0, w: W * 0.6, h: H};
    if (sc === 'hall') return {x: 0, y: 10, w: W, h: H - 78}; if (sc === 'opened') return {x: W * 0.32, y: 0, w: W * 0.68, h: H}; if (['morning', 'end', 'last'].includes(sc)) return {x: 0, y: 0, w: W - Math.min(560, W * 0.46), h: H}; return {x: 0, y: 14, w: W - $('#paper').offsetWidth - 34, h: H - rail - 44};
  }
  const place = now => { const a = area(); if (live) V3.area(a, now); const st = $('#stage').style; st.setProperty('--fx', a.x + 'px'); st.setProperty('--fy', a.y + 'px'); st.setProperty('--fw', a.w + 'px'); st.setProperty('--fh', a.h + 'px'); };

  // go('tubes'): the old words leave, the camera glides, the new words arrive
  function go(next, o = {}) {
    if (moving && !o.force) return; const was = S.scene, fast = quiet() || !live; S.scene = next; if (bench(next) !== bench(was)) { tab = 'note'; } justOpened = null; save(); if (next !== 'letter') letterOpen = false; const same = bench(next) && bench(next) === bench(was);
    $('#app').dataset.leaving = same ? 'part' : 'all'; hideSay(); moving = true; let ms = 0; beds();
    const glide = () => { tell(); fill(); place(fast || o.cut); if (live) ms = V3.view(viewOf(next), {cut: o.cut || fast, ms: o.ms, arc: o.arc}); else still(); };
    const arrive = () => { moving = false; $('#app').dataset.leaving = ''; $('#app').dataset.scene = next; glimpse(); arrange(); focusIn(same); if (o.then) o.then(); }; if (fast || o.cut) { glide(); arrive(); return; }
    clearTimeout(go.a); clearTimeout(go.b); go.a = setTimeout(() => { glide(); go.b = setTimeout(arrive, Math.max(120, ms - 320)); }, 190);
  }
  const focusIn = same => { if (same) return; const el = STORY.includes(S.scene) || ['letter', 'hall', 'opened'].includes(S.scene) ? $('#words') : $('#paper'); if (el && el.innerHTML) el.focus({preventScroll: true}); };

  // ---------- small things ----------
  const btn = (act, text, o = {}) => `<button class="${o.cls || 'btn'}" data-act="${act}"${o.key ? ` data-key="${o.key}"` : ''}${o.off ? ' disabled' : ''}${o.label ? ` aria-label="${o.label}"` : ''}>${text}</button>`, ps = (list, cls) => list.map(t => `<p${cls ? ` class="${cls}"` : ''}>${t}</p>`).join('');
  function put(id, html) { const el = $('#' + id); if (el._h === html) return; const a = document.activeElement, k = a && el.contains(a) ? a.dataset.key : null, sc = $('.scroll', el), y = sc ? sc.scrollTop : 0; el._h = html; el.innerHTML = html; if (k) { const n = el.querySelector(`[data-key="${k}"]`); if (n) n.focus({preventScroll: true}); } const now = $('.scroll', el); if (now) now.scrollTop = y; }
  function say(text, o = {}) { const el = $('#say'); clearTimeout(sayT); el.innerHTML = `<p class="${o.kind || ''}">${text}</p>`; el.dataset.on = '1'; sayT = setTimeout(hideSay, o.stay || Math.max(4200, text.split(' ').length * 330 + 1800)); }
  function hideSay() { clearTimeout(sayT); delete $('#say').dataset.on; }
  const ICON = {tubes: '<path d="M8 3h4v4h-1v6h1v4H8v-4h1V7H8z"/>', filters: '<circle cx="10" cy="10" r="7"/><path d="M6.5 5.5l3 9M10.5 3.6l3.4 10.6"/>', plate: '<path d="M3 5l7 5M3 10l6 4M13 3v14M16 3v14"/>', slits: '<path d="M6 3v14M8.5 3v14M11.5 3v14M14 3v14"/>'};
  const icon = b => `<svg viewBox="0 0 20 20" aria-hidden="true">${ICON[b]}</svg>`;

  // ---------- the bar ----------
  function bar() {
    const on = S.started; put('bar', `<div class="brand"><span class="badge"><img src="__LOGO__" alt="QuEST at EEE"></span><span class="name">${C.title}</span></div>` + (on || FL.inspect ? `<div class="found" role="group" aria-label="${C.bar.numbers}">${E.BENCHES.map(b => `<button class="slot${S.drawers[b].open ? ' on' : ''}" data-act="visit" data-id="${b}" data-key="slot-${b}" title="${b === 'slits' && !S.bare ? C.hall.under : C.benches[b].title}">${icon(b)}<b>${S.drawers[b].open ? E.DIGITS[b] : ''}</b><span class="hid">${b === 'slits' && !S.bare ? C.hall.under : C.benches[b].title}, ${S.drawers[b].open ? E.DIGITS[b] : 'no number yet'}</span></button>`).join('')}</div>` : '<div class="found"></div>') +
      `<div class="tools">${on && !S.done ? btn('hint', `${C.bar.hint}<span class="cost">+${E.HINT_COST} s</span>`, {cls: 'tool', key: 'hint'}) : ''}${btn('sound', `${C.bar.sound} ${SOUND.on ? C.bar.on : C.bar.off}`, {cls: 'tool', key: 'sound'})}${on ? (S.done ? '' : btn('pause', C.bar.pause, {cls: 'tool', key: 'pause'})) + '<div class="clock" id="clock" role="timer"></div>' : ''}</div>`); clock();
  }
  function clock() { const el = $('#clock'); if (!el) return; const over = S.remaining < 0, t = (over ? '+' : '') + mmss(over ? S.remaining : Math.ceil(S.remaining)); if (el.textContent !== t) { el.textContent = t; el.classList.toggle('past', over); el.classList.toggle('late', !over && S.remaining <= 120); el.setAttribute('aria-label', over ? C.bar.past : C.bar.clock); } }

  // ---------- everything over the picture ----------
  function fill() { bar(); words(); paper(); rail(); back(); pins(); lens(); if (desk()) DIRECTOR.refresh(); }
  function words() {
    const sc = S.scene, i = STORY.indexOf(sc); let h = ''; if (i >= 0) { const s = C.street.steps[i]; h = (i ? '' : `<h1>${C.street.title}</h1><p class="sub">${C.street.sub}</p>`) + ps(s.text) + `<div class="acts">${btn('story', s.go, {cls: 'btn main', key: 'story'})}</div>` + (live || i ? '' : `<p class="fine">${V3 === null && params.has('no3d') ? '' : C.no3d}</p>`); }
    else if (sc === 'letter') h = letterOpen ? '' : `<p class="speech">${C.letter.lead}</p><div class="acts">${btn('letter', C.letter.open, {cls: 'btn main', key: 'letter'})}</div>`;
    else if (sc === 'hall') { const n = E.found(S).length, t = E.allFound(S) ? [C.hall.four] : E.threeFound(S) ? [C.hall.three] : n ? [C.hall.left(n)] : C.hall.first; h = ps(t, 'lead') + (S.told.hall ? '' : ''); }
    else if (sc === 'opened') h = ps(C.cabinet.open, 'speech') + `<div class="acts">${btn('morning', C.cabinet.go, {cls: 'btn main', key: 'morning'})}</div>`; put('words', h);
  }
  const hand = list => list.map(t => `<p>${t}</p>`).join('');
  function paper() {
    const sc = S.scene, b = bench(); let h = ''; $('#paper').className = 'paper';
    if (sc === 'letter' && letterOpen) { $('#paper').classList.add('letter'); h = `<div class="hand">${hand(C.letter.text)}<p class="sign">${C.letter.sign}</p></div><div class="acts">${btn('enter', S.started ? C.hall.back : C.letter.go, {cls: 'btn main', key: 'enter'})}${S.started ? '' : `<span class="fine">${C.letter.note}</span>`}</div>`; }
    else if (b) h = benchPaper(b); else if (sc === 'cabinet') h = lockPaper(); else if (sc === 'morning') h = wirePaper(); else if (sc === 'end' || sc === 'last') { $('#paper').classList.add('wide'); h = sc === 'end' ? endPaper() : lastPaper(); } put('paper', h && `<div class="scroll">${h}</div>${b && !S.drawers[b].open ? drawerHTML(b) : ''}`); strips();
  }
  function benchPaper(b) {
    const q = C.benches[b], d = S.drawers[b], show = d.open && !d.taken, tabs = Object.entries(q.papers), t = q.papers[tab] ? tab : 'note';
    const body = show || (d.open && t === 'note' && b !== 'slits') ? '' : t === 'atlas' ? `<ul class="atlas" aria-label="${q.atlasLead}">${E.GASES.map(g => `<li><b>${g.n}</b><span>${g.name}</span><canvas data-gas="${g.id}" width="420" height="30"></canvas></li>`).join('')}</ul>` : t === 'table' ? `<div class="hand"><p>${q.tableLead}</p></div><table class="angles"><thead><tr><th>${q.tableHead[0]}</th><th>${q.tableHead[1]}</th></tr></thead><tbody>${E.TABLE.map(([a, p]) => `<tr><td>${q.angle(a)}</td><td>${q.light(p)}</td></tr>`).join('')}</tbody></table>` : q.week ? `<dl class="week hand">${q.week.map(([day, x]) => `<dt>${day}</dt><dd>${x}</dd>`).join('')}</dl>` : `<div class="hand">${hand(q.note)}</div>`;
    return `<p class="kick">${C.numerals[b]}</p><h2>${q.title}</h2>${desk() ? DIRECTOR.answer(S.scene) : ''}${tabs.length > 1 && !show ? `<div class="tabs" role="tablist">${tabs.map(([k, n]) => `<button role="tab" aria-selected="${k === t}" class="tab" data-act="tab" data-tab="${k}" data-key="tab-${k}">${n}</button>`).join('')}</div>` : ''}<div class="body">${show ? `<p class="small">${C.drawer.open}</p>` + pageHTML(b) : body || pageHTML(b)}</div>` + (show ? `<div class="acts">${btn('take', C.drawer.take, {cls: 'btn main', key: 'take'})}</div>` : '');
  }
  const pageHTML = b => `<div class="page hand"><p>${C.pages[b].life}</p><p>${C.pages[b].work}</p></div>`;
  const wheel = (n, id, name) => `<div class="wheel" role="group" aria-label="${name}"><button class="step" data-act="turn" data-id="${id}" data-by="1" data-key="${id}-up" aria-label="${name}, ${C.drawer.up.toLowerCase()}">▲</button><output aria-live="polite">${n}</output><button class="step" data-act="turn" data-id="${id}" data-by="-1" data-key="${id}-down" aria-label="${name}, ${C.drawer.down.toLowerCase()}">▼</button></div>`;
  const drawerHTML = b => `<div class="drawer"><span class="tagline">${C.drawer.name}</span>${wheel(S.drawers[b].dial, 'drawer', C.drawer.dial)}${btn('try', C.drawer.go, {cls: 'btn brass', key: 'try'})}</div>`;
  function lockPaper() { const miss = E.BENCHES.filter(b => !S.drawers[b].open).length; return `<h2>${C.cabinet.title}</h2>${desk() ? DIRECTOR.answer(S.scene) : ''}<div class="body"><p>${C.cabinet.text}</p>${miss ? `<p class="small">${C.cabinet.missing(miss)}</p>` : ''}<ul class="pages">${E.BENCHES.filter(b => S.drawers[b].open).map(b => `<li class="page hand"><p>${C.pages[b].life}</p><span class="from">${icon(b)} ${C.cabinet.from(C.numerals[b], E.DIGITS[b])}</span></li>`).join('')}</ul></div>`; }
  function wirePaper() {
    const M = C.morning, last = S.reply[S.reply.length - 1], r = M.replies.find(x => x.id === last), wire = l => `<div class="wire"><p class="kick">${M.from}</p>${l.map(t => `<p class="tape">${t}</p>`).join('')}</div>`;
    return `<p class="lead">${S.reply.length ? M.answer : M.lead}</p>${wire(r ? r.back : M.wire)}` + (S.answered ? `<div class="acts">${btn('end', M.go, {cls: 'btn main', key: 'end'})}</div>` : `<p class="lead">${M.ask}</p><div class="replies">${M.replies.map(x => btn('reply', x.text, {cls: 'btn tape', key: 'reply-' + x.id, off: S.reply.includes(x.id)}).replace('data-act', `data-id="${x.id}" data-act`)).join('')}</div>`);
  }
  function endPaper() {
    const F = S.finished || {left: S.remaining, penalty: S.penalty, hints: S.hintCount}, D = C.end; return `<h2>${D.title}</h2><p class="lead">${D.time(spoken(F.left), F.left < 0)} ${D.extra(F.hints, F.penalty ? spoken(F.penalty) : '')}${F.left < 0 ? ` ${D.late}` : ''}</p><ol class="years">${D.rows.map(([y, t, x]) => `<li><b>${y}</b><div><h3>${t}</h3><p>${x}</p></div></li>`).join('')}</ol><div class="acts">${btn('last', D.go, {cls: 'btn main', key: 'last'})}</div>`;
  }
  function lastPaper() {
    const D = C.end; return `<h2>${D.fourth}</h2>${ps(D.close, 'big')}<p class="small">${D.honest}</p><ol class="trail">${D.next.map((n, i) => `<li class="${i ? '' : 'on'}"><span>${n}</span><b>${D.games[i]}</b></li>`).join('')}</ol><div class="acts">${btn('reset', D.again, {cls: 'btn', key: 'reset'})}</div>`;
  }
  const strips = () => $$('#paper canvas[data-gas]').forEach(el => { if (!el._d) { el._d = 1; CHART.strip(el, E.gas(el.dataset.gas)); } });

  // The strip at the foot. From the bench it holds only what has to be turned slowly. Close up, where the things themselves are out of
  // sight, and in a small window, it holds everything
  const pick = (id, name, now, list, dots) => `<div class="set" role="radiogroup" aria-label="${name}"><span class="lab">${name}</span><div class="seg">${list.map(([v, t]) => `<button role="radio" aria-checked="${String(v) === String(now)}" data-act="set" data-id="${id}" data-v="${v}" data-key="${id}-${v}">${dots && dots[v] ? `<i style="background:${dots[v]}"></i>` : ''}${t}</button>`).join('')}</div></div>`;
  const slide = (id, name, v, lo, hi, step, text) => `<label class="set slide"><span class="lab">${name}</span><input type="range" min="${lo}" max="${hi}" step="${step}" value="${v}" data-slide="${id}" data-key="${id}" aria-valuetext="${text}"><output>${text}</output></label>`;
  const full = () => close() || innerWidth <= 860;
  function rail() {
    const b = bench(), sc = S.scene; let h = ''; if (b) { const R = C.benches[b].rail, t = S.tubes, f = S.filters, p = S.plate, q = S.slits;
      const F = full(); if (b === 'tubes') h = (F ? pick('held', R.tube, t.held, Object.entries(R.tubes)) + pick('coil', R.coil, t.coil, [[false, 'Off'], [true, 'On']]) : '') + slide('open', R.open, t.open, 1, 10, 1, R.openSay(t.open));
      if (b === 'filters') h = (F ? pick('place', R.place, spot(), Object.entries(R.places)) : '') + slide('turn', R.turn, f.turn, 0, 175, 5, R.turnSay(f.turn));
      if (b === 'plate') h = (F ? pick('filter', R.filter, p.filter || '', E.FILTERS.map(x => [x.id, x.name]), Object.fromEntries(E.FILTERS.map(x => [x.id, x.hex]))) + pick('lamp', R.lamp, p.lamp, [[false, 'Off'], [true, 'On']]) : '') + slide('bright', R.bright, p.bright, 5, 100, 5, R.brightSay(p.bright));
      if (b === 'slits' && F) h = pick('gun', R.gun, q.gun, R.guns.map((x, i) => [i, x])) + pick('a', R.a, q.a, [[true, R.up], [false, R.down]]) + pick('b', R.b, q.b, [[true, R.up], [false, R.down]]) + pick('watch', R.lamp, q.lamp, R.lamps.map((x, i) => [i, x])) + btn('wipe', R.wipe, {cls: 'btn brass', key: 'wipe'}); }
    else if (sc === 'cabinet' && (full() || !live)) h = `<div class="set dials">${S.cabinet.dials.map((d, i) => wheel(d, 'dial' + i, C.cabinet.dial(i))).join('')}</div>${btn('pull', C.cabinet.pull, {cls: 'btn brass', key: 'pull'})}`; put('rail', h);
  }
  const spot = () => { const f = S.filters; if (f.place === 'table') return 'table'; return f.x > E.RAIL.one ? 'lamp' : f.x < E.RAIL.two ? 'window' : 'middle'; };
  function back() { const sc = S.scene; put('back', bench() ? btn('back', close() ? C.hall.bench : C.hall.back, {cls: 'ghost', key: 'back'}) : sc === 'cabinet' ? btn('back', C.hall.back, {cls: 'ghost', key: 'back'}) : sc === 'hall' ? btn('reread', C.hall.again, {cls: 'ghost', key: 'reread'}) : ''); }

  // Tags in the room. Each hangs on the thing it names and is its handle as well. at is the name of the thing in the picture
  const loupe = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.2"/><path d="M12.4 12.4l5 5"/></svg>';
  function pins() {
    const sc = S.scene, b = bench(), tag = (at, text, act, o = {}) => `<button class="pin ${o.cls || ''}" data-at="${at}"${o.foot ? ' data-foot="1"' : ''} data-act="${act}" data-key="pin-${at}${o.foot ? '-f' : ''}"${o.name ? ` aria-label="${o.name}"` : ''}${o.data || ''}>${text}</button>`, set = (at, text, id, v, o = {}) => tag(at, text, 'set', {...o, data: ` data-id="${id}" data-v="${v}"`}); let h = '';
    if (sc === 'hall') h = E.BENCHES.map(x => tag(x, `<i>${C.numerals[x]}</i><span>${x === 'slits' && !S.bare ? C.hall.under : C.benches[x].title}</span>${S.drawers[x].open ? `<b>${E.DIGITS[x]}</b>` : ''}`, 'visit', {cls: `door${S.drawers[x].open ? ' done' : ''}${x === 'slits' && !S.bare && E.threeFound(S) ? ' call' : ''}`, data: ` data-id="${x}"`})).join('') + tag('cabinet', `<span>${C.cabinet.title}</span>`, 'visit', {cls: `door${E.allFound(S) && !S.done ? ' call' : ''}`, data: ' data-id="cabinet"'});
    else if (b && !full()) {
      const P = C.benches[b].pins, t = S.tubes, f = S.filters, p = S.plate, q = S.slits; if (b === 'tubes') h = tag('eye', loupe + P.eye, 'look') + tag('atlas', loupe + P.atlas, 'atlas') + set('coil', P.coil(t.coil), 'coil', !t.coil) + Object.keys(C.benches.tubes.rail.tubes).map(k => set('tube:' + k, P[k], 'held', k, {cls: 'mini'})).join('');
      if (b === 'filters') h = tag('window', loupe + P.window, 'look') + set('loose', P.loose, 'place', 'next') + ['lamp', 'middle', 'window'].filter(k => k !== spot()).map(k => set('place:' + k, P[k === 'window' ? 'near' : k], 'place', k, {cls: 'mini', foot: true})).join('') + (f.place === 'table' ? '' : set('place:table', P.table, 'place', 'table', {cls: 'mini', foot: true}));
      if (b === 'plate') h = tag('meter', loupe + P.meter, 'look') + set('lamp', P.lamp(p.lamp), 'lamp', !p.lamp) + E.FILTERS.map(x => set('filter:' + x.id, x.name, 'filter', x.id, {cls: 'mini', foot: true})).join('');
      if (b === 'slits') h = tag('screen', loupe + P.screen, 'look') + set('gun', P.gun(q.gun), 'gun', (q.gun + 1) % 3) + set('a', P.a(q.a), 'a', !q.a) + set('b', P.b(q.b), 'b', !q.b) + set('watch', P.watch(q.lamp), 'watch', (q.lamp + 1) % 4) + tag('wipe', P.wipe, 'wipe', {foot: true, cls: 'mini'});
    } else if (sc === 'cabinet' && live && !full()) h = S.cabinet.dials.map((d, i) => ['▲', '▼'].map((s, j) => tag('dial:' + i, s, 'turn', {cls: 'arrow', foot: !!j, name: `${C.cabinet.dial(i)}, ${j ? C.drawer.down.toLowerCase() : C.drawer.up.toLowerCase()}, ${d}`, data: ` data-id="dial${i}" data-by="${j ? -1 : 1}"`})).join('')).join('') + tag('pull', C.cabinet.pull, 'pull', {cls: 'main', foot: true});
    put('pins', h); if (live) pinAt(V3.spots()); else pinStill(); arrange();
  }
  let where = {}; function pinAt(spots) { where = spots; for (const el of $('#pins').children) { const p = spots[el.dataset.at]; if (!p || !p.on) { el.style.visibility = 'hidden'; continue; } el.style.visibility = ''; const f = el.dataset.foot; el.style.transform = `translate(${(f ? p.fx ?? p.x : p.x).toFixed(1)}px, ${(f ? p.fy ?? p.y : p.y).toFixed(1)}px)`; } }
  // no tag lies on another: the string of the upper one gets longer
  function arrange() {
    const all = [...$('#pins').children].filter(el => el.style.visibility !== 'hidden' && where[el.dataset.at] && !el.classList.contains('arrow')).map(el => { const p = where[el.dataset.at], f = !!el.dataset.foot; return {el, f, x: f ? p.fx ?? p.x : p.x, y: f ? p.fy ?? p.y : p.y, w: el.offsetWidth, h: el.offsetHeight, s: el.classList.contains('mini') ? 9 : 20}; }), done = [];
    const box = t => ({l: t.x - t.w / 2, r: t.x + t.w / 2, t: t.f ? t.y + t.s : t.y - t.s - t.h, b: t.f ? t.y + t.s + t.h : t.y - t.s}); for (const t of all.sort((a, b) => (b.f - a.f) || (a.f ? a.y - b.y : b.y - a.y))) { for (let n = 0; n < 12; n++) { const q = box(t), hit = done.map(box).find(o => q.l < o.r + 5 && q.r > o.l - 5 && q.t < o.b + 4 && q.b > o.t - 4); if (!hit) break; t.s = t.f ? hit.b + 5 - t.y : t.y - hit.t + 5; } done.push(t); t.el.style.setProperty('--s', t.s + 'px'); }
  }

  // the round picture of the eyepiece. Without 3D the other three things to read are shown the same way
  function lens() { const el = $('#lens'), k = close() ? bench() : null, on = k === 'tubes' || (k && !live); el.hidden = !on; el.dataset.kind = on ? k : ''; if (!on) { el.innerHTML = ''; el._k = ''; return; } if (el._k !== k) { el._k = k; el.innerHTML = `<canvas width="${k === 'plate' ? 1024 : 1040}" height="${k === 'plate' ? 736 : 1040}"></canvas><p class="under"></p>`; } lit = -1; mark = ''; evidence(); }
  function evidence(force) {
    const b = bench(), el = $('#lens canvas'), under = $('#lens .under'); if (b === 'tubes' && el) { const g = E.glowing(S), k = `${g ? g.id : ''}|${S.tubes.open}`; if (k !== mark || force) { mark = k; CHART.eyepiece(el, g, S.tubes.open); under.textContent = g ? '' : C.benches.tubes.dark; el.setAttribute('role', 'img'); el.setAttribute('aria-label', g ? C.benches.tubes.say(C.benches.tubes.seen[S.tubes.held]) : C.benches.tubes.dark); } }
    if (b === 'filters') { const k = live ? Math.min(1, V3.light() / E.FULL) : E.windowLight(S.filters); if (Math.abs(k - lit) > 0.003 || force) { lit = k; CHART.windowGlass(glassC, k); if (live) V3.fresh('window'); else if (el) { el.width = el.height = 640; el.getContext('2d').drawImage(glassC, 0, 0, 640, 640); } } if (under) under.textContent = C.benches.filters.say(E.windowLight(S.filters)); }
    if (b === 'plate' && el) { const v = E.current(S.plate), k = v.toFixed(3); if (k !== mark || force) { mark = k; CHART.meter(el, v); under.textContent = C.benches.plate.say(v); } }
    if (screen.draw()) { if (live) V3.fresh('screen'); } if (b === 'slits' && el) { CHART.face(el, screen); under.textContent = C.benches.slits.count(screen.count, screen.a, screen.b); }
  }

  // ---------- without 3D: one still picture for each place ----------
  const shotOf = () => { const sc = S.scene, b = bench(); return b === 'tubes' && E.glowing(S) ? 'tubes.on' : b || (sc === 'hall' && S.bare ? 'hall.bare' : viewOf(sc)); };
  function still() { const M = window.STILLS || {}, v = shotOf(), f = M.shots && M.shots[v]; let im = $('#still'); if (!im) { im = new Image(); im.id = 'still'; im.alt = ''; $('#view').appendChild(im); } if (f && im.src !== f) im.src = f; pinStill(); }
  function pinStill() { const M = window.STILLS, q = M && M.pins && M.pins[shotOf()]; if (!q) return; const b = $('#stage').getBoundingClientRect(), k = Math.max(b.width / M.w, b.height / M.h), ox = (b.width - M.w * k) / 2, oy = (b.height - M.h * k) / 2, o = {}; for (const [n, p] of Object.entries(q)) o[n] = {x: ox + p[0] * k, y: oy + p[1] * k, fx: ox + p[2] * k, fy: oy + p[3] * k, on: true}; pinAt(o); }

  // ---------- what the crew does ----------
  function change(f, cue) { f(); save(); tell(); if (!live) still(); rail(); pins(); if (cue) SOUND.play(cue); beds(); evidence(); }
  const benchSet = {
    held: v => change(() => { S.tubes.held = S.tubes.held === v ? null : v; }, 'glass'), coil: v => change(() => { S.tubes.coil = v === 'true'; }, 'switch'), place: v => { if (v === 'next') { const l = ['table', 'lamp', 'middle', 'window']; v = l[(l.indexOf(spot()) + 1) % 4]; } change(() => { S.filters.place = v === 'table' ? 'table' : 'rail'; if (v !== 'table') S.filters.x = E.PLACES[v]; }, 'slide'); },
    filter: v => change(() => { S.plate.filter = S.plate.filter === v ? null : v; }, 'glass'), lamp: v => change(() => { S.plate.lamp = v === 'true'; }, 'switch'), gun: v => change(() => { S.slits.gun = +v; }, 'switch'), a: v => change(() => { S.slits.a = v === 'true'; }, 'touch'), b: v => change(() => { S.slits.b = v === 'true'; }, 'touch'), watch: v => change(() => { S.slits.lamp = +v; }, 'switch')
  };
  const benchSlide = {open: v => { S.tubes.open = clamp(Math.round(v), 1, 10); return C.benches.tubes.rail.openSay(S.tubes.open); }, turn: v => { S.filters.turn = ((Math.round(v / 5) * 5) % 180 + 180) % 180; return C.benches.filters.rail.turnSay(S.filters.turn); }, bright: v => { S.plate.bright = clamp(Math.round(v / 5) * 5, 5, 100); return C.benches.plate.rail.brightSay(S.plate.bright); }};
  function slid(id, v, from) { const was = {open: S.tubes.open, turn: S.filters.turn, bright: S.plate.bright}[id], t = benchSlide[id](v), now = {open: S.tubes.open, turn: S.filters.turn, bright: S.plate.bright}[id], el = $(`[data-slide="${id}"]`); if (el) { if (!from) el.value = now; el.setAttribute('aria-valuetext', t); el.nextElementSibling.textContent = t; } if (was !== now) { SOUND.play('tick'); tell(); evidence(); save(); } }
  function penalise(s) { S.remaining -= s; S.penalty += s; clock(); const c = $('#clock'); if (c) { c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); } tick(); }
  function turnWheel(id, by) { if (id === 'drawer') { const d = S.drawers[bench()]; d.dial = (d.dial + by + 10) % 10; SOUND.play('drum'); save(); tell(); paper(); } else { const i = +id.slice(4), c = S.cabinet.dials; if (S.cabinet.open) return; c[i] = (c[i] + by + 10) % 10; SOUND.play('drum'); save(); tell(); rail(); pins(); } }
  function tryDrawer() {
    const b = bench(), r = E.tryDrawer(S, b); if (r === 'fast') { SOUND.play('no'); say(C.drawer.fast); } else if (r === 'wrong') { SOUND.play('no'); penalise(E.WRONG_COST); say(C.drawer.wrong(E.WRONG_COST), {kind: 'bad'}); save(); } else { SOUND.play('drawer'); save(); tell(); if (live) V3.cue('board'); if (close()) go(b, {then: () => paper()}); else { bar(); paper(); place(); } }
  }
  function visit(id) {
    if (S.done || !S.started || ['title', 'gate', 'steps'].includes(S.scene) || bench() === id && !close()) return; if (id === 'cabinet') return go('cabinet'); if (id === 'slits' && !S.bare) { if (!E.threeFound(S)) { SOUND.play('touch'); say(C.hall.sheet); return; } return unveil(); } go(id);
  }
  // the caretaker takes the sheet away while the camera walks over
  function unveil() { S.bare = true; save(); if (quiet() || !live) { tell(); if (live) V3.cue('sheet'); return go('slits'); } $('#app').dataset.leaving = 'all'; moving = true; S.scene = 'slits'; tab = 'note'; save(); setTimeout(() => { say(C.hall.reveal, {stay: 4200}); tell(); fill(); place(); V3.view('slits', {ms: 2600}); setTimeout(() => { SOUND.play('sheet'); V3.cue('sheet'); }, 900); setTimeout(() => { moving = false; $('#app').dataset.leaving = ''; $('#app').dataset.scene = 'slits'; arrange(); focusIn(); }, 4300); }, 190); }
  function wipe() { screen.wipe(); SOUND.play('wipe'); if (live) { V3.cue('wipe'); V3.fresh('screen'); } tell(); evidence(true); }
  function pull() {
    const r = E.pull(S); if (r === 'fast') { SOUND.play('no'); if (live) V3.cue('refuse'); say(C.cabinet.fast); return; } if (r === 'wrong') { SOUND.play('no'); if (live) V3.cue('refuse'); penalise(E.WRONG_COST); say(C.cabinet.wrong(S.cabinet.caught, E.WRONG_COST), {kind: 'bad'}); save(); return; }
    S.done = true; S.finished = {left: S.remaining, penalty: S.penalty, hints: S.hintCount}; S.scene = 'opened'; save(); SOUND.play('lever'); hideSay(); $('#app').dataset.leaving = 'all'; moving = true; const show = () => { S.told.opened = true; save(); moving = false; fill(); place(); $('#app').dataset.leaving = ''; $('#app').dataset.scene = 'opened'; skipper(false); focusIn(); };
    if (quiet() || !live) { S.told.opened = true; tell(); fill(); place(true); if (live) V3.view('cabinet.open', {cut: true}); else still(); return show(); } tell(); skipper(true); later([[700, now => { fill(); place(); V3.view('cabinet.open', {ms: now ? 300 : 2600}); }], [2300, now => { if (!now) SOUND.play('lights'); }], [6900, show]]);
  }
  // through the door: the leaves open, the camera walks into the passage, the dark between two rooms, and the hall
  function walkIn() {
    S.told.door = true; S.scene = 'letter'; save(); const into = () => { V3.cue('dark', 0); fill(); place(true); V3.view('enter', {cut: true}); }, arrive = () => { moving = false; fill(); place(); $('#app').dataset.leaving = ''; $('#app').dataset.scene = 'letter'; skipper(false); focusIn(); }; if (quiet() || !live) { tell(); beds(); fill(); place(true); if (live) V3.view('cabinet.locked', {cut: true}); else still(); return arrive(); }
    $('#app').dataset.leaving = 'all'; moving = true; tell(); skipper(true); SOUND.play('door'); later([[900, now => { if (live) V3.area({x: 0, y: 0, w: innerWidth, h: $('#stage').clientHeight}); if (!now) V3.view('out.door', {ms: 2300, arc: 0}); }], [2500, () => V3.cue('dark', 1)], [3050, () => { beds(); into(); }], [3350, now => V3.view('cabinet.locked', {ms: now ? 400 : 3300, arc: 0.1})], [6100, arrive]]);
  }
  function toMorning() { S.scene = 'morning'; S.told.opened = true; save(); const cut = () => { V3.cue('day', 1); tell(); fill(); place(true); V3.view('out.morning', {cut: true}); beds(); }; if (quiet() || !live) { if (live) cut(); else { fill(); place(true); still(); } $('#app').dataset.scene = 'morning'; return; } $('#app').dataset.leaving = 'all'; moving = true; V3.cue('dark', 1); later([[620, () => { cut(); V3.cue('dark', 0); }], [1700, () => { moving = false; $('#app').dataset.leaving = ''; $('#app').dataset.scene = 'morning'; SOUND.play('wire'); skipper(false); focusIn(); }]]); }

  const ACT = {
    skip: () => { if (end) end(); }, story: () => { SOUND.start(); beds(); const i = STORY.indexOf(S.scene); if (i === 0) { SOUND.play('gate'); go('gate', {ms: 2600}); } else if (i === 1) go('steps', {ms: 3000, arc: 0.12}); else walkIn(); },
    letter: () => { letterOpen = true; SOUND.play('paper'); words(); paper(); place(); $('#paper').focus({preventScroll: true}); }, enter: () => { SOUND.play('paper'); if (!S.started) { S.started = true; S.last = Date.now(); } letterOpen = false; go('hall', {ms: S.told.hall ? 0 : 2800, arc: 0.3}); S.told.hall = true; save(); }, reread: () => { letterOpen = true; go('letter'); },
    visit: el => { SOUND.play('touch'); visit(el.dataset.id); }, back: () => { SOUND.play('touch'); go(close() ? bench() : 'hall'); }, look: () => { SOUND.play('touch'); if (bench() === 'tubes') tab = 'atlas'; go(bench() + '.close'); }, atlas: () => { tab = 'atlas'; SOUND.play('paper'); paper(); }, tab: el => { tab = el.dataset.tab; SOUND.play('paper'); paper(); },
    set: el => benchSet[el.dataset.id](el.dataset.v), turn: el => turnWheel(el.dataset.id, +el.dataset.by), try: tryDrawer, take: () => { S.drawers[bench()].taken = true; SOUND.play('paper'); setTimeout(() => SOUND.play('chalk'), 900); save(); go('hall'); }, wipe, pull, morning: toMorning, last: () => { SOUND.play('paper'); go('last', {ms: 4200, arc: 0.1}); },
    reply: el => { const r = C.morning.replies.find(x => x.id === el.dataset.id); S.reply.push(r.id); if (r.right) S.answered = true; SOUND.play('wire'); save(); paper(); const sc = $('#paper .scroll'); if (sc) sc.scrollTop = 0; $('#paper').focus({preventScroll: true}); }, end: () => { S.scene = 'end'; SOUND.play('paper'); save(); fill(); place(); $('#app').dataset.scene = 'end'; const sc = $('#paper .scroll'); if (sc) sc.scrollTop = 0; }, reset: el => { if (!el.dataset.armed) { el.dataset.armed = '1'; el.textContent = C.pause.sure; return; } restart(); },
    hint: () => HINT.open(), pause: () => PAUSE.open(), sound: () => { SOUND.set(!SOUND.on); beds(); bar(); }
  };
  function restart() { stop(); S = begin(); screen.wipe(); letterOpen = false; tab = 'note'; save(); if ($('#modal').open) $('#modal').close(); if (live) { V3.cue('day', 0); V3.cue('cover'); V3.cue('board'); } moving = false; $('#app').dataset.scene = 'title'; go('title', {cut: true, force: true}); }

  // touching the things themselves
  const TOUCH = {
    press(id, where, low) {
      if (moving) return; if (where === 'hall') return ACT.visit({dataset: {id}}); if (where === 'cabinet') { if (id === 'pull') return pull(); return turnWheel('dial' + id.split(':')[1], low ? -1 : 1); } const b = bench(); if (!b) return; const [k, v] = id.split(':'); if (k === 'tube') return benchSet.held(v); if (k === 'filter') return benchSet.filter(v); if (id === 'coil') return benchSet.coil(String(!S.tubes.coil)); if (id === 'slit') return slid('open', S.tubes.open - 1 || 10); if (id === 'eye' || id === 'window' || id === 'meter' || id === 'screen') return close() ? null : ACT.look(); if (id === 'atlas') return ACT.atlas();
      if (id === 'loose') return benchSet.place('next'); if (id === 'turn') return slid('turn', S.filters.turn + 5); if (id === 'lamp') return benchSet.lamp(String(!S.plate.lamp)); if (id === 'bright') return slid('bright', S.plate.bright >= 100 ? 5 : S.plate.bright + 10); if (id === 'gun') return benchSet.gun((S.slits.gun + 1) % 3); if (id === 'a' || id === 'b') return benchSet[id](String(!S.slits[id])); if (id === 'watch') return benchSet.watch((S.slits.lamp + 1) % 4); if (id === 'wipe') return wipe(); if (id === 'drawer') { const d = S.drawers[b]; if (!d.open) turnWheel('drawer', low ? -1 : 1); else if (!d.taken) ACT.take(); }
    },
    drop(id, d) {
      const [k, v] = id.split(':'), p = d.pos; if (k === 'tube') { const inIt = Math.hypot(p.x + 0.16, p.y - 0.285) < 0.24; change(() => { if (inIt) S.tubes.held = v; else if (S.tubes.held === v) S.tubes.held = null; }, 'glass'); } if (k === 'filter') { const inIt = Math.hypot(p.x - 0.755, p.y - 0.3) < 0.24; change(() => { if (inIt) S.plate.filter = v; else if (S.plate.filter === v) S.plate.filter = null; }, 'glass'); }
      if (id === 'loose') change(() => { const R = E.RAIL, f = S.filters; if (!d.onRail) f.place = 'table'; else { f.place = 'rail'; const zones = [[R.one + R.gap, R.hi], [R.two + R.gap, R.one - R.gap], [R.lo, R.two - R.gap]]; let best = null; for (const [a, b] of zones) { const x = clamp(p.x, a, b); if (best === null || Math.abs(x - p.x) < Math.abs(best - p.x)) best = x; } f.x = +best.toFixed(3); } }, 'slide');
    },
    turn(id, d) { TOUCH.acc = (TOUCH.last === id ? TOUCH.acc || 0 : 0) + d; TOUCH.last = id; const step = {slit: 22, turn: 5, bright: 7}[id]; if (Math.abs(TOUCH.acc) < step) return; const n = Math.trunc(TOUCH.acc / step); TOUCH.acc -= n * step; if (id === 'slit') slid('open', S.tubes.open + n); if (id === 'turn') slid('turn', S.filters.turn + n * 5); if (id === 'bright') slid('bright', S.plate.bright + n * 5); },
    hover(id) { $$('#pins .pin').forEach(p => p.classList.toggle('hot', !!id && p.dataset.at === id)); }, frame() { frame(); }, lost() { live = false; V3 = null; const c = $('#view canvas'); if (c) c.remove(); $('#app').dataset.live = ''; still(); fill(); }
  };

  // ---------- hints: the last wrong number, then three hints, then where the crew stands ----------
  const HINT = {
    open() { const dlg = $('#modal'), H = C.hints, st = E.hintStep(S, screen), key = st.key, set = key && H.steps[key], n = key ? S.shown[key] || 0 : 0; HINT.at = key; const wrong = E.firstWrong(S, st.bench), names = l => l.map(i => E.filter(i).name.toLowerCase()).reduce((a, x, i) => (i === 0 ? x : i === l.length - 1 ? `${a} and ${x}` : `${a}, ${x}`), '');
      let h = `<h2>${set ? set.name : H.title}</h2>`; if (!set) h += `<p>${H.none}</p>`; else { if (wrong && n) h += `<div class="wrong"><p class="small">${H.wrongLead}</p>${ps(H.wrong[wrong.bench](wrong.n))}</div>`; h += `<ol class="tiers">${set.tiers.slice(0, n).map((t, i) => `<li class="${i === n - 1 ? 'new' : ''}">${t}</li>`).join('')}</ol>`; if (n >= 3) h += `<div class="stand"><p>${H.reportLead}</p><ul>${H.report[st.bench](S, names).map(x => `<li>${x}</li>`).join('')}</ul></div>`; else if (!n) h += `<p>${H.ask(E.HINT_COST)}</p>`; }
      dlg.innerHTML = `<div class="card">${h}<div class="acts">${set && n < 3 ? `<button class="btn main" data-h="more">${n ? H.more(E.HINT_COST) : H.yes}</button>` : ''}<button class="btn" data-h="no">${n || !set ? (bench() ? H.close : H.closeHall) : H.no}</button></div></div>`; if (!dlg.open) dlg.showModal(); },
    more() { const k = HINT.at; S.shown[k] = (S.shown[k] || 0) + 1; S.hintCount++; penalise(E.HINT_COST); SOUND.play('paper'); save(); HINT.open(); }
  };
  const PAUSE = { open() { const dlg = $('#modal'), P = C.pause; tick(); S.paused = true; SOUND.hush(true); dlg.innerHTML = `<div class="card"><h2>${P.title}</h2><p>${P.text}</p><div class="acts"><button class="btn main" data-h="go">${P.go}</button><button class="btn" data-h="reset">${P.reset}</button></div></div>`; $('#app').dataset.paused = '1'; dlg.showModal(); } };
  function closed() { if (S.paused) { S.paused = false; S.last = Date.now(); SOUND.hush(false); } delete $('#app').dataset.paused; save(); }

  // ---------- time ----------
  function tick() {
    const now = Date.now(); if (S.started && !S.done && !S.paused && !S.frozen) { const d = Math.max(0, now - (S.last || now)) / 1000; S.last = now; const was = S.remaining; S.remaining -= Math.min(d, 5); for (const t of [600, 300, 120, 0]) if (was > t - (t === 600 && was >= E.CLOCK ? 0 : 0) && S.remaining <= t && !S.told['t' + t]) { S.told['t' + t] = true; if (t) S.lampsOut = {600: 1, 300: 2, 120: 3}[t]; SOUND.play(t ? 'lampout' : 'hour'); tell(); say(C.watch[t], {stay: 7000}); save(); } } else S.last = now; clock(); if (S.started) tell(true); if (!moving) E.notice(S, S.scene, screen);
  }
  // once for every picture: electrons arrive, the evidence is painted, the tags follow the room
  function frame() { const t = performance.now(), dt = Math.min(0.1, (t - frameAt) / 1000); frameAt = t; if (S.bare && S.slits.gun && bench() === 'slits' && !S.paused && screen.count < 60000) { since += E.RATE[S.slits.gun] * dt; let n = Math.floor(since); since -= n; const q = {a: S.slits.a, b: S.slits.b, lamp: S.slits.lamp}; while (n-- > 0) screen.add(E.land(q)); tell(true); } evidence(); if (live) pinAt(V3.spots()); }
  function beds() { const sc = S.scene, out = STORY.includes(sc), hall = !out && !['morning', 'end', 'last'].includes(sc); SOUND.bed('rain', out ? 1 : 0); SOUND.bed('pane', hall ? 1 : 0); SOUND.bed('coil', bench() === 'tubes' && S.tubes.coil && S.tubes.held ? 1 : 0); SOUND.bed('gun', bench() === 'slits' && S.slits.gun && (S.slits.a || S.slits.b) ? S.slits.gun / 2 : 0); }
  function glimpse() { E.notice(S, S.scene, screen); }

  // ---------- start ----------
  document.addEventListener('click', e => { const h = e.target.closest('[data-h]'); if (h) { const k = h.dataset.h; if (k === 'more') return HINT.more(); if (k === 'reset') { if (!h.dataset.armed) { h.dataset.armed = '1'; h.textContent = C.pause.sure; return; } return restart(); } return $('#modal').close(); } const el = e.target.closest('[data-act]'); if (!el || el.disabled) return; SOUND.start(); if (moving && !['skip', 'sound', 'pause'].includes(el.dataset.act)) return; ACT[el.dataset.act](el, e); });
  document.addEventListener('input', e => { const s = e.target.closest('[data-slide]'); if (s) slid(s.dataset.slide, +s.value, true); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').open) { if (end) end(); else if (!moving && $('#back button') && S.scene !== 'hall') ACT.back(); } if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) { const r = e.target.closest && e.target.closest('[role="radio"]'); if (r) { const l = $$('[role="radio"]', r.parentNode), n = l[(l.indexOf(r) + (/Right|Down/.test(e.key) ? 1 : -1) + l.length) % l.length]; e.preventDefault(); if (n.getAttribute('aria-checked') !== 'true') n.click(); const again = $(`[data-key="${n.dataset.key}"]`); if (again) again.focus(); } const w = e.target.closest && e.target.closest('.wheel'); if (w && /Up|Down/.test(e.key)) { e.preventDefault(); const k = $$('button', w)[e.key === 'ArrowUp' ? 0 : 1]; k.click(); } } });
  async function start() {
    const st = document.documentElement.style, T = typeof ART_FILES !== 'undefined' ? ART_FILES.textures : {}; for (const n of ['walnut', 'mahogany', 'linen']) if (T[n]) st.setProperty(`--${n}`, `url(data:image/webp;base64,${T[n]})`); $('#modal').addEventListener('close', closed); $('#app').dataset.scene = S.scene; $('#app').dataset.leaving = 'all'; $('#stage').insertAdjacentHTML('beforeend', `<div id="wait" class="wait"><h1>${C.title}</h1><p>${C.loading}</p></div>`); bar(); if (S.scene === 'opened') S.told.opened = true; S.last = Date.now(); try { await document.fonts.load('700 40px Cardo'); await document.fonts.load('400 30px Cardo'); await document.fonts.load('600 40px Caveat'); } catch {} CHART.atlasPage(atlasC); CHART.windowGlass(glassC, 0); evidence(true);
    const can = () => { try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch { return false; } }; if (typeof CABINET3D !== 'undefined' && !params.has('no3d') && can()) { try { V3 = CABINET3D; live = true; const pictures = {atlas: V3.texture(atlasC), window: V3.texture(glassC), screen: V3.texture(screen.el)}; await new Promise(r => setTimeout(r, 60)); await V3.start($('#view'), {state: project(), pictures, filters: E.FILTERS, pages: Object.fromEntries(E.BENCHES.map(b => [b, C.pages[b].life])), on: TOUCH, hold: params.has('still3d')}); } catch (e) { console.warn('No 3D picture:', e.message); live = false; V3 = null; } }
    $('#app').dataset.live = live ? '1' : ''; if (!live) setInterval(frame, 33); if (live && ['morning', 'end', 'last'].includes(S.scene)) V3.cue('day', 1); fill(); place(true); if (live) V3.view(viewOf(S.scene), {cut: true}); else still(); if (live) { V3.redraw(); V3.cue('dark', 0); } const w = $('#wait'); w.classList.add('gone'); setTimeout(() => w.remove(), 900); setTimeout(() => { $('#app').dataset.leaving = ''; }, quiet() ? 0 : 500); setInterval(tick, 250); let slim = innerWidth <= 860; new ResizeObserver(() => { const now = innerWidth <= 860; if (now !== slim) { slim = now; fill(); } place(); if (!live) pinStill(); clearTimeout(arrange.t); arrange.t = setTimeout(arrange, 400); }).observe($('#stage')); beds(); GAME.ready = true; document.dispatchEvent(new Event('game-ready'));
  }
  const api = {get S() { return S; }, set S(v) { S = v; }, E, C, screen, get live() { return live; }, get moving() { return moving; }, start, go, fill, tell, tick, save, place, restart, halt() { stop(); skipper(false); moving = false; clearTimeout(go.a); clearTimeout(go.b); }, evidence, project, ACT, HINT, viewOf, say, mmss, get picture() { return V3; }, fresh() { screen.wipe(); }, tabTo(t) { tab = t; paper(); }, letter(v) { letterOpen = v; words(); paper(); place(); }};
  return api;
})();
GAME.start();
