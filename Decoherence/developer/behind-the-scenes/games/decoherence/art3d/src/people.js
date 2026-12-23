// Nok and Imani, seen the way a colleague sees them: from behind, or as a pair of hands at work. Both are made up from soft
// shapes (sdf.js). Their faces stay turned away, so nothing here pretends to be a face that speaks.
import * as THREE from 'three';
import { capsule, ellipsoid, roundBox, blend, wrinkled, mesh } from './sdf.js';
import { fbm } from './core.js';

// A knitted or woven surface: a small repeating bump.
let WEAVE = null, KNIT = null;
const tile = (draw, n = 64) => { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const weave = () => WEAVE || (WEAVE = tile((g, n) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = 120 + 60 * Math.sin((x + y) / n * Math.PI * 16) * 0.5 + ((x * 7 + y * 13) % 11) * 4; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 1, 1); } }));
const knit = () => KNIT || (KNIT = tile((g, n) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * 8, v = y / n * 8, s = Math.abs(((u % 1) - 0.5) * 2), w = 0.5 + 0.5 * Math.sin((v + s * 0.7) * Math.PI * 2), k = 60 + 170 * (1 - s * s) * (0.6 + 0.4 * w); g.fillStyle = `rgb(${k},${k},${k})`; g.fillRect(x, y, 1, 1); } }, 128));
export const cloth = (color, o = {}) => { const m = new THREE.MeshPhysicalMaterial({color, roughness: o.rough ?? 0.82, metalness: 0, envMapIntensity: 0.5, sheen: o.sheen ?? 0.3, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.4), clearcoat: o.coat ?? 0, clearcoatRoughness: 0.45}); m.bumpMap = weave(); m.bumpScale = o.bump ?? 0.6; return m; };
const part = (f, step, mat) => { const m = new THREE.Mesh(mesh(f, step), mat); m.castShadow = m.receiveShadow = true; return m; };

