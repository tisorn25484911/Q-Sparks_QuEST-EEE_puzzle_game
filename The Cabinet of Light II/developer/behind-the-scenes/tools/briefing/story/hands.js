// The people of the film are only ever seen as hands. hands/hands.json holds the plain cage of a right hand with its bones, once as an older
// man's and once as a woman's (MakeHuman, CC0, see SOURCES.md). Here the cage is made fine, and tendons, veins, wrinkles and nails are laid on.
import * as THREE from 'three';
import {V, DEG, smooth, rng, clamp01} from './look.js';
import data from './hands/hands.json';
import skinTheo from './hands/skin-theo.webp';
import skinCaretaker from './hands/skin-caretaker.webp';

// ---------- the cage made fine ----------
// One step of Catmull and Clark on a mesh of four-sided faces. A holds C numbers for every corner, all of them are carried along
function finer({n, F, A, C, FT, T}) {
  const nf = F.length / 4,
    edges = new Map(),
    ea = [],
    eb = [],
    touch = [],
    of = new Int32Array(F.length);
  for (let i = 0; i < nf; i++)
    for (let j = 0; j < 4; j++) {
      const a = F[i * 4 + j],
        b = F[i * 4 + ((j + 1) % 4)],
        k = Math.min(a, b) * 1e6 + Math.max(a, b);
      let e = edges.get(k);
      if (e === undefined) {
        edges.set(k, (e = ea.length));
        ea.push(a);
        eb.push(b);
        touch.push([]);
      }
      touch[e].push(i);
      of[i * 4 + j] = e;
    }
  const ne = ea.length,
    out = new Float32Array((n + ne + nf) * C),
    fp = out.subarray((n + ne) * C),
    ep = out.subarray(n * C, (n + ne) * C);
  for (let i = 0; i < nf; i++) for (let j = 0; j < 4; j++) for (let c = 0; c < C; c++) fp[i * C + c] += A[F[i * 4 + j] * C + c] / 4;
  const sumF = new Float32Array(n * C),
    sumE = new Float32Array(n * C),
    rimE = new Float32Array(n * C),
    cf = new Uint8Array(n),
    ce = new Uint8Array(n),
    cr = new Uint8Array(n);
  for (let i = 0; i < nf; i++)
    for (let j = 0; j < 4; j++) {
      const v = F[i * 4 + j];
      cf[v]++;
      for (let c = 0; c < C; c++) sumF[v * C + c] += fp[i * C + c];
    }
  for (let e = 0; e < ne; e++) {
    const a = ea[e],
      b = eb[e],
      rim = touch[e].length < 2;
    ce[a]++;
    ce[b]++;
    if (rim) cr[a]++, cr[b]++;
    for (let c = 0; c < C; c++) {
      const m = (A[a * C + c] + A[b * C + c]) / 2;
      sumE[a * C + c] += m;
      sumE[b * C + c] += m;
      if (rim) (rimE[a * C + c] += m), (rimE[b * C + c] += m);
      ep[e * C + c] = rim ? m : (m * 2 + fp[touch[e][0] * C + c] + fp[touch[e][1] * C + c]) / 4;
    }
  }
  for (let v = 0; v < n; v++)
    for (let c = 0; c < C; c++) {
      const q = v * C + c;
      out[q] = cr[v] ? (A[q] * 2 + rimE[q]) / (2 + cr[v]) : (sumF[q] / cf[v] + (2 * sumE[q]) / ce[v] + (cf[v] - 3) * A[q]) / cf[v];
    }
  // the places on the skin are halved straight, so a seam stays where it is
  const nt = T.length / 2,
    te = new Map(),
    T2 = Array.from(T),
    mid = (a, b) => {
      const k = Math.min(a, b) * 1e6 + Math.max(a, b);
      if (!te.has(k)) {
        te.set(k, T2.length / 2);
        T2.push((T[a * 2] + T[b * 2]) / 2, (T[a * 2 + 1] + T[b * 2 + 1]) / 2);
      }
      return te.get(k);
    },
    F2 = new Uint32Array(nf * 16),
    FT2 = new Uint32Array(nf * 16);
  for (let i = 0, o = 0; i < nf; i++) {
    const t = [0, 1, 2, 3].map(j => FT[i * 4 + j]),
      m = [0, 1, 2, 3].map(j => mid(t[j], t[(j + 1) % 4])),
      ct = T2.length / 2;
    T2.push(t.reduce((s, q) => s + T[q * 2], 0) / 4, t.reduce((s, q) => s + T[q * 2 + 1], 0) / 4);
    for (let j = 0; j < 4; j++, o += 4) {
      const p = (j + 3) % 4;
      F2.set([F[i * 4 + j], n + of[i * 4 + j], n + ne + i, n + of[i * 4 + p]], o);
      FT2.set([t[j], m[j], ct, m[p]], o);
    }
  }
  return {n: n + ne + nf, F: F2, A: out, C, FT: FT2, T: Float32Array.from(T2)};
}

