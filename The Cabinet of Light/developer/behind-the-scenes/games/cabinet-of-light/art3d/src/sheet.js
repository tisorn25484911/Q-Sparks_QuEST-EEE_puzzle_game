// The dust sheet on bench IV. A real cloth: points on a net, held together by their distances, that lie on what stands below them.
import * as THREE from 'three';
import {V, fbm} from './core.js';
import {surface} from './models.js';

const NX = 62,
  NZ = 42,
  W = 3.9,
  D = 2.56,
  HX = 1.36,
  HZ = 0.49,
  C = 0.02,
  MX = 150,
  MZ = 64;
// The cloth is drawn three times as fine as it is worked out, with a smooth curve through the points of the net
const FINE = 3,
  FX = (NX - 1) * FINE + 1,
  FZ = (NZ - 1) * FINE + 1,
  CURVE = Array.from({length: FINE}, (_, i) => {
    const t = i / FINE;
    return [(-t * t * t + 2 * t * t - t) / 2, (3 * t * t * t - 5 * t * t + 2) / 2, (-3 * t * t * t + 4 * t * t + t) / 2, (t * t * t - t * t) / 2];
  });
export class Sheet {
  // solids are given on the bench: {ball: [x,y,z,r]}, {rod: [a, b, r]}, {box: [centre, half sizes, turn]}. They become one smooth hill
  constructor(bench, solids, floor) {
    this.bench = bench;
    this.solids = solids;
    this.floor = floor;
    const n = NX * NZ;
    this.p = new Float32Array(n * 3);
    this.q = new Float32Array(n * 3);
    this.dx = W / (NX - 1);
    this.dz = D / (NZ - 1);
    this.held = [];
    this.live = false;
    this.still = 0;
    this.hill = this.raise(solids);
    this.net = new Float32Array(n * 3);
    this.rows = new Float32Array(FX * NZ * 3);
    const g = (this.geo = new THREE.PlaneGeometry(W, D, FX - 1, FZ - 1)),
      u = g.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * W, u.getY(i) * D);
    const m = surface('linen', [3.7, 3.7], {rough: 0.95, relief: 0.6, color: '#8f897b', shine: 0.35, side: THREE.DoubleSide});
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    bench.g.add(this.mesh);
    this.reset();
  }
  raise(solids) {
    const h = new Float32Array(MX * MZ),
      hat = (d, r, top) => (d < r ? top - r + Math.sqrt(r * r - d * d) : top - r - (d - r) * 2.6);
    for (let j = 0; j < MZ; j++)
      for (let i = 0; i < MX; i++) {
        const x = (i - MX / 2 + 0.5) * C,
          z = (j - MZ / 2 + 0.5) * C;
        let m = 0;
        for (const s of solids) {
          if (s.ball) {
            const [a, b, c, r] = s.ball;
            m = Math.max(m, hat(Math.hypot(x - a, z - c), r, b + r));
          } else if (s.rod) {
            const [A, B, r] = s.rod,
              bx = B[0] - A[0],
              bz = B[2] - A[2],
              L = bx * bx + bz * bz,
              t = L > 1e-6 ? Math.max(0, Math.min(1, ((x - A[0]) * bx + (z - A[2]) * bz) / L)) : 1;
            m = Math.max(m, hat(Math.hypot(x - A[0] - bx * t, z - A[2] - bz * t), r, (L > 1e-6 ? A[1] + (B[1] - A[1]) * t : Math.max(A[1], B[1])) + r));
          } else {
            const [Q, H, T] = s.box,
              cs = Math.cos(T || 0),
              sn = Math.sin(T || 0),
              a = Math.abs((x - Q[0]) * cs - (z - Q[2]) * sn) - H[0],
              c = Math.abs((x - Q[0]) * sn + (z - Q[2]) * cs) - H[2],
              o = Math.max(a, c, 0);
            m = Math.max(m, Q[1] + H[1] - o * 2.6);
          }
        }
        h[j * MX + i] = m;
      }
    const b = new Float32Array(h.length);
    for (let r = 0; r < 2; r++) {
      for (let j = 0; j < MZ; j++)
        for (let i = 0; i < MX; i++) {
          let sum = 0,
            n = 0;
          for (let v = -1; v <= 1; v++)
            for (let u = -1; u <= 1; u++) {
              const x = i + u,
                z = j + v;
              if (x >= 0 && z >= 0 && x < MX && z < MZ) {
                sum += h[z * MX + x];
                n++;
              }
            }
          b[j * MX + i] = Math.max(sum / n, h[j * MX + i] * 0.985);
        }
      h.set(b);
    }
    return h;
  }
  over(x, z) {
    const i = Math.max(0, Math.min(MX - 1.001, x / C + MX / 2 - 0.5)),
      j = Math.max(0, Math.min(MZ - 1.001, z / C + MZ / 2 - 0.5)),
      a = Math.floor(i),
      b = Math.floor(j),
      f = i - a,
      g = j - b,
      h = this.hill,
      k = b * MX + a;
    return (h[k] * (1 - f) + h[k + 1] * f) * (1 - g) + (h[k + MX] * (1 - f) + h[k + MX + 1] * f) * g;
  }
  reset() {
    this.time = 0;
    const ripple = fbm(64, 3, 77);
    for (let j = 0; j < NZ; j++)
      for (let i = 0; i < NX; i++) {
        const k = (j * NX + i) * 3;
        this.p[k] = -W / 2 + i * this.dx;
        this.p[k + 1] = 0.98 + (ripple[(j % 64) * 64 + (i % 64)] - 0.5) * 0.12;
        this.p[k + 2] = -D / 2 + j * this.dz + 0.04;
      }
    this.q.set(this.p);
    for (let i = 0; i < 260; i++) this.step(1 / 90, i < 170 ? 0.94 : 0.985, 7);
    this.write();
  }
  step(h, damp = 0.985, rounds = 5) {
    const {p, q, dx, dz} = this,
      n = NX * NZ,
      G = -9.8 * h * h;
    for (let i = 0; i < n; i++) {
      const k = i * 3;
      for (let a = 0; a < 3; a++) {
        const v = (p[k + a] - q[k + a]) * damp;
        q[k + a] = p[k + a];
        p[k + a] += v + (a === 1 ? G : 0);
      }
    }
    const link = (a, b, rest, stiff) => {
        const i = a * 3,
          j = b * 3,
          x = p[j] - p[i],
          y = p[j + 1] - p[i + 1],
          z = p[j + 2] - p[i + 2],
          d = Math.sqrt(x * x + y * y + z * z) || 1e-6,
          f = ((d - rest) / d) * 0.5 * stiff;
        p[i] += x * f;
        p[i + 1] += y * f;
        p[i + 2] += z * f;
        p[j] -= x * f;
        p[j + 1] -= y * f;
        p[j + 2] -= z * f;
      },
      dg = Math.hypot(dx, dz);
    for (let r = 0; r < rounds; r++) {
      for (let j = 0; j < NZ; j++)
        for (let i = 0; i < NX; i++) {
          const a = j * NX + i;
          if (i < NX - 1) link(a, a + 1, dx, 1);
          if (j < NZ - 1) link(a, a + NX, dz, 1);
          if (i < NX - 1 && j < NZ - 1) {
            link(a, a + NX + 1, dg, 0.45);
            link(a + 1, a + NX, dg, 0.45);
          }
          if (i < NX - 2) link(a, a + 2, dx * 2, 0.22);
          if (j < NZ - 2) link(a, a + NX * 2, dz * 2, 0.22);
        }
      for (const h0 of this.held) {
        const k = h0.i * 3;
        p[k] = h0.x;
        p[k + 1] = h0.y;
        p[k + 2] = h0.z;
      }
    }
    for (let i = 0; i < n; i++) this.keepOut(i * 3);
  }
  keepOut(k) {
    const {p, q} = this;
    let x = p[k],
      y = p[k + 1],
      z = p[k + 2],
      hit = 0;
    const out = (nx, ny, nz, d) => {
      x += nx * d;
      y += ny * d;
      z += nz * d;
      hit = Math.max(hit, 0.5);
    };
    const ax = Math.abs(x),
      az = Math.abs(z),
      e = 0.032 + 0.022 * Math.min(1, Math.max(0, ax - HX + 0.13) / 0.12) * Math.min(1, Math.max(0, az - HZ + 0.13) / 0.12);
    if (ax < HX + e && az < HZ + e) {
      const h = this.over(x, z) + e;
      if (y < h) {
        const inX = HX + e - ax,
          inZ = HZ + e - az,
          low = h - y;
        if (y < 0.004 && Math.min(inX, inZ) < Math.min(low, 0.05) && y > -0.2 - e) {
          if (inX < inZ) out(Math.sign(x), 0, 0, inX);
          else out(0, 0, Math.sign(z), inZ);
        } else if (y > -0.09) {
          const nx = this.over(x - C, z) - this.over(x + C, z),
            nz = this.over(x, z - C) - this.over(x, z + C),
            n = Math.hypot(nx, nz, 2 * C);
          out(nx / n, (2 * C) / n, nz / n, (low * 2 * C) / n);
        }
      }
    }
    if (y < this.floor + 0.012) {
      y = this.floor + 0.012;
      hit = 0.85;
    }
    p[k] = x;
    p[k + 1] = y;
    p[k + 2] = z;
    if (hit) {
      const f = this.pulling && hit < 0.8 ? 0.1 : hit;
      q[k] += (x - q[k]) * f;
      q[k + 1] += (y - q[k + 1]) * f;
      q[k + 2] += (z - q[k + 2]) * f;
    }
  }
  // while it is pulled the net folds more sharply than its points can show, so the picture gets the folds a little rounder
  write() {
    const a = this.net,
      p = this.p,
      w = this.live ? Math.min(0.62, (this.time || 0) * 0.9) : this.gone || this.time ? 0.62 : 0;
    a.set(p);
    if (w > 0)
      for (let j = 1; j < NZ - 1; j++)
        for (let i = 1; i < NX - 1; i++) {
          const k = (j * NX + i) * 3;
          for (let c = 0; c < 3; c++) a[k + c] = p[k + c] * (1 - w) + (p[k + c - 3] + p[k + c + 3] + p[k + c - NX * 3] + p[k + c + NX * 3]) * 0.25 * w;
        }
    this.draw(a);
  }
  draw(net) {
    const {position, normal} = this.geo.attributes,
      P = position.array,
      N = normal.array,
      R = this.rows;
    // out[i] on a curve through four neighbours of a line of points. Beyond its ends the line simply goes on
    const through = (from, at, step, many, out, to, go) => {
      for (let i = 0; i < many; i++)
        for (let f = 0; f < (i === many - 1 ? 1 : FINE); f++) {
          const w = CURVE[f],
            k = at + i * step,
            o = to + (i * FINE + f) * go;
          for (let c = 0; c < 3; c++) {
            const b = from[k + c],
              d = i < many - 1 ? from[k + step + c] : b,
              a = i ? from[k - step + c] : 2 * b - d,
              e = i < many - 2 ? from[k + 2 * step + c] : 2 * d - b;
            out[o + c] = f ? a * w[0] + b * w[1] + d * w[2] + e * w[3] : b;
          }
        }
    };
    for (let j = 0; j < NZ; j++) through(net, j * NX * 3, 3, NX, R, j * FX * 3, 3);
    for (let i = 0; i < FX; i++) through(R, i * 3, FX * 3, NZ, P, i * 3, FX * 3);
    for (let j = 0; j < FZ; j++)
      for (let i = 0; i < FX; i++) {
        const k = (j * FX + i) * 3,
          l = i ? k - 3 : k,
          r = i < FX - 1 ? k + 3 : k,
          u = j ? k - FX * 3 : k,
          d = j < FZ - 1 ? k + FX * 3 : k,
          ax = P[r] - P[l],
          ay = P[r + 1] - P[l + 1],
          az = P[r + 2] - P[l + 2],
          bx = P[d] - P[u],
          by = P[d + 1] - P[u + 1],
          bz = P[d + 2] - P[u + 2],
          x = by * az - bz * ay,
          y = bz * ax - bx * az,
          z = bx * ay - by * ax,
          s = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
        N[k] = x * s;
        N[k + 1] = y * s;
        N[k + 2] = z * s;
      }
    position.needsUpdate = normal.needsUpdate = true;
  }
  // The caretaker takes the near edge on the right and walks away with it
  pull() {
    const e = [];
    for (let i = NX - 16; i < NX - 1; i += 1) e.push((NZ - 1) * NX + i);
    this.held = e.map(i => ({i, x: this.p[i * 3], y: this.p[i * 3 + 1], z: this.p[i * 3 + 2], x0: this.p[i * 3], y0: this.p[i * 3 + 1], z0: this.p[i * 3 + 2]}));
    const c = this.held[Math.floor(e.length / 2)];
    this.grip = V(c.x0, c.y0, c.z0);
    this.time = 0;
    this.live = this.pulling = true;
    this.still = 0;
  }
  path(t) {
    const k = Math.min(1, t / 0.55),
      a = k * k * (3 - 2 * k),
      m = Math.max(0, t - 0.35),
      far = (0.5 * 1.5 * m * m) / (1 + 0.45 * m);
    return V(0.12 * a + far * 1.32, 0.66 * a - Math.max(0, m - 1.05) * 0.62, 0.34 * a + far * 0.5);
  }
  update(dt) {
    if (!this.live) return;
    let left = Math.min(dt, 0.05);
    while (left > 1e-4) {
      const h = Math.min(1 / 90, left);
      left -= h;
      this.time += h;
      if (this.pulling) {
        const d = this.path(this.time),
          sq = Math.max(0.25, 1 - this.time * 1.4),
          y = Math.max(this.floor + 0.05, 0);
        for (const g of this.held) {
          g.x = this.grip.x + (g.x0 - this.grip.x) * sq + d.x;
          g.y = Math.max(y, g.y0 + d.y);
          g.z = g.z0 + d.z + (g.x0 - this.grip.x) * (1 - sq) * 0.2;
        }
        if (this.time > 2.6) {
          this.held = [];
          this.pulling = false;
        }
      }
      this.step(h, 0.988, 5);
    }
    this.write();
    if (!this.pulling) {
      this.still += dt;
      if (this.still > 2.6) this.live = false;
    }
  }
  away() {
    if (this.gone) return;
    this.gone = true;
    this.pull();
    for (let i = 0; i < 420; i++) {
      this.live = true;
      this.update(1 / 90);
    }
    this.live = false;
  } // for a saved game: the sheet already lies on the floor
}
