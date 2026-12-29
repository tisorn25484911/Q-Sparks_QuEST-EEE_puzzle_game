// The hosted page of The Cabinet of Light: the offline page, with the decisions taken out. Each change must find its place exactly
// once, or the build stops.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { swap, swapBlock } from '../../scripts/lib/pack.mjs';

export const words = { wait: 'The caretaker is lighting the lamps.', failed: 'The hall did not answer. Your place in the story is safe.', retry: 'Try again' };
export const waits = true;
export const colours = { back: '#0d1113', ink: '#efe6d2' };
export const files = () => ({
  fonts: [['Commissioner', 'commissioner-latin-full-normal', '100 900', 'normal'], ['Cardo', 'cardo-latin-400-normal', 400, 'normal'], ['Cardo', 'cardo-latin-400-italic', 400, 'italic'], ['Cardo', 'cardo-latin-700-normal', 700, 'normal'], ['Caveat', 'caveat-latin-600-normal', '500 700', 'normal']],
  logo: 'assets/logo.png',
  stills: { folder: 'assets/stills', match: /^(.+)\.jpg$/ },
  pack: { models: ['assets/models', '.glb'], textures: ['assets/textures', '.webp'] },
  scripts: ['charts.js']
});
export const media = ({ stills, read }) => ({ STILLS: { pins: JSON.parse(read('assets/stills/pins.json')), shots: stills } });

