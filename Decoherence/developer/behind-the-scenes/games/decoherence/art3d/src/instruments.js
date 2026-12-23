// The instruments in the harbour laboratory. Each builder returns a group and the functions that move it. They hold no rules:
// the page tells them what was measured, and they show it.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { brushed, softSprite, clamp01, smooth } from './core.js';
import { panel, plate, say, workstation, graph, scope, INK } from './screens.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const rbox = (w, h, d, r, mat, at) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), mat); if (at) m.position.set(...at); m.castShadow = m.receiveShadow = true; return m; };
export const rod = (a, b, r, mat, n = 14) => { const A = V(...a), B = V(...b), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), n), mat); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), B.sub(A).normalize()); m.castShadow = true; return m; };
export const cable = (pts, r, mat, n = 40) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, 8), mat); m.castShadow = true; return m; };
export const face = (w, h, tex, at, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), o.lit ? new THREE.MeshStandardMaterial({map: tex, roughness: 0.6, metalness: 0.15, transparent: !!o.clear}) : new THREE.MeshBasicMaterial({map: tex, transparent: !!o.clear, toneMapped: true, depthWrite: !o.clear})); if (at) m.position.set(...at); if (o.gain) m.material.color.setScalar(o.gain); return m; };
const easeTo = (v, to, dt, k = 6) => { const n = v + (to - v) * clamp01(dt * k); return Math.abs(to - n) < 1e-3 ? to : n; };

export function materials(env) {
  const br = brushed(9), bv = brushed(14, false), std = (o) => new THREE.MeshStandardMaterial({envMap: env, ...o});
  return {
    steel: std({color: 0xAEB7BB, metalness: 1, roughness: 0.34, roughnessMap: br, envMapIntensity: 1.05}), steelV: std({color: 0xA3ADB2, metalness: 1, roughness: 0.38, roughnessMap: bv, envMapIntensity: 1}),
    dark: std({color: 0x28333b, metalness: 0.55, roughness: 0.52, envMapIntensity: 0.65}), panel: std({color: 0x35434d, metalness: 0.5, roughness: 0.5, roughnessMap: br, envMapIntensity: 0.7}), black: std({color: 0x0c1115, metalness: 0.3, roughness: 0.55, envMapIntensity: 0.5}),
    rubber: std({color: 0x14181b, metalness: 0, roughness: 0.82, envMapIntensity: 0.35}), brass: std({color: 0xC9A05A, metalness: 1, roughness: 0.28, envMapIntensity: 1.35}), copper: std({color: 0xB9764A, metalness: 1, roughness: 0.32, envMapIntensity: 1.2}),
    white: std({color: 0xC9CFCF, metalness: 0.05, roughness: 0.5, envMapIntensity: 0.6}), wood: std({color: 0x5d432e, metalness: 0, roughness: 0.62, envMapIntensity: 0.4}), paper: std({color: 0xE6E3D8, metalness: 0, roughness: 0.92, envMapIntensity: 0.25}),
    glass: new THREE.MeshPhysicalMaterial({color: 0xBFD8DE, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.13, envMap: env, envMapIntensity: 1.8, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide}),
    sleeve: std({color: 0x20303a, metalness: 0.1, roughness: 0.75, envMapIntensity: 0.5}), sleeveAmber: std({color: 0x9A6E2C, metalness: 0.1, roughness: 0.7, envMapIntensity: 0.5})
  };
}

// ---------- the classical workstation: a desk, two monitors and the memory rack ----------
export function buildStation(M, message) {
  const g = new THREE.Group();
  const top = rbox(1.36, 0.035, 0.66, 0.008, M.wood, [0, 0.735, 0]); g.add(top); for (const x of [-0.62, 0.62]) for (const z of [-0.27, 0.27]) g.add(rod([x, 0, z], [x, 0.72, z], 0.018, M.dark));
  const main = panel(1024, 640, (c, w, h, s) => workstation(c, w, h, s), {args: [{grow: 1, warn: 1}]});
  const mon = new THREE.Group(); mon.position.set(-0.16, 1.045, -0.1); mon.add(rbox(0.72, 0.47, 0.03, 0.012, M.black), face(0.68, 0.425, main.tex, [0, 0, 0.0165], {gain: 1.25})); mon.add(rod([0, -0.23, -0.02], [0, -0.29, -0.02], 0.02, M.dark), rbox(0.24, 0.012, 0.17, 0.005, M.dark, [0, -0.293, -0.01])); g.add(mon);
  const side = new THREE.Group(); side.position.set(0.47, 0.965, 0.02); side.rotation.y = -0.34; const pic = face(0.35, 0.25, message, [0, 0, 0.0145], {gain: 1.15}); side.add(rbox(0.38, 0.28, 0.026, 0.01, M.black), pic, rod([0, -0.13, -0.02], [0, -0.21, -0.02], 0.014, M.dark), rbox(0.16, 0.01, 0.13, 0.004, M.dark, [0, -0.212, 0])); g.add(side);
  g.add(rbox(0.42, 0.016, 0.14, 0.006, M.black, [-0.16, 0.762, 0.2])); for (let r = 0; r < 4; r++) for (let k = 0; k < 13; k++) { const key = new THREE.Mesh(KEY, M.dark); key.position.set(-0.346 + k * 0.031, 0.773, 0.152 + r * 0.031); g.add(key); }
  const lamp = new THREE.PointLight('#8FD9D6', 1.5, 2.4, 2); lamp.position.set(0.1, 1.05, 0.35); g.add(lamp);
  let key = ''; return {group: g, pic, set(s) { const k = JSON.stringify(s); if (k !== key) { key = k; main.redraw(s); } }};
}
const KEY = new RoundedBoxGeometry(0.025, 0.008, 0.025, 1, 0.003);

