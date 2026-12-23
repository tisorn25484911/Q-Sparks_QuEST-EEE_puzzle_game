// The harbour outside: sky, water, the far shore with its lights, and the first ferry. The laboratory sees it through the window
// and the ferry scene stands in the middle of it, so both look out on the same morning. dawn runs from 0 (05:40) to 1 (sunrise).
import * as THREE from 'three';
import { rng, softSprite, SNOISE } from './core.js';

const SKY = /* glsl */`
  uniform float uDawn; uniform vec3 uSun;
  vec3 skyCol(vec3 d){
    float h = clamp(d.y, -0.05, 1.0), side = 0.5 + 0.5 * dot(normalize(vec3(d.x, 0.0, d.z) + 1e-4), normalize(vec3(uSun.x, 0.0, uSun.z)));
    vec3 zen = mix(vec3(0.013, 0.030, 0.075), vec3(0.120, 0.235, 0.420), uDawn), mid = mix(vec3(0.045, 0.105, 0.200), vec3(0.330, 0.460, 0.590), uDawn);
    vec3 low = mix(vec3(0.150, 0.200, 0.270), vec3(0.900, 0.700, 0.480), uDawn), warm = mix(vec3(0.520, 0.270, 0.130), vec3(1.500, 0.820, 0.360), uDawn);
    vec3 c = mix(low, mid, smoothstep(0.0, 0.16, h)); c = mix(c, zen, smoothstep(0.10, 0.62, h));
    c = mix(c, warm, pow(side, 5.0) * exp(-max(h, 0.0) * 15.0) * mix(0.62, 0.9, uDawn));
    c += vec3(1.0, 0.72, 0.42) * smoothstep(0.93, 1.0, uDawn) * (pow(max(dot(normalize(d), uSun), 0.0), 900.0) * 9.0 + pow(max(dot(normalize(d), uSun), 0.0), 40.0) * 0.35);
    return c;
  }`;

