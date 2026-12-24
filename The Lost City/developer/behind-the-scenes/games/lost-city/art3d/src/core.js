// Shared pieces for the 3D art: procedural textures, image environments, noise GLSL and the post chain.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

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

// Weathered concrete: colour, roughness and bump maps with panel seams, stains and hairline cracks.
export function concrete(seed, opts = {}) {
  const N = opts.size || 512, n = fbm(N, 7, seed, 0.55), m = fbm(N, 4, seed + 11, 0.6);
  const col = makeCanvas(N, N), rough = makeCanvas(N, N), bump = makeCanvas(N, N);
  const cc = col.getContext('2d'), rc = rough.getContext('2d'), bc = bump.getContext('2d');
  const ci = cc.createImageData(N, N), ri = rc.createImageData(N, N), bi = bc.createImageData(N, N);
  const base = opts.tone || [118, 120, 118];
  for (let i = 0; i < N * N; i++) {
    const v = n[i], s = m[i];
    const stain = Math.max(0, s - 0.52) * 2.2;
    const k = 0.72 + v * 0.5 - stain * 0.35;
    ci.data[i * 4] = base[0] * k; ci.data[i * 4 + 1] = base[1] * k; ci.data[i * 4 + 2] = base[2] * k * 0.98; ci.data[i * 4 + 3] = 255;
    const rv = 150 + v * 80 - stain * 110 + (opts.wet ? -Math.max(0, s - 0.62) * 900 : 0);
    ri.data[i * 4] = ri.data[i * 4 + 1] = ri.data[i * 4 + 2] = Math.max(18, Math.min(255, rv)); ri.data[i * 4 + 3] = 255;
    const bv = 128 + (v - 0.5) * 120; bi.data[i * 4] = bi.data[i * 4 + 1] = bi.data[i * 4 + 2] = bv; bi.data[i * 4 + 3] = 255;
  }
  cc.putImageData(ci, 0, 0); rc.putImageData(ri, 0, 0); bc.putImageData(bi, 0, 0);
  const r = rng(seed + 5);
  // panel seams
  if (opts.seams) for (const ctx of [cc, bc]) {
    ctx.strokeStyle = ctx === cc ? 'rgba(30,32,32,0.55)' : 'rgba(20,20,20,0.9)'; ctx.lineWidth = 3;
    for (const p of opts.seams) { ctx.beginPath(); ctx.moveTo(p[0] * N, p[1] * N); ctx.lineTo(p[2] * N, p[3] * N); ctx.stroke(); }
  }
  // hairline cracks: short random walks
  for (let k = 0; k < (opts.cracks || 6); k++) {
    let x = r() * N, y = r() * N, a = r() * Math.PI * 2;
    const path = [[x, y]];
    for (let s = 0; s < 40 + r() * 70; s++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * 4; y += Math.sin(a) * 4; path.push([x, y]); }
    for (const [ctx, style, w] of [[cc, 'rgba(40,42,42,0.28)', 0.8], [bc, 'rgba(0,0,0,0.5)', 1.1]]) {
      ctx.strokeStyle = style; ctx.lineWidth = w; ctx.beginPath(); path.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.stroke();
    }
  }
  const rep = opts.repeat || [1, 1];
  return {map: canvasTexture(col, true, rep), roughnessMap: canvasTexture(rough, false, rep), bumpMap: canvasTexture(bump, false, rep)};
}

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

// Vertical fluting for Doric columns as a normal map (flutes meet in sharp arrises).
export function fluting(count) {
  const W = 512, H = 8, c = makeCanvas(W, H), ctx = c.getContext('2d'), im = ctx.createImageData(W, H);
  for (let x = 0; x < W; x++) {
    const p = ((x / W) * count) % 1, s = Math.sin((p - 0.5) * Math.PI) * 0.85;
    const nx = s, nz = Math.sqrt(Math.max(0, 1 - nx * nx));
    for (let y = 0; y < H; y++) { const i = (y * W + x) * 4; im.data[i] = (nx * 0.5 + 0.5) * 255; im.data[i + 1] = 128; im.data[i + 2] = (nz * 0.5 + 0.5) * 255; im.data[i + 3] = 255; }
  }
  ctx.putImageData(im, 0, 0);
  const t = canvasTexture(c, false); t.repeat.set(1, 1); return t;
}

