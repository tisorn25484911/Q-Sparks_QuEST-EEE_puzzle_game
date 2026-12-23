// The dispatch: the night side of Earth from orbit, 2102. The planet is drawn from real imagery (Solar System Scope,
// CC BY 4.0, based on NASA imagery), lit by the Moon and by the first twilight on the far horizon.
// A few last lights survive in the old cities, the signal pulses from the ruined city on the coast, and the scout
// ship comes in above the limb. Thin atmosphere and airglow are ray-marched; the stars are generated.
import * as THREE from 'three';
import { envFromPanels, softSprite, clamp01, rng, smooth } from './core.js';

const DEG = Math.PI / 180;
const dirLL = (lat, lon) => new THREE.Vector3(Math.cos(lat * DEG) * Math.sin(lon * DEG), Math.sin(lat * DEG), Math.cos(lat * DEG) * Math.cos(lon * DEG));
// The ruined city, where the signal starts: the southern tip of the Malay Peninsula.
const BEACON = dirLL(1.29, 103.85);
// The camera hangs about 1,900 km above the Indian Ocean, looking north-east along the Strait of Malacca.
const CAM = {lat: -15.2, lon: 89.8, alt: 0.3, heading: 40.5};
// The Sun is below the far eastern horizon, so dawn is only a thin arc on the limb.
const SUN = dirLL(9.5, 213.0);
const PERIOD = 3.0; // seconds between pulses of the signal
const FALL = 5.2; // seconds the scout takes to go down through the cloud (the page's first passage lasts as long)

