// The quantum simulator's cold half: a dilution refrigerator that hangs in a frame of black profiles. It stays closed. When the
// forty sites are prepared, a cutaway shows for a moment what stands inside it: gold plates, each colder than the one above, the
// thin lines that lead down through them, and the forty sites at the bottom. The sign on the frame says that it is a cutaway.
import * as THREE from 'three';
import { clamp01 } from './core.js';
import { panel, say } from './screens.js';
import { V, glowing, rbox, rod, cable, coax, turned, many, profile, across, plugs, fuse, moves } from './kit.js';
import { still } from './light.js';
import { screen } from './stuff.js';

const BOLT = new THREE.CylinderGeometry(0.0072, 0.0072, 0.012, 6), ROUND = (n, r, y, a = 0) => Array.from({length: n}, (_, i) => [Math.cos(a + i / n * Math.PI * 2) * r, y, Math.sin(a + i / n * Math.PI * 2) * r]);

export function buildFridge(M) {
  const g = new THREE.Group(), out = new THREE.Group(); g.add(out);
  // the frame: four posts, the beams that carry the top plate, and feet
  const X = 0.50, Z = 0.36, S = 0.055, HI = 2.52, Y = 1.735; for (const x of [-X, X]) for (const z of [-Z, Z]) out.add(profile(HI, S, M.anod, [x, 0.02, z]), rbox(0.08, 0.02, 0.08, 0.006, M.rubber, [x, 0.01, z]));
  for (const z of [-Z, Z]) for (const y of [Y - 0.045, HI - 0.01]) out.add(across(2 * X - S, S, M.anod, [-X + S / 2, y, z], 'x')); for (const x of [-X, X]) for (const y of [0.16, Y - 0.045, HI - 0.01]) out.add(across(2 * Z - S, S, M.anod, [x, y, -Z + S / 2], 'z'));
  out.add(rbox(0.94, 0.026, 0.70, 0.010, M.alu, [0, Y, 0]), many(BOLT, M.steel, [...ROUND(20, 0.318, Y + 0.016, 0.1)], null, false));
  // the can: two long shells, a flange where they meet, and one under the plate
  const skin = M.can.clone(), shut = turned([[0, 0.402], [0.13, 0.404], [0.205, 0.414], [0.238, 0.440], [0.250, 0.480], [0.250, 0.700], [0.2505, 0.702], [0.292, 0.703], [0.295, 0.706], [0.295, 0.726], [0.292, 0.7285], [0.292, 0.7305], [0.295, 0.733], [0.295, 0.753], [0.292, 0.756], [0.2755, 0.757], [0.2745, 0.760], [0.2745, 1.640], [0.2755, 1.643], [0.308, 1.644], [0.311, 1.647], [0.311, 1.672], [0.308, 1.675], [0.290, 1.676], [0.288, 1.722], [0, 1.722]], skin, 128); shut.geometry.computeVertexNormals(); g.add(moves(shut));
  const bolts = moves(new THREE.Group()); bolts.add(many(BOLT, M.steel, [...ROUND(24, 0.284, 0.7615), ...ROUND(24, 0.300, 1.6805)], null, false)); g.add(bolts);
  // two blank flanges and a handle on the can
  const ports = moves(new THREE.Group()); g.add(ports); for (const [a, y, r] of [[1.02, 1.36, 0.036], [2.42, 0.98, 0.028]]) { const R = r * 1.55, p = new THREE.Group(), o = V(Math.cos(a), 0, Math.sin(a)); p.add(turned([[r, 0], [r, 0.026], [R - 0.002, 0.0265], [R, 0.0285], [R, 0.0370], [R - 0.002, 0.0385], [R - 0.0035, 0.0390], [R - 0.0035, 0.0405], [R - 0.002, 0.0410], [R, 0.0425], [R, 0.0510], [R - 0.0025, 0.0535], [r * 0.3, 0.0545], [0, 0.0545]], M.steel, 56), many(BOLT, M.dark, ROUND(8, r * 1.27, 0.0565, 0.3).map(q => [...q, 0.6]), null, false)); p.position.copy(o).multiplyScalar(0.270).setY(y); p.quaternion.setFromUnitVectors(V(0, 1, 0), o); ports.add(p); }

  // on the top plate: the cold head with its motor, the pumping line, the still's valve, and a box where the thin lines go in
  const T = Y + 0.013, set = (m, x, z) => { m.position.x = x; m.position.z = z; out.add(m); return m; }, bell = []; for (let i = 0; i <= 34; i++) bell.push([0.054 + (i % 2) * 0.010, T + 0.075 + i * 0.0085]);
  set(turned([[0.086, T], [0.086, T + 0.014], [0.062, T + 0.016], [0.062, T + 0.060], [0.078, T + 0.062], [0.078, T + 0.074], ...bell, [0.078, T + 0.366], [0.078, T + 0.380], [0.060, T + 0.382], [0.060, T + 0.74], [0, T + 0.74]], M.steel, 48), -0.20, 0.02);
  set(turned([[0.098, T], [0.098, T + 0.022], [0.072, T + 0.025], [0.072, T + 0.16], [0.090, T + 0.163], [0.090, T + 0.235], [0.074, T + 0.240], [0.074, T + 0.33], [0.066, T + 0.338], [0, T + 0.338]], M.dark, 48), 0.12, -0.04); out.add(rbox(0.095, 0.095, 0.17, 0.008, M.anod, [0.12, T + 0.255, 0.075]), cable([[0.12, T + 0.25, 0.155], [0.13, T + 0.28, 0.24], [0.20, T + 0.50, 0.26], [0.23, T + 0.78, 0.10]], 0.015, M.dark, 40, 12), cable([[0.155, T + 0.25, 0.155], [0.175, T + 0.27, 0.22], [0.26, T + 0.48, 0.22], [0.28, T + 0.78, 0.06]], 0.015, M.dark, 40, 12));
  for (const [x, z, r, h] of [[0.32, 0.20, 0.034, 0.09], [0.34, -0.16, 0.030, 0.12], [-0.36, 0.22, 0.026, 0.07], [-0.02, -0.24, 0.030, 0.10], [-0.37, -0.18, 0.034, 0.08]]) set(turned([[r * 1.35, T], [r * 1.35, T + 0.010], [r, T + 0.012], [r, T + h - 0.012], [r * 1.35, T + h - 0.010], [r * 1.35, T + h], [r * 1.35, T + h + 0.004], [r * 1.35, T + h + 0.014], [0, T + h + 0.014]], M.steel, 32), x, z);
  // twenty lines enter through a gold plate at the front and rise in two combs to the ladder under the ceiling
  out.add(rbox(0.30, 0.050, 0.10, 0.004, M.goldSatin, [-0.045, T + 0.025, 0.225])); const IN = []; for (let k = 0; k < 2; k++) for (let i = 0; i < 10; i++) IN.push([-0.171 + i * 0.028, T + 0.050, 0.203 + k * 0.044]); out.add(plugs(M, IN, [-Math.PI / 2, 0, 0]));
  IN.forEach(([x, y, z], i) => { const k = Math.floor(i / 10), j = i % 10, h = 0.20 + 0.020 * j + 0.05 * k; out.add(coax([[x, y + 0.012, z], [x, y + h, z], [x, y + h, z - 0.05 - 0.02 * j], [x, HI + 0.12, z - 0.05 - 0.02 * j], [-0.60, HI + 0.12 + 0.012 * k, z - 0.05 - 0.02 * j]], 0.0036, k ? M.copper : M.steel, 0.03, 6)); });
  fuse(out); out.traverse(m => { if (m.isMesh) m.userData.frame = true; });

  // ---------- inside ----------
  const core = moves(new THREE.Group()), gold = new THREE.Group(); core.visible = false; g.add(core); core.add(gold); const P = [[1.560, 0.246], [1.385, 0.236], [1.205, 0.216], [1.040, 0.196], [0.880, 0.180]];
  P.forEach(([y, r], i) => {
    gold.add(turned([[0, y], [r - 0.002, y], [r, y + 0.002], [r, y + 0.012], [r - 0.002, y + 0.014], [0, y + 0.014]], M.goldSatin, 96)); const up = i ? P[i - 1][0] : 1.722; gold.add(many(HOLE, M.pit, ROUND(18, r * 0.90, y + 0.0146, 0.1).concat(ROUND(11, r * 0.70, y + 0.0146)), null, false));
    for (let j = 0; j < 3; j++) { const a = j * 2.094 + 0.62, q = r * 0.80; gold.add(rod([Math.cos(a) * q, y + 0.014, Math.sin(a) * q], [Math.cos(a) * q, up, Math.sin(a) * q], 0.0075, M.steel, 14), turned([[0.013, y + 0.014], [0.013, y + 0.024], [0.0075, y + 0.026]], M.gold, 18).translateX(Math.cos(a) * q).translateZ(Math.sin(a) * q)); }
    // three combs of thin lines. Each line makes a small loop on the way, so that the cold may shrink it, and passes a gold block at every plate
    for (const [a, n, w] of [[Math.PI / 2, 10, 0.0165], [Math.PI / 2 + 1.35, 6, 0.0165], [Math.PI / 2 - 1.35, 6, 0.0165]]) { const f = V(Math.cos(a), 0, Math.sin(a)), s = V(-f.z, 0, f.x), blocks = []; for (let j = 0; j < n; j++) { const o = s.clone().multiplyScalar((j - (n - 1) / 2) * w).addScaledVector(f, r * 0.55), e = 0.034, m = (y + up) / 2, at = (h, d) => [o.x + f.x * d, h, o.z + f.z * d]; gold.add(coax([at(y + 0.012, 0), at(m - 0.034, 0), at(m - 0.034, e), at(m + 0.030, e), at(m + 0.030, 0), at(up, 0)], 0.0022, j % 5 === 2 ? M.copper : M.steel, 0.016, 5)); blocks.push([o.x, y + 0.026, o.z]); } gold.add(many(BLOCK, M.gold, blocks, null, false)); }
  });
  // under the last plate: the mixing chamber, a coil of heat exchanger, a gold finger, and the disc with the forty sites
  const coil = []; for (let i = 0; i <= 150; i++) { const a = i / 150 * Math.PI * 2 * 5; coil.push([Math.cos(a) * 0.052 - 0.055, 0.905 + i / 150 * 0.085, Math.sin(a) * 0.052 - 0.075]); } gold.add(cable(coil, 0.0055, M.copper, 260, 8), turned([[0, 0.880], [0.050, 0.880], [0.052, 0.876], [0.052, 0.800], [0.050, 0.796], [0.020, 0.794], [0.020, 0.655], [0, 0.655]], M.gold, 48)); for (const [a, r] of [[0.5, 0.10], [2.6, 0.10], [4.71, 0.10]]) gold.add(rod([Math.cos(a) * r, 0.640, Math.sin(a) * r], [Math.cos(a) * r, 0.880, Math.sin(a) * r], 0.0045, M.gold, 12));
  gold.add(turned([[0, 0.640], [0.138, 0.640], [0.140, 0.637], [0.140, 0.628], [0.138, 0.625], [0, 0.625]], M.goldSatin, 96), turned([[0, 0.6425], [0.124, 0.6425], [0.125, 0.6415], [0.125, 0.640]], M.pit, 96)); fuse(gold);
  const at = Array.from({length: 40}, (_, i) => { const ring = i < 16 ? 0 : 1, n = ring ? 24 : 16, a = (i - (ring ? 16 : 0)) / n * Math.PI * 2, q = ring ? 0.112 : 0.076; return [Math.cos(a) * q, 0.6455, Math.sin(a) * q]; }), sites = many(new THREE.SphereGeometry(0.0072, 16, 12), new THREE.MeshBasicMaterial(), at, null, false), c = new THREE.Color(); at.forEach((_, i) => sites.setColorAt(i, c.set('#F2C27A'))); core.add(sites);
  const warm = new THREE.PointLight('#FFE0B4', 0, 2.4, 2); warm.position.set(-0.45, 1.45, 0.95); core.add(warm); const dull = [skin.roughness, skin.metalness, skin.color.clone()];

  // the sign on the frame, and the readout that has not moved all night
  const sign = panel(640, 330, (c, w, h, cut) => { c.fillStyle = '#05090B'; c.fillRect(0, 0, w, h); say(c, cut ? 'Cutaway' : 'Cold stage', 40, 104, 66, '#C6D3D8', {weight: 500}); say(c, cut ? 'forty sites' : '0.010 K', 40, 248, cut ? 98 : 128, '#F2BE74', {weight: 560}); }), glass = new THREE.Mesh(new THREE.PlaneGeometry(0.242, 0.1248), screen(M.env, sign.tex, 1.1)), box = new THREE.Group(); glass.position.z = 0.0092; box.add(rbox(0.256, 0.139, 0.018, 0.005, M.black), rbox(0.05, 0.05, 0.03, 0.004, M.anod, [-0.02, 0, -0.022]), glass); box.position.set(X + 0.018, 1.36, Z + 0.062); box.rotation.y = -0.30; g.add(box);
  const tag = panel(600, 200, (c, w, h) => { c.fillStyle = '#E8ECEC'; c.beginPath(); c.roundRect(0, 0, w, h, 14); c.fill(); say(c, 'Keep closed', w / 2, 130, 88, '#A83A1C', {align: 'center', weight: 660}); }), arc = 0.29 / 0.2752, label = moves(new THREE.Mesh(new THREE.CylinderGeometry(0.2752, 0.2752, 0.0967, 40, 1, true, -arc / 2, arc), new THREE.MeshStandardMaterial({map: tag.tex, transparent: true, roughness: 0.6, envMap: M.env}))); label.position.set(0, 1.12, 0); g.add(label);
  let cut = 0, to = 0, was = null, lamp = 1, lampTo = 1; const show = () => { const on = cut > 0.002; core.visible = on; skin.transparent = on; skin.opacity = 1 - 0.93 * cut; bolts.visible = ports.visible = cut < 0.5; skin.depthWrite = cut < 0.5; shut.castShadow = cut < 0.5; label.material.opacity = (1 - cut) * lamp; warm.intensity = 2.6 * cut; skin.roughness = dull[0] + (0.6 - dull[0]) * cut;      // cut open, the can is a ghost of itself
    if (was !== cut > 0.5) { was = cut > 0.5; sign.redraw(was); skin.needsUpdate = true; } }; show();
  // at the bridge the page's words lie over the can, so its sign and its readout go quiet together
  const dim = () => { glass.material.emissiveIntensity = 1.1 * lamp; label.material.opacity = (1 - cut) * lamp; label.visible = label.material.opacity > 0.06; };
  return {group: g, set(s) { to = s.cut ? 1 : 0; lampTo = s.sleep ? 0.05 : 1; if (s.instant) { cut = to; lamp = lampTo; show(); dim(); } }, update(t, dt = 0) { if (lamp !== lampTo) { lamp += Math.sign(lampTo - lamp) * Math.min(Math.abs(lampTo - lamp), dt / 0.7); dim(); } if (cut !== to) { cut += Math.sign(to - cut) * Math.min(Math.abs(to - cut), dt / 1.1); show(); } if (cut > 0) { at.forEach((_, i) => sites.setColorAt(i, c.set('#F2C27A').multiplyScalar(1.6 + 0.5 * Math.sin(t * 2.2 + i * 0.4)))); sites.instanceColor.needsUpdate = true; } }};
}
const HOLE = new THREE.CylinderGeometry(0.0062, 0.0062, 0.0006, 14), BLOCK = new THREE.CylinderGeometry(0.0052, 0.0052, 0.022, 10);
