// Decoherence: real-time 3D art for the harbour laboratory and the ferry. One WebGL renderer and one canvas are kept for the
// whole session and moved between places on the page, because the game rebuilds its page on every change. Without WebGL, or with
// ?no3d, the page shows still pictures of the same places, and nothing that matters is missing.
import * as THREE from 'three';
import { makePost } from './core.js';
import { LabScene } from './lab.js';
import { FerryScene } from './ferry.js';

const P = new URLSearchParams(location.search);
const R = {renderer: null, canvas: null, failed: false, kind: null, host: null, scene: null, scenes: {}, posts: {}, raf: 0, t0: 0, last: 0, frozen: P.has('still3d'), seen: true, slow: 0, ratio: 1.5};
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const LOOK = {lab: {bloom: 0.32, radius: 0.5, threshold: 1.25, vignette: 0.42, grain: 0.022}, ferry: {bloom: 0.34, radius: 0.55, threshold: 1.1, vignette: 0.45, grain: 0.024}};
const EXPOSE = {lab: 1.22, ferry: 1.25};

function init() {
  if (R.failed || P.has('no3d')) { R.why = R.why || (P.has('no3d') ? 'turned off with ?no3d' : 'unavailable'); return false; }
  if (R.renderer) return true;
  try {
    const canvas = document.createElement('canvas'); canvas.className = 'dc3d-canvas'; canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl2', {antialias: false, alpha: false, powerPreference: 'high-performance'}); if (!gl) throw new Error('WebGL 2 is not available');
    const r = new THREE.WebGLRenderer({canvas, context: gl}); R.ratio = Math.min(window.devicePixelRatio || 1, 1.5); r.setPixelRatio(R.ratio); r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fail('the graphics context was lost'); }); R.renderer = r; R.canvas = canvas; wire(canvas); return true;
  } catch (e) { console.warn('3D art disabled:', e.message); R.why = e.message; R.failed = true; return false; }
}
// The clock, the entries and the evidence belong to the page, so losing the picture loses nothing else.
function fail(why) { R.failed = true; R.why = R.why || why; stop(); if (R.host) R.host.classList.remove('has-3d'); if (R.canvas) R.canvas.remove(); R.kind = R.scene = R.host = null; setTimeout(() => window.dispatchEvent(new CustomEvent('dc3d-failed')), 0); }
const safe = (t, dt) => { try { draw(t, dt); return true; } catch (e) { console.warn('3D art stopped:', e); fail('rendering failed: ' + e.message); return false; } };
function sceneFor(kind) { if (!R.scenes[kind]) { const s = R.scenes[kind] = kind === 'ferry' ? new FerryScene(R.renderer) : new LabScene(R.renderer); R.posts[kind] = makePost(R.renderer, s.scene, s.camera, LOOK[kind]); } return R.scenes[kind]; }

