// The hosted page of The Cabinet of Light II: the offline page, with the decisions taken out. Each change must find its place exactly
// once, or the build stops.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { swap, swapBlock } from '../../scripts/lib/pack.mjs';

export const words = { wait: 'The caretaker is lighting the lamps upstairs.', failed: 'The workshop did not answer. Your place in the story is safe.', retry: 'Try again' };
export const waits = true;
export const colours = { back: '#0d1113', ink: '#efe6d2' };
export const files = () => ({
  fonts: [['Commissioner', 'commissioner-latin-full-normal', '100 900', 'normal'], ['Cardo', 'cardo-latin-400-normal', 400, 'normal'], ['Cardo', 'cardo-latin-400-italic', 400, 'italic'], ['Cardo', 'cardo-latin-700-normal', 700, 'normal'], ['Caveat', 'caveat-latin-600-normal', '500 700', 'normal']],
  logo: 'assets/logo.png',
  stills: { folder: 'assets/stills', match: /^(?!card\.)(.+)\.jpg$/ },   // the two cards are for the entrance
  pack: { models: ['assets/models', '.glb'], textures: ['assets/textures', '.webp'] },
  scripts: ['charts.js', 'frame.js']
});
export const media = ({ stills, read }) => ({ STILLS: { pins: JSON.parse(read('assets/stills/pins.json')), shots: stills } });

// The letter on the card and the one in the window stand in one statement of charts.js. The server keeps them and hands them out as the
// blind lifts and when the window glows.
const LETTERS = /^ *const LETTERS = (\{[\s\S]*?\n? *\});$/gm;
export function data(src) {
  const all = [...readFileSync(path.join(src, 'charts.js'), 'utf8').matchAll(LETTERS)], l = all.length === 1 && vm.runInNewContext(`(${all[0][1]})`), number = x => typeof x === 'number' && Number.isFinite(x);
  if (!l || !l.card?.length || !l.window?.length || !l.card.every(s => number(s.w) && s.pts.length > 1 && s.pts.flat().every(number)) || !l.window.every(a => a.length === 6 && a.slice(0, 5).every(number) && typeof a[5] === 'boolean')) throw new Error('charts.js: the two letters are not where they were');
  return { card: l.card, window: l.window };
}
// Whatever a page asks its rules for has to be among those that a browser may know
const GLASS = ['FRAME', 'SLOT', 'area', 'faults', 'shine', 'fits', 'judge', 'shown', 'miss', 'round', 'PIECES', 'CORNERS', 'sound'];
let has;
function asks(name, src) {
  has ??= new Set(Object.keys(vm.runInNewContext(`${swap(readFileSync(new URL('engine.client.js', import.meta.url), 'utf8'), '/*GLASS*/', `const ${GLASS.map(n => `${n} = 0`).join(', ')};`)}\nENGINE`)));
  const lost = [...new Set([...src.matchAll(/(?<![\w$.])E\.(\w+)/g)].map(m => m[1]))].filter(k => !has.has(k));
  if (lost.length) throw new Error(`${name}: the page still asks its rules for ${lost.join(', ')}, and that stays on the server`);
  return src;
}
export const scripts = {
  'frame.js': src => asks('cabinet-of-light-ii/frame.js', src),
  'charts.js': src => {
    const n = 'cabinet-of-light-ii/charts.js', all = src.match(LETTERS) ?? [];
    if (all.length !== 1) throw new Error(`${n}: the two letters are not where they were`);
    src = swap(src, all[0], '  const LETTERS = {get card() { return E.card; }, get window() { return E.window; }};', n);
    // the card is painted once and kept, so it is painted anew when more of it has come into view
    return asks(n, swap(src, "once('card', w, h,", "once('card ' + E.card.map(s => s.pts.length), w, h,", n));
  }
};
// The path of the light is the same in the browser as on the server, so it is taken over and not written a second time. It draws the rays.
// Whether a glass is good enough, and what stands in the window, is said by the server alone.
export function engine(src, E, whole) {
  const from = whole.indexOf('  const FRAME = {'), to = whole.indexOf('  // The lantern is lit.', from);
  if (from < 0 || to < 0) throw new Error('engine.js: the glass is not where it was');
  return swap(src, '/*GLASS*/', whole.slice(from, to), 'engine.client.js');
}

