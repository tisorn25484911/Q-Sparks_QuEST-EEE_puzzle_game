// The locked cabinet: a brass lock with four dials and a lever under the glass doors, and what Theo Maes keeps behind them.
import * as THREE from 'three';
import {V, painted, toward, clamp01, smooth, rng} from './core.js';
import {Kit, piece, stock, glass, blown, halo, plate, digits} from './kit.js';
import {ROOM} from './hall.js';

const SHELF = [1.366, 1.596, 1.816],
  RAINBOW = ['#ff3b30', '#ff7a2a', '#ffc43a', '#57e07a', '#39b6ff', '#5a6cff', '#b05cff'];

export class Cabinet {
  constructor(scene, fur) {
    const S = stock(),
      sheetP = new THREE.MeshStandardMaterial({color: '#a99e86', roughness: 0.92, envMapIntensity: 0.2}),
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
    const dx = 0.112,
      dy = 0.182,
      r = 0.1;
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * dx - 0.045;
      for (const s of [-1, 1]) {
        k.box(0.008, 0.118, 0.02, S.dull, [x + s * 0.0415, dy, 0.08], undefined, 0.002);
        k.box(0.091, 0.008, 0.02, S.dull, [x, dy + s * 0.059, 0.08], undefined, 0.002);
      }
      k.box(0.075, 0.112, 0.004, S.ebonite, [x, dy, 0.0752], undefined, 0.001);
    }
    const tex = digits(),
      rim = S.dull;
    this.drums = [0, 1, 2, 3].map(i => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.066, 60, 1), [
        new THREE.MeshStandardMaterial({map: tex, roughness: 0.55, envMapIntensity: 0.5}),
        rim,
        rim
      ]);
      m.rotation.order = 'XYZ';
      const h = new THREE.Group();
      h.position.set((i - 1.5) * dx - 0.045, dy, -0.004);
      m.rotation.z = Math.PI / 2;
      h.add(m);
      k.g.add(h);
      m.castShadow = true;
      m.receiveShadow = true;
      const wheel = piece(h, [0, 0, 0], q => {
        for (let j = 0; j < 40; j++) {
          const a = (j / 40) * 6.283;
          q.box(0.0035, 0.0045, 0.0045, S.dull, [0.0345, Math.cos(a) * 0.1008, Math.sin(a) * 0.1008], [a, 0, 0], 0.001);
        }
      });
      // the arrows hang on two points that stay where they are, whatever number the drum shows
      this.part('dial:' + i, [m, wheel], {reach: [0.1, 0.15, 0.04, h.position.x, dy, 0.096], on: k.g, top: V(0, 0.13, -0.1), foot: V(0, -0.13, -0.1)});
      return {h, at: 0};
    });
    const name = plate('SET THE DIALS, THEN PULL', 0.34, 0.03, {fine: 2});
    name.position.set(-0.045, 0.084, 0.0765);
    k.g.add(name);
    const by = plate('T. MAES, BRUXELLES', 0.2, 0.022, {fine: 2});
    by.position.set(-0.045, 0.272, 0.0765);
    k.g.add(by);
    k.turn(
      [
        [0, 0],
        [0.04, 0],
        [0.042, 0.004],
        [0.03, 0.022],
        [0.018, 0.026],
        [0, 0.026]
      ],
      S.brass,
      [0.31, 0.18, 0.0],
      [0, 0, -Math.PI / 2],
      36
    );
    this.lever = piece(k.g, [0.34, 0.18, 0], q => {
      q.rod(0.0105, 0.19, S.steel, [0, 0.095, 0]);
      q.turn(
        [
          [0, 0],
          [0.013, 0],
          [0.021, 0.018],
          [0.023, 0.036],
          [0.016, 0.054],
          [0, 0.058]
        ],
        S.ebonite,
        [0, 0.182, 0]
      );
      q.rod(0.017, 0.022, S.brass, [0, 0, 0], [0, 0, Math.PI / 2]);
    });
    this.part('pull', [this.lever], {reach: [0.09, 0.3, 0.12, 0, 0.11, 0]});
    for (const x of [-0.24, 0.24])
      k.turn(
        [
          [0, 0],
          [0.02, 0],
          [0.022, 0.004],
          [0.014, 0.016],
          [0, 0.016]
        ],
        S.brass,
        [x, 0.315, 0.05]
      );
    this.lock = k.done();
    this.bolts = [-0.24, 0.24].map(x =>
      piece(g, [x, 1.31, 0.07], q => {
        q.rod(0.0095, 0.15, S.steel);
        q.ring(0.012, 0.003, S.brass, [0, -0.03, 0], [Math.PI / 2, 0, 0]);
      })
    );
    // behind the glass: seven tubes in a row, a prism, lenses, his notebook and the programmes for the morning
    const c = new Kit(g),
      y0 = SHELF[0],
      y1 = SHELF[1],
      y2 = SHELF[2];
    c.box(1.0, 0.018, 0.09, S.walnut, [0, y1 + 0.009, -0.02]);
    this.lamps = RAINBOW.map((col, i) => {
      const x = (i - 3) * 0.135,
        base = V(x, y1 + 0.018, -0.02),
        m = new THREE.Mesh(
          blown(
            [
              [0, 0],
              [0.014, 0],
              [0.0165, 0.008],
              [0.0165, 0.035],
              [0.0065, 0.05],
              [0.006, 0.058],
              [0.006, 0.09],
              [0.0065, 0.098],
              [0.0165, 0.113],
              [0.0165, 0.14],
              [0.013, 0.148],
              [0, 0.15]
            ],
            28,
            4
          ),
          glass({base: 0.09, rim: 0.6, emissive: col, glow: 0, side: THREE.DoubleSide})
        );
      m.position.copy(base);
      g.add(m);
      const core = new THREE.Mesh(
        blown(
          [
            [0.0004, 0.012],
            [0.0105, 0.02],
            [0.0105, 0.034],
            [0.0038, 0.052],
            [0.0036, 0.06],
            [0.0036, 0.088],
            [0.0038, 0.096],
            [0.0105, 0.114],
            [0.0105, 0.13],
            [0.0004, 0.136]
          ],
          20,
          4
        ),
        new THREE.MeshBasicMaterial({color: col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false})
      );
      core.position.copy(base);
      g.add(core);
      const h = halo(col, 0.3, 0);
      h.position.set(x, y1 + 0.09, 0.0);
      g.add(h);
      for (const q of [0.002, 0.146])
        c.turn(
          [
            [0, 0],
            [0.012, 0],
            [0.0125, 0.008],
            [0.005, 0.014],
            [0, 0.015]
          ],
          S.brass,
          [x, y1 + 0.016 + q, -0.02],
          undefined,
          18
        );
      return {m, core, h, k: 0};
    });
    const tri = new THREE.Shape(
        [
          [-0.062, 0],
          [0.062, 0],
          [0, 0.107]
        ].map(p => new THREE.Vector2(...p))
      ),
      pg = new THREE.ExtrudeGeometry(tri, {depth: 0.09, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 2});
    pg.translate(0, 0, -0.045);
    this.prism = new THREE.Mesh(pg, glass({base: 0.16, rim: 0.55, shine: 2.2, side: THREE.DoubleSide}));
    this.prism.position.set(0, y2 + 0.045, -0.04);
    this.prism.rotation.y = 0.35;
    g.add(this.prism);
    c.turn(
      [
        [0, 0],
        [0.05, 0],
        [0.052, 0.006],
        [0.016, 0.014],
        [0.014, 0.03],
        [0.045, 0.036],
        [0.045, 0.042],
        [0, 0.042]
      ],
      S.brass,
      [0, y2, -0.04],
      undefined,
      36
    );
    for (const [x, y, rr] of [
      [-0.62, y0, 0.07],
      [0.6, y1, 0.055],
      [-0.7, y1, 0.05]
    ]) {
      c.turn(
        [
          [0, 0],
          [0.036, 0],
          [0.038, 0.005],
          [0.01, 0.014],
          [0.007, 0.05],
          [0, 0.05]
        ],
        S.brass,
        [x, y, -0.05],
        undefined,
        30
      );
      c.ring(rr, 0.0055, S.brass, [x, y + 0.05 + rr, -0.05], [0, 0.35, 0]);
      const l = new THREE.Mesh(new THREE.SphereGeometry(rr * 0.98, 32, 20), glass({base: 0.08, rim: 0.4, shine: 2}));
      l.scale.z = 0.16;
      l.position.set(x, y + 0.05 + rr, -0.05);
      l.rotation.y = 0.35;
      g.add(l);
    }
    const pile = (x, y, z, n, w, d, turn, mat) => {
      const q = rng(Math.round((x + 2) * 100));
      for (let i = 0; i < n; i++)
        c.box(w, 0.0075, d, mat, [x + (q() - 0.5) * 0.006, y + 0.004 + i * 0.0078, z + (q() - 0.5) * 0.006], [0, turn + (q() - 0.5) * 0.05, 0], 0.001);
    };
    pile(0.62, y0, -0.06, 14, 0.2, 0.15, 0.05, sheetP);
    pile(0.4, y0, -0.06, 11, 0.2, 0.15, -0.04, sheetP);
    pile(-0.36, y0, -0.05, 9, 0.2, 0.15, 0.1, sheetP);
    c.box(0.17, 0.024, 0.22, S.mahogany, [0.02, y0 + 0.012, -0.05], [0, 0.22, 0], 0.004);
    c.box(0.162, 0.018, 0.21, sheetP, [0.024, y0 + 0.0125, -0.05], [0, 0.22, 0], 0.002);
    for (const [x, col] of [
      [0.67, 0],
      [0.8, 0]
    ]) {
      const b = new THREE.Mesh(
        blown(
          [
            [0.012, 0.03],
            [0.016, 0.045],
            [0.04, 0.075],
            [0.046, 0.1],
            [0.036, 0.128],
            [0.01, 0.142],
            [0, 0.144]
          ],
          40
        ),
        glass({base: 0.05, rim: 0.5, side: THREE.DoubleSide})
      );
      b.position.set(x, y1, -0.09);
      if (x > 0.7) b.scale.setScalar(0.8);
      g.add(b);
      c.turn(
        [
          [0, 0],
          [0.026, 0],
          [0.028, 0.006],
          [0.02, 0.026],
          [0, 0.03]
        ],
        S.ebonite,
        [x, y1, -0.09],
        undefined,
        28
      );
    }
    c.done();
    // light thrown by the prism once the doors stand open
    this.fan = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {uK: {value: 0}, uT: {value: 0}},
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader:
          'uniform float uK, uT; varying vec2 vUv; vec3 hue(float h){ return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); } void main(){ vec2 p = vUv - vec2(0.0, 0.5); float a = atan(p.y, p.x + 0.02), r = length(p); float s = a / 0.62 * 0.5 + 0.5; float in1 = smoothstep(0.0, 0.10, s) * smoothstep(1.0, 0.90, s); float reach = smoothstep(uK * 1.1, uK * 1.1 - 0.25, r) * pow(smoothstep(1.0, 0.0, r), 1.4) * smoothstep(0.02, 0.1, r); vec3 c = hue(mix(0.0, 0.78, 1.0 - s)); c = mix(vec3(dot(c, vec3(0.33))), c, 0.82); gl_FragColor = vec4(c * in1 * reach * (0.42 + 0.03 * sin(uT * 1.3 + r * 9.0)) * step(0.001, uK), 1.0); }'
      })
    );
    this.fan.scale.set(1.15, 1.15, 1);
    this.fan.geometry.translate(0.5, 0, 0);
    this.fan.position.set(0.02, y2 + 0.09, 0.16);
    this.fan.rotation.set(0, 0, 0.42);
    this.fan.renderOrder = 7;
    g.add(this.fan);
    this.light = new THREE.PointLight('#ffe0b0', 0, 3.2, 1.7);
    this.light.position.set(0, 2.0, 0.42);
    g.add(this.light);
    this.view('locked', [0.0, 1.5, 3.1], [0, 1.22, 0], [2.3, 1.75]);
    this.view('lock', [0.0, 1.2, 1.15], [0.0, 1.085, 0.05], [0.86, 0.42]);
    this.view('open', [-0.28, 1.66, 2.6], [-0.02, 1.56, 0], [2.5, 1.45]);
    this.pose = 0;
    this.t0 = null;
    this.shake = 0;
    this.pulled = 0;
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
    this.drums.forEach((d, i) => {
      const want = s.dials[i];
      let gap = (((want - d.at) % 10) + 10) % 10;
      if (gap > 5) gap -= 10;
      if (Math.abs(gap) > 0.0005) d.at += gap * (1 - Math.exp(-dt * 11));
      d.h.rotation.x = ((d.at + 0.5) * Math.PI) / 5;
    });
    if (s.open && this.t0 == null) this.t0 = s.already ? 20 : 0;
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
    let sum = 0;
    this.lamps.forEach((l, i) => {
      const on = smooth(2.2 + i * 0.32, 2.5 + i * 0.32, q),
        f = on * (0.94 + 0.04 * Math.sin(t * 47 + i * 2) + 0.03 * Math.sin(t * 19 + i));
      l.core.material.opacity = f * 0.95;
      l.m.material.emissiveIntensity = f * 0.4;
      l.h.material.opacity = f * 0.3;
      sum += f;
    });
    this.light.intensity = sum * 0.2 + smooth(1.0, 2.4, q) * 0.6;
    this.fan.material.uniforms.uK.value = smooth(4.6, 6.6, q);
    this.fan.material.uniforms.uT.value = t;
  }
}
