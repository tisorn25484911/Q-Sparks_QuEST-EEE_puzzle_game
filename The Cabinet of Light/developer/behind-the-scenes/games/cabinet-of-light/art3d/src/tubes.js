// Bench I. A rack of three tubes, an induction coil, a holder and a spectroscope.
import * as THREE from 'three';
import {V, painted, toward} from './core.js';
import {Kit, piece, stock, glass, blown, halo, plate} from './kit.js';
import {Bench} from './bench.js';

const Y = 0.285,
  HOLD = V(-0.16, Y, 0.02),
  GLOW = {hydrogen: '#ff5a8a', neon: '#ff5a26', third: '#ffb27a'};
export const RACK = [-1.08, -0.94, -0.8];
// a spectrum tube: two wide ends joined by a neck as thin as a straw, where the light is brightest
const SHAPE = [
  [0, -0.105],
  [0.012, -0.105],
  [0.02, -0.098],
  [0.0215, -0.085],
  [0.0215, -0.07],
  [0.0215, -0.055],
  [0.017, -0.046],
  [0.0065, -0.038],
  [0.0055, -0.028],
  [0.0055, 0],
  [0.0055, 0.028],
  [0.0065, 0.038],
  [0.017, 0.046],
  [0.0215, 0.055],
  [0.0215, 0.07],
  [0.0215, 0.085],
  [0.02, 0.098],
  [0.012, 0.105],
  [0, 0.105]
];
const label = text =>
  painted(256, 90, c => {
    c.clearRect(0, 0, 256, 90);
    if (text) {
      c.fillStyle = '#e8e0ca';
      c.fillRect(0, 0, 256, 90);
      c.strokeStyle = '#7a2b22';
      c.lineWidth = 3;
      c.strokeRect(7, 7, 242, 76);
      c.fillStyle = '#23201a';
      c.font = '700 40px Cardo, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, 128, 48, 220);
    } else {
      c.fillStyle = '#cfc4a6';
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(66, 0);
      c.lineTo(58, 16);
      c.lineTo(71, 30);
      c.lineTo(52, 47);
      c.lineTo(61, 66);
      c.lineTo(46, 90);
      c.lineTo(0, 90);
      c.fill();
      c.strokeStyle = '#7a2b22';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(60, 7);
      c.lineTo(7, 7);
      c.lineTo(7, 83);
      c.lineTo(46, 83);
      c.stroke();
    }
  });

