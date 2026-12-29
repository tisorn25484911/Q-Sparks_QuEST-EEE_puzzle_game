// Title lettering for the story film: brass capitals and figures with a dark line let into them, as signwriters in Brussels cut them in the
// years of this story. Drawn for the first film, with the letters that the second one needs as well. Each letter is bent from circles and straight lines, and is one unit tall.
import * as THREE from 'three';

const S = 0.15, // how thick a stroke is
  h = S / 2,
  T = 1 - h,
  D = Math.PI / 180;
const arc = (cx, cy, r, a, b) => {
  const n = Math.max(8, Math.ceil(Math.abs(b - a) / 4));
  return Array.from({length: n + 1}, (_, i) => {
    const t = (a + ((b - a) * i) / n) * D;
    return [cx + r * Math.cos(t), cy + r * Math.sin(t)];
  });
};
// the straight line that leaves a circle without a corner, down to the foot of the letter
const leave = (cx, cy, r, a) => {
  const t = a * D,
    x = cx + r * Math.cos(t),
    y = cy + r * Math.sin(t);
  return [x + (Math.sin(t) * y) / Math.cos(t), 0];
};
// each letter: [width, stroke, stroke, ...]. A stroke is a list of points, and one that ends where it began is closed
const O = 0.5 - h,
  N = 0.27,
  P = 0.25;
const GLYPHS = {
  1: [0.3, [[0.02, 0.77], [0.3 - h, T - 0.03], [0.3 - h, 0]]],
  2: [0.66, [...arc(0.33, T - N + 0.01, N - 0.01, 168, -38), [h + 0.05, h], [0.66, h]]],
  7: [0.64, [[0, T], [0.64 - h * 0.5, T], [0.2, 0]]],
  9: [0.72, arc(0.36, T - N - 0.005, N + 0.005, 0, 360), [[0.36 + (N + 0.005) * Math.cos(-24 * D), T - N - 0.005 + (N + 0.005) * Math.sin(-24 * D)], leave(0.36, T - N - 0.005, N + 0.005, -24)]],
  B: [0.62, [[h, 0], [h, 1]], [[S, T], ...arc(0.55 - h - 0.1975, T - 0.1975, 0.1975, 90, -90), [S, 0.53]], [[S, 0.53], ...arc(0.62 - h - 0.2275, 0.3025, 0.2275, 90, -90), [S, h]]],
  D: [0.8, [[h, 0], [h, 1]], [[S, T], ...arc(0.8 - h - O, 0.5, O, 90, -90), [S, h]]],
  E: [0.56, [[h, 0], [h, 1]], [[S, T], [0.56, T]], [[S, 0.5], [0.48, 0.5]], [[S, h], [0.56, h]]],
  F: [0.54, [[h, 0], [h, 1]], [[S, T], [0.54, T]], [[S, 0.5], [0.46, 0.5]]],
  G: [0.98, [...arc(0.5, 0.5, O, 46, 360), [0.58, 0.5]]],
  H: [0.76, [[h, 0], [h, 1]], [[0.76 - h, 0], [0.76 - h, 1]], [[S, 0.5], [0.76 - S, 0.5]]],
  I: [S, [[h, 0], [h, 1]]],
  M: [0.94, [[h, 0], [h, 1]], [[S * 0.6, 0.985], [0.47, 0.16], [0.94 - S * 0.6, 0.985]], [[0.94 - h, 0], [0.94 - h, 1]]],
  N: [0.76, [[h, 0], [h, 1]], [[S * 0.55, 0.985], [0.76 - S * 0.55, 0.015]], [[0.76 - h, 0], [0.76 - h, 1]]],
  O: [1, arc(0.5, 0.5, O, 0, 360)],
  P: [0.6, [[h, 0], [h, 1]], [[S, T], ...arc(0.6 - h - P, T - P, P, 90, -90), [S, T - 2 * P]]],
  R: [0.64, [[h, 0], [h, 1]], [[S, T], ...arc(0.6 - h - P, T - P, P, 90, -90), [S, T - 2 * P]], [[0.3, T - 2 * P - h * 0.6], [0.6, 0]]],
  T: [0.62, [[0, T], [0.62, T]], [[0.31, 1 - S], [0.31, 0]]],
  ' ': [0.34]
};

/** A word as one solid shape, centred on x = 0 and standing on y = 0. The line let into each stroke is dark, the rest is brass. */
export function solid(word, {gap = 0.2, depth = 0.2, bevel = 0.018, cut = 0.021} = {}) {
  const pos = [],
    col = [],
    brass = new THREE.Color('#d9ab5c'),
    dark = new THREE.Color('#120d07'),
    tri = (c, ...p) => {
      for (const q of p) {
        pos.push(...q);
        col.push(c.r, c.g, c.b);
      }
    };
  // the section of a stroke from the back on one side to the back on the other, with the groove in the middle
  const ring = [[-h, -depth], [-h, -bevel], [-h + bevel, 0], [-cut, 0], [-cut * 0.72, -0.024], [cut * 0.72, -0.024], [cut, 0], [h - bevel, 0], [h, -bevel], [h, -depth]],
    tone = [brass, brass, brass, dark, dark, dark, brass, brass, brass];
  let x = 0;
  const strokes = [];
  for (const ch of word) {
    const g = GLYPHS[ch];
    if (!g) throw new Error('No letter for ' + ch);
    for (const s of g.slice(1)) {
      const p = s.filter((q, i) => !i || Math.hypot(q[0] - s[i - 1][0], q[1] - s[i - 1][1]) > 1e-5).map(q => [q[0] + x, q[1]]),
        e = p[p.length - 1],
        closed = Math.hypot(p[0][0] - e[0], p[0][1] - e[1]) < 1e-3;
      strokes.push({p: closed ? p.slice(0, -1) : p, closed});
    }
    x += g[0] + gap;
  }
  const width = x - gap;
  for (const {p, closed} of strokes) {
    const n = p.length,
      dir = (i, j) => {
        const a = p[j][0] - p[i][0],
          b = p[j][1] - p[i][1],
          l = Math.hypot(a, b);
        return [a / l, b / l];
      };
    const sect = p.map((q, i) => {
      const a = i || closed ? dir((i + n - 1) % n, i) : null,
        b = i < n - 1 || closed ? dir(i, (i + 1) % n) : null,
        u = a || b,
        v = b || a;
      let nx = -(u[1] + v[1]),
        ny = u[0] + v[0];
      const l = Math.hypot(nx, ny);
      nx /= l;
      ny /= l;
      const k = 1 / Math.max(0.42, nx * -u[1] + ny * u[0]); // corners are cut at half their angle
      return ring.map(([o, z]) => [q[0] + nx * o * k - width / 2, q[1] + ny * o * k, z]);
    });
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const A = sect[i],
        B = sect[(i + 1) % n];
      for (let k = 0; k < ring.length - 1; k++) tri(tone[k], A[k], B[k], B[k + 1], A[k], B[k + 1], A[k + 1]);
    }
    if (!closed)
      for (const [E, flip] of [
        [sect[0], 1],
        [sect[n - 1], 0]
      ])
        for (let k = 1; k < ring.length - 1; k++) tri(brass, ...(flip ? [E[0], E[k], E[k + 1]] : [E[k + 1], E[k], E[0]]));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  g.userData.width = width;
  return g;
}
