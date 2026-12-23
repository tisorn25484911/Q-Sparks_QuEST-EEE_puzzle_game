// The three salvage workers of 2097, recorded by their own field scanners. They share the maker's scan of a head and
// shoulders and his hologram recipe, each with the clothes and headgear of their trade: Arun's hard hat with its lamp and
// ear guards, Mira's fitted cap and headset, Sol's round survey goggles and scarf. All sizes are in the scan's own units.
import * as THREE from 'three';
import { scanArrays, frontDepth, surfaceStrip, polyline, holoMaterial } from './holo.js';

const S = 0.052, CHIN = -0.55;
let RAW = null;
const raw = () => { if (!RAW) { const a = scanArrays(); RAW = {...a, depth: frontDepth(a.pos, a.idx)}; } return RAW; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// The part of the scan a test keeps, lifted off the skin along its normals: a cap, a jacket, close-cropped hair.
// Vertices on its border get aEdge 1, so the hem glows.
function shell(test, lift, soften) {
  const {pos, nrm, idx} = raw(), map = new Int32Array(pos.length / 3).fill(-1), P = [], N = [], I = [];
  for (let i = 0; i < map.length; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; if (!test(x, y, z)) continue;
    const l = typeof lift === 'function' ? lift(x, y, z) : lift; map[i] = P.length / 3;
    P.push(x + nrm[i * 3] * l, y + nrm[i * 3 + 1] * l, z + nrm[i * 3 + 2] * l); N.push(nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]);
  }
  const edges = new Map();
  for (let t = 0; t < idx.length; t += 3) {
    const a = map[idx[t]], b = map[idx[t + 1]], c = map[idx[t + 2]]; if (a < 0 || b < 0 || c < 0) continue;
    I.push(a, b, c);
    for (const [u, v] of [[a, b], [b, c], [c, a]]) { const k = u < v ? u + ',' + v : v + ',' + u; edges.set(k, (edges.get(k) || 0) + 1); }
  }
  const E = new Float32Array(P.length / 3).fill(0.5);
  for (const [k, n] of edges) if (n === 1) for (const v of k.split(',')) E[+v] = 1;
  if (soften) for (let t = 0; t < I.length; t += 3) { const tri = [I[t], I[t + 1], I[t + 2]]; if (tri.some(v => E[v] === 1)) tri.forEach(v => { if (E[v] === 0.5) E[v] = 0.8; }); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('aEdge', new THREE.BufferAttribute(E, 1)); g.setIndex(I);
  return g;
}
// Made parts (hat, cups, wires) carry no edge data of their own.
const plain = (g, e = 0.5) => { if (g.attributes.uv) g.deleteAttribute('uv'); g.setAttribute('aEdge', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(e), 1)); return g; };
const tube = (pts, r, closed = false, n = 48) => plain(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), n, r, 8, closed));
const drum = (r1, r2, h, at, axis = 'x', open = false) => { const g = new THREE.CylinderGeometry(r1, r2, h, 36, 1, open); if (axis === 'x') g.rotateZ(Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2); g.translate(...at); return plain(g); };
const face = (r, at, tilt = 0) => { const g = new THREE.CircleGeometry(r, 36); if (tilt) g.rotateX(tilt); g.translate(...at); return plain(g); };

// A round of points about the head at height y, from angle a0 to a1 (0 is the wearer's left, a quarter turn is the front).
const around = (rx, rz, y, a0, a1, n, droop = 0) => Array.from({length: n + 1}, (_, i) => { const a = a0 + (a1 - a0) * i / n; return V(Math.cos(a) * rx, y - droop * Math.max(0, Math.sin(a)) ** 2, -0.2 + Math.sin(a) * rz); });

