// The laboratory of the game, filmed four times: a slow walk in past the old processor, a close look at one capsule, the marble doorway as
// it opens, and the same doorway shut.
import * as THREE from 'three';
import { LabScene } from '../../../games/lost-city/art3d/src/lab.js';
import data from '../../../games/lost-city/src/fixture-data.json';
import { makePost, rng, smooth, softSprite } from './look.js';

const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export class Laboratory {
  constructor(renderer, letters, close) {
    this.close = close; const l = this.lab = new LabScene(renderer, data); l.setState({filed: [false, false, false, false], sel: 0, gate: false, instant: true}); l.resize(1920, 1080); this.at = -1;
    { const c = document.createElement('canvas'), W = c.width = 620, H = c.height = 360, x = c.getContext('2d'), code = [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 0, 0]; x.fillStyle = '#06161A'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(70,130,140,.35)'; for (let i = 1; i < 10; i++) { x.strokeRect(i * 62, -2, 0, H + 4); x.strokeRect(-2, i * 45, W + 4, 0); }
      x.strokeStyle = '#A8F0EA'; x.lineWidth = 4; x.lineJoin = 'round'; x.beginPath(); for (let i = 0; i <= W; i += 2) { const y = 236 - (code[Math.floor(i / 22) % 14] ? 112 : 0) + 4 * Math.sin(i * 0.9) * Math.sin(i * 0.13); i ? x.lineTo(i, y) : x.moveTo(i, y); } x.stroke();
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; l.screen.material.map = t; }   // the old screen still shows the signal
    this.post = makePost(renderer, l.scene, l.camera, {bloom: 0.3, radius: 0.42, threshold: 1.55, vignette: 0.5, grain: 0.022});
  }
  // where the camera is, a share k of the way through the shot
  view(k) {
    return this.close ? {pos: mix([1.02, 1.27, 0.86], [0.74, 1.23, 0.78], k), look: mix([0.47, 1.125, 0.0], [0.40, 1.115, 0.02], k), fov: 28 - 1.5 * k}
      : {pos: mix([-0.55, 1.62, 1.75], [0.95, 1.28, 2.35], k), look: mix([-0.2, 1.42, -0.9], [1.12, 1.06, -0.1], k), fov: 40 - 6 * k};
  }
  // The room moves on a little at each step, so every step is taken in turn. Any frame then comes out the same wherever the drawing began.
  step(t, seconds, scan = t > 3.2 ? Math.min(3, Math.floor(t - 3.2) + 1) : 0) {
    const l = this.lab, s = t / seconds; l.camOverride = this.view(s * s * (3 - 2 * s) * 0.7 + s * 0.3);
    if (this.close) Object.assign(l.spin[0], {held: true, lift: 0, pitch: 0.08 * Math.sin(t * 0.5), yaw: Math.atan2(l.camOverride.pos[0] - 0.48, l.camOverride.pos[2] - 0.02) - 1.12 + 0.32 * t});   // the molecule turns, but keeps its face to us
    else l.state.sel = scan;   // the scanner visits each capsule
    l.update(t, 1 / 24); l.screen.material.color.setScalar(0.62 + 0.05 * Math.sin(t * 3));
    l.tube.material.color.set('#E9F4F6').multiplyScalar(3); l.tubeLight.intensity = 40;   // the game's lamp tube flickers; here it holds steady while people read
  }
  draw(t, seconds) {
    while (this.at < Math.round(t * 24)) { this.at++; this.step(this.at / 24, seconds); }
    this.post.render(t);
  }
}

