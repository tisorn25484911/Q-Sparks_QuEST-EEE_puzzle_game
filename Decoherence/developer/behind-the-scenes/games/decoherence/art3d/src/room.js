// The room around the instruments: a harbour laboratory built a few years ago. Cast concrete, one long window with a deep sill,
// a dark resin floor, and thin lines of light that hang from the ceiling. The formwork of the wall is laid out from the window.
import * as THREE from 'three';
import { rng, clamp01 } from './core.js';
import { prop, measured } from './models.js';
import { panel, say } from './screens.js';
import { V, glowing, face, rbox, rod, cable, coax, turned, many, words, flat, profile, across, moves, screws, corners } from './kit.js';
import { still } from './light.js';

export const WALL = -3.1, TOP = 0.76, HIGH = 2.9, WIN = {x0: -1.82, x1: 0.36, y0: 1.0, y1: 2.36}, BR = {x: 2.76, z: -1.34, turn: -0.85, off: 1.86};
const BN = [Math.sin(BR.turn), Math.cos(BR.turn)];      // which way the phase bridge looks
// The long lamps: middle, direction, half their length, width of the light. The tracer and the page read the same list.
export const TUBES = [
  {at: [0.45, 2.34, 0.86], to: [1, 0, 0], half: 1.70, w: 0.050}, {at: [-0.60, 2.18, -1.10], to: [1, 0, 0], half: 2.65, w: 0.048},
  {at: [BR.x + BN[0] * 0.80, 2.36, BR.z + BN[1] * 0.80], to: [Math.cos(BR.turn), 0, -Math.sin(BR.turn)], half: 0.85, w: 0.050}, {at: [0, HIGH - 0.035, WALL + 0.60], to: [1, 0, 0], half: 4.0, w: 0.110}
];
export const DESKLAMP = {at: [-0.42, 0.3045, 0.205], to: [1, 0, 0], half: 0.150, w: 0.020};      // height above the bench

