// The lecture hall on the evening of 23 October 1927. One room, all in metres: x to the right, z towards the door the crew came in by.
import * as THREE from 'three';
import {V, rng, painted, clamp01, smooth, toward} from './core.js';
import {Kit, stock, glass, blown, halo, plate} from './kit.js';
import {prop, many, surface, hinge, rest} from './models.js';

export const ROOM = {w: 6.7, n: -4.4, s: 7.6, top: 5.3, wood: 1.28};
// where each bench stands and which way it is turned
export const PLACES = {
  tubes: {at: [-3.05, 0, 1.55], turn: 0.26},
  filters: {at: [-2.75, 0, -1.45], turn: 0.16},
  plate: {at: [2.75, 0, -1.45], turn: -0.16},
  slits: {at: [3.05, 0, 1.55], turn: -0.26}
};
export const TOP = 0.845; // the height of a bench top

// ---------- the windows: rain running down old glass, with the lamps of the park behind it ----------
const PANE = /* glsl */ `
  uniform float uT, uDay, uDim; varying vec2 vUv; varying vec3 vN, vP;
  float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  // the park at night: a dark sky, darker trees and four soft lamps
  vec3 park(vec2 p){
    vec3 c = mix(vec3(0.010, 0.018, 0.026), vec3(0.030, 0.050, 0.070), smoothstep(0.1, 1.0, p.y));
    float tree = smoothstep(0.02, -0.03, p.y - 0.46 - 0.13 * sin(p.x * 9.0 + 1.3) - 0.05 * sin(p.x * 31.0)); c = mix(c, vec3(0.006, 0.010, 0.012), tree * 0.85);
    for (int i = 0; i < 4; i++) { float f = float(i); vec2 q = p - vec2(0.17 + 0.25 * f + 0.05 * sin(f * 7.0), 0.30 + 0.07 * sin(f * 4.0)); q.x *= 0.62; float d = length(q); c += vec3(1.0, 0.62, 0.26) * (0.012 / (d * d * 14.0 + 0.012)) * (0.32 + 0.2 * sin(f * 3.0)); }
    vec3 day = mix(vec3(0.62, 0.66, 0.66), vec3(0.72, 0.80, 0.86), smoothstep(0.2, 0.9, p.y)); return mix(c, day * 1.5, uDay);
  }
  // drops that hang, let go and run, a new set in every column
  vec3 drops(vec2 uv, float t, float s){
    vec2 g = vec2(s, s * 0.32), id = floor(uv * g); float r = h1(id + 7.1), col = h1(vec2(id.x, 3.0)); uv.y += t * (0.05 + 0.12 * col) ; id = floor(uv * g); r = h1(id); vec2 f = fract(uv * g) - 0.5;
    float x = (r - 0.5) * 0.7, y = 0.32 * sin(t * (0.4 + r) + r * 30.0); vec2 d = (f - vec2(x, y)) / g * s; float a = smoothstep(0.085, 0.03, length(d * vec2(1.0, 0.75)) );
    float tail = smoothstep(0.035, 0.0, abs(d.x)) * smoothstep(0.0, 1.3, (f.y - y) * 3.0) * smoothstep(0.5, 0.2, f.y); return vec3(d * a * 5.0, a + tail * 0.35) * step(0.45, r);
  }
  void main(){
    vec3 a = drops(vUv, uT, 26.0) + drops(vUv * 1.7 + 3.7, uT * 1.2, 31.0) * 0.7; vec2 fine = vec2(h1(floor(vUv * vec2(260.0, 420.0))) - 0.5, h1(floor(vUv * vec2(260.0, 420.0)) + 9.0) - 0.5) * 0.02;
    vec3 c = park(vUv + (a.xy * 0.10 + fine) * (1.0 - uDay * 0.6)); c += vec3(0.5, 0.62, 0.70) * a.z * 0.035 * (1.0 - uDay);
    float rim = pow(1.0 - abs(dot(normalize(vP), vN)), 3.0); c += vec3(0.42, 0.30, 0.17) * rim * 0.05 * (1.0 - uDay); gl_FragColor = vec4(c * uDim, 1.0);
  }`;
