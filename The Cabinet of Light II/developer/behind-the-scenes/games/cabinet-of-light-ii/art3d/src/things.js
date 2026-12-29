// The small things that lie about in a workshop: books, papers under a weight, wire, tools, jars, and round glass that has not been ground yet.
// Every one of them is put into the Kit of the bench or the shelf where it lies, so it costs no draw of its own.
import * as THREE from 'three';
import {V, rng, painted} from './core.js';
import {stock, glass, blown} from './kit.js';

let M = null;
// materials that only the small things use
export function sundries() {
  if (M) return M;
  const std = o => new THREE.MeshStandardMaterial(o),
    r = rng(63),
    fluff = painted(
      256,
      256,
      c => {
        c.fillStyle = '#808080';
        c.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 9000; i++) {
          const v = 70 + r() * 130,
            a = r() * 6.283,
            x = r() * 256,
            y = r() * 256,
            l = 3 + r() * 9;
          c.strokeStyle = `rgba(${v},${v},${v},0.34)`;
          c.lineWidth = 0.7;
          c.beginPath();
          c.moveTo(x, y);
          c.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + 0.7) * l * 1.6, y + Math.sin(a + 0.7) * l * 1.6);
          c.stroke();
        }
      },
      {repeat: [5, 5]}
    );
  M = {
    felt: std({side: THREE.DoubleSide, color: '#3d6b50', map: fluff, bumpMap: fluff, bumpScale: 1.6, roughness: 1, envMapIntensity: 0.12}),
    seam: std({color: '#b59a5e', roughness: 0.85, envMapIntensity: 0.2}),
    leather: std({color: '#4a2418', roughness: 0.58, envMapIntensity: 0.5}),
    wool: std({color: '#5b7486', map: fluff, bumpMap: fluff, bumpScale: 1.4, roughness: 0.94, envMapIntensity: 0.4, side: THREE.DoubleSide}),
    cloth: std({color: '#26343d', map: fluff, bumpMap: fluff, bumpScale: 1, roughness: 0.9, envMapIntensity: 0.3}),
    page: std({color: '#a3977c', roughness: 0.94, envMapIntensity: 0.2}),
    card: std({color: '#8a6d47', roughness: 0.9, envMapIntensity: 0.25}),
    red: std({color: '#7a231b', roughness: 0.6, envMapIntensity: 0.4}),
    bare: std({color: '#a98455', roughness: 0.78, envMapIntensity: 0.3}),
    chalk: std({color: '#d8d6c8', roughness: 0.95, envMapIntensity: 0.2}),
    edge: std({color: '#7da394', emissive: '#4f8a78', emissiveIntensity: 0.1, roughness: 0.12, envMapIntensity: 1.6}),
    blank: glass({base: 0.16, rim: 0.75, color: '#33504b', shine: 2.1, side: THREE.DoubleSide}),
    jar: glass({base: 0.05, rim: 0.62, color: '#38473f', shine: 1.7, side: THREE.DoubleSide})
  };
  return M;
}
const turned = (a, [x, y, z], b) => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return [b[0] + x * c + z * s, b[1] + y, b[2] - x * s + z * c];
};