const EarthShader = {
  uniforms: {
    uDay: {value: null}, uClouds: {value: null}, uNight: {value: null}, uLand: {value: null},
    uCrop: {value: new THREE.Vector4(-Math.PI, Math.PI, -Math.PI / 2, Math.PI / 2)},
    uSun: {value: SUN.clone()}, uMoon: {value: new THREE.Vector3(0, 1, 0)}, uBeacon: {value: BEACON.clone()},
    uTime: {value: 0}, uFade: {value: 0}, uPeriod: {value: PERIOD}, uLights: {value: 1}
  },
  vertexShader: /* glsl */`
    varying vec3 vN; varying vec3 vW;
    void main(){ vN = normalize(position); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */`
    uniform sampler2D uDay, uClouds, uNight, uLand;
    uniform vec4 uCrop; uniform vec3 uSun, uMoon, uBeacon; uniform float uTime, uFade, uPeriod, uLights;
    varying vec3 vN; varying vec3 vW;
    vec2 ll(vec3 n){ return vec2(atan(n.x, n.z), asin(clamp(n.y, -1.0, 1.0))); }
    vec2 cuv(vec2 l){ return vec2((l.x - uCrop.x) / (uCrop.y - uCrop.x), (l.y - uCrop.z) / (uCrop.w - uCrop.z)); }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main(){
      vec3 n = normalize(vN), V = normalize(cameraPosition - vW);
      vec2 l = ll(n), uv = cuv(l);
      vec3 day = texture2D(uDay, uv).rgb;
      day = mix(vec3(dot(day, vec3(0.3, 0.59, 0.11))), day, 0.5);   // moonlight washes out colour
      float water = 1.0 - smoothstep(0.3, 0.7, texture2D(uLand, uv).r);
      vec2 drift = vec2(sin(uTime * 0.05) * 0.008, 0.0);   // clouds sway slowly; bounded, so the dispatch can stay open for hours
      float c = smoothstep(0.1, 0.92, texture2D(uClouds, cuv(l + drift)).r);
      float cs = smoothstep(0.1, 0.92, texture2D(uClouds, cuv(l + drift + vec2(0.0035, -0.0025))).r);
      float sd = dot(n, uSun), md = max(dot(n, uMoon), 0.0);
      float sunLit = smoothstep(-0.03, 0.12, sd);
      float twi = smoothstep(-0.3, 0.0, sd) * (1.0 - sunLit);
      vec3 moonC = vec3(0.42, 0.56, 0.86) * 0.085;
      vec3 light = vec3(1.0, 0.93, 0.84) * 2.2 * sunLit * max(sd, 0.0) + moonC * md + vec3(1.0, 0.5, 0.28) * 0.07 * twi * twi + vec3(0.006, 0.009, 0.015);
      vec3 ground = day * light * (1.0 - 0.5 * cs * md);
      vec3 Hm = normalize(uMoon + V), Hs = normalize(uSun + V);
      float gm = pow(max(dot(n, Hm), 0.0), 90.0), gs = pow(max(dot(n, Hs), 0.0), 160.0) * sunLit;
      ground += water * (1.0 - c) * (moonC * gm * 0.3 + vec3(1.0, 0.78, 0.55) * gs * 1.6);
      vec3 col = mix(ground, vec3(0.93, 0.95, 1.0) * light * 1.08, c * 0.94);
      // the last lights: one lit patch in thirty of the old cities still burns, dim and warm
      float nl = texture2D(uNight, uv).r;
      float keep = step(0.965, hash(floor(l * 1400.0)));
      col += vec3(1.0, 0.58, 0.25) * pow(nl, 1.6) * keep * 0.55 * uLights * (1.0 - 0.8 * c) * (1.0 - sunLit);
      // the signal: a point of light on the coast and a ring of light travelling out from it
      float d = acos(clamp(dot(n, uBeacon), -1.0, 1.0));
      float ph = fract(uTime / uPeriod);
      float ring = exp(-pow((d - ph * 0.06) / 0.0011, 2.0)) * pow(1.0 - ph, 1.8) * smoothstep(0.0, 0.05, ph);
      float halo = exp(-pow(d / 0.005, 2.0)) * (0.55 + 0.45 * exp(-ph * 5.0));
      col += vec3(0.72, 0.92, 1.0) * (halo * 0.6 + ring * 0.75);
      float mu = clamp(dot(n, V), 0.0, 1.0);
      col = mix(col, col * 0.5 + vec3(0.01, 0.018, 0.034), pow(1.0 - mu, 4.0) * 0.55);
      gl_FragColor = vec4(col * uFade, 1.0);
    }`
};

// Thin atmosphere: Rayleigh and Mie scattering of the hidden Sun along each view ray, and the green airglow layer
// about 100 km up that rings the night side. Scale heights are slightly exaggerated so the limb reads at this size.
const AtmoShader = {
  uniforms: {uSun: {value: SUN.clone()}, uSunI: {value: 18.0}, uGlow: {value: 1.0}},
  vertexShader: /* glsl */`
    varying vec3 vW;
    void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */`
    uniform vec3 uSun; uniform float uSunI, uGlow; varying vec3 vW;
    const float RA = 1.045, HR = 0.0017, HM = 0.0009;
    const vec3 BR = vec3(27.0, 63.5, 155.0); const float BM = 36.0;
    vec2 sph(vec3 ro, vec3 rd, float r){ float b = dot(ro, rd), c = dot(ro, ro) - r * r, h = b * b - c; if (h < 0.0) return vec2(1e9, -1e9); h = sqrt(h); return vec2(-b - h, -b + h); }
    vec2 sunDepth(vec3 p){
      vec2 tp = sph(p, uSun, 1.0); if (tp.x > 0.0 && tp.x < 1e8) return vec2(1e4);
      float L = sph(p, uSun, RA).y, st = L / 4.0; vec2 od = vec2(0.0);
      for (int j = 0; j < 4; j++){ float h = length(p + uSun * (float(j) + 0.5) * st) - 1.0; od += vec2(exp(-h / HR), exp(-h / HM)) * st; }
      return od;
    }
    void main(){
      vec3 ro = cameraPosition, rd = normalize(vW - ro);
      vec2 ta = sph(ro, rd, RA); if (ta.y <= 0.0) discard;
      float t0 = max(ta.x, 0.0), t1 = ta.y;
      vec2 tp = sph(ro, rd, 1.0); bool ground = tp.x > 0.0 && tp.x < 1e8; if (ground) t1 = min(t1, tp.x);
      // looking straight down into the deep night: only the airglow matters
      bool dark = ground && dot(normalize(ro + rd * tp.x), uSun) < -0.3;
      float st = (t1 - t0) / 12.0;
      vec3 sumR = vec3(0.0), sumM = vec3(0.0); float glow = 0.0; vec2 odV = vec2(0.0);
      for (int i = 0; i < 12; i++){
        vec3 p = ro + rd * (t0 + (float(i) + 0.5) * st);
        float h = length(p) - 1.0;
        vec2 dens = vec2(exp(-h / HR), exp(-h / HM)) * st;
        odV += dens;
        if (!dark) {
          vec2 odS = sunDepth(p);
          vec3 T = exp(-(BR * (odS.x + odV.x) + BM * 1.1 * (odS.y + odV.y)));
          sumR += T * dens.x; sumM += T * dens.y;
        }
        float tang = 1.0 - abs(dot(normalize(p), rd));
        glow += exp(-pow((h - 0.0157) / 0.0009, 2.0)) * st * exp(-BR.g * odV.x) * tang * tang * tang * tang;
      }
      float mu = dot(rd, uSun), g = 0.76;
      float pR = 0.0596831 * (1.0 + mu * mu);
      float pM = 0.1193662 * (1.0 - g * g) * (1.0 + mu * mu) / ((2.0 + g * g) * pow(1.0 + g * g - 2.0 * g * mu, 1.5));
      vec3 col = uSunI * (sumR * BR * pR + sumM * BM * pM) + vec3(0.32, 0.9, 0.62) * glow * 1.3 * uGlow;
      gl_FragColor = vec4(col, 1.0);
    }`
};