export class Tubes extends Bench {
  constructor(scene, page) {
    super(scene, 'tubes');
    const S = stock(),
      k = new Kit(this.g);
    // the rack
    k.box(0.52, 0.03, 0.15, S.walnut, [-0.94, 0.015, 0.16]);
    for (const x of [-1.17, -0.71]) k.box(0.026, 0.27, 0.075, S.walnut, [x, 0.16, 0.16]);
    k.box(0.5, 0.02, 0.085, S.walnut, [-0.94, 0.12, 0.16]);
    k.box(0.5, 0.02, 0.085, S.walnut, [-0.94, 0.285, 0.16]);
    for (const x of RACK) for (const y of [0.131, 0.296]) k.ring(0.0245, 0.0035, S.brass, [x, y, 0.16], [Math.PI / 2, 0, 0]);
    const tag = plate('GASES', 0.16, 0.022);
    tag.position.set(-0.94, 0.0155, 0.2365);
    this.g.add(tag);
    // the holder: an iron foot, a rod and two sprung clips
    k.turn(
      [
        [0, 0],
        [0.085, 0],
        [0.088, 0.01],
        [0.05, 0.018],
        [0.018, 0.026],
        [0.012, 0.03],
        [0, 0.03]
      ],
      S.iron,
      [HOLD.x, 0, -0.07]
    );
    k.rod(0.0075, 0.46, S.steel, [HOLD.x, 0.25, -0.07]);
    k.ball(0.012, S.brass, [HOLD.x, 0.485, -0.07]);
    for (const s of [-1, 1]) {
      const y = Y + s * 0.118;
      k.box(0.026, 0.022, 0.024, S.ebonite, [HOLD.x, y, -0.07]);
      k.span(0.0042, [HOLD.x, y, -0.06], [HOLD.x, y, HOLD.z - 0.016], S.brass);
      k.ring(0.0145, 0.003, S.brass, [HOLD.x, y, HOLD.z], [Math.PI / 2, 0.4, 0], 5.2);
    }
    // the induction coil
    const cx = -0.5,
      cz = -0.24;
    k.box(0.46, 0.045, 0.21, S.walnut, [cx, 0.032, cz], undefined, 0.008);
    k.box(0.48, 0.012, 0.23, S.walnut, [cx, 0.006, cz]);
    k.rod(0.066, 0.25, S.silk, [cx + 0.02, 0.135, cz], [0, 0, Math.PI / 2], 48);
    for (let i = 0; i < 12; i++) k.ring(0.0662, 0.0011, S.ebonite, [cx - 0.095 + i * 0.021, 0.135, cz], [0, Math.PI / 2, 0], Math.PI * 2, 40);
    for (const x of [-0.112, 0.152])
      k.turn(
        [
          [0, 0],
          [0.083, 0],
          [0.085, 0.004],
          [0.085, 0.012],
          [0.083, 0.016],
          [0, 0.016]
        ],
        S.ebonite,
        [cx + x + 0.008, 0.135, cz],
        [0, 0, Math.PI / 2]
      );
    for (const x of [-0.07, 0.11]) {
      k.rod(0.0055, 0.06, S.brass, [cx + x, 0.23, cz]);
      k.ball(0.0125, S.brass, [cx + x, 0.266, cz]);
    }
    k.rod(0.006, 0.12, S.brass, [cx - 0.175, 0.105, cz]);
    k.box(0.004, 0.09, 0.016, S.steel, [cx - 0.15, 0.115, cz]);
    k.rod(0.014, 0.012, S.iron, [cx - 0.142, 0.15, cz], [0, 0, Math.PI / 2]);
    k.ball(0.01, S.brass, [cx - 0.175, 0.17, cz]);
    const name = plate('T. MAES, BRUXELLES', 0.17, 0.02);
    name.position.set(cx + 0.03, 0.032, cz + 0.106);
    this.g.add(name);
    k.bend(
      [
        [cx - 0.07, 0.266, cz],
        [cx + 0.02, 0.42, cz + 0.02],
        [-0.28, 0.5, -0.12],
        [HOLD.x, Y + 0.13, -0.07]
      ],
      0.0028,
      S.wire,
      40
    );
    k.bend(
      [
        [cx + 0.11, 0.266, cz],
        [cx + 0.2, 0.25, cz + 0.05],
        [-0.25, 0.1, -0.16],
        [HOLD.x, Y - 0.13, -0.07]
      ],
      0.0028,
      S.wire,
      40
    );
    // the spectroscope: a slotted nose towards the tube, a prism under a drum, and an eyepiece towards the crew
    const px = 0.42,
      pz = 0.02,
      a = 0.72,
      dir = V(Math.cos(a), 0, Math.sin(a));
    this.dir = dir;
    for (let i = 0; i < 3; i++) {
      const q = i * 2.094 + 0.5;
      k.bend(
        [
          [px, 0.075, pz],
          [px + Math.cos(q) * 0.07, 0.06, pz + Math.sin(q) * 0.07],
          [px + Math.cos(q) * 0.135, 0.012, pz + Math.sin(q) * 0.135]
        ],
        0.011,
        S.iron,
        20
      );
      k.turn(
        [
          [0, 0],
          [0.016, 0],
          [0.018, 0.006],
          [0.01, 0.014],
          [0, 0.014]
        ],
        S.brass,
        [px + Math.cos(q) * 0.138, 0, pz + Math.sin(q) * 0.138],
        undefined,
        18
      );
    }
    k.turn(
      [
        [0, 0.05],
        [0.03, 0.05],
        [0.034, 0.062],
        [0.018, 0.085],
        [0.015, 0.16],
        [0.024, 0.185],
        [0.024, 0.2],
        [0.105, 0.205],
        [0.112, 0.21],
        [0.112, 0.222],
        [0.106, 0.226],
        [0, 0.226]
      ],
      S.brass,
      [px, 0, pz],
      undefined,
      64
    );
    for (let i = 0; i < 48; i++)
      k.box(
        0.0012,
        0.0012,
        i % 4 ? 0.007 : 0.012,
        S.ebonite,
        [px + Math.cos((i / 48) * 6.283) * 0.1, 0.2268, pz + Math.sin((i / 48) * 6.283) * 0.1],
        [0, (-i / 48) * 6.283 + Math.PI / 2, 0],
        0.0003
      );
    k.turn(
      [
        [0, 0],
        [0.066, 0],
        [0.068, 0.004],
        [0.068, 0.098],
        [0.062, 0.108],
        [0.02, 0.112],
        [0.012, 0.118],
        [0.014, 0.13],
        [0.008, 0.137],
        [0, 0.138]
      ],
      S.enamel,
      [px, 0.227, pz],
      undefined,
      56
    );
    k.ring(0.0685, 0.0025, S.brass, [px, 0.236, pz], [Math.PI / 2, 0, 0]);
    k.ring(0.0685, 0.0025, S.brass, [px, 0.32, pz], [Math.PI / 2, 0, 0]);
    const tube = (from, to, big) => {
      const A = V(...from),
        B = V(...to),
        d = B.clone().sub(A),
        L = d.length(),
        e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())),
        r = [e.x, e.y, e.z],
        b = big;
      k.turn(
        [
          [0, 0],
          [b, 0],
          [b, L * 0.55],
          [b * 1.16, L * 0.56],
          [b * 1.16, L * 0.6],
          [b * 0.86, L * 0.61],
          [b * 0.86, L * 0.93],
          [b * 1.1, L * 0.94],
          [b * 1.1, L],
          [0, L]
        ],
        S.brass,
        from,
        r,
        40
      );
    };
    tube([px - 0.06, Y, pz], [HOLD.x + 0.085, Y, pz], 0.021);
    tube([px + dir.x * 0.06, Y, pz + dir.z * 0.06], [px + dir.x * 0.37, Y, pz + dir.z * 0.37], 0.022);
    k.span(0.007, [px - 0.24, 0.02, pz], [px - 0.24, Y - 0.02, pz], S.brass);
    k.turn(
      [
        [0, 0],
        [0.036, 0],
        [0.038, 0.007],
        [0.012, 0.016],
        [0, 0.016]
      ],
      S.iron,
      [px - 0.24, 0, pz]
    );
    const e0 = [px + dir.x * 0.372, Y, pz + dir.z * 0.372],
      ea = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir));
    this.eye = piece(this.g, e0, q => {
      q.turn(
        [
          [0, -0.004],
          [0.021, -0.004],
          [0.021, 0.024],
          [0.029, 0.03],
          [0.03, 0.037],
          [0.026, 0.041],
          [0.012, 0.038],
          [0.011, 0.034],
          [0, 0.034]
        ],
        S.ebonite,
        [0, 0, 0],
        [ea.x, ea.y, ea.z],
        40
      );
    });
    // two jaws and the screw that opens them
    k.box(0.006, 0.05, 0.05, S.steel, [HOLD.x + 0.082, Y, pz], undefined, 0.002);
    this.jaws = [-1, 1].map(s => piece(this.g, [HOLD.x + 0.077, Y, pz + s * 0.012], q => q.box(0.004, 0.034, 0.02, S.ebonite, [0, 0, 0], undefined, 0.001)));
    this.screw = piece(this.g, [HOLD.x + 0.088, Y, pz + 0.03], q => {
      q.rod(0.003, 0.02, S.steel, [0, 0, 0.004], [Math.PI / 2, 0, 0], 12);
      q.turn(
        [
          [0, 0],
          [0.0155, 0],
          [0.017, 0.002],
          [0.017, 0.013],
          [0.0155, 0.015],
          [0, 0.015]
        ],
        S.brass,
        [0, 0, 0.012],
        [Math.PI / 2, 0, 0],
        28
      );
      for (let i = 0; i < 14; i++)
        q.box(0.0022, 0.0022, 0.012, S.dull, [Math.cos((i / 14) * 6.283) * 0.0168, Math.sin((i / 14) * 6.283) * 0.0168, 0.0195], undefined, 0.0004);
      q.box(0.002, 0.012, 0.001, S.ebonite, [0, 0.007, 0.0272], undefined, 0.0003);
    });
    // the switch on the coil's foot
    k.turn(
      [
        [0, 0],
        [0.024, 0],
        [0.024, 0.006],
        [0, 0.006]
      ],
      S.ebonite,
      [cx + 0.16, 0.055, cz + 0.07]
    );
    this.key = piece(this.g, [cx + 0.16, 0.061, cz + 0.07], q => {
      q.box(0.012, 0.008, 0.075, S.brass, [0, 0.006, 0.02]);
      q.rod(0.0045, 0.02, S.brass, [0, 0.014, 0.05]);
      q.ball(0.0105, S.ivory, [0, 0.03, 0.05]);
    });
    k.done();
    // the three tubes
    this.tubes = ['hydrogen', 'neon', 'third'].map((id, i) => {
      const g = new THREE.Group();
      this.g.add(g);
      const shell = glass({base: 0.09, rim: 0.85, color: '#3b4845', shine: 2, emissive: GLOW[id], glow: 0, side: THREE.DoubleSide}),
        body = new THREE.Mesh(blown(SHAPE, 44, 6), shell);
      g.add(body);
      const core = new THREE.MeshBasicMaterial({color: GLOW[id], transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false}),
        line = new THREE.Mesh(
          blown(
            [
              [0.0005, -0.09],
              [0.012, -0.08],
              [0.0125, -0.068],
              [0.011, -0.055],
              [0.0036, -0.042],
              [0.0034, -0.03],
              [0.0034, 0],
              [0.0034, 0.03],
              [0.0036, 0.042],
              [0.011, 0.055],
              [0.0125, 0.068],
              [0.012, 0.08],
              [0.0005, 0.09]
            ],
            28
          ),
          core
        );
      g.add(line);
      const caps = piece(g, [0, 0, 0], q => {
        for (const s of [-1, 1]) {
          q.turn(
            [
              [0, 0],
              [0.014, 0],
              [0.0145, 0.012],
              [0.006, 0.018],
              [0.004, 0.024],
              [0, 0.025]
            ].map(p => [p[0], p[1]]),
            S.brass,
            [0, s * 0.102, 0],
            s < 0 ? [Math.PI, 0, 0] : [0, 0, 0],
            24
          );
        }
      });
      const paper = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0226, 0.0226, 0.026, 40, 1, true, -1.35, 2.7),
        new THREE.MeshStandardMaterial({map: label(id === 'third' ? '' : id[0].toUpperCase() + id.slice(1)), transparent: true, roughness: 0.85, side: THREE.DoubleSide})
      );
      paper.position.y = -0.07;
      g.add(paper);
      const h = halo(GLOW[id], 0.34, 0);
      g.add(h);
      const home = V(RACK[i], 0.212, 0.16);
      g.position.copy(home);
      const o = {id, g, shell, core, halo: h, home, lit: 0, paper};
      this.part('tube:' + id, [body, caps], {kind: 'move', reach: [0.07, 0.25, 0.07], on: g, plane: 'up'});
      return o;
    });
    // the atlas lies open beside the spectroscope
    this.page = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.29), new THREE.MeshStandardMaterial({map: page, roughness: 0.92, envMapIntensity: 0.3}));
    const book = new Kit(this.g, {at: [0.99, 0, 0.14], turn: -0.2});
    book.box(0.44, 0.012, 0.32, S.mahogany, [0, 0.006, 0]);
    book.box(0.415, 0.014, 0.3, S.paper, [0, 0.018, 0]);
    this.page.rotation.x = -Math.PI / 2;
    this.page.position.y = 0.0258;
    this.page.receiveShadow = true;
    book.done().add(this.page);
    this.part('atlas', [this.page], {reach: [0.42, 0.3, 0.04], top: V(0, 0.02, 0), foot: V(0, -0.02, 0)});
    const arm = [0.14, 0.24].map(d => [0.12, 0.09, 0.12, px + dir.x * d, Y, pz + dir.z * d]);
    this.part('eye', [this.eye], {reach: [0.09, 0.09, 0.09, dir.x * 0.02, 0, dir.z * 0.02], whole: [[0.22, 0.38, 0.22, px, 0.19, pz], ...arm]});
    this.part('coil', [this.key], {
      reach: [0.08, 0.07, 0.13, 0, 0.02, 0.02],
      whole: [[0.48, 0.29, 0.23, cx, 0.145, cz]],
      tag: [-0.57, 0.25, -0.24] // it hangs over the far end of the coil, clear of the tube that glows
    });
    this.part('slit', [this.screw], {kind: 'turn', reach: [0.06, 0.07, 0.06, 0, 0, 0.02]});
    const eyeAt = V(...e0).addScaledVector(dir, 0.06);
    this.view('bench', [0.36, 0.62, 1.95], [-0.03, 0.17, 0], [2.74, 0.9]);
    this.view('close', [eyeAt.x + dir.x * 0.075, eyeAt.y + 0.004, eyeAt.z + dir.z * 0.075], [eyeAt.x - dir.x, Y, eyeAt.z - dir.z], [0.06, 0.06]);
    this.lightAt = this.at(HOLD.x, Y, HOLD.z + 0.14);
  }
  update(t, dt, s) {
    this.glow = this.glow || new THREE.Color();
    let sum = 0;
    for (const u of this.tubes) {
      const held = s.held === u.id,
        drag = this.drag && this.drag.id === 'tube:' + u.id ? this.drag.pos : null,
        to = drag || (held ? HOLD : u.home);
      u.g.userData.to = drag ? null : to;
      if (drag) u.g.position.lerp(to, 1 - Math.exp(-dt * 26));
      else {
        const p = u.g.position,
          far = Math.hypot(p.x - to.x, p.z - to.z),
          lift = Math.min(0.12, far * 0.35),
          k = 1 - Math.exp(-dt * 7);
        p.x += (to.x - p.x) * k;
        p.z += (to.z - p.z) * k;
        p.y += (to.y + lift - p.y) * (1 - Math.exp(-dt * 12));
      }
      const on = held && s.coil && !drag && u.g.position.distanceTo(HOLD) < 0.03 ? 1 : 0,
        f = on ? 0.93 + 0.05 * Math.sin(t * 61) + 0.03 * Math.sin(t * 23.7) : 0;
      u.lit = toward(u.lit, f, dt, on ? 16 : 9);
      u.core.opacity = u.lit;
      u.shell.emissiveIntensity = u.lit * 0.32;
      u.halo.material.opacity = u.lit * 0.34;
      if (u.lit > sum) {
        sum = u.lit;
        this.glow.set(GLOW[u.id]);
      }
    }
    this.light = sum * 1.5;
    this.key.rotation.y = toward(this.key.rotation.y, s.coil ? 0.55 : -0.55, dt, 12);
    const w = 0.0104 + s.open * 0.00045;
    this.jaws.forEach((j, i) => {
      j.position.z = toward(j.position.z, 0.02 + (i ? 1 : -1) * w, dt, 10);
    });
    this.screw.rotation.z = toward(this.screw.rotation.z, -s.open * 0.55, dt, 12);
  }
}
