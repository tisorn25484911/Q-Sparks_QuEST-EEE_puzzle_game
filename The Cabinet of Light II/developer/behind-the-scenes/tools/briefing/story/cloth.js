// What the hands wear: a shirt with a cuff that will not close, the sleeve of a coat, and the sleeve of a working dress. Everything lies round
// the forearm of a right hand, which runs along +z from the wrist, and is hung on hand.body, so a left arm gets its mirror image.
import * as THREE from 'three';
import {V, smooth, mix, rng, DEG} from './look.js';
import {surface} from '../../../games/cabinet-of-light-ii/art3d/src/models.js';

const hash = (x, y, s) => {
  const q = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return q - Math.floor(q);
};
const noise = (x, y, s = 0) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = x - i,
    g = y - j,
    u = f * f * (3 - 2 * f),
    v = g * g * (3 - 2 * g);
  return mix(mix(hash(i, j, s), hash(i + 1, j, s), u), mix(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v) * 2 - 1;
};
let S = null;
export const cloth = () =>
  S ||
  (S = {
    shirt: surface('linen', [15, 15], {rough: 0.92, relief: 0.35, color: '#e4ddcd', shine: 0.3, side: THREE.DoubleSide}),
    wool: surface('linen', [9, 9], {rough: 1, relief: 1.5, color: '#2a2622', shine: 0.12, side: THREE.DoubleSide}),
    dress: surface('linen', [11, 11], {rough: 0.98, relief: 0.9, color: '#39424a', shine: 0.16, side: THREE.DoubleSide}),
    lining: new THREE.MeshStandardMaterial({color: '#15110e', roughness: 0.5, side: THREE.DoubleSide}),
    pearl: new THREE.MeshPhysicalMaterial({color: '#efe6d6', roughness: 0.24, clearcoat: 0.6, clearcoatRoughness: 0.2, iridescence: 0.35, iridescenceIOR: 1.5}),
    horn: new THREE.MeshStandardMaterial({color: '#2b211a', roughness: 0.35}),
    thread: new THREE.MeshStandardMaterial({color: '#cfc6b2', roughness: 0.95})
  });

// A sheet of cloth given by a formula f(u, v) for its middle, with its thickness and a round edge
class Sheet {
  constructor(nu, nv, thick, mat, size) {
    Object.assign(this, {nu, nv, thick});
    const g = (this.geo = new THREE.BufferGeometry()),
      n = (nu + 1) * (nv + 1),
      idx = [],
      at = (i, j, s) => s * n + j * (nu + 1) + i,
      uv = new Float32Array(n * 4);
    for (let s = 0; s < 2; s++)
      for (let j = 0; j <= nv; j++)
        for (let i = 0; i <= nu; i++) {
          uv[at(i, j, s) * 2] = (i / nu) * size[0];
          uv[at(i, j, s) * 2 + 1] = (j / nv) * size[1];
        }
    const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d);
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        quad(at(i, j, 0), at(i + 1, j, 0), at(i + 1, j + 1, 0), at(i, j + 1, 0));
        quad(at(i, j, 1), at(i, j + 1, 1), at(i + 1, j + 1, 1), at(i + 1, j, 1));
      }
    for (let i = 0; i < nu; i++) {
      quad(at(i, 0, 1), at(i + 1, 0, 1), at(i + 1, 0, 0), at(i, 0, 0));
      quad(at(i, nv, 0), at(i + 1, nv, 0), at(i + 1, nv, 1), at(i, nv, 1));
    }
    for (let j = 0; j < nv; j++) {
      quad(at(0, j, 0), at(0, j + 1, 0), at(0, j + 1, 1), at(0, j, 1));
      quad(at(nu, j, 1), at(nu, j + 1, 1), at(nu, j + 1, 0), at(nu, j, 0));
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    this.n = n;
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
  }
  lay(f) {
    const {nu, nv, n, thick} = this,
      p = this.geo.attributes.position.array,
      mid = [],
      e = 1e-3;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const u = i / nu,
          v = j / nv,
          c = f(u, v),
          a = f(Math.min(1, u + e), v).sub(f(Math.max(0, u - e), v)),
          b = f(u, Math.min(1, v + e)).sub(f(u, Math.max(0, v - e))),
          m = a.cross(b).normalize(),
          rim = Math.min(1, Math.min(i, nu - i, j, nv - j) / 1.5 + 0.35),
          k = j * (nu + 1) + i;
        mid.push(c);
        for (const [s, q] of [
          [0, 1],
          [1, -1]
        ]) {
          p[(s * n + k) * 3] = c.x + m.x * q * thick * 0.5 * rim;
          p[(s * n + k) * 3 + 1] = c.y + m.y * q * thick * 0.5 * rim;
          p[(s * n + k) * 3 + 2] = c.z + m.z * q * thick * 0.5 * rim;
        }
      }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.computeVertexNormals();
    return this;
  }
}