export function pane(w, h) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.ShaderMaterial({
      uniforms: {uT: {value: 0}, uDay: {value: 0}, uDim: {value: 1}},
      vertexShader:
        'varying vec2 vUv; varying vec3 vN, vP; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * p; }',
      fragmentShader: PANE
    })
  );
  return m;
}

// A tall window with a round head, in its oak frame. It stands in the plane x-y and looks towards +z.
function windowIn(parent, w, h, at, turn, wood) {
  const g = new THREE.Group();
  g.position.set(...at);
  g.rotation.y = turn;
  parent.add(g);
  const k = new Kit(g),
    glassy = pane(w, h);
  glassy.position.z = -0.05;
  g.add(glassy);
  for (const x of [-w / 2 - 0.05, w / 2 + 0.05]) k.box(0.11, h + 0.2, 0.16, wood, [x, 0, 0]);
  k.box(w + 0.34, 0.13, 0.2, wood, [0, h / 2 + 0.1, 0]);
  k.box(w + 0.46, 0.05, 0.26, wood, [0, h / 2 + 0.19, 0.02]);
  k.box(w + 0.44, 0.07, 0.34, wood, [0, -h / 2 - 0.06, 0.05]);
  k.box(w + 0.2, 0.12, 0.12, wood, [0, -h / 2 - 0.16, 0]);
  k.box(0.07, h, 0.07, wood, [0, 0, 0]);
  for (const y of [0.17, 0.34]) k.box(w, 0.045, 0.05, wood, [0, h * (y - 0.02), 0]);
  k.box(w, 0.06, 0.06, wood, [0, h * -0.02, 0]);
  for (const y of [-0.26]) k.box(w, 0.035, 0.05, wood, [0, h * y, 0]);
  for (const x of [-w / 4, w / 4]) k.box(0.028, h, 0.045, wood, [x, 0, 0]);
  k.done();
  return glassy;
}