// ---------- skin ----------
// It lets a little light through, so the edge of a shadow on it is soft and slightly red and never a hard grey line. Pores and the fine lines
// over the joints are worked out for each point of the picture, so they stay sharp however near the camera comes.
const LIGHTS = THREE.ShaderChunk.lights_physical_pars_fragment.replace(
  'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
  'vec3 through = vec3(0.24, 0.13, 0.09), soft = clamp((vec3(dot(geometryNormal, directLight.direction)) + through) / (1.0 + through), 0.0, 1.0); reflectedLight.directDiffuse += mix(soft, soft * soft * (3.0 - 2.0 * soft), 0.3) * directLight.color * BRDF_Lambert(material.diffuseColor);'
);
const NOISE = /* glsl */ `
  varying vec3 vRest; varying vec4 vFold; varying vec3 vKind; uniform vec3 uTone; uniform float uAge;
  vec3 h3(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
  float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h3(i).x, h3(i + vec3(1,0,0)).x, f.x), mix(h3(i + vec3(0,1,0)).x, h3(i + vec3(1,1,0)).x, f.x), f.y), mix(mix(h3(i + vec3(0,0,1)).x, h3(i + vec3(1,0,1)).x, f.x), mix(h3(i + vec3(0,1,1)).x, h3(i + vec3(1,1,1)).x, f.x), f.y), f.z); }
  // the small fields the skin is divided into: far from every seed there is a groove
  float cells(vec3 p){ vec3 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 g = vec3(x, y, z), d = g + h3(i + g) - f; float l = dot(d, d); if (l < a) { b = a; a = l; } else if (l < b) b = l; } return sqrt(b) - sqrt(a); }
  // height of the skin at this place, in millimetres
  float relief(vec3 p){
    float nail = smoothstep(0.42, 0.62, vKind.x), h = 0.0;
    vec3 q = p * 1000.0;
    h += 0.020 * uAge * smoothstep(0.0, 0.30, cells(q * vec3(0.95, 0.95, 0.60) + vn(q * 0.4) * 0.8));
    h += 0.07 * uAge * vn(q * 0.40) + 0.018 * vn(q * 1.7);
    float s = vFold.x * 1000.0 + (vn(q * 0.7) - 0.5) * 1.5, lines = 0.0;
    for (int i = -3; i <= 3; i++) { float c = float(i) * 1.45 + 0.35 * sin(float(i) * 5.1); lines += exp(-pow((s - c) / 0.26, 2.0)) * (0.55 + 0.45 * vn(q * 0.5 + float(i) * 7.0)); }
    h -= 0.20 * uAge * lines * vFold.y * vFold.z + 0.30 * exp(-pow(s / 0.32, 2.0)) * vFold.w * vFold.z;
    return h * (1.0 - nail);
  }`;
