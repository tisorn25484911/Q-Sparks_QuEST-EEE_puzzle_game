// The workshop: the materials an instrument maker of 1927 had on the shelf, and the few shapes everything is made from.
// A Kit gathers all the fixed pieces of one thing and joins those of the same material, so a whole bench costs a dozen draws.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {painted, smudges, glowTexture, V} from './core.js';
import {measured, surface} from './models.js';

const std = o => new THREE.MeshStandardMaterial(o);
// Glass shows at its edges and where it catches a lamp. Everywhere else you look through it.
export function glass(o = {}) {
  const m = new THREE.MeshPhysicalMaterial({
    color: o.color || '#1c2422',
    roughness: o.rough ?? 0.05,
    metalness: 0,
    ior: 1.5,
    transparent: true,
    depthWrite: false,
    side: o.side ?? THREE.FrontSide,
    envMapIntensity: o.shine ?? 1.5,
    emissive: o.emissive || '#000000',
    emissiveIntensity: o.glow ?? 1
  });
  const k = (m.userData = {base: {value: o.base ?? 0.05}, rim: {value: o.rim ?? 0.5}});
  if (o.calm) m.customProgramCacheKey = () => 'glass without a lamp in it'; // no lamp is mirrored in it, for glass that has to be read through
  m.onBeforeCompile = s => {
    if (o.calm)
      s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular = vec3(0.0);');
    s.uniforms.uBase = k.base;
    s.uniforms.uRim = k.rim;
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', 'uniform float uBase, uRim;\nvoid main() {')
      .replace(
        '#include <opaque_fragment>',
        'float rimK = pow(1.0 - saturate(abs(dot(normalize(vViewPosition), normal))), 2.4); float hot = max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b); diffuseColor.a = clamp(uBase + rimK * uRim + hot * 0.45, 0.0, 0.96);\n#include <opaque_fragment>'
      );
  };
  return m;
}
// Blown glass: a smooth line through a few points, turned on the lathe. A line with corners would look like cut stone. A straight piece
// needs a point in its middle, or the curve draws it thin
export const blown = (pts, seg = 48, fine = 5) =>
  new THREE.LatheGeometry(
    new THREE.CatmullRomCurve3(
      pts.map(p => V(p[0], p[1])),
      false,
      'centripetal'
    )
      .getPoints((pts.length - 1) * fine)
      .map(p => new THREE.Vector2(Math.max(0, p.x), p.y)),
    seg
  );
let S = null;
export function stock() {
  if (S) return S;
  const hand = smudges(7, 0.35, 1, 90),
    old = smudges(19, 0.5, 1, 30),
    paint = smudges(31, 0.6, 1, 0);
  S = {
    brass: std({color: '#c39a55', metalness: 1, roughness: 0.34, roughnessMap: hand, envMapIntensity: 1.15}),
    dull: std({color: '#8a6c3f', metalness: 1, roughness: 0.62, roughnessMap: old, envMapIntensity: 0.95}),
    steel: std({color: '#a7abab', metalness: 1, roughness: 0.42, roughnessMap: hand, envMapIntensity: 1}),
    iron: std({color: '#23262a', metalness: 0.55, roughness: 0.62, roughnessMap: paint, envMapIntensity: 0.7}),
    enamel: std({color: '#10181d', metalness: 0.1, roughness: 0.36, roughnessMap: paint, envMapIntensity: 0.9}),
    ebonite: std({color: '#121212', metalness: 0, roughness: 0.42, roughnessMap: hand, envMapIntensity: 0.8}),
    ivory: std({color: '#e6dcc4', roughness: 0.5, envMapIntensity: 0.6}),
    copper: std({color: '#b06a44', metalness: 1, roughness: 0.4, roughnessMap: hand}),
    silk: std({color: '#274a3f', roughness: 0.62, envMapIntensity: 0.5}),
    wire: std({color: '#4a2f1d', roughness: 0.75}),
    rubber: std({color: '#1a1918', roughness: 0.85}),
    walnut: surface('walnut', [1.4, 1.4], {rough: 0.5, relief: 0.6, shine: 0.7, color: '#d8c4b0'}),
    mahogany: surface('mahogany', [1.1, 1.1], {rough: 0.42, relief: 0.5, shine: 0.8}),
    paper: std({color: '#e9e3d2', roughness: 0.9, envMapIntensity: 0.35}),
    glow: glowTexture()
  };
  return S;
}

const Q = new THREE.Quaternion(),
  E3 = new THREE.Euler(),
  ONE = V(1, 1, 1);
export class Kit {
  constructor(parent, o = {}) {
    this.g = new THREE.Group();
    if (o.at) this.g.position.set(...o.at);
    if (o.turn) this.g.rotation.y = o.turn;
    if (parent) parent.add(this.g);
    this.bins = new Map();
    this.n = 0;
    this.o = o;
  }
  put(geo, mat, at = [0, 0, 0], rot = [0, 0, 0]) {
    geo = geo.index ? geo.toNonIndexed() : geo;
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    geo.applyMatrix4(new THREE.Matrix4().compose(V(...at), Q.setFromEuler(E3.set(...rot)), ONE));
    if (!this.bins.has(mat)) this.bins.set(mat, []);
    this.bins.get(mat).push(geo);
    return this;
  }
  // a block with softened edges. r is how much they are softened
  box(w, h, d, mat, at, rot, r) {
    // an edge that is softened by less than a millimetre is not seen, so a tick on a scale or a sheet of paper has six plain sides
    const e = Math.min(r ?? 0.004, w / 2.2, h / 2.2, d / 2.2),
      g = e < 0.0011 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, e < 0.0035 && Math.max(w, h, d) < 0.3 ? 1 : 2, e);
    measured(g.index ? g.toNonIndexed() : g);
    const long = h > w && h > d ? 'y' : d > w ? 'z' : 'x';
    return this.put(measured(g, (this.n++ * 0.317) % 1, long), mat, at, rot);
  }
  // turned on the lathe: pairs of radius and height
  turn(pts, mat, at, rot, seg = 40) {
    return this.put(
      new THREE.LatheGeometry(
        pts.map(p => new THREE.Vector2(p[0], p[1])),
        seg
      ),
      mat,
      at,
      rot
    );
  }
  rod(r, len, mat, at, rot, seg = 20) {
    const e = Math.min(r * 0.25, 0.003);
    return this.turn(
      [
        [0, -len / 2],
        [r - e, -len / 2],
        [r, -len / 2 + e],
        [r, len / 2 - e],
        [r - e, len / 2],
        [0, len / 2]
      ],
      mat,
      at,
      rot,
      seg
    );
  }
  // a rod from one point to another
  span(r, a, b, mat, seg = 14) {
    const A = V(...a),
      B = V(...b),
      d = B.clone().sub(A),
      len = d.length(),
      g = new THREE.CylinderGeometry(r, r, len, seg);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
    return this.put(g, mat, A.add(B).multiplyScalar(0.5).toArray());
  }
  ball(r, mat, at, seg = 20) {
    return this.put(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)), mat, at);
  }
  ring(R, r, mat, at, rot, arc = Math.PI * 2, seg = 56) {
    return this.put(new THREE.TorusGeometry(R, r, r < 0.0025 ? 6 : r < 0.006 ? 8 : 12, seg, arc), mat, at, rot);
  }
  // a bent wire or pipe through points
  bend(pts, r, mat, seg = 60, sides = 8) {
    return this.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), seg, r, sides), mat);
  }
  screw(at, rot, r = 0.007, mat = S.dull) {
    this.turn(
      [
        [0, 0.003],
        [r * 0.7, 0.003],
        [r, 0.0012],
        [r, 0]
      ],
      mat,
      at,
      rot,
      16
    );
    return this;
  }
  // joins what has been put in. Nothing can be added afterwards
  done(o = {}) {
    for (const [mat, list] of this.bins) {
      const m = new THREE.Mesh(list.length > 1 ? mergeGeometries(list, false) : list[0], mat);
      m.castShadow = o.cast ?? !mat.transparent;
      m.receiveShadow = true;
      this.g.add(m);
    }
    this.bins.clear();
    return this.g;
  }
}
// One moving piece: a small kit of its own.
export const piece = (parent, at, make) => {
  const k = new Kit(parent, {at});
  make(k);
  return k.done();
};

