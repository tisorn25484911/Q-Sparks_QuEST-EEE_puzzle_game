// The Lost City: real-time 3D art for the dispatch, the laboratory, the hall of signs and the ending.
// One WebGL renderer and one canvas are kept for the whole session and moved between scenes, because the
// game rebuilds its page on every change. Without WebGL, or with ?no3d, the game keeps its drawn art.
import * as THREE from 'three';
import { makePost } from './core.js';
import { LabScene } from './lab.js';
import { FinaleScene } from './finale.js';
import { OrbitScene } from './orbit.js';
import { HallScene, PIECES, PICKS } from './hall.js';
import { HoloPass } from './holopass.js';
import { renderThumbs } from './thumbs.js';
import { SCROLL } from './scroll.js';

const P = new URLSearchParams(location.search);
const R = {renderer: null, canvas: null, failed: false, kind: null, host: null, scene: null, scenes: {}, posts: {}, raf: 0,
  t0: 0, last: 0, frozen: P.has('still3d'), seen: true, ro: null, io: null, slow: 33, cost: 0, count: 0, tries: 3, ratio: 1.5, best: 1.5, onDraw: null, data: null, media: null, hall: null, phase: null};
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function init() {
  if (R.failed || P.has('no3d')) { if (!R.why) R.why = P.has('no3d') ? 'turned off with ?no3d' : 'unavailable'; return false; }
  if (R.renderer) return true;
  try {
    const canvas = document.createElement('canvas');
    canvas.className = 'mg3d-canvas'; canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl2', {antialias: false, alpha: false, powerPreference: 'high-performance'});
    if (!gl) throw new Error('WebGL 2 is not available');
    const renderer = new THREE.WebGLRenderer({canvas, context: gl});
    R.ratio = R.best = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(R.ratio);
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fail(); });
    R.renderer = renderer; R.canvas = canvas;
    wirePointer(canvas);
    return true;
  } catch (e) { console.warn('3D art disabled:', e.message); R.why = e.message; R.failed = true; return false; }
}

function fail(why) {
  R.failed = true; R.why = R.why || why || 'the graphics context was lost'; stop();
  if (R.host) R.host.classList.remove('has-3d');
  if (R.canvas) R.canvas.remove();
  R.kind = null; R.scene = null; R.host = null;
  // let the game swap in the films of the same scenes
  setTimeout(() => window.dispatchEvent(new CustomEvent('mg3d-failed')), 0);
}
function safeDraw(t, dt) {
  try { draw(t, dt); return true; } catch (e) { console.warn('3D art stopped:', e); fail('rendering failed: ' + e.message); return false; }
}

function sceneFor(kind) {
  if (R.scenes[kind]) return R.scenes[kind];
  const sc = kind === 'lab' ? new LabScene(R.renderer, R.data) : kind === 'orbit' ? new OrbitScene(R.renderer, R.media || {}) : kind === 'hall' ? new HallScene(R.renderer, R.data, R.hall) : new FinaleScene(R.renderer, R.data);
  const extra = kind === 'finale' || kind === 'hall' ? [sc.holoPass = new HoloPass(sc.scene, sc.camera, 1, 0.5)] : [];
  // the salvage workers in the hall keep their own colours, and the layer costs nothing while no one is standing there
  if (kind === 'hall') { sc.holoPass.uniforms.uHue.value = 1; sc.holoPass.enabled = false; }
  const look = {lab: {bloom: 0.3, radius: 0.42, threshold: 1.55, vignette: 0.5}, orbit: {bloom: 0.62, radius: 0.55, threshold: 0.7, vignette: 0.45, grain: 0.022},
    finale: {bloom: 0.7, radius: 0.65, threshold: 0.95, vignette: 0.6, extra}, hall: {bloom: 0.26, radius: 0.45, threshold: 1.45, vignette: 0.36, grain: 0.025, extra}}[kind];
  R.posts[kind] = makePost(R.renderer, sc.scene, sc.camera, look);
  // the hall paints its walls and papers once the page's marble and fonts are in; redraw then if nothing is running
  if (kind === 'hall') sc.onReady = () => { if (R.scene === sc && !R.raf && !R.failed) safeDraw(R.still ?? sc.stillTime, 1 / 30); };
  if (kind === 'orbit') {
    // no fade for stills, films or reduced motion; redraw once the imagery arrives if the loop is not running
    sc.instantFade = R.frozen || reduced();
    sc.onReady = () => { if (R.scene === sc && !R.raf && !R.failed) safeDraw(R.still ?? sc.stillTime, 1 / 30); };
  }
  R.scenes[kind] = sc;
  return sc;
}