// The line somebody drew on the sill to mark where the sun comes up: four strokes of a soft pencil over each other, and paint that shows through
function pencil(c, w, h) {
  const r = rng(23), lead = a => `rgba(38,42,47,${a})`; c.clearRect(0, 0, w, h); c.lineCap = 'round'; c.lineJoin = 'round';
  for (let k = 0; k < 4; k++) { let x = 36 + (r() - 0.5) * 7, a = r() * 6; for (let y = 26 + r() * 10; y < h - 26 - r() * 14; y += 9) { const n = x + (r() - 0.5) * 1.5 + 0.30; c.strokeStyle = lead(0.42 + 0.20 * Math.sin(y / 90 + a)); c.lineWidth = 4.8 + 1.8 * Math.sin(y / 130 + a); c.beginPath(); c.moveTo(x, y); c.lineTo(n, y + 9); c.stroke(); x = n; } }
  c.save(); c.translate(150, h * 0.80); c.rotate(-0.04); c.font = '600 172px Caveat, cursive'; c.fillStyle = lead(0.90); c.fillText('sunrise', 0, 0); c.restore();
  c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 26000; i++) { c.fillStyle = `rgba(0,0,0,${0.15 + 0.45 * r()})`; c.fillRect(r() * w, r() * h, 1 + r() * 1.6, 1 + r() * 1.6); } c.globalCompositeOperation = 'source-over';
}
export function buildRoom(scene, M, env) {
  const add = (...m) => { scene.add(...m); return m[0]; }, W = WIN, cx = (W.x0 + W.x1) / 2, w = W.x1 - W.x0, cy = (W.y0 + W.y1) / 2, h = W.y1 - W.y0, X = 4.1, F = 5.7, R = {};
  const sheet = (a, b, m, n, at, r, look) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(a, b), m), u = q.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * a, u.getY(i) * b); q.position.set(...at); q.rotation.set(...r); q.receiveShadow = true; q.userData.look = look || {}; return add(still(q, n)); }, mid = (WALL + F) / 2, deep = F - WALL;
  const cast = {cast: [W.x0, w / 2, 0, 0, W.y0, W.y1, HIGH]}, side = {cast: [WALL, w / 2, 0, 0, W.y0, W.y1, HIGH]};
  sheet(2 * X, deep, M.floor, 34, [0, 0, mid], [-Math.PI / 2, 0, 0], {floor: 1}); sheet(2 * X, deep, M.ceiling, 13, [0, HIGH, mid], [Math.PI / 2, 0, 0]); sheet(deep, HIGH, M.wall, 20, [-X, HIGH / 2, mid], [0, Math.PI / 2, 0], side); sheet(deep, HIGH, M.wall, 20, [X, HIGH / 2, mid], [0, -Math.PI / 2, 0], side); sheet(2 * X, HIGH, M.wall, 8, [0, HIGH / 2, F], [0, Math.PI, 0]);
  const s = new THREE.Shape(); s.moveTo(-X, 0); s.lineTo(X, 0); s.lineTo(X, HIGH); s.lineTo(-X, HIGH); s.closePath(); const q = new THREE.Path(); q.moveTo(W.x0, W.y0); q.lineTo(W.x1, W.y0); q.lineTo(W.x1, W.y1); q.lineTo(W.x0, W.y1); q.closePath(); s.holes.push(q);
  const back = measured(new THREE.Mesh(new THREE.ExtrudeGeometry(s, {depth: 0.32, bevelEnabled: false}), M.wall)); back.position.z = WALL - 0.32; back.receiveShadow = back.castShadow = true; back.userData.look = cast; add(still(back, 78));
  add(rbox(2 * X, 0.07, 0.012, 0.002, M.pit, [0, 0.035, WALL + 0.004]));

  // the window: thin black frames, one post, and a sill as deep as the wall
  const bar = (a, b, d, x, y, z) => add(rbox(a, b, d, 0.004, M.black, [x, y, z])), zw = WALL - 0.235; bar(w, 0.040, 0.075, cx, W.y1 - 0.020, zw); bar(w, 0.040, 0.075, cx, W.y0 + 0.040, zw); for (const x of [W.x0 + 0.020, W.x1 - 0.020]) bar(0.040, h, 0.075, x, cy, zw); bar(0.034, h, 0.070, W.x0 + w / 3, cy, zw);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({color: 0x000000, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.0, envMap: env.room, envMapIntensity: 0.5, depthWrite: false})); glass.material.blending = THREE.AdditiveBlending; glass.material.opacity = 1; glass.position.set(cx, cy, zw + 0.02); glass.renderOrder = 3; glass.userData.ghost = true; add(glass); R.pane = glass;
  const sill = rbox(w + 0.10, 0.030, 0.405, 0.004, M.sill, [cx, W.y0 + 0.005, WALL - 0.085]); sill.userData.look = {sunlit: [zw, W.x0 + 0.040, W.x1 - 0.040, W.x0 + w / 3 - 0.017, W.x0 + w / 3 + 0.017]}; add(still(sill, 210)); const top = W.y0 + 0.020;
  add(flat(face(0.26, 0.18, panel(1040, 720, pencil).tex, null, {lit: true, clear: true}), [-0.49, top + 0.0008, WALL + 0.02])); R.mark = new THREE.Vector3(-0.58, top, WALL + 0.018);

  // the lamps: black profiles on thin wires, and what one sees when one looks into them
  const seen = R.tube = glowing('#E6F3FF', 3.2); TUBES.forEach((l, i) => { const g = new THREE.Group(), L = l.half * 2; g.position.set(...l.at); g.rotation.y = Math.atan2(-l.to[2], l.to[0]); const p = new THREE.Mesh(new THREE.BoxGeometry(L, 0.004, l.w), seen); p.position.y = 0.002; p.userData.tube = true; g.add(p, rbox(L + 0.03, 0.045, l.w + 0.018, 0.003, M.black, [0, 0.0268, 0])); if (i < 3) for (const x of i === 1 ? [-0.9, 0, 0.9] : [-0.82, 0.82]) g.add(rod([x * l.half, 0.045, 0], [x * l.half, HIGH - l.at[1], 0], 0.0011, M.dark, 6)); g.traverse(m => { if (m.isMesh) { m.castShadow = false; m.userData.lamp = true; } }); add(g); });

  // under the ceiling: an air duct, and the ladder on which the lines travel from the refrigerator to the bridge
  const duct = [], rib = 0.92; for (let x = -4.1; x < 4.1; x += rib) duct.push([0.150, x], [0.150, x + rib - 0.03], [0.157, x + rib - 0.028], [0.157, x + rib - 0.004], [0.150, x + rib - 0.002]); const tube = turned(duct, M.aluV, 48); tube.rotation.z = Math.PI / 2; tube.position.set(0, 2.66, -2.10); add(tube); for (const x of [-2.4, -0.2, 2.0]) add(rod([x, 2.80, -2.1], [x, HIGH, -2.1], 0.004, M.steel, 8));
  for (const z of [-2.80, -2.46]) add(rbox(3.5, 0.050, 0.008, 0.002, M.aluV, [2.35, 2.585, z])); for (let i = 0; i < 12; i++) add(rbox(0.022, 0.012, 0.334, 0.002, M.aluV, [0.75 + i * 0.29, 2.572, -2.63]));
  for (let i = 0; i < 9; i++) { const z = -2.76 + i * 0.032, x = 2.30 + i * 0.045, d = 0.018 * i; add(cable([[0.62, 2.592, z], [1.6, 2.592, z], [x - 0.10, 2.594, z], [x + 0.04, 2.575, z + 0.05], [x + 0.10, 2.40, z + 0.32 - d], [x + 0.13, 2.05, z + 0.62 - d], [x + 0.14, 1.78, z + 0.70 - d]], 0.0058, i % 4 === 1 ? M.blue : i % 4 === 3 ? M.copper : M.sleeve, 70, 7)); }
  const clock = R.clock = buildClock(M); clock.group.position.set(0.80, 2.03, WALL + 0.004); add(clock.group);
  return R;
}

