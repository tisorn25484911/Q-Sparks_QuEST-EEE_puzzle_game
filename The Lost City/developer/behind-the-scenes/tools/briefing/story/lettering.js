// Title lettering for the story film: capitals and figures bent from arcs of one thin line, after the spaced-out titles of
// desert science fiction. Drawn for this film; it copies no film's logo or font. Letters are one unit tall.
// lay('2078') gives the centre lines to draw flat; solid('2078') gives the same letters as solid 3D shapes.
import * as THREE from 'three';

export const S = 0.105;                 // thickness of the line
const h = S / 2, W = 0.84, Q = (0.5 - h) / 2, D = Math.PI / 180;
const arc = (cx, cy, rx, ry, a, b) => { const n = Math.max(6, Math.ceil(Math.abs(b - a) / 5)); return Array.from({length: n + 1}, (_, i) => { const t = (a + (b - a) * i / n) * D; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; }); };
const R = W / 2 - h, C = W / 2, T = 1 - h, G = 0.07;   // big radius, centre, top line, gap in a broken join
const bowl = 0.5 - h;                                  // radius of a full-height side arc
// each glyph: [width, stroke, stroke, ...]; a stroke is a list of points; a stroke that ends where it began is closed
const GLYPHS = {
  0: [W, [...arc(C, 1 - W / 2, R, R, 0, 180), ...arc(C, W / 2, R, R, 180, 360), [W - h, 1 - W / 2]]],
  1: [0.36, [[0.0, 0.76], [0.36 - h, T - 0.012], [0.36 - h, 0]]],
  2: [W, [[0.03, T], ...arc(W - h - Q, T - Q, Q, Q, 90, -90), ...arc(h + Q, h + Q, Q, Q, 90, 270), [W, h]]],
  7: [W, [[0, T], ...arc(W - h - 0.12, T - 0.12, 0.12, 0.12, 90, -8), ...arc(W + 0.52, 0.0, 1.02, 0.92, 125, 180).slice(3)]],
  8: [W, [...arc(W - h - Q, T - Q, Q, Q, -90, 90), ...arc(h + Q, T - Q, Q, Q, 90, 270), ...arc(W - h - Q, h + Q, Q, Q, 90, -90), ...arc(h + Q, h + Q, Q, Q, 270, 90), [W - h - Q, 0.5]]],
  D: [0.9, [[h, 0], [h, 1]], [[S + G, T], ...arc(0.9 - h - bowl, 0.5, bowl, bowl, 90, -90), [S + G, h]]],
  F: [0.74, [[h, 0], ...arc(h + 0.3, T - 0.3, 0.3, 0.3, 180, 90), [0.74, T]], [[S + G, 0.5], [0.62, 0.5]]],
  I: [S, [[h, 0], [h, 1]]],
  N: [W, [[h, 0], ...arc(C, 1 - W / 2, R, R, 180, 0), [W - h, 0]]],
  T: [W, [[0, T], [W, T]], [[C, 1 - S - G], [C, 0]]],
  ' ': [0.5]
};

/** Centre lines of a word, laid out from x = 0: {width, strokes: [{points, closed}]} */
export function lay(word, gap = 0.52) {
  let x = 0; const strokes = [];
  for (const ch of word) {
    const g = GLYPHS[ch]; if (!g) throw new Error('No glyph for ' + ch);
    for (const s of g.slice(1)) {
      const p = s.filter((q, i) => !i || Math.hypot(q[0] - s[i - 1][0], q[1] - s[i - 1][1]) > 1e-5).map(q => [q[0] + x, q[1]]);
      const e = p[p.length - 1], closed = Math.hypot(p[0][0] - e[0], p[0][1] - e[1]) < 1e-3;
      strokes.push({points: closed ? p.slice(0, -1) : p, closed});
    }
    x += g[0] + gap;
  }
  return {width: x - gap, strokes};
}

/** The same word as one solid shape with a small bevel on its front edges, centred on x = 0 and standing on y = 0. */
export function solid(word, {gap = 0.52, depth = 0.16, bevel = 0.016} = {}) {
  const {width, strokes} = lay(word, gap), pos = [], quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  const ring = [[-h, -depth], [-h, -bevel], [-h + bevel, 0], [h - bevel, 0], [h, -bevel], [h, -depth]];   // cross-section: across, back to front
  for (const {points: p, closed} of strokes) {
    const n = p.length, dir = (i, j) => { const x = p[j][0] - p[i][0], y = p[j][1] - p[i][1], l = Math.hypot(x, y); return [x / l, y / l]; };
    const sect = p.map((q, i) => {
      const a = i || closed ? dir((i + n - 1) % n, i) : null, b = i < n - 1 || closed ? dir(i, (i + 1) % n) : null, u = a || b, v = b || a;
      let nx = -(u[1] + v[1]), ny = u[0] + v[0]; const l = Math.hypot(nx, ny); nx /= l; ny /= l;
      const k = 1 / Math.max(0.35, nx * -u[1] + ny * u[0]);    // mitre at corners
      return ring.map(([o, z]) => [q[0] + nx * o * k - width / 2, q[1] + ny * o * k, z]);
    });
    for (let i = 0; i < (closed ? n : n - 1); i++) { const A = sect[i], B = sect[(i + 1) % n]; for (let k = 0; k < 5; k++) quad(A[k], B[k], B[k + 1], A[k + 1]); }
    if (!closed) for (const [E, flip] of [[sect[0], 1], [sect[n - 1], 0]]) for (let k = 1; k < 5; k++) { const t = [E[0], E[k], E[k + 1]]; pos.push(...(flip ? t : t.reverse()).flat()); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.userData.width = width;
  return g;
}
