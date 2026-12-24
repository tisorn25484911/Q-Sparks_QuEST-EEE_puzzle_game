// Bench II. A lantern, a rail with two filters that are fixed, one that is loose, and a dark window with a number etched in it.
import * as THREE from 'three';
import {V, painted, toward, clamp01, smooth} from './core.js';
import {Kit, piece, stock, halo, plate} from './kit.js';
import {Bench, lantern, beam} from './bench.js';

export const RAIL = {lamp: 0.86, one: 0.42, two: -0.34, window: -0.86, y: 0.3, lo: -0.7, hi: 0.7, gap: 0.1, table: V(0.42, 0, 0.33)};
// a disc of tourmaline-dark glass with its direction marked by fine lines
const film = () =>
  painted(512, 512, c => {
    c.clearRect(0, 0, 512, 512);
    c.fillStyle = 'rgba(38,46,40,0.74)';
    c.beginPath();
    c.arc(256, 256, 254, 0, 7);
    c.fill();
    c.save();
    c.clip();
    c.strokeStyle = 'rgba(12,16,14,0.5)';
    c.lineWidth = 3;
    for (let x = 6; x < 512; x += 15) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, 512);
      c.stroke();
    }
    const g = c.createLinearGradient(80, 60, 420, 460);
    g.addColorStop(0, 'rgba(230,240,230,0.16)');
    g.addColorStop(0.4, 'rgba(230,240,230,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 512);
    c.restore();
  });