// The memory rack. Five glass channels stand in a cabinet whose top edge is the 16 GiB line, and a scale climbs the wall behind
// them. A placed job is a pale outline; on a test the real memory rises, and what does not fit climbs out of the rack in amber.
export const GIB_M = 0.0242;
export function buildTower(M, env) {
  const g = new THREE.Group(), base = 0.42, X = i => (i - 2) * 0.135, H = 16 * GIB_M;
  g.add(rbox(0.86, base, 0.46, 0.012, M.dark, [0, base / 2, 0])); for (let i = 0; i < 3; i++) { g.add(rbox(0.78, 0.1, 0.012, 0.006, M.panel, [0, 0.09 + i * 0.12, 0.233])); g.add(rbox(0.14, 0.012, 0.014, 0.004, M.steel, [0.26, 0.09 + i * 0.12, 0.246])); }
  for (const s of [-1, 1]) g.add(rbox(0.055, H, 0.4, 0.008, M.panel, [s * 0.4025, base + H / 2, -0.02])); g.add(rbox(0.86, H, 0.03, 0.006, M.black, [0, base + H / 2, -0.205]));
  const rim = rbox(0.88, 0.016, 0.03, 0.005, M.brass, [0, base + H + 0.004, 0.19]); g.add(rim); for (const s of [-1, 1]) g.add(rbox(0.03, 0.016, 0.42, 0.005, M.brass, [s * 0.425, base + H + 0.004, -0.02]));
  const scale = plateScale(H); const sc = face(0.86, 66 * GIB_M, scale.tex, [0, base + 33 * GIB_M, -0.225], {lit: true}); sc.material.roughness = 0.75; g.add(rbox(0.89, 66 * GIB_M + 0.03, 0.02, 0.006, M.dark, [0, base + 33 * GIB_M, -0.24]), sc);
  const lab = face(0.80, 0.066, plate(['16 GiB available to the state vector'], {w: 1024, h: 84, size: 44}).tex, [0, base - 0.042, 0.2405], {lit: true}); g.add(lab);
  const bars = [28, 29, 30, 31, 32].map((n, i) => {
    const b = new THREE.Group(); b.position.set(X(i), base, 0.02); g.add(b);
    const tube = new THREE.Mesh(new THREE.BoxGeometry(0.094, H, 0.13), M.glass); tube.position.y = H / 2; tube.renderOrder = 4; b.add(tube);
    const mk = (col, k) => new THREE.Mesh(BAR, new THREE.MeshStandardMaterial({color: col, emissive: col, emissiveIntensity: k, roughness: 0.4, transparent: true, opacity: 0.94})), fit = mk('#358C7D', 0.55), over = mk('#C9822C', 0.5); b.add(fit, over);
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(BAR), new THREE.LineBasicMaterial({color: new THREE.Color('#EAF3F2').multiplyScalar(1.1), transparent: true, opacity: 0.85})); b.add(edge);
    const tag = face(0.1, 0.05, plate([String(n)], {w: 128, h: 64, size: 46, ground: null, color: '#F0F4F2'}).tex, [0, 0.024, 0.088], {clear: true}); b.add(tag);
    return {n, fit, over, edge, guess: 0, real: 0, guessTo: 0, realTo: 0};
  });
  const glow = new THREE.PointLight('#8FE0C8', 0, 1.6, 2); glow.position.set(0, base + 0.5, 0.45); g.add(glow);
  const put = (m, y, h) => { m.visible = h > 0.002; m.scale.set(0.078, Math.max(h, 0.001), 0.105); m.position.y = y + h / 2; };
  return {group: g, top: base + H,
    set({guess = {}, real = {}, instant}) { bars.forEach(b => { b.guessTo = guess[b.n] || 0; b.realTo = real[b.n] || 0; if (instant) { b.guess = b.guessTo; b.real = b.realTo; } }); },
    update(dt) { let a = 0, spill = 0; bars.forEach((b, i) => { b.guess = easeTo(b.guess, b.guessTo, dt, 7); const gap = b.realTo - b.real, v = Math.min(Math.abs(gap), dt * (6 + b.realTo * 0.42)); b.real += Math.sign(gap) * v; const f = Math.min(b.real, 16) * GIB_M, o = Math.max(0, b.real - 16) * GIB_M; put(b.fit, 0.001, f); put(b.over, H, o); put(b.edge, 0.001, b.guess * GIB_M); a += f; spill += o; }); glow.intensity = Math.min(2.4, a * 1.6 + spill * 1.2); glow.color.set(spill > 0.05 ? '#F0C07A' : '#8FE0C8'); }};
}
const BAR = new THREE.BoxGeometry(1, 1, 1);
function plateScale() {
  return panel(512, 1024, (c, w, h) => { c.fillStyle = '#1b2429'; c.fillRect(0, 0, w, h); const Y = v => h - v / 66 * h; for (let v = 0; v <= 64; v += 4) { const big = [4, 8, 16, 32, 64].includes(v); c.strokeStyle = v === 16 ? '#E3B566' : big ? 'rgba(220,232,232,.75)' : 'rgba(220,232,232,.25)'; c.lineWidth = v === 16 ? 6 : big ? 4 : 2; c.beginPath(); c.moveTo(0, Y(v)); c.lineTo(big ? w : 40, Y(v)); c.stroke(); if (v === 16 || v === 32 || v === 64) say(c, `${v} GiB`, 52, Y(v) + (v === 64 ? 50 : -14), 46, v === 16 ? '#E3B566' : '#DCE6E6'); } });
}

