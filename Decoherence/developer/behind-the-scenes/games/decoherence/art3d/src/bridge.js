// The phase bridge: five microwave channels, A to E, each with a switch, and five ports, each of which adds two neighbours. The
// lines run on the front, so that anyone can follow with a finger which two channels meet at a port.
import * as THREE from 'three';
import { softSprite } from './core.js';
import { panel, scope } from './screens.js';
import { glowing, rbox, coax, turned, words, many, jacks, plugs, screws, corners, slots, moves, easeTo } from './kit.js';
import { still } from './light.js';
import { screen } from './stuff.js';

const NAMES = ['A', 'B', 'C', 'D', 'E'], LINKS = ['AB', 'BC', 'CD', 'DE', 'EA'];
export function buildBridge(M) {
  const g = new THREE.Group(), fix = new THREE.Group(), W = 1.70, y0 = 0.60, H = 1.06, z = 0.0112, X = i => -0.60 + i * 0.283, yL = y0 + 0.262, yP = y0 + 0.572; g.add(fix);
  fix.add(still(rbox(W + 0.09, 1.78, 0.50, 0.010, M.black, [0, 0.90, -0.262]), 60), still(rbox(W, H, 0.020, 0.004, M.graphite, [0, y0 + H / 2, 0]), 210), screws(M, corners(W - 0.055, H - 0.055, 0.010, [0, y0 + H / 2])), still(rbox(W, 0.455, 0.020, 0.004, M.graphite, [0, 0.352, 0]), 110), slots(M, W * 0.84, 9, 0.24, 0.0105, 0.028), rbox(W + 0.09, 0.05, 0.44, 0.006, M.pit, [0, 0.026, -0.27])); for (const s of [-1, 1]) fix.add(rbox(0.014, 0.30, 0.010, 0.004, M.alu, [s * (W / 2 - 0.028), y0 + H / 2, 0.038]), rbox(0.014, 0.014, 0.034, 0.003, M.alu, [s * (W / 2 - 0.028), y0 + H / 2 - 0.14, 0.022]), rbox(0.014, 0.014, 0.034, 0.003, M.alu, [s * (W / 2 - 0.028), y0 + H / 2 + 0.14, 0.022]));
  g.add(words('Phase bridge', 0.066, [-0.775, y0 + H - 0.080, z], {align: 'left', weight: 600, glow: 0.95}));
  const sc = panel(900, 420, (c, w, h, s) => scope(c, w, h, s), {args: [{}]}), pic = new THREE.Mesh(new THREE.PlaneGeometry(0.612, 0.2856), screen(M.env, sc.tex, 1.2)); pic.position.set(0.475, y0 + H - 0.190, 0.0178); pic.userData.thin = true; fix.add(rbox(0.640, 0.314, 0.014, 0.006, M.black, [0.475, y0 + H - 0.190, 0.010])); g.add(pic);
  // the house signal, and its line into A
  const hx = -0.744, hy = y0 + H - 0.205, lamp = moves(new THREE.Mesh(new THREE.CircleGeometry(0.0205, 36), glowing('#F0B65A', 1.6))), aura = new THREE.Sprite(new THREE.SpriteMaterial({map: softSprite(), color: new THREE.Color('#F0A84A').multiplyScalar(0.22), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); aura.scale.setScalar(0.17); aura.position.set(hx, hy, 0.022); lamp.position.set(hx, hy, 0.0135); g.add(lamp, aura, words('House signal', 0.041, [hx + 0.052, hy, z], {align: 'left', weight: 560, glow: 0.9})); fix.add(bezel(M.steel, hx, hy, 0.0205, 0.0265));
  const yT = yL + 0.122, yB = yL - 0.122, F = 0.036, tops = [], lows = [], ports = []; NAMES.forEach((n, i) => { tops.push([X(i) - 0.034, yT, 0.010], [X(i) + 0.034, yT, 0.010]); lows.push([X(i), yB, 0.010]); });
  const px = i => (i < 4 ? X(i) + 0.1415 : 0.700), pin = (i, s) => [px(i) + s * 0.032, yP - 0.112, 0.010]; for (let i = 0; i < 5; i++) ports.push(pin(i, -1), pin(i, 1)); fix.add(plugs(M, [...tops, ...ports, lows[0]]), jacks(M, lows.slice(1)));
  fix.add(coax([[hx, hy - 0.030, 0.012], [hx, hy - 0.030, F], [-0.806, hy - 0.075, F], [-0.806, yL - 0.178, F], [X(0), yL - 0.178, F], [X(0), yB, F], [X(0), yB, 0.022]], 0.0062, M.amber, 0.030));
  // the lines of one channel wear one colour. EA closes the ring: A's second line runs under all the switches to the last port
  const wear = [M.copper, M.alu, M.blue, M.alu, M.blue], mid = (yT + yP - 0.112) / 2, line = (from, to, m, h = mid) => coax([from, [from[0], from[1], F], [from[0], h, F], [to[0], h, F], [to[0], to[1], F], to].map((p, i) => (i === 0 || i === 5 ? [p[0], p[1], 0.024] : p)), 0.0052, m, 0.022);
  for (let i = 0; i < 4; i++) fix.add(line(tops[i * 2 + 1], pin(i, -1), wear[i]), line(tops[i * 2 + 2], pin(i, 1), wear[i + 1])); fix.add(line(tops[9], pin(4, -1), wear[4]));
  { const a = tops[0], b = pin(4, 1), q = F + 0.004; fix.add(coax([[a[0], a[1], 0.024], [a[0], a[1], q], [a[0], mid, q], [-0.758, mid, q], [-0.758, yL - 0.206, q], [0.806, yL - 0.206, q], [0.806, mid, q], [b[0], mid, q], [b[0], b[1], q], [b[0], b[1], 0.024]], 0.0052, wear[0], 0.026)); }

  const levers = NAMES.map((n, i) => { const h = moves(new THREE.Group()); h.position.set(X(i), yL, 0.012); g.add(h); fix.add(rbox(0.066, 0.112, 0.005, 0.006, M.dark, [X(i), yL, 0.0125]));
    g.add(words(n, 0.088, [X(i) - 0.088, yL, z], {weight: 640, glow: 0.95}), words('KEEP', 0.034, [X(i) + 0.045, yL + 0.040, z], {align: 'left', weight: 560, glow: 0.85}), words('FLIP', 0.034, [X(i) + 0.045, yL - 0.040, z], {align: 'left', weight: 560, glow: 0.85}));
    const arm = new THREE.Group(); h.add(arm); const bat = turned([[0, 0], [0.0064, 0], [0.0062, 0.026], [0.0078, 0.052], [0.0112, 0.078], [0.0122, 0.086], [0.0104, 0.094], [0.0054, 0.0985], [0, 0.0995]], M.steel, 28); bat.rotation.x = Math.PI / 2; arm.add(bat);
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.0205, 0.0205, 0.008, 6), M.steel), boss = new THREE.Mesh(new THREE.CylinderGeometry(0.0110, 0.0145, 0.022, 32), M.alu); nut.rotation.x = boss.rotation.x = Math.PI / 2; nut.position.z = 0.006; boss.position.z = 0.011; h.add(nut, boss);
    const hit = moves(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.16), new THREE.MeshBasicMaterial({visible: false}))); hit.position.set(X(i), yL, 0.07); hit.userData.i = i; hit.userData.ghost = true; g.add(hit); return {arm, hit, a: 0, to: 0}; });
  // the ports sit behind one strip of dark glass: a lit ring and BRIGHT, or a dark one and DARK
  fix.add(rbox(1.650, 0.156, 0.007, 0.004, M.satin, [0.0, yP, 0.0130]), rbox(1.654, 0.160, 0.004, 0.003, M.alu, [0.0, yP, 0.0110]));
  const say2 = s => words(s, 0.034, [0, 0, 0], {color: s === 'BRIGHT' ? '#FCE6BC' : '#A9BAC1', weight: 620, glow: 1.0}), yR = yP + 0.021, zR = 0.0172;
  const P = LINKS.map((n, i) => { const x = px(i), m = new THREE.MeshBasicMaterial({color: 0x07090a}), d = moves(new THREE.Mesh(new THREE.CircleGeometry(0.0275, 48), m)), ring = moves(new THREE.Mesh(new THREE.RingGeometry(0.0315, 0.0362, 64), new THREE.MeshBasicMaterial({color: 0x4c5a61}))), b = moves(say2('BRIGHT')), k = moves(say2('DARK')), gl = new THREE.Sprite(new THREE.SpriteMaterial({map: softSprite(), color: 0x000000, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); d.position.set(x, yR, zR); ring.position.set(x, yR, zR); for (const w of [b, k]) { w.position.set(x, yP - 0.050, zR); w.visible = false; } gl.scale.setScalar(0.19); gl.position.set(x, yR, zR + 0.006);
    g.add(d, ring, b, k, gl, words(n, 0.048, [x, yP + 0.108, z], {weight: 600, glow: 0.95})); return {m, ring: ring.material, b, k: 0, dk: k, gl, to: 0, key: 'n'}; });
  fix.userData.fuse = true; let sk = ''; const lit = new THREE.PointLight('#F5D09A', 0, 1.6, 2); lit.position.set(0, yP + 0.1, 0.5); g.add(lit); const DARK = new THREE.Color('#07090a'), GLOW = new THREE.Color('#FFE3B0').multiplyScalar(1.9), OFF = new THREE.Color('#4c5a61'), ON = new THREE.Color('#FFD694').multiplyScalar(1.5);
  return {group: g, levers, H, y0, centre: new THREE.Vector3(0, y0 + 0.5, 0),
    set(s) { (s.flips || []).forEach((f, i) => { levers[i].to = f == null ? 0 : f ? 0.46 : -0.46; if (s.instant) levers[i].a = levers[i].to; }); (s.ports || []).forEach((b, i) => { const p = P[i], k = b == null ? 'n' : b ? 'b' : 'd'; p.to = b ? 1 : 0; if (k !== p.key) { p.key = k; p.b.visible = k === 'b'; p.dk.visible = k === 'd'; } if (s.instant) p.k = p.to; }); },
    scope(s) { const k = JSON.stringify(s); if (k !== sk) { sk = k; sc.redraw(s); } }, pick(ray) { const h = ray.intersectObjects(levers.map(l => l.hit), false); return h.length ? h[0].object.userData.i : -1; },
    update(t, dt) { let n = 0; for (const l of levers) { l.a = easeTo(l.a, l.to, dt, 13); l.arm.rotation.x = l.a; } for (const p of P) { p.k = easeTo(p.k, p.to, dt, 8); p.m.color.copy(DARK).lerp(GLOW, p.k); p.ring.color.copy(OFF).lerp(ON, p.k); p.gl.material.color.set('#F2C27A').multiplyScalar(0.24 * p.k); n += p.k; } lit.intensity = n * 0.05; lamp.material.color.set('#F0B65A').multiplyScalar(1.6 + 0.2 * Math.sin(t * 2)); }};
}
const bezel = (mat, x, y, r, R) => { const m = turned([[r, 0], [r, 0.005], [r + 0.001, 0.006], [R - 0.001, 0.006], [R, 0.005], [R, 0]], mat, 48); m.rotation.x = Math.PI / 2; m.position.set(x, y, 0.010); return m; };