// The strokes of the number in the dark window stand in charts.js. The server keeps them and hands them out as the window gets brighter.
const STROKE = /^\s*arc\(([^;]+), (thin|deep)\);$/gm;
export function data(src) {
  const Q = Math.PI / 180, glass = { thin: [], deep: [] }, js = readFileSync(path.join(src, 'charts.js'), 'utf8');
  for (const [, args, how] of js.matchAll(STROKE)) glass[how].push(args.split(',').map(x => { const [n, q] = x.split('*'); return q ? Number(n) * Q : Number(n); }));
  if (!glass.thin.length || !glass.deep.length || glass.thin.concat(glass.deep).some(a => a.length !== 7 || a.some(Number.isNaN))) throw new Error('charts.js: the strokes in the window are not where they were');
  return { glass };
}
export const scripts = {
  'charts.js': src => {
    const n = 'cabinet-of-light/charts.js';
    src = src.replace(STROKE, (_, _a, how) => (how === 'thin' ? '/*T*/' : '/*D*/')).replace(/(\s*\/\*T\*\/)+/, '\n    for (const a of E.glass.thin) arc(...a, thin);').replace(/(\s*\/\*D\*\/)+/, '\n    for (const a of E.glass.deep) arc(...a, deep);');
    src = swap(src, '      this.cos += Math.cos(2 * Math.PI * e.u);\n', '', n);
    return swapBlock(src, '    get contrast() {', '    draw() {', '', n);
  }
};
export const engine = (src, E) => swap(swap(src, '/*GASES*/', `const GASES = ${JSON.stringify(E.GASES)};`), '/*FILTERS*/', `const FILTERS = ${JSON.stringify(E.FILTERS)};`);
/** The page in a drawer is written when the drawer has opened, and not when the hall is built. */
export function art(src) {
  const n = 'cabinet-of-light/art3d.js', once = (re, to) => { if ((src.match(new RegExp(re, 'g')) ?? []).length !== 1) throw new Error(`${n}: expected this once: ${re}`); src = src.replace(re, to); };
  once(/=(\w+)\(660,440,(\w+)=>\{/, '=$1(660,440,this.ink=$2=>{');
  once(/let (\w+)=(\w+)\.split\(" "\),(\w+)="",(\w+)=66;/, 'let $1=(this.words||$2||"").split(" "),$3="",$4=66;');
  once(/this\.page0=new (\w+)\(new (\w+)\(\.27,\.18\),new (\w+)\(\{map:(\w+),/, 'this.write=w=>{if(!w||w===this.words)return;this.words=w;this.ink($4.image.getContext("2d"));$4.needsUpdate=!0},this.page0=new $1(new $2(.27,.18),new $3({map:$4,');
  return src;
}

export function client(src) {
  const name = 'cabinet-of-light/game.js', one = (from, to) => { src = swap(src, from, to, name); }, block = (from, until, to) => { src = swapBlock(src, from, until, to, name); };

  // ---- the state: what the crew has set is this page's, and what it has found out is the server's
  one("  const SLOT = 'cabinet-of-light-10-' + (FL.inspect ? 'inspector' : 'player');\n", '');
  block('  // ---------- the state of one game, kept in this browser', '  // ---------- small pieces', `  // ---------- the state of one game, kept by the server
  let S = E.fresh(), tally = {}, until = null, left = E.CLOCK, busy = false, held = false, queue = Promise.resolve();
  const copy = x => JSON.parse(JSON.stringify(x));
  const setClock = c => { left = c.leftMs / 1000; until = c.running ? Date.now() + c.leftMs : null; };
  const timeLeft = () => (S.finished ? S.finished.left : until == null ? left : (until - Date.now()) / 1000);
  const drafts = () => ({
    scene: S.scene, told: Object.keys(S.told).filter(k => S.told[k]), tubes: {held: S.tubes.held, coil: S.tubes.coil, open: S.tubes.open}, filters: {place: S.filters.place, x: S.filters.x, turn: S.filters.turn},
    plate: {lamp: S.plate.lamp, bright: S.plate.bright, filter: S.plate.filter}, slits: {gun: S.slits.gun, a: S.slits.a, b: S.slits.b, lamp: S.slits.lamp},
    dials: Object.fromEntries(E.BENCHES.map(b => [b, S.drawers[b].dial])), taken: E.BENCHES.filter(b => S.drawers[b].taken), lock: S.cabinet.dials
  });
  function save() { if (S.started && !S.done) HUB.draft(drafts()); }
  // Everything that only the server can know. The handles stay as the crew has them now
  function learn() {
    const v = copy(HUB.now.view.S);
    for (const k of ['started', 'done', 'bare', 'finished', 'penalty', 'hintCount', 'order', 'reply', 'answered']) S[k] = v[k];
    for (const b of E.BENCHES) { S.drawers[b].open = v.drawers[b].open; S.drawers[b].wrong = v.drawers[b].wrong; }
    Object.assign(S.tubes, {looked: v.tubes.looked, seen: v.tubes.seen}); Object.assign(S.filters, {best: v.filters.best, seen: v.filters.seen}); Object.assign(S.plate, {live: v.plate.live, dead: v.plate.dead, seen: v.plate.seen});
    Object.assign(S.slits, {seen: v.slits.seen, both: v.slits.both}); Object.assign(S.cabinet, {open: v.cabinet.open, pulls: v.cabinet.pulls, caught: v.cabinet.caught});
    setClock(HUB.now.clock); S.remaining = timeLeft(); pages();
  }
  function adopt() {
    S = Object.assign(E.fresh(), copy(HUB.now.view.S), {paused: held}); if (!S.started) { S.scene = 'title'; S.told = {}; }
    S.lampsOut = S.told.t120 ? 3 : S.told.t300 ? 2 : S.told.t600 ? 1 : 0; tally = {}; learn();
  }
  // the page in each drawer is written as soon as the drawer has been opened
  const pages = () => { const P = ART && ART.picture(); if (P) for (const b of E.BENCHES) if (C.pages && C.pages[b]) P.bench[b].write(C.pages[b].life); };
  // One command after another. quiet is for looking, which must not take the handles out of anybody's hands
  function send(kind, input = {}, quiet) {
    if (HUB.readOnly || (busy && !quiet)) return Promise.resolve(null);
    if (!quiet) { busy = true; document.body.classList.add('hub-wait'); }
    const p = queue.then(() => HUB.act(kind, input, drafts())).then(r => { if (r) learn(); return r && r.outcome !== 'blocked' ? r : null; }).finally(() => { if (!quiet) { busy = false; document.body.classList.remove('hub-wait'); } });
    queue = p.catch(() => {});
    return p;
  }
  // The crew has something new in front of it, and only the server can say what it shows
  let looking = false, rest = 0, asked = {n: 0, k: ''};
  function look() {
    if (looking || !S.started || S.done || S.paused || trip || HUB.readOnly || Date.now() < rest) return;
    const what = E.due(S, S.scene, screen);
    if (!what) return;
    if (what === 'count') { const k = E.key(S.slits); if (k === asked.k && screen.count >= asked.n && screen.count < asked.n * 1.3) return; asked = {n: screen.count, k}; }
    looking = true;
    send('look', {view: S.scene, marks: tally}, true).then(r => { looking = false; if (!r) { rest = Date.now() + 2500; return; } tell(); evidence(true); if (!ART) still(); });
  }

`);
  one('S.remaining -= sec; S.penalty += sec;\n', '');

  // ---- the title page, and the end that leads back to the three stories
  one("button('again', D.again)", "button('again', HUB.words.stories)");
  one('    again(d, el) { armed(el, restart); },', '    again() { HUB.leave(drafts()); },');

  // ---- what stands on the picture is asked for as soon as it changes
  one('    E.notice(S, S.scene, screen);\n    if (focus)', '    look();\n    if (focus)');
  one('    if (!moving) E.notice(S, S.scene, screen);', '    if (!moving) look();');
  one('    pins();\n    evidence();\n  }\n  const SET', '    pins();\n    evidence();\n    look();\n  }\n  const SET');
  one('    tell();\n    evidence();\n    save();\n  }\n  function wipe() {\n    screen.wipe();', '    tell();\n    evidence();\n    save();\n    look();\n  }\n  function wipe() {\n    screen.wipe(); tally = {}; asked = {n: 0, k: \'\'};');
  one("if (S.bare && S.slits.gun && bench() === 'slits'", "if (S.bare && S.slits.gun && E.law(S.slits) && bench() === 'slits'");
  one('for (; due >= 1; due--) screen.add(E.land(q));', 'const k = E.key(q); for (; due >= 1; due--) { const e = E.land(q); if (e) { screen.add(e); tally[k] = (tally[k] || 0) + 1; } }');

  // ---- drawers, the sheet and the lock
  block('  function tryDrawer() {', '  function visit(id) {', `  async function tryDrawer() {
    const b = bench();
    if (twice(b + S.drawers[b].dial)) return;
    const r = await send('try', {bench: b, n: S.drawers[b].dial});
    if (!r) return;
    if (r.outcome === 'open') return status('plate-status', r.text);
    if (r.outcome === 'wrong') { penalise(E.WRONG_COST); return status('plate-status', r.text); }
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
    if (r.outcome === 'wrong') penalise(E.WRONG_COST);
    say(r.text);
  }
`);
  one('  function unveil() {\n    S.bare = true; S.scene', "  async function unveil() {\n    if (!await send('unveil')) return;\n    S.scene");
  one('S.done = true; S.finished = {left: S.remaining, penalty: S.penalty, hints: S.hintCount}; S.scene', 'S.scene');
  one("    S.scene = 'morning'; S.told.opened = true; save();", "    S.scene = 'morning'; S.told.opened = true; send('turn', {to: 'morning'}, true);");
  one("    end() { go('end', {ms: 4200, arc: 0.1}); },", "    end() { send('turn', {to: 'end'}, true); go('end', {ms: 4200, arc: 0.1}); },");
  one("    reply(d) {\n      S.reply.push(d.id);\n      if (C.morning.replies.find(x => x.id === d.id).right) S.answered = true;\n      save();", "    async reply(d) {\n      if (!await send('reply', {id: d.id})) return;");
  one("    enter() {\n      const first = !S.told.hall;\n      if (!S.started) { S.started = true; S.last = Date.now(); }", "    async enter() {\n      const first = !S.told.hall;\n      if (!S.started) { if (!await send('enter')) return; S.last = Date.now(); }");
  one("if (moving && !['skip', 'pause'].includes(el.dataset.act)) return;", "if ((moving || busy) && !['skip', 'pause'].includes(el.dataset.act)) return;");
  one('    press(id, on, low) {\n      if (moving) return;', '    press(id, on, low) {\n      if (moving || busy) return;');
  block('  function restart() {', '  // everything that was still to come', `  async function restart() {
    if (!await HUB.act('@restart')) return;
    if ($('#modal').open) $('#modal').close();
    fromTheTop();
    if (ART) ART.cue('cover');
  }
  // the whole page again from what the server has
  function fromTheTop() {
    halt(); adopt(); screen.wipe(); lit = -1; mark = '';
    if (ART) { ART.cue('day', ['morning', 'end'].includes(S.scene) ? 1 : 0); ART.cue('dark', 0); tell(); ART.cue('board'); if (S.bare) ART.cue('bare'); }
    go(S.scene, {cut: true, force: true});
  }
`);

  // ---- hints: they arrive one at a time, when somebody asks or when the host sends one
  block("    open() {\n      const st = E.hintStep(S, screen), H = C.hints", '  const PAUSE = {', `    // The window is about the bench in view, so the server hears first where the crew stands
    async open() { if (S.started && !S.done && !HUB.readOnly) await send('look', {view: S.scene, marks: tally}); HINT.show(); },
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
  one("    addEventListener('pagehide', save);\n    addEventListener('beforeunload', save);\n", '');

  // ---- open the page where the crew left it
  one("    if (S.scene === 'opened') S.told.opened = true;\n", "    adopt();\n    if (S.scene === 'opened') S.told.opened = true;\n");
  one("pages: Object.fromEntries(E.BENCHES.map(b => [b, C.pages[b].life]))", "pages: {}");
  one('      ART = CABINET3D;\n', '      ART = CABINET3D;\n      pages();\n');
  one("    document.dispatchEvent(new Event('game-ready'));", `    document.dispatchEvent(new Event('game-ready'));
    HUB.on('clock', m => { if (!S.done) setClock(m.clock); });
    HUB.on('hold', m => { if (held === m.on) return; held = m.on; stop(held || PAUSE.own); });
    // A clue from the host changes only the list of hints. Anything else means that this page had fallen behind
    HUB.on('view', m => { if (m.why === 'hint') { learn(); if ($('#modal').open && $('#modal').dataset.what === 'hint') HINT.show(); return; } if ($('#modal').open) $('#modal').close(); fromTheTop(); });`);
  return src;
}
