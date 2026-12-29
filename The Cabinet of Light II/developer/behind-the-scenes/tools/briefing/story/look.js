// What every shot of the story film shares: the lens, the brass lettering, and the film finish of the game's own rooms.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {Pass, FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {V, rng, smooth, mix, clamp01, painted, fbm} from '../../../games/cabinet-of-light-ii/art3d/src/core.js';
import {solid} from './lettering.js';

export {V, rng, smooth, mix, clamp01, painted, fbm};
export const W = 1920,
  H = 1080,
  DEG = Math.PI / 180;
const FLAT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const quad = (fragmentShader, uniforms, more = {}) => new THREE.ShaderMaterial({uniforms, vertexShader: FLAT, fragmentShader: 'varying vec2 vUv; ' + fragmentShader, depthTest: false, depthWrite: false, ...more});

// ---------- the lens ----------
// One picture is the average of many, each seen from another point of a round opening. What lies at the focus stays sharp, what lies
// before or behind it goes soft, and a small bright lamp becomes a disc of light. Edges come out smooth as well.
export class Lens {
  constructor(renderer, n) {
    this.r = renderer;
    this.n = n;
    this.cam = new THREE.PerspectiveCamera(40, W / H, 0.03, 90);
    this.eye = new THREE.PerspectiveCamera();
    this.eye.matrixAutoUpdate = false;
    this.one = new THREE.WebGLRenderTarget(W, H, {type: THREE.HalfFloatType});
    this.sum = new THREE.WebGLRenderTarget(W, H, {type: THREE.FloatType, depthBuffer: false});
    this.add = new FullScreenQuad(quad('uniform sampler2D t; uniform float k; void main(){ vec3 c = texture2D(t, vUv).rgb; c = (c.r >= 0. && c.g >= 0. && c.b >= 0.) ? min(c, vec3(7.)) : vec3(0.); gl_FragColor = vec4(c * k, k); }', {t: {value: this.one.texture}, k: {value: 1}}, {blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor}));
  }
  // view(s): where the camera is s seconds away from this picture {pos, look, fov, focus, wide}. wide: half the opening, in metres
  shoot(scene, view, before) {
    const {r, cam, eye} = this,
      auto = r.autoClear,
      tone = r.toneMapping;
    const stand = s => {
      const v = view(s);
      cam.fov = v.fov;
      cam.position.copy(v.pos);
      cam.up.set(v.roll || 0, 1, 0);
      cam.lookAt(v.look);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      return v;
    };
    stand(0);
    if (before) before(cam);
    r.toneMapping = THREE.NoToneMapping;
    r.setRenderTarget(this.sum);
    r.setClearColor(0, 0);
    r.clear();
    for (let i = 0; i < this.n; i++) {
      const v = stand((((i * 0.618034) % 1) - 0.5) * (0.5 / 24)),
        q = Math.sqrt((i + 0.5) / this.n) * v.wide,
        a = i * 2.399963,
        x = q * Math.cos(a),
        y = q * Math.sin(a),
        P = eye.projectionMatrix.copy(cam.projectionMatrix).elements;
      eye.position.set(x, y, 0).applyMatrix4(cam.matrixWorld);
      eye.quaternion.copy(cam.quaternion);
      eye.updateMatrix();
      eye.updateMatrixWorld(true);
      // the picture is pushed back so that everything at the focus stays in its place, and each time by a part of a pixel for smooth edges
      P[8] -= (P[0] * x) / v.focus + (((i * 0.754878) % 1) - 0.5) * (2 / W);
      P[9] -= (P[5] * y) / v.focus + (((i * 0.56984) % 1) - 0.5) * (2 / H);
      eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
      r.autoClear = true;
      r.setRenderTarget(this.one);
      r.render(scene, eye);
      r.shadowMap.needsUpdate = false;
      r.autoClear = false;
      this.add.material.uniforms.k.value = 1 / this.n;
      r.setRenderTarget(this.sum);
      this.add.render(r);
    }
    r.setRenderTarget(null);
    r.autoClear = auto;
    r.toneMapping = tone;
    stand(0);
  }
}

