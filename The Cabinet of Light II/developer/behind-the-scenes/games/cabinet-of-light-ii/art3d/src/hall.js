// Élise's workshop under the roof, on the night of 23 October 1927 and on the morning after. One room, all in metres: x to the right, z towards
// the stairs the crew came up by. It is the same house as the lecture hall downstairs, so it has the same oak, the same plaster and the same lamps.
import * as THREE from 'three';
import {V, rng, painted} from './core.js';
import {Kit, stock, glass, blown, halo} from './kit.js';
import {prop, surface, hinge} from './models.js';

export const ROOM = {w: 5.6, n: -4.4, s: 7.2, side: 3.25, top: 5.5, wood: 1.28};
const TILT = Math.atan((ROOM.top - ROOM.side) / ROOM.w); // the slope of the roof
// where each bench stands and which way it is turned. II and III stand under the tall windows, I and IV face each other across the room
export const PLACES = {
  dg: {at: [-3.15, 0, 1.2], turn: 0.3},
  helium: {at: [-3.3, 0, -3.42], turn: 0},
  photo: {at: [3.3, 0, -3.42], turn: 0},
  lens: {at: [3.15, 0, 1.2], turn: -0.3}
};
export const TOP = 0.845; // the height of a bench top
export const BEAMS = [-2.0, 1.25]; // where the roof trusses stand. The next one is behind the camera

// ---------- the windows: rain running down old glass, with the lamps of the park behind it ----------
const PANE = /* glsl */ `
  uniform float uT, uDay, uDim, uSky, uArc; uniform sampler2D uTown; uniform vec4 uAt; varying vec2 vUv; varying vec3 vN, vP;
  float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  // the park at night: a dark sky, darker trees and four soft lamps, and in one window the arc light of the men who mend the tram line. Through the
  // windows in the roof there is only the sky
  float n1(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), f.x), f.y); }
  // in the morning the rain has gone. The windows in the roof show thin cloud with a little blue behind it, and the others the town across the yard
  vec3 morning(vec2 p){
    if (uSky < 0.5) { vec2 q = p + 0.0016 * vec2(sin(p.y * 37.0 + p.x * 11.0), sin(p.x * 29.0 + p.y * 17.0)); return texture2D(uTown, uAt.xy + q * uAt.zw, 0.9).rgb * 1.08; }
    float q = n1(p * vec2(2.6, 4.4) + 2.0) * 0.55 + n1(p * vec2(6.0, 11.0) + 5.0) * 0.3 + n1(p * vec2(14.0, 25.0)) * 0.15;
    return mix(vec3(0.40, 0.53, 0.66), vec3(0.80, 0.81, 0.78), smoothstep(0.30, 0.66, q + 0.22 * (0.75 - p.y)));
  }
  vec3 park(vec2 p){
    vec3 c = mix(vec3(0.010, 0.018, 0.026), vec3(0.030, 0.050, 0.070), smoothstep(0.1, 1.0, p.y));
    float tree = smoothstep(0.02, -0.03, p.y - 0.46 - 0.13 * sin(p.x * 9.0 + 1.3) - 0.05 * sin(p.x * 31.0)); c = mix(c, vec3(0.006, 0.010, 0.012), tree * 0.85 * (1.0 - uSky));
    for (int i = 0; i < 4; i++) { float f = float(i); vec2 q = p - vec2(0.17 + 0.25 * f + 0.05 * sin(f * 7.0), 0.30 + 0.07 * sin(f * 4.0)); q.x *= 0.62; float d = length(q); c += vec3(1.0, 0.62, 0.26) * (0.012 / (d * d * 14.0 + 0.012)) * (0.32 + 0.2 * sin(f * 3.0)) * (1.0 - uSky); }
    vec2 e = (p - vec2(0.43, 0.24)) * vec2(0.62, 1.0); c += vec3(0.55, 0.76, 1.0) * uArc * (0.05 / (dot(e, e) * 9.0 + 0.012) + 0.05);
    c = mix(c, vec3(0.040, 0.066, 0.092), uSky); return mix(c, morning(p), uDay);
  }
  // drops that hang, let go and run, a new set in every column
  vec3 drops(vec2 uv, float t, float s){
    vec2 g = vec2(s, s * 0.32), id = floor(uv * g); float r = h1(id + 7.1), col = h1(vec2(id.x, 3.0)); uv.y += t * (0.05 + 0.12 * col) ; id = floor(uv * g); r = h1(id); vec2 f = fract(uv * g) - 0.5;
    float x = (r - 0.5) * 0.7, y = 0.32 * sin(t * (0.4 + r) + r * 30.0); vec2 d = (f - vec2(x, y)) / g * s; float a = smoothstep(0.085, 0.03, length(d * vec2(1.0, 0.75)) );
    float tail = smoothstep(0.035, 0.0, abs(d.x)) * smoothstep(0.0, 1.3, (f.y - y) * 3.0) * smoothstep(0.5, 0.2, f.y); return vec3(d * a * 5.0, a + tail * 0.35) * step(0.45, r);
  }
  void main(){
    vec3 a = drops(vUv, uT, 26.0) + drops(vUv * 1.7 + 3.7, uT * 1.2, 31.0) * 0.7; vec2 fine = vec2(h1(floor(vUv * vec2(260.0, 420.0))) - 0.5, h1(floor(vUv * vec2(260.0, 420.0)) + 9.0) - 0.5) * 0.02;
    vec3 c = park(vUv + (a.xy * 0.10 + fine) * (1.0 - uDay)); c += vec3(0.5, 0.62, 0.70) * a.z * (0.035 + uSky * 0.04) * (1.0 - uDay);
    float rim = pow(1.0 - abs(dot(normalize(vP), vN)), 3.0); c += vec3(0.42, 0.30, 0.17) * rim * 0.05 * (1.0 - uDay); gl_FragColor = vec4(c * uDim, 1.0);
  }`;
