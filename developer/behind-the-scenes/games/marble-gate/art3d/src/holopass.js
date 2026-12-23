// Stylised hologram layer, in the spirit of Spider-Verse glitches: the figure is drawn alone at half
// resolution, then composited over the scene with line boil, misregistered colour plates, halftone dots,
// a faint echo, and bursts of slice tears and block snapping. The figure updates "on twos" (12 fps).
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const frag = /* glsl */`
  uniform sampler2D tScene, tHolo; uniform float uTime, uGlitch, uK, uHue; uniform vec2 uRes; varying vec2 vUv;
  float hash(vec2 p){ p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
  float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
  vec3 H(vec2 uv){ return texture2D(tHolo, uv).rgb; }
  float L(vec3 c){ return dot(c, vec3(0.3, 0.45, 0.25)); }
  void main(){
    vec2 px = 1.0 / uRes, uv = vUv;
    float ts = floor(uTime * 12.0) / 12.0;
    // line boil and an unsteady signal: every row and every few pixels wander a little, twelve times a second
    float row = floor(gl_FragCoord.y / 3.0);
    uv.x += (vnoise(vec2(row * 0.21, ts * 9.0)) - 0.5) * px.x * (5.0 + 10.0 * uGlitch);
    uv += (vec2(vnoise(gl_FragCoord.xy / 7.0 + ts * 13.0), vnoise(gl_FragCoord.yx / 7.0 - ts * 11.0)) - 0.5) * px * 3.2;
    // tears: horizontal bands jump sideways
    float band = floor(vUv.y * 30.0 + hash(vec2(ts, 7.0)) * 30.0);
    float tear = step(0.985 - 0.2 * uGlitch, hash(vec2(band, ts)));
    uv.x += (hash(vec2(band, ts + 2.0)) - 0.5) * (0.012 + 0.05 * uGlitch) * tear;
    // blocks snap to a coarse grid during a burst
    vec2 grid = vec2(48.0, 20.0), cell = floor(uv * grid);
    float blk = step(1.0 - 0.16 * uGlitch, hash(cell + ts));
    uv = mix(uv, (cell + 0.5) / grid, blk);
    // misregistered plates: red and blue drift apart from green, more so in a burst
    vec2 d = vec2((2.0 + 10.0 * uGlitch) * px.x, (1.0 + 3.0 * uGlitch) * px.y);
    vec3 g0 = H(uv), r0 = H(uv + d), b0 = H(uv - d);
    vec3 soft = (H(uv + vec2(4.0, 0.0) * px) + H(uv - vec2(4.0, 0.0) * px) + H(uv + vec2(0.0, 4.0) * px) + H(uv - vec2(0.0, 4.0) * px)) * 0.25;
    vec3 plates = vec3(L(r0) * 1.05, L(g0) * 1.15, L(b0) * 1.25) * vec3(0.78, 0.95, 1.05);
    // halftone: a rotated dot screen whose dots grow with brightness
    float a = 0.26; mat2 R = mat2(cos(a), -sin(a), sin(a), cos(a));
    vec2 q = R * (gl_FragCoord.xy / 3.6), f = fract(q) - 0.5;
    float lum = clamp(L(mix(g0, soft, 0.5)) * 1.6, 0.0, 1.0);
    float dotm = 1.0 - smoothstep(-0.06, 0.06, length(f) - 0.62 * sqrt(lum));
    vec3 tint = vec3(0.62, 0.9, 1.0);
    // with uHue the figure keeps the colour it was drawn in, pale enough to stay a hologram
    vec3 src = mix(g0, soft, 0.6); float top = max(src.r, max(src.g, src.b));
    vec3 hue = mix(vec3(1.0), src / max(top, 1e-4), 0.85) * step(1e-4, top);
    tint = mix(tint, hue, uHue); plates = mix(plates, plates * hue * 1.12, uHue);
    vec3 col = plates * 0.62 + soft * tint * 0.55 + tint * dotm * lum * 0.55;
    // a faint echo above, as if the frame were printed twice
    col += mix(vec3(0.55, 0.85, 1.0), hue * 0.9, uHue) * L(H(uv + vec2(-2.0, 7.0) * px)) * 0.22;
    // fine screen lines
    col *= 0.82 + 0.18 * step(0.5, fract(gl_FragCoord.y / 3.0));
    col *= uK;
    gl_FragColor = vec4(texture2D(tScene, vUv).rgb + col, 1.0);
  }`;

export class HoloPass extends Pass {
  constructor(scene, camera, layer = 1, scale = 0.5) {
    super();
    this.scene = scene; this.camera = camera; this.layer = layer; this.scale = scale;
    this.rt = new THREE.WebGLRenderTarget(2, 2, {type: THREE.HalfFloatType});
    this.uniforms = {tScene: {value: null}, tHolo: {value: null}, uTime: {value: 0}, uGlitch: {value: 0}, uK: {value: 1}, uHue: {value: 0}, uRes: {value: new THREE.Vector2(2, 2)}};
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({uniforms: this.uniforms, fragmentShader: frag,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', depthTest: false, depthWrite: false}));
    this.needsSwap = true;
  }
  setSize(w, h) { this.rt.setSize(Math.max(2, Math.round(w * this.scale)), Math.max(2, Math.round(h * this.scale))); this.uniforms.uRes.value.set(w, h); }
  render(renderer, writeBuffer, readBuffer) {
    const cam = this.camera, mask = cam.layers.mask, bg = this.scene.background, fog = this.scene.fog, su = renderer.shadowMap.autoUpdate;
    const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
    cam.layers.set(this.layer); this.scene.background = null; this.scene.fog = null; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(this.rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(this.scene, cam);
    cam.layers.mask = mask; this.scene.background = bg; this.scene.fog = fog; renderer.shadowMap.autoUpdate = su; renderer.setClearColor(cc, ca);
    this.uniforms.tScene.value = readBuffer.texture; this.uniforms.tHolo.value = this.rt.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quad.render(renderer);
  }
  dispose() { this.rt.dispose(); this.quad.dispose(); }
}
