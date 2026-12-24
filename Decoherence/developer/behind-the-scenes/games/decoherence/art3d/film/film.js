// The film for the briefing slides: sixty seconds at 24 pictures a second, with its words in the picture. It is played in
// the rooms of the game, with the same objects and the same light, and it ends where the crew will sit. People are seen only as a
// pair of hands or one close face, cut together with what that person sees. SHOTS holds the cuts. make_film.py asks for one picture
// after another, and words.json holds every word.
import * as THREE from 'three';
import { makePost, clamp01, easeInOut, smooth, LOOK as GAME, EXPOSE as OPEN } from '../src/core.js';
import { whenSettled } from '../src/models.js';
import { LabScene, PLACES } from '../src/lab.js';
import { FerryScene } from '../src/ferry.js';
import { buildCarrier, rbox, LEAF } from '../src/instruments.js';
import { buildHand, holdPencil, mix, POSE } from '../src/people.js';

const TOP = 0.76, W = 1920, H = 1080, V = (x, y, z) => new THREE.Vector3(x, y, z), at = (t, a, b) => easeInOut(clamp01((t - a) / (b - a)));
// a camera that goes from one place to the next, easing out of each and into the other
const path = (t, keys) => { let i = 0; while (i < keys.length - 2 && t > keys[i + 1].t) i++; const a = keys[i], b = keys[i + 1], u = at(t, a.t, b.t), m = (p, q) => p.map((v, k) => v + (q[k] - v) * u); return {pos: m(a.pos, b.pos), look: m(a.look, b.look), fov: a.fov + (b.fov - a.fov) * u}; };
const stand = name => { const P = PLACES[name], d = V(...P.pos).distanceTo(V(...P.look)); return {pos: P.pos, look: P.look, fov: 2 * Math.atan(Math.max(P.h / 2, P.w / 2 / (W / H)) / d) * 180 / Math.PI}; };
const CLEAN = [1, 0.96, 0.92, 0.89, 0.86], WEAK = [1, 0.61, 0.37, 0.22, 0.14];

const F = {post: {}};
const LOOK = {...GAME, message: {...GAME.ferry, bloom: 0.30, threshold: 1.0, vignette: 0.46}}, EXPOSE = {...OPEN, message: 1.15};
function init() {
  const c = F.canvas = document.createElement('canvas'), r = F.renderer = new THREE.WebGLRenderer({canvas: c, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true}); r.setPixelRatio(1); r.setSize(W * 4 / 3, H * 4 / 3, false); r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  F.out = document.createElement('canvas'); F.out.width = W; F.out.height = H; F.g = F.out.getContext('2d'); F.g.imageSmoothingQuality = 'high';
  F.lab = new LabScene(r); F.ferry = new FerryScene(r); for (const k of ['lab', 'ferry']) { F[k].stiff = true; F[k].resize(W * 4 / 3, H * 4 / 3, 0); lens(k, F[k].scene, F[k].camera); } F.cam = new THREE.PerspectiveCamera(17, W / H, 0.05, 20); lens('message', F.lab.message.scene, F.cam); props(F.lab); document.body.append(F.out);
  return new Promise(ok => whenSettled(async () => { await F.lab.finish(r); await F.ferry.finish(r); near(F.lab.message); F.case.lid.traverse(m => { if (m.material && m.material.name === 'medical_box') F.tin = m.material = m.material.clone(); }); ok(true); }));
}
// Imani fills the picture here, so what shone on the small screen is turned down: her glasses, and the lamps behind her
const near = m => m.scene.traverse(q => { if (q.isSprite) { q.material.color.multiplyScalar(0.55); q.scale.multiplyScalar(0.8); } else if (q.material && q.material.name === 'glasses') { q.material.color.multiplyScalar(0.38); q.material.envMapIntensity = 0.7; } else if (q.material && q.material.name === 'cornea') q.material.envMapIntensity = 0.16; else if (q.isDirectionalLight && q.position.x < 0) q.intensity = 3.5; });
const lens = (k, scene, cam) => { const p = F.post[k] = makePost(F.renderer, scene, cam, LOOK[k]); p.setSize(W * 4 / 3, H * 4 / 3); };

