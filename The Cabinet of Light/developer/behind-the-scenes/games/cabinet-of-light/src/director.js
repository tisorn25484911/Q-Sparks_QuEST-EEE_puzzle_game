// Inspector build only: the director's desk. Every room is open, answers can be shown,
// any moment of the game can be set up and any passage played again without finishing the benches before it.
'use strict';
const DIRECTOR = (() => {
  const G = GAME, C = CONTENT, E = ENGINE;
  const $ = (s, r = document) => r.querySelector(s);
  const NOTES = {
    title: [
      'Read the letter on this page aloud, or let a player read it. The clock has not started yet. It starts when the crew leaves the next page, which is Theo’s own letter.',
      'The green button walks the crew through the gate, up the steps and across the hall in twelve seconds. Skip or Esc goes straight to the end of the walk.',
      'Hand out pages 1 to 8 of the stage sheets now. Pages 9 and 10 go out when the sheet comes off bench IV, and pages 11 and 12 when the fourth drawer opens. Keep the sheet called Who was there for the last page of the game.',
      'There are four games in three eras. This one and The Cabinet of Light II play in the past, on the same night in the same house, and a team can start with either. Decoherence plays in the present and The Lost City in the future. The last page of this game names all four.'
    ],
    letter: [
      'The letter says three things the crew will need. A bench gives a number, the number opens the drawer under that bench, and the four numbers go on the cabinet in the order he lived them. Most crews forget the last one. They can read the letter again from the hall.',
      'He calls the fourth bench spoiled. Do not correct that. The crew will find out that nothing was wrong with it.'
    ],
    hall: [
      'Split a crew of six to ten into three groups and give each group one of the first three benches. The screen shows one bench at a time, so two groups work on paper while the third is at the screen.',
      'The first three benches can be done in any order. The fourth stays under its sheet until three drawers are open, because the story turns there and everybody should be watching.',
      'Every hint costs 30 seconds. If the last number was wrong, the first hint says so in red with a clue. After that come three hints for the step the crew is on, and then a report of where it stands, as often as it is asked for.',
      'A wrong number costs 15 seconds. A drawer that is still held fast costs nothing, because the bench has not shown its evidence yet.',
      'With ten, five and two minutes left the caretaker puts out a lamp. At midnight she sits down and the crew plays on. Overtime is counted, but it is not a failure.'
    ],
    tubes: [
      'The number is 2, helium. The drawer lets go once the crew has looked at the tube without a label with the coil on and the opening at 3 or less.',
      'The brightest line is yellow, and sodium has a yellow line in almost the same place. Helium has two red lines and four between blue and green, and sodium has none of those red ones. A crew that wants to try 11 will find that the dial has one figure only.',
      'If they are lost, let them look at hydrogen first. They know what it is, so they learn how the atlas works.'
    ],
    filters: [
      'The number is 8. In poor light it looks like a 3, because its thin strokes need the most light. A crew that stops at the first glimmer loses 15 seconds.',
      'Light reaches the window only when the loose filter stands between the two fixed ones. It is brightest when the filter is turned 45 degrees one way or the other. A quarter of the light that passed the first filter then gets through.',
      'People expect a third filter to make things darker. Let them say so before they try it.'
    ],
    plate: [
      'The number is 4, on the green frame. Violet, blue and green move the needle. Yellow, orange and red never do, however bright the lamp is.',
      'The lamp stands at 5 in 100 at the start. In that light the needle hardly moves for green, and a hasty crew stops at blue. Its frame says 7.',
      'The drawer lets go when the crew has seen one colour that moves the needle and one that does not with the lamp at least half up.'
    ],
    slits: [
      'The number is 5. With both shutters open and the lamp out, five bright bands stand between the two wires. The drawer lets go once the bands are clear on the screen.',
      'This is where the story turns. Theo thinks the bench is broken. Nothing is broken. On Friday he put a lamp over the slits so that everybody can see which slit each electron takes, and an electron that has been seen draws no bands.',
      'The lamp has four settings. Full leaves no bands, half leaves cloudy ones, low leaves them a little soft and out leaves them sharp. Crews that try the settings in between learn the most.',
      'The screen keeps old marks until it is wiped. That is the usual reason why a crew has put the lamp out and still sees nothing.',
      'Do not say that it is the lamp. Ask somebody to read Friday aloud, and ask which of the four things is still going on while the electrons fly.'
    ],
    cabinet: [
      'The order is bench III, bench I, bench II, bench IV, so the number is 4 2 8 5. On his pages the daughter is a baby in a cradle, then a child without front teeth, then old enough to hold a file for him after the war, and this summer a grown woman who has to sit down a good deal because she is expecting a child.',
      'A wrong order costs 15 seconds. The crew is told how many dials caught, but not which.'
    ],
    opened: ['Let them enjoy it. The clock has stopped. The next button takes them to the steps on the morning after.'],
    morning: [
      'Twenty-nine people came to the meeting and had their picture taken on these steps. The nine chairs are for the front row.',
      'The right answer is that nothing was wrong and that he was looking. A wrong answer costs nothing. Theo wires back that he has tried that already.'
    ],
    end: [
      'Three questions to talk about before the next game. Why was it right to tell Theo that nothing was wrong? What does the loose filter do to light that has already passed the upright one? Which bench would you show first tomorrow, and why?',
      'The four discoveries and their years are real. Theo Maes, his daughter and the caretaker are not. Nobody had a bench like the fourth one in 1927.'
    ]
  };
  const ROMAN = C.numerals, ORDER = E.ORDER.map(b => ROMAN[b]).join(', ');
  const ANSWER = {
    tubes: () => `Answer ${E.DIGITS.tubes}, helium`,
    filters: S => `Answer ${E.DIGITS.filters}. The window has ${Math.round(100 * E.windowLight(S.filters))} in 100 of the most it can have`,
    plate: S => `Answer ${E.DIGITS.plate}, the green frame. The current is ${E.current(S.plate).toFixed(2)}`,
    slits: () => `Answer ${E.DIGITS.slits}, with the lamp out`,
    cabinet: () => `Answer ${E.CODE.join(' ')}, from the benches ${ORDER}`
  };
  function answer(scene) {
    const f = ANSWER[scene.split('.')[0]];
    return f && G.S.answers ? `<p class="answer">${f(G.S)}</p>` : '';
  }

  // ---------- setting up a moment ----------
  const DAY = ['morning', 'end'];
  const here = () => { const b = G.S.scene.split('.')[0]; return E.BENCHES.includes(b) ? b : null; };
  const cue = (name, x) => { if (G.picture) G.picture.cue(name, x); };
  const show = () => { G.save(); G.tell(); cue('board'); G.render(true); G.place(); G.evidence(true); };
  const uncover = () => { if (!G.S.bare) { G.S.bare = true; cue('bare'); } };
  function openDrawer(b, taken = true) {
    const S = G.S, d = S.drawers[b];
    if (b === 'slits') uncover();
    S[b].seen = true;
    if (!d.open) S.order.push(b);
    Object.assign(d, {dial: E.DIGITS[b], open: true, taken});
  }
  function shutDrawer(b) {
    const S = G.S;
    Object.assign(S.drawers[b], {open: false, taken: false});
    S.order = S.order.filter(x => x !== b);
  }
  const openAll = () => E.BENCHES.forEach(b => openDrawer(b));
  function openCabinet() {
    const S = G.S;
    openAll();
    S.done = S.cabinet.open = S.told.opened = true;
    S.cabinet.dials = [...E.CODE];
    S.finished = S.finished || {left: S.remaining, penalty: S.penalty, hints: S.hintCount};
  }
  function shutCabinet() {
    const S = G.S;
    S.done = S.answered = S.told.opened = false;
    S.finished = null;
    S.reply = [];
    Object.assign(S.cabinet, {open: false, caught: null});
  }
  // Any page, with everything that has to be true before it and nothing else
  function jump(v, cut) {
    const S = G.S;
    G.halt();
    if (v === 'title') S.told.gate = S.told.door = false;
    else {
      S.told.gate = S.told.door = true;
      if (v !== 'letter') S.started = S.told.hall = true;
    }
    if (v.startsWith('slits')) uncover();
    if (DAY.includes(v) || v === 'opened') openCabinet(); else if (S.done) shutCabinet();
    cue('day', DAY.includes(v) ? 1 : 0);
    cue('board');
    G.go(v, {force: true, cut: cut || v === 'title' || DAY.includes(v)});
  }
  const later = f => setTimeout(f, 1000);
  const setUp = (b, values, close = true) => { Object.assign(G.S[b], values); jump(close ? b + '.close' : b); };
  const onRail = turn => ({place: 'rail', x: E.PLACES.middle, turn});

  const ACTIONS = {
    jump: d => jump(d.v),
    answers: () => { G.S.answers = !G.S.answers; show(); },
    freeze: () => { G.S.frozen = !G.S.frozen; G.save(); refresh(); },
    clock(d) {
      const S = G.S, s = +d.s;
      S.remaining = s;
      for (const t of [600, 300, 120, 0]) S.told['t' + t] = s <= t;
      S.lampsOut = [600, 300, 120].filter(t => s <= t).length;
      S.last = Date.now();
      show();
    },
    // the passages between the rooms, each from the page it starts on
    walk() { jump('title'); G.S.started = false; G.render(true); later(G.ACT.begin); },
    sheet() {
      cue('cover');
      G.S.bare = false;
      ['tubes', 'filters', 'plate'].forEach(b => openDrawer(b));
      shutDrawer('slits');
      G.S.slits.seen = false;
      jump('hall', true);
      later(() => G.ACT.visit({id: 'slits'}));
    },
    opening() { openAll(); shutCabinet(); G.S.cabinet.dials = [...E.CODE]; jump('cabinet', true); later(G.ACT.pull); },
    dawn() { jump('opened', true); later(G.ACT.morning); },
    // what the instruments show
    tube: d => setUp('tubes', {held: 'third', coil: true, open: +d.open}),
    window: d => setUp('filters', onRail(+d.turn)),
    plate: d => setUp('plate', {lamp: true, bright: +d.bright, filter: d.filter}),
    bands(d) { G.screen.wipe(); setUp('slits', {a: true, b: !d.one, gun: 2, lamp: +d.lamp}); },
    // drawers and the lock
    drawer() { const b = here(); if (!b) return G.say('Go to a bench first.'); openDrawer(b, false); show(); },
    wrong() {
      const b = here(), S = G.S;
      if (S.scene === 'cabinet') { openAll(); S.cabinet.dials = [2, 8, 4, 5]; show(); return G.ACT.pull(); }
      if (!b) return G.say('Go to a bench first.');
      shutDrawer(b);
      S[b].seen = true;
      S.drawers[b].dial = {tubes: 1, filters: 3, plate: 7, slits: 6}[b];
      show();
      G.ACT.try();
    },
    three() { ['tubes', 'filters', 'plate'].forEach(b => openDrawer(b)); show(); },
    all() { openAll(); show(); },
    dials() { openAll(); G.S.cabinet.dials = [...E.CODE]; if (G.S.scene === 'cabinet') show(); else jump('cabinet'); },
    print() { buildPrint(); window.print(); },
    reset() { if (confirm('Clear the inspector’s state?')) { G.restart(); refresh(); } },
    toggle() { document.body.classList.toggle('director-open'); refresh(); }
  };

  // ---------- the panel ----------
  function state() {
    const S = G.S, f = S.filters, q = S.slits, step = E.hintStep(S, G.screen), wrong = E.firstWrong(S, step.bench), P = G.picture && G.picture.info();
    const yes = (v, a, b) => (v ? a : b), n = (k, w) => `${k} ${k === 1 ? w : w + 's'}`;
    const drawer = b => { const d = S.drawers[b]; return `${ROMAN[b]} ${d.open ? `open, ${E.DIGITS[b]}` : `shut, dial at ${d.dial}, ${yes(S[b].seen, 'free', 'held fast')}`}`; };
    const rows = [
      ['Place', S.scene],
      ['Drawers', E.BENCHES.map(drawer).join('<br>')],
      ['Opened', S.order.map(b => ROMAN[b]).join(', ') || 'none yet'],
      ['Tubes', `${S.tubes.held || 'nothing'} in the holder, coil ${yes(S.tubes.coil, 'on', 'off')}, opening ${S.tubes.open}`],
      ['Filters', `${f.place === 'table' ? 'on the table' : `on the rail at ${f.x.toFixed(2)}`}, turned ${f.turn}°, window ${Math.round(100 * E.windowLight(f))} in 100 of its best`],
      ['Plate', `${E.FILTERS.map(x => `${x.name} ${E.current({...S.plate, filter: x.id, lamp: true}).toFixed(2)}`).join(', ')} at ${S.plate.bright} in 100`],
      ['Slits', `${yes(S.bare, 'uncovered', 'under the sheet')}, A ${yes(q.a, 'open', 'shut')}, B ${yes(q.b, 'open', 'shut')}, gun ${q.gun}, lamp ${['out', 'low', 'half', 'full'][q.lamp]}<br>${G.screen.count.toLocaleString('en-GB')} electrons, contrast ${G.screen.contrast.toFixed(2)}`],
      ['Cabinet', `${S.cabinet.dials.join(' ')}, ${yes(S.cabinet.open, 'open', n(S.cabinet.pulls, 'pull'))}`],
      ['Hint step', step.key ? C.hints.steps[step.key].name : 'none'],
      ['Wrong number', wrong ? `${wrong.n} at ${wrong.bench}` : 'none'],
      ['Time added', `${Math.round(S.penalty)} s, ${n(S.hintCount, 'hint')}`],
      ['Overtime', S.remaining < 0 ? `${G.mmss(S.remaining)} past midnight` : 'none'],
      ['Picture', P ? `live, ${P.calls} draws, ${Math.round(P.triangles / 1000)} thousand triangles, sharpness ${P.sharp.toFixed(2)}` : 'stills']
    ];
    return rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  }
  function panel() {
    const S = G.S, on = v => (v ? ' on' : '');
    const b = (act, label, extra = '') => `<button class="dbtn" data-d="${act}" ${extra}>${label}</button>`;
    const go = (v, name) => `<button class="dbtn${on(S.scene === v)}" data-d="jump" data-v="${v}">${name}</button>`;
    const flip = (act, label, v) => `<button class="dbtn${on(v)}" data-d="${act}" aria-pressed="${!!v}">${label}</button>`;
    const grid = list => `<div class="dgrid">${list.join('')}</div>`;
    return `<div class="dhead"><h2>Director’s desk</h2>${b('toggle', 'Hide')}</div>
      <p class="dnote">Every room is open here. Players use cabinet-of-light.html, where a drawer opens only with its number.</p>
      <h3>Go to</h3>${grid([go('title', 'Title page'), go('letter', 'His letter'), go('hall', 'The hall'), ...E.BENCHES.map(x => go(x, `${ROMAN[x]} ${C.benches[x].title}`)), go('cabinet', 'The cabinet'), go('opened', 'The cabinet, open'), go('morning', 'The morning'), go('end', 'The ending')])}
      <h3>Play again</h3>${grid([b('walk', 'The way in'), b('sheet', 'The sheet comes off'), b('opening', 'The cabinet opens'), b('dawn', 'The night ends')])}
      <h3>View</h3>${grid([flip('answers', 'Show answers', S.answers), flip('freeze', 'Freeze the clock', S.frozen)])}
      <h3>Set the clock</h3>${grid([[900, '15:00'], [604, '10:04'], [304, '5:04'], [124, '2:04'], [4, '0:04']].map(([s, t]) => b('clock', t, `data-s="${s}"`)))}
      <h3>Set up a moment</h3>${grid([
        b('tube', 'Third tube, blurred', 'data-open="8"'), b('tube', 'Third tube, sharp', 'data-open="2"'),
        b('window', 'Window, faint', 'data-turn="15"'), b('window', 'Window, bright', 'data-turn="45"'),
        b('plate', 'Green, weak lamp', 'data-filter="green" data-bright="5"'), b('plate', 'Green, strong lamp', 'data-filter="green" data-bright="100"'), b('plate', 'Yellow, strong lamp', 'data-filter="yellow" data-bright="100"'),
        b('bands', 'Slits, lamp out', 'data-lamp="0"'), b('bands', 'Slits, lamp low', 'data-lamp="1"'), b('bands', 'Slits, lamp half', 'data-lamp="2"'), b('bands', 'Slits, lamp full', 'data-lamp="3"'), b('bands', 'One slit, lamp out', 'data-lamp="0" data-one="1"')
      ])}
      <h3>Drawers and lock</h3>${grid([b('drawer', 'Open this drawer'), b('wrong', 'Try a wrong number'), b('three', 'Open three drawers'), b('all', 'Open every drawer'), b('dials', 'Set the right order')])}
      <h3>Notes for this room</h3><ul class="dnotes">${(NOTES[S.scene.split('.')[0]] || []).map(t => `<li>${t}</li>`).join('')}</ul>
      <h3>State</h3><dl class="dstate">${state()}</dl>
      <h3>Print and reset</h3>${grid([b('print', 'Print the player props'), b('reset', 'Reset this desk')])}`;
  }
  function refresh() {
    let p = $('#director');
    if (!p) {
      p = document.createElement('aside');
      p.id = 'director'; p.className = 'director'; p.setAttribute('aria-label', 'Director’s desk');
      const t = document.createElement('button');
      t.id = 'director-tab'; t.className = 'director-tab'; t.textContent = 'Director’s desk'; t.dataset.d = 'toggle';
      document.body.append(p, t);
      document.body.classList.add('director-open');
      document.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b && ACTIONS[b.dataset.d]) ACTIONS[b.dataset.d](b.dataset); });
      setInterval(() => { const l = $('.dstate'), h = l && state(); if (l && l._h !== h && document.body.classList.contains('director-open')) { l._h = h; l.innerHTML = h; } }, 700);
    }
    const h = panel(), y = p.scrollTop;
    if (p._h === h) return;
    p._h = h;
    p.innerHTML = h;
    p.scrollTop = y;
  }

  // ---------- the props on paper, made from the same data as the game ----------
  const hand = l => l.map(t => `<p>${t}</p>`).join('');
  const rows = (head, body, cls = '') => `<table class="pp-table ${cls}"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table>`;
  const blank = (head, n) => rows(head, `<tr>${'<td>&nbsp;</td>'.repeat(head.length)}</tr>`.repeat(n));
  const scale = () => `<div class="pp-scale">${[400, 450, 500, 550, 600, 650, 700].map(l => `<span style="left:${CHART.at(l) * 100}%">${l}</span>`).join('')}</div>`;
  function buildPrint() {
    const Q = C.props, B = C.benches, page = (title, body) => `<section class="pp"><h1>${title}</h1>${body}</section>`;
    const gases = E.GASES.map(g => `<div class="pp-gas"><b>${g.n}</b><span>${g.name}</span><canvas data-gas="${g.id}" width="1500" height="90"></canvas></div>`).join('');
    const angles = E.TABLE.map(([a, p]) => `<tr><td>${B.filters.angle(a)}</td><td>${B.filters.light(p)}</td></tr>`).join('');
    const colours = E.FILTERS.map(f => `<tr><td><i style="background:${f.hex}"></i>${f.name}</td><td></td><td></td></tr>`).join('');
    const card = b => `<div class="pp-card pp-hand"><p>${C.pages[b].life}</p><p>${C.pages[b].work}</p><small>${Q.from(ROMAN[b])}</small></div>`;
    let pr = $('#print');
    if (!pr) { pr = document.createElement('div'); pr.id = 'print'; document.body.append(pr); }
    pr.innerHTML = [
      page(Q.letter, `<div class="pp-hand">${hand(C.letter.text)}<p class="pp-sign">${C.letter.sign}</p></div>`),
      page(B.tubes.papers.atlas, `<p>${B.tubes.atlasLead}</p>${gases}${scale()}<h2>${Q.seen}</h2><p>${Q.draw}</p><div class="pp-empty"></div>${scale()}`),
      page(B.filters.papers.table, `<div class="pp-hand"><p>${B.filters.tableLead}</p></div>${rows(B.filters.tableHead, angles, 'pp-hand')}<h2>${Q.tried}</h2>${blank(Q.triedHead, 6)}`),
      page(Q.list, `<div class="pp-hand">${hand(Q.ghent)}<p class="pp-sign">${Q.ghentSign}</p></div><p class="pp-hand pp-pencil">${Q.ghentReply}</p><h2>${Q.six}</h2>${rows(Q.sixHead, colours)}`),
      page(B.slits.papers.note, `<div class="pp-hand pp-week">${B.slits.week.map(([d, t]) => `<p><b>${d}</b> ${t}</p>`).join('')}</div><h2>${Q.changed}</h2>${blank(Q.changedHead, 6)}`),
      page(Q.pages, `<p>${Q.pagesLead}</p><div class="pp-cards">${E.BENCHES.map(card).join('')}</div>`)
    ].join('');
    pr.querySelectorAll('canvas[data-gas]').forEach(el => CHART.strip(el, E.gas(el.dataset.gas), true));
  }
  return {refresh, buildPrint, ACTIONS, answer, NOTES};
})();