const MoonShader = {
  uniforms: {uMap: {value: null}, uSun: {value: SUN.clone()}, uEarth: {value: new THREE.Vector3()}, uFade: {value: 0}},
  vertexShader: /* glsl */`
    varying vec3 vN; varying vec2 vUv;
    void main(){ vN = normalize((modelMatrix * vec4(normal, 0.0)).xyz); vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D uMap; uniform vec3 uSun, uEarth; uniform float uFade; varying vec3 vN; varying vec2 vUv;
    void main(){
      vec3 n = normalize(vN), a = texture2D(uMap, vUv).rgb;
      float s = max(dot(n, uSun), 0.0), e = max(dot(n, uEarth), 0.0);
      vec3 col = a * (pow(s, 0.7) * 1.25 + e * 0.03 * vec3(0.6, 0.75, 1.0));
      gl_FragColor = vec4(col * uFade, 1.0);
    }`
};

const StarShader = {
  uniforms: {uTime: {value: 0}, uDpr: {value: 1}},
  vertexShader: /* glsl */`
    attribute float aSize; attribute vec3 aColor; attribute float aPhase;
    uniform float uTime, uDpr; varying vec3 vC;
    void main(){
      float tw = 0.84 + 0.16 * sin(uTime * 1.0471976 * (1.0 + floor(fract(aPhase * 7.3) * 3.0)) + aPhase * 6.2831);
      vC = aColor * tw;
      vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
      gl_PointSize = aSize * uDpr;
    }`,
  fragmentShader: /* glsl */`
    varying vec3 vC;
    void main(){ vec2 q = gl_PointCoord - 0.5; float r = length(q); float a = smoothstep(0.5, 0.0, r); a *= a; gl_FragColor = vec4(vC * a, 1.0); }`
};

// Star colours by temperature, from hot blue-white to cool orange.
const STAR_TINTS = [[0.72, 0.82, 1.0], [0.86, 0.91, 1.0], [1.0, 1.0, 1.0], [1.0, 0.95, 0.84], [1.0, 0.86, 0.66], [1.0, 0.76, 0.55]];

