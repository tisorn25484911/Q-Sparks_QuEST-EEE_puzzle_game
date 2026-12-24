// The parts that every instrument is made of: boxes with a soft edge, rods, cables, bent coaxial line, connectors, screws, letters.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp01 } from './core.js';
import { measured } from './models.js';
import { panel, say, FONT } from './screens.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z), glowing = (col, k = 1) => new THREE.MeshBasicMaterial({color: new THREE.Color(col).multiplyScalar(k)});
const solid = m => { m.castShadow = m.receiveShadow = true; return m; };
export const rbox = (w, h, d, r, mat, at) => { const m = solid(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), mat)); if (at) m.position.set(...at); return measured(m, ((w * 7.3 + h * 3.1) % 1)); };
export const rod = (a, b, r, mat, n = 18) => { const A = V(...a), B = V(...b), m = solid(new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), n), mat)); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), B.sub(A).normalize()); return m; };
export const cable = (pts, r, mat, n = 48, k = 10) => solid(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, k), mat));
// A turned part. The outline may be given in either direction: it is laid so that the outside looks out.
export const turned = (pts, mat, n = 64) => { const z = pts.length - 1, out = pts.reduce((s, p, i) => i ? s + pts[i - 1][0] * p[1] - p[0] * pts[i - 1][1] : s, pts[z][0] * pts[z][1] - pts[0][0] * pts[0][1]) >= 0, P = out ? pts : [...pts].reverse(); return solid(new THREE.Mesh(new THREE.LatheGeometry(P.map(p => new THREE.Vector2(...p)), n), mat)); };
export const easeTo = (v, to, dt, k = 6) => { const n = v + (to - v) * clamp01(dt * k); return Math.abs(to - n) < 1e-3 ? to : n; };
export const face = (w, h, tex, at, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), o.lit ? new THREE.MeshStandardMaterial({map: tex, roughness: 0.7, metalness: 0, transparent: !!o.clear, depthWrite: !o.clear}) : new THREE.MeshBasicMaterial({map: tex, transparent: !!o.clear, depthWrite: !o.clear})); if (at) m.position.set(...at); if (o.gain) m.material.color.setScalar(o.gain); if (o.clear) m.renderOrder = 2; m.receiveShadow = !!o.lit; m.userData.thin = true; return m; };

// Coaxial line that was bent by hand: straight runs with a round corner between them.
export function coax(pts, r, mat, bend = 0.028, k = 10) {
  const P = pts.map(p => V(...p)), path = new THREE.CurvePath(); let from = P[0];
  for (let i = 1; i < P.length - 1; i++) { const a = P[i - 1], b = P[i], c = P[i + 1], q = Math.min(bend, a.distanceTo(b) / 2.02, b.distanceTo(c) / 2.02), u = b.clone().sub(a).setLength(q), v = c.clone().sub(b).setLength(q), s = b.clone().sub(u), e = b.clone().add(v); path.add(new THREE.LineCurve3(from, s)); path.add(new THREE.CubicBezierCurve3(s, s.clone().addScaledVector(u, 0.55), e.clone().addScaledVector(v, -0.55), e)); from = e; }
  path.add(new THREE.LineCurve3(from, P[P.length - 1])); return solid(new THREE.Mesh(new THREE.TubeGeometry(path, Math.max(16, (P.length - 1) * 14), r, k), mat));
}

// Lettering printed or cut on a surface. em is the height of the type in metres, so that sizes can be compared across the room.
// Light letters carry a little light of their own (glow), because a label that cannot be read is not a label.
const ruler = document.createElement('canvas').getContext('2d');
export function words(text, em, at, o = {}) {
  const px = 72, weight = o.weight || 600, space = (o.space ?? 0.01) * px; ruler.font = `${weight} ${px}px ${o.font || FONT}`; ruler.letterSpacing = `${space}px`; const w = Math.ceil(ruler.measureText(text).width) + 16, h = Math.ceil(px * 1.36);
  const p = panel(w, h, c => say(c, text, 8, h * 0.52, px, o.color || '#E6ECEE', {base: 'middle', weight, space, font: o.font})), W = w / px * em, m = face(W, h / px * em, p.tex, [at[0] + (o.align === 'left' ? W / 2 - 8 / px * em : o.align === 'right' ? -W / 2 + 8 / px * em : 0), at[1], at[2]], {lit: !!o.lit, clear: true}); if (!o.lit) m.material.color.setScalar(o.glow ?? 0.62); m.userData.w = W; return m;
}
export const flat = (m, p, turn = 0) => { m.rotation.set(-Math.PI / 2, 0, turn); m.position.set(...p); return m; };

// Small things of which there are many: one shape, drawn once for all places. list holds [x, y, z] or [x, y, z, size].
const M4 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), S1 = new THREE.Vector3();
export function many(geo, mat, list, turn, cast = true) { const m = new THREE.InstancedMesh(geo, mat, list.length), q = turn ? new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)) : Q0; list.forEach((p, i) => { M4.compose(V(p[0], p[1], p[2]), q, S1.setScalar(p[3] || 1)); m.setMatrixAt(i, M4); }); m.castShadow = cast; m.receiveShadow = true; m.userData.thin = true; return m; }