// ---------- the blackboard: what the hall is for, and what the crew has found ----------
const chalk = (c, seed) => {
  const r = rng(seed);
  return (draw, a = 0.9) => {
    c.globalAlpha = a;
    draw();
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 240; i++) {
      c.globalAlpha = 0.1;
      c.fillRect(r() * 1280, r() * 560, 1 + r() * 3, 1 + r() * 2);
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  };
};
export function boardTexture() {
  const t = painted(1280, 560, () => {}),
    c = t.image.getContext('2d'),
    cloud = rng(5),
    smear = [];
  for (let i = 0; i < 46; i++) smear.push([cloud() * 1280, cloud() * 560, 60 + cloud() * 240, 14 + cloud() * 46, cloud() * 0.05, (cloud() - 0.5) * 0.5]);
  const paint = found => {
    c.fillStyle = '#15201d';
    c.fillRect(0, 0, 1280, 560);
    for (const [x, y, w, h, a, turn] of smear) {
      c.save();
      c.translate(x, y);
      c.rotate(turn);
      const g = c.createLinearGradient(0, -h, 0, h);
      g.addColorStop(0, 'rgba(205,215,205,0)');
      g.addColorStop(0.5, `rgba(205,215,205,${a + 0.02})`);
      g.addColorStop(1, 'rgba(205,215,205,0)');
      c.fillStyle = g;
      c.fillRect(-w, -h, w * 2, h * 2);
      c.restore();
    }
    c.strokeStyle = c.fillStyle = '#e9ebdf';
    c.lineCap = 'round';
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left';
    c.globalAlpha = 0.88;
    c.font = '700 58px Caveat, cursive';
    c.fillText('Électrons et photons', 64, 104);
    c.globalAlpha = 0.66;
    c.font = '500 37px Caveat, cursive';
    c.fillText('Cinquième Conseil de Physique', 66, 156);
    c.fillText('Bruxelles, 24 octobre 1927', 66, 200);
    c.globalAlpha = 0.5;
    c.lineWidth = 3;
    c.beginPath();
    for (let i = 0; i <= 230; i++) {
      const x = 90 + i * 1.6,
        y = 330 - Math.sin(i / 11) * 42 * Math.exp(-Math.pow((i - 115) / 62, 2));
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.stroke();
    c.font = '500 40px Caveat, cursive';
    c.fillText('λ = h / p', 96, 456);
    c.fillText('E = h ν', 320, 456);
    // four small sketches, and under each the number that belongs to it
    ['tubes', 'filters', 'plate', 'slits'].forEach((id, i) => {
      const x = 640 + i * 156,
        y = 150;
      c.globalAlpha = 0.8;
      c.lineWidth = 4;
      c.beginPath();
      if (i === 0) {
        c.ellipse(x, y - 52, 20, 18, 0, 0, 7);
        c.moveTo(x - 7, y - 32);
        c.lineTo(x - 7, y + 32);
        c.moveTo(x + 7, y - 32);
        c.lineTo(x + 7, y + 32);
        c.moveTo(x + 20, y + 52);
        c.ellipse(x, y + 52, 20, 18, 0, 0, 7);
      }
      if (i === 1) {
        c.arc(x, y, 50, 0, 7);
        for (const a of [-30, -10, 10, 30]) {
          const L = Math.sqrt(44 * 44 - a * a);
          c.moveTo(x + a - L * 0.35, y - L * 0.93);
          c.lineTo(x + a + L * 0.35, y + L * 0.93);
        }
      }
      if (i === 2) {
        c.moveTo(x - 46, y - 40);
        c.lineTo(x - 4, y);
        c.moveTo(x - 46, y - 10);
        c.lineTo(x - 4, y + 26);
        c.moveTo(x + 10, y - 50);
        c.lineTo(x + 10, y + 54);
        c.moveTo(x + 24, y - 50);
        c.lineTo(x + 24, y + 54);
        c.moveTo(x + 10, y + 54);
        c.lineTo(x + 24, y + 54);
        c.moveTo(x + 10, y - 50);
        c.lineTo(x + 24, y - 50);
      }
      if (i === 3) {
        for (const s of [-1, 1]) {
          c.moveTo(x + s * 20, y - 56);
          c.lineTo(x + s * 20, y + 56);
          c.moveTo(x + s * 7, y - 56);
          c.lineTo(x + s * 7, y + 56);
          c.moveTo(x + s * 7, y - 56);
          c.lineTo(x + s * 20, y - 56);
          c.moveTo(x + s * 7, y + 56);
          c.lineTo(x + s * 20, y + 56);
        }
      }
      c.stroke();
      c.globalAlpha = 0.55;
      c.lineWidth = 3;
      c.strokeRect(x - 52, 266, 104, 132);
      if (found && found[id] != null) {
        c.globalAlpha = 0.96;
        c.font = '700 134px Caveat, cursive';
        c.textAlign = 'center';
        c.fillText(String(found[id]), x, 376);
        c.textAlign = 'left';
      }
    });
    c.globalAlpha = 1;
    t.needsUpdate = true;
  };
  paint();
  return {t, paint};
}

// ---------- the room ----------
export function buildRoom(scene, renderer) {
  const S = stock(),
    W = ROOM.w,
    N = ROOM.n,
    Z = ROOM.s,
    H = ROOM.top,
    D = Z - N,
    zc = (Z + N) / 2,
    out = {panes: [], lamps: [], bulbs: []},
    room = new THREE.Group();
  scene.add(room);
  const flat = (w, h, mat, at, rot, scale = true) => {
    const g = new THREE.PlaneGeometry(w, h);
    if (scale) {
      const u = g.attributes.uv;
      for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w, u.getY(i) * h);
    }
    const m = new THREE.Mesh(g, mat);
    m.position.set(...at);
    m.rotation.set(...rot);
    m.receiveShadow = true;
    room.add(m);
    return m;
  };
  const floor = surface('parquet', [0.36, 0.36], {rough: 0.46, relief: 0.55, color: '#8c7258', shine: 0.75}),
    wall = surface('plaster', [0.4, 0.4], {rough: 0.95, relief: 0.5, color: '#8f9a8c', shine: 0.4}),
    high = surface('plaster', [0.4, 0.4], {rough: 0.95, relief: 0.4, color: '#a39d8a', shine: 0.35});
  const wood = surface('panel', [0.476, 0.476], {rough: 0.5, relief: 1.1, turn: Math.PI / 2, color: '#b59a88', shine: 0.65}),
    oak = S.mahogany;
  flat(W * 2, D, floor, [0, 0, zc], [-Math.PI / 2, 0, 0]);
  flat(W * 2, D, high, [0, H, zc], [Math.PI / 2, 0, 0]);
  const sides = [
    [W * 2, [0, 0, N], 0],
    [D, [-W, 0, zc], Math.PI / 2],
    [D, [W, 0, zc], -Math.PI / 2],
    [W * 2, [0, 0, Z], Math.PI]
  ];
  for (const [w, at, r] of sides) {
    flat(w, H, wall, [at[0], H / 2, at[2]], [0, r, 0]);
    const g = new THREE.Group();
    g.position.set(...at);
    g.rotation.y = r;
    room.add(g);
    const p = new THREE.PlaneGeometry(w, 1.05),
      u = p.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w, u.getY(i) * 1.05);
    const m = new THREE.Mesh(p, wood);
    m.position.set(0, 0.16 + 0.525, 0.035);
    m.receiveShadow = true;
    g.add(m);
    const k = new Kit(g);
    k.box(w, 0.17, 0.07, oak, [0, 0.085, 0.03]);
    k.box(w, 0.075, 0.075, oak, [0, 1.235, 0.035], undefined, 0.02);
    k.box(w, 0.03, 0.12, oak, [0, 1.285, 0.045], undefined, 0.012);
    for (const [a, b] of r === 0
      ? [
          [-W, 3.55],
          [5.55, W]
        ]
      : r === -Math.PI / 2
        ? [
            [-D / 2, -2.5 - zc],
            [-0.5 - zc, 1.3 - zc],
            [3.3 - zc, D / 2]
          ]
        : [[-w / 2, w / 2]])
      k.box(b - a, 0.07, 0.05, wall, [(a + b) / 2, 3.62, 0.03], undefined, 0.02);
    k.box(w, 0.2, 0.2, high, [0, H - 0.1, 0.08], undefined, 0.07);
    k.box(w, 0.1, 0.32, high, [0, H - 0.04, 0.15], undefined, 0.045);
    k.done({cast: false});
  }
  const beams = new Kit(room);
  for (const z of [-2.4, 0.4, 3.2, 6]) beams.box(W * 2, 0.24, 0.3, oak, [0, H - 0.1, z]);
  beams.done({cast: false});
  // windows: one in the far wall, two along the right
  out.panes.push(
    windowIn(room, 1.7, 3.0, [4.55, 2.98, N + 0.06], 0, oak),
    windowIn(room, 1.7, 3.0, [W - 0.06, 2.98, -1.5], -Math.PI / 2, oak),
    windowIn(room, 1.7, 3.0, [W - 0.06, 2.98, 2.3], -Math.PI / 2, oak)
  );
  // a long worn carpet from the door to the cabinet
  const rug = painted(512, 2048, c => {
      const r = rng(21);
      c.fillStyle = '#4b1a17';
      c.fillRect(0, 0, 512, 2048);
      c.strokeStyle = '#a07a42';
      c.lineWidth = 7;
      c.strokeRect(30, 30, 452, 1988);
      c.lineWidth = 3;
      c.strokeRect(50, 50, 412, 1948);
      c.strokeStyle = '#28302c';
      c.lineWidth = 15;
      c.strokeRect(74, 74, 364, 1900);
      c.strokeStyle = 'rgba(160,122,66,0.7)';
      c.lineWidth = 3;
      for (let y = 170; y < 1960; y += 142) {
        c.beginPath();
        c.moveTo(256, y - 58);
        c.lineTo(338, y);
        c.lineTo(256, y + 58);
        c.lineTo(174, y);
        c.closePath();
        c.stroke();
        c.beginPath();
        c.arc(256, y, 17, 0, 7);
        c.stroke();
      }
      for (let i = 0; i < 26000; i++) {
        c.fillStyle = `rgba(${i % 2 ? '20,8,6' : '150,110,80'},${0.05 + r() * 0.08})`;
        c.fillRect(r() * 512, r() * 2048, 1 + r() * 3, 1 + r() * 5);
      }
      const g = c.createLinearGradient(0, 0, 512, 0);
      g.addColorStop(0, 'rgba(0,0,0,0.25)');
      g.addColorStop(0.5, 'rgba(190,160,130,0.13)');
      g.addColorStop(1, 'rgba(0,0,0,0.25)');
      c.fillStyle = g;
      c.fillRect(0, 0, 512, 2048);
    }),
    rm = surface('linen', [1, 1], {rough: 0.98, relief: 0.7, shine: 0.2});
  rm.map = rug;
  rm.normalMap.repeat.set(6, 34);
  const lay = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 8.6), rm);
  lay.rotation.x = -Math.PI / 2;
  lay.position.set(0, 0.006, 0.95);
  lay.receiveShadow = true;
  room.add(lay);
  // the door the crew came in by
  const dk = new Kit(room, {at: [0, 0, Z - 0.03], turn: Math.PI});
  dk.box(2.3, 0.18, 0.2, oak, [0, 2.75, 0.03]);
  for (const x of [-1.05, 1.05]) dk.box(0.17, 2.7, 0.18, oak, [x, 1.35, 0.03]);
  for (const x of [-0.49, 0.49]) {
    dk.box(0.96, 2.64, 0.06, oak, [x, 1.33, 0]);
    for (const y of [0.55, 1.5, 2.2]) dk.box(0.66, y === 1.5 ? 0.62 : 0.5, 0.03, oak, [x, y, 0.03]);
    dk.ball(0.032, S.brass, [x < 0 ? -0.08 : 0.08, 1.05, 0.08]);
  }
  dk.done({cast: false});
  // blackboard
  const bk = new Kit(room, {at: [-3.85, 2.2, N + 0.05]}),
    board = boardTexture();
  bk.box(3.62, 0.09, 0.07, oak, [0, 0.785, 0.01]);
  bk.box(3.62, 0.09, 0.07, oak, [0, -0.785, 0.01]);
  for (const x of [-1.765, 1.765]) bk.box(0.09, 1.5, 0.07, oak, [x, 0, 0.01]);
  bk.box(3.4, 0.03, 0.12, oak, [0, -0.83, 0.06]);
  for (const [x, l, r] of [
    [-0.6, 0.07, 0.4],
    [-0.45, 0.05, -0.2],
    [0.9, 0.06, 0.1]
  ])
    bk.rod(0.006, l, S.ivory, [x, -0.807, 0.08], [0, r, Math.PI / 2], 10);
  bk.box(0.15, 0.045, 0.05, S.silk, [1.3, -0.795, 0.08]);
  bk.done({cast: false});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(3.44, 1.5), new THREE.MeshStandardMaterial({map: board.t, roughness: 0.88, envMapIntensity: 0.4}));
  face.position.set(-3.85, 2.2, N + 0.052);
  face.receiveShadow = true;
  room.add(face);
  out.board = board;
  // wall lamps on brass arms
  for (const [x, z, r] of [
    [-1.62, N, 0],
    [2.72, N, 0],
    [-W, 0.1, Math.PI / 2],
    [-W, 4.0, Math.PI / 2]
  ]) {
    const y = 2.62,
      g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = r;
    room.add(g);
    const k = new Kit(g);
    k.turn(
      [
        [0, 0],
        [0.085, 0],
        [0.09, 0.012],
        [0.06, 0.03],
        [0.02, 0.045],
        [0, 0.05]
      ],
      S.brass,
      [0, 0, 0.02],
      [Math.PI / 2, 0, 0]
    );
    k.bend(
      [
        [0, 0, 0.05],
        [0, -0.05, 0.13],
        [0, -0.03, 0.22],
        [0, 0.05, 0.24]
      ],
      0.011,
      S.brass,
      30
    );
    k.turn(
      [
        [0, 0],
        [0.03, 0],
        [0.052, 0.02],
        [0.05, 0.035],
        [0.018, 0.04],
        [0.018, 0.07],
        [0, 0.07]
      ],
      S.brass,
      [0, 0.05, 0.24]
    );
    k.done({cast: false});
    const globe = new THREE.Mesh(
      blown(
        [
          [0.035, 0],
          [0.075, 0.03],
          [0.1, 0.09],
          [0.095, 0.15],
          [0.06, 0.2],
          [0.045, 0.23],
          [0.05, 0.245]
        ],
        44
      ),
      new THREE.MeshStandardMaterial({color: '#fff3df', emissive: '#ffcf8e', emissiveIntensity: 1.7, roughness: 0.4, side: THREE.DoubleSide})
    );
    globe.position.set(0, 0.1, 0.24);
    g.add(globe);
    const h = halo('#ffb765', 1.15, 0.26);
    h.position.set(0, 0.2, 0.28);
    g.add(h);
    const wp = g.localToWorld(V(0, 0.2, 0.42));
    out.lamps.push({globe, halo: h, at: wp, k: 1, on: 1});
  }
  return out;
}

