// The desk by the window of the upstairs workshop, where the film begins and ends: rain on old glass, a lamp, and the papers of that night.
// The game sees this corner only from far away, so it is drawn here once more for the near camera, from the same woods and metals. All in metres.
// Nothing on these papers gives an answer away: the calculations are the lens formula and scribble, and no reading, mark or letter stands on them.
import * as THREE from 'three';
import {V, mix, smooth, clamp01, painted, fbm, rng, envFromPanels, DEG} from './look.js';
import {Kit, stock, halo, piece, blown, plate} from '../../../games/cabinet-of-light-ii/art3d/src/kit.js';
import {surface} from '../../../games/cabinet-of-light-ii/art3d/src/models.js';

export const SILL = 0.96, // the top of the window sill, and of the desk
  TOP = 0.78,
  DESK = V(1.82, TOP, 0.62); // the middle of the blotter

// ---------- rain ----------
// Drops of three sizes sit on the pane, and some let go and run. Each one shows the street behind it upside down, so the lamps stand in every
// drop as a small bright edge.
const RAIN = {
  vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: /* glsl */ `
    uniform float uT, uLamp; uniform vec3 uEye; varying vec3 vW;
    float h(vec2 p){ p = fract(p * vec2(0.1031, 0.1030) + 0.17); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y); }
    vec2 h2(vec2 p){ float a = h(p); return vec2(a, h(p + a + 17.3)); }
    // one drop at c, r wide: its slope in xy and how much of the pane it covers in z
    vec3 bead(vec2 p, vec2 c, vec2 r){ vec2 d = (p - c) / r; float l = dot(d, d); if (l > 1.0) return vec3(0.0); float k = sqrt(1.0 - l); return vec3(d / max(k, 0.35) * smoothstep(1.0, 0.8, l), smoothstep(1.0, 0.72, l)); }
    vec3 sitting(vec2 p, float cell, float many, float t){
      vec3 s = vec3(0.0); vec2 g = p / cell, id = floor(g);
      for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 q = id + vec2(i, j), a = h2(q); if (h(q + 5.7) > many) continue;
        float life = fract(t * (0.03 + 0.05 * h(q + 2.2)) + a.x * 7.0), grow = smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.93, 1.0, life)), r = cell * (0.16 + 0.26 * a.y * a.y) * mix(0.55, 1.0, life) * grow;
        if (r < cell * 0.04) continue; vec3 b = bead(p, (q + 0.25 + 0.5 * a) * cell, r * vec2(1.0, 1.12 + 0.2 * a.x)); s = b.z > s.z ? b : s; }
      return s;
    }
    // a drop that runs down its own lane by fits and starts, and the wet track it leaves, with a few small ones left behind in it
    vec4 running(vec2 p, float lane, float t){
      float id = floor(p.x / lane), a = h(vec2(id, 3.1)), b = h(vec2(id, 8.4)); if (b < 0.3) return vec4(0.0);
      float span = 1.9 + a, go = t * (0.16 + 0.22 * a) + b * span * 3.0; go += 0.10 * sin(go * 9.0 + a * 6.0) + 0.04 * sin(go * 23.0); float y = 3.45 - mod(go, span), turn = floor(go / span);
      float x = (id + 0.5 + 0.24 * sin(p.y * 7.0 + a * 20.0 + turn) + 0.12 * sin(p.y * 23.0 + b * 9.0)) * lane, xh = (id + 0.5 + 0.24 * sin(y * 7.0 + a * 20.0 + turn) + 0.12 * sin(y * 23.0 + b * 9.0)) * lane; float r = 0.0034 + 0.0016 * a;
      vec3 q = bead(p, vec2(xh, y), vec2(r, r * 1.35)); float up = p.y - y, track = step(0.0, up) * smoothstep(r * 0.85, r * 0.55, abs(p.x - x)) * smoothstep(0.42 + 0.3 * b, 0.0, up);
      vec2 left = vec2(x, (floor(p.y / 0.011) + 0.5) * 0.011); float hs = h(vec2(id, floor(p.y / 0.011) + turn * 31.0)); if (up > r && up < 0.55 && hs > 0.42) { vec3 e = bead(p, left + vec2((hs - 0.7) * r, 0.0), vec2(r * 0.42 * hs)); if (e.z > q.z) q = e; }
      return vec4(q, track);
    }
    float uSoft;
    float disc(vec2 p, vec2 c, float r){ float l = length(p - c); return smoothstep(r * (1.0 + uSoft), r * (0.88 - uSoft * 0.7), l) * (0.74 + 0.26 * smoothstep(r * 0.5, r * 0.95, l)) + uSoft * 0.16 * exp(-l * l / (r * r * 5.0)); }
    // the street below, far out of focus. uSoft: how much mist the light has to come through
    vec3 street(vec2 p){
      vec3 c = mix(vec3(0.0055, 0.0075, 0.0105), vec3(0.016, 0.022, 0.030), smoothstep(0.9, 2.6, p.y)); float roof = smoothstep(0.05, -0.05, p.y - 1.72 - 0.16 * sin(p.x * 3.1 + 0.6) - 0.08 * sin(p.x * 8.0)); c = mix(c, vec3(0.0045, 0.0055, 0.0075), roof * 0.8);
      vec3 amber = vec3(1.0, 0.56, 0.20), pale = vec3(1.0, 0.76, 0.46);
      c += amber * (disc(p, vec2(0.17, 1.30), 0.054) * 0.36 + disc(p, vec2(0.33, 1.43), 0.036) * 0.22 + disc(p, vec2(0.60, 1.37), 0.062) * 0.40 + disc(p, vec2(-0.2, 1.35), 0.052) * 0.30 + disc(p, vec2(-0.52, 1.46), 0.042) * 0.22);
      c += pale * (disc(p, vec2(0.47, 1.60), 0.034) * 0.24 + disc(p, vec2(0.25, 1.68), 0.028) * 0.16 + disc(p, vec2(-0.36, 1.66), 0.034) * 0.2 + disc(p, vec2(0.08, 1.52), 0.026) * 0.14 + disc(p, vec2(0.70, 1.57), 0.030) * 0.17); c += amber * 0.030 * exp(-pow((p.y - 1.33) / 0.22, 2.0)); return c;
    }
    void main(){
      vec2 p = vW.xy; vec3 e = normalize(vW - uEye); vec2 far = p + e.xy / max(-e.z, 0.2) * 0.35;
      vec3 a = sitting(p, 0.0125, 0.74, uT), b = sitting(p + 3.3, 0.0062, 0.62, uT * 1.3), f = sitting(p + 7.7, 0.0031, 0.55, uT * 0.8); vec4 r = running(p, 0.052, uT), r2 = running(p + vec2(0.021, 0.7), 0.083, uT * 1.25); if (r2.z > r.z) r.xyz = r2.xyz; r.w = max(r.w, r2.w);
      float clean = 1.0 - r.w; b *= clean; f *= clean; a *= mix(clean, 1.0, 0.25); vec3 d = r.xyz; if (a.z > d.z) d = a; if (b.z > d.z) d = b; if (f.z > d.z) d = f;
      uSoft = 0.42 * (1.0 - r.w); vec3 c = street(far) + vec3(0.0042, 0.0052, 0.0066) * (1.0 - r.w); uSoft = 0.06;
      if (d.z > 0.0) { vec3 in_ = street(far - d.xy * vec2(0.30, 0.34)) * 1.15 + vec3(0.004, 0.006, 0.008); float low = smoothstep(0.1, -1.1, d.y), rim = smoothstep(0.55, 1.4, length(d.xy)); in_ += vec3(1.0, 0.60, 0.26) * low * 0.10 * smoothstep(0.35, 0.9, length(d.xy)); in_ *= 1.0 - rim * 0.55;
        vec3 n = normalize(vec3(d.xy * 0.8, 1.0)); float sp = pow(max(dot(n, normalize(vec3(0.55, 0.35, 0.75))), 0.0), 60.0); in_ += vec3(1.0, 0.78, 0.50) * sp * uLamp; c = mix(c, in_, d.z); }
      gl_FragColor = vec4(c, 1.0);
    }`
};

