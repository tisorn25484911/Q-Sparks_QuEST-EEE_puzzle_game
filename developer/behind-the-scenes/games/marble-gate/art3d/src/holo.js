// The scientist's hologram: a head-and-shoulders scan dressed in a lab coat, shirt, tie and glasses,
// drawn with the usual game hologram recipe (Fresnel rim, scanlines, flicker, slice glitches, fade at the base).
import * as THREE from 'three';
import { HEAD, HEAD_POS, HEAD_NRM, HEAD_IDX } from './head.js';

const dec = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };

export function scanArrays() {
  const q = new Int16Array(dec(HEAD_POS)), nq = new Int8Array(dec(HEAD_NRM)), idx = new Uint16Array(dec(HEAD_IDX));
  const pos = new Float32Array(q.length), nrm = new Float32Array(nq.length);
  for (let i = 0; i < q.length; i++) { const k = i % 3; pos[i] = HEAD.min[k] + ((q[i] + 32767) / 65534) * (HEAD.max[k] - HEAD.min[k]); }
  for (let i = 0; i < nq.length; i += 3) { const x = nq[i], y = nq[i + 1], z = nq[i + 2], l = Math.hypot(x, y, z) || 1; nrm[i] = x / l; nrm[i + 1] = y / l; nrm[i + 2] = z / l; }
  return {pos, nrm, idx};
}

// Front depth of the scan on a grid, so clothing can be laid on its surface.
export function frontDepth(pos, idx) {
  const W = 192, H = 192, x0 = -4.4, x1 = 4.4, y0 = -4.1, y1 = 4.1, zb = new Float32Array(W * H).fill(-99);
  const sx = (W - 1) / (x1 - x0), sy = (H - 1) / (y1 - y0);
  for (let t = 0; t < idx.length; t += 3) {
    const A = idx[t] * 3, B = idx[t + 1] * 3, C = idx[t + 2] * 3;
    const ax = (pos[A] - x0) * sx, ay = (pos[A + 1] - y0) * sy, bx = (pos[B] - x0) * sx, by = (pos[B + 1] - y0) * sy, cx = (pos[C] - x0) * sx, cy = (pos[C + 1] - y0) * sy;
    const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(d) < 1e-9) continue;
    const minX = Math.max(0, Math.floor(Math.min(ax, bx, cx))), maxX = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx)));
    const minY = Math.max(0, Math.floor(Math.min(ay, by, cy))), maxY = Math.min(H - 1, Math.ceil(Math.max(ay, by, cy)));
    for (let py = minY; py <= maxY; py++) for (let px = minX; px <= maxX; px++) {
      const l1 = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / d, l2 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / d, l3 = 1 - l1 - l2;
      if (l1 < -0.01 || l2 < -0.01 || l3 < -0.01) continue;
      const z = l1 * pos[A + 2] + l2 * pos[B + 2] + l3 * pos[C + 2];
      if (z > zb[py * W + px]) zb[py * W + px] = z;
    }
  }
  const at = (x, y) => {
    const gx = Math.max(0, Math.min(W - 1.001, (x - x0) * sx)), gy = Math.max(0, Math.min(H - 1.001, (y - y0) * sy));
    const i = Math.floor(gx), j = Math.floor(gy), fx = gx - i, fy = gy - j;
    const v = (a, b) => zb[b * W + a];
    return (v(i, j) * (1 - fx) + v(i + 1, j) * fx) * (1 - fy) + (v(i, j + 1) * (1 - fx) + v(i + 1, j + 1) * fx) * fy;
  };
  const normal = (x, y) => { const e = 0.06, dx = (at(x + e, y) - at(x - e, y)) / (2 * e), dy = (at(x, y + e) - at(x, y - e)) / (2 * e); return new THREE.Vector3(-dx, -dy, 1).normalize(); };
  return {at, normal};
}

// A strip laid on the front surface between two curves; aEdge runs 0..1 across it so its edges can glow.
export function surfaceStrip(depth, inner, outer, lift, n = 28) {
  const P = [], N = [], E = [], I = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, a = inner(u), b = outer(u);
    for (const [p, e] of [[a, 0], [b, 1]]) {
      const nn = depth.normal(p[0], p[1]);
      P.push(p[0] + nn.x * lift, p[1] + nn.y * lift, depth.at(p[0], p[1]) + nn.z * lift); N.push(nn.x, nn.y, nn.z); E.push(e);
    }
    if (i < n) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('aEdge', new THREE.Float32BufferAttribute(E, 1)); g.setIndex(I);
  return g;
}

