// What all four benches share: a table, a place in the workshop, parts that can be touched, and the views the camera may take.
import * as THREE from 'three';
import {V, painted, toward, smooth, rng} from './core.js';
import {Kit, stock, halo, Wheel} from './kit.js';
import {PLACES, TOP} from './hall.js';

// Soft dark under a thing that is moved. What stands still gets its shadow once and for all (contact in models.js). A thing that is moved
// would leave such a shadow behind, so it stays out of that and carries its own
const soot = {},
  sootOf = bar =>
    soot[bar] ||
    (soot[bar] = painted(96, 96, c => {
      const im = c.createImageData(96, 96);
      for (let i = 0; i < 96 * 96; i++) {
        const u = Math.abs(((i % 96) + 0.5) / 48 - 1),
          v = Math.abs((Math.floor(i / 96) + 0.5) / 48 - 1);
        im.data[i * 4 + 3] = 255 * (bar === 'bar' ? (1 - smooth(0.72, 1, u)) * (1 - smooth(0.05, 1, v)) : 1 - smooth(0.28, 1, Math.hypot(u, v)));
      }
      c.putImageData(im, 0, 0);
    }));
export function under(parent, w, d, o = {}) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({map: sootOf(o.bar ? 'bar' : 'round'), transparent: true, opacity: o.dark ?? 0.7, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3})
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(o.x || 0, 0.0017, o.z || 0);
  m.renderOrder = 1;
  parent.add(m);
  return m;
}