export function buildWorker(who, color) {
  const {pos, nrm, idx, depth} = raw(), group = new THREE.Group(), mats = [];
  const add = (geo, o = {}) => {
    const m = holoMaterial({color, ...o}); if (o.flat != null) { m.uniforms.uFill.value = o.flat; m.uniforms.uRim.value = (o.rim ?? 0) * 0.45; }
    geo.translate(0, -CHIN, 0); geo.scale(S, S, S);
    const mesh = new THREE.Mesh(geo, m); mesh.renderOrder = o.order ?? 5; mats.push(m); group.add(mesh); return mesh;
  };
  const strip = (a, b, lift, o, n) => add(surfaceStrip(depth, polyline(a), polyline(b), lift, n), o);
  const both = f => { f(-1); f(1); };

  // the scan itself, from a copy: the shared arrays stay in the scan's units for the clothes cut from them
  const body = new THREE.BufferGeometry();
  body.setAttribute('position', new THREE.BufferAttribute(pos.slice(), 3)); body.setAttribute('normal', new THREE.BufferAttribute(nrm.slice(), 3));
  body.setAttribute('aEdge', new THREE.BufferAttribute(new Float32Array(pos.length / 3).fill(0.5), 1)); body.setIndex(new THREE.BufferAttribute(idx, 1));
  add(body, {fill: 0.2, rim: 1.2});
  // the same body once more, unseen, to fill the depth buffer first: the inside of the mouth and the far side of the
  // headgear stay hidden, so the figure reads as solid
  const core = holoMaterial({color}); core.colorWrite = false; core.depthWrite = true; core.transparent = false; core.blending = THREE.NoBlending; mats.push(core);
  const solid = new THREE.Mesh(body, core); solid.renderOrder = -1; group.add(solid);

  // a work jacket, closed at the front, with a stand-up collar
  const neck = (x, z) => Math.hypot(x, z + 0.35);
  add(shell((x, y, z) => y <= -1.25 && !(neck(x, z) < 1.55 && y > -2.05 + Math.max(0, -z) * 0.35), 0.13), {fill: 0.2, rim: 1.0, edge: 0.8});
  const collar = new THREE.CylinderGeometry(1.5, 1.78, 0.62, 48, 1, true); collar.scale(1, 1, 1.08); collar.rotateX(0.16); collar.translate(0, -1.72, -0.32);
  add(plain(collar), {fill: 0.24, rim: 0.7, side: THREE.DoubleSide});

  if (who === 'arun') {
    // the hard hat: a shell with a ridge, a brim that runs into a peak, the lamp on its front, ear guards on their arms
    const Y = 2.28, dome = new THREE.SphereGeometry(1, 44, 18, 0, Math.PI * 2, 0, Math.PI / 2); dome.scale(2.36, 1.92, 2.78); dome.translate(0, Y, -0.2);
    add(plain(dome), {fill: 0.42, rim: 1.0, order: 6});
    const P = [], N = [], I = [], E = [], n = 72;
    for (let i = 0; i <= n; i++) {
      const a = i / n * Math.PI * 2, f = Math.max(0, Math.sin(a)), out = 0.2 + 0.95 * f ** 3, c = Math.cos(a), s = Math.sin(a);
      P.push(c * 2.34, Y + 0.02, -0.2 + s * 2.76, c * (2.34 + out), Y - 0.1 - 0.2 * f ** 3, -0.2 + s * (2.76 + out)); N.push(0, 1, 0, 0, 1, 0); E.push(0, 1);
      if (i < n) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const brim = new THREE.BufferGeometry(); brim.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); brim.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); brim.setAttribute('aEdge', new THREE.Float32BufferAttribute(E, 1)); brim.setIndex(I);
    add(brim, {fill: 0.3, rim: 0.4, edge: 1.5, side: THREE.DoubleSide, order: 6});
    for (const x of [-0.62, 0, 0.62]) add(tube(Array.from({length: 13}, (_, i) => { const a = 0.24 + i / 12 * 2.5, k = Math.sqrt(1 - (x / 2.36) ** 2); return V(x, Y + 1.96 * k * Math.sin(a), -0.2 + 2.82 * k * Math.cos(a)); }), 0.075), {flat: 0.2, rim: 0.5, order: 6});
    add(drum(0.46, 0.4, 0.42, [0, 3.0, 2.5], 'z'), {flat: 0.26, rim: 1, order: 7}); add(face(0.36, [0, 3.0, 2.72]), {flat: 1.5, order: 8, color: '#F2FBFF'});
    both(s => { add(drum(0.74, 0.66, 0.46, [s * 2.18, 0.98, -0.1]), {flat: 0.3, rim: 1.1, order: 6}); add(tube([V(s * 2.42, 1.2, -0.1), V(s * 2.62, 1.9, -0.12), V(s * 2.4, 2.4, -0.16)], 0.085), {flat: 0.4, order: 6}); });
    // a safety harness: two bright straps and a chest band
    both(s => strip([[s * 1.36, -1.95], [s * 1.2, -2.7], [s * 1.12, -3.85]], [[s * 1.78, -1.95], [s * 1.62, -2.7], [s * 1.54, -3.85]], 0.2, {fill: 0.5, rim: 0.5, edge: 1.1}, 20));
    strip([[-1.2, -2.86], [0, -2.94], [1.2, -2.86]], [[-1.18, -3.16], [0, -3.24], [1.18, -3.16]], 0.2, {fill: 0.44, rim: 0.4, edge: 1.0}, 20);
  } else if (who === 'mira') {
    // a fitted cap with a short peak, and a headset: a band over the cap, two pads, and a microphone at the mouth
    const line = (x, z) => { const c = Math.cos(Math.atan2(x, z + 0.3)); return c > 0 ? 1.7 + 0.95 * c * c : 1.7 + 0.75 * c; };
    const ear = (x, y, z) => Math.abs(x) > 1.75 && y < 1.95 && z > -0.9 && z < 0.9;
    add(shell((x, y, z) => y > line(x, z) && !ear(x, y, z), 0.12), {fill: 0.4, rim: 0.8, edge: 1.3, order: 6});
    const P = [], N = [], I = [], E = [], n = 30;
    for (let i = 0; i <= n; i++) {
      const a = Math.PI * (0.5 - 0.29 + 0.58 * i / n), f = Math.sin((i / n) * Math.PI), out = 0.95 * Math.sqrt(f), c = Math.cos(a), s = Math.sin(a), y = 2.66 - 0.5 * c * c;
      P.push(c * 1.96, y, -0.3 + s * 2.52, c * (1.96 + out * 0.5), y - 0.3 * f, -0.3 + s * (2.52 + out)); N.push(0, 0.9, 0.4, 0, 0.9, 0.4); E.push(0, 1);
      if (i < n) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const peak = new THREE.BufferGeometry(); peak.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); peak.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); peak.setAttribute('aEdge', new THREE.Float32BufferAttribute(E, 1)); peak.setIndex(I);
    add(peak, {fill: 0.42, rim: 0.3, edge: 1.5, side: THREE.DoubleSide, order: 6});
    add(tube(Array.from({length: 17}, (_, i) => { const a = i / 16 * Math.PI; return V(Math.cos(a) * 2.24, 1.15 + Math.sin(a) * 3.1, -0.22); }), 0.12), {flat: 0.34, rim: 0.7, order: 7});
    both(s => add(drum(0.52, 0.52, 0.34, [s * 2.16, 0.98, -0.1]), {flat: 0.34, rim: 1.1, order: 7}));
    add(tube([V(2.24, 0.75, 0.05), V(2.2, 0.12, 0.9), V(1.6, -0.16, 1.9), V(0.86, -0.1, 2.5)], 0.06), {flat: 0.5, order: 8});
    const mic = new THREE.SphereGeometry(0.17, 18, 12); mic.scale(1.5, 1, 1); mic.translate(0.72, -0.08, 2.56); add(plain(mic), {flat: 0.9, order: 9});
    // a conservator's apron: straps from the neck to a bib
    both(s => strip([[s * 0.66, -1.95], [s * 0.86, -2.55], [s * 0.98, -2.98]], [[s * 0.92, -1.95], [s * 1.12, -2.55], [s * 1.24, -2.98]], 0.2, {fill: 0.42, rim: 0.4, edge: 1.0}, 14));
    strip([[-1.24, -2.98], [0, -3.06], [1.24, -2.98]], [[-1.42, -3.86], [0, -3.9], [1.42, -3.86]], 0.2, {fill: 0.3, rim: 0.6, edge: 1.2}, 22);
  } else {
    // Sol keeps close-cropped hair under the strap of round survey goggles, with the scanner's probe at one temple
    const line = (x, z) => { const c = Math.cos(Math.atan2(x, z)); return c > 0 ? 1.62 + 1.12 * c * c : 1.62 + 0.95 * c; };
    add(shell((x, y, z) => y > line(x, z + 0.3) && !(Math.abs(x) > 1.75 && y < 1.95 && z > -0.9 && z < 0.9), (x, y) => 0.06 + 0.04 * Math.max(0, Math.min(1, (y - 2.6) / 1.2)), true), {fill: 0.3, rim: 0.5, grain: 1, soft: 1});
    const y = 1.42, x = 0.86, z = Math.max(depth.at(-x, y), depth.at(x, y)) + 0.3;
    both(s => {
      add(drum(0.7, 0.78, 0.5, [s * x, y, z], 'z', true), {flat: 0.16, rim: 1.2, side: THREE.DoubleSide, order: 7});
      const rim = new THREE.TorusGeometry(0.7, 0.1, 10, 44); rim.translate(s * x, y, z + 0.25); add(plain(rim), {flat: 0.62, rim: 0.4, order: 8});
      add(face(0.62, [s * x, y, z + 0.16]), {flat: 0.34, rim: 0.2, order: 7});
    });
    add(tube([V(-0.2, y + 0.1, z + 0.18), V(0, y + 0.2, z + 0.24), V(0.2, y + 0.1, z + 0.18)], 0.09, false, 10), {flat: 0.6, order: 8});
    both(s => { for (const d of [-0.14, 0.14]) add(tube([V(s * (x + 0.66), y + d, z - 0.05), V(s * 2.06, y + 0.12 + d, 0.6), V(s * 2.2, y + 0.28 + d, -0.6), V(s * 1.5, y + 0.44 + d, -2.2), V(0, y + 0.5 + d, -2.72)], 0.05), {flat: 0.34, order: 6}); });
    const box = new THREE.BoxGeometry(0.42, 0.46, 1.15); box.translate(-2.36, y + 0.42, 0.42); add(plain(box), {flat: 0.34, rim: 0.9, order: 7});
    add(drum(0.2, 0.24, 0.34, [-2.36, y + 0.42, 1.12], 'z'), {flat: 0.4, rim: 1, order: 8}); add(face(0.16, [-2.36, y + 0.42, 1.3]), {flat: 1.5, order: 9, color: '#FFFFFF'});
    add(tube([V(-2.36, y + 0.6, 0), V(-2.42, y + 1.5, -0.1), V(-2.46, y + 2.1, -0.16)], 0.035, false, 12), {flat: 0.5, order: 7});
    // a dust scarf in two loose turns, and the strap of a survey bag
    for (const [r, h, t, k] of [[1.62, -1.62, 0.2, 0.3], [1.74, -1.98, 0.1, 0.34]]) add(tube(around(r, r * 1.06, h, 0, Math.PI * 2 * 23 / 24, 23, t), k, true, 72), {fill: 0.24, rim: 0.85, grain: 0.35, order: 6});
    strip([[-1.98, -2.06], [-0.6, -2.95], [0.92, -3.86]], [[-1.62, -2.0], [-0.2, -2.78], [1.42, -3.86]], 0.2, {fill: 0.46, rim: 0.4, edge: 1.1}, 24);
  }
  return {group, mats};
}
