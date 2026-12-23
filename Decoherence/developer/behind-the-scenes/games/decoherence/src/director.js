// Inspector build only: the director's desk. Any step can be rehearsed on its own, the clock can be set, and the answers and what
// the engine knows can be read. It keeps its own save, and everything started from here is a rehearsal that is never scored.
'use strict';
const DIRECTOR = (() => {
  const G = GAME, C = CONTENT, E = ENGINE, $ = s => document.querySelector(s);
  const NOTES = {
    ready: ['Show the film from the slides before you open this page. Hand out the welcome card first, and the five packets just before the crew takes control.', 'Ask the crew who needs their answer, and what she has to choose.'],
    store: ['Aim to leave this room by 4:00. Ask what changes from one spin to the next. If nobody speaks, let pair A read out its own job.', 'A crew that chooses 31 as the largest job has seen that 16 GiB is the limit and has gone one step too far. The picture then shows which job spills.'],
    recipe: ['The three cards differ in two ways, how much of each part and which sign. Ask the crew to say both aloud before it presses.'],
    predict: ['Nothing is marked here. A wrong guess is the best start for a talk. AB is bright and EA is dark with every switch at KEEP.'],
    bridge: ['This is the hardest thinking in the game, so leave them alone for the first three minutes. Pair B drives.', 'If all five ports match and A does not match the house, the whole rack is turned round. That is worth a pause. Every pair can agree and still all be wrong together.'],
    measure: ['Change drivers. Pairs C and D take the console. Ask for a written guess before anyone measures.'],
    explain: ['Let pair B and pair D speak first. The game shows what a wrong repair did, and never says which part of the sentence is wrong. Neither should you.'],
    fresh: ['If the crew asks why the old trace has not changed, let them answer it themselves.'],
    run: ['Pair E takes the mouse. The room is the same as in the opening. Let them look at it for a moment.'],
    count: ['Each pair counts its own strip, then checks a neighbour. Counting arrows instead of gaps is the usual slip. Aim to sign by 18:00.'],
    success: ['Give the crew the amber crystal now. Then go through the three debrief cards, and end on the question of what they would measure next.'],
    timeout: ['Nobody has failed. Offer practice, so that they can finish the report.']
  };
  const DEMO = {
    store: S => { const s = S.store; E.STORE.jobs.forEach(n => { s.place[n] = E.gib(n); }); s.limit = E.largest(); s.request = E.gib(E.STORE.target); s.tests.push({place: {...s.place}, limit: s.limit, request: s.request, why: null}); s.passed = true; },
    recipe: S => { S.store.recipe = E.STORE.recipe; S.store.tries.push(S.store.recipe); S.store.prepared = true; },
    predict: S => { S.bridge.guess = {AB: true, EA: false}; S.bridge.shown = true; },
    bridge: S => { const f = [1, 0, 1, 1, 0], r = E.bridge(f); S.bridge.flips = f; S.bridge.tests.push({flips: [...f], bright: r.bright, house: r.house, agree: r.agree}); S.bridge.passed = true; },
    measure: S => { S.contrast.seen = ['x', 'y', 'p']; },
    explain: S => { const c = S.contrast; Object.assign(c, E.CASE.key, {isolated: true}); c.tries.push({...E.CASE.key}); },
    fresh: S => { S.contrast.prepared = S.contrast.passed = true; },
    run: S => { S.report.run = true; }
  };
  // a rehearsal of one step, with everything before it done and nothing after it
  function rehearse(step, quiet) { G.drop(); const S = E.fresh(); S.mode = 'rehearsal'; S.phase = 'play'; S.startedAt = Date.now(); for (const k of E.STEPS) { if (k === step) break; DEMO[k](S); } S.step = step; S.beats = quiet ? Object.keys(C.beats) : Object.keys(C.beats).filter(k => k !== step); G.S = S; if (!quiet) G.beat(step); }
  const fill = () => { const S = G.S, r = S.report; if (S.phase !== 'play') return; if (S.step === 'store') { DEMO.store(S); S.store.tests.pop(); S.store.passed = false; } if (S.step === 'recipe') S.store.recipe = E.STORE.recipe; if (S.step === 'predict') S.bridge.guess = {AB: true, EA: false}; if (S.step === 'bridge') S.bridge.flips = [1, 0, 1, 1, 0]; if (S.step === 'explain') Object.assign(S.contrast, E.CASE.key); if (S.step === 'count') { r.counts = E.SHOTS.map(E.changes); r.booking = E.bookingFor(E.TOTAL); } G.render(); };
  const A = {
    step: d => rehearse(d.v), full: () => { G.reset(); }, fill,
    success: () => { rehearse('count', true); fill(); G.ACT.sign(); }, timeout: () => { G.reset(); G.S.phase = 'play'; G.S.startedAt = Date.now(); G.S.left = 1; G.timeout(); },
    clock: d => { G.clock = +d.v; }, pause: () => { if (E.running(G.S)) G.pause(); else G.resume(); G.render(); }, answers: () => { document.body.classList.toggle('show-answers'); },
    overlay: () => { G.S.contrast.overlay = !G.S.contrast.overlay; G.render(); }, mute: () => { SOUND.set('master', !SOUND.pref.master); }, hint: () => { G.HINT.open(); }, host: () => { G.HOST.open(); }, lose: () => { if (window.DC3D) DC3D.debug.lose(); },
    log: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({game: 'decoherence', mode: G.S.mode, usedAtSign: G.S.usedAtSign, hints: G.S.hintLog.length, log: G.S.log}, null, 1)], {type: 'application/json'})); a.download = 'decoherence-log.json'; a.click(); },
    toggle: () => { document.body.classList.toggle('director-open'); window.dispatchEvent(new Event('resize')); }
  };
  const box = document.createElement('aside'), tab = document.createElement('button'); box.className = 'director'; box.setAttribute('aria-label', 'Director’s desk'); tab.className = 'director-tab'; tab.dataset.d = 'toggle'; tab.textContent = 'Director’s desk'; document.body.append(box, tab);
  let key = '';
  function draw() {
    const S = G.S, k = [S.rev, S.phase, S.step, G.ui.page, Math.ceil(G.left()), document.body.className, SOUND.pref.master].join(); if (k === key || box.contains(document.activeElement) && document.activeElement.tagName === 'SUMMARY' && key) return; key = k;
    const b = (a, l, v = '', on) => `<button class="dbtn${on ? ' on' : ''}" data-d="${a}" data-v="${v}">${l}</button>`, open = box.querySelector('details')?.open, at = box.scrollTop, focus = document.activeElement && box.contains(document.activeElement) ? `[data-d="${document.activeElement.dataset.d}"][data-v="${document.activeElement.dataset.v}"]` : '', r = E.bridge(S.bridge.flips);
    box.innerHTML = `<div class="dhead"><h2>Director’s desk</h2>${b('toggle', 'Hide')}</div><p>Never project this page while a crew is playing. Players use decoherence.html, which keeps each step shut until it is earned.</p>
      <h3>Play</h3><div class="dgrid">${b('full', 'Full run from the start')}${b('success', 'Successful ending')}${b('timeout', 'Ferry has docked')}</div>
      <h3>Rehearse one step</h3><div class="dgrid">${E.STEPS.map(s => b('step', C.hints.steps[s].name, s, S.phase === 'play' && S.step === s)).join('')}</div>
      <h3>Clock, ${G.mmss(G.left())}${S.mode === 'scored' ? '' : ', not in use'}</h3><div class="dgrid">${b('pause', E.running(S) ? 'Stop the clock' : 'Resume')}${b('clock', 'Set 20:00', 1200)}${b('clock', 'Set 5:05', 305)}${b('clock', 'Set 1:05', 65)}${b('clock', 'Set 0:10', 10)}</div>
      <h3>Help</h3><div class="dgrid">${b('hint', 'Give a hint')}${b('fill', 'Fill in this step')}${b('answers', 'Answers beside controls', '', document.body.classList.contains('show-answers'))}${b('overlay', 'Turning arrow on the graph', '', S.contrast.overlay)}${b('mute', SOUND.pref.master ? 'Mute' : 'Sound on', '', !SOUND.pref.master)}${b('host', 'Host menu, checkpoints')}${b('log', 'Export the log')}${b('lose', 'Lose the 3D picture')}</div>
      <h3>For this step</h3>${(NOTES[S.phase === 'play' ? S.step : S.phase] || NOTES.ready).map(t => `<p>${t}</p>`).join('')}
      <details ${open ? 'open' : ''}><summary>Solutions and readings</summary><dl><dt>Memory</dt><dd>4, 8, 16, 32 and 64 GiB. Largest 30. Forty spins need 16 TiB.</dd><dt>Recipe</dt><dd>Equal in phase</dd><dt>Prediction</dt><dd>AB bright, EA dark</dd><dt>Bridge</dt><dd>FLIP, KEEP, FLIP, FLIP, KEEP</dd><dt>On the desk</dt><dd>${r.agree} of 5 ports, A ${r.house ? 'matches the house' : 'is opposite to the house'}</dd><dt>Fault</dt><dd>Random phase noise. X shrinks, Y stays near zero, survival hardly moves. Close the bypass.</dd><dt>Fresh test</dt><dd>X 0.82, survival 0.96 at 40 microseconds</dd><dt>Changes</dt><dd>${E.SHOTS.map(E.changes).join(', ')}, total ${E.TOTAL}</dd><dt>Booking</dt><dd>Alternating scan</dd><dt>Mean product</dt><dd>(6 − 29) / 35 = −23/35 for spins of ±1</dd><dt>Picture</dt><dd>${window.DC3D ? DC3D.status() : 'stills'}</dd></dl></details>`;
    box.scrollTop = at; if (focus) { const f = box.querySelector(focus); if (f) f.focus({preventScroll: true}); }
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; A[b.dataset.d](b.dataset); key = ''; draw(); });
  setInterval(draw, 300); if (!new URLSearchParams(location.search).has('closed')) document.body.classList.add('director-open'); draw(); window.dispatchEvent(new Event('resize'));
  return {rehearse, fill, A, DEMO};
})();