// The marble doorway at the back of the same room. The four dials turn, the leaves part, and light is all we see of what is behind them.
// shut: nothing has happened yet. The camera starts on the door and backs away until the four capsules are in the picture as well.
const DOOR = {x: 2.42, z: -1.55, high: 2.05, wide: 0.88}, LAMP = new THREE.Vector3(DOOR.x, 1.3, DOOR.z - 0.85);
const BEAM = /* glsl */`uniform vec3 uLamp; uniform float uGap, uT;
float beam(vec3 p){ float d = p.z - ${DOOR.z.toFixed(2)}, k = (${DOOR.z.toFixed(2)} - uLamp.z) / (p.z - uLamp.z), s = .01 + .07 * d; vec2 q = uLamp.xy + (p.xy - uLamp.xy) * k; return smoothstep(uGap + s, uGap - s, abs(q.x - ${DOOR.x})) * smoothstep(${DOOR.high} + s, ${DOOR.high} - s, q.y) * (.42 + .58 * sin(q.y * 23. + uT * .21) * sin(q.y * 9.3 - uT * .13 + 1.) + .3 * sin(q.y * 51. - uT * .3)) * exp(-d * 1.05) * min(1., uGap * 12.); }`;
export class Doorway extends Laboratory {
  constructor(renderer, letters, shut) {
    super(renderer, letters); this.shut = shut; const l = this.lab, scene = l.scene; this.u = {uLamp: {value: LAMP}, uGap: {value: 0}, uT: {value: 0}};
    // cooler, lower light on the marble, close to the wall, so that the carving shows and the light behind it is the warmest thing in the room
    const key = scene.children.find(o => o.isSpotLight && Math.abs(o.position.x - 1.75) < 0.01); key.color.set('#C4D6E6'); key.intensity = 46; key.position.set(1.95, 3.35, -0.5); key.shadow.mapSize.set(2048, 2048); key.penumbra = 1; key.angle = 0.5;
    // the same sun as on the game's doors, cut finer and deeper for the size of a cinema screen
    for (const {pivot, side} of l.leaves) { const m = pivot.children[0].material, W = 1024, H = 4096, c = document.createElement('canvas'), x = c.getContext('2d', {willReadFrequently: true}), cx = side < 0 ? W : 0, cy = H * 0.36, k = W / 100 * 0.8; c.width = W; c.height = H; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.strokeStyle = '#000'; x.lineCap = 'round'; x.filter = 'blur(5px)';
      x.lineWidth = 21; x.beginPath(); x.arc(cx, cy, 34 * k, 0, 7); x.stroke(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r1 = 42 * k, r2 = (i % 2 ? 70 : 96) * k; x.lineWidth = i % 2 ? 15 : 23; x.beginPath(); x.moveTo(cx + r1 * Math.cos(a), cy + r1 * Math.sin(a)); x.lineTo(cx + r2 * Math.cos(a), cy + r2 * Math.sin(a)); x.stroke(); }
      x.lineWidth = 18; x.strokeRect(side < 0 ? 72 : -40, 104, W - 32, H - 208); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; m.bumpMap = t; m.bumpScale = 5; m.needsUpdate = true; }
    // the lamp behind the leaves: its light comes through the gap and nowhere else
    const lamp = this.lamp = new THREE.SpotLight('#FFC77E', 0, 9, 1.05, 0.6, 1.3); lamp.position.copy(LAMP); lamp.target.position.set(DOOR.x, 0.75, 1); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.0006; lamp.shadow.radius = 5; lamp.shadow.camera.near = 0.2; scene.add(lamp, lamp.target);
    for (const o of scene.children) if (o.isMesh && o.geometry.type === 'ShapeGeometry') o.castShadow = true;
    // behind the leaves there is only light, with no wall or edge to be seen in it
    for (const o of scene.children) if (o.isMesh && o.position.z < DOOR.z - 0.08 && Math.abs(o.position.x - DOOR.x) < 0.01) o.visible = false;
    this.glow = {uK: {value: 1}}; const far = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), new THREE.ShaderMaterial({uniforms: this.glow, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vP; uniform float uK; void main(){ float d = length(vP * vec2(1., .62)); gl_FragColor = vec4((vec3(1., .80, .50) * 3.4 * exp(-d * d * 5.) + vec3(1., .58, .22) * .75 * exp(-d * 1.1)) * uK, 1.); }'})); far.position.set(DOOR.x, 1.25, DOOR.z - 0.62); scene.add(far);
    this.dials = scene.children.filter(o => o.isMesh && o.material === l.dialMat && o.geometry.type === 'CylinderGeometry');
    // the light hanging in the dusty air in front of the door, and the dust itself
    const size = [3.4, 2.4, 2.7], at = [DOOR.x, 1.2, DOOR.z + 1.36], air = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.ShaderMaterial({uniforms: this.u, side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: /* glsl */`varying vec3 vW; ${BEAM} float h1(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); } float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y), mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }
        void main(){ vec3 o = cameraPosition, d = normalize(vW - o), lo = vec3(${at.map((v, i) => (v - size[i] / 2).toFixed(3))}), hi = vec3(${at.map((v, i) => (v + size[i] / 2).toFixed(3))}), a = (lo - o) / d, b = (hi - o) / d, mn = min(a, b), mx = max(a, b); float n = max(0., max(mn.x, max(mn.y, mn.z))), f = min(mx.x, min(mx.y, mx.z)), s = (f - n) / 48., q = n + s * h1(vec3(gl_FragCoord.xy, 1.)), v = 0.;
          for (int i = 0; i < 48; i++) { vec3 p = o + d * q; v += beam(p) * (.45 + 1.1 * vn(p * 4.5 + vec3(uT * .12, -uT * .1, uT * .2)) * vn(p * 1.7 - vec3(0., uT * .05, 0.)) * 2.); q += s; }
          gl_FragColor = vec4(vec3(1., .66, .32) * max(v, 0.) * s * 1.15, 1.); }`})); air.position.set(...at); air.frustumCulled = false; air.renderOrder = 20; scene.add(air);
    const n = 700, r = rng(23), g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), rnd = new Float32Array(n * 2); for (let i = 0; i < n; i++) { pos.set([DOOR.x + (r() - 0.5) * 2, r() * 2.2, DOOR.z + 0.1 + r() * 2.4], i * 3); rnd.set([r(), r()], i * 2); } g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aR', new THREE.BufferAttribute(rnd, 2));
    this.motes = new THREE.ShaderMaterial({uniforms: {...this.u, uK: {value: 1}}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec2 aR; uniform float uK; varying float vA; ${BEAM} void main(){ vec3 p = position + vec3(sin(uT * .5 + aR.x * 40.) * .03, sin(uT * .37 + aR.y * 30.) * .04 - uT * .012, sin(uT * .43 + aR.x * 17.) * .03 + uT * .03 * aR.y); vA = beam(p) * (.4 + 1.6 * aR.x); vec4 e = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * e; gl_PointSize = (2.2 + 4. * aR.y * aR.y) * uK * 2.4 / -e.z; }`, fragmentShader: 'varying float vA; void main(){ float a = smoothstep(.5, .0, length(gl_PointCoord - .5)); gl_FragColor = vec4(vec3(1., .82, .56) * a * a * vA * 2.4, 1.); }'});
    const dust = new THREE.Points(g, this.motes); dust.frustumCulled = false; dust.renderOrder = 21; scene.add(dust);
  }
  // shut, it is framed at first like the second door in inside.js, so that the cut goes from door to door
  view(k) { return this.shut ? {pos: mix([DOOR.x, 1.5, DOOR.z + 2.72], [2.26, 1.44, 3.0], k), look: mix([DOOR.x, 1.36, DOOR.z], [1.52, 1.14, -0.9], k), fov: 40 - 2 * k}
    : {pos: mix([2.3, 1.44, 3.15], [2.36, 1.38, 2.1], k), look: mix([1.5, 1.14, -0.9], [1.68, 1.14, -1.55], k), fov: 36}; }
  step(t, seconds) {
    const l = this.lab, n = this.shut ? 0 : Math.min(3, Math.max(0, Math.floor((t - 0.8) / 0.7))); super.step(t, seconds, n); this.u.uT.value = t;
    if (!this.shut) this.dials.forEach((d, k) => { d.rotation.y = k * 0.9 + [2.1, -1.4, 2.7, -1.9][k] * smooth(1.1 + k * 0.7, 1.6 + k * 0.7, t); });   // a dial for each capsule, as the scanner comes to it
    const o = this.shut ? 0 : smooth(3.7, 8.2, t), a = 1.12 * o, gap = this.u.uGap.value = DOOR.wide / 2 * (1 - Math.cos(a)) + (this.shut ? 0 : 0.0015 * smooth(3.1, 3.7, t)); for (const {pivot, side} of l.leaves) pivot.rotation.y = -side * a;
    l.seamMat.opacity = 1 - smooth(0.02, 0.09, a); l.seamMat.color.set('#FFCB85').multiplyScalar(this.shut ? 1.5 : 1.7 + 2.2 * smooth(3.1, 3.7, t)); this.glow.uK.value = 0.8 + 0.5 * o;
    l.doorLight.intensity = 0.2 + 3.2 * o; l.glowBelow.intensity = 0; l.dialMat.emissive.set('#000'); this.lamp.intensity = 44 * Math.min(1, gap * 30);
  }
  draw(t, seconds, h) { this.motes.uniforms.uK.value = h / 1080; super.draw(t, seconds); }
}
