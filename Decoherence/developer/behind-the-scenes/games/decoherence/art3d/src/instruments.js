// The instruments in the harbour laboratory. Each builder returns a group and the functions that move it. They hold no rules:
// the page tells them what was measured, and they show it. The refrigerator and the phase bridge have files of their own.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { softSprite, clamp01, smooth, rng } from './core.js';
import { prop } from './models.js';
import { amberCrystal } from './crystal.js';
import { panel, plate, say, workstation, graph, FONT, INK } from './screens.js';
import { V, glowing, rbox, rod, cable, coax, turned, easeTo, face, words, flat, many, jacks, plugs, screws, corners, slots, moves } from './kit.js';
import { still } from './light.js';
import { screen, calm } from './stuff.js';

// a flat monitor. Its picture shines through dark glass
export function monitor(M, w, h, tex, gain, neck) {
  const g = new THREE.Group(), pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screen(M.env, tex, gain)); pic.position.z = 0.0066; g.add(rbox(w + 0.016, h + 0.016, 0.012, 0.005, M.black), rbox(w * 0.6, h * 0.5, 0.026, 0.012, M.anod, [0, 0, -0.016]), pic); pic.userData.thin = true;
  if (neck) g.add(rbox(0.052, neck + 0.05, 0.012, 0.005, M.dark, [0, -neck / 2 + 0.02, -0.034]), rbox(Math.min(0.27, w * 0.5), 0.008, 0.19, 0.004, M.dark, [0, -neck + 0.004, -0.012])); return {group: g, pic};
}

// ---------- the classical workstation: a desk and two monitors ----------
export function buildStation(M, message) {
  const g = new THREE.Group(), D = 0.7535; g.add(still(rbox(1.52, 0.022, 0.74, 0.006, M.pale, [0, D - 0.011, 0]), 190), rbox(1.516, 0.006, 0.736, 0.002, M.black, [0, D - 0.0245, 0]));
  for (const s of [-1, 1]) g.add(rbox(0.07, 0.026, 0.64, 0.01, M.black, [s * 0.56, 0.013, -0.01]), rbox(0.078, 0.42, 0.058, 0.006, M.black, [s * 0.56, 0.236, -0.04]), rbox(0.056, 0.32, 0.040, 0.004, M.anod, [s * 0.56, 0.58, -0.04]), rbox(0.06, 0.022, 0.6, 0.004, M.black, [s * 0.56, D - 0.038, -0.01])); g.add(rbox(1.08, 0.06, 0.03, 0.004, M.black, [0, D - 0.058, -0.04]));
  const main = panel(1024, 640, (c, w, h, s) => workstation(c, w, h, s), {args: [{grow: 1, warn: 1}]}), a = monitor(M, 0.70, 0.4375, main.tex, 1.25, 0.31), b = monitor(M, 0.36, 0.257, message, 1.0, 0.223); a.group.position.set(-0.16, 1.063, -0.1); b.group.position.set(0.47, 0.978, 0.03); b.group.rotation.y = -0.36; g.add(a.group, b.group);
  g.add(keyboard(M, [-0.16, D, 0.205])); const mouse = turned([[0, 0.019], [0.012, 0.0185], [0.023, 0.014], [0.028, 0.006], [0.0275, 0], [0, 0]], M.black, 28); mouse.scale.z = 1.7; mouse.position.set(0.16, D, 0.21); g.add(mouse);
  const pad = new THREE.Group(), sheets = prop('papers', {env: M.env, tint: {all: '#d6dadb'}}); sheets.position.set(0.45, 0, 0.175); pad.add(sheets); pad.position.set(-0.54, D + 0.0005, 0.175); pad.rotation.y = -0.62; g.add(pad); const cup = prop('cup', {make: () => M.white, lid: M.black}); cup.position.set(-0.62, D, -0.06); cup.scale.setScalar(0.74); g.add(cup); const phones = prop('phones', {make: () => M.black}); phones.position.set(0.47, D + 0.031, 0.245); phones.rotation.y = -0.5; g.add(phones);
  // the machine itself stands under the desk: a black box with one line of light
  g.add(still(rbox(0.21, 0.47, 0.48, 0.008, M.black, [0.36, 0.242, -0.03]), 60)); const line = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.33, 0.002), glowing('#BFE6EE', 1.5)); line.position.set(0.30, 0.26, 0.211); g.add(line);
  let key = ''; return {group: g, pic: b.pic, set(s) { const k = JSON.stringify(s); if (k !== key) { key = k; main.redraw(s); } }};
}
const KEY = new RoundedBoxGeometry(0.0162, 0.005, 0.0162, 2, 0.002);
export function keyboard(M, at) { const g = new THREE.Group(), L = []; g.add(rbox(0.306, 0.010, 0.112, 0.005, M.dark, [0, 0.005, 0])); for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) { if (r === 4 && c > 3 && c < 9) continue; L.push([-0.1365 + c * 0.0195 + (r % 2) * 0.002, 0.0118, -0.039 + r * 0.0195]); } g.add(many(KEY, M.black, L), rbox(0.094, 0.005, 0.0162, 0.002, M.black, [-0.0195, 0.0118, 0.039])); g.position.set(...at); return g; }