// Connectors of the kind that microwave lines are screwed to: a thread, and a nut with six sides. They look along +z.
const zed = g => g.rotateX(Math.PI / 2), NUT = zed(new THREE.CylinderGeometry(0.0052, 0.0052, 0.0058, 6)).translate(0, 0, 0.0092), STEM = mergeGeometries([zed(new THREE.CylinderGeometry(0.0030, 0.0030, 0.0062, 14)).translate(0, 0, 0.0031), zed(new THREE.CylinderGeometry(0.0062, 0.0062, 0.0016, 20)).translate(0, 0, 0.0008), zed(new THREE.CylinderGeometry(0.0036, 0.0036, 0.0036, 14)).translate(0, 0, 0.0136)]), JACK = mergeGeometries([zed(new THREE.CylinderGeometry(0.0062, 0.0062, 0.0018, 20)).translate(0, 0, 0.0009), zed(new THREE.CylinderGeometry(0.0031, 0.0034, 0.0085, 16)).translate(0, 0, 0.0052)]);
export const jacks = (M, list) => many(JACK, M.gold, list, null, false);
export const plugs = (M, list, turn) => { const g = new THREE.Group(); g.add(many(NUT, M.gold, list, turn), many(STEM, M.gold, list, turn, false)); return g; };

// Screws with a six-sided hole, sunk a little into the panel. at: [x, y, z]
const HEAD = zed(new THREE.CylinderGeometry(0.0062, 0.0066, 0.0030, 24)).translate(0, 0, 0.0015), HOLE = zed(new THREE.CylinderGeometry(0.0033, 0.0033, 0.0004, 6)).translate(0, 0, 0.0031);
export function screws(M, list) { const g = new THREE.Group(); g.add(many(HEAD, M.steel, list, null, false), many(HOLE, M.black, list, null, false)); return g; }
export const corners = (w, h, z, at = [0, 0]) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => [at[0] + x * w / 2, at[1] + y * h / 2, z]);

// Aluminium profile with a slot along each side, the kind that laboratories build frames from. It stands along y, from 0 to h.
export function profile(h, s, mat, at) {
  const a = s / 2, g = s * 0.10, d = s * 0.17, c = s * 0.035, P = []; for (let k = 0; k < 4; k++) { const t = k * Math.PI / 2, C = Math.round(Math.cos(t)), S = Math.round(Math.sin(t)); for (const [x, y] of [[-a + c, -a], [-g, -a], [-g, -a + d], [g, -a + d], [g, -a], [a - c, -a]]) P.push([x * C - y * S, x * S + y * C]); }
  const q = new THREE.Shape(P.map(p => new THREE.Vector2(...p))), m = solid(new THREE.Mesh(new THREE.ExtrudeGeometry(q, {depth: h, bevelEnabled: false}), mat)); m.geometry.rotateX(-Math.PI / 2); if (at) m.position.set(...at); return m;
}
export const across = (len, s, mat, from, axis) => { const m = profile(len, s, mat, from); if (axis === 'x') m.rotation.z = -Math.PI / 2; else m.rotation.x = Math.PI / 2; return m; };

// A painted front with rows of slots, for air
export const slots = (M, w, n, y, z, step = 0.026, x = 0) => many(new RoundedBoxGeometry(w, 0.008, 0.004, 2, 0.0019), M.pit, Array.from({length: n}, (_, i) => [x, y + i * step, z]), null, false);
export const ringAt = (mat, x, y, r, w, z = 0.015) => { const m = solid(new THREE.Mesh(new THREE.TorusGeometry(r, w, 14, 64), mat)); m.position.set(x, y, z); return m; };

// Things that never move and are made of the same stuff become one shape, so the graphics card is asked fewer times.
export const moves = o => { o.userData.moves = true; return o; };
export function fuse(root) {
  root.updateWorldMatrix(true, true); const inv = root.matrixWorld.clone().invert(), by = new Map(), m4 = new THREE.Matrix4();
  (function walk(o) { for (const c of o.children) { if (c.userData.moves || !c.visible) continue; if (c.isMesh && !c.isInstancedMesh && !c.isSkinnedMesh && !Array.isArray(c.material) && !c.children.length) { const k = [c.material.uuid, c.castShadow, c.receiveShadow, c.renderOrder, !!c.userData.thin, !!c.geometry.attributes.bake].join(); if (!by.has(k)) by.set(k, []); by.get(k).push(c); } else walk(c); } })(root);
  for (const list of by.values()) { if (list.length < 2) continue; const [a] = list, keep = a.geometry.attributes.bake ? ['position', 'normal', 'uv', 'bake'] : ['position', 'normal', 'uv'];
    const G = list.map(m => { const s = m.geometry, g = new THREE.BufferGeometry(); for (const n of keep) if (s.attributes[n]) g.setAttribute(n, s.attributes[n].clone()); g.setIndex(s.index ? s.index.clone() : new THREE.BufferAttribute(Uint32Array.from({length: s.attributes.position.count}, (_, i) => i), 1)); return g.applyMatrix4(m4.multiplyMatrices(inv, m.matrixWorld)); });
    const one = new THREE.Mesh(mergeGeometries(G), a.material); one.castShadow = a.castShadow; one.receiveShadow = a.receiveShadow; one.renderOrder = a.renderOrder; one.userData.thin = a.userData.thin; list.forEach(m => m.parent.remove(m)); root.add(one); }
  return root;
}
