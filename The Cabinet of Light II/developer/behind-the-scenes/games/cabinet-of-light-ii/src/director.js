// Inspector build only: the director's desk. Every room is open, answers can be shown,
// any moment of the game can be set up and any passage played again without finishing the benches before it.
'use strict';
const DIRECTOR = (() => {
  const G = GAME, C = CONTENT, E = ENGINE;
  const $ = (s, r = document) => r.querySelector(s);
  const NOTES = {
    title: [
      'Read the letter on this page aloud, or let a player read it. The clock has not started yet. It starts when the crew leaves the next page, which is Élise’s own letter.',
      'The green button walks the crew through the gate, up the stairs and to her cabinet in twelve seconds. Skip or Esc goes straight to the end of the walk.',
      'Hand out pages 1 to 11 of the stage sheets now. Pages 3 and 4, 5 and 6, 7 and 8, and 9 and 10 are the four benches, one pair for each group. Page 12 goes out when the cabinet opens. Keep the sheet called Who was there for the last page of the game.',
      'There are four games in three eras. This one and The Cabinet of Light I play in the past, on the same night in the same house, and a team can start with either. Decoherence plays in the present and The Lost City in the future. The last page of this game names all of them.'
    ],
    letter: [
      'The letter says three things the crew will need. A bench gives a mark, a number or a letter. The mark opens the drawer under that bench. The four marks go on the cabinet from bench I to bench IV, whatever was found first. The crew can read the letter again from the workshop.',
      'She says that ten of her glasses were no good. That is there so that a crew dares to draw a bad one.'
    ],
    hall: [
      'All four benches are open from the start, in any order. The screen shows one bench at a time, so split the crew into four groups. Three of them prepare on paper while the fourth is at the screen. The ring lens takes the longest, so give it to the group that likes to draw.',
      'Every hint costs 30 seconds. If the last mark was wrong, the first hint says so in red with a clue. After that come three hints for the step the crew is on, and then a report of where it stands, as often as it is asked for.',
      'A wrong mark costs 15 seconds. A drawer that is still held fast costs nothing, because the bench has not shown its evidence yet.',
      'With ten, five and two minutes left the caretaker puts out a lamp. At midnight she puts a blotter between the pages and the crew plays on. Overtime is counted, but it is not a failure.'
    ],
    dg: [
      'The mark is 5. The needle climbs five times between the line of the gun and 54 degrees. The fifth bump is the lowest and stands close to the end. The drawer lets go once the cup has gone over that whole piece with the gun on and at one distance.',
      'The second of the four lines stands at 54 degrees. Her slate gives ten equal parts in 180 degrees, so one part is 18 degrees, and the first two pieces have two parts and one.',
      'A crew that says 6 has counted one bump too far. A crew that says 4 has missed the low one. Let them look at the strip and not at the needle.',
      'The needle also climbs when the cup comes closer. If two people argue about a bump, ask which of them changed the distance.'
    ],
    helium: [
      'The mark is 6. The red line stands at 656 nanometres and the green one at 541, and one divided by the other is 0.82. Level 6 and level 7 give the same. Level 5 and 6 would give 0.65, level 7 and 8 would give 0.90.',
      'The drawer lets go once the lines have been sharp on the board. Readings that are a few nanometres out still lead to 6.',
      'Somebody may know that hydrogen has a red line in the same place and say 3. That line ends on level 2. Here every line ends on level 4.'
    ],
    photo: [
      'The mark is A. The card hangs upside down. The drawer lets go as soon as the blind has lifted a little, and at that moment the card looks like a V. A crew that stops there loses 15 seconds.',
      'No light that one can see moves the blind, however bright it is. Past the violet the light from the yard lifts it a little, and the sparks of the lamp lift it all the way. The contacts come apart only while the lamp is on.',
      'Do not say the word ultraviolet before the drawer is open. Ask where on the rail they have not been.'
    ],
    lens: [
      'The mark is S. It stands in the window only while the lantern shines through a glass that passes all three readings, and it goes dark as soon as the glass is changed.',
      'Almost every crew begins with a glass that is thick in the middle, and the light goes to a point. For a ring the rays near the middle have to bend most and the rays at the outside least. There is more than one glass that does it.',
      'The readings keep the test before this one beside it. The best way to get there is to move one corner, light the lantern and compare.',
      'Lighting the lantern costs nothing, so let them try as often as they like. The best glass is kept with the readings.'
    ],
    cabinet: [
      'The marks go on in the order of the benches, so the lock reads 5 6 A S. The order in which the drawers were opened does not matter.',
      'A wrong pull costs 15 seconds. The crew is told how many dials caught, but not which.'
    ],
    opened: ['Let them enjoy it. The clock has stopped. Hand out page 12 of the stage sheets now, and the new strip for the label if you have printed the props. The next button takes them to the workshop on the morning after.'],
    morning: [
      'The printer’s label still says T. Maes. The crew puts in the strip with her name or lets the caretaker do it. Both are right, and neither costs anything.',
      'The telegram answers the first page of the game. Mother and child are well.'
    ],
    end: [
      'Three questions to talk about before the next game. How did you know that a bump on the strip was real and not your own hand? What did you do when the number in the formula was missing? Which reading of the glass did you look at first, and why?',
      'The four discoveries and their years are real. Theo and Élise Maes, the caretaker and the benches are not. The bumps of the first bench are worked out for this game and were never measured.'
    ]
  };
  const ROMAN = C.numerals, face = (b, n = E.MARKS[b]) => E.face(b, n), LOCK = E.BENCHES.map(b => face(b)).join(' ');
  const ANSWER = {
    dg: () => `Answer ${face('dg')}. The second line stands at ${E.END} degrees`,
    helium: () => `Answer ${face('helium')}. The red line falls from level ${E.MARKS.helium} to level ${E.LOWER}`,
    photo: S => `Answer ${face('photo')}, upside down on the card. The bulb stands at ${Math.round(E.colour(S.photo.x))} nanometres`,
    lens: () => `Answer ${face('lens')}, in the window while it glows`,
    cabinet: () => `Answer ${LOCK}, from bench I to bench IV`
  };
  function answer(scene) {
    const f = ANSWER[scene.split('.')[0]];
    return f && G.S.answers ? `<p class="answer">${f(G.S)}</p>` : '';
  }

  // ---------- setting up a moment ----------
  const DAY = ['morning', 'end'];
  const here = () => { const b = G.S.scene.split('.')[0]; return E.BENCHES.includes(b) ? b : null; };
  const cue = (name, x) => { if (G.picture) G.picture.cue(name, x); };
  const show = () => { G.save(); G.paintAll(); G.tell(); cue('board'); G.render(true); G.place(); G.evidence(true); };
  function openDrawer(b, taken = true) {
    const S = G.S, d = S.drawers[b];
    S[b].seen = true;
    if (!d.open) S.order.push(b);
    Object.assign(d, {dial: E.MARKS[b], open: true, taken});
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
    S.done = S.named = S.told.opened = false;
    S.finished = null;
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
    if (DAY.includes(v) || v === 'opened') openCabinet(); else if (S.done) shutCabinet();
    S.named = v === 'end';
    G.paintAll();
    cue('day', DAY.includes(v) ? 1 : 0);
    cue('board');
    G.go(v, {force: true, cut: cut || v === 'title' || DAY.includes(v)});
  }
  const later = f => setTimeout(f, 1000);
  const setUp = (b, values, tab) => { Object.assign(G.S[b], values); jump(b + '.close'); if (tab) G.tabTo(tab); };
  // three glasses in the units of the frame: one with upright sides, and two that pass
  const GLASSES = {
    upright: [[110, 0], [160, 0], [160, 175], [110, 175]],
    first: [[110, 0], [125, 0], [146, 67], [160, 122], [162, 157], [150, 178], [110, 178]],
    second: [[110, 0], [120, 0], [143, 50], [157, 105], [162, 155], [155, 180], [110, 180]]
  };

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
    opening() { openAll(); shutCabinet(); G.S.cabinet.dials = [...E.CODE]; jump('cabinet', true); later(G.ACT.pull); },
    dawn() { jump('opened', true); later(G.ACT.morning); },
    label() { jump('morning', true); later(G.ACT.name); },
    // what the instruments show. The swing goes from the gun to 62 degrees, held at one distance or with a hand that wanders
    swing(d) {
      const q = G.S.dg;
      Object.assign(q, {gun: true, beam: 60, held: !d.loose, seen: false, swept: {}, trace: q.trace.map(() => null), last: null});
      for (let a = 10; a <= 124; a++) { q.angle = a / 2; q.reach = d.loose ? 2.5 + 0.8 * Math.sin(a / 7) : 3; E.notice(G.S, 'dg'); }
      setUp('dg', {}, 'strip');
    },
    tube: d => setUp('helium', {coil: true, ring: +d.ring}),
    bulb: d => setUp('photo', {lamp: d.light === 'lamp' || d.light === 'spark', apart: d.light === 'spark', curtain: d.light === 'yard', candle: false, x: +d.x}),
    glass(d) {
      const S = G.S;
      G.halt();
      S.lens.shapes = [GLASSES[d.glass].map(p => [...p])];
      S.lens.pen = null;
      G.rays = E.light(S).rays;
      setUp('lens', {}, 'tests');
    },
    // drawers and the lock
    drawer() { const b = here(); if (!b) return G.say('Go to a bench first.'); openDrawer(b, false); show(); },
    wrong() {
      const b = here(), S = G.S;
      if (S.scene === 'cabinet') { openAll(); S.cabinet.dials = [6, 5, 18, 0]; show(); return G.ACT.pull(); }
      if (!b) return G.say('Go to a bench first.');
      shutDrawer(b);
      S[b].seen = true;
      S.drawers[b].dial = {dg: 4, helium: 3, photo: 21, lens: 25}[b];
      show();
      G.ACT.try();
    },
    three() { ['dg', 'helium', 'photo'].forEach(b => openDrawer(b)); show(); },
    all() { openAll(); show(); },
    dials() { openAll(); G.S.cabinet.dials = [...E.CODE]; if (G.S.scene === 'cabinet') show(); else jump('cabinet'); },
    print() { buildPrint(); window.print(); },
    reset() { if (confirm('Clear the inspector’s state?')) { G.restart(); refresh(); } },
    toggle() { document.body.classList.toggle('director-open'); refresh(); }
  };

  // ---------- the panel ----------
  function state() {
    const S = G.S, d = S.dg, h = S.helium, p = S.photo, L = S.lens, step = E.hintStep(S), wrong = E.firstWrong(S, step.bench), P = G.picture && G.picture.info();
    const yes = (v, a, b) => (v ? a : b), n = (k, w) => `${k} ${k === 1 ? w : w + 's'}`;
    const drawer = b => { const q = S.drawers[b]; return `${ROMAN[b]} ${q.open ? `open, ${face(b)}` : `shut, dial at ${face(b, q.dial)}, ${yes(S[b].seen, 'free', 'held fast')}`}`; };
    const reading = t => { const a = E.shown(t); return `${a.radius} mm out, ${a.width} mm wide, ${a.share} in 100, ${yes(t.pass, 'fits', 'does not fit')}`; };
    const rows = [
      ['Place', S.scene],
      ['Drawers', E.BENCHES.map(drawer).join('<br>')],
      ['Opened', S.order.map(b => ROMAN[b]).join(', ') || 'none yet'],
      ['Nickel', `gun ${yes(d.gun, 'on', 'off')}, cup at ${d.angle}°, distance ${d.reach.toFixed(2)} ${yes(d.held, 'held', 'free')}, needle ${Math.round(100 * E.needle(d))}<br>${E.steady(d.swept)} of the ${E.NEED} places that count, at one distance`],
      ['Helium', `coil ${yes(h.coil, 'on', 'off')}, ring ${h.ring}, lines ${E.blur(h.ring).toFixed(1)} nm wide`],
      ['Quartz', `lamp ${yes(p.lamp, 'on', 'off')}, contacts ${yes(p.apart, 'apart', 'together')}, candle ${yes(p.candle, 'lit', 'out')}, curtain ${yes(p.curtain, 'open', 'shut')}<br>bulb at ${Math.round(E.colour(p.x))} nm, blind ${Math.round(100 * E.blind(p))} in 100, best ${Math.round(100 * p.best)}`],
      ['Glass', `${n(L.shapes.length, 'piece')}, ${n(L.shapes.reduce((k, x) => k + x.length, 0), 'corner')}, ${n(L.count, 'test')}, lantern ${yes(L.lit, 'on', 'off')}${L.tests.map(t => '<br>' + reading(t)).join('')}`],
      ['Cabinet', `${S.cabinet.dials.map((x, i) => face(E.BENCHES[i], x)).join(' ')}, ${yes(S.cabinet.open, 'open', n(S.cabinet.pulls, 'pull'))}`],
      ['Hint step', step.key ? C.hints.steps[step.key].name : 'none'],
      ['Wrong mark', wrong ? (wrong.bench === 'cabinet' ? `${wrong.n} of 4 caught` : `${wrong.n} at bench ${ROMAN[wrong.bench]}`) : 'none'],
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
      <p class="dnote">Every room is open here. Players use cabinet-of-light-ii.html, where a drawer opens only with its mark.</p>
      <h3>Go to</h3>${grid([go('title', 'Title page'), go('letter', 'Her letter'), go('hall', 'The workshop'), ...E.BENCHES.map(x => go(x, `${ROMAN[x]} ${C.benches[x].title}`)), go('cabinet', 'The cabinet'), go('opened', 'The cabinet, open'), go('morning', 'The morning'), go('end', 'The ending')])}
      <h3>Play again</h3>${grid([b('walk', 'The way in'), b('opening', 'The cabinet opens'), b('dawn', 'The night ends'), b('label', 'The label is changed')])}
      <h3>View</h3>${grid([flip('answers', 'Show answers', S.answers), flip('freeze', 'Freeze the clock', S.frozen)])}
      <h3>Set the clock</h3>${grid([[E.CLOCK, '40:00'], [604, '10:04'], [304, '5:04'], [124, '2:04'], [4, '0:04']].map(([s, t]) => b('clock', t, `data-s="${s}"`)))}
      <h3>Set up a moment</h3>${grid([
        b('swing', 'A fair swing'), b('swing', 'A swing by hand', 'data-loose="1"'),
        b('tube', 'Lines, blurred', 'data-ring="25"'), b('tube', 'Lines, sharp', `data-ring="${E.FOCUS}"`),
        b('bulb', 'Lamp, in the red', 'data-light="lamp" data-x="-1.2"'), b('bulb', 'Yard, past the violet', 'data-light="yard" data-x="1"'), b('bulb', 'Sparks, past the violet', 'data-light="spark" data-x="1.4"'),
        b('glass', 'Glass, upright sides', 'data-glass="upright"'), b('glass', 'Glass that fits', 'data-glass="first"'), b('glass', 'Another that fits', 'data-glass="second"')
      ])}
      <h3>Drawers and lock</h3>${grid([b('drawer', 'Open this drawer'), b('wrong', 'Try a wrong mark'), b('three', 'Open three drawers'), b('all', 'Open every drawer'), b('dials', 'Set the right marks')])}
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

  // ---------- the props on paper, made from the same words as the game ----------
  const hand = l => l.map(t => `<p>${t}</p>`).join('');
  function buildPrint() {
    const Q = C.props, M = C.morning, page = (title, body) => `<section class="pp"><h1>${title}</h1>${body}</section>`;
    const card = b => `<div class="pp-card pp-hand"><p>${C.pages[b].life}</p><p>${C.pages[b].work}</p><small>${Q.from(ROMAN[b])}</small></div>`;
    let pr = $('#print');
    if (!pr) { pr = document.createElement('div'); pr.id = 'print'; document.body.append(pr); }
    pr.innerHTML = [
      page(Q.letter, `<div class="pp-hand">${hand(C.letter.text)}<p class="pp-sign">${C.letter.sign}</p></div>`),
      page(Q.proof, `<p>${Q.proofLead}</p><div class="pp-label"><p>${M.label}</p><b>${M.was}</b></div>`),
      page(Q.pages, `<p>${Q.pagesLead}</p><div class="pp-cards">${E.BENCHES.map(card).join('')}</div>`),
      page(Q.strip, `<p>${Q.stripLead}</p><div class="pp-strip"><b>${M.is}</b></div>`)
    ].join('');
  }
  return {refresh, buildPrint, ACTIONS, answer, NOTES};
})();
