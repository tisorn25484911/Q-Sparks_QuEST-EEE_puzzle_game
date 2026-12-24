// Shared pieces for the 3D art: procedural textures, image environments, noise GLSL and the post chain.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

// The lamps are part of the surroundings that shiny things mirror, so a lamp may not leave a second, round glint of its own.
{ const C = THREE.ShaderChunk, spot = '#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )', sun = '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'; C.lights_fragment_begin = C.lights_fragment_begin.replace(spot, 'vec3 glint = reflectedLight.directSpecular;\n#ifdef USE_CLEARCOAT\nvec3 glint2 = clearcoatSpecularDirect;\n#endif\n' + spot).replace(sun, 'reflectedLight.directSpecular = glint;\n#ifdef USE_CLEARCOAT\nclearcoatSpecularDirect = glint2;\n#endif\n' + sun); }

// Seeded random numbers, so every build and every screenshot looks the same.
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1e6) / 1e6; };
}

// Smooth value noise on a canvas grid, summed over octaves; returns a Float32Array in [0, 1].
export function fbm(size, octaves, seed, persistence = 0.5) {
  const r = rng(seed), out = new Float32Array(size * size);
  let amp = 1, total = 0;
  for (let o = 0; o < octaves; o++) {
    const cells = 4 << o, grid = new Float32Array((cells + 1) * (cells + 1));
    for (let i = 0; i < grid.length; i++) grid[i] = r();
    for (let i = 0; i <= cells; i++) { grid[i * (cells + 1) + cells] = grid[i * (cells + 1)]; grid[cells * (cells + 1) + i] = grid[i]; }
    for (let y = 0; y < size; y++) {
      const gy = (y / size) * cells, y0 = Math.floor(gy), fy = gy - y0, sy = fy * fy * (3 - 2 * fy);
      for (let x = 0; x < size; x++) {
        const gx = (x / size) * cells, x0 = Math.floor(gx), fx = gx - x0, sx = fx * fx * (3 - 2 * fx);
        const a = grid[y0 * (cells + 1) + x0], b = grid[y0 * (cells + 1) + x0 + 1], c = grid[(y0 + 1) * (cells + 1) + x0], d = grid[(y0 + 1) * (cells + 1) + x0 + 1];
        out[y * size + x] += amp * ((a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy);
      }
    }
    total += amp; amp *= persistence;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

export function canvasTexture(canvas, srgb, repeat) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  return t;
}

function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// Brushed metal: fine directional streaks for roughness and bump.
export function brushed(seed, horizontal = true) {
  const N = 256, c = makeCanvas(N, N), ctx = c.getContext('2d'), r = rng(seed);
  ctx.fillStyle = 'rgb(128,128,128)'; ctx.fillRect(0, 0, N, N);
  for (let i = 0; i < 900; i++) {
    const v = 90 + r() * 80, y = r() * N, x = r() * N, len = 30 + r() * 200;
    ctx.strokeStyle = `rgba(${v},${v},${v},${0.25 + r() * 0.35})`; ctx.lineWidth = 0.6 + r();
    ctx.beginPath(); if (horizontal) { ctx.moveTo(x, y); ctx.lineTo(x + len, y); } else { ctx.moveTo(y, x); ctx.lineTo(y, x + len); } ctx.stroke();
  }
  return canvasTexture(c, false, [2, 2]);
}

// Soft round sprite for dust motes and glows.
// disc: a lamp far out of focus. Otherwise a glow that thins out and has no edge.
export function softSprite(disc = false) {
  const N = 128, c = makeCanvas(N, N), ctx = c.getContext('2d'), g = ctx.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2);
  if (disc) for (const [r, a] of [[0, 0.80], [0.70, 0.84], [0.84, 1], [0.93, 0.55], [1, 0]]) g.addColorStop(r, `rgba(255,255,255,${a})`); else for (let i = 0; i <= 12; i++) { const r = i / 12; g.addColorStop(r, `rgba(255,255,255,${(0.10 / (0.10 + r * r * 3.2) * (1 - r) * (1 - r)).toFixed(4)})`); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, N, N);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// An HDR environment rendered from a tiny scene of glowing panels, prefiltered for PBR reflections.
export function envFromPanels(renderer, spec) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(spec.background || 0x000000);
  const room = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({color: spec.room || 0x0a0d10, side: THREE.BackSide}));
  room.scale.set(16, 8, 16); room.position.y = 2; scene.add(room);
  if (spec.floor) { const f = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshBasicMaterial({color: spec.floor})); f.rotation.x = -Math.PI / 2; f.position.y = -1.9; scene.add(f); }
  for (const p of spec.panels) {
    const mat = new THREE.MeshBasicMaterial({color: new THREE.Color(p.color).multiplyScalar(p.intensity), side: THREE.DoubleSide});
    const geo = p.shape === 'disc' ? new THREE.CircleGeometry(0.5, 40) : p.shape === 'ring' ? new THREE.TorusGeometry(0.5, p.tube || 0.03, 8, 64) : new THREE.PlaneGeometry(1, 1);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...p.pos); m.scale.set(p.size[0], p.size[1], p.size[2] || 1);
    if (p.lookAt) m.lookAt(...p.lookAt); else if (p.rot) m.rotation.set(...p.rot);
    scene.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(scene, spec.blur || 0.02);
  pm.dispose();
  scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return rt.texture;
}

