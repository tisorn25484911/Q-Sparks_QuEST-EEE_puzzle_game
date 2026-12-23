// 2078: the colony world under attack. Real relief under a low, far Sun, settlements on its night side, and an Engineered warship.
import * as THREE from 'three';
import { DEG, stars, overlay, streaks, makePost, envFromPanels, rng, smooth, softSprite } from './look.js';

const ALT = 0.155, FOV = 40, AMP = 0.0105, NEAR = 2.2, FAR = 43, FAN = 104;   // height, view, relief; the fan of ground, in degrees

const TERRAIN = /* glsl */`
#define AMP ${AMP.toFixed(5)}
vec3 h33(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float gn(vec3 p){
  vec3 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.); vec4 a, b;
  #define G(o) dot(h33(i + o) * 2. - 1., f - o)
  a = vec4(G(vec3(0,0,0)), G(vec3(1,0,0)), G(vec3(0,1,0)), G(vec3(1,1,0))); b = vec4(G(vec3(0,0,1)), G(vec3(1,0,1)), G(vec3(0,1,1)), G(vec3(1,1,1)));
  vec4 z = mix(a, b, u.z); vec2 y = mix(z.xy, z.zw, u.y); return mix(y.x, y.y, u.x);
}
// one size of crater: a floor, a raised rim and a little ejecta, centred on the surface; old ones are worn down
float crater(vec3 p, float f, float share, float seed){
  vec3 q = p * f + seed, c0 = floor(q - .5); float h = 0.;
  for (int k = 0; k < 8; k++) {
    vec3 c = c0 + vec3(k & 1, (k >> 1) & 1, (k >> 2) & 1), r = h33(c); if (r.x > share) continue;
    vec3 v = h33(c + 19.7), m = c + .5 + (v - .5) * .5, s = normalize(m - seed) * f + seed; if (abs(length(m - seed) - f) > .5) continue;
    float R = mix(.07, .39, v.x * v.x * v.x), d = length(q - s) / R; if (d > 1.9) continue; d += gn(q * 5.) * .1;
    float bowl = smoothstep(.36, 1., d), peak = r.z > .55 ? exp(-d * d * 26.) * .36 : 0., age = mix(.35, 1., v.y);
    h += R * age * (d < 1. ? mix(-.56, .26, bowl * bowl) + peak : .26 * exp(-(d - 1.) * 3.6) * (1. - smoothstep(1.4, 1.9, d)));
  }
  return h / f;
}
// height above the reference sphere, in planet radii. px: size of a pixel on the ground, below which detail is left out
float height(vec3 p, float px){
  vec3 w = p + .035 * vec3(gn(p * 7.), gn(p * 7. + 9.), gn(p * 7. + 21.)); w += .004 * vec3(gn(p * 60.), gn(p * 60. + 9.), gn(p * 60. + 21.));
  float h = (gn(w * 3.1 + 4.) * .55 + gn(w * 7.3) * .3) * .6, mount = smoothstep(-.14, .3, gn(w * 4.7 + 31.)), a = .5, f = 9., ridge = 0., prev = 1.;
  for (int i = 0; i < 11; i++) { if (f * px > .45) break; float n = 1. - abs(gn(w * f + float(i) * 7.7)) * 1.9; n *= n; ridge += n * a * prev; prev = clamp(n * 1.25, 0., 1.); a *= .5; f *= 2.07; }
  h += (ridge - .35) * mix(.2, 1.1, mount);
  float c = crater(p, 6., .4, 11.) + crater(p, 13., .46, 37.) + crater(p, 29., .5, 71.);
  if (px < .003) c += crater(p, 66., .46, 113.) * .9; if (px < .0013) c += crater(p, 150., .42, 171.) * .8; if (px < .0006) c += crater(p, 340., .4, 233.) * .7;
  return AMP * h + c * .125;
}
// the fan: (across, outwards) from 0 to 1, to a point on the unit sphere
vec3 fan(vec2 u){ float a = radians(${NEAR.toFixed(1)}) * pow(${(FAR / NEAR).toFixed(6)}, u.y), b = radians(${FAN.toFixed(1)}) * (u.x - .5); return vec3(sin(a) * sin(b), cos(a), -sin(a) * cos(b)); }`;