// ---------- paper ----------
// A sheet that can be folded once down the middle, curl at its ends and lie a little uneven, as paper does
export class Leaf {
  // w, h: its size, lying in x and z. front, back: the two sides. fold: where the fold runs, from 0 (left edge) to 1. turned: the print runs along z
  constructor(parent, w, h, front, back, o = {}) {
    Object.assign(this, {w, h, nu: 72, nv: 40, at: o.fold ?? 0.5, soft: o.soft ?? 0.004, seed: o.seed || 1, wave: o.wave ?? 0.0006});
    this.g = new THREE.Group();
    parent.add(this.g);
    const {nu, nv} = this,
      n = (nu + 1) * (nv + 1),
      uv = new Float32Array(n * 2),
      idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) uv.set(o.turned ? [j / nv, i / nu] : [i / nu, 1 - j / nv], (j * (nu + 1) + i) * 2);
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i;
        idx.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2);
      }
    const g = (this.geo = new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    const rough = relief().clone();
    rough.repeat.set(w / 0.05, h / 0.05);
    this.sides = [front, back].map((map, i) => {
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({map, roughness: o.rough ?? 0.88, envMapIntensity: 0.35, side: i ? THREE.BackSide : THREE.FrontSide, shadowSide: THREE.DoubleSide, normalMap: rough, normalScale: new THREE.Vector2(0.55, 0.55)}));
      m.castShadow = !i;
      m.receiveShadow = true;
      m.frustumCulled = false;
      this.g.add(m);
      return m;
    });
    this.lay({});
  }
  // open: the angle at the fold in degrees, 0 is flat and 180 is shut. curl: how much both ends rise, crease: how far the old fold still stands up
  lay({open = 0, curl = 0, crease = 0, cross = 0} = {}) {
    const {w, h, nu, nv, at, soft, seed, wave} = this,
      p = this.geo.attributes.position.array,
      line = [];
    // the way of the paper from the fold to the right end, and to the left end
    const run = (len, bend, n) => {
      const out = [[0, 0]];
      let x = 0,
        y = 0;
      const m = 240;
      for (let i = 0; i < m; i++) {
        const s = ((i + 0.5) / m) * len,
          a = bend * smooth(0, soft, s) + curl * 1.6 * Math.max(0, s / len - 0.35) ** 2;
        x += (Math.cos(a) * len) / m;
        y += (Math.sin(a) * len) / m;
        out.push([x, y]);
      }
      return s => {
        const k = clamp01(s / len) * m,
          i = Math.min(m - 1, Math.floor(k));
        return [mix(out[i][0], out[i + 1][0], k - i), mix(out[i][1], out[i + 1][1], k - i)];
      };
    };
    const right = run(w * (1 - at), open * DEG, 0),
      left = run(w * at, 0, 0);
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const s = i / nu - at,
          v = j / nv - 0.5,
          [x, y] = s >= 0 ? right(s * w) : left(-s * w),
          k = (j * (nu + 1) + i) * 3,
          rough = wave * (Math.sin(i * 0.21 + seed) * Math.cos(j * 0.17 + seed * 2) + 0.6 * Math.sin(i * 0.09 - j * 0.13 + seed)),
          up = crease * Math.max(0, 1 - Math.abs(s * w) / 0.05) ** 1.3 * 0.012 + cross * Math.max(0, 1 - Math.abs(v * h) / 0.045) ** 1.3 * 0.01;
        p[k] = (s >= 0 ? x : -x) + 0;
        p[k + 1] = y + up + Math.abs(rough) + 0.0004;
        p[k + 2] = v * h;
      }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.computeVertexNormals();
    return this;
  }
  // a place on the sheet as it lies now, and which way its front looks there. u from the left edge to the right, v from the far edge to the near one
  spot(u, v) {
    const {nu, nv} = this,
      k = Math.round(v * nv) * (nu + 1) + Math.round(u * nu),
      get = n => V().fromBufferAttribute(this.geo.attributes[n], k);
    this.g.updateMatrixWorld(true);
    return {at: this.g.localToWorld(get('position')), out: get('normal').transformDirection(this.g.matrixWorld)};
  }
}
// the fibres of paper, as a fine relief that the lamp can catch
let fibres = null;
const relief = () => {
  if (fibres) return fibres;
  const n = 512,
    c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d', {willReadFrequently: true}),
    r = rng(71);
  x.fillStyle = '#808080';
  x.fillRect(0, 0, n, n);
  for (let i = 0; i < 5200; i++) {
    const a = r() * 6.3,
      l = 3 + r() * 16,
      px = r() * n,
      py = r() * n;
    x.strokeStyle = r() < 0.5 ? `rgba(255,255,255,${0.05 + r() * 0.16})` : `rgba(0,0,0,${0.05 + r() * 0.16})`;
    x.lineWidth = 0.7 + r() * 1.2;
    for (const dx of [0, -n, n])
      for (const dy of [0, -n, n]) {
        if (px + dx < -30 || px + dx > n + 30 || py + dy < -30 || py + dy > n + 30) continue;
        x.beginPath();
        x.moveTo(px + dx, py + dy);
        x.quadraticCurveTo(px + dx + Math.cos(a) * l * 0.5 + r() * 3, py + dy + Math.sin(a) * l * 0.5, px + dx + Math.cos(a + 0.5) * l, py + dy + Math.sin(a + 0.5) * l);
        x.stroke();
      }
  }
  const d = x.getImageData(0, 0, n, n),
    h = Float32Array.from({length: n * n}, (_, i) => d.data[i * 4] / 255),
    at = (i, j) => h[((j + n) % n) * n + ((i + n) % n)];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = V((at(i - 1, j) - at(i + 1, j)) * 1.5, (at(i, j + 1) - at(i, j - 1)) * 1.5, 1).normalize(),
        k = (j * n + i) * 4;
      d.data[k] = (u.x * 0.5 + 0.5) * 255;
      d.data[k + 1] = (u.y * 0.5 + 0.5) * 255;
      d.data[k + 2] = (u.z * 0.5 + 0.5) * 255;
    }
  x.putImageData(d, 0, 0);
  fibres = new THREE.CanvasTexture(c);
  fibres.wrapS = fibres.wrapT = THREE.RepeatWrapping;
  fibres.anisotropy = 8;
  return fibres;
};
const grain = (c, W, H, base, r, k = 1) => {
  c.fillStyle = base;
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < (W * H) / 380; i++) {
    c.fillStyle = `rgba(${r() < 0.5 ? '90,66,36' : '255,250,236'},${r() * 0.05 * k})`;
    c.fillRect(r() * W, r() * H, 1 + r() * 7, 1 + r() * 1.5);
  }
  for (let i = 0; i < 7; i++) {
    const x = r() * W,
      y = r() * H,
      q = c.createRadialGradient(x, y, 0, x, y, W * (0.1 + r() * 0.25));
    q.addColorStop(0, `rgba(120,88,46,${0.05 * k})`);
    q.addColorStop(1, 'rgba(120,88,46,0)');
    c.fillStyle = q;
    c.fillRect(0, 0, W, H);
  }
  const e = c.createLinearGradient(0, 0, 0, H);
  e.addColorStop(0, 'rgba(90,64,32,0.12)');
  e.addColorStop(0.06, 'rgba(90,64,32,0)');
  e.addColorStop(0.94, 'rgba(90,64,32,0)');
  e.addColorStop(1, 'rgba(90,64,32,0.14)');
  c.fillStyle = e;
  c.fillRect(0, 0, W, H);
};
const INK = '#231f19',
  BLUE = '#2b3140';