// The front of a server cabinet: a sheet full of holes, and behind it the small lights of the machines.
export function mesh(M, w, h, seed, lights = 60) {
  const W = 1024, H = Math.round(W * h / w), r = rng(seed), p = panel(W, H, c => { c.fillStyle = '#15191c'; c.fillRect(0, 0, W, H); const s = W / w * 0.0072; c.fillStyle = '#020303'; for (let y = 0, k = 0; y < H + s; y += s * 0.87, k++) for (let x = (k % 2) * s / 2; x < W + s; x += s) { c.beginPath(); c.arc(x, y, s * 0.36, 0, 7); c.fill(); } }), e = panel(W, H, c => { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); const s = W / w * 0.0072, C = ['#66D9C4', '#66D9C4', '#9FD0F0', '#9FD0F0', '#F0B45A']; for (let i = 0; i < lights; i++) { const row = Math.floor(r() * 9), y0 = H * (0.09 + row * 0.103), k = Math.round(y0 / (s * 0.87)), x = Math.round((0.05 + r() * 0.9) * W / s) * s + (k % 2) * s / 2, y = k * s * 0.87, q = c.createRadialGradient(x, y, 0, x, y, s * 1.9), col = C[Math.floor(r() * C.length)]; q.addColorStop(0, col); q.addColorStop(0.22, col); q.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 0.35 + r() * 0.65; c.fillStyle = q; c.fillRect(x - s * 2, y - s * 2, s * 4, s * 4); } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({map: p.tex, roughness: 0.55, envMap: M.env, emissive: 0xffffff, emissiveMap: e.tex, emissiveIntensity: 1.1})); m.receiveShadow = true; m.userData.thin = true; return m;
}