// The share of the picture that the page's own text covers, from the left. The page marks that text with data-cover.
function cover() { const el = R.host && (R.host.parentNode || R.host).querySelector('[data-cover]'); if (!el) return 0; const c = R.canvas.getBoundingClientRect(), r = el.getBoundingClientRect(); if (!c.width || !r.width || r.bottom <= c.top + 1 || r.top >= c.bottom - 1 || r.right > c.right - c.width * 0.3) return 0; return Math.round(Math.min(0.6, Math.max(0, (r.right + 16 - c.left) / c.width)) * 1000) / 1000; }
function size() { if (!R.host || !R.scene) return; const w = R.canvas.clientWidth, h = R.canvas.clientHeight; if (!w || !h) return; const i = cover(); if (R.w === w && R.h === h && R.inset === i && R.sized === R.kind) return; R.w = w; R.h = h; R.inset = i; R.sized = R.kind; R.renderer.setPixelRatio(R.ratio); R.renderer.setSize(w, h, false); R.scene.resize(w, h, i); R.posts[R.kind].setSize(w, h); }
function draw(t, dt) { const s = R.scene; if (!s) return; s.update(t, dt); if (s.beforeRender) s.beforeRender(R.renderer); R.renderer.toneMappingExposure = EXPOSE[R.kind]; R.posts[R.kind].render(t); if (s.phase && s.phase !== R.phase) { R.phase = s.phase; window.dispatchEvent(new CustomEvent('dc3d-phase', {detail: {kind: R.kind, phase: s.phase, at: s.at}})); } }
function frame(now) {
  R.raf = requestAnimationFrame(frame); if (!R.seen || document.hidden) { R.last = now; return; } const gap = now - R.last; if (gap < 1000 / 31) return; R.last = now; const a = performance.now(); if (!safe((now - R.t0) / 1000, Math.min(0.1, gap / 1000))) return;
  // weaker machines stay smooth: first the resolution goes down, then the glow is switched off
  const cost = performance.now() - a; R.slow = cost > 28 ? R.slow + 1 : Math.max(0, R.slow - 1); if (R.slow > 45) { R.slow = 0; if (R.ratio > 0.8) { R.ratio = Math.max(0.75, R.ratio * 0.75); R.w = 0; size(); } else R.posts[R.kind].bloom.enabled = false; }
}
const start = () => { if (!R.raf && !R.frozen) { R.last = performance.now(); R.raf = requestAnimationFrame(frame); } }, stop = () => { if (R.raf) cancelAnimationFrame(R.raf); R.raf = 0; };
const time = () => (performance.now() - R.t0) / 1000, still = () => R.still ?? (R.scene && R.scene.stillTime) ?? 0;
function observe(host) {
  if (!R.ro) { R.ro = new ResizeObserver(() => { const w = R.w, h = R.h; size(); if (!R.scene) return; if (!R.raf) safe(still(), 0); else if (w && (R.w !== w || R.h !== h)) safe(time(), 0); }); R.io = new IntersectionObserver(es => { for (const e of es) R.seen = e.isIntersecting; }); }
  R.ro.disconnect(); R.io.disconnect(); R.ro.observe(host); R.io.observe(host);
}
function attach(kind, host, state = {}) {
  if (!init()) return false; let s; try { s = sceneFor(kind); } catch (e) { console.warn('3D art disabled:', e); fail('a scene failed to build: ' + e.message); return false; }
  const entering = R.kind !== kind; R.kind = kind; R.scene = s; R.host = host; if (entering) { R.t0 = performance.now(); R.w = 0; R.phase = null; if (s.enter) s.enter(); }
  s.setState({reduced: reduced(), ...state, instant: entering || !!state.instant || reduced() || R.frozen}); if (R.canvas.parentNode !== host) host.prepend(R.canvas); host.classList.add('has-3d'); observe(host); size();
  if (reduced() || R.frozen) { stop(); if (!safe(still(), 1 / 30)) return false; } else { if (entering && !safe(0, 0)) return false; start(); } return true;
}
function detach() { stop(); R.kind = R.scene = R.host = null; R.phase = null; if (R.ro) { R.ro.disconnect(); R.io.disconnect(); } }
function wire(c) { const at = e => { const r = c.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1]; }, live = () => R.scene && R.scene.pointer && !R.failed; c.addEventListener('pointermove', e => { if (live()) c.style.cursor = R.scene.pointer('hover', at(e)) >= 0 ? 'pointer' : ''; }); c.addEventListener('click', e => { if (!live()) return; const i = R.scene.pointer('click', at(e)); if (i >= 0) window.dispatchEvent(new CustomEvent('dc3d-lever', {detail: i})); }); }

window.DC3D = {
  get ok() { return init(); }, get active() { return R.kind; }, status: () => (R.renderer && !R.failed ? 'live 3D (WebGL 2)' : 'still pictures, ' + (R.why || 'not started yet')), attach, detach,
  set(state) { if (!R.scene) return; R.scene.setState({...state, instant: !!state.instant || reduced() || R.frozen}); if (!R.raf && !R.failed) safe(still(), 0); }, cue(n) { if (R.scene && R.scene.cue) R.scene.cue(n); },
  // builds the scenes before they are needed, so that the first look at them does not wait
  warm(kind) { try { if (init()) { const s = sceneFor(kind); R.renderer.compile(s.scene, s.camera); } } catch (e) { console.warn(e); } },
  debug: {
    THREE, lose() { const x = R.renderer && R.renderer.getContext().getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }, scene: k => (k ? sceneFor(k) : R.scene), post: () => R.posts[R.kind], renderer: () => R.renderer,
    renderAt(t, dt = 1 / 30, steps = 1) { if (!R.scene) return false; for (let i = steps - 1; i >= 1; i--) R.scene.update(t - i * dt, dt); draw(t, dt); return true; },
    capture(t, dt = 1 / 30, steps = 1, type = 'image/jpeg', q = 0.9) { return this.renderAt(t, dt, steps) ? R.canvas.toDataURL(type, q) : null; },
    // where each lever is on the screen, in CSS pixels, for the tests
    levers() { const s = R.scene, v = new THREE.Vector3(), r = R.canvas.getBoundingClientRect(); return s.bridge.levers.map(l => { l.hit.getWorldPosition(v).project(s.camera); return [r.left + (v.x * 0.5 + 0.5) * r.width, r.top + (-v.y * 0.5 + 0.5) * r.height]; }); },
    info: () => (R.renderer ? {kind: R.kind, w: R.w, h: R.h, inset: R.inset, ratio: R.ratio, calls: R.renderer.info.render.calls, tris: R.renderer.info.render.triangles, slow: R.slow} : null)
  }
};
