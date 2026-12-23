// The harbour laboratory, one continuous room in an old customs house. The camera has a place to stand for every step of the game
// and walks between them. The opening view and the last run share the same place, so the story ends where it began.
//   back wall, left to right   memory rack, window over the harbour, simulator panel under the clock, closed refrigerator
//   right                      the phase bridge, turned towards the room
//   the bench in front         lamp, notebook, sample reader, glass sphere, qubit monitor, motor-line relay
import * as THREE from 'three';
import { envFromPanels, softSprite, rng, clamp01, easeInOut, smooth } from './core.js';
import { prop, surface, measured, contact } from './models.js';
import { Harbour } from './harbour.js';
import { buildFace } from './people.js';
import { materials, rbox, rod, cable, words, buildStation, buildTower, buildFridge, buildRegister, buildSphere, bloch, buildBridge, buildMonitor, buildRelay, buildReader, buildNotebook } from './instruments.js';
import { INK } from './screens.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), WALL = -3.1, TOP = 0.76, SUN = -0.2;   // SUN: the sun comes up in the left pane of the window, seen from the desk
const BR = {x: 2.76, z: -1.34, turn: -0.85, off: 1.86};
// pos: where the camera stands. look: what it looks at. w, h: how much of the room must be in view there, in metres.
export const PLACES = {
  desk: {pos: [0.06, 1.42, 3.3], look: [0.14, 1.20, -1.7], w: 5.3, h: 2.35, tall: {look: [0.05, 1.2, -1.7], w: 2.75}}, store: {pos: [-2.02, 1.42, 0.98], look: [-1.98, 1.14, -2.0], w: 2.2, h: 1.86}, recipe: {pos: [0.12, 1.32, 1.44], look: [0.93, 1.09, -0.5], w: 1.44, h: 0.84},
  bridge: {pos: [BR.x - 0.751 * BR.off, 1.25, BR.z + 0.66 * BR.off], look: [BR.x, 1.13, BR.z], w: 1.86, h: 1.12}, monitor: {pos: [1.30, 1.20, 1.78], look: [1.42, 0.985, 0.05], w: 1.52, h: 0.62}, reader: {pos: [-0.10, 1.05, 0.96], look: [0.24, 0.868, 0.17], w: 0.76, h: 0.36},
  front: {pos: [-0.62, 1.42, 1.95], look: [-0.74, 1.0, -1.7], w: 2.8, h: 2.9}, end: {pos: [0.44, 1.04, 0.92], look: [-0.10, 1.05, -1.2], w: 1.62, h: 1.74},   // the upright pictures of the first page and the last
  window: {pos: [-0.25, 1.4, -1.15], look: [-0.6, 1.235, WALL], w: 1.75, h: 0.82}, sill: {pos: [-0.80, 1.27, -2.40], look: [-0.60, 1.035, WALL + 0.06], w: 0.5, h: 0.22}
};

// The message from the beamline: Imani's face at her own desk, lit by the screen she is reading.
export class Message {
  constructor(renderer, env) {
    this.rt = new THREE.WebGLRenderTarget(560, 400, {type: THREE.HalfFloatType, samples: 4}); const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#0B1318');
    this.cam = new THREE.PerspectiveCamera(20, 1.4, 0.05, 20); this.cam.position.set(0.16, 0.10, 1.02); this.cam.lookAt(-0.006, 0.030, 0.05); this.she = buildFace('imani', env, {eyes: 0.35}); this.she.group.rotation.set(0.05, -0.16, 0); s.add(this.she.group);
    // the hall behind her, far out of focus: a few lamps and the edge of a pipe
    const blur = softSprite(true), lamp = (x, y, r, col, k) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({map: blur, color: new THREE.Color(col).multiplyScalar(k), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); q.position.set(x, y, -1.6); q.scale.setScalar(r); s.add(q); }; for (const q of [[-0.42, 0.26, 0.34, '#F2B768', 0.34], [-0.16, 0.34, 0.26, '#F2B768', 0.28], [0.46, 0.2, 0.42, '#6FB4C4', 0.24], [0.30, -0.1, 0.5, '#33566A', 0.5], [-0.5, -0.08, 0.7, '#1F3A4A', 0.9], [0.62, 0.36, 0.2, '#E8EEF0', 0.3]]) lamp(...q);
    s.add(new THREE.HemisphereLight('#8FB0C4', '#1c2226', 0.55)); const k = new THREE.DirectionalLight('#BFE6EC', 2.5); k.position.set(-0.7, 0.1, 1.0); s.add(k); const w = new THREE.DirectionalLight('#FFC98A', 2.6); w.position.set(1.4, 0.7, -0.35); s.add(w); this.n = 0;
  }
  render(renderer, t) { if (this.n++ % 2) return; const c = (t % 13) / 13, down = smooth(0.34, 0.40, c) * (1 - smooth(0.70, 0.77, c)); this.she.update(t, {look: [-5 + 13 * down, -1 - 13 * down]}); this.she.group.rotation.set(0.05 + 0.10 * down + 0.010 * Math.sin(t * 0.8), -0.16 + 0.05 * Math.sin(t * 0.31) + 0.07 * down, 0.012 * Math.sin(t * 0.43)); const old = renderer.getRenderTarget(), tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(this.rt); renderer.render(this.scene, this.cam); renderer.setRenderTarget(old); renderer.toneMapping = tm; }
}