// ---------- glow ----------
// Around bright things, spread over many sizes of blur, so that it stays round and soft on a cinema screen. The same as in The Lost City's film.
class Glow extends Pass {
  constructor({bloom = 0.5, radius = 0.55, threshold = 0.9}) {
    super();
    const head = 'uniform sampler2D tA; uniform vec2 uPx; ',
      safe = 'vec3 ok(vec3 c){ return (c.r >= 0. && c.g >= 0. && c.b >= 0.) ? min(c, vec3(60.)) : vec3(0.); }',
      u = o => ({tA: {value: null}, uPx: {value: new THREE.Vector2()}, ...o});
    this.down = quad(`${head}${safe} uniform float uFirst, uCut; vec3 s(float x, float y){ vec3 c = ok(texture2D(tA, vUv + uPx * vec2(x, y)).rgb); if (uFirst > .5) { float l = max(c.r, max(c.g, c.b)), k = max(l - uCut, 0.); c *= k / max(l, 1e-4); c /= 1. + max(c.r, max(c.g, c.b)) * .16; } return c; }
      void main(){ vec3 e = s(0., 0.), m = s(-1., 1.) + s(1., 1.) + s(-1., -1.) + s(1., -1.), n = s(0., 2.) + s(-2., 0.) + s(2., 0.) + s(0., -2.), c = s(-2., 2.) + s(2., 2.) + s(-2., -2.) + s(2., -2.); gl_FragColor = vec4(e * .125 + m * .125 + n * .0625 + c * .03125, 1.); }`, u({uFirst: {value: 0}, uCut: {value: threshold}}));
    this.up = quad(`${head}uniform sampler2D tB; uniform float uMix; vec3 s(float x, float y){ return texture2D(tA, vUv + uPx * vec2(x, y)).rgb; }
      void main(){ vec3 w = s(0., 0.) * 4. + (s(1., 0.) + s(-1., 0.) + s(0., 1.) + s(0., -1.)) * 2. + s(1., 1.) + s(-1., 1.) + s(1., -1.) + s(-1., -1.); gl_FragColor = vec4(mix(texture2D(tB, vUv).rgb, w / 16., uMix), 1.); }`, u({tB: {value: null}, uMix: {value: 0.4 + 0.6 * radius}}));
    this.sum = quad(`${head}${safe} uniform sampler2D tB; uniform float uK; void main(){ gl_FragColor = vec4(ok(texture2D(tA, vUv).rgb) + texture2D(tB, vUv).rgb * uK, 1.); }`, u({tB: {value: null}, uK: {value: bloom * 1.25}}));
    this.quad = new FullScreenQuad(this.down);
    this.mips = [];
    const n = (this.many = 7);
    for (let i = 0; i < 2 * n; i++) {
      const k = 2 ** ((i % n) + 1);
      this.mips.push(new THREE.WebGLRenderTarget(Math.max(2, Math.round(W / k)), Math.max(2, Math.round(H / k)), {type: THREE.HalfFloatType, depthBuffer: false}));
    }
  }
  render(renderer, write, read) {
    const go = (mat, src, dst, more = {}) => {
        mat.uniforms.tA.value = src.texture;
        mat.uniforms.uPx.value.set(1 / src.width, 1 / src.height);
        for (const k in more) mat.uniforms[k].value = more[k];
        this.quad.material = mat;
        renderer.setRenderTarget(dst);
        this.quad.render(renderer);
      },
      n = this.many,
      d = this.mips,
      u = this.mips.slice(n);
    for (let i = 0; i < n; i++) go(this.down, i ? d[i - 1] : read, d[i], {uFirst: i ? 0 : 1});
    for (let i = n - 2; i >= 0; i--) go(this.up, i === n - 2 ? d[n - 1] : u[i + 1], u[i], {tB: d[i].texture});
    go(this.sum, read, this.renderToScreen ? null : write, {tB: u[0].texture});
  }
}
// what the lens has gathered, handed on to the finish
class Gathered extends Pass {
  constructor(texture) {
    super();
    this.needsSwap = false;
    this.quad = new FullScreenQuad(quad('uniform sampler2D t; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb, 1.); }', {t: {value: texture}}));
  }
  render(renderer, write, read) {
    renderer.setRenderTarget(this.renderToScreen ? null : read);
    this.quad.render(renderer);
  }
}
// Glow, tone, a soft dark edge and fine grain, with the lettering laid over the picture before the glow.
export function finish(renderer, lens, grade, letters) {
  const c = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, {type: THREE.HalfFloatType, samples: 4})),
    glow = new Glow({bloom: 0.34, radius: 0.5, threshold: 1.25}),
    over = new RenderPass(letters.scene, letters.camera);
  over.clear = false;
  over.clearDepth = true;
  for (const p of [new Gathered(lens.sum.texture), over, glow, new OutputPass(), new ShaderPass(grade)]) c.addPass(p);
  return {composer: c, over, grade: c.passes[4], glow};
}