// ---------- the quantum simulator: the closed refrigerator and the panel of forty sites ----------
export function buildFridge(M) {
  const g = new THREE.Group(), can = (r, h, y, m) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64), m); c.position.y = y; c.castShadow = c.receiveShadow = true; g.add(c); return c; };
  can(0.27, 0.86, 1.06, M.white); can(0.245, 0.16, 0.56, M.white); const dome = new THREE.Mesh(new THREE.SphereGeometry(0.245, 48, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.white); dome.scale.y = 0.35; dome.position.y = 0.48; g.add(dome);
  for (const y of [0.64, 1.49]) { can(0.305, 0.034, y, M.steel); for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, b = new THREE.Mesh(BOLT, M.steelV); b.position.set(Math.cos(a) * 0.288, y + 0.022, Math.sin(a) * 0.288); g.add(b); } }
  can(0.4, 0.045, 1.72, M.steel); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.6; g.add(rod([Math.cos(a) * 0.33, 1.5, Math.sin(a) * 0.33], [Math.cos(a) * 0.33, 1.72, Math.sin(a) * 0.33], 0.017, M.steelV)); }
  can(0.075, 0.4, 1.94, M.steelV).position.x = -0.16; can(0.055, 0.32, 1.9, M.brass).position.x = 0.15; can(0.1, 0.06, 2.12, M.dark).position.x = -0.16;
  for (const s of [-1, 1]) { g.add(rbox(0.06, 2.55, 0.06, 0.008, M.dark, [s * 0.52, 1.275, -0.12])); g.add(rbox(0.05, 0.05, 0.6, 0.008, M.dark, [s * 0.52, 1.72, 0.05])); } g.add(rbox(1.1, 0.06, 0.06, 0.008, M.dark, [0, 1.72, -0.12]));
  const r = (i) => Math.sin(i * 91.7) * 0.5 + 0.5; for (let i = 0; i < 11; i++) { const x = -0.24 + i * 0.048, m = i % 4 === 1 ? M.copper : i % 5 === 2 ? M.sleeveAmber : M.sleeve; g.add(cable([[x, 1.74, 0.1 + r(i) * 0.12], [x * 1.05, 2.02 + r(i + 3) * 0.16, 0.16], [x * 0.6 - 0.1, 2.36 + r(i + 7) * 0.12, 0], [x * 0.3 - 0.5, 2.62, -0.1]], 0.0085 + r(i) * 0.005, m)); }
  const tag = face(0.3, 0.09, plate(['Dilution refrigerator', 'Keep closed'], {w: 512, h: 150, size: 44}).tex, [0, 1.17, 0.273], {lit: true}); tag.geometry = new THREE.CylinderGeometry(0.2725, 0.2725, 0.085, 24, 1, true, -0.55, 1.1); tag.position.set(0, 1.17, 0); tag.rotation.y = 0; g.add(tag);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.017, 20, 12), new THREE.MeshBasicMaterial({color: new THREE.Color('#F0B65A').multiplyScalar(2.4)})); lamp.position.set(0, 1.34, 0.275); g.add(lamp);
  return {group: g, update(t) { lamp.material.color.set('#F0B65A').multiplyScalar(1.7 + 0.7 * Math.sin(t * 1.3)); }};
}
const BOLT = new THREE.CylinderGeometry(0.0085, 0.0085, 0.016, 6);

export function buildRegister(M) {
  const g = new THREE.Group(); g.add(rbox(0.62, 1.38, 0.4, 0.014, M.dark, [0, 0.69, 0]), rbox(0.56, 0.72, 0.014, 0.008, M.panel, [0, 0.98, 0.202]));
  g.add(face(0.5, 0.056, plate(['Quantum simulator, 40 sites'], {w: 760, h: 86, size: 46}).tex, [0, 1.285, 0.211], {lit: true}));
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0185, 20, 14), new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.25, metalness: 0.1}), 40), cups = new THREE.InstancedMesh(new THREE.TorusGeometry(0.0235, 0.0042, 8, 28), M.brass, 40), m = new THREE.Matrix4(), c = new THREE.Color();
  const glow = new THREE.InstancedMesh(new THREE.CircleGeometry(0.052, 24), new THREE.MeshBasicMaterial({map: softSprite(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}), 40);
  for (let i = 0; i < 40; i++) { const b = Math.floor(i / 8), x = -0.214 + (i % 8) * 0.0612, y = 1.185 - b * 0.112; m.makeTranslation(x, y, 0.214); beads.setMatrixAt(i, m); cups.setMatrixAt(i, m); m.makeTranslation(x, y, 0.236); glow.setMatrixAt(i, m); beads.setColorAt(i, c.set('#1d2a31')); glow.setColorAt(i, c.set('#000000')); }
  for (let b = 0; b < 5; b++) g.add(rbox(0.52, 0.0035, 0.004, 0.001, M.steel, [0, 1.13 - b * 0.112, 0.211])); g.add(beads, cups, glow); for (let i = 0; i < 4; i++) g.add(rbox(0.5, 0.012, 0.01, 0.003, M.black, [0, 0.2 + i * 0.07, 0.2]));
  const HUE = {up: '#9FC6E8', plus: '#F0C27A', minus: '#C3A6E0'}; let kind = '', from = 0, k = 0, to = 0;
  return {group: g, set(s) { if (s.kind !== kind && s.kind) kind = s.kind; to = s.on ? 1 : 0; if (s.instant) k = to; }, update(t, dt) { k += Math.sign(to - k) * Math.min(Math.abs(to - k), dt / 1.6); for (let i = 0; i < 40; i++) { const b = Math.floor(i / 8), on = smooth(0, 0.16, k * 1.05 - b * 0.18 - (i % 8) * 0.008), br = 0.9 + 0.1 * Math.sin(t * 1.4 + i * 0.7); beads.setColorAt(i, c.set('#1d2a31').lerp(new THREE.Color(HUE[kind] || HUE.plus).multiplyScalar(1.5 * br), on)); glow.setColorAt(i, c.set(HUE[kind] || HUE.plus).multiplyScalar(0.34 * on * br)); } beads.instanceColor.needsUpdate = glow.instanceColor.needsUpdate = true; }};
}