function skin(tex, tone, age) {
  const m = new THREE.MeshStandardMaterial({map: tex, roughness: 0.56, envMapIntensity: 0.4});
  m.onBeforeCompile = s => {
    s.uniforms.uTone = {value: tone};
    s.uniforms.uAge = {value: age};
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'attribute vec4 aFold; attribute vec3 aKind; varying vec3 vRest; varying vec4 vFold; varying vec3 vKind;\nvoid main() {\n vRest = position; vFold = aFold; vKind = aKind;');
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', NOISE + '\nvoid main() {')
      .replace('#include <lights_physical_pars_fragment>', LIGHTS)
      .replace(
        '#include <map_fragment>',
        `vec4 sk = texture2D(map, vMapUv); vec3 painted = mix(uTone, sk.rgb, vKind.y); float nail = smoothstep(0.42, 0.62, vKind.x), rim = smoothstep(0.12, 0.42, vKind.x) * (1.0 - nail);
         float blotch = vn(vRest * 90.0) * 0.6 + vn(vRest * 260.0) * 0.4; painted *= mix(vec3(1.0), mix(vec3(0.93, 0.86, 0.84), vec3(1.05, 1.03, 1.0), blotch), 0.8);
         painted *= mix(vec3(1.0), vec3(1.02, 0.80, 0.76), vFold.z * 0.45 * max(vFold.y, 0.0)); painted *= mix(vec3(1.0), vec3(0.80, 0.86, 0.94), vKind.z * 0.55);
         painted = mix(painted, painted * vec3(0.86, 0.62, 0.56), rim * 0.55); painted = mix(painted, vec3(0.80, 0.60, 0.53), nail * 0.75); painted = mix(vec3(dot(painted, vec3(0.3, 0.59, 0.11))), painted, 0.62); diffuseColor.rgb *= painted;`
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness + (vn(vRest * 900.0) - 0.5) * 0.16, 0.30, smoothstep(0.42, 0.62, vKind.x));')
      .replace(
        '#include <normal_fragment_maps>',
        `{ float e = 0.00018; float h0 = relief(vRest); vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), rx = dFdx(vRest), ry = dFdy(vRest);
           float hx = (relief(vRest + rx) - h0) * 0.001, hy = (relief(vRest + ry) - h0) * 0.001; vec3 r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1); det *= faceDirection;
           vec3 g = sign(det) * (hx * r1 + hy * r2); normal = normalize(abs(det) * normal - g * 1.0); }`
      )
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= vec3(1.08, 0.98, 0.94);');
  };
  m.customProgramCacheKey = () => 'hand';
  return m;
}

