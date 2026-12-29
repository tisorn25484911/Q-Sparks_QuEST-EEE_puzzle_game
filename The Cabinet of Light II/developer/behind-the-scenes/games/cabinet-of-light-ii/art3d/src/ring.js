// Bench IV. A lantern, a brass clamp for a glass, and a box with a round slot in its side and a small window on top. The glass in the clamp is turned
// from the very slice that the crew has drawn, and the rays are the ones that the game has worked out.
import * as THREE from 'three';
import {V, toward} from './core.js';
import {Kit, piece, stock, glass, halo, plate} from './kit.js';
import {Bench, lantern, beam, under} from './bench.js';
import {sketch} from './sheets.js';
import {sundries, rack, pile, dividers, pencil, jar, book, sleeve} from './things.js';

const KX = 0.0022, // metres for a point of the drawing, along the bench and out from the middle
  KR = 0.00102,
  X0 = -0.75,
  Y = 0.27,
  FACE = X0 + 620 * KX;
export class Ring extends Bench {
  constructor(scene, pics) {
    super(scene, 'lens');
    const S = stock(),
      G = sundries(),
      k = new Kit(this.g);
    this.lamp = lantern(this.g, [X0 - 0.2, 0, 0], {y: Y});
    this.lamp.g.rotation.y = Math.PI;
    // a wide brass lens in front of the lantern makes the beam as wide as the drawing says
    const r0 = 150 * KR;
    k.ring(r0 + 0.008, 0.009, S.brass, [X0 + 0.012, Y, 0], [0, Math.PI / 2, 0], undefined, 72);
    k.turn([[r0 + 0.002, -0.011], [r0 + 0.012, -0.011], [r0 + 0.014, -0.008], [r0 + 0.014, 0.008], [r0 + 0.012, 0.011], [r0 + 0.002, 0.011]], S.brass, [X0 + 0.012, Y, 0], [0, 0, Math.PI / 2], 88);
    for (let i = 0; i < 12; i++) k.screw([X0 + 0.0235, Y + Math.cos(i * 0.5236) * (r0 + 0.0075), Math.sin(i * 0.5236) * (r0 + 0.0075)], [0, 0, -Math.PI / 2], 0.0036, S.steel);
    k.box(0.03, Y - r0 - 0.012, 0.05, S.walnut, [X0 + 0.012, (Y - r0 - 0.012) / 2, 0], undefined, 0.003);
    k.box(0.1, 0.018, 0.2, S.walnut, [X0 + 0.012, 0.009, 0], undefined, 0.004);
    for (const z of [-0.08, 0.08]) k.screw([X0 + 0.04, 0.018, z], undefined, 0.0055);
    this.wide = new THREE.MeshPhysicalMaterial({color: '#20262a', emissive: '#ffd9a0', emissiveIntensity: 0, transparent: true, opacity: 0.4, roughness: 0.06, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6});
    const wide = new THREE.Mesh(new THREE.SphereGeometry(r0, 48, 28), this.wide);
    wide.scale.x = 0.13;
    wide.position.set(X0 + 0.012, Y, 0);
    this.g.add(wide);
    // the rail between lantern and box
    const mid = (X0 + FACE) / 2 + 0.02,
      long = FACE - X0 - 0.12;
    k.box(long, 0.014, 0.05, S.steel, [mid, 0.021, 0], undefined, 0.003);
    k.box(long, 0.008, 0.02, S.steel, [mid, 0.031, 0], undefined, 0.002);
    for (const x of [X0 + 0.14, FACE - 0.08]) {
      k.box(0.06, 0.014, 0.19, S.iron, [x, 0.008, 0], undefined, 0.005);
      for (const z of [-0.08, 0.08]) k.turn([[0, 0], [0.012, 0], [0.014, 0.005], [0.006, 0.018], [0, 0.018]], S.brass, [x, 0.014, z], undefined, 18);
    }
    for (let i = 0; i <= 48; i++) k.box(0.0014, i % 5 ? 0.0055 : 0.0095, 0.0012, S.ivory, [mid - long / 2 + 0.02 + (i * (long - 0.04)) / 48, 0.021, 0.0256], undefined, 0.0003);
    // the clamp slides under the glass and is as large as it needs to be
    const c = (this.clamp = new THREE.Group());
    this.g.add(c);
    this.loose.push(c);
    under(c, 0.17, 0.2, {dark: 0.85});
    this.shadow = under(c, 1, 1, {dark: 0.4});
    this.foot = piece(c, [0, 0, 0], q => {
      q.box(0.066, 0.04, 0.076, S.dull, [0, 0.034, 0], undefined, 0.005);
      q.turn([[0, 0], [0.017, 0], [0.018, 0.004], [0.0125, 0.012], [0.0115, 0.026], [0, 0.028]], S.brass, [0, 0.054, 0], undefined, 32);
      q.rod(0.0055, 0.026, S.brass, [0, 0.034, 0.048], [Math.PI / 2, 0, 0], 16);
      q.turn([[0, 0], [0.0125, 0], [0.0135, 0.002], [0.0135, 0.009], [0.0125, 0.011], [0, 0.011]], S.brass, [0, 0.034, 0.057], [Math.PI / 2, 0, 0], 28);
      for (let i = 0; i < 24; i++) q.box(0.0016, 0.0016, 0.008, S.brass, [Math.cos((i / 24) * 6.283) * 0.0138, 0.034 + Math.sin((i / 24) * 6.283) * 0.0138, 0.0625], undefined, 0.0004);
      q.box(0.0016, 0.02, 0.0012, S.ivory, [0, 0.026, 0.0386], undefined, 0.0003);
    });
    this.hoop = new THREE.Group();
    this.hoop.position.y = Y;
    c.add(this.hoop);
    this.band = new THREE.Mesh(
      new THREE.LatheGeometry([[0.97, -0.034], [1.03, -0.034], [1.045, -0.024], [1.045, 0.024], [1.03, 0.034], [0.97, 0.034], [0.97, -0.034]].map(p => new THREE.Vector2(...p)), 88),
      S.brass
    );
    this.band.rotation.z = Math.PI / 2;
    this.band.castShadow = true;
    this.hoop.add(this.band);
    // three screws with ivory heads hold the glass in its ring
    this.claws = [0, 1, 2].map(i => {
      const g = new THREE.Group();
      g.rotation.x = i * 2.094;
      this.hoop.add(g);
      return piece(g, [0, 0, 0], q => {
        q.rod(0.0034, 0.05, S.steel, [0, 0.012, 0], undefined, 12);
        q.turn([[0, 0], [0.0075, 0], [0.0085, 0.003], [0.0075, 0.011], [0, 0.012]], S.ivory, [0, 0.036, 0], undefined, 22);
        q.box(0.022, 0.009, 0.013, S.brass, [0, 0.009, 0], undefined, 0.002);
      });
    });
    this.stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 18), S.brass);
    c.add(this.stem);
    // the glass itself
    this.solid = new THREE.Group();
    this.loose.push(this.solid);
    this.solid.position.set(X0, Y, 0);
    this.g.add(this.solid);
    this.stuff = glass({base: 0.13, rim: 0.8, color: '#324a50', shine: 2.2, emissive: '#ffe1ae', glow: 0, side: THREE.DoubleSide});
    // the box
    const bw = 0.36,
      bh = 0.52,
      bk = new Kit(this.g, {at: [FACE + bw / 2, 0, 0]});
    bk.box(bw, bh, 0.46, S.walnut, [0, bh / 2 + 0.01, 0], undefined, 0.012);
    bk.box(bw + 0.03, 0.03, 0.49, S.walnut, [0, 0.015, 0]);
    bk.box(bw + 0.03, 0.02, 0.49, S.walnut, [0, bh + 0.012, 0]);
    // brass on its corners, a door at the front with two hinges and a hook, and four turned feet
    for (const s of [-1, 1])
      for (const y of [0.052, bh - 0.024]) {
        const d = y > 0.2 ? -1 : 1;
        bk.box(0.046, 0.012, 0.004, S.brass, [s * (bw / 2 - 0.022), y, 0.2315], undefined, 0.0012);
        bk.box(0.012, 0.046, 0.004, S.brass, [s * (bw / 2 - 0.005), y + d * 0.018, 0.2315], undefined, 0.0012);
        bk.box(0.004, 0.012, 0.046, S.brass, [-bw / 2 - 0.0015, y, s * 0.208], undefined, 0.0012);
        for (const q of [0.01, 0.034]) bk.screw([s * (bw / 2 - q), y, 0.2335], [Math.PI / 2, 0, 0], 0.0034, S.steel);
      }
    bk.box(bw - 0.09, bh - 0.12, 0.012, S.mahogany, [0, bh / 2 + 0.014, 0.232], undefined, 0.004);
    bk.box(bw - 0.15, bh - 0.18, 0.012, S.walnut, [0, bh / 2 + 0.014, 0.2365], undefined, 0.006);
    for (const y of [0.14, 0.4]) {
      bk.rod(0.0048, 0.05, S.brass, [bw / 2 - 0.041, y, 0.2405], undefined, 16);
      bk.box(0.034, 0.044, 0.003, S.brass, [bw / 2 - 0.06, y, 0.2395], undefined, 0.001);
      for (const q of [-0.014, 0.014]) bk.screw([bw / 2 - 0.064, y + q, 0.241], [Math.PI / 2, 0, 0], 0.0034, S.steel);
    }
    bk.turn([[0, 0], [0.008, 0], [0.0095, 0.004], [0.006, 0.01], [0.0115, 0.017], [0.0125, 0.023], [0.008, 0.029], [0, 0.03]], S.brass, [-bw / 2 + 0.066, bh / 2 + 0.014, 0.242], [Math.PI / 2, 0, 0], 28);
    for (const s of [-1, 1]) for (const z of [-0.2, 0.2]) bk.turn([[0, 0], [0.014, 0], [0.018, 0.006], [0.012, 0.014], [0, 0.014]], S.brass, [s * (bw / 2 - 0.02), 0, z], undefined, 20);
    // the small window on a sloping desk on top
    const top = new THREE.Group();
    top.position.set(0, bh + 0.022, 0.03);
    bk.g.add(top);
    piece(top, [0, 0, 0], q => {
      q.box(0.24, 0.03, 0.24, S.mahogany, [0, 0.015, 0], undefined, 0.005);
      q.box(0.2, 0.24, 0.07, S.mahogany, [0, 0.125, -0.02], [-0.32, 0, 0], 0.006);
      for (const x of [-0.105, 0.105]) {
        q.box(0.012, 0.15, 0.06, S.mahogany, [x, 0.085, -0.045], undefined, 0.003);
        q.turn([[0, 0], [0.011, 0], [0.012, 0.003], [0.012, 0.009], [0, 0.011]], S.brass, [x, 0.14, -0.04], [0, 0, x > 0 ? -Math.PI / 2 : Math.PI / 2], 24);
      }
      for (const x of [-0.084, 0.084]) for (const s of [-1, 1]) q.screw([x, 0.132 + s * 0.1, 0.0255 - s * 0.0335], [Math.PI / 2 - 0.32, 0, 0], 0.0042, S.steel);
      for (const s of [-1, 1]) {
        q.box(0.18, 0.012, 0.014, S.brass, [0, 0.132 + s * 0.1, 0.018 - s * 0.0335], [-0.32, 0, 0], 0.002);
        q.box(0.012, 0.212, 0.014, S.brass, [s * 0.084, 0.132, 0.018], [-0.32, 0, 0], 0.002);
      }
    });
    this.window = new THREE.MeshStandardMaterial({map: pics.window, roughness: 0.3, envMapIntensity: 0.5, emissive: '#ffffff', emissiveMap: pics.window, emissiveIntensity: 1});
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.158, 0.185), this.window);
    win.position.set(0, 0.1325, 0.0195);
    win.rotation.x = -0.32;
    top.add(win);
    this.bright = halo('#ffc46e', 0.62, 0);
    this.bright.position.set(0, 0.15, 0.06);
    top.add(this.bright);
    bk.done();
    this.part('box', [win], {reach: [0.24, 0.26, 0.08], whole: [[bw, bh, 0.46, 0, bh / 2, 0]], wholeOn: bk.g});
    // its side with the slot, on which the light falls
    const disc = 38 * 5 * KR,
      face = new THREE.Mesh(new THREE.CircleGeometry(disc, 72), new THREE.MeshStandardMaterial({map: pics.face, roughness: 0.7, envMapIntensity: 0.3, emissive: '#ffffff', emissiveMap: pics.face, emissiveIntensity: 1.6}));
    face.position.set(FACE - 0.003, Y, 0);
    face.rotation.y = -Math.PI / 2;
    this.g.add(face);
    k.ring(disc, 0.006, S.brass, [FACE - 0.003, Y, 0], [0, Math.PI / 2, 0], undefined, 80);
    // the lever of the lantern
    this.lever = piece(this.g, [X0 - 0.2, 0.2, 0.105], q => {
      q.box(0.05, 0.05, 0.012, S.ebonite, [0, 0, 0], undefined, 0.003);
      q.rod(0.0048, 0.05, S.brass, [0, 0, 0.026], [Math.PI / 2, 0, 0], 14);
      q.ball(0.0115, S.ivory, [0, 0, 0.052], 16);
    });
    this.part('lantern', [this.lever], {reach: [0.08, 0.08, 0.09, 0, 0, 0.03], whole: [[0.24, 0.56, 0.24, X0 - 0.2, 0.28, 0]], tag: [X0 - 0.2, 0.6, 0]});
    // the drawing frame lies at the front, with her pencil
    const f = new Kit(this.g, {at: [-0.12, 0, 0.32], turn: 0.05});
    f.box(0.56, 0.014, 0.3, S.walnut, [0, 0.007, 0], undefined, 0.003);
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.262), new THREE.MeshStandardMaterial({map: (this.sketch = sketch()).t, color: '#b3a994', roughness: 0.94, envMapIntensity: 0.25}));
    paper.rotation.x = -Math.PI / 2;
    paper.position.y = 0.0148;
    paper.receiveShadow = true;
    f.done().add(paper);
    piece(f.g, [0, 0, 0], q => {
      pencil(q, [0.2, 0.0145, 0.085], 1.25, 0.15);
      for (const s of [-1, 1]) {
        q.box(0.56, 0.008, 0.012, S.mahogany, [0, 0.0165, s * 0.1435], undefined, 0.002);
        q.box(0.012, 0.008, 0.3, S.mahogany, [s * 0.273, 0.0165, 0], undefined, 0.002);
        for (const z of [-1, 1]) q.turn([[0, 0], [0.0062, 0], [0.0052, 0.0024], [0, 0.0034]], S.brass, [s * 0.247, 0.015, z * 0.118], undefined, 18);
      }
      q.box(0.3, 0.002, 0.024, G.bare, [-0.06, 0.016, 0.112], [0, -0.03, 0], 0.0005);
      for (let i = 0; i < 28; i++) q.box(0.0008, 0.0004, i % 5 ? 0.005 : 0.009, S.ebonite, [-0.2 + i * 0.0104, 0.0171, 0.1055 + i * 0.0003], undefined, 0.0001);
    });
    // what lies about: glass that is not ground yet in its rack and in a pile, dividers, rouge in a jar, a felt cloth, a book
    rack(k, [0.2, 0, -0.34], 5, 0.07, 0.12);
    pile(k, [0.42, 0, 0.38], 3, 0.052);
    dividers(k, [0.24, 0, 0.3], 0.5, 0.3);
    jar(k, this.g, [-0.02, 0, -0.38], 0.034, 0.08, G.red, 0.6);
    jar(k, this.g, [-0.1, 0, -0.39], 0.027, 0.062, G.bare, 0.45);
    book(k, [-1.13, 0, 0.36], 0.15, 0.026, 0.2, 0.3, G.cloth);
    sleeve(k, [-0.6, 0, 0.35], -0.28);
    this.part('frame', [paper], {reach: [0.54, 0.28, 0.04]});
    k.done();
    this.rays = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {uF: {value: 0}, uK: {value: 0}},
        vertexShader: 'varying float vX; attribute float w; varying float vW; void main(){ vX = position.x; vW = w; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform float uF, uK; varying float vX, vW; void main(){ if (vX > uF) discard; gl_FragColor = vec4(vec3(1.0, 0.8, 0.46) * uK * vW, 1.0); }'
      })
    );
    // the light in the dusty air between the lantern and the glass
    const air = new THREE.Group();
    this.g.add(air);
    this.haze = beam(air, r0 * 0.98, r0 * 0.94);
    this.rays.frustumCulled = false;
    this.rays.renderOrder = 6;
    this.rays.position.set(X0, Y, 0);
    this.g.add(this.rays);
    this.view('bench', [-0.34, 0.78, 1.86], [0.02, 0.29, 0.02], [2.5, 1.0]);
    this.view('close', [0.05, 0.72, 1.35], [0.0, 0.28, 0], [1.9, 0.86]);
    this.lightAt = this.at(X0 + 0.1, Y + 0.1, 0.3);
    this.lightColour = '#ffd9a0';
    this.k = this.f = this.g2 = 0;
  }
  // the slice becomes a solid piece of glass: it is turned about the middle line
  turn(shapes) {
    const key = JSON.stringify(shapes);
    if (key === this.key) return;
    this.key = key;
    this.sketch.paint(shapes);
    this.solid.children.slice().forEach(m => {
      m.geometry.dispose();
      this.solid.remove(m);
    });
    let lo = 1e9,
      hi = -1e9,
      top = 0;
    for (const P of shapes) {
      const pts = [...P, P[0]].map(([x, h]) => new THREE.Vector2(Math.max(0.00001, h * KR), x * KX)),
        g = new THREE.LatheGeometry(pts, 72);
      // flat facets along the slice, round about the middle: every edge has corners of its own
      const flat = [];
      for (let i = 0; i + 1 < pts.length; i++) flat.push(new THREE.LatheGeometry([pts[i], pts[i + 1]], 72));
      g.dispose();
      for (const q of flat) {
        q.rotateZ(-Math.PI / 2);
        const m = new THREE.Mesh(q, this.stuff);
        m.renderOrder = 3;
        this.solid.add(m);
      }
      for (const [x, h] of P) {
        lo = Math.min(lo, x);
        hi = Math.max(hi, x);
        top = Math.max(top, h);
      }
    }
    const none = !shapes.length;
    this.want = {x: X0 + (none ? 150 : (lo + hi) / 2) * KX, r: (none ? 150 : Math.min(184, top)) * KR + 0.007};
  }
  // the rays lie in eight planes round the middle line
  trace(rays) {
    if (rays === this.seen) return;
    this.seen = rays;
    this.f = 0;
    if (!rays) return;
    const pos = [],
      w = [];
    for (let j = 0; j < 8; j++) {
      const a = (j / 8) * Math.PI,
        c = Math.cos(a),
        s = Math.sin(a);
      rays.forEach((r, i) => {
        if ((i >> 1) % 30 !== (j * 7) % 30) return;
        for (let n = 0; n + 1 < r.pts.length; n++) {
          const A = r.pts[n],
            B = r.pts[n + 1],
            end = 700,
            cut = B[0] > end && B[0] > A[0] ? (end - A[0]) / (B[0] - A[0]) : Math.min(1, 260 / Math.max(1, Math.hypot(B[0] - A[0], B[1] - A[1]) * (r.hit === null && n + 2 === r.pts.length ? 1 : 0)));
          const E = [A[0] + (B[0] - A[0]) * cut, A[1] + (B[1] - A[1]) * cut];
          pos.push(A[0] * KX, A[1] * KR * c, A[1] * KR * s, E[0] * KX, E[1] * KR * c, E[1] * KR * s);
          const k = r.hit === null ? 0.35 : 1;
          w.push(k, k);
        }
      });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('w', new THREE.Float32BufferAttribute(w, 1));
    this.rays.geometry.dispose();
    this.rays.geometry = g;
  }
  update(t, dt, s) {
    this.turn(s.shapes);
    this.trace(s.rays);
    const W = this.want,
      c = this.clamp;
    c.position.x = toward(c.position.x || W.x, W.x, dt, 9);
    this.r = toward(this.r || W.r, W.r, dt, 9);
    this.band.scale.set(this.r, 0.34, this.r);
    for (const g of this.claws) g.position.y = this.r;
    this.shadow.scale.set(0.16, this.r * 2.3, 1);
    this.shadow.material.opacity = 0.18 + 0.4 * Math.max(0, this.r - 0.1);
    const bottom = Y - this.r;
    this.stem.scale.y = Math.max(0.01, bottom - 0.045);
    this.stem.position.y = 0.045 + this.stem.scale.y / 2;
    this.stem.visible = bottom > 0.05;
    this.k = toward(this.k, s.lit ? 1 : 0, dt, 9);
    this.f = s.rays ? Math.min(1, this.f + dt / 1.2) : 0;
    this.g2 = toward(this.g2, s.glows ? 1 : 0, dt, 5);
    this.lamp.lens.material.emissiveIntensity = 0.15 + this.k * 3.6;
    this.lamp.halo.material.opacity = this.k * 0.4;
    this.wide.emissiveIntensity = this.k * 0.5;
    this.haze.set(X0 + 0.03, W.x, Y, this.k * 0.05, '#ffd9a0');
    this.haze.time(t);
    this.stuff.emissiveIntensity = this.k * 0.05;
    this.rays.material.uniforms.uF.value = this.f * 720 * KX;
    this.rays.material.uniforms.uK.value = this.k * 0.32;
    this.bright.material.opacity = this.g2 * 0.55 * (0.97 + 0.03 * Math.sin(t * 7));
    this.lever.rotation.x = toward(this.lever.rotation.x, s.lit ? -0.5 : 0.35, dt, 12);
    this.light = this.k * 0.5 + this.g2 * 0.4;
  }
}
