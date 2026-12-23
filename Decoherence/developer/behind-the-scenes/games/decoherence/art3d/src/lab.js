// The harbour laboratory, one continuous room. The camera has a place to stand for every step of the game and walks between
// them. The opening view and the last run share the same place, so the story ends where it began.
//   back wall, left to right   memory rack, window over the harbour, simulator panel, closed refrigerator behind its screen
//   right                      the microwave bridge, turned towards the room
//   the bench in front         notebook, keyboard, sample reader, glass sphere, qubit monitor, motor-line relay
import * as THREE from 'three';
import { concrete, envFromPanels, softSprite, rng, clamp01, easeInOut, smooth } from './core.js';
import { Harbour } from './harbour.js';
import { buildImani } from './people.js';
import { materials, rbox, rod, cable, face, buildStation, buildTower, buildFridge, buildRegister, buildSphere, bloch, buildBridge, buildMonitor, buildRelay, buildReader, buildCarrier, buildNotebook } from './instruments.js';
import { panel, plate, say, INK } from './screens.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), WALL = -3.1, TOP = 0.76;
const BR = {x: 2.76, z: -1.34, turn: -0.85, off: 1.86};
// pos: where the camera stands. look: what it looks at. w, h: how much of the room must be in view there, in metres.
export const PLACES = {
  desk: {pos: [0.06, 1.36, 3.3], look: [0.12, 1.17, -1.7], w: 5.35, h: 2.6, tall: {look: [0.05, 1.2, -1.7], w: 2.75}}, store: {pos: [-2.12, 1.5, 0.95], look: [-2.04, 1.22, -2.0], w: 2.1, h: 1.96}, recipe: {pos: [0.50, 1.21, 1.42], look: [0.94, 0.985, -0.3], w: 1.5, h: 0.72},
  bridge: {pos: [BR.x - 0.751 * BR.off, 1.27, BR.z + 0.66 * BR.off], look: [BR.x, 1.115, BR.z], w: 1.9, h: 1.02}, monitor: {pos: [1.33, 1.19, 1.78], look: [1.43, 0.955, 0.05], w: 1.62, h: 0.56}, reader: {pos: [-0.10, 1.04, 0.92], look: [0.25, 0.855, 0.17], w: 0.72, h: 0.33},
  window: {pos: [-0.25, 1.4, -1.15], look: [-0.6, 1.235, WALL], w: 1.75, h: 0.82}, sill: {pos: [-0.78, 1.25, -2.42], look: [-0.58, 1.035, WALL + 0.06], w: 0.46, h: 0.2}
};

// The message from the beamline: Imani at her own bench, with her back half turned to the camera she left running.
class Message {
  constructor(renderer, env) {
    this.rt = new THREE.WebGLRenderTarget(560, 400, {type: THREE.HalfFloatType, samples: 4}); const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#0d151b'); s.fog = new THREE.Fog('#0d151b', 2.4, 6);
    this.cam = new THREE.PerspectiveCamera(27, 1.4, 0.05, 20); this.cam.position.set(0.62, 1.63, 1.62); this.cam.lookAt(-0.04, 1.42, -0.25); this.she = buildImani(env); this.she.rotation.y = -0.18; s.add(this.she);
    const M = materials(env); s.add(rbox(2.4, 0.05, 0.7, 0.01, M.steel, [0, 0.96, -0.52])); for (let i = 0; i < 5; i++) s.add(rbox(0.36, 1.0 - (i % 2) * 0.24, 0.3, 0.012, i % 2 ? M.panel : M.dark, [-0.95 + i * 0.48, 1.46, -1.5]));
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 4, 40), M.steel); tube.rotation.z = Math.PI / 2; tube.position.set(0, 1.83, -1.15); s.add(tube); for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.05, 40), M.brass); f.rotation.z = Math.PI / 2; f.position.set(-1 + i * 0.52, 1.83, -1.15); s.add(f); }
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.27), new THREE.MeshBasicMaterial({color: new THREE.Color('#5FB6B0').multiplyScalar(0.9)})); scr.position.set(-0.32, 1.2, -0.66); scr.rotation.y = 0.2; s.add(scr);
    s.add(new THREE.HemisphereLight('#7f9fb4', '#20262a', 1.1)); const k = new THREE.SpotLight('#FFE3BE', 22, 7, 0.6, 0.8, 1.6); k.position.set(-1.3, 2.7, 0.9); k.target.position.set(0, 1.35, 0); s.add(k, k.target); const r = new THREE.PointLight('#7FD6D0', 1.4, 2.5, 2); r.position.set(-0.25, 1.3, -0.45); s.add(r); this.n = 0;
  }
  render(renderer, t) { if (this.n++ % 2) return; const c = (t % 11) / 11, k = smooth(0.42, 0.5, c) * (1 - smooth(0.62, 0.72, c)); this.she.raise(k); this.she.head.rotation.set(-0.05 - 0.05 * k + 0.012 * Math.sin(t * 0.8), 0.10 * Math.sin(t * 0.31), 0); this.she.position.y = 0.0025 * Math.sin(t * 1.5); const old = renderer.getRenderTarget(), tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(this.rt); renderer.render(this.scene, this.cam); renderer.setRenderTarget(old); renderer.toneMapping = tm; }
}