// An engraved plate. The words are cut into brass or printed on enamel.
export function plate(text, w, h, o = {}) {
  const px = 1400,
    W = Math.min(1024, Math.round(w * px * (o.fine || 1.6))),
    H = Math.round((W * h) / w),
    dark = o.kind === 'enamel',
    lines = Array.isArray(text) ? text : [text];
  const draw = c => {
    c.fillStyle = dark ? '#11181c' : '#b18b4c';
    c.fillRect(0, 0, W, H);
    if (!dark) {
      for (let i = 0; i < 160; i++) {
        c.fillStyle = `rgba(${i % 2 ? '255,235,190' : '70,45,15'},0.05)`;
        c.fillRect(0, (i * 7919) % H, W, 1 + (i % 3));
      }
    }
    c.strokeStyle = dark ? '#d9d2bd' : '#4c3818';
    c.lineWidth = Math.max(1.5, H * 0.025);
    c.strokeRect(H * 0.09, H * 0.09, W - H * 0.18, H - H * 0.18);
    c.fillStyle = dark ? '#ece5cf' : '#2c1f0c';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const s = o.size || 0.46;
    c.font = `${o.font || '700'} ${Math.round((H * s) / lines.length)}px Cardo, serif`;
    if ('letterSpacing' in c) c.letterSpacing = `${H * 0.045}px`;
    lines.forEach((t, i) => c.fillText(t, W / 2, H * (0.53 + ((i - (lines.length - 1) / 2) * 0.8) / lines.length), W - H * 0.4));
  };
  const t = painted(W, H, draw),
    m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 0.0025),
      [0, 1, 2, 3, 4, 5].map(i => (i === 4 ? std({map: t, metalness: dark ? 0.1 : 0.85, roughness: dark ? 0.35 : 0.42, envMapIntensity: 0.9}) : S.dull))
    );
  m.receiveShadow = true;
  m.userData.redraw = () => {
    draw(t.image.getContext('2d'));
    t.needsUpdate = true;
  };
  PLATES.push(m);
  return m;
}
const PLATES = [];
export const redrawPlates = () => PLATES.forEach(p => p.userData.redraw()); // once the page's letters have come in