// ---------- the reconstruction: a glass sphere with an arrow in it ----------
// up is +y. The X axis runs to the right and a little towards the crew, the Y axis back and to the right.
const BX = V(0.94, 0, 0.34).normalize(), BY = V(0.42, 0, -0.91).normalize(), BZ = V(0, 1, 0);
export const bloch = (x, y, z) => V(0, 0, 0).addScaledVector(BX, x).addScaledVector(BY, y).addScaledVector(BZ, z);
export function buildSphere(M, env, caption) {
  const g = new THREE.Group(), R = 0.135, c = new THREE.Group(); c.position.y = 0.245; g.add(c);
  g.add(rbox(0.27, 0.05, 0.2, 0.01, M.dark, [0, 0.025, 0])); const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 0.062, 40), M.brass); cup.position.y = 0.08; cup.castShadow = true; g.add(cup); g.add(face(0.24, 0.032, plate([caption || 'Ensemble reconstruction'], {w: 640, h: 86, size: 46}).tex, [0, 0.026, 0.1008], {lit: true}));
  const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 56, 36), new THREE.MeshPhysicalMaterial({color: 0xCFE4EA, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.12, envMap: env, envMapIntensity: 1.5, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false})); ball.renderOrder = 6; c.add(ball);
  const line = (pts, col, op) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({color: col, transparent: true, opacity: op})); c.add(l); return l; }, ring = (u, v, r = R * 0.985) => Array.from({length: 81}, (_, i) => { const a = i / 80 * Math.PI * 2; return V(0, 0, 0).addScaledVector(u, Math.cos(a) * r).addScaledVector(v, Math.sin(a) * r); });
  line(ring(BX, BY), '#BFE0E6', 0.6); line(ring(BX, BZ), '#BFE0E6', 0.22); line(ring(BY, BZ), '#BFE0E6', 0.16); for (const a of [BX, BY, BZ]) line([a.clone().multiplyScalar(-R), a.clone().multiplyScalar(R)], '#BFE0E6', 0.28);
  const letter = (s, at) => { const t = plate([s], {w: 96, h: 96, size: 72, ground: null, color: '#F2F6F6'}); const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: t.tex, transparent: true, depthTest: false})); sp.scale.setScalar(0.036); sp.position.copy(at); sp.renderOrder = 9; c.add(sp); return sp; };
  const labels = [letter('X', BX.clone().multiplyScalar(R + 0.026)), letter('Y', BY.clone().multiplyScalar(R + 0.03))], up = letter('up', BZ.clone().multiplyScalar(R + 0.022)); up.scale.set(0.036, 0.036, 1);
  const arrow = (col, k, r) => { const a = new THREE.Group(), m = new THREE.MeshStandardMaterial({color: col, emissive: col, emissiveIntensity: k, roughness: 0.35, transparent: true}); const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 14), m), h = new THREE.Mesh(new THREE.ConeGeometry(r * 2.9, r * 7.5, 20), m); a.add(s, h); a.renderOrder = 7; c.add(a); return {a, m, to(v) { const l = v.length() * R * 0.97, d = l > 1e-4 ? v.clone().normalize() : V(0, 1, 0), hl = Math.min(r * 7.5, l * 0.6); a.visible = l > 0.004; h.scale.setScalar(hl / (r * 7.5)); s.scale.y = Math.max(l - hl, 1e-4); s.position.y = (l - hl) / 2; h.position.y = l - hl / 2; a.quaternion.setFromUnitVectors(V(0, 1, 0), d); }}; };
  const now = arrow('#F0A93E', 0.75, 0.0062), old = arrow('#8FE0D0', 0.5, 0.0042); old.a.visible = false; const pin = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 16, 12), M.brass); c.add(pin);
  const light = new THREE.PointLight('#F5C27A', 0.35, 0.8, 2); c.add(light); const cur = V(0, 1, 0), want = V(0, 1, 0); let ghost = null;
  return {group: g, centre: c, set(v, second, instant) { want.copy(v); if (instant) cur.copy(v); ghost = second || null; }, update(dt, hard) { if (hard) cur.copy(want); else { const a = cur.length(), b = want.length(), l = a + (b - a) * clamp01(dt * 5), d = cur.clone().normalize(), e = want.clone().normalize(); if (d.dot(e) < -0.999) d.addScaledVector(BY, 0.05).normalize(); const q = new THREE.Quaternion().setFromUnitVectors(d, e), id = new THREE.Quaternion().slerp(q, clamp01(dt * 4.5)); cur.copy(d.applyQuaternion(id)).multiplyScalar(l); } now.to(cur); if (ghost) old.to(ghost); else old.a.visible = false; light.position.copy(cur).multiplyScalar(R * 0.8); }};
}