// A plain clock. It keeps the game's time: 05:40 when the crew takes control, six when it runs out.
function buildClock(M) {
  const g = moves(new THREE.Group()), r = 0.158, dial = panel(720, 720, (c, w) => { const m = w / 2; c.fillStyle = '#E4E8E9'; c.beginPath(); c.arc(m, m, m, 0, 7); c.fill(); c.fillStyle = '#14181A'; for (let i = 0; i < 60; i++) { c.save(); c.translate(m, m); c.rotate(i * Math.PI / 30); if (i % 5) c.fillRect(-2.2, -m * 0.93, 4.4, 22); else c.fillRect(-7.5, -m * 0.93, 15, 72); c.restore(); } });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 72), new THREE.MeshStandardMaterial({map: dial.tex, roughness: 0.5, envMap: M.env})); disc.position.z = 0.020; g.add(turned([[r - 0.001, 0.020], [r, 0.030], [r + 0.003, 0.032], [r + 0.009, 0.031], [r + 0.010, 0.028], [r + 0.010, 0], [0, 0]], M.black, 96).rotateX(Math.PI / 2), disc);
  const ink = new THREE.MeshStandardMaterial({color: 0x101315, roughness: 0.5}), hand = (l, w, z, m, tail) => { const p = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(w, l + tail, 0.0014), m); b.position.y = (l - tail) / 2; b.castShadow = true; p.add(b); p.position.z = z; g.add(p); return p; }, H = [hand(r * 0.56, 0.0105, 0.0235, ink, 0.030), hand(r * 0.86, 0.0075, 0.0255, ink, 0.034), hand(r * 0.88, 0.0020, 0.0275, new THREE.MeshStandardMaterial({color: 0xC8521F, roughness: 0.5}), 0.042)]; g.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.004, 24), ink), {}).rotateX(Math.PI / 2).translateY(0.0275));
  return {group: g, set(m) { H.forEach((p, i) => { p.rotation.z = -(m / [720, 60, 1][i] % 1) * Math.PI * 2; }); }};
}

