// Soft shapes for people. A figure is a short list of rounded solids that melt into one another, and this file turns the list
// into a smooth mesh (naive surface nets). Nobody in the game is modelled on a real person.
import * as THREE from 'three';

const len = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z), mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h); };

// A capsule from a to b whose radius runs from ra to rb. squash flattens it along one axis (0 x, 1 y, 2 z).
export const capsule = (a, b, ra, rb = ra) => {
  const bax = b[0] - a[0], bay = b[1] - a[1], baz = b[2] - a[2], l2 = bax * bax + bay * bay + baz * baz || 1e-9, m = Math.max(ra, rb);
  const f = (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2], h = clamp((px * bax + py * bay + pz * baz) / l2, 0, 1); return len(px - bax * h, py - bay * h, pz - baz * h) - mix(ra, rb, h); };
  f.box = [0, 1, 2].map(i => [Math.min(a[i], b[i]) - m, Math.max(a[i], b[i]) + m]); return f;
};
export const ellipsoid = (c, r, rot) => {
  const q = rot ? new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)).invert() : null, v = new THREE.Vector3(), R = Math.max(...r);
  const f = (x, y, z) => { v.set(x - c[0], y - c[1], z - c[2]); if (q) v.applyQuaternion(q); const k0 = len(v.x / r[0], v.y / r[1], v.z / r[2]), k1 = len(v.x / (r[0] * r[0]), v.y / (r[1] * r[1]), v.z / (r[2] * r[2])); return k1 < 1e-9 ? -Math.min(...r) : k0 * (k0 - 1) / k1; };
  f.box = c.map((x, i) => [x - (rot ? R : r[i]), x + (rot ? R : r[i])]); return f;
};
export const roundBox = (c, h, r, rot) => {
  const q = rot ? new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)).invert() : null, v = new THREE.Vector3(), R = len(...h);
  const f = (x, y, z) => { v.set(x - c[0], y - c[1], z - c[2]); if (q) v.applyQuaternion(q); const dx = Math.abs(v.x) - h[0] + r, dy = Math.abs(v.y) - h[1] + r, dz = Math.abs(v.z) - h[2] + r; return len(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dy, dz), 0) - r; };
  f.box = c.map((x, i) => [x - (rot ? R : h[i]), x + (rot ? R : h[i])]); return f;
};
// Parts melt together over k metres. A part may carry its own k as part.k.
export function blend(parts, k) {
  // a part whose box is further away than the reach of the blend cannot change the surface, so it is skipped
  const B = parts.map(p => { const m = (p.k ?? k) + 0.012; return [p, p.k ?? k, p.box[0][0] - m, p.box[0][1] + m, p.box[1][0] - m, p.box[1][1] + m, p.box[2][0] - m, p.box[2][1] + m]; });
  const f = (x, y, z) => { let d = 0.05; for (let i = 0; i < B.length; i++) { const b = B[i]; if (x < b[2] || x > b[3] || y < b[4] || y > b[5] || z < b[6] || z > b[7]) continue; d = smin(d, b[0](x, y, z), b[1]); } return d; };
  f.box = [0, 1, 2].map(i => [Math.min(...parts.map(p => p.box[i][0])) - k, Math.max(...parts.map(p => p.box[i][1])) + k]); return f;
}
export const wrinkled = (f, amp, scale) => { const g = (x, y, z) => f(x, y, z) + amp * Math.sin(x * scale + 1.7 * Math.sin(y * scale * 0.7)) * Math.sin(y * scale * 0.9 + 1.3) * Math.sin(z * scale * 1.1 + x * scale * 0.4); g.box = f.box; return g; };
export const cut = (f, g, k = 0.004) => { const h = (x, y, z) => -smin(-f(x, y, z), g(x, y, z), k); h.box = f.box; return h; };

// f is a distance in metres and step the size of a cell. Returns an indexed geometry with smooth normals.
export function mesh(f, step) {
  const b = f.box.map(([a, c]) => [a - step * 2, c + step * 2]), n = b.map(([a, c]) => Math.ceil((c - a) / step) + 1), [nx, ny, nz] = n;
  const D = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[at(i, j, k)] = f(b[0][0] + i * step, b[1][0] + j * step, b[2][0] + k * step);
  const V = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [];
  const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  const c = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0; for (let q = 0; q < 8; q++) { c[q] = D[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]; if (c[q] < 0) mask |= 1 << q; }
    if (mask === 0 || mask === 255) continue;
    let x = 0, y = 0, z = 0, m = 0;
    for (const [p, q] of E) { if ((c[p] < 0) === (c[q] < 0)) continue; const t = c[p] / (c[p] - c[q]); x += mix(p & 1, q & 1, t); y += mix((p >> 1) & 1, (q >> 1) & 1, t); z += mix(p >> 2, q >> 2, t); m++; }
    V[at(i, j, k)] = P.length / 3; P.push(b[0][0] + (i + x / m) * step, b[1][0] + (j + y / m) * step, b[2][0] + (k + z / m) * step);
  }
  const quad = (a, d, e, g, flip) => { if (a < 0 || d < 0 || e < 0 || g < 0) return; flip ? I.push(a, e, d, d, e, g) : I.push(a, d, e, d, g, e); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = D[at(i, j, k)] < 0;
    if (s !== D[at(i + 1, j, k)] < 0) quad(V[at(i, j - 1, k - 1)], V[at(i, j, k - 1)], V[at(i, j - 1, k)], V[at(i, j, k)], !s);
    if (s !== D[at(i, j + 1, k)] < 0) quad(V[at(i - 1, j, k - 1)], V[at(i - 1, j, k)], V[at(i, j, k - 1)], V[at(i, j, k)], !s);
    if (s !== D[at(i, j, k + 1)] < 0) quad(V[at(i - 1, j - 1, k)], V[at(i, j - 1, k)], V[at(i - 1, j, k)], V[at(i, j, k)], !s);
  }
  const g = new THREE.BufferGeometry(), N = new Float32Array(P.length), e = step * 0.5;
  for (let q = 0; q < P.length; q += 3) { const [x, y, z] = [P[q], P[q + 1], P[q + 2]], a = f(x + e, y, z) - f(x - e, y, z), d = f(x, y + e, z) - f(x, y - e, z), h = f(x, y, z + e) - f(x, y, z - e), l = len(a, d, h) || 1; N[q] = a / l; N[q + 1] = d / l; N[q + 2] = h / l; }
  // a plain wrap for cloth and glove textures
  const U = new Float32Array(P.length / 3 * 2); for (let q = 0; q < P.length / 3; q++) { U[q * 2] = (P[q * 3] + P[q * 3 + 2]) * 4; U[q * 2 + 1] = P[q * 3 + 1] * 4; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(I);
  return g;
}