// The memory rack. Five glass channels stand in a cabinet whose top edge is the 16 GiB line, and a scale climbs the board behind
// them. A placed job is a pale outline; on a test the real memory rises, and what does not fit climbs out of the rack in amber.
export const GIB_M = 0.0242;
export function buildTower(M, env) {
  const g = new THREE.Group(), base = 0.42, X = i => (i - 2) * 0.142, H = 16 * GIB_M;
  g.add(still(rbox(0.90, base, 0.48, 0.008, M.black, [0, base / 2, 0]), 70)); const door = mesh(M, 0.82, 0.235, 5, 90); door.position.set(0, 0.150, 0.2415); g.add(door, rbox(0.012, 0.16, 0.012, 0.004, M.alu, [0.372, 0.15, 0.250]));
  for (const s of [-1, 1]) g.add(still(rbox(0.045, H, 0.40, 0.005, M.black, [s * 0.4275, base + H / 2, -0.02]), 60)); g.add(still(rbox(0.86, H, 0.03, 0.004, M.black, [0, base + H / 2, -0.205]), 60));
  // the top edge of the rack, with a thin line of light in it: sixteen, and no more
  g.add(rbox(0.90, 0.014, 0.026, 0.003, M.alu, [0, base + H + 0.004, 0.193])); for (const s of [-1, 1]) g.add(rbox(0.026, 0.014, 0.40, 0.003, M.alu, [s * 0.437, base + H + 0.004, -0.02])); const line = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.0036, 0.001), glowing('#F2B65C', 1.7)); line.position.set(0, base + H + 0.004, 0.2066); g.add(line);
  const T = 67 * GIB_M, sc = still(rbox(0.94, T + 0.03, 0.022, 0.003, M.satin, [0, base + T / 2, -0.240]), 60), scale = face(0.90, T, plateScale().tex, [0, base + T / 2, -0.2285], {clear: true}); scale.material.color.setScalar(0.78); scale.renderOrder = 1; g.add(sc, scale); for (const s of [-1, 1]) g.add(rbox(0.010, T + 0.034, 0.028, 0.003, M.alu, [s * 0.475, base + T / 2, -0.240])); g.add(rbox(0.96, 0.010, 0.028, 0.003, M.alu, [0, base + T + 0.018, -0.240]));
  g.add(words('Memory for the job', 0.046, [0, 0.306, 0.2415], {glow: 0.8}));
  const bars = [28, 29, 30, 31, 32].map((n, i) => {
    const b = moves(new THREE.Group()); b.position.set(X(i), base, 0.02); g.add(b); const tube = new THREE.Mesh(new THREE.BoxGeometry(0.1, H, 0.13), M.glass); tube.position.y = H / 2; tube.renderOrder = 4; b.add(tube);
    const mk = (col, k) => { const m = new THREE.Mesh(BAR, calm(new THREE.MeshStandardMaterial({color: 0x0a0f10, emissive: col, emissiveIntensity: k, roughness: 0.16, envMap: env, envMapIntensity: 0.8, transparent: true, opacity: 0.96}))); m.castShadow = false; return m; }, fit = mk('#7FE3D2', 0.72), over = mk('#F0A244', 0.85); b.add(fit, over);
    const edge = new THREE.Group(), T = 0.0030; for (const x of [-0.5, 0.5]) edge.add(at(new THREE.Mesh(BAR, PALE), x * 0.082, 0.5, 0.054, T, 1, T)); const lid = at(new THREE.Mesh(BAR, PALE), 0, 1, 0.054, 0.085, 1, T), low = at(new THREE.Mesh(BAR, PALE), 0, 0, 0.054, 0.085, 1, T); edge.add(lid, low); b.add(edge); b.add(words(String(n), 0.054, [0, -0.038, 0.2215], {weight: 660, glow: 0.95}));
    return {n, fit, over, edge, lid, low, T, guess: 0, real: 0, guessTo: 0, realTo: 0};
  });
  const put = (m, y, h) => { m.visible = h > 0.002; m.scale.set(0.082, Math.max(h, 0.001), 0.105); m.position.y = y + h / 2; };
  return {group: g, top: base + H,
    set({guess = {}, real = {}, instant}) { bars.forEach(b => { b.guessTo = guess[b.n] || 0; b.realTo = real[b.n] || 0; if (instant) { b.guess = b.guessTo; b.real = b.realTo; } }); },
    update(dt) { bars.forEach(b => { b.guess = easeTo(b.guess, b.guessTo, dt, 7); const gap = b.realTo - b.real, v = Math.min(Math.abs(gap), dt * (6 + b.realTo * 0.42)); b.real += Math.sign(gap) * v; const f = Math.min(b.real, 16) * GIB_M, o = Math.max(0, b.real - 16) * GIB_M; put(b.fit, 0.001, f); put(b.over, H, o); const q = b.guess * GIB_M; b.edge.visible = q > 0.003; b.edge.scale.y = Math.max(q, 0.001); for (const m of [b.lid, b.low]) m.scale.y = b.T / Math.max(q, 0.001); }); }};
}
const BAR = new THREE.BoxGeometry(1, 1, 1), PALE = glowing('#F1F6F2', 1.0), at = (m, x, y, z, a, b, c) => { m.position.set(x, y, z); m.scale.set(a, b, c); return m; };
const plateScale = () => panel(720, 1297, (c, w, h) => { const Y = v => h - v / 67 * h; for (let v = 0; v <= 64; v += 4) { const big = [16, 32, 64].includes(v), top = v === 16; c.fillStyle = top ? '#F2BC66' : big ? 'rgba(232,240,242,.92)' : 'rgba(232,240,242,.36)'; c.fillRect(0, Y(v) - (big ? 2.5 : 1.5), big ? w : 44, big ? 5 : 3); if (big) say(c, `${v} GiB`, 26, Y(v) + (v === 64 ? 78 : -24), 74, top ? '#F2BC66' : '#EAF0F1', {weight: 560}); } });