// ---------- yesterday's bench: the case with the film in it, and Nok's hands ----------
function props(s) {
  const env = s.env, g = F.props = new THREE.Group(), coat = {sleeve: '#B9822C', cloth: {rough: 0.6}}; s.scene.add(g);
  const c = F.case = buildCarrier(s.M, env); c.group.position.set(-0.03, TOP, 0.16); c.group.rotation.y = -0.05; c.write({words: ''}); c.label.material.color.set(0x9c9c96); g.add(c.group);
  // the film on its square of glass, in a holder on the blue felt. It is so thin that it takes its colour from the light, like a soap bubble.
  const holder = rbox(0.064, 0.007, 0.064, 0.002, new THREE.MeshStandardMaterial({color: 0xE4E6E1, roughness: 0.55, envMap: env, envMapIntensity: 0.5}), [0, 0.0165, 0.008]), film = F.film = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.0012, 0.044), new THREE.MeshPhysicalMaterial({color: 0x2b333c, metalness: 0.4, roughness: 0.16, envMap: env, envMapIntensity: 1.6, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0xffffff, emissiveMap: bubble(), emissiveIntensity: 0.42})); film.position.set(0, 0.0208, 0.008); c.group.add(holder, film);
  F.right = buildHand(env, {wear: 'glove', pose: POSE.steady, ...coat}); F.left = buildHand(env, {wear: 'glove', mirror: true, pose: POSE.steady, ...coat}); F.pen = buildHand(env, {wear: 'bare', pose: POSE.write, ...coat}); F.nib = holdPencil(F.pen, env); F.flat = buildHand(env, {wear: 'bare', mirror: true, pose: POSE.steady, ...coat}); g.add(F.right.group, F.left.group, F.pen.group, F.flat.group);
  const w = F.warm = new THREE.SpotLight('#FFE0B4', 2, 4, 0.7, 0.9, 1.7); w.position.set(-0.75, 1.75, 0.55); w.target.position.set(-0.15, TOP, 0.18); w.castShadow = true; w.shadow.mapSize.set(2048, 2048); w.shadow.bias = -0.0006; w.shadow.normalBias = 0.008; w.shadow.radius = 5; g.add(w, w.target);
}
// the colours of a soap bubble: bands that bend a little, as they do on any film thinner than light is long
function bubble() {
  const c = document.createElement('canvas'), n = 256, g = c.getContext('2d'), d = g.createImageData(n, n); c.width = c.height = n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, thick = 250 + 190 * (0.62 * u + 0.46 * v + 0.10 * Math.sin(5 * v + 2.4 * u) + 0.06 * Math.sin(9 * u - 3 * v)), k = l => { const p = Math.sin(2 * Math.PI * 1.45 * thick / l); return p * p; }, i = (y * n + x) * 4; const C = [k(640), 0.86 * k(545), k(455)], grey = (C[0] + C[1] + C[2]) / 3; C.forEach((q, j) => { d.data[i + j] = 40 + 165 * (0.55 * q + 0.45 * grey); }); d.data[i + 3] = 255; }
  c.width = c.height = n; g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// puts a hand so that the pads of the named fingers touch a point
const tips = (h, list) => { h.group.updateWorldMatrix(true, true); const s = V(0, 0, 0); for (const i of list) s.add(h.group.worldToLocal(h.bone(`finger${i}-3`).localToWorld(V(0, 0, -0.018)))); return s.multiplyScalar(1 / list.length); };
const reach = (h, p, rot, list = [2, 3, 4]) => { h.group.visible = true; h.group.rotation.set(...rot, 'YXZ'); h.group.position.copy(p).sub(tips(h, list).applyEuler(h.group.rotation)); };
const bent = (pose, by) => ({...pose, bend: pose.bend.map((b, i) => (i ? [b[0] + by, b[1], b[2]] : b))});
const PAGE = {w: 0.1374, h: 0.1863}, onPage = (n, x, y) => ({x: n.leaf.position.x + (x / 900 - 0.5) * PAGE.w, z: n.leaf.position.z + (y / 1220 - 0.5) * PAGE.h});
const wide = s => { const g = F.g; g.save(); g.font = '600 112px Caveat'; const w = g.measureText(s).width; g.restore(); return w; };