const QUAD = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const HEIGHTS = `precision highp float; varying vec2 vUv; ${TERRAIN} void main(){ vec3 p = fan(vUv); float a = acos(p.y); gl_FragColor = vec4(height(p, .0003 + a * .0024), 0., 0., 1.); }`;
// Everything about the ground that does not change during the shot: sunlight with long shadows, its own colour, and its slope.
const BAKE = /* glsl */`
precision highp float; layout(location = 0) out vec4 oLit; layout(location = 1) out vec4 oBase; layout(location = 2) out vec4 oSlope;
uniform vec3 uSun; uniform vec2 uSize; varying vec2 vUv; ${TERRAIN}
void main(){
  vec3 p = fan(vUv); float a = acos(p.y), px = max(max(sin(a) * radians(${FAN.toFixed(1)}) / uSize.x, a * ${Math.log(FAR / NEAR).toFixed(4)} / uSize.y), 1.2e-5), e = px * 1.1;
  vec3 T = normalize(cross(p, vec3(.13, .97, .21))), B = cross(p, T); float h = height(p, px), hx = height(normalize(p + T * e), px), hy = height(normalize(p + B * e), px);
  vec3 n = normalize(p - T * (hx - h) / e - B * (hy - h) / e); float up = dot(p, uSun), sun = max(dot(n, uSun), 0.), sh = 1.;
  if (sun > 0. && up > -.14) { float s = px * 2.5, grow = 1.4; vec3 o = p * (1. + h + px * .8);   // walk towards the Sun over the relief
    for (int i = 0; i < 20; i++) { vec3 q = o + uSun * s; float r = length(q), g = r - 1. - height(q / r, max(px * 1.5, s * .035)); sh = min(sh, .5 + g / (s * .03)); if (sh < 0. || r > 1.03) break; s *= grow; } sh = clamp(sh, 0., 1.); }
  float slope = 1. - dot(n, p), tone = gn(p * 5.1 + 77.) * .5 + gn(p * 23.) * .24 + gn(p * 140.) * .16, lay = h / AMP;
  vec3 base = mix(vec3(.5, .25, .115), vec3(.7, .42, .22), smoothstep(-.35, .4, tone)); base = mix(base, vec3(.19, .095, .07), smoothstep(.05, .34, slope + tone * .14));
  base = mix(base, base * vec3(.6, .55, .55), smoothstep(.1, -.6, lay)); base = mix(base, vec3(.74, .75, .78), smoothstep(.5, .95, lay + tone * .8) * (1. - smoothstep(.12, .4, slope)) * .7);
  float low = smoothstep(-.02, .12, up); vec3 sunC = mix(vec3(1., .46, .2), vec3(1., .83, .62), low) * smoothstep(-.012, .03, up) * 4.4;
  float open = .5 + .5 * dot(n, normalize(p + uSun * .9)); vec3 sky = mix(vec3(.008, .01, .015), vec3(.05, .042, .046), smoothstep(-.2, .1, up)) * (.25 + .9 * open * open);
  oLit = vec4(base * (sunC * sun * sh + sky), low); oBase = vec4(base, 1.); oSlope = vec4(n * .5 + .5, 1.);
}`;