// ---------- the quantum simulator's electronics: forty small lamps, one for each qubit in the cold ----------
export function buildRegister(M) {
  const g = new THREE.Group(), W = 0.62, H = 1.62, Z = 0.2; g.add(still(rbox(W + 0.04, H, 0.42, 0.008, M.black, [0, H / 2, -0.012]), 70));
  // from the top: the name, the lamps behind dark glass, and two rows of microwave lines
  g.add(still(rbox(W - 0.03, 0.095, 0.012, 0.003, M.graphite, [0, 1.520, Z + 0.004]), 150), words('Quantum simulator', 0.050, [0, 1.520, Z + 0.0112], {glow: 0.85}), screws(M, corners(W - 0.055, 0.066, Z + 0.010, [0, 1.520])));
  g.add(still(rbox(W - 0.03, 0.60, 0.012, 0.003, M.satin, [0, 1.158, Z + 0.004]), 90), rbox(W - 0.03, 0.006, 0.018, 0.002, M.alu, [0, 1.461, Z + 0.006]), rbox(W - 0.03, 0.006, 0.018, 0.002, M.alu, [0, 0.855, Z + 0.006]));
  const J = [], P = [], led = []; [0.775, 0.665].forEach((y, k) => { g.add(still(rbox(W - 0.03, 0.098, 0.012, 0.003, M.graphite, [0, y, Z + 0.004]), 150), screws(M, corners(W - 0.055, 0.066, Z + 0.010, [0, y]))); for (let i = 0; i < 10; i++) { const x = -0.225 + i * 0.05; (k ? J : P).push([x, y + 0.012, Z + 0.010]); led.push([x, y - 0.026, Z + 0.0105]); } });
  g.add(jacks(M, J), plugs(M, P), many(new THREE.CircleGeometry(0.0028, 12), glowing('#8FE0D0', 1.1), led, null, false)); P.forEach(([x, y, z], i) => g.add(coax([[x, y, z + 0.012], [x, y, z + 0.046 + (i % 2) * 0.012], [x, y - 0.30 - i * 0.006, z + 0.046 + (i % 2) * 0.012], [x * 0.55 - 0.05, y - 0.50, z + 0.046 + (i % 2) * 0.012], [x * 0.55 - 0.05, y - 0.52, z - 0.02]], 0.0034, i % 3 ? M.dark : M.copper, 0.022, 6)));
  const door = mesh(M, W - 0.03, 0.50, 11, 70); door.position.set(0, 0.335, Z - 0.0005); g.add(door);
  const L = [], C = new THREE.Color(), N = 40; for (let i = 0; i < N; i++) L.push([-0.2275 + (i % 8) * 0.065, 1.383 - Math.floor(i / 8) * 0.1125, Z + 0.0112]);
  const cups = many(new THREE.RingGeometry(0.0195, 0.0222, 40), glowing('#5E7078', 0.32), L.map(p => [p[0], p[1], p[2] + 0.0004]), null, false), beads = many(new THREE.CircleGeometry(0.0168, 32), new THREE.MeshBasicMaterial(), L, null, false), glow = many(new THREE.CircleGeometry(0.052, 24), new THREE.MeshBasicMaterial({map: softSprite(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}), L.map(p => [p[0], p[1], p[2] + 0.006]), null, false); L.forEach((p, i) => { beads.setColorAt(i, C.set('#0B1114')); glow.setColorAt(i, C.set('#000')); }); g.add(moves(beads), cups, moves(glow));
  const HUE = {up: '#8CC4F0', plus: '#F2BE74', minus: '#B79BE8'}, lamp = new THREE.PointLight('#F2BE74', 0, 1.5, 2); lamp.position.set(0, 1.16, Z + 0.35); g.add(lamp); let kind = '', k = 0, to = 0;
  return {group: g, set(s) { if (s.kind !== kind && s.kind) kind = s.kind; to = s.on ? 1 : 0; if (s.instant) k = to; }, update(t, dt) { k += Math.sign(to - k) * Math.min(Math.abs(to - k), dt / 1.6); let sum = 0; const hue = HUE[kind] || HUE.plus; for (let i = 0; i < N; i++) { const b = Math.floor(i / 8), on = smooth(0, 0.16, k * 1.05 - b * 0.18 - (i % 8) * 0.008), br = 0.92 + 0.08 * Math.sin(t * 1.4 + i * 0.7); sum += on; beads.setColorAt(i, C.set('#0B1114').lerp(new THREE.Color(hue).multiplyScalar(1.7 * br), on)); glow.setColorAt(i, C.set(hue).multiplyScalar(0.22 * on * br)); } lamp.color.set(hue); lamp.intensity = sum / N * 0.5; beads.instanceColor.needsUpdate = glow.instanceColor.needsUpdate = true; }};
}

// ---------- the reconstruction: a glass sphere with an arrow in it ----------
// up is +y. The X axis runs to the right and a little towards the crew, the Y axis back and to the right.
const BX = V(0.94, 0, 0.34).normalize(), BY = V(0.42, 0, -0.91).normalize(), BZ = V(0, 1, 0);
export const bloch = (x, y, z) => V(0, 0, 0).addScaledVector(BX, x).addScaledVector(BY, y).addScaledVector(BZ, z);
export function buildSphere(M, env, caption) {
  const g = new THREE.Group(), R = 0.142, c = moves(new THREE.Group()); c.position.y = 0.262; g.add(c);
  g.add(rbox(0.30, 0.056, 0.21, 0.006, M.anod, [0, 0.028, 0]), turned([[0.092, 0.056], [0.092, 0.060], [0.089, 0.063], [0.052, 0.066], [0.040, 0.072], [0.036, 0.084], [0.036, 0.108], [0.040, 0.114], [0.058, 0.128], [0.063, 0.136], [0.061, 0.140], [0, 0.120]], M.steel, 72), words(caption || 'Average of many runs', 0.0262, [0, 0.029, 0.1058], {weight: 560, glow: 0.9}));
  const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 72, 48), calm(new THREE.MeshPhysicalMaterial({color: 0xCFE4EA, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.09, envMap: env, envMapIntensity: 1.5, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false}))); ball.renderOrder = 6; ball.userData.ghost = true; c.add(ball);
  // the edge of the glass, where one looks through more of it
  const rim = new THREE.Mesh(new THREE.SphereGeometry(R * 1.001, 72, 48), new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {c: {value: new THREE.Color('#9CC4D2')}}, vertexShader: 'varying float f; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); f = 1.0 - abs(dot(n, normalize(-p.xyz))); gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform vec3 c; varying float f; void main(){ gl_FragColor = vec4(c * (pow(f, 5.0) * 0.42 + pow(f, 2.0) * 0.030), 1.0); }'})); rim.renderOrder = 6; rim.userData.ghost = true; c.add(rim);
  const ring = (u, v, r, op) => { const p = Array.from({length: 97}, (_, i) => { const a = i / 96 * Math.PI * 2; return V(0, 0, 0).addScaledVector(u, Math.cos(a) * R * 0.985).addScaledVector(v, Math.sin(a) * R * 0.985); }), m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true), 120, r, 6, true), new THREE.MeshBasicMaterial({color: '#CDE6EA', transparent: true, opacity: op, depthWrite: false})); m.userData.ghost = true; c.add(m); }, stick = (a, op) => { const m = rod(a.clone().multiplyScalar(-R).toArray(), a.clone().multiplyScalar(R).toArray(), 0.0007, new THREE.MeshBasicMaterial({color: '#CDE6EA', transparent: true, opacity: op, depthWrite: false}), 6); m.castShadow = m.receiveShadow = false; m.userData.ghost = true; c.add(m); };
  ring(BX, BY, 0.0010, 0.62); ring(BX, BZ, 0.0007, 0.26); ring(BY, BZ, 0.0007, 0.18); for (const a of [BX, BY, BZ]) stick(a, 0.34);
  // the letters sit inside the glass, at the ends of the three lines, where nothing behind the sphere can be mistaken for them
  const letter = (s, p) => { const t = panel(Math.max(96, s.length * 54), 96, (k, w, h) => { k.lineJoin = 'round'; k.font = `640 74px ${FONT}`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.lineWidth = 14; k.strokeStyle = 'rgba(6,12,16,.85)'; k.strokeText(s, w / 2, h / 2); k.fillStyle = '#F2F6F6'; k.fillText(s, w / 2, h / 2); }), sp = new THREE.Sprite(new THREE.SpriteMaterial({map: t.tex, transparent: true, depthTest: false})); sp.scale.set(0.034 * t.canvas.width / 96, 0.034, 1); sp.position.copy(p); sp.renderOrder = 9; c.add(sp); };
  letter('X', BX.clone().multiplyScalar(R * 0.80).add(V(0, 0.017, 0))); letter('Y', BY.clone().multiplyScalar(R * 0.84).add(V(0, 0.017, 0))); letter('up', V(0.025, R * 0.80, 0));
  const arrow = (col, k, r) => { const a = new THREE.Group(), m = new THREE.MeshStandardMaterial({color: col, emissive: col, emissiveIntensity: k, roughness: 0.35, transparent: true}); const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 18), m), h = new THREE.Mesh(new THREE.ConeGeometry(r * 2.8, r * 7.2, 28), m); a.add(s, h); a.renderOrder = 7; c.add(a); return {a, m, to(v) { const l = v.length() * R * 0.97, d = l > 1e-4 ? v.clone().normalize() : V(0, 1, 0), hl = Math.min(r * 7.2, l * 0.6); a.visible = l > 0.004; h.scale.setScalar(hl / (r * 7.2)); s.scale.y = Math.max(l - hl, 1e-4); s.position.y = (l - hl) / 2; h.position.y = l - hl / 2; a.quaternion.setFromUnitVectors(V(0, 1, 0), d); }}; };
  const now = arrow('#F0A540', 0.95, 0.0070), old = arrow('#8FE0D0', 0.6, 0.0048); old.a.visible = false; const pin = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 20, 14), M.steel); c.add(pin);
  const cur = V(0, 1, 0), want = V(0, 1, 0); let ghost = null;
  return {group: g, centre: c, set(v, second, instant) { want.copy(v); if (instant) cur.copy(v); ghost = second || null; }, update(dt, hard) { if (hard) cur.copy(want); else { const a = cur.length(), b = want.length(), l = a + (b - a) * clamp01(dt * 5), d = cur.clone().normalize(), e = want.clone().normalize(); if (d.dot(e) < -0.999) d.addScaledVector(BY, 0.05).normalize(); const q = new THREE.Quaternion().setFromUnitVectors(d, e), id = new THREE.Quaternion().slerp(q, clamp01(dt * 4.5)); cur.copy(d.applyQuaternion(id)).multiplyScalar(l); } now.to(cur); if (ghost) old.to(ghost); else old.a.visible = false; }};
}

