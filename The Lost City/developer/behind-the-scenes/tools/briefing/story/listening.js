// 2100: a listening post on a dark ice moon. A dish the size of a crater, a receiver hung above it, and the signal from Earth
// as faint rings round it in the sky, always in the same broken rhythm. Nothing on the ground shows them; the receiver's lamp only breathes with them.
import * as THREE from 'three';
import { DEG, stars, makePost, envFromPanels, rng, smooth, softSprite } from './look.js';

const R = 10, F = 7.2, bowlY = r => (r * r - R * R) / (4 * F), dir = (az, el) => new THREE.Vector3(Math.sin(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG), -Math.cos(az * DEG) * Math.cos(el * DEG));
export const EARTH = dir(-9, 17.5); const SUN = dir(13, 7.5);
// the message: marks and gaps, the same group again and again
const MARK = /* glsl */`
uniform float uT; uniform vec3 uFrom;
float mark(float u){ const int C[14] = int[14](1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 0, 0); int i = int(mod(floor(u), 14.)); float f = fract(u) - .5; return C[i] == 1 ? exp(-f * f * 190.) + .16 * exp(-f * f * 20.) : 0.; }`;
const NOISE = /* glsl */`
vec3 hh(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hh(i).x, hh(i + vec3(1,0,0)).x, f.x), mix(hh(i + vec3(0,1,0)).x, hh(i + vec3(1,1,0)).x, f.x), f.y), mix(mix(hh(i + vec3(0,0,1)).x, hh(i + vec3(1,0,1)).x, f.x), mix(hh(i + vec3(0,1,1)).x, hh(i + vec3(1,1,1)).x, f.x), f.y), f.z); }`;

export class Listening {
  constructor(renderer, letters) {
    const scene = this.scene = new THREE.Scene(), cam = this.camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.05, 1200), r = rng(5); scene.background = new THREE.Color('#010205');
    const env = envFromPanels(renderer, {background: 0x03060b, room: 0x050a12, panels: [{color: '#FFE6C2', intensity: 9, pos: [1.6, 0.9, -7], size: [0.7, 0.7], lookAt: [0, 0, 0]}, {color: '#7F93A6', intensity: 0.62, pos: [0, 5.5, -2], size: [12, 8], rot: [Math.PI / 2, 0, 0]}, {color: '#C9A98A', intensity: 0.5, pos: [2, 0.2, -7.4], size: [9, 0.8], lookAt: [0, 0, 0]}]});
    this.u = {uT: {value: 0}, uFrom: {value: EARTH}};
    // a material with grain of its own: extra colours it, normal roughens it
    const grained = (m, extra, normal) => { m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <project_vertex>', '#include <project_vertex>\n#ifdef USE_INSTANCING\nvP = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;\n#else\nvP = (modelMatrix * vec4(transformed, 1.)).xyz;\n#endif');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP; ${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>\n${extra}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${normal}`); };
      m.customProgramCacheKey = () => extra + normal; return m; };

