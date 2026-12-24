// The people. They are seen only close: a half-lit face, or a pair of hands at work, cut together with what that person sees.
// The faces and the hand are made by models/people.py from public-domain parts; the clothes are grown from the same bodies.
import * as THREE from 'three';
import { prop } from './models.js';
import { smooth, rng } from './core.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), D = Math.PI / 180;

// Skin lets a little light through, so the edge of a shadow is soft and slightly red instead of a hard grey line.
// Only the matt part of the light is softened: the shine keeps the plain rule, or it would blow up where the light just grazes.
// For the same reason a shadow on skin is warm, even under a blue sky.
const LIGHTS = THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', 'vec3 through = vec3( 0.34, 0.13, 0.07 ), soft = clamp( ( vec3( dot( geometryNormal, directLight.direction ) ) + through ) / ( 1.0 + through ), 0.0, 1.0 ); reflectedLight.directDiffuse += mix( soft, soft * soft * ( 3.0 - 2.0 * soft ), 0.35 ) * directLight.color * BRDF_Lambert( material.diffuseColor );');
const skin = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', LIGHTS).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= vec3(1.34, 0.92, 0.78);'); }; m.customProgramCacheKey = () => 'skin'; m.needsUpdate = true; return m; };

// The rim of a hat as a sloping line, from its lowest point in front to its lowest point behind: [[height, z], [height, z]]
const rim = hat => { const v = V(0, 0, 0), h = hat.geometry.attributes.position, low = [[9, 0], [9, 0]]; hat.updateMatrix(); hat.geometry.computeBoundingBox(); const box = hat.geometry.boundingBox.clone().applyMatrix4(hat.matrix); for (let i = 0; i < h.count; i++) { v.fromBufferAttribute(h, i).applyMatrix4(hat.matrix); const k = v.z > box.max.z - 0.02 ? 0 : v.z < box.min.z + 0.02 ? 1 : -1; if (k >= 0 && v.y < low[k][0]) low[k] = [v.y, v.z]; } return low; };
// Where a hat sits on the forehead no light gets in, so the skin darkens towards its rim.
const covered = (mesh, hat) => { const m = mesh.material, [[a, az], [b, bz]] = rim(hat), was = m.onBeforeCompile; mesh.updateMatrix(); const k = (a - b) / (az - bz); m.onBeforeCompile = (s, r) => { was(s, r); s.uniforms.uHead = {value: mesh.matrix.clone()}; s.uniforms.uRim = {value: new THREE.Vector2(a - k * az, k)}; s.vertexShader = 'uniform mat4 uHead; varying vec3 vHead;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vHead = (uHead * vec4(transformed, 1.0)).xyz;'); s.fragmentShader = 'uniform vec2 uRim; varying vec3 vHead;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight *= mix(vec3(0.17, 0.09, 0.07), vec3(1.0), smoothstep(-0.002, 0.017, uRim.x + uRim.y * vHead.z - vHead.y));\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'skin-hat'; m.needsUpdate = true; };

// Long hair shines along its strands and not across them (after Kajiya and Kay). A strand runs the way its picture runs downwards,
// and no two strands lie quite the same way or have quite the same colour. Only the outline of the hair comes from its picture.
const SHINE = THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );', 'vec3 between = normalize( directLight.direction + geometryViewDir ); float seen = smoothstep( -0.25, 0.4, dot( geometryNormal, directLight.direction ) ), a1 = dot( normalize( strand + geometryNormal * ( lie - 0.10 ) ), between ), a2 = dot( normalize( strand + geometryNormal * ( lie + 0.14 ) ), between ); reflectedLight.directSpecular += seen * directLight.color * ( 0.055 * pow( max( 0.0, 1.0 - a1 * a1 ), 60.0 ) + material.diffuseColor * 1.3 * pow( max( 0.0, 1.0 - a2 * a2 ), 9.0 ) );')
  .replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', 'float along = dot( strand, directLight.direction ); reflectedLight.directDiffuse += mix( dotNL, seen * sqrt( max( 0.0, 1.0 - along * along ) ), 0.5 ) * directLight.color * BRDF_Lambert( material.diffuseColor );');