// ---------- one person's hand ----------
const PEOPLE = {
  theo: {file: skinTheo, age: 1, veins: 1, tint: '#d6c2b4'},
  caretaker: {file: skinCaretaker, age: 0.62, veins: 0.4, tint: '#dac8bd'}
};
const kept = {};
function bonesOf(list) {
  const all = list.map(q => {
    const b = new THREE.Bone();
    b.name = q[0];
    b.position.set(q[2], q[3], q[4]);
    b.quaternion.set(q[5], q[6], q[7], q[8]);
    b.userData.long = q[9];
    return b;
  });
  list.forEach((q, i) => q[1] >= 0 && all[q[1]].add(all[i]));
  all[0].updateMatrixWorld(true);
  return all;
}
function make(who) {
  const d = data.who[who],
    p = PEOPLE[who],
    n = d.at.length / 3,
    B = d.bones.length,
    C = 3 + 1 + B, // where, nail, how much each bone holds it
    A = new Float32Array(n * C),
    nail = new Set(d.nail);
  for (let v = 0; v < n; v++) {
    for (let c = 0; c < 3; c++) A[v * C + c] = d.at[v * 3 + c] / 1e5;
    A[v * C + 3] = nail.has(v) ? 1 : 0;
    for (let k = 0; k < 4; k++) A[v * C + 4 + data.joints[v * 4 + k]] += data.weights[v * 4 + k] / 255;
  }
  let m = {n, F: Uint32Array.from(data.faces), A, C, FT: Uint32Array.from(data.corners), T: Float32Array.from(data.uv, q => q / 1e4)};
  m = finer(finer(m));
  const bones = bonesOf(d.bones),
    at = n => bones.find(b => b.name === n),
    inv = Object.fromEntries(bones.map(b => [b.name, b.matrixWorld.clone().invert()])),
    head = n => V().setFromMatrixPosition(at(n).matrixWorld),
    index = Object.fromEntries(bones.map((b, i) => [b.name, i])),
    N = m.n,
    F = m.F,
    pos = new Float32Array(N * 3),
    fold = new Float32Array(N * 4),
    kind = new Float32Array(N * 3),
    nor = new Float32Array(N * 3);
  for (let v = 0; v < N; v++) for (let c = 0; c < 3; c++) pos[v * 3 + c] = m.A[v * C + c];
  const normals = () => {
    nor.fill(0);
    for (let i = 0; i < F.length; i += 4) {
      const [a, b, c, e] = [F[i] * 3, F[i + 1] * 3, F[i + 2] * 3, F[i + 3] * 3],
        ux = pos[c] - pos[a],
        uy = pos[c + 1] - pos[a + 1],
        uz = pos[c + 2] - pos[a + 2],
        vx = pos[e] - pos[b],
        vy = pos[e + 1] - pos[b + 1],
        vz = pos[e + 2] - pos[b + 2],
        x = uy * vz - uz * vy,
        y = uz * vx - ux * vz,
        z = ux * vy - uy * vx;
      for (const q of [a, b, c, e]) (nor[q] += x), (nor[q + 1] += y), (nor[q + 2] += z);
    }
    for (let v = 0; v < N * 3; v += 3) {
      const l = Math.hypot(nor[v], nor[v + 1], nor[v + 2]) || 1;
      (nor[v] /= l), (nor[v + 1] /= l), (nor[v + 2] /= l);
    }
  };
  normals();
  // tendons run from the middle of the wrist to each knuckle, veins cross between them
  const wrist = V(0, 0, 0.006),
    size = Math.abs(head('finger3-1').z),
    knuckles = [2, 3, 4, 5].map(i => head(`finger${i}-1`)),
    veins = [
      [[-0.018, 0.012], [-0.02, -0.02], [-0.011, -0.045], [-0.013, -0.07]],
      [[-0.011, -0.045], [0.002, -0.058], [0.004, -0.078]],
      [[0.012, 0.014], [0.006, -0.016], [0.002, -0.058]],
      [[0.018, 0.004], [0.022, -0.026], [0.019, -0.052], [0.022, -0.07]],
      [[0.006, -0.016], [0.022, -0.026]]
    ].map(l => l.map(q => [(q[0] * size) / 0.086, (q[1] * size) / 0.086])),
    apart = (x, z, a, b) => {
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        t = clamp01(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz));
      return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
    },
    q = V();
  for (let v = 0; v < N; v++) {
    const w = n => m.A[v * C + 4 + index[n]],
      x = pos[v * 3],
      y = pos[v * 3 + 1],
      z = pos[v * 3 + 2],
      up = nor[v * 3 + 1],
      hand = w('wrist') + w('metacarpal1') + w('metacarpal2') + w('metacarpal3') + w('metacarpal4');
    // the lines over the joints of the fingers
    let best = 1;
    for (let i = 1; i <= 5; i++) {
      const own = w(`finger${i}-1`) + w(`finger${i}-2`) + w(`finger${i}-3`);
      if (own < 0.5) continue;
      for (const j of [2, 3]) {
        q.set(x, y, z).applyMatrix4(inv[`finger${i}-${j}`]);
        if (Math.abs(q.z) < best) {
          best = Math.abs(q.z);
          const r = Math.hypot(q.x, q.y) || 1,
            near = 1 - smooth(0.004, 0.0085, best);
          fold.set([-q.z, smooth(0.15, 0.8, q.y / r) * (j === 2 ? 1 : 0.7), near, smooth(0.1, 0.8, -q.y / r)], v * 4);
        }
      }
    }
    let lift = 0,
      vein = 0;
    if (up > 0.1 && z < 0.03) {
      const on = smooth(0.1, 0.6, up) * smooth(0.3, 0.8, hand + (z > -0.01 ? w('arm') : 0));
      for (const k of knuckles) {
        const d = apart(x, z, [wrist.x + k.x * 0.35, wrist.z], [k.x, k.z]);
        lift += on * 0.0011 * p.veins * Math.exp(-((d / 0.0026) ** 2)) * smooth(0.012, -0.03, z);
        lift += smooth(0.1, 0.6, up) * 0.0009 * p.age * Math.exp(-(((x - k.x) / 0.0065) ** 2) - (((z - k.z) / 0.0075) ** 2));
      }
      for (const l of veins) for (let i = 1; i < l.length; i++) vein = Math.max(vein, Math.exp(-((apart(x + 0.0012 * Math.sin(z * 260), z, l[i - 1], l[i]) / 0.0019) ** 2)));
      vein *= on * smooth(0.02, 0.0, z + 0.0) * p.veins;
      lift += vein * 0.0009;
    }
    for (let c = 0; c < 3; c++) pos[v * 3 + c] += nor[v * 3 + c] * lift;
    kind.set([m.A[v * C + 3], 1 - smooth(-0.02, 0.0, z), vein], v * 3);
  }
  normals();
  // one corner for every pair of a place in space and a place on the skin
  const at2 = new Map(),
    P = [],
    U = [],
    I = [];
  for (let i = 0; i < F.length; i += 4) {
    if (pos[F[i] * 3 + 2] > 0.066) continue; // the rest of the arm is inside a sleeve
    const c = [0, 1, 2, 3].map(j => {
      const k = F[i + j] * 4e5 + m.FT[i + j];
      if (!at2.has(k)) {
        at2.set(k, P.length);
        P.push(F[i + j]);
        U.push(m.T[m.FT[i + j] * 2], m.T[m.FT[i + j] * 2 + 1]);
      }
      return at2.get(k);
    });
    I.push(c[0], c[1], c[2], c[0], c[2], c[3]);
  }
  const pick = (from, w) => {
      const o = new Float32Array(P.length * w);
      P.forEach((v, i) => {
        for (let c = 0; c < w; c++) o[i * w + c] = from[v * w + c];
      });
      return new THREE.BufferAttribute(o, w);
    },
    ji = new Uint16Array(P.length * 4),
    jw = new Float32Array(P.length * 4);
  P.forEach((v, i) => {
    const w = Array.from({length: B}, (_, k) => [m.A[v * C + 4 + k], k]).sort((a, b) => b[0] - a[0]).slice(0, 4),
      s = w.reduce((a, b) => a + b[0], 0) || 1;
    w.forEach((e, k) => {
      ji[i * 4 + k] = e[1];
      jw[i * 4 + k] = e[0] / s;
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', pick(pos, 3));
  g.setAttribute('normal', pick(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('aFold', pick(fold, 4));
  g.setAttribute('aKind', pick(kind, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(ji, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(jw, 4));
  g.setIndex(I);
  const tone = new THREE.Color().setRGB(...d.tone.map(q => q / 255), THREE.SRGBColorSpace),
    mat = skin(p.tex, V(tone.r, tone.g, tone.b), p.age);
  mat.color.set(p.tint);
  return (kept[who] = {g, mat, bones: d.bones});
}
// Called once, before the first hand is built
export async function ready() {
  for (const [who, p] of Object.entries(PEOPLE)) {
    const i = new Image();
    i.src = p.file;
    await i.decode();
    p.tex = new THREE.Texture(i);
    p.tex.colorSpace = THREE.SRGBColorSpace;
    p.tex.anisotropy = 8;
    p.tex.needsUpdate = true;
    make(who);
  }
}

// ---------- how a hand is held ----------
// Every joint has a number of degrees by which it bends towards the palm: thumb, index, middle, ring and little finger, from the knuckle
// outwards. spread turns a finger sideways, twist rolls it, palm folds the long bones of the hand, wrist tips the hand.
export const POSE = {
  flat: {bend: [[4, 6, 6], [6, 6, 4], [5, 6, 4], [6, 7, 5], [8, 8, 6]], spread: [0, 3, 0, -3, -7]},
  rest: {bend: [[10, 14, 10], [16, 20, 12], [20, 24, 14], [24, 28, 16], [26, 30, 18]], spread: [0, 2, 0, -2, -5], palm: [0, 0, 3, 6]},
  steady: {bend: [[20, 16, 10], [10, 16, 10], [9, 17, 11], [11, 19, 12], [14, 22, 14]], spread: [16, 5, 1, -4, -10], palm: [0, 0, 3, 6]},
  pinch: {bend: [[14, 14, 16], [46, 38, 20], [52, 46, 24], [58, 54, 28], [62, 58, 30]], spread: [0, 2, 0, -2, -4], twist: [0, 0, 0, 0, 0], palm: [0, 2, 6, 10]},
  hang: {bend: [[8, 12, 8], [24, 26, 16], [30, 32, 18], [36, 38, 22], [40, 40, 24]], spread: [4, 2, 0, -2, -4], palm: [0, 0, 4, 8]}
};
export const between = (a, b, k) => {
  const f = (p, q) => p.map((v, i) => v + ((q[i] ?? 0) - v) * k),
    z = n => Array(n).fill(0);
  return {
    bend: a.bend.map((r, i) => f(r, b.bend[i])),
    spread: f(a.spread || z(5), b.spread || z(5)),
    twist: f(a.twist || z(5), b.twist || z(5)),
    palm: f(a.palm || z(4), b.palm || z(4)),
    wrist: f(a.wrist || z(3), b.wrist || z(3))
  };
};

// A right hand, or a left one with left: true. The wrist is the origin, the fingers point along -z, the back of the hand is up and the thumb
// lies towards -x.
export class Hand {
  constructor(who, o = {}) {
    const k = kept[who];
    this.g = new THREE.Group();
    this.body = new THREE.Group();
    this.g.add(this.body);
    this.body.scale.setScalar(o.size || 1);
    if (o.left) this.body.scale.x *= -1;
    this.left = !!o.left;
    const bones = bonesOf(k.bones),
      m = (this.mesh = new THREE.SkinnedMesh(k.g, k.mat));
    m.add(bones[0]);
    m.bind(new THREE.Skeleton(bones));
    m.frustumCulled = false;
    m.castShadow = m.receiveShadow = true;
    this.body.add(m);
    this.bone = Object.fromEntries(bones.map(b => [b.name, b]));
    this.base = new Map(bones.map(b => [b, b.quaternion.clone()]));
    this.pose(o.pose || POSE.rest);
  }
  turn(n, x = 0, y = 0, z = 0) {
    const b = this.bone[n];
    b.quaternion.copy(this.base.get(b)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-x * DEG, y * DEG, z * DEG, 'YXZ')));
  }
  pose(p) {
    this.now = p;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) this.turn(`finger${i + 1}-${j + 1}`, p.bend[i][j], j ? 0 : p.spread?.[i] || 0, j ? 0 : p.twist?.[i] || 0);
    (p.palm || []).forEach((v, i) => this.turn(`metacarpal${i + 1}`, v));
    this.turn('wrist', ...(p.wrist || []));
    return this;
  }
  // where a point of a bone is, in the hand's own frame
  at(n, x = 0, y = 0, z = 0) {
    this.g.updateWorldMatrix(true, true);
    return this.g.worldToLocal(this.bone[n].localToWorld(V(x, y, z)));
  }
  // the middle of the pads of these fingers
  tips(list) {
    const s = V();
    for (const i of list) {
      const b = `finger${i}-3`,
        l = this.bone[b].userData.long;
      s.add(this.at(b, 0, -0.006, -l * 0.72));
    }
    return s.multiplyScalar(1 / list.length);
  }
  pad(i) {
    const b = `finger${i}-3`;
    return this.g.localToWorld(this.at(b, 0, -0.0062, -this.bone[b].userData.long * 0.72));
  }
  // bends the fingers until their pads touch these places in the world, {1: place, 2: place}, and stays as near as it can to the pose it began with
  touch(goals, keep = 0.05) {
    const p = structuredClone(this.now),
      x = [],
      get = [];
    p.spread = p.spread || [0, 0, 0, 0, 0];
    p.twist = p.twist || [0, 0, 0, 0, 0];
    for (const i of Object.keys(goals).map(Number)) {
      for (let j = 0; j < 3; j++) get.push([p.bend[i - 1], j, i === 1 ? -20 : -6, 95]);
      get.push([p.spread, i - 1, i === 1 ? -45 : -14, i === 1 ? 50 : 14]);
      if (i === 1) get.push([p.twist, 0, -30, 40]);
    }
    get.forEach(([a, k]) => x.push(a[k]));
    const rest = [...x],
      n = x.length,
      ids = Object.keys(goals).map(Number),
      off = q => {
        get.forEach(([a, k], i) => (a[k] = q[i]));
        this.pose(p);
        this.g.updateWorldMatrix(true, true);
        const e = [];
        for (const i of ids) {
          const b = this.bone[`finger${i}-3`],
            w = b.localToWorld(V(0, -0.0062, -b.userData.long * 0.72)).sub(goals[i]);
          e.push(w.x * 1000, w.y * 1000, w.z * 1000);
        }
        q.forEach((v, i) => e.push((v - rest[i]) * keep));
        return e;
      };
    let e = off(x);
    for (let turn = 0; turn < 14; turn++) {
      const J = x.map((v, i) => {
          const y = [...x];
          y[i] += 0.5;
          return off(y).map((w, k) => (w - e[k]) / 0.5);
        }),
        A = J.map((a, i) => J.map((b, j) => a.reduce((s, w, k) => s + w * b[k], 0) + (i === j ? 0.02 : 0))),
        g = J.map(a => -a.reduce((s, w, k) => s + w * e[k], 0));
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const f = A[j][i] / A[i][i];
          for (let k = i; k < n; k++) A[j][k] -= f * A[i][k];
          g[j] -= f * g[i];
        }
      }
      for (let i = n - 1; i >= 0; i--) {
        for (let k = i + 1; k < n; k++) g[i] -= A[i][k] * g[k];
        g[i] /= A[i][i];
      }
      for (let i = 0; i < n; i++) x[i] = Math.max(get[i][2], Math.min(get[i][3], x[i] + Math.max(-14, Math.min(14, g[i]))));
      e = off(x);
    }
    this.miss = Math.hypot(...e.slice(0, ids.length * 3));
    return this;
  }
  // Takes something between thumb and forefinger, the way fingers are made to. at: the place between the two pads, thumb: the direction from the
  // forefinger to the thumb, from: roughly the direction the hand comes from, gap: how thick the thing is. o.pose: how the hand is held meanwhile
  grab(at, thumb, from, gap = 0.004, o = {}) {
    const pose = o.pose || POSE.pinch;
    this.g.position.set(0, 0, 0);
    this.g.quaternion.identity();
    this.pose(pose);
    this.g.updateWorldMatrix(true, true);
    const b = this.bone['finger2-3'],
      p2 = this.pad(2),
      n = b.localToWorld(V(0, -1, 0)).sub(b.localToWorld(V())).normalize(),
      p1 = p2.clone().addScaledVector(n, gap);
    this.touch({1: p1}, 0.02);
    const basis = (y, z) => {
        const Y = y.clone().normalize(),
          Z = z.clone().addScaledVector(Y, -z.dot(Y)).normalize();
        return new THREE.Matrix4().makeBasis(Y.clone().cross(Z), Y, Z);
      },
      way = p2.clone().sub(this.g.localToWorld(this.at('wrist'))),
      turn = basis(thumb, from.clone().negate()).multiply(basis(n, way).transpose());
    this.g.quaternion.setFromRotationMatrix(turn);
    this.g.position.copy(at).sub(p2.add(p1).multiplyScalar(0.5).applyQuaternion(this.g.quaternion));
    this.g.updateWorldMatrix(true, true);
    return this;
  }
  // turns the hand and puts it where the pads of these fingers touch the point p
  reach(p, rot, list = [2, 3, 4]) {
    this.g.rotation.set(rot[0], rot[1], rot[2], 'YXZ');
    const t = this.tips(list).applyEuler(this.g.rotation);
    this.g.position.copy(p).sub(t);
    return this;
  }
}
