// Bench IV. One long glass tube with the air drawn out: an electron gun in its neck, a plate with two slits, and a wide face that shines green where an electron lands.
import * as THREE from 'three';
import {V, painted, toward, clamp01} from './core.js';
import {Kit, piece, stock, glass, blown, halo, plate} from './kit.js';
import {Bench, beam} from './bench.js';

const Y = 0.335,
  TURN = 0.42,
  SLIT = 0.17,
  WATCH = 0.052,
  FACE = -0.6,
  R = 0.176,
  WIDE = 0.158;
export const COLD = '#cfe3ff',
  GREEN = '#7dffb0';
const lathe = (pts, mat, seg = 64) => {
  const m = new THREE.Mesh(blown(pts, seg), mat);
  m.rotation.z = Math.PI / 2;
  return m;
};

export class Slits extends Bench {
  constructor(scene, screen) {
    super(scene, 'slits');
    const S = stock(),
      T = (this.t = new THREE.Group());
    T.position.set(0.16, 0, -0.03);
    T.rotation.y = TURN;
    this.g.add(T);
    const k = new Kit(T),
      side = [0, 0, Math.PI / 2];
    // two walnut cradles, and a ring that holds the wide face
    for (const [x, w, top] of [
      [0.56, 0.05, Y - 0.05],
      [-0.3, 0.06, Y - 0.098]
    ]) {
      k.box(w, top, 0.15, S.walnut, [x, top / 2, 0], undefined, 0.006);
      k.box(w + 0.05, 0.022, 0.24, S.walnut, [x, 0.011, 0]);
    }
    k.box(0.08, 0.026, 0.34, S.walnut, [FACE + 0.045, 0.013, 0]);
    for (const z of [-0.13, 0.13])
      k.turn(
        [
          [0, 0],
          [0.02, 0],
          [0.022, 0.01],
          [0.011, 0.022],
          [0.011, 0.1],
          [0.016, 0.106],
          [0.016, 0.116],
          [0.009, 0.12],
          [0.009, 0.23],
          [0, 0.23]
        ],
        S.brass,
        [FACE + 0.045, 0.026, z],
        undefined,
        24
      );
    k.turn(
      [
        [R + 0.001, -0.022],
        [R + 0.014, -0.022],
        [R + 0.018, -0.017],
        [R + 0.018, 0.017],
        [R + 0.014, 0.022],
        [R - 0.008, 0.022],
        [R - 0.008, 0.017],
        [R + 0.001, 0.012],
        [R + 0.001, -0.022]
      ],
      S.brass,
      [FACE + 0.02, Y, 0],
      side,
      96
    );
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283 + 0.39;
      k.screw([FACE - 0.0025, Y + Math.cos(a) * (R + 0.006), Math.sin(a) * (R + 0.006)], side, 0.006);
    }
    // the drum with the slit plate inside, and a brass block on top for the two shutters
    k.turn(
      [
        [0.03, -0.055],
        [0.094, -0.055],
        [0.098, -0.05],
        [0.098, -0.038],
        [0.086, -0.034],
        [0.086, 0.034],
        [0.098, 0.038],
        [0.098, 0.05],
        [0.094, 0.055],
        [0.05, 0.055]
      ],
      S.brass,
      [SLIT, Y, 0],
      side,
      80
    );
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283;
      for (const s of [-1, 1])
        k.turn(
          [
            [0, 0],
            [0.0065, 0],
            [0.0065, 0.004],
            [0, 0.0045]
          ],
          S.steel,
          [SLIT + s * 0.055, Y + Math.cos(a) * 0.086, Math.sin(a) * 0.086],
          [0, 0, (-s * Math.PI) / 2],
          6
        );
    }
    k.box(0.046, 0.066, 0.15, S.brass, [SLIT, Y + 0.115, 0], undefined, 0.005);
    k.box(0.11, 0.02, 0.15, S.walnut, [SLIT, 0.01, 0]);
    k.box(0.055, Y - 0.1, 0.09, S.walnut, [SLIT, (Y - 0.1) / 2 + 0.01, 0], undefined, 0.006);
    this.shutters = [-1, 1].map((s, i) => {
      const p = plate(i ? 'B' : 'A', 0.036, 0.036, {kind: 'enamel', size: 0.7, fine: 3});
      p.rotation.y = -Math.PI / 2;
      p.position.set(SLIT - 0.0245, Y + 0.115, s * 0.036);
      T.add(p);
      k.turn(
        [
          [0, 0],
          [0.012, 0],
          [0.012, 0.006],
          [0.008, 0.01],
          [0, 0.01]
        ],
        S.dull,
        [SLIT, Y + 0.148, s * 0.036],
        undefined,
        20
      );
      return piece(T, [SLIT, Y + 0.15, s * 0.036], q => {
        q.rod(0.0045, 0.08, S.steel, [0, 0.03, 0], undefined, 14);
        q.turn(
          [
            [0, 0],
            [0.007, 0],
            [0.013, 0.006],
            [0.0145, 0.014],
            [0.011, 0.022],
            [0, 0.026]
          ],
          S.ivory,
          [0, 0.068, 0],
          undefined,
          24
        );
      });
    });
    // the gun: an ebonite cap, and steel cylinders one behind the other in the neck
    k.turn(
      [
        [0, -0.03],
        [0.034, -0.03],
        [0.038, -0.025],
        [0.038, 0.03],
        [0.034, 0.036],
        [0, 0.036]
      ],
      S.ebonite,
      [0.855, Y, 0],
      side,
      40
    );
    k.ring(0.0382, 0.0022, S.brass, [0.835, Y, 0], [0, Math.PI / 2, 0]);
    for (const [x, r, l] of [
      [0.74, 0.0155, 0.07],
      [0.655, 0.0175, 0.05],
      [0.575, 0.0175, 0.05]
    ]) {
      k.turn(
        [
          [r - 0.0012, -l / 2],
          [r, -l / 2],
          [r, l / 2],
          [r - 0.0012, l / 2]
        ],
        S.steel,
        [x, Y, 0],
        side,
        32
      );
      k.ring(r, 0.0016, S.steel, [x - l / 2, Y, 0], [0, Math.PI / 2, 0], 6.283, 32);
    }
    for (const z of [-0.021, 0.021]) k.rod(0.0011, 0.29, S.steel, [0.685, Y, z], side, 8);
    for (const [y, z] of [
      [0.016, 0.012],
      [-0.016, 0.012],
      [0, -0.018]
    ])
      k.bend(
        [
          [0.885, Y + y, z],
          [0.95, Y + y, z * 1.6],
          [0.97, 0.16, z * 2 + 0.04],
          [0.92, 0.012, 0.16 + z],
          [0.8, 0.006, 0.27 + z * 1.4]
        ],
        0.0034,
        S.wire,
        50
      );
    this.hot = halo('#ff9a4a', 0.13, 0);
    this.hot.position.set(0.79, Y, 0);
    T.add(this.hot);
    // the glass itself, in two lengths
    const clear = o => glass({base: 0.06, rim: 0.8, color: '#3b4845', shine: 2, side: THREE.DoubleSide, ...o});
    T.add(
      (this.glassA = lathe(
        [
          [0.036, -0.835],
          [0.036, -0.5],
          [0.0365, -0.42],
          [0.046, -0.36],
          [0.048, -SLIT - 0.055]
        ],
        clear()
      )),
      (this.glassB = lathe(
        [
          [0.062, -SLIT + 0.055],
          [0.062, 0.03],
          [0.066, 0.08],
          [0.082, 0.16],
          [0.112, 0.27],
          [0.146, 0.4],
          [0.17, 0.52],
          [R, 0.58],
          [R, 0.605]
        ],
        clear(),
        96
      ))
    );
    for (const m of [this.glassA, this.glassB]) m.position.y = Y;
    // the face: a layer that keeps every mark, behind slightly rounded glass
    this.face = new THREE.MeshStandardMaterial({
      color: '#0b100e',
      roughness: 0.9,
      emissive: '#ffffff',
      emissiveMap: screen,
      emissiveIntensity: 1.7,
      envMapIntensity: 0.2
    });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(R - 0.004, 96), this.face);
    disc.rotation.y = -Math.PI / 2;
    disc.position.set(FACE + 0.008, Y, 0);
    T.add(disc);
    const uv = disc.geometry.attributes.uv,
      sc = (R - 0.004) / WIDE;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + (uv.getX(i) - 0.5) * sc, 0.5 + (uv.getY(i) - 0.5) * sc);
    const dome = lathe(
      [
        [R - 0.004, 0],
        [R * 0.86, 0.007],
        [R * 0.6, 0.014],
        [R * 0.3, 0.018],
        [0.0001, 0.019]
      ],
      glass({base: 0.0, rim: 0.3, shine: 0.8, calm: true}),
      72
    );
    dome.position.set(FACE, Y, 0);
    T.add(dome);
    this.gh = halo(GREEN, 1.1, 0);
    this.gh.position.set(FACE + 0.09, Y, 0);
    T.add(this.gh);
    // two brass wires in front of the face
    for (const s of [-1, 1]) {
      const z = (s * 2.5 * WIDE) / 6.25,
        h = Math.sqrt((R + 0.008) ** 2 - z * z);
      k.rod(0.0016, h * 2, S.brass, [FACE - 0.027, Y, z], undefined, 10);
      for (const q of [-1, 1]) {
        k.box(0.03, 0.007, 0.007, S.brass, [FACE - 0.014, Y + q * h, z], undefined, 0.002);
        k.ball(0.0042, S.brass, [FACE - 0.028, Y + q * h, z], 12);
      }
    }
    // the lamp he added on Friday: it looks down through the glass just behind the slits
    const lk = new Kit(T, {at: [WATCH, 0, -0.27]});
    lk.turn(
      [
        [0, 0],
        [0.085, 0],
        [0.09, 0.012],
        [0.05, 0.022],
        [0.016, 0.034],
        [0, 0.034]
      ],
      S.iron
    );
    lk.rod(0.009, 0.6, S.iron, [0, 0.32, 0]);
    lk.bend(
      [
        [0, 0.61, 0],
        [0, 0.68, 0.03],
        [0, 0.71, 0.12],
        [0, 0.69, 0.22],
        [0, 0.655, 0.27]
      ],
      0.008,
      S.iron,
      40
    );
    lk.box(0.05, 0.062, 0.036, S.ebonite, [0, 0.36, 0.014], undefined, 0.004);
    lk.done();
    this.shade = piece(T, [WATCH, 0.545, 0], q => {
      q.turn(
        [
          [0.05, 0],
          [0.053, 0],
          [0.056, 0.005],
          [0.05, 0.05],
          [0.032, 0.085],
          [0.02, 0.095],
          [0.018, 0.12],
          [0.011, 0.126],
          [0, 0.126]
        ],
        S.enamel,
        [0, 0, 0],
        undefined,
        48
      );
      q.ring(0.0535, 0.0025, S.brass, [0, 0.002, 0], [Math.PI / 2, 0, 0]);
    });
    this.dial = piece(T, [WATCH - 0.027, 0.36, -0.256], q => {
      q.turn(
        [
          [0, 0],
          [0.02, 0],
          [0.021, 0.003],
          [0.018, 0.014],
          [0, 0.015]
        ],
        S.brass,
        [0, 0, 0],
        side,
        28
      );
      q.box(0.0015, 0.015, 0.003, S.ebonite, [-0.0155, 0.009, 0], undefined, 0.0005);
    });
    this.bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.026, 24, 18),
      new THREE.MeshStandardMaterial({color: '#eef4ff', emissive: COLD, emissiveIntensity: 0, roughness: 0.3})
    );
    this.bulb.position.set(WATCH, 0.563, 0);
    T.add(this.bulb);
    this.lh = halo(COLD, 0.42, 0);
    this.lh.position.set(WATCH, 0.55, 0);
    T.add(this.lh);
    this.cone = beam(T, 0.045, 0.058);
    this.cone.m.rotation.z = 0;
    this.cone.m.material.uniforms.uC.value.set(COLD);
    this.cone.m.material.uniforms.uF.value = 0.85;
    this.cone.m.position.set(WATCH, 0.42, 0);
    this.cone.m.scale.y = 0.27;
    this.sparks = [-1, 1].map(s => {
      const h = halo(COLD, 0.085, 0);
      h.position.set(WATCH + 0.012, Y, s * 0.017);
      T.add(h);
      return h;
    });
    this.ray = beam(T, 0.004, 0.004);
    // the box that drives the gun, with its switch and a counter
    const bx = new Kit(this.g, {at: [0.98, 0, 0.27], turn: -0.12});
    bx.box(0.44, 0.15, 0.23, S.walnut, [0, 0.083, 0], undefined, 0.01);
    bx.box(0.47, 0.016, 0.26, S.walnut, [0, 0.008, 0]);
    bx.box(0.4, 0.004, 0.19, S.ebonite, [0, 0.16, 0]);
    for (const x of [-0.185, 0.185]) for (const z of [-0.08, 0.08]) bx.screw([x, 0.161, z], undefined, 0.006);
    for (const a of [-0.7, 0, 0.7])
      bx.turn(
        [
          [0, 0],
          [0.008, 0],
          [0.008, 0.006],
          [0, 0.007]
        ],
        S.brass,
        [-0.1 + Math.sin(a) * 0.062, 0.162, 0.02 - Math.cos(a) * 0.062],
        undefined,
        16
      );
    bx.turn(
      [
        [0, 0],
        [0.018, 0],
        [0.018, 0.01],
        [0.01, 0.014],
        [0, 0.014]
      ],
      S.brass,
      [-0.1, 0.162, 0.02]
    );
    const box = (this.box = bx.done());
    this.lever = piece(box, [-0.1, 0.172, 0.02], q => {
      q.box(0.013, 0.007, 0.085, S.brass, [0, 0.003, -0.028]);
      q.rod(0.004, 0.02, S.brass, [0, 0.014, -0.06]);
      q.ball(0.0115, S.ivory, [0, 0.03, -0.06]);
    });
    this.count = painted(512, 128, () => {});
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.04), new THREE.MeshStandardMaterial({map: this.count, roughness: 0.6, envMapIntensity: 0.4}));
    win.rotation.x = -Math.PI / 2;
    win.position.set(0.085, 0.1632, 0.0);
    box.add(win);
    const fk = new Kit(box);
    for (const s of [-1, 1]) {
      fk.box(0.176, 0.006, 0.007, S.brass, [0.085, 0.164, s * 0.0235]);
      fk.box(0.007, 0.006, 0.054, S.brass, [0.085 + s * 0.0845, 0.164, 0]);
    }
    fk.done();
    const nm = plate('ELECTRONS', 0.13, 0.02);
    nm.rotation.x = -Math.PI / 2;
    nm.position.set(0.085, 0.163, 0.045);
    box.add(nm);
    const gn = plate('GUN', 0.07, 0.02);
    gn.rotation.x = -Math.PI / 2;
    gn.position.set(-0.1, 0.163, 0.066);
    box.add(gn);
    // a push that warms the face until it forgets
    k.turn(
      [
        [0, 0],
        [0.034, 0],
        [0.036, 0.006],
        [0.03, 0.026],
        [0.024, 0.03],
        [0, 0.03]
      ],
      S.ebonite,
      [FACE + 0.03, 0.026, 0],
      undefined,
      36
    );
    this.push = piece(T, [FACE + 0.03, 0.054, 0], q =>
      q.turn(
        [
          [0, 0],
          [0.015, 0],
          [0.017, 0.003],
          [0.017, 0.012],
          [0.013, 0.016],
          [0, 0.017]
        ],
        S.brass,
        [0, 0, 0],
        undefined,
        28
      )
    );
    const wp = plate('WIPE', 0.06, 0.02);
    wp.rotation.y = -Math.PI / 2;
    wp.position.set(FACE + 0.004, 0.0135, 0);
    T.add(wp);
    k.done();
    this.part('screen', [disc], {reach: [0.05, 0.3, 0.3], on: disc, whole: [[0.05, 2 * R + 0.03, 2 * R + 0.03, FACE, Y, 0]], wholeOn: T});
    this.part('wipe', [this.push], {reach: [0.07, 0.07, 0.07]});
    this.part('gun', [this.lever], {reach: [0.16, 0.09, 0.17, 0, 0.01, -0.02], whole: [[0.47, 0.17, 0.26, 0, 0.085, 0]], wholeOn: this.box});
    this.part('watch', [this.dial, this.shade, this.bulb], {reach: [0.13, 0.17, 0.13, 0, 0.05, 0], on: this.bulb, tag: [WATCH, 0.715, -0.2]});
    this.shutters.forEach((m, i) => this.part(i ? 'b' : 'a', [m], {reach: [0.05, 0.16, 0.055, 0, 0.02, 0]}));
    T.updateMatrixWorld(true);
    const loc = (x, y, z) => {
      const p = T.localToWorld(V(x, y, z));
      return this.g.worldToLocal(p).toArray();
    };
    this.view('bench', [-1.42, 0.86, 1.5], [0.1, 0.24, 0.02], [1.98, 0.86]);
    this.view('close', loc(FACE - 0.86, Y + 0.02, 0), loc(FACE, Y, 0), [0.44, 0.42]);
    this.lightAt = this.at(...loc(FACE - 0.24, 0.07, 0.06));
    this.fa = [0, 0];
    this.last = [0, 0];
    this.lv = 0;
    this.pushed = 0;
    this.g3 = 0;
    this.n = -1;
    this.world = T;
  }
  figures(n) {
    if (n === this.n) return;
    this.n = n;
    const c = this.count.image.getContext('2d'),
      s = String(Math.min(99999, n)).padStart(5, '0');
    c.fillStyle = '#0c0d0d';
    c.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 5; i++) {
      const g = c.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, '#6e6858');
      g.addColorStop(0.5, '#efe8d3');
      g.addColorStop(1, '#6e6858');
      c.fillStyle = g;
      c.fillRect(8 + i * 100, 8, 94, 112);
      c.fillStyle = '#1b1812';
      c.font = '700 94px Cardo, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(s[i], 55 + i * 100, 68);
    }
    this.count.needsUpdate = true;
  }
  update(t, dt, s) {
    const on = s.gun > 0 ? 1 : 0;
    this.lv = toward(this.lv, [0, 0.12, 0.42, 1][s.lamp], dt, 9);
    this.lever.rotation.y = toward(this.lever.rotation.y, [0.7, 0, -0.7][s.gun], dt, 14);
    this.dial.rotation.x = toward(this.dial.rotation.x, s.lamp * 0.8, dt, 14);
    this.shutters.forEach((m, i) => {
      const y = Y + 0.15 + ((i ? s.b : s.a) ? 0.03 : -0.006);
      m.userData.to = V(m.position.x, y, m.position.z);
      m.position.y = toward(m.position.y, y, dt, 14);
    });
    this.hot.material.opacity = toward(this.hot.material.opacity, on * 0.75, dt, 5);
    this.ray.set(0.7, SLIT + 0.05, Y, on * (s.gun === 2 ? 0.5 : 0.14), '#8fb8ff');
    this.bulb.material.emissiveIntensity = this.lv * 5;
    this.lh.material.opacity = this.lv * 0.4;
    this.cone.m.visible = this.lv > 0.01;
    this.cone.m.material.uniforms.uK.value = this.lv * 0.3;
    this.cone.time(t);
    [s.seenA, s.seenB].forEach((n, i) => {
      const more = n - this.last[i];
      this.last[i] = n;
      this.fa[i] = more > 0 ? Math.min(1, 0.55 + more * 0.12) : this.fa[i] * Math.exp(-dt * 13);
      this.sparks[i].material.opacity = this.fa[i] * 0.95;
    });
    this.g3 = toward(this.g3, s.glow || 0, dt, 4);
    this.gh.material.opacity = this.g3 * 0.2;
    this.light = this.g3 * 0.3;
    this.pushed = Math.max(0, this.pushed - dt * 4);
    this.push.position.y = 0.054 - this.pushed * 0.006;
    this.figures(s.count);
  }
}
