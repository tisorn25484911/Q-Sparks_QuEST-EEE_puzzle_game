// The harbour laboratory, one continuous room. The camera has a place to stand for every step of the game and walks between them.
// The opening view and the last run share the same place, so the story ends where it began.
//   back wall, left to right   memory rack, window over the harbour, the simulator's electronics under the clock, its closed refrigerator
//   right                      the phase bridge, turned towards the room
//   the bench in front         lamp, notebook, sample reader, glass sphere, qubit monitor, switch of the motor line
import * as THREE from 'three';
import { softSprite, rng, clamp01, easeInOut, smooth } from './core.js';
import { prop } from './models.js';
import { Harbour } from './harbour.js';
import { buildFace } from './people.js';
import { materials, buildStation, buildTower, buildFridge, buildRegister, buildSphere, bloch, buildBridge, buildMonitor, buildRelay, buildReader, buildNotebook } from './instruments.js';
import { V, rbox, rod, words, fuse } from './kit.js';
import { buildRoom, buildBench, buildLamp, WALL, TOP, BR } from './room.js';
import { G, unfold, baked, readLight, Probe, Mirror, forget, KEYS } from './light.js';
import { photo } from './models.js';
import { INK } from './screens.js';

const GOLD = new THREE.Color(3.1, 1.40, 0.42);   // the sun on the sill, seen from close by
const SUN = -0.2;   // the sun comes up in the left half of the window, seen from the desk
// pos: where the camera stands. look: what it looks at. w, h: how much of the room must be in view there, in metres.
export const PLACES = {
  desk: {pos: [0.06, 1.60, 3.3], look: [0.14, 1.17, -1.7], w: 5.3, h: 2.35, tall: {look: [0.05, 1.2, -1.7], w: 2.75}}, store: {pos: [-2.02, 1.42, 0.98], look: [-1.98, 1.14, -2.0], w: 2.2, h: 1.86}, recipe: {pos: [0.12, 1.32, 1.44], look: [0.93, 1.09, -0.5], w: 1.44, h: 0.84},
  bridge: {pos: [BR.x - 0.751 * BR.off, 1.25, BR.z + 0.66 * BR.off], look: [BR.x, 1.13, BR.z], w: 1.86, h: 1.12}, monitor: {pos: [1.30, 1.20, 1.78], look: [1.42, 0.985, 0.05], w: 1.52, h: 0.62}, reader: {pos: [-0.10, 1.05, 0.96], look: [0.24, 0.868, 0.17], w: 0.76, h: 0.36},
  front: {pos: [-0.62, 1.42, 1.95], look: [-0.74, 1.0, -1.7], w: 2.8, h: 2.9}, end: {pos: [0.44, 1.04, 0.92], look: [-0.10, 1.05, -1.2], w: 1.62, h: 1.74},   // the upright pictures of the first page and the last
  window: {pos: [-0.25, 1.4, -1.15], look: [-0.6, 1.43, WALL], w: 1.75, h: 0.82}, sill: {pos: [-0.80, 1.27, -2.40], look: [-0.60, 1.035, WALL + 0.06], w: 0.5, h: 0.22}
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

// How bright each kind of lamp is, seen directly: the long lamps, the lamp over the notebook, the sky before and after dawn.
const TUBE = new THREE.Color(0.86, 0.95, 1.0).multiplyScalar(42), WARM = new THREE.Color(1.0, 0.66, 0.36).multiplyScalar(15), SKY0 = new THREE.Color(0.10, 0.19, 0.36), SKY1 = new THREE.Color(1.10, 0.96, 0.98), RISE = new THREE.Color(1.0, 0.66, 0.38);

export class LabScene {
  constructor(renderer, o = {}) {
    this.renderer = renderer; const scene = this.scene = new THREE.Scene(); scene.background = new THREE.Color('#0A1218'); this.camera = new THREE.PerspectiveCamera(32, 2, 0.08, 1800); this.stillTime = 3; this.t = 0;
    // what small things see around them, from four points in the room
    const pr = this.probes = {room: new Probe(renderer, G.uBoxC.value.toArray(), 256), bench: new Probe(renderer, [0.72, 1.16, 0.70], 256), desk: new Probe(renderer, [-1.75, 1.30, -0.98], 256), wall: new Probe(renderer, [1.35, 1.36, -1.50], 256)};
    const M = this.M = materials(pr.bench.texture), D = materials(pr.desk.texture), F = materials(pr.wall.texture), env = this.env = pr.bench.texture; this.rig = {tubes: 1, lamp: 1, sky: 1};
    this.state = {place: 'desk', dawn: 0}; this.from = this.to = PLACES.desk; this.move = 1; this.phase = 'rest'; for (const k of KEYS) photo('light-' + k, [1, 1], {data: true});
    this.room = buildRoom(scene, F, {room: pr.room.texture}); this.mark = this.room.mark; this.clock = this.room.clock.group; this.seen = this.room.tube.color.clone();
    this.harbour = new Harbour({water: -8.5, env, far: 600, chop: 0.62}); scene.add(this.harbour.group); this.harbour.ferry.position.z = -190; this.harbour.setSun(SUN, 0.105);

    this.message = new Message(renderer, env);
    const st = this.station = buildStation(D, this.message.rt.texture); st.group.position.set(-1.40, 0, -1.72); st.group.rotation.y = 0.22; scene.add(st.group); const tw = this.tower = buildTower(D, D.env); tw.group.position.set(-2.68, 0, -2.48); tw.group.rotation.y = 0.24; scene.add(tw.group);
    const chair = prop('chair', {make: () => D.black}); chair.position.set(-0.62, 0, -0.98); chair.rotation.y = 2.5; scene.add(chair);
    const fr = this.fridge = buildFridge(F); fr.group.position.set(1.62, 0, -2.45); scene.add(fr.group); const rg = this.register = buildRegister(F); rg.group.position.set(0.76, 0, -2.84); scene.add(rg.group); const br = this.bridge = buildBridge(F); br.group.position.set(BR.x, 0, BR.z); br.group.rotation.y = BR.turn; scene.add(br.group);
    // the notice, on the beam of the refrigerator's frame
    const board = this.notice = new THREE.Group(); board.position.set(1.62, 1.818, -2.045); board.add(rbox(0.95, 0.170, 0.022, 0.004, F.black), rbox(0.03, 0.03, 0.04, 0.003, F.anod, [-0.40, -0.06, -0.02]), rbox(0.03, 0.03, 0.04, 0.003, F.anod, [0.40, -0.06, -0.02]), words('Cold stage off at 06:00', 0.0640, [-0.435, 0.030, 0.0115], {align: 'left', color: '#F6BE72', weight: 560, glow: 1.1}), words('Maintenance', 0.0430, [-0.435, -0.045, 0.0115], {align: 'left', color: '#C9D5DA', weight: 480, glow: 0.8})); scene.add(board);

    buildBench(scene, M); const put = (o, x, z, r = 0, y = TOP) => { const g = o.group || o; g.position.set(x, y, z); g.rotation.y = r; scene.add(g); return o; };
    this.reader = put(buildReader(M, env), 0.27, 0.16, -0.08); this.sphere = put(buildSphere(M, env), 0.88, 0.13, 0.02); this.monitor = put(buildMonitor(M), 1.42, 0.04, -0.05); this.relay = put(buildRelay(M), 1.98, 0.09, -0.2); this.notebook = put(buildNotebook(M), -0.46, 0.26, 0.10, TOP + 0.0022); this.notebook.set({arrows: 1, words: 1});
    this.lampModel = put(buildLamp(M), -0.42, -0.02); put(prop('pens', {env, hide: /pen_fancy|pencil/}), -0.83, 0.02, 0.4); put(prop('plant', {env}), 0.262, WALL - 0.10, 0.7, 1.02);
    // the light that was worked out beforehand is laid on everything that stands still, and then like is joined with like
    this.atlas = unfold(scene); for (const m of this.atlas.list) { const l = m.userData.look || {}; m.material = baked(m.material, l, pr.room.texture); } if (!o.trace) scene.traverse(q => { if (q.userData.fuse) fuse(q); });
    this.mirror = new Mirror(TOP); this.hide = []; scene.traverse(q => { if (q.isMesh && (q.userData.thin && q.isInstancedMesh || q.userData.look && q.userData.look.mirror)) this.hide.push(q); }); this.shapeLights(scene); this.reset();
  }
  // the clock on the wall keeps the game's time: 05:40 when the crew takes control, six when it runs out
  setClock() { this.room.clock.set(340 + 20 * clamp01(this.state.hour ?? 0)); }
  // The lamps that stand in for the long ones where small things are concerned: they give each its bright side and its shadow.
  shapeLights(scene) {
    const spot = (col, i, at, to, a, soft = 0.8, shadow = 0) => { const l = new THREE.SpotLight(col, i, 9, a, soft, 1.7); l.position.set(...at); l.target.position.set(...to); if (shadow) { l.castShadow = true; l.shadow.mapSize.set(shadow, shadow); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.012; l.shadow.camera.near = 0.05; l.shadow.radius = 6; } scene.add(l, l.target); l.base = i; return l; };
    this.L = {bench: spot('#E4F1FF', 7.4, [0.5, 2.34, 1.05], [0.62, TOP, 0.05], 0.98, 0.7, 2048), desk: spot('#E4F1FF', 6.6, [-1.9, 2.23, -0.90], [-2.0, 0.8, -2.0], 0.95, 0.8, 1024), wall: spot('#E4F1FF', 7.4, [1.75, 2.3, -0.95], [1.9, 1.0, -2.2], 1.0, 0.8, 1024), lamp: spot('#FFC080', 0.15, [-0.42, TOP + 0.30, 0.205], [-0.42, TOP, 0.22], 1.0, 0.9, 512)};
    const s = this.L.sun = new THREE.DirectionalLight('#FFB06A', 0); s.target.position.set(0.1, 0.7, 0); s.position.set(0.1 + Math.sin(SUN) * 10, 0.7 + 2.0, -Math.cos(SUN) * 10); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0008; s.shadow.normalBias = 0.02; Object.assign(s.shadow.camera, {left: -4, right: 4, top: 3, bottom: -3, near: 3, far: 16}); scene.add(s, s.target);
    const N = 140, p = new Float32Array(N * 3), r = rng(9); this.dust = Array.from({length: N}, () => [-1.6 + r() * 3.6, 0.8 + r() * 1.5, -2.6 + r() * 3.2, r()]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.motes = new THREE.Points(g, new THREE.PointsMaterial({map: softSprite(), size: 0.007, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#CFE2EE', opacity: 0.16})); this.motes.userData.ghost = true; scene.add(this.motes);
  }
  // How the morning changes the four kinds of light. D runs from 0 (05:40) to 1 (sunrise).
  light(D) {
    const up = smooth(0.80, 1, D), r = this.rig, low = 1 - 0.55 * up; G.uTubes.value.copy(TUBE).multiplyScalar(low * r.tubes); G.uLamp.value.copy(WARM).multiplyScalar((1 - 0.5 * up) * r.lamp); G.uSky.value.copy(SKY0).lerp(SKY1, Math.pow(D, 1.5)).multiplyScalar(r.sky); this.L.sun.intensity = 2.6 * up; G.uSunny.value.copy(RISE).multiplyScalar(this.L.sun.intensity);
    // the sun climbs over the lower bar of the window, and its light grows from the front of the sill along the pencil line
    G.uRise.value.set(WALL + 0.135 - 0.215 * (1 - (1 - up) * (1 - up)), 0.004 + 0.008 * (1 - up), 0, Math.tan(-SUN)); G.uGold.value.copy(GOLD).multiplyScalar(smooth(0, 0.22, up) * (0.16 + 0.84 * (this.near || 0)));
    for (const k of ['bench', 'desk', 'wall']) this.L[k].intensity = this.L[k].base * low * r.tubes; this.L.lamp.intensity = this.L.lamp.base * (1 - 0.5 * up) * r.lamp; this.room.tube.color.copy(this.seen).multiplyScalar(0.3 + 0.7 * low * r.tubes);
  }
  // everything that needs its programs before the room can be shown
  parts() { const m = this.message; return [{root: this.scene, scene: this.scene, camera: this.camera}, {root: m.scene, scene: m.scene, camera: m.cam}]; }
  // Called once, when every model stands in its place: the kept light is read, and the probes look round, by night and in the morning.
  async finish(r, rest) {
    this.kept = readLight(r); this.probes.room.begin(); if (rest) await rest(); const ghosts = []; this.scene.traverse(m => { if (m.userData.ghost && m.visible) { m.visible = false; ghosts.push(m); } }); this.scene.updateMatrixWorld(true);
    for (const day of [0, 1]) for (const k of ['room', 'desk', 'wall', 'bench']) { this.light(day); this.harbour.setDawn(day); this.room.tube.color.copy(G.uTubes.value); G.uMirrorOn.value = 0; r.shadowMap.autoUpdate = false; if (k === 'room') r.shadowMap.needsUpdate = true; this.probes[k].look(this.scene, day); if (!day) this.probes[k].mix(0); if (rest) await rest(); }
    const D0 = this.dawn || 0; ghosts.forEach(m => { m.visible = true; }); forget(); this.harbour.setDawn(D0); this.light(D0); this.see(D0); this.throwing = -1;
  }
  see(D) { const k = smooth(0.0, 1, D) * 0.35 + smooth(0.78, 1, D) * 0.65; for (const p of Object.values(this.probes)) p.mix(k); }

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

  resize(w, h, inset) { this.size = [w, h]; const px = this.renderer.getPixelRatio(); this.mirror.size(w * px, h * px); this.camera.aspect = w / h; this.inset = inset || 0; this.frame(); }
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
    if (this.kept !== false && !this.plain) this.mirror.render(r, this.scene, this.camera, this.hide);
  }
  update(t, dt) {
    this.t = t; if (this.move < 1) { this.move = Math.min(1, this.move + dt / this.travel); if (this.move === 1) this.phase = 'rest'; } this.frame(); this.near = 1 - smooth(0.9, 1.6, this.camera.position.distanceTo(this.room.mark));
    const step = (v, to, k) => v + (to - v) * clamp01(dt * k); this.dawn = step(this.dawn ?? 0, this.dawnTo ?? 0, 0.7); this.ferryAt = step(this.ferryAt ?? 0.2, this.ferryTo ?? 0.2, 0.5); const D = this.dawn;
    this.harbour.setDawn(D); this.harbour.update(t); this.harbour.ferry.position.x = -72 + this.ferryAt * 118 + Math.min(t * 0.05, 4); this.light(D); this.see(D); const L = this.L;
    this.iris = 1 - 0.62 * this.near * smooth(0.45, 0.8, D);      // close to the bright sill the picture stops down, as a camera would
   
    this.tower.update(dt); this.bridge.update(t, dt); this.relay.update(t, dt); this.reader.update(t, dt); this.fridge.update(t, dt); this.register.update(t, dt); this.sphT += dt; this.sphereNow(false, dt);
    this.gt += dt; const rv = clamp01(this.gt / 1.8); if (rv !== this.rv || this.gk !== this.rk) { this.rv = rv; this.rk = this.gk; this.monitor.set({...this.g, series: (this.g.series || []), reveal: this.g.all ? 1 : easeInOut(rv)}); }
    if (this.montage != null) { this.montage += dt; const k = this.montage / 2.5; if (k >= 1) { this.montage = null; this.register.set({kind: 'plus', on: true}); this.reader.set({lit: this.state.lit || 0, strip: this.state.strip}); } else { const q = (k * 5) % 1; L.wall.intensity *= 1 + 0.9 * Math.exp(-q * 5); this.register.set({kind: 'plus', on: q > 0.12, instant: q < 0.12}); } }
    const p = this.motes.geometry.attributes.position; this.dust.forEach(([x, y, z, s], i) => p.setXYZ(i, x + Math.sin(t * 0.12 + s * 40) * 0.12, y + Math.sin(t * 0.09 + s * 70) * 0.09, z + Math.cos(t * 0.1 + s * 30) * 0.1)); p.needsUpdate = true;
  }
}
export { INK };
