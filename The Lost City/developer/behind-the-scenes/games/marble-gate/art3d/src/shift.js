// The last shift: what the hall of signs shows once the keeper's seal has given way. Grover's machine wakes, its power runs
// down three old cables, and three field projectors behind the trestle raise the salvage workers of 2097. The same room then
// carries the rest of the story: the plaster copies turn over on their stands, the archive appears as shelves of light in the
// dark arch, a marble half dial with a bronze hand rises in front of it, and at the end of the passage waits the inner door.
// The page says which view it is in (state.shift.view); the camera glides there and the lights follow. The passage and the
// inner door belong to the hall as well: the crew walks up to them as soon as the terminal is awake (hall.js).
import * as THREE from 'three';
import { cloneTex, softSprite, canvasTexture, rng, smooth, easeInOut, easeOutCubic, clamp01 } from './core.js';
import { COPY, paintMark } from './hallart.js';
import { beamMaterial } from './holo.js';
import { buildWorker } from './workers.js';
import { buildDoorway, setDoorway, DOOR_W, DOOR_H } from './doorway.js';

export const CREW = ['arun', 'mira', 'sol'];
const X = {arun: -0.87, mira: 0, sol: 0.87}, Z = -0.62, CHIN = {arun: 1.47, mira: 1.4, sol: 1.44};
const TINT = {arun: '#92CFE6', mira: '#9DE0C1', sol: '#BDBBEE'}, LENS = 0.708;
export const DOORZ = -6.3;
const ZB = -2.66, DIAL = {z: ZB + 0.44, y: 0.93, r: 0.56};
const V = (x, y, z) => new THREE.Vector3(x, y, z), DEG = Math.PI / 180;
// The opening, in seconds: the terminal, the two copies, the light on the cables, the projectors, and the end. The page keeps
// the same times when it tells the story over stills (BEATS and END in src/shift.js).
export const OPENING = {beats: [0, 2.6, 5.2, 8.2, 10.4], copies: 5.2, cables: 8.2, fire: 10.3, step: 0.45, end: 13};
// The proof, in seconds: the figures stand up behind the copies, each throws the marks of its scan onto the stones as the crew has
// set them, the mark of the accused scanner goes over to the other end, and then the marks settle in the plaster or go out.
export const PROOF = {rise: 0.35, throw: {sol: 1.25, arun: 1.95, mira: 2.55}, slide: 3.35, tell: 4.35, end: 6.2};

export class LastShift {
  constructor(hall, marble, meander) {
    this.hall = hall; this.env = hall.env; this.t = 0; this.openT = null; this.dusk = 0;
    this.power = {arun: 0, mira: 0, sol: 0}; this.rise = {arun: 0, mira: 0, sol: 0}; this.act = {arun: 0, mira: 0, sol: 0};
    this.turn = {copyC: 0, copyD: 0}; this.needle = 0; this.chance = 0; this.dialUp = 0; this.shelfK = 0; this.bye = null; this.burst = 0; this.lit = 0; this.pulseT = null; this.doorOpen = 0; this.opening = false;
    this.glitch = 0; this.holoK = 0; this.proofT = null; this.proofId = 0; this.settled = 0; this.fell = 0;
    this.passK = 0; this.from = null;
    this.marble = marble; this.meander = meander; this.projectors(); this.buildDoor(marble);
  }
  get state() { return this.hall.state.shift || null; }
  get view() { const s = this.state; return !s ? null : s.view === 'opening' ? 'compare' : s.view; }

