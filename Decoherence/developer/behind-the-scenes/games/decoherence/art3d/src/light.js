// Light. The lamps of the laboratory hang where they hang, so their light on everything that stands still was worked out once,
// with a path tracer (art3d/light), and is kept in four small grey pictures: one for the long lamps on the ceiling, one for the
// desk lamp, one for the sky in the window and one for what the sun throws back into the room. The page mixes the four, so the
// morning can come without one new shadow being worked out. Small and moving things are lit by the room around them (Probe).
import * as THREE from 'three';
import { photo } from './models.js';

// ---------- where every still surface finds its light ----------
// still(mesh, n) marks a mesh whose light is kept, with n points a metre. Its faces are unfolded along six directions and packed
// into one square; the tracer and the page do this with the same code, so both agree on every point.
export const SHEET = 1024;
export const still = (m, n = 60, o = {}) => { m.userData.still = n; if (o.roll) m.userData.roll = o.roll; return m; };
const AX = [[2, 1, 1, 1], [2, 1, -1, 1], [0, 2, 1, 1], [0, 2, 1, -1], [0, 1, -1, 1], [0, 1, 1, 1]];      // per direction: which two axes span the chart

export function unfold(root) {
  const list = []; root.updateMatrixWorld(true); root.traverse(m => { if (m.isMesh && m.userData.still) list.push(m); }); const C = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), s = new THREE.Vector3();
  for (const m of list) {
    const g = m.geometry = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, p = g.attributes.position, N = p.count / 3, d = m.userData.still, roll = m.userData.roll; m.getWorldScale(s);
    if (roll) { C.push({m, d, w: roll[0] * d, h: roll[1] * d, tri: null}); continue; }
    // faces that look the same way and touch belong together
    const own = new Int32Array(N), dir = new Uint8Array(N), at = new Map(), find = i => { while (own[i] !== i) i = own[i] = own[own[i]]; return i; };
    for (let t = 0; t < N; t++) { own[t] = t; a.fromBufferAttribute(p, t * 3); b.fromBufferAttribute(p, t * 3 + 1); c.fromBufferAttribute(p, t * 3 + 2); n.copy(b).sub(a).cross(c.clone().sub(a)); const X = Math.abs(n.x), Y = Math.abs(n.y), Z = Math.abs(n.z); dir[t] = X > Y && X > Z ? (n.x > 0 ? 0 : 1) : Y >= Z ? (n.y > 0 ? 2 : 3) : n.z < 0 ? 4 : 5;
      for (const v of [a, b, c]) { const k = `${dir[t]} ${Math.round(v.x * 2e4)} ${Math.round(v.y * 2e4)} ${Math.round(v.z * 2e4)}`, q = at.get(k); if (q == null) at.set(k, t); else { const i = find(q), j = find(t); if (i !== j) own[j] = i; } } }
    const sets = new Map(); for (let t = 0; t < N; t++) { const r = find(t); if (!sets.has(r)) sets.set(r, []); sets.get(r).push(t); }
    for (const tri of sets.values()) { const [i, j, si, sj] = AX[dir[tri[0]]], S = [s.x, s.y, s.z]; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const t of tri) for (let k = 0; k < 3; k++) { const x = p.getComponent(t * 3 + k, i) * si, y = p.getComponent(t * 3 + k, j) * sj; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } C.push({m, d, tri, i, j, si, sj, x0, y0, sx: S[i], sy: S[j], w: Math.max(2, (x1 - x0) * S[i] * d), h: Math.max(2, (y1 - y0) * S[j] * d)}); }
  }
  // shelves: the tallest charts first. If they do not fit, everything gets a little coarser
  let k = 1; const PAD = 4, lay = k => { let x = PAD, y = PAD, row = 0; for (const q of C) { const w = Math.ceil(q.w * k) + 1, h = Math.ceil(q.h * k) + 1; if (x + w + PAD > SHEET) { x = PAD; y += row + PAD; row = 0; } q.x = x; q.y = y; q.W = w; q.H = h; x += w + PAD; row = Math.max(row, h); } return y + row + PAD; };
  C.forEach((q, i) => { q.turn = !q.tri ? false : q.h > q.w; q.no = i; if (q.turn) [q.w, q.h] = [q.h, q.w]; }); C.sort((p, q) => q.h - p.h || p.no - q.no); let full = lay(k); while (full > SHEET && k > 0.1) { k *= 0.985; full = lay(k); }
  for (const m of list) m.geometry.setAttribute('bake', new THREE.BufferAttribute(new Float32Array(m.geometry.attributes.position.count * 2), 2));
  for (const q of C) { const g = q.m.geometry, p = g.attributes.position, u = g.attributes.uv, B = g.attributes.bake, W = q.W - 1, H = q.H - 1; if (!q.tri) { for (let i = 0; i < p.count; i++) B.setXY(i, (q.x + 0.5 + u.getX(i) * W) / SHEET, (q.y + 0.5 + u.getY(i) * H) / SHEET); continue; }
    for (const t of q.tri) for (let v = t * 3; v < t * 3 + 3; v++) { let x = (p.getComponent(v, q.i) * q.si - q.x0) * q.sx * q.d * k, y = (p.getComponent(v, q.j) * q.sj - q.y0) * q.sy * q.d * k; if (q.turn) [x, y] = [y, x]; B.setXY(v, (q.x + 0.5 + x) / SHEET, (q.y + 0.5 + y) / SHEET); } }
  return {list, charts: C.length, full, k};
}