export class LabScene {
  constructor(renderer) {
    this.renderer = renderer; const scene = this.scene = new THREE.Scene(); scene.background = new THREE.Color('#0A1218');
    const env = this.env = envFromPanels(renderer, {room: 0x141a1b, floor: 0x1a1a17, panels: [
      {pos: [-0.6, 2.0, -5], size: [4.2, 2.2], lookAt: [0, 1, 0], color: '#6E93B4', intensity: 1.9}, {pos: [2.2, 5.4, 0.6], size: [3.4, 0.5], rot: [Math.PI / 2, 0, 0], color: '#FFE3BE', intensity: 6}, {pos: [-2.4, 5.4, 0.4], size: [3.0, 0.5], rot: [Math.PI / 2, 0, 0], color: '#F4EBDC', intensity: 4.4},
      {pos: [-3.4, 1.1, 2.6], size: [1.0, 1.0], lookAt: [0, 1, 0], color: '#F0AE5C', intensity: 3.4}, {pos: [5.5, 1.8, 3], size: [2.4, 1.4], lookAt: [0, 1, 0], color: '#C9A878', intensity: 1.2}, {pos: [0, 2, 7], size: [6, 2.4], lookAt: [0, 1, 0], color: '#5A6460', intensity: 0.8}]});
    this.camera = new THREE.PerspectiveCamera(32, 2, 0.08, 1800); this.stillTime = 3; this.t = 0; const M = this.M = materials(env);
    this.state = {place: 'desk', dawn: 0}; this.from = this.to = PLACES.desk; this.move = 1; this.phase = 'rest';
    this.room(scene, env, M);
    this.harbour = new Harbour({water: -8.5, env}); scene.add(this.harbour.group); this.harbour.ferry.position.z = -150; this.harbour.setSun(SUN, 0.105);

    this.message = new Message(renderer, env);
    const st = this.station = buildStation(M, this.message.rt.texture); st.group.position.set(-1.40, 0, -1.72); st.group.rotation.y = 0.22; scene.add(st.group);
    const tw = this.tower = buildTower(M, env); tw.group.position.set(-2.68, 0, -2.48); tw.group.rotation.y = 0.24; scene.add(tw.group);
    const fr = this.fridge = buildFridge(M); fr.group.position.set(1.62, 0, -2.45); scene.add(fr.group);
    const rg = this.register = buildRegister(M); rg.group.position.set(0.76, 0, -2.84); scene.add(rg.group);
    const br = this.bridge = buildBridge(M); br.group.position.set(BR.x, 0, BR.z); br.group.rotation.y = BR.turn; scene.add(br.group);
    // the notice that hangs above the refrigerator
    const board = new THREE.Group(); board.position.set(1.62, 2.02, -1.92); board.add(rbox(0.86, 0.19, 0.016, 0.006, M.white)); board.add(words('Cold stage off at 06:00', 0.066, [0, 0.036, 0.0095], {color: '#7A2E1E', weight: 700}), words('Maintenance', 0.046, [0, -0.047, 0.0095], {color: '#3A3F3C', weight: 560})); for (const x of [-0.36, 0.36]) board.add(rod([x, 0.09, 0], [x, 0.86, 0], 0.0028, M.steel, 8)); scene.add(board);

    // the bench: an oak top on a steel frame, a cupboard at each end and an open shelf between them
    const box = (w, h, d, r, m, at) => { const b = rbox(w, h, d, r, m, at); scene.add(b); return b; };
    box(3.60, 0.05, 0.80, 0.012, M.wood, [0.46, TOP - 0.025, 0.24]); box(3.44, 0.07, 0.03, 0.006, M.enamel, [0.46, TOP - 0.086, 0.59]); for (const x of [-1.24, 2.16]) for (const z of [-0.09, 0.56]) box(0.05, TOP - 0.05, 0.05, 0.006, M.enamel, [x, (TOP - 0.05) / 2, z]); box(1.9, 0.03, 0.62, 0.006, M.wood, [0.42, 0.2, 0.22]);
    for (const [x, w] of [[-0.88, 0.62], [1.76, 0.72]]) { box(w, 0.56, 0.66, 0.008, M.green, [x, 0.36, 0.22]); for (const [y, h] of [[0.545, 0.15], [0.375, 0.15], [0.17, 0.22]]) { box(w - 0.05, h, 0.018, 0.006, M.green, [x, y, 0.556]); box(0.13, 0.014, 0.016, 0.005, M.brass, [x, y + 0.02, 0.574]); } }
    const put = (o, x, z, r = 0, y = TOP) => { const g = o.group || o; g.position.set(x, y, z); g.rotation.y = r; scene.add(g); return o; };
    this.reader = put(buildReader(M, env), 0.27, 0.16, -0.08); this.sphere = put(buildSphere(M, env), 0.88, 0.13, 0.02); this.monitor = put(buildMonitor(M), 1.42, 0.04, -0.05); this.relay = put(buildRelay(M), 1.98, 0.09, -0.2); this.notebook = put(buildNotebook(M), -0.46, 0.26, 0.10, TOP + 0.0022); this.notebook.set({arrows: 1, words: 1});
    const P = {env, shine: 0.7}; put(this.lampModel = prop('lamp', {...P, tint: {all: '#ffe2b0'}}, (p, s) => { s.scale.multiplyScalar(0.68); s.traverse(m => { if (m.isMesh && /light/.test(m.material.name)) m.material = new THREE.MeshBasicMaterial({color: new THREE.Color('#FFD9A0').multiplyScalar(3)}); }); }), -1.24, 0.42, 0.12); put(prop('thermos', P), -0.86, -0.02, 2.6); put(prop('pens', {...P, hide: /pen_fancy|pencil/}), -0.72, 0.06, 0.4); put(prop('plant', P), -1.62, WALL + 0.09, 0.7, 1.02); put(prop('crate', {...P, tint: {all: '#c9b48a'}}), 0.1, 0.22, 0.12, 0.215);
    this.lampAt = V(-1.235, TOP + 0.44, 0.315); this.titleK = 0; this.shapeLights(scene); this.reset();
  }