// The share of the canvas width that the page's text covers, from the left. The page marks that text with
// data-mg3d-cover. 0 when the text sits above or below the picture; null when the page marks none (stills, films).
function coverInset() {
  const el = R.host && R.host.querySelector('[data-mg3d-cover]');
  if (!el) return null;
  const c = R.canvas.getBoundingClientRect(), r = el.getBoundingClientRect();
  if (!c.width || r.bottom <= c.top + 1 || r.top >= c.bottom - 1 || r.left >= c.right) return 0;
  return Math.round(Math.min(0.6, Math.max(0, (r.right + 24 - c.left) / c.width)) * 1000) / 1000;
}

// The share of the canvas height that cards marked data-mg3d-foot cover, from below.
function coverFoot() {
  const el = R.host && R.host.querySelector('[data-mg3d-foot]');
  if (!el) return 0;
  const c = R.canvas.getBoundingClientRect(), r = el.getBoundingClientRect();
  if (!c.height || !r.height || r.top >= c.bottom - 1) return 0;
  return Math.round(Math.min(0.62, Math.max(0, (c.bottom - r.top) / c.height)) * 1000) / 1000;
}

function size() {
  if (!R.host || !R.scene) return;
  const cw = R.canvas.clientWidth, ch = R.canvas.clientHeight;
  if (!cw || !ch) return;
  const w = Math.max(2, cw), h = Math.max(2, ch), inset = coverInset(), foot = coverFoot();
  if (R.w === w && R.h === h && R.inset === inset && R.foot === foot && R.sizedKind === R.kind) return;
  R.w = w; R.h = h; R.inset = inset; R.foot = foot; R.sizedKind = R.kind;
  R.renderer.setPixelRatio(R.ratio);
  R.renderer.setSize(w, h, false);
  R.scene.resize(w, h, inset, foot);
  R.posts[R.kind].setSize();
}

function draw(t, dt, skipUpdate) {
  const sc = R.scene; if (!sc) return;
  if (!skipUpdate) sc.update(t, dt);
  if (sc.beforeRender) sc.beforeRender(R.renderer);
  const post = R.posts[R.kind];
  if (post.bloomBase == null) post.bloomBase = post.bloom.strength;
  post.bloom.strength = post.bloomBase * (sc.bloomScale ?? 1);
  if (sc.holoPass && R.kind === 'hall') sc.holoPass.enabled = (sc.shift.holoK || 0) > 0;
  if (sc.holoPass) { sc.holoPass.uniforms.uTime.value = t; sc.holoPass.uniforms.uGlitch.value = (R.kind === 'hall' ? sc.shift.glitch : sc.glitch) || 0; sc.holoPass.uniforms.uK.value = sc.holoK ?? 1; }
  R.posts[R.kind].render(t);
  if (sc.anchor && R.host) place(sc);
  if (sc.anchors && R.host) pin(sc);
  if (R.onDraw) R.onDraw(t);
}

// Keeps the "Recorded 2077" stamp under the projector.
function place(sc) {
  const v = sc.anchor().project(sc.camera), x = (v.x * 0.5 + 0.5) * R.w, y = (-v.y * 0.5 + 0.5) * R.h;
  const k = `${Math.round(x)},${Math.round(y)}`;
  if (k !== R.anchorKey) { R.anchorKey = k; R.host.style.setProperty('--ax', `${x.toFixed(0)}px`); R.host.style.setProperty('--ay', `${y.toFixed(0)}px`); }
}

// Pins the hall's scanner tabs to their pieces: each [data-anchor] in the host gets --x and --y in CSS pixels, and
// data-off when its piece is out of the frame. The host carries the scene's phase (intro, rest or focus).
function pin(sc) {
  const A = sc.anchors(), v = new THREE.Vector3();
  for (const el of R.host.querySelectorAll('[data-anchor]')) {
    const p = A[el.dataset.anchor]; if (!p) continue;
    v.copy(p).project(sc.camera);
    const x = (v.x * 0.5 + 0.5) * R.w, y = (-v.y * 0.5 + 0.5) * R.h, off = v.z > 1 || x < -40 || x > R.w + 40 || y < -40 || y > R.h + 40;
    el.style.setProperty('--x', `${x.toFixed(1)}px`); el.style.setProperty('--y', `${y.toFixed(1)}px`);
    if (off !== (el.dataset.off === '1')) el.dataset.off = off ? '1' : '0';
  }
  if (sc.phase !== R.phase || R.host.dataset.phase !== sc.phase) {
    const was = R.phase; R.phase = sc.phase; R.host.dataset.phase = sc.phase;
    if (was) window.dispatchEvent(new CustomEvent('mg3d-phase', {detail: {kind: R.kind, phase: sc.phase, was}}));
  }
}