function buildStars(seed = 11) {
  const r = rng(seed), N = 4200, pos = new Float32Array(N * 3), size = new Float32Array(N), col = new Float32Array(N * 3), ph = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const u = r() * 2 - 1, t = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    pos.set([s * Math.cos(t) * 190, u * 190, s * Math.sin(t) * 190], i * 3);
    const m = Math.pow(r(), 5.5);   // most stars faint, a few bright
    size[i] = 1.1 + m * 3.2;
    const tint = STAR_TINTS[Math.min(5, Math.floor(Math.pow(r(), 0.8) * 6))], b = 0.16 + m * 1.9;
    col.set([tint[0] * b, tint[1] * b, tint[2] * b], i * 3);
    ph[i] = r();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  g.setAttribute('aColor', new THREE.BufferAttribute(col, 3)); g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
  const m = new THREE.ShaderMaterial({...StarShader, uniforms: THREE.UniformsUtils.clone(StarShader.uniforms), depthWrite: false, transparent: true, blending: THREE.AdditiveBlending});
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = -2;
  return p;
}

// Hull plating: panel seams, a little wear and a few darker service panels, drawn once on a canvas.
function hullTexture(seed = 5) {
  const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), r = rng(seed);
  x.fillStyle = '#9DA4AA'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 2400; i++) { const v = 140 + r() * 40 | 0; x.fillStyle = `rgba(${v},${v + 4},${v + 8},.08)`; x.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 3); }
  x.strokeStyle = 'rgba(40,46,52,.55)'; x.lineWidth = 1.2;
  let y = 0; while (y < H) { const h = 18 + r() * 30; let px = 0; while (px < W) { const w = 30 + r() * 70; if (r() < 0.16) { x.fillStyle = 'rgba(70,78,86,.35)'; x.fillRect(px, y, w, h); } x.strokeRect(px + 0.5, y + 0.5, w, h); px += w; } y += h; }
  for (let i = 0; i < 18; i++) { x.fillStyle = 'rgba(200,150,60,.5)'; x.fillRect(r() * W, r() * H, 6 + r() * 10, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

// The Wayfarer: a long scout hull with a canopy, two engine pods on pylons, dorsal radiator fins, a row of lit
// cabin windows and navigation lights. Built about one unit long with the nose along +z, and scaled to the frame.
function buildShip(env) {
  const g = new THREE.Group(), plate = hullTexture();
  const hull = new THREE.MeshStandardMaterial({map: plate, color: 0xDCE1E4, metalness: 0.22, roughness: 0.48, envMap: env, envMapIntensity: 1.0});
  const dark = new THREE.MeshStandardMaterial({color: 0x2B3238, metalness: 0.6, roughness: 0.42, envMap: env, envMapIntensity: 0.9});
  const fin = new THREE.MeshStandardMaterial({color: 0xBFC5C2, metalness: 0.15, roughness: 0.55, envMap: env, envMapIntensity: 0.6, side: THREE.DoubleSide});
  const canopy = new THREE.MeshStandardMaterial({color: 0x0A1016, metalness: 0.85, roughness: 0.12, envMap: env, envMapIntensity: 0.55});
  const win = new THREE.MeshBasicMaterial({color: new THREE.Color(1.0, 0.74, 0.42).multiplyScalar(1.4)});
  const add = (geo, mat, pos, rot, sc, parent = g) => { const m = new THREE.Mesh(geo, mat); if (pos) m.position.set(...pos); if (rot) m.rotation.set(...rot); if (sc) m.scale.set(...sc); parent.add(m); return m; };
  // the hull: a lathed body, wider than it is tall
  const body = new THREE.Group(); body.scale.set(1.15, 0.72, 1); g.add(body);
  const prof = [[0, -0.46], [0.05, -0.455], [0.07, -0.42], [0.085, -0.3], [0.094, -0.08], [0.092, 0.1], [0.08, 0.26], [0.058, 0.38], [0.032, 0.46], [0.008, 0.5], [0, 0.505]];
  add(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 40), hull, [0, 0, 0], [Math.PI / 2, 0, 0], null, body);
  add(new THREE.TorusGeometry(0.093, 0.006, 6, 40), dark, [0, 0, -0.06], null, null, body);
  add(new THREE.TorusGeometry(0.082, 0.005, 6, 40), dark, [0, 0, 0.24], null, null, body);
  // canopy and cabin windows
  add(new THREE.SphereGeometry(0.05, 24, 12), canopy, [0, 0.05, 0.3], null, [0.7, 0.34, 1.35]);
  for (let k = 0; k < 7; k++) for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.004, 0.006, 0.012), win, [s * 0.106, 0.012, 0.16 - k * 0.032]);
  // engine pods on pylons
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(0.1, 0.012, 0.11), dark, [s * 0.1, -0.012, -0.22]);
    add(new THREE.CylinderGeometry(0.036, 0.04, 0.3, 20), hull, [s * 0.16, -0.012, -0.26], [Math.PI / 2, 0, 0]);
    add(new THREE.ConeGeometry(0.036, 0.07, 20), hull, [s * 0.16, -0.012, -0.075], [Math.PI / 2, 0, 0]);
    add(new THREE.CylinderGeometry(0.032, 0.026, 0.035, 20, 1, true), dark, [s * 0.16, -0.012, -0.425], [Math.PI / 2, 0, 0]);
  }
  // dorsal radiator fins and a sensor mast
  for (const s of [-1, 1]) add(new THREE.PlaneGeometry(0.2, 0.075), fin, [s * 0.04, 0.085, -0.28], [0, Math.PI / 2, s * 0.42]);
  add(new THREE.CylinderGeometry(0.0035, 0.0035, 0.07), dark, [0, 0.09, 0.12]);
  add(new THREE.SphereGeometry(0.009, 12, 8), hull, [0, 0.126, 0.12]);
  const sprite = softSprite(1);
  const glowMat = new THREE.SpriteMaterial({map: sprite, color: new THREE.Color(0.55, 0.8, 1.0).multiplyScalar(1.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false});
  const glows = [-1, 1].map(s => { const sp = new THREE.Sprite(glowMat); sp.position.set(s * 0.16, -0.012, -0.45); sp.scale.set(0.08, 0.08, 1); g.add(sp); return sp; });
  const nav = (c, pos) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: sprite, color: new THREE.Color(...c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false})); sp.position.set(...pos); sp.scale.set(0.05, 0.05, 1); g.add(sp); return sp; };
  const red = nav([2.4, 0.2, 0.15], [-0.2, -0.012, -0.2]), green = nav([0.2, 2.2, 0.45], [0.2, -0.012, -0.2]), white = nav([2.2, 2.2, 2.2], [0, 0.11, -0.36]);
  return {group: g, glows, red, green, white};
}

