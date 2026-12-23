// What every shot of the story film shares: the stars, the solid lettering, and the film finish of the game's own scenes.
import * as THREE from 'three';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { makePost as gamePost, envFromPanels, rng, smooth, softSprite } from '../../../games/marble-gate/art3d/src/core.js';
import { solid } from './lettering.js';

export const DEG = Math.PI / 180, SAND = '#E6C68C';

// A pass that draws a second scene over the first with a clean depth buffer, before the bloom.
export function overlay(scene, camera) { const p = new RenderPass(scene, camera); p.clear = false; p.clearDepth = true; return p; }

// Stars with a faint band of the galaxy, on a sphere around the camera.
export function stars(seed, n = 5200, tilt = [0.4, 0.2, 0.9]) {
  const r = rng(seed), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n), axis = new THREE.Vector3(...tilt).normalize();
  const tints = [[0.7, 0.81, 1], [0.86, 0.91, 1], [1, 1, 1], [1, 0.94, 0.82], [1, 0.82, 0.6]], v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u); v.set(s * Math.cos(a), u, s * Math.sin(a));
    if (i % 5 < 2) v.addScaledVector(axis, -v.dot(axis) * (0.72 + 0.28 * r())).normalize();   // two in five gather along the band
    v.toArray(pos, i * 3);
    const m = Math.pow(r(), 6), t = tints[Math.min(4, Math.floor(r() * 5))], b = 0.13 + 2.2 * m; col.set([t[0] * b, t[1] * b, t[2] * b], i * 3); size[i] = 1.1 + m * 3.4;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: {uK: {value: 1}}, transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec3 aCol; attribute float aSize; uniform float uK; varying vec3 vC; void main(){ vC = aCol; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * mat3(modelMatrix) * position, 1.0); gl_Position = p.xyww; gl_PointSize = aSize * uK; }',
    fragmentShader: 'varying vec3 vC; void main(){ float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5)); gl_FragColor = vec4(vC * a * a, 1.0); }'});
  const p = new THREE.Points(g, mat); p.frustumCulled = false; p.renderOrder = -5; return p;
}

// Solid letters that float before the camera, in worn sand-gold metal, with one light that slides along them.
export class Lettering {
  constructor(renderer, word, {height = 1.4, gap, depth = 0.2, light = [6, 3, 4], tint = SAND} = {}) {
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(24, 16 / 9, 0.1, 200); this.camera.position.set(0, 0, 24);
    const env = envFromPanels(renderer, {background: 0x040507, room: 0x0a0b0d, panels: [
      {color: '#FFE3B4', intensity: 5, pos: [6, 3.5, 3], size: [1.2, 5], lookAt: [0, 0, 0]}, {color: '#9DB6CC', intensity: 1.6, pos: [-7, 1, 2], size: [1.4, 5], lookAt: [0, 0, 0]},
      {color: '#FFF1D8', intensity: 2.2, pos: [0, 5.6, 1], size: [9, 0.8], lookAt: [0, 0, 0]}, {color: '#7A5A3C', intensity: 0.8, pos: [0, -1.8, 5], size: [12, 2], lookAt: [0, 0, 0]}, {color: '#F3D3A0', intensity: 0.95, pos: [1.5, 1.2, 7.5], size: [9, 4], lookAt: [0, 0, 0]}]});
    this.face = new THREE.MeshPhysicalMaterial({color: tint, metalness: 0.62, roughness: 0.4, envMap: env, envMapIntensity: 1.15, clearcoat: 0.25, clearcoatRoughness: 0.4, transparent: true});
    this.mesh = new THREE.Mesh(solid(word, {gap, depth}), this.face); this.mesh.scale.setScalar(height); this.group = new THREE.Group(); this.group.add(this.mesh); this.scene.add(this.group);
    this.key = new THREE.DirectionalLight('#FFE9C8', 2.6); this.key.position.set(...light); this.scene.add(this.key, new THREE.HemisphereLight('#C9D6E2', '#4A3826', 0.9));
    this.sweep = new THREE.PointLight('#FFF2DC', 0, 9, 1.6); this.scene.add(this.sweep);
    const b = new THREE.Box3().setFromObject(this.mesh); this.width = b.max.x - b.min.x;
  }
  pass() { return overlay(this.scene, this.camera); }
  // where: the middle of the word as a share of the picture, from -1 to 1. a: how visible. s: seconds since it came in.
  place(x, y, a, s, {turn = 0.16, push = 0.5, left} = {}) {
    const h = Math.tan(12 * DEG) * 24; this.group.position.set(x * h * 16 / 9, y * h, push * s * 0.12); this.group.rotation.set(0.02, turn * (1 - s * 0.16), 0);
    if (left != null) { this.group.updateMatrixWorld(true); this.camera.updateMatrixWorld(); const e = this.mesh.localToWorld(new THREE.Vector3(-this.mesh.geometry.userData.width / 2, 0.5, 0)), z = e.z; e.project(this.camera); this.group.position.x += (left - e.x) * Math.tan(12 * DEG) * (24 - z) * 16 / 9; }
    this.group.visible = a > 0.002; this.face.opacity = a; this.sweep.position.set(this.group.position.x - this.width * 0.8 + s * this.width * 0.42, this.group.position.y + 1.2, 3.4); this.sweep.intensity = 6 * a;
  }
}
export { envFromPanels, rng, smooth, softSprite };