const SCATTER = /* glsl */`
vec2 sph(vec3 o, vec3 d, float r){ float b = dot(o, d), c = dot(o, o) - r * r, h = b * b - c; if (h < 0.) return vec2(1e9, -1e9); h = sqrt(h); return vec2(-b - h, -b + h); }
// thin, dusty air: tan where the light is spread, pale blue close to the Sun, as on Mars
vec3 scatter(vec3 ro, vec3 rd, float tEnd, out vec3 through){
  const float RA = 1.05, H = .0062; const vec3 EXT = vec3(3.2, 5., 7.6);
  vec2 ta = sph(ro, rd, RA); through = vec3(1.); if (ta.y <= 0.) return vec3(0.);
  float t0 = max(ta.x, 0.), t1 = min(ta.y, tEnd), st = (t1 - t0) / 22., od = 0.; vec3 sum = vec3(0.);
  for (int i = 0; i < 22; i++) {
    vec3 p = ro + rd * (t0 + (float(i) + .5) * st); float r = length(p), d = exp(-(r - 1.) / H) * st; od += d;
    float c = dot(p / r, uSun), graze = r * sqrt(max(0., 1. - c * c)); if (c < 0. && graze < .996) continue;
    float air = exp(-(max(graze, 1.) - 1.) / H) * (c < 0. ? 2. : 1.) * H * 7. / (.6 + abs(c) * 14.);   // the light's own path through the air
    sum += exp(-EXT * (od + air)) * d * smoothstep(.994, 1.002, c < 0. ? graze : 1.01);
  }
  through = exp(-EXT * od); float mu = dot(rd, uSun), near = .28 / pow(1. + .72 * .72 - 1.44 * mu, 1.5);
  return sum * (vec3(1., .57, .33) * (.55 + .45 * mu * mu) * 5.2 + vec3(.62, .8, 1.) * near * 1.3);
}`;
const Ground = {
  vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: /* glsl */`
    precision highp float; ${TERRAIN}
    uniform sampler2D uLit, uBase, uSlope; uniform vec3 uSun; uniform float uPix, uTime; uniform vec4 uCity[9]; uniform float uLife[9]; uniform vec4 uHit[16]; uniform float uAge[16]; varying vec2 vUv; varying vec3 vW; ${SCATTER}
    void main(){
      vec3 p = normalize(vW), V = cameraPosition - vW; float dist = length(V), px = max(dist * uPix, 1.2e-5); V /= dist;
      vec4 lit = texture2D(uLit, vUv); vec3 base = texture2D(uBase, vUv).rgb, n = normalize(texture2D(uSlope, vUv).rgb * 2. - 1.), col = lit.rgb;
      // the settlements: crooked blocks of streets, bright until they are hit, then embers
      for (int i = 0; i < 9; i++) {
        vec3 c = uCity[i].xyz; float R = uCity[i].w; vec3 d = p - c; float r = length(d) / R; if (r > 1.6) continue;
        vec3 a = normalize(cross(c, vec3(.3, .9, .1))), b = cross(c, a); vec2 q = vec2(dot(d, a), dot(d, b)) / R + .05 * vec2(gn(p * 210.), gn(p * 210. + 40.));
        float w = px / R, bs = 5.; vec2 g = q * mat2(.8, -.6, .6, .8) * bs, cell = floor(g), f = abs(fract(g) - .5); vec3 rnd = h33(vec3(cell, float(i) + 2.)), one = h33(vec3(floor(q * 64.), 3.));
        float street = max(smoothstep(.46 - w * bs, .5, f.x) * step(.4, rnd.x), smoothstep(.46 - w * bs, .5, f.y) * step(.4, rnd.y)), avenue = smoothstep(.014 + w, 0., min(min(abs(q.x + q.y * .3), abs(q.y - q.x * .25)), abs(r - .42)));
        float edge = pow(smoothstep(1.3, .0, r + gn(p * 60. + 5.) * 1.1 + gn(p * 240.) * .45), 1.9), live = smoothstep(uLife[i] - .25, uLife[i] + .25, 1.3 - r + gn(p * 90.) * .3);
        float ember = pow(max(0., gn(p * 420. + vec3(0., uTime * .3, 0.)) * .5 + .24), 2.) * 5.5 * smoothstep(1.1, .1, r + gn(p * 75.) * .6) * (1. - live);
        col += (vec3(1., .5, .18) * ((pow(one.x, 7.) * 2.2 + street * .13 + avenue * .3) * edge + .16 * exp(-r * r * 4.)) * live * 1.25 + vec3(1., .3, .08) * ember * 1.6) * (1. - .85 * lit.a);
      }
      // strikes light the ground around them, and push a ring of dust outwards
      for (int i = 0; i < 16; i++) {
        if (uAge[i] <= 0.) continue; vec3 s = uHit[i].xyz, L = s * 1.007 - vW; float d2 = dot(L, L), d = length(p - s), R = .036 * (1. - exp(-uAge[i] * 1.4));
        col += base * vec3(1., .5, .22) * uHit[i].w * (max(dot(n, L / sqrt(d2)), 0.) + .05) * .00066 / (d2 + .00004) + vec3(1., .72, .44) * uHit[i].w * exp(-d * d / .0000036) * 4.;
        col += vec3(1., .5, .25) * exp(-pow((d - R) / .0011, 2.)) * exp(-uAge[i] * 1.8) * (.35 + max(dot(n, normalize(p - s)), 0.)) * .4;
      }
      vec3 through, air = scatter(cameraPosition, -V, dist, through); gl_FragColor = vec4(col * through + air, 1.);
    }`
};
const Sky = {
  vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `precision highp float; uniform vec3 uSun; varying vec3 vW; ${SCATTER} void main(){ vec3 th; gl_FragColor = vec4(scatter(cameraPosition, normalize(vW - cameraPosition), 1e8, th), 1.); }`
};