// the label as the printer set it. name: what stands in its second line, or nothing
function label(c, x, y, w, h, name) {
  c.strokeStyle = c.fillStyle = INK;
  c.lineWidth = h * 0.022;
  c.strokeRect(x, y, w, h);
  c.lineWidth = h * 0.007;
  c.strokeRect(x + h * 0.045, y + h * 0.045, w - h * 0.09, h - h * 0.09);
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.letterSpacing = `${h * 0.008}px`;
  c.font = `400 ${h * 0.2}px Cardo, serif`;
  c.fillText('Projection lens', x + w / 2, y + h * 0.38);
  c.letterSpacing = `${h * 0.012}px`;
  if (name) {
    c.font = `700 ${h * 0.36}px Cardo, serif`;
    c.fillText(name, x + w / 2, y + h * 0.78);
  } else {
    c.lineWidth = h * 0.007;
    c.beginPath();
    c.moveTo(x + w * 0.2, y + h * 0.78);
    c.lineTo(x + w * 0.8, y + h * 0.78);
    c.stroke();
  }
  c.letterSpacing = '0px';
}
const proofFront = () =>
    painted(2048, 1360, c => {
      const r = rng(41);
      grain(c, 2048, 1360, '#d9ceb4', r, 1.3);
      label(c, 420, 330, 1208, 640, 'T. Maes');
      // the marks where the printer cuts, a line in his own type, and the rule along the edge
      c.strokeStyle = INK;
      c.lineWidth = 4;
      for (const [x, y, a, b] of [
        [420, 330, -1, -1],
        [1628, 330, 1, -1],
        [420, 970, -1, 1],
        [1628, 970, 1, 1]
      ]) {
        c.beginPath();
        c.moveTo(x + a * 34, y);
        c.lineTo(x + a * 104, y);
        c.moveTo(x, y + b * 34);
        c.lineTo(x, y + b * 104);
        c.stroke();
      }
      c.fillStyle = INK;
      c.textAlign = 'left';
      c.font = 'italic 400 54px Cardo, serif';
      c.fillText('Proof', 120, 156);
      c.textAlign = 'right';
      c.fillText('Please correct and return', 1928, 156);
      c.font = '400 48px Cardo, serif';
      c.textAlign = 'center';
      c.fillText('Fifth Council of Physics, Brussels, October 1927', 1024, 1226);
      crease(c, 2048, 1360);
    }),
  proofBack = () =>
    painted(1024, 680, c => {
      grain(c, 1024, 680, '#ddd4bd', rng(43));
      crease(c, 1024, 680);
    }),
  crease = (c, W, H) => {
    for (const [x, y, w, h] of [[W / 2 - 5, 0, 10, H]]) {
      const g = w < h ? c.createLinearGradient(x, 0, x + w, 0) : c.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, 'rgba(255,252,240,0)');
      g.addColorStop(0.35, 'rgba(255,252,240,0.2)');
      g.addColorStop(0.6, 'rgba(80,58,30,0.2)');
      g.addColorStop(1, 'rgba(80,58,30,0)');
      c.fillStyle = g;
      c.fillRect(x, y, w, h);
    }
  };
