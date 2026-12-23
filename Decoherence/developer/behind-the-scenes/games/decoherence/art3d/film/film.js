// The opening film, 60 seconds at 24 pictures a second. It is played in the same room as the game, with the same objects, and it
// ends on the camera place where the game begins. SHOTS holds the cuts. make_film.py asks for one picture after another.
import * as THREE from 'three';
import { makePost, clamp01, easeInOut, smooth } from '../src/core.js';
import { LabScene, PLACES } from '../src/lab.js';
import { FerryScene } from '../src/ferry.js';
import { buildCarrier, materials } from '../src/instruments.js';
import { hand, writingHand, pencil, cloth, POSE } from '../src/people.js';

const TOP = 0.76, V = (x, y, z) => new THREE.Vector3(x, y, z), at = (t, a, b) => easeInOut(clamp01((t - a) / (b - a)));
// a camera that goes from one place to the next, easing out of each and into the other
const path = (t, keys) => { let i = 0; while (i < keys.length - 2 && t > keys[i + 1].t) i++; const a = keys[i], b = keys[i + 1], u = at(t, a.t, b.t), m = (p, q) => p.map((v, k) => v + (q[k] - v) * u); return {pos: m(a.pos, b.pos), look: m(a.look, b.look), fov: a.fov + (b.fov - a.fov) * u}; };
const desk = () => { const P = PLACES.desk, d = V(...P.pos).distanceTo(V(...P.look)); return {pos: P.pos, look: P.look, fov: 2 * Math.atan(Math.max(P.h / 2, P.w / 2 / (16 / 9)) / d) * 180 / Math.PI}; };
const CLEAN = [1, 0.96, 0.92, 0.89, 0.86], WEAK = [1, 0.61, 0.37, 0.22, 0.14];
export const CUTS = [0, 6, 14, 22, 31, 41, 51, 60];

const F = {};
function init() {
  const c = F.canvas = document.createElement('canvas'), r = F.renderer = new THREE.WebGLRenderer({canvas: c, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true}); r.setPixelRatio(1); r.setSize(1920, 1080, false); r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; document.body.append(c);
  F.out = document.createElement('canvas'); F.out.width = 1920; F.out.height = 1080; F.g = F.out.getContext('2d');
}
const LOOK = {lab: {bloom: 0.32, radius: 0.5, threshold: 1.25, vignette: 0.42, grain: 0.022}, ferry: {bloom: 0.34, radius: 0.55, threshold: 1.1, vignette: 0.45, grain: 0.024}};
function scene(kind) { if (F[kind]) return F[kind]; const s = F[kind] = kind === 'ferry' ? new FerryScene(F.renderer) : new LabScene(F.renderer); s.stiff = true; s.resize(1920, 1080, 0); const p = F[kind + 'Post'] = makePost(F.renderer, s.scene, s.camera, LOOK[kind]); p.setSize(1920, 1080); if (kind === 'lab') props(s); return s; }