const lerp2 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
export function polyline(pts) { // piecewise linear in u over the given points
  return u => { const s = u * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(s)); return lerp2(pts[i], pts[i + 1], s - i); };
}

export function holoMaterial(o = {}) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: o.side ?? THREE.FrontSide,
    uniforms: {
      uTime: {value: 0}, uCol: {value: new THREE.Color(o.color || '#9ED8EE')}, uRim: {value: (o.rim ?? 1.35) * 0.45}, uFill: {value: (o.fill ?? 0.16) * 0.4},
      uEdge: {value: o.edge ?? 0.0}, uGrain: {value: o.grain ?? 0.0}, uSoft: {value: o.soft ?? 0.0}, uReveal: {value: 10}, uFade: {value: new THREE.Vector2(1.37, 1.52)}, uK: {value: 1}, uGlitch: {value: 1}
    },
    vertexShader: /* glsl */`
      attribute float aEdge; uniform float uTime, uGlitch; varying vec3 vN; varying vec3 vW; varying float vE;
      float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
      void main(){
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float slot = floor(uTime * 6.0), on = step(0.8, h1(slot + 3.7)) * uGlitch;
        float band = 1.38 + h1(slot) * 0.42, bw = 0.006 + h1(slot + 1.9) * 0.022;
        wp.x += (h1(slot + 5.3) - 0.5) * 0.035 * on * step(abs(wp.y - band), bw);
        vW = wp.xyz; vN = normalize(mat3(modelMatrix) * normal); vE = aEdge;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uCol; uniform float uTime, uRim, uFill, uEdge, uGrain, uSoft, uReveal, uK; uniform vec2 uFade;
      float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      varying vec3 vN; varying vec3 vW; varying float vE;
      void main(){
        vec3 n = normalize(vN), v = normalize(cameraPosition - vW);
        float ndv = abs(dot(n, v)), rim = pow(clamp(1.0 - ndv, 0.0, 1.0), 2.4);
        float key = max(dot(n, normalize(vec3(-0.35, 0.65, 0.7))), 0.0);
        float lines = mix(1.0, 0.3 + 1.4 * h3(floor(vW * 700.0)), uGrain);
        float sweep = smoothstep(0.96, 1.0, fract(vW.y * 2.2 - uTime * 0.45)) * 0.9;
        float edge = smoothstep(0.78, 1.0, abs(vE * 2.0 - 1.0)) * uEdge;
        float a = (uFill + 0.27 * key) * lines + rim * uRim + sweep * 0.4 + edge * 0.5;
        a *= mix(1.0, smoothstep(0.0, 0.5, 1.0 - abs(vE * 2.0 - 1.0)) , uSoft);
        float front = 1.0 - smoothstep(0.0, 0.012, abs(vW.y - uReveal));
        a = a * step(vW.y, uReveal) + front * 1.4 * step(vW.y, uReveal + 0.012);
        a *= smoothstep(uFade.x, uFade.y, vW.y) * uK;
        vec3 c = mix(uCol, vec3(0.92, 0.98, 1.0), clamp(rim * 0.6 + edge * 0.5, 0.0, 1.0));
        gl_FragColor = vec4(c * a, 1.0);
      }`
  });
}

// The cone of light a floor or tripod projector throws up, with fine streaks climbing in it.
export function beamMaterial(color = '#8FD3EE') {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: {uTime: {value: 0}, uCol: {value: new THREE.Color(color)}, uK: {value: 0}},
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec2 vUv; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); vUv = uv; gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: `uniform float uTime, uK; uniform vec3 uCol; varying vec3 vN; varying vec3 vV; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 1.8);
          float streak = 0.8 + 0.2 * sin(vUv.x * 160.0 + sin(vUv.x * 23.0) * 3.0) * sin(vUv.y * 9.0 - uTime * 2.5);
          float a = f * pow(clamp(1.0 - vUv.y, 0.0, 1.0), 1.35) * streak * uK * (0.9 + 0.1 * h(vec2(floor(uTime * 30.0), 1.0)));
          gl_FragColor = vec4(uCol * a, 1.0); }`
  });
}