// Élise's hand: the formula every maker of lenses knows, and lines of figures that nobody can read at this distance, or near by
const sums = () =>
  painted(1360, 1800, c => {
    const r = rng(77);
    grain(c, 1360, 1800, '#d9d5c6', r);
    c.strokeStyle = 'rgba(70,96,120,0.20)';
    c.lineWidth = 1.6;
    for (let i = 1; i < 34; i++) {
      c.beginPath();
      c.moveTo(i * 40, 0);
      c.lineTo(i * 40, 1800);
      c.moveTo(0, i * 40);
      c.lineTo(1360, i * 40);
      c.stroke();
    }
    for (let i = 34; i < 45; i++) {
      c.beginPath();
      c.moveTo(0, i * 40);
      c.lineTo(1360, i * 40);
      c.stroke();
    }
    c.fillStyle = c.strokeStyle = BLUE;
    c.font = '600 92px Caveat, cursive';
    c.fillText('The lens, from the beginning', 90, 150);
    c.font = '600 84px Caveat, cursive';
    c.fillText('1/f = 1/a + 1/b', 150, 330);
    c.lineWidth = 3;
    // unreadable working, line after line
    const scrawl = (x, y, w, s) => {
      c.beginPath();
      c.moveTo(x, y);
      for (let q = x; q < x + w; q += s * (0.34 + r() * 0.3)) {
        if (r() < 0.14) {
          q += s * 0.6;
          c.moveTo(q, y);
          continue;
        }
        c.quadraticCurveTo(q + s * 0.1, y - s * (0.2 + r() * 0.8), q + s * 0.28, y - s * r() * 0.3);
      }
      c.stroke();
    };
    for (let i = 0; i < 15; i++) {
      c.globalAlpha = 0.86;
      scrawl(100 + r() * 60, 450 + i * 80, 640 + r() * 420, 46);
      if (i % 5 === 3) {
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(90, 418 + i * 80);
        c.lineTo(760 + r() * 200, 440 + i * 80);
        c.stroke();
        c.lineWidth = 3;
      }
    }
    // a lens from the side, as anybody would draw one
    c.globalAlpha = 0.9;
    c.lineWidth = 5;
    c.beginPath();
    c.arc(1130, 420, 170, -0.72, 0.72);
    c.moveTo(1258, 308);
    c.arc(1386, 420, 170, Math.PI + 0.72, Math.PI - 0.72, true);
    c.stroke();
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(1010, 420);
    c.lineTo(1340, 420);
    c.stroke();
    c.globalAlpha = 1;
  });