// ---------- hands ----------
const FINGER = [[-0.031, 0.000, -0.046, [0.040, 0.025, 0.020], 0.0098], [-0.0095, 0.003, -0.051, [0.045, 0.028, 0.021], 0.0100], [0.0125, 0.002, -0.048, [0.041, 0.026, 0.020], 0.0096], [0.0325, -0.003, -0.040, [0.031, 0.019, 0.017], 0.0086]];
// curl: for each finger three bends in radians, towards the palm. spread turns the fingers apart. thumb: three points.
export function handShape(o) {
  const parts = [], palm = roundBox([0, 0, -0.004], [0.041, 0.0145, 0.047], 0.0145); palm.k = 0.012; parts.push(palm);
  const heel = ellipsoid([-0.018, -0.006, 0.022], [0.024, 0.017, 0.032]); heel.k = 0.012; parts.push(heel);
  FINGER.forEach(([x, y, z, L, r], i) => { let a = 0, p = [x, y, z]; const s = (o.spread ?? 0.06) * (i - 1.4) + (o.lean?.[i] || 0); L.forEach((l, j) => { a += o.curl[i][j]; const q = [p[0] + Math.sin(s) * Math.cos(a) * l, p[1] - Math.sin(a) * l, p[2] - Math.cos(s) * Math.cos(a) * l]; const c = capsule(p, q, r * (1 - j * 0.07), r * (0.93 - j * 0.07)); c.k = 0.0045; parts.push(c); p = q; }); });
  const T = o.thumb || [[-0.032, -0.006, 0.018], [-0.058, -0.012, -0.012], [-0.066, -0.016, -0.040], [-0.064, -0.018, -0.060]]; for (let j = 0; j < 3; j++) { const c = capsule(T[j], T[j + 1], 0.0135 - j * 0.0016, 0.0122 - j * 0.0016); c.k = 0.007; parts.push(c); }
  const wrist = capsule([0, 0, 0.040], [0.001, 0.001, 0.115], 0.0245, 0.0255); wrist.k = 0.016; parts.push(wrist);
  return blend(parts, 0.006);
}
export function hand(o, mats, step = 0.0024) {
  const g = new THREE.Group(), skin = part(wrinkled(handShape(o), 0.0004, 190), step, mats.glove); g.add(skin);
  // the rolled edge of the glove, and the sleeve that follows the arm back out of the picture
  const roll = new THREE.Mesh(new THREE.TorusGeometry(0.0262, 0.0026, 8, 32), mats.glove); roll.position.set(0.001, 0.001, 0.106); g.add(roll);
  const e = o.elbow || [0.03, 0.05, 0.34], sleeve = part(wrinkled(blend([capsule([0.001, 0.002, 0.118], e, 0.0345, 0.047)], 0.01), 0.0034, 58), 0.005, mats.sleeve); g.add(sleeve);
  if (o.mirror) g.scale.x = -1; g.traverse(m => { if (m.isMesh) m.castShadow = true; }); return g;
}
export const POSE = {
  rest: {curl: [[0.16, 0.22, 0.14], [0.14, 0.24, 0.16], [0.16, 0.26, 0.18], [0.2, 0.28, 0.2]], spread: 0.09},
  press: {curl: [[0.5, 0.62, 0.38], [0.52, 0.7, 0.4], [0.56, 0.72, 0.42], [0.6, 0.7, 0.4]], spread: 0.07, thumb: [[-0.032, -0.006, 0.018], [-0.056, -0.010, -0.008], [-0.062, -0.020, -0.036], [-0.054, -0.034, -0.054]]},
  grip: {curl: [[0.95, 1.05, 0.7], [1.0, 1.1, 0.75], [1.0, 1.1, 0.8], [1.0, 1.05, 0.8]], spread: 0.03, thumb: [[-0.032, -0.008, 0.016], [-0.052, -0.026, -0.010], [-0.046, -0.046, -0.030], [-0.026, -0.058, -0.040]]},
  write: {curl: [[0.62, 0.72, 0.28], [0.86, 0.98, 0.5], [1.15, 1.25, 0.8], [1.2, 1.25, 0.85]], spread: 0.02, lean: [-0.05, -0.05, 0, 0], thumb: [[-0.032, -0.008, 0.014], [-0.054, -0.028, -0.014], [-0.050, -0.048, -0.040], [-0.036, -0.058, -0.062]]}
};
// where the pencil's point is, in the frame of the writing hand
export const NIB = new THREE.Vector3(-0.0365, -0.084, -0.0945);
export function pencil(color = 0xB98A3A) {
  const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({color: 0xd9b98a, roughness: 0.8}), lead = new THREE.MeshStandardMaterial({color: 0x25282b, roughness: 0.5});
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.0036, 0.0036, 0.135, 6), new THREE.MeshPhysicalMaterial({color, roughness: 0.42, clearcoat: 0.5})); b.position.y = 0.016 + 0.0675; const c = new THREE.Mesh(new THREE.ConeGeometry(0.0036, 0.013, 6), wood); c.rotation.x = Math.PI; c.position.y = 0.0095; const l = new THREE.Mesh(new THREE.ConeGeometry(0.0011, 0.004, 6), lead); l.rotation.x = Math.PI; l.position.y = 0.002; g.add(b, c, l); g.traverse(m => { m.castShadow = true; }); return g;
}
export function writingHand(mats, tool) {
  const g = new THREE.Group(), h = hand({...POSE.write, elbow: [0.05, 0.03, 0.36]}, mats); g.add(h);
  const p = tool || pencil(); p.position.copy(NIB); const top = new THREE.Vector3(-0.0485, 0.004, -0.020); p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.sub(NIB).normalize()); h.add(p); g.tool = p; g.hand = h;
  // the group's origin is the point of the pencil, so it is put down where the line is drawn
  h.position.copy(NIB).multiplyScalar(-1); const turn = new THREE.Group(); g.remove(h); turn.add(h); turn.rotation.set(0, 0.62, -0.5, 'YXZ'); g.add(turn); return g;
}

