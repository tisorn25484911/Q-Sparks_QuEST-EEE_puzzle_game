// The first ferry: an open stern deck under a lamp, the rail, the seat with the sample carrier, and Nok looking at the water.
// The horizon stays level. Views: call (Nok beside the carrier), label (the hand that writes the count), dock (the pier).
import * as THREE from 'three';
import { envFromPanels, softSprite, clamp01, easeInOut, smooth } from './core.js';
import { Harbour } from './harbour.js';
import { materials, rbox, rod, cable, buildCarrier } from './instruments.js';
import { buildNok, writingHand, pencil, cloth, hand, POSE, NIB } from './people.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), SEAT = {x: 0.78, y: 0.46, z: 0.12};
const VIEWS = {call: {pos: [0.62, 1.5, 2.35], look: [0.24, 0.97, -0.5], w: 2.5, h: 1.72}, label: {pos: [0.66, 1.04, 0.74], look: [0.80, 0.585, 0.12], w: 0.56, h: 0.32}, dock: {pos: [0.75, 1.55, 2.5], look: [0.14, 1.1, -0.6], w: 2.8, h: 1.8}};
export class FerryScene {
  constructor(renderer) {
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#0a121a'); const env = envFromPanels(renderer, {room: 0x0b131b, floor: 0x0a1016, panels: [{pos: [0, 3, -7], size: [12, 3], lookAt: [0, 1, 0], color: '#5E82A6', intensity: 1.5}, {pos: [2, 1.4, -7], size: [6, 0.7], lookAt: [0, 1, 0], color: '#E8A062', intensity: 1.8}, {pos: [0.6, 5, 2.2], size: [1.6, 0.4], rot: [Math.PI / 2, 0, 0], color: '#FFE0B0', intensity: 7}]});
    this.camera = new THREE.PerspectiveCamera(32, 2, 0.03, 1800); this.stillTime = 2.5; this.state = {view: 'call', dawn: 0.45}; const M = materials(env);
    this.harbour = new Harbour({water: -3.6, far: 330, ferry: false}); s.add(this.harbour.group);
    // deck, rail, seat, a post with the lamp
    const deck = new THREE.MeshStandardMaterial({color: 0x35444c, roughness: 0.55, metalness: 0.1, envMap: env, envMapIntensity: 0.7}); s.add(rbox(6, 0.08, 4.2, 0.01, deck, [0, -0.04, 1.35])); for (let i = 0; i < 26; i++) s.add(rbox(0.006, 0.004, 4.1, 0.001, M.black, [-2.9 + i * 0.23, 0.001, 1.35]));
    const paint = new THREE.MeshStandardMaterial({color: 0xB9C3C4, roughness: 0.42, metalness: 0.1, envMap: env, envMapIntensity: 0.7}); for (const y of [1.02, 0.7, 0.38]) s.add(rod([-3, y, -0.62], [3, y, -0.62], y > 1 ? 0.026 : 0.014, paint, 20)); for (let i = 0; i < 6; i++) s.add(rod([-2.5 + i, 0, -0.62], [-2.5 + i, 1.02, -0.62], 0.02, paint, 18)); s.add(rbox(6, 0.12, 0.05, 0.01, paint, [0, 0.05, -0.62]));
    s.add(rbox(1.7, 0.045, 0.46, 0.014, M.wood, [SEAT.x + 0.35, SEAT.y - 0.0225, SEAT.z])); for (const x of [0.1, 1.95]) s.add(rbox(0.05, SEAT.y, 0.4, 0.008, M.dark, [x, SEAT.y / 2, SEAT.z]));
    s.add(rod([-1.7, 0, -0.5], [-1.7, 2.8, -0.5], 0.05, paint, 24), rod([2.35, 0, -0.5], [2.35, 2.8, -0.5], 0.05, paint, 24)); s.add(rbox(6, 0.1, 3.4, 0.02, paint, [0, 2.8, 1.1]), rbox(0.5, 0.05, 0.14, 0.012, M.dark, [0.75, 2.73, 0.75])); const tube = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.012, 0.09), new THREE.MeshBasicMaterial({color: new THREE.Color('#FFE2B4').multiplyScalar(1.6)})); tube.position.set(0.75, 2.7, 0.75); s.add(tube);
    const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.058, 16, 48), new THREE.MeshStandardMaterial({color: 0xB65A2E, roughness: 0.6, envMap: env, envMapIntensity: 0.4})); buoy.position.set(-1.05, 0.72, -0.53); s.add(buoy); for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.0605, 16, 8, 0.32), paint); b.position.copy(buoy.position); b.rotation.z = i * Math.PI / 2 + 0.6; s.add(b); }
    this.nok = buildNok(env); this.nok.position.set(-0.24, 0, -0.24); this.nok.rotation.y = -0.05; s.add(this.nok);
    const c = this.carrier = buildCarrier(M, env); c.group.position.set(SEAT.x, SEAT.y, SEAT.z); c.group.rotation.y = -0.12; s.add(c.group);
    const mats = {glove: new THREE.MeshPhysicalMaterial({color: 0x9a6a4a, roughness: 0.56, envMap: env, envMapIntensity: 0.4}), sleeve: cloth(0xA8792C, {rough: 0.74, coat: 0.08, bump: 0.9, sheen: 0.12})}; this.pen = writingHand(mats, pencil(0x24506b)); this.pen.visible = false; s.add(this.pen); this.hold = hand({...POSE.rest, mirror: true, elbow: [0.02, 0.04, 0.34]}, mats); this.hold.visible = false; s.add(this.hold);
    // lights
    this.hemi = new THREE.HemisphereLight('#6E93B4', '#1a2024', 1.0); s.add(this.hemi); const l = new THREE.SpotLight('#FFD9A2', 20, 7, 0.95, 0.9, 1.8); l.position.set(0.75, 2.68, 0.8); l.target.position.set(0.4, 0.4, 0); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0005; l.shadow.normalBias = 0.015; l.shadow.radius = 5; s.add(l, l.target); const k = this.key = new THREE.DirectionalLight('#FFB878', 0.5); k.position.set(3.0, 1.2, -8); s.add(k); const f = new THREE.DirectionalLight('#86A9C8', 0.7); f.position.set(-3, 2.5, 3.5); s.add(f);
    // the pier, for the arrival
    const pier = this.pier = new THREE.Group(); for (let i = 0; i < 9; i++) pier.add(rod([-12 + i * 3, -4, 0], [-12 + i * 3, 0.9, 0], 0.17, M.wood, 16)); pier.add(rbox(28, 0.3, 5, 0.02, M.wood, [0, 0.85, -2.2]), rbox(9, 2.7, 3, 0.05, new THREE.MeshStandardMaterial({color: 0x6f8791, roughness: 0.85}), [5, 2.3, -3.5]), rbox(9.8, 0.22, 3.9, 0.05, M.dark, [5, 3.74, -3.4])); for (let i = 0; i < 5; i++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.9), new THREE.MeshBasicMaterial({color: new THREE.Color('#E8A95C').multiplyScalar(0.55)})); const x = 1.8 + i * 1.6; w.position.set(x, 2.5, -1.98); pier.add(w, rbox(0.05, 0.98, 0.06, 0.01, M.white, [x, 2.5, -1.97]), rbox(0.94, 0.05, 0.06, 0.01, M.white, [x, 2.5, -1.97]), rbox(1.04, 0.08, 0.14, 0.01, M.white, [x, 2.0, -1.94]), rbox(1.0, 0.07, 0.08, 0.01, M.white, [x, 2.98, -1.96])); } for (const x of [-8, -1]) { pier.add(rod([x, 0.9, -0.6], [x, 3.8, -0.6], 0.05, M.dark)); const g = new THREE.Sprite(new THREE.SpriteMaterial({map: softSprite(), color: new THREE.Color('#FFD9A0').multiplyScalar(1.4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); g.position.set(x, 3.8, -0.5); g.scale.setScalar(1.6); pier.add(g); } s.add(pier); this.at = 'call'; this.move = 1; this.writeT = -1; this.setState({instant: true});
  }
  setState(s) {
    Object.assign(this.state, s); const S = this.state; if (s.view && s.view !== this.at) { this.at = s.view; this.t0 = this.t || 0; } this.carrier.write({words: S.words || '', k: S.words && s.instant && S.reduced ? 1 : this.writeK ?? 0}); this.harbour.setDawn(S.dawn ?? 0.45); this.key.intensity = 0.5 + 2.2 * (S.dawn ?? 0.45); this.hemi.intensity = 0.9 + 0.6 * (S.dawn ?? 0.45); this.pier.visible = this.at === 'dock';
  }
  enter() { this.t0 = 0; }
  cue(n) { if (n === 'write') { this.writeT = 0; } }
  resize(w, h, inset) { this.size = [w, h]; this.inset = inset || 0; this.camera.aspect = w / h; this.frame(); }
  frame() {
    if (!this.size) return; const o = this.over || VIEWS[this.at], cam = this.camera, [w, h] = this.size, a = w * Math.max(0.35, 1 - this.inset) / h, t = this.t || 0, p = V(...o.pos), q = V(...o.look), d = p.distanceTo(q); p.x += Math.sin(t * 0.4) * 0.008; cam.position.copy(p); cam.lookAt(q); cam.rotation.z = 0; if (o.fov) cam.fov = o.fov; else cam.fov = Math.min(60, 2 * Math.atan(Math.max(o.h / 2, o.w / 2 / a) / d) * 180 / Math.PI);
    if (this.inset && !this.over) cam.setViewOffset(w, h, -w * this.inset / 2, 0, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix();
  }
  update(t, dt) {
    this.t = t; this.harbour.update(t); this.harbour.group.position.y = 0.05 * Math.sin(t * 0.62) - 0.02 * Math.sin(t * 0.37); const N = this.nok; N.head.rotation.set(0.02 * Math.sin(t * 0.7), -0.16 + 0.10 * Math.sin(t * 0.24) + (this.look || 0), 0.01 * Math.sin(t * 0.5)); N.rotation.z = 0.006 * Math.sin(t * 0.62); N.position.y = 0.002 * Math.sin(t * 1.4);
    this.pier.position.set(0, -3.2, -9 - 7 * Math.exp(-(t - (this.t0 || 0)) * 0.35)); const c = this.carrier, on = this.at === 'label'; this.pen.visible = this.hold.visible = on; this.nok.visible = !on;
    if (on) { if (this.writeT >= 0) this.writeT += dt; const T = 3.4, k = clamp01((this.writeT - 0.7) / T); this.writeK = k; c.write({words: this.state.words || '29 of 35', k}); const m = c.label, at = V(-0.048 + 0.098 * k, 0, 0.0008); at.y = -0.014 + 0.0055 * Math.sin(k * 74) * (k > 0 && k < 1 ? 1 : 0); m.updateWorldMatrix(true, false); m.localToWorld(at); const lift = (1 - smooth(0.2, 0.7, this.writeT)) * 0.05 + smooth(T + 0.9, T + 1.7, this.writeT) * 0.07; this.pen.position.copy(at).add(V(lift * 0.4, lift, lift * 0.6)); this.pen.rotation.set(0, 0, 0); this.hold.position.set(SEAT.x - 0.155, SEAT.y + 0.142, SEAT.z + 0.035); this.hold.rotation.set(0.12, -0.42, 0.1); }
    this.frame();
  }
}
export { NIB, easeInOut };
