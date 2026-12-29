// The street outside on a wet October night: the gate, the steps and the door, and above them the gable with the lit window of the workshop.
import * as THREE from 'three';
import {V, painted, fbm, rng, smooth, clamp01, Swing} from './core.js';
import {Kit, stock, halo, plate} from './kit.js';
import {prop, surface, hinge} from './models.js';

const DOOR = -3.2,
  LAND = 0.96,
  STEPS = 6; // the wall of the building, the height of its threshold, how many steps lead up
// The gable: half its width, where it begins, and its steps. The window of the workshop: half its width, sill, spring and crown of the arch
const GABLE = {w: 4.3, y: 8.3, n: 5, in: 0.72, up: 0.58, top: 0.36},
  WIN = {w: 1.62, y0: 5.95, y1: 8.2, y2: 8.62};
WIN.r = (WIN.w ** 2 + (WIN.y2 - WIN.y1) ** 2) / (2 * (WIN.y2 - WIN.y1));
WIN.c = WIN.y2 - WIN.r;
WIN.a = Math.atan2(WIN.y1 - WIN.c, WIN.w);
export class Outside {
  constructor(renderer) {
    this.renderer = renderer;
    const s = (this.scene = new THREE.Scene()),
      S = stock();
    s.background = new THREE.Color('#070c12');
    s.fog = new THREE.FogExp2('#0a1118', 0.03);
    this.views = {};
    this.door = new Swing(3.4, 0.95);
    this.gates = new Swing(2.4, 0.7);
    this.pins = {};
    const brick = surface('brick', [0.9, 0.9], {rough: 0.9, relief: 1.1, color: '#a08a7c', shine: 0.4}),
      stone = surface('stone', [0.42, 0.42], {rough: 0.72, relief: 0.8, color: '#b9b4a8', shine: 0.5}),
      oak = S.mahogany,
      k = new Kit(s);
    // the building: brick with a stone foot, a stone doorway, and in the middle a gable with steps that carries the workshop
    this.front(s, k, brick, stone);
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
      boards = surface('boards', [0.4, 0.4], {rough: 0.62, relief: 0.6, color: '#a98d72', shine: 0.5}),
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
    // tall windows on both floors, all of them dark. Whoever still works in this house works upstairs
    const dark = new THREE.MeshBasicMaterial({color: '#131a20', map: curtain});
    for (const [x, y, w, h] of [
      [-4.1, 3.06, 1.5, 2.75],
      [4.1, 3.06, 1.5, 2.75],
      [-7.7, 3.06, 1.5, 2.75],
      [7.7, 3.06, 1.5, 2.75],
      [-6.1, 6.75, 1.2, 1.9],
      [6.1, 6.75, 1.2, 1.9],
      [-9.0, 6.75, 1.2, 1.9],
      [9.0, 6.75, 1.2, 1.9]
    ]) {
      k.box(w + 0.4, 0.16, 0.36, stone, [x, y - h / 2 - 0.065, DOOR + 0.1], undefined, 0.02);
      k.box(w + 0.4, 0.24, 0.3, stone, [x, y + h / 2 + 0.115, DOOR + 0.08], undefined, 0.02);
      for (const q of [-1, 1]) k.box(0.2, h + 0.05, 0.26, stone, [x + q * (w / 2 + 0.07), y + 0.02, DOOR + 0.06], undefined, 0.02);
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), dark);
      p.position.set(x, y, DOOR + 0.03);
      s.add(p);
      for (const q of [-0.25, 0, 0.25]) k.box(q ? 0.03 : 0.06, h, 0.05, oak, [x + q * w, y, DOOR + 0.06]);
      for (const q of [-0.27, 0.02, 0.27]) k.box(w, 0.035, 0.05, oak, [x, y + q * h, DOOR + 0.06]);
    }
    this.workshop(s, S, k, stone, plain);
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
      // the bolt belongs to the right leaf and swings with it
      const bolt = Object.entries(parts).find(([n, m]) => m.isMesh && /bolt/i.test(n)),
        right = this.leaves.find(l => l.q > 0);
      if (bolt && right) right.h.attach(bolt[1]);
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
    // a lamp on a post beside the steps
    const post = prop('street_lamp', {glass: 0.4, shine: 0.6}, (parts, q) =>
      q.traverse(m => {
        if (m.isMesh && /glass/i.test(m.material.name)) {
          m.material.emissive = new THREE.Color('#ffc070');
          m.material.emissiveIntensity = 1.4;
        }
      })
    );
    post.position.set(-2.62, 0, -0.3);
    post.rotation.y = 0.5;
    s.add(post);
    lampAt(-2.62, 3.42, -0.4, 0.8);
    // the sky over the town: low cloud that takes a little light from the streets
    const high = fbm(256, 6, 23, 0.56),
      sky = new THREE.Mesh(
        new THREE.PlaneGeometry(130, 65),
        new THREE.MeshBasicMaterial({
          fog: false,
          map: painted(512, 256, c => {
            const im = c.createImageData(512, 256);
            for (let y = 0; y < 256; y++)
              for (let x = 0; x < 512; x++) {
                const i = (y * 512 + x) * 4,
                  q = smooth(0.36, 0.72, high[((y * 2) & 255) * 256 + ((x + ((y * 0.35) | 0)) & 255)]),
                  low = smooth(40, 256, y),
                  g = 0.15 + 0.26 * q + low * 0.14;
                im.data[i] = 255 * g * (0.62 + low * 0.35);
                im.data[i + 1] = 255 * g * 0.86;
                im.data[i + 2] = 255 * g * (1.12 - low * 0.22);
                im.data[i + 3] = 255;
              }
            c.putImageData(im, 0, 0);
          })
        })
      );
    sky.position.set(0, 24, -28);
    s.add(sky);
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
    const N = 2400,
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
          'attribute float seed; uniform float uT; uniform vec3 uC; varying float vA; void main(){ float sp = 6.5 + seed * 3.0; float y = fract(seed * 17.0 + position.x * 31.0 - uT * sp / 11.0) * 11.0; vec3 p = vec3((fract(position.x) - 0.5) * 11.0, y, (position.z - 0.5) * 11.0) + vec3(uC.x, 0.0, uC.z - 4.0); p += vec3(0.012, 1.0, 0.0) * position.y * (0.14 + seed * 0.10); vec4 v = viewMatrix * vec4(p, 1.0); float near = smoothstep(0.7, 2.2, -v.z); vec3 lampL = vec3(-1.95, 3.0, -2.6), lampR = vec3(1.95, 3.0, -2.6); vec3 lampU = vec3(p.x * 0.6, 7.3, -2.4), lampY = vec3(-2.62, 3.5, -0.3); float l = 1.0 / (1.0 + dot(p - lampL, p - lampL) * 0.55) + 1.0 / (1.0 + dot(p - lampR, p - lampR) * 0.55) + 0.8 / (1.0 + dot(p - lampU, p - lampU) * 0.3) + 0.9 / (1.0 + dot(p - lampY, p - lampY) * 0.5); vA = near * (0.05 + l * 0.75) * (1.0 - position.y * 0.6); gl_Position = projectionMatrix * v; }',
        fragmentShader: 'uniform float uK; varying float vA; void main(){ gl_FragColor = vec4(vec3(0.86, 0.80, 0.68) * vA * uK * 0.55, 1.0); }'
      })
    );
    this.rain.frustumCulled = false;
    s.add(this.rain);
    // light
    this.sky = new THREE.HemisphereLight('#5d7a94', '#241a12', 0.62);
    s.add(this.sky);
    this.moon = new THREE.DirectionalLight('#8fb0cc', 1.25);
    this.moon.position.set(-5, 9, 7);
    this.moon.castShadow = true;
    this.moon.shadow.mapSize.set(2048, 2048);
    const sc = this.moon.shadow.camera;
    sc.left = -10;
    sc.right = 10;
    sc.top = 12;
    sc.bottom = -6;
    sc.far = 30;
    this.moon.shadow.bias = -0.0006;
    this.moon.shadow.normalBias = 0.04;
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
    this.views.street = {pos: V(1.7, 1.2, 10.8), tgt: V(-0.35, 5.7, DOOR), fit: [9.8, 12.4]};
    this.views.gate = {pos: V(-0.35, 1.5, 8.6), tgt: V(0, 1.55, 0), fit: [5.8, 4.9]};
    this.views.steps = {pos: V(0.02, 1.62, 2.3), tgt: V(0, 2.05, DOOR), fit: [4.2, 3.3]};
    this.views.door = {pos: V(0, LAND + 1.46, DOOR + 1.0), tgt: V(0, LAND + 1.42, DOOR - 1.2), fit: [1.9, 1.4]};
  }
  // The whole front is one sheet of brick with two holes in it, one for the door and one for the workshop's window. Its upper edge is the gable
  front(s, k, brick, stone) {
    const edge = [[-15, 0], [15, 0], [15, GABLE.y], [GABLE.w, GABLE.y]],
      left = [];
    let x = GABLE.w,
      y = GABLE.y;
    for (let i = 0; i < GABLE.n; i++) {
      y += GABLE.up;
      edge.push([x, y]);
      k.box(GABLE.in + 0.16, 0.09, 0.5, stone, [x - GABLE.in / 2 + 0.04, y + 0.04, DOOR - 0.06], undefined, 0.02);
      k.box(GABLE.in + 0.16, 0.09, 0.5, stone, [-(x - GABLE.in / 2 + 0.04), y + 0.04, DOOR - 0.06], undefined, 0.02);
      x -= GABLE.in;
      edge.push([x, y]);
    }
    y += GABLE.top;
    edge.push([x, y]);
    for (const [a, b] of edge.slice(3)) left.unshift([-a, b]);
    const shape = new THREE.Shape([...edge, ...left, [-15, GABLE.y]].map(([a, b]) => new THREE.Vector2(a, b))),
      door = new THREE.Path([[-1.25, 0.01], [1.25, 0.01], [1.25, 4.26], [-1.25, 4.26]].map(([a, b]) => new THREE.Vector2(a, b))),
      light = new THREE.Path();
    light.moveTo(-WIN.w, WIN.y0);
    light.lineTo(WIN.w, WIN.y0);
    light.lineTo(WIN.w, WIN.y1);
    light.absarc(0, WIN.c, WIN.r, WIN.a, Math.PI - WIN.a, false);
    light.closePath();
    shape.holes.push(door, light);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape, 20), brick);
    m.position.z = DOOR;
    m.receiveShadow = true;
    s.add(m);
    // on the top a stone foot with a ball, and iron ties in the brick beside the window
    k.box(2 * x + 0.24, 0.1, 0.56, stone, [0, y + 0.05, DOOR - 0.06], undefined, 0.02);
    k.turn([[0, 0], [0.2, 0], [0.2, 0.06], [0.1, 0.12], [0.08, 0.2], [0.16, 0.28], [0.21, 0.4], [0.17, 0.54], [0.07, 0.62], [0, 0.63]], stone, [0, y + 0.1, DOOR - 0.06], undefined, 28);
    const iron = stock().iron;
    for (const q of [-1, 1])
      for (const h of [6.2, 7.9]) {
        k.box(0.05, 0.62, 0.035, iron, [q * 2.55, h, DOOR + 0.03], [0, 0, q * 0.5], 0.008);
        k.box(0.05, 0.62, 0.035, iron, [q * 2.55, h, DOOR + 0.045], [0, 0, -q * 0.5], 0.008);
        k.ball(0.045, iron, [q * 2.55, h, DOOR + 0.06], 14);
      }
    // a string course, the eaves with gutter and pipe, slates and chimneys
    k.box(30, 0.16, 0.34, stone, [0, 5.2, DOOR + 0.06], undefined, 0.02);
    k.box(30, 0.07, 0.42, stone, [0, 5.31, DOOR + 0.07], undefined, 0.02);
    const slates = surface('slates', [0.42, 0.42], {rough: 0.5, relief: 1.3, color: '#8d99a6', shine: 0.7}),
      steep = 0.86;
    for (const q of [-1, 1]) {
      // behind the steps of the gable the slates go on
      const inner = 0.9,
        w = 15 - inner,
        at = q * (inner + w / 2),
        long = 6.4,
        g = new THREE.PlaneGeometry(w, long),
        u = g.attributes.uv;
      for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w, u.getY(i) * long);
      const roof = new THREE.Mesh(g, slates);
      roof.rotation.x = -(Math.PI / 2 - steep);
      roof.position.set(at, GABLE.y + 0.12 + (Math.sin(steep) * long) / 2, DOOR - 0.35 - (Math.cos(steep) * long) / 2);
      roof.receiveShadow = true;
      s.add(roof);
      k.box(15 - GABLE.w, 0.2, 0.6, stone, [q * (GABLE.w + (15 - GABLE.w) / 2), GABLE.y - 0.04, DOOR + 0.05], undefined, 0.03);
      k.span(0.065, [q * GABLE.w, GABLE.y + 0.12, DOOR + 0.36], [q * 15, GABLE.y + 0.12, DOOR + 0.36], iron);
      k.rod(0.05, GABLE.y - 0.3, iron, [q * 4.98, GABLE.y / 2 - 0.1, DOOR + 0.12], undefined, 14);
      for (const h of [1.4, 3.6, 5.8, 7.6]) k.box(0.17, 0.05, 0.12, iron, [q * 4.98, h, DOOR + 0.08], undefined, 0.01);
      const cx = q * (q < 0 ? 6.3 : 7.4),
        cy = q < 0 ? 12.1 : 11.7;
      k.box(1.15, 3.2, 0.7, brick, [cx, cy - 0.6, DOOR - 2.3], undefined, 0.01);
      k.box(1.35, 0.14, 0.88, stone, [cx, cy + 1.02, DOOR - 2.3], undefined, 0.02);
      for (const c of [-0.36, 0, 0.36]) k.turn([[0.1, 0], [0.125, 0.02], [0.11, 0.06], [0.095, 0.38], [0.115, 0.42], [0.115, 0.46], [0.08, 0.46]], stone, [cx + c, cy + 1.09, DOOR - 2.3], undefined, 18);
    }
  }
  // The lit window under the roof. There is a room behind the glass, so that it moves as one walks past, and on the sill stand her lantern and an empty frame
  workshop(s, S, k, stone, plain) {
    const {w, y0, y1, r, c, a} = WIN,
      oak = S.mahogany,
      z = DOOR;
    // stone round the window: a deep sill on three feet, two sides and an arch of thirteen stones
    k.box(2 * w + 0.7, 0.17, 0.52, stone, [0, y0 - 0.085, z + 0.13], undefined, 0.02);
    for (const x of [-w, 0, w]) k.box(0.2, 0.24, 0.26, stone, [x, y0 - 0.28, z + 0.12], undefined, 0.03);
    for (const q of [-1, 1]) {
      k.box(0.26, y1 - y0 + 0.02, 0.32, stone, [q * (w + 0.13), (y0 + y1) / 2, z + 0.02], undefined, 0.02);
      for (const h of [0.35, 1.1, 1.85]) k.box(0.4, 0.3, 0.33, stone, [q * (w + 0.2), y0 + h, z + 0.025], undefined, 0.02);
    }
    const n = 13;
    for (let i = 0; i < n; i++) {
      const t = a + ((Math.PI - 2 * a) * (i + 0.5)) / n,
        tall = i === 6 ? 0.46 : 0.3;
      k.box(((Math.PI - 2 * a) * (r + 0.15)) / n - 0.008, tall, 0.34, stone, [Math.cos(t) * (r + tall / 2), c + Math.sin(t) * (r + tall / 2), z + (i === 6 ? 0.05 : 0.02)], [0, 0, t - Math.PI / 2], 0.012);
    }
    // the frame: two posts, thin bars between them, and a rail where the arch begins
    const crown = x => c + Math.sqrt(r * r - x * x);
    for (const x of [-w + 0.035, -0.55, 0.55, w - 0.035]) k.box(0.07, crown(x) - y0, 0.09, oak, [x, (crown(x) + y0) / 2, z - 0.08]);
    for (const x of [-1.085, 0, 1.085]) k.box(0.03, crown(x) - y0, 0.05, oak, [x, (crown(x) + y0) / 2, z - 0.08]);
    k.box(2 * w, 0.07, 0.09, oak, [0, y0 + 0.035, z - 0.08]);
    k.box(2 * w, 0.06, 0.08, oak, [0, y0 + 1.62, z - 0.08]);
    for (const h of [0.56, 1.09, 2.13]) k.box(2 * w, 0.028, 0.05, oak, [0, y0 + h, z - 0.08]);
    // the room: plaster, rafters and two hanging bulbs
    const back = z - 3.1,
      warm = (gw, gh, at, rot) => {
        const g = new THREE.PlaneGeometry(gw, gh),
          u = g.attributes.uv;
        for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * gw, u.getY(i) * gh);
        const m = new THREE.Mesh(g, plain);
        m.position.set(...at);
        m.rotation.set(...rot);
        s.add(m);
      };
    warm(7, 4.4, [0, y0 + 1.5, back], [0, 0, 0]);
    for (const q of [-1, 1]) {
      warm(3.0, 4.4, [q * 3.1, y0 + 1.5, z - 1.7], [0, -q * 1.45, 0]);
      warm(4.2, 3.2, [q * 1.86, y0 + 2.98, z - 1.76], [Math.PI / 2, -q * 0.42, 0]);
    }
    for (const d of [0.5, 1.35, 2.2, 3.0]) for (const q of [-1, 1]) k.box(3.9, 0.17, 0.12, oak, [q * 1.8, y0 + 2.9, z - d], [0, 0, -q * 0.42], 0.01);
    k.box(6.4, 0.2, 0.16, oak, [0, y0 + 2.25, z - 2.2], undefined, 0.01);
    k.box(0.14, 1.2, 0.14, oak, [0, y0 + 2.95, z - 2.2], undefined, 0.01);
    this.upper = [];
    for (const [x, y, d] of [
      [-0.72, y0 + 1.83, 1.3],
      [1.02, y0 + 1.95, 2.0]
    ]) {
      k.rod(0.007, 1.2, S.ebonite, [x, y + 0.72, z - d], undefined, 8);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), new THREE.MeshStandardMaterial({color: '#fff3df', emissive: '#ffd08c', emissiveIntensity: 5, roughness: 0.4}));
      b.position.set(x, y, z - d);
      s.add(b);
      const h = halo('#ffb765', 1.5, 0.5);
      h.position.copy(b.position);
      s.add(h);
      this.upper.push(h);
    }
    this.lamp = new THREE.PointLight('#ffb866', 26, 9, 1.5);
    this.lamp.position.set(0.1, y0 + 1.75, z - 1.3);
    s.add(this.lamp);
    // the bench at the window with the lantern, the empty frame and books
    k.box(3.1, 0.06, 0.7, oak, [0, y0 + 0.02, z - 0.55], undefined, 0.01);
    const t = new Kit(s, {at: [0, y0 + 0.05, z - 0.42]}),
      tin = S.ebonite;
    t.box(0.42, 0.44, 0.34, tin, [-0.98, 0.26, 0], undefined, 0.012);
    t.box(0.48, 0.035, 0.4, tin, [-0.98, 0.02, 0], undefined, 0.01);
    t.box(0.46, 0.03, 0.38, tin, [-0.98, 0.495, 0], undefined, 0.01);
    t.turn([[0.1, 0], [0.1, 0.12], [0.135, 0.12], [0.135, 0.15], [0.085, 0.19], [0.085, 0.25], [0.12, 0.27], [0, 0.31]], tin, [-0.98, 0.5, 0], undefined, 28);
    t.turn([[0.12, 0], [0.13, 0.01], [0.1, 0.03], [0.1, 0.13], [0.125, 0.14], [0.125, 0.18], [0.1, 0.18]], S.brass, [-0.77, 0.27, 0], [0, 0, -Math.PI / 2], 32);
    t.ring(0.235, 0.02, S.brass, [0.12, 0.44, 0], undefined, 48);
    t.rod(0.014, 0.2, S.brass, [0.12, 0.11, 0]);
    t.turn([[0, 0], [0.13, 0], [0.12, 0.02], [0.03, 0.045], [0.018, 0.07], [0, 0.07]], S.brass, [0.12, 0, 0], undefined, 28);
    for (const [i, b] of [0.05, 0.034, 0.042].entries()) t.box(0.3 - i * 0.02, b, 0.21, oak, [0.92, 0.025 + [0, 0.043, 0.082][i], 0], [0, i * 0.12, 0], 0.004);
    t.done();
    // a beam with a hook in the gable. By this everything too big for the stairs came up, her cabinet too
    // the lamp in the room would shine on it through the wall, so it has a colour of its own
    const hoist = new THREE.MeshBasicMaterial({color: '#1a110b'});
    k.box(0.16, 0.2, 1.3, hoist, [0, 9.42, z + 0.5], undefined, 0.012);
    k.span(0.022, [0, 9.3, z + 0.35], [0, 9.02, z + 0.02], hoist);
    k.ring(0.075, 0.016, hoist, [0, 9.24, z + 1.02], [0, Math.PI / 2, 0], 28);
    k.bend([[0, 9.17, z + 1.02], [0, 9.05, z + 1.02], [0, 8.97, z + 1.05], [0, 8.92, z + 1.0], [0, 8.97, z + 0.95]], 0.013, hoist, 24, 8);
    k.ring(0.36, 0.055, stone, [0, 10.3, z + 0.02], undefined, 40);
    const eye = new THREE.Mesh(new THREE.CircleGeometry(0.34, 32), new THREE.MeshBasicMaterial({color: '#0d1318'}));
    eye.position.set(0, 10.3, z + 0.02);
    s.add(eye);
    for (const q of [0, Math.PI / 2]) k.box(0.68, 0.03, 0.03, oak, [0, 10.3, z + 0.03], [0, 0, q]);
    // the glass itself, and the breath of light in the rain before it
    const pane = new THREE.Mesh(
      new THREE.PlaneGeometry(2 * w, y1 - y0 + 0.4),
      new THREE.MeshStandardMaterial({color: '#0c1116', transparent: true, opacity: 0.12, roughness: 0.12, metalness: 0, envMapIntensity: 0.6, depthWrite: false})
    );
    pane.position.set(0, (y0 + y1) / 2 + 0.2, z - 0.1);
    s.add(pane);
    const haze = halo('#ffae55', 7.2, 0.2);
    haze.position.set(0, y0 + 1.35, z + 0.5);
    s.add(haze);
    this.upper.push(haze);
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
    this.floor.visible = this.rain.visible = true;
  }
  update(t, dt, s) {
    // whoever has asked for less motion does not see the move, only its end
    if (dt >= 5)
      for (const [q, on] of [
        [this.gates, s.gate],
        [this.door, s.door]
      ])
        Object.assign(q, {x: on ? 1 : 0, v: 0});
    const gate = this.gates.step(s.gate ? 1 : 0, dt),
      open = this.door.step(s.door ? 1 : 0, dt);
    for (const l of this.leaves || []) l.h.rotation.y = -l.q * gate * 1.38;
    this.leafL.rotation.y = open * 1.35;
    this.leafR.rotation.y = -open * 1.35;
    this.hallway.intensity = open > 0.01 ? 6 : 0;
    this.spill.intensity = clamp01(open * 3) * 60;
    this.rain.material.uniforms.uT.value = t;
    for (const [i, l] of this.lanterns.entries()) {
      const f = 0.95 + 0.05 * Math.sin(t * 7.3 + i * 4) * Math.sin(t * 2.1 + i);
      l.l.intensity = 16 * l.k * f;
      l.h.material.opacity = 0.42 * f;
    }
    return this.gates.moves || this.door.moves;
  }
}