// yesterday's bench: the carrier, Nok's two hands and her pencil
function props(s) {
  const M = s.M, env = s.env, mats = {glove: new THREE.MeshPhysicalMaterial({color: 0x7FA6B4, roughness: 0.5, clearcoat: 0.15, envMap: env, envMapIntensity: 0.45}), sleeve: cloth(0xA8792C, {rough: 0.78, bump: 0.9, sheen: 0.15})};
  const g = F.props = new THREE.Group(); s.scene.add(g); const c = F.carrier = buildCarrier(M, env); c.group.position.set(-0.24, TOP, 0.2); c.group.rotation.y = 0.04; g.add(c.group); c.write({words: ''}); c.label.material.color.set(0x8d8d88);
  F.leaf = s.notebook.group.children.find(m => m.material && m.material.map); F.leaf.material = F.leaf.material.clone();   // paper close to the lamp is toned down, so the pencil can be read
  F.right = hand({...POSE.press, elbow: [0.10, 0.03, 0.36]}, mats); F.left = hand({...POSE.rest, mirror: true, elbow: [0.10, 0.03, 0.36]}, mats); F.pen = writingHand({...mats, glove: new THREE.MeshPhysicalMaterial({color: 0x9a6a4a, roughness: 0.56, envMap: env, envMapIntensity: 0.4})}, pencil(0x24506b)); F.flat = hand({...POSE.rest, mirror: true, elbow: [0.10, 0.03, 0.36]}, {...mats, glove: F.pen.hand.children[0].material}); g.add(F.right, F.left, F.pen, F.flat);
  F.warm = new THREE.SpotLight('#FFE0B4', 7, 4, 0.8, 0.9, 1.7); F.warm.position.set(-1.0, 1.9, 0.9); F.warm.target.position.set(-0.35, TOP, 0.2); g.add(F.warm, F.warm.target);
}
// between two strokes the pencil travels, it does not jump
const tip = (n, k) => { for (const [a, b] of [[0.26, 0.31], [0.46, 0.54], [0.8, 0.85]]) if (k > a && k < b) { const p = n.at(a), q = n.at(b), u = easeInOut((k - a) / (b - a)); return {x: p.x + (q.x - p.x) * u, z: p.z + (q.z - p.z) * u, up: 1}; } return n.at(k); };
const put = (h, p, r) => { h.visible = true; h.position.set(...p); h.rotation.set(...r); };