// ---------- the cuff ----------
const A = 0.0395, // half the width and half the height of the closed cuff, and where it begins on the arm
  H = 0.0325,
  AT = -0.012,
  WIDE = 0.062,
  OPEN = 28; // where the opening lies, in degrees from the side of the little finger towards the back of the hand
export class Cuff {
  constructor(hand) {
    const M = cloth();
    this.g = new THREE.Group();
    hand.body.add(this.g);
    this.sheet = new Sheet(110, 16, 0.0017, M.shirt, [0.25, WIDE]);
    this.g.add(this.sheet.mesh);
    // two rows of stitches follow the edge
    this.rows = [];
    for (const q of [0.0035, 0.0052]) {
      for (let i = 0; i < 78; i++) this.rows.push([0.02 + (i / 77) * 0.96, q / WIDE, 1]);
      for (let i = 0; i < 78; i++) this.rows.push([0.02 + (i / 77) * 0.96, 1 - q / WIDE, 1]);
      for (const u of [q / 0.25, 1 - q / 0.25]) for (let j = 0; j < 18; j++) this.rows.push([u, 0.07 + (j / 17) * 0.86, 0]);
    }
    this.stitches = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.00022, 0.0017, 3, 6), M.thread, this.rows.length);
    this.stitches.frustumCulled = false;
    this.g.add(this.stitches);
    // the button, with its rim and four holes, and the hole it has to go through
    const b = (this.button = new THREE.Group()),
      disc = new THREE.Mesh(
        new THREE.LatheGeometry(
          [
            [0, 0],
            [0.0052, 0],
            [0.0058, 0.0006],
            [0.0058, 0.0014],
            [0.0051, 0.002],
            [0.0042, 0.0016],
            [0, 0.0014]
          ].map(q => new THREE.Vector2(...q)),
          40
        ),
        M.pearl
      );
    disc.castShadow = disc.receiveShadow = true;
    b.add(disc);
    for (const [x, z] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1]
    ]) {
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.00055, 0.00055, 0.0004, 12), M.lining);
      h.position.set(x * 0.0011, 0.00152, z * 0.0011);
      b.add(h);
    }
    for (const x of [-0.0011, 0.0011]) {
      const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.0004, 0.0021, 4, 8), M.thread);
      t.rotation.x = Math.PI / 2;
      t.position.set(x, 0.0018, 0);
      b.add(t);
    }
    this.g.add(b);
    this.hole = new THREE.Mesh(new THREE.CapsuleGeometry(0.0011, 0.0115, 6, 12), M.lining);
    this.g.add(this.hole);
    this.lips = [-1, 1].map(() => {
      const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.00075, 0.012, 5, 10), M.thread);
      this.g.add(l);
      return l;
    });
    this.set(0);
  }
  // the middle of the cloth. shut: 0 open, 1 buttoned. pull: how far the free edge is drawn towards the button
  point(u, v, shut = this.shut) {
    const gap = mix(46, -26, shut) * DEG,
      a = OPEN * DEG + gap / 2 + u * (Math.PI * 2 - gap),
      loose = 1 - shut,
      top = smooth(0.7, 1, u),
      low = smooth(0.26, 0, u),
      over = 0.0026 * smooth(0.86, 0.95, u) * shut,
      r = 1 + loose * (0.34 * top * top + 0.1 * low) + 0.02 * Math.sin(a * 3 + v * 2) * (0.4 + loose),
      flare = 1 + (v - 0.5) * 0.1 + 0.025 * Math.sin(v * Math.PI);
    return V(Math.cos(a) * (A * r * flare + over), Math.sin(a) * (H * r * flare + over), AT + (v + loose * 0.05 * top * Math.sin(v * 3)) * WIDE + loose * 0.004 * Math.sin(a * 2));
  }
  frame(u, v, off = 0) {
    const e = 2e-3,
      c = this.point(u, v),
      x = this.point(Math.min(1, u + e), v).sub(this.point(Math.max(0, u - e), v)).normalize(),
      z = this.point(u, Math.min(1, v + e)).sub(this.point(u, Math.max(0, v - e))).normalize(),
      y = x.clone().cross(z).normalize();
    z.copy(x).cross(y);
    return {m: new THREE.Matrix4().makeBasis(x, y, z), at: c.addScaledVector(y, off), x, y, z};
  }
  set(shut) {
    this.shut = shut;
    this.sheet.lay((u, v) => this.point(u, v));
    const q = new THREE.Quaternion(),
      turn = new THREE.Quaternion(),
      m = new THREE.Matrix4(),
      one = V(1, 1, 1);
    this.rows.forEach(([u, v, along], i) => {
      const f = this.frame(u, v, 0.00088);
      q.setFromRotationMatrix(f.m).multiply(along ? turn.setFromAxisAngle(V(0, 0, 1), Math.PI / 2) : turn.setFromAxisAngle(V(1, 0, 0), Math.PI / 2));
      this.stitches.setMatrixAt(i, m.compose(f.at, q, one));
    });
    this.stitches.instanceMatrix.needsUpdate = true;
    const b = this.frame(0.036, 0.5, 0.0011 + 0.0034 * smooth(0.82, 1, shut));
    this.button.position.copy(b.at);
    this.button.quaternion.setFromRotationMatrix(b.m);
    const h = this.frame(0.962, 0.5, 0.0004);
    this.hole.position.copy(h.at);
    this.hole.quaternion.setFromRotationMatrix(h.m).multiply(turn.setFromAxisAngle(V(0, 0, 1), Math.PI / 2));
    this.hole.scale.set(0.8, 1, 1);
    this.lips.forEach((l, i) => {
      const e = this.frame(0.962, 0.5 + (i ? 1 : -1) * 0.021, 0.0009);
      l.position.copy(e.at);
      l.quaternion.setFromRotationMatrix(e.m).multiply(turn.setFromAxisAngle(V(0, 0, 1), Math.PI / 2));
    });
  }
}