export class Filters extends Bench {
  constructor(scene, glassTexture) {
    super(scene, 'filters');
    const S = stock(),
      k = new Kit(this.g),
      Y = RAIL.y,
      disc = film();
    this.disc = disc;
    // the rail on two cast feet, with a scale along its front
    k.box(1.98, 0.022, 0.05, S.steel, [0, 0.075, 0], undefined, 0.003);
    k.box(1.98, 0.01, 0.022, S.steel, [0, 0.09, 0], undefined, 0.002);
    for (const x of [-0.78, 0.78]) {
      k.box(0.06, 0.05, 0.07, S.iron, [x, 0.042, 0]);
      k.box(0.075, 0.016, 0.26, S.iron, [x, 0.009, 0], undefined, 0.006);
      for (const z of [-0.11, 0.11])
        k.turn(
          [
            [0, 0],
            [0.013, 0],
            [0.015, 0.005],
            [0.006, 0.02],
            [0, 0.02]
          ],
          S.brass,
          [x, 0.016, z],
          undefined,
          18
        );
    }
    for (let i = 0; i <= 38; i++) k.box(0.0014, i % 5 ? 0.007 : 0.013, 0.0012, S.ivory, [-0.95 + i * 0.05, 0.075, 0.0256], undefined, 0.0003);
    this.lamp = lantern(this.g, [RAIL.lamp + 0.13, 0, 0], {y: Y});
    // a filter in its ring. bright says whether it is the loose one
    const ring = (g, bright) => {
      const q = new Kit(g),
        M = bright ? S.brass : S.dull;
      q.turn(
        [
          [0.071, -0.007],
          [0.083, -0.007],
          [0.086, -0.004],
          [0.086, 0.004],
          [0.083, 0.007],
          [0.071, 0.007],
          [0.071, -0.007]
        ],
        M,
        [0, 0, 0],
        [0, 0, Math.PI / 2],
        72
      );
      q.box(0.012, 0.026, 0.012, bright ? S.ebonite : M, [0, 0.098, 0], undefined, 0.003);
      if (bright) q.ball(0.0095, S.ivory, [0, 0.118, 0]);
      q.done();
      const m = new THREE.Mesh(
        new THREE.CircleGeometry(0.0725, 64),
        new THREE.MeshStandardMaterial({map: disc, transparent: true, roughness: 0.16, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.1})
      );
      m.rotation.y = -Math.PI / 2;
      g.add(m);
      return m;
    };
    const stand = (q, foot, h) => {
      q.box(0.062, 0.05, 0.078, foot, [0, -Y + 0.092, 0], undefined, 0.006);
      q.rod(0.0085, h, S.steel, [0, -Y + 0.115 + h / 2, 0]);
      q.rod(0.007, 0.03, S.brass, [0, -Y + 0.092, 0.052], [Math.PI / 2, 0, 0]);
      q.turn(
        [
          [0, 0],
          [0.013, 0],
          [0.013, 0.012],
          [0, 0.012]
        ],
        S.brass,
        [0, -Y + 0.092, 0.062],
        [Math.PI / 2, 0, 0],
        20
      );
    };
    for (const [x, turn, text] of [
      [RAIL.one, 0, 'UPRIGHT'],
      [RAIL.two, Math.PI / 2, 'LEVEL']
    ]) {
      const g = new THREE.Group();
      g.position.set(x, Y, 0);
      this.g.add(g);
      const r = new THREE.Group();
      r.rotation.x = turn;
      g.add(r);
      ring(r, false);
      const q = new Kit(g);
      stand(q, S.dull, 0.095);
      q.turn(
        [
          [0.086, -0.004],
          [0.097, -0.004],
          [0.097, 0.004],
          [0.086, 0.004]
        ],
        S.dull,
        [0, 0, 0],
        [0, 0, Math.PI / 2],
        60
      );
      for (const a of [0.75, -0.75, 2.4, -2.4]) q.ball(0.0075, S.copper, [0, -Math.cos(a) * 0.091, Math.sin(a) * 0.091], 12);
      q.done();
      const p = plate(text, 0.076, 0.021);
      p.position.set(0, -Y + 0.092, 0.04);
      g.add(p);
    }
    // the loose one, with a circle of degrees round it
    this.loose = new THREE.Group();
    this.g.add(this.loose);
    const lk = new Kit(this.loose);
    stand(lk, S.brass, 0.092);
    lk.turn(
      [
        [0.09, -0.003],
        [0.112, -0.003],
        [0.112, 0.003],
        [0.09, 0.003]
      ],
      S.brass,
      [0, 0, 0],
      [0, 0, Math.PI / 2],
      80
    );
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2,
        L = i % 9 === 0 ? 0.015 : i % 3 === 0 ? 0.01 : 0.006;
      for (const s of [-1, 1]) lk.box(0.0008, L, 0.0012, S.ebonite, [s * 0.0033, Math.cos(a) * (0.11 - L / 2), Math.sin(a) * (0.11 - L / 2)], [a, 0, 0], 0.0002);
    }
    this.looseBody = lk.done();
    this.rotor = new THREE.Group();
    this.loose.add(this.rotor);
    this.film = ring(this.rotor, true);
    this.grip = new THREE.Group();
    this.rotor.add(this.grip);
    const body = this.part('loose', [this.looseBody], {kind: 'move', plane: 'table', reach: [0.13, 0.15, 0.15, 0, -Y + 0.11, 0], on: this.loose, top: V(0, 0.302, 0)});
    // on the rail the ring turns and the foot slides. While the filter lies on the table there is nothing to turn it for, so the ring carries it
    this.part('turn', [this.grip, this.film], {
      kind: 'spin',
      centre: this.loose,
      reach: [0.05, 0.25, 0.25],
      on: this.rotor,
      instead: s => s.filters.place === 'table' && body
    });
    // the window at the end of the rail, turned a little towards the crew
    const w = new THREE.Group();
    w.position.set(RAIL.window, Y, 0);
    w.rotation.y = 0.52;
    this.g.add(w);
    const q = new Kit(w),
      a = 0.125;
    for (const s of [-1, 1]) {
      q.box(0.022, 0.024, a * 2 + 0.036, S.brass, [0, s * (a + 0.006), 0], undefined, 0.004);
      q.box(0.022, a * 2, 0.024, S.brass, [0, 0, s * (a + 0.006)], undefined, 0.004);
      for (const z of [-1, 1]) q.screw([-0.011, s * (a + 0.006), z * (a + 0.006)], [0, 0, Math.PI / 2], 0.006);
    }
    stand(q, S.dull, 0.055);
    q.done();
    this.pane = new THREE.MeshStandardMaterial({
      color: '#20241f',
      roughness: 0.62,
      emissive: '#ffdca6',
      emissiveMap: glassTexture,
      emissiveIntensity: 1,
      envMapIntensity: 0.5
    });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(a * 2, a * 2), this.pane);
    face.rotation.y = -Math.PI / 2;
    face.position.x = -0.004;
    w.add(face);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(a * 2, a * 2), new THREE.MeshStandardMaterial({color: '#1a1d1a', roughness: 0.8}));
    back.rotation.y = Math.PI / 2;
    back.position.x = 0.004;
    w.add(back);
    this.wh = halo('#ffdca6', 0.62, 0);
    this.wh.position.set(-0.03, 0, 0);
    w.add(this.wh);
    this.part('window', [face], {reach: [0.05, 0.28, 0.28], on: w});
    k.done();
    this.beams = [0, 1, 2, 3].map(() => beam(this.g, 0.044, 0.044));
    this.view('bench', [-1.72, 0.74, 1.22], [-0.14, 0.2, 0.06], [1.72, 0.72]);
    const n = V(-Math.cos(0.52), 0, Math.sin(0.52));
    this.view('close', [RAIL.window + n.x * 0.72, Y + 0.015, n.z * 0.72], [RAIL.window, Y, 0], [0.34, 0.32]);
    this.lightAt = this.at(RAIL.lamp - 0.1, Y + 0.05, 0.16);
    this.light = 0.5;
    this.x = null;
  }
  update(t, dt, s) {
    const drag = this.drag && this.drag.id === 'loose' ? this.drag.pos : null,
      to = drag ? V(drag.x, RAIL.y + (drag.onRail ? 0 : 0.03), drag.z) : s.place === 'table' ? V(RAIL.table.x, RAIL.y - 0.067, RAIL.table.z) : V(s.x, RAIL.y, 0),
      p = this.loose.position;
    this.loose.userData.to = drag ? null : to;
    if (this.x == null) {
      p.copy(to);
      this.x = 1;
    }
    const far = Math.hypot(p.x - to.x, p.z - to.z),
      lift = !drag && Math.abs(p.z - to.z) > 0.01 ? Math.min(0.14, far * 0.6) : 0,
      k = 1 - Math.exp(-dt * (drag ? 24 : 8));
    p.x += (to.x - p.x) * k;
    p.z += (to.z - p.z) * k;
    p.y += (to.y + lift - p.y) * (1 - Math.exp(-dt * 13));
    const a = THREE.MathUtils.degToRad(s.turn),
      d = ((((a - this.rotor.rotation.x + Math.PI / 2) % Math.PI) + Math.PI) % Math.PI) - Math.PI / 2;
    this.rotor.rotation.x += d * (1 - Math.exp(-dt * 14));
    // the light is worked out from where the filter really is, so it swells while the filter is being slid in
    const on = Math.abs(p.z) < 0.03 && p.y < RAIL.y + 0.03,
      stops = [
        {x: RAIL.one, a: 0},
        {x: RAIL.two, a: Math.PI / 2}
      ];
    if (on) stops.push({x: p.x, a: this.rotor.rotation.x});
    stops.sort((m, n) => n.x - m.x);
    let x = RAIL.lamp - 0.04,
      k0 = 1,
      last = null,
      i = 0;
    for (const q of stops) {
      this.beams[i].set(x, q.x, RAIL.y, 0.26 * Math.pow(k0, 0.62));
      this.beams[i].time(t);
      i++;
      k0 *= last === null ? 0.5 : Math.cos(q.a - last) ** 2;
      last = q.a;
      x = q.x;
    }
    this.beams[i].set(x, RAIL.window + 0.01, RAIL.y, 0.26 * Math.pow(k0, 0.62));
    this.beams[i].time(t);
    for (i++; i < 4; i++) this.beams[i].m.visible = false;
    this.lightNow = k0;
    const b = clamp01(k0 / 0.125);
    this.wh.material.opacity = 0.2 * b;
  }
}