// Builds the bust in metres: chin at local y = 0, facing +z. Returns the group and its materials.
export function buildBust() {
  const {pos, nrm, idx} = scanArrays();
  const depth = frontDepth(pos, idx);
  const S = 0.052, CHIN = -0.55;
  const toLocal = g => { g.translate(0, -CHIN, 0); g.scale(S, S, S); return g; };
  const group = new THREE.Group(), mats = [];
  const add = (geo, o) => { const m = holoMaterial(o); mats.push(m); const mesh = new THREE.Mesh(toLocal(geo), m); mesh.renderOrder = 5; group.add(mesh); return mesh; };

  // the scan itself
  const body = new THREE.BufferGeometry();
  body.setAttribute('position', new THREE.BufferAttribute(pos, 3)); body.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  body.setAttribute('aEdge', new THREE.BufferAttribute(new Float32Array(pos.length / 3).fill(0.5), 1)); body.setIndex(new THREE.BufferAttribute(idx, 1));
  add(body, {fill: 0.17, rim: 1.25});

  // the coat: the shoulders and chest re-used as an outer layer, open at the neck and in a V at the front
  const vHalf = y => Math.max(0, Math.min(1.15, (y + 3.75) * 0.56));
  const inCoat = (x, y, z) => {
    const neckR = Math.hypot(x, z + 0.35);
    if (y > -1.25) return false;
    if (neckR < 1.55 && y > -2.05 + Math.max(0, -z) * 0.35) return false;
    if (z > 0.2 && Math.abs(x) < vHalf(y)) return false;
    return true;
  };
  const keep = [], remap = new Int32Array(pos.length / 3).fill(-1), cp = [], cn = [];
  for (let i = 0; i < pos.length / 3; i++) if (inCoat(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])) {
    remap[i] = cp.length / 3; const lift = 0.11;
    cp.push(pos[i * 3] + nrm[i * 3] * lift, pos[i * 3 + 1] + nrm[i * 3 + 1] * lift, pos[i * 3 + 2] + nrm[i * 3 + 2] * lift); cn.push(nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]);
  }
  const edgeCount = new Map();
  for (let t = 0; t < idx.length; t += 3) {
    const a = remap[idx[t]], b = remap[idx[t + 1]], c = remap[idx[t + 2]];
    if (a < 0 || b < 0 || c < 0) continue;
    keep.push(a, b, c);
    for (const [u, v] of [[a, b], [b, c], [c, a]]) { const k = u < v ? u + ',' + v : v + ',' + u; edgeCount.set(k, (edgeCount.get(k) || 0) + 1); }
  }
  const ce = new Float32Array(cp.length / 3).fill(0.5);
  for (const [k, n] of edgeCount) if (n === 1) for (const v of k.split(',')) ce[+v] = 1;
  const coat = new THREE.BufferGeometry();
  coat.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); coat.setAttribute('normal', new THREE.Float32BufferAttribute(cn, 3));
  coat.setAttribute('aEdge', new THREE.BufferAttribute(ce, 1)); coat.setIndex(keep);
  add(coat, {fill: 0.2, rim: 1.1, edge: 0.9});

  // close-cropped hair: the scalp above a hairline, lifted and given a grainy texture
  const hairline = (x, z) => { const th = Math.atan2(x, z), c = Math.cos(th); return c > 0 ? 1.62 + 1.12 * c * c : 1.62 + 0.95 * c; };
  const hr = new Int32Array(pos.length / 3).fill(-1), hp = [], hn = [], hi = [], he = [];
  for (let i = 0; i < pos.length / 3; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    if (y > hairline(x, z + 0.3) && !(Math.abs(x) > 1.75 && y < 1.95 && z > -0.9 && z < 0.9)) {
      hr[i] = hp.length / 3; const l = 0.05 + 0.025 * Math.max(0, Math.min(1, (y - 2.6) / 1.2));
      hp.push(x + nrm[i * 3] * l, y + nrm[i * 3 + 1] * l, z + nrm[i * 3 + 2] * l); hn.push(nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]); he.push(0.5);
    }
  }
  for (let t = 0; t < idx.length; t += 3) { const a = hr[idx[t]], b = hr[idx[t + 1]], c = hr[idx[t + 2]]; if (a >= 0 && b >= 0 && c >= 0) hi.push(a, b, c); }
  const hEdge = new Map();
  for (let t = 0; t < hi.length; t += 3) for (const [u, v] of [[hi[t], hi[t + 1]], [hi[t + 1], hi[t + 2]], [hi[t + 2], hi[t]]]) { const k = u < v ? u + ',' + v : v + ',' + u; hEdge.set(k, (hEdge.get(k) || 0) + 1); }
  for (const [k, n] of hEdge) if (n === 1) for (const v of k.split(',')) he[+v] = 1;
  // soften one more ring of vertices next to the boundary
  for (let t = 0; t < hi.length; t += 3) { const tri = [hi[t], hi[t + 1], hi[t + 2]]; if (tri.some(v => he[v] === 1)) tri.forEach(v => { if (he[v] === 0.5) he[v] = 0.8; }); }
  const hair = new THREE.BufferGeometry();
  hair.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hair.setAttribute('normal', new THREE.Float32BufferAttribute(hn, 3));
  hair.setAttribute('aEdge', new THREE.Float32BufferAttribute(he, 1)); hair.setIndex(hi);
  add(hair, {fill: 0.3, rim: 0.5, grain: 1.0, soft: 1.0, color: '#B9E4F2'});

  // lapels with a notch, the shirt collar points, and the tie
  for (const s of [-1, 1]) {
    const inner = polyline([[s * 1.12, -1.62], [s * 0.86, -2.1], [s * 0.42, -2.88], [s * 0.05, -3.62]]);
    const outer = polyline([[s * 1.75, -1.7], [s * 1.62, -2.18], [s * 1.08, -2.85], [s * 0.5, -3.62]]);
    add(surfaceStrip(depth, inner, outer, 0.2), {fill: 0.22, rim: 0.9, edge: 1.25});
    const cIn = polyline([[s * 0.2, -1.52], [s * 0.34, -1.98]]), cOut = polyline([[s * 0.95, -1.5], [s * 0.62, -2.08]]);
    add(surfaceStrip(depth, cIn, cOut, 0.12, 6), {fill: 0.26, rim: 0.8, edge: 1.1});
  }
  const knotL = polyline([[-0.2, -1.7], [-0.16, -2.02]]), knotR = polyline([[0.2, -1.7], [0.16, -2.02]]);
  add(surfaceStrip(depth, knotL, knotR, 0.1, 4), {fill: 0.32, rim: 0.7, edge: 1.0});
  const tieL = polyline([[-0.15, -2.02], [-0.3, -3.0], [-0.34, -3.8]]), tieR = polyline([[0.15, -2.02], [0.3, -3.0], [0.34, -3.8]]);
  add(surfaceStrip(depth, tieL, tieR, 0.08, 16), {fill: 0.2, rim: 0.6, edge: 0.9});

  // round glasses: two rims, a bridge and the temples back to the ears
  const glass = new THREE.Group();
  const eyeY = 1.42, eyeX = 0.84, lensR = 0.52;
  const zLens = Math.max(depth.at(-eyeX, eyeY), depth.at(eyeX, eyeY)) + 0.42;
  const gm = holoMaterial({fill: 0.0, rim: 0.0, edge: 0.0}); gm.uniforms.uFill.value = 0.55; mats.push(gm);
  const wire = 0.055;
  const parts = [];
  for (const s of [-1, 1]) {
    const rimG = new THREE.TorusGeometry(lensR, wire, 6, 48); rimG.translate(s * eyeX, eyeY, zLens); parts.push(rimG);
    const a = new THREE.Vector3(s * (eyeX + lensR), eyeY + 0.05, zLens - 0.05), b = new THREE.Vector3(s * 1.98, eyeY - 0.38, 0.05);
    const tg = new THREE.CylinderGeometry(wire * 0.8, wire * 0.8, a.distanceTo(b), 6);
    tg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()));
    tg.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); parts.push(tg);
  }
  const br = new THREE.TorusGeometry(eyeX - lensR, wire * 0.85, 6, 16, Math.PI); br.translate(0, eyeY + 0.08, zLens + 0.02); parts.push(br);
  for (const p of parts) { p.deleteAttribute('uv'); p.setAttribute('aEdge', new THREE.BufferAttribute(new Float32Array(p.attributes.position.count).fill(0.5), 1)); const m = new THREE.Mesh(toLocal(p), gm); m.renderOrder = 6; glass.add(m); }
  group.add(glass);
  return {group, mats};
}