    // the moon: ridges of dirty ice around the crater that holds the dish
    const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
    const ridge = (x, y) => { let h = 0, a = 0.5, f = 1, p = 1; for (let k = 0; k < 8; k++) { let n = 1 - Math.abs(vn(x * f + k * 13, y * f + k * 7) * 2 - 1); n *= n; h += n * a * p; p = Math.min(1, n * 1.4); a *= 0.5; f *= 2.03; } return h; };
    this.land = (x, z) => { const d = Math.hypot(x, z), far = smooth(17, 95, d), open = 0.42 + 0.58 * smooth(6, 40, Math.abs(Math.atan2(x, -z) / DEG - 2)); return 0.5 * Math.exp(-(((d - 11.4) / 1.3) ** 2)) - 0.35 * smooth(11, 15, d) + ridge(x * 0.021 + 3.1, z * 0.021 + 1.7) * 21 * far * open + (ridge(x * 0.16 + 9, z * 0.16) - 0.4) * 1.1 * smooth(12, 24, d) - 2.4 * far; };
    { const N = 300, M = 900, pos = [], idx = []; for (let i = 0; i <= N; i++) { const d = 10.35 * Math.pow(420 / 10.35, i / N); for (let j = 0; j <= M; j++) { const a = j / M * Math.PI * 2, x = Math.sin(a) * d, z = -Math.cos(a) * d; pos.push(x, this.land(x, z), z); } }
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const ice = grained(new THREE.MeshStandardMaterial({color: '#77818E', roughness: 0.86, metalness: 0, envMap: env, envMapIntensity: 0.35, side: THREE.DoubleSide}),
        'float gr = vn(vP * 2.6) * .5 + vn(vP * 9.) * .3 + vn(vP * 31.) * .2; diffuseColor.rgb *= mix(.45, 1.25, gr) * mix(vec3(1.), vec3(.82, .9, 1.08), smoothstep(.4, .7, vn(vP * .4)));',
        'vec3 gw = vec3(vn(vP * 5. + 3.) + .5 * vn(vP * 17.), 0., vn(vP * 5. + 71.) + .5 * vn(vP * 17. + 9.)) - vec3(.75, 0., .75); normal = normalize(normal + (viewMatrix * vec4(gw, 0.)).xyz * .5);');
      const m = new THREE.Mesh(g, ice); m.receiveShadow = m.castShadow = true; scene.add(m); }

    // the dish: thousands of bright panels, none quite level with the next
    const prof = []; for (let i = 0; i <= 90; i++) { const x = R * i / 90; prof.push(new THREE.Vector2(x, bowlY(x))); }
    const dish = new THREE.Mesh(new THREE.LatheGeometry(prof, 220), grained(new THREE.MeshStandardMaterial({color: '#AEB6BD', metalness: 0.7, roughness: 0.36, envMap: env, envMapIntensity: 1, side: THREE.DoubleSide}),
      'float dr = length(vP.xz), rg = floor(dr / .8), sg = 12. * exp2(floor(log2(rg + 1.) + .5)), an = atan(vP.x, vP.z) / 6.2831853 + .5; vec2 pc = vec2(dr / .8, an * sg), pf = abs(fract(pc) - .5) , fw = vec2(fwidth(dr) / .8, fwidth(dr) / max(dr, .3) * sg / 6.2831853 + 1e-4); vec3 pr = hh(vec3(floor(pc), 4.)); vec2 sm = smoothstep(vec2(.484) - fw, vec2(.5), pf) / (1. + fw * 6.); vec2 fc = fract(pc * vec2(4., 3.)), fs = smoothstep(vec2(.46) - fw * 4., vec2(.5), abs(fc - .5)) / (1. + fw * 26.); diffuseColor.rgb *= (.8 + .3 * pr.x) * (1. - .8 * max(sm.x, sm.y)) * (1. - .3 * max(fs.x, fs.y));',
      'normal = normalize(normal + (viewMatrix * vec4((pr.y - .5) * .05, 0., (pr.z - .5) * .05, 0.)).xyz);')); dish.receiveShadow = true; scene.add(dish);