export class OrbitScene {
  constructor(renderer, media = {}) {
    this.renderer = renderer;
    const scene = this.scene = new THREE.Scene();
    scene.background = new THREE.Color('#020406');
    const camera = this.camera = new THREE.PerspectiveCamera(48, 1, 0.002, 400);
    this.stillTime = 1.1; this.bloomScale = 1;
    this.ready = false; this.fade = 0; this.readyAt = 0; this.instantFade = false; this.onReady = null;

    // camera above the Indian Ocean, looking north-east
    const up = dirLL(CAM.lat, CAM.lon), north = new THREE.Vector3(0, 1, 0).addScaledVector(up, -up.y).normalize(), east = new THREE.Vector3().crossVectors(north, up).normalize();
    this.frame0 = {up, north, east};
    camera.position.copy(up).multiplyScalar(1 + CAM.alt);

    // textures, from data URIs the page provides (or nothing, in which case the planet stays dark)
    const loader = new THREE.TextureLoader(); let pending = 0;
    const tex = (src, srgb) => {
      if (!src) return null; pending++;
      const t = loader.load(src, () => { if (--pending === 0) { this.ready = true; this.readyAt = performance.now(); if (this.onReady) this.onReady(); } });
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
      return t;
    };
    const eu = this.earthU = THREE.UniformsUtils.clone(EarthShader.uniforms);
    eu.uDay.value = tex(media.day, true); eu.uClouds.value = tex(media.clouds, false); eu.uNight.value = tex(media.night, false); eu.uLand.value = tex(media.land, false);
    if (media.crop) eu.uCrop.value.set(media.crop.lon[0] * DEG, media.crop.lon[1] * DEG, media.crop.lat[0] * DEG, media.crop.lat[1] * DEG);
    const moonTex = tex(media.moon, true);
    if (!pending) { this.ready = true; this.readyAt = performance.now(); }

    this.stars = buildStars(); scene.add(this.stars);
    const earth = this.earth = new THREE.Mesh(new THREE.SphereGeometry(1, 384, 192), new THREE.ShaderMaterial({...EarthShader, uniforms: eu}));
    scene.add(earth);
    const atmo = this.atmo = new THREE.Mesh(new THREE.SphereGeometry(1.045, 192, 96), new THREE.ShaderMaterial({...AtmoShader, uniforms: THREE.UniformsUtils.clone(AtmoShader.uniforms), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
    atmo.renderOrder = 2; scene.add(atmo);
    const mu = this.moonU = THREE.UniformsUtils.clone(MoonShader.uniforms); mu.uMap.value = moonTex;
    this.moon = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), new THREE.ShaderMaterial({...MoonShader, uniforms: mu}));
    scene.add(this.moon);

    // the signal's point of light, crisp at any size
    const sprite = softSprite(1);
    this.beacon = new THREE.Sprite(new THREE.SpriteMaterial({map: sprite, color: new THREE.Color(0.8, 0.95, 1.0).multiplyScalar(3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: false}));
    this.beacon.position.copy(BEACON).multiplyScalar(1.0015); this.beacon.scale.set(0.012, 0.012, 1); this.beacon.renderOrder = 3; scene.add(this.beacon);

    // the ship, lit by the hidden Sun (it is high enough to catch it), the Moon and the night side below
    const env = envFromPanels(renderer, {background: 0x010203, room: 0x020406, panels: [
      {shape: 'plane', color: 0x22384F, intensity: 0.8, pos: [0, -4, 0], size: [16, 16], rot: [-Math.PI / 2, 0, 0]},
      {shape: 'plane', color: 0xFFB070, intensity: 3.0, pos: [7, -1.2, 0], size: [0.6, 5], lookAt: [0, 0, 0]},
      {shape: 'plane', color: 0xBFD3EA, intensity: 1.4, pos: [-5, 4, -3], size: [1.2, 1.2], lookAt: [0, 0, 0]}
    ]});
    this.env = env;
    const ship = this.ship = buildShip(env); scene.add(ship.group);
    this.sunLight = new THREE.DirectionalLight(0xFFC9A0, 4.2); scene.add(this.sunLight, this.sunLight.target);
    this.moonLight = new THREE.DirectionalLight(0xB9CCEA, 1.1); scene.add(this.moonLight, this.moonLight.target);
    scene.add(new THREE.HemisphereLight(0x101820, 0x2B4766, 1.2));
    this.kicker = new THREE.DirectionalLight(0xF3CDB0, 1.35); scene.add(this.kicker, this.kicker.target);

    this.layout = null;
  }

  enter() { this.fall = null; if (this.sky) this.sky.visible = false; this.camera.position.copy(this.frame0.up).multiplyScalar(1 + CAM.alt); }
  setState() {}

  // The way down: the scout dives for the signal, the camera goes after it, and the cloud closes over both.
  cue(name) {
    if (name !== 'descend' || this.fall != null) return;
    if (!this.sky) this.buildCloud();
    this.from = {pos: this.camera.position.clone(), q: this.camera.quaternion.clone(), ship: this.shipBase.pos.clone()}; this.fall = 0; this.sky.visible = true;
  }
  buildCloud() {
    const g = this.sky = new THREE.Group(), r = rng(7), map = softSprite(0.4);
    this.puffs = Array.from({length: 44}, () => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({map, color: new THREE.Color('#8FA6B6'), transparent: true, depthTest: false, depthWrite: false, opacity: 0})), a = r() * 6.283, d = 0.02 + 0.1 * r();
      s.userData = {x: Math.cos(a) * d, y: Math.sin(a) * d * 0.8, z: r(), v: 0.55 + 0.5 * r()}; s.scale.set(0.16 + 0.14 * r(), 0.07 + 0.06 * r(), 1); s.renderOrder = 10; g.add(s); return s;
    });
    this.veil = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({color: 0x000000, transparent: true, depthTest: false, depthWrite: false, opacity: 0, toneMapped: false})); this.veil.position.z = -0.1; this.veil.renderOrder = 11; g.add(this.veil);
    this.camera.add(g); this.scene.add(this.camera);
  }
  descend(dt) {
    const F = this.from, cam = this.camera, u = Math.min(1, (this.fall += dt) / FALL), go = smooth(0.05, 1, u) ** 1.25;
    const n0 = F.pos.clone().normalize(), n1 = BEACON.clone().lerp(n0, 0.06).normalize(), n = n0.lerp(n1, go).normalize();
    cam.position.copy(n).multiplyScalar(1 + CAM.alt + (0.012 - CAM.alt) * go); cam.up.copy(n);
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(cam.position, BEACON, n)); cam.quaternion.copy(F.q).slerp(q, smooth(0, 0.55, u)); cam.updateMatrixWorld();
    // the scout keeps ahead of the camera and dwindles into the cloud
    const ship = this.ship.group, lead = smooth(0, 0.6, u); ship.position.copy(F.ship).lerp(BEACON.clone().multiplyScalar(1.02), lead * 0.86); ship.lookAt(BEACON);
    const haze = smooth(0.4, 0.72, u), dark = smooth(0.78, 0.98, u), hgt = 0.1 * 2 * Math.tan(cam.fov * DEG / 2) * 1.1;
    this.veil.scale.set(hgt * cam.aspect, hgt, 1); this.veil.material.color.set('#40525F').lerp(new THREE.Color('#05090C'), dark); this.veil.material.opacity = Math.min(1, 0.72 * haze + 0.28 * smooth(0.66, 0.84, u));
    for (const s of this.puffs) { const d = s.userData, z = ((d.z + this.fall * d.v) % 1); s.position.set(d.x * (1 + z), d.y * (1 + z), -0.24 + 0.21 * z); s.material.opacity = haze * (1 - dark) * 0.34 * Math.sin(Math.PI * Math.min(1, z * 1.05)); }
  }

  // Frame the planet for the canvas shape: the limb a little above the middle, the signal below it, the ship
  // high on the right and the Moon high on the left.
  resize(w, h) {
    const a = w / h, cam = this.camera, {up, north, east} = this.frame0;
    if (this.fall != null) { cam.aspect = a; cam.updateProjectionMatrix(); this.size = [w, h]; return; }
    const hFov = 56 * DEG;
    const vFov = Math.max(14 * DEG, Math.min(54 * DEG, 2 * Math.atan(Math.tan(hFov / 2) / a)));
    const dip = Math.acos(1 / (1 + CAM.alt));
    const limbAt = a > 1.6 ? 0.36 : 0.42;  // share of the height above the limb
    const pitch = dip + vFov * (0.5 - limbAt) * 0.92;
    const hd = CAM.heading * DEG;
    const fwd = new THREE.Vector3().addScaledVector(north, Math.cos(hd)).addScaledVector(east, Math.sin(hd)).multiplyScalar(Math.cos(pitch)).addScaledVector(up, -Math.sin(pitch)).normalize();
    cam.up.copy(up); cam.aspect = a; cam.fov = vFov / DEG;
    cam.lookAt(cam.position.clone().add(fwd));
    // stills for the decks can slide the planet sideways to leave room for a text panel
    if (this.shift) cam.setViewOffset(w, h, -this.shift * w, 0, w, h); else cam.clearViewOffset();
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    this.size = [w, h];
    // Moon and ship are placed by screen position, so every frame shape keeps them in view
    const at = (x, y, dist) => new THREE.Vector3(x, y, 0.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(dist).add(cam.position);
    const mx = a > 1.6 ? -0.78 : -0.62, my = a > 1.6 ? 0.62 : 0.66;
    const moonDir = at(mx, my, 1).sub(cam.position).normalize();
    const moonR = (a > 1.6 ? 2.2 : 2.7) * DEG * (vFov / (48 * DEG)) ** 0.5;
    this.moon.position.copy(cam.position).addScaledVector(moonDir, 60); this.moon.scale.setScalar(60 * Math.tan(moonR));
    this.moon.rotation.set(0.2, 2.6, 0.1);
    this.moonU.uEarth.value.copy(this.moon.position).negate().normalize();
    // the planet is lit as if the Moon stood higher than it is drawn, so the near side and its clouds read at night
    this.earthU.uMoon.value.copy(moonDir).multiplyScalar(0.45).addScaledVector(up, 0.6).addScaledVector(new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), -0.1).normalize();
    this.moonLight.position.copy(moonDir).multiplyScalar(10); this.moonLight.target.position.set(0, 0, 0);
    this.sunLight.position.copy(SUN).multiplyScalar(10);
    const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), camUp = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), back = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 2);
    const sx = a > 1.6 ? 0.58 : 0.46, sy = a > 1.6 ? 0.5 : 0.56;
    const shipPos = at(sx, sy, 0.16), aim = at(sx - 0.62, sy - 0.24, 0.17);
    this.shipBase = {pos: shipPos, aim};
    this.kicker.position.copy(shipPos).addScaledVector(right, 1).addScaledVector(camUp, -0.7).addScaledVector(back, 0.9); this.kicker.target.position.copy(shipPos);
    const shipLen = (a > 1.6 ? 0.026 : 0.032) * (vFov / (48 * DEG)) ** 0.35;
    this.ship.group.scale.setScalar(shipLen);
    this.placeShip(0);
  }

  placeShip(t) {
    const b = this.shipBase; if (!b) return;
    const g = this.ship.group, cam = this.camera;
    const drift = new THREE.Vector3().subVectors(b.aim, b.pos).normalize();
    const w = Math.PI / 3;   // one slow cycle every six seconds
    g.position.copy(b.pos).addScaledVector(drift, Math.sin(t * w) * 0.0009).addScaledVector(cam.up, Math.sin(t * w + 1) * 0.0005);
    g.up.copy(cam.up); g.lookAt(b.aim); g.rotateZ(-0.35 + Math.sin(t * w + 2) * 0.025); g.rotateX(0.12);
  }

  update(t, dt) {
    // the planet fades in once its imagery has decoded (at once for stills and reduced motion)
    const f = !this.ready ? 0 : this.instantFade ? 1 : clamp01((performance.now() - this.readyAt) / 800);
    this.fade = f;
    this.earthU.uTime.value = t; this.earthU.uFade.value = f; this.moonU.uFade.value = f;
    this.stars.material.uniforms.uTime.value = t; this.stars.material.uniforms.uDpr.value = this.renderer.getPixelRatio();
    if (this.fall != null) this.descend(dt);
    this.stars.position.copy(this.camera.position);
    // the signal's light flares as each pulse leaves the city
    const ph = (t / PERIOD) % 1;
    const s = 0.010 + 0.008 * Math.exp(-ph * 6);
    this.beacon.scale.set(s, s, 1); this.beacon.material.opacity = f;
    // ship lights: steady navigation lights that blink once a second, a short strobe every two seconds
    if (this.fall == null) this.placeShip(t);
    const blink = (t % 1) < 0.55 ? 1 : 0.25;
    this.ship.red.material.opacity = blink; this.ship.green.material.opacity = blink;
    this.ship.white.material.opacity = (t % 2) < 0.12 ? 1 : 0;
    const gl = 0.88 + 0.12 * Math.sin(t * Math.PI * 2 / 3);
    for (const sp of this.ship.glows) sp.scale.set(0.08 * gl, 0.08 * gl, 1);
  }
}