export class LabScene {
  constructor(renderer) {
    this.renderer = renderer; const scene = this.scene = new THREE.Scene(); scene.background = new THREE.Color('#070d13');
    const env = this.env = envFromPanels(renderer, {room: 0x0a0f13, floor: 0x0d1114, panels: [
      {pos: [-0.6, 2.0, -5], size: [4.2, 2.2], lookAt: [0, 1, 0], color: '#5E86AE', intensity: 1.9}, {pos: [2.2, 5.4, 0.6], size: [3.4, 0.5], rot: [Math.PI / 2, 0, 0], color: '#FFE7C8', intensity: 6}, {pos: [-2.4, 5.4, 0.4], size: [3.0, 0.5], rot: [Math.PI / 2, 0, 0], color: '#E6EEF2', intensity: 4},
      {pos: [-3.4, 1.1, 2.6], size: [1.0, 1.0], lookAt: [0, 1, 0], color: '#F0AE5C', intensity: 3.4}, {pos: [5.5, 1.8, 3], size: [2.4, 1.4], lookAt: [0, 1, 0], color: '#4C6878', intensity: 1.1}, {pos: [0, 2, 7], size: [6, 2.4], lookAt: [0, 1, 0], color: '#2E4250', intensity: 0.7}]});
    this.camera = new THREE.PerspectiveCamera(32, 2, 0.03, 1800); this.stillTime = 3; this.t = 0; const M = this.M = materials(env);
    this.state = {place: 'desk', dawn: 0}; this.from = this.to = PLACES.desk; this.move = 1; this.phase = 'rest';
    this.room(scene, env, M);
    this.harbour = new Harbour({water: -8.5}); scene.add(this.harbour.group); this.harbour.ferry.position.z = -150;

    this.message = new Message(renderer, env);
    const st = this.station = buildStation(M, this.message.rt.texture); st.group.position.set(-1.44, 0, -1.62); st.group.rotation.y = 0.22; scene.add(st.group);
    const tw = this.tower = buildTower(M, env); tw.group.position.set(-2.66, 0, -2.48); tw.group.rotation.y = 0.24; scene.add(tw.group);
    const fr = this.fridge = buildFridge(M); fr.group.position.set(1.60, 0, -2.5); scene.add(fr.group);
    const rg = this.register = buildRegister(M); rg.group.position.set(0.78, 0, -2.84); scene.add(rg.group);
    const br = this.bridge = buildBridge(M); br.group.position.set(BR.x, 0, BR.z); br.group.rotation.y = BR.turn; scene.add(br.group);
    // the safety screen in front of the cold stage
    for (const x of [1.13, 2.07]) scene.add(rbox(0.04, 1.95, 0.04, 0.008, M.steelV, [x, 0.975, -1.98])); scene.add(rbox(0.98, 0.04, 0.04, 0.008, M.steelV, [1.60, 1.95, -1.98]), rbox(0.98, 0.05, 0.05, 0.008, M.steelV, [1.60, 0.2, -1.98])); const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.72), M.glass); pane.position.set(1.60, 1.08, -1.98); pane.renderOrder = 6; scene.add(pane);

    // the bench
    scene.add(rbox(3.56, 0.045, 0.78, 0.01, M.wood, [0.46, TOP - 0.0225, 0.24]), rbox(3.4, 0.09, 0.04, 0.006, M.dark, [0.46, TOP - 0.09, 0.57])); for (const x of [-1.22, 2.14]) for (const z of [-0.08, 0.55]) scene.add(rbox(0.05, TOP - 0.05, 0.05, 0.006, M.dark, [x, (TOP - 0.05) / 2, z]));
    const put = (o, x, z, r = 0) => { o.group.position.set(x, TOP, z); o.group.rotation.y = r; scene.add(o.group); return o; };
    this.reader = put(buildReader(M, env), 0.29, 0.16, -0.08); this.sphere = put(buildSphere(M, env), 0.93, 0.13, 0.02); this.monitor = put(buildMonitor(M), 1.44, 0.04, -0.06); this.relay = put(buildRelay(M), 1.98, 0.08, -0.2);
    this.notebook = put(buildNotebook(M), -0.46, 0.24, 0.14); this.notebook.set({arrows: 1, words: 1}); scene.add(rbox(0.36, 0.014, 0.13, 0.005, M.black, [0.02, TOP + 0.007, 0.47])); this.keys(scene, M);
    const mug = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.036, 0], [0.039, 0.006], [0.039, 0.088], [0.035, 0.088], [0.034, 0.012], [0, 0.010]].map(p => new THREE.Vector2(...p)), 40), new THREE.MeshPhysicalMaterial({color: 0x2F6A66, roughness: 0.35, clearcoat: 0.6, envMap: env, envMapIntensity: 0.7})); mug.position.set(-0.78, TOP, 0.0); mug.castShadow = true; scene.add(mug); const ear = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0055, 10, 28), mug.material); ear.position.set(-0.822, TOP + 0.046, 0.0); ear.castShadow = true; scene.add(ear);
    // the lamp that somebody left on
    scene.add(rbox(0.16, 0.02, 0.16, 0.008, M.dark, [-1.14, TOP + 0.01, 0.16]), rod([-1.14, TOP, 0.16], [-1.19, TOP + 0.24, 0.12], 0.0085, M.brass), rod([-1.19, TOP + 0.24, 0.12], [-0.93, TOP + 0.36, 0.18], 0.0085, M.brass)); const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.078, 0.1, 36, 1, true), new THREE.MeshStandardMaterial({color: 0x2F5F5A, metalness: 0.4, roughness: 0.4, side: THREE.DoubleSide, envMap: env})); shade.position.set(-0.905, TOP + 0.335, 0.19); shade.rotation.z = 0.35; shade.castShadow = true; scene.add(shade); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.024, 18, 12), new THREE.MeshBasicMaterial({color: new THREE.Color('#FFD9A0').multiplyScalar(3.2)})); bulb.position.set(-0.895, TOP + 0.31, 0.192); scene.add(bulb);
    // the booking rail on the front of the bench, and the maintenance notice that slides into it
    scene.add(rbox(0.72, 0.02, 0.02, 0.004, M.brass, [0.55, TOP - 0.215, 0.605])); const note = plate(['Maintenance', 'Cold stage, 06:00'], {w: 720, h: 200, size: 66, ground: '#E9E4D4', color: '#3a2f1c'}); this.notice = face(0.32, 0.088, note.tex, [0.55, TOP - 0.162, 0.618], {lit: true}); scene.add(this.notice); this.noticeAt = 1; this.titleK = 0;
    this.shapeLights(scene); this.reset();
  }

  room(scene, env, M) {
    const fl = concrete(21, {repeat: [4, 3], tone: [74, 84, 88], cracks: 0}), floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 9), new THREE.MeshStandardMaterial({map: fl.map, roughnessMap: fl.roughnessMap, color: 0x8a959a, roughness: 0.62, metalness: 0.05, envMap: env, envMapIntensity: 0.55})); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 1.2); floor.receiveShadow = true; scene.add(floor);
    const wl = concrete(8, {tone: [120, 132, 134], cracks: 0}); for (const k of ['map', 'roughnessMap', 'bumpMap']) wl[k].repeat.set(0.3, 0.3); const wall = new THREE.MeshStandardMaterial({map: wl.map, color: 0x93a4a9, roughness: 0.86, envMap: env, envMapIntensity: 0.35, side: THREE.DoubleSide}), W = this.win = {x0: -1.82, x1: 0.36, y0: 1.0, y1: 2.42};
    const s = new THREE.Shape(); s.moveTo(-5, 0); s.lineTo(5, 0); s.lineTo(5, 2.9); s.lineTo(-5, 2.9); s.closePath(); const h = new THREE.Path(); h.moveTo(W.x0, W.y0); h.lineTo(W.x1, W.y0); h.lineTo(W.x1, W.y1); h.lineTo(W.x0, W.y1); h.closePath(); s.holes.push(h);
    const back = new THREE.Mesh(new THREE.ExtrudeGeometry(s, {depth: 0.22, bevelEnabled: false}), wall); back.position.z = WALL - 0.22; back.receiveShadow = back.castShadow = true; scene.add(back);
    for (const [x, r] of [[-4.1, Math.PI / 2], [4.1, -Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.9), wall); m.position.set(x, 1.45, 1.2); m.rotation.y = r; m.receiveShadow = true; scene.add(m); } const ceil = new THREE.Mesh(new THREE.PlaneGeometry(12, 9), new THREE.MeshStandardMaterial({color: 0x39464d, roughness: 0.95})); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 2.9, 1.2); scene.add(ceil);
    // skirting panel, window frame, sill with the pencil line where two colleagues once marked the sunrise
    scene.add(rbox(8.2, 0.9, 0.03, 0.006, M.panel, [0, 0.45, WALL + 0.012])); const fr = M.white, cx = (W.x0 + W.x1) / 2, w = W.x1 - W.x0; scene.add(rbox(w + 0.14, 0.07, 0.1, 0.01, fr, [cx, W.y1 + 0.03, WALL + 0.02]), rbox(0.07, W.y1 - W.y0 + 0.1, 0.1, 0.01, fr, [W.x0 - 0.03, (W.y0 + W.y1) / 2, WALL + 0.02]), rbox(0.07, W.y1 - W.y0 + 0.1, 0.1, 0.01, fr, [W.x1 + 0.03, (W.y0 + W.y1) / 2, WALL + 0.02]));
    for (const x of [W.x0 + w / 3, W.x0 + w * 2 / 3]) scene.add(rbox(0.036, W.y1 - W.y0, 0.05, 0.006, fr, [x, (W.y0 + W.y1) / 2, WALL - 0.05])); const sill = rbox(w + 0.2, 0.035, 0.27, 0.01, fr, [cx, W.y0 - 0.012, WALL + 0.06]); scene.add(sill); const ink = new THREE.MeshStandardMaterial({color: 0x15181b, roughness: 0.75}); const mark = new THREE.Mesh(new THREE.BoxGeometry(0.0032, 0.0008, 0.15), ink); mark.position.set(-0.58, W.y0 + 0.0062, WALL + 0.10); mark.rotation.y = 0.05; scene.add(mark); this.mark = mark.position;
    const wd = plate(['sunrise'], {w: 300, h: 96, size: 78, ground: null, color: '#2b3035', space: 0, weight: 400}); wd.canvas.getContext('2d'); const hand = panel(320, 100, c => say(c, 'sunrise', 6, 70, 76, '#30363c', {font: '"Caveat", cursive', weight: 400})); const hw = face(0.075, 0.0235, hand.tex, [-0.53, W.y0 + 0.0066, WALL + 0.155], {lit: true, clear: true}); hw.rotation.set(-Math.PI / 2, 0, 0.04); scene.add(hw);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, W.y1 - W.y0), new THREE.MeshPhysicalMaterial({color: 0xBFD8E4, transparent: true, opacity: 0.045, roughness: 0.03, envMap: env, envMapIntensity: 1.1, depthWrite: false})); glass.position.set(cx, (W.y0 + W.y1) / 2, WALL - 0.075); glass.renderOrder = 2; scene.add(glass);
    // cable tray and the woven bundle that leads from the simulator to the bridge
    scene.add(rbox(7.4, 0.02, 0.3, 0.004, M.steelV, [0.4, 2.66, -2.55])); for (const z of [-2.69, -2.41]) scene.add(rbox(7.4, 0.07, 0.012, 0.003, M.steelV, [0.4, 2.69, z])); for (let i = 0; i < 6; i++) scene.add(cable([[-3.2, 2.69, -2.62 + i * 0.03], [0, 2.70 + 0.01 * (i % 2), -2.62 + i * 0.03], [1.8, 2.70, -2.62 + i * 0.032], [2.45 + i * 0.05, 2.62, -2.3 + i * 0.02], [2.62 + i * 0.05, 2.2, -1.85], [2.7 + i * 0.05, 1.76, -1.62]], 0.011 + (i % 3) * 0.003, i % 3 === 1 ? M.sleeveAmber : M.sleeve, 90));
    for (const [x, z] of [[-2.2, -0.7], [0.1, 0.4], [2.2, -0.6]]) { scene.add(rbox(1.2, 0.05, 0.12, 0.01, M.dark, [x, 2.72, z])); const t = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.012, 0.07), new THREE.MeshBasicMaterial({color: new THREE.Color('#E9EFEE').multiplyScalar(0.7)})); t.position.set(x, 2.69, z); scene.add(t); }
    // a shelf with the archive's boxes, and the service log on the wall
    scene.add(rbox(1.0, 0.03, 0.24, 0.006, M.wood, [-3.0, 2.28, WALL + 0.14])); const r = rng(5); for (let i = 0; i < 6; i++) scene.add(rbox(0.12, 0.2 + r() * 0.06, 0.18, 0.006, [M.panel, M.sleeveAmber, M.dark][i % 3], [-3.4 + i * 0.15, 2.41, WALL + 0.14]));
    const log = panel(560, 700, c => { c.fillStyle = '#E8E5DA'; c.fillRect(0, 0, 560, 700); say(c, 'Service log', 36, 84, 54, '#222A31', {weight: 680}); [['05:31', 'temperature steady'], ['05:32', 'motor on'], ['', 'bypass opened'], ['05:33', 'rack fringe clear'], ['', 'qubit contrast poor']].forEach(([a, b], i) => { say(c, a, 36, 184 + i * 92, 42, '#7A5413', {weight: 640}); say(c, b, 170, 184 + i * 92, 42, '#222A31', {weight: 460}); c.fillStyle = 'rgba(77,100,119,.25)'; c.fillRect(36, 206 + i * 92, 488, 3); }); }); scene.add(face(0.34, 0.425, log.tex, [2.62, 1.62, WALL + 0.02], {lit: true}));
  }
  keys(scene, M) { const n = 48, k = new THREE.InstancedMesh(new THREE.BoxGeometry(0.022, 0.008, 0.022), M.dark, n), m = new THREE.Matrix4(); for (let i = 0; i < n; i++) { m.makeTranslation(-0.130 + (i % 12) * 0.0272, TOP + 0.018, 0.429 + Math.floor(i / 12) * 0.0272); k.setMatrixAt(i, m); } k.castShadow = true; scene.add(k); }
  shapeLights(scene) {
    const spot = (col, i, at, to, a, soft = 0.8, shadow = 0) => { const l = new THREE.SpotLight(col, i, 9, a, soft, 1.7); l.position.set(...at); l.target.position.set(...to); if (shadow) { l.castShadow = true; l.shadow.mapSize.set(shadow, shadow); l.shadow.bias = -0.0005; l.shadow.normalBias = 0.015; l.shadow.camera.near = 0.05; l.shadow.radius = 5; } scene.add(l, l.target); l.base = i; return l; };
    this.L = {hemi: new THREE.HemisphereLight('#7FA0B8', '#2A2F30', 1.9), lamp: spot('#FFC27A', 1.9, [-0.895, TOP + 0.31, 0.19], [-0.62, TOP - 0.1, 0.28], 1.12, 0.95, 1024), bench: spot('#FFE2BE', 13, [0.4, 2.68, 1.0], [0.6, TOP, 0.1], 0.72, 0.95, 1024), store: spot('#DDE8EE', 13, [-1.75, 2.68, 0.0], [-2.3, 1.05, -2.2], 0.56, 0.9, 1024), fridge: spot('#E8EEF0', 17, [1.0, 2.68, -0.9], [1.35, 1.1, -2.6], 0.52, 0.9, 1024), bridge: spot('#FFEBD2', 13, [1.7, 2.68, -0.05], [BR.x, 1.1, BR.z], 0.55, 0.9, 1024)};
    scene.add(this.L.hemi); const w = this.L.sky = new THREE.DirectionalLight('#7FA9D6', 1.1); w.position.set(-1.4, 4.2, -8); w.target.position.set(0, 0.4, 0); scene.add(w, w.target);
    const s = this.L.sun = new THREE.DirectionalLight('#FFB765', 0); s.position.set(2.4, 2.72, -9); s.target.position.set(-1.4, 0.55, 0.4); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0006; s.shadow.normalBias = 0.02; Object.assign(s.shadow.camera, {left: -4, right: 4, top: 3, bottom: -3, near: 3, far: 16}); scene.add(s, s.target);
    const N = 160, p = new Float32Array(N * 3), r = rng(9); this.dust = Array.from({length: N}, () => [-1.6 + r() * 3.6, 0.8 + r() * 1.5, -2.6 + r() * 3.2, r()]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.motes = new THREE.Points(g, new THREE.PointsMaterial({map: softSprite(), size: 0.009, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#E9D9BC', opacity: 0.28})); scene.add(this.motes);
  }

  reset() { this.g = {series: [], reveal: 1}; this.gt = 9; this.sph = {mode: 'rest'}; this.sphT = 0; this.montage = null; this.setState({instant: true, ferry: 0.22}); }

  // What the page knows. Only what is named changes; the rest stays as it was.
  setState(s) {
    const S = Object.assign(this.state, s), now = !!s.instant;
    if (s.place && s.place !== this.at) { this.from = this.now ? {pos: this.now.pos.toArray(), look: this.now.look.toArray(), w: this.now.w, h: this.now.h} : PLACES[s.place]; this.at = s.place; this.move = now || S.reduced ? 1 : 0; this.phase = this.move < 1 ? 'move' : 'rest'; this.travel = s.travel || 1.4; }
    if (s.dawn != null || now) this.dawnTo = S.dawn || 0; if (now) this.dawn = this.dawnTo;
    if (s.ferry != null) this.ferryTo = s.ferry; if (now) this.ferryAt = this.ferryTo ?? 0.2;
    this.station.set(S.work || {grow: 1, warn: 1}); this.tower.set({guess: S.guess, real: S.real, instant: now}); this.register.set({kind: S.recipe, on: S.prepared, instant: now});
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

  beforeRender(r) { if (this.at === 'desk' || this.at === 'store' || this.over) this.message.render(r, this.t); }
  update(t, dt) {
    this.t = t; if (this.move < 1) { this.move = Math.min(1, this.move + dt / this.travel); if (this.move === 1) this.phase = 'rest'; } this.frame();
    const step = (v, to, k) => v + (to - v) * clamp01(dt * k); this.dawn = step(this.dawn ?? 0, this.dawnTo ?? 0, 0.7); this.ferryAt = step(this.ferryAt ?? 0.2, this.ferryTo ?? 0.2, 0.5); const D = this.dawn;
    this.harbour.setDawn(D); this.harbour.update(t); this.harbour.ferry.position.x = -58 + this.ferryAt * 96 + Math.min(t * 0.05, 4); const L = this.L, f = p => (this.at === p ? 1.35 : 0.9); L.sky.color.set('#7FA9D6').lerp(new THREE.Color('#D9C3A4'), D); L.sky.intensity = 1.0 + D * 1.2; L.sun.intensity = 3.4 * smooth(0.72, 1, D); L.hemi.intensity = 1.9 + D * 0.9;
    L.store.intensity = step(L.store.intensity, L.store.base * f('store'), 2); L.bridge.intensity = step(L.bridge.intensity, L.bridge.base * f('bridge'), 2); L.fridge.intensity = step(L.fridge.intensity, L.fridge.base * f('recipe'), 2);
    this.tower.update(dt); this.bridge.update(t, dt); this.relay.update(t, dt); this.reader.update(t, dt); this.fridge.update(t); this.register.update(t, dt); this.sphT += dt; this.sphereNow(false, dt);
    this.gt += dt; const rv = clamp01(this.gt / 1.8); if (rv !== this.rv || this.gk !== this.rk) { this.rv = rv; this.rk = this.gk; this.monitor.set({...this.g, series: (this.g.series || []), reveal: this.g.all ? 1 : easeInOut(rv)}); }
    if (this.montage != null) { this.montage += dt; const k = this.montage / 2.5; if (k >= 1) { this.montage = null; this.register.set({kind: 'plus', on: true}); this.reader.set({lit: this.state.lit || 0, strip: this.state.strip}); } else { const q = (k * 5) % 1; this.register.group.traverse(() => {}); L.fridge.intensity = L.fridge.base * (1 + 0.9 * Math.exp(-q * 5)); this.register.set({kind: 'plus', on: q > 0.12, instant: q < 0.12}); } }
    const p = this.motes.geometry.attributes.position; this.dust.forEach(([x, y, z, s], i) => p.setXYZ(i, x + Math.sin(t * 0.12 + s * 40) * 0.12, y + Math.sin(t * 0.09 + s * 70) * 0.09, z + Math.cos(t * 0.1 + s * 30) * 0.1)); p.needsUpdate = true;
    this.notice.position.x = 0.55 + (1 - easeInOut(this.noticeAt)) * 0.9; this.notice.visible = this.noticeAt > 0.01;
  }
}
export { INK };
