// Bench III. A lamp, a candle and a curtained window give light. A quartz prism spreads it along a rail, and on the rail slides a quartz bulb.
// Its current lifts the blind on a box. The worn contacts of the lamp stand under glass, with a knob that pulls them apart.
import * as THREE from 'three';
import {V, toward, painted, rng} from './core.js';
import {Kit, piece, stock, glass, blown, halo, plate} from './kit.js';
import {Bench, under} from './bench.js';
import {rainbow, hue} from './sheets.js';
import {sundries, book, pencil, matches, sheets, weight} from './things.js';

const X = x => 0.3 + x * 0.325, // from the place on the game's rail to metres
  LO = X(-2.4),
  HI = X(2.8),
  RY = 0.055,
  BY = 0.2,
  WALL = -0.62, // the wooden screen with the prism in it
  LAMP = V(-1.1, 0, -0.2),
  CANDLE = V(-0.86, 0, -0.29),
  CASE = V(-0.94, 0, 0.24),
  BOX = V(1.08, 0, -0.3);
export class Quartz extends Bench {
  constructor(scene, pics) {
    super(scene, 'photo');
    const S = stock(),
      G = sundries(),
      k = new Kit(this.g);
    // the desk lamp with its green shade
    k.turn([[0, 0], [0.085, 0], [0.088, 0.008], [0.06, 0.02], [0.02, 0.028], [0.009, 0.036], [0.009, 0.3], [0, 0.3]], S.brass, LAMP.toArray(), undefined, 44);
    k.bend([[LAMP.x, 0.29, LAMP.z], [LAMP.x, 0.36, LAMP.z], [LAMP.x + 0.06, 0.4, LAMP.z + 0.02], [LAMP.x + 0.1, 0.37, LAMP.z + 0.04]], 0.008, S.brass, 30);
    // its joint with a wing screw, the finial on the shade and the chain
    k.turn([[0, 0], [0.012, 0], [0.013, 0.003], [0.013, 0.015], [0.009, 0.019], [0, 0.019]], S.brass, [LAMP.x, 0.284, LAMP.z], undefined, 28);
    k.turn([[0, 0], [0.006, 0], [0.0085, 0.006], [0.004, 0.014], [0.0055, 0.018], [0, 0.023]], S.brass, [LAMP.x + 0.077, 0.405, LAMP.z + 0.04], [0, 0, 0.42], 20);
    k.box(0.004, 0.011, 0.026, S.brass, [LAMP.x - 0.016, 0.295, LAMP.z], undefined, 0.0015);
    k.ring(0.0885, 0.0024, S.dull, [LAMP.x, 0.011, LAMP.z], [Math.PI / 2, 0, 0], Math.PI * 2, 56);
    for (let i = 0; i < 16; i++) k.ball(0.0019, S.brass, [LAMP.x + 0.142 + i * 0.0004, 0.312 - i * 0.0045, LAMP.z + 0.062], 8);
    k.turn([[0, 0], [0.004, 0.003], [0.0045, 0.01], [0, 0.014]], S.ivory, [LAMP.x + 0.148, 0.226, LAMP.z + 0.062], undefined, 14);
    const shade = (this.shade = new THREE.MeshPhysicalMaterial({color: '#0f4a36', roughness: 0.12, clearcoat: 1, side: THREE.DoubleSide, emissive: '#3f9a62', emissiveIntensity: 0, envMapIntensity: 1.2})),
      hood = new THREE.Mesh(blown([[0.022, 0.06], [0.05, 0.052], [0.085, 0.024], [0.105, -0.018], [0.108, -0.03]], 48), shade);
    hood.position.set(LAMP.x + 0.1, 0.35, LAMP.z + 0.04);
    hood.rotation.z = 0.42;
    hood.castShadow = true;
    this.g.add(hood);
    this.bulbM = new THREE.MeshStandardMaterial({color: '#fff3df', emissive: '#ffcf8e', emissiveIntensity: 0, roughness: 0.4});
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.026, 24, 18), this.bulbM);
    lampBulb.position.set(LAMP.x + 0.108, 0.335, LAMP.z + 0.04);
    this.g.add(lampBulb);
    this.lampHalo = halo('#ffcf8e', 0.6, 0);
    this.lampHalo.position.copy(lampBulb.position);
    this.g.add(this.lampHalo);
    this.toggle = piece(this.g, [LAMP.x + 0.03, 0.036, LAMP.z + 0.055], q => {
      q.rod(0.004, 0.026, S.steel, [0, 0.008, 0], undefined, 12);
      q.ball(0.0085, S.ebonite, [0, 0.022, 0], 14);
    });
    // the candle
    k.turn([[0, 0], [0.05, 0], [0.056, 0.008], [0.05, 0.012], [0.02, 0.014], [0.017, 0.03], [0.022, 0.034], [0.022, 0.05], [0, 0.05]], S.brass, CANDLE.toArray(), undefined, 36);
    k.ring(0.02, 0.004, S.brass, [CANDLE.x + 0.062, 0.02, CANDLE.z], [0, 0, 0], undefined, 24);
    const wax = new THREE.MeshStandardMaterial({color: '#efe4c8', roughness: 0.6, emissive: '#ffb45e', emissiveIntensity: 0});
    this.wax = wax;
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.0155, 0.0165, 0.16, 28), wax);
    stick.position.set(CANDLE.x, 0.125, CANDLE.z);
    stick.castShadow = true;
    this.g.add(stick);
    k.rod(0.0016, 0.016, S.ebonite, [CANDLE.x, 0.211, CANDLE.z], undefined, 8);
    this.flame = new THREE.Mesh(blown([[0.0004, 0], [0.006, 0.008], [0.0072, 0.018], [0.004, 0.034], [0.0004, 0.048]], 20), new THREE.MeshBasicMaterial({color: '#ffdc96', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false}));
    this.flame.position.set(CANDLE.x, 0.212, CANDLE.z);
    this.g.add(this.flame);
    this.candleHalo = halo('#ffb45e', 0.42, 0);
    this.candleHalo.position.set(CANDLE.x, 0.236, CANDLE.z);
    this.g.add(this.candleHalo);
    // the wooden screen, with a hole in it and the prism in the hole
    const sc = V(WALL, 0, -0.02);
    k.box(0.018, 0.17, 0.52, S.walnut, [sc.x, 0.085, sc.z], undefined, 0.003);
    k.box(0.018, 0.13, 0.52, S.walnut, [sc.x, 0.325, sc.z], undefined, 0.003);
    for (const s of [-1, 1]) {
      k.box(0.018, 0.1, 0.21, S.walnut, [sc.x, 0.215, sc.z + s * 0.155], undefined, 0.003);
      k.box(0.13, 0.02, 0.05, S.walnut, [sc.x, 0.01, sc.z + s * 0.2], undefined, 0.004);
      k.box(0.028, 0.39, 0.016, S.mahogany, [sc.x, 0.2, sc.z + s * 0.262], undefined, 0.003);
      k.box(0.004, 0.1, 0.006, S.brass, [sc.x + 0.0105, 0.215, sc.z + s * 0.0525], undefined, 0.001);
      k.box(0.004, 0.006, 0.111, S.brass, [sc.x + 0.0105, 0.215 + s * 0.0525, sc.z], undefined, 0.001);
      for (const y of [0.03, 0.36]) k.screw([sc.x + 0.0145, y, sc.z + s * 0.262], [0, 0, -Math.PI / 2], 0.0055);
      for (const q of [-1, 1]) k.screw([sc.x + 0.012, 0.215 + q * 0.0525, sc.z + s * 0.0525], [0, 0, -Math.PI / 2], 0.0032, S.steel);
    }
    k.box(0.03, 0.016, 0.55, S.mahogany, [sc.x, 0.396, sc.z], undefined, 0.004);
    const tri = new THREE.Shape([[-0.042, -0.024], [0.042, -0.024], [0, 0.049]].map(p => new THREE.Vector2(...p))),
      pg = new THREE.ExtrudeGeometry(tri, {depth: 0.08, bevelEnabled: true, bevelSize: 0.0014, bevelThickness: 0.0014, bevelSegments: 2});
    pg.translate(0, 0, -0.04);
    this.prismM = glass({base: 0.2, rim: 0.7, shine: 2.2, color: '#2a3738', emissive: '#dff0ff', glow: 0, side: THREE.DoubleSide});
    const prism = new THREE.Mesh(pg, this.prismM),
      px = sc.x + 0.062;
    prism.position.set(px, 0.215, sc.z);
    this.g.add(prism);
    // it stands on a small round table with three screws to level it, and a brass finger holds it down
    k.turn([[0, 0], [0.056, 0], [0.058, 0.002], [0.058, 0.007], [0.056, 0.009], [0, 0.009]], S.brass, [px, 0.179, sc.z], undefined, 48);
    k.turn([[0, 0], [0.05, 0], [0.052, 0.002], [0.052, 0.006], [0, 0.007]], S.dull, [px, 0.158, sc.z], undefined, 48);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.52,
        q = [px + Math.cos(a) * 0.045, 0.15, sc.z + Math.sin(a) * 0.045];
      k.rod(0.0026, 0.036, S.steel, [q[0], 0.167, q[2]], undefined, 10);
      k.turn([[0, 0], [0.0085, 0], [0.0085, 0.007], [0, 0.008]], S.brass, q, undefined, 22);
    }
    k.turn([[0, 0], [0.034, 0], [0.037, 0.005], [0.018, 0.013], [0.0085, 0.024], [0.0072, 0.03], [0.0072, 0.15], [0.012, 0.156], [0, 0.158]], S.brass, [px, 0, sc.z], undefined, 36);
    k.rod(0.0028, 0.112, S.brass, [px + 0.004, 0.242, sc.z - 0.048], undefined, 10);
    k.span(0.0026, [px + 0.004, 0.296, sc.z - 0.05], [px, 0.27, sc.z - 0.006], S.brass, 10);
    k.ball(0.005, S.brass, [px + 0.004, 0.299, sc.z - 0.048], 14);
    // a dark card behind the rail, on which the colours lie, and their shine on the bench below
    const colours = rainbow(-2.4, 2.8),
      mid = (LO + HI) / 2,
      long = HI - LO;
    this.band = new THREE.MeshStandardMaterial({color: '#39352e', roughness: 0.95, envMapIntensity: 0.2, emissive: '#ffffff', emissiveMap: colours, emissiveIntensity: 0});
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(long + 0.02, 0.128), this.band);
    strip.position.set(mid, 0.196, -0.0755);
    strip.receiveShadow = true;
    this.g.add(strip);
    k.box(long + 0.06, 0.15, 0.012, S.walnut, [mid, 0.196, -0.083], undefined, 0.003);
    for (const s of [-1, 1]) {
      k.box(long + 0.06, 0.01, 0.018, S.mahogany, [mid, 0.196 + s * 0.0705, -0.079], undefined, 0.002);
      k.box(0.011, 0.15, 0.018, S.mahogany, [mid + (s * (long + 0.05)) / 2, 0.196, -0.079], undefined, 0.002);
    }
    for (const x of [LO + 0.1, mid, HI - 0.1]) {
      k.box(0.03, 0.125, 0.03, S.walnut, [x, 0.0625, -0.092], undefined, 0.003);
      k.box(0.05, 0.016, 0.13, S.walnut, [x, 0.008, -0.095], undefined, 0.003);
    }
    this.spill = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {uK: {value: 0}, tC: {value: colours}},
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader:
        'uniform float uK; uniform sampler2D tC; varying vec2 vUv; void main(){ vec3 c = vec3(0.0); for (int i = -3; i <= 3; i++) c += texture2D(tC, vec2(vUv.x + float(i) * 0.012 * (1.4 - vUv.y), 0.5)).rgb / 7.0; gl_FragColor = vec4(c * uK * vUv.y * vUv.y * smoothstep(0.0, 0.06, vUv.x), 1.0); }'
    });
    const shine = new THREE.Mesh(new THREE.PlaneGeometry(long, 0.3), this.spill);
    shine.rotation.x = -Math.PI / 2;
    shine.position.set(mid, 0.0022, 0.082);
    shine.renderOrder = 2;
    this.g.add(shine);
    // the rail on three cast feet, with a scale along its front, as on the bench with the filters downstairs
    k.box(long + 0.1, 0.02, 0.05, S.steel, [mid, RY - 0.004, 0.06], undefined, 0.003);
    k.box(long + 0.1, 0.01, 0.02, S.steel, [mid, RY + 0.011, 0.06], undefined, 0.002);
    for (const x of [LO + 0.04, mid, HI - 0.04]) {
      k.box(0.06, 0.03, 0.066, S.iron, [x, 0.027, 0.06], undefined, 0.004);
      k.box(0.075, 0.014, 0.2, S.iron, [x, 0.007, 0.06], undefined, 0.005);
      for (const z of [-0.085, 0.085]) k.turn([[0, 0], [0.012, 0], [0.014, 0.005], [0.006, 0.018], [0, 0.018]], S.brass, [x, 0.014, 0.06 + z], undefined, 18);
    }
    for (const x of [LO - 0.054, HI + 0.054]) k.box(0.008, 0.034, 0.056, S.brass, [x, RY, 0.06], undefined, 0.002);
    for (let i = 0; i <= 52; i++) k.box(0.0014, i % 5 ? 0.007 : 0.013, 0.0012, S.ivory, [LO + (i * long) / 52, RY - 0.004, 0.0856], undefined, 0.0003);
    // the bulb: quartz, with a bent sheet of aluminium in it and a wire to catch what leaves the metal
    const b = (this.bulb = new THREE.Group());
    b.position.set(X(-1), 0, 0.06);
    this.g.add(b);
    const foot = piece(b, [0, 0, 0], q => {
      q.box(0.07, 0.036, 0.07, S.dull, [0, RY + 0.013, 0], undefined, 0.005);
      q.rod(0.0055, 0.026, S.brass, [0, RY + 0.012, 0.046], [Math.PI / 2, 0, 0], 16);
      q.turn([[0, 0], [0.0125, 0], [0.0135, 0.002], [0.0135, 0.009], [0.0125, 0.011], [0, 0.011]], S.brass, [0, RY + 0.012, 0.055], [Math.PI / 2, 0, 0], 28);
      for (let i = 0; i < 24; i++) q.box(0.0016, 0.0016, 0.008, S.brass, [Math.cos((i / 24) * 6.283) * 0.0138, RY + 0.012 + Math.sin((i / 24) * 6.283) * 0.0138, 0.0605], undefined, 0.0004);
      q.box(0.0016, 0.02, 0.0012, S.ivory, [0, RY + 0.006, 0.0354], undefined, 0.0003);
      for (const x of [-0.025, 0.025]) q.screw([x, RY + 0.031, 0.022], undefined, 0.0042, S.steel);
      q.ring(0.0232, 0.0018, S.brass, [0, RY + 0.058, 0], [Math.PI / 2, 0, 0], Math.PI * 2, 40);
      q.turn([[0, 0], [0.0165, 0], [0.018, 0.004], [0.016, 0.02], [0.012, 0.026], [0, 0.027]], S.ivory, [0, BY - 0.072, 0], undefined, 32);
      q.turn([[0, 0], [0.021, 0], [0.023, 0.004], [0.023, 0.034], [0.017, 0.04], [0, 0.04]], S.brass, [0, RY + 0.03, 0], undefined, 32);
      q.rod(0.002, 0.075, S.steel, [-0.014, BY - 0.035, 0], undefined, 10);
      q.rod(0.002, 0.075, S.steel, [0.018, BY - 0.035, 0.012], undefined, 10);
      q.ring(0.013, 0.0016, S.steel, [0.018, BY + 0.012, 0.012], [0, 0.5, 0], undefined, 24);
      q.turn([[0, 0], [0.008, 0], [0.008, 0.012], [0, 0.014]], S.brass, [0.028, RY + 0.03, 0.022], undefined, 14);
    });
    this.metal = new THREE.MeshStandardMaterial({color: '#d9dad3', metalness: 1, roughness: 0.22, side: THREE.DoubleSide, envMapIntensity: 1.3, emissive: '#b9ccff', emissiveIntensity: 0});
    const sheet = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.062, 32, 1, true, Math.PI * 0.62, Math.PI * 0.76), this.metal);
    sheet.position.set(0.004, BY + 0.008, 0);
    b.add(sheet);
    const shell = new THREE.Mesh(blown([[0.016, -0.075], [0.018, -0.06], [0.034, -0.044], [0.05, -0.016], [0.053, 0.008], [0.046, 0.034], [0.028, 0.053], [0.008, 0.062], [0.004, 0.072], [0, 0.074]], 48), glass({base: 0.06, rim: 0.8, color: '#3b4845', shine: 2, side: THREE.DoubleSide}));
    shell.position.y = BY;
    b.add(shell);
    this.loose.push(b);
    under(b, 0.17, 0.2, {dark: 0.6});
    this.part('bulb', [foot, shell], {kind: 'move', on: b, reach: [0.13, 0.22, 0.12, 0, 0.17, 0], line: true});
    // the box. The card hangs behind the blind, and a cord runs up over a wheel to a small weight that sinks as the blind lifts
    const bk = new Kit(this.g, {at: BOX.toArray(), turn: -0.16}),
      cy = 0.475;
    bk.box(0.32, 0.67, 0.15, S.walnut, [0, 0.335, 0], undefined, 0.01);
    bk.box(0.35, 0.022, 0.18, S.walnut, [0, 0.678, 0]);
    bk.box(0.33, 0.016, 0.16, S.mahogany, [0, 0.695, 0], undefined, 0.006);
    bk.box(0.35, 0.03, 0.18, S.walnut, [0, 0.015, 0]);
    for (const s of [-1, 1]) {
      bk.box(0.258, 0.015, 0.018, S.brass, [0, cy + s * 0.1475, 0.079], undefined, 0.003);
      bk.box(0.015, 0.31, 0.018, S.brass, [s * 0.1215, cy, 0.079], undefined, 0.003);
      for (const q of [-1, 1]) bk.screw([s * 0.1215, cy + q * 0.1475, 0.088], [Math.PI / 2, 0, 0], 0.0048, S.steel);
      for (const y of [0.06, 0.25]) bk.screw([s * 0.138, y, 0.0755], [Math.PI / 2, 0, 0], 0.006);
      bk.turn([[0, 0], [0.0068, 0], [0.0068, 0.012], [0.01, 0.015], [0.01, 0.025], [0, 0.028]], S.brass, [s * 0.05, 0.09, 0.075], [Math.PI / 2, 0, 0], 20);
    }
    // the wheel, its fork, and the hairpin that is the hinge of the blind
    bk.turn([[0, 0], [0.021, 0], [0.021, 0.0035], [0.0155, 0.007], [0.021, 0.0105], [0.021, 0.014], [0, 0.014]], S.brass, [0.176, 0.622, 0.018], [Math.PI / 2, 0, 0], 32);
    for (const z of [0.012, 0.037]) bk.box(0.05, 0.012, 0.003, S.steel, [0.166, 0.622, z], undefined, 0.001);
    bk.rod(0.0028, 0.034, S.steel, [0.176, 0.622, 0.025], [Math.PI / 2, 0, 0], 12);
    for (const y of [-0.0034, 0.0034]) bk.span(0.00125, [-0.147, cy + 0.139 + y, 0.0895], [-0.072, cy + 0.139 + y * 0.6, 0.0895], S.iron, 8);
    bk.ring(0.0034, 0.00125, S.iron, [-0.147, cy + 0.139, 0.0895], [0, 0, Math.PI / 2], Math.PI, 14);
    bk.bend([[0.155, 0.622, 0.025], [0.156, 0.64, 0.05], [0.128, 0.645, 0.078], [0.11, cy + 0.146, 0.0865]], 0.0011, G.seam, 20, 6);
    const box = bk.done(),
      card = new THREE.Mesh(new THREE.PlaneGeometry(0.228, 0.28), new THREE.MeshStandardMaterial({map: pics.card, roughness: 0.85, envMapIntensity: 0.35, emissive: '#ffffff', emissiveMap: pics.card, emissiveIntensity: 0.12}));
    this.sinker = piece(box, [0.197, 0.4, 0.025], q => q.turn([[0, 0.006], [0.003, 0.004], [0.003, 0], [0.0095, -0.004], [0.0095, -0.036], [0.007, -0.042], [0, -0.043]], S.brass, [0, 0, 0], undefined, 24));
    this.cord = new THREE.Mesh(new THREE.CylinderGeometry(0.0011, 0.0011, 1, 6), G.seam);
    box.add(this.cord);
    card.position.set(0, cy, 0.0762);
    box.add(card);
    this.part('box', [card], {reach: [0.28, 0.32, 0.04], whole: [[0.34, 0.7, 0.18, 0, 0.35, 0]], wholeOn: box});
    const tag = plate('COURANT', 0.14, 0.024);
    tag.position.set(0, 0.2, 0.0765);
    box.add(tag);
    // the bulb's wires, long enough for the whole rail
    for (const q of [0, 1])
      k.bend([[X(0.6) - q * 0.02, 0.012, 0.13 + q * 0.012], [X(1.2), 0.004, 0.2 + q * 0.02], [HI - 0.1, 0.004, 0.215 + q * 0.02], [HI + 0.09 + q * 0.012, 0.006, 0.1], [BOX.x + 0.1 - q * 0.1, 0.03, BOX.z + 0.15], [BOX.x + 0.062 - q * 0.1, 0.09, BOX.z + 0.105 - q * 0.016]], 0.0026, q ? S.silk : S.wire, 80);
    // what lies about: matches by the candle, a second bulb in its cradle, her notebook and a few papers under a weight
    matches(k, [-1.2, 0, 0.02], 0.7);
    k.turn([[0, 0], [0.0135, 0.004], [0.0145, 0.03], [0.002, 0.052], [0, 0.052]], S.brass, [CANDLE.x + 0.1, 0.0145, CANDLE.z - 0.04], [0, 0, 1.45], 24);
    k.span(0.0022, [CANDLE.x + 0.09, 0.016, CANDLE.z - 0.04], [CANDLE.x + 0.2, 0.012, CANDLE.z - 0.07], S.brass, 10);
    const spare = [0.84, 0, 0.345];
    for (const x of [-0.05, 0.05]) {
      k.box(0.012, 0.05, 0.1, S.walnut, [spare[0] + x, 0.025, spare[2]], undefined, 0.003);
      k.box(0.013, 0.004, 0.05, G.felt, [spare[0] + x, 0.051, spare[2]], undefined, 0.001);
    }
    k.box(0.15, 0.008, 0.1, S.walnut, [spare[0], 0.004, spare[2]], undefined, 0.002);
    k.put(blown([[0.016, -0.075], [0.018, -0.06], [0.034, -0.044], [0.05, -0.016], [0.053, 0.008], [0.046, 0.034], [0.028, 0.053], [0.008, 0.062], [0.004, 0.072], [0, 0.074]], 44), G.jar, [spare[0] - 0.012, 0.092, spare[2]], [0, 0, -Math.PI / 2]);
    k.turn([[0, 0], [0.02, 0], [0.022, 0.003], [0.022, 0.03], [0.016, 0.036], [0, 0.036]], S.brass, [spare[0] - 0.112, 0.092, spare[2]], [0, 0, -Math.PI / 2], 28);
    book(k, [1.1, 0, 0.32], 0.15, 0.022, 0.2, -0.2, G.leather);
    pencil(k, [1.09, 0.022, 0.33], -0.9, 0.14);
    sheets(k, [0.42, 0, 0.36], 4, 0.24, 0.16, 0.12, 17);
    weight(k, [0.35, 0.006, 0.33], 0.02);
    // the contacts under glass, and the knob that pulls one of them back
    k.box(0.34, 0.03, 0.17, S.mahogany, [CASE.x, 0.015, CASE.z], undefined, 0.006);
    const dome = new THREE.Mesh(blown([[0.062, 0], [0.062, 0.05], [0.058, 0.09], [0.036, 0.122], [0.0, 0.134]], 44), glass({base: 0.05, rim: 0.7, shine: 1.8, side: THREE.DoubleSide}));
    dome.position.set(CASE.x - 0.04, 0.03, CASE.z);
    this.g.add(dome);
    k.ring(0.0635, 0.004, S.brass, [CASE.x - 0.04, 0.032, CASE.z], [Math.PI / 2, 0, 0]);
    k.turn([[0.0, 0.133], [0.008, 0.133], [0.0095, 0.138], [0.005, 0.146], [0.009, 0.154], [0.006, 0.163], [0, 0.165]], S.brass, [CASE.x - 0.04, 0.03, CASE.z], undefined, 24);
    for (const x of [-0.145, 0.145]) {
      for (const z of [-0.06, 0.06]) k.screw([CASE.x + x, 0.03, CASE.z + z], undefined, 0.0055);
      k.turn([[0, 0], [0.007, 0], [0.007, 0.011], [0.01, 0.014], [0.01, 0.023], [0, 0.026]], S.brass, [CASE.x + (x < 0 ? x : 0.12), 0.03, CASE.z - 0.035], undefined, 20);
    }
    for (const z of [-1, 1]) k.box(0.02, 0.012, 0.012, S.dull, [CASE.x + 0.058, 0.034, CASE.z + z * 0.02], undefined, 0.002);
    k.rod(0.0045, 0.06, S.brass, [CASE.x - 0.085, 0.06, CASE.z], undefined, 12);
    k.span(0.0042, [CASE.x - 0.085, 0.09, CASE.z], [CASE.x - 0.048, 0.09, CASE.z], S.dull);
    k.ball(0.0062, S.dull, [CASE.x - 0.047, 0.09, CASE.z], 12);
    this.pullRod = piece(this.g, [CASE.x, 0.09, CASE.z], q => {
      q.span(0.0042, [-0.034, 0, 0], [0.1, 0, 0], S.dull);
      q.ball(0.0062, S.dull, [-0.035, 0, 0], 12);
      q.turn([[0, 0], [0.012, 0], [0.016, 0.01], [0.017, 0.03], [0.012, 0.042], [0, 0.044]], S.ebonite, [0.1, 0, 0], [0, 0, -Math.PI / 2], 28);
    });
    k.box(0.016, 0.075, 0.03, S.ebonite, [CASE.x + 0.058, 0.066, CASE.z], undefined, 0.003);
    this.part('contacts', [this.pullRod], {reach: [0.12, 0.09, 0.09, 0.09, 0, 0], whole: [[0.16, 0.18, 0.16, CASE.x - 0.04, 0.1, CASE.z]]});
    this.arc = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({color: '#eef6ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false}));
    this.arc.position.set(CASE.x - 0.028, 0.09, CASE.z);
    this.g.add(this.arc);
    this.arcHalo = halo('#a9ccff', 0.55, 0);
    this.arcHalo.position.copy(this.arc.position);
    this.g.add(this.arcHalo);
    k.bend([[LAMP.x - 0.06, 0.02, LAMP.z + 0.05], [LAMP.x - 0.17, 0.008, LAMP.z + 0.16], [CASE.x - 0.17, 0.008, CASE.z - 0.14], [CASE.x - 0.15, 0.035, CASE.z - 0.03], [CASE.x - 0.09, 0.04, CASE.z]], 0.0045, S.silk, 60);
    k.done();
    this.part('lamp', [this.toggle], {reach: [0.06, 0.06, 0.06, 0, 0.01, 0], whole: [[0.24, 0.45, 0.24, LAMP.x + 0.05, 0.225, LAMP.z]], tag: [LAMP.x + 0.02, 0.43, LAMP.z]});
    this.part('candle', [stick], {reach: [0.08, 0.26, 0.08, 0, 0.0, 0], tag: [CANDLE.x + 0.01, 0.275, CANDLE.z]});
    // The curtains in front of the window behind the bench, from the rod to below the bench top. They hang on the wall, but they belong to this bench
    const cloth = painted(256, 512, c => {
      const r = rng(41);
      c.fillStyle = '#43110f';
      c.fillRect(0, 0, 256, 512);
      for (let i = 0; i < 5200; i++) {
        c.fillStyle = `rgba(${i % 2 ? '190,96,76' : '16,2,2'},${0.03 + r() * 0.07})`;
        c.fillRect(r() * 256, r() * 512, 1, 2 + r() * 10);
      }
    }, {repeat: [3, 5]});
    const cw = 0.98,
      ch = 2.98,
      top = 2.83,
      zc = -0.61;
    this.curtains = [-1, 1].map(s => {
      const geo = new THREE.PlaneGeometry(cw, ch, 84, 14),
        p = geo.attributes.position;
      // the folds are narrow under the rings and wide at the hem, and no two of them are alike
      for (let i = 0; i < p.count; i++) {
        const u = (p.getX(i) + cw / 2) / cw,
          d = 0.5 - p.getY(i) / ch,
          a = u * Math.PI * 15 + 0.5 * Math.sin(u * 7 + s) + 0.35 * Math.sin(d * 3.1 + u * 5);
        p.setZ(i, (0.017 + 0.02 * d) * Math.sin(a) + 0.007 * Math.sin(a * 0.37 + d * 4));
        p.setX(i, p.getX(i) + 0.006 * Math.sin(a * 2 + d * 2));
      }
      geo.translate((-s * cw) / 2, 0, 0);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({map: cloth, roughness: 0.94, envMapIntensity: 0.22, side: THREE.DoubleSide}));
      m.position.set(s * cw + 0.06, top - ch / 2, zc);
      m.castShadow = m.receiveShadow = true;
      this.g.add(m);
      return m;
    });
    piece(this.g, [0.06, top + 0.025, zc], q => {
      q.rod(0.014, 2.16, S.brass, [0, 0, 0], [0, 0, Math.PI / 2], 20);
      for (const s of [-1, 1]) {
        q.ball(0.028, S.brass, [s * 1.09, 0, 0], 18);
        q.span(0.008, [s * 1.03, 0, 0], [s * 1.03, 0, -0.3], S.brass, 12);
        for (let i = 0; i < 8; i++) q.ring(0.02, 0.0026, S.brass, [s * (0.99 - i * 0.043), -0.006, 0], [0, Math.PI / 2, 0], Math.PI * 2, 24);
      }
    });
    this.yard = halo('#bcd6ff', 0.9, 0);
    this.yard.position.set(-0.12, 0.92, -0.8);
    this.g.add(this.yard);
    this.part('curtain', this.curtains, {reach: [0.5, 1.3, 0.1, 0.7, -0.6, 0], on: this.curtains[0], tag: [-0.1, 0.66, zc]});
    this.view('bench', [0.02, 0.7, 2.0], [0.03, 0.3, 0], [2.8, 1.08]);
    const at = box.localToWorld(V(0, cy, 0.85)),
      to = box.localToWorld(V(0, cy, 0.08));
    this.views.close = {pos: at, tgt: to, fit: [0.46, 0.38]};
    this.lightAt = this.at(CASE.x + 0.1, 0.36, CASE.z + 0.1);
    this.open = 0;
    this.lift = 0;
    this.k = {lamp: 0, candle: 0, spark: 0};
    this.ty = new THREE.Color();
    this.here = new THREE.Color();
  }
  drag(p) {
    return {x: (p.x - 0.3) / 0.325};
  }
  update(t, dt, s) {
    const K = this.k;
    this.bulb.position.x = toward(this.bulb.position.x, X(s.x), dt, 16);
    K.lamp = toward(K.lamp, s.lamp ? 1 : 0, dt, 12);
    K.candle = toward(K.candle, s.candle ? 0.88 + 0.08 * Math.sin(t * 9.1) * Math.sin(t * 5.3 + 1) + 0.04 * Math.sin(t * 23) : 0, dt, 9);
    // together the contacts crackle now and then. Apart they hold a steady arc
    const crackle = s.lamp && !s.apart ? Math.max(0, Math.sin(t * 5.3) * Math.sin(t * 2.9 + 1) - 0.72) * 2.4 : 0;
    K.spark = toward(K.spark, s.sparks ? 0.94 + 0.05 * Math.sin(t * 13) : crackle, dt, s.sparks ? 14 : 20);
    this.pullRod.position.x = toward(this.pullRod.position.x, CASE.x + (s.apart ? 0.028 : 0), dt, 9);
    this.toggle.rotation.z = toward(this.toggle.rotation.z, s.lamp ? -0.5 : 0.5, dt, 16);
    this.bulbM.emissiveIntensity = K.lamp * 5;
    this.shade.emissiveIntensity = K.lamp * 0.5;
    this.lampHalo.material.opacity = K.lamp * 0.42;
    this.flame.material.opacity = K.candle;
    this.flame.scale.set(1, 0.92 + K.candle * 0.12, 1);
    this.wax.emissiveIntensity = K.candle * 0.16;
    this.candleHalo.material.opacity = K.candle * 0.4;
    this.arc.scale.set(0.006 + (this.pullRod.position.x - CASE.x) * 0.5, 0.0055, 0.0055);
    this.arc.material.opacity = Math.min(1, K.spark);
    this.arcHalo.material.opacity = K.spark * 0.75;
    this.open = toward(this.open, s.curtain ? 1 : 0, dt, 3);
    for (const c of this.curtains) c.scale.x = 1 - this.open * 0.66;
    this.yard.material.opacity = this.open * 0.34 * (this.day ? 0 : 0.93 + 0.07 * Math.sin(t * 37) * Math.sin(t * 5.1));
    const glow = Math.min(1, K.lamp * 0.6 + K.candle * 0.14 + this.open * 0.32);
    this.band.emissiveIntensity = glow * 2.1;
    this.spill.uniforms.uK.value = glow * 0.3;
    this.prismM.emissiveIntensity = glow * 0.35;
    // the metal shines in the colour that falls on it
    this.here.setRGB(...hue(700 - ((this.bulb.position.x - 0.3) / 0.325 + 1.6) * 150));
    this.metal.emissive.copy(this.here).lerp(PALE, s.blind * 0.6);
    this.metal.emissiveIntensity = glow * 0.5 + s.blind * 0.4;
    // the blind has a little weight, and its hinge does not stick any more
    this.lift = toward(this.lift, s.blind, dt, 4.2);
    if (Math.abs(this.lift - s.blind) < 0.002) this.lift = s.blind;
    this.sinker.position.y = 0.44 - this.lift * 0.2;
    this.cord.scale.y = 0.622 - this.sinker.position.y;
    this.cord.position.set(0.197, 0.622 - this.cord.scale.y / 2, 0.025);
    this.light = K.lamp * 0.7 + K.candle * 0.3 + K.spark * 1.1 + this.open * 0.4;
    this.ty.set('#ffcf94').lerp(TINT, Math.min(1, (K.spark * 1.2 + this.open * 0.5) / (0.2 + K.lamp * 0.6 + K.candle * 0.4 + K.spark + this.open * 0.4)));
    this.glow = this.ty;
  }
}
const TINT = new THREE.Color('#a9c8ff'),
  PALE = new THREE.Color('#b9ccff');