// Glow around bright things, spread over many sizes of blur so that it stays round and soft at the size of a cinema screen.
class Glow extends Pass {
  constructor({bloom = 0.5, radius = 0.55, threshold = 0.9}) {
    super(); const V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', mat = (f, u) => new THREE.ShaderMaterial({uniforms: u, vertexShader: V, fragmentShader: 'varying vec2 vUv; uniform sampler2D tA; uniform vec2 uPx; ' + f, depthTest: false, depthWrite: false});
    const safe = 'vec3 ok(vec3 c){ return (c.r >= 0. && c.g >= 0. && c.b >= 0.) ? min(c, vec3(60.)) : vec3(0.); }';
    this.down = mat(`${safe} uniform float uFirst, uCut; vec3 s(float x, float y){ vec3 c = ok(texture2D(tA, vUv + uPx * vec2(x, y)).rgb); if (uFirst > .5) { float l = max(c.r, max(c.g, c.b)), k = max(l - uCut, 0.); c *= k / max(l, 1e-4); c /= 1. + max(c.r, max(c.g, c.b)) * .16; } return c; }
      void main(){ vec3 e = s(0., 0.), m = s(-1., 1.) + s(1., 1.) + s(-1., -1.) + s(1., -1.), n = s(0., 2.) + s(-2., 0.) + s(2., 0.) + s(0., -2.), c = s(-2., 2.) + s(2., 2.) + s(-2., -2.) + s(2., -2.); gl_FragColor = vec4(e * .125 + m * .125 + n * .0625 + c * .03125, 1.); }`, {tA: {value: null}, uPx: {value: new THREE.Vector2()}, uFirst: {value: 0}, uCut: {value: threshold}});
    this.up = mat(`uniform sampler2D tB; uniform float uMix; vec3 s(float x, float y){ return texture2D(tA, vUv + uPx * vec2(x, y)).rgb; }
      void main(){ vec3 w = s(0., 0.) * 4. + (s(1., 0.) + s(-1., 0.) + s(0., 1.) + s(0., -1.)) * 2. + s(1., 1.) + s(-1., 1.) + s(1., -1.) + s(-1., -1.); gl_FragColor = vec4(mix(texture2D(tB, vUv).rgb, w / 16., uMix), 1.); }`, {tA: {value: null}, tB: {value: null}, uPx: {value: new THREE.Vector2()}, uMix: {value: 0.4 + 0.6 * radius}});
    this.add = mat(`${safe} uniform sampler2D tB; uniform float uK; void main(){ gl_FragColor = vec4(ok(texture2D(tA, vUv).rgb) + texture2D(tB, vUv).rgb * uK, 1.); }`, {tA: {value: null}, tB: {value: null}, uPx: {value: new THREE.Vector2()}, uK: {value: bloom * 1.25}});
    this.quad = new FullScreenQuad(this.down); this.mips = [];
  }
  setSize(w, h) { for (const m of this.mips) m.dispose(); this.mips = []; const n = this.n = Math.max(3, Math.round(Math.log2(h / 1080) + 7)); for (let i = 0; i < 2 * n; i++) { const k = 2 ** (i % n + 1); this.mips.push(new THREE.WebGLRenderTarget(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k)), {type: THREE.HalfFloatType, depthBuffer: false})); } }   // smaller and smaller on the way down, then back up; the glow keeps its share of the picture at any size
  render(renderer, write, read) {
    const go = (mat, src, dst, more = {}) => { mat.uniforms.tA.value = src.texture; mat.uniforms.uPx.value.set(1 / src.width, 1 / src.height); for (const k in more) mat.uniforms[k].value = more[k]; this.quad.material = mat; renderer.setRenderTarget(dst); this.quad.render(renderer); }, n = this.n, d = this.mips, u = this.mips.slice(n);
    for (let i = 0; i < n; i++) go(this.down, i ? d[i - 1] : read, d[i], {uFirst: i ? 0 : 1});
    for (let i = n - 2; i >= 0; i--) go(this.up, i === n - 2 ? d[n - 1] : u[i + 1], u[i], {tB: d[i].texture});
    go(this.add, read, this.renderToScreen ? null : write, {tB: u[0].texture});
  }
}
/** The game's own film finish (soft bright edges, vignette, fine grain), with the glow above in place of its bloom. */
export function makePost(renderer, scene, camera, o = {}) { const p = gamePost(renderer, scene, camera, o), i = p.composer.passes.indexOf(p.bloom); p.bloom.dispose(); p.composer.passes[i] = new Glow(o); return p; }

