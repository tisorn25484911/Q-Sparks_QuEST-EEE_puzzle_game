// Bench I. An electron gun, a nickel crystal on a post, and a brass cup that swings round it on an arm. A meter shows what the cup catches.
import * as THREE from 'three';
import {V, toward} from './core.js';
import {Kit, piece, stock, glass, blown, halo, plate} from './kit.js';
import {Bench, beam, under} from './bench.js';
import {dialFace} from './sheets.js';
import {sundries, book, pencil, skein, pliers, jar} from './things.js';

// The crystal stands here. One unit of the game's distance is U metres. Angles are counted from the line of the gun, which comes from -x
const X0 = 0.1,
  Z0 = -0.27,
  Y = 0.2,
  U = 0.19,
  RAD = Math.PI / 180,
  METER = V(1.06, 0, -0.2),
  PAPER = 0.99, // where the strip lies, clear of the way of the cup
  LINES = [36, 54, 108, 144]; // the scratches in the bench, as in engine.js
export class Nickel extends Bench {
  constructor(scene, pics) {
    super(scene, 'dg');
    const S = stock(),
      k = new Kit(this.g),
      G = sundries(),
      bare = new THREE.MeshStandardMaterial({color: '#a57c4c', roughness: 0.88, envMapIntensity: 0.2}),
      lead = new THREE.MeshStandardMaterial({color: '#2a1c14', roughness: 0.7, envMapIntensity: 0.3});
    // the scratches, down to the bare wood: the line of the gun right across, and four more from the foot of the crystal. Each has a dark side,
    // where the edge of the cut throws its shadow. They end at the arc that was drawn first, with a pencil on a string
    const R = 0.745,
      cut = a => {
        const c = Math.cos(a * RAD),
          s = Math.sin(a * RAD),
          m = R / 2 + 0.025;
        k.box(R - 0.05, 0.0016, 0.0034, bare, [X0 - c * m, 0.0005, Z0 + s * m], [0, a * RAD, 0], 0.0003);
        k.box(R - 0.05, 0.0014, 0.0013, lead, [X0 - c * m - s * 0.0023, 0.0005, Z0 + s * m - c * 0.0023], [0, a * RAD, 0], 0.0002);
      };
    for (const a of [0, ...LINES, 180]) cut(a);
    k.ring(R + 0.012, 0.0008, lead, [X0, 0.0006, Z0], [Math.PI / 2, 0, 0], Math.PI, 120);
    // the post with the crystal
    k.turn([[0, 0], [0.05, 0], [0.052, 0.008], [0.03, 0.016], [0.012, 0.024], [0.0085, 0.03], [0.0085, Y - 0.03], [0.016, Y - 0.026], [0.016, Y - 0.018], [0, Y - 0.018]], S.steel, [X0, 0, Z0], undefined, 36);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * 6.283 + 0.4,
        q = r => [X0 + Math.cos(a) * r, 0, Z0 + Math.sin(a) * r];
      k.bend([[...q(0.012)].map((v, j) => (j === 1 ? Y - 0.024 : v)), q(0.026).map((v, j) => (j === 1 ? Y - 0.016 : v)), q(0.022).map((v, j) => (j === 1 ? Y + 0.001 : v))], 0.0018, S.brass, 14, 8);
      k.screw([...q(0.04)].map((v, j) => (j === 1 ? 0.0105 : v)), [0, 0, 0], 0.0055, S.brass);
    }
    const cube = new THREE.OctahedronGeometry(0.031, 1),
      c0 = cube.attributes.position;
    // the corners of the eight-sided crystal are cut off, as they grow in the melt
    for (let i = 0; i < c0.count; i++) {
      const v = V().fromBufferAttribute(c0, i),
        most = Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)),
        sum = Math.abs(v.x) + Math.abs(v.y) + Math.abs(v.z);
      v.multiplyScalar(Math.min(0.027 / most, 0.0385 / sum));
      c0.setXYZ(i, v.x, v.y, v.z);
    }
    cube.computeVertexNormals();
    const nickel = new THREE.Mesh(cube, new THREE.MeshStandardMaterial({color: '#eef0ea', metalness: 0.72, roughness: 0.26, flatShading: true, envMapIntensity: 1.7, emissive: '#7fc4ff', emissiveIntensity: 0}));
    nickel.position.set(X0, Y, Z0);
    nickel.rotation.set(0.2, 0.55, 0);
    nickel.castShadow = true;
    this.g.add(nickel);
    this.crystal = nickel;
    // the gun: a steel barrel in two brass saddles, with a glass neck behind
    const gx = X0 - 0.98;
    k.turn([[0, 0], [0.043, 0], [0.047, 0.006], [0.047, 0.2], [0.04, 0.206], [0.04, 0.222], [0.047, 0.228], [0.047, 0.29], [0.034, 0.3], [0.02, 0.32], [0.02, 0.36], [0.011, 0.362], [0.011, 0.34], [0, 0.34]], S.steel, [gx - 0.16, Y, Z0], [0, 0, -Math.PI / 2], 48);
    for (const x of [0.02, 0.2]) k.ring(0.0475, 0.005, S.brass, [gx - 0.16 + x, Y, Z0], [0, Math.PI / 2, 0]);
    for (const x of [gx - 0.1, gx + 0.09]) {
      k.box(0.03, Y - 0.05, 0.06, S.walnut, [x, (Y - 0.05) / 2, Z0], undefined, 0.004);
      k.box(0.036, 0.014, 0.1, S.brass, [x, Y - 0.052, Z0], undefined, 0.003);
    }
    k.box(0.36, 0.024, 0.2, S.walnut, [gx, 0.012, Z0], undefined, 0.006);
    // the neck is clear glass. In it glows a short coil of wire, on two pins
    const neck = new THREE.Mesh(
      blown([[0.019, -0.004], [0.024, 0.008], [0.036, 0.03], [0.041, 0.058], [0.036, 0.086], [0.021, 0.104], [0.014, 0.112], [0.013, 0.128]], 44),
      glass({base: 0.05, rim: 0.8, color: '#33413f', shine: 2, emissive: '#ff9a4a', glow: 0, side: THREE.DoubleSide})
    );
    neck.position.set(gx - 0.155, Y, Z0);
    neck.rotation.z = Math.PI / 2;
    this.g.add(neck);
    this.neck = neck;
    const nx = gx - 0.155;
    k.turn([[0, 0], [0.0165, 0], [0.018, 0.003], [0.018, 0.026], [0.014, 0.03], [0, 0.03]], S.ebonite, [nx - 0.12, Y, Z0], [0, 0, Math.PI / 2], 32);
    k.ring(0.0165, 0.0018, S.brass, [nx - 0.121, Y, Z0], [0, Math.PI / 2, 0], Math.PI * 2, 32);
    for (const q of [-1, 1]) {
      k.span(0.0013, [nx - 0.118, Y, Z0 + q * 0.008], [nx - 0.066, Y, Z0 + q * 0.0125], S.steel, 8);
      k.rod(0.0028, 0.016, S.brass, [nx - 0.158, Y, Z0 + q * 0.0075], [0, 0, Math.PI / 2], 10);
    }
    this.hot = new THREE.MeshStandardMaterial({color: '#5a3a22', emissive: '#ffa04a', emissiveIntensity: 0, roughness: 0.6});
    const coil = Array.from({length: 61}, (_, i) => V(nx - 0.066 + Math.cos((i / 60) * Math.PI * 14) * 0.0042, Y + Math.sin((i / 60) * Math.PI * 14) * 0.0042, Z0 - 0.0125 + (i / 60) * 0.025));
    this.g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 120, 0.0009, 6), this.hot));
    this.ember = halo('#ff9a4a', 0.2, 0);
    this.ember.position.set(nx - 0.066, Y, Z0);
    this.g.add(this.ember);
    const tag = plate('GUN', 0.07, 0.02);
    tag.position.set(gx, 0.013, Z0 + 0.1015);
    this.g.add(tag);
    // switch and knob, on an ebonite box in front of the gun
    const bx = gx - 0.12,
      bz = 0.13;
    k.box(0.26, 0.1, 0.15, S.ebonite, [bx, 0.05, bz], undefined, 0.008);
    k.box(0.27, 0.012, 0.16, S.walnut, [bx, 0.006, bz]);
    this.lever = piece(this.g, [bx - 0.06, 0.1, bz], q => {
      q.box(0.012, 0.008, 0.075, S.brass, [0, 0.006, 0.02]);
      q.rod(0.0045, 0.02, S.brass, [0, 0.014, 0.05]);
      q.ball(0.0115, S.ivory, [0, 0.03, 0.05]);
    });
    k.turn([[0, 0], [0.038, 0], [0.038, 0.003], [0, 0.003]], S.ivory, [bx + 0.06, 0.1, bz], undefined, 40);
    this.knob = piece(this.g, [bx + 0.06, 0.103, bz], q => {
      q.turn([[0, 0], [0.024, 0], [0.026, 0.003], [0.023, 0.02], [0, 0.022]], S.brass, [0, 0, 0], undefined, 32);
      q.box(0.003, 0.002, 0.018, S.ebonite, [0, 0.0225, -0.012], undefined, 0.0004);
    });
    // the ends of the barrel: fine screws in the flange, and a brass ring with a milled edge
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283;
      k.screw([gx + 0.056 - 0.0005, Y + Math.cos(a) * 0.0425, Z0 + Math.sin(a) * 0.0425], [0, 0, -Math.PI / 2], 0.0035, S.brass);
    }
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * 6.283;
      k.box(0.016, 0.0022, 0.0022, S.brass, [gx - 0.075, Y + Math.cos(a) * 0.0482, Z0 + Math.sin(a) * 0.0482], [a, 0, 0], 0.0005);
    }
    k.turn([[0.046, -0.01], [0.0478, -0.009], [0.0478, 0.009], [0.046, 0.01]], S.brass, [gx - 0.075, Y, Z0], [0, 0, Math.PI / 2], 56);
    for (const x of [-0.1, 0.09]) for (const q of [-1, 1]) {
      k.rod(0.0035, 0.06, S.brass, [gx + x, Y - 0.022, Z0 + q * 0.052], undefined, 12);
      k.ball(0.0058, S.brass, [gx + x, Y + 0.012, Z0 + q * 0.052], 14);
    }
    for (const x of [-0.16, 0.16]) for (const q of [-1, 1]) k.screw([gx + x, 0.024, Z0 + q * 0.082], undefined, 0.0065);
    // two wires, twisted, from the box to the pins
    for (const q of [-1, 1])
      k.bend(
        Array.from({length: 26}, (_, i) => {
          const u = i / 25,
            path = new THREE.CatmullRomCurve3([[bx + 0.02, 0.06, bz - 0.076], [bx + 0.03, 0.012, bz - 0.13], [gx - 0.24, 0.012, Z0 + 0.1], [gx - 0.35, 0.09, Z0 + 0.03], [nx - 0.166, Y, Z0]].map(p => V(...p))).getPoint(u),
            w = 0.0032 * (1 - u) + 0.0075 * u;
          return [path.x, path.y + Math.cos(u * 40) * 0.0026 * (1 - u), path.z + (u > 0.93 ? q * w : Math.sin(u * 40 + (q > 0 ? 0 : Math.PI)) * 0.0032)];
        }),
        0.0021,
        q > 0 ? S.silk : S.wire,
        120,
        8
      );
    // four feet and four screws under the box, and its two terminals
    for (const x of [-0.115, 0.115]) for (const z of [-0.06, 0.06]) k.screw([bx + x, 0.1, bz + z], undefined, 0.0055, S.brass);
    for (const x of [0.005, 0.035]) k.turn([[0, 0], [0.006, 0], [0.006, 0.012], [0.0085, 0.014], [0.0085, 0.021], [0, 0.023]], S.brass, [bx + x, 0.1, bz - 0.056], undefined, 18);
    // the arm turns about the post, and the cup slides on it
    const arm = (this.arm = new THREE.Group());
    arm.position.set(X0, 0, Z0);
    this.g.add(arm);
    piece(arm, [0, 0, 0], q => {
      q.box(0.7, 0.005, 0.016, S.brass, [-0.38, 0.0315, 0], undefined, 0.0015);
      q.turn([[0.013, 0.026], [0.024, 0.026], [0.024, 0.038], [0.013, 0.038]], S.brass, [0, 0, 0], undefined, 32);
      for (let i = 0; i < 12; i++) q.box(0.0012, 0.0008, i % 3 ? 0.007 : 0.012, S.ebonite, [-0.17 - i * 0.047, 0.0344, 0], undefined, 0.0002);
    });
    this.loose.push(arm);
    under(arm, 0.76, 0.075, {bar: true, x: -0.38, dark: 0.5});
    const cup = (this.cup = new THREE.Group());
    arm.add(cup);
    under(cup, 0.2, 0.19, {dark: 0.9});
    const body = piece(cup, [0, 0, 0], q => {
      q.turn([[0, 0], [0.052, 0], [0.055, 0.008], [0.034, 0.02], [0.014, 0.027], [0, 0.027]], S.ebonite, [0, 0, 0], undefined, 40);
      q.rod(0.007, Y - 0.05, S.brass, [0, 0.03 + (Y - 0.05) / 2, 0]);
      q.turn([[0.024, 0], [0.034, 0], [0.036, 0.004], [0.036, 0.062], [0.033, 0.068], [0.008, 0.07], [0, 0.07], [0, 0.064], [0.029, 0.062], [0.029, 0.004]], S.brass, [0.034, Y, 0], [0, 0, Math.PI / 2], 44);
      q.ring(0.0365, 0.0025, S.dull, [0.02, Y, 0], [0, Math.PI / 2, 0]);
      for (const x of [-0.018, 0.022]) q.ring(0.0362, 0.0016, S.brass, [x, Y, 0], [0, Math.PI / 2, 0], Math.PI * 2, 48);
      q.turn([[0, 0], [0.011, 0], [0.012, 0.004], [0.0085, 0.02], [0, 0.022]], S.brass, [0, Y - 0.05, 0], undefined, 24);
      q.turn([[0, 0], [0.0068, 0], [0.0068, 0.012], [0.0095, 0.014], [0.0095, 0.02], [0, 0.022]], S.brass, [-0.036, Y, 0], [0, 0, Math.PI / 2], 18);
      for (let i = 0; i < 3; i++) q.screw([Math.cos(i * 2.094) * 0.042, 0.0155, Math.sin(i * 2.094) * 0.042], undefined, 0.0042, S.brass);
      q.bend([[-0.05, Y, 0], [-0.075, Y - 0.03, 0.006], [-0.05, 0.09, 0.012], [-0.012, 0.04, 0.014]], 0.0016, S.silk, 30, 7);
    });
    this.screw = piece(cup, [0, 0.042, 0.022], q => {
      q.turn([[0, 0], [0.013, 0], [0.0145, 0.003], [0.0145, 0.011], [0, 0.013]], S.brass, [0, 0, 0], [Math.PI / 2, 0, 0], 24);
      q.box(0.004, 0.03, 0.004, S.brass, [0, 0, 0.009], undefined, 0.001);
    });
    this.part('cup', [body], {kind: 'move', on: cup, reach: [0.12, 0.3, 0.12, 0, 0.14, 0], polar: true});
    this.part('clamp', [this.screw], {reach: [0.05, 0.05, 0.04, 0, 0, 0.01]});
    // the meter: a walnut case, a paper dial behind glass and a long needle
    const mk = new Kit(this.g, {at: METER.toArray(), turn: -0.3});
    mk.box(0.46, 0.4, 0.15, S.walnut, [0, 0.21, 0], undefined, 0.012);
    mk.box(0.49, 0.02, 0.18, S.walnut, [0, 0.42, 0]);
    mk.box(0.49, 0.03, 0.18, S.walnut, [0, 0.015, 0]);
    for (const s of [-1, 1]) {
      mk.box(0.404, 0.013, 0.013, S.brass, [0, 0.235 + s * 0.14, 0.079]);
      mk.box(0.013, 0.293, 0.013, S.brass, [s * 0.196, 0.235, 0.079]);
    }
    for (const x of [-0.15, 0.15]) mk.turn([[0, 0], [0.012, 0], [0.012, 0.018], [0.016, 0.021], [0.016, 0.031], [0, 0.034]], S.brass, [x, 0.43, 0], undefined, 24);
    this.meter = mk.done();
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.2731), new THREE.MeshStandardMaterial({map: dialFace(), roughness: 0.8, envMapIntensity: 0.35}));
    face.position.set(0, 0.235, 0.0762);
    face.receiveShadow = true;
    this.meter.add(face);
    this.needle = piece(this.meter, [0, 0.235 - 0.1009, 0.079], q => {
      q.box(0.0022, 0.164, 0.0012, S.ebonite, [0, 0.082, 0], undefined, 0.0004);
      q.turn([[0, 0], [0.0125, 0], [0.0125, 0.004], [0, 0.006]], S.brass, [0, 0, 0.0008], [Math.PI / 2, 0, 0], 24);
    });
    const cover = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.2731), glass({base: 0, rim: 0.12}));
    cover.position.set(0, 0.235, 0.086);
    this.meter.add(cover);
    this.part('meter', [face], {reach: [0.42, 0.3, 0.04], whole: [[0.46, 0.44, 0.16, 0, 0.22, 0]], wholeOn: this.meter});
    k.bend([[METER.x - 0.13, 0.45, METER.z + 0.04], [METER.x - 0.26, 0.4, Z0 - 0.06], [X0 + 0.34, 0.05, Z0 - 0.13], [X0 + 0.06, 0.02, Z0 - 0.06]], 0.003, S.wire, 60);
    // her slate on a small easel, behind the gun
    const sl = new Kit(this.g, {at: [X0 - 0.36, 0, -0.42]});
    sl.box(0.44, 0.022, 0.05, S.walnut, [0, 0.011, 0.02]);
    for (const x of [-0.15, 0.15]) sl.span(0.007, [x, 0, -0.045], [x * 0.9, 0.3, -0.01], S.walnut);
    const sg = sl.g,
      slate = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.247), new THREE.MeshStandardMaterial({map: pics.slate, roughness: 0.9, envMapIntensity: 0.3})),
      hold = new THREE.Group();
    hold.position.set(0, 0.162, 0.012);
    hold.rotation.x = -0.14;
    slate.position.z = 0.0085;
    hold.add(slate);
    piece(hold, [0, 0, 0], q => {
      q.box(0.424, 0.27, 0.012, S.walnut, [0, 0, 0], undefined, 0.003);
    });
    sg.add(hold);
    sl.done();
    this.part('slate', [slate], {reach: [0.42, 0.27, 0.05]});
    // the strip lies in front of the meter
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.221), new THREE.MeshStandardMaterial({map: pics.strip, color: '#a89f8b', roughness: 0.94, envMapIntensity: 0.25}));
    paper.rotation.set(-Math.PI / 2, 0, 0);
    paper.position.set(PAPER, 0.009, 0.24);
    paper.receiveShadow = true;
    this.g.add(paper);
    k.box(0.43, 0.007, 0.25, S.mahogany, [PAPER, 0.0035, 0.24], undefined, 0.002);
    for (const x of [-0.195, 0.195]) for (const z of [0.135, 0.345]) k.turn([[0, 0], [0.0062, 0], [0.0052, 0.0024], [0, 0.0034]], S.brass, [PAPER + x, 0.009, z], undefined, 18);
    this.part('strip', [paper], {reach: [0.42, 0.24, 0.03]});
    // what lies about: her notebook with a pencil on it, spare wire, pliers and a jar of screws. The middle stays free for the cup
    book(k, [-1.03, 0, 0.34], 0.15, 0.02, 0.2, 0.34, G.leather);
    pencil(k, [-1.02, 0.02, 0.34], 1.05, 0.14);
    skein(k, [-0.76, 0, 0.36], 0.042, S.copper, 10, 7);
    pliers(k, [-1.27, 0, 0.12], 2.9);
    jar(k, this.g, [-1.27, 0, -0.41], 0.036, 0.085, S.dull, 0.42);
    k.done();
    this.part('gun', [this.lever], {reach: [0.08, 0.07, 0.13, 0, 0.02, 0.02], whole: [[0.42, 0.28, 0.16, gx, 0.14, Z0], [0.27, 0.12, 0.16, bx, 0.06, bz]]});
    this.part('beam', [this.knob], {kind: 'turn', reach: [0.08, 0.06, 0.08, 0, 0.01, 0]});
    const line = new THREE.Group();
    line.position.z = Z0;
    this.g.add(line);
    // each ray has a thin bright middle and a wide faint edge
    this.ray = [beam(line, 0.004, 0.003), beam(line, 0.022, 0.015)];
    this.spray = [beam(arm, 0.012, 0.0035), beam(arm, 0.034, 0.012)];
    this.tip = halo('#8fd0ff', 0.22, 0);
    this.tip.position.set(X0, Y, Z0);
    this.g.add(this.tip);
    this.view('bench', [0.12, 0.95, 1.72], [0.05, 0.13, 0.0], [2.72, 0.92]);
    this.view('close', [X0, 1.5, 0.62], [X0, 0, 0.02], [1.72, 1.0]);
    this.lightAt = this.at(X0 - 0.03, Y + 0.02, Z0 + 0.03);
    this.lightColour = '#a9d8ff';
    this.n = 52 * RAD;
    this.v = 0;
    this.k = 0;
  }
  // a point under the pointer becomes an angle and a distance
  drag(p) {
    const x = p.x - X0,
      z = Math.max(0, p.z - Z0);
    return {angle: Math.atan2(z, -x) / RAD, reach: Math.hypot(x, z) / U};
  }
  update(t, dt, s) {
    this.arm.rotation.y = toward(this.arm.rotation.y, s.angle * RAD, dt, 16);
    this.cup.position.x = toward(this.cup.position.x, -s.reach * U, dt, 16);
    this.screw.rotation.z = toward(this.screw.rotation.z, s.held ? Math.PI / 2 : 0, dt, 10);
    this.lever.rotation.y = toward(this.lever.rotation.y, s.gun ? 0.55 : -0.55, dt, 12);
    this.knob.rotation.y = toward(this.knob.rotation.y, (0.5 - s.beam / 100) * 4.4, dt, 12);
    this.k = toward(this.k, s.gun ? 0.35 + s.beam / 150 : 0, dt, 9);
    const f = this.k * (0.96 + 0.04 * Math.sin(t * 31));
    [0.42, 0.13].forEach((q, i) => {
      this.ray[i].set(X0 - 0.765, X0 - 0.02, Y, f * q, '#8fd0ff');
      this.ray[i].time(t * 3);
      this.spray[i].set(this.cup.position.x + 0.034, -0.022, Y, f * s.needle * q * 0.9, '#8fd0ff');
      this.spray[i].time(t * 3 + 2);
    });
    this.crystal.material.emissiveIntensity = f * 0.5;
    this.neck.material.emissiveIntensity = f * 0.05;
    this.hot.emissiveIntensity = f * 5;
    this.ember.material.opacity = f * 0.42;
    this.tip.material.opacity = f * 0.45;
    this.light = f * 0.09;
    const goal = (52 - 104 * Math.min(1, s.needle)) * RAD,
      n = Math.max(1, Math.ceil(dt / 0.004));
    for (let i = 0; i < n; i++) {
      const h = dt / n;
      this.v += ((goal - this.n) * 70 - this.v * 8.5) * h;
      this.n += this.v * h;
    }
    this.needle.rotation.z = this.n;
  }
}