// Draw a shader once into a texture, in tiles, so that no single job holds the graphics card for long.
function render(renderer, rt, material, tiles) {
  const scene = new THREE.Scene(), cam = new THREE.Camera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material), {width: W, height: H} = rt; quad.frustumCulled = false; scene.add(quad); rt.scissorTest = tiles > 1;
  for (let y = 0; y < tiles; y++) for (let x = 0; x < tiles; x++) { if (tiles > 1) rt.scissor.set(Math.floor(x * W / tiles), Math.floor(y * H / tiles), Math.ceil(W / tiles), Math.ceil(H / tiles)); renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.getContext().finish(); }
  renderer.setRenderTarget(null); quad.geometry.dispose(); material.dispose();
}

// The Engineered warship: a long body that splits into two prongs, plated below in hundreds of blocks of machinery.
function warship(env) {
  const ship = new THREE.Group(), r = rng(41), lerp = (k, a) => { for (let i = 1; i < k.length; i++) if (a <= k[i][0] || i === k.length - 1) { const [z0, v0] = k[i - 1], [z1, v1] = k[i], u = Math.max(0, Math.min(1, (a - z0) / (z1 - z0))); return v0 + (v1 - v0) * u; } };
  const metal = new THREE.MeshStandardMaterial({color: 0x2A2D31, metalness: 0.5, roughness: 0.55, envMap: env, envMapIntensity: 0.7, side: THREE.DoubleSide}), plate = new THREE.MeshStandardMaterial({color: 0xffffff, metalness: 0.45, roughness: 0.5, envMap: env, envMapIntensity: 0.7});
  const inner = [[-6, 1.5], [2, 2.0], [14, 2.9], [22, 2.7]], outer = [[-6, 7.2], [2, 6.4], [14, 4.6], [22, 2.95]], body = [[-21, 8.6], [-15, 8.8], [-6, 7.2]], deep = [[-21, 1.5], [-10, 1.7], [0, 1.15], [12, 0.6], [22, 0.12]];
  // a hull is a stack of eight-sided sections along z
  const loft = (zs, lo, hi) => { const P = [], ring = z => { const a = lo(z), b = hi(z), d = lerp(deep, z), c = Math.min(0.55, (b - a) * 0.22), t = d * 0.95; return [[a + c, -d], [b - c, -d], [b, -d * 0.45], [b, t * 0.4], [b - c * 1.6, t], [a + c * 1.6, t], [a, t * 0.4], [a, -d * 0.45]].map(([x, y]) => [x, y, z]); };
    for (let i = 1; i < zs.length; i++) { const A = ring(zs[i - 1]), B = ring(zs[i]); for (let k = 0; k < 8; k++) { const m = (k + 1) % 8; P.push(...A[k], ...B[k], ...B[m], ...A[k], ...B[m], ...A[m]); } }
    for (const [z, f] of [[zs[0], 1], [zs[zs.length - 1], -1]]) { const A = ring(z); for (let k = 1; k < 7; k++) P.push(...A[0], ...(f > 0 ? A[k] : A[k + 1]), ...(f > 0 ? A[k + 1] : A[k])); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, metal); m.castShadow = m.receiveShadow = true; ship.add(m); };
  const steps = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
  loft(steps(-6, 22, 14), z => lerp(inner, z), z => lerp(outer, z)); loft(steps(-6, 22, 14), z => -lerp(outer, z), z => -lerp(inner, z)); loft(steps(-21, -5.6, 6), z => -lerp(body, z), z => lerp(body, z));
  // plating: split every surface again and again, and give each piece its own thickness
  const blocks = [], split = (u0, u1, z0, z1, at) => { const wide = (u1 - u0) * at.w((z0 + z1) / 2), long = z1 - z0; if (Math.max(wide, long) < 0.2 + r() * 0.72 || (Math.max(wide, long) < 1.5 && r() < 0.1)) { blocks.push([u0, u1, z0, z1, at]); return; }
    const k = 0.32 + r() * 0.36; if (wide > long * (0.7 + r() * 0.6)) { const m = u0 + (u1 - u0) * k; split(u0, m, z0, z1, at); split(m, u1, z0, z1, at); } else { const m = z0 + (z1 - z0) * k; split(u0, u1, z0, m, at); split(u0, u1, m, z1, at); } };
  const side = s => ({w: z => lerp(outer, z) - lerp(inner, z) - 0.9, x: (u, z) => s * (lerp(inner, z) + 0.45 + u * Math.max(0.05, lerp(outer, z) - lerp(inner, z) - 0.9))}), hullAt = s => ({w: z => lerp(body, z) - 1.6, x: (u, z) => s * (1.1 + u * (lerp(body, z) - 1.6))});
  for (const s of [-1, 1]) { split(0, 1, -5.8, 18.5, side(s)); split(0, 1, -20.6, -6, hullAt(s)); }
  const box = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), plate, blocks.length * 2), m4 = new THREE.Matrix4(), tint = new THREE.Color(); let n = 0;
  const put = (x, y, z, w, h, l, c) => { m4.makeScale(w, h, l).setPosition(x, y, z); box.setMatrixAt(n, m4); box.setColorAt(n++, tint.setRGB(c * 0.92, c, c * 1.12)); };
  for (const [u0, u1, z0, z1, at] of blocks) { const z = (z0 + z1) / 2, x0 = at.x(u0, z), x1 = at.x(u1, z), w = Math.abs(x1 - x0) - 0.035, l = z1 - z0 - 0.035, t = 0.03 + 0.2 * r() ** 3.4, y = -lerp(deep, z), c = 0.055 + 0.085 * r(); if (w <= 0.02 || l <= 0.02) continue;
    put((x0 + x1) / 2, y - t / 2, z, w, t + 0.04, l, c); if (r() < 0.62) { const v = 0.03 + 0.12 * r(); put((x0 + x1) / 2 + (r() - 0.5) * w * 0.5, y - t - v / 2, z + (r() - 0.5) * l * 0.5, w * (0.15 + 0.4 * r()), v, l * (0.15 + 0.4 * r()), c * 1.25); } }
  box.count = n; box.castShadow = box.receiveShadow = true; ship.add(box);
  // lights: rows of small windows, a lit trench down the middle, and the furnace between the prongs
  const lit = (c, k) => new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(k)}), wins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.045, 0.03, 0.1), lit('#FFD9A8', 3.2), 620); let q = 0;
  for (let i = 0; i < 620; i++) { const s = r() < 0.5 ? -1 : 1, z = -20 + Math.floor(r() * 150) * 0.27, e = z > -6 ? (r() < 0.5 ? lerp(inner, z) + 0.02 : lerp(outer, z) - 0.02) : lerp(body, z) - 0.02; if (z > 19) continue; m4.makeTranslation(s * e, -lerp(deep, z) * (0.42 - 0.3 * Math.floor(r() * 3) / 3), z); wins.setMatrixAt(q++, m4); }
  wins.count = q; ship.add(wins);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 14.6), new THREE.MeshStandardMaterial({color: 0x15171a, roughness: 0.8})); floor.position.set(0, -1.52, -13.4); ship.add(floor);
  for (const x of [-0.86, 0.86]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 14.2), lit('#FF8A3C', 3.4)); rail.position.set(x, -1.62, -13.4); ship.add(rail); }
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.62, 32, 20), lit('#FF9A4E', 5)); eye.position.set(0, -0.55, -4.9); ship.add(eye); const ringMat = plate.clone(); ringMat.color.set(0x3a3e44);
  for (const k of [0.95, 1.3]) { const t = new THREE.Mesh(new THREE.TorusGeometry(k, 0.12, 10, 48), ringMat); t.rotation.x = Math.PI / 2; t.position.set(0, -0.72, -4.9); t.castShadow = true; ship.add(t); }
  const lamp = new THREE.PointLight('#FF8A3C', 60, 12, 1.8); lamp.position.set(0, -1.5, -4.2); ship.add(lamp);
  // engines
  const glow = softSprite(1), jets = []; for (const y of [-0.8, -0.1, 0.6]) for (const x of [-4.4, 4.4]) { const j = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.13, 0.12), lit('#FF9A55', 3.2)); j.position.set(x, y, -21.05); ship.add(j);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({map: glow, color: new THREE.Color('#FF7A38').multiplyScalar(0.16), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false})); s.position.set(x, y, -21.7); s.scale.set(13, 2.4, 1); ship.add(s); jets.push(s); }
  return {ship, eye, lamp, jets};
}