// ---------- the lettering ----------
// Light for metal alone: soft panels in a dark room
export function envFromPanels(renderer, spec) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(spec.background || 0);
  const room = new THREE.Mesh(new THREE.BoxGeometry(16, 8, 16), new THREE.MeshBasicMaterial({color: spec.room || 0x0a0d10, side: THREE.BackSide}));
  room.position.y = 2;
  scene.add(room);
  for (const p of spec.panels) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(...p.size), new THREE.MeshBasicMaterial({color: new THREE.Color(p.color).multiplyScalar(p.intensity), side: THREE.DoubleSide}));
    m.position.set(...p.pos);
    m.lookAt(0, 0, 0);
    scene.add(m);
  }
  const t = new THREE.PMREMGenerator(renderer).fromScene(scene, 0.02).texture;
  return t;
}
// Solid brass letters that float before the camera, with one light that slides along them.
export class Lettering {
  constructor(renderer) {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(24, W / H, 0.1, 200);
    this.camera.position.set(0, 0, 24);
    this.camera.updateMatrixWorld();
    const env = envFromPanels(renderer, {
      background: 0x050403,
      room: 0x0b0906,
      panels: [
        {color: '#FFDFA8', intensity: 5.4, pos: [6, 3.5, 3], size: [1.2, 5]},
        {color: '#8FA9BE', intensity: 1.5, pos: [-7, 1, 2], size: [1.4, 5]},
        {color: '#FFEFD2', intensity: 2.4, pos: [0, 5.6, 1], size: [9, 0.8]},
        {color: '#7A5226', intensity: 0.9, pos: [0, -1.8, 5], size: [12, 2]},
        {color: '#F6D49A', intensity: 1.0, pos: [1.5, 1.2, 7.5], size: [9, 4]}
      ]
    });
    this.face = new THREE.MeshPhysicalMaterial({color: '#ffffff', vertexColors: true, metalness: 0.78, roughness: 0.36, envMap: env, envMapIntensity: 1.2, clearcoat: 0.3, clearcoatRoughness: 0.35, transparent: true});
    this.group = new THREE.Group();
    this.scene.add(this.group);
    const key = new THREE.DirectionalLight('#FFE6BE', 2.4);
    key.position.set(6, 3, 4);
    this.sweep = new THREE.PointLight('#FFF0D4', 0, 9, 1.6);
    this.scene.add(key, new THREE.HemisphereLight('#C9D0D6', '#4A3420', 0.85), this.sweep);
  }
  set(word, height) {
    if (this.mesh) this.group.remove(this.mesh);
    this.mesh = null;
    if (!word) return;
    this.mesh = new THREE.Mesh(solid(word), this.face);
    this.mesh.scale.setScalar(height);
    this.width = this.mesh.geometry.userData.width * height;
    this.group.add(this.mesh);
  }
  // x, y: where the word stands, as a share of the picture from -1 to 1. a: how much of it can be seen. s: seconds since it came in
  place(x, y, a, s, {turn = 0.16, push = 0.5, left} = {}) {
    if (!this.mesh) return;
    const h = Math.tan(12 * DEG) * 24;
    this.group.position.set((x * h * W) / H, y * h, push * s * 0.12);
    this.group.rotation.set(0.02, turn * (1 - s * 0.16), 0);
    if (left != null) {
      this.group.updateMatrixWorld(true);
      const e = this.mesh.localToWorld(V(-this.mesh.geometry.userData.width / 2, 0.5, 0)),
        z = e.z;
      e.project(this.camera);
      this.group.position.x += ((left - e.x) * Math.tan(12 * DEG) * (24 - z) * W) / H;
    }
    this.group.visible = a > 0.002;
    this.face.opacity = a;
    this.sweep.position.set(this.group.position.x - this.width * 0.8 + s * this.width * 0.42, this.group.position.y + 1.2, 3.4);
    this.sweep.intensity = 6 * a;
  }
}