// ---------- sleeves ----------
// A tube of cloth from z = from upwards, with the folds a bent arm makes. grow: how much wider it gets towards the elbow
export function sleeve(hand, mat, o = {}) {
  const {from = 0.03, long = 0.3, a = 0.046, h = 0.04, grow = 0.4, fold = 1, seed = 1, gather = 0, thick = 0.0022, sag = 0.006} = o,
    s = new Sheet(96, 90, thick, mat, [0.32, long]);
  s.lay((u, v) => {
    const t = u * Math.PI * 2,
      z = v * long,
      wide = 1 + grow * smooth(0, 0.7, v) * 0.6,
      x = (Math.cos(t) * 2.1 + seed) * 1.3,
      y = Math.sin(t) * 2.1;
    let r = 0;
    // folds that run round the arm at a slant, and a few long ones
    for (const [f, k, w] of [
      [34, 1.0, 1.3],
      [58, 0.55, 2.1]
    ]) {
      const n = noise(x * w * 0.6 + z * 5, y * w * 0.6 + z * f * 0.55 + Math.sin(t + seed) * 0.8, seed + f);
      r += k * (1 - Math.abs(n) * 2.1) * 0.0034;
    }
    r = r * fold * (0.35 + 0.65 * smooth(0.0, 0.2, v)) + gather * 0.0024 * Math.sin(t * 17 + 2.5 * noise(x, z * 40, seed)) * Math.exp(-z / 0.022);
    if (gather) r -= 0.006 * Math.exp(-z / 0.01);
    return V(Math.cos(t) * (a * wide + r), Math.sin(t) * (h * wide + r) - sag * smooth(0, 1, v), from + z);
  });
  hand.body.add(s.mesh);
  return s;
}
// the hem of a sleeve, a soft roll round its end
export function hem(hand, mat, o = {}) {
  const {from = 0.03, a = 0.046, h = 0.04, r = 0.0032} = o,
    c = new THREE.CatmullRomCurve3(
      Array.from({length: 24}, (_, i) => {
        const t = (i / 24) * Math.PI * 2;
        return V(Math.cos(t) * a, Math.sin(t) * h, from + 0.001 * Math.sin(t * 5));
      }),
      true
    ),
    m = new THREE.Mesh(new THREE.TubeGeometry(c, 96, r, 10, true), mat);
  m.castShadow = m.receiveShadow = true;
  hand.body.add(m);
  return m;
}