// a book: two boards, a round back and the block of pages between them
export function book(k, at, w, h, d, turn = 0, mat) {
  const S = sundries(),
    p = (x, y, z) => turned(turn, [x, y, z], at),
    cover = mat || S.leather,
    t = Math.min(0.0032, h * 0.16);
  k.box(w, t, d, cover, p(0, t / 2, 0), [0, turn, 0], 0.001);
  k.box(w, t, d, cover, p(0, h - t / 2, 0), [0, turn, 0], 0.001);
  k.box(0.006, h, d, cover, p(-w / 2 + 0.001, h / 2, 0), [0, turn, 0], 0.0028);
  k.box(w - 0.012, h - t * 2, d - 0.012, S.page, p(0.002, h / 2, 0), [0, turn, 0], 0.001);
}
// loose sheets, one on another
export function sheets(k, at, n, w, d, turn = 0, seed = 5) {
  const r = rng(seed),
    S = sundries();
  for (let i = 0; i < n; i++) k.box(w, 0.0011, d, S.page, [at[0] + (r() - 0.5) * 0.012, at[1] + 0.0008 + i * 0.0013, at[2] + (r() - 0.5) * 0.012], [0, turn + (r() - 0.5) * 0.16, 0], 0.0003);
}
// a brass weight with a knob
export function weight(k, at, r = 0.022) {
  const S = stock();
  k.turn([[0, 0], [r, 0], [r * 1.04, r * 0.08], [r * 1.04, r * 0.7], [r * 0.9, r * 0.86], [r * 0.28, r * 0.98], [r * 0.24, r * 1.3], [r * 0.46, r * 1.55], [r * 0.44, r * 1.9], [0, r * 2.05]], S.brass, at, undefined, 32);
}
export function pencil(k, at, turn = 0, l = 0.15) {
  const S = sundries(),
    y = 0.0042;
  k.rod(0.0038, l, S.red, [at[0], at[1] + y, at[2]], [Math.PI / 2, 0, -turn], 6);
  k.turn([[0, 0.014], [0.0036, 0], [0, 0]], S.bare, turned(turn, [0, y, l / 2], at), [Math.PI / 2, 0, -turn], 6);
}
// a ring of spare wire, wound by hand
export function skein(k, at, R, mat, n = 9, seed = 3) {
  const r = rng(seed);
  for (let i = 0; i < n; i++)
    k.ring(R * (0.92 + r() * 0.14), 0.0017, mat, [at[0] + (r() - 0.5) * 0.008, at[1] + 0.002 + i * 0.0017, at[2] + (r() - 0.5) * 0.008], [Math.PI / 2 + (r() - 0.5) * 0.07, (r() - 0.5) * 0.07, r() * 6], Math.PI * 2, 44);
  k.ring(0.008, 0.002, mat, [at[0] + R * 0.98, at[1] + n * 0.0009 + 0.002, at[2]], [0, 0, 0], Math.PI * 2, 18);
}
// a turned handle with a steel blade
export function driver(k, at, turn = 0, l = 0.1) {
  const S = stock();
  const rot = [Math.PI / 2, 0, -turn],
    p = z => turned(turn, [0, 0.012, z], at);
  k.turn([[0, 0], [0.009, 0], [0.0115, 0.008], [0.0118, 0.04], [0.008, 0.062], [0.0095, 0.074], [0.006, 0.08], [0, 0.08]], S.mahogany, p(0.08), [-Math.PI / 2, 0, turn], 20);
  k.rod(0.0065, 0.012, S.brass, p(-0.004), rot, 16);
  k.rod(0.0026, l, S.steel, p(-l / 2 - 0.006), rot, 10);
  k.box(0.0072, 0.0012, 0.012, S.steel, p(-l - 0.006), [0, turn, 0], 0.0004);
}
export function pliers(k, at, turn = 0) {
  const S = stock(),
    y = 0.007;
  for (const s of [-1, 1]) {
    k.bend([turned(turn, [s * 0.004, y, -0.002], at), turned(turn, [s * 0.017, y, 0.032], at), turned(turn, [s * 0.015, y, 0.075], at), turned(turn, [s * 0.021, y, 0.108], at)], 0.0046, S.iron, 26, 8);
    k.box(0.008, 0.011, 0.04, S.steel, turned(turn, [s * 0.0046, y, -0.024], at), [0, turn + s * 0.09, 0], 0.003);
  }
  k.turn([[0, 0], [0.0095, 0], [0.0095, 0.012], [0.007, 0.015], [0, 0.015]], S.steel, turned(turn, [0, 0, 0], at), undefined, 20);
}
// dividers of brass and steel, lying on their side
export function dividers(k, at, turn = 0, open = 0.24) {
  const S = stock(),
    y = 0.006,
    l = 0.13;
  for (const s of [-1, 1]) {
    const e = [Math.sin((s * open) / 2), Math.cos(open / 2)],
      q = f => turned(turn, [e[0] * l * f, y, e[1] * l * f], at);
    k.span(0.0036, q(0.04), q(0.56), S.brass, 10);
    k.span(0.002, q(0.54), q(1), S.steel, 8);
  }
  k.turn([[0, 0], [0.009, 0], [0.01, 0.003], [0.01, 0.009], [0.004, 0.012], [0, 0.012]], S.brass, at, undefined, 24);
}
// a jar with a lid of brass. fill: what is in it, up to which part of its height
export function jar(k, g, at, r, h, fill, up = 0.5) {
  const S = stock(),
    G = sundries();
  k.put(blown([[r * 0.9, 0.001], [r, 0.006], [r, h * 0.5], [r, h * 0.82], [r * 0.8, h * 0.95], [r * 0.8, h]], 32, 4), G.jar, at);
  if (fill) k.rod(r * 0.93, h * up, fill, [at[0], at[1] + 0.003 + (h * up) / 2, at[2]], undefined, 28);
  k.turn([[0, 0], [r * 0.86, 0], [r * 0.88, 0.003], [r * 0.88, 0.012], [r * 0.8, 0.016], [0, 0.017]], S.brass, [at[0], at[1] + h, at[2]], undefined, 32);
}
// round glass, not ground yet: standing in a rack like plates, or lying in a pile with paper between
export function rack(k, at, n, r, turn = 0, step = 0.028) {
  const S = stock(),
    G = sundries(),
    L = (n + 0.6) * step;
  for (const s of [-1, 1]) k.box(L + 0.03, 0.012, 0.012, S.walnut, turned(turn, [0, 0.026, s * r * 0.62], at), [0, turn, 0], 0.002);
  for (const s of [-1, 1]) k.box(0.014, 0.034, r * 1.5, S.walnut, turned(turn, [s * (L / 2 + 0.012), 0.017, 0], at), [0, turn, 0], 0.003);
  for (let i = 0; i < n; i++) {
    const q = turned(turn, [(i - (n - 1) / 2) * step, 0.02 + r, 0], at),
      flat = [0, turn, Math.PI / 2];
    k.turn([[0, 0.0045], [r * 0.97, 0.0045], [r, 0.003], [r, -0.003], [r * 0.97, -0.0045], [0, -0.0045]], G.blank, q, flat, 48);
    k.ring(r * 0.996, 0.0016, G.edge, q, [0, turn + Math.PI / 2, 0], Math.PI * 2, 48);
  }
}
export function pile(k, at, n, r) {
  const G = sundries();
  for (let i = 0; i < n; i++) {
    const y = at[1] + 0.001 + i * 0.0125,
      q = [at[0] + Math.sin(i * 2.4) * 0.004, y, at[2] + Math.cos(i * 1.7) * 0.004];
    k.turn([[0, 0], [r * 0.96, 0], [r, 0.002], [r, 0.0085], [r * 0.96, 0.0105], [0, 0.0105]], G.blank, q, undefined, 48);
    k.ring(r * 0.996, 0.0022, G.edge, [q[0], y + 0.005, q[2]], [Math.PI / 2, 0, 0], Math.PI * 2, 48);
    if (i < n - 1) k.box(r * 1.7, 0.0009, r * 1.7, G.page, [q[0], y + 0.0112, q[2]], [0, i * 0.8, 0], 0.0003);
  }
}
// An empty sleeve of green felt that lies on a bench: two sheets sewn on three sides, and a paper label on which nobody has written yet
export function sleeve(k, at, turn, w = 0.2, h = 0.15) {
  const G = sundries(),
    c = Math.cos(turn),
    s = Math.sin(turn),
    lay = (x, y, z) => [at[0] + x * c + z * s, at[1] + y, at[2] - x * s + z * c],
    box = (a, b, d, m, p, e) => k.box(a, b, d, m, lay(...p), [0, turn, 0], e);
  box(w, 0.006, h, G.felt, [0, 0.0032, 0], 0.0026);
  box(w, 0.006, h * 0.84, G.felt, [0, 0.0098, h * 0.08], 0.0026);
  box(w + 0.002, 0.0072, 0.0085, G.cloth, [0, 0.0099, -h * 0.34], 0.0026);
  const n = Math.round(w / 0.013),
    m = Math.round((h * 0.8) / 0.013);
  for (let i = 0; i < n; i++) box(0.0072, 0.0008, 0.0014, G.seam, [-w / 2 + ((i + 0.5) * w) / n, 0.0132, h / 2 - 0.0075], 0.0002);
  for (const q of [-1, 1]) for (let i = 0; i < m; i++) box(0.0014, 0.0008, 0.0072, G.seam, [q * (w / 2 - 0.0075), 0.0132, h / 2 - 0.01 - ((i + 0.5) * h * 0.8) / m], 0.0002);
  box(w * 0.56, 0.0012, h * 0.36, G.card, [0, 0.0136, h * 0.1], 0.0003);
  for (const q of [-1, 1]) {
    box(w * 0.5, 0.0004, 0.0008, G.leather, [0, 0.0144, h * 0.1 + q * h * 0.145], 0.0001);
    box(0.0008, 0.0004, h * 0.29, G.leather, [q * w * 0.25, 0.0144, h * 0.1], 0.0001);
  }
}
// a small box for matches, with two of them beside it
export function matches(k, at, turn = 0) {
  const S = sundries(),
    p = (x, y, z) => turned(turn, [x, y, z], at);
  k.box(0.056, 0.017, 0.036, S.red, p(0, 0.0085, 0), [0, turn, 0], 0.0015);
  k.box(0.05, 0.012, 0.03, S.bare, p(0.012, 0.0085, 0), [0, turn, 0], 0.001);
  k.box(0.04, 0.0008, 0.022, S.card, p(-0.004, 0.0172, 0), [0, turn, 0], 0.0002);
  for (const [x, z, a] of [[0.01, 0.036, 0.3], [-0.014, 0.044, -0.5]]) {
    k.box(0.044, 0.0022, 0.0022, S.bare, p(x, 0.0012, z), [0, turn + a, 0], 0.0003);
    k.ball(0.0022, S.red, p(x + Math.cos(a) * 0.023, 0.0024, z - Math.sin(a) * 0.023), 8);
  }
}
// rolled drawings, tied with a ribbon
export function rolls(k, at, list, turn = 0) {
  const S = sundries();
  for (const [x, y, z, r, l, a] of list) {
    k.turn([[r * 0.72, -l / 2], [r, -l / 2], [r, l / 2], [r * 0.72, l / 2], [r * 0.7, l / 2 - 0.01], [r * 0.7, -l / 2 + 0.01]], S.page, turned(turn, [x, y + r, z], at), [Math.PI / 2, 0, -turn - a], 26);
    k.ring(r * 1.01, 0.0022, S.red, turned(turn, [x, y + r, z], at), [0, turn + a, 0], Math.PI * 2, 26);
  }
}