  room(scene, env, M) {
    const add = (...m) => scene.add(...m), W = this.win = {x0: -1.82, x1: 0.36, y0: 1.0, y1: 2.42}, cx = (W.x0 + W.x1) / 2, w = W.x1 - W.x0, cy = (W.y0 + W.y1) / 2, h = W.y1 - W.y0;
    const flat = (a, b, m, at, r) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(a, b), m), u = q.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * a, u.getY(i) * b); q.position.set(...at); q.rotation.set(...r); q.receiveShadow = true; add(q); return q; };
    flat(12, 9, surface('floor', [0.42, 0.42], {env, color: '#A9A79C', rough: 0.55, shine: 0.6, relief: 1.2}), [0, 0, 1.2], [-Math.PI / 2, 0, 0]);
    const brick = surface('brick', [0.56, 0.56], {env, color: '#B9B29C', rough: 0.86, shine: 0.3, relief: 1.1}), plaster = surface('plaster', [0.4, 0.4], {env, color: '#A8A795', rough: 0.9, shine: 0.3});
    const s = new THREE.Shape(); s.moveTo(-5, 0); s.lineTo(5, 0); s.lineTo(5, 2.9); s.lineTo(-5, 2.9); s.closePath(); const q = new THREE.Path(); q.moveTo(W.x0, W.y0); q.lineTo(W.x1, W.y0); q.lineTo(W.x1, W.y1); q.lineTo(W.x0, W.y1); q.closePath(); s.holes.push(q);
    const back = measured(new THREE.Mesh(new THREE.ExtrudeGeometry(s, {depth: 0.26, bevelEnabled: false}), brick)); back.position.z = WALL - 0.26; back.receiveShadow = back.castShadow = true; add(back); flat(9, 2.9, plaster, [-4.1, 1.45, 1.2], [0, Math.PI / 2, 0]); flat(9, 2.9, plaster, [4.1, 1.45, 1.2], [0, -Math.PI / 2, 0]); flat(12, 9, new THREE.MeshStandardMaterial({color: 0x4A4B44, roughness: 0.95}), [0, 2.9, 1.2], [Math.PI / 2, 0, 0]);
    const beam = surface('oak', [0.6, 0.6], {env, color: '#6E5A46', rough: 0.8}); for (const x of [-3.0, -1.1, 0.8, 2.7]) add(rbox(0.16, 0.2, 6, 0.012, beam, [x, 2.82, 0]));
    // green boards along the foot of the wall, the window and its oak sill
    add(rbox(8.2, 0.9, 0.028, 0.004, M.green, [0, 0.45, WALL + 0.014]), rbox(8.2, 0.045, 0.05, 0.012, M.green, [0, 0.915, WALL + 0.026])); const bar = (a, b, d, x, y, z) => add(rbox(a, b, d, 0.008, M.sash, [x, y, z])); M.sash = new THREE.MeshStandardMaterial({color: 0x2E4540, roughness: 0.5, envMap: env, envMapIntensity: 0.6});
    bar(w, 0.06, 0.07, cx, W.y1 - 0.03, WALL - 0.13); bar(w, 0.07, 0.07, cx, W.y0 + 0.035, WALL - 0.13); for (const x of [W.x0 + 0.03, W.x1 - 0.03]) bar(0.06, h, 0.07, x, cy, WALL - 0.13); for (const x of [W.x0 + w / 3, W.x0 + w * 2 / 3]) bar(0.05, h, 0.06, x, cy, WALL - 0.13); for (let i = 0; i < 3; i++) bar(w / 3, 0.026, 0.04, W.x0 + w * (i + 0.5) / 3, W.y1 - 0.42, WALL - 0.13);
    add(rbox(w + 0.16, 0.04, 0.40, 0.012, M.wood, [cx, W.y0 - 0.0, WALL - 0.02])); const top = W.y0 + 0.02, ink = new THREE.MeshStandardMaterial({color: 0x15181b, roughness: 0.8}), mark = new THREE.Mesh(new THREE.BoxGeometry(0.0032, 0.0008, 0.17), ink); mark.position.set(-0.58, top + 0.0005, WALL + 0.08); mark.rotation.y = 0.05; add(mark); this.mark = mark.position;
    const pencil = words('sunrise', 0.036, [0, 0, 0], {font: '"Caveat", cursive', weight: 600, color: '#1b2024'}); pencil.position.set(-0.515, top + 0.0012, WALL + 0.125); pencil.rotation.set(-Math.PI / 2, 0, 0.04); add(pencil);
    // cable tray, and the bundle that leads from the simulator to the bridge
    add(rbox(7.4, 0.02, 0.3, 0.004, M.steelV, [0.4, 2.62, -2.55])); for (const z of [-2.69, -2.41]) add(rbox(7.4, 0.07, 0.012, 0.003, M.steelV, [0.4, 2.65, z])); for (let i = 0; i < 6; i++) add(cable([[-3.2, 2.65, -2.62 + i * 0.03], [0, 2.66 + 0.01 * (i % 2), -2.62 + i * 0.03], [1.8, 2.66, -2.62 + i * 0.032], [2.45 + i * 0.05, 2.58, -2.3 + i * 0.02], [2.62 + i * 0.05, 2.2, -1.85], [2.7 + i * 0.05, 1.80, -1.62]], 0.011 + (i % 3) * 0.003, i % 3 === 1 ? M.sleeveAmber : M.sleeve, 90));
    // three hanging lamps, a shelf with the archive's boxes, the clock, and the service log on its nail
    for (const [x, z] of [[-1.95, -1.15], [0.5, 0.55], [2.1, -0.5]]) { const g = new THREE.Group(); g.position.set(x, 2.34, z); const shade = new THREE.Mesh(new THREE.LatheGeometry([[0.03, 0.13], [0.045, 0.125], [0.06, 0.08], [0.165, 0.02], [0.18, 0], [0.176, 0], [0.16, 0.014], [0.055, 0.07]].map(p => new THREE.Vector2(...p)), 56), new THREE.MeshStandardMaterial({color: 0x35534C, roughness: 0.35, metalness: 0.2, envMap: env, envMapIntensity: 0.9, side: THREE.DoubleSide})); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 24, 16), new THREE.MeshBasicMaterial({color: new THREE.Color('#FFDDA8').multiplyScalar(2.6)})); bulb.position.y = 0.035; g.add(shade, bulb, rod([0, 0.12, 0], [0, 0.5, 0], 0.005, M.black, 10)); add(g); }
    add(rbox(1.1, 0.03, 0.26, 0.006, M.wood, [-3.0, 2.24, WALL + 0.15])); const r = rng(5), cols = ['#5E7F75', '#B08A48', '#7E8783', '#8A4B36']; for (let i = 0; i < 9; i++) { const bh = 0.24 + r() * 0.05, b = rbox(0.062, bh, 0.19, 0.004, new THREE.MeshStandardMaterial({color: cols[i % 4], roughness: 0.75}), [-3.44 + i * 0.067, 2.255 + bh / 2, WALL + 0.15]); add(b, rbox(0.036, 0.075, 0.002, 0.001, M.paper, [b.position.x, 2.255 + bh * 0.62, WALL + 0.246])); }
    // each hand gets a pin in the middle of the dial, and we note where it pointed in the model
    const clock = this.clock = prop('clock', {env, shine: 0.8}, (p, s) => {
      s.updateWorldMatrix(true, true); const mid = s.worldToLocal(new THREE.Box3().setFromObject(p.wall_clock).getCenter(V(0, 0, 0)));
      this.hands = ['hours', 'minute', 'second'].map(n => { const m = p[`wall_clock_${n}_hand`], pin = new THREE.Group(), a = m.geometry.attributes.position, v = V(0, 0, 0); pin.position.set(mid.x, mid.y, 0); s.add(pin); pin.updateWorldMatrix(true, false); pin.attach(m); m.updateWorldMatrix(true, false); let far = 0, rest = 0; for (let i = 0; i < a.count; i++) { pin.worldToLocal(v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld)); const r = Math.hypot(v.x, v.y); if (r > far) { far = r; rest = Math.atan2(v.x, v.y); } } return {pin, rest}; }); this.setClock();
    }); clock.position.set(0.80, 1.98, WALL + 0.03); add(clock);
  }
  // the clock on the wall keeps the game's time: 05:40 when the crew takes control, six when it runs out
  setClock() { if (!this.hands) return; const m = 340 + 20 * clamp01(this.state.hour ?? 0); this.hands.forEach((h, i) => { h.pin.rotation.z = h.rest - (m / [720, 60, 1][i] % 1) * Math.PI * 2; }); }
  shapeLights(scene) {
    const spot = (col, i, at, to, a, soft = 0.8, shadow = 0) => { const l = new THREE.SpotLight(col, i, 9, a, soft, 1.7); l.position.set(...at); l.target.position.set(...to); if (shadow) { l.castShadow = true; l.shadow.mapSize.set(shadow, shadow); l.shadow.bias = -0.0008; l.shadow.normalBias = 0.02; l.shadow.camera.near = 0.05; l.shadow.radius = 4; } scene.add(l, l.target); l.base = i; return l; };
    this.L = {hemi: new THREE.HemisphereLight('#8FA9B8', '#5A5142', 1.9), lamp: spot('#FFBE72', 5.4, this.lampAt.toArray(), [-0.56, TOP - 0.1, 0.27], 0.86, 0.9, 1024), bench: spot('#FFDDB0', 17, [0.7, 2.55, 1.25], [0.75, TOP, 0.0], 0.80, 0.9, 2048), store: spot('#FFE2BC', 17, [-1.75, 2.5, -0.55], [-2.2, 0.95, -2.5], 0.72, 0.9, 1024), fridge: spot('#FFEBD0', 19, [1.05, 2.6, -0.7], [1.45, 1.1, -2.7], 0.60, 0.9, 1024), bridge: spot('#FFE6C4', 15, [1.75, 2.6, 0.0], [BR.x, 1.1, BR.z], 0.58, 0.9, 1024), wash: spot('#FFD9A6', 7, [-0.7, 2.62, -1.9], [-0.7, 1.5, -3.2], 1.15, 1.0)};
    scene.add(this.L.hemi); const w = this.L.sky = new THREE.SpotLight('#8FB4DC', 6, 8, 1.25, 1, 1.4); w.position.set(-0.73, 1.75, -3.22); w.target.position.set(-0.4, 0.7, 0); scene.add(w, w.target);
    const s = this.L.sun = new THREE.DirectionalLight('#FFA552', 0); s.target.position.set(0.1, 0.7, 0); s.position.set(0.1 + Math.sin(SUN) * 10, 0.7 + 2.0, -Math.cos(SUN) * 10); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0008; s.shadow.normalBias = 0.02; Object.assign(s.shadow.camera, {left: -4, right: 4, top: 3, bottom: -3, near: 3, far: 16}); scene.add(s, s.target);
    const N = 160, p = new Float32Array(N * 3), r = rng(9); this.dust = Array.from({length: N}, () => [-1.6 + r() * 3.6, 0.8 + r() * 1.5, -2.6 + r() * 3.2, r()]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.motes = new THREE.Points(g, new THREE.PointsMaterial({map: softSprite(), size: 0.009, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#E9D9BC', opacity: 0.28})); scene.add(this.motes);
  }
  // everything that needs its programs before the room can be shown
  parts() { return [[this.scene, this.camera], [this.message.scene, this.message.cam]]; }
  // Called once, when every model stands in its place: the soft dark where things touch the bench, the desk and the floor.
  finish(r) { contact(r, this.scene, {x: 0.46, z: 0.24, w: 3.6, d: 0.8, y: TOP, up: 0.16, soft: 0.030, dark: 0.85, px: 1024}); contact(r, this.scene, {x: -1.4, z: -1.72, w: 1.8, d: 1.2, y: 0.7537, up: 0.16, soft: 0.03, dark: 0.8}); contact(r, this.scene, {x: 0, z: -1.1, w: 7.4, d: 4.0, y: 0.001, up: 0.45, soft: 0.10, dark: 0.85, px: 1024}); this.shade = true; }

  reset() { this.g = {series: [], reveal: 1}; this.gt = 9; this.sph = {mode: 'rest'}; this.sphT = 0; this.montage = null; this.setState({instant: true, ferry: 0.22}); }

  // What the page knows. Only what is named changes; the rest stays as it was.
  setState(s) {
    const S = Object.assign(this.state, s), now = !!s.instant;
    if (s.place && s.place !== this.at) { this.from = this.now ? {pos: this.now.pos.toArray(), look: this.now.look.toArray(), w: this.now.w, h: this.now.h} : PLACES[s.place]; this.at = s.place; this.move = now || S.reduced ? 1 : 0; this.phase = this.move < 1 ? 'move' : 'rest'; this.travel = s.travel || 1.4; }
    if (s.dawn != null || now) this.dawnTo = S.dawn || 0; if (now) this.dawn = this.dawnTo;
    if (s.ferry != null) this.ferryTo = s.ferry; if (now) this.ferryAt = this.ferryTo ?? 0.2;
    this.station.set(S.work || {grow: 1, warn: 1}); this.tower.set({guess: S.guess, real: S.real, instant: now}); this.register.set({kind: S.recipe, on: S.prepared, instant: now}); this.fridge.set({cut: S.cut, sleep: this.at === 'bridge', instant: now}); if (s.hour != null || now) this.setClock();
    this.bridge.set({flips: S.flips || [], ports: S.ports || [], instant: now}); this.bridge.scope(S.scope || {}); this.relay.set(!!S.isolated, now); this.reader.set({lit: S.lit || 0, strip: S.strip, instant: now});
    if (s.graph) { const k = JSON.stringify(s.graph); if (k !== this.gk) { this.gk = k; this.g = s.graph; this.gt = now || S.reduced ? 9 : 0; } }
    if (s.sphere) { const k = JSON.stringify(s.sphere); if (k !== this.sk) { this.sk = k; this.sph = s.sphere; this.sphT = 0; } }
    if (now) { this.bridge.update(0, 1); this.sphereNow(true, 0); }
  }
  // The scene's own short show. montage: prepare, let the spins act on one another, look, five times over, in 2.5 seconds.
  cue(name) { if (name === 'montage') this.montage = 0; if (name === 'settle') { this.move = 1; this.phase = 'rest'; this.montage = null; } }

  sphereNow(hard, dt) {
    const s = this.sph, T = 6.5, u = Math.min(1, (this.sphT % (T + 2.2)) / T), t = u * 40;
    if (s.mode === 'recipe') { this.sphere.set(s.kind === 'up' ? bloch(0, 0, 1) : bloch(s.kind === 'minus' ? -1 : 1, 0, 0), null, hard); return this.sphere.update(dt, hard); }
    if (s.mode === 'decay') { const tau = s.isolated ? 200 : 20, still = this.state.reduced, q = still ? 40 : t, v = bloch(Math.exp(-q / tau), 0, 1 - Math.exp(-q / 1000)); let two = null; if (s.turn) { const a = q / 40 * Math.PI * 2; two = bloch(Math.cos(a), Math.sin(a), 0); } else if (s.isolated) two = bloch(Math.exp(-q / 20), 0, 1 - Math.exp(-q / 1000)); this.sphere.set(v, two, true); return this.sphere.update(dt, true); }
    this.sphere.set(bloch(1, 0, 0), null, hard); this.sphere.update(dt, hard);
  }

  resize(w, h, inset) { this.size = [w, h]; this.camera.aspect = w / h; this.inset = inset || 0; this.frame(); }
  frame() {
    if (!this.size) return; const cam = this.camera, [w, h] = this.size, clear = Math.max(0.35, 1 - this.inset), a = w * clear / h, u = easeInOut(this.move), B = PLACES[this.at || 'desk'], tall = a < 1.15 && B.tall ? {...B, ...B.tall} : B, A = this.from, L = (p, q) => p + (q - p) * u;
    const pos = V(...A.pos).lerp(V(...tall.pos), u); pos.y += Math.sin(u * Math.PI) * Math.min(0.24, V(...A.pos).distanceTo(V(...tall.pos)) * 0.09); const look = V(...A.look).lerp(V(...tall.look), u), fw = L(A.w, tall.w), fh = L(A.h, tall.h); this.now = {pos: pos.clone(), look: look.clone(), w: fw, h: fh};
    if (this.over) { const o = this.over; cam.position.set(...o.pos); cam.up.set(0, 1, 0); cam.lookAt(...o.look); cam.fov = o.fov; cam.clearViewOffset(); cam.updateProjectionMatrix(); return; }
    const d = pos.distanceTo(look), half = Math.max(fh / 2, fw / 2 / a); cam.position.copy(pos); const sway = this.state.reduced || this.stiff ? 0 : 1; cam.position.x += Math.sin(this.t * 0.23) * 0.006 * d * 0.4 * sway; cam.position.y += Math.sin(this.t * 0.31 + 1) * 0.003 * d * 0.4 * sway; cam.lookAt(look);
    cam.fov = Math.min(64, 2 * Math.atan(half / d) * 180 / Math.PI); const off = -this.inset / 2; if (off) cam.setViewOffset(w, h, w * off, 0, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix();
  }
  // pointer: only the levers of the bridge answer
  pointer(kind, ndc) { if (!ndc || this.at !== 'bridge' || !this.state.levers) return -1; this.ray = this.ray || new THREE.Raycaster(); this.ray.setFromCamera(new THREE.Vector2(...ndc), this.camera); return this.bridge.pick(this.ray); }

  // Six lamps throw shadows, and drawing those costs twice as much as the picture itself. In a quiet room they stay as they are:
  // they are drawn again only when something that throws one has moved, appeared or gone.
  beforeRender(r) {
    if (!['bridge', 'monitor', 'sill', 'window'].includes(this.at) || this.over) this.message.render(r, this.t);
    this.scene.updateMatrixWorld(); let sum = 0, n = 0; this.scene.traverseVisible(o => { if (!o.isMesh || !o.castShadow) return; const e = o.matrixWorld.elements; n++; sum += (1 + n * 0.013) * (e[0] + 2 * e[1] + 3 * e[2] + 5 * e[5] + 7 * e[6] + 11 * e[10] + 13 * e[12] + 17 * e[13] + 19 * e[14]); });
    r.shadowMap.autoUpdate = false; if (n !== this.throwing || Math.abs(sum - this.posture) > 1e-6) { this.throwing = n; this.posture = sum; r.shadowMap.needsUpdate = true; }
  }
  update(t, dt) {
    this.t = t; if (this.move < 1) { this.move = Math.min(1, this.move + dt / this.travel); if (this.move === 1) this.phase = 'rest'; } this.frame();
    const step = (v, to, k) => v + (to - v) * clamp01(dt * k); this.dawn = step(this.dawn ?? 0, this.dawnTo ?? 0, 0.7); this.ferryAt = step(this.ferryAt ?? 0.2, this.ferryTo ?? 0.2, 0.5); const D = this.dawn;
    this.harbour.setDawn(D); this.harbour.update(t); this.harbour.ferry.position.x = -58 + this.ferryAt * 96 + Math.min(t * 0.05, 4); const L = this.L, up = smooth(0.82, 1, D), low = 1 - 0.5 * up, f = p => (this.at === p ? 1.35 : 0.9) * low; L.sky.color.set('#7FA9D6').lerp(new THREE.Color('#D9C3A4'), D); L.sky.intensity = 5 + D * 9; L.sun.intensity = 1.9 * up; L.hemi.intensity = 1.9 + D * 0.9; for (const k of ['bench', 'wash', 'lamp']) L[k].intensity = L[k].base * low;
    L.store.intensity = step(L.store.intensity, L.store.base * f('store'), 2); L.bridge.intensity = step(L.bridge.intensity, L.bridge.base * f('bridge'), 2); L.fridge.intensity = step(L.fridge.intensity, L.fridge.base * f('recipe'), 2);
    this.tower.update(dt); this.bridge.update(t, dt); this.relay.update(t, dt); this.reader.update(t, dt); this.fridge.update(t, dt); this.register.update(t, dt); this.sphT += dt; this.sphereNow(false, dt);
    this.gt += dt; const rv = clamp01(this.gt / 1.8); if (rv !== this.rv || this.gk !== this.rk) { this.rv = rv; this.rk = this.gk; this.monitor.set({...this.g, series: (this.g.series || []), reveal: this.g.all ? 1 : easeInOut(rv)}); }
    if (this.montage != null) { this.montage += dt; const k = this.montage / 2.5; if (k >= 1) { this.montage = null; this.register.set({kind: 'plus', on: true}); this.reader.set({lit: this.state.lit || 0, strip: this.state.strip}); } else { const q = (k * 5) % 1; this.register.group.traverse(() => {}); L.fridge.intensity = L.fridge.base * (1 + 0.9 * Math.exp(-q * 5)); this.register.set({kind: 'plus', on: q > 0.12, instant: q < 0.12}); } }
    const p = this.motes.geometry.attributes.position; this.dust.forEach(([x, y, z, s], i) => p.setXYZ(i, x + Math.sin(t * 0.12 + s * 40) * 0.12, y + Math.sin(t * 0.09 + s * 70) * 0.09, z + Math.cos(t * 0.1 + s * 30) * 0.1)); p.needsUpdate = true;
  }
}
export { INK };