// ---------- the phase bridge ----------
const NAMES = ['A', 'B', 'C', 'D', 'E'], LINKS = ['AB', 'BC', 'CD', 'DE', 'EA'];
export function buildBridge(M) {
  const g = new THREE.Group(), W = 1.62, y0 = 0.62, H = 1.0; g.add(rbox(W + 0.1, 1.78, 0.5, 0.016, M.dark, [0, 0.89, -0.26])); g.add(rbox(W, H, 0.02, 0.01, M.panel, [0, y0 + H / 2, 0]));
  for (const s of [-1, 1]) g.add(cable([[s * (W / 2 + 0.005), y0 + 0.22, 0.02], [s * (W / 2 + 0.005), y0 + 0.24, 0.085], [s * (W / 2 + 0.005), y0 + H - 0.24, 0.085], [s * (W / 2 + 0.005), y0 + H - 0.22, 0.02]], 0.012, M.steel)); for (let i = 0; i < 4; i++) g.add(rbox(W * 0.94, 0.09, 0.012, 0.006, M.black, [0, 0.12 + i * 0.12, 0.0]));
  const X = i => -0.56 + i * 0.28, yL = y0 + 0.24, yP = y0 + 0.56;
  g.add(face(0.44, 0.05, plate(['Microwave reference bridge'], {w: 700, h: 80, size: 44}).tex, [-0.55, y0 + H - 0.055, 0.0115], {lit: true}));
  // the scope
  const sc = panel(900, 420, (c, w, h, s) => scope(c, w, h, s), {args: [{}]}); g.add(rbox(0.62, 0.3, 0.05, 0.014, M.black, [0.36, y0 + H - 0.17, 0.02]), face(0.575, 0.262, sc.tex, [0.36, y0 + H - 0.17, 0.0465], {gain: 1.2}));
  // the house signal, and its lead into A
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.021, 24, 16), new THREE.MeshBasicMaterial({color: new THREE.Color('#F0B65A').multiplyScalar(1.6)})); lamp.position.set(-0.7, y0 + H - 0.2, 0.02); g.add(lamp, ringAt(M.brass, -0.7, y0 + H - 0.2, 0.0285, 0.005)); g.add(face(0.2, 0.036, plate(['House signal'], {w: 420, h: 76, size: 44, ground: null}).tex, [-0.57, y0 + H - 0.2, 0.0115], {clear: true}));
  g.add(cable([[-0.7, y0 + H - 0.225, 0.02], [-0.745, yP + 0.1, 0.07], [-0.735, yL + 0.14, 0.075], [X(0) - 0.055, yL + 0.09, 0.02]], 0.0075, M.sleeveAmber));
  const levers = NAMES.map((n, i) => { const h = new THREE.Group(); h.position.set(X(i), yL, 0.016); g.add(h);
    h.add(rbox(0.1, 0.215, 0.012, 0.006, M.black)); g.add(face(0.07, 0.07, plate([n], {w: 128, h: 128, size: 96, ground: null}).tex, [X(i), yL + 0.152, 0.0115], {clear: true})); g.add(face(0.085, 0.026, plate(['KEEP'], {w: 200, h: 62, size: 46, ground: null, color: '#BFCBD0'}).tex, [X(i) + 0.098, yL + 0.068, 0.0115], {clear: true}), face(0.085, 0.026, plate(['FLIP'], {w: 200, h: 62, size: 46, ground: null, color: '#BFCBD0'}).tex, [X(i) + 0.096, yL - 0.068, 0.0115], {clear: true}));
    const arm = new THREE.Group(); h.add(arm); arm.add(rod([0, 0, 0], [0, 0, 0.092], 0.0085, M.steel)); const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0165, 0.034, 8, 20), M.rubber); grip.rotation.x = Math.PI / 2; grip.position.z = 0.102; grip.castShadow = true; arm.add(grip, ringZ(M.brass, 0.0168, 0.0022, 0.078)); const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.02, 28), M.steel); boss.rotation.x = Math.PI / 2; h.add(boss);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.3, 0.16), new THREE.MeshBasicMaterial({visible: false})); hit.position.set(X(i), yL, 0.07); hit.userData.i = i; g.add(hit); return {arm, hit, a: 0, to: 0}; });
  // the ports: a filled disc with BRIGHT, or an empty ring with DARK. EA closes the ring at the right.
  const word = {b: plate(['BRIGHT'], {w: 240, h: 64, size: 46, ground: null, color: '#FBE6BC'}).tex, d: plate(['DARK'], {w: 240, h: 64, size: 46, ground: null, color: '#C7D3D8'}).tex, n: plate([''], {w: 240, h: 64, ground: null}).tex};
  const ports = LINKS.map((n, i) => { const x = i < 4 ? X(i) + 0.14 : X(4) + 0.155, m = new THREE.MeshBasicMaterial({color: 0x0a0f12}), d = new THREE.Mesh(new THREE.CircleGeometry(0.036, 40), m); d.position.set(x, yP, 0.0135); const w = face(0.112, 0.030, word.n, [x, yP + 0.064, 0.0118], {clear: true}), gl = new THREE.Sprite(new THREE.SpriteMaterial({map: softSprite(), color: 0x000000, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); gl.scale.setScalar(0.17); gl.position.set(x, yP, 0.012); w.renderOrder = 8; g.add(d, ringAt(M.steel, x, yP, 0.041, 0.0062), w, gl, face(0.07, 0.034, plate([n], {w: 160, h: 78, size: 58, ground: null}).tex, [x, yP + 0.101, 0.0118], {clear: true}));
    const j = (i + 1) % 5; for (const c of [i, j]) { if (i === 4 && c === 0) { g.add(cable([[X(0) + 0.02, yL - 0.118, 0.02], [X(0) + 0.05, yL - 0.2, 0.06], [0, yL - 0.225, 0.075], [X(4) + 0.18, yL - 0.18, 0.07], [X(4) + 0.225, yL + 0.1, 0.075], [x + 0.035, yP - 0.02, 0.02]], 0.0068, M.sleeve, 90)); continue; } const s = c === i ? 1 : -1; g.add(cable([[X(c) + s * 0.032, yL + 0.112, 0.018], [X(c) + s * 0.045, yL + 0.15, 0.055], [x - s * 0.05, yP - 0.085, 0.062], [x - s * 0.036, yP - 0.018, 0.02]], 0.0068, c % 2 ? M.sleeve : M.copper)); }
    return {m, w, gl, k: 0, to: 0, key: 'n'}; });
  let sk = ''; const lit = new THREE.PointLight('#F5D09A', 0, 1.6, 2); lit.position.set(0, yP + 0.2, 1.3); g.add(lit);
  return {group: g, levers, H, y0, centre: V(0, y0 + 0.5, 0),
    set(s) { (s.flips || []).forEach((f, i) => { levers[i].to = f == null ? 0 : f ? 0.62 : -0.62; if (s.instant) levers[i].a = levers[i].to; }); (s.ports || []).forEach((b, i) => { const p = ports[i], k = b == null ? 'n' : b ? 'b' : 'd'; p.to = b ? 1 : 0; if (k !== p.key) { p.key = k; p.w.material.map = word[k]; p.w.material.needsUpdate = true; } if (s.instant) p.k = p.to; }); },
    scope(s) { const k = JSON.stringify(s); if (k !== sk) { sk = k; sc.redraw(s); } }, pick(ray) { const h = ray.intersectObjects(levers.map(l => l.hit), false); return h.length ? h[0].object.userData.i : -1; },
    update(t, dt) { let n = 0; for (const l of levers) { l.a = easeTo(l.a, l.to, dt, 11); l.arm.rotation.x = l.a; } for (const p of ports) { p.k = easeTo(p.k, p.to, dt, 8); p.m.color.set('#070b0d').lerp(new THREE.Color('#FFE0A8').multiplyScalar(2.1), p.k); p.gl.material.color.set('#F2C27A').multiplyScalar(0.3 * p.k); n += p.k; } lit.intensity = n * 0.16; lamp.material.color.set('#F0B65A').multiplyScalar(1.7 + 0.2 * Math.sin(t * 2)); }};
}
const ringAt = (mat, x, y, r, w) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, w, 10, 48), mat); m.position.set(x, y, 0.014); m.castShadow = true; return m; }, ringZ = (mat, r, w, z) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, w, 8, 32), mat); m.position.z = z; return m; };