// The bench: a black top on a white steel frame, with a drawer unit at one end and two flight cases under it.
export function buildBench(scene, M) {
  const add = (...m) => scene.add(...m), top = rbox(3.60, 0.030, 0.80, 0.004, M.top, [0.46, TOP - 0.015, 0.24]); top.userData.look = {mirror: 12}; add(still(top, 262)); for (const x of [-1.26, 0.46, 2.18]) { for (const z of [-0.10, 0.58]) add(rbox(0.05, TOP - 0.03, 0.05, 0.004, M.grey, [x, (TOP - 0.03) / 2, z])); add(rbox(0.05, 0.05, 0.63, 0.004, M.grey, [x, TOP - 0.056, 0.24]), rbox(0.05, 0.04, 0.63, 0.004, M.grey, [x, 0.12, 0.24])); } for (const z of [-0.10, 0.58]) add(rbox(3.44, 0.05, 0.03, 0.003, M.grey, [0.46, TOP - 0.056, z]));
  // a channel along the back edge with sockets, for everything on the bench
  add(rbox(3.40, 0.062, 0.050, 0.004, M.alu, [0.46, TOP + 0.031, -0.128])); const S = []; for (let i = 0; i < 12; i++) S.push([-1.02 + i * 0.27, TOP + 0.031, -0.1025]); add(many(new THREE.PlaneGeometry(0.046, 0.046), M.black, S, null, false));
  for (const [x, w] of [[-0.86, 0.60]]) { add(still(rbox(w, 0.54, 0.62, 0.005, M.grey, [x, 0.42, 0.24]), 70)); for (const [y, d] of [[0.612, 0.13], [0.472, 0.13], [0.270, 0.25]]) add(rbox(w - 0.012, d, 0.016, 0.003, M.white, [x, y, 0.556]), rbox(0.16, 0.007, 0.012, 0.002, M.black, [x, y + d / 2 - 0.022, 0.567])); }
  const kase = (w, h, d, x, z, r) => { const g = new THREE.Group(); g.add(rbox(w, h, d, 0.010, M.black, [0, h / 2, 0])); for (const y of [0.012, h * 0.68, h - 0.012]) g.add(rbox(w + 0.006, 0.020, d + 0.006, 0.004, M.aluV, [0, y, 0])); for (const s of [-1, 1]) g.add(rbox(0.05, 0.055, 0.010, 0.004, M.alu, [s * w * 0.28, h * 0.68, d / 2 + 0.006])); g.position.set(x, 0.145, z); g.rotation.y = r; return g; };
  add(rbox(1.72, 0.022, 0.62, 0.003, M.grey, [1.32, 0.134, 0.24]), kase(0.62, 0.30, 0.42, 0.88, 0.24, 0.03), kase(0.50, 0.24, 0.40, 1.60, 0.25, -0.05));
}

// The lamp over the notebook: a stem, an arm and a flat head. It is the only warm light in the room.
export function buildLamp(M) {
  const g = new THREE.Group(), H = DESKLAMP.at[1]; g.add(turned([[0, 0.012], [0.0695, 0.012], [0.0700, 0.012], [0.0738, 0.0095], [0.075, 0.004], [0.075, 0], [0, 0]], M.black, 96), rod([0, 0.010, 0], [0, H + 0.016, 0], 0.0050, M.black, 20), rod([0, H + 0.015, 0], [0, H + 0.015, DESKLAMP.at[2] + 0.02], 0.0044, M.black, 20), turned([[0, 0.030], [0.0088, 0.030], [0.0096, 0.028], [0.0096, 0.002], [0.0088, 0], [0, 0]], M.black, 28).translateY(H - 0.002), rbox(0.332, 0.011, 0.032, 0.004, M.black, [0, H + 0.0085, DESKLAMP.at[2] + 0.02]));
  const light = new THREE.Mesh(new THREE.BoxGeometry(DESKLAMP.half * 2, 0.0016, DESKLAMP.w), glowing('#FFC98E', 3.0)); light.position.set(0, H + 0.0022, DESKLAMP.at[2] + 0.02); const lip = new THREE.Mesh(new THREE.BoxGeometry(0.324, 0.0034, 0.0012), light.material); lip.position.set(0, H + 0.0060, DESKLAMP.at[2] + 0.02 + 0.0164); lip.castShadow = false; lip.userData.warm = true; g.add(lip); light.userData.warm = true; light.castShadow = false; g.add(light); g.traverse(m => { if (m.isMesh) m.userData.lamp = true; }); return g;
}
export { clamp01, rng, prop, say, coax, profile, across, screws, corners, V };