// Thin bright streaks between two points, a set number of pixels wide.
export function streaks(n, color) {
  const g = new THREE.InstancedBufferGeometry(), A = new Float32Array(n * 3), B = new Float32Array(n * 3), K = new Float32Array(n * 2); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const a = new THREE.InstancedBufferAttribute(A, 3), b = new THREE.InstancedBufferAttribute(B, 3), k = new THREE.InstancedBufferAttribute(K, 2); g.setAttribute('aA', a); g.setAttribute('aB', b); g.setAttribute('aK', k); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({uniforms: {uCol: {value: new THREE.Color(color)}}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'attribute vec3 aA, aB; attribute vec2 aK; varying vec2 vQ; varying float vK; void main(){ vec4 a = projectionMatrix * modelViewMatrix * vec4(aA, 1.), b = projectionMatrix * modelViewMatrix * vec4(aB, 1.); vec2 d = (b.xy / b.w - a.xy / a.w) * vec2(16. / 9., 1.); d /= max(length(d), 1e-5); vec4 p = mix(a, b, position.x); p.xy += vec2(-d.y * 9. / 16., d.x) * position.y * aK.y * p.w / 540.; vQ = position.xy; vK = aK.x; gl_Position = p; }',
    fragmentShader: 'uniform vec3 uCol; varying vec2 vQ; varying float vK; void main(){ float s = max(0., 1. - abs(vQ.y)); gl_FragColor = vec4(mix(uCol, vec3(1.), s * s * .6) * s * s * pow(max(vQ.x, 0.), 1.6) * vK * 2.2, 1.); }'});
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false;
  return {mesh, set(i, p, q, power, width) { p.toArray(A, i * 3); q.toArray(B, i * 3); K[i * 2] = power; K[i * 2 + 1] = width; a.needsUpdate = b.needsUpdate = k.needsUpdate = true; }};
}