// The town in the first light after the rain: three pieces of Brussels side by side in one picture, so that no two windows show the same roofs. A side
// window shows its piece turned round
const TOWN = {w: 512, h: 768, n: 3},
  PIECES = [[0.004, 0, 0.3253, 1], [0.3373, 0, 0.3253, 1], [0.6707, 0.06, 0.3253, 0.72], [0.996, 0.05, -0.3253, 0.72]];
export function town() {
  return painted(TOWN.w * TOWN.n, TOWN.h, c => {
    const {w: W, h: H} = TOWN;
    for (let i = 0; i < TOWN.n; i++) {
      const r = rng(31 + i * 7),
        shape = (list, colour) => {
          c.fillStyle = colour;
          c.beginPath();
          list.forEach(([x, y], n) => (n ? c.lineTo(x, y) : c.moveTo(x, y)));
          c.fill();
        },
        box = (x, y, w, h, colour) => {
          c.fillStyle = colour;
          c.fillRect(x, y, w, h);
        },
        soft = (x, y, w, h, colour, a) => {
          c.save();
          c.translate(x, y);
          c.scale(w, h);
          const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
          for (const [at, k] of [[0, 1], [0.4, 0.72], [0.75, 0.2], [1, 0]]) g.addColorStop(at, `rgba(${colour},${a * k})`);
          c.fillStyle = g;
          c.fillRect(-1, -1, 2, 2);
          c.restore();
        },
        // haze lies between one row and the next
        haze = (from, a) => {
          const g = c.createLinearGradient(0, from, 0, H);
          g.addColorStop(0, `rgba(226,222,210,${a})`);
          g.addColorStop(1, `rgba(214,214,208,${a * 0.5})`);
          c.fillStyle = g;
          c.fillRect(0, from, W, H - from);
        },
        // a stack of brick with its pots, darker on the side away from the light
        stack = (x, y, w, h, pots, [lit, dark, cap, pot]) => {
          box(x, y, w, h, lit);
          box(x + w * 0.62, y, w * 0.38, h, dark);
          box(x - 3, y - 6, w + 6, 8, cap);
          for (let n = 0; n < pots; n++) box(x + 3 + (n * (w - 6)) / pots, y - 22, (w - 6) / pots - 4, 17, pot);
        },
        // a house that turns its stepped gable to the yard
        gable = (x, y, w, h, wall, edge, glass, steps = 5) => {
          const list = [[x, H], [x, y + h]];
          for (let n = 0; n < steps; n++) list.push([x + (w * 0.44 * n) / steps, y + h * (1 - (n + 1) / steps)], [x + (w * 0.44 * (n + 1)) / steps, y + h * (1 - (n + 1) / steps)]);
          shape([...list, ...list.map(([a, b]) => [2 * x + w - a, b]).reverse()], wall);
          for (let n = 0; n < steps; n++) for (const q of [0, 1]) box((q ? 2 * x + w - (x + (w * 0.44 * (n + 1)) / steps) - 2 : x + (w * 0.44 * n) / steps - 1), y + h * (1 - (n + 1) / steps) - 3, (w * 0.44) / steps + 3, 5, edge);
          box(x + w * 0.44 - 1, y - 3, w * 0.12 + 2, 5, edge);
          for (const [a, b, e] of [[0.5, 0.42, 0.13], [0.32, 0.86, 0.13], [0.68, 0.86, 0.13], [0.32, 1.35, 0.13], [0.68, 1.35, 0.13]]) box(x + w * (a - e / 2), y + h * b, w * e, w * 0.24, glass);
        },
        // and one that lies along it, with wet slates that hold the light
        along = (x, y, w, h, wall, roof, edge, glass, dormers) => {
          box(x, y + h, w, H - y - h, wall);
          const g = c.createLinearGradient(0, y, 0, y + h);
          g.addColorStop(0, edge);
          g.addColorStop(0.35, roof);
          g.addColorStop(1, roof);
          shape([[x - 4, y + h], [x + h * 0.32, y], [x + w - h * 0.32, y], [x + w + 4, y + h]], g);
          for (let n = 0; n < dormers; n++) {
            const u = x + (w * (n + 0.5)) / dormers;
            box(u - 11, y + h * 0.42, 22, h * 0.5, wall);
            shape([[u - 15, y + h * 0.44], [u, y + h * 0.16], [u + 15, y + h * 0.44]], edge);
            box(u - 6, y + h * 0.52, 12, h * 0.34, glass);
          }
          for (let u = x + 14; u < x + w - 14; u += 30) box(u, y + h + 16, 13, 24, glass);
        };
      c.save();
      c.translate(i * W, 0);
      c.beginPath();
      c.rect(0, 0, W, H);
      c.clip();
      const sky = c.createLinearGradient(0, 0, 0, H * 0.66);
      for (const [at, k] of [[0, '#a3b8ca'], [0.42, '#c6d1d8'], [0.78, '#e4e2d8'], [1, '#efe6d3']]) sky.addColorStop(at, k);
      box(0, 0, W, H, sky);
      for (let n = 0; n < 24; n++) {
        const x = r() * W,
          y = r() * H * 0.42,
          s = 50 + r() * 130;
        soft(x, y + s * 0.09, s, s * 0.24, '160,174,187', 0.28);
        soft(x, y, s, s * 0.22, '246,244,238', 0.62);
      }
      // far away, almost lost in the light: the two towers of the cathedral, the tower of the town hall, the dome of the law courts
      const F = '#b6bfc4',
        D = '#a6b0b7';
      let x = -10;
      while (x < W) {
        const w = 26 + r() * 44,
          y = H * (0.585 + r() * 0.03);
        shape([[x, H], [x, y + 14], [x + w / 2, y], [x + w, y + 14], [x + w, H]], F);
        x += w;
      }
      if (i === 0) {
        for (const a of [262, 334]) {
          box(a, 306, 44, 180, F);
          for (const b of [0, 14, 28]) box(a + b + 5, 322, 5, 56, D);
          for (const b of [-2, 38]) shape([[a + b, 308], [a + b + 4, 286], [a + b + 8, 308]], F);
          box(a - 3, 392, 50, 5, D);
        }
        shape([[300, 470], [300, 380], [320, 348], [340, 380], [340, 470]], F);
      }
      if (i === 1) {
        box(172, 372, 40, 120, F);
        shape([[176, 374], [181, 300], [203, 300], [208, 374]], F);
        shape([[181, 302], [192, 186], [203, 302]], F);
        for (const b of [170, 178, 202, 210]) shape([[b, 376], [b + 2, 346], [b + 4, 376]], F);
        for (const b of [180, 190, 200]) box(b - 1, 388, 4, 40, D);
        box(190.6, 172, 2.6, 18, F);
        shape([[70, 470], [84, 432], [300, 432], [314, 470]], F);
      }
      if (i === 2) {
        box(196, 416, 190, 60, F);
        box(240, 366, 102, 52, F);
        for (let b = 248; b < 338; b += 13) box(b, 374, 4, 38, D);
        c.fillStyle = F;
        c.beginPath();
        c.ellipse(291, 368, 48, 52, 0, Math.PI, 0);
        c.fill();
        box(282, 292, 18, 28, F);
        shape([[282, 294], [291, 268], [300, 294]], F);
      }
      haze(H * 0.56, 0.34);
      // across the yard: gables and roofs
      const wall = ['#8d7f77', '#85888a', '#8f786d', '#938b80'],
        roof = '#69737a',
        edge = '#aab3b7',
        glass = '#5f686e',
        brick = ['#8a7065', '#725d54', '#9d968c', '#8b6858'];
      if (i === 0) {
        along(-30, 500, 210, 58, wall[1], roof, edge, glass, 3);
        stack(26, 446, 34, 70, 3, brick);
        gable(168, 432, 120, 128, wall[0], edge, glass);
        along(286, 520, 250, 52, wall[3], roof, edge, glass, 3);
        stack(452, 456, 40, 76, 3, brick);
      }
      if (i === 1) {
        gable(-34, 470, 108, 110, wall[2], edge, glass, 4);
        along(72, 512, 170, 60, wall[3], roof, edge, glass, 2);
        gable(236, 418, 132, 142, wall[1], edge, glass, 6);
        gable(364, 462, 104, 112, wall[0], edge, glass, 4);
        along(466, 524, 90, 52, wall[1], roof, edge, glass, 1);
        stack(150, 452, 32, 72, 2, brick);
      }
      if (i === 2) {
        along(-20, 478, 230, 74, wall[2], roof, edge, glass, 3);
        stack(92, 418, 38, 74, 3, brick);
        along(208, 526, 150, 50, wall[1], roof, edge, glass, 2);
        gable(354, 440, 124, 132, wall[3], edge, glass);
        stack(494, 470, 30, 90, 2, brick);
      }
      haze(H * 0.6, 0.13);
      // and the nearest roof, wet and dark, with the last brown leaves of the park in front of it
      const near = c.createLinearGradient(0, 610, 0, H),
        ridge = [[-10, 640, 420, 672], [180, 676, 540, 628], [-10, 662, 540, 640]][i];
      for (const [at, k] of [[0, '#6f7679'], [0.14, '#4d5457'], [1, '#33393c']]) near.addColorStop(at, k);
      stack([72, 420, 236][i], [566, 552, 560][i], 58, 130, 4, ['#6b5348', '#4f3e37', '#857c71', '#73503f']);
      shape([[ridge[0], ridge[1]], [ridge[2], ridge[3]], [W + 10, H], [-10, H]], near);
      if (i !== 2) shape(i ? [[180, 676], [-10, 740], [-10, H], [200, H]] : [[420, 672], [W + 10, 728], [W + 10, H], [400, H]], '#3f4649');
      c.lineWidth = 1.4;
      for (let y = 652; y < H; y += 11) {
        c.strokeStyle = 'rgba(20,24,27,.34)';
        c.beginPath();
        c.moveTo(0, y + (ridge[1] - 650) * 0.5);
        c.lineTo(W, y + (ridge[3] - 650) * 0.5);
        c.stroke();
      }
      c.strokeStyle = '#8f989b';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(ridge[0], ridge[1]);
      c.lineTo(ridge[2], ridge[3]);
      c.stroke();
      const [tx, ty] = [[470, 690], [44, 672], [30, 716]][i];
      for (let n = 0; n < 420; n++) {
        const a = r() * 6.283,
          q = Math.sqrt(r()) * 82;
        c.fillStyle = ['rgba(86,72,46,.5)', 'rgba(112,90,54,.42)', 'rgba(58,52,38,.55)'][(r() * 3) | 0];
        c.beginPath();
        c.ellipse(tx + Math.cos(a) * q, ty + Math.sin(a) * q * 0.86, 4 + r() * 6, 2.5 + r() * 3.5, r() * 3, 0, 6.3);
        c.fill();
      }
      c.restore();
    }
  });
}
export function pane(w, h, sky = 0, piece = 0) {
  return new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.ShaderMaterial({
      uniforms: {uT: {value: 0}, uDay: {value: 0}, uDim: {value: 1}, uSky: {value: sky}, uArc: {value: 0}, uTown: {value: null}, uAt: {value: new THREE.Vector4(...PIECES[piece])}},
      vertexShader:
        'varying vec2 vUv; varying vec3 vN, vP; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * p; }',
      fragmentShader: PANE
    })
  );
}