// ---------- the qubit monitor and the switch of the motor line ----------
export function buildMonitor(M) {
  const g = new THREE.Group(), t = new THREE.Group(), p = panel(1100, 700, (c, w, h, s) => graph(c, w, h, s), {args: [{series: []}]}), pic = new THREE.Mesh(new THREE.PlaneGeometry(0.532, 0.3385), screen(M.env, p.tex, 1.2)); t.position.set(0, 0.252, 0.03); t.rotation.x = -0.055; g.add(t); pic.position.set(0, 0.022, 0.0152); pic.userData.thin = true;
  t.add(rbox(0.60, 0.432, 0.028, 0.008, M.black), rbox(0.606, 0.438, 0.016, 0.006, M.dark, [0, 0, -0.007]), rbox(0.42, 0.28, 0.050, 0.016, M.anod, [0, 0, -0.034]), pic, words('Qubit monitor', 0.0285, [-0.2665, -0.184, 0.0150], {align: 'left', weight: 560, glow: 0.9}));
  const led = new THREE.Mesh(new THREE.CircleGeometry(0.0038, 20), glowing('#8FE0D0', 1.5)); led.position.set(0.255, -0.184, 0.0150); t.add(led);
  g.add(rbox(0.34, 0.012, 0.21, 0.005, M.dark, [0, 0.006, -0.01]), rbox(0.09, 0.26, 0.016, 0.006, M.dark, [0, 0.125, -0.052])); g.add(cable([[-0.12, 0.17, -0.05], [-0.16, 0.06, -0.09], [-0.24, 0.007, -0.16], [-0.42, 0.007, -0.27]], 0.0042, M.rubber), cable([[-0.08, 0.17, -0.05], [-0.09, 0.05, -0.10], [-0.14, 0.007, -0.18], [-0.30, 0.007, -0.30]], 0.0032, M.blue));
  let k = '';
  return {group: g, set(s) { const j = JSON.stringify(s); if (j !== k) { k = j; p.redraw(s); } }};
}
export function buildRelay(M) {
  const g = new THREE.Group(), W = 0.30, H = 0.30, Z = 0.052, mk = (s, c) => moves(words(s, 0.0325, [0, 0.040, Z + 0.0195], {color: c, weight: 660, glow: 1.15})), open = mk('BYPASS OPEN', '#F6C077'), shut = mk('BYPASS CLOSED', '#A5E6D6');
  g.add(rbox(W, H, 0.10, 0.008, M.graphite, [0, H / 2, 0]), rbox(W - 0.028, 0.168, 0.008, 0.004, M.black, [0, 0.166, Z - 0.002]), rbox(W - 0.028, 0.050, 0.012, 0.004, M.black, [0, 0.040, Z + 0.012]), words('Motor line', 0.0315, [0, 0.273, Z + 0.0005], {weight: 600, glow: 0.85}), open, shut);
  // two copper posts and the arm between them, under a clear lid
  const posts = [-1, 1].map(s => [s * 0.080, 0.158, Z + 0.004]); for (const [x, y, z] of posts) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.0155, 0.0155, 0.026, 36), M.copper), n = new THREE.Mesh(new THREE.CylinderGeometry(0.0098, 0.0098, 0.008, 6), M.steel); b.rotation.x = n.rotation.x = Math.PI / 2; b.position.set(x, y, z + 0.010); n.position.set(x, y, z + 0.040); b.castShadow = n.castShadow = true; g.add(b, n); }
  g.add(rbox(0.030, 0.062, 0.010, 0.002, M.brass, [-0.080, 0.118, Z + 0.006]), rbox(0.030, 0.062, 0.010, 0.002, M.brass, [0.080, 0.118, Z + 0.006]));
  const arm = moves(new THREE.Group()); arm.position.set(-0.080, 0.158, Z + 0.032); arm.add(rbox(0.186, 0.026, 0.008, 0.002, M.brass, [0.080, 0, 0]), rbox(0.050, 0.032, 0.020, 0.007, M.amber, [0.160, 0, 0.004])); g.add(arm);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(W - 0.020, 0.176, 0.062, 3, 0.008), M.glass); lid.position.set(0, 0.166, Z + 0.030); lid.renderOrder = 5; lid.userData.ghost = true; g.add(lid, screws(M, corners(W - 0.046, 0.150, Z + 0.058, [0, 0.166])));
  for (const s of [-1, 1]) g.add(cable([[s * 0.115, 0.012, 0.0], [s * 0.19, 0.012, -0.03], [s * 0.21, 0.010, -0.14], [s * 0.16, 0.010, -0.30]], 0.0068, s < 0 ? M.sleeve : M.amber, 40), rbox(0.024, 0.026, 0.026, 0.004, M.black, [s * 0.150, 0.014, 0]));
  let a = 0.44, to = 0.44; const show = c => { open.visible = !c; shut.visible = c; }; show(false);
  return {group: g, set(closed, instant) { to = closed ? 0 : 0.44; if (instant) a = to; show(closed); }, update(t, dt) { a = easeTo(a, to, dt, 13); arm.rotation.z = a; }};
}