export function client(src) {
  const name = 'cabinet-of-light-ii/game.js', one = (from, to) => { src = swap(src, from, to, name); }, block = (from, until, to) => { src = swapBlock(src, from, until, to, name); };

  // ---- the state: what the crew has set is this page's, and what it has found out is the server's
  one("  const SLOT = 'cabinet-of-light-ii-10-' + (FL.inspect ? 'inspector' : 'player');\n", '');
  block('  // ---------- the state of one game, kept in this browser', '  // ---------- small pieces', `  // ---------- the state of one game, kept by the server
  let S = E.fresh(), until = null, left = E.CLOCK, busy = false, held = false, queue = Promise.resolve();
  C.benches.photo.say = E.says.photo; C.benches.lens.say = E.says.lens;
  const copy = x => JSON.parse(JSON.stringify(x));
  const setClock = c => { left = c.leftMs / 1000; until = c.running ? Date.now() + c.leftMs : null; };
  const timeLeft = () => (S.finished ? S.finished.left : until == null ? left : (until - Date.now()) / 1000);
  const drafts = () => ({
    scene: S.scene, told: Object.keys(S.told).filter(k => S.told[k]), dg: {gun: S.dg.gun, beam: S.dg.beam, angle: S.dg.angle, reach: S.dg.reach, held: S.dg.held}, helium: {coil: S.helium.coil, ring: S.helium.ring},
    photo: {lamp: S.photo.lamp, apart: S.photo.apart, candle: S.photo.candle, curtain: S.photo.curtain, x: S.photo.x}, lens: {shapes: S.lens.shapes, pen: S.lens.pen},
    dials: Object.fromEntries(E.BENCHES.map(b => [b, S.drawers[b].dial])), taken: E.BENCHES.filter(b => S.drawers[b].taken), lock: S.cabinet.dials
  });
  function save() { if (S.started && !S.done) HUB.draft(drafts()); }
  // Everything that only the server can know. The handles, the strip and the glass stay as the crew has them now
  function learn() {
    const v = copy(HUB.now.view.S);
    for (const k of ['started', 'done', 'finished', 'penalty', 'hintCount', 'order', 'named']) S[k] = v[k];
    for (const b of E.BENCHES) { S.drawers[b].open = v.drawers[b].open; S.drawers[b].wrong = v.drawers[b].wrong; }
    S.dg.seen = v.dg.seen; Object.assign(S.helium, {looked: v.helium.looked, seen: v.helium.seen}); Object.assign(S.photo, {best: v.photo.best, seen: v.photo.seen});
    Object.assign(S.lens, {tests: v.lens.tests, count: v.lens.count, best: v.lens.best, seen: v.lens.seen}); Object.assign(S.cabinet, {open: v.cabinet.open, pulls: v.cabinet.pulls, caught: v.cabinet.caught});
    setClock(HUB.now.clock); S.remaining = timeLeft(); pages();
  }
  function adopt() {
    S = Object.assign(E.fresh(), copy(HUB.now.view.S), {paused: held}); if (!S.started) { S.scene = 'title'; S.told = {}; }
    S.dg.last = null; E.forget(); S.lampsOut = S.told.t120 ? 3 : S.told.t300 ? 2 : S.told.t600 ? 1 : 0; learn();
  }
  // the page in each drawer is written as soon as the drawer has been opened
  const pages = () => { if (ART) for (const b of E.BENCHES) if (C.pages && C.pages[b]) ART.write(b, C.pages[b].life); };
  // One command after another. quiet is for looking, which must not take the handles out of anybody's hands. The way that the cup has gone
  // travels ahead of everything else, so that the server has seen what the crew has seen
  function send(kind, input = {}, quiet) {
    if (HUB.readOnly || (busy && !quiet)) return Promise.resolve(null);
    if (!quiet) { busy = true; document.body.classList.add('hub-wait'); }
    const p = queue.then(async () => {
      const on = S.started && !S.done, w = on ? E.going() : {path: [], to: 0};
      if (kind !== 'look' && w.path.length && (await HUB.act('look', {view: S.scene, path: w.path}, drafts()))) E.came(w.to);
      const r = await HUB.act(kind, kind === 'look' ? {...input, path: w.path} : input, drafts());
      if (r && kind === 'look') E.came(w.to);
      return r;
    }).then(r => { if (r) learn(); return r && r.outcome !== 'blocked' ? r : null; }).finally(() => { if (!quiet) { busy = false; document.body.classList.remove('hub-wait'); } });
    queue = p.catch(() => {});
    return p;
  }
  // The crew has something new in front of it, and only the server can say what it shows
  let looking = false, rest = 0, looked = 0;
  function look() {
    if (!S.started || S.done || S.paused || trip || HUB.readOnly) return;
    E.follow(S, S.scene);
    const what = looking || Date.now() < rest ? '' : E.due(S, S.scene);
    if (!what || (what === 'later' && Date.now() - looked < 4000)) return;
    looking = true;
    send('look', {view: S.scene}, true).then(r => { looking = false; looked = Date.now(); if (!r) { rest = Date.now() + 2500; return; } tell(); evidence(true); if (!ART) still(); });
  }

`);
  one('S.remaining -= sec; S.penalty += sec;\n', '');

  // ---- the title page, and the end that leads back to the stories
  one("button('again', D.again)", "button('again', HUB.words.stories)");
  one('    again(d, el) { armed(el, restart); },', '    again() { HUB.leave(drafts()); },');

  // ---- what stands on the picture is asked for as soon as it changes
  one('    E.notice(S, S.scene);\n    if (focus)', '    look();\n    if (focus)');
  one('    if (!moving) E.notice(S, S.scene);\n    tell();', '    if (!moving) look();\n    tell();');
  one('    if (!moving) E.notice(S, S.scene);\n  }', '    if (!moving) look();\n  }');
  one('    pins();\n    evidence();\n  }\n  const flag', '    pins();\n    evidence();\n    look();\n  }\n  const flag');

  // ---- the lantern: the server traces the light and writes the readings, and this page draws the same rays
  one('busy: () => !!sweep || S.drawers.lens.open', 'busy: () => !!sweep || busy || S.drawers.lens.open');
  one('  function light() {\n', '  async function light() {\n');
  one('    if (sweep || S.drawers.lens.open) return;\n', '    if (sweep || busy || S.drawers.lens.open) return;\n');
  one('    const r = E.light(S);\n    save();\n    rays = r.rays;\n', "    if (!await send('light', {shapes: S.lens.shapes})) return;\n    S.lens.lit = true;\n    const r = {rays: E.shine(S.lens.shapes).rays, pass: E.glows(S)};\n    rays = r.rays;\n");

  // ---- drawers and the lock. What a try costs is what the server says it did
  block('  function tryDrawer() {', '  function visit(id) {', `  async function tryDrawer() {
    const b = bench();
    if (twice(b + S.drawers[b].dial)) return;
    const r = await send('try', {bench: b, n: S.drawers[b].dial});
    if (!r) return;
    if (r.costMs) penalise(r.costMs / 1000);
    if (r.outcome !== 'right') return status('plate-status', r.text);
    tell();
    if (ART) ART.cue('board');
    if (close()) return go(b);
    parts();
    place();
  }
  async function pull() {
    if (twice(\`lever\${S.cabinet.dials}\`)) return;
    const r = await send('pull', {dials: S.cabinet.dials});
    if (!r) return;
    if (r.outcome === 'right') return openCabinet();
    if (ART) ART.cue('refuse');
    if (r.costMs) penalise(r.costMs / 1000);
    say(r.text);
  }
`);
  one('S.done = true; S.finished = {left: S.remaining, penalty: S.penalty, hints: S.hintCount}; S.scene', 'S.scene');
  one("    S.scene = 'morning'; S.told.opened = true; save();", "    S.scene = 'morning'; S.told.opened = true; send('turn', {to: 'morning'}, true);");
  one('  function named() {\n    if (S.named) return;\n    S.named = true; save();\n', "  async function named() {\n    if (S.named || !await send('name')) return;\n");
  one("    end() { go('end', {ms: 4200, arc: 0.1}); },", "    end() { send('turn', {to: 'end'}, true); go('end', {ms: 4200, arc: 0.1}); },");
  one("    enter() {\n      const first = !S.told.hall;\n      if (!S.started) { S.started = true; S.last = Date.now(); }", "    async enter() {\n      const first = !S.told.hall;\n      if (!S.started) { if (!await send('enter')) return; S.last = Date.now(); }");
  one("if (moving && !['skip', 'pause'].includes(el.dataset.act)) return;", "if ((moving || busy) && !['skip', 'pause'].includes(el.dataset.act)) return;");
  one('    press(id, on, low) {\n      if (moving) return;', '    press(id, on, low) {\n      if (moving || busy) return;');
  block('  function restart() {', '  // everything that was still to come', `  async function restart() {
    if (!await HUB.act('@restart')) return;
    if ($('#modal').open) $('#modal').close();
    fromTheTop();
  }
  // the whole page again from what the server has
  function fromTheTop() {
    halt(); adopt(); tab = 'note'; steps = {past: [], undone: []}; rays = S.lens.lit ? E.shine(S.lens.shapes).rays : null;
    paintAll();
    if (ART) { ART.cue('day', ['morning', 'end'].includes(S.scene) ? 1 : 0); ART.cue('dark', 0); tell(); ART.cue('board'); }
    go(S.scene, {cut: true, force: true});
  }
`);

  // ---- hints: they arrive one at a time, when somebody asks or when the host sends one
  block('    open() {\n      const st = E.hintStep(S), H = C.hints', '  const PAUSE = {', `    // The window is about the bench in view, so the server hears first where the crew stands
    async open() { if (S.started && !S.done && !HUB.readOnly) await send('look', {view: S.scene}); HINT.show(); },
    show() {
      const H = HUB.now.hint, U = C.hints.ui, def = S.done ? null : H.ladder, dlg = $('#modal'); let body = \`<p>\${U.over}</p>\`, take = '';
      if (def) {
        const seen = H.log, spent = def.read >= def.size;
        body = (seen.length ? \`<ol class="hint-list">\${seen.map(HINT.entry).join('')}</ol>\` : \`<p>\${U.intro}</p>\`) + (spent ? \`<p class="fine hint-spent">\${U.spent}</p>\` : '') + \`<p class="cost-line">\${U.cost(H.costMs / 1000)}</p>\`;
        take = \`<button class="btn primary" data-h="take">\${spent ? U.whereNow : seen.length ? U.another : U.take}</button>\`;
      }
      dlg.innerHTML = \`<div class="panel paper hint-panel"><h2>\${U.title}</h2>\${def ? \`<p class="hint-step"><span class="fine">\${U.step}</span><span class="hint-step-name">\${def.name}</span></p>\` : ''}\${body}<div class="actions">\${take}<button class="btn" data-h="close">\${bench() ? U.back : U.backHall}</button></div></div>\`;
      dlg.dataset.what = 'hint';
      dlg.onclick = e => { const b = e.target.closest('[data-h]'); if (!b) return; if (b.dataset.h === 'take') HINT.take(b); else dlg.close(); };
      if (!dlg.open) dlg.showModal();
      const last = $('.hint-list > li:last-child', dlg);
      if (last) last.scrollIntoView({block: 'nearest'});
    },
    entry(h) {
      const U = C.hints.ui, when = \`<p class="fine">\${U.when(mmss(h.left), h.left < 0)}</p>\`, from = h.source === 'team' ? '' : \`<p class="fine">\${HUB.words.from}</p>\`;
      if (h.kind === 'tier') return \`<li class="hint-tier"><p>\${h.text[0]}</p>\${from}</li>\`;
      if (h.kind === 'progress') return \`<li class="hint-progress"><p class="progress-head">\${U.progressHead}</p>\${ps(h.text)}\${when}</li>\`;
      return \`<li class="hint-warn"><p class="warn-line">\${h.text[0]}</p><p>\${h.clue}</p>\${when}</li>\`;
    },
    async take(b) {
      if (twice('hint')) return;
      b.disabled = true;
      const r = await HUB.hint(drafts());
      if (!r) { b.disabled = false; return; }
      learn();
      if (r.costMs) penalise(r.costMs / 1000);
      HINT.show();
    }
  };
`);

  // ---- the pause window: alone, the clock is the crew's own. In a room it is everybody's
  block('  const PAUSE = {', '  // ---------- time ----------', `  const PAUSE = {
    own: false,
    open() {
      const own = !HUB.hosted, W = HUB.words, P = own ? C.pause : W.roomClock, dlg = $('#modal');
      if (own) { PAUSE.own = true; stop(true); HUB.pause(true); }
      dlg.innerHTML = \`<div class="panel paper"><h2>\${P.title}</h2><p>\${P.text}</p><div class="actions"><button class="btn primary" data-p="resume">\${P.go}</button><button class="btn" data-p="leave">\${W.leave}</button>\${own ? \`<button class="btn" data-p="reset">\${C.pause.reset}</button>\` : ''}</div></div>\`;
      dlg.dataset.what = 'pause';
      dlg.onclick = e => { const b = e.target.closest('[data-p]'), p = b && b.dataset.p; if (p === 'resume') dlg.close(); if (p === 'reset') armed(b, restart); if (p === 'leave') { dlg.close(); HUB.leave(drafts()); } };
      dlg.showModal();
    },
    over() { if (PAUSE.own) { PAUSE.own = false; stop(held); HUB.pause(false); } save(); }
  };
  function stop(on) { S.paused = on; if (on) document.body.dataset.paused = '1'; else delete document.body.dataset.paused; }

`);
  one("const now = Date.now(), on = S.started && !S.done && !S.paused;\n    if (on && !S.frozen) {\n      S.remaining -= clamp((now - (S.last || now)) / 1000, 0, 5);", "const now = Date.now(), on = S.started && !S.done && !S.paused;\n    if (on) {\n      S.remaining = timeLeft();");

  // ---- the hub keeps the clock, so nothing has to be written down every few seconds or when the page closes
  one("    // a page that is closed or loaded again gives no time back\n    if (on && now - (tick.saved || 0) > 5000) { tick.saved = now; save(); }\n", '');
  one("    addEventListener('pagehide', save);\n", '');

  // ---- open the page where the crew left it
  one("    if (S.scene === 'opened') S.told.opened = true;\n", "    adopt();\n    if (S.scene === 'opened') S.told.opened = true;\n");
  one("pages: Object.fromEntries(E.BENCHES.map(b => [b, C.pages[b].life]))", "pages: {}");
  one('      ART = CABINET3D;\n', '      ART = CABINET3D;\n      pages();\n');
  one("    document.dispatchEvent(new Event('game-ready'));", `    document.dispatchEvent(new Event('game-ready'));
    HUB.on('clock', m => { if (!S.done) setClock(m.clock); });
    HUB.on('hold', m => { if (held === m.on) return; held = m.on; stop(held || PAUSE.own); });
    // A clue from the host changes only the list of hints. Anything else means that this page had fallen behind
    HUB.on('view', m => { if (m.why === 'hint') { learn(); if ($('#modal').open && $('#modal').dataset.what === 'hint') HINT.show(); return; } if ($('#modal').open) $('#modal').close(); fromTheTop(); });`);

  return asks(name, src);
}