const strands = (m, light = 1) => { m.onBeforeCompile = s => { s.uniforms.uLight = {value: light}; s.fragmentShader = 'uniform float uLight; vec3 strand; float lie; float one(float x){ return fract(sin(x * 127.1) * 43758.5453); } float comb(float x){ float i = floor(x); return mix(one(i), one(i + 1.0), smoothstep(0.0, 1.0, x - i)); }\n' + s.fragmentShader.replace('#include <lights_physical_pars_fragment>', SHINE)
  .replace('#include <color_fragment>', '#include <color_fragment>\n float across = vMapUv.x + 0.0012 * sin(vMapUv.y * 46.0 + vMapUv.x * 90.0), lock = 0.5 * comb(across * 150.0) + 0.5 * comb(across * 410.0); diffuseColor.rgb = diffuse * uLight * (0.30 + 1.4 * lock);')
  .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n vec2 ux = dFdx(vMapUv), uy = dFdy(vMapUv); vec3 way = dFdx(vViewPosition) * uy.x - dFdy(vViewPosition) * ux.x; strand = normalize(way * (uy.x * ux.y - ux.x * uy.y < 0.0 ? 1.0 : -1.0) + 1e-9); lie = (lock - 0.5) * 0.34;'); }; m.customProgramCacheKey = () => 'strands'; m.needsUpdate = true; return m; };

// Hair out of a few sheets looks cut from paper. So loose strands are laid over the sheets: each one begins somewhere on them, runs
// up to the hat and down with the picture, and lies a little above the sheet. hat: the strands stay below its rim.
function wisps(sheet, hat, count = 1500) {
  const r = rng(29), g = sheet.geometry, ix = g.index, at = g.attributes.uv, P = [], N = [], T = [], turn = new THREE.Matrix3().getNormalMatrix(sheet.matrix.compose(sheet.position, sheet.quaternion, sheet.scale)), v = V(0, 0, 0); for (let i = 0; i < at.count; i++) { P.push(v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(sheet.matrix).clone()); N.push(v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(turn).normalize().clone()); T.push([at.getX(i), at.getY(i)]); }
  const low = rim(hat), below = p => low[1][0] + (low[0][0] - low[1][0]) * (p.z - low[1][1]) / (low[0][1] - low[1][1]) - p.y;
  const C = 40, cells = new Map(), tris = [], put = (x, y, t) => { const k = x * 1000 + y; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(t); }, area = []; let sum = 0;
  for (let i = 0; i < ix.count; i += 3) { const [a, b, c] = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)], du1 = T[b][0] - T[a][0], dv1 = T[b][1] - T[a][1], du2 = T[c][0] - T[a][0], dv2 = T[c][1] - T[a][1], det = du1 * dv2 - du2 * dv1; if (Math.abs(det) < 1e-9) continue; const e1 = P[b].clone().sub(P[a]), e2 = P[c].clone().sub(P[a]), metres = e2.clone().multiplyScalar(du1).addScaledVector(e1, -du2).length() / Math.abs(det), t = {a, b, c, det, du1, dv1, du2, dv2, metres}; tris.push(t); area.push(sum += e1.cross(e2).length()); const X = [T[a][0], T[b][0], T[c][0]], Y = [T[a][1], T[b][1], T[c][1]]; for (let x = Math.floor(Math.min(...X) * C); x <= Math.floor(Math.max(...X) * C); x++) for (let y = Math.floor(Math.min(...Y) * C); y <= Math.floor(Math.max(...Y) * C); y++) put(x, y, t); }
  const spot = (t, j, k) => ({p: P[t.a].clone().multiplyScalar(1 - j - k).addScaledVector(P[t.b], j).addScaledVector(P[t.c], k), n: N[t.a].clone().multiplyScalar(1 - j - k).addScaledVector(N[t.b], j).addScaledVector(N[t.c], k).normalize(), metres: t.metres}), find = (x, y) => { for (const t of cells.get(Math.floor(x * C) * 1000 + Math.floor(y * C)) || []) { const du = x - T[t.a][0], dv = y - T[t.a][1], j = (du * t.dv2 - dv * t.du2) / t.det, k = (dv * t.du1 - du * t.dv1) / t.det; if (j >= -0.001 && k >= -0.001 && j + k <= 1.001) return spot(t, j, k); } return null; };
  const pos = [], nor = [], uv = [], I = [], step = 0.009, side = V(0, 0, 0), way = V(0, 0, 0);
  for (let i = 0; i < count; i++) {
    const s = r() * sum, t = tris[area.findIndex(a => a >= s)]; let j = r(), k = r(); if (j + k > 1) { j = 1 - j; k = 1 - k; } const u0 = T[t.a][0] + j * t.du1 + k * t.du2, v0 = T[t.a][1] + j * t.dv1 + k * t.dv2, first = spot(t, j, k), line = [{...first, v: v0}], ph = r() * 6.28, drift = 0.0022 + r() * 0.0035; if (below(first.p) < 0) continue;
    for (const d of [-1, 1]) { let y = v0, q = first; for (let m = 1; m < (d < 0 ? 18 : 6 + r() * 11); m++) { y += d * step / q.metres; q = find(u0 + drift * (Math.sin((y - v0) * 34 + ph) - Math.sin(ph)), y); if (!q || q.p.distanceTo(line[d < 0 ? 0 : line.length - 1].p) > step * 3) break; q.v = y; d < 0 ? line.unshift(q) : line.push(q); if (d < 0 && below(q.p) < -0.012) break; } }
    if (line.length < 5) continue; const n = line.length, lift = 0.0004 + 0.0042 * r() * r(), wide = 0.0005 + 0.0006 * r(), base = pos.length / 3, astray = (r() - 0.5) * 0.012;
    line.forEach((q, m) => { const f = m / (n - 1), up = lift * smooth(-0.002, 0.030, below(q.p)); way.copy(line[Math.min(n - 1, m + 1)].p).sub(line[Math.max(0, m - 1)].p).normalize(); side.crossVectors(q.n, way).normalize(); const w = wide * (0.35 + 0.65 * smooth(0, 0.12, f)) * smooth(1, 0.62, f); for (const e of [-1, 1]) { v.copy(q.p).addScaledVector(q.n, up).addScaledVector(side, e * w + astray * f * f); pos.push(v.x, v.y, v.z); v.copy(q.n).addScaledVector(side, e * 0.7).normalize(); nor.push(v.x, v.y, v.z); uv.push(u0 + e * 0.0004, q.v); } if (m) { const o = base + m * 2; I.push(o - 2, o - 1, o, o, o - 1, o + 1); } });
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); o.setIndex(I); const m = strands(sheet.material.clone()); m.alphaTest = 0; m.envMapIntensity = 1.3; const out = new THREE.Mesh(o, m); out.receiveShadow = true; sheet.parent.add(out); return out;
}