// ---------- the archive: a reader on the bench, and the amber crystal that keeps the report ----------
export function buildReader(M, env) {
  const g = new THREE.Group(), C = [-0.095, 0, -0.012]; g.add(rbox(0.42, 0.040, 0.25, 0.0035, M.shell, [0, 0.0315, 0]), rbox(0.40, 0.012, 0.23, 0.002, M.black, [0, 0.006, 0]));
  const seat = turned([[0.0660, 0.0515], [0.0660, 0.0560], [0.0648, 0.0575], [0.0560, 0.0580], [0.0540, 0.0600], [0.0500, 0.0750], [0.0490, 0.0790], [0.0470, 0.0800], [0, 0.0800]], M.dark, 128), ringG = new THREE.Mesh(new THREE.TorusGeometry(0.0605, 0.0011, 10, 128), M.gold), socket = turned([[0.0385, 0.0795], [0.0300, 0.0826], [0.0268, 0.0870], [0.0282, 0.0930], [0.0292, 0.0962], [0.0278, 0.0976], [0.0262, 0.0968], [0.0215, 0.0850], [0.0190, 0.0805], [0, 0.0805]], M.gold, 128); ringG.rotation.x = Math.PI / 2; ringG.position.set(C[0], 0.0580, C[2]); seat.position.set(...C); socket.position.set(...C); g.add(seat, ringG, socket);
  const amber = amberCrystal(env), cry = moves(amber.mesh); cry.position.set(-0.095, 0.1405, -0.012); cry.rotation.y = 0.42; g.add(cry); const halo = new THREE.Sprite(new THREE.SpriteMaterial({map: softSprite(), color: 0x000000, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); halo.scale.setScalar(0.40); halo.position.copy(cry.position); g.add(halo); const lamp = new THREE.PointLight('#F2A03C', 0, 1.7, 1.8); lamp.position.set(-0.095, 0.17, 0.06); g.add(lamp);
  // the report on its strip, which slides in between two guides. The words start well to the right, because the camera sees the left guide standing in front of the strip
  const strip = panel(1200, 220, (c, w, h, t) => { c.fillStyle = '#E9ECEB'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(30,50,60,.25)'; c.lineWidth = 3; for (let x = 60; x < w; x += 60) { c.beginPath(); c.moveTo(x, h - 26); c.lineTo(x, h); c.stroke(); } if (t) { say(c, t[0], 236, 96, 80, '#141B21', {weight: 660}); say(c, t[1], 236, 176, 58, '#141B21', {weight: 560}); } }), slip = moves(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.0012, 0.053), [M.paper, M.paper, new THREE.MeshStandardMaterial({map: strip.tex, roughness: 0.95, color: 0xc9cccb, envMap: env}), M.paper, M.paper, M.paper])); slip.position.set(0.1, 0.0535, 0.04); slip.receiveShadow = true; g.add(slip); g.add(rbox(0.010, 0.012, 0.104, 0.002, M.steel, [0.202, 0.0575, 0.04]), rbox(0.010, 0.012, 0.104, 0.002, M.steel, [-0.002, 0.0575, 0.04]));
  g.add(flat(words('Archive', 0.030, [0, 0, 0], {weight: 600, color: '#15191C', lit: true}), [0.1, 0.0520, -0.066])); let k = 0, to = 0, sk = 0, sto = 0, txt = ''; const apply = () => { amber.light(230 * k); halo.material.color.set('#E8922E').multiplyScalar(0.10 * k); lamp.intensity = 0.05 + 0.42 * k; slip.position.x = 0.1 + (1 - sk) * 0.26; slip.visible = sk > 0.01; }; apply();
  return {group: g, crystal: cry, set(s) { to = s.lit ?? 0; sto = s.strip ? 1 : 0; const j = JSON.stringify(s.strip || ''); if (s.strip && j !== txt) { txt = j; strip.redraw(s.strip); } if (s.instant) { k = to; sk = sto; } }, update(t, dt) { k += Math.sign(to - k) * Math.min(Math.abs(to - k), dt * 0.55); sk += Math.sign(sto - sk) * Math.min(Math.abs(sto - sk), dt * 0.8); apply(); lamp.intensity *= 1 + 0.05 * Math.sin(t * 2.3); }};
}

// ---------- Nok's sample case and her notebook ----------
// The case is about thirty centimetres wide. Its lid opens on the hinge at the back.
export function buildCarrier(M, env) {
  const g = new THREE.Group(), lid = new THREE.Group(), latch = new THREE.Group(), S = 0.6; lid.position.set(0, 0.066 * S, -0.169 * S); g.add(lid);
  const box = prop('case', {env, shine: 0.9}, (p, s) => { s.scale.setScalar(S); s.updateMatrixWorld(true); if (p.medical_box_lid) { lid.updateMatrixWorld(true); lid.attach(p.medical_box_lid); } }); g.add(box);
  const label = panel(860, 400, (c, w, h, s = {}) => { c.fillStyle = '#ECEFED'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3F5C55'; c.lineWidth = 5; c.strokeRect(18, 18, w - 36, h - 36); say(c, 'R17', 58, 150, 118, '#1F2A2C', {weight: 680}); say(c, 'thin film', 330, 148, 66, '#4A5659', {weight: 460}); if (s.words) { c.save(); c.beginPath(); c.rect(0, 160, 50 + (w - 80) * (s.k ?? 1), 240); c.clip(); say(c, s.words, 62, 312, 140, '#1F315E', {font: '"Caveat", "Segoe Print", cursive', weight: 600}); c.restore(); } });
  const lb = face(0.15, 0.0698, label.tex, [0, 0.0197, 0.105], {lit: true}); lb.rotation.x = -Math.PI / 2; lid.add(lb, latch); let key = '';
  return {group: g, lid, latch, label: lb, top: 0.0585, write(s) { const k = JSON.stringify(s); if (k !== key) { key = k; label.redraw(s); } }};
}
// arrows 0..1 draws the two neighbours; the pencilled line is always there. The page lies on the right of the open binder.
const PAGE = {w: 0.1374, h: 0.1863};
export const LEAF = 0xACAEAA;      // white paper, a little under white, or the lamp above it would wash the pencil away
export function buildNotebook(M) {
  const g = new THREE.Group(), page = panel(900, 1220, (c, w, h, s = {}) => {
    c.fillStyle = '#ECEDE8'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(96,126,150,.2)'; c.lineWidth = 2; for (let x = 30; x < w; x += 48) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 30; y < h; y += 48) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    const W = s.words ?? 1, line = (t, y, a, b) => { const k = clamp01((W - a) / (b - a)); if (k <= 0) return; c.save(); c.beginPath(); c.rect(0, 0, 90 + 720 * k, h); c.clip(); say(c, t, 92, y, 112, '#33393F', {font: '"Caveat", cursive', weight: 600}); c.restore(); }; line('Ask what the', 190, 0, 0.5); line('neighbours do.', 312, 0.5, 1);
    const k = s.arrows ?? 1; c.strokeStyle = '#2F353B'; c.lineCap = c.lineJoin = 'round'; c.lineWidth = 15; const st = (a, pts) => { if (a <= 0) return; let L = 0; const seg = pts.slice(1).map((p, i) => { const l = Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]); L += l; return l; }); let left = L * Math.min(1, a); c.beginPath(); c.moveTo(...pts[0]); for (let i = 0; i < seg.length && left > 0; i++) { const u = Math.min(1, left / seg[i]); c.lineTo(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u); left -= seg[i]; } c.stroke(); };
    for (const q of ARROWS) st((k - q.from) / (q.to - q.from), q.pts); }, {args: [{}]});
  g.add(prop('notebook', {env: M.env, shine: 1})); const leaf = face(PAGE.w, PAGE.h, page.tex, [0.0697, 0.0144, 0.0005], {lit: true}); leaf.material.roughness = 0.95; leaf.material.color.set(LEAF); leaf.material.envMap = M.env; leaf.rotation.x = -Math.PI / 2; g.add(leaf); let key = '';
  return {group: g, leaf, set(s) { const k = JSON.stringify(s); if (k !== key) { key = k; page.redraw(s); } }, at(k) { const q = ARROWS.find(a => k <= a.to) || ARROWS[ARROWS.length - 1], u = clamp01((k - q.from) / (q.to - q.from)), n = q.pts.length - 1, i = Math.min(n - 1, Math.floor(u * n)), f = u * n - i, x = q.pts[i][0] + (q.pts[i + 1][0] - q.pts[i][0]) * f, y = q.pts[i][1] + (q.pts[i + 1][1] - q.pts[i][1]) * f; return {x: leaf.position.x + (x / 900 - 0.5) * PAGE.w, z: leaf.position.z + (y / 1220 - 0.5) * PAGE.h, up: k > q.to || k < q.from ? 1 : 0}; }};
}
const ARROWS = [{from: 0, to: 0.26, pts: [[310, 930], [313, 700], [310, 470]]}, {from: 0.31, to: 0.46, pts: [[226, 580], [310, 460], [396, 578]]}, {from: 0.54, to: 0.8, pts: [[610, 462], [613, 700], [610, 928]]}, {from: 0.85, to: 1, pts: [[526, 820], [610, 940], [696, 818]]}];
export { INK, plate, rbox, rod, cable, face, words };
export { materials } from './stuff.js';
export { buildFridge } from './fridge.js';
export { buildBridge } from './bridge.js';