export function halo(color, size, opacity = 0.7) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: stock().glow, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false}));
  s.scale.setScalar(size);
  s.renderOrder = 6;
  return s;
}

// What stands on the wheels: ten numbers on ivory or twenty-six letters on black enamel. The two grounds are there so that nobody takes an O
// for a zero or an I for a one. Without signs a wheel is blank, for a still over which the page writes the marks itself
const KINDS = {number: {n: 10, px: 160, ground: '#e4dac0', ink: '#1d1a14', edge: '60,40,15'}, letter: {n: 26, px: 156, ground: '#15181a', ink: '#ece2c8', edge: '0,0,0'}},
  strips = {},
  WHEELS = [];
function inscribe(c, kind, blank) {
  const {n, px, ground, ink, edge} = KINDS[kind];
  c.fillStyle = ground;
  c.fillRect(0, 0, n * px, px);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * px,
      h = px / 2,
      g = c.createLinearGradient(x - h, 0, x + h, 0);
    g.addColorStop(0, `rgba(${edge},0.4)`);
    g.addColorStop(0.18, `rgba(${edge},0)`);
    g.addColorStop(0.82, `rgba(${edge},0)`);
    g.addColorStop(1, `rgba(${edge},0.4)`);
    c.fillStyle = g;
    c.fillRect(x - h, 0, px, px);
    if (kind === 'letter') {
      c.fillStyle = 'rgba(236,226,200,0.28)';
      c.fillRect(x - h, 0, 1.5, px);
    }
    if (blank) continue;
    c.save();
    c.translate(x, h);
    c.rotate(Math.PI / 2);
    c.fillStyle = ink;
    c.font = `700 ${px * (kind === 'letter' ? 0.74 : 0.8)}px Cardo, serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(kind === 'letter' ? String.fromCharCode(65 + i) : String(i), 0, px * 0.05);
    c.restore();
  }
}
const strip = (kind, blank) => {
  const id = kind + (blank ? ' blank' : ''),
    {n, px} = KINDS[kind];
  return strips[id] || (strips[id] = painted(n * px, px, c => inscribe(c, kind, blank), {repeat: [1, 1]}));
};
// One wheel on its axle, seen through a window. Ten numbers go round the drum once. Twenty-six letters would need a drum as wide as a plate, so
// here the strip of letters runs past the window while the milled edges turn, and from the front both wheels move alike
export class Wheel {
  constructor(parent, kind, at, r, w, ribs = 40) {
    const S = stock();
    this.n = KINDS[kind].n;
    this.kind = kind;
    this.at = 0;
    this.g = new THREE.Group();
    this.g.position.set(...at);
    parent.add(this.g);
    this.face = new THREE.MeshStandardMaterial({color: kind === 'letter' ? '#ffffff' : '#cfc7b6', roughness: kind === 'letter' ? 0.42 : 0.6, envMapIntensity: 0.4});
    const m = (this.drum = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 60, 1), [this.face, S.dull, S.dull]));
    m.rotation.set(kind === 'letter' ? Math.PI : 0, 0, Math.PI / 2);
    m.castShadow = m.receiveShadow = true;
    this.g.add(m);
    this.edge = piece(this.g, [0, 0, 0], q => {
      for (let j = 0; j < ribs; j++) {
        const a = (j / ribs) * 6.283;
        q.box(w * 0.053, r * 0.045, r * 0.045, S.dull, [w * 0.523, Math.cos(a) * r * 1.008, Math.sin(a) * r * 1.008], [a, 0, 0], r * 0.01);
      }
    });
    this.sign(false);
    WHEELS.push(this);
  }
  sign(blank) {
    this.face.map = strip(this.kind, blank).clone();
    this.face.needsUpdate = true;
    this.stand();
  }
  stand() {
    const turn = ((this.at + 0.5) * Math.PI) / 5,
      map = this.face.map;
    if (this.kind === 'number') {
      this.g.rotation.x = turn;
      return;
    }
    this.edge.rotation.x = turn;
    map.repeat.x = 10 / this.n;
    map.offset.x = (this.at - 4.5) / this.n;
  }
  // the shorter way round to a place, with a little weight
  turn(to, dt, rate = 11) {
    let gap = (((to - this.at) % this.n) + this.n) % this.n;
    if (gap > this.n / 2) gap -= this.n;
    if (Math.abs(gap) < 0.0005) return;
    this.at += gap * (1 - Math.exp(-dt * rate));
    this.stand();
  }
}
export const signs = blank => WHEELS.forEach(w => w.sign(blank));
// the wheels are painted once more when the page's letters have come in
export const redrawWheels = () => {
  for (const [id, t] of Object.entries(strips)) inscribe(t.image.getContext('2d'), id.split(' ')[0], id.endsWith('blank'));
  WHEELS.forEach(w => (w.face.map.needsUpdate = true));
};