export class Bench {
  constructor(scene, id) {
    this.id = id;
    this.loose = []; // what the crew can move about
    const p = PLACES[id];
    this.g = new THREE.Group();
    this.g.position.set(p.at[0], TOP, p.at[2]);
    this.g.rotation.y = p.turn;
    scene.add(this.g);
    this.g.updateMatrixWorld(true);
    this.parts = [];
    this.views = {};
    this.table();
  }
  table() {
    const S = stock(),
      k = new Kit(this.g),
      L = 2.72,
      D = 0.98,
      h = TOP;
    k.box(L, 0.048, D, S.walnut, [0, -0.024, 0], undefined, 0.012);
    k.box(L - 0.05, 0.02, D - 0.05, S.walnut, [0, -0.056, 0]);
    k.box(L - 0.26, 0.12, 0.028, S.mahogany, [0, -0.122, D / 2 - 0.11]);
    k.box(L - 0.26, 0.12, 0.028, S.mahogany, [0, -0.122, 0.11 - D / 2]);
    for (const x of [-1, 1]) k.box(0.028, 0.12, D - 0.26, S.mahogany, [x * (L / 2 - 0.11), -0.122, 0]);
    const leg = [
      [0, -h],
      [0.026, -h],
      [0.034, -h + 0.03],
      [0.022, -h + 0.06],
      [0.03, -h + 0.12],
      [0.037, -h + 0.32],
      [0.041, -h + 0.42],
      [0.03, -h + 0.45],
      [0.043, -h + 0.48],
      [0.043, -h + 0.5],
      [0.03, -h + 0.52],
      [0.03, -0.24],
      [0, -0.24]
    ];
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        k.turn(leg, S.mahogany, [x * (L / 2 - 0.12), 0, z * (D / 2 - 0.12)], undefined, 24);
        k.box(0.085, 0.19, 0.085, S.mahogany, [x * (L / 2 - 0.12), -0.16, z * (D / 2 - 0.12)]);
      }
    for (const x of [-1, 1]) k.box(0.035, 0.05, D - 0.24, S.mahogany, [x * (L / 2 - 0.12), -h + 0.2, 0]);
    k.box(L - 0.24, 0.05, 0.035, S.mahogany, [0, -h + 0.2, 0]);
    k.done();
  }
  // The drawer under the bench top: one wheel of numbers or of letters, and a page inside. text is the first line of the page
  drawer(x, text, kind) {
    const S = stock(),
      g = new THREE.Group();
    g.position.set(x, -0.118, 0.468);
    this.g.add(g);
    const f = new Kit(g);
    for (const s of [-1, 1]) f.box(0.014, 0.118, 0.03, S.mahogany, [s * 0.219, 0, -0.012]);
    f.box(0.452, 0.012, 0.03, S.mahogany, [0, -0.056, -0.012]);
    f.box(0.424, 0.1, 0.004, S.ebonite, [0, 0, -0.03]);
    f.done();
    const t = (this.tray = new THREE.Group());
    g.add(t);
    const k = new Kit(t);
    k.box(0.42, 0.1, 0.018, S.walnut, [0, 0, 0], undefined, 0.004);
    for (const [w, h, a, b] of [
      [0.392, 0.006, 0, 0.037],
      [0.392, 0.006, 0, -0.037],
      [0.006, 0.08, -0.193, 0],
      [0.006, 0.08, 0.193, 0]
    ])
      k.box(w, h, 0.006, S.mahogany, [a, b, 0.01], undefined, 0.002);
    k.turn(
      [
        [0, 0],
        [0.012, 0],
        [0.013, 0.003],
        [0.007, 0.008],
        [0.007, 0.016],
        [0.016, 0.022],
        [0.0175, 0.03],
        [0.012, 0.037],
        [0, 0.039]
      ],
      S.brass,
      [-0.1, 0, 0.009],
      [Math.PI / 2, 0, 0],
      32
    );
    for (const s of [-1, 1]) {
      k.box(0.007, 0.068, 0.016, S.brass, [0.1 + s * 0.0225, 0, 0.014], undefined, 0.002);
      k.box(0.052, 0.007, 0.016, S.brass, [0.1, s * 0.0325, 0.014], undefined, 0.002);
      k.box(0.006, 0.07, 0.3, S.walnut, [s * 0.197, -0.012, -0.155]);
    }
    k.box(0.39, 0.006, 0.3, S.walnut, [0, -0.044, -0.155]);
    k.box(0.39, 0.07, 0.006, S.walnut, [0, -0.012, -0.302]);
    k.done();
    this.wheel = new Wheel(t, kind, [0.1, 0, -0.013], 0.036, 0.034, 30);
    this.sheet = painted(660, 440, () => {});
    this.words = null;
    this.write(text);
    this.page0 = new THREE.Mesh(
      new THREE.PlaneGeometry(0.27, 0.18),
      new THREE.MeshStandardMaterial({map: this.sheet, roughness: 0.92, envMapIntensity: 0.3, side: THREE.DoubleSide})
    );
    this.page0.rotation.set(-Math.PI / 2, 0, 0.12);
    this.page0.position.set(0, -0.036, -0.13);
    t.add(this.page0);
    this.pullOut = 0;
    this.part('drawer', [t], {reach: [0.44, 0.12, 0.07], on: t});
  }
  // Her words on the page in the drawer. Without words the page is blank, and they can also come later
  write(text) {
    const words = typeof text === 'string' ? text.trim() : '';
    if (words === this.words) return;
    this.words = words;
    const c = this.sheet.image.getContext('2d'),
      r = rng(this.id.length * 77);
    c.fillStyle = '#d8cfb8';
    c.fillRect(0, 0, 660, 440);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = `rgba(90,66,36,${r() * 0.05})`;
      c.fillRect(r() * 660, r() * 440, 1 + r() * 6, 1);
    }
    c.fillStyle = '#2b3140';
    c.font = '600 38px Caveat, cursive';
    let line = '',
      y = 66;
    for (const q of words.split(' ')) {
      if (c.measureText(line + q).width > 560) {
        c.fillText(line, 44, y);
        line = '';
        y += 47;
      }
      line += q + ' ';
    }
    c.fillText(line, 44, y);
    this.sheet.needsUpdate = true;
  }
  slide(dt, d) {
    this.wheel.turn(d.dial, dt, 12);
    this.out = d.open ? 1 : 0;
    this.pullOut = toward(this.pullOut, this.out, dt, 3.4);
    this.tray.position.z = this.pullOut * 0.2;
    this.page0.visible = !d.taken;
    this.page0.position.y = -0.036 + this.pullOut * 0.03;
    this.page0.rotation.x = -Math.PI / 2 + this.pullOut * 0.42;
  }
  at(x, y, z) {
    return this.g.localToWorld(V(x, y, z));
  }
  // a place for the camera, given on the bench: where it stands, what it looks at, and how many metres must fit in the free part of the picture
  view(name, pos, tgt, fit) {
    this.views[name] = {pos: this.at(...pos), tgt: this.at(...tgt), fit};
  }
  // something that can be touched. o.kind: 'press', 'turn' (drag up and down), 'move' (drag over the bench). A part may have an unseen, larger
  // shape to catch fingers, o.reach. o.whole is a list of boxes around the thing the part belongs to, for everybody who clicks on the coil
  // itself and not on its little switch. A box is [width, height, depth, x, y, z]
  part(id, meshes, o = {}) {
    const list = [].concat(meshes),
      box = ([w, h, d, x = 0, y = 0, z = 0], on) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({visible: false}));
        m.position.set(x, y, z);
        on.add(m);
        return m;
      };
    if (o.reach) list.push(box(o.reach, o.on || list[0]));
    const p = {id, bench: this.id, kind: 'press', ...o, meshes: list};
    for (const m of list)
      m.traverse(q => {
        q.userData.part = p;
      });
    p.whole = (o.whole || []).map(b => {
      const m = box(b, o.wholeOn || this.g);
      m.userData.part = p;
      m.userData.whole = true;
      return m;
    });
    this.parts.push(p);
    return p;
  }
}