const HEART = /* glsl */ `#include <emissivemap_fragment>
  float face = abs(dot(normal, normalize(vViewPosition)));
  totalEmissiveRadiance = mix(totalEmissiveRadiance, totalEmissiveRadiance * (0.08 + 0.34 * smoothstep(0.1, 0.9, face)) + vec3(1.0, 0.78, 0.46) * 3.2 * pow(face, 5.0), uLit);`;
// A tall window in its oak frame. It stands in the plane x-y and looks towards +z.
function windowIn(parent, w, h, at, turn, wood, piece) {
  const g = new THREE.Group();
  g.position.set(...at);
  g.rotation.y = turn;
  parent.add(g);
  const k = new Kit(g),
    glassy = pane(w, h, 0, piece);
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
  k.box(w, 0.035, 0.05, wood, [0, h * -0.26, 0]);
  for (const x of [-w / 4, w / 4]) k.box(0.028, h, 0.045, wood, [x, 0, 0]);
  k.done();
  return glassy;
}

// ---------- the slate beside the cabinet, where the caretaker chalks up what the crew has found ----------
const SLATE = {w: 1.02, h: 1.84, px: 660, py: 1190};
export function boardTexture() {
  const W = SLATE.px,
    H = SLATE.py,
    t = painted(W, H, () => {}),
    c = t.image.getContext('2d'),
    r = rng(5),
    smear = [];
  for (let i = 0; i < 34; i++) smear.push([r() * W, r() * H, 60 + r() * 200, 14 + r() * 46, r() * 0.05, (r() - 0.5) * 0.5]);
  // a small sketch of each bench
  const SKETCH = [
    (x, y) => {
      c.moveTo(x - 62, y - 26);
      c.lineTo(x + 62, y - 26);
      for (const a of [36, 54, 108, 144]) {
        c.moveTo(x, y - 26);
        c.lineTo(x - Math.cos((a * Math.PI) / 180) * 62, y - 26 + Math.sin((a * Math.PI) / 180) * 62);
      }
    },
    (x, y) => {
      c.ellipse(x, y - 50, 19, 17, 0, 0, 7);
      c.moveTo(x - 7, y - 32);
      c.lineTo(x - 7, y + 32);
      c.moveTo(x + 7, y - 32);
      c.lineTo(x + 7, y + 32);
      c.moveTo(x + 19, y + 50);
      c.ellipse(x, y + 50, 19, 17, 0, 0, 7);
    },
    (x, y) => {
      c.arc(x, y - 14, 42, 0, 7);
      c.moveTo(x - 15, y + 26);
      c.lineTo(x - 15, y + 54);
      c.lineTo(x + 15, y + 54);
      c.lineTo(x + 15, y + 26);
      c.moveTo(x + 12, y - 38);
      c.quadraticCurveTo(x - 24, y - 14, x + 12, y + 10);
    },
    (x, y) => {
      c.arc(x, y, 52, 0, 7);
      c.moveTo(x + 33, y);
      c.arc(x, y, 33, 0, 7);
    }
  ];
  const paint = found => {
    c.globalAlpha = 1;
    c.fillStyle = '#15201d';
    c.fillRect(0, 0, W, H);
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
    c.lineCap = c.lineJoin = 'round';
    c.textBaseline = 'middle';
    ['dg', 'helium', 'photo', 'lens'].forEach((id, i) => {
      const y = 160 + i * 290;
      c.globalAlpha = 0.86;
      c.font = '700 96px Cardo, serif';
      c.textAlign = 'center';
      c.fillText(['I', 'II', 'III', 'IV'][i], 100, y + 4);
      c.globalAlpha = 0.7;
      c.lineWidth = 5;
      c.beginPath();
      SKETCH[i](278, y);
      c.stroke();
      c.globalAlpha = 0.6;
      c.lineWidth = 4;
      c.strokeRect(398, y - 112, 204, 224);
      if (i) {
        c.globalAlpha = 0.22;
        c.beginPath();
        c.moveTo(44, y - 146);
        c.lineTo(W - 44, y - 144);
        c.stroke();
      }
      if (found && found[id] != null) {
        c.globalAlpha = 0.96;
        c.font = '700 216px Caveat, cursive';
        c.fillText(String(found[id]), 500, y + 6);
      }
    });
    c.globalAlpha = 1;
    t.needsUpdate = true;
  };
  paint();
  return {t, paint};
}

