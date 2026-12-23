// Inspector build only: the director's desk. Every room is open, answers can be shown and any moment of the game can be set up.
'use strict';
const DIRECTOR = (() => {
  const G = GAME, C = CONTENT, E = ENGINE, $ = (s, r = document) => r.querySelector(s);
  const NOTES = {
    title: ['This is the first of the three games and it plays in the past. Decoherence plays in the present and The Lost City in the future. The last page of this game names all three.',
      'Read the three pages in the street aloud, or let a player read them. The clock has not started yet. It starts when the crew closes the letter.',
      'Hand out the stage sheets now, all but two things. The page with his week goes out when the sheet comes off bench IV, and each notebook page goes out when its drawer opens.'],
    letter: ['The letter says three things the crew will need. A bench gives a number, the number opens the drawer under that bench, and the four numbers go on the cabinet in the order he lived them. Most crews forget the last one. They can read the letter again from the hall.',
      'He calls the fourth bench spoiled. Do not correct that. The crew will find out that nothing was wrong with it.'],
    hall: ['Split a crew of six to ten into three groups and give each group one of the first three benches. The screen shows one bench at a time, so two groups work on paper while the third is at the screen.',
      'The first three benches can be done in any order. The fourth stays under its sheet until three drawers are open, because the story turns there and everybody should be watching.',
      'A hint costs 30 seconds and a wrong number costs 15. A dial that is still held fast costs nothing. After the third hint of a step the Hint button says where the crew stands, as often as it is asked, for nothing.',
      'With ten, five and two minutes left the caretaker puts out a lamp. At midnight she sits down and the crew plays on. Overtime is counted but it is not a failure.'],
    tubes: ['The number is 2, helium. The dial comes free once the crew has looked at the tube without a label with the coil on and the opening at 3 or less.',
      'The brightest line is yellow, and sodium has a yellow line in almost the same place. Helium has two red lines and three between blue and green, and sodium has none of those. A crew that wants to try 11 will find that the dial has one figure only.',
      'If they are lost, let them look at hydrogen first. They know what it is, so they learn how the atlas works.'],
    filters: ['The number is 8. In poor light it looks like a 3, because its thin strokes need the most light. A crew that stops at the first glimmer loses 15 seconds.',
      'Light reaches the window only when the loose filter stands between the two fixed ones. It is brightest when the filter is turned 45 degrees one way or the other. One eighth of the light that passed the first filter then gets through.',
      'People expect a third filter to make things darker. Let them say so before they try it.'],
    plate: ['The number is 4, on the green frame. Violet, blue and green move the needle. Yellow, orange and red never do, however bright the lamp is.',
      'The lamp stands at 5 in 100 at the start. In that light the needle hardly moves for green, and a hasty crew stops at blue. Its frame says 7.',
      'The dial comes free when the crew has seen one colour that moves the needle and one that does not with the lamp at least half up.'],
    slits: ['The number is 5. With both shutters open and the lamp out, five bright bands stand between the two wires. The dial comes free once the bands are clear on the screen.',
      'This is where the story turns. Theo thinks the bench is broken. Nothing is broken. On Friday he put a lamp over the slits so that everybody can see which slit each electron takes, and an electron that has been seen draws no bands.',
      'The lamp has four settings. Full leaves no bands, half leaves cloudy ones, low leaves them a little soft and out leaves them sharp. Crews that try the settings in between learn the most.',
      'The screen keeps old marks until it is wiped. That is the usual reason why a crew has put the lamp out and still sees nothing.',
      'Do not say that it is the lamp. Ask somebody to read Friday aloud, and ask which of the four things is still going on while the electrons fly.'],
    cabinet: ['The order is bench III, bench I, bench II, bench IV, so the number is 4 2 8 5. On his pages the daughter is a baby in a cradle, then a child without front teeth, then old enough to hold a file for him after the war, and this summer a grown woman who has to sit down a good deal because she is expecting a child.',
      'A wrong order costs 15 seconds and the crew is told how many dials caught, but not which.'],
    opened: ['Let them enjoy it. The clock has stopped. The next button takes them to the steps on the morning after.'],
    morning: ['Twenty-nine people came to the meeting and had their picture taken on these steps. The chairs are for the nine in the front row.',
      'The right answer is that nothing was wrong and that he was looking. A wrong answer costs nothing. Theo wires back that he has tried that already.'],
    end: ['Three questions to talk about before the next game. Why was it right to tell Theo that nothing was wrong? What does the loose filter do to light that has already passed the upright one? Which bench would you show first tomorrow, and why?',
      'The four discoveries and their years are real. Theo Maes, his daughter and the caretaker are not. Nobody had a bench like the fourth one in 1927.']
  };
  NOTES.gate = NOTES.steps = NOTES.title; NOTES.last = NOTES.end;
  const ROMAN = C.numerals, ORDER = E.ORDER.map(b => ROMAN[b]).join(', ');
  const ANSWER = {tubes: () => `Answer ${E.DIGITS.tubes}, helium`, filters: () => `Answer ${E.DIGITS.filters}. The window has ${Math.round(E.windowLight(G.S.filters) / E.FULL * 100)} in 100 of the most it can have`, plate: () => `Answer ${E.DIGITS.plate}, the green frame. The current is ${E.current(G.S.plate).toFixed(2)}`, slits: () => `Answer ${E.DIGITS.slits}. The contrast of the bands is ${G.screen.contrast.toFixed(2)}`, cabinet: () => `Answer ${E.CODE.join(' ')}, from the benches ${ORDER}`};
  const answer = scene => { const f = ANSWER[scene.split('.')[0]]; return f && G.S.answers ? `<p class="answer">${f()}</p>` : ''; };

  const late = v => ['morning', 'end', 'last'].includes(v), street = v => ['title', 'gate', 'steps'].includes(v), bare = () => { if (!G.S.bare) { G.S.bare = true; if (G.picture) G.picture.cue('bare'); } };
  const open = (b, taken = true) => { const S = G.S, d = S.drawers[b]; S[b].seen = true; if (!d.open) S.order.push(b); Object.assign(d, {dial: E.DIGITS[b], open: true, taken}); }, openAll = () => { E.BENCHES.forEach(b => open(b)); bare(); }, board = () => { G.tell(); if (G.picture) G.picture.cue('board'); };
  function shutCabinet() { const S = G.S; S.done = false; S.finished = null; S.cabinet = {...S.cabinet, open: false, caught: null}; S.told.opened = false; S.answered = false; S.reply = []; }
  function jump(v, o = {}) {
    const S = G.S; G.halt(); if (!street(v)) { S.told.door = true; if (v !== 'letter') S.started = S.told.hall = true; } else S.told.door = false; if (v.startsWith('slits')) bare();
    if (late(v) || v === 'opened') { openAll(); S.started = S.done = S.cabinet.open = S.told.opened = true; S.cabinet.dials = [...E.CODE]; S.finished = S.finished || {left: S.remaining, penalty: S.penalty, hints: S.hintCount}; } else if (S.done) shutCabinet(); if (G.picture) G.picture.cue('day', late(v) ? 1 : 0); board(); G.go(v, {force: true, cut: o.cut || late(v) || street(v), then: o.then});
  }
  const here = () => { const b = G.S.scene.split('.')[0]; return E.BENCHES.includes(b) ? b : null; }, only = (b, f) => { f(G.S[b]); G.tell(); if (G.S.scene.startsWith(b)) { G.fill(); G.evidence(true); } };
  const ACTIONS = {
    jump: d => jump(d.v), answers: () => { G.S.answers = !G.S.answers; G.save(); G.fill(); }, freeze: () => { G.S.frozen = !G.S.frozen; G.save(); refresh(); },
    clock: d => { const S = G.S, s = +d.s; S.remaining = s; for (const t of [600, 300, 120, 0]) S.told['t' + t] = s <= t; S.lampsOut = s <= 120 ? 3 : s <= 300 ? 2 : s <= 600 ? 1 : 0; S.last = Date.now(); G.save(); G.tell(); G.fill(); },
    tube: () => { only('tubes', t => Object.assign(t, {held: 'third', coil: true, open: 2})); jump('tubes.close'); }, blurred: () => { only('tubes', t => Object.assign(t, {held: 'third', coil: true, open: 8})); jump('tubes.close'); },
    faint: () => { only('filters', f => Object.assign(f, {place: 'rail', x: E.PLACES.middle, turn: 20})); jump('filters.close'); }, window: () => { only('filters', f => Object.assign(f, {place: 'rail', x: E.PLACES.middle, turn: 45})); jump('filters.close'); },
    weak: () => { only('plate', p => Object.assign(p, {lamp: true, bright: 5, filter: 'green'})); jump('plate.close'); }, edge: () => { only('plate', p => Object.assign(p, {lamp: true, bright: 100, filter: 'green'})); jump('plate.close'); }, dead: () => { only('plate', p => Object.assign(p, {lamp: true, bright: 100, filter: 'yellow'})); jump('plate.close'); },
    week: d => { G.fresh(); only('slits', q => Object.assign(q, {a: true, b: d.one !== '1', gun: 2, lamp: +d.lamp})); jump('slits.close'); },
    drawer: () => { const b = here(); if (!b) return G.say('Go to a bench first.'); open(b, false); board(); G.fill(); }, wrong: () => { const b = here(), S = G.S; if (S.scene === 'cabinet') { openAll(); S.cabinet.dials = [2, 8, 4, 5]; G.fill(); return G.ACT.pull(); } if (!b) return G.say('Go to a bench first.'); const d = S.drawers[b]; d.open = d.taken = false; S.order = S.order.filter(x => x !== b); S[b].seen = true; d.dial = {tubes: 1, filters: 3, plate: 7, slits: 6}[b]; board(); G.fill(); G.ACT.try(); },
    three: () => { ['tubes', 'filters', 'plate'].forEach(b => open(b)); board(); G.fill(); }, all: () => { openAll(); board(); G.fill(); }, dials: () => { openAll(); G.S.cabinet.dials = [...E.CODE]; if (G.S.scene === 'cabinet') { board(); G.fill(); } else jump('cabinet'); },
    walk: () => { jump('steps'); setTimeout(() => G.ACT.story(), 900); },
    sheet: () => { const S = G.S; if (G.picture) G.picture.cue('cover'); S.bare = false; ['tubes', 'filters', 'plate'].forEach(b => open(b)); S.drawers.slits.open = S.drawers.slits.taken = false; S.order = S.order.filter(x => x !== 'slits'); S.slits.seen = false; jump('hall', {cut: true}); setTimeout(() => G.ACT.visit({dataset: {id: 'slits'}}), 900); },
    opening: () => { openAll(); shutCabinet(); G.S.cabinet.dials = [...E.CODE]; jump('cabinet', {cut: true}); setTimeout(() => G.ACT.pull(), 1000); },
    print: () => { buildPrint(); window.print(); }, reset: () => { if (confirm('Clear the inspector’s state?')) { G.restart(); G.S.answers = true; G.fill(); } }, toggle: () => { document.body.classList.toggle('director-open'); refresh(); }
  };

  function state() {
    const S = G.S, st = E.hintStep(S, G.screen), wrong = E.firstWrong(S, st.bench), f = S.filters, lamp = ['out', 'low', 'half', 'full'], row = (n, t) => `<div><dt>${n}</dt><dd>${t}</dd></div>`, yes = (v, a, b) => (v ? a : b), P = G.picture && G.picture.info();
    return row('Place', S.scene) + row('Drawers', E.BENCHES.map(b => `${ROMAN[b]} ${yes(S.drawers[b].open, `open, ${E.DIGITS[b]}`, `shut, dial at ${S.drawers[b].dial}${yes(S[b].seen, ' and free', ' and held')}`)}`).join('<br>')) + row('Opened in the order', S.order.map(b => ROMAN[b]).join(', ') || 'none yet')
      + row('Tubes', `${S.tubes.held || 'nothing'} in the holder, coil ${yes(S.tubes.coil, 'on', 'off')}, opening ${S.tubes.open}`) + row('Filters', `${f.place === 'table' ? 'on the table' : `on the rail at ${f.x.toFixed(2)}`}, turned ${f.turn}°, window ${(E.windowLight(f) * 100).toFixed(1)} in 100 of the light after the first filter`)
      + row('Plate', E.FILTERS.map(x => `${x.name} ${E.current({...S.plate, filter: x.id, lamp: true}).toFixed(2)}`).join(', ') + ` at ${S.plate.bright} in 100`) + row('Slits', `${yes(S.bare, 'uncovered', 'under the sheet')}, A ${yes(S.slits.a, 'open', 'shut')}, B ${yes(S.slits.b, 'open', 'shut')}, gun ${S.slits.gun}, lamp ${lamp[S.slits.lamp]}<br>${G.screen.count.toLocaleString('en-GB')} electrons, contrast ${G.screen.contrast.toFixed(2)}`)
      + row('Cabinet', `${S.cabinet.dials.join(' ')}, ${yes(S.cabinet.open, 'open', `${S.cabinet.pulls} ${S.cabinet.pulls === 1 ? 'pull' : 'pulls'}`)}`) + row('Hint step', st.key || 'none') + row('Last wrong number', wrong ? `${wrong.n} at ${wrong.bench}` : 'none') + row('Time added', `${Math.round(S.penalty)} s, ${S.hintCount} ${S.hintCount === 1 ? 'hint' : 'hints'}`) + row('Overtime', S.remaining < 0 ? G.mmss(S.remaining) : 'none') + row('Picture', P ? `${P.calls} draws, ${Math.round(P.triangles / 1000)} thousand triangles, sharpness ${P.sharp.toFixed(2)}` : 'still pictures');
  }
  function panel() {
    const S = G.S, b = (act, label, extra = '') => `<button class="dbtn" data-d="${act}" ${extra}>${label}</button>`, on = v => (v ? ' on' : ''), go = (v, n) => `<button class="dbtn${on(S.scene === v)}" data-d="jump" data-v="${v}">${n}</button>`;
    return `<div class="dhead"><h2>Director’s desk</h2>${b('toggle', 'Hide')}</div><p class="dnote">Every room is open here. Players use cabinet-of-light.html, where a drawer opens only with its number.</p>
      <h3>Go to</h3><div class="dgrid">${go('title', 'The street')}${go('letter', 'The letter')}${go('hall', 'The hall')}${E.BENCHES.map(x => go(x, `${ROMAN[x]} ${C.benches[x].title}`)).join('')}${go('cabinet', 'The cabinet')}${go('opened', 'The cabinet, open')}${go('morning', 'The morning')}${go('end', 'The ending')}${go('last', 'The last page')}</div>
      <h3>Play again</h3><div class="dgrid">${b('walk', 'The way in')}${b('sheet', 'The sheet comes off')}${b('opening', 'The cabinet opens')}</div>
      <h3>View</h3><div class="dgrid"><button class="dbtn${on(S.answers)}" data-d="answers" aria-pressed="${!!S.answers}">Show answers</button><button class="dbtn${on(S.frozen)}" data-d="freeze" aria-pressed="${!!S.frozen}">Freeze the clock</button></div>
      <h3>Set the clock</h3><div class="dgrid">${[[900, '15:00'], [604, '10:04'], [304, '5:04'], [124, '2:04'], [4, '0:04']].map(([s, n]) => b('clock', n, `data-s="${s}"`)).join('')}</div>
      <h3>Set up a moment</h3><div class="dgrid">${b('blurred', 'Third tube, blurred')}${b('tube', 'Third tube, sharp')}${b('faint', 'Window, faint')}${b('window', 'Window, bright')}${b('weak', 'Green, weak lamp')}${b('edge', 'Green, strong lamp')}${b('dead', 'Yellow, strong lamp')}${b('week', 'Thursday’s bands', 'data-lamp="0"')}${b('week', 'Lamp low', 'data-lamp="1"')}${b('week', 'Lamp half', 'data-lamp="2"')}${b('week', 'Friday’s cloud', 'data-lamp="3"')}${b('week', 'One slit only', 'data-lamp="0" data-one="1"')}</div>
      <h3>Drawers and lock</h3><div class="dgrid">${b('drawer', 'Open this drawer')}${b('wrong', 'Try a wrong number')}${b('three', 'Open three drawers')}${b('all', 'Open every drawer')}${b('dials', 'Set the right order')}</div>
      <h3>Notes for this room</h3><ul class="dnotes">${(NOTES[S.scene.split('.')[0]] || []).map(n => `<li>${n}</li>`).join('')}</ul>
      <h3>State</h3><dl class="dstate">${state()}</dl><h3>Print and reset</h3><div class="dgrid">${b('print', 'Print the player props')}${b('reset', 'Reset this desk')}</div>`;
  }
  function refresh() {
    let p = $('#director'); if (!p) {
      p = document.createElement('aside'); p.id = 'director'; p.className = 'director'; p.setAttribute('aria-label', 'Director’s desk'); document.body.appendChild(p); const t = document.createElement('button'); t.id = 'director-tab'; t.className = 'director-tab'; t.textContent = 'Director’s desk'; t.dataset.d = 'toggle'; document.body.appendChild(t);
      document.body.classList.add('director-open'); document.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b && ACTIONS[b.dataset.d]) ACTIONS[b.dataset.d](b.dataset); }); setInterval(() => { const l = $('.dstate'); if (l && document.body.classList.contains('director-open')) { const h = state(); if (l._h !== h) { l._h = h; l.innerHTML = h; } } }, 700);
    } const h = panel(); if (p._h !== h) { const y = p.scrollTop; p._h = h; p.innerHTML = h; p.scrollTop = y; }
  }

  // The props on paper, made from the same data as the game
  function buildPrint() {
    let pr = $('#print'); if (!pr) { pr = document.createElement('div'); pr.id = 'print'; document.body.appendChild(pr); } const Q = C.props, page = (title, body, cls = '') => `<section class="pp ${cls}"><h1>${title}</h1>${body}</section>`, hand = l => l.map(t => `<p>${t}</p>`).join(''), blank = (head, n) => `<table class="pp-table"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${`<tr>${'<td>&nbsp;</td>'.repeat(head.length)}</tr>`.repeat(n)}</tbody></table>`;
    const scale = `<div class="pp-scale">${[400, 450, 500, 550, 600, 650, 700].map(l => `<span style="left:${CHART.at(l) * 100}%">${l}</span>`).join('')}</div>`, B = C.benches;
    pr.innerHTML = page(Q.letter, `<div class="pp-hand">${hand(C.letter.text)}<p class="pp-sign">${C.letter.sign}</p></div>`)
      + page(B.tubes.papers.atlas, `<p>${B.tubes.atlasLead}</p>${E.GASES.map(g => `<div class="pp-gas"><b>${g.n}</b><span>${g.name}</span><canvas data-gas="${g.id}" width="1500" height="90"></canvas></div>`).join('')}${scale}<h2>${Q.seen}</h2><p>${Q.draw}</p><div class="pp-empty"></div>${scale}`)
      + page(B.filters.papers.table, `<div class="pp-hand"><p>${B.filters.tableLead}</p></div><table class="pp-table pp-hand"><thead><tr>${B.filters.tableHead.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${E.TABLE.map(([a, p]) => `<tr><td>${B.filters.angle(a)}</td><td>${B.filters.light(p)}</td></tr>`).join('')}</tbody></table><h2>${Q.tried}</h2>${blank(Q.triedHead, 6)}`)
      + page(Q.list, `<div class="pp-hand">${hand(Q.ghent)}<p class="pp-sign">${Q.ghentSign}</p></div><p class="pp-hand pp-pencil">${Q.ghentReply}</p><h2>${Q.six}</h2><table class="pp-table"><thead><tr>${Q.sixHead.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${E.FILTERS.map(f => `<tr><td><i style="background:${f.hex}"></i>${f.name}</td><td></td><td></td></tr>`).join('')}</tbody></table>`)
      + page(B.slits.papers.note, `<dl class="pp-hand pp-week">${B.slits.week.map(([d, t]) => `<dt>${d}</dt><dd>${t}</dd>`).join('')}</dl><h2>${Q.changed}</h2>${blank(Q.changedHead, 6)}`)
      + page(Q.pages, `<p>${Q.pagesLead}</p><div class="pp-cards">${E.BENCHES.map(b => `<div class="pp-card pp-hand"><p>${C.pages[b].life}</p><p>${C.pages[b].work}</p><small>${Q.from(C.numerals[b])}</small></div>`).join('')}</div>`);
    pr.querySelectorAll('canvas[data-gas]').forEach(el => CHART.strip(el, E.gas(el.dataset.gas)));
  }
  return {refresh, buildPrint, ACTIONS, answer, NOTES};
})();
DIRECTOR.refresh();