// The lantern that lights two of the benches: a black iron house with a chimney and a brass nose that looks towards -x.
export function lantern(parent, at, o = {}) {
  const S = stock(),
    k = new Kit(parent, {at}),
    y = o.y || 0.3;
  k.box(0.24, 0.02, 0.24, S.iron, [0, 0.03, 0]);
  for (const x of [-0.1, 0.1])
    for (const z of [-0.1, 0.1])
      k.turn(
        [
          [0, 0],
          [0.014, 0],
          [0.018, 0.01],
          [0.01, 0.022],
          [0, 0.022]
        ],
        S.brass,
        [x, 0, z],
        undefined,
        16
      );
  k.box(0.2, 0.34, 0.2, S.enamel, [0, 0.21, 0], undefined, 0.012);
  k.box(0.215, 0.012, 0.215, S.brass, [0, 0.05, 0]);
  k.box(0.215, 0.012, 0.215, S.brass, [0, 0.375, 0]);
  k.box(0.15, 0.03, 0.15, S.enamel, [0, 0.394, 0], undefined, 0.01);
  k.turn(
    [
      [0, 0],
      [0.056, 0],
      [0.056, 0.09],
      [0.064, 0.095],
      [0.064, 0.102],
      [0.05, 0.12],
      [0.075, 0.125],
      [0.078, 0.133],
      [0.03, 0.17],
      [0, 0.175]
    ],
    S.enamel,
    [0, 0.405, 0]
  );
  k.turn(
    [
      [0.058, 0],
      [0.066, 0.004],
      [0.066, 0.012],
      [0.058, 0.016]
    ],
    S.brass,
    [0, 0.41, 0]
  );
  for (let i = 0; i < 5; i++) k.box(0.1, 0.006, 0.006, S.brass, [0, 0.3 + i * 0.014, 0.102]);
  k.turn(
    [
      [0, 0],
      [0.062, 0],
      [0.066, 0.006],
      [0.066, 0.02],
      [0.052, 0.026],
      [0.052, 0.09],
      [0.058, 0.094],
      [0.058, 0.108],
      [0.046, 0.108],
      [0.046, 0.06],
      [0, 0.06]
    ],
    S.brass,
    [-0.1, y, 0],
    [0, 0, Math.PI / 2]
  );
  for (const z of [-0.09, 0.09]) for (const q of [0.1, 0.34]) k.screw([-0.1, q, z], [0, 0, Math.PI / 2]);
  k.done();
  const lens = new THREE.Mesh(
    new THREE.CircleGeometry(0.046, 40),
    new THREE.MeshStandardMaterial({color: '#fff2dd', emissive: '#ffd9a0', emissiveIntensity: 3, roughness: 0.2})
  );
  lens.position.set(-0.17, y, 0);
  lens.rotation.y = -Math.PI / 2;
  k.g.add(lens);
  const h = halo('#ffce8c', 0.42, 0.5);
  h.position.set(-0.2, y, 0);
  k.g.add(h);
  return {g: k.g, lens, halo: h};
}

// Light seen from the side, in air with a little dust in it.
export function beam(parent, r0, r1) {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(r0, r1, 1, 40, 1, true),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {uC: {value: new THREE.Color('#ffd9a0')}, uK: {value: 0}, uT: {value: 0}, uF: {value: 0}},
      vertexShader:
        'varying vec3 vN, vP; varying vec2 vUv; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * p; }',
      fragmentShader:
        'uniform vec3 uC; uniform float uK, uT, uF; varying vec3 vN, vP; varying vec2 vUv; void main(){ float f = abs(dot(normalize(vN), normalize(vP))); float dust = 0.86 + 0.14 * sin(vUv.y * 21.0 + uT * 0.7 + sin(vUv.x * 12.0 + uT * 0.3) * 2.0); gl_FragColor = vec4(uC * uK * pow(f, 1.7) * dust * mix(1.0, smoothstep(0.0, 1.0, vUv.y), uF), 1.0); }'
    })
  );
  m.rotation.z = Math.PI / 2;
  m.renderOrder = 5;
  parent.add(m);
  return {
    m,
    set(x0, x1, y, k, colour) {
      const len = Math.abs(x1 - x0);
      m.visible = k > 0.002 && len > 0.004;
      m.position.set((x0 + x1) / 2, y, 0);
      m.scale.y = Math.max(0.001, len);
      m.material.uniforms.uK.value = k;
      if (colour) m.material.uniforms.uC.value.set(colour);
    },
    time(t) {
      m.material.uniforms.uT.value = t;
    }
  };
}
