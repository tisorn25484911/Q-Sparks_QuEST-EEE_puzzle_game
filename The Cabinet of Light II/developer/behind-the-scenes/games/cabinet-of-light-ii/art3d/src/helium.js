// Bench II. A helium tube on a coil, a brass projector with a ring, and a blackboard on which the light of the tube falls. What stands on the board
// is painted by the page. The light in the air between projector and board takes its colours from that same picture, so both always agree.
import * as THREE from 'three';
import {V, toward} from './core.js';
import {Kit, piece, stock, glass, blown, halo, plate} from './kit.js';
import {Bench} from './bench.js';
import {sundries, book, sheets, weight, pencil, skein, driver} from './things.js';

const TUBE = V(-0.86, 0.29, 0.13),
  Y = 0.29,
  BOARD = V(0.52, 0.325, -0.4),
  SHOW = {x: 0.055, w: 0.735, y: 0.14, h: 0.5}, // the window on the board, in parts of its width and height, as in charts.js
  SHAPE = [[0, -0.105], [0.012, -0.105], [0.02, -0.098], [0.0215, -0.085], [0.0215, -0.055], [0.017, -0.046], [0.0065, -0.038], [0.0055, -0.028], [0.0055, 0], [0.0055, 0.028], [0.0065, 0.038], [0.017, 0.046], [0.0215, 0.055], [0.0215, 0.085], [0.02, 0.098], [0.012, 0.105], [0, 0.105]];