// ---------- figures, seen from behind (they face away, towards -z) ----------
// arms: for each side the shoulder, elbow and wrist. Metres, feet at y = 0.
// Cloth hangs: upright folds in the skirt of a coat, short creases across the back and at the bend of the arms.
const draped = (f, k = 1) => { const g = (x, y, z) => { const d = f(x, y, z); if (d > 0.03 || d < -0.03) return d; const a = Math.atan2(x, z), s = Math.max(0, Math.min(1, (1.0 - y) / 0.28)); return d + k * (0.0066 * s * Math.sin(a * 8 + 1.2 * Math.sin(y * 4)) + 0.0024 * (1 - s * 0.7) * Math.sin(y * 31 + 5 * Math.sin(x * 5 + z * 3)) * Math.sin(x * 11 + 2 * Math.sin(y * 6))); }; g.box = f.box; return g; };
function body(o, mats) {
  const g = new THREE.Group(), S = o.width || 0.17, B = [];
  B.push(capsule([-S + 0.03, 1.372, 0.0], [S - 0.03, 1.372, 0.0], 0.052), capsule([-0.05, 1.42, 0], [0.05, 1.42, 0], 0.045), ellipsoid([0, 1.22, 0.004], [S + 0.004, 0.19, 0.108]), ellipsoid([0, 1.04, 0], [S - 0.022, 0.18, 0.104]), ellipsoid([0, 0.9, 0.006], [S - 0.004, 0.16, 0.122]));
  if (o.long) B.push(capsule([-0.03, 0.88, 0.004], [-0.05, 0.50, 0.004], S - 0.052, S - 0.028), capsule([0.03, 0.88, 0.004], [0.05, 0.50, 0.004], S - 0.052, S - 0.028));
  for (const [a, b, c] of o.arms) B.push(capsule(a, b, 0.052, 0.045), capsule(b, c, 0.045, 0.039));
  let shape = draped(blend(B, 0.034), o.drape ?? 1);
  if (o.long) { const whole = shape; shape = (x, y, z) => Math.max(whole(x, y, z), 0.56 - y + 0.006 * Math.sin(x * 22)); shape.box = [whole.box[0], [0.53, whole.box[1][1]], whole.box[2]]; }
  g.add(part(shape, 0.0105, mats.coat));
  const neck = part(blend([capsule([0, 1.38, 0.008], [0, 1.52, -0.004], 0.056, 0.052)], 0.01), 0.008, mats.skin); g.add(neck);
  return g;
}
function head(mats) { const parts = [ellipsoid([0, 1.625, -0.012], [0.076, 0.108, 0.094]), ellipsoid([0, 1.565, -0.052], [0.056, 0.058, 0.052])]; for (const s of [-1, 1]) { const e = ellipsoid([s * 0.079, 1.608, -0.002], [0.011, 0.030, 0.018], [0, s * 0.35, 0]); e.k = 0.008; parts.push(e); } return part(blend(parts, 0.03), 0.0055, mats.skin); }