    // steelwork, all from one kind of bar
    const bars = [], bar = (a, b, w) => bars.push([a, b, w]), V = (x, y, z) => new THREE.Vector3(x, y, z);
    const truss = (a, b, w, n, t) => { const d = b.clone().sub(a).normalize(), s = new THREE.Vector3(0, 1, 0).cross(d); if (s.length() < 0.1) s.set(1, 0, 0); s.normalize(); const u = d.clone().cross(s), c = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => s.clone().multiplyScalar(i * w).addScaledVector(u, j * w));
      for (let k = 0; k <= n; k++) { const p = a.clone().lerp(b, k / n), q = a.clone().lerp(b, Math.min(1, (k + 1) / n)); for (let m = 0; m < 4; m++) { const e = c[m], g = c[(m + 1) % 4]; bar(p.clone().add(e), p.clone().add(g), t * 0.6); if (k < n) { bar(p.clone().add(e), q.clone().add(e), t); bar(p.clone().add(e), q.clone().add(g), t * 0.5); } } } };
    const H = 5.1, feet = [98, 218, 338].map(a => dir(a, 0).multiplyScalar(R + 1.1)), corner = [98, 218, 338].map(a => dir(a, 0).multiplyScalar(1.35).setY(H)), lamps = [];
    feet.forEach((f, i) => { const foot = f.clone().setY(this.land(f.x, f.z) - 0.1), head = f.clone().multiplyScalar(1.02).setY(7.2); truss(foot, head, 0.2, 22, 0.022); lamps.push([head.clone().add(V(0, 0.28, 0)), 1.0]); bar(head, head.clone().add(V(0, 0.5, 0)), 0.012);
      for (const o of [-0.16, 0, 0.16]) { const s = V(o, 0, 0); let p = head.clone().add(s); for (let k = 1; k <= 16; k++) { const x = k / 16, q = head.clone().lerp(corner[i], x).add(s).add(V(0, -0.62 * 4 * x * (1 - x) * 0.5, 0)); bar(p, q, 0.011); p = q; } }
      const back = f.clone().multiplyScalar(1.75).setY(0); back.y = this.land(back.x, back.z); bar(head, back, 0.013); bar(head.clone().add(V(0.1, 0, 0.1)), back.clone().add(V(0.5, 0, 0.5)), 0.013); truss(corner[i], corner[(i + 1) % 3], 0.13, 14, 0.016); truss(corner[i], V(0, H, 0), 0.09, 6, 0.014); });
    for (let k = 0; k < 60; k++) { const a = k / 60 * 360, b = (k + 1) / 60 * 360; bar(dir(a, 0).multiplyScalar(R + 0.06), dir(b, 0).multiplyScalar(R + 0.06), 0.045); bar(dir(a, 0).multiplyScalar(R + 0.42).setY(0.16), dir(b, 0).multiplyScalar(R + 0.42).setY(0.16), 0.014); bar(dir(a, 0).multiplyScalar(R + 0.42).setY(-0.1), dir(a, 0).multiplyScalar(R + 0.42).setY(0.16), 0.01); }
    for (let k = 0; k < 24; k++) { const a = -46 + 92 * k / 24, b = -46 + 92 * (k + 1) / 24, P = (x, h) => V(Math.sin(x * DEG) * 2.5, H - 0.35 - (Math.cos(x * DEG) - 0.69) * 2.5 - h, 0); for (const z of [-0.12, 0.12]) { for (const h of [0, 0.22]) bar(P(a, h).add(V(0, 0, z)), P(b, h).add(V(0, 0, z)), 0.014); bar(P(a, 0).add(V(0, 0, z)), P(b, 0.22).add(V(0, 0, z)), 0.008); } bar(P(a, 0.22).add(V(0, 0, -0.12)), P(a, 0.22).add(V(0, 0, 0.12)), 0.008); }
    const steel = new THREE.MeshStandardMaterial({color: '#9AA3AB', metalness: 0.55, roughness: 0.45, envMap: env, envMapIntensity: 0.8}), im = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6), steel, bars.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0);
    bars.forEach(([a, b, w], i) => { const d = b.clone().sub(a), l = d.length(); q.setFromUnitVectors(up, d.normalize()); im.setMatrixAt(i, m4.compose(a.clone().add(b).multiplyScalar(0.5), q, V(w, l, w))); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im);

    // the receiver: a dome under the arm, whose mouth lights softly with each mark of the message
    const shell = new THREE.MeshStandardMaterial({color: '#C6CCD0', metalness: 0.35, roughness: 0.42, envMap: env, side: THREE.DoubleSide}), dome = this.dome = new THREE.Group(); dome.position.set(0.5, H - 1.75, 0);
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 5), Object.assign(shell.clone(), {flatShading: true})), ribs = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.6215, 5), 0.5), new THREE.LineBasicMaterial({color: '#39434C', transparent: true, opacity: 0.55})), skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.2, 0.34, 32, 1, true), shell); skirt.position.y = -0.66; this.throat = new THREE.MeshBasicMaterial({color: '#BFEFFF'}); const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.21, 32), this.throat); mouth.rotation.x = Math.PI / 2; mouth.position.y = -0.74; dome.add(ball, ribs, skirt, mouth); ball.castShadow = true;
    this.glow = new THREE.PointLight('#9FE6FF', 0, 16, 1.5); this.glow.position.y = -1.1; dome.add(this.glow); scene.add(dome);
    // huts and lamps, for scale
    const hut = new THREE.MeshStandardMaterial({color: '#59626B', roughness: 0.7, metalness: 0.3, envMap: env, envMapIntensity: 0.5}), lit = new THREE.MeshBasicMaterial({color: new THREE.Color('#FFC27A').multiplyScalar(2.6)});
    for (const [a, d, w, h, l] of [[-31, 11.6, 0.7, 0.34, 0.42], [-27, 11.9, 0.42, 0.5, 0.4], [-35.5, 12.1, 0.5, 0.26, 0.7], [24, 11.7, 0.55, 0.3, 0.4], [28, 12.3, 0.8, 0.42, 0.45]]) { const p = dir(a, 0).multiplyScalar(d), y = this.land(p.x, p.z); const b = new THREE.Mesh(new THREE.BoxGeometry(w, h + 0.3, l), hut); b.position.set(p.x, y + h / 2 - 0.1, p.z); b.rotation.y = -a * DEG; b.castShadow = true; scene.add(b);
      for (let k = 0; k < Math.round(w / 0.11); k++) if (r() < 0.75) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.05, 0.01), lit); s.position.set((k + 0.5) * 0.11 - w / 2, h * 0.12, l / 2 + 0.004); b.add(s); } }
    const pts = [], add = (p, c, s) => pts.push([p, c, s]); for (let k = 0; k < 72; k++) add(dir(k * 5, 0).multiplyScalar(R + 0.42).setY(0.2), '#FFB868', 0.085); corner.forEach(c => add(c.clone().add(V(0, 0.2, 0)), '#FFD9A8', 0.12)); const spr = softSprite(1);
    const lampSprite = (p, c, s, k = 1.5) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({map: spr, color: new THREE.Color(c).multiplyScalar(k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false})); m.position.copy(p); m.scale.setScalar(s); scene.add(m); return m; };
    pts.forEach(([p, c, s]) => lampSprite(p, c, s)); this.beacons = lamps.map(([p]) => lampSprite(p, '#FF5A3C', 0.34, 2.2));

    // the sky: stars, the Sun as a bright far star, Earth beside it, the rings of the signal, and the ringed planet this moon circles
    this.stars = stars(61, 7000, [0.5, 0.62, 0.6]); scene.add(this.stars);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.ShaderMaterial({uniforms: {...this.u, uSun: {value: SUN}}, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.); }',
      fragmentShader: /* glsl */`varying vec3 vD; uniform vec3 uSun; ${MARK} ${NOISE}
        void main(){ vec3 d = normalize(vD); float a = acos(clamp(dot(d, uSun), -1., 1.)), e = acos(clamp(dot(d, uFrom), -1., 1.));
          float band = exp(-pow(dot(d, normalize(vec3(.5, .62, .6))) * 3.1, 2.)), dust = vn(d * 6.) * .5 + vn(d * 15.) * .3 + vn(d * 38.) * .2; vec3 c = vec3(.026, .03, .042) * band * smoothstep(.28, .8, dust) * 1.7;
          c += vec3(1., .93, .82) * (smoothstep(.0066, .0040, a) * 5. + .6 * exp(-a * 60.) + .09 * exp(-a * 11.)) + vec3(.62, .84, 1.) * (smoothstep(.0021, .0012, e) * 6. + .5 * exp(-e * 260.));
          float u = (e * 46. - uT * 1.16); c += vec3(.42, .8, 1.) * mark(-u) * .105 * exp(-e * 5.) * smoothstep(.012, .05, e); gl_FragColor = vec4(c, 1.); }`})); sky.frustumCulled = false; sky.renderOrder = -4; scene.add(sky);
    const giant = new THREE.Group(); giant.position.copy(dir(27, 15).multiplyScalar(620)); const G = 74, gm = {uSun: {value: dir(-20, 26)}};
    const globe = new THREE.Mesh(new THREE.SphereGeometry(G, 96, 64), new THREE.ShaderMaterial({uniforms: gm, vertexShader: 'varying vec3 vN, vL; void main(){ vL = position; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 uSun; varying vec3 vN, vL; ${NOISE} void main(){ vec3 n = normalize(vN); float y = vL.y / ${G}., w = vn(vL * vec3(.02, .16, .02)) * .5 + vn(vL * vec3(.05, .5, .05)) * .25; float b = .5 + .5 * sin(y * 21. + w * 5.); vec3 c = mix(vec3(.34, .29, .25), vec3(.66, .56, .45), b * .7 + w * .4); float s = dot(n, uSun); gl_FragColor = vec4(c * smoothstep(-.04, .7, s) * .62, 1.); }`}));
    const ring = new THREE.Mesh(new THREE.RingGeometry(G * 1.32, G * 2.3, 200, 1), new THREE.ShaderMaterial({uniforms: gm, side: THREE.DoubleSide, transparent: true, depthWrite: false, vertexShader: 'varying vec3 vL, vW; void main(){ vL = position; vW = mat3(modelMatrix) * position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 uSun; varying vec3 vL, vW; ${NOISE} void main(){ float d = length(vL) / ${G}., f = vn(vec3(d * 46., 1., 1.)) * .6 + vn(vec3(d * 150., 5., 1.)) * .4; float a = f * smoothstep(1.32, 1.4, d) * (1. - smoothstep(2.2, 2.3, d)) * (1. - .85 * smoothstep(.02, .0, abs(d - 1.93) - .02)); float t = dot(vW, uSun); vec3 o = vW - uSun * t; float sh = t < 0. ? smoothstep(${G}. * .97, ${G}. * 1.02, length(o)) : 1.; gl_FragColor = vec4(vec3(.74, .66, .56) * .5 * mix(.05, 1., sh), a * .85); }`}));
    ring.rotation.x = Math.PI / 2; giant.add(globe, ring); giant.rotation.set(0.33, 0, -0.4); scene.add(giant);

    const sun = this.sun = new THREE.DirectionalLight('#FFE3BE', 5.4); sun.position.copy(SUN).multiplyScalar(90); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, {left: -26, right: 26, top: 20, bottom: -20, near: 1, far: 200}); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04; scene.add(sun, new THREE.HemisphereLight('#3E5874', '#1A2028', 0.8)); const giantLight = new THREE.DirectionalLight('#C2A78A', 0.35); giantLight.position.set(6, 5, 2); scene.add(giantLight);
    this.letters = letters; this.post = makePost(renderer, scene, cam, {bloom: 0.5, radius: 0.55, threshold: 0.85, vignette: 0.42, grain: 0.022, extra: [letters.pass()]});
  }
  code(x) { const C = [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 0, 0], u = x / 5.6, i = ((Math.floor(u) % 14) + 14) % 14, f = u - Math.floor(u) - 0.5; return C[i] ? Math.exp(-f * f * 30) : 0; }
  draw(t, seconds, h) {
    const s = t / seconds, k = s * s * (3 - 2 * s) * 0.55 + s * 0.45, cam = this.camera; this.stars.material.uniforms.uK.value = h / 1080;
    cam.position.set(3.4 - 2.2 * k, 1.15 + 2.5 * k, 14.6 - 3.1 * k); cam.up.set(0.03, 1, 0).normalize(); cam.lookAt(-0.55 + 0.2 * k, 2.95 + 0.55 * k, 0); cam.updateMatrixWorld();
    this.u.uT.value = t; const p = this.code(this.dome.position.dot(EARTH) + t * 13); this.throat.color.set('#BFEFFF').multiplyScalar(0.5 + 1.1 * p); this.glow.intensity = 6 + 4 * p;
    for (const b of this.beacons) b.material.opacity = 0.35 + 0.65 * smooth(0.55, 0.75, (t * 0.7) % 1); this.post.render(t);
  }
}
