// A platform in the rain at a quarter to eleven, and the night train that takes Theo Maes to his daughter. Drawn for this film.
import * as THREE from 'three';
import {V, mix, smooth, clamp01, painted, fbm, rng, envFromPanels} from './look.js';
import {Kit, stock, halo} from '../../../games/cabinet-of-light/art3d/src/kit.js';
import {surface} from '../../../games/cabinet-of-light/art3d/src/models.js';

const EDGE = 1.25, // where the platform ends
  MID = 2.95, // the middle of the track
  RAIL = -0.92, // the top of the rails, seen from the platform
  LONG = 21.4,
  STEP = 22.3; // a coach, and a coach with the gap behind it

// Behind every window lies a small room with a lamp in its ceiling. The depth of it is worked out for each point of the glass.
const ROOM = {
  uniforms: {uEye: {value: V()}, uFog: {value: 0}},
  vertexShader: 'varying vec3 vL, vW; varying vec2 vUv; void main(){ vUv = uv; vL = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: /* glsl */ `
    uniform vec3 uEye; uniform float uFog; varying vec3 vL, vW; varying vec2 vUv;
    float h(float n){ return fract(sin(n * 91.7) * 4375.5); }
    void main(){
      vec3 d = vW - uEye; float far = length(d); d /= far;
      float cell = floor(vL.z / 1.9), z0 = (cell + 0.5) * 1.9; vec3 p = vec3(0.0, vL.y - 1.66, vL.z - z0);
      float tb = 1.7 / max(d.x, 1e-3), tz = ((d.z > 0.0 ? 0.95 : -0.95) - p.z) / d.z, ty = ((d.y > 0.0 ? 0.92 : -1.0) - p.y) / d.y; float t = min(tb, min(tz, ty)); vec3 q = p + d * t;
      vec3 wood = vec3(0.42, 0.21, 0.10) * (0.86 + 0.14 * sin(q.z * 60.0 + sin(q.y * 7.0))), c = wood;
      if (t == ty) c = d.y > 0.0 ? vec3(0.86, 0.76, 0.58) : vec3(0.12, 0.05, 0.04);
      else if (t == tz) c = q.y < -0.18 ? vec3(0.36, 0.08, 0.07) : wood * 1.1;
      else { float pan = smoothstep(0.02, 0.0, abs(abs(q.z) - 0.62)) + smoothstep(0.02, 0.0, abs(q.y - 0.42)) + smoothstep(0.02, 0.0, abs(q.y + 0.2)); c = mix(wood, wood * 0.45, clamp(pan, 0.0, 1.0)); if (q.y < -0.3) c = vec3(0.36, 0.08, 0.07); }
      vec3 lamp = vec3(0.85, 0.80, 0.0); float l = 1.0 / (0.35 + dot(q - lamp, q - lamp) * 1.1); c *= vec3(1.0, 0.72, 0.42) * l * 2.6; c += vec3(1.0, 0.75, 0.42) * smoothstep(0.17, 0.05, length(q - lamp)) * 5.0;
      float dim = 0.55 + 0.6 * h(cell + 3.0); if (h(cell + 11.0) < 0.2) dim = 0.10; c *= dim;
      // curtains drawn back at both sides, and a little table lamp
      float u = abs(vUv.x - 0.5) * 2.0, fold = 0.75 + 0.25 * sin(vUv.x * 95.0), edge = 0.60 + 0.16 * vUv.y * vUv.y; c = mix(c, vec3(0.40, 0.23, 0.10) * fold * (0.55 + 0.5 * vUv.y) * dim, smoothstep(edge, edge + 0.05, u));
      float shade = smoothstep(0.02, 0.0, abs(vUv.x - 0.5) - 0.055 - (0.30 - vUv.y) * 0.32) * step(0.16, vUv.y) * step(vUv.y, 0.30); c += vec3(1.0, 0.55, 0.22) * shade * 2.2 * dim;
      c *= 1.0 - 0.55 * smoothstep(0.9, 1.0, u); float f = exp(-far * far * uFog * uFog); gl_FragColor = vec4(c * 1.25 * f, 1.0);
    }`
};

export class Train {
  constructor(renderer) {
    this.r = renderer;
    const s = (this.scene = new THREE.Scene()),
      S = stock();
    s.background = new THREE.Color('#060a10');
    s.fog = new THREE.FogExp2('#080d14', 0.021);
    s.environment = envFromPanels(renderer, {
      background: 0x020304,
      room: 0x070a0e,
      panels: [
        {color: '#FFB765', intensity: 5, pos: [-3, 3.4, 5], size: [0.8, 0.8]},
        {color: '#FFB765', intensity: 5, pos: [-3, 3.4, -5], size: [0.8, 0.8]},
        {color: '#7F9BB4', intensity: 0.5, pos: [0, 7, 0], size: [14, 14]},
        {color: '#FFB765', intensity: 1.2, pos: [-7, 1.2, 0], size: [10, 0.6]}
      ]
    });
    s.environmentIntensity = 0.7;
    this.ground();
    this.posts(S);
    this.behind(S);
    this.coaches(S);
    this.steam();
    this.rain();
    s.add(new THREE.HemisphereLight('#5d7a94', '#1a1512', 0.42));
    const m = new THREE.DirectionalLight('#8fb0cc', 0.5);
    m.position.set(-6, 9, 4);
    s.add(m);
  }
  // ---------- the wet platform, and the track beyond its edge ----------
  ground() {
    const s = this.scene,
      S = stock();
    this.mirror = new THREE.WebGLRenderTarget(1920, 1080, {type: THREE.HalfFloatType});
    this.eye = new THREE.PerspectiveCamera();
    this.mat = new THREE.Matrix4();
    const stone = surface('stone', [0.5, 0.5], {rough: 0.5, relief: 0.9, color: '#5f6468', shine: 0.35}),
      n = fbm(256, 5, 31, 0.55),
      pud = painted(
        256,
        256,
        c => {
          const im = c.createImageData(256, 256);
          for (let i = 0; i < 65536; i++) {
            im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 255 * smooth(0.4, 0.6, n[i]);
            im.data[i * 4 + 3] = 255;
          }
          c.putImageData(im, 0, 0);
        },
        {data: true, repeat: [1, 1]}
      );
    stone.onBeforeCompile = q => {
      Object.assign(q.uniforms, {tMirror: {value: this.mirror.texture}, uMirror: {value: this.mat}, tPuddle: {value: pud}});
      q.vertexShader = q.vertexShader
        .replace('void main() {', 'uniform mat4 uMirror; varying vec4 vMir; varying vec2 vFlat;\nvoid main() {')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wPos = modelMatrix * vec4(position, 1.0); vMir = uMirror * wPos; vFlat = wPos.xz;');
      q.fragmentShader = q.fragmentShader
        .replace('void main() {', 'uniform sampler2D tMirror, tPuddle; varying vec4 vMir; varying vec2 vFlat;\nvoid main() {')
        .replace(
          '#include <opaque_fragment>',
          `float pu = texture2D(tPuddle, vFlat * 0.11).r; vec2 slab = abs(fract(vec2(vFlat.x, vFlat.y * 0.62 + floor(vFlat.x) * 0.37)) - 0.5); float joint = smoothstep(0.485, 0.497, max(slab.x, slab.y));
          vec3 nW = inverseTransformDirection(normal, viewMatrix); vec2 bend = nW.xz * mix(0.09, 0.012, pu); vec2 mu = vMir.xy / vMir.w + bend; vec3 mir = vec3(0.0); for (int i = -4; i <= 4; i++) mir += min(texture2D(tMirror, mu + vec2(0.0, float(i) * mix(0.015, 0.0025, pu))).rgb, vec3(6.0)); mir /= 9.0;
          float fr = 0.06 + 0.94 * pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 4.0); outgoingLight = outgoingLight * mix(1.0, 0.6, pu) * (1.0 - joint * 0.7) + mir * fr * mix(0.75, 1.5, pu) * (1.0 - joint * 0.6);\n#include <opaque_fragment>`
        );
    };
    const flat = (w, d, mat, x, y, z) => {
      const g = new THREE.PlaneGeometry(w, d),
        u = g.attributes.uv;
      for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w, u.getY(i) * d);
      const m = new THREE.Mesh(g, mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, y, z);
      m.receiveShadow = true;
      s.add(m);
      return m;
    };
    this.floor = flat(16, 90, stone, EDGE - 8, 0, -34);
    flat(4.6, 90, surface('cobble', [0.9, 0.9], {rough: 0.95, relief: 1.4, color: '#2c2d2e', shine: 0.15}), EDGE + 2.3, RAIL - 0.17, -34);
    const k = new Kit(s);
    k.box(0.36, 0.05, 90, S.paper, [EDGE - 0.2, 0.0, -34], undefined, 0.012); // the white edge
    k.box(0.2, 1.1, 90, surface('stone', [0.4, 0.4], {rough: 0.9, color: '#3a3c3d', shine: 0.2}), [EDGE - 0.08, -0.56, -34]);
    for (const x of [-0.72, 0.72]) k.box(0.07, 0.15, 90, S.steel, [MID + x, RAIL - 0.075, -34], undefined, 0.012);
    for (let i = 0; i < 110; i++) k.box(2.4, 0.1, 0.24, S.walnut, [MID, RAIL - 0.17, 10 - i * 0.78], undefined, 0.01);
    k.done({cast: false});
  }
  // ---------- lamps and a clock ----------
  posts(S) {
    const s = this.scene;
    this.lamps = [];
    const post = (x, z, light) => {
      const k = new Kit(s, {at: [x, 0, z]});
      k.turn(
        [
          [0, 0],
          [0.17, 0],
          [0.17, 0.06],
          [0.12, 0.1],
          [0.1, 0.42],
          [0.13, 0.46],
          [0.07, 0.54],
          [0.05, 1.2],
          [0.045, 2.9],
          [0.075, 2.94],
          [0.045, 3.0],
          [0.04, 3.16],
          [0.09, 3.22],
          [0.1, 3.27],
          [0, 3.28]
        ],
        S.iron,
        [0, 0, 0],
        undefined,
        28
      );
      for (const q of [-1, 1])
        k.bend(
          [
            [0, 2.98, 0],
            [q * 0.17, 2.98, 0],
            [q * 0.3, 3.07, 0]
          ],
          0.013,
          S.iron,
          20
        );
      k.turn(
        [
          [0.11, 0],
          [0.13, 0.02],
          [0.05, 0.13],
          [0.02, 0.17],
          [0, 0.2]
        ],
        S.iron,
        [0, 3.66, 0]
      );
      k.done();
      const globe = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 32, 24),
        new THREE.MeshStandardMaterial({color: '#fff3df', emissive: '#ffcb86', emissiveIntensity: 2.6, roughness: 0.4})
      );
      globe.position.set(x, 3.47, z);
      s.add(globe);
      const h = halo('#ffb45a', 2.6, 0.17);
      h.position.copy(globe.position);
      s.add(h);
      if (light) {
        const l = new THREE.PointLight('#ffb866', 26, 13, 1.8);
        l.position.set(x + 0.1, 3.3, z);
        s.add(l);
      }
    };
    [-0.6, -9.6, -18.6, -27.6, -36.6].forEach((z, i) => post(-2.15, z, i < 4));
    [-6, -17, -28, -39].forEach(z => post(7.2, z, false));
    // a quarter to eleven
    const face = painted(512, 512, c => {
        c.fillStyle = '#efe6cf';
        c.fillRect(0, 0, 512, 512);
        c.translate(256, 256);
        c.fillStyle = c.strokeStyle = '#181510';
        for (let i = 0; i < 60; i++) {
          c.save();
          c.rotate((i * Math.PI) / 30);
          c.fillRect(i % 5 ? -2 : -5, -236, i % 5 ? 4 : 10, i % 5 ? 13 : 26);
          c.restore();
        }
        c.font = '700 60px Cardo, serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        for (let i = 1; i <= 12; i++) c.fillText(String(i), Math.sin((i * Math.PI) / 6) * 176, 6 - Math.cos((i * Math.PI) / 6) * 176);
        const hand = (a, l, w) => {
          c.save();
          c.rotate((a * Math.PI) / 180);
          c.beginPath();
          c.moveTo(-w, 34);
          c.lineTo(-w * 0.8, -l * 0.8);
          c.lineTo(0, -l);
          c.lineTo(w * 0.8, -l * 0.8);
          c.lineTo(w, 34);
          c.fill();
          c.restore();
        };
        hand(270, 208, 8);
        hand(322.5, 132, 12);
        c.beginPath();
        c.arc(0, 0, 17, 0, 7);
        c.fill();
      }),
      k = new Kit(s, {at: [-1.35, 2.72, -9.6]});
    k.turn(
      [
        [0.0, -0.09],
        [0.35, -0.09],
        [0.39, -0.05],
        [0.39, 0.05],
        [0.355, 0.09],
        [0.33, 0.09],
        [0.33, 0.06],
        [0, 0.06]
      ],
      S.enamel,
      [0, 0, 0],
      [Math.PI / 2, 0, 0],
      56
    );
    k.span(0.02, [-0.8, 0.1, 0], [-0.36, 0.1, 0], S.iron);
    k.bend(
      [
        [-0.78, 0.36, 0],
        [-0.45, 0.46, 0],
        [0, 0.4, 0]
      ],
      0.014,
      S.iron,
      24
    );
    k.done();
    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.33, 56), new THREE.MeshBasicMaterial({map: face, color: '#e8c99a'}));
    dial.position.set(0, 0, 0.066);
    k.g.add(dial);
  }
  // ---------- what stands on the far side ----------
  behind(S) {
    const s = this.scene,
      r = rng(8),
      wall = painted(2048, 512, c => {
        c.fillStyle = '#0b1016';
        c.fillRect(0, 0, 2048, 512);
        for (let x = 0; x < 2048; ) {
          const w = 90 + r() * 150,
            h = 190 + r() * 230;
          c.fillStyle = `rgb(${15 + r() * 7}, ${19 + r() * 7}, ${25 + r() * 8})`;
          c.fillRect(x, 512 - h, w, h);
          for (let i = 0; i < 26; i++)
            if (r() < 0.2) {
              c.fillStyle = `rgba(255, ${170 + r() * 40}, ${90 + r() * 40}, ${0.3 + r() * 0.6})`;
              c.fillRect(x + 12 + Math.floor(r() * (w / 24)) * 22, 512 - h + 20 + Math.floor((r() * h) / 34) * 34, 9, 15);
            }
          x += w;
        }
      });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(110, 20), new THREE.MeshBasicMaterial({map: wall, color: '#c8c8c8'}));
    m.rotation.y = -Math.PI / 2 + 0.16;
    m.position.set(26, 7.4, -30);
    s.add(m);
    const k = new Kit(s);
    k.box(5, 0.95, 90, surface('stone', [0.4, 0.4], {rough: 0.9, color: '#3c3e40', shine: 0.2}), [8.3, -0.48, -34]);
    k.done({cast: false});
    for (const [x, y, z, c] of [
      [5.3, 4.6, -46, '#4dffa6'],
      [0.6, 3.6, -58, '#ffb45a'],
      [4.4, 3.2, -62, '#ffb45a']
    ]) {
      const h = halo(c, 1.5, 0.7);
      h.position.set(x, y, z);
      h.material.fog = false;
      s.add(h);
    }
  }
  // ---------- the train ----------
  coaches(S) {
    const s = this.scene,
      train = (this.train = new THREE.Group()),
      paint = new THREE.MeshPhysicalMaterial({color: '#0f1e38', roughness: 0.46, metalness: 0.1, clearcoat: 0.85, clearcoatRoughness: 0.16, envMapIntensity: 1.1}),
      roof = new THREE.MeshStandardMaterial({color: '#1b1d20', roughness: 0.55, envMapIntensity: 0.7}),
      gold = new THREE.MeshStandardMaterial({color: '#c49a4c', metalness: 0.9, roughness: 0.4});
    s.add(train);
    const w = 1.45,
      side = [
        [-w, 0.02],
        [-w - 0.02, 0.9],
        [-w, 2.62],
        [-w + 0.07, 2.74]
      ],
      top = Array.from({length: 17}, (_, i) => {
        const a = Math.PI * (1 - i / 16);
        return [Math.cos(a) * (w - 0.05), 2.74 + Math.sin(a) * 0.52];
      });
    // a long shape with the same section from end to end
    const along = (pts, mat, z0, z1) => {
      const pos = [],
        idx = [];
      pts.forEach(p => pos.push(p[0], p[1], z0, p[0], p[1], z1));
      for (let i = 0; i < pts.length - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat.clone());
      m.material.side = THREE.DoubleSide;
      return m;
    };
    const words = painted(2048, 96, c => {
        c.clearRect(0, 0, 2048, 96);
        c.fillStyle = '#d9b062';
        c.font = '700 62px Cardo, serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.letterSpacing = '26px';
        c.fillText('VOITURE-LITS', 1024, 50);
      }),
      glass = new THREE.ShaderMaterial(ROOM);
    this.rooms = glass;
    this.pools = [];
    const pool = painted(128, 256, c => {
      const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, 'rgba(255,190,110,0.9)');
      g.addColorStop(0.5, 'rgba(255,170,90,0.28)');
      g.addColorStop(1, 'rgba(255,160,80,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 256);
    });
    for (let n = 0; n < 4; n++) {
      const g = new THREE.Group();
      g.position.set(MID, 0, -n * STEP - LONG / 2);
      train.add(g);
      const a = -LONG / 2,
        b = LONG / 2;
      g.add(along(side, paint, a, b), along(side.map(p => [-p[0], p[1]]).reverse(), paint, a, b), along(top, roof, a, b));
      const k = new Kit(g);
      // gold lines, the frame below, and little ventilators on the roof
      for (const [y, h] of [
        [0.16, 0.02],
        [1.06, 0.022],
        [2.3, 0.022],
        [2.6, 0.02]
      ])
        k.box(0.012, h, LONG - 0.3, gold, [-w - 0.017, y, 0], undefined, 0.003);
      k.box(2.5, 0.3, LONG - 0.4, S.iron, [0, -0.14, 0]);
      k.box(1.7, 0.42, 5.4, S.iron, [0, -0.45, 0]);
      for (let i = 0; i < 7; i++)
        k.turn(
          [
            [0, 0],
            [0.09, 0],
            [0.09, 0.11],
            [0.15, 0.13],
            [0.13, 0.19],
            [0, 0.22]
          ],
          S.iron,
          [-0.35, 3.2, -8.4 + i * 2.8],
          undefined,
          20
        );
      for (const z of [-7.4, 7.4]) {
        k.box(2.1, 0.3, 3.0, S.iron, [0, RAIL + 0.52, z]);
        for (const q of [-1.05, 1.05]) for (const x of [-0.72, 0.72]) k.rod(0.46, 0.13, S.iron, [x, RAIL + 0.46, z + q], [0, 0, Math.PI / 2], 36);
      }
      for (const z of [a + 0.62, b - 0.62]) {
        k.box(0.03, 1.94, 0.76, paint, [-w - 0.012, 1.24, z], undefined, 0.012);
        for (const q of [-0.5, 0.5]) k.span(0.014, [-w - 0.07, 0.6, z + q], [-w - 0.07, 1.8, z + q], S.brass);
        k.rod(0.012, 0.15, S.brass, [-w - 0.05, 1.04, z + 0.26], [Math.PI / 2, 0, 0], 12);
        for (const y of [-0.12, -0.42]) k.box(0.34, 0.03, 0.8, S.iron, [-w - 0.02, y, z]);
      }
      for (let i = 0; i < 10; i++) {
        const z = -8.55 + i * 1.9,
          m = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.94), glass);
        m.rotation.y = -Math.PI / 2;
        m.geometry.rotateY(-Math.PI / 2);
        m.geometry.translate(0, 1.68, z);
        m.rotation.y = 0;
        m.position.x = -w - 0.021;
        g.add(m);
        for (const q of [-0.585, 0.585]) k.box(0.03, 1.02, 0.05, S.mahogany, [-w - 0.024, 1.68, z + q], undefined, 0.008);
        for (const y of [1.19, 2.17]) k.box(0.034, 0.05, 1.22, S.mahogany, [-w - 0.024, y, z], undefined, 0.008);
        k.box(0.03, 0.025, 1.12, S.brass, [-w - 0.03, 1.98, z], undefined, 0.004);
        const p = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshBasicMaterial({map: pool, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false}));
        p.rotation.x = -Math.PI / 2;
        p.position.set(-w - 0.3 - 1.3, 0.03, z);
        g.add(p);
        this.pools.push(p);
      }
      const t = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.27), new THREE.MeshStandardMaterial({map: words, transparent: true, metalness: 0.6, roughness: 0.45}));
      t.rotation.y = -Math.PI / 2;
      t.position.set(-w - 0.022, 2.45, 0);
      g.add(t);
      if (n) k.box(1.0, 2.1, STEP - LONG + 0.1, S.rubber, [0, 1.2, b + (STEP - LONG) / 2]);
      k.done();
      if (!n) this.tail(g, b, paint, S);
    }
  }
  // the end of the last coach, with its two red lamps
  tail(g, z, paint, S) {
    const shape = new THREE.Shape();
    shape.moveTo(-1.45, 0.02);
    shape.lineTo(-1.45, 2.66);
    for (let i = 0; i <= 16; i++) {
      const a = Math.PI * (1 - i / 16);
      shape.lineTo(Math.cos(a) * 1.4, 2.74 + Math.sin(a) * 0.52);
    }
    shape.lineTo(1.45, 0.02);
    const end = new THREE.Mesh(new THREE.ShapeGeometry(shape), paint);
    end.position.z = z;
    g.add(end);
    const k = new Kit(g);
    k.box(0.86, 2.06, 0.06, S.rubber, [0, 1.13, z + 0.03]);
    k.box(0.98, 0.07, 0.1, S.iron, [0, 2.2, z + 0.05]);
    for (const x of [-0.49, 0.49]) k.box(0.07, 2.1, 0.1, S.iron, [x, 1.13, z + 0.05]);
    k.box(2.8, 0.2, 0.16, S.iron, [0, -0.02, z + 0.06]);
    for (const x of [-0.88, 0.88]) {
      k.rod(0.05, 0.42, S.iron, [x, -0.02, z + 0.3], [Math.PI / 2, 0, 0]);
      k.turn(
        [
          [0, 0],
          [0.21, 0],
          [0.2, 0.03],
          [0, 0.05]
        ],
        S.iron,
        [x, -0.02, z + 0.5],
        [Math.PI / 2, 0, 0],
        36
      );
    }
    this.reds = [];
    for (const x of [-1.12, 1.12]) {
      k.box(0.17, 0.24, 0.15, S.enamel, [x, 1.92, z + 0.1], undefined, 0.012);
      k.turn(
        [
          [0, 0],
          [0.05, 0],
          [0.06, 0.03],
          [0, 0.07]
        ],
        S.enamel,
        [x, 2.04, z + 0.1]
      );
      const l = new THREE.Mesh(new THREE.CircleGeometry(0.066, 32), new THREE.MeshBasicMaterial({color: new THREE.Color('#ff2a14').multiplyScalar(5)}));
      l.position.set(x, 1.92, z + 0.18);
      const h = halo('#ff3a1c', 1.25, 0.62);
      h.position.set(x, 1.92, z + 0.26);
      g.add(l, h);
      this.reds.push(h);
    }
    k.done();
    this.red = new THREE.PointLight('#ff3018', 3, 5, 1.7);
    this.red.position.set(0, 1.7, z + 1.1);
    g.add(this.red);
  }
  // ---------- steam from the heating pipes, and rain ----------
  steam() {
    const n = fbm(128, 5, 63, 0.6),
      puff = painted(128, 128, c => {
        const im = c.createImageData(128, 128);
        for (let y = 0; y < 128; y++)
          for (let x = 0; x < 128; x++) {
            const i = (y * 128 + x) * 4,
              d = Math.hypot(x - 64, y - 64) / 64;
            im.data[i] = im.data[i + 1] = im.data[i + 2] = 255;
            im.data[i + 3] = 255 * clamp01(1 - d) ** 1.1 * smooth(0.28, 0.72, n[y * 128 + x]);
          }
        c.putImageData(im, 0, 0);
      });
    const r = rng(19);
    this.puffs = Array.from({length: 90}, (_, i) => {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({map: puff, transparent: true, depthWrite: false, opacity: 0}));
      m.renderOrder = 4;
      this.scene.add(m);
      return {m, at: r(), life: 2.6 + r() * 2.2, x: r(), z: r(), size: 0.8 + r() * 0.9, turn: r() * 6.3, spin: (r() - 0.5) * 0.4, free: i >= 58};
    });
  }
  rain() {
    const N = 1300,
      r = rng(12),
      pos = new Float32Array(N * 6),
      seed = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) {
      pos[i * 6] = pos[i * 6 + 3] = r();
      pos[i * 6 + 2] = pos[i * 6 + 5] = r();
      pos[i * 6 + 4] = 1;
      seed[i * 2] = seed[i * 2 + 1] = r();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    this.drops = new THREE.LineSegments(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {uT: {value: 0}},
        vertexShader:
          'attribute float seed; uniform float uT; varying float vA; void main(){ float sp = 7.0 + seed * 3.0; vec3 p = vec3(position.x * 9.0 - 6.0, fract(seed * 17.0 + position.x * 31.0 - uT * sp / 7.0) * 7.0, 3.0 - position.z * 22.0); p += vec3(0.02, 1.0, 0.0) * position.y * (0.16 + seed * 0.1); vec4 v = viewMatrix * vec4(p, 1.0); float l = 0.0; for (int i = 0; i < 3; i++) { vec3 q = p - vec3(-2.15, 3.4, -0.6 - 9.0 * float(i)); l += 1.0 / (1.0 + dot(q, q) * 0.5); } vA = smoothstep(0.8, 2.4, -v.z) * (0.03 + l * 0.8) * (1.0 - position.y * 0.6); gl_Position = projectionMatrix * v; }',
        fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(vec3(0.88, 0.8, 0.66) * vA * 0.5, 1.0); }'
      })
    );
    this.drops.frustumCulled = false;
    this.scene.add(this.drops);
  }
  // how far the train has come, t seconds into the shot
  gone(t) {
    return 3.4 * t + 0.3 * t * t;
  }
  each(t) {
    const end = 9.2 - this.gone(t);
    this.train.position.z = end;
    this.drops.material.uniforms.uT.value = t;
    for (const p of this.puffs) {
      const a = (t / p.life + p.at) % 1,
        born = t - a * p.life,
        // some of it comes from under the coaches and stays behind them, some hangs over the track where the train has been
        z0 = p.free ? 9.2 - this.gone(born) + 0.6 - p.z * 1.5 : 5 - p.z * 34,
        there = p.free ? 1 : smooth(0, 3, z0 - (9.2 - this.gone(born)) + 46) * (z0 < 9.2 - this.gone(born) + 1 ? 1 : 0.35);
      p.m.position.set(EDGE + 0.05 - p.x * 0.35 - a * 0.7 + (p.free ? 1.3 * p.x : 0), -0.25 + a * (p.free ? 2.1 : 1.35), z0 - a * 0.6);
      p.m.scale.setScalar(p.size * (0.7 + a * 2.1));
      p.m.material.rotation = p.turn + p.spin * a * p.life;
      const near = clamp01(1 - Math.abs(((z0 + 0.6 + 45) % 9) - 4.5) / 9);
      p.m.material.color.setRGB(mix(0.34, 0.62, near), mix(0.33, 0.52, near), mix(0.34, 0.42, near));
      if (p.free) p.m.material.color.lerp(new THREE.Color(0.75, 0.22, 0.14), 0.45);
      p.m.material.opacity = there * smooth(0, 0.16, a) * (1 - smooth(0.4, 1, a)) * (p.free ? 0.26 : 0.4);
    }
  }
  before(cam) {
    ROOM.uniforms.uEye.value.copy(cam.position);
    this.rooms.uniforms.uEye.value.copy(cam.position);
    this.rooms.uniforms.uFog.value = this.scene.fog.density;
    // the scene once more, upside down, for the wet stones
    const e = this.eye,
      r = this.r,
      f = V(0, 0, -1).applyQuaternion(cam.quaternion),
      u = V(0, 1, 0).applyQuaternion(cam.quaternion);
    e.copy(cam, false);
    e.position.y *= -1;
    f.y *= -1;
    u.y *= -1;
    e.up.copy(u).negate();
    e.lookAt(e.position.clone().add(f));
    e.projectionMatrix.copy(cam.projectionMatrix);
    e.updateMatrixWorld();
    e.matrixWorldInverse.copy(e.matrixWorld).invert();
    this.mat.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(e.projectionMatrix).multiply(e.matrixWorldInverse);
    const tm = r.toneMapping;
    this.floor.visible = this.drops.visible = false;
    r.toneMapping = THREE.NoToneMapping;
    r.setRenderTarget(this.mirror);
    r.clear();
    r.render(this.scene, e);
    r.setRenderTarget(null);
    r.toneMapping = tm;
    this.floor.visible = this.drops.visible = true;
  }
}

export const train = (P, long) => {
  const T = new Train(P.r);
  return {
    scene: T.scene,
    view: t => {
      const k = t / long,
        pos = V(mix(-1.0, -0.78, k), mix(1.34, 1.46, k), mix(4.7, 3.7, k)),
        look = V(mix(0.75, 1.5, k), mix(1.42, 1.3, k), -12),
        d = look.clone().sub(pos).normalize(),
        end = V(MID, 1.6, 9.2 - T.gone(t));
      return {pos, look, fov: 34, focus: Math.max(7.5, end.sub(pos).dot(d)), wide: 0.028};
    },
    each: t => T.each(t),
    before: cam => T.before(cam)
  };
};