// ---------- the qubit monitor and the relay of the motor line ----------
export function buildMonitor(M) {
  const g = new THREE.Group(), p = panel(1100, 700, (c, w, h, s) => graph(c, w, h, s), {args: [{series: []}]}); g.add(rbox(0.6, 0.4, 0.2, 0.018, M.dark, [0, 0.225, 0]), rbox(0.53, 0.345, 0.012, 0.008, M.black, [-0.018, 0.228, 0.099]), face(0.505, 0.321, p.tex, [-0.018, 0.228, 0.1065], {gain: 1.25})); for (const y of [0.32, 0.25, 0.18]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.014, 0.018, 24), M.steel); k.rotation.x = Math.PI / 2; k.position.set(0.272, y, 0.108); g.add(k); } g.add(rbox(0.5, 0.025, 0.16, 0.006, M.rubber, [0, 0.0125, 0]));
  g.add(cable([[-0.29, 0.1, -0.05], [-0.36, 0.05, -0.1], [-0.4, 0.012, -0.24], [-0.5, 0.012, -0.36]], 0.008, M.sleeve)); const l = new THREE.PointLight('#8FD9D6', 0.7, 1.4, 2); l.position.set(-0.02, 0.24, 0.35); g.add(l); let k = '';
  return {group: g, set(s) { const j = JSON.stringify(s); if (j !== k) { k = j; p.redraw(s); } }};
}
export function buildRelay(M) {
  const g = new THREE.Group(), text = {o: plate(['BYPASS OPEN'], {w: 420, h: 80, size: 48, color: '#F2C27A'}).tex, c: plate(['LINE ISOLATED'], {w: 420, h: 80, size: 48, color: '#A9DDCF'}).tex}; g.add(rbox(0.3, 0.27, 0.12, 0.012, M.dark, [0, 0.135, 0]), rbox(0.25, 0.14, 0.012, 0.006, M.black, [0, 0.172, 0.058])); g.add(face(0.2, 0.03, plate(['Motor line'], {w: 420, h: 72, size: 46}).tex, [0, 0.256, 0.0612], {lit: true})); const w = face(0.23, 0.044, text.o, [0, 0.055, 0.0612]); g.add(w);
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.022, 24), M.copper); b.rotation.x = Math.PI / 2; b.position.set(s * 0.075, 0.16, 0.074); g.add(b); g.add(cable([[s * 0.075, 0.16, 0.074], [s * 0.115, 0.15, 0.08], [s * 0.16, 0.08, 0.06], [s * 0.2, 0.01, -0.02]], 0.007, s < 0 ? M.copper : M.sleeveAmber)); }
  const arm = new THREE.Group(); arm.position.set(-0.075, 0.16, 0.088); arm.add(rbox(0.158, 0.017, 0.008, 0.003, M.copper, [0.075, 0, 0])); g.add(arm); const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.14), M.glass); pane.position.set(0, 0.172, 0.108); pane.renderOrder = 5; g.add(pane);
  const spark = new THREE.PointLight('#FFE2B0', 0, 0.6, 2); spark.position.set(0.08, 0.17, 0.13); g.add(spark); let a = 0.62, to = 0.62, flash = 0, was = false;
  return {group: g, set(closed, instant) { to = closed ? 0 : 0.62; if (instant) { a = to; was = closed; } if (closed && !was) flash = 1; if (closed !== was || instant) { w.material.map = closed ? text.c : text.o; w.material.needsUpdate = true; } was = closed; }, update(t, dt) { a = easeTo(a, to, dt, 13); arm.rotation.z = a; flash = Math.max(0, flash - dt * 2.2); spark.intensity = flash * 1.2; }};
}