// ---------- the room ----------
export function buildRoom(scene) {
  const S = stock(),
    {w: W, n: N, s: Z, side: E, top: H} = ROOM,
    D = Z - N,
    zc = (Z + N) / 2,
    out = {panes: [], lamps: []},
    room = new THREE.Group();
  scene.add(room);
  const metres = (g, w, h) => {
      const u = g.attributes.uv;
      for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w, u.getY(i) * h);
      return g;
    },
    flat = (w, h, mat, at, rot) => {
      const m = new THREE.Mesh(metres(new THREE.PlaneGeometry(w, h), w, h), mat);
      m.position.set(...at);
      m.rotation.set(...rot);
      m.receiveShadow = true;
      room.add(m);
      return m;
    };
  const floor = surface('boards', [0.42, 0.42], {rough: 0.5, relief: 0.7, turn: Math.PI / 2, color: '#a07a58', shine: 0.7}),
    wall = surface('plaster', [0.4, 0.4], {rough: 0.95, relief: 0.5, color: '#8f9a8c', shine: 0.4}),
    high = surface('plaster', [0.4, 0.4], {rough: 0.95, relief: 0.4, color: '#a39d8a', shine: 0.35}),
    wood = surface('panel', [0.476, 0.476], {rough: 0.5, relief: 1.1, turn: Math.PI / 2, color: '#b59a88', shine: 0.65}),
    oak = S.mahogany;
  flat(W * 2, D, floor, [0, 0, zc], [-Math.PI / 2, 0, 0]);
  // two gables, two low walls, and the roof that rests on them
  for (const [z, r] of [[N, 0], [Z, Math.PI]]) {
    const s = new THREE.Shape([[-W, 0], [W, 0], [W, E], [0, H], [-W, E]].map(p => new THREE.Vector2(...p))),
      m = new THREE.Mesh(new THREE.ShapeGeometry(s), wall);
    m.position.set(0, 0, z);
    m.rotation.y = r;
    m.receiveShadow = true;
    room.add(m);
  }
  const slope = Math.hypot(W, H - E);
  for (const q of [-1, 1]) {
    flat(D, E, wall, [q * W, E / 2, zc], [0, (-q * Math.PI) / 2, 0]);
    // the slope hangs on the top of the low wall and climbs to the ridge. In its own measure x runs up the slope and y out of the room
    const roof = new THREE.Group();
    roof.position.set(q * W, E, zc);
    roof.rotation.z = -q * TILT;
    room.add(roof);
    const m = new THREE.Mesh(metres(new THREE.PlaneGeometry(slope, D), slope, D), high);
    m.position.set((-q * slope) / 2, 0, 0);
    m.rotation.x = Math.PI / 2;
    m.receiveShadow = true;
    roof.add(m);
    // rafters, purlins, and three windows in the slope
    const k = new Kit(roof);
    for (let i = 0; i <= 10; i++) k.box(slope, 0.11, 0.09, oak, [(-q * slope) / 2, -0.05, N + 0.1 + (i * (D - 0.2)) / 10 - zc]);
    for (const x of [0.36, 0.72]) k.box(0.13, 0.17, D, oak, [-q * slope * x, -0.16, 0]);
    for (const z of [-3.2, -0.38, 2.88]) {
      const w = 0.98,
        h = 1.42,
        x = -q * slope * 0.54,
        p = pane(h, w, 1);
      p.position.set(x, -0.012, z - zc);
      p.rotation.x = Math.PI / 2;
      roof.add(p);
      out.panes.push(p);
      for (const s of [-1, 1]) {
        k.box(h + 0.16, 0.1, 0.07, oak, [x, -0.05, z - zc + (s * (w + 0.06)) / 2]);
        k.box(0.08, 0.1, w + 0.12, oak, [x + (s * (h + 0.08)) / 2, -0.05, z - zc]);
      }
      k.box(h, 0.045, 0.035, S.iron, [x, -0.03, z - zc]);
      k.box(0.035, 0.045, w, S.iron, [x, -0.03, z - zc]);
    }
    k.done({cast: false});
  }
  // the panels along the foot of every wall, as in the hall downstairs
  for (const [w, at, r] of [
    [W * 2, [0, 0, N], 0],
    [D, [-W, 0, zc], Math.PI / 2],
    [D, [W, 0, zc], -Math.PI / 2],
    [W * 2, [0, 0, Z], Math.PI]
  ]) {
    const g = new THREE.Group();
    g.position.set(...at);
    g.rotation.y = r;
    room.add(g);
    const m = new THREE.Mesh(metres(new THREE.PlaneGeometry(w, 1.05), w, 1.05), wood);
    m.position.set(0, 0.16 + 0.525, 0.035);
    m.receiveShadow = true;
    g.add(m);
    const k = new Kit(g);
    k.box(w, 0.17, 0.07, oak, [0, 0.085, 0.03]);
    k.box(w, 0.075, 0.075, oak, [0, 1.235, 0.035], undefined, 0.02);
    k.box(w, 0.03, 0.12, oak, [0, 1.285, 0.045], undefined, 0.012);
    k.done({cast: false});
  }
  // the trusses that carry the roof
  const t = new Kit(room);
  t.box(0.16, 0.24, D, oak, [0, H - 0.16, zc]);
  for (const z of BEAMS) {
    t.box(W * 2, 0.25, 0.2, oak, [0, E + 0.06, z]);
    t.box(0.17, H - E - 0.2, 0.17, oak, [0, (H + E) / 2, z]);
    for (const q of [-1, 1]) {
      t.box(slope, 0.22, 0.17, oak, [(q * W) / 2, (H + E) / 2 - 0.14, z], [0, 0, -q * TILT]);
      const a = Math.atan2(1.05, 2.1);
      t.box(Math.hypot(1.05, 2.1), 0.13, 0.13, oak, [q * 1.12, E + 0.72, z], [0, 0, q * a]);
      t.box(0.2, 0.55, 0.17, oak, [q * (W - 0.1), E - 0.2, z]);
    }
    for (const q of [-1, 1]) for (const x of [0.32, 0.62]) t.screw([q * x, E + 0.06, z + 0.101], [Math.PI / 2, 0, 0], 0.028, S.iron);
  }
  t.done({cast: false});
  // tall windows: one over each bench at the far wall, one in each side wall
  out.panes.push(
    windowIn(room, 1.56, 2.36, [-3.36, 2.4, N + 0.06], 0, oak, 0),
    (out.yard = windowIn(room, 1.56, 2.36, [3.36, 2.4, N + 0.06], 0, oak, 1)),
    windowIn(room, 1.5, 1.66, [W - 0.06, 2.18, 0.1], -Math.PI / 2, oak, 2),
    windowIn(room, 1.5, 1.66, [-W + 0.06, 2.18, 0.1], Math.PI / 2, oak, 3)
  );
  // the slate
  const board = boardTexture(),
    bk = new Kit(room, {at: [-1.72, 2.4, N + 0.05]}),
    {w: bw, h: bh} = SLATE;
  for (const s of [-1, 1]) {
    bk.box(bw + 0.14, 0.075, 0.06, oak, [0, s * (bh / 2 + 0.03), 0.01]);
    bk.box(0.075, bh + 0.02, 0.06, oak, [s * (bw / 2 + 0.03), 0, 0.01]);
  }
  bk.box(bw * 0.8, 0.026, 0.1, oak, [0, -bh / 2 - 0.07, 0.05]);
  for (const [x, l, r] of [[-0.2, 0.07, 0.4], [-0.1, 0.05, -0.2], [0.24, 0.06, 0.1]]) bk.rod(0.006, l, S.ivory, [x, -bh / 2 - 0.05, 0.065], [0, r, Math.PI / 2], 10);
  bk.done({cast: false});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshStandardMaterial({map: board.t, roughness: 0.88, envMapIntensity: 0.4}));
  face.position.set(-1.72, 2.4, N + 0.052);
  face.receiveShadow = true;
  room.add(face);
  out.board = board;
  // four lamps on brass rods, one for each bench. They are the wall lamps of the hall downstairs on a longer arm
  // the glow round them falls off quickly near the glass and then has a long soft tail. In front of the glass itself it is weak, so that the globe
  // keeps its shape
  const air = painted(256, 256, c => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128),
      f = q => 1 / (1 + (q / 0.12) ** 2),
      own = q => (q < 0.05 ? 0.25 : Math.min(1, 0.25 + (q - 0.05) * 25));
    for (let i = 0; i <= 48; i++) g.addColorStop(i / 48, `rgba(255,255,255,${((own(i / 48) * (f(i / 48) - f(1))) / (1 - f(1))).toFixed(4)})`);
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
  for (const [x, z] of [[-2.75, BEAMS[0]], [2.75, BEAMS[0]], [-2.6, BEAMS[1]], [2.6, BEAMS[1]]]) {
    const g = new THREE.Group();
    g.position.set(x, 2.52, z);
    room.add(g);
    const k = new Kit(g),
      up = E - 0.06 - 2.52;
    k.turn([[0, 0], [0.07, 0], [0.074, -0.012], [0.05, -0.03], [0.018, -0.045], [0, -0.05]], S.brass, [0, up, 0]);
    k.rod(0.0085, up - 0.3, S.brass, [0, (up + 0.3) / 2, 0]);
    k.turn([[0, 0.24], [0.03, 0.24], [0.05, 0.25], [0.052, 0.262], [0.03, 0.29], [0.014, 0.31], [0.014, 0.33], [0, 0.34]], S.brass);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * 6.283;
      k.screw([Math.cos(a) * 0.05, 0.256, Math.sin(a) * 0.05], [Math.PI / 2, 0, Math.PI / 2 - a], 0.007, S.dull);
    }
    k.done({cast: false});
    const globe = new THREE.Mesh(
      blown([[0.0, 0.002], [0.05, 0.012], [0.09, 0.05], [0.105, 0.11], [0.09, 0.17], [0.058, 0.215], [0.044, 0.245]], 44),
      new THREE.MeshStandardMaterial({color: '#fff3df', emissive: '#ffcf8e', emissiveIntensity: 1.7, roughness: 0.4, side: THREE.DoubleSide})
    );
    // a lit globe is brightest where one looks through its middle at the bulb, and softer at the rim
    const lit = {value: 1};
    globe.material.onBeforeCompile = s => {
      s.uniforms.uLit = lit;
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uLit;\nvoid main() {').replace('#include <emissivemap_fragment>', HEART);
    };
    g.add(globe);
    const h = halo('#ffb765', 1.15, 0.26),
      wide = new THREE.Sprite(new THREE.SpriteMaterial({map: air, color: '#ffb560', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false}));
    h.position.set(0, 0.11, 0);
    wide.scale.setScalar(3.2);
    wide.renderOrder = 6;
    g.add(h, wide);
    // the glow stands a hand's breadth before the globe, on the way to whoever looks. Seen from anywhere, its weak middle then covers the glass exactly
    const heart = V(x, 2.64, z),
      face = from => wide.position.copy(from).sub(heart).setLength(0.17).add(V(0, 0.12, 0));
    face(V(0, 1.6, ROOM.s));
    out.lamps.push({globe, halo: h, wide, lit, face, at: V(x, 2.5, z), k: 1, on: 1});
  }
  // the clock in the gable
  out.clock = clockIn(room, [0, 2.92, N + 0.02]);
  out.room = room;
  return out;
}

