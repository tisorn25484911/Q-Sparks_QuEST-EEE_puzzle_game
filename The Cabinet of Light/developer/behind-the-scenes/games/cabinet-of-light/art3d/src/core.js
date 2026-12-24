// Shared pieces for the 3D picture: seeded noise, painted textures, easing and the film finish. The same finish as The Lost City.
import * as THREE from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';

export const clamp01 = x => Math.max(0, Math.min(1, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const easeInOut = x => {
  x = clamp01(x);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
export const soften = x => {
  x = clamp01(x);
  return x * x * x * (x * (x * 6 - 15) + 10);
}; // slow at both ends, for the camera
// an even walk: it gathers speed over the first part a of the way and slows down over the last part b
export const pace = (x, a, b) => {
  x = clamp01(x);
  const ramp = p => p * p * p - (p * p * p * p) / 2,
    all = 1 - a / 2 - b / 2;
  if (x < a) return (a * ramp(x / a)) / all;
  if (x > 1 - b) return 1 - (b * ramp((1 - x) / b)) / all;
  return (x - a / 2) / all;
};
export const toward = (a, b, dt, rate) => a + (b - a) * (1 - Math.exp(-dt * rate)); // a value that follows another with weight
// a heavy thing on a hinge: it starts slowly, swings and settles. k is how hard it is pulled, give how much it swings past
export class Swing {
  constructor(k = 5, give = 0.9) {
    Object.assign(this, {k, c: 2 * Math.sqrt(k) * give, x: 0, v: 0});
  }
  step(to, dt) {
    for (let left = Math.min(dt, 0.1); left > 0; left -= 0.02) {
      const h = Math.min(0.02, left);
      this.v += ((to - this.x) * this.k - this.v * this.c) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  get moves() {
    return Math.abs(this.v) > 0.004;
  }
}
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Seeded random numbers, so every build and every picture looks the same.
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 1e6) / 1e6;
  };
}

// Smooth noise on a square, summed over octaves. It repeats at the edges.
export function fbm(size, octaves, seed, persistence = 0.5) {
  const r = rng(seed),
    out = new Float32Array(size * size);
  let amp = 1,
    total = 0;
  for (let o = 0; o < octaves; o++) {
    const cells = 4 << o,
      w = cells + 1,
      grid = new Float32Array(w * w);
    for (let i = 0; i < grid.length; i++) grid[i] = r();
    for (let i = 0; i <= cells; i++) {
      grid[i * w + cells] = grid[i * w];
      grid[cells * w + i] = grid[i];
    }
    for (let y = 0; y < size; y++) {
      const gy = (y / size) * cells,
        y0 = Math.floor(gy),
        fy = gy - y0,
        sy = fy * fy * (3 - 2 * fy);
      for (let x = 0; x < size; x++) {
        const gx = (x / size) * cells,
          x0 = Math.floor(gx),
          fx = gx - x0,
          sx = fx * fx * (3 - 2 * fx),
          a = grid[y0 * w + x0],
          b = grid[y0 * w + x0 + 1],
          c = grid[(y0 + 1) * w + x0],
          d = grid[(y0 + 1) * w + x0 + 1];
        out[y * size + x] += amp * ((a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy);
      }
    }
    total += amp;
    amp *= persistence;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

export function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  if (draw) draw(c.getContext('2d'), w, h);
  return c;
}
export function painted(w, h, draw, o = {}) {
  const t = new THREE.CanvasTexture(canvas(w, h, draw));
  t.colorSpace = o.data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (o.repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...o.repeat);
  }
  return t;
}

// Fingermarks and age, for the roughness of brass and lacquer.
export function smudges(seed, lo, hi, streak = 0) {
  const N = 256,
    n = fbm(N, 6, seed, 0.6),
    r = rng(seed + 3);
  return painted(
    N,
    N,
    c => {
      const im = c.createImageData(N, N);
      for (let i = 0; i < N * N; i++) {
        const v = 255 * mix(lo, hi, clamp01((n[i] - 0.25) * 1.8));
        im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v;
        im.data[i * 4 + 3] = 255;
      }
      c.putImageData(im, 0, 0);
      for (let i = 0; i < streak; i++) {
        const v = 110 + r() * 100;
        c.strokeStyle = `rgba(${v},${v},${v},0.14)`;
        c.lineWidth = 0.5 + r();
        const y = r() * N;
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(N, y);
        c.stroke();
      }
    },
    {data: true, repeat: [2, 2]}
  );
}

export function glowTexture() {
  return painted(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.18, 'rgba(255,255,255,0.52)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.14)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
}

// Film finish after tone mapping: a soft dark edge and fine grain. GRADE does it as a step of its own, for the story film. The game does it
// together with the steps before it, in LAST.
const FILM = /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uTime, uEdge, uGrain, uDark; uniform vec2 uRes; uniform vec4 uFrame; varying vec2 vUv;
    float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec3 film(vec3 c){
      vec2 q = (vUv - uFrame.xy) / uFrame.zw - 0.5; q.x *= min(1.35, uRes.x * uFrame.z / (uRes.y * uFrame.w) * 0.62);
      c *= mix(1.0, 1.0 - smoothstep(0.2, 0.98, length(q)), uEdge);
      float l = dot(c, vec3(0.3, 0.55, 0.15)); c = mix(c, c * vec3(0.86, 1.0, 1.1), (1.0 - smoothstep(0.0, 0.32, l)) * 0.55);
      c *= 1.0 - uDark; float g = hash(gl_FragCoord.xy + mod(floor(uTime * 24.0), 240.0) * 17.31) - 0.5;
      return c + g * uGrain * (0.6 + 0.4 * (1.0 - l)) * (1.0 - uDark * 0.7);
    }`,
  FLAT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  GRADE = {
    uniforms: {
      tDiffuse: {value: null},
      uTime: {value: 0},
      uEdge: {value: 0.42},
      uGrain: {value: 0.028},
      uRes: {value: new THREE.Vector2(1, 1)},
      uDark: {value: 0},
      uFrame: {value: new THREE.Vector4(0, 0, 1, 1)}
    },
    vertexShader: FLAT,
    fragmentShader: `${FILM} void main(){ gl_FragColor = vec4(film(texture2D(tDiffuse, vUv).rgb), 1.0); }`
  },
  // the glow is laid over the picture, then come the tones of the film, the colours of the screen and the finish
  LAST = {
    vertexShader: `precision highp float; uniform mat4 modelViewMatrix, projectionMatrix; attribute vec3 position; attribute vec2 uv; ${FLAT}`,
    fragmentShader: /* glsl */ `precision highp float;
    #include <tonemapping_pars_fragment>
    #include <colorspace_pars_fragment>
    ${FILM}
    uniform sampler2D tGlow;
    void main(){
      vec4 g = texture2D(tGlow, vUv); vec3 c = ACESFilmicToneMapping(texture2D(tDiffuse, vUv).rgb + g.rgb * g.a);
      gl_FragColor = vec4(film(sRGBTransferOETF(vec4(c, 1.0)).rgb), 1.0);
    }`
  };
// What is allowed to glow. A single burning dot, like the light on a brass tip, is weighed against its neighbours. Without that it would
// spread into a square. Outside the frame lie the remains of an earlier and wider picture, and nothing of that may glow into this one
const GLOW = /* glsl */ `
  uniform sampler2D tDiffuse; uniform float luminosityThreshold, smoothWidth; uniform vec4 uArea; varying vec2 vUv;
  void main(){
    if (any(lessThan(vUv, uArea.xy)) || any(greaterThan(vUv, uArea.zw))) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
    vec2 d = 1.5 / vec2(textureSize(tDiffuse, 0)); vec3 sum = vec3(0.0); float n = 0.0;
    for (int i = 0; i < 9; i++) {
      vec3 c = texture2D(tDiffuse, vUv + d * vec2(float(i % 3) - 1.0, float(i / 3) - 1.0)).rgb; float w = 1.0 / (1.0 + max(c.r, max(c.g, c.b)));
      sum += c * w; n += w;
    }
    vec3 c = sum / n; gl_FragColor = vec4(c * smoothstep(luminosityThreshold, luminosityThreshold + smoothWidth, dot(c, vec3(0.2126, 0.7152, 0.0722))), 1.0);
  }`;
// The glow as three.js makes it, without its last step. That one copies the glow into the big smoothed buffer, and moving that buffer about
// costs a graphics card more than all the blurring together
class Glow extends UnrealBloomPass {
  // Its blur is also cut off where it is still strong, and then a small lamp gets a square halo. This one is just as wide, but it fades out
  getSeperableBlurMaterial(k) {
    const wide = 0.54 * k - 0.25,
      n = Math.ceil(3 * wide) + 1,
      m = super.getSeperableBlurMaterial(n);
    m.uniforms.gaussianCoefficients.value = Array.from({length: n}, (_, i) => Math.exp(-0.5 * (i / wide) ** 2));
    return m;
  }
  render(r, from) {
    const q = this.fsQuad,
      draw = (material, to) => {
        q.material = material;
        r.setRenderTarget(to);
        q.render(r);
      };
    this.highPassUniforms.tDiffuse.value = from;
    this.highPassUniforms.luminosityThreshold.value = this.threshold;
    draw(this.materialHighPassFilter, this.renderTargetBright);
    let last = this.renderTargetBright;
    this.separableBlurMaterials.forEach((m, i) => {
      for (const [way, to] of [
        [UnrealBloomPass.BlurDirectionX, this.renderTargetsHorizontal[i]],
        [UnrealBloomPass.BlurDirectionY, this.renderTargetsVertical[i]]
      ]) {
        m.uniforms.colorTexture.value = last.texture;
        m.uniforms.direction.value = way;
        draw(m, to);
        last = to;
      }
    });
    const u = this.compositeMaterial.uniforms;
    u.bloomStrength.value = this.strength;
    u.bloomRadius.value = this.radius;
    draw(this.compositeMaterial, this.renderTargetsHorizontal[0]);
    return this.renderTargetsHorizontal[0].texture;
  }
}
// The scene is drawn once into a buffer with smooth edges. The glow is made at half the size, and one last step puts everything on the canvas
export function finish(renderer, o = {}) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2()),
    scene = new THREE.WebGLRenderTarget(size.x, size.y, {type: THREE.HalfFloatType, samples: o.samples ?? 4}),
    pass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera()),
    glow = new Glow(new THREE.Vector2(size.x, size.y), o.bloom ?? 0.3, o.radius ?? 0.5, o.threshold ?? 1.3),
    grade = new ShaderPass(GRADE),
    last = new THREE.RawShaderMaterial({
      ...LAST,
      uniforms: {...grade.uniforms, tDiffuse: {value: scene.texture}, tGlow: {value: null}, toneMappingExposure: {value: 1}},
      depthTest: false,
      depthWrite: false
    }),
    quad = new FullScreenQuad(last);
  glow.materialHighPassFilter.fragmentShader = GLOW;
  glow.highPassUniforms.smoothWidth.value = 0.25;
  glow.highPassUniforms.uArea = {value: new THREE.Vector4(0, 0, 1, 1)};
  return {
    glow,
    grade,
    // Always as many pixels as the canvas itself, also after the picture was made less sharp for a slow computer. If the two differ,
    // only a corner of the picture is drawn
    setSize() {
      const s = renderer.getDrawingBufferSize(new THREE.Vector2());
      scene.setSize(s.x, s.y);
      glow.setSize(s.x, s.y);
      grade.uniforms.uRes.value.copy(s);
    },
    // only the part of the canvas that stands in the frame is drawn. The dark edge belongs to the frame as well
    frame(f, W, H, ratio) {
      const x = Math.max(0, f.x - 24),
        y = Math.max(0, H - f.y - f.h - 24),
        w = Math.min(W - x, f.w + 48),
        h = Math.min(H - y, f.h + 48);
      scene.scissorTest = true;
      scene.scissor.set(Math.floor(x * ratio), Math.floor(y * ratio), Math.ceil(w * ratio), Math.ceil(h * ratio));
      renderer.setScissorTest(true);
      renderer.setScissor(x, y, w, h);
      glow.highPassUniforms.uArea.value.set((x + 3) / W, (y + 3) / H, (x + w - 3) / W, (y + h - 3) / H);
      grade.uniforms.uFrame.value.set(f.x / W, 1 - (f.y + f.h) / H, f.w / W, f.h / H);
    },
    render(world, camera, t) {
      pass.scene = world;
      pass.camera = camera;
      pass.render(renderer, null, scene);
      last.uniforms.tGlow.value = glow.render(renderer, scene.texture);
      last.uniforms.toneMappingExposure.value = renderer.toneMappingExposure;
      grade.uniforms.uTime.value = t;
      renderer.setRenderTarget(null);
      quad.render(renderer);
    }
  };
}