// Film finish after tone mapping: edges are smoothed first (bright things against the dark would show steps, because the renderer
// averages its samples before the tone curve bends them), then come the vignette and a fine grain.
const GradeShader = {
  uniforms: {tDiffuse: {value: null}, uTime: {value: 0}, uVignette: {value: 0.55}, uGrain: {value: 0.035}, uGamma: {value: 1}, uLift: {value: new THREE.Vector3()}, uRes: {value: new THREE.Vector2(1, 1)}},
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uTime, uVignette, uGrain, uGamma; uniform vec3 uLift; uniform vec2 uRes; varying vec2 vUv;
    float hash(vec2 p, float s){ uvec3 v = uvec3(uint(p.x), uint(p.y), uint(s)) * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; return float(v.x >> 8u) / 16777215.0; }
    float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
    vec3 edge(vec2 u){
      vec2 px = 1.0 / uRes; vec3 m = texture2D(tDiffuse, u).rgb; float M = lum(m), a = lum(texture2D(tDiffuse, u + vec2(-1.0, -1.0) * px).rgb), b = lum(texture2D(tDiffuse, u + vec2(1.0, -1.0) * px).rgb), c = lum(texture2D(tDiffuse, u + vec2(-1.0, 1.0) * px).rgb), d = lum(texture2D(tDiffuse, u + vec2(1.0, 1.0) * px).rgb);
      float lo = min(M, min(min(a, b), min(c, d))), hi = max(M, max(max(a, b), max(c, d))); if (hi - lo < max(0.035, hi * 0.11)) return m;
      vec2 dir = vec2(-((a + b) - (c + d)), (a + c) - (b + d)); float k = 1.0 / (min(abs(dir.x), abs(dir.y)) + max((a + b + c + d) * 0.03125, 0.0078)); dir = clamp(dir * k, -8.0, 8.0) * px;
      vec3 A = 0.5 * (texture2D(tDiffuse, u - dir * 0.16667).rgb + texture2D(tDiffuse, u + dir * 0.16667).rgb), B = A * 0.5 + 0.25 * (texture2D(tDiffuse, u - dir * 0.5).rgb + texture2D(tDiffuse, u + dir * 0.5).rgb); float L = lum(B); return L < lo || L > hi ? A : B;
    }
    void main(){
      vec3 c = edge(vUv);
      vec2 q = vUv - 0.5; q.x *= uRes.x / uRes.y * 0.62;
      float v = 1.0 - smoothstep(0.18, 0.95, length(q));
      c = pow(max(c, 0.0), vec3(uGamma)); c = mix(uLift, vec3(1.0), c);      // softer blacks, a little blue, as on film
      c *= mix(1.0, v, uVignette);
      float g = hash(vUv * uRes, floor(uTime * 24.0)) - 0.5;
      c += g * uGrain * (0.6 + 0.4 * (1.0 - dot(c, vec3(0.333))));
      gl_FragColor = vec4(c, 1.0);
    }`
};

// How each scene is developed. The game and the film use the same values, so both show the same morning.
export const LOOK = {lab: {bloom: 0.30, radius: 0.6, threshold: 1.2, vignette: 0.36, grain: 0.022, gamma: 0.90, lift: [0.008, 0.015, 0.021]}, ferry: {bloom: 0.32, radius: 0.6, threshold: 1.1, vignette: 0.38, grain: 0.024, gamma: 0.94, lift: [0.006, 0.012, 0.018]}};
export const EXPOSE = {lab: 1.25, ferry: 1.25};

export function makePost(renderer, scene, camera, o = {}) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, {type: THREE.HalfFloatType, samples: o.samples ?? 4});
  const composer = new EffectComposer(renderer, rt);
  const pass = new RenderPass(scene, camera);
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), o.bloom ?? 0.55, o.radius ?? 0.6, o.threshold ?? 0.9);
  const grade = new ShaderPass(GradeShader);
  grade.uniforms.uVignette.value = o.vignette ?? 0.55; grade.uniforms.uGrain.value = o.grain ?? 0.035; grade.uniforms.uGamma.value = o.gamma ?? 1; grade.uniforms.uLift.value.set(...(o.lift || [0, 0, 0]));
  composer.addPass(pass); for (const x of (o.extra || [])) composer.addPass(x); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(grade);
  return {
    composer, bloom, grade,
    setSize(w, h) { composer.setSize(w, h); const s = renderer.getDrawingBufferSize(new THREE.Vector2()); grade.uniforms.uRes.value.set(s.x, s.y); bloom.resolution.set(s.x, s.y); },
    render(t) { grade.uniforms.uTime.value = t; composer.render(); },
    prepare() { const s = pass.scene; pass.scene = new THREE.Scene(); composer.render(); pass.scene = s; },      // an empty picture, so that the finish has its programs too
    dispose() { composer.dispose(); rt.dispose(); }
  };
}

// Easing helpers for the scripted moments.
export const clamp01 = x => Math.max(0, Math.min(1, x));
export const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const easeInOut = x => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