// A round clock in a turned case. Its hands show the time of the game
function clockIn(parent, at) {
  const S = stock(),
    R = 0.3,
    g = new THREE.Group();
  g.position.set(...at);
  parent.add(g);
  const k = new Kit(g);
  k.turn([[0, 0], [R + 0.085, 0], [R + 0.09, 0.03], [R + 0.07, 0.062], [R + 0.035, 0.075], [R + 0.012, 0.066], [R, 0.05], [0, 0.05]], S.mahogany, [0, 0, 0], [Math.PI / 2, 0, 0], 72);
  k.ring(R + 0.006, 0.008, S.brass, [0, 0, 0.066], undefined, undefined, 72);
  k.done({cast: false});
  const face = painted(768, 768, c => {
      c.fillStyle = '#e9e2cc';
      c.fillRect(0, 0, 768, 768);
      const g = c.createRadialGradient(384, 384, 120, 384, 384, 390);
      g.addColorStop(0, 'rgba(120,80,30,0)');
      g.addColorStop(1, 'rgba(120,80,30,0.36)');
      c.fillStyle = g;
      c.fillRect(0, 0, 768, 768);
      c.translate(384, 384);
      c.strokeStyle = c.fillStyle = '#1d1a14';
      for (let i = 0; i < 60; i++) {
        c.save();
        c.rotate((i * Math.PI) / 30);
        c.fillRect(i % 5 ? -2 : -5, -362, i % 5 ? 4 : 10, i % 5 ? 18 : 30);
        c.restore();
      }
      c.lineWidth = 3;
      c.beginPath();
      c.arc(0, 0, 364, 0, 7);
      c.stroke();
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = '700 84px Cardo, serif';
      ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => {
        c.save();
        c.rotate((i * Math.PI) / 6);
        c.translate(0, -278);
        c.fillText(n, 0, 4);
        c.restore();
      });
    }),
    disc = new THREE.Mesh(new THREE.CircleGeometry(R, 72), new THREE.MeshStandardMaterial({map: face, roughness: 0.7, envMapIntensity: 0.4}));
  disc.position.z = 0.052;
  disc.receiveShadow = true;
  g.add(disc);
  const hand = (l, w, z) => {
    const h = new THREE.Group();
    h.position.z = z;
    g.add(h);
    const q = new Kit(h);
    q.box(w, l * 0.72, 0.003, S.ebonite, [0, l * 0.3, 0], undefined, 0.001);
    q.turn([[0, 0], [w * 1.7, 0], [0, l * 0.28]], S.ebonite, [0, l * 0.62, 0], undefined, 4);
    q.done({cast: false});
    return {to: a => (h.rotation.z = -a)};
  };
  const out = {hour: hand(0.17, 0.014, 0.06), minute: hand(0.255, 0.0095, 0.064)},
    pin = new Kit(g);
  pin.turn([[0, 0], [0.013, 0], [0.011, 0.006], [0, 0.008]], S.brass, [0, 0, 0.062], [Math.PI / 2, 0, 0], 24);
  pin.done({cast: false});
  const cover = new THREE.Mesh(new THREE.CircleGeometry(R, 48), glass({base: 0, rim: 0.1, shine: 1, calm: true}));
  cover.position.z = 0.07;
  g.add(cover);
  return out;
}

// Furniture that has a life of its own: her cabinet, and what she works with when nobody is looking
export function furnish(scene) {
  const out = {};
  out.cabinet = prop('cabinet', {tint: {all: '#cdb9a6'}, shine: 0.8, glass: 0.1, dim: 0.5}, parts => {
    const n = 'vintage_cabinet_01_door_0';
    out.doors = [hinge(parts[n + 1], -0.9, 1.62, 0.11), hinge(parts[n + 3], 0.29, 1.66, 0.11), hinge(parts[n + 4], 0.9, 1.52, 0.11)];
  });
  out.cabinet.position.set(0, 0, ROOM.n + 0.4);
  scene.add(out.cabinet);
  return out;
}
