// The morning after. All night a white cloth hangs rolled up on its pole under the roof beam. At nine it has been let down, chairs stand before it,
// and a lantern throws the label of her lens on it. The page paints what stands on the cloth (pictures.cloth).
import * as THREE from 'three';
import {V, rng, toward} from './core.js';
import {Kit, piece, stock, glass, halo} from './kit.js';
import {surface, many} from './models.js';
import {lantern, beam} from './bench.js';
import {BEAMS} from './hall.js';
import {sundries, book} from './things.js';

const W = 2.7,
  H = 1.8,
  HANG = 3.17,
  Z = BEAMS[0] + 0.19,
  STAND = V(1.32, 0, 1.25);
export class Morning {
  constructor(scene, pics) {
    const S = stock(),
      G = sundries(),
      all = new THREE.Group(),
      k = new Kit(all);
    scene.add(all);
    // the pole hangs from the beam by two straps
    k.rod(0.017, W + 0.22, S.walnut, [0, HANG, Z], [0, 0, Math.PI / 2], 24);
    for (const s of [-1, 1]) {
      k.turn([[0, 0], [0.02, 0], [0.026, 0.012], [0.024, 0.03], [0.012, 0.04], [0, 0.042]], S.brass, [s * (W / 2 + 0.11), HANG, Z], [0, 0, (-s * Math.PI) / 2], 28);
      k.ring(0.024, 0.0045, S.iron, [s * 1.02, HANG, Z], [0, Math.PI / 2, 0], Math.PI * 2, 32);
      k.span(0.0045, [s * 1.02, HANG + 0.024, Z], [s * 1.02, HANG + 0.17, Z - 0.02], S.iron, 10);
    }
    k.done({cast: false});
    const linen = surface('linen', [W * 1.5, H * 1.5], {rough: 0.96, relief: 0.6, shine: 0.25, color: '#6f695c', side: THREE.DoubleSide});
    // at night: a roll with two ribbons and a loose end
    this.night = new THREE.Group();
    all.add(this.night);
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, W, 40, 24, true), surface('linen', [1, 5], {rough: 0.96, relief: 0.8, shine: 0.2, color: '#a9a292', side: THREE.DoubleSide})),
      p = roll.geometry.attributes.position,
      r = rng(12);
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i),
        q = 1 + 0.05 * Math.sin(y * 9 + 1) + 0.03 * Math.sin(y * 23 + Math.atan2(p.getX(i), p.getZ(i)) * 2) - 0.2 * Math.exp(-(((Math.abs(y) - 0.72) / 0.03) ** 2));
      p.setX(i, p.getX(i) * q);
      p.setZ(i, p.getZ(i) * q);
    }
    roll.geometry.computeVertexNormals();
    roll.rotation.z = Math.PI / 2;
    roll.position.set(0, HANG - 0.05, Z + 0.012);
    this.night.add(roll);
    const nk = new Kit(this.night);
    for (const s of [-1, 1]) {
      nk.ring(0.05, 0.0055, G.red, [s * 0.72, HANG - 0.05, Z + 0.012], [0, Math.PI / 2, 0], Math.PI * 2, 32);
      for (const q of [-1, 1]) nk.bend([[s * 0.72, HANG - 0.1, Z + 0.03], [s * 0.72 + q * 0.012, HANG - 0.15, Z + 0.05], [s * 0.72 + q * 0.03, HANG - 0.22 - r() * 0.04, Z + 0.045]], 0.0045, G.red, 14, 6);
    }
    nk.done({cast: false});
    // in the morning
    const day = (this.g = new THREE.Group());
    day.visible = false;
    all.add(day);
    const geo = new THREE.PlaneGeometry(W, H, 90, 30),
      a = geo.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i),
        d = 0.5 - a.getY(i) / H;
      a.setZ(i, 0.011 * Math.sin(x * 5.2 + 0.7 * Math.sin(d * 2.2)) * (0.35 + d) + 0.006 * Math.sin(x * 13 + d * 3));
    }
    geo.computeVertexNormals();
    Object.assign(linen, {emissive: new THREE.Color('#ffffff'), emissiveMap: pics.cloth, emissiveIntensity: 1.05});
    this.linen = linen;
    const cloth = new THREE.Mesh(geo, linen);
    cloth.position.set(0, HANG - 0.015 - H / 2, Z + 0.02);
    cloth.castShadow = cloth.receiveShadow = true;
    day.add(cloth);
    const dk = new Kit(day);
    dk.rod(0.015, W + 0.1, S.walnut, [0, HANG - H - 0.02, Z + 0.02], [0, 0, Math.PI / 2], 24);
    for (const s of [-1, 1]) dk.ball(0.022, S.brass, [s * (W / 2 + 0.055), HANG - H - 0.02, Z + 0.02], 18);
    // a wooden tripod with a round top
    const y = 1.02;
    dk.turn([[0, 0], [0.2, 0], [0.205, 0.006], [0.205, 0.02], [0.2, 0.026], [0, 0.026]], S.walnut, [STAND.x, y - 0.026, STAND.z], undefined, 56);
    dk.turn([[0, 0], [0.05, 0], [0.06, 0.03], [0.06, 0.07], [0, 0.07]], S.brass, [STAND.x, y - 0.096, STAND.z], undefined, 36);
    for (let i = 0; i < 3; i++) {
      const b = i * 2.094 + 0.35,
        at = (q, h) => [STAND.x + Math.cos(b) * q, h, STAND.z + Math.sin(b) * q];
      for (const s of [-1, 1]) {
        const o = [Math.sin(b) * 0.018 * s, -Math.cos(b) * 0.018 * s],
          f = (q, h) => at(q, h).map((v, j) => (j === 1 ? v : v + o[j / 2]));
        dk.span(0.0105, f(0.045, y - 0.06), f(0.33, 0.12), S.mahogany, 12);
      }
      dk.span(0.013, at(0.29, 0.26), at(0.4, 0.0), S.mahogany, 14);
      dk.ball(0.014, S.brass, at(0.31, 0.2), 14);
      dk.turn([[0, 0], [0.004, 0], [0.014, 0.03], [0.014, 0.05], [0, 0.05]], S.brass, at(0.402, 0), undefined, 16);
      dk.span(0.005, at(0.2, 0.5), [STAND.x, 0.44, STAND.z], S.brass, 10);
    }
    dk.done();
    // the lantern looks at the middle of the cloth. A book under its front feet gives it the slope
    const to = V(0, HANG - H * 0.47, Z).sub(V(STAND.x, y + 0.3, STAND.z)),
      far = Math.hypot(to.x, to.z),
      top = new THREE.Group(),
      tilt = new THREE.Group();
    top.position.set(STAND.x, y, STAND.z);
    top.rotation.y = Math.atan2(to.z, -to.x);
    tilt.rotation.z = -Math.atan2(to.y, far);
    day.add(top);
    top.add(tilt);
    tilt.position.set(0.02, 0.012, 0);
    const lamp = lantern(tilt, [0, 0, 0], {y: 0.3});
    this.lamp = lamp;
    this.k = this.to = 1; // how bright the lantern is, and how bright it is going to be
    const bk = new Kit(top);
    book(bk, [-0.1, 0, 0], 0.14, 0.03, 0.2, 0.05, G.leather);
    bk.done();
    // her lens in a clamp before it
    piece(tilt, [-0.34, 0.3, 0], q => {
      q.turn([[0.082, -0.011], [0.092, -0.011], [0.095, -0.008], [0.095, 0.008], [0.092, 0.011], [0.082, 0.011], [0.082, -0.011]], S.brass, [0, 0, 0], [0, 0, Math.PI / 2], 72);
      q.span(0.007, [0, -0.095, 0], [0, -0.2, 0], S.brass, 14);
      q.span(0.007, [0, -0.2, 0], [0.2, -0.22, 0], S.brass, 14);
      for (let i = 0; i < 3; i++) q.screw([-0.011, Math.cos(i * 2.094) * 0.089, Math.sin(i * 2.094) * 0.089], [0, 0, Math.PI / 2], 0.0045, S.steel);
    });
    const lens = new THREE.Mesh(new THREE.LatheGeometry([[0, -0.01], [0.02, 0.012], [0.05, 0.016], [0.082, -0.004], [0.082, -0.01]].map(q => new THREE.Vector2(...q)), 64), glass({base: 0.2, rim: 0.8, shine: 2.2, emissive: '#ffe1ae', glow: 0.35, side: THREE.DoubleSide}));
    lens.rotation.z = Math.PI / 2;
    lens.position.set(-0.34, 0.3, 0);
    tilt.add(lens);
    this.beam = beam(tilt, 0.72, 0.07);
    this.beam.set(-Math.hypot(far, to.y) - 0.1, -0.35, 0.3, 0.05, '#ffe2b0');
    // two rows of chairs, not quite straight
    const q = rng(5),
      seats = [];
    for (const [z, xs] of [[0.35, [-1.75, -1.08, -0.42, 0.25]], [1.45, [-2.0, -1.34, -0.68, 0.0]]])
      for (const x of xs) {
        const m = new THREE.Matrix4().makeRotationY(Math.PI + Math.atan2(-x, 5) * 0.8 + (q() - 0.5) * 0.12);
        m.setPosition(x + (q() - 0.5) * 0.06, 0, z + (q() - 0.5) * 0.08);
        seats.push(m);
      }
    day.add(many('chair', seats, {tint: '#8a6248', shine: 0.5}));
  }
  set(on) {
    this.night.visible = !on;
    this.g.visible = on;
    this.k = this.to = 1;
  }
  // The lantern goes down fast and comes up slowly, and the cloth with it. In between the page changes what stands on the cloth
  update(t, dt) {
    const k = (this.k = toward(this.k, this.to, dt, this.to ? 3 : 7));
    this.linen.emissiveIntensity = 1.05 * k;
    this.lamp.lens.material.emissiveIntensity = 0.1 + 3.3 * k;
    this.lamp.halo.material.opacity = 0.3 * k;
    this.beam.m.material.uniforms.uK.value = 0.05 * k;
    this.beam.time(t);
  }
}