// A computer that cannot keep up gets a picture with fewer pixels, one step at a time, and in the end one without the glow. This happens
// before the next picture is drawn, because a canvas is empty from the moment its size changes. The wait between two pictures counts as well
// as the drawing, because the graphics card works on after it. If the computer was only busy with something else, the pixels come back
function fine(gap) {
  R.slow = R.slow * 0.94 + Math.max(gap, R.cost * 2) * 0.06;
  if (++R.count < 90) return;
  const down = R.slow > 55, up = !down && R.slow < 36 && R.count > 1200 && R.ratio < R.best && R.tries > 0;
  if (!down && !up) return;
  if (down && R.ratio <= 0.8) R.posts[R.kind].bloom.enabled = false;
  else { if (up) R.tries--; R.ratio = down ? Math.max(0.75, R.ratio * 0.75) : Math.min(R.best, R.ratio / 0.75); R.w = 0; size(); }
  R.slow = 33; R.count = 0;
}

function frame(now) {
  R.raf = requestAnimationFrame(frame);
  if (!R.seen || document.hidden) { R.last = now; return; }
  const gap = now - R.last;
  if (gap < 1000 / 31) return;
  R.last = now;
  fine(gap);
  const dt = Math.min(0.1, gap / 1000), t = (now - R.t0) / 1000, a = performance.now();
  if (safeDraw(t, dt)) R.cost = performance.now() - a;
}

function start() { if (!R.raf && !R.frozen) { R.last = performance.now(); R.raf = requestAnimationFrame(frame); } }
function stop() { if (R.raf) cancelAnimationFrame(R.raf); R.raf = 0; }

function observe(host) {
  // a new size clears the canvas, so it is drawn again at once, also while the loop runs and the page animates the size
  if (!R.ro) R.ro = new ResizeObserver(() => { const w = R.w, h = R.h; size(); if (!R.scene) return; if (!R.raf) draw(R.still ?? 0, 0); else if (w && (R.w !== w || R.h !== h)) draw((performance.now() - R.t0) / 1000, 0); });
  if (!R.io) R.io = new IntersectionObserver(es => { for (const e of es) R.seen = e.isIntersecting; });
  R.ro.disconnect(); R.io.disconnect(); R.ro.observe(host); R.io.observe(host);
}

// kind: 'lab' or 'finale'. host: the element the canvas fills. state: scene state from the game.
function attach(kind, host, state = {}) {
  if (state.data) R.data = state.data;
  if (state.media) R.media = state.media;
  if (state.hall) R.hall = state.hall;
  if (!init()) return false;
  let sc;
  try { sc = sceneFor(kind); } catch (e) { console.warn('3D art disabled:', e); fail('a scene failed to build: ' + e.message); return false; }
  const entering = R.kind !== kind;
  R.kind = kind; R.scene = sc; R.host = host;
  if (entering) { R.t0 = performance.now(); R.w = R.count = 0; R.phase = null; if (sc.enter) sc.enter(); }
  sc.setState(Object.assign({instant: entering, reduced: reduced()}, state));
  if (R.canvas.parentNode !== host) host.appendChild(R.canvas);
  host.classList.add('has-3d');
  observe(host); size();
  // the page was rebuilt: pin the hall's tabs at once rather than on the next frame
  if (sc.anchors && R.w) pin(sc);
  if (reduced()) { stop(); R.still = sc.stillTime ?? 0; if (!safeDraw(R.still, 1 / 30)) return false; }
  else { if (entering && !safeDraw(0, 0)) return false; start(); }
  return true;
}

function detach() { stop(); R.kind = null; R.scene = null; R.host = null; R.phase = null; if (R.ro) R.ro.disconnect(); if (R.io) R.io.disconnect(); }

// Pointer: the laboratory lets players pick a capsule, turn its molecule and look closer.
function wirePointer(canvas) {
  let drag = null;
  const ndc = e => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1]; };
  const live = () => R.scene && R.scene.pointer && !R.failed;
  let press = null;
  const hall = () => R.kind === 'hall';
  canvas.addEventListener('pointermove', e => {
    if (!live() || drag) return;
    const j = R.scene.pointer('hover', ndc(e));
    canvas.style.cursor = j >= 0 ? (hall() ? 'pointer' : 'grab') : '';
    if (!R.raf && R.scene) draw(R.still ?? 0, 0);
  });
  canvas.addEventListener('pointerleave', () => { if (live() && !drag) R.scene.pointer('hover', null); });
  canvas.addEventListener('pointerdown', e => {
    if (!live() || e.button > 0) return;
    if (hall()) { press = {j: R.scene.pointer('down', ndc(e)), x: e.clientX, y: e.clientY}; return; }
    const j = R.scene.pointer('down', ndc(e));
    if (j < 0) return;
    e.preventDefault();
    drag = {j, x: e.clientX, y: e.clientY, moved: 0, t: performance.now()};
    canvas.style.cursor = 'grabbing';
    window.dispatchEvent(new CustomEvent('mg3d-select', {detail: j}));
  });
  window.addEventListener('pointermove', e => {
    if (!drag || !live()) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, now = performance.now();
    drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
    R.scene.pointer('drag', null, {dx, dy, dt: Math.max(1, now - drag.t) / 1000}); drag.t = now;
    if (!R.raf && R.scene) draw(R.still ?? 0, 0);
  });
  // in the hall a click picks a piece, and a click on nothing steps back from a close look
  window.addEventListener('pointerup', e => {
    if (!press || !live() || !hall()) { press = null; return; }
    const moved = Math.abs(e.clientX - press.x) + Math.abs(e.clientY - press.y), j = press.j; press = null;
    if (moved > 8 || R.scene.introT != null) return;
    if (j >= 0) window.dispatchEvent(new CustomEvent('mg3d-piece', {detail: PICKS[j]}));
    else if (R.scene.state.focus) window.dispatchEvent(new CustomEvent('mg3d-piece', {detail: null}));
  });
  const end = () => {
    if (!drag) return;
    if (live()) R.scene.pointer(drag.moved < 6 ? 'click' : 'up', null, {j: drag.j});
    drag = null; canvas.style.cursor = '';
  };
  window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && live()) R.scene.pointer('escape'); });
}

