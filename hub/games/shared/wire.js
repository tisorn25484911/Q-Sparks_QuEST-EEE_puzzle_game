// The line between a game and the hub around it, version 2. The game shows and asks. The hub's server decides.
//
// Game to hub   loading, hello, act, ask, draft, refresh, pause, leave, slow
// Hub to game   open, result, view, clock, hold
// docs/contract.md says what each of them carries
//
// A message counts only when it comes from the window around this one and from this very site, and it is sent only there.
'use strict';
const HUB = (() => {
  const VERSION = 2, SITE = location.origin, up = window.parent, alone = up === window, GAME_ID = document.documentElement.dataset.game;
  // a slow laptop may ask for still pictures. Every game shows its own wherever it finds no 3D
  const still = new URLSearchParams(location.search).has('still');
  if (still) { const was = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...more) { return /webgl/.test(kind) ? null : was.call(this, kind, ...more); }; }
  const waiting = new Map(), ears = {};
  let n = 0, now = null, opened;
  const first = new Promise(r => { opened = r; });
  const post = (type, body = {}) => { if (!alone) up.postMessage({quest: VERSION, game: GAME_ID, type, ...body}, SITE); };
  const ask = (type, body) => new Promise(r => { const id = ++n; waiting.set(id, r); post(type, {id, ...body}); });
  // words that have been earned go to their places in CONTENT, so the page reads them as it always did
  const merge = (to, from) => { for (const [k, v] of Object.entries(from)) { if (v && typeof v === 'object' && !Array.isArray(v)) { if (!to[k] || typeof to[k] !== 'object') to[k] = {}; merge(to[k], v); } else to[k] = v; } };
  // pictures that have been earned go on the same shelf as the others
  const shelf = () => (window.STILLS ? window.STILLS.shots : window.ART_MEDIA && window.ART_MEDIA.stills);
  function take(s) {
    if (!s) return;
    now = s;
    if (s.stills && shelf()) Object.assign(shelf(), s.stills);
    if (s.words && typeof CONTENT !== 'undefined') merge(CONTENT, s.words);
    if (s.view && typeof ENGINE !== 'undefined' && ENGINE.learn) ENGINE.learn(s.view.K);
  }
  const tell = (type, body) => (ears[type] || []).forEach(f => f(body));
  addEventListener('message', e => {
    const m = e.data;
    if (e.source !== up || e.origin !== SITE || !m || m.quest !== VERSION || m.game !== GAME_ID) return;
    if (m.type === 'open') { take(m.snapshot); opened(now); return; }
    if (m.type === 'result') { const r = waiting.get(m.id); waiting.delete(m.id); if (m.snapshot) take(m.snapshot); if (r) r(m.failed ? null : m); return; }
    if (m.type === 'view') take(m.snapshot);
    if (m.type === 'clock' && now) now.clock = m.clock;
    tell(m.type, m);
  });
  // a laptop that cannot keep a room moving is offered still pictures, once. Three slow looks in a row count, one hiccup does not
  let slow = 0;
  function watch() {
    if (still || document.hidden) { if (!still) setTimeout(watch, 4000); return; }
    const gaps = []; let last = 0;
    const tick = t => { if (last) gaps.push(t - last); last = t; if (gaps.length < 40) return void requestAnimationFrame(tick); slow = gaps.sort((a, b) => a - b)[20] > 75 ? slow + 1 : 0; if (slow === 3) post('slow'); else setTimeout(watch, 4000); };
    requestAnimationFrame(tick);
  }
  let draftT = 0;
  return {
    VERSION, alone, first, merge,
    // the few sentences that belong to playing here and not to any one story
    words: {from: 'From your host', stories: 'Back to the stories', leave: 'Save and return', roomClock: {title: 'Only your host can stop the clock', text: 'If somebody needs help, ask for your host.', go: 'Continue'}},
    get now() { return now; },
    get hosted() { return !!now && now.mode !== 'explore'; },
    get readOnly() { return !!now && now.readOnly; },
    on(type, f) { (ears[type] ||= []).push(f); },
    watch,
    hello: () => post('hello'),
    progress: (share, text) => post('loading', {share, text}),
    /** One command. The answer is what the server made of it, or null when it could not be sent and the hub has said why. */
    act: (kind, input = {}, draft) => ask('act', {kind, input, draft}),
    /** The next hint, for the price that stood on the button. */
    hint: draft => ask('ask', {draft, quote: now && now.hint && now.hint.quote}),
    refresh: () => ask('refresh', {}),
    draft(d) { clearTimeout(draftT); draftT = setTimeout(() => post('draft', {draft: d}), 400); },
    leave: d => post('leave', {draft: d}),
    /** Only without a room, where a team's clock is its own. */
    pause: on => post('pause', {on})
  };
})();
