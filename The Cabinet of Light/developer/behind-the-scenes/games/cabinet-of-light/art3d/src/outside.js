// The street outside: a wet October night with the gate, the steps and the door, and the same steps on the morning after.
import * as THREE from 'three';
import {V, painted, fbm, rng, smooth, Swing} from './core.js';
import {Kit, stock, halo, plate} from './kit.js';
import {prop, many, surface, hinge} from './models.js';

const DOOR = -3.2,
  LAND = 0.96,
  STEPS = 6; // the wall of the building, the height of its threshold, how many steps lead up
export class Outside {
  constructor(renderer) {
    this.renderer = renderer;
    const s = (this.scene = new THREE.Scene()),
      S = stock();
    s.background = new THREE.Color('#070c12');
    s.fog = new THREE.FogExp2('#0a1118', 0.035);
    this.day = 0;
    this.views = {};
    this.door = new Swing(3.4, 0.95);
    this.gates = new Swing(2.4, 0.7);
    this.pins = {};
    const brick = surface('brick', [0.9, 0.9], {rough: 0.9, relief: 1.1, color: '#a08a7c', shine: 0.4}),
      stone = surface('stone', [0.42, 0.42], {rough: 0.72, relief: 0.8, color: '#b9b4a8', shine: 0.5}),
      oak = S.mahogany,
      k = new Kit(s);
    const wall = (w, h, x, y, z, mat) => {
      const g = new THREE.PlaneGeometry(w, h),
        u = g.attributes.uv;
      for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w + x, u.getY(i) * h + y);
      const m = new THREE.Mesh(g, mat);
      m.position.set(x, y, z);
      m.receiveShadow = true;
      s.add(m);
      return m;
    };
    // the building: brick with a stone foot, a stone doorway and two tall windows
    wall(14, 8.6, -8.25, 4.3, DOOR, brick);
    wall(14, 8.6, 8.25, 4.3, DOOR, brick);
    wall(2.6, 4.4, 0, 6.35, DOOR, brick);
    k.box(30, 1.0, 0.24, stone, [0, 0.4, DOOR + 0.03], undefined, 0.02);
    k.box(30, 0.09, 0.32, stone, [0, 0.94, DOOR + 0.04], undefined, 0.02);
    for (const x of [-1.16, 1.16]) {
      k.box(0.42, 2.95, 0.34, stone, [x, LAND + 1.47, DOOR + 0.08], undefined, 0.02);
      k.box(0.52, 0.16, 0.42, stone, [x, LAND + 0.08, DOOR + 0.1], undefined, 0.02);
      k.box(0.54, 0.14, 0.44, stone, [x, LAND + 2.92, DOOR + 0.1], undefined, 0.02);
    }
    k.box(3.1, 0.5, 0.4, stone, [0, LAND + 3.24, DOOR + 0.1], undefined, 0.02);
    k.box(3.4, 0.13, 0.62, stone, [0, LAND + 3.55, DOOR + 0.16], undefined, 0.03);
    k.box(3.1, 0.12, 0.48, stone, [0, LAND + 3.67, DOOR + 0.1], undefined, 0.03);
    const cut = painted(1400, 170, c => {
        c.clearRect(0, 0, 1400, 170);
        c.font = '700 82px Cardo, serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        if ('letterSpacing' in c) c.letterSpacing = '9px';
        c.fillStyle = 'rgba(255,250,235,0.35)';
        c.fillText('INSTITUT DE PHYSIOLOGIE', 702, 90);
        c.fillStyle = 'rgba(28,24,20,0.86)';
        c.fillText('INSTITUT DE PHYSIOLOGIE', 700, 87);
      }),
      sign = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.34), new THREE.MeshStandardMaterial({map: cut, transparent: true, roughness: 0.9}));
    sign.position.set(0, LAND + 3.24, DOOR + 0.302);
    s.add(sign);
    this.sign = sign;
    // the double door, and a lit fanlight above it
    for (const q of [-1, 1]) {
      const g = new THREE.Group();
      g.position.set(q * 0.92, LAND, DOOR + 0.02);
      s.add(g);
      const d = new Kit(g),
        x = -q * 0.46;
      d.box(0.91, 2.3, 0.07, oak, [x, 1.15, 0], undefined, 0.008);
      for (const [y, h] of [
        [0.42, 0.56],
        [1.12, 0.6],
        [1.82, 0.62]
      ]) {
        d.box(0.66, h, 0.02, oak, [x, y, 0.038], undefined, 0.012);
        d.box(0.54, h - 0.12, 0.02, oak, [x, y, 0.047], undefined, 0.012);
      }
      d.turn(
        [
          [0, 0],
          [0.03, 0],
          [0.032, 0.005],
          [0.012, 0.014],
          [0.012, 0.03],
          [0.03, 0.042],
          [0.034, 0.056],
          [0.024, 0.07],
          [0, 0.074]
        ],
        S.brass,
        [-q * 0.82, 1.08, 0.04],
        [Math.PI / 2, 0, 0],
        28
      );
      d.done();
      this['leaf' + (q < 0 ? 'L' : 'R')] = g;
    }
    k.box(1.9, 0.09, 0.14, oak, [0, LAND + 2.35, DOOR + 0.04]);
    for (const x of [-0.46, 0, 0.46]) k.box(0.035, 0.44, 0.05, oak, [x, LAND + 2.6, DOOR + 0.05]);
    this.glow = new THREE.MeshBasicMaterial({color: '#ffb866'});
    this.glow.map = painted(256, 64, c => {
      const g = c.createRadialGradient(128, 70, 6, 128, 60, 150);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, '#b98a54');
      g.addColorStop(1, '#3a2411');
      c.fillStyle = g;
      c.fillRect(0, 0, 256, 64);
    });
    const fan = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.48), this.glow);
    fan.position.set(0, LAND + 2.6, DOOR + 0.02);
    s.add(fan);
    const inside = (w, h, mat, at, rot) => {
        const g = new THREE.PlaneGeometry(w, h),
          u = g.attributes.uv;
        for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w, u.getY(i) * h);
        const m = new THREE.Mesh(g, mat);
        m.position.set(...at);
        m.rotation.set(...rot);
        m.receiveShadow = true;
        s.add(m);
      },
      plain = surface('plaster', [0.4, 0.4], {rough: 0.95, relief: 0.4, color: '#a0977f', shine: 0.2}),
      boards = surface('parquet', [0.36, 0.36], {rough: 0.5, relief: 0.5, color: '#8c7258', shine: 0.5}),
      panel = surface('panel', [0.476, 0.476], {rough: 0.5, relief: 1.1, turn: Math.PI / 2, color: '#b59a88', shine: 0.4}),
      far = DOOR - 4.2;
    inside(2.3, 4.2, boards, [0, LAND + 0.004, DOOR - 2.1], [-Math.PI / 2, 0, 0]);
    inside(2.3, 4.2, plain, [0, LAND + 2.95, DOOR - 2.1], [Math.PI / 2, 0, 0]);
    for (const q of [-1, 1]) {
      inside(4.2, 3, plain, [q * 1.15, LAND + 1.5, DOOR - 2.1], [0, (-q * Math.PI) / 2, 0]);
      inside(4.2, 1.05, panel, [q * 1.135, LAND + 0.6, DOOR - 2.1], [0, (-q * Math.PI) / 2, 0]);
      k.box(0.05, 0.06, 4.2, oak, [q * 1.12, LAND + 1.15, DOOR - 2.1]);
    }
    inside(2.3, 3, plain, [0, LAND + 1.5, far], [0, 0, 0]);
    k.box(1.7, 0.14, 0.12, oak, [0, LAND + 2.36, far + 0.04]);
    for (const q of [-1, 1]) {
      k.box(0.13, 2.3, 0.12, oak, [q * 0.79, LAND + 1.15, far + 0.04]);
      k.box(0.71, 2.26, 0.05, oak, [q * 0.36, LAND + 1.13, far + 0.03]);
      for (const [y, h] of [
        [0.5, 0.7],
        [1.5, 1.0]
      ])
        k.box(0.46, h, 0.03, oak, [q * 0.36, LAND + y, far + 0.06], undefined, 0.012);
      k.ball(0.028, S.brass, [q * 0.07, LAND + 1.05, far + 0.09]);
    }
    k.rod(0.008, 0.5, S.brass, [0, LAND + 2.7, DOOR - 1.7]);
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 28, 20),
      new THREE.MeshStandardMaterial({color: '#fff3df', emissive: '#ffcf8e', emissiveIntensity: 1.6, roughness: 0.4})
    );
    globe.position.set(0, LAND + 2.36, DOOR - 1.7);
    s.add(globe);
    this.inner = halo('#ffb765', 1.5, 0.3);
    this.inner.position.copy(globe.position);
    s.add(this.inner);
    this.hallway = new THREE.PointLight('#ffc27c', 0, 7, 1.7);
    this.hallway.position.set(0, LAND + 2.1, DOOR - 1.7);
    s.add(this.hallway);
    this.globe = globe;
    const curtain = painted(256, 470, c => {
      const g = c.createLinearGradient(0, 0, 0, 470);
      g.addColorStop(0, '#8d7355');
      g.addColorStop(0.45, '#fff0d8');
      g.addColorStop(1, '#6d553c');
      c.fillStyle = g;
      c.fillRect(0, 0, 256, 470);
      for (const [a, b] of [
        [0, 78],
        [178, 256]
      ]) {
        c.fillStyle = 'rgba(52,24,12,0.72)';
        c.fillRect(a, 0, b - a, 470);
        for (let x = a; x < b; x += 11) {
          c.fillStyle = `rgba(${x % 22 ? '255,190,120' : '10,4,2'},0.16)`;
          c.fillRect(x, 0, 6, 470);
        }
      }
    });
    this.lit = [];
    for (const x of [-4.1, 4.1]) {
      k.box(1.9, 0.16, 0.36, stone, [x, 1.62, DOOR + 0.1], undefined, 0.02);
      k.box(1.9, 0.24, 0.3, stone, [x, 4.55, DOOR + 0.08], undefined, 0.02);
      for (const q of [-0.82, 0.82]) k.box(0.2, 2.8, 0.26, stone, [x + q, 3.08, DOOR + 0.06], undefined, 0.02);
      const m = new THREE.MeshBasicMaterial({color: x < 0 ? '#b06c2c' : '#131a20', map: curtain}),
        p = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.75), m);
      p.position.set(x, 3.06, DOOR + 0.03);
      s.add(p);
      this.lit.push(p);
      for (const q of [-0.375, 0, 0.375]) k.box(q ? 0.03 : 0.06, 2.75, 0.05, oak, [x + q, 3.06, DOOR + 0.06]);
      for (const y of [-0.75, 0.05, 0.75]) k.box(1.5, 0.035, 0.05, oak, [x, 3.06 + y, DOOR + 0.06]);
    }
    // steps
    for (let i = 0; i < STEPS; i++) {
      const h = LAND / STEPS,
        w = 4.6 + (STEPS - 1 - i) * 0.24,
        d = 0.72 + (STEPS - 1 - i) * 0.34;
      k.box(w, h, d, stone, [0, h * (i + 0.5), DOOR + d / 2], undefined, 0.014);
    }
    // the gate between two pillars
    const pk = new Kit(s);
    for (const x of [-1.86, 1.86]) {
      pk.box(0.56, 2.7, 0.56, brick, [x, 1.35, 3.1], undefined, 0.01);
      pk.box(0.68, 0.14, 0.68, stone, [x, 2.76, 3.1], undefined, 0.03);
      pk.box(0.52, 0.12, 0.52, stone, [x, 2.88, 3.1], undefined, 0.03);
      pk.box(0.66, 0.3, 0.66, stone, [x, 0.15, 3.1], undefined, 0.02);
    }
    for (const q of [-1, 1]) {
      pk.box(5.2, 0.9, 0.4, brick, [q * 4.75, 0.45, 3.1], undefined, 0.01);
      pk.box(5.2, 0.1, 0.5, stone, [q * 4.75, 0.95, 3.1], undefined, 0.02);
      for (let i = 0; i < 30; i++) pk.rod(0.011, 1.15, S.iron, [q * (2.25 + i * 0.165), 1.55, 3.1], undefined, 8);
      pk.box(5.1, 0.03, 0.03, S.iron, [q * 4.75, 2.0, 3.1]);
    }
    pk.done();
    this.pillars = pk.g;
    k.done();
    this.gate = prop('gate', {shine: 0.6}, parts => {
      this.leaves = Object.entries(parts)
        .filter(([n, m]) => m.isMesh && /left|right/i.test(n))
        .map(([n, m]) => ({q: /left/i.test(n) ? -1 : 1, h: hinge(m, (/left/i.test(n) ? -1 : 1) * 1.47, 0, 0)}));
      const bolt = parts.large_iron_gate_bolt, right = this.leaves.find(l => l.q === 1);
      if (bolt && right) right.h.attach(bolt);
    });
    this.gate.position.set(0, 0, 3.1);
    s.add(this.gate);
    // lanterns: one on each side of the door, one on each pillar
    this.lanterns = [];
    const lampAt = (x, y, z, k2) => {
      const h = halo('#ffb45a', 1.7 * k2, 0.42);
      h.position.set(x, y, z);
      s.add(h);
      const l = new THREE.PointLight('#ffb05a', 16 * k2, 11, 1.8);
      l.position.set(x, y, z + 0.1);
      s.add(l);
      this.lanterns.push({h, l, k: k2});
    };
    for (const x of [-1.95, 1.95]) {
      const w = prop('wall_lamp', {glass: 0.35, shine: 0.6}, (parts, q) =>
        q.traverse(m => {
          if (m.isMesh && /bulb|glass/i.test(m.material.name + m.name)) {
            m.material.emissive = new THREE.Color('#ffc070');
            m.material.emissiveIntensity = /bulb/i.test(m.material.name + m.name) ? 5 : 0.8;
            (this.bulbs = this.bulbs || []).push(m.material);
          }
        })
      );
      w.scale.setScalar(0.62);
      w.position.set(x, 2.55, DOOR + 0.02);
      s.add(w);
      lampAt(x, 3.0, DOOR + 0.55, 1);
    }
    // wet cobbles that show the lights again
    this.mirror = new THREE.WebGLRenderTarget(960, 540, {type: THREE.HalfFloatType});
    this.eye = new THREE.PerspectiveCamera();
    this.mat = new THREE.Matrix4();
    const cob = surface('cobble', [0.42, 0.42], {rough: 0.62, relief: 1.5, color: '#6d7276', shine: 0.45}),
      n = fbm(256, 5, 9, 0.55),
      pud = painted(
        256,
        256,
        c => {
          const im = c.createImageData(256, 256);
          for (let i = 0; i < 65536; i++) {
            im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 255 * smooth(0.42, 0.62, n[i]);
            im.data[i * 4 + 3] = 255;
          }
          c.putImageData(im, 0, 0);
        },
        {data: true, repeat: [1, 1]}
      );
    this.wet = {value: 1};
    cob.onBeforeCompile = q => {
      Object.assign(q.uniforms, {tMirror: {value: this.mirror.texture}, uMirror: {value: this.mat}, tPuddle: {value: pud}, uWet: this.wet});
      q.vertexShader = q.vertexShader
        .replace('void main() {', 'uniform mat4 uMirror; varying vec4 vMir; varying vec2 vFlat;\nvoid main() {')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wPos = modelMatrix * vec4(position, 1.0); vMir = uMirror * wPos; vFlat = wPos.xz;');
      q.fragmentShader = q.fragmentShader
        .replace('void main() {', 'uniform sampler2D tMirror, tPuddle; uniform float uWet; varying vec4 vMir; varying vec2 vFlat;\nvoid main() {')
        .replace(
          '#include <opaque_fragment>',
          'float pu = texture2D(tPuddle, vFlat * 0.085).r * uWet; vec3 nW = inverseTransformDirection(normal, viewMatrix); vec2 bend = nW.xz * mix(0.16, 0.012, pu); vec2 mu = vMir.xy / vMir.w + bend; vec3 mir = vec3(0.0); for (int i = -3; i <= 3; i++) mir += texture2D(tMirror, mu + vec2(0.0, float(i) * mix(0.022, 0.003, pu))).rgb; mir /= 7.0; float fr = 0.05 + 0.95 * pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 4.0); outgoingLight = outgoingLight * mix(1.0, 0.55, pu) + mir * fr * mix(0.9, 1.9, pu) * uWet;\n#include <opaque_fragment>'
        );
    };
    const ground = new THREE.PlaneGeometry(26, 20),
      gu = ground.attributes.uv;
    for (let i = 0; i < gu.count; i++) gu.setXY(i, gu.getX(i) * 26, gu.getY(i) * 20);
    this.floor = new THREE.Mesh(ground, cob);
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.position.set(0, 0, 6.6);
    this.floor.receiveShadow = true;
    s.add(this.floor);
    // rain: thin streaks that fall in a box round the camera
    const N = 1500,
      r = rng(12),
      pos = new Float32Array(N * 6),
      id = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      const a = r(),
        b = r(),
        c = r(),
        d = r();
      for (const e of [0, 1]) {
        pos[(i * 2 + e) * 3 + 1] = e;
      }
      id.set([a, b, a, b], 0);
      pos[i * 6] = a;
      pos[i * 6 + 3] = a;
      pos[i * 6 + 2] = c;
      pos[i * 6 + 5] = c;
      id[i * 2] = b;
      id[i * 2 + 1] = b;
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    rg.setAttribute('seed', new THREE.BufferAttribute(id.slice(0, N * 2), 1));
    this.rain = new THREE.LineSegments(
      rg,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {uT: {value: 0}, uC: {value: V()}, uK: {value: 1}},
        vertexShader:
          'attribute float seed; uniform float uT; uniform vec3 uC; varying float vA; void main(){ float sp = 6.5 + seed * 3.0; float y = fract(seed * 17.0 + position.x * 31.0 - uT * sp / 7.0) * 7.0; vec3 p = vec3((fract(position.x) - 0.5) * 11.0, y, (position.z - 0.5) * 11.0) + vec3(uC.x, 0.0, uC.z - 4.0); p += vec3(0.012, 1.0, 0.0) * position.y * (0.14 + seed * 0.10); vec4 v = viewMatrix * vec4(p, 1.0); float near = smoothstep(0.7, 2.2, -v.z); vec3 lampL = vec3(-1.95, 3.0, -2.6), lampR = vec3(1.95, 3.0, -2.6); float l = 1.0 / (1.0 + dot(p - lampL, p - lampL) * 0.55) + 1.0 / (1.0 + dot(p - lampR, p - lampR) * 0.55); vA = near * (0.05 + l * 0.75) * (1.0 - position.y * 0.6); gl_Position = projectionMatrix * v; }',
        fragmentShader: 'uniform float uK; varying float vA; void main(){ gl_FragColor = vec4(vec3(0.86, 0.80, 0.68) * vA * uK * 0.55, 1.0); }'
      })
    );
    this.rain.frustumCulled = false;
    s.add(this.rain);
    // for the morning: nine chairs in a row, a camera on three legs
    this.morning = new THREE.Group();
    s.add(this.morning);
    const seats = [],
      q = rng(6);
    for (let i = 0; i < 9; i++)
      seats.push(
        new THREE.Matrix4().compose(
          V((i - 4) * 0.56 + (q() - 0.5) * 0.03, 0, DOOR + 3.35 + (q() - 0.5) * 0.04),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (q() - 0.5) * 0.12, 0)),
          V(1, 1, 1)
        )
      );
    this.morning.add(many('chair', seats, {tint: '#4a3021', rough: 0.8}));
    const ck = new Kit(this.morning, {at: [2.05, 0, 2.3], turn: 0.42});
    for (const a of [0.5, 2.6, 4.7]) {
      const f = [Math.cos(a) * 0.44, 0, Math.sin(a) * 0.44];
      ck.span(0.017, [Math.cos(a) * 0.06, 1.28, Math.sin(a) * 0.06], [f[0] * 0.55, 0.62, f[2] * 0.55], S.walnut);
      ck.span(0.012, [f[0] * 0.55, 0.62, f[2] * 0.55], f, S.walnut);
      ck.ball(0.017, S.brass, [f[0] * 0.55, 0.62, f[2] * 0.55], 12);
    }
    ck.box(0.2, 0.03, 0.2, S.walnut, [0, 1.3, 0]);
    ck.box(0.3, 0.3, 0.05, S.walnut, [0, 1.48, 0.17], undefined, 0.006);
    ck.box(0.22, 0.24, 0.045, S.walnut, [0, 1.48, -0.17], undefined, 0.006);
    for (let i = 0; i < 9; i++) {
      const u = i / 8,
        w = 0.19 + u * 0.07;
      ck.box(w, w, 0.02, S.rubber, [0, 1.48, -0.14 + u * 0.28], undefined, 0.004);
    }
    ck.box(0.05, 0.02, 0.44, S.walnut, [0, 1.325, 0]);
    ck.turn(
      [
        [0, 0],
        [0.05, 0],
        [0.052, 0.006],
        [0.042, 0.01],
        [0.042, 0.06],
        [0.05, 0.064],
        [0.05, 0.09],
        [0.04, 0.09],
        [0.038, 0.07],
        [0, 0.07]
      ],
      S.brass,
      [0, 1.48, -0.19],
      [-Math.PI / 2, 0, 0],
      40
    );
    for (const [w, h, x, y] of [
      [0.27, 0.022, 0, 0.124],
      [0.27, 0.022, 0, -0.124],
      [0.022, 0.27, 0.124, 0],
      [0.022, 0.27, -0.124, 0]
    ])
      ck.box(w, h, 0.016, S.mahogany, [x, 1.48 + y, 0.2], undefined, 0.003);
    for (const x of [-0.156, 0.156])
      for (const y of [1.39, 1.57])
        ck.turn(
          [
            [0, 0],
            [0.011, 0],
            [0.011, 0.005],
            [0.006, 0.008],
            [0, 0.008]
          ],
          S.brass,
          [x, y, 0.17],
          [0, 0, x < 0 ? Math.PI / 2 : -Math.PI / 2],
          18
        );
    // on the ground glass at the back stands what the lens sees, upside down and the wrong way round
    this.plateAt = ck.g;
    // it has the same make as the big picture, so that the graphics card needs no new programs for it
    this.exposed = new THREE.WebGLRenderTarget(512, 512, {type: THREE.HalfFloatType, samples: 4});
    const ground2 = new THREE.PlaneGeometry(0.228, 0.228),
      pu = ground2.attributes.uv;
    for (let i = 0; i < pu.count; i++) pu.setXY(i, 1 - pu.getX(i), 1 - pu.getY(i));
    this.pane = new THREE.Mesh(ground2, new THREE.MeshBasicMaterial({map: this.exposed.texture, color: '#d8d2c0'}));
    this.pane.position.set(0, 1.48, 0.1965);
    ck.g.add(this.pane);
    this.taken = false;
    ck.done();
    this.morning.visible = false;
    // light
    this.sky = new THREE.HemisphereLight('#5d7a94', '#241a12', 0.62);
    s.add(this.sky);
    this.moon = new THREE.DirectionalLight('#8fb0cc', 0.8);
    this.moon.position.set(-5, 9, 7);
    this.moon.castShadow = true;
    this.moon.shadow.mapSize.set(2048, 2048);
    const sc = this.moon.shadow.camera;
    sc.left = -7;
    sc.right = 7;
    sc.top = 7;
    sc.bottom = -5;
    sc.far = 26;
    this.moon.shadow.bias = -0.0006;
    this.moon.shadow.normalBias = 0.03;
    s.add(this.moon);
    this.spill = new THREE.SpotLight('#ffbb6a', 0, 14, 0.56, 0.5, 1.4);
    this.spill.position.set(0, LAND + 2.2, DOOR - 1.7);
    this.spill.target.position.set(0, 0, 1.4);
    this.spill.castShadow = true;
    this.spill.shadow.mapSize.set(1024, 1024);
    this.spill.shadow.bias = -0.0005;
    this.spill.shadow.normalBias = 0.02;
    this.spill.shadow.camera.near = 0.4;
    s.add(this.spill, this.spill.target);
    this.views.street = {pos: V(-0.9, 1.5, 12.0), tgt: V(0, 1.25, 0), fit: [8.2, 6.6]};
    this.views.gate = {pos: V(-0.35, 1.5, 8.6), tgt: V(0, 1.55, 0), fit: [5.8, 4.9]};
    this.views.steps = {pos: V(0.02, 1.62, 2.3), tgt: V(0, 2.05, DOOR), fit: [4.2, 3.3]};
    this.views.door = {pos: V(0, LAND + 1.46, DOOR + 1.0), tgt: V(0, LAND + 1.42, DOOR - 1.2), fit: [1.9, 1.4]};
    this.views.morning = {pos: V(1.0, 1.65, 7.2), tgt: V(0.35, 1.4, DOOR + 2.4), fit: [7.0, 4.1]};
    this.views.last = {pos: V(2.35, 1.72, 5.2), tgt: V(0.1, 0.95, DOOR + 2.6), fit: [4.6, 2.9]};
  }
  setDay(k) {
    this.day = k;
    this.morning.visible = k > 0.5;
    const s = this.scene;
    s.background.set(k > 0.5 ? '#b9c3c6' : '#070c12');
    s.fog.color.copy(s.background);
    s.fog.density = k > 0.5 ? 0.026 : 0.035;
    this.sky.color.set(k > 0.5 ? '#bcd0e0' : '#5d7a94');
    this.sky.groundColor.set(k > 0.5 ? '#8c8374' : '#241a12');
    this.sky.intensity = k > 0.5 ? 1.5 : 0.62;
    this.gate.visible = this.pillars.visible = k < 0.5;
    this.moon.color.set(k > 0.5 ? '#ffd39a' : '#8fb0cc');
    this.moon.intensity = k > 0.5 ? 8.2 : 0.8;
    this.moon.position.set(...(k > 0.5 ? [-7, 3.5, 8] : [-5, 9, 7]));
    this.lit[0].material.color.set(k > 0.5 ? '#39464c' : '#c07f38');
    this.lit[1].material.color.set(k > 0.5 ? '#39464c' : '#131a20');
    this.glow.color.set(k > 0.5 ? '#4a5559' : '#ffb866');
    this.rain.visible = k < 0.5;
    this.wet.value = k > 0.5 ? 0.55 : 1;
    for (const l of this.lanterns) l.h.visible = k < 0.5;
    (this.bulbs || []).forEach(m => {
      m.emissiveIntensity = k > 0.5 ? 0 : m.emissiveIntensity || 1;
    });
    this.gates.x = this.door.x = k > 0.5 ? 1 : 0;
  }
  expose() {
    // once, on the first picture of the morning, which nobody sees because it is still dark
    if (this.taken || this.day < 0.5) return;
    this.taken = true;
    const c = new THREE.PerspectiveCamera(50, 1, 0.3, 40),
      r = this.renderer,
      t = r.getRenderTarget(),
      g = this.plateAt;
    g.updateMatrixWorld(true);
    c.position.copy(g.localToWorld(V(0, 1.48, -0.3)));
    c.lookAt(g.localToWorld(V(0, 1.25, -5)));
    c.updateMatrixWorld();
    this.rain.visible = false;
    r.setRenderTarget(this.exposed);
    r.clear();
    r.render(this.scene, c);
    r.setRenderTarget(t);
  }
  reflect(cam) {
    // the scene once more, upside down, for the wet stones
    const e = this.eye;
    e.copy(cam, false);
    e.position.y *= -1;
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion),
      u = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    f.y *= -1;
    u.y *= -1;
    e.up.copy(u).negate();
    e.lookAt(e.position.clone().add(f));
    e.up.set(0, 1, 0);
    e.projectionMatrix.copy(cam.projectionMatrix);
    e.updateMatrixWorld();
    e.matrixWorldInverse.copy(e.matrixWorld).invert();
    this.mat.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(e.projectionMatrix).multiply(e.matrixWorldInverse);
    const r = this.renderer,
      t = r.getRenderTarget(),
      tm = r.toneMapping,
      a = r.shadowMap.autoUpdate;
    this.floor.visible = this.rain.visible = false;
    r.toneMapping = THREE.NoToneMapping;
    r.shadowMap.autoUpdate = false;
    r.setRenderTarget(this.mirror);
    r.clear();
    r.render(this.scene, e);
    r.setRenderTarget(t);
    r.toneMapping = tm;
    r.shadowMap.autoUpdate = a;
    this.floor.visible = true;
    this.rain.visible = this.day < 0.5;
  }
  update(t, dt, s) {
    const gate = this.gates.step(s.gate || this.day > 0.5 ? 1 : 0, dt),
      open = this.door.step(s.door ? 1 : 0, dt);
    for (const l of this.leaves || []) l.h.rotation.y = -l.q * gate * 1.38;
    this.leafL.rotation.y = open * 1.35;
    this.leafR.rotation.y = -open * 1.35;
    const lit = this.day > 0.5 ? 0.25 : 1;
    this.inner.material.opacity = 0.3 * lit;
    this.globe.material.emissiveIntensity = 1.6 * lit;
    this.hallway.intensity = open > 0.01 ? 9 * lit : 0;
    this.spill.intensity = Math.min(1, Math.max(0, open) * 3) * 60 * (1 - this.day);
    this.rain.material.uniforms.uT.value = t;
    for (const [i, l] of this.lanterns.entries()) {
      const f = 0.95 + 0.05 * Math.sin(t * 7.3 + i * 4) * Math.sin(t * 2.1 + i);
      l.l.intensity = this.day > 0.5 ? 0 : 16 * l.k * f;
      l.h.material.opacity = 0.42 * f;
    }
    return this.gates.moves || this.door.moves;
  }
}