const telegram = wet =>
  painted(1500, 1050, c => {
    const r = rng(9);
    grain(c, 1500, 1050, '#d8c9a2', r, 1.3);
    c.fillStyle = c.strokeStyle = '#2a2a33';
    c.textAlign = 'center';
    c.font = '700 74px Cardo, serif';
    c.letterSpacing = '22px';
    c.fillText('TÉLÉGRAMME', 760, 128);
    c.letterSpacing = '4px';
    c.font = '400 32px Cardo, serif';
    c.fillText('Bruxelles, 23 octobre 1927', 750, 190);
    c.lineWidth = 4;
    c.strokeRect(46, 46, 1408, 958);
    c.lineWidth = 2;
    for (const y of [230, 330]) {
      c.beginPath();
      c.moveTo(46, y);
      c.lineTo(1454, y);
      c.stroke();
    }
    c.textAlign = 'left';
    c.font = '400 34px Cardo, serif';
    c.fillText('Pour', 84, 294);
    // strips from the machine, glued on not quite straight
    const tape = (s, x, y, turn) => {
      c.save();
      c.translate(x, y);
      c.rotate(turn);
      c.font = '600 58px "Courier New", Courier, monospace';
      c.letterSpacing = '7px';
      const w = c.measureText(s).width + 50;
      c.fillStyle = 'rgba(70,48,20,0.35)';
      c.fillRect(3, -52, w, 78);
      c.fillStyle = '#efe7d0';
      c.fillRect(0, -56, w, 78);
      c.fillStyle = '#2b2733';
      c.fillText(s, 24, 0);
      c.restore();
    };
    tape('THEO MAES', 220, 304, 0.004);
    tape('IT HAS BEGUN', 120, 470, -0.008);
    tape('COME TONIGHT PAPA', 120, 590, 0.005);
    if (!wet) return;
    // where the rain has got at it
    for (let i = 0; i < 26; i++) {
      const x = r() * 1500,
        y = r() * 1050,
        q = 30 + r() * 90,
        g = c.createRadialGradient(x, y, q * 0.2, x, y, q);
      g.addColorStop(0, 'rgba(104,82,46,0.20)');
      g.addColorStop(0.82, 'rgba(104,82,46,0.24)');
      g.addColorStop(0.95, 'rgba(66,48,24,0.34)');
      g.addColorStop(1, 'rgba(66,48,24,0)');
      c.fillStyle = g;
      c.fillRect(x - q, y - q, q * 2, q * 2);
    }
  });
const strip = () =>
  painted(1208, 640, c => {
    grain(c, 1208, 640, '#ebe4d1', rng(61), 0.8);
    label(c, 34, 30, 1140, 580, null);
  });