window.MG3D = {
  get ok() { return init(); },
  get active() { return R.kind; },
  // For the inspector: whether the scenes run live, and why not if they do not.
  status() { if (R.renderer && !R.failed) return 'live 3D (WebGL 2)'; return 'films, ' + (R.why || 'not started yet'); },
  attach, detach,
  // the archive's scroll under the terminal, drawn by its own small renderer
  scroll: SCROLL,
  cue(name) { if (R.scene && R.scene.cue) { R.scene.cue(name); if (R.scene.anchors && R.host && R.w) pin(R.scene); } start(); },
  // values the page animates itself, so its numbers and the picture never disagree: the dial's needle and the chance
  feed(o) { if (R.scene && R.scene.feed) R.scene.feed(o); if (!R.raf && R.scene && !R.failed) safeDraw(R.still ?? R.scene.stillTime ?? 0, 0); },
  debug: {
    freeze() { R.frozen = true; stop(); },
    renderAt(t, dt = 1 / 30, steps = 1) { if (!R.scene) return false; for (let i = steps - 1; i >= 1; i--) R.scene.update(t - i * dt, dt); R.scene.forceCube = true; draw(t, dt); return true; },
    scene: () => R.scene, post: () => R.posts[R.kind],
    // slide the orbit picture sideways (a share of the width), for stills that leave room for text
    frameShift(x) { if (R.scene) { R.scene.shift = x; R.w = 0; size(); } },
    // film a frame straight from the canvas (same task as the render, so the buffer is still there)
    capture(t, dt = 1 / 30, steps = 1, type = 'image/jpeg', q = 0.92) { if (!this.renderAt(t, dt, steps)) return null; return R.canvas.toDataURL(type, q); },
    grain(v) { const p = R.posts[R.kind]; if (p) p.grade.uniforms.uGrain.value = v; },
    thumbs(w, h) { return renderThumbs(R.data, w, h); },
    // left and right edges of each capsule on the canvas, in CSS pixels
    // the hall's pieces on the canvas, in CSS pixels, and where the way in has got to
    hallOnScreen() {
      const sc = R.scene; if (!sc || !sc.pieces) return null;
      const out = {}, v = new THREE.Vector3();
      for (const k of PIECES) { v.copy(sc.pieces[k].centre).project(sc.camera); out[k] = [Math.round((v.x * 0.5 + 0.5) * R.w), Math.round((-v.y * 0.5 + 0.5) * R.h)]; }
      return {pieces: out, phase: sc.phase, intro: sc.introT, focus: sc.state.focus};
    },
    // where each hall tab is pinned, as a share of the canvas: the films' stills carry these
    hallPins() {
      const sc = R.scene; if (!sc || !sc.anchors) return null;
      const out = {}, A = sc.anchors(), v = new THREE.Vector3();
      for (const k of PIECES) { v.copy(A[k]).project(sc.camera); out[k] = [+(v.x * 0.5 + 0.5).toFixed(4), +(-v.y * 0.5 + 0.5).toFixed(4)]; }
      return out;
    },
    capsulesOnScreen() {
      const sc = R.scene; if (!sc || !sc.caps) return null;
      return sc.caps.map(c => [-0.12, 0.12].map(dx => { const v = c.hit.position.clone(); v.x += dx; v.project(sc.camera); return Math.round((v.x * 0.5 + 0.5) * R.w); }));
    },
    info: () => R.renderer ? {kind: R.kind, w: R.w, h: R.h, inset: R.inset, ratio: R.ratio, calls: R.renderer.info.render.calls, tris: R.renderer.info.render.triangles} : null
  }
};