// the bench by night, with nothing on it that belongs to yesterday
function bench(over) {
  const s = F.lab; s.setState({place: 'desk', dawn: 0.05, ferry: 0.25, hour: 0, recipe: 'up', prepared: false, isolated: false, lit: 0, strip: null, guess: {}, real: {}, flips: [0, 0, 0, 0, 0], ports: [null, null, null, null, null], scope: {}, sphere: {mode: 'rest'}, work: {grow: 1, warn: 1}, graph: {series: [{pts: WEAK, col: '#9CE0CF', name: 'X'}], lo: 0, all: 1}, ...over, instant: true}); s.ferryAt = s.state.ferry;
  F.props.visible = false; s.reader.group.visible = true; s.lampModel.children.forEach(m => { m.visible = true; }); s.notebook.leaf.material.color.set(LEAF); s.notebook.group.position.set(-0.46, TOP + 0.0022, 0.26); s.notebook.group.rotation.y = 0.10; s.notebook.set({arrows: 1, words: 1}); return s;
}

// ---------- the shots ----------
const PEN = [-0.42, 0.62, -0.62], PINCH = mix(POSE.steady, POSE.write, 0.62);
const SHOTS = [
  // the ferry crosses, and the camera comes down to the pencil mark on the sill
  {from: 0, to: 6, soft: 0, set(t) { const s = bench({ferry: 0.08 + t * 0.07}); s.over = path(t, [{t: -0.8, pos: [-0.30, 1.44, -0.95], look: [-0.62, 1.32, -3.1], fov: 36}, {t: 2.6, pos: [-0.40, 1.42, -1.25], look: [-0.62, 1.27, -3.1], fov: 33}, {t: 6.6, pos: [-0.76, 1.235, -2.40], look: [-0.57, 1.05, -3.02], fov: 25}]); return 'lab'; }},
  // one take: the lid comes down over the film, the gloves come off, and she draws
  {from: 6, to: 22, soft: 0.5, light: () => ({tubes: 0.42}), set(t) {
    const s = bench({}); F.props.visible = true; s.reader.group.visible = false; const n = s.notebook, c = F.case, N = V(-0.50, TOP + 0.0022, 0.25); n.group.position.copy(N); n.group.rotation.y = 0.12; n.leaf.material.color.set(0x9b9c98);
    s.over = path(t, [{t: 5.4, pos: [0.015, 1.10, 0.50], look: [-0.028, 0.783, 0.165], fov: 27}, {t: 6.6, pos: [0.015, 1.11, 0.51], look: [-0.028, 0.783, 0.165], fov: 27}, {t: 9.6, pos: [0.03, 1.27, 0.74], look: [-0.035, 0.80, 0.215], fov: 33}, {t: 12.6, pos: [0.02, 1.28, 0.76], look: [-0.045, 0.79, 0.225], fov: 33}, {t: 15.2, pos: [-0.44, 1.17, 0.64], look: [-0.415, TOP, 0.235], fov: 31}, {t: 22.6, pos: [-0.43, 1.12, 0.57], look: [-0.41, TOP, 0.235], fov: 29}]);
    // Her fingers leave the film, find the edge of the lid and bring it down. Then she presses it once more, to be sure.
    const open = 1 - at(t, 8.3, 10.3), c1 = at(t, 6.3, 8.2), off = at(t, 12.2, 13.5), test = at(t, 11.0, 11.3) * (1 - at(t, 11.45, 11.8)); c.lid.rotation.x = -0.98 * open; c.group.updateMatrixWorld(true); F.tin.envMapIntensity = 0.04 + 0.86 * (1 - open) ** 2;      // the bare rim of the open lid would mirror the lamps straight into the picture
    s.lampModel.children.forEach((m, i) => { m.visible = i < 2; });
    const laid = c.group.localToWorld(V(0.030, 0.034, 0.034)), edge = c.lid.localToWorld(V(0.050, 0.030, 0.168)), p = laid.lerp(edge, c1); p.add(V(0.03 * Math.sin(Math.PI * c1), 0.045 * Math.sin(Math.PI * c1) - 0.0015 * test, 0.02 * Math.sin(Math.PI * c1))).add(V(0.30 * off, 0.04 * off, 0.42 * off));
    F.right.pose(mix(PINCH, bent(POSE.steady, 54 * open), c1)); reach(F.right, p, [-0.30 + 0.26 * c1 - 0.12 * (1 - open), 0.62 + 0.42 * c1 - 0.50 * (1 - open), -0.08 - 0.10 * c1 * open]); const q = c.group.localToWorld(V(-0.166, 0.030, 0.045)); q.add(V(-0.10 * off, 0.03 * off, 0.42 * off)); F.left.pose(POSE.steady); reach(F.left, q, [-0.14, -0.62, 0.10]); F.right.group.visible = F.left.group.visible = t < 13.6;
    // the pencil: two arrows, and then the line above them. From the end of one row of words to the start of the next the hand travels (back)
    const k = clamp01((t - 15.0) / 3.0), w1 = wide('Ask what the'), w2 = wide('neighbours do.'), T = t - 18.5, L = 1.2, line = T < L + 0.12 ? 0 : 1, u = clamp01(line ? (T - L - 0.24) / (L + 0.1) : T / L), x = 92 + u * (line ? w2 : w1), wrote = T <= 0 ? 0 : line ? 0.5 + 0.5 * (x - 88) / 720 : 0.5 * (x - 88) / 720; n.set({arrows: Math.round(k * 200) / 200, words: Math.round(Math.min(1, wrote) * 300) / 300});
    let m = n.at(k), up = m.up || t < 15.0 ? 1 : 0; const home = onPage(n, 92, 180); if (t > 18) { const g = at(t, 18.0, 18.45), back = easeInOut(clamp01((T - L + 0.02) / 0.28)), still = back > 0 && back < 1 ? 0 : 1, wob = (Math.sin(t * 31) * 13 + Math.sin(t * 19) * 7) * still, o = still ? onPage(n, x + Math.cos(t * 31) * 5, (line ? 300 : 178) + wob) : onPage(n, 92 + w1 * (1 - back), 178 + 122 * back); m = t < 18.5 ? {x: m.x + (home.x - m.x) * g, z: m.z + (home.z - m.z) * g} : o; up = t < 18.5 || (T > L && T < L + 0.24) || u >= 1 ? 1 : 0; } else if (k > 0 && k < 1) m = tip(n, k);
    F.lift = (F.lift ?? 1) + ((m.up ?? up) - (F.lift ?? 1)) * 0.34; const into = at(t, 14.0, 15.0), away = at(t, 21.15, 22.1), b = V(m.x, 0.0150, m.z); n.group.updateMatrixWorld(true); n.group.localToWorld(b); b.add(V(F.lift * 0.004 + 0.26 * (1 - into) + 0.06 * away, F.lift * 0.009 + 0.05 * (1 - into) + 0.01 * away, F.lift * 0.004 + 0.30 * (1 - into) + 0.02 * away)); const pen = F.pen.group; pen.visible = t > 13.9; pen.rotation.set(PEN[0], PEN[1], PEN[2] + 0.02 * Math.sin(t * 23) * (up ? 0 : 1), 'YXZ'); pen.position.copy(b).sub(F.nib().applyEuler(pen.rotation));
    const f = n.group.localToWorld(V(-0.075, 0.024, 0.052)); f.add(V(-0.16 * (1 - into), 0.03 * (1 - into), 0.30 * (1 - into))); reach(F.flat, f, [-0.12, -0.55, 0.06]); F.flat.group.visible = t > 13.9; return 'lab';
  }},
  // two arrows become forty, and the workstation runs out of room
  {from: 22, to: 31, soft: 0.5, set(t) { const s = bench({work: t < 23.2 ? {pair: 1, grow: 0, warn: 0} : {grow: at(t, 23.2, 27.0), warn: at(t, 27.3, 28.0)}}); s.over = path(t, [{t: 21.6, pos: [-1.459, 1.062, -1.235], look: [-1.570, 1.049, -1.772], fov: 32}, {t: 23.0, pos: [-1.456, 1.064, -1.215], look: [-1.569, 1.050, -1.772], fov: 32}, {t: 27.2, pos: [-1.12, 1.19, -0.34], look: [-1.37, 1.04, -1.74], fov: 33}, {t: 31.5, pos: [-1.08, 1.20, -0.28], look: [-1.35, 1.04, -1.74], fov: 33}]); return 'lab'; }},
  // the machine that can answer, and the signal it lost this morning
  {from: 31, to: 38, soft: 0, set(t) { const w = at(t, 35.6, 37.4); const s = bench({recipe: 'plus', prepared: true, graph: {series: [...(w > 0 ? [{pts: CLEAN, faint: 1, col: '#9FB3BE', name: ''}] : []), {pts: CLEAN.map((v, i) => v + (WEAK[i] - v) * w), col: '#9CE0CF', name: 'X'}], lo: 0, all: 1}}); s.over = path(t, [{t: 30.8, pos: [0.40, 1.50, 0.80], look: [1.06, 1.09, -2.7], fov: 28.5}, {t: 33.4, pos: [0.52, 1.48, 0.80], look: [1.14, 1.09, -2.7], fov: 28.5}, {t: 35.4, pos: [1.26, 1.18, 1.20], look: [1.40, 0.955, 0.05], fov: 30}, {t: 38.4, pos: [1.28, 1.16, 1.12], look: [1.40, 0.955, 0.05], fov: 29}]); return 'lab'; }},
  // Imani, in the light of her own screen
  {from: 38, to: 41, soft: 0, set(t) { const u = t - 38, up = smooth(0.35, 0.95, u), she = F.lab.message.she; she.update(t, {look: [6 - 11 * up, -15 + 14 * up], blink: smooth(0.30, 0.42, u) * (1 - smooth(0.46, 0.62, u))}); she.group.rotation.set(0.14 - 0.09 * up + 0.006 * Math.sin(t * 0.9), -0.10 - 0.06 * up, 0.012 * Math.sin(t * 0.5)); F.cam.position.set(0.20, 0.075, 1.00 - 0.02 * u / 3); F.cam.lookAt(0.072, 0.022, 0.05); return 'message'; }},
  // what Nok sees: the case under her hand, and across the water one lit window
  {from: 41, to: 46, soft: 0, set(t) { const s = sea('shore', 0.15), h = s.rest; s.call.visible = false; h.group.visible = true; s.carrier.write({words: ''}); s.over = path(t, [{t: 40.6, pos: [0.60, 1.36, 0.60], look: [0.64, 0.905, 0.045], fov: 36}, {t: 42.3, pos: [0.60, 1.37, 0.62], look: [0.64, 0.91, 0.04], fov: 36}, {t: 45.0, pos: [0.50, 1.52, 1.00], look: [0.16, 1.27, -0.9], fov: 38}, {t: 46.4, pos: [0.50, 1.52, 1.00], look: [0.14, 1.28, -0.9], fov: 37}]); const g = h.group, B = s.carrier.group.position; g.position.set(B.x + 0.092, B.y + 0.10, B.z + 0.175); g.rotation.set(-0.20, 0.20, -0.04, 'YXZ'); h.lay(B.y + s.carrier.top); return 'ferry'; }},
  // and Nok
  {from: 46, to: 51, soft: 0, set(t) { const s = sea('face', 0.26), up = smooth(47.0, 47.9, t); s.look = [5 - 9 * up, -13 + 13 * up]; s.smile = 0.10 + 0.22 * smooth(48.6, 50, t); s.t0 = 45.2 + (t - 45.2) * 0; s.over = null; return 'ferry'; }},
  // back in the room: the notice, and then the desk where the crew will sit
  {from: 51, to: 60, soft: 0.5, light: t => ({tubes: 0.45 + 0.55 * at(t, 52.6, 56)}), set(t) { const d = stand('desk'), s = bench({dawn: 0.10, ferry: 0.40 + (t - 51) * 0.012}); s.over = path(t, [{t: 50.6, pos: [1.20, 1.60, 0.10], look: [1.60, 1.665, -1.9], fov: 27}, {t: 53.4, pos: [1.17, 1.595, 0.17], look: [1.585, 1.655, -1.9], fov: 27.8}, {t: 57.6, ...d}, {t: 61, ...d}]); return 'lab'; }}
];
export const CUTS = [...SHOTS.map(s => s.from), 60];
function sea(view, dawn) { const s = F.ferry; if (F.view !== view) { F.view = view; } s.setState({view, dawn, words: '', done: 0, reduced: false}); return s; }
// between two strokes the pencil travels, it does not jump
const tip = (n, k) => { for (const [a, b] of [[0.26, 0.31], [0.46, 0.54], [0.8, 0.85]]) if (k > a && k < b) { const p = n.at(a), q = n.at(b), u = easeInOut((k - a) / (b - a)); return {x: p.x + (q.x - p.x) * u, z: p.z + (q.z - p.z) * u, up: 1}; } return n.at(k); };