// ---------- what the still surfaces look like in that light ----------
// TOP is the value that white stands for in each picture; the pictures hold square roots, because the eye wants its steps in the dark.
export const KEYS = ['tubes', 'lamp', 'sky', 'sun'], TOP = [0.05, 0.012, 0.35, 0.025];
export const G = {uSheet: {value: null}, uTubes: {value: new THREE.Color()}, uLamp: {value: new THREE.Color()}, uSky: {value: new THREE.Color()}, uSunny: {value: new THREE.Color()}, uBoxA: {value: new THREE.Vector3(-4.1, 0, -3.1)}, uBoxB: {value: new THREE.Vector3(4.1, 2.9, 5.7)}, uBoxC: {value: new THREE.Vector3(0.2, 1.35, 0.9)}, uMirror: {value: null}, uMirrorM: {value: new THREE.Matrix4()}, uMirrorOn: {value: 0}, uMirrorPx: {value: new THREE.Vector2(1, 1)}, uRise: {value: new THREE.Vector4(0, 0.01, 0, 0.2)}, uGold: {value: new THREE.Color()}};

// reads the four pictures and puts them into one sheet
export function readLight(renderer) {
  const T = KEYS.map(k => photo('light-' + k, [1, 1], {data: true})); if (T.some(t => !t.source.data)) return false;
  const rt = new THREE.WebGLRenderTarget(SHEET, SHEET, {type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter}); T.forEach(t => { t.flipY = true; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.repeat.set(1, 1); t.needsUpdate = true; });
  flat(renderer, rt, {a: {value: T[0]}, b: {value: T[1]}, c: {value: T[2]}, d: {value: T[3]}, top: {value: new THREE.Vector4(...TOP)}}, 'uniform sampler2D a, b, c, d; uniform vec4 top; void main(){ vec4 v = vec4(texture2D(a, u).r, texture2D(b, u).r, texture2D(c, u).r, texture2D(d, u).r); gl_FragColor = v * v * top; }');
  G.uSheet.value = rt.texture; T.forEach(t => t.dispose()); return true;
}
const QUAD = new THREE.PlaneGeometry(2, 2), QCAM = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), QS = new THREE.Scene(), QM = new THREE.Mesh(QUAD); QS.add(QM); QM.frustumCulled = false;
const FLAT = new Map();
export function flat(renderer, rt, uniforms, code) {      // one full picture, drawn into rt
  let m = FLAT.get(code); if (!m) { m = new THREE.ShaderMaterial({depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 u;\n' + code}); FLAT.set(code, m); } for (const k in uniforms) m.uniforms[k] = uniforms[k];
  QM.material = m; const old = renderer.getRenderTarget(), face = renderer.getActiveCubeFace(); renderer.setRenderTarget(rt); renderer.render(QS, QCAM); renderer.setRenderTarget(old, face);
}

const PARS = /* glsl */`
  uniform sampler2D uSheet, uMirror; uniform vec3 uTubes, uLamp, uSky, uSunny, uBoxA, uBoxB, uBoxC; uniform mat4 uMirrorM; uniform float uMirrorOn; uniform vec2 uMirrorPx; varying vec2 vBake; varying vec3 vRoom, vFlat;
  // The room is a box, and what a floor mirrors depends on where one looks at it: the ray is followed to the wall it meets.
  vec3 roomRadiance(vec3 V, vec3 N, float rough){
    vec3 r = normalize(mix(reflect(-V, N), N, rough * rough)); r = inverseTransformDirection(r, viewMatrix); vec3 k = max((uBoxB - vRoom) / r, (uBoxA - vRoom) / r); float t = min(min(k.x, k.y), k.z);
    return textureCubeUV(envMap, normalize(vRoom + r * max(t, 0.0) - uBoxC), rough).rgb * envMapIntensity;
  }`;
// Cast concrete: the joints between the boards of the formwork and the holes of its ties, in line with the window.
const CAST = /* glsl */`
  uniform vec4 uCast; uniform vec3 uCastY;      // left edge of a board, its width, depth of a joint, size of a hole; the heights of the joints
  float board(float a){ return fract(sin(a * 91.7) * 4375.85); }
  vec4 formwork(vec2 p){      // tone, slope x, slope y, roughness
    float w = uCast.y, i = floor((p.x - uCast.x) / w), fx = (p.x - uCast.x) - (i + 0.5) * w; float y0 = p.y < uCastY.x ? 0.0 : p.y < uCastY.y ? uCastY.x : uCastY.y, y1 = p.y < uCastY.x ? uCastY.x : p.y < uCastY.y ? uCastY.y : uCastY.z, j = p.y < uCastY.x ? 0.0 : p.y < uCastY.y ? 1.0 : 2.0;
    float ex = 0.5 * w - abs(fx), ey = min(p.y - y0, y1 - p.y); if (j < 0.5) ey = y1 - p.y; if (j > 1.5) ey = p.y - y0; float px = max(fwidth(p.x), fwidth(p.y));
    float jx = smoothstep(0.0032 + px, 0.0012 - px * 0.2, ex), jy = smoothstep(0.0032 + px, 0.0012 - px * 0.2, ey), jt = max(jx, jy); vec2 sl = vec2(-sign(fx) * smoothstep(0.011, 0.002, ex), sign(p.y - 0.5 * (y0 + y1)) * -smoothstep(0.011, 0.002, ey)) * 0.35;
    vec2 q = vec2(abs(fx) - w * 0.27, j > 0.5 && j < 1.5 ? abs(p.y - 0.5 * (y0 + y1)) - (y1 - y0) * 0.26 : p.y - (y0 + y1) * 0.5); float r = length(q), R = 0.0145, hole = smoothstep(R + px, R - px, r), lip = smoothstep(R + 0.006 + px, R, r) * (1.0 - hole); vec2 d = q * vec2(sign(fx), j > 0.5 && j < 1.5 ? sign(p.y - 0.5 * (y0 + y1)) : 1.0) / max(r, 1e-4);
    sl += d * lip * 0.45 - d * hole * smoothstep(R * 0.3, R, r) * 0.8; float tone = 1.0 + (board(i * 3.1 + j * 7.7) - 0.5) * 0.11;
    return vec4(tone * (1.0 - 0.52 * jt) * (1.0 - 0.60 * hole), sl, jt);
  }`;

// The sill at sunrise: the sun shines over the lower bar of the window (uRise.x is how far its shadow still reaches) and past the post.
const RISE = /* glsl */`
  uniform vec4 uRise; uniform vec3 uGold;
  float past(float edge, float v){ return smoothstep(edge - uRise.y, edge + uRise.y, v); }
  float sunrise(vec3 p, float plane, vec4 w){ float x = p.x - (p.z - plane) * uRise.w; return past(uRise.x, p.z) * past(w.x, x) * (1.0 - past(w.y, x)) * (1.0 - past(w.z, x) * (1.0 - past(w.w, x))); }`;

const KEEP = new Map();
// baked(material) is the same material for a still surface. o.mirror: it shows what stands on it. o.cast: it is cast concrete.
// o.sunlit: the sun comes to it through the window (the plane of the window, its two sides, and the two sides of its post).
export function baked(mat, o = {}, env = null) {
  const key = mat.uuid + JSON.stringify(o); if (KEEP.has(key)) return KEEP.get(key); const m = mat.clone(); KEEP.set(key, m); m.envMap = env || mat.envMap; m.userData.baked = true;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, G); if (o.cast) { s.uniforms.uCast = {value: new THREE.Vector4(...o.cast.slice(0, 4))}; s.uniforms.uCastY = {value: new THREE.Vector3(...o.cast.slice(4))}; }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 bake; varying vec2 vBake; varying vec3 vRoom, vFlat;').replace('#include <project_vertex>', '#include <project_vertex>\nvBake = bake; vRoom = (modelMatrix * vec4(transformed, 1.0)).xyz; vFlat = mat3(modelMatrix) * normal;');
    // the lamps that stand in for the baked ones shine on small things only
    const begin = THREE.ShaderChunk.lights_fragment_begin.replace('#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )', '#if 0').replace('#if ( NUM_HEMI_LIGHTS > 0 )', '#if 0').replace('#if ( NUM_DIR_LIGHTS > 0 )', o.sunlit ? '#if 0 && ( NUM_DIR_LIGHTS > 0 )' : '#if ( NUM_DIR_LIGHTS > 0 )');
    s.fragmentShader = s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', '#include <envmap_physical_pars_fragment>\n' + PARS + (o.cast ? CAST : '') + (o.sunlit ? RISE : '')).replace('#include <lights_fragment_begin>', begin).replace('#include <lights_fragment_maps>', /* glsl */`
      reflectedLight.directSpecular *= ${o.mirror ? '0.0' : '0.12'}; vec4 kept = texture2D(uSheet, vBake); vec3 shone = kept.r * uTubes + kept.g * uLamp + kept.b * uSky + kept.a * uSunny; irradiance += PI * shone;${o.sunlit ? ` irradiance += PI * uGold * sunrise(vRoom, ${o.sunlit[0].toFixed(4)}, vec4(${o.sunlit.slice(1).map(v => v.toFixed(4)).join(', ')})) * max(normalize(vFlat).y, 0.0);` : ''} float dim = dot(shone, vec3(0.3, 0.5, 0.2)); dim = clamp(dim / (dim + 0.012) * 1.25, 0.0, 1.0);
      radiance += roomRadiance(geometryViewDir, geometryNormal, material.roughness) * dim;
      ${o.mirror ? /* glsl */`if (uMirrorOn > 0.5) { vec4 q = uMirrorM * vec4(vRoom, 1.0); vec2 uvM = q.xy / q.w; vec3 wn = inverseTransformDirection(geometryNormal, viewMatrix); float lod = clamp(material.roughness * ${(o.mirror === true ? 12 : o.mirror).toFixed(1)}, 0.0, 6.0); vec2 e = uMirrorPx * exp2(lod) * 0.5; uvM += wn.xz * vec2(0.06, -0.06);
        vec3 seen = textureLod(uMirror, uvM, lod).rgb * 0.4 + (textureLod(uMirror, uvM + e, lod).rgb + textureLod(uMirror, uvM - e, lod).rgb + textureLod(uMirror, uvM + vec2(e.x, -e.y), lod).rgb + textureLod(uMirror, uvM + vec2(-e.x, e.y), lod).rgb) * 0.15; radiance = mix(radiance, seen, uMirrorOn * smoothstep(0.75, 0.96, wn.y)); }` : ''}`);
    if (o.cast) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nbool facing = abs(vFlat.z) > 0.7; vec4 form = facing || abs(vFlat.x) > 0.7 && abs(vRoom.x) > 4.0 ? formwork(facing ? vRoom.xy : vRoom.zy) : vec4(1.0, 0.0, 0.0, 0.0); diffuseColor.rgb *= form.x;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4(facing ? form.y : 0.0, form.z, facing ? 0.0 : form.y, 0.0)).xyz);');
  };
  m.customProgramCacheKey = () => 'baked' + (o.cast ? 'c' : '') + (o.mirror ? 'm' + o.mirror : '') + (o.sunlit ? 's' : ''); return m;
}

// ---------- the room as small things see it ----------
// A probe keeps what can be seen from one point, once at night and once in the morning, and mixes the two. Metal, glass and
// everything that moves take their light from the probe nearest to them.
export class Probe {
  constructor(renderer, at, size = 128) { this.r = renderer; this.at = new THREE.Vector3(...at); this.size = size; const W = 3 * Math.max(size, 112), H = 4 * size, t = this.out = new THREE.WebGLRenderTarget(W, H, {type: THREE.HalfFloatType, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false, colorSpace: THREE.LinearSRGBColorSpace, depthBuffer: false}); t.texture.mapping = THREE.CubeUVReflectionMapping; t.texture.name = 'PMREM.cubeUv'; this.night = this.day = null; this.k = -1; }
  get texture() { return this.out.texture; }
  // one look at nothing, so that its own programs are there before the big ones keep the graphics card busy
  begin() { this.look(new THREE.Scene(), 0); this.mix(0); this.k = -1; }
  // draws the six sides from where the probe stands
  look(scene, day) {      // the shadows are those of the last picture, unless the caller asks for new ones
    const cube = CUBES[this.size] || (CUBES[this.size] = new THREE.WebGLCubeRenderTarget(this.size, {type: THREE.HalfFloatType})), cam = new THREE.CubeCamera(0.03, 900, cube); cam.position.copy(this.at); scene.add(cam); cam.update(this.r, scene); scene.remove(cam); const pm = PMREM.g || (PMREM.g = new THREE.PMREMGenerator(this.r)); const key = day ? 'day' : 'night'; if (this[key]) this[key].dispose(); this[key] = pm.fromCubemap(cube.texture); this.k = -1; }
  mix(k) { if (!this.night || Math.abs(k - this.k) < 0.004) return; this.k = k; flat(this.r, this.out, {a: {value: this.night.texture}, b: {value: (this.day || this.night).texture}, k: {value: k}}, 'uniform sampler2D a, b; uniform float k; void main(){ gl_FragColor = mix(texture2D(a, u), texture2D(b, u), k); }'); }
}
const CUBES = {}, PMREM = {};
export const forget = () => { for (const k in CUBES) { CUBES[k].dispose(); delete CUBES[k]; } if (PMREM.g) { PMREM.g.dispose(); PMREM.g = null; } };

// ---------- what a polished level surface shows ----------
// The scene is drawn once more from under the surface, at half the size, and its smaller copies serve as the blurred ones.
export class Mirror {
  constructor(y) { this.y = y; this.cam = new THREE.PerspectiveCamera(); this.rt = null; this.plane = new THREE.Plane(); this.q = new THREE.Vector4(); this.clip = new THREE.Vector4(); }
  size(w, h) { const W = Math.max(64, Math.round(w / 2)), H = Math.max(64, Math.round(h / 2)); if (this.rt && this.rt.width === W && this.rt.height === H) return; if (this.rt) this.rt.dispose(); this.rt = new THREE.WebGLRenderTarget(W, H, {type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, samples: 0}); G.uMirror.value = this.rt.texture; G.uMirrorPx.value.set(1 / W, 1 / H); }
  render(renderer, scene, main, hide) {
    if (!this.rt || main.position.y < this.y + 0.01) { G.uMirrorOn.value = 0; return; } const c = this.cam, y = this.y; main.updateMatrixWorld(); const p = main.position, dir = new THREE.Vector3(); main.getWorldDirection(dir); c.position.set(p.x, 2 * y - p.y, p.z); const up = new THREE.Vector3(0, 1, 0).applyQuaternion(main.quaternion); c.up.set(up.x, -up.y, up.z); c.lookAt(p.x + dir.x, 2 * y - p.y - dir.y, p.z + dir.z); c.near = main.near; c.far = main.far; c.updateMatrixWorld(); c.projectionMatrix.copy(main.projectionMatrix);
    G.uMirrorM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // everything below the surface is cut away by tilting the near plane into it (Lengyel)
    this.plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, y + 0.0008, 0)).applyMatrix4(c.matrixWorldInverse); const pl = this.plane, k = this.clip.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = c.projectionMatrix.elements, q = this.q; q.set((Math.sign(k.x) + P[8]) / P[0], (Math.sign(k.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); k.multiplyScalar(2 / k.dot(q)); P[2] = k.x; P[6] = k.y; P[10] = k.z + 1; P[14] = k.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const off = []; for (const m of hide) if (m.visible) { m.visible = false; off.push(m); } const old = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate, need = renderer.shadowMap.needsUpdate; renderer.shadowMap.autoUpdate = false; G.uMirrorOn.value = 0; renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(scene, c); renderer.setRenderTarget(old); renderer.shadowMap.autoUpdate = auto; renderer.shadowMap.needsUpdate = need && !auto ? renderer.shadowMap.needsUpdate : need; for (const m of off) m.visible = true; G.uMirrorOn.value = 1;
  }
}