// ---------- what stands before the camera at t ----------
function lab(t) {
  const s = scene('lab'), S = {place: 'desk', dawn: 0.05, ferry: 0.25, graph: {series: [{pts: WEAK, col: '#9CE0CF', name: 'X'}], all: 1}}; for (const h of [F.right, F.left, F.pen, F.flat]) h.visible = false; F.carrier.group.visible = false; F.warm.visible = false; F.warm.intensity = 5; F.leaf.material.color.set(0xffffff); s.notebook.group.position.set(-0.46, TOP, 0.24); s.notebook.group.rotation.y = 0.14; s.noticeAt = 1; s.notebook.set({arrows: 1, words: 1});
  if (t < 6) {   // the ferry crosses, then the pencil mark on the sill
    s.over = path(t, [{t: -0.6, pos: [-0.36, 1.42, -1.05], look: [-0.66, 1.26, -3.1], fov: 34}, {t: 2.4, pos: [-0.42, 1.40, -1.30], look: [-0.62, 1.22, -3.1], fov: 32}, {t: 6.4, pos: [-0.74, 1.215, -2.42], look: [-0.56, 1.03, -3.02], fov: 24}]); S.ferry = 0.10 + t * 0.075;
  } else if (t < 14) {   // six weekends: the lid comes down, and the latch is tried once more before she lets go
    F.carrier.group.visible = F.warm.visible = true; s.notebook.group.position.set(-0.66, TOP, 0.27); s.notebook.group.rotation.y = 0.22; s.notebook.set({arrows: 0, words: 1}); s.over = path(t, [{t: 6, pos: [-0.30, 1.21, 0.90], look: [-0.27, 0.845, 0.19], fov: 33}, {t: 14, pos: [-0.26, 1.17, 0.83], look: [-0.25, 0.835, 0.2], fov: 31}]);
    const open = 1 - at(t, 6.9, 9.4), a = -1.15 * open, c = F.carrier; c.lid.rotation.x = a; const press = at(t, 9.9, 10.5) * (1 - at(t, 10.9, 11.4)) + at(t, 11.8, 12.2) * (1 - at(t, 12.5, 12.9)); c.latch.rotation.x = -0.9 * (1 - at(t, 9.9, 10.5));
    const z = 0.178, y = 0.045, yy = y * Math.cos(a) - z * Math.sin(a), zz = y * Math.sin(a) + z * Math.cos(a), low = at(t, 9.4, 10.2), e = V(0.06, 0.079 + yy, -0.085 + zz); c.group.updateMatrixWorld(true); c.group.localToWorld(e); put(F.right, [e.x + 0.015, e.y + 0.030 - 0.052 * low - 0.006 * press, e.z + 0.088 + 0.012 * low + 0.006 * press], [-0.12 + 0.25 * open + 0.1 * low, 0.22, 0.12]);
    const off = at(t, 13.0, 14.4); F.right.position.z += off * 0.05; F.right.position.y += off * 0.02; put(F.left, [-0.408, TOP + 0.133 + off * 0.012, 0.222 + off * 0.05], [0.1, -0.26, -0.10]); F.leaf.material.color.set(0x77746c); S.sphere = {mode: 'rest'};
  } else if (t < 22) {   // two neighbours, drawn side by side, and the book turned round to show them
    const k = clamp01((t - 14.8) / 4.6), turn = at(t, 20.2, 21.9), n = s.notebook, q = tip(n, k); n.group.position.set(-0.46, TOP, 0.24); n.group.rotation.y = 0.14 + turn * 0.42; n.set({arrows: k, words: 1}); F.leaf.material.color.set(0x8a8c8a); F.warm.visible = true; F.warm.intensity = 2.2; s.over = path(t, [{t: 14, pos: [-0.44, 1.18, 0.62], look: [-0.41, TOP, 0.215], fov: 30}, {t: 22, pos: [-0.42, 1.10, 0.53], look: [-0.40, TOP, 0.225], fov: 28}]);
    const p = V(q.x, 0.0135, q.z); n.group.updateMatrixWorld(true); n.group.localToWorld(p); const up = q.up || k >= 1 || t < 14.8 ? 1 : 0; F.lift = (F.lift ?? 1) + (up - (F.lift ?? 1)) * 0.3; const gone = at(t, 19.5, 20.6); put(F.pen, [p.x + gone * 0.10 + F.lift * 0.004, p.y + F.lift * 0.014 + gone * 0.05, p.z + gone * 0.10 + F.lift * 0.004], [0, 0, 0]);
    const h = V(-0.128, 0.034, 0.140); n.group.localToWorld(h); put(F.flat, [h.x, h.y, h.z], [0.12, -0.5 + turn * 0.3, 0.05]);
  } else if (t < 31) {   // two arrows become forty, and the workstation runs out of room
    S.work = t < 23.2 ? {pair: 1, grow: 0, warn: 0} : {grow: at(t, 23.2, 27.4), warn: at(t, 27.6, 28.3)}; s.over = path(t, [{t: 22, pos: [-1.44, 1.10, -0.92], look: [-1.60, 1.06, -1.72], fov: 30}, {t: 23, pos: [-1.43, 1.11, -0.86], look: [-1.59, 1.06, -1.72], fov: 31}, {t: 27, pos: [-1.18, 1.20, -0.36], look: [-1.40, 1.04, -1.66], fov: 34}, {t: 31.5, pos: [-1.10, 1.22, -0.26], look: [-1.36, 1.05, -1.66], fov: 34}]);
  } else if (t < 41) {   // past the rack to the closed refrigerator, and to a trace that will not hold
    const w = at(t, 37.2, 39.2); s.over = path(t, [{t: 31, pos: [1.55, 1.36, 0.15], look: [2.75, 1.16, -1.35], fov: 36}, {t: 32.6, pos: [1.46, 1.36, 0.25], look: [2.55, 1.16, -1.5], fov: 36}, {t: 34.4, pos: [1.24, 1.36, 0.50], look: [1.58, 1.20, -1.9], fov: 37}, {t: 37.6, pos: [1.38, 1.18, 1.04], look: [1.44, 0.955, 0.05], fov: 34}, {t: 41.5, pos: [1.40, 1.14, 0.92], look: [1.44, 0.955, 0.05], fov: 32}]);
    S.graph = {series: [...(w > 0 ? [{pts: CLEAN, faint: 1, col: '#9FB3BE', name: ''}] : []), {pts: CLEAN.map((v, i) => v + (WEAK[i] - v) * w), col: '#9CE0CF', name: 'X'}], title: w < 0.5 ? 'Saved trace, last week' : 'Live trace, 05:38', all: 1}; S.sphere = {mode: 'rest'}; S.flips = [0, 0, 0, 0, 0]; S.ports = [null, null, null, null, null];
  } else {   // back to the desk, where somebody is needed
    s.noticeAt = clamp01((t - 53.2) / 1.6); const d = desk(); s.over = path(t, [{t: 51, pos: [-0.98, 1.17, -0.78], look: [-1.02, 0.99, -1.6], fov: 26}, {t: 52, pos: [-0.94, 1.18, -0.68], look: [-0.98, 1.0, -1.6], fov: 27}, {t: 56.4, ...d}, {t: 61, ...d}]);
  }
  s.setState({...S, instant: true}); s.ferryAt = S.ferry; return s;
}
function ferry(t) {
  const s = scene('ferry'); s.setState({view: 'call', dawn: 0.32, words: ''}); s.over = path(t, [{t: 41, pos: [0.66, 1.50, 2.30], look: [0.22, 1.00, -0.5], fov: 34}, {t: 51.5, pos: [0.58, 1.46, 2.02], look: [0.20, 1.01, -0.5], fov: 33}]); s.look = -0.34 * (at(t, 43.2, 44.4) - at(t, 46.6, 47.8)); s.over.fov = s.over.fov; return s;
}