// Short curly hair: the scalp is drawn twenty-four times, each time a little further out, and every layer keeps fewer curls than
// the one below it. Towards the hairline the curls get shorter.
function curls(cap, col, long = 0.017) {
  const N = 24, src = cap.geometry, g = new THREE.InstancedBufferGeometry(), p = src.attributes.position, ix = src.index, key = i => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`, id = new Map(), of = Array.from({length: p.count}, (_, i) => { const k = key(i); if (!id.has(k)) id.set(k, i); return id.get(k); }), seen = new Map(), v = V(0, 0, 0), u = cap.scale.x || 1;
  for (let t = 0; t < ix.count; t += 3) for (let e = 0; e < 3; e++) { const a = of[ix.getX(t + e)], b = of[ix.getX(t + (e + 1) % 3)], k = a < b ? a + '_' + b : b + '_' + a; seen.set(k, (seen.get(k) || 0) + 1); }
  const rim = []; for (const [k, n] of seen) if (n === 1) for (const i of k.split('_')) rim.push(v.fromBufferAttribute(p, +i).clone().multiplyScalar(u)); const d = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).multiplyScalar(u); let q = 1; for (const r of rim) q = Math.min(q, v.distanceToSquared(r)); d[i] = 0.22 + 0.78 * smooth(0.001, 0.026, Math.sqrt(q)); }
  for (const n of ['position', 'normal']) g.setAttribute(n, src.attributes[n]); g.setAttribute('grow', new THREE.BufferAttribute(d, 1)); g.setIndex(ix); g.setAttribute('layer', new THREE.InstancedBufferAttribute(Float32Array.from({length: N}, (_, i) => i / (N - 1)), 1)); g.instanceCount = N;
  const m = new THREE.MeshStandardMaterial({color: col, roughness: 0.82, envMap: cap.material.envMap, envMapIntensity: 0.35}); m.onBeforeCompile = s => { s.uniforms.uLong = {value: long / u}; s.uniforms.uSize = {value: u}; s.vertexShader = 'attribute float grow, layer; uniform float uLong; varying float vLayer; varying vec3 vRoot;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLayer = layer; vRoot = position; transformed += normal * uLong * layer * grow;');
    s.fragmentShader = 'uniform float uSize; varying float vLayer; varying vec3 vRoot; float h3(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); } float curl(vec3 x){ vec3 c = floor(x), f = fract(x); float d = 9.0; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) { vec3 o = vec3(i, j, k), q = o + vec3(h3(c + o), h3(c + o + 17.3), h3(c + o + 41.7)) - f; d = min(d, dot(q, q)); } return sqrt(d); }\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n vec3 at = vRoot * uSize * 1000.0; float tuft = curl(at / 4.4), fine = h3(floor(at / 0.42)); if (vLayer > 0.0 && tuft * 0.95 + fine * 0.34 > 1.12 - vLayer * 0.86) discard; diffuseColor.rgb *= 0.22 + 0.95 * vLayer * vLayer;'); };
  const out = new THREE.Mesh(g, m); out.position.copy(cap.position); out.quaternion.copy(cap.quaternion); out.scale.copy(cap.scale); out.castShadow = false; out.receiveShadow = true; out.frustumCulled = false; cap.parent.add(out); return out;
}

const WEAR = {nok: {wool: '#2F6A66', scarf: '#9A9C92', jacket: '#B9822C', jacket2: '#B9822C', hair: '#33251E'}, imani: {roll: '#2C5055', coat: '#D5D9D6', hair: '#2A201C'}};
// A face. Its origin is where the head sits on the neck, and it looks along +z.
export function buildFace(who, env, o = {}) {
  const g = new THREE.Group(), moving = []; let P = null, look = [0, 0], shut = 0, happy = 0; const rest = {nok: 0.05, imani: 0.20}[who] ?? 0;      // how far the lids hang when nothing is asked of them
  const apply = () => { if (!P) return; for (const m of moving) { m.morphTargetInfluences[m.morphTargetDictionary.blink ?? 0] = shut; m.morphTargetInfluences[m.morphTargetDictionary.smile ?? 1] = happy; } for (const s of ['L', 'R']) if (P['eye' + s]) P['eye' + s].rotation.set(-look[1] * D, look[0] * D, 0); };
  g.add(prop(who, {env, shine: o.shine ?? 0.55, tint: WEAR[who]}, parts => {
    P = parts; for (const m of Object.values(parts)) { if (!m.isMesh) continue; const q = m.material; if (m.morphTargetInfluences) moving.push(m); if (q.name === 'skin') skin(q); if (q.name === 'hair') { strands(q, 0.16); q.envMapIntensity = 0.6; } if (/core|mouth/.test(q.name)) q.envMapIntensity = 0.1; if (q.name === 'cornea') { q.color.set(0); q.opacity = 1; q.blending = THREE.AdditiveBlending; q.roughness = 0.06; q.envMapIntensity = o.eyes ?? 0.8; q.depthWrite = false; m.renderOrder = 3; m.castShadow = false; } if (q.name === 'eye') { q.envMapIntensity = 0.3; q.roughness = 0.92; q.color.setScalar(0.78); } if (/brows|lashes/.test(q.name)) { q.depthWrite = false; m.renderOrder = 2; m.castShadow = false; } if (/wool|scarf|roll|jacket|coat/.test(q.name)) q.envMapIntensity = 0.3; if (q.name === 'glasses') q.envMapIntensity = 1.4; }
    if (parts.hat) for (const m of Object.values(parts)) if (m.isMesh && m.material.name === 'skin') covered(m, parts.hat); if (parts.cap) curls(parts.cap, '#1E1612'); if (parts.hair && parts.hat) wisps(parts.hair, parts.hat); if (o.scarf != null && parts.scarf) parts.scarf.position.y += o.scarf; apply();
  }));
  // t: she blinks now and then, at uneven times, and her eyes are never quite still
  return {group: g, set(s) { if (s.look) look = s.look; if (s.smile != null) happy = s.smile; if (s.blink != null) shut = s.blink; apply(); }, update(t, s = {}) { let b = s.blink ?? 0; if (s.blink == null) for (const [at, every] of [[1.7, 4.3], [3.1, 7.9]]) { const u = (t + every - at) % every; b = Math.max(b, smooth(0, 0.07, u) * (1 - smooth(0.10, 0.22, u))); } shut = Math.max(b, rest); const l = s.look || [0, 0]; look = [l[0] + 1.4 * Math.round(Math.sin(t * 0.83) * 1.3) * 0.7, l[1] + 0.8 * Math.sin(t * 0.61)]; if (s.smile != null) happy = s.smile; apply(); }};
}

// ---------- hands ----------
// Every joint has a number of degrees by which it bends towards the palm: thumb, index, middle, ring, little finger, from the
// knuckle outwards. spread turns a finger sideways, twist rolls it, palm folds the four long bones of the hand, wrist tips the hand.
export const POSE = {
  flat: {bend: [[4, 6, 6], [6, 6, 4], [5, 6, 4], [6, 7, 5], [8, 8, 6]], spread: [0, 3, 0, -3, -7]},
  rest: {bend: [[10, 14, 10], [16, 20, 12], [20, 24, 14], [24, 28, 16], [26, 30, 18]], spread: [0, 2, 0, -2, -5], palm: [0, 0, 3, 6]},
  write: {bend: [[22, 26, 24], [40, 44, 18], [48, 56, 30], [56, 66, 38], [58, 66, 40]], spread: [-10, 3, 0, -1, -2], twist: [14, 0, 0, 0, 0], palm: [0, 2, 6, 10], wrist: [-18, 0, 0]},
  grip: {bend: [[24, 30, 30], [58, 74, 40], [62, 78, 42], [64, 80, 44], [66, 78, 44]], spread: [-12, 0, 0, 0, -2], palm: [0, 2, 6, 10]},
  hold: {bend: [[6, 10, 8], [30, 38, 22], [32, 42, 24], [34, 44, 26], [38, 46, 28]], spread: [6, 2, 0, -2, -4], palm: [0, 0, 5, 9]},
  steady: {bend: [[20, 16, 10], [10, 16, 10], [9, 17, 11], [11, 19, 12], [14, 22, 14]], spread: [16, 5, 1, -4, -10], palm: [0, 0, 3, 6]},
  phone: {bend: [[0, 10, 10], [-4, 3, 3], [0, 64, 20], [2, 66, 22], [4, 66, 24]], spread: [0, 2, 0, -2, -4], palm: [0, 0, 3, 6]},
  point: {bend: [[24, 30, 20], [8, 10, 6], [52, 66, 34], [60, 72, 38], [62, 72, 38]], spread: [-6, 0, 0, 0, 0], palm: [0, 2, 5, 8]}
};
export const mix = (a, b, k) => { const f = (p, q) => p.map((v, i) => v + ((q[i] ?? 0) - v) * k), z = n => Array(n).fill(0); return {bend: a.bend.map((r, i) => f(r, b.bend[i])), spread: f(a.spread || z(5), b.spread || z(5)), twist: f(a.twist || z(5), b.twist || z(5)), palm: f(a.palm || z(4), b.palm || z(4)), wrist: f(a.wrist || z(3), b.wrist || z(3))}; };

// A sleeve: a sewn cuff, and behind it a few creases, no two alike. A crease is a narrow valley between two soft ridges. It runs
// slantwise over one side of the arm and is gone before it reaches the other.
function sleeve(col, o = {}) {
  const n = 112, P = [], U = [], I = [], L = o.length ?? 0.34, a0 = o.from ?? 0.035, r0 = o.r ?? 0.043, r = rng(o.seed ?? 11), hem = 0.024, S = [0, 0.0012, 0.004, 0.012, 0.020, hem - 0.0016, hem, hem + 0.0016, 0.028]; for (let s = 0.031; s < L; s += 0.0032) S.push(s);
  const folds = Array.from({length: Math.round(L / 0.034)}, (_, k) => ({at: 0.040 + (k + 0.9 * r()) * 0.034, turn: k * 2.39 + r() * 1.2, skew: (k % 2 ? 1 : -1) * (0.012 + 0.030 * r()), deep: 0.0018 + 0.0036 * r() * r(), wide: 0.0046 + 0.0050 * r(), end: 0.05 + 0.45 * r()}));
  S.forEach((s, j) => { const cuff = 1 - smooth(hem - 0.001, hem + 0.004, s), ease = smooth(hem, 0.055, s); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; let q = r0 + 0.020 * smooth(0.02, L, s) + 0.0014 * cuff - 0.0015 * Math.exp(-(((s - hem) / 0.0014) ** 2)) + ease * 0.0016 * Math.sin(a * 2 + s * 17) * Math.sin(s * 23 + 1);
    for (const f of folds) { const c = Math.cos(a - f.turn), d = Math.abs(s - f.at - f.skew * Math.sin(a - f.turn)) / f.wide; if (d < 5) q += ease * f.deep * smooth(f.end, 0.98, c) * (0.62 * Math.exp(-((d - 2.1) ** 2) / 1.7) - Math.exp(-d * d)); }
    P.push(Math.cos(a) * q * 1.06, Math.sin(a) * q * 0.94, a0 + s); U.push(i / n * 0.3, s); if (i < n && j < S.length - 1) { const k = j * (n + 1) + i; I.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } } });
  const base = P.length / 3; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; for (const [q, s] of [[r0 + 0.0012, a0], [r0 - 0.0022, a0 + 0.0004], [0.030, a0 + 0.020]]) { P.push(Math.cos(a) * q * 1.06, Math.sin(a) * q * 0.94, s); U.push(0, 0); } if (i < n) for (const q of [0, 1]) { const k = base + i * 3 + q; I.push(k, k + 1, k + 3, k + 3, k + 1, k + 4); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); { const N = g.attributes.normal, v = V(0, 0, 0); for (let j = 0; j < S.length; j++) { const a = j * (n + 1), b = a + n; v.set(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } }
  const c = new THREE.Mesh(g, new THREE.MeshStandardMaterial({color: col, roughness: o.rough ?? 0.6, side: THREE.DoubleSide, envMap: o.env || null, envMapIntensity: 0.35})); c.castShadow = c.receiveShadow = true; return c;
}
// A right hand, or a left one when mirror is set. Origin at the wrist, fingers along -z, back of the hand up, thumb towards -x.
// wear: bare, mitt (Nok), glove (Imani at work). The sleeve hides where the forearm ends.
export function buildHand(env, o = {}) {
  const g = new THREE.Group(), wear = o.wear || 'bare', body = new THREE.Group(); g.add(body); if (o.mirror) body.scale.x = -1; let B = null, pose = o.pose || POSE.rest; const base = new Map();
  const set = (n, x = 0, y = 0, z = 0) => { const b = B && B[n]; if (!b) return; if (!base.has(n)) base.set(n, b.quaternion.clone()); b.quaternion.copy(base.get(n)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-x * D, y * D, z * D, 'YXZ'))); };
  const apply = () => { for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) set(`finger${i + 1}-${j + 1}`, pose.bend[i][j], j ? 0 : pose.spread?.[i] || 0, j ? 0 : pose.twist?.[i] || 0); (pose.palm || []).forEach((v, i) => set(`metacarpal${i + 1}`, v)); set('wrist', ...(pose.wrist || [])); };
  body.add(prop('hand', {env, shine: 0.45, tint: {mitt: o.wool || '#8C8E84', glove: '#9FC4DC'}}, parts => {
    B = {}; for (const [k, v] of Object.entries(parts)) B[k.replace(/_/g, '-')] = B[k] = v; const on = wear === 'glove' ? ['glove'] : wear === 'mitt' ? ['hand', 'mitt'] : ['hand']; for (const n of ['hand', 'mitt', 'glove']) if (B[n]) { B[n].visible = on.includes(n); if (/skin/.test(B[n].material.name)) skin(B[n].material); }
    if (o.sleeve) { const c = sleeve(o.sleeve, {env, ...o.cloth}), a = B.arm ? B.arm.position.clone().normalize() : V(0, 0, 1); c.quaternion.setFromUnitVectors(V(0, 0, 1), a); body.add(c); } apply(); if (out.ready) out.ready();
  }));
  // lays the hand on something flat: it is lifted or lowered until the lowest finger just touches height y
  const lay = (y, fingers = [2, 3, 4, 5]) => { if (!B) return; g.updateWorldMatrix(true, true); let low = 9; for (const i of fingers) for (const [j, z] of [[3, 0], [3, -0.021], [2, 0]]) low = Math.min(low, B[`finger${i}-${j}`].localToWorld(V(0, 0, z)).y); g.position.y += y + 0.0085 - low; };
  const out = {group: g, body, ready: null, bone: n => B && B[n], lay, pose(p) { pose = p; apply(); }}; return out;
}
// A pencil that points down: its tip is the origin.
export function buildPencil(env, o = {}) {
  const g = new THREE.Group(); g.add(prop('pens', {env, shine: 0.6, hide: /pencilcup|pen_fancy|pencil_used|pencil_new_a/}, (p, s) => { const m = p.stationery_supplies_pencil_new_b; if (!m) return; s.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m), c = b.getCenter(V(0, 0, 0)), h = new THREE.Group(); s.position.sub(V(b.min.x, c.y, c.z)); h.rotation.z = Math.PI / 2; g.add(h); h.add(s); })); return g;
}
// Puts a pencil between the thumb and the first two fingers of a writing hand, and returns where its point is, in the hand's own frame.
export function holdPencil(h, env) {
  const p = buildPencil(env), point = V(-0.05, -0.05, -0.09); h.group.add(p);
  h.ready = () => { const at = (n, z = 0) => { const b = h.bone(n); b.updateWorldMatrix(true, false); return h.group.worldToLocal(b.localToWorld(V(0, 0, z))); }; h.group.updateMatrixWorld(true); const pinch = at('finger1-3', -0.020).multiplyScalar(0.4).add(at('finger2-3', -0.018).multiplyScalar(0.4)).add(at('finger3-3', -0.012).multiplyScalar(0.2)), web = at('finger2-1').add(V(-0.012, 0.016, 0.004)), d = pinch.clone().sub(web).normalize(); point.copy(pinch).addScaledVector(d, 0.030); p.position.copy(point); p.quaternion.setFromUnitVectors(V(0, -1, 0), d); }; return () => point.clone();
}