export class Harbour {
  constructor(o = {}) {
    const W = this.water = o.water ?? -9, far = this.far = o.far ?? 420;
    this.group = new THREE.Group(); this.u = {uDawn: {value: 0}, uSun: {value: new THREE.Vector3(0.34, 0.035, -1).normalize()}, uTime: {value: 0}, uChop: {value: o.chop ?? 1}};
    const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: this.u, fog: false,
      vertexShader: 'varying vec3 vD; void main(){ vD = (modelMatrix * vec4(position, 0.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vD + cameraPosition, 1.0); }',
      fragmentShader: `${SKY} ${SNOISE} uniform float uTime; varying vec3 vD;
        void main(){ vec3 d = normalize(vD); vec3 c = skyCol(d);
          float b = snoise(vec3(d.x * 3.2 + uTime * 0.002, d.y * 24.0, d.z * 3.2)) * 0.6 + snoise(vec3(d.x * 9.0, d.y * 60.0, d.z * 9.0 + uTime * 0.003)) * 0.4;
          float band = smoothstep(0.05, 0.75, b) * smoothstep(0.015, 0.09, d.y) * (1.0 - smoothstep(0.20, 0.42, d.y));
          c = mix(c, c * 0.62 + vec3(0.30, 0.17, 0.10) * (0.12 + uDawn * 0.9) * exp(-max(d.y, 0.0) * 9.0), band * 0.75);
          gl_FragColor = vec4(c, 1.0); }`
    })); sky.renderOrder = -10; sky.frustumCulled = false; this.group.add(sky);

    const water = new THREE.Mesh(new THREE.PlaneGeometry(1700, 1700, 1, 1), new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `${SKY} ${SNOISE} uniform float uTime, uChop; varying vec3 vW;
        void main(){ vec3 V = cameraPosition - vW; float dist = length(V); V /= dist; float near = 1.0 / (1.0 + dist * 0.006);
          vec2 p = vW.xz; vec3 n = vec3(0.0, 1.0, 0.0);
          float a = snoise(vec3(p * vec2(0.055, 0.11), uTime * 0.16)), b = snoise(vec3(p * vec2(0.21, 0.36) + 9.0, uTime * 0.34)), c0 = snoise(vec3(p * vec2(0.9, 1.4) + 31.0, uTime * 0.7)) * near;
          n.xz += vec2(b * 0.6 + c0 * 0.8, a * 0.55 + b * 0.75 + c0) * 0.085 * uChop * (0.35 + 0.65 * near); n = normalize(n);
          vec3 R = reflect(-V, n); R.y = abs(R.y) + 0.01; float F = 0.04 + 0.96 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
          vec3 deep = mix(vec3(0.004, 0.012, 0.022), vec3(0.030, 0.075, 0.095), uDawn);
          vec3 c = mix(deep, skyCol(normalize(R)), clamp(F, 0.0, 0.92)); c = mix(c, skyCol(vec3(-V.x, 0.004, -V.z)), smoothstep(260.0, 820.0, dist) * 0.65);
          gl_FragColor = vec4(c, 1.0); }`
    })); water.rotation.x = -Math.PI / 2; water.position.y = W; this.group.add(water);

    // the far shore: two rows of hills, and the lights of the port in front of them
    const ridge = (z, top, seed, col) => {
      const r = rng(seed), P = [], I = [], n = 220, w = 1500; let a = r() * 9, b = r() * 9;
      for (let i = 0; i <= n; i++) { const x = (i / n - 0.5) * w, u = i / n * 14, h = top * (0.42 + 0.34 * Math.sin(u * 0.9 + a) * Math.sin(u * 0.37 + b) + 0.13 * Math.sin(u * 3.1 + b) + 0.05 * Math.sin(u * 9.7 + a)); P.push(x, W, z, x, W + Math.max(1.5, h), z); if (i < n) I.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: col, side: THREE.DoubleSide})); this.group.add(m); return m;
    };
    this.hills = [ridge(-far - 90, 74, 5, '#101d2e'), ridge(-far, 34, 11, '#0a1420')]; this.hillCol = [['#13243a', '#6f8497'], ['#0a1521', '#3a4c5b']].map(p => p.map(c => new THREE.Color(c)));
    const r = rng(23), pts = [], cols = [], sz = [], LAMP = ['#FFD9A0', '#FFC27A', '#FFE8C8', '#CFE4FF', '#FFB066'];
    for (let i = 0; i < 260; i++) { const cl = Math.floor(r() * 7), x = (cl - 3) * 62 + (r() - 0.5) * 78 * (0.4 + r()), y = W + 1.2 + r() ** 2.6 * 17; pts.push(x, y, -far + 3); const c = new THREE.Color(LAMP[Math.floor(r() * LAMP.length)]).multiplyScalar(0.5 + r() * 1.5); cols.push(c.r, c.g, c.b); sz.push(1.1 + r() * 1.9); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    this.lampMat = new THREE.PointsMaterial({map: softSprite(), size: 3.4, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}); this.group.add(new THREE.Points(lg, this.lampMat));
    // their long reflections on the water
    const SP = [], SU = [], SC = [], SI = []; for (let i = 0; i < 90; i++) { const j = i * 2, x = pts[j * 3], w = 0.5 + sz[j] * 0.35, L = 60 + r() * 120, k = SP.length / 3; SP.push(x - w, W + 0.06, -far + 6, x + w, W + 0.06, -far + 6, x - w * 1.8, W + 0.06, -far + L, x + w * 1.8, W + 0.06, -far + L); SU.push(0, 0, 1, 0, 0, 1, 1, 1); for (let q = 0; q < 4; q++) SC.push(cols[j * 3], cols[j * 3 + 1], cols[j * 3 + 2]); SI.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    this.streak = this.streaks(SP, SU, SC, SI); this.group.add(this.streak);
    if (o.ferry !== false) { this.ferry = this.buildFerry(); this.group.add(this.ferry); }
    this.setDawn(0);
  }
  streaks(P, U, C, I) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    return new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: {uTime: this.u.uTime, uK: {value: 1}},
      vertexShader: 'attribute vec3 color; varying vec2 vU; varying vec3 vC; varying vec3 vP; void main(){ vU = uv; vC = color; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uTime, uK; varying vec2 vU; varying vec3 vC; varying vec3 vP; void main(){ float a = (1.0 - abs(vU.x - 0.5) * 2.0) * pow(1.0 - vU.y, 1.5); a *= 0.55 + 0.45 * sin(vP.z * 0.9 + sin(vP.x * 0.7 + uTime * 0.9) * 2.0 + uTime * 1.4); gl_FragColor = vec4(vC * max(a, 0.0) * 0.30 * uK, 1.0); }'
    }));
  }
  // a harbour ferry about forty metres long, two decks of lit windows, a wheelhouse, a funnel and its lamps
  buildFerry() {
    const g = new THREE.Group(), hullM = new THREE.MeshStandardMaterial({color: 0x27424f, roughness: 0.55, metalness: 0.2}), white = new THREE.MeshStandardMaterial({color: 0xb9c4c8, roughness: 0.6}), dark = new THREE.MeshStandardMaterial({color: 0x1a242b, roughness: 0.7});
    const s = new THREE.Shape(); s.moveTo(-20, 0); s.lineTo(17.5, 0); s.quadraticCurveTo(20.6, 1.4, 22, 3.6); s.lineTo(-21, 3.6); s.closePath();
    const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(s, {depth: 8, bevelEnabled: true, bevelSize: 0.4, bevelThickness: 0.6, bevelSegments: 2}), hullM); hull.position.z = -4; g.add(hull);
    const box = (w, h, d, x, y, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, 0); g.add(b); return b; };
    box(35, 2.6, 8, -2, 4.9, white); box(30, 2.4, 7.4, -3, 7.5, white); box(7, 2.3, 6, 7, 9.8, white); box(36.5, 0.25, 8.6, -2, 6.25, dark); box(31, 0.22, 8, -3, 8.75, dark);
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 3.2, 20), new THREE.MeshStandardMaterial({color: 0xb98a3a, roughness: 0.5})); funnel.position.set(-9, 10.3, 0); g.add(funnel);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 5, 8), dark); mast.position.set(5.4, 13, 0); g.add(mast);
    const win = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.15, 1.05), new THREE.MeshBasicMaterial({color: new THREE.Color('#FFD39A').multiplyScalar(1.7), side: THREE.DoubleSide}), 48), m = new THREE.Matrix4(), c = new THREE.Color(), r = rng(8); let k = 0;
    for (const [n, x0, dx, y, z] of [[19, -18.2, 1.76, 5.0, 4.06], [16, -16.6, 1.76, 7.6, 3.76], [4, 4.6, 1.55, 10.0, 3.06]]) for (let i = 0; i < n; i++) { m.makeTranslation(x0 + i * dx, y, z); win.setMatrixAt(k, m); win.setColorAt(k, c.setScalar(r() > 0.16 ? 0.65 + r() * 0.5 : 0.1)); k++; } win.count = k; g.add(win);
    this.nav = [['#FF4A3A', 21, 5.2], ['#FFFFFF', 5.4, 15.6], ['#FFE2B0', -20, 5.4]].map(([col, x, y]) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: softSprite(), color: new THREE.Color(col).multiplyScalar(2.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); sp.position.set(x, y, 4.4); sp.scale.setScalar(col === '#FFFFFF' ? 1.3 : 2.4); g.add(sp); return sp; });
    const P = [], U = [], C = [], I = []; for (let i = 0; i < 17; i++) { const x = -17.6 + i * 2.1, q = P.length / 3; P.push(x - 0.5, 0.1, 5, x + 0.5, 0.1, 5, x - 1.4, 0.1, 44, x + 1.4, 0.1, 44); U.push(0, 0, 1, 0, 0, 1, 1, 1); for (let j = 0; j < 4; j++) C.push(1.9, 1.25, 0.72); I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } g.add(this.ferryStreak = this.streaks(P, U, C, I));
    const wake = new THREE.Mesh(new THREE.PlaneGeometry(64, 9), new THREE.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {uTime: this.u.uTime, uDawn: this.u.uDawn}, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `${SNOISE} uniform float uTime, uDawn; varying vec2 vU; void main(){ float e = 1.0 - abs(vU.y - 0.5) * 2.0; float f = snoise(vec3(vU.x * 26.0 + uTime * 0.9, vU.y * 6.0, uTime * 0.4)); float a = smoothstep(-0.2, 0.8, f) * e * pow(vU.x, 2.2) * 0.5; gl_FragColor = vec4(mix(vec3(0.16, 0.21, 0.27), vec3(0.85, 0.8, 0.74), uDawn), a); }`}));
    wake.rotation.x = -Math.PI / 2; wake.position.set(-42, 0.12, 1); g.add(wake);
    g.add(new THREE.HemisphereLight('#4b6a86', '#0c1720', 0)); return g;
  }
  setDawn(k) {
    this.dawn = k; this.u.uDawn.value = k; this.u.uSun.value.set(0.34, -0.03 + 0.075 * k, -1).normalize();
    this.hills.forEach((h, i) => h.material.color.copy(this.hillCol[i][0]).lerp(this.hillCol[i][1], k)); this.lampMat.opacity = 1 - 0.75 * k; this.streak.material.uniforms.uK.value = 1 - 0.8 * k; if (this.ferryStreak) this.ferryStreak.material.uniforms.uK.value = 1 - 0.6 * k;
  }
  update(t) { this.u.uTime.value = t; if (this.ferry) { this.ferry.position.y = this.water + 0.12 * Math.sin(t * 0.55); this.ferry.rotation.z = 0.004 * Math.sin(t * 0.5 + 1); this.nav[0].material.opacity = 0.75 + 0.25 * Math.sin(t * 2.2); } }
}