// ---------- one picture ----------
function take(i, t) {
  const kind = SHOTS[i].set(t), r = F.renderer, s = F[kind]; r.shadowMap.autoUpdate = true;
  if (kind !== 'message') { if (s.rig) Object.assign(s.rig, {tubes: 1, lamp: 1, sky: 1}, SHOTS[i].light ? SHOTS[i].light(t) : {}); s.update(t, 1 / 24); if (kind === 'ferry' && SHOTS[i].from === 46) s.frame(); if (s.beforeRender) s.beforeRender(r); } r.toneMappingExposure = EXPOSE[kind]; F.post[kind].render(t); return F.canvas;
}
const shade = (k, y0, y1, a) => { const g = F.g, q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, 'rgba(5,10,14,0)'); q.addColorStop(1, `rgba(5,10,14,${a * k})`); g.fillStyle = q; g.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)); };
const fade = (t, a, b, d = 0.28) => clamp01((t - a) / d) * clamp01((b - t) / d);
function say(runs, y, size, k, o = {}) {
  if (k <= 0) return; const g = F.g; g.save(); g.globalAlpha = k; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(4,8,11,.9)'; g.shadowBlur = o.blur ?? 14; g.shadowOffsetY = 2; let total = 0; for (const q of runs) { g.font = `${q.style || ''} ${q.w || 500} ${size}px ${q.font || 'Commissioner'}`; g.letterSpacing = `${o.space || 0}px`; q.wide = g.measureText(q.text).width; total += q.wide + (q.gap || 0); }
  let x = o.x ?? (W - total) / 2; for (const q of runs) { g.font = `${q.style || ''} ${q.w || 500} ${size}px ${q.font || 'Commissioner'}`; g.fillStyle = q.col || '#F4F7F6'; g.fillText(q.text, x, y); x += q.wide + (q.gap || 0); } g.restore();
}
function frame(t, words) {
  const g = F.g; let i = SHOTS.findIndex(s => t < s.to); if (i < 0) i = SHOTS.length - 1; g.globalAlpha = 1; let mixing = 0; const next = SHOTS[i + 1], me = SHOTS[i];
  if (me.soft && t < me.from + me.soft / 2) { g.drawImage(take(i - 1, t), 0, 0, W, H); mixing = 0.5 + (t - me.from) / me.soft; } g.globalAlpha = mixing || 1; g.drawImage(take(i, t), 0, 0, W, H); if (next && next.soft && t >= next.from - next.soft / 2) { g.globalAlpha = 0.5 + (t - next.from) / next.soft; g.drawImage(take(i + 1, t), 0, 0, W, H); } g.globalAlpha = 1;
  shade(1, H - 330, H, 0.72); shade(Math.max(0, ...words.tags.map(q => fade(t, q.from, q.to))), 200, 0, 0.5);
  for (const q of words.tags) say([{text: q.text, w: 560}], 98, 34, fade(t, q.from, q.to), {x: 76}); for (const q of words.cues) say([{text: q.who, w: 650, col: '#F3D6A0', gap: 18}, {text: q.text, w: 480}], H - 92, 46, fade(t, q.from, q.to));
  const k = clamp01((t - 57.0) / 1.0); if (k > 0) { g.fillStyle = `rgba(9,16,23,${0.50 * k})`; g.fillRect(0, 0, W, H); say([{text: words.title, w: 700}], 532, 148, k, {space: -3, blur: 30}); say([{text: words.subtitle, w: 400, style: 'italic', font: 'Cardo', col: '#F3D6A0'}], 622, 50, clamp01((t - 57.7) / 0.9)); say([{text: words.credit, w: 450, col: '#D5DDDE'}], H - 62, 28, clamp01((t - 58.1) / 0.9)); }
  const dark = 1 - clamp01(t / 0.9); if (dark > 0) { g.fillStyle = `rgba(5,9,12,${dark})`; g.fillRect(0, 0, W, H); } return F.out;
}
window.FILM = {CUTS, init, frame(t, words, q = 0.94) { return frame(t, words).toDataURL('image/jpeg', q); }, warm(t, n, words) { for (let i = n; i > 0; i--) frame(t, words); }, scene: k => F[k], F, THREE};