// Soft round sprite for dust motes and glows.
export function softSprite(inner = 1) {
  const N = 64, c = makeCanvas(N, N), ctx = c.getContext('2d'), g = ctx.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2);
  g.addColorStop(0, `rgba(255,255,255,${inner})`); g.addColorStop(0.35, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, N, N);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Load an image texture from a data URI kept in the page's CSS custom properties (no second copy in the file).
const texCache = new Map(), pending = new Map();
export function cssTexture(prop, srgb = true) {
  if (texCache.has(prop)) return texCache.get(prop);
  const v = getComputedStyle(document.documentElement).getPropertyValue(prop).trim();
  const m = v.match(/^url\((['"]?)(.*)\1\)$/);
  if (!m) return null;
  const t = new THREE.TextureLoader().load(m[2], () => { for (const c of pending.get(t) || []) c.needsUpdate = true; pending.delete(t); });
  pending.set(t, []);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  texCache.set(prop, t);
  return t;
}
export function cloneTex(t, repeat, offset) {
  if (!t) return null;
  const c = t.clone(); c.repeat.set(repeat[0], repeat[1]); if (offset) c.offset.set(offset[0], offset[1]);
  if (pending.has(t)) { c.version = 0; pending.get(t).push(c); } else c.needsUpdate = true;
  return c;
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

// 3D simplex noise (Stefan Gustavson / Ashima Arts, MIT licence).
export const SNOISE = /* glsl */`
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+10.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 105.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

// Film finish after tone mapping: vignette, fine grain and a faint lens tint at the edges.
const GradeShader = {
  uniforms: {tDiffuse: {value: null}, uTime: {value: 0}, uVignette: {value: 0.55}, uGrain: {value: 0.035}, uRes: {value: new THREE.Vector2(1, 1)}},
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uTime, uVignette, uGrain; uniform vec2 uRes; varying vec2 vUv;
    float hash(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 q = vUv - 0.5; q.x *= uRes.x / uRes.y * 0.62;
      float v = 1.0 - smoothstep(0.18, 0.95, length(q));
      c.rgb *= mix(1.0, v, uVignette);
      float g = hash(vUv * uRes + floor(uTime * 24.0) * 17.0) - 0.5;
      c.rgb += g * uGrain * (0.6 + 0.4 * (1.0 - dot(c.rgb, vec3(0.333))));
      gl_FragColor = vec4(c.rgb, 1.0);
    }`
};

export function makePost(renderer, scene, camera, o = {}) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, {type: THREE.HalfFloatType, samples: o.samples ?? 4});
  const composer = new EffectComposer(renderer, rt); composer.setPixelRatio(1);   // its sizes are real pixels, see setSize
  const pass = new RenderPass(scene, camera);
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), o.bloom ?? 0.55, o.radius ?? 0.6, o.threshold ?? 0.9);
  const grade = new ShaderPass(GradeShader);
  grade.uniforms.uVignette.value = o.vignette ?? 0.55; grade.uniforms.uGrain.value = o.grain ?? 0.035;
  composer.addPass(pass); for (const x of (o.extra || [])) composer.addPass(x); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(grade);
  return {
    composer, bloom, grade,
    // always as many pixels as the canvas itself, also after the picture was made less sharp for a slow computer
    setSize() { const s = renderer.getDrawingBufferSize(new THREE.Vector2()); composer.setSize(s.x, s.y); grade.uniforms.uRes.value.set(s.x, s.y); bloom.resolution.set(s.x, s.y); },
    render(t) { grade.uniforms.uTime.value = t; composer.render(); },
    dispose() { composer.dispose(); rt.dispose(); }
  };
}

// Easing helpers for the scripted moments.
export const clamp01 = x => Math.max(0, Math.min(1, x));
export const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const easeOutCubic = x => 1 - Math.pow(1 - clamp01(x), 3);
export const easeInOut = x => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