  // ---- Always in the room, cold until the last shift: three field projectors on tripods, and the cables that feed them ----
  projectors() {
    const env = this.env, scene = this.hall.scene;
    const steel = new THREE.MeshStandardMaterial({color: 0x4C565D, metalness: 1, roughness: 0.42, envMap: env, envMapIntensity: 0.9});
    const dark = new THREE.MeshStandardMaterial({color: 0x1B2126, metalness: 0.4, roughness: 0.6, envMap: env, envMapIntensity: 0.5});
    this.lens = {}; this.beams = {}; this.pulse = {};
    for (const who of CREW) {
      const g = new THREE.Group(); g.position.set(X[who], 0, Z); g.rotation.y = X[who] * 0.5;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.135, 0.085, 44), steel); body.position.y = 0.66;
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.01, 10, 52), steel); collar.rotation.x = Math.PI / 2; collar.position.y = 0.704;
      const lensMat = new THREE.MeshBasicMaterial({color: 0x10181D}), lens = new THREE.Mesh(new THREE.CircleGeometry(0.086, 44), lensMat); lens.rotation.x = -Math.PI / 2; lens.position.y = LENS;
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.15, 0.07), dark); pack.position.set(0, 0.5, 0);
      g.add(body, collar, lens, pack);
      for (let k = 0; k < 3; k++) {
        const a = k * Math.PI * 2 / 3 + Math.PI / 2, foot = V(Math.cos(a) * 0.25, 0.01, Math.sin(a) * 0.25), head = V(Math.cos(a) * 0.07, 0.63, Math.sin(a) * 0.07);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, foot.distanceTo(head), 10), steel);
        leg.position.copy(foot).add(head).multiplyScalar(0.5); leg.quaternion.setFromUnitVectors(V(0, 1, 0), head.clone().sub(foot).normalize()); g.add(leg);
      }
      g.traverse(o => { if (o.isMesh && o !== lens) o.castShadow = o.receiveShadow = true; });
      scene.add(g); this.lens[who] = lensMat;
      // the cable, slack on the floor, with a second skin that carries the light when the power runs
      const x = X[who], pts = [V(0.42, 0.014, -1.52), V(0.42 + (x - 0.42) * 0.22, 0.014, -1.3 + 0.1 * Math.sign(x + 0.1)), V(0.42 + (x - 0.42) * 0.66, 0.014, -1.02), V(x + 0.05, 0.014, -0.78), V(x, 0.05, Z), V(x, 0.42, Z)];
      const path = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.6);
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(path, 80, 0.011, 7), dark));
      const pm = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {uHead: {value: -1}, uKeep: {value: 0}, uCol: {value: new THREE.Color('#9FE6D2')}},
        vertexShader: 'varying float vU; void main(){ vU = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform float uHead, uKeep; uniform vec3 uCol; varying float vU; void main(){ float d = uHead - vU; float a = step(0.0, d) * (exp(-d * 9.0) * 2.6 + uKeep); gl_FragColor = vec4(uCol * a, 1.0); }'});
      const glow = new THREE.Mesh(new THREE.TubeGeometry(path, 80, 0.0135, 7), pm); glow.visible = false; scene.add(glow); this.pulse[who] = {mesh: glow, u: pm.uniforms};
    }
  }

  // ---- Built the first time the last shift is seen ----
  build() {
    if (this.built) return; this.built = true;
    const scene = this.hall.scene, env = this.env, marble = this.marble;
    this.workers = {};
    for (const who of CREW) {
      const w = buildWorker(who, TINT[who]); w.group.position.set(X[who], CHIN[who], Z); w.group.traverse(o => o.layers.set(1)); w.group.visible = false; scene.add(w.group); this.workers[who] = w;
      for (const m of w.mats) m.uniforms.uFade.value.set(CHIN[who] - 0.15, CHIN[who] - 0.02);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.085, 1.26, 60, 1, true), beamMaterial(TINT[who])); beam.geometry.translate(0, 0.63, 0); beam.position.set(X[who], LENS + 0.004, Z); beam.visible = false; scene.add(beam); this.beams[who] = beam;
    }
    // sparks climbing the beams, and plaster dust sifting down where Sol stands
    const r = rng(41), N = 210; this.motes = Array.from({length: N}, (_, i) => ({who: CREW[i % 3], f: r(), a: r() * 6.283, r: Math.sqrt(r()), s: r(), dust: i % 3 === 2 && i % 2 === 1}));
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); mg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    this.motePts = new THREE.Points(mg, new THREE.PointsMaterial({map: softSprite(), size: 0.013, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); this.motePts.frustumCulled = false; scene.add(this.motePts);
    this.buildShelves(); this.buildDial(marble);
    // clicking a hologram picks that scan
    this.hits = CREW.map(who => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.62), new THREE.MeshBasicMaterial({visible: false})); m.position.set(X[who], CHIN[who] + 0.02, Z); m.userData.key = who; scene.add(m); return m; });
    scene.updateMatrixWorld(true);
  }

  // The marks of the three scans, one sign of light for each, and the light that carries it from the figure to the stone. They lie
  // on the plaster but do not turn with it, since a scan shows the stone from the front whichever way the copy stands.
  buildMarks(marks) {
    if (this.marks) return; const glyphs = this.hall.data && this.hall.data.archive && this.hall.data.archive.glyphs; if (!glyphs) return;
    const m = COPY.margin, w = (20 + 2 * m) * COPY.unit, h = (26 + 2 * m) * COPY.unit, rows = this.hall.data.archive.rows, tex = {};
    this.marks = marks.map(({who, stone, sign}) => {
      const c = this.hall.copies['copy' + stone], n = rows['ABCD'.indexOf(stone)].length, pitch = 20 * COPY.unit + COPY.gap;
      const mat = new THREE.MeshBasicMaterial({map: tex[sign] || (tex[sign] = canvasTexture(paintMark(glyphs, sign), true)), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, color: 0x000000});
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); plane.position.set(0, c.h / 2 + 0.03 - c.h * COPY.drop, 0.0285); plane.visible = false; plane.renderOrder = 3; c.slab.parent.add(plane);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0.5, 0, 0, 1, 1, 1]), 2));
      const ray = new THREE.Mesh(geo, new THREE.ShaderMaterial({transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: {uCol: {value: new THREE.Color(TINT[who])}, uK: {value: 0}, uHead: {value: 0}, uTime: {value: 0}},
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform vec3 uCol; uniform float uK, uHead, uTime; varying vec2 vUv; void main(){ float u = vUv.y, x = u > 0.001 ? (vUv.x - 0.5) / u + 0.5 : 0.5; float edge = smoothstep(0.0, 0.16, x) * smoothstep(1.0, 0.84, x); float s = 0.86 + 0.14 * sin(x * 34.0 + uTime * 1.7); gl_FragColor = vec4(uCol * uK * edge * s * step(u, uHead) * (0.1 + 0.3 * smoothstep(0.0, 0.25, u)) * (1.0 - 0.62 * u), 1.0); }'}));
      ray.frustumCulled = false; ray.visible = false; ray.renderOrder = 4; this.hall.scene.add(ray);
      return {who, stone, sign, plane, ray, tint: new THREE.Color(TINT[who]), at: i => (i - (n - 1) / 2) * pitch, half: 10 * COPY.unit};
    });
  }
  // Where every mark lies and how bright it is, at this moment of the proof or once it is over.
  throwMarks(t, dt, step) {
    const s = this.state, T = this.proofT, on = T != null, held = s && s.fixed && this.view === 'restore' ? 1 : 0; this.settled = step(this.settled, held, 1.6); if (!held && this.settled < 0.01) this.settled = 0;
    if (!this.marks || !(on || this.settled) || !s || !s.marks) { if (this.marks) for (const m of this.marks) m.plane.visible = m.ray.visible = false; return; }
    const right = on ? s.proof && s.proof.right : true, gold = this.gold || (this.gold = new THREE.Color('#FFCF86')), v = this.v3 || (this.v3 = V(0, 0, 0));
    this.marks.forEach((m, i) => {
      const spec = s.marks[i], t0 = PROOF.throw[m.who], up = on ? smooth(t0, t0 + 0.5, T) : 1, over = on ? easeInOut(clamp01((T - PROOF.slide) / 0.8)) : 1;
      const x = m.at(spec.from) + (m.at(spec.at) - m.at(spec.from)) * over, told = on ? smooth(PROOF.tell, PROOF.tell + 0.6, T) : 1;
      // two scans may mark the same sign, so that one lies on the other and both together must not be too bright
      let k = 1.05 * up, c = m.tint;
      if (on && right) { k *= 1 + 0.55 * Math.sin(told * Math.PI); c = this.mix || (this.mix = new THREE.Color()); c.copy(m.tint).lerp(gold, told); }
      else if (on) k *= T < PROOF.tell ? 1 : (0.45 + 0.55 * Math.abs(Math.cos((T - PROOF.tell) * Math.PI * 1.25))) * (1 - smooth(PROOF.tell + 0.75, PROOF.tell + 1.35, T));
      else { k = 0.6 * this.settled; c = gold; }
      if (!on && i > 0 && s.marks.slice(0, i).some(y => y.stone === spec.stone && y.at === spec.at)) k = 0;
      m.plane.position.x = x; m.plane.visible = k > 0.004; m.plane.material.color.copy(c).multiplyScalar(k);
      const beam = on ? up * (right ? 1 - told : 1 - smooth(PROOF.tell + 0.3, PROOF.tell + 0.9, T)) * this.power[m.who] : 0; m.ray.visible = beam > 0.004;
      if (m.ray.visible) {
        const P = m.ray.geometry.attributes.position, z = m.plane.position.z, y = m.plane.position.y; P.setXYZ(0, X[m.who], CHIN[m.who] - 0.1, Z + 0.06);
        for (const [j, e] of [[1, -1], [2, 1]]) { v.set(x + e * m.half * 1.25, y, z); m.plane.parent.localToWorld(v); P.setXYZ(j, v.x, v.y, v.z); }
        P.needsUpdate = true; const u = m.ray.material.uniforms; u.uK.value = beam; u.uTime.value = t; u.uHead.value = smooth(t0 - 0.35, t0 + 0.15, T) * 1.02;
      }
    });
  }

  // Everything the opening needs, built and compiled ahead of it in an idle moment.
  warmUp(renderer, camera) {
    if (this.warm) return; this.warm = true;
    const go = () => { try { this.build(); const rt = new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType}), was = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.compile(this.hall.scene, camera); renderer.setRenderTarget(was); rt.dispose(); } catch (e) { /* it is then built when it is first seen */ } };
    if (window.requestIdleCallback) window.requestIdleCallback(go, {timeout: 3000}); else setTimeout(go, 200);
  }

  // The archive as the machine sees it: thousands of shelves for each one drawn, and one of them is the maker's.
  buildShelves() {
    // spots: x, foot, z, side (-1 left wall, 1 right wall, 0 the far end), width, height. The boards come first, then the
    // records standing on them, close together and of every height, down both sides of the passage and across its end.
    const boards = [], books = [], r = rng(19), ROWS = 10, foot = k => 0.3 + k * 0.32;
    for (let k = 0; k <= ROWS; k++) { for (const s of [-1, 1]) boards.push([s * 0.67, foot(k), -4.6, s, 3.4, 0.008]); boards.push([0, foot(k), -6.28, 0, 1.34, 0.008]); }
    for (let k = 0; k < ROWS; k++) {
      for (const s of [-1, 1]) for (let z = -2.94; z > -6.24;) { const w = 0.034 + r() * 0.03; books.push([s * 0.67, foot(k), z - w / 2, s, w, 0.15 + r() * 0.1]); z -= w + (r() < 0.07 ? 0.12 : 0.012); }
      for (let x = -0.64; x < 0.62;) { const w = 0.03 + r() * 0.024; books.push([x + w / 2, foot(k), -6.28, 0, w, 0.15 + r() * 0.1]); x += w + (r() < 0.07 ? 0.09 : 0.01); }
    }
    const spots = [...boards, ...books]; this.boards = boards.length;
    // the maker's record stands at the far end, a little to the right of the dial's upright mark
    this.mark = spots.reduce((best, p, i) => (i >= boards.length && p[3] === 0 && Math.hypot(p[0] - 0.2, p[1] - foot(5)) < Math.hypot(spots[best][0] - 0.2, spots[best][1] - foot(5)) ? i : best), boards.length);
    const plane = new THREE.PlaneGeometry(1, 1); plane.translate(0, 0.5, 0);
    const m = this.shelves = new THREE.InstancedMesh(plane, new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false}), spots.length);
    const o = new THREE.Object3D(), c0 = new THREE.Color(0, 0, 0); this.shelfTone = spots.map((p, i) => (i < boards.length ? 0.8 : 0.22 + 0.78 * r() ** 2));
    spots.forEach(([x, y, z, s, w, h], i) => { o.position.set(x, y, z); o.rotation.set(0, s ? -s * Math.PI / 2 : 0, 0); o.scale.set(w, h, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c0); });
    m.visible = false; m.frustumCulled = false; this.hall.scene.add(m);
    // the glow of that one record, which grows with the chance of drawing it
    const [mx, my, mz, , , mh] = spots[this.mark];
    this.flare = new THREE.Sprite(new THREE.SpriteMaterial({map: softSprite(), color: new THREE.Color('#FFCB72'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false})); this.flare.position.set(mx, my + mh / 2, mz + 0.05); this.flare.visible = false; this.hall.scene.add(this.flare);
  }

  // Grover's machine: a marble half dial on a stepped base, its marks and hand in bronze, upright marked in gold. The four glass
  // coils of its stabiliser stand beside it, two at each end, and the war broke the last of them.
  buildDial(marble) {
    const env = this.env, g = this.dial = new THREE.Group(), R = DIAL.r;
    const stone = (rep, off, tone = 0xE4E0D6) => new THREE.MeshStandardMaterial({map: cloneTex(marble, rep, off), color: tone, roughness: 0.38, envMap: env, envMapIntensity: 0.6});
    const bronze = new THREE.MeshStandardMaterial({color: 0xC79C66, metalness: 0.9, roughness: 0.36, envMap: env, envMapIntensity: 1.6, emissive: 0x3A2712, emissiveIntensity: 0.8});
    const cast = (m, x, y, z) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    cast(new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.1, 0.5), stone([0.86, 0.1])), 0, 0.05, 0);
    cast(new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.74, 0.36), stone([0.76, 0.4], [0.2, 0.3])), 0, 0.47, 0);
    cast(new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.07, 0.44), stone([0.86, 0.06], [0.1, 0.6])), 0, DIAL.y - 0.045, 0);
    const half = new THREE.Shape(); half.moveTo(-R, 0); half.lineTo(R, 0); half.absarc(0, 0, R, 0, Math.PI, false);
    const disc = new THREE.ExtrudeGeometry(half, {depth: 0.07, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 72});
    const dm = stone([0.9, 0.9], [0.45, 0.2]); dm.side = THREE.DoubleSide; cast(new THREE.Mesh(disc, dm), 0, DIAL.y, -0.035);
    const f = 0.052, inlay = (geo, m = bronze) => { const x = new THREE.Mesh(geo, m); x.position.set(0, DIAL.y, f); g.add(x); return x; };
    inlay(new THREE.TorusGeometry(R - 0.035, 0.005, 8, 96, Math.PI)); inlay(new THREE.TorusGeometry(R - 0.15, 0.003, 8, 96, Math.PI));
    this.upMat = new THREE.MeshBasicMaterial({color: 0x3a2f1c});
    // the first quarter of the circle, from rest to upright, is a fine line of gold in the inner ring
    const gold = new THREE.MeshStandardMaterial({color: 0xF0C878, metalness: 0.75, roughness: 0.3, envMap: env, envMapIntensity: 1.7, emissive: 0x6E4E1C, emissiveIntensity: 0.9});
    inlay(new THREE.TorusGeometry(R - 0.15, 0.0062, 8, 72, Math.PI / 2), gold);
    for (const a of [0, Math.PI / 2]) { const e = inlay(new THREE.BoxGeometry(0.036, 0.0075, 0.008), gold); e.position.set(Math.cos(a) * (R - 0.15), DIAL.y + Math.sin(a) * (R - 0.15), f + 0.001); e.rotation.z = a; }
    for (let d = 0; d <= 180; d += 5) {
      const big = d % 45 === 0, l = big ? 0.1 : d % 15 === 0 ? 0.07 : 0.035, r = R - 0.04 - l / 2, a = d * DEG, up = d === 90;
      const tick = new THREE.Mesh(new THREE.BoxGeometry(l, up ? 0.012 : big ? 0.009 : 0.005, 0.008), up ? this.upMat : bronze);
      tick.position.set(Math.cos(a) * r, DIAL.y + Math.sin(a) * r, f); tick.rotation.z = a; g.add(tick);
    }
    // a pointer above the rim marks upright
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.06, 4), this.upMat); tip.position.set(0, DIAL.y + R + 0.055, 0); tip.rotation.z = Math.PI; g.add(tip);
    this.arcMat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: {uA: {value: 0}, uK: {value: 0}, uCol: {value: new THREE.Color('#1F7564')}},
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uA, uK; uniform vec3 uCol; varying vec2 vP; void main(){ float a = atan(vP.y, vP.x); if (a > uA) discard; float r = length(vP); float e = smoothstep(0.372, 0.38, r); gl_FragColor = vec4(uCol, uK * (0.34 + 0.56 * e)); }'});
    const arc = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.395, 96, 1, 0, Math.PI), this.arcMat); arc.position.set(0, DIAL.y, f + 0.004); g.add(arc);
    const hs = new THREE.Shape(); hs.moveTo(-0.09, 0); hs.lineTo(0, 0.02); hs.lineTo(R - 0.1, 0.0045); hs.lineTo(R - 0.055, 0); hs.lineTo(R - 0.1, -0.0045); hs.lineTo(0, -0.02); hs.closePath();
    this.hand = new THREE.Group(); this.hand.position.set(0, DIAL.y, f + 0.016);
    const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(hs, {depth: 0.012, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2}), bronze); blade.castShadow = true;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.034, 32), bronze); hub.rotation.x = Math.PI / 2; hub.position.z = 0.012; hub.castShadow = true;
    this.hand.add(blade, hub); g.add(this.hand);
    this.buildCoils(g, bronze, cast);
    g.position.set(0, -1.8, DIAL.z); g.visible = false; this.hall.scene.add(g);
  }

  // One coil: a bronze foot and cap, a glass tube between them, and inside it a wire wound round a thread of light. The broken one
  // has lost its cap and the top of its tube, which lie on the marble in front of it, and what is left of its light is amber and will
  // not hold.
  buildCoils(g, bronze, cast) {
    const H = 0.3, R = 0.034, foot = DIAL.y - 0.01, wire = new THREE.MeshStandardMaterial({color: 0xB98A50, metalness: 0.9, roughness: 0.4, envMap: this.env, envMapIntensity: 1.5});
    const glass = new THREE.MeshStandardMaterial({color: 0xBFD8D4, metalness: 0, roughness: 0.08, envMap: this.env, envMapIntensity: 1.9, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide});
    const thin = glass.clone(); thin.opacity = 0.34;
    const light = () => new THREE.MeshBasicMaterial({color: 0x000000, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false});
    const helix = (h, n) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length: n * 10 + 1}, (_, i) => { const a = i / 10 * Math.PI * 2; return V(Math.cos(a) * R * 0.62, h * i / (n * 10), Math.sin(a) * R * 0.62); })), n * 22, 0.0028, 5);
    // the broken tube ends in one slanted break, high at the back and low in front, with a few teeth along it
    const jag = new THREE.CylinderGeometry(R, R, 0.15, 22, 1, true), P = jag.attributes.position, snapped = [];
    for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) { P.setY(i, 0.078 + 0.042 * Math.cos(i / 22 * Math.PI * 2 - 3.9) + [0, 0.009, 0.002, -0.006, 0.004, 0.013, 0.003, -0.004, -0.009, 0.002, 0.011][i % 23 % 11] * (i % 22 ? 1 : 0)); snapped.push(V(P.getX(i), P.getY(i), P.getZ(i))); }
    this.coils = [-0.792, -0.66, 0.66, 0.792].map((x, k) => {
      const z = 0.03;
      const broken = k === 2, core = light(), halo = new THREE.Sprite(new THREE.SpriteMaterial({map: softSprite(), color: 0x000000, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false})), h = broken ? 0.15 : H;
      cast(new THREE.Mesh(new THREE.CylinderGeometry(R + 0.008, R + 0.014, 0.034, 26), bronze), x, foot + 0.017, z);
      if (!broken) cast(new THREE.Mesh(new THREE.CylinderGeometry(R + 0.006, R + 0.008, 0.026, 26), bronze), x, foot + 0.034 + H + 0.013, z);
      const tube = new THREE.Mesh(broken ? jag : new THREE.CylinderGeometry(R, R, H, 26, 1, true), glass); tube.position.set(x, foot + 0.034 + h / 2, z); tube.renderOrder = 3; if (broken) tube.material = thin; g.add(tube);
      const wound = new THREE.Mesh(helix(broken ? 0.17 : H, broken ? 5 : 9), wire); wound.position.set(x, foot + 0.034, z); if (broken) { wound.rotation.z = -0.16; wound.position.x += 0.006; } g.add(wound);
      const thread = new THREE.Mesh(new THREE.CylinderGeometry(broken ? 0.0085 : 0.0065, broken ? 0.0085 : 0.0065, broken ? 0.1 : H - 0.02, 8), core); thread.position.set(x, foot + 0.034 + (broken ? 0.055 : H / 2), z); thread.renderOrder = broken ? 4 : 2; g.add(thread);
      halo.position.set(x, foot + 0.034 + (broken ? 0.05 : H / 2), z + 0.01); halo.scale.set(broken ? 0.2 : 0.12, broken ? 0.26 : H * 1.25, 1); g.add(halo);
      if (broken) {
        const edge = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(snapped, false, 'catmullrom', 0.12), 110, 0.0012, 5), new THREE.MeshBasicMaterial({color: 0xA9C4BE, transparent: true, opacity: 0.6})); edge.position.copy(tube.position); g.add(edge);
        const cap = cast(new THREE.Mesh(new THREE.CylinderGeometry(R + 0.006, R + 0.008, 0.026, 26), bronze), x + 0.062, foot + 0.02, 0.165); cap.rotation.set(0.16, 0, -0.13);
        const bit = new THREE.Shape(); bit.moveTo(0, 0); bit.lineTo(0.034, 0.006); bit.lineTo(0.012, 0.026); bit.closePath();
        [[-0.05, 0.14, 0.3], [-0.018, 0.176, 1.9], [0.004, 0.128, 3.6], [-0.085, 0.17, 4.7]].forEach(([dx, dz, a]) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(bit), glass); m.rotation.set(-Math.PI / 2 + 0.12, 0, a); m.position.set(x + dx, foot + 0.006, dz); g.add(m); });
      }
      return {broken, core, halo: halo.material};
    });
  }

  // The inner door at the end of the passage: marble leaves, a keypad in bronze, and five signs over the lintel.
  buildDoor(marble) {
    const env = this.env, g = this.door = new THREE.Group(), y = 0.012, wallMat = this.hall.mats.wall;
    this.leaves = buildDoorway(g, env, {x: 0, z: DOORZ, y, marble, meander: this.meander, dials: false}); setDoorway(this.leaves, 0, smooth);
    const end = new THREE.Shape(); end.moveTo(-0.715, 0); end.lineTo(0.715, 0); end.lineTo(0.715, 3.6); end.lineTo(-0.715, 3.6); end.closePath();
    const hole = new THREE.Path(); hole.moveTo(-DOOR_W / 2, 0); hole.lineTo(DOOR_W / 2, 0); hole.lineTo(DOOR_W / 2, DOOR_H); hole.lineTo(-DOOR_W / 2, DOOR_H); hole.closePath(); end.holes.push(hole);
    const wall = new THREE.Mesh(new THREE.ShapeGeometry(end), wallMat); wall.position.set(0, y, DOORZ - 0.005); wall.receiveShadow = true; g.add(wall);
    const len = DOORZ - ZB - 0.02;   // to just behind the end wall, so that no dark line shows in the corners
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(-len, 3.58), wallMat); w.rotation.y = -s * Math.PI / 2; w.position.set(s * 0.7145, 1.8, ZB + len / 2 + 0.01); w.receiveShadow = true; g.add(w); }
    const lid = new THREE.Mesh(new THREE.PlaneGeometry(1.42, -len), wallMat); lid.rotation.x = Math.PI / 2; lid.position.set(0, 3.585, ZB + len / 2); g.add(lid);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(1.42, -len), this.hall.mats.floor); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.018, ZB + len / 2); floor.receiveShadow = true; g.add(floor);
    this.signMat = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.48, envMap: env, envMapIntensity: 0.4, emissive: new THREE.Color('#F2C266'), emissiveIntensity: 0});
    const signs = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.42), this.signMat); signs.position.set(0, DOOR_H + 0.62, DOORZ + 0.02); g.add(signs);
    const bronze = new THREE.MeshStandardMaterial({color: 0xB48A58, metalness: 1, roughness: 0.36, envMap: env, envMapIntensity: 1.2}), key = new THREE.MeshStandardMaterial({color: 0x2C2219, roughness: 0.5, envMap: env});
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.21, 0.01), bronze); plate.position.set(DOOR_W / 2 + 0.085, 1.16, DOORZ + 0.186); g.add(plate);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.03, 0.01), key); k.position.set(DOOR_W / 2 + 0.085 + (c - 1) * 0.034, 1.22 - r * 0.042, DOORZ + 0.194); g.add(k); }
    this.beyond = new THREE.MeshBasicMaterial({color: 0x000000, fog: false}); const light = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.4), this.beyond); light.position.set(0, 1.1, DOORZ - 0.7); g.add(light);
    g.visible = false; this.hall.scene.add(g);
  }
  // called by the hall once its painter and fonts are ready
  paint(tex, paintLintel, glyphs, row, img) {
    if (this.painted || !row) return; this.painted = true;
    const p = paintLintel({glyphs, row, img}, 1.36, 0.42), m = this.signMat;
    m.map = tex(p.col, true); m.normalMap = tex(p.nrm, false); m.normalScale = new THREE.Vector2(1.4, 1.4); m.emissiveMap = tex(p.glow, true); m.needsUpdate = true;
  }

  // ---- State from the page ----
  setState(s, was, instant) {
    if (!s) { this.openT = null; return; }
    this.build();
    if (s.view === 'opening' && (!was || was.view !== 'opening')) { this.openT = s.reduced ? OPENING.end : 0; for (const w of CREW) { this.power[w] = this.rise[w] = 0; } const c = this.hall.cam; this.from = instant ? null : {pos: c.pos.clone(), look: c.look.clone(), fov: c.fov, off: [c.ox, c.oy]}; }
    if (s.view !== 'opening') this.openT = null;
    if (s.farewell && !(was && was.farewell)) this.bye = 0; else if (!s.farewell) this.bye = null;
    if (s.marks) this.buildMarks(s.marks);
    // a new proof begins; when the page has heard how it ended, the marks stay in the plaster or are gone
    if (s.proof && s.proof.id !== this.proofId) { this.proofId = s.proof.id; this.proofT = 0; this.told = false; } else if (!s.proof && this.proofT != null) { this.proofT = null; this.settled = s.fixed ? 1 : 0; }
    if (s.gone) this.bye = 99;
    if (s.view === 'opening' && !s.reduced) { if (instant) this.dusk = 0; } else if (instant || s.reduced) {
      this.dusk = 1; for (const w of CREW) this.rise[w] = 1;
      this.turn.copyC = s.flip && s.flip.c ? 1 : 0; this.turn.copyD = s.flip && s.flip.d ? 1 : 0; this.settled = s.fixed && s.view === 'restore' ? 1 : 0;
      this.dialUp = this.view === 'tune' ? 1 : 0; this.lit = s.lit ? 1 : 0;
    }
  }
  feed(o) { if (o.needle != null) this.needle = o.needle; if (o.chance != null) this.chance = o.chance; }
  cue(name) {
    if (name === 'skip' && this.openT != null) { this.openT = OPENING.end; this.dusk = 1; for (const w of CREW) this.rise[w] = this.power[w] = 1; this.hall.snap = true; }
    if (name === 'skip' && this.proofT != null) this.proofT = PROOF.end;
    if (name === 'pulse') this.pulseT = 0;
    if (name === 'open') this.opening = true;
  }
  get phase() { return this.openT != null && this.openT < OPENING.end ? 'opening' : this.proofT != null && this.proofT < PROOF.end ? 'proof' : 'rest'; }

  // the terminal's screen from close by, square on: k is the distance, 1 just fills the picture
  screenPose(k) { const a = this.hall.aspect || 2, term = this.hall.pieces.terminal, d = Math.max(1.02, 1.5 / a) / (2 * Math.tan(15 * DEG)); return {pos: term.centre.clone().addScaledVector(term.normal, d * k), look: term.centre.clone(), fov: 30, off: [0, 0.04]}; }

  // ---- Where the camera stands: a position, the point it looks at, the lens, and how far the picture is slid ----
  // foot is the share of the picture the page's cards cover from below, inset the share its text covers from the left.
  pose() {
    const a = this.hall.aspect || 2, foot = this.hall.foot || 0, inset = this.hall.inset || 0, back = (v, fov) => v / (2 * Math.tan(fov * DEG / 2));
    const compare = () => { const fov = 25, h = Math.max(2.62 / a, 0.56 / (1 - foot)); return {pos: V(0, 1.47, Z + back(h, fov)), look: V(0, 1.45, Z), fov, off: [0, foot / 2 - 0.062]}; };
    const copies = () => { const fov = 30, h = Math.max(2.86 / a, 0.66), d = back(h, fov), n = V(0, Math.sin(0.36), Math.cos(0.36)), c = V(0.04, 1.045, 0.36); return {pos: c.clone().addScaledVector(n, d), look: c, fov, off: [0, foot / 2]}; };
    if (this.openT != null && this.openT < OPENING.end) {
      // one unbroken move: it starts from wherever the camera stood, holds on the screen, pulls back to the two copies,
      // drops to the cables and follows their light up to the three figures
      const T = this.openT, O = OPENING, cables = {pos: V(-0.06, 1.7, 0.56), look: V(0.08, 0.2, -1.1), fov: a > 1.6 ? 44 : 58, off: [0, 0]};
      const mix = (p, q, k) => ({pos: p.pos.clone().lerp(q.pos, k), look: p.look.clone().lerp(q.look, k), fov: p.fov + (q.fov - p.fov) * k, off: [p.off[0] + (q.off[0] - p.off[0]) * k, p.off[1] + (q.off[1] - p.off[1]) * k]});
      const go = (t0, s) => easeInOut(clamp01((T - t0) / s)), screen = this.screenPose(1.1 - 0.12 * smooth(0, O.copies, T));
      if (T < O.copies) return this.from ? mix(this.from, screen, go(0, 1.3)) : screen;
      if (T < O.cables) return mix(screen, copies(), go(O.copies - 0.05, 1.9));
      if (T < O.fire) return mix(copies(), cables, go(O.cables, 1.7));
      return mix(cables, compare(), go(O.fire, O.end - O.fire));
    }
    switch (this.view) {
      // for the proof the camera steps back and down, so that the three figures stand over the two copies
      case 'restore': { if (this.phase !== 'proof' || this.proofT > PROOF.end - 0.5) return copies(); const fov = 30, h = Math.max(2.92 / a, 1.02), c = V(0.03, 1.27, 0.18); return {pos: c.clone().add(V(0, 0.2, back(h, fov))), look: c, fov, off: [0, 0]}; }
      case 'scan': { const wide = clamp01((a - 1.5) / 1.2); return {pos: V(-0.36, 1.52, 0.1 + 0.3 * (1 - wide)), look: V(0.12 * wide, 1.5, -2.4), fov: a > 1.6 ? 46 : 60, off: [0, foot / 2]}; }
      case 'tune': { const h = Math.max(1.42, 1.7 / a), fov = 38; return {pos: V(0, 1.42, DIAL.z + back(h, fov) + 0.05), look: V(0, 1.4, DIAL.z), fov, off: [0, foot / 2]}; }
      case 'record': { const fov = 30, h = Math.max(1.02, 1.5 / a); return {pos: V(0.52, 1.5, Z + back(h, fov)), look: V(0.52, 1.47, Z), fov, off: [a > 1.5 ? -0.06 : 0.1, foot / 2 - 0.02]}; }
      // the way to the inner door ends exactly where its own page begins: same place, same lens. Only the picture slides
      // aside there, to make room for the page's words
      case 'leave': case 'door': {
        if (this.opening) return {pos: V(0, 1.42, DOORZ + 1.35), look: V(0, 1.36, DOORZ - 1), fov: 50, off: [-inset / 2 * (1 - this.doorOpen), 0]};
        const d = 3.2, h = Math.max(2.94, 1.5 / (a * (1 - inset))); return {pos: V(0, 1.5, DOORZ + d), look: V(0, 1.49, DOORZ), fov: 2 * Math.atan(h / 2 / d) / DEG, off: [-inset / 2, 0]};
      }
      default: return compare();
    }
  }

  // Points the page pins its tabs to, and the planes a click can pick, for the view on show.
  // where the page hangs its labels: at the figures, and while the copies are being turned over their upper edges, clear of the signs
  anchors(out) {
    for (const who of CREW) out[who] = V(X[who], CHIN[who] - 0.12, Z);
    if (this.view === 'restore') for (const key of ['copyC', 'copyD']) { const c = this.hall.copies[key]; out[key] = c.slab.parent.localToWorld(V(0, c.h + 0.035, 0.02)); }
  }
  picks() { const v = this.view; return !this.built || this.phase !== 'rest' ? [] : v === 'compare' ? this.hits : v === 'restore' ? this.hall.hits.filter(h => h.userData.key === 'copyC' || h.userData.key === 'copyD') : []; }

  update(t, dt, snap) {
    const s = this.state, on = !!s, H = this.hall, L = H.lamps, step = (from, to, rate) => (snap ? to : from + (to - from) * clamp01(dt * rate));
    if (this.openT != null && this.openT < OPENING.end) { this.openT += dt; if (this.openT >= OPENING.end) H.snap = true; }
    const T = this.openT, opening = T != null && T < OPENING.end, v = this.view;
    if (this.proofT != null && this.proofT < PROOF.end) this.proofT += dt;
    const P = this.phase === 'proof' ? this.proofT : null, ok = !!(s && s.proof && s.proof.right);
    if (P != null && P > PROOF.tell && !this.told) { this.told = true; if (!ok) this.burst = 1; window.dispatchEvent(new CustomEvent('mg3d-proof')); }
    // the page puts one line of the story under each move of the opening
    const move = opening ? OPENING.beats.filter(b => T >= b).length - 1 : null; if (move !== this.move) { this.move = move; if (move) window.dispatchEvent(new CustomEvent('mg3d-beat', {detail: move})); }
    this.dusk = step(this.dusk, on && (!opening || T > OPENING.cables - 0.4) ? 1 : 0, 1.9);
    if (!on && this.dusk < 0.004) this.dusk = 0;
    const D = this.dusk;
    // the hall's daylight and conservation lamps go down as the machine takes the power
    const near = v === 'restore' || (opening && T > OPENING.copies && T < OPENING.cables) ? 1 : 0, door = v === 'door' || v === 'leave' ? 1 : 0;
    // how far into the passage the camera has come, and whether the crew has seen where it leads
    const inside = clamp01((ZB + 0.9 - H.cam.pos.z) / 1.2), seen = !!H.state.door;
    this.passK = step(this.passK, seen || door || v === 'record' ? 1 : 0, 0.9);
    // the lamp over the trestle goes down for the proof, and comes up again if every mark has found its sign
    this.near = step(this.near || 0, P == null ? near : P < PROOF.tell ? 0.42 : ok ? 1.05 : 0.12, P == null ? 2.5 : 3.2);
    this.hush = step(this.hush || 0, P != null ? 1 : 0, 2.6); H.papers.notebook.mat.color.setHex(0xD8D6D0).multiplyScalar(1 - 0.8 * this.hush);   // the notebook goes dark, and the line under the picture can be read
    L.sun.intensity = 150 - 141 * D; H.shaftMat.uniforms.uK.value = 0.06 - 0.05 * D; H.dustPts.material.opacity = 0.55 - 0.35 * D;
    for (const x of L.wash) x.intensity = 9 - 8.2 * D; L.hemi.intensity = (1.25 - 0.86 * D) * (1 - 0.5 * inside * (1 - D)); L.work.intensity = 2.6 + D * (-1.9 + 4.6 * this.near);
    // three lamps that light the way in are free now, and stand in for the glow of the holograms and the dial's lamp
    const lend = (lamp, home, to, k, col) => {
      if (D < 0.35) { lamp.position.copy(home.pos); lamp.color.copy(home.col); lamp.distance = home.dist; lamp.intensity = home.i * (1 - D / 0.35); }
      else { lamp.position.copy(to); lamp.color.set(col); lamp.distance = 2.9; lamp.intensity = k * clamp01((D - 0.35) / 0.4); }
    };
    const homes = this.homes || (this.homes = Object.fromEntries(['left', 'mid', 'right', 'key'].map(k => [k, {pos: L[k].position.clone(), col: L[k].color.clone(), dist: L[k].distance, i: L[k].intensity}])));
    CREW.forEach((who, i) => {
      const play = s && s.playing, fire = opening ? (T > OPENING.fire + i * OPENING.step ? 1 : 0) : P != null ? (P > PROOF.rise && (ok || P < PROOF.tell + 0.8) ? 1 : 0) : v === 'compare' ? (play && play !== who ? 0.4 : 1) : v === 'record' && who === 'sol' && this.bye !== 99 ? 1 : 0;
      this.power[who] = step(this.power[who], fire, fire > this.power[who] ? 5 : 3);
      if (this.power[who] < 0.004) this.power[who] = 0;
      this.rise[who] = fire ? Math.min(1, snap ? 1 : this.rise[who] + dt / 1.25) : this.power[who] ? this.rise[who] : 0;
      this.act[who] = step(this.act[who], play === who || (P != null && P > PROOF.throw[who] - 0.3 && P < PROOF.throw[who] + 0.6) ? 1 : 0, 2.6);
      const p = this.power[who], col = TINT[who];
      lend(L[['left', 'mid', 'right'][i]], homes[['left', 'mid', 'right'][i]], V(X[who], 1.34, Z + 0.24), 1.7 * p * (this.bye != null && this.bye < 90 ? 1 - 0.7 * smooth(2, 7.4, this.bye) : 1), col);
      this.lens[who].color.set(on && (p || D > 0.9) ? col : '#10181D').multiplyScalar(p ? 0.35 + 2.5 * p : on ? 0.22 : 1);
      const c = this.pulse[who]; c.mesh.visible = on; if (on) { const u = opening ? (T - OPENING.cables - 0.3 - i * 0.12) / 2.0 : 2; c.u.uHead.value = u <= 0 ? -1 : u * 1.05; c.u.uKeep.value = u > 1 ? 0.16 : 0.1; }
      if (this.built) this.worker(who, t, p, v);
    });
    if (D < 0.35) { L.key.position.copy(homes.key.pos); L.key.intensity = homes.key.i * (1 - D / 0.35); L.key.target.position.copy(L.keyAim); L.key.angle = 0.4; }
    else { L.key.position.set(-1.15, 3.1, -0.5); L.key.target.position.set(0, 1.15, DIAL.z); L.key.angle = 0.3; L.key.intensity = 34 * this.dialUp; }
    L.key.target.updateMatrixWorld();
    this.passage(t, dt, v, {on, door, seen, inside, step});
    if (!this.built) { this.holoK = 0; return; }
    const top = Math.max(...CREW.map(w => this.power[w])); this.holoK = top > 0 ? 1 : 0;
    // short bursts of interference: while a figure forms, every few seconds after that, and when the machine turns an account down
    this.burst = Math.max(0, this.burst - dt / 1.1);
    const cyc = t % 6.3, idle = cyc > 5.9 ? Math.sin((cyc - 5.9) / 0.4 * Math.PI) * 0.8 : 0;
    const form = opening ? Math.max(...CREW.map((w, i) => { const u = T - OPENING.fire - i * OPENING.step; return u > 0 && u < 1.3 ? 1 - u / 1.3 : 0; })) : 0;
    this.glitch = s && s.reduced ? 0.06 : 0.1 + 0.75 * form + idle + 0.85 * Math.sin(this.burst * Math.PI) + (this.bye != null && this.bye < 90 ? 0.35 * smooth(2.2, 4, this.bye) : 0);
    this.sparks(t, v); this.throwMarks(t, dt, step);
    // the copies: off the rest, over through the narrow edge, and down again
    for (const [key, k] of [['copyC', 'c'], ['copyD', 'd']]) {
      const want = s && s.flip && s.flip[k] ? 1 : 0, u = this.turn[key];
      this.turn[key] = snap ? want : u < want ? Math.min(want, u + dt / 0.72) : Math.max(want, u - dt / 0.72);
      const e = easeInOut(this.turn[key]), slab = H.copies[key].slab, h = H.copies[key].h; slab.rotation.y = e * Math.PI; slab.position.y = h / 2 + 0.03 + 0.1 * Math.sin(e * Math.PI); slab.position.z = 0.09 * Math.sin(e * Math.PI);
    }
    // shelves of light in the arch: read one at a time, or all at once with the right one rising out of them
    this.shelfK = step(this.shelfK, v === 'scan' || v === 'tune' ? 1 : 0, 1.8); this.shelves.visible = this.shelfK > 0.01;
    if (this.shelves.visible) {
      const c = this.col || (this.col = new THREE.Color()), n = this.shelves.count, at = this.boards + Math.floor(t * 8) % 420, ch = v === 'tune' ? this.chance : 0, rest = 1 - 0.93 * ch;
      for (let i = 0; i < n; i++) {
        const w = this.shelfTone[i] * (0.82 + 0.18 * Math.sin(t * 0.9 + i * 1.7));
        // the maker's record is one book among the others until a tested chance lifts it out of them, and only as far as that chance
        if (i === this.mark && v === 'tune') c.setRGB(0.24 * (1 - ch) * 0.45 + 5 * ch, 0.52 * (1 - ch) * 0.45 + 3.9 * ch, 0.5 * (1 - ch) * 0.45 + 2 * ch);
        else if (v === 'scan' && i === at) c.setRGB(0.85, 1.0, 0.95).multiplyScalar(2.6);
        else if (i < this.boards) c.setRGB(0.32, 0.6, 0.56).multiplyScalar(0.7 * (0.35 + 0.65 * rest));
        else c.setRGB(0.24, 0.52, 0.5).multiplyScalar(0.6 * w * (v === 'scan' && i < at ? 0.3 : 1) * rest);
        this.shelves.setColorAt(i, c.multiplyScalar(this.shelfK));
      }
      this.shelves.instanceColor.needsUpdate = true;
    }
    this.flare.visible = this.shelves.visible && v === 'tune' && this.chance > 0.01; this.flare.material.opacity = this.chance * this.shelfK; this.flare.scale.setScalar(0.12 + 0.83 * this.chance);
    this.dialUp = snap ? (v === 'tune' ? 1 : 0) : v === 'tune' ? Math.min(1, this.dialUp + dt / 1.9) : Math.max(0, this.dialUp - dt / 1.2);
    this.dial.visible = this.dialUp > 0; this.dial.position.y = -1.8 * (1 - easeOutCubic(this.dialUp)); this.dial.position.x = this.dialUp > 0 && this.dialUp < 1 ? Math.sin(t * 47) * 0.0016 : 0;
    this.hand.rotation.z = this.needle * DEG; this.arcMat.uniforms.uA.value = this.needle * DEG; this.arcMat.uniforms.uK.value = this.dialUp;
    this.upMat.color.set('#F0C46C').multiplyScalar(this.dialUp * (0.7 + 1.9 * this.chance));
    // three coils hold their light. In the broken one it comes and goes, never more than twice in a second, and with reduced motion it stays low
    const w = t % 5.3, dip = s && s.reduced ? 0.55 : 1 - 0.85 * Math.max(...[2.15, 3.8, 4.35].map(m => clamp01(1 - Math.abs(w - m) / 0.24)));
    for (const c of this.coils) { const k = this.dialUp * (c.broken ? 0.95 * dip : 0.93 + 0.07 * Math.sin(t * 1.7)); c.core.color.set(c.broken ? '#F0600C' : '#8FDCC8').multiplyScalar((c.broken ? 0.95 : 1.25) * k); c.halo.color.set(c.broken ? '#B8641C' : '#3E8E7E').multiplyScalar((c.broken ? 0.8 : 0.5) * k); }
  }

  // The passage and the inner door: dark until the terminal wakes, then lit by the signal behind the door, which beats at its
  // seam and floods the passage when the door opens. While the archive's shelves fill the passage, the door is out of sight.
  passage(t, dt, v, {on, door, seen, inside, step}) {
    // behind the three figures the door stands in the dark, so that its light never runs through a face
    const s = this.state, H = this.hall, L = H.lamps; this.backK = step(this.backK ?? 1, on && !door && v !== 'record' ? 0.12 : 1, 1.6); const k = this.passK * this.backK;
    this.door.visible = (door === 1 || v === 'record' || (seen && v !== 'scan' && v !== 'tune')) && this.shelfK < 0.4; H.deep.visible = !this.door.visible;
    if (this.pulseT != null) { this.pulseT += dt; if (this.pulseT > 3) this.pulseT = null; }
    const beat = door || (seen && !on) ? Math.exp(-((t / 3.4) % 1) * 3.4) : this.pulseT != null ? Math.exp(-this.pulseT * 1.7) * smooth(0, 0.12, this.pulseT) : 0;
    this.lit = step(this.lit, s && s.lit ? 1 : 0, 2.2);
    if (this.opening) this.doorOpen = Math.min(1, this.doorOpen + dt / 2.1); else this.doorOpen = 0;
    const open = easeInOut(this.doorOpen); setDoorway(this.leaves, open, smooth); this.leaves.seamMat.opacity = (0.35 + 0.65 * beat) * k * (1 - smooth(0, 0.15, open));
    this.signMat.emissiveIntensity = 2.4 * this.lit; this.beyond.color.set('#FFE3B0').multiplyScalar(0.6 + 3.2 * open);
    const showing = this.door.visible;
    L.far.color.set(showing ? (open > 0 || this.lit > 0.5 ? '#F0D4A0' : '#B4D6CF') : '#5E8E8A');
    if (showing) { L.far.position.set(0, 1.85, DOORZ + 1.25 - 0.9 * open); L.far.distance = 6; L.far.intensity = k * ((door ? 3 : on ? 0.8 : 1.5 + 1.2 * inside) + (on ? 3.4 : 1.4 + 1.1 * inside) * beat) + 5 * open; } else { L.far.position.set(0, 1.4, ZB - 3.2); L.far.distance = 4.5; L.far.intensity = 2.2 * (1 - 0.9 * this.shelfK); }
  }

  // One recorded worker, moved twelve times a second as the maker's hologram is, with a small gesture while its scan plays.
  worker(who, t, p, v) {
    const w = this.workers[who], tf = Math.floor(t * 12) / 12, chin = CHIN[who], s = this.state; w.group.visible = p > 0; this.beams[who].visible = p > 0; if (!p) return;
    const seed = X[who] * 7, a = this.act[who], bye = who === 'sol' && this.bye != null ? Math.min(this.bye, 7.5) : null;
    if (bye != null && this.bye < 90) this.bye += this.stepDt || 0;
    // Arun bends to the crack in the stone, Mira turns to the table, Sol looks up at the roof; at the end Sol looks for the lift
    const lift = bye != null ? smooth(0.4, 1.4, bye) : 0;
    const yaw = {arun: 0.2, mira: 0.05, sol: -0.2}[who] + (who === 'mira' ? -0.42 * a : who === 'arun' ? -0.16 * a : 0.14 * a) - 0.62 * lift, nod = {arun: 0.24, mira: 0.13, sol: -0.24}[who] * a;
    w.group.rotation.set(nod + Math.sin(tf * 1.3 + seed) * 0.014, yaw + Math.sin(tf * 0.37 + seed) * 0.06 + Math.sin(tf * 0.91 + seed) * 0.02, 0);
    w.group.position.y = chin + Math.sin(tf * 0.8 + seed) * 0.003;
    // flicker stays below three changes a second, to be safe for photosensitive players
    const flick = s && s.reduced ? 1 : (((t * 0.17 + seed) % 1) + 1) % 1 > 0.965 ? 0.62 : 0.95 + 0.05 * Math.sin(t * 5 + seed), r = easeOutCubic(this.rise[who]), k = flick * p * (1 + 0.22 * a);
    // the farewell thins from the shoulders upward
    const gone = bye != null ? smooth(2.2, 7.4, bye) : 0, fade = chin - 0.15 + 0.5 * gone;
    for (const m of w.mats) { const u = m.uniforms; u.uTime.value = tf + seed; u.uReveal.value = r >= 1 ? 10 : chin - 0.2 + 0.56 * r; u.uK.value = k; u.uGlitch.value = 1; u.uFade.value.set(fade, fade + 0.13 + 0.1 * gone); }
    const b = this.beams[who].material.uniforms; b.uTime.value = t; b.uK.value = 0.27 * p * (1 - 0.55 * gone);
    if (bye != null && this.bye >= 7.6) this.bye = 99;   // gone: the last of the light fades without the figure
  }

  sparks(t, v) {
    const P = this.motePts.geometry.attributes.position, C = this.motePts.geometry.attributes.color, col = this.moteCol || (this.moteCol = Object.fromEntries(CREW.map(w => [w, new THREE.Color(TINT[w])])));
    this.motePts.visible = this.holoK > 0 || (v === 'record' && this.bye != null);
    if (!this.motePts.visible) return;
    this.motes.forEach((m, i) => {
      const p = m.dust ? Math.max(this.power.sol, this.bye != null && v === 'record' ? 0.8 : 0) : this.power[m.who];
      if (m.dust) { // plaster dust from the roof, falling through Sol's light and still there when Sol is gone
        const f = (m.f + t * (0.03 + m.s * 0.04)) % 1, r = m.r * 0.36; P.setXYZ(i, X.sol + Math.cos(m.a + t * 0.1) * r, 2.05 - f * 1.3, Z + Math.sin(m.a) * r); const k = p * Math.sin(f * Math.PI) * 1.2; C.setXYZ(i, 0.95 * k, 0.9 * k, 0.8 * k); return; }
      const f = (m.f + t * (0.05 + m.s * 0.06)) % 1, a = m.a + t * 0.3, r = m.r * (0.08 + 0.2 * f), k = p * Math.sin(f * Math.PI) * (0.6 + 0.4 * Math.sin(t * 5 + m.s * 30)) * 1.5, c = col[m.who];
      P.setXYZ(i, X[m.who] + Math.cos(a) * r, LENS + f * 1.15, Z + Math.sin(a) * r); C.setXYZ(i, c.r * k, c.g * k, c.b * k);
    });
    P.needsUpdate = C.needsUpdate = true;
  }
}
