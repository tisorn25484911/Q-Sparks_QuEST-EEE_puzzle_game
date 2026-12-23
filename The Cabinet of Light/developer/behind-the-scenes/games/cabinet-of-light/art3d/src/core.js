// Shared pieces for the 3D picture: seeded noise, painted textures, easing and the film finish. The same finish as The Lost City.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export const clamp01 = x => Math.max(0, Math.min(1, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const easeInOut = x => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const soften = x => { x = clamp01(x); return x * x * x * (x * (x * 6 - 15) + 10); };   // slow at both ends, for the camera
export const toward = (a, b, dt, rate) => a + (b - a) * (1 - Math.exp(-dt * rate));             // a value that follows another with weight
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Seeded random numbers, so every build and every picture looks the same.
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1e6) / 1e6; }; }

// Smooth noise on a square, summed over octaves. It repeats at the edges.
export function fbm(size, octaves, seed, persistence = 0.5) {
  const r = rng(seed), out = new Float32Array(size * size); let amp = 1, total = 0;
  for (let o = 0; o < octaves; o++) {
    const cells = 4 << o, w = cells + 1, grid = new Float32Array(w * w); for (let i = 0; i < grid.length; i++) grid[i] = r();
    for (let i = 0; i <= cells; i++) { grid[i * w + cells] = grid[i * w]; grid[cells * w + i] = grid[i]; }
    for (let y = 0; y < size; y++) {
      const gy = (y / size) * cells, y0 = Math.floor(gy), fy = gy - y0, sy = fy * fy * (3 - 2 * fy);
      for (let x = 0; x < size; x++) { const gx = (x / size) * cells, x0 = Math.floor(gx), fx = gx - x0, sx = fx * fx * (3 - 2 * fx), a = grid[y0 * w + x0], b = grid[y0 * w + x0 + 1], c = grid[(y0 + 1) * w + x0], d = grid[(y0 + 1) * w + x0 + 1]; out[y * size + x] += amp * ((a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy); }
    }
    total += amp; amp *= persistence;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total; return out;
}

export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; if (draw) draw(c.getContext('2d'), w, h); return c; }
export function painted(w, h, draw, o = {}) { const t = new THREE.CanvasTexture(canvas(w, h, draw)); t.colorSpace = o.data ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8; if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.repeat); } return t; }

// Fingermarks and age, for the roughness of brass and lacquer.
export function smudges(seed, lo, hi, streak = 0) {
  const N = 256, n = fbm(N, 6, seed, 0.6), r = rng(seed + 3);
  return painted(N, N, c => {
    const im = c.createImageData(N, N); for (let i = 0; i < N * N; i++) { const v = 255 * mix(lo, hi, clamp01((n[i] - 0.25) * 1.8)); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } c.putImageData(im, 0, 0);
    for (let i = 0; i < streak; i++) { const v = 110 + r() * 100; c.strokeStyle = `rgba(${v},${v},${v},0.14)`; c.lineWidth = 0.5 + r(); const y = r() * N; c.beginPath(); c.moveTo(0, y); c.lineTo(N, y); c.stroke(); }
  }, {data: true, repeat: [2, 2]});
}

export function glowTexture() { return painted(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,0.52)'); g.addColorStop(0.45, 'rgba(255,255,255,0.14)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }); }

// Film finish after tone mapping: a soft dark edge and fine grain.
const GRADE = {
  uniforms: {tDiffuse: {value: null}, uTime: {value: 0}, uEdge: {value: 0.42}, uGrain: {value: 0.028}, uRes: {value: new THREE.Vector2(1, 1)}, uDark: {value: 0}, uLeft: {value: 0}},
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uTime, uEdge, uGrain, uDark, uLeft; uniform vec2 uRes; varying vec2 vUv;
    float hash(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv); vec2 q = vUv - 0.5; q.x *= uRes.x / uRes.y * 0.62;
      c.rgb *= mix(1.0, 1.0 - smoothstep(0.2, 0.98, length(q)), uEdge);
      float l = dot(c.rgb, vec3(0.3, 0.55, 0.15)); c.rgb = mix(c.rgb, c.rgb * vec3(0.86, 1.0, 1.1), (1.0 - smoothstep(0.0, 0.32, l)) * 0.55);
      c.rgb *= 1.0 - uDark; float g = hash(vUv * uRes + floor(uTime * 24.0) * 17.0) - 0.5; c.rgb += g * uGrain * (0.6 + 0.4 * (1.0 - l)) * (1.0 - uDark * 0.7);
      gl_FragColor = vec4(c.rgb, 1.0);
    }`
};
export function finish(renderer, o = {}) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2()), rt = new THREE.WebGLRenderTarget(size.x, size.y, {type: THREE.HalfFloatType, samples: o.samples ?? 4}), composer = new EffectComposer(renderer, rt);
  const pass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera()), bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), o.bloom ?? 0.3, o.radius ?? 0.5, o.threshold ?? 1.3), grade = new ShaderPass(GRADE);
  for (const p of [pass, bloom, new OutputPass(), grade]) composer.addPass(p);
  return {composer, bloom, grade, pass,
    setSize(w, h) { composer.setSize(w, h); const s = renderer.getDrawingBufferSize(new THREE.Vector2()); grade.uniforms.uRes.value.copy(s); bloom.resolution.copy(s); },
    render(scene, camera, t) { pass.scene = scene; pass.camera = camera; grade.uniforms.uTime.value = t; composer.render(); }};
}