// Furniture that has a life of its own: the cabinet, the tall clock, the chandelier, tables, chairs.
export function furnish(scene, room) {
  const N = ROOM.n,
    S = stock(),
    out = {};
  out.cabinet = prop('cabinet', {tint: {all: '#cdb9a6'}, shine: 0.8, glass: 0.1}, parts => {
    const n = 'vintage_cabinet_01_door_0';
    out.doors = [hinge(parts[n + 1], -0.9, 1.62, 0.11), hinge(parts[n + 3], 0.29, 1.66, 0.11), hinge(parts[n + 4], 0.9, 1.52, 0.11)];
  });
  out.cabinet.position.set(0, 0, N + 0.4);
  scene.add(out.cabinet);
  out.clock = prop('clock', {glass: 0.08, shine: 0.7}, parts => {
    const hand = n => {
      const h = hinge(parts['vintage_grandfather_clock_01_' + n], 0, 1.73, 0.13),
        from = rest(h);
      return {to: angle => (h.rotation.z = from - angle)};
    };
    out.hands = {hour: hand('HourHand'), minute: hand('MinuteHand')};
  });
  out.clock.position.set(1.72, 0, N + 0.3);
  scene.add(out.clock);
  out.chandelier = prop('chandelier', {shine: 1, shadow: false}, (parts, s, g) => {
    s.traverse(m => {
      if (m.isMesh && /bulb/i.test(m.material.name)) {
        m.material.emissive = new THREE.Color('#ffd9a0');
        m.material.emissiveIntensity = 2.6;
        out.bulbs = m.material;
      } else if (m.isMesh) {
        m.material.emissive = new THREE.Color('#ffc887');
        m.material.emissiveMap = m.material.map;
        m.material.emissiveIntensity = 0.24;
        out.shades = m.material;
      }
    });
    const b = new THREE.Box3().setFromObject(s);
    s.position.y -= b.max.y;
  });
  out.chandelier.scale.setScalar(2.1);
  out.chandelier.position.set(0, ROOM.top - 0.1, 0.4);
  scene.add(out.chandelier);
  const seats = [],
    r = rng(4);
  for (const [row, z] of [3.75, 4.7, 5.65].entries())
    for (const side of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const m = new THREE.Matrix4().compose(
          V(side * (1.25 + i * 0.62 + r() * 0.05), 0, z + r() * 0.08),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI + (r() - 0.5) * 0.16, 0)),
          V(1, 1, 1)
        );
        seats.push(m);
      }
  out.chairs = many('chair', seats, {tint: '#4a3021', rough: 0.8});
  scene.add(out.chairs);
  return out;
}
