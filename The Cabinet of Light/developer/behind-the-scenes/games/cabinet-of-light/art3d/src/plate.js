// Bench III. A lantern with a slot for a coloured filter, a metal plate in an empty bulb, and a meter that shows when electrons leave it.
import * as THREE from 'three';
import {V, painted, toward, clamp01} from './core.js';
import {Kit, piece, stock, glass, blown, halo, plate} from './kit.js';
import {Bench, lantern, beam} from './bench.js';

const Y = 0.3,
  LAMP = 0.98,
  SLOT = V(LAMP - 0.225, Y, 0),
  BULB = V(0.16, Y, 0),
  METER = V(-0.72, 0, -0.02);
export const DIAL = {lo: 52, hi: -52, full: 3};

export class Plate extends Bench {
  constructor(scene, list) {
    super(scene, 'plate');
    const S = stock(),
      k = new Kit(this.g);
    this.list = list;
    this.lamp = lantern(this.g, [LAMP, 0, 0], {y: Y});
    // the slot in front of the lamp
    for (const z of [-0.055, 0.055]) k.box(0.016, 0.14, 0.012, S.brass, [SLOT.x, Y - 0.005, z]);
    k.box(0.02, 0.012, 0.122, S.brass, [SLOT.x, Y - 0.072, 0]);
    k.rod(0.007, Y - 0.08, S.steel, [SLOT.x, (Y - 0.08) / 2, 0]);
    k.turn(
      [
        [0, 0],
        [0.04, 0],
        [0.042, 0.007],
        [0.013, 0.018],
        [0, 0.018]
      ],
      S.iron,
      [SLOT.x, 0, 0]
    );
    // brightness: a knob on the side of the lantern that looks at the crew, with a ring of marks
    const kx = LAMP + 0.02,
      ky = 0.2;
    k.turn(
      [
        [0, 0],
        [0.047, 0],
        [0.047, 0.003],
        [0, 0.003]
      ],
      S.ivory,
      [kx, ky, 0.1],
      [Math.PI / 2, 0, 0],
      48
    );
    for (let i = 0; i <= 10; i++) {
      const a = THREE.MathUtils.degToRad(-135 + i * 27);
      k.box(0.0016, 0.007, 0.001, S.ebonite, [kx + Math.sin(a) * 0.041, ky + Math.cos(a) * 0.041, 0.1036], [0, 0, -a], 0.0003);
    }
    this.knob = piece(this.g, [kx, ky, 0.103], q => {
      q.turn(
        [
          [0, 0],
          [0.027, 0],
          [0.029, 0.003],
          [0.026, 0.02],
          [0.023, 0.023],
          [0, 0.023]
        ],
        S.ebonite,
        [0, 0, 0],
        [Math.PI / 2, 0, 0],
        36
      );
      q.box(0.0025, 0.018, 0.0015, S.ivory, [0, 0.013, 0.0235], undefined, 0.0004);
    });
    k.box(0.05, 0.03, 0.05, S.ebonite, [LAMP - 0.055, 0.32, 0.105]);
    this.toggle = piece(this.g, [LAMP - 0.055, 0.32, 0.131], q => {
      q.rod(0.0045, 0.034, S.brass, [0, 0, 0.016], [Math.PI / 2, 0, 0], 14);
      q.ball(0.0075, S.brass, [0, 0, 0.035], 14);
    });
    // the bulb: ebonite foot, brass collar, a ball of glass with the air drawn out, a curved plate and a small ring to catch what leaves it
    k.turn(
      [
        [0, 0],
        [0.075, 0],
        [0.078, 0.006],
        [0.078, 0.03],
        [0.06, 0.04],
        [0.045, 0.045],
        [0, 0.045]
      ],
      S.ebonite,
      [BULB.x, 0, 0],
      undefined,
      48
    );
    k.turn(
      [
        [0, 0],
        [0.036, 0],
        [0.038, 0.004],
        [0.038, 0.05],
        [0.03, 0.058],
        [0, 0.058]
      ],
      S.brass,
      [BULB.x, 0.045, 0]
    );
    k.rod(0.0038, 0.17, S.steel, [BULB.x - 0.045, 0.19, 0], undefined, 12);
    k.rod(0.003, 0.14, S.steel, [BULB.x + 0.03, 0.17, 0], undefined, 12);
    k.ring(0.026, 0.0026, S.steel, [BULB.x + 0.03, Y - 0.02 + 0.026, 0], [0, Math.PI / 2, 0]);
    const arc = new THREE.CylinderGeometry(0.075, 0.075, 0.115, 48, 1, true, Math.PI * 1.17, Math.PI * 0.66);
    this.metal = new THREE.MeshStandardMaterial({
      color: '#d9dad3',
      metalness: 1,
      roughness: 0.2,
      side: THREE.DoubleSide,
      envMapIntensity: 1.3,
      emissive: '#ffffff',
      emissiveIntensity: 0
    });
    const pl = new THREE.Mesh(arc, this.metal);
    pl.position.set(BULB.x + 0.028, Y, 0);
    this.g.add(pl);
    const bulb = new THREE.Mesh(
      blown(
        [
          [0.026, -0.2],
          [0.028, -0.15],
          [0.036, -0.12],
          [0.075, -0.082],
          [0.1, -0.038],
          [0.108, 0],
          [0.1, 0.042],
          [0.078, 0.075],
          [0.045, 0.098],
          [0.014, 0.107],
          [0.007, 0.114],
          [0.005, 0.128],
          [0, 0.13]
        ],
        72
      ),
      glass({base: 0.05, rim: 0.75, color: '#3b4845', shine: 2, side: THREE.DoubleSide})
    );
    bulb.position.copy(BULB);
    this.g.add(bulb);
    this.part('bulb', [bulb]);
    for (const z of [-0.05, 0.05])
      k.turn(
        [
          [0, 0],
          [0.008, 0],
          [0.008, 0.014],
          [0.0105, 0.016],
          [0.0105, 0.024],
          [0, 0.026]
        ],
        S.brass,
        [BULB.x - 0.03, 0.035, z * 1.1],
        undefined,
        18
      );
    // the meter: a walnut case, a paper dial behind glass and a long needle
    const mk = new Kit(this.g, {at: [METER.x, 0, METER.z], turn: 0.2});
    mk.box(0.5, 0.42, 0.17, S.walnut, [0, 0.225, 0], undefined, 0.012);
    mk.box(0.53, 0.022, 0.2, S.walnut, [0, 0.446, 0]);
    mk.box(0.53, 0.03, 0.2, S.walnut, [0, 0.015, 0]);
    for (const x of [-0.17, 0.17])
      mk.turn(
        [
          [0, 0],
          [0.013, 0],
          [0.013, 0.02],
          [0.017, 0.023],
          [0.017, 0.035],
          [0, 0.038]
        ],
        S.brass,
        [x, 0.457, 0],
        undefined,
        24
      );
    for (const s of [-1, 1]) {
      mk.box(0.424, 0.014, 0.014, S.brass, [0, 0.245 + s * 0.147, 0.089]);
      mk.box(0.014, 0.308, 0.014, S.brass, [s * 0.205, 0.245, 0.089]);
    }
    this.meter = mk.done();
    const dial = painted(1024, 736, c => {
      const cx = 512,
        cy = 640,
        R = 470;
      c.fillStyle = '#ece4cd';
      c.fillRect(0, 0, 1024, 736);
      const g = c.createRadialGradient(512, 380, 120, 512, 380, 700);
      g.addColorStop(0, 'rgba(120,80,30,0)');
      g.addColorStop(1, 'rgba(120,80,30,0.34)');
      c.fillStyle = g;
      c.fillRect(0, 0, 1024, 736);
      c.strokeStyle = c.fillStyle = '#231f19';
      c.lineWidth = 5;
      const at = v => THREE.MathUtils.degToRad(-90 - DIAL.lo + ((DIAL.lo - DIAL.hi) * v) / DIAL.full);
      c.beginPath();
      c.arc(cx, cy, R, at(0), at(3));
      c.stroke();
      c.lineWidth = 2;
      c.beginPath();
      c.arc(cx, cy, R + 12, at(0), at(3));
      c.stroke();
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      for (let i = 0; i <= 30; i++) {
        const a = at(i / 10),
          L = i % 10 === 0 ? 56 : i % 5 === 0 ? 38 : 22;
        c.lineWidth = i % 10 === 0 ? 7 : 3.5;
        c.beginPath();
        c.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
        c.lineTo(cx + Math.cos(a) * (R - L), cy + Math.sin(a) * (R - L));
        c.stroke();
        if (i % 10 === 0) {
          c.font = '700 66px Cardo, serif';
          c.fillText(String(i / 10), cx + Math.cos(a) * (R - 100), cy + Math.sin(a) * (R - 100));
        }
      }
      c.font = '400 40px Cardo, serif';
      c.fillText('Microamperes', cx, 456);
    });
    this.dial = dial;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.2875), new THREE.MeshStandardMaterial({map: dial, roughness: 0.8, envMapIntensity: 0.35}));
    face.position.set(0, 0.245, 0.0862);
    face.receiveShadow = true;
    this.meter.add(face);
    this.needle = piece(this.meter, [0, 0.245 - 0.1062, 0.0895], q => {
      q.box(0.0022, 0.172, 0.0012, S.ebonite, [0, 0.086, 0], undefined, 0.0004);
      q.box(0.005, 0.036, 0.0012, S.ebonite, [0, -0.014, 0], undefined, 0.0004);
      q.turn(
        [
          [0, 0],
          [0.0125, 0],
          [0.0125, 0.004],
          [0, 0.006]
        ],
        S.brass,
        [0, 0, 0.0008],
        [Math.PI / 2, 0, 0],
        24
      );
    });
    const cover = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.2875), glass({base: 0.0, rim: 0.12}));
    cover.position.set(0, 0.245, 0.097);
    this.meter.add(cover);
    const tag = plate('T. MAES, BRUXELLES', 0.2, 0.024);
    tag.position.set(0, 0.06, 0.0865);
    this.meter.add(tag);
    this.part('meter', [face], {reach: [0.44, 0.34, 0.04, 0, 0, 0], whole: [[0.5, 0.48, 0.18, 0, 0.24, 0]], wholeOn: this.meter});
    for (const [x, z, s] of [
      [-0.17, -0.055, -1],
      [0.17, 0.055, 1]
    ]) {
      const a = this.meter.localToWorld(V(x, 0.47, 0));
      this.g.worldToLocal(a);
      k.bend(
        [
          [BULB.x - 0.03, 0.05, z * 1.1],
          [BULB.x - 0.14, 0.012, z * 2.2],
          [BULB.x - 0.36, 0.008, z * 2.6 + 0.05],
          [a.x + s * 0.06 + 0.14, 0.1, a.z + 0.05 + (s < 0 ? -0.16 : 0)],
          [a.x + 0.03, a.y + 0.05, a.z - 0.02],
          [a.x, a.y - 0.008, a.z]
        ],
        0.003,
        S.wire,
        70
      );
    }
    // six filters in brass frames, standing in a block of walnut. The number on each frame is the maker's own
    k.box(0.8, 0.034, 0.1, S.walnut, [0.36, 0.017, 0.33], undefined, 0.006);
    this.frames = list.map((f, i) => {
      const g = new THREE.Group(),
        home = V(0.05 + i * 0.124, 0.088, 0.33);
      g.position.copy(home);
      this.g.add(g);
      const q = new Kit(g),
        w = 0.096,
        h = 0.122,
        b = 0.01;
      q.box(w, b, 0.009, S.brass, [0, h / 2 - b / 2, 0], undefined, 0.002);
      q.box(w, 0.027, 0.009, S.brass, [0, -h / 2 + 0.0135, 0], undefined, 0.002);
      for (const s of [-1, 1]) q.box(b, h, 0.009, S.brass, [s * (w / 2 - b / 2), 0, 0], undefined, 0.002);
      q.ball(0.006, S.brass, [0, h / 2 + 0.005, 0], 14);
      const body = q.done();
      const m = new THREE.MeshPhysicalMaterial({
          color: f.hex,
          transparent: true,
          opacity: 0.86,
          roughness: 0.08,
          clearcoat: 1,
          emissive: f.hex,
          emissiveIntensity: 0.16,
          side: THREE.DoubleSide,
          depthWrite: false,
          envMapIntensity: 1
        }),
        gl = new THREE.Mesh(new THREE.PlaneGeometry(w - 2 * b, h - b - 0.027), m);
      gl.position.y = 0.0085;
      g.add(gl);
      for (const s of [1, -1]) {
        const p = plate(String(f.frame), 0.034, 0.021, {kind: 'enamel', size: 0.86, fine: 4});
        p.position.set(0, -h / 2 + 0.0135, s * 0.0055);
        if (s < 0) p.rotation.y = Math.PI;
        g.add(p);
      }
      this.part('filter:' + f.id, [body, gl], {kind: 'move', reach: [0.11, 0.14, 0.05], on: g, plane: 'up'});
      return {id: f.id, g, home, m, hex: new THREE.Color(f.hex)};
    });
    k.done();
    this.part('bright', [this.knob], {kind: 'turn', reach: [0.1, 0.1, 0.05, 0, 0, 0.01]});
    this.part('lamp', [this.toggle], {reach: [0.07, 0.07, 0.07], whole: [[0.24, 0.56, 0.24, LAMP, 0.28, 0]]});
    this.ray = beam(this.g, 0.05, 0.04);
    this.pre = beam(this.g, 0.042, 0.042);
    this.view('bench', [0.1, 0.66, 1.95], [0.06, 0.2, 0.04], [2.48, 0.86]);
    const mz = this.meter.localToWorld(V(0, 0.25, 0.95)),
      mt = this.meter.localToWorld(V(0, 0.245, 0.09));
    this.views.close = {pos: mz, tgt: mt, fit: [0.5, 0.36]};
    this.lightAt = this.at(0.4, Y + 0.02, 0.17);
    this.n = 0;
    this.v = 0;
    this.shown = 0;
    this.white = new THREE.Color('#ffd9a0');
  }
  update(t, dt, s) {
    const lamp = s.lamp ? s.bright / 100 : 0;
    this.shown = toward(this.shown, lamp, dt, 9);
    const b = this.shown,
      col = this.frames.find(f => f.id === s.filter);
    for (const f of this.frames) {
      const held = s.filter === f.id,
        drag = this.drag && this.drag.id === 'filter:' + f.id ? this.drag.pos : null,
        to = drag || (held ? SLOT : f.home),
        p = f.g.position;
      f.g.userData.to = drag ? null : to;
      if (drag) p.lerp(to, 1 - Math.exp(-dt * 26));
      else {
        const far = Math.hypot(p.x - to.x, p.z - to.z),
          k = 1 - Math.exp(-dt * 7.5);
        p.x += (to.x - p.x) * k;
        p.z += (to.z - p.z) * k;
        p.y += (to.y + Math.min(0.16, far * 0.45) - p.y) * (1 - Math.exp(-dt * 13));
      }
      const r = held && !drag ? Math.PI / 2 : 0;
      f.g.rotation.y = toward(f.g.rotation.y, r, dt, 8);
      f.g.rotation.x = toward(f.g.rotation.x, held || drag ? 0 : -0.12, dt, 8);
      f.m.emissiveIntensity = toward(f.m.emissiveIntensity, held ? 0.2 + b * 1.6 : 0.16, dt, 8);
    }
    const seated = col && col.g.position.distanceTo(SLOT) < 0.03,
      c = seated ? col.hex : this.white;
    this.lamp.lens.material.emissiveIntensity = 0.05 + b * 4.2;
    this.lamp.halo.material.opacity = b * 0.42;
    this.pre.set(LAMP - 0.17, SLOT.x, Y, b * 0.3, '#ffd9a0');
    this.ray.set(SLOT.x - 0.004, BULB.x - 0.02, Y, seated ? b * 0.5 : b * 0.2, c);
    this.ray.time(t);
    this.metal.emissive.copy(c);
    this.metal.emissiveIntensity = b * (seated ? 0.36 : 0.1);
    this.knob.rotation.z = toward(this.knob.rotation.z, -THREE.MathUtils.degToRad(-135 + s.bright * 2.7), dt, 14);
    this.toggle.rotation.x = toward(this.toggle.rotation.x, s.lamp ? -0.5 : 0.5, dt, 16);
    this.lightColour = c;
    this.light = b * 0.9;
    // the needle has weight: it swings past and comes back
    const goal = THREE.MathUtils.degToRad(DIAL.lo + ((DIAL.hi - DIAL.lo) * Math.min(3, s.current)) / 3),
      n = Math.max(1, Math.ceil(dt / 0.004));
    for (let i = 0; i < n; i++) {
      const h = dt / n;
      this.v += ((goal - this.n) * 70 - this.v * 8.5) * h;
      this.n += this.v * h;
    }
    this.needle.rotation.z = this.n;
  }
}