// ---------- the room round the desk ----------
export class Desk {
  constructor(renderer) {
    const s = (this.scene = new THREE.Scene()),
      S = stock();
    this.r = renderer;
    s.background = new THREE.Color('#070504');
    s.environment = envFromPanels(renderer, {
      background: 0x030303,
      room: 0x0a0806,
      panels: [
        {color: '#ffcf94', intensity: 4.2, pos: [2.4, 2.4, 2.6], size: [1.2, 1.2]},
        {color: '#ffb765', intensity: 3.0, pos: [-4.0, 2.6, 3.5], size: [0.8, 0.8]},
        {color: '#7f9bb4', intensity: 0.7, pos: [-1.5, 2, -4], size: [2, 4]},
        {color: '#6b4a2a', intensity: 0.5, pos: [0, -1.5, 3], size: [10, 3]}
      ]
    });
    s.environmentIntensity = 0.6;
    this.window();
    this.wall(S);
    this.table(S);
    this.lampOn(S);
    this.papers(S);
    // the lights of the room behind the camera, soft and warm, and the wet street
    const up = new THREE.HemisphereLight('#8a7a62', '#3a2618', 0.22);
    s.add(up);
    const room = (this.room = new THREE.SpotLight('#ffdab4', 24, 9, 0.7, 0.9, 1.8));
    room.position.set(-0.9, 2.9, 3.3);
    room.target.position.set(0.7, 1.0, 0.2);
    room.castShadow = true;
    room.shadow.mapSize.set(2048, 2048);
    room.shadow.bias = -0.0004;
    room.shadow.normalBias = 0.004;
    room.shadow.radius = 6;
    s.add(room, room.target);
    const cool = (this.cool = new THREE.PointLight('#93a7b2', 0.2, 4, 1.7));
    cool.position.set(0.3, 1.9, 0.3);
    s.add(cool);
  }
  window() {
    const s = this.scene,
      oak = surface('mahogany', [1.1, 1.1], {rough: 0.42, relief: 0.6, shine: 0.7, color: '#b89a86'}),
      m = (this.rain = new THREE.ShaderMaterial({...RAIN, uniforms: {uT: {value: 0}, uLamp: {value: 0.8}, uEye: {value: V()}}})),
      p = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.7), m);
    p.position.set(0, SILL + 1.35, 0);
    s.add(p);
    const k = new Kit(s),
      S = stock();
    for (const x of [-0.86, 0.86]) k.box(0.13, 2.9, 0.15, oak, [x, SILL + 1.4, 0.02], undefined, 0.012);
    // two casements that meet in the middle, each with its own rails and a bead along the glass. Thin bars divide the panes as in the lit window
    // under the roof on the game's first page, which is this very window from the street
    for (const q of [-1, 1]) {
      const x = q * 0.4;
      for (const e of [-1, 1]) {
        k.box(0.052, 2.7, 0.05, oak, [x + e * 0.365, SILL + 1.38, 0.028], undefined, 0.008);
        k.box(0.012, 2.6, 0.012, oak, [x + e * 0.335, SILL + 1.38, 0.02], undefined, 0.005);
      }
      k.box(0.78, 0.085, 0.05, oak, [x, SILL + 0.062, 0.028], undefined, 0.008);
      k.box(0.67, 0.014, 0.014, oak, [x, SILL + 0.11, 0.02], undefined, 0.006);
      k.box(0.028, 2.6, 0.044, oak, [x, SILL + 1.38, 0.022], undefined, 0.009);
      for (const y of [0.56, 1.09, 1.62, 2.13]) k.box(0.7, 0.028, 0.044, oak, [x, SILL + y, 0.022], undefined, 0.009);
    }
    k.box(0.05, 2.7, 0.03, oak, [0.012, SILL + 1.38, 0.062], undefined, 0.012);
    // the sill, worn round at its edge
    k.box(1.98, 0.036, 0.29, oak, [0, SILL - 0.018, 0.165], undefined, 0.014);
    k.box(1.86, 0.03, 0.03, oak, [0, SILL - 0.05, 0.27], undefined, 0.012);
    // the bolt that shuts both casements, with its handle
    k.rod(0.006, 2.4, S.dull, [0.012, SILL + 1.36, 0.086], undefined, 14);
    for (const y of [0.3, 1.02, 1.8]) k.box(0.03, 0.022, 0.018, S.brass, [0.012, SILL + y, 0.084], undefined, 0.004);
    k.box(0.042, 0.16, 0.012, S.brass, [0.012, SILL + 0.62, 0.082], undefined, 0.005);
    k.ball(0.011, S.brass, [0.012, SILL + 0.62, 0.098]);
    k.bend(
      [
        [0.012, SILL + 0.62, 0.104],
        [0.03, SILL + 0.6, 0.112],
        [0.066, SILL + 0.545, 0.112],
        [0.078, SILL + 0.5, 0.108]
      ],
      0.0058,
      S.brass,
      30
    );
    k.ball(0.0095, S.brass, [0.079, SILL + 0.494, 0.108]);
    k.done();
    // water that has come in under the frame and stands on the sill
    const r = rng(5),
      wet = new THREE.MeshPhysicalMaterial({color: '#0c0a08', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.42, envMapIntensity: 2.6, clearcoat: 1}),
      drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 12), wet, 70),
      mm = new THREE.Matrix4();
    for (let i = 0; i < 70; i++) {
      const w = 0.0016 + r() ** 3 * 0.0062;
      drops.setMatrixAt(i, mm.compose(V(-0.75 + r() * 1.5, SILL + 0.0002, 0.06 + r() ** 1.6 * 0.2), new THREE.Quaternion(), V(w * (0.9 + r() * 0.4), w * 0.42, w)));
    }
    s.add(drops);
  }
  wall(S) {
    const s = this.scene,
      plaster = surface('plaster', [0.4, 0.4], {rough: 0.95, relief: 0.5, color: '#8f8a78', shine: 0.3}),
      wood = surface('panel', [0.476, 0.476], {rough: 0.5, relief: 1.1, turn: Math.PI / 2, color: '#b59a88', shine: 0.55}),
      flat = (w, h, mat, at) => {
        const g = new THREE.PlaneGeometry(w, h),
          u = g.attributes.uv;
        for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w, u.getY(i) * h);
        const m = new THREE.Mesh(g, mat);
        m.position.set(...at);
        m.receiveShadow = true;
        s.add(m);
        return m;
      };
    flat(3.4, 2.6, plaster, [2.62, 2.55, 0.0]);
    flat(2.6, 2.6, plaster, [-2.22, 2.55, 0.0]);
    flat(3.4, 1.05, wood, [2.62, 0.7, 0.012]);
    flat(1.9, 0.95, wood, [0, 0.46, 0.012]);
    flat(2.6, 1.05, wood, [-2.22, 0.7, 0.012]);
    const k = new Kit(s);
    for (const [a, b] of [
      [0.925, 4.3],
      [-3.5, -0.925]
    ]) {
      k.box(b - a, 0.07, 0.06, S.mahogany, [(a + b) / 2, 1.25, 0.03], undefined, 0.018);
      k.box(b - a, 0.028, 0.1, S.mahogany, [(a + b) / 2, 1.297, 0.04], undefined, 0.012);
    }
    k.done({cast: false});
    const floor = flat(9, 6, surface('parquet', [0.36, 0.36], {rough: 0.46, relief: 0.55, color: '#8c7258', shine: 0.6}), [0.8, 0, 3]);
    floor.rotation.x = -Math.PI / 2;
  }
  table(S) {
    const s = this.scene,
      k = new Kit(s),
      [x, z] = [1.82, 0.6];
    k.box(1.62, 0.036, 0.86, S.walnut, [x, TOP - 0.018, z], undefined, 0.011);
    k.box(1.56, 0.12, 0.8, S.mahogany, [x, TOP - 0.098, z], undefined, 0.006);
    for (const q of [-1, 1]) for (const e of [-1, 1]) k.box(0.06, 0.66, 0.06, S.mahogany, [x + q * 0.74, 0.33, z + e * 0.36], undefined, 0.008);
    // the blotter with its leather corners
    const green = surface('linen', [6, 6], {rough: 0.98, relief: 0.35, color: '#1c231d', shine: 0.12}),
      hide = new THREE.MeshStandardMaterial({color: '#2c1a12', roughness: 0.52, envMapIntensity: 0.6});
    k.box(0.66, 0.004, 0.46, green, [DESK.x, TOP + 0.002, DESK.z], undefined, 0.0015);
    for (const q of [-1, 1])
      for (const e of [-1, 1]) {
        const t = new THREE.Shape();
        t.moveTo(0, 0);
        t.lineTo(-q * 0.075, 0);
        t.lineTo(0, e * 0.075);
        t.closePath();
        const g = new THREE.ExtrudeGeometry(t, {depth: 0.0016, bevelEnabled: true, bevelSize: 0.0014, bevelThickness: 0.0009, bevelSegments: 2, steps: 1});
        g.rotateX(Math.PI / 2);
        k.put(g, hide, [DESK.x + q * 0.332, TOP + 0.0068, DESK.z + e * 0.232]);
      }
    k.done();
  }
  lampOn(S) {
    const s = this.scene,
      at = [1.36, TOP, 0.36],
      k = new Kit(s, {at});
    k.turn([[0, 0], [0.082, 0], [0.085, 0.006], [0.08, 0.014], [0.05, 0.022], [0.026, 0.03], [0.018, 0.045], [0.013, 0.07], [0.0105, 0.2], [0.0105, 0.31], [0.017, 0.318], [0.017, 0.33], [0.008, 0.336], [0, 0.337]], S.brass, [0, 0, 0], undefined, 60);
    k.bend([[0, 0.325, 0], [0.012, 0.372, 0.01], [0.055, 0.4, 0.035], [0.1, 0.39, 0.062], [0.118, 0.372, 0.074]], 0.0062, S.brass, 50, 12);
    k.turn([[0, 0.034], [0.012, 0.032], [0.02, 0.022], [0.021, 0.002], [0.026, -0.002], [0.026, -0.008], [0, -0.008]], S.brass, [0.118, 0.338, 0.074], undefined, 40);
    k.done();
    // a shade of green glass, white inside
    const shade = [[0.022, 0], [0.04, -0.006], [0.07, -0.026], [0.095, -0.06], [0.106, -0.092], [0.1075, -0.098]];
    const out = new THREE.Mesh(blown(shade, 72, 8), new THREE.MeshPhysicalMaterial({color: '#0f3324', roughness: 0.14, clearcoat: 0.7, clearcoatRoughness: 0.08, emissive: '#1d6b3f', emissiveIntensity: 0.16, envMapIntensity: 1.3})),
      ins = new THREE.Mesh(blown(shade.map(q => [q[0] - 0.0022, q[1] - 0.0012]), 72, 8), new THREE.MeshStandardMaterial({color: '#fff4de', emissive: '#ffcf8e', emissiveIntensity: 1.5, roughness: 0.6, side: THREE.BackSide})),
      bulb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 28, 20), new THREE.MeshBasicMaterial({color: new THREE.Color('#ffdca4').multiplyScalar(5)}));
    this.lampAt = V(at[0] + 0.118, TOP + 0.33, at[2] + 0.074);
    for (const m of [out, ins, bulb]) m.position.copy(this.lampAt);
    bulb.position.y -= 0.045;
    s.add(out, ins, bulb);
    const l = (this.lamp = new THREE.SpotLight('#ffdcae', 0.95, 3, 1.13, 0.8, 1.9));
    l.position.copy(this.lampAt).add(V(0, -0.03, 0));
    l.target.position.set(1.62, TOP, 0.62);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    l.shadow.bias = -0.0003;
    l.shadow.normalBias = 0.003;
    l.shadow.radius = 5;
    l.shadow.camera.near = 0.05;
    const g = new THREE.PointLight('#ffce96', 0.07, 2.4, 1.7);
    g.position.copy(this.lampAt).add(V(0, -0.12, 0.02));
    s.add(l, l.target, g);
  }
  papers(S) {
    const s = this.scene;
    this.proof = new Leaf(s, 0.27, 0.18, proofFront(), proofBack(), {seed: 3});
    this.flip = new Leaf(s, 0.18, 0.27, this.proof.sides[0].material.map, this.proof.sides[1].material.map, {seed: 3, fold: 0, turned: true}); // the same proof, for turning it over
    this.flip.g.rotation.y = Math.PI / 2;
    this.flip.g.visible = false;
    this.sums = new Leaf(s, 0.17, 0.225, sums(), proofBack(), {seed: 8, wave: 0.0009});
    this.telegram = new Leaf(s, 0.2, 0.14, telegram(true), proofBack(), {seed: 5, wave: 0.0016, rough: 0.7});
    this.strip = new Leaf(s, 0.151, 0.08, strip(), proofBack(), {seed: 2, wave: 0.0003});
    this.telegram.g.position.set(0.565, SILL, 0.16);
    this.telegram.g.rotation.y = -0.16;
    this.telegram.lay({curl: 0.5, crease: 0.4});
    this.proof.g.position.copy(DESK).add(V(0, 0.0055, 0));
    this.sums.g.position.copy(DESK).add(V(0.235, 0.0075, -0.015));
    this.sums.g.rotation.y = -0.13;
    this.book = this.notebook(S);
    this.pencil = this.pen(S);
  }
  // her notebook, bound in dark cloth, with a paper label on its lid
  notebook(S) {
    const g = new THREE.Group(),
      w = 0.155,
      h = 0.21,
      lid = surface('linen', [9, 9], {rough: 0.8, relief: 0.8, color: '#3a1d18', shine: 0.3}),
      k = new Kit(g);
    k.box(w, 0.0026, h, lid, [0, 0.0013, 0], undefined, 0.001);
    k.box(w - 0.008, 0.013, h - 0.007, S.paper, [0.002, 0.0091, 0], undefined, 0.001);
    k.box(w, 0.0026, h, lid, [0, 0.0169, 0], undefined, 0.001);
    k.box(0.0035, 0.0165, h, lid, [-w / 2 + 0.0006, 0.0091, 0], undefined, 0.0015);
    k.done();
    const name = new THREE.Mesh(
      new THREE.PlaneGeometry(0.078, 0.046),
      new THREE.MeshStandardMaterial({
        roughness: 0.9,
        envMapIntensity: 0.3,
        map: painted(780, 460, c => {
          grain(c, 780, 460, '#d9cfb6', rng(33), 1.2);
          c.strokeStyle = '#6b2d22';
          c.lineWidth = 7;
          c.strokeRect(24, 24, 732, 412);
          c.fillStyle = BLUE;
          c.textAlign = 'center';
          c.font = '600 122px Caveat, cursive';
          c.fillText('Élise Maes', 390, 205);
          c.font = '600 88px Caveat, cursive';
          c.fillText('workshop, 1927', 390, 335);
        })
      })
    );
    name.rotation.x = -Math.PI / 2;
    name.position.set(0.006, 0.01835, -0.036);
    name.receiveShadow = true;
    g.add(name);
    this.scene.add(g);
    g.visible = false;
    return g;
  }
  // a pencil. Its point is at the origin and its blunt end lies towards +z
  pen(S) {
    const g = new THREE.Group(),
      long = 0.172,
      r = 0.0037,
      paint = new THREE.MeshPhysicalMaterial({color: '#5a1712', roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.25, envMapIntensity: 0.9, flatShading: true}),
      wood = new THREE.MeshStandardMaterial({color: '#c99c6a', roughness: 0.8}),
      lead = new THREE.MeshStandardMaterial({color: '#2a2a2c', roughness: 0.38, metalness: 0.4}),
      put = (geo, mat, z) => {
        const m = new THREE.Mesh(geo, mat);
        geo.rotateX(Math.PI / 2);
        m.position.z = z;
        m.castShadow = m.receiveShadow = true;
        g.add(m);
      };
    put(new THREE.CylinderGeometry(r, r, long - 0.022, 6), paint, 0.022 + (long - 0.022) / 2);
    put(new THREE.CylinderGeometry(r * 0.99, 0.0011, 0.016, 24), wood, 0.014);
    put(new THREE.CylinderGeometry(0.0011, 0.00025, 0.006, 16), lead, 0.003);
    put(new THREE.CylinderGeometry(r * 0.93, r * 0.93, 0.0006, 24), wood, long + 0.0001);
    put(new THREE.CylinderGeometry(0.00115, 0.00115, 0.0006, 16), lead, long + 0.0004);
    put(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.0022, 6), new THREE.MeshStandardMaterial({color: '#c39a55', metalness: 1, roughness: 0.4}), long - 0.012);
    this.scene.add(g);
    g.visible = false;
    return g;
  }
  each(t) {
    this.rain.uniforms.uT.value = t;
  }
  // the lamp stands a little elsewhere in some shots, so that a hand does not take the light from what it holds
  light(dx = 0, dy = 0, dz = 0, k = 1) {
    this.lamp.position.copy(this.lampAt).add(V(dx, dy - 0.03, dz));
    this.lamp.intensity = 0.95 * k;
  }
  before(cam) {
    this.rain.uniforms.uEye.value.copy(cam.position);
  }
}
