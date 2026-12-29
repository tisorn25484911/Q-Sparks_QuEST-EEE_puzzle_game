// Her cabinet: a brass lock with four dials and a lever under the glass doors, and behind them four glass plates in felt sleeves.
import * as THREE from 'three';
import {V, painted, toward, smooth, rng} from './core.js';
import {Kit, piece, stock, glass, blown, halo, plate, Wheel} from './kit.js';
import {ROOM} from './hall.js';
import {sundries, book, sheets, rack, pile, rolls} from './things.js';

const SHELF = [1.366, 1.596, 1.816],
  KINDS = ['number', 'number', 'letter', 'letter'],
  STEP = 0.112; // from one dial to the next

export class Cabinet {
  constructor(scene, fur) {
    const S = stock(),
      g = (this.g = new THREE.Group());
    g.position.set(0, 0, ROOM.n + 0.4);
    scene.add(g);
    this.fur = fur;
    this.id = 'cabinet';
    this.parts = [];
    this.views = {};
    g.updateMatrixWorld(true);
    // the lock. It stands on the counter, and its two bolts run up into the doors
    const front = S.brass.clone();
    front.metalness = 0.72;
    front.roughness = 0.5;
    front.color.set('#b18c4e');
    const k = new Kit(g, {at: [0, 0.913, 0.02]});
    k.box(0.74, 0.03, 0.26, S.walnut, [0, 0.015, 0], undefined, 0.006);
    k.box(0.62, 0.27, 0.17, front, [0, 0.17, -0.01], undefined, 0.012);
    k.box(0.66, 0.018, 0.2, S.dull, [0, 0.037, -0.005], undefined, 0.004);
    k.box(0.66, 0.018, 0.2, S.dull, [0, 0.306, -0.005], undefined, 0.004);
    for (const x of [-0.29, 0.29]) for (const y of [0.06, 0.283]) k.screw([x, y, 0.0755], [Math.PI / 2, 0, 0], 0.009, S.steel);
    const dy = 0.188,
      r = 0.1,
      at = i => (i - 1.5) * STEP - 0.045;
    for (let i = 0; i < 4; i++) {
      const x = at(i);
      for (const s of [-1, 1]) {
        k.box(0.008, 0.118, 0.02, S.dull, [x + s * 0.0415, dy, 0.08], undefined, 0.002);
        k.box(0.091, 0.008, 0.02, S.dull, [x, dy + s * 0.059, 0.08], undefined, 0.002);
        // the mark in the middle: a brass point on either side of the window
        k.turn([[0, 0], [0.0055, 0], [0.0008, 0.012], [0, 0.012]], S.brass, [x + s * 0.0395, dy, 0.0925], [0, 0, (s * Math.PI) / 2], 4);
      }
      k.box(0.075, 0.112, 0.004, S.ebonite, [x, dy, 0.0752], undefined, 0.001);
      const n = plate(['I', 'II', 'III', 'IV'][i], 0.052, 0.024, {fine: 3, size: 0.72});
      n.position.set(x, dy + 0.078, 0.0765);
      k.g.add(n);
    }
    this.wheels = KINDS.map((kind, i) => {
      const w = new Wheel(k.g, kind, [at(i), dy, -0.004], r, 0.066);
      // the arrows hang on two points that stay where they are, whatever the wheel shows
      this.part('dial:' + i, [w.drum, w.edge], {reach: [0.1, 0.15, 0.04, at(i), dy, 0.096], on: k.g, top: V(0, 0.145, -0.1), foot: V(0, -0.115, -0.1)});
      return w;
    });
    const name = plate('SET THE DIALS, THEN PULL', 0.34, 0.025, {fine: 2});
    name.position.set(-0.045, 0.0945, 0.0765);
    k.g.add(name);
    k.turn([[0, 0], [0.04, 0], [0.042, 0.004], [0.03, 0.022], [0.018, 0.026], [0, 0.026]], S.brass, [0.31, 0.18, 0.0], [0, 0, -Math.PI / 2], 36);
    this.lever = piece(k.g, [0.34, 0.18, 0], q => {
      q.rod(0.0105, 0.19, S.steel, [0, 0.095, 0]);
      q.turn([[0, 0], [0.013, 0], [0.021, 0.018], [0.023, 0.036], [0.016, 0.054], [0, 0.058]], S.ebonite, [0, 0.182, 0]);
      q.rod(0.017, 0.022, S.brass, [0, 0, 0], [0, 0, Math.PI / 2]);
    });
    this.part('pull', [this.lever], {reach: [0.09, 0.3, 0.12, 0, 0.11, 0]});
    for (const x of [-0.24, 0.24]) k.turn([[0, 0], [0.02, 0], [0.022, 0.004], [0.014, 0.016], [0, 0.016]], S.brass, [x, 0.315, 0.05]);
    this.lock = k.done();
    this.case = k.g;
    this.bolts = [-0.24, 0.24].map(x =>
      piece(g, [x, 1.31, 0.07], q => {
        q.rod(0.0095, 0.15, S.steel);
        q.ring(0.012, 0.003, S.brass, [0, -0.03, 0], [Math.PI / 2, 0, 0]);
      })
    );
    this.inside();
    this.light = new THREE.PointLight('#ffe0b0', 0, 3.2, 1.7);
    this.light.position.set(0.05, 1.99, 0.4);
    g.add(this.light);
    this.view('locked', [0.0, 1.5, 3.1], [0, 1.22, 0], [2.3, 1.75]);
    this.view('lock', [0.0, 1.2, 1.15], [0.0, 1.085, 0.05], [0.86, 0.42]);
    this.view('open', [-0.24, 1.7, 2.5], [-0.01, 1.58, 0], [2.24, 1.32]);
    this.t0 = null;
    this.shake = 0;
    this.pulled = 0;
  }
  // Four glass plates stand in felt sleeves. The large one in the middle is the lens that makes a ring, and she has written her name across it
  // with a diamond. Nobody can read it before the lamp inside comes on
  // the four corners of the opening in front of a wheel, for the stills, in which the page writes the marks itself
  opening(i) {
    this.case.updateWorldMatrix(true, false);
    return [-1, 1].flatMap(a => [-1, 1].map(b => this.case.localToWorld(V((i - 1.5) * STEP - 0.045 + a * 0.0375, 0.188 + b * 0.055, 0.09))));
  }
  inside() {
    const S = stock(),
      G = sundries(),
      g = this.g,
      c = new Kit(g),
      [y0, y1, y2] = SHELF;
    // A sleeve is two sheets of thick felt, sewn at the sides and at the foot. The one in front is cut lower, so the upper part of the glass
    // looks out with its bright edge
    const sleeve = (at, w, h, turn, low) => {
      const q = new Kit(g, {at, turn}),
        f = h * low,
        W = w + 0.026;
      q.box(W, h * 0.86, 0.007, G.felt, [0, h * 0.43 + 0.002, -0.0085], undefined, 0.0034);
      q.box(W, f, 0.007, G.felt, [0, f / 2 + 0.002, 0.0085], undefined, 0.0034);
      for (const s of [-1, 1]) q.box(0.007, f, 0.022, G.felt, [s * (W / 2 - 0.0035), f / 2 + 0.002, 0], undefined, 0.003);
      q.box(W, 0.007, 0.022, G.felt, [0, 0.005, 0], undefined, 0.003);
      // the hem and the stitches
      q.box(W + 0.002, 0.0085, 0.0095, G.cloth, [0, f - 0.001, 0.0087], undefined, 0.003);
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) q.box(0.0014, f / 15, 0.0012, G.seam, [s * (W / 2 - 0.0085), (f * (i + 0.6)) / 9.4, 0.0124], undefined, 0.0004);
      const n = Math.round(W / 0.013);
      for (let i = 0; i < n; i++) q.box(0.0072, 0.0014, 0.0012, G.seam, [-W / 2 + ((i + 0.5) * W) / n, 0.011, 0.0124], undefined, 0.0004);
      // the glass and its ground edges
      const y = 0.01;
      q.box(w, h, 0.008, G.blank, [0, h / 2 + y, 0], undefined, 0.0012);
      for (const s of [-1, 1]) q.box(0.0016, h, 0.0074, G.edge, [(s * w) / 2, h / 2 + y, 0], undefined, 0.0004);
      q.box(w, 0.0016, 0.0074, G.edge, [0, h + y, 0], undefined, 0.0004);
      return q;
    };
    sleeve([-0.7, y1, -0.03], 0.15, 0.155, 0.16, 0.6).done();
    sleeve([-0.47, y1, -0.05], 0.15, 0.155, 0.05, 0.6).done();
    sleeve([0.62, y1, -0.04], 0.15, 0.155, -0.12, 0.6).done();
    // the signed one
    const w = 0.42,
      h = 0.178,
      own = sleeve([0, y1, -0.005], w, h, 0, 0.3);
    this.sign = painted(1024, 434, x => this.etch(x), {});
    this.name = new THREE.MeshBasicMaterial({map: this.sign, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, color: '#ffe3ae'});
    this.words = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.178), this.name);
    this.words.position.set(0, h / 2 + 0.01, 0.0058);
    this.words.renderOrder = 7;
    this.wide = w;
    own.g.add(this.words);
    // the light that runs along the letters, and the glow that stays
    this.run = halo('#fff0cc', 0.26, 0);
    this.shine = halo('#ffcf8a', 0.95, 0);
    this.run.position.set(0, h * 0.62, 0.02);
    this.shine.position.set(0, h / 2, 0.012);
    own.g.add(this.run, this.shine);
    this.rim = G.edge.clone();
    own.bins.set(this.rim, own.bins.get(G.edge));
    own.bins.delete(G.edge);
    own.done();
    // what else she keeps: her loupes, glass that is not ground yet, drawings in rolls, papers and notebooks
    for (const [x, y, rr] of [[-0.62, y0, 0.066], [0.42, y1, 0.056]]) {
      c.turn([[0, 0], [0.036, 0], [0.038, 0.005], [0.01, 0.014], [0.007, 0.05], [0, 0.05]], S.brass, [x, y, -0.05], undefined, 30);
      c.ring(rr, 0.0055, S.brass, [x, y + 0.05 + rr, -0.05], [0, 0.35, 0]);
      const l = new THREE.Mesh(new THREE.SphereGeometry(rr * 0.98, 32, 20), glass({base: 0.08, rim: 0.4, shine: 2}));
      l.scale.z = 0.16;
      l.position.set(x, y + 0.05 + rr, -0.05);
      l.rotation.y = 0.35;
      g.add(l);
    }
    rack(c, [-0.36, y0, -0.05], 4, 0.055, 0.35);
    pile(c, [0.36, y0, -0.03], 4, 0.05);
    book(c, [-0.03, y0, -0.05], 0.17, 0.03, 0.22, 0.2, G.leather);
    book(c, [0, y0 + 0.03, -0.05], 0.15, 0.024, 0.2, -0.1, G.cloth);
    book(c, [-0.01, y0 + 0.054, -0.05], 0.14, 0.02, 0.19, 0.06, G.red);
    sheets(c, [0.64, y0, -0.05], 26, 0.2, 0.15, 0.05, 9);
    rolls(c, [0, y2, -0.05], [[-0.12, 0, 0, 0.022, 0.2, 1.5], [-0.07, 0, 0.012, 0.018, 0.2, 1.5], [-0.1, 0.034, 0.004, 0.019, 0.2, 1.62], [0.12, 0, 0, 0.024, 0.2, 1.64]], 0);
    c.done();
  }
  etch(c) {
    c.clearRect(0, 0, 1024, 434);
    c.save();
    c.translate(512, 196);
    c.rotate(-0.045);
    c.fillStyle = '#ffffff';
    c.font = '700 226px Caveat, cursive';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('Élise Maes', 0, 0, 800);
    c.restore();
  }
  // once the page's letters have come in
  redraw() {
    this.etch(this.sign.image.getContext('2d'));
    this.sign.needsUpdate = true;
  }
  view(name, p, t, fit) {
    this.views[name] = {pos: this.g.localToWorld(V(...p)), tgt: this.g.localToWorld(V(...t)), fit};
  }
  part(id, list, o = {}) {
    const [w, h, d, x = 0, y = 0, z = 0] = o.reach,
      m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({visible: false}));
    m.position.set(x, y, z);
    (o.on || list[0]).add(m);
    list.push(m);
    const p = {id, bench: 'cabinet', kind: 'press', ...o, meshes: list, whole: []};
    for (const q of list)
      q.traverse(e => {
        e.userData.part = p;
      });
    this.parts.push(p);
    return p;
  }
  refuse() {
    this.shake = 1;
    this.pulled = 0.42;
  } // the lever goes a little way and comes back
  update(t, dt, s) {
    this.wheels.forEach((w, i) => w.turn(s.dials[i], dt));
    if (s.open && this.t0 == null) this.t0 = s.already || this.calm ? 20 : 0;
    if (!s.open) this.t0 = null;
    if (this.t0 != null) this.t0 += dt;
    const q = this.t0 == null ? -1 : this.t0;
    this.pulled = s.open ? toward(this.pulled, 1, dt, 9) : Math.max(0, this.pulled - dt * 1.5);
    this.shake = Math.max(0, this.shake - dt * 2.2);
    this.lever.rotation.z = -this.pulled * 1.9 + Math.sin(this.shake * 40) * this.shake * 0.05;
    const down = smooth(0.35, 0.9, q);
    this.bolts.forEach((b, i) => {
      b.position.y = 1.31 - down * 0.06 + Math.sin(this.shake * 50 + i) * this.shake * 0.0015;
    });
    const P = this.fur.doors,
      a = smooth(0.8, 3.0, q);
    if (P) {
      P[0].rotation.y = -a * 2.0;
      P[1].rotation.y = smooth(1.1, 3.3, q) * 1.66;
      P[2].rotation.y = a * 2.0;
    }
    // the lamp inside comes on, and then the light runs along the letters
    const on = smooth(1.0, 2.4, q),
      lit = smooth(2.6, 4.6, q);
    this.light.intensity = on * 0.9 + lit * 1.0;
    this.name.opacity = lit > 0 ? 0.95 : 0;
    this.words.scale.x = Math.max(0.001, lit) * this.wide;
    this.words.position.x = ((lit - 1) * this.wide) / 2;
    this.sign.repeat.x = Math.max(0.001, lit);
    this.run.position.x = (lit - 0.5) * this.wide;
    this.run.material.opacity = Math.sin(Math.PI * lit) * 0.8;
    this.rim.emissiveIntensity = 0.1 + on * 0.5 + lit * 1.5;
    this.shine.material.opacity = lit * 0.24 * (0.97 + 0.03 * Math.sin(t * 5));
  }
}