// ---------- one picture ----------
const say = (g, s, x, y, size, a, o = {}) => { if (a <= 0) return; g.save(); g.globalAlpha = a; g.font = `${o.w || 560} ${size}px Commissioner, sans-serif`; g.letterSpacing = `${o.space || 0}px`; g.textAlign = o.align || 'left'; g.fillStyle = '#F2F5F3'; g.shadowColor = 'rgba(4,8,11,.95)'; g.shadowBlur = o.blur ?? 18; g.fillText(s, x, y); if (o.blur !== 0) g.fillText(s, x, y); g.restore(); };
function frame(t, words) {
  if (!F.renderer) init(); const kind = t >= 41 && t < 51 ? 'ferry' : 'lab', s = kind === 'ferry' ? ferry(t) : lab(t), g = F.g; s.update(t, 1 / 24); if (s.beforeRender) s.beforeRender(F.renderer); if (kind === 'lab') { s.noticeAt = s.noticeAt; } F.renderer.toneMappingExposure = kind === 'ferry' ? 1.25 : 1.22; F[kind + 'Post'].render(t); g.globalAlpha = 1; g.drawImage(F.canvas, 0, 0, 1920, 1080);
  const dark = Math.max(1 - clamp01(t / 0.9), ...[6, 14, 41, 51].map(c => 0.0 * c)); if (dark > 0) { g.fillStyle = `rgba(5,9,12,${dark})`; g.fillRect(0, 0, 1920, 1080); }
  // where each recording comes from is written in the corner, as an archive would
  const tag = (a, b, w) => say(g, w, 72, 96, 30, clamp01((t - a - 0.4) / 0.5) * clamp01((b - t - 0.3) / 0.4)); tag(0, 6, words.place); tag(6, 14, words.tags[0]); tag(14, 22, words.tags[0]); tag(23.6, 31, words.tags[1]); tag(41, 51, words.tags[2]);
  const k = clamp01((t - 57) / 0.9); if (k > 0) { g.fillStyle = `rgba(7,13,19,${0.44 * k})`; g.fillRect(0, 0, 1920, 1080); say(g, words.title, 960, 520, 132, k, {align: 'center', w: 680, space: -2}); say(g, words.subtitle, 960, 596, 40, clamp01((t - 57.7) / 0.9), {align: 'center', w: 420}); } return F.out;
}
window.FILM = {CUTS, frame(t, words, q = 0.93) { return frame(t, words).toDataURL('image/jpeg', q); }, warm(t, n, words) { for (let i = n; i > 0; i--) frame(t, words); }};