export class Colony {
  constructor(renderer, letters) {
    const scene = this.scene = new THREE.Scene(), cam = this.camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.004, 60); scene.background = new THREE.Color('#020305'); this.stars = stars(23); scene.add(this.stars);
    this.view(0.5); cam.updateMatrixWorld();
    const onGround = (x, y) => { const d = new THREE.Vector3(x, y, 0.5).unproject(cam).sub(cam.position).normalize(), o = cam.position, b = o.dot(d), h = b * b - (o.lengthSq() - 1); return o.clone().addScaledVector(d, -b - Math.sqrt(Math.max(h, 0))).normalize(); };
    const az = 60 * DEG, el = -6.5 * DEG; this.sun = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    const cities = [[-0.60, 0.07, .021], [-0.27, -0.05, .015], [-0.87, -0.04, .014], [-0.31, 0.16, .02], [0.17, -0.52, .010], [-0.55, -0.17, .010], [0.02, 0.07, .013], [-0.02, -0.27, .012], [0.27, -0.2, .008]];
    this.city = cities.map(([x, y, s]) => new THREE.Vector4(...onGround(x, y).toArray(), s));
    // when each strike lands (seconds), on which settlement, and how hard; the ring of its blast grows afterwards
    const r = rng(9); this.strikes = [[0.55, 0], [1.25, 3], [1.9, 1], [2.45, 0], [3.0, 6], [3.55, 2], [4.0, 3], [4.5, 1], [4.95, 5], [5.4, 0], [5.85, 6], [6.3, 8], [6.75, 1], [7.15, 3], [7.5, 7], [7.85, 0]].map(([t, c]) => {
      const a = r() * 6.28, d = cities[c][2] * Math.sqrt(r()) * 0.75, C = new THREE.Vector3(...this.city[c].toArray()), T = new THREE.Vector3(0.3, 0.9, 0.1).cross(C).normalize(), B = C.clone().cross(T), dir = C.clone().addScaledVector(T, Math.cos(a) * d).addScaledVector(B, Math.sin(a) * d).normalize();
      return {t, c, dir, k: 0.65 + 0.5 * r(), from: dir.clone().multiplyScalar(1.1).addScaledVector(T, 0.05 + 0.05 * r()).addScaledVector(B, -0.04)}; });
    // the ground, worked out once: real relief for the outline, and a fine map of its light, colour and slope
    const R = 1150, A = 1500, hrt = new THREE.WebGLRenderTarget(A + 1, R + 1, {type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false}), hs = new Float32Array((A + 1) * (R + 1) * 4);
    render(renderer, hrt, new THREE.ShaderMaterial({vertexShader: `varying vec2 vUv; void main(){ vUv = (uv * vec2(${A + 1}., ${R + 1}.) - .5) / vec2(${A}., ${R}.); gl_Position = vec4(position.xy, 0., 1.); }`, fragmentShader: HEIGHTS}), 1); renderer.readRenderTargetPixels(hrt, 0, 0, A + 1, R + 1, hs); hrt.dispose();
    const pos = new Float32Array((R + 1) * (A + 1) * 3), uv = new Float32Array((R + 1) * (A + 1) * 2), idx = new Uint32Array(R * A * 6); let q = 0, k = 0, v = 0;
    for (let i = 0; i <= R; i++) { const a = NEAR * DEG * Math.pow(FAR / NEAR, i / R); for (let j = 0; j <= A; j++) { const b = (j / A - 0.5) * FAN * DEG, m = 1 + hs[(i * (A + 1) + j) * 4]; pos[q++] = Math.sin(a) * Math.sin(b) * m; pos[q++] = Math.cos(a) * m; pos[q++] = -Math.sin(a) * Math.cos(b) * m; uv[v++] = j / A; uv[v++] = i / R; } }
    for (let i = 0; i < R; i++) for (let j = 0; j < A; j++) { const a = i * (A + 1) + j, b = a + A + 1; idx[k++] = a; idx[k++] = a + 1; idx[k++] = b; idx[k++] = b; idx[k++] = a + 1; idx[k++] = b + 1; }
    const W = 6144, H = 4096, map = new THREE.WebGLRenderTarget(W, H, {count: 3, type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 16});
    for (const t of map.textures.slice(1)) t.type = THREE.UnsignedByteType;
    render(renderer, map, new THREE.ShaderMaterial({glslVersion: THREE.GLSL3, vertexShader: QUAD.replace('varying', 'out'), fragmentShader: BAKE.replace('varying vec2 vUv', 'in vec2 vUv'), uniforms: {uSun: {value: this.sun}, uSize: {value: new THREE.Vector2(W, H)}}}), 6);
    for (const t of map.textures) { t.generateMipmaps = true; const gl = renderer.getContext(); renderer.properties.get(t); renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(t).__webglTexture); gl.generateMipmap(gl.TEXTURE_2D); renderer.state.unbindTexture(); }
    const u = this.u = {uSun: {value: this.sun}, uPix: {value: 0}, uTime: {value: 0}, uLit: {value: map.textures[0]}, uBase: {value: map.textures[1]}, uSlope: {value: map.textures[2]}, uCity: {value: this.city}, uLife: {value: new Array(9).fill(0)}, uHit: {value: this.strikes.map(s => new THREE.Vector4(...s.dir.toArray(), 0))}, uAge: {value: new Array(16).fill(0)}};
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    const ground = new THREE.Mesh(g, new THREE.ShaderMaterial({...Ground, uniforms: u, side: THREE.DoubleSide})); ground.frustumCulled = false; scene.add(ground);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1.6, 64, 48), new THREE.ShaderMaterial({...Sky, uniforms: {uSun: u.uSun}, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); sky.renderOrder = 2; scene.add(sky);
    this.rods = streaks(16, '#FFD2A0'); this.rods.mesh.renderOrder = 3; scene.add(this.rods.mesh);
    // the warship has a scene of its own, in units that suit it, seen by a camera that never moves
    const ws = this.shipScene = new THREE.Scene(), wc = this.shipCam = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.1, 600), env = envFromPanels(renderer, {background: 0x020203, room: 0x050506, panels: [{color: '#FFB27A', intensity: 1.5, pos: [4, -3.5, -2], size: [9, 6], lookAt: [0, 0, 0]}, {color: '#FFE2BC', intensity: 5, pos: [7, 0.5, -2], size: [0.8, 0.8], lookAt: [0, 0, 0]}, {color: '#31445A', intensity: 0.8, pos: [-5, 4, 2], size: [6, 6], lookAt: [0, 0, 0]}]});
    Object.assign(this, warship(env)); ws.add(this.ship);
    this.fleet = [[-0.62, 0.62, 210, 0.3], [0.5, 0.88, 330, -0.2]].map(([x, y, d, roll]) => { const f = this.ship.clone(); f.traverse(o => { o.castShadow = o.receiveShadow = false; }); ws.add(f); return {f, x, y, d, roll}; });
    const key = this.key = new THREE.DirectionalLight('#FFE2C4', 4.6); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); Object.assign(key.shadow.camera, {left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 130}); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; ws.add(key, key.target);
    ws.add(new THREE.HemisphereLight('#26323F', '#B0774E', 6)); this.flash = new THREE.PointLight('#FF9A55', 0, 90, 1.3); ws.add(this.flash);
    this.letters = letters; this.post = makePost(renderer, scene, cam, {bloom: 0.55, radius: 0.55, threshold: 0.85, vignette: 0.42, grain: 0.022, extra: [overlay(ws, wc), letters.pass()]});
  }
  view(s) {   // s: share of the shot. The camera flies on over the ground, level, looking down to the edge of the world.
    const a = (-1.2 + 4.2 * s) * DEG, cam = this.camera, up = new THREE.Vector3(0, Math.cos(a), -Math.sin(a)), fwd = new THREE.Vector3(0, -Math.sin(a), -Math.cos(a)), pitch = Math.acos(1 / (1 + ALT)) + 6.2 * DEG;
    cam.position.copy(up).multiplyScalar(1 + ALT); cam.up.copy(up); cam.lookAt(cam.position.clone().addScaledVector(fwd, Math.cos(pitch)).addScaledVector(up, -Math.sin(pitch))); cam.rotateZ(-0.035);
  }
  draw(t, seconds, h) {
    this.view(t / seconds); const u = this.u, hit = k => (k < 0 ? 0 : k < 0.1 ? k / 0.1 : Math.exp(-(k - 0.1) * 2.3)); u.uPix.value = 2 * Math.tan(FOV / 2 * DEG) / h; u.uTime.value = t; this.stars.material.uniforms.uK.value = h / 1080;
    let sum = 0; this.strikes.forEach((s, i) => { const k = t - s.t, f = (t - s.t + 0.5) / 0.5; u.uHit.value[i].w = s.k * hit(k); u.uAge.value[i] = Math.max(0, k); sum += s.k * hit(k);
      const on = f > 0 && f < 1.25, at = x => s.from.clone().lerp(s.dir, Math.max(0, Math.min(1, x))); this.rods.set(i, at(f - 0.28), at(f), on ? 1.6 * smooth(0, 0.3, f) : 0, 1.6); });
    this.city.forEach((c, i) => { let d = 0; for (const s of this.strikes) if (s.c === i) d += 0.6 * smooth(s.t, s.t + 1.6, t); u.uLife.value[i] = Math.min(1.7, d) - 0.3; });
    // the warship comes from behind and above, and draws away towards the edge of the world
    const s = -17.5 + 9 * t + 0.42 * t * t, D = new THREE.Vector3(0.13, 0.115, -1).normalize(), U = new THREE.Vector3(0, 1, 0).addScaledVector(D, -D.y).normalize().applyAxisAngle(D, 0.16), X = new THREE.Vector3().crossVectors(U, D);
    this.ship.matrixAutoUpdate = false; this.ship.matrix.makeBasis(X, U, D).setPosition(D.clone().multiplyScalar(s).addScaledVector(U, 3.9).add(new THREE.Vector3(-1.2, 0, 0))); this.ship.updateMatrixWorld(true);
    const C = new THREE.Vector3().setFromMatrixPosition(this.ship.matrix); this.key.target.position.copy(C); this.key.position.copy(C).add(new THREE.Vector3(40, -30, -18)); this.flash.position.set(-14, -12, -30); this.flash.intensity = 420 * Math.min(1.2, sum);
    const k = Math.tan(FOV / 2 * DEG); for (const {f, x, y, d, roll} of this.fleet) { const D2 = new THREE.Vector3(0.75, -0.1, -0.62).normalize(), U2 = new THREE.Vector3(0, 1, 0).addScaledVector(D2, -D2.y).normalize().applyAxisAngle(D2, roll);   // two more, far off
      f.matrixAutoUpdate = false; f.matrix.makeBasis(new THREE.Vector3().crossVectors(U2, D2), U2, D2).setPosition(new THREE.Vector3(x * k * 16 / 9 * d, y * k * d, -d).addScaledVector(D2, t * 2.2)); f.updateMatrixWorld(true); }
    const pulse = 0.85 + 0.15 * Math.sin(t * 5); this.eye.material.color.set('#FF9A4E').multiplyScalar(4.5 * pulse); this.lamp.intensity = 60 * pulse;
    this.post.render(t);
  }
}