// ---------- the sample reader with the archive token ----------
export function buildReader(M, env) {
  const g = new THREE.Group(); g.add(rbox(0.4, 0.05, 0.24, 0.012, M.dark, [0, 0.025, 0]), rbox(0.18, 0.026, 0.16, 0.008, M.steel, [-0.085, 0.062, -0.012])); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.047, 0.0065, 12, 56), M.brass); ring.rotation.x = Math.PI / 2; ring.position.set(-0.085, 0.078, -0.012); g.add(ring);
  const s = new THREE.Shape(), pts = [[0, -0.052], [0.031, -0.030], [0.034, 0.030], [0.012, 0.058], [-0.020, 0.052], [-0.034, 0.018], [-0.030, -0.032]]; pts.forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p))); s.closePath(); const geo = new THREE.ExtrudeGeometry(s, {depth: 0.034, bevelEnabled: true, bevelSize: 0.011, bevelThickness: 0.013, bevelSegments: 1}); geo.translate(0, 0, -0.017); geo.computeVertexNormals(); const flat = geo.toNonIndexed(); flat.computeVertexNormals();
  const amber = new THREE.MeshPhysicalMaterial({color: 0xC9781E, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.8, envMap: env, envMapIntensity: 2.4, clearcoat: 1, clearcoatRoughness: 0.03, emissive: new THREE.Color('#E08A24'), emissiveIntensity: 0.05, side: THREE.DoubleSide}), cry = new THREE.Mesh(flat, amber); cry.position.set(-0.085, 0.138, -0.012); cry.rotation.set(0.05, 0.5, 0.06); cry.castShadow = true; cry.renderOrder = 3; g.add(cry);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.019, 0), new THREE.MeshBasicMaterial({color: 0x000000, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false})); core.scale.y = 1.9; cry.add(core); const halo = new THREE.Sprite(new THREE.SpriteMaterial({map: softSprite(), color: 0x000000, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); halo.scale.setScalar(0.42); halo.position.copy(cry.position); g.add(halo); const lamp = new THREE.PointLight('#F2A03C', 0, 1.7, 1.8); lamp.position.set(-0.085, 0.17, 0.05); g.add(lamp);
  // the test strip that slides under the glass
  const strip = panel(1200, 220, (c, w, h, t) => { c.fillStyle = '#EDEAE0'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(30,50,60,.25)'; c.lineWidth = 3; for (let x = 60; x < w; x += 60) { c.beginPath(); c.moveTo(x, h - 26); c.lineTo(x, h); c.stroke(); } if (t) { say(c, t[0], 44, 96, 80, '#141B21', {weight: 700}); say(c, t[1], 44, 176, 58, '#141B21', {weight: 600}); } }), slip = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.0012, 0.0312 * 1.6), [M.paper, M.paper, new THREE.MeshStandardMaterial({map: strip.tex, roughness: 0.95, color: 0x8f8b82}), M.paper, M.paper, M.paper]); slip.position.set(0.105, 0.0535, 0.045); g.add(slip); const pane = rbox(0.19, 0.006, 0.09, 0.002, M.glass, [0.105, 0.062, 0.045]); pane.castShadow = false; pane.renderOrder = 5; g.add(pane); g.add(rbox(0.012, 0.016, 0.1, 0.004, M.steel, [0.2, 0.058, 0.045]));
  let k = 0, to = 0, sk = 0, sto = 0, txt = ''; const apply = () => { amber.emissiveIntensity = 0.05 + 0.34 * k; core.material.color.set('#FFB54A').multiplyScalar(0.6 * k); halo.material.color.set('#E8922E').multiplyScalar(0.16 * k); lamp.intensity = 0.42 * k; slip.position.x = 0.105 + (1 - sk) * 0.26; slip.visible = sk > 0.01; }; apply();
  return {group: g, crystal: cry, set(s) { to = s.lit ?? 0; sto = s.strip ? 1 : 0; const j = JSON.stringify(s.strip || ''); if (s.strip && j !== txt) { txt = j; strip.redraw(s.strip); } if (s.instant) { k = to; sk = sto; } }, update(t, dt) { k += Math.sign(to - k) * Math.min(Math.abs(to - k), dt * 0.55); sk += Math.sign(sto - sk) * Math.min(Math.abs(sto - sk), dt * 0.8); apply(); lamp.intensity *= 1 + 0.05 * Math.sin(t * 2.3); }};
}

// ---------- small things on the bench ----------
export function buildCarrier(M, env) {
  const g = new THREE.Group(), shell = new THREE.MeshPhysicalMaterial({color: 0x32464f, roughness: 0.45, metalness: 0.1, clearcoat: 0.3, envMap: env, envMapIntensity: 0.7}); g.add(rbox(0.27, 0.075, 0.18, 0.016, shell, [0, 0.0375, 0]), rbox(0.262, 0.006, 0.172, 0.002, M.rubber, [0, 0.077, 0])); const lid = new THREE.Group(); lid.position.set(0, 0.079, -0.085); lid.add(rbox(0.27, 0.042, 0.18, 0.016, shell, [0, 0.021, 0.085])); g.add(lid);
  const label = panel(640, 300, (c, w, h, s = {}) => { c.fillStyle = '#ECEEE8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#4D6477'; c.lineWidth = 6; c.strokeRect(14, 14, w - 28, h - 28); say(c, 'R17', 44, 120, 92, '#222A31', {weight: 680}); say(c, 'Thin film', 270, 118, 46, '#56626C', {weight: 480}); if (s.words) { c.save(); c.beginPath(); c.rect(0, 130, 40 + (w - 60) * (s.k ?? 1), 170); c.clip(); say(c, s.words, 46, 232, 96, '#1F315E', {font: '"Caveat", "Segoe Print", cursive', weight: 600}); c.restore(); } });
  const lb = face(0.13, 0.061, label.tex, [0.01, 0.0425, 0.095], {lit: true}); lb.rotation.x = -Math.PI / 2; lid.add(lb); const latch = new THREE.Group(); latch.position.set(0, 0.018, 0.176); latch.add(rbox(0.052, 0.034, 0.008, 0.003, M.steel, [0, -0.012, 0.003])); lid.add(latch); g.add(rbox(0.06, 0.012, 0.01, 0.003, M.steel, [0, 0.05, 0.092]));
  for (const s of [-1, 1]) g.add(rbox(0.012, 0.02, 0.016, 0.004, M.steel, [s * 0.055, 0.128, -0.052])); g.add(cable([[-0.055, 0.132, -0.052], [-0.045, 0.152, -0.052], [0.045, 0.152, -0.052], [0.055, 0.132, -0.052]], 0.0062, M.rubber)); let key = '';
  return {group: g, lid, latch, label: lb, write(s) { const k = JSON.stringify(s); if (k !== key) { key = k; label.redraw(s); } }};
}
// Nok's notebook. arrows 0..1 draws the two neighbours; the pencilled line is always there.
export function buildNotebook(M) {
  const g = new THREE.Group(); g.add(rbox(0.33, 0.012, 0.225, 0.004, M.wood, [0, 0.006, 0])); const page = panel(1320, 900, (c, w, h, s = {}) => {
    c.fillStyle = '#EFEBDF'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(96,126,150,.2)'; c.lineWidth = 2; for (let x = 30; x < w; x += 44) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 30; y < h; y += 44) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    const sh = c.createLinearGradient(w / 2 - 60, 0, w / 2 + 60, 0); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(0.5, 'rgba(40,30,20,.28)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sh; c.fillRect(w / 2 - 60, 0, 120, h);
    c.fillStyle = '#3c434b'; c.font = '600 74px "Caveat", cursive'; c.textAlign = 'left'; const words = s.words ?? 1; c.save(); c.beginPath(); c.rect(0, 0, 50 + 600 * words, h); c.clip(); c.fillText('Ask what the', 66, 300); c.fillText('neighbours do.', 66, 388); c.restore();
    const k = s.arrows ?? 1; c.strokeStyle = '#33393f'; c.lineCap = c.lineJoin = 'round'; c.lineWidth = 11; const st = (a, pts) => { if (a <= 0) return; let L = 0; const seg = pts.slice(1).map((p, i) => { const l = Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]); L += l; return l; }); let left = L * Math.min(1, a); c.beginPath(); c.moveTo(...pts[0]); for (let i = 0; i < seg.length && left > 0; i++) { const u = Math.min(1, left / seg[i]); c.lineTo(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u); left -= seg[i]; } c.stroke(); };
    for (const q of ARROWS) st((k - q.from) / (q.to - q.from), q.pts); }, {args: [{}]});
  const leaf = face(0.32, 0.218, page.tex, [0, 0.0128, 0], {lit: true}); leaf.material.roughness = 0.95; leaf.rotation.x = -Math.PI / 2; leaf.receiveShadow = true; g.add(leaf); let key = '';
  return {group: g, set(s) { const k = JSON.stringify(s); if (k !== key) { key = k; page.redraw(s); } }, at(k) { const q = ARROWS.find(a => k <= a.to) || ARROWS[ARROWS.length - 1], u = clamp01((k - q.from) / (q.to - q.from)), n = q.pts.length - 1, i = Math.min(n - 1, Math.floor(u * n)), f = u * n - i, x = q.pts[i][0] + (q.pts[i + 1][0] - q.pts[i][0]) * f, y = q.pts[i][1] + (q.pts[i + 1][1] - q.pts[i][1]) * f; return {x: (x / 1320 - 0.5) * 0.32, z: (y / 900 - 0.5) * 0.218, up: k > q.to || k < q.from ? 1 : 0}; }};
}
const ARROWS = [{from: 0, to: 0.26, pts: [[880, 640], [882, 460], [880, 270]]}, {from: 0.31, to: 0.46, pts: [[820, 352], [880, 262], [942, 350]]}, {from: 0.54, to: 0.8, pts: [[1090, 262], [1092, 450], [1090, 638]]}, {from: 0.85, to: 1, pts: [[1030, 552], [1090, 646], [1152, 550]]}];