export class Helium extends Bench {
  constructor(scene, pics) {
    super(scene, 'helium');
    const S = stock(),
      G = sundries(),
      k = new Kit(this.g);
    // the coil
    const cx = -1.06,
      cz = -0.26;
    k.box(0.46, 0.045, 0.21, S.walnut, [cx, 0.032, cz], undefined, 0.008);
    k.box(0.48, 0.012, 0.23, S.walnut, [cx, 0.006, cz]);
    k.rod(0.066, 0.25, S.silk, [cx + 0.02, 0.135, cz], [0, 0, Math.PI / 2], 48);
    for (let i = 0; i < 12; i++) k.ring(0.0662, 0.0011, S.ebonite, [cx - 0.095 + i * 0.021, 0.135, cz], [0, Math.PI / 2, 0], Math.PI * 2, 40);
    for (const x of [-0.112, 0.152]) k.turn([[0, 0], [0.083, 0], [0.085, 0.004], [0.085, 0.012], [0.083, 0.016], [0, 0.016]], S.ebonite, [cx + x + 0.008, 0.135, cz], [0, 0, Math.PI / 2]);
    for (const x of [-0.07, 0.11]) {
      k.rod(0.0055, 0.06, S.brass, [cx + x, 0.23, cz]);
      k.ball(0.0125, S.brass, [cx + x, 0.266, cz]);
    }
    // the hammer that breaks the current, its spring and its screw
    k.rod(0.006, 0.12, S.brass, [cx - 0.185, 0.105, cz]);
    k.box(0.003, 0.09, 0.016, S.steel, [cx - 0.152, 0.115, cz], undefined, 0.0008);
    k.rod(0.014, 0.012, S.iron, [cx - 0.143, 0.15, cz], [0, 0, Math.PI / 2], 24);
    k.span(0.003, [cx - 0.2, 0.142, cz], [cx - 0.155, 0.142, cz], S.brass, 12);
    k.turn([[0, 0], [0.0105, 0], [0.0105, 0.004], [0, 0.005]], S.brass, [cx - 0.2, 0.142, cz], [0, 0, Math.PI / 2], 24);
    k.ball(0.009, S.brass, [cx - 0.185, 0.17, cz]);
    for (let i = 0; i < 46; i++) k.ring(0.0667, 0.0024, S.silk, [cx - 0.0975 + i * 0.00505, 0.135, cz], [0, Math.PI / 2, 0], Math.PI * 2, 40);
    for (const x of [-0.2, 0.2]) for (const z of [-0.075, 0.075]) k.screw([cx + x, 0.055, cz + z], undefined, 0.0062);
    for (const x of [-0.12, 0.06]) k.turn([[0, 0], [0.0075, 0], [0.0075, 0.014], [0.0105, 0.017], [0.0105, 0.026], [0, 0.029]], S.brass, [cx + x, 0.0545, cz + 0.082], undefined, 20);
    // the battery in its box, with a leather strap, and the two wires to the coil
    const bx = -1.17,
      bz = 0.14;
    k.box(0.2, 0.15, 0.15, S.walnut, [bx, 0.079, bz], undefined, 0.006);
    k.box(0.212, 0.014, 0.162, S.walnut, [bx, 0.008, bz], undefined, 0.004);
    k.box(0.19, 0.008, 0.14, S.ebonite, [bx, 0.156, bz], undefined, 0.002);
    for (const s of [-1, 1]) {
      k.box(0.202, 0.012, 0.002, S.brass, [bx, 0.13, bz + s * 0.0757], undefined, 0.0006);
      k.turn([[0, 0], [0.008, 0], [0.008, 0.012], [0.0115, 0.015], [0.0115, 0.026], [0, 0.029]], S.brass, [bx + s * 0.055, 0.16, bz], undefined, 20);
      k.bend([[bx + s * 0.055, 0.176, bz], [bx + s * 0.05 + 0.03, 0.2, bz - 0.06], [cx - 0.03 + s * 0.08, 0.13, cz + 0.17], [cx - 0.03 + s * 0.09, 0.075, cz + 0.082]], 0.0027, s > 0 ? S.silk : S.wire, 40);
    }
    k.bend([[bx - 0.1, 0.12, bz], [bx - 0.09, 0.19, bz], [bx, 0.212, bz], [bx + 0.09, 0.19, bz], [bx + 0.1, 0.12, bz]], 0.006, G.leather, 40, 8);
    const name = plate('É. MAES, BRUXELLES', 0.17, 0.02);
    name.position.set(cx + 0.03, 0.032, cz + 0.106);
    this.g.add(name);
    k.turn([[0, 0], [0.024, 0], [0.024, 0.006], [0, 0.006]], S.ebonite, [cx + 0.16, 0.055, cz + 0.07]);
    this.key = piece(this.g, [cx + 0.16, 0.061, cz + 0.07], q => {
      q.box(0.012, 0.008, 0.075, S.brass, [0, 0.006, 0.02]);
      q.rod(0.0045, 0.02, S.brass, [0, 0.014, 0.05]);
      q.ball(0.0105, S.ivory, [0, 0.03, 0.05]);
    });
    // the tube on its stand
    k.turn([[0, 0], [0.075, 0], [0.078, 0.01], [0.045, 0.018], [0.016, 0.026], [0, 0.03]], S.iron, [TUBE.x - 0.06, 0, TUBE.z]);
    k.rod(0.0075, 0.44, S.steel, [TUBE.x - 0.06, 0.24, TUBE.z]);
    k.ball(0.0115, S.brass, [TUBE.x - 0.06, 0.462, TUBE.z]);
    for (let i = 0; i < 3; i++) k.turn([[0, 0], [0.01, 0], [0.012, 0.004], [0.005, 0.014], [0, 0.014]], S.brass, [TUBE.x - 0.06 + Math.cos(i * 2.094 + 0.5) * 0.062, 0.012, TUBE.z + Math.sin(i * 2.094 + 0.5) * 0.062], undefined, 18);
    for (const s of [-1, 1]) {
      const y = Y + s * 0.118;
      k.rod(0.0035, 0.03, S.brass, [TUBE.x - 0.06, y, TUBE.z + 0.022], [Math.PI / 2, 0, 0], 12);
      k.turn([[0, 0], [0.0095, 0], [0.0095, 0.006], [0, 0.007]], S.brass, [TUBE.x - 0.06, y, TUBE.z + 0.034], [Math.PI / 2, 0, 0], 22);
      k.box(0.024, 0.022, 0.026, S.ebonite, [TUBE.x - 0.06, y, TUBE.z]);
      k.span(0.0042, [TUBE.x - 0.05, y, TUBE.z], [TUBE.x - 0.014, y, TUBE.z], S.brass);
      k.ring(0.0145, 0.003, S.brass, [TUBE.x, y, TUBE.z], [Math.PI / 2, 0, 0], 5.2);
    }
    k.bend([[cx - 0.07, 0.266, cz], [cx + 0.02, 0.42, cz + 0.08], [TUBE.x - 0.1, 0.5, TUBE.z - 0.1], [TUBE.x - 0.06, Y + 0.13, TUBE.z - 0.01]], 0.0028, S.wire, 40);
    k.bend([[cx + 0.11, 0.266, cz], [cx + 0.15, 0.22, cz + 0.14], [TUBE.x - 0.12, 0.12, TUBE.z - 0.1], [TUBE.x - 0.06, Y - 0.13, TUBE.z - 0.01]], 0.0028, S.wire, 40);
    const shell = (this.shell = glass({base: 0.09, rim: 0.85, color: '#3b4845', shine: 2, emissive: '#b98cff', glow: 0, side: THREE.DoubleSide})),
      tube = new THREE.Mesh(blown(SHAPE, 44, 6), shell);
    tube.position.copy(TUBE);
    this.g.add(tube);
    this.core = new THREE.MeshBasicMaterial({color: '#d9c2ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false});
    const line = new THREE.Mesh(blown([[0.0005, -0.09], [0.012, -0.08], [0.0125, -0.068], [0.011, -0.055], [0.0036, -0.042], [0.0034, 0], [0.0036, 0.042], [0.011, 0.055], [0.0125, 0.068], [0.012, 0.08], [0.0005, 0.09]], 28), this.core);
    line.position.copy(TUBE);
    this.g.add(line);
    this.aura = halo('#b98cff', 0.44, 0);
    this.aura.position.copy(TUBE);
    this.g.add(this.aura);
    // The projector. It lies on two saddles and looks from the tube to the board, with a prism under a drum in the middle
    const to = V(BOARD.x - 0.1, Y, BOARD.z).sub(V(TUBE.x, Y, TUBE.z)),
      turn = Math.atan2(-to.z, to.x),
      p = new THREE.Group();
    p.position.set(TUBE.x, Y, TUBE.z);
    p.rotation.y = turn;
    this.g.add(p);
    const q = new Kit(p),
      bolt = (x, a, r) => q.screw([x, Math.cos(a) * r, Math.sin(a) * r], [a, 0, -Math.PI / 2], 0.0035, S.steel);
    // the slit in front of the tube, with the fine screw that sets it
    q.turn([[0.012, 0.05], [0.027, 0.05], [0.029, 0.052], [0.029, 0.06], [0.023, 0.064], [0.023, 0.128], [0.0265, 0.13], [0.0265, 0.138], [0.0235, 0.14], [0.0235, 0.148], [0.0275, 0.15], [0.0275, 0.162], [0.02, 0.166], [0.02, 0.24], [0, 0.24]], S.brass, [0, 0, 0], [0, 0, -Math.PI / 2], 56);
    q.turn([[0, 0], [0.0045, 0], [0.0045, 0.012], [0.0095, 0.013], [0.0095, 0.022], [0, 0.023]], S.brass, [0.056, 0, 0.027], [Math.PI / 2, 0, 0], 24);
    for (let i = 0; i < 4; i++) bolt(0.0498, i * 1.571 + 0.785, 0.021);
    // the prism under its drum, on a graduated table
    q.turn([[0, -0.07], [0.062, -0.07], [0.066, -0.064], [0.066, 0.05], [0.058, 0.062], [0.016, 0.068], [0.012, 0.082], [0, 0.086]], S.enamel, [0.29, 0, 0], undefined, 64);
    for (const y of [-0.056, 0.042]) q.ring(0.0665, 0.0025, S.brass, [0.29, y, 0], [Math.PI / 2, 0, 0], Math.PI * 2, 64);
    q.turn([[0, -0.094], [0.02, -0.094], [0.024, -0.086], [0.098, -0.084], [0.102, -0.08], [0.102, -0.074], [0.098, -0.07], [0, -0.07]], S.brass, [0.29, 0, 0], undefined, 72);
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * 6.283,
        l = i % 6 ? 0.007 : 0.013;
      q.box(0.0012, 0.0008, l, S.ebonite, [0.29 + Math.sin(a) * (0.099 - l / 2), -0.0698, Math.cos(a) * (0.099 - l / 2)], [0, a, 0], 0.0002);
    }
    for (let i = 0; i < 6; i++) q.screw([0.29 + Math.cos(i * 1.047) * 0.047, 0.0625, Math.sin(i * 1.047) * 0.047], undefined, 0.0042, S.brass);
    for (let i = 0; i < 24; i++) q.box(0.0022, 0.011, 0.0022, S.brass, [0.29 + Math.cos((i / 24) * 6.283) * 0.0128, 0.074, Math.sin((i / 24) * 6.283) * 0.0128], [0, (-i / 24) * 6.283, 0], 0.0005);
    // the long tube with its rack, and the glass that throws the picture
    q.turn([[0, 0.34], [0.03, 0.34], [0.031, 0.342], [0.031, 0.352], [0.0285, 0.355], [0.0285, 0.416], [0.036, 0.42], [0.036, 0.436], [0.03, 0.44], [0, 0.44]], S.brass, [0, 0, 0], [0, 0, -Math.PI / 2], 56);
    q.turn([[0.026, 0.5], [0.036, 0.5], [0.041, 0.52], [0.041, 0.53], [0.0425, 0.532], [0.0425, 0.538], [0.041, 0.54], [0.041, 0.55], [0.034, 0.55], [0.03, 0.51]], S.brass, [0, 0, 0], [0, 0, -Math.PI / 2], 64);
    for (let i = 0; i < 22; i++) q.box(0.0014, 0.004, 0.007, S.dull, [0.36 + i * 0.0025, -0.0295, 0], undefined, 0.0003);
    for (const s of [-1, 1]) {
      q.rod(0.0035, 0.03, S.brass, [0.386, -0.036, s * 0.02], [Math.PI / 2, 0, 0], 12);
      q.turn([[0, 0], [0.013, 0], [0.0145, 0.002], [0.0145, 0.009], [0.013, 0.011], [0, 0.011]], S.brass, [0.386, -0.036, s * 0.034 - (s < 0 ? 0.011 : 0)], [Math.PI / 2, 0, 0], 32);
    }
    for (let i = 0; i < 4; i++) bolt(0.4402, i * 1.571 + 0.4, 0.033);
    // three bent legs, as under every good spectroscope
    q.turn([[0, -0.2], [0.012, -0.2], [0.021, -0.192], [0.025, -0.176], [0.017, -0.16], [0.014, -0.13], [0.018, -0.112], [0.024, -0.1], [0.024, -0.092], [0, -0.092]], S.iron, [0.29, 0, 0], undefined, 36);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.5,
        f = (r, y) => [0.29 + Math.cos(a) * r, y - Y, Math.sin(a) * r];
      q.bend([f(0.016, 0.108), f(0.05, 0.122), f(0.092, 0.082), f(0.118, 0.026), f(0.142, 0.012)], 0.0075, S.iron, 36, 10);
      q.turn([[0, 0], [0.015, 0], [0.0165, 0.004], [0.0125, 0.012], [0, 0.013]], S.brass, f(0.142, 0), undefined, 22);
      q.rod(0.0035, 0.03, S.brass, f(0.142, 0.022), undefined, 10);
      q.turn([[0, 0], [0.009, 0], [0.009, 0.006], [0, 0.007]], S.brass, f(0.142, 0.034), undefined, 20);
    }
    // the front rests on a post of its own
    q.turn([[0, -Y], [0.036, -Y], [0.039, 0.006 - Y], [0.02, 0.015 - Y], [0.009, 0.024 - Y], [0.0072, 0.03 - Y], [0.0072, -0.05], [0.012, -0.046], [0.012, -0.036], [0, -0.036]], S.brass, [0.42, 0, 0], undefined, 36);
    q.done();
    this.ring = piece(p, [0.475, 0, 0], e => {
      e.turn([[0.027, -0.026], [0.046, -0.026], [0.048, -0.022], [0.048, 0.022], [0.046, 0.026], [0.027, 0.026]], S.ebonite, [0, 0, 0], [0, 0, -Math.PI / 2], 56);
      for (const x of [-0.0245, 0.0245]) e.turn([[0.044, -0.002], [0.0488, -0.002], [0.0488, 0.002], [0.044, 0.002]], S.brass, [x, 0, 0], [0, 0, -Math.PI / 2], 56);
      for (let i = 0; i < 30; i++) e.box(0.04, 0.003, 0.003, S.ebonite, [0, Math.cos((i / 30) * 6.283) * 0.0485, Math.sin((i / 30) * 6.283) * 0.0485], [(i / 30) * 6.283, 0, 0], 0.0008);
      e.box(0.02, 0.0026, 0.003, S.ivory, [0, 0.0502, 0], undefined, 0.0004);
    });
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.03, 32), new THREE.MeshStandardMaterial({color: '#20242c', emissive: '#d9c8ff', emissiveIntensity: 0, roughness: 0.1}));
    lens.position.x = 0.546;
    lens.rotation.y = Math.PI / 2;
    p.add(lens);
    this.lens = lens;
    // what leaves the projector: a flat fan of light, as wide as the scale on the board. Its colours are read off the board
    const nose = p.localToWorld(V(0.55, 0, 0));
    this.g.worldToLocal(nose);
    const W = 1.36 * SHOW.w,
      x0 = BOARD.x - 0.68 + 1.36 * SHOW.x,
      row = SHOW.y + SHOW.h / 2,
      yy = BOARD.y + 0.4684 * (0.5 - row),
      geo = new THREE.BufferGeometry(),
      N = 90,
      pos = [],
      uv = [];
    for (let i = 0; i < N; i++) {
      const a = i / N,
        b = (i + 1) / N;
      pos.push(nose.x, nose.y, nose.z, x0 + W * a, yy, BOARD.z + 0.03, x0 + W * b, yy, BOARD.z + 0.03);
      uv.push(a, 0, a, 1, b, 1);
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    this.fan = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {uK: {value: 0}, tBoard: {value: pics.board}, uShow: {value: new THREE.Vector3(SHOW.x, SHOW.w, 1 - row)}},
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader:
          'uniform float uK; uniform vec3 uShow; uniform sampler2D tBoard; varying vec2 vUv; void main(){ vec3 c = max(texture2D(tBoard, vec2(uShow.x + vUv.x * uShow.y, uShow.z)).rgb - 0.035, 0.0); gl_FragColor = vec4(c * uK * mix(1.0, 0.3, vUv.y) * smoothstep(0.0, 0.08, vUv.y), 1.0); }'
      })
    );
    this.fan.renderOrder = 5;
    this.g.add(this.fan);
    // the board stands on two feet, the formula on a smaller one beside it
    const board = (w, h, at, map, tilt) => {
      const g = new THREE.Group();
      g.position.set(...at);
      g.rotation.set(tilt || 0, at[3] || 0, 0);
      this.g.add(g);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({map, roughness: 0.9, envMapIntensity: 0.25, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.1}));
      m.position.z = 0.012;
      m.receiveShadow = true;
      g.add(m);
      piece(g, [0, 0, 0], e => {
        e.box(w + 0.01, h + 0.01, 0.018, S.walnut, [0, 0, 0]);
        for (const s of [-1, 1]) {
          e.box(w + 0.07, 0.032, 0.03, S.mahogany, [0, s * (h / 2 + 0.014), 0.004], undefined, 0.004);
          e.box(0.032, h + 0.06, 0.03, S.mahogany, [s * (w / 2 + 0.016), 0, 0.004], undefined, 0.004);
          e.box(0.03, at[1] - h / 2 + 0.03, 0.03, S.mahogany, [s * w * 0.4, -(at[1] + h / 2) / 2 + 0.013, -0.012], undefined, 0.003);
          e.box(0.04, 0.02, 0.16, S.mahogany, [s * w * 0.4, 0.012 - at[1], 0.02], undefined, 0.004);
        }
        e.box(w, 0.012, 0.05, S.mahogany, [0, -h / 2 - 0.03, 0.03]);
        e.rod(0.0055, 0.06, S.ivory, [w * 0.3, -h / 2 - 0.018, 0.036], [0, 0.3, Math.PI / 2], 10);
      });
      return m;
    };
    const big = board(1.36, 0.4684, BOARD.toArray(), pics.board);
    this.big = big.material;
    const small = board(0.4, 0.231, [-0.5, 0.5, -0.4, 0.16], pics.formula);
    // what lies about: chalk and a duster on the ledge, her book of tables, papers under a weight, a screwdriver
    for (const [x, l, a] of [[0.05, 0.05, 0.3], [0.12, 0.035, -0.4], [0.72, 0.06, 0.1]]) k.rod(0.0052, l, G.chalk, [x, 0.0705 + 0.0052, -0.358], [0, a, Math.PI / 2], 10);
    k.box(0.12, 0.026, 0.045, S.walnut, [1.02, 0.09, -0.366], [0, 0.1, 0], 0.005);
    k.box(0.118, 0.014, 0.044, G.felt, [1.02, 0.075, -0.366], [0, 0.1, 0], 0.004);
    book(k, [1.05, 0, -0.06], 0.15, 0.034, 0.21, -0.3, G.red);
    book(k, [1.06, 0.034, -0.065], 0.13, 0.022, 0.19, -0.12, G.leather);
    sheets(k, [0.8, 0, 0.2], 5, 0.21, 0.27, 0.22, 11);
    weight(k, [0.76, 0.0072, 0.13], 0.021);
    pencil(k, [0.86, 0.0072, 0.25], 0.9, 0.14);
    driver(k, [-0.62, 0, 0.34], 1.25, 0.09);
    skein(k, [-0.9, 0, 0.38], 0.04, S.wire, 9, 5);
    k.done();
    this.part('board', [big], {reach: [1.38, 0.5, 0.04]});
    this.part('formula', [small], {reach: [0.42, 0.25, 0.04]});
    this.part('coil', [this.key], {reach: [0.08, 0.07, 0.13, 0, 0.02, 0.02], whole: [[0.48, 0.29, 0.23, cx, 0.145, cz]], tag: [cx - 0.02, 0.27, cz]});
    this.part('ring', [this.ring], {kind: 'turn', reach: [0.09, 0.13, 0.13]});
    this.view('bench', [0.1, 0.62, 1.95], [-0.05, 0.2, 0], [2.74, 0.92]);
    this.view('close', [BOARD.x, BOARD.y + 0.1, 1.05], [BOARD.x, BOARD.y, BOARD.z], [1.46, 0.6]);
    this.lightAt = this.at(TUBE.x, Y, TUBE.z + 0.16);
    this.lightColour = '#b99aff';
    this.k = 0;
  }
  update(t, dt, s) {
    this.k = toward(this.k, s.coil ? 0.93 + 0.05 * Math.sin(t * 61) + 0.03 * Math.sin(t * 23.7) : 0, dt, s.coil ? 16 : 9);
    this.core.opacity = this.k;
    this.shell.emissiveIntensity = this.k * 0.34;
    this.aura.material.opacity = this.k * 0.34;
    this.lens.material.emissiveIntensity = this.k * 1.2;
    this.fan.material.uniforms.uK.value = this.k * 0.55;
    this.big.emissiveIntensity = toward(this.big.emissiveIntensity, s.coil ? 0.75 : 0.1, dt, 8);
    this.light = this.k * 0.8;
    this.key.rotation.y = toward(this.key.rotation.y, s.coil ? 0.55 : -0.55, dt, 12);
    this.ring.rotation.x = toward(this.ring.rotation.x, s.ring * 0.045, dt, 14);
  }
}