// Nok: an ochre raincoat with its hood down, a knitted hat, hair tied low.
export function buildNok(env) {
  const g = new THREE.Group(), M = {coat: cloth(0xA8792C, {rough: 0.74, coat: 0.08, bump: 0.9, sheen: 0.12}), skin: new THREE.MeshPhysicalMaterial({color: 0x9a6a4a, roughness: 0.58, sheen: 0.4, sheenColor: new THREE.Color('#d99a72')}), glove: new THREE.MeshPhysicalMaterial({color: 0x9a6a4a, roughness: 0.56}), sleeve: null};
  M.sleeve = M.coat; for (const m of Object.values(M)) { m.envMap = env; m.envMapIntensity = 0.55; }
  const b = body({width: 0.165, long: true, arms: [[[-0.150, 1.352, 0], [-0.225, 1.12, -0.05], [-0.215, 1.062, -0.28]], [[0.150, 1.352, 0], [0.235, 1.12, -0.02], [0.225, 1.062, -0.28]]]}, M); g.add(b);
  const top = new THREE.Group(); g.add(top); g.head = top; top.position.y = -0.03; top.add(head(M));
  const hood = part(draped(blend([ellipsoid([0, 1.435, 0.040], [0.104, 0.052, 0.082]), ellipsoid([0, 1.402, 0.092], [0.088, 0.066, 0.046]), capsule([0, 1.372, 0.112], [0, 1.300, 0.112], 0.040, 0.016)], 0.035), 1.1), 0.0075, M.coat); g.add(hood);
  const hairM = new THREE.MeshPhysicalMaterial({color: 0x15110f, roughness: 0.5, sheen: 0.6, sheenColor: new THREE.Color('#5b5048'), envMap: env, envMapIntensity: 0.4});
  top.add(part(wrinkled(blend([ellipsoid([0, 1.612, 0.016], [0.080, 0.092, 0.078]), ellipsoid([0, 1.532, 0.074], [0.030, 0.036, 0.028]), capsule([0, 1.518, 0.086], [0.012, 1.402, 0.128], 0.022, 0.008)], 0.018), 0.0016, 120), 0.006, hairM));
  // the hat: a ribbed dome with a folded brim
  const wool = cloth(0x2F6A66, {rough: 0.95, bump: 2.6, sheen: 0.8}); wool.bumpMap = knit(); wool.envMap = env; const P = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI / 2; P.push(new THREE.Vector2(Math.cos(a) ** 0.8 * 0.096, Math.sin(a) * 0.098)); }
  const dome = new THREE.Mesh(new THREE.LatheGeometry(P, 72), wool); dome.scale.z = 1.14; const brim = new THREE.Mesh(new THREE.LatheGeometry([[0.094, -0.004], [0.103, 0.0], [0.106, 0.018], [0.103, 0.036], [0.095, 0.040]].map(p => new THREE.Vector2(...p)), 72), wool); brim.scale.z = 1.12;
  for (const m of [dome, brim]) { const u = m.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 7, u.getY(i) * (m === dome ? 2.2 : 0.8)); m.position.set(0, 1.652, -0.010); m.rotation.x = -0.10; m.castShadow = true; top.add(m); }
  const trouser = cloth(0x232c36); for (const s of [-1, 1]) g.add(part(wrinkled(blend([capsule([s * 0.082, 0.82, 0], [s * 0.09, 0.44, -0.01], 0.082, 0.062), capsule([s * 0.09, 0.44, -0.01], [s * 0.095, 0.07, 0.01], 0.060, 0.052)], 0.03), 0.004, 34), 0.014, trouser));
  for (const s of [-1, 1]) { const h = hand({...POSE.grip, mirror: s < 0, elbow: [0.0, 0.03, 0.16]}, M, 0.004); h.position.set(s * 0.222, 1.058, -0.325); h.rotation.set(0.05, 0, 0); g.add(h); }
  return g;
}
// Imani: a white coat, short full hair, the arms of her glasses. One hand goes up to steady them (raise 0..1).
export function buildImani(env) {
  const g = new THREE.Group(), M = {coat: cloth(0xAEB6B8, {rough: 0.9, bump: 0.8, sheen: 0.1}), skin: new THREE.MeshPhysicalMaterial({color: 0x5b3a28, roughness: 0.55, sheen: 0.5, sheenColor: new THREE.Color('#a56c48')}), glove: null, sleeve: null};
  M.glove = M.skin; M.sleeve = M.coat; for (const m of new Set(Object.values(M))) { m.envMap = env; m.envMapIntensity = 0.55; }
  g.add(body({width: 0.168, long: true, arms: [[[-0.150, 1.352, 0], [-0.222, 1.10, -0.05], [-0.13, 1.02, -0.27]]]}, M));
  const top = new THREE.Group(); g.add(top); g.head = top; top.position.y = -0.04; top.add(head(M));
  const n = fbm(64, 4, 71), f = ellipsoid([0, 1.668, 0.004], [0.108, 0.104, 0.112]), afro = (x, y, z) => { const a = Math.atan2(z, x) / Math.PI * 32 + 32, b = (y - 1.55) * 260, v = n[(Math.floor(b) & 63) * 64 + (Math.floor(a) & 63)]; return Math.max(f(x, y, z), -(y - 1.575 + z * 0.12)) + (v - 0.5) * 0.007 + 0.0016 * Math.sin(x * 420) * Math.sin(y * 390) * Math.sin(z * 400); }; afro.box = [[-0.13, 0.13], [1.55, 1.79], [-0.13, 0.135]];
  const hairM = new THREE.MeshStandardMaterial({color: 0x18120f, roughness: 1, envMap: env, envMapIntensity: 0.25}); top.add(part(afro, 0.005, hairM));
  const wire = new THREE.MeshStandardMaterial({color: 0xC9A45C, metalness: 1, roughness: 0.3, envMap: env, envMapIntensity: 1.6}); for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(s * 0.070, 1.634, -0.112), new THREE.Vector3(s * 0.0865, 1.634, -0.05), new THREE.Vector3(s * 0.0885, 1.632, 0.0), new THREE.Vector3(s * 0.086, 1.606, 0.022)]), 24, 0.0022, 6), wire); top.add(a); }
  // the right arm, bent up to the glasses
  const arm = new THREE.Group(); g.add(arm); g.arm = arm; arm.position.set(0.150, 1.352, 0);
  const up = part(wrinkled(blend([capsule([0, 0, 0], [0.075, -0.235, -0.075], 0.052, 0.045)], 0.02), 0.003, 40), 0.011, M.coat), low = new THREE.Group(); low.position.set(0.075, -0.235, -0.075); low.add(part(wrinkled(blend([capsule([0, 0, 0], [0, 0, -0.225], 0.047, 0.036)], 0.02), 0.003, 40), 0.011, M.coat));
  const h = hand({...POSE.press, elbow: [0, 0, 0.13]}, M, 0.004); h.position.set(0, 0.004, -0.305); h.rotation.set(0, 0, 0.5); low.add(h); arm.add(up, low); g.fore = low;
  g.raise = k => { low.rotation.set(0.32 + 1.62 * k, 0.55 - 0.28 * k, 0.1); arm.rotation.set(-0.1 - 0.35 * k, 0, 0.18 * k); }; g.raise(0); return g;
}
