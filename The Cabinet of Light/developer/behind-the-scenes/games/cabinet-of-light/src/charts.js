// Everything the crew reads as evidence is painted here from the game's own numbers: the spectra, the etched window, the meter and
// the screen of bench IV. The same pictures lie on the 3D benches, in the page and on the printed sheets.
'use strict';
const CHART = (() => {
  const E = ENGINE,
    LO = 390,
    HI = 715,
    clamp = x => Math.max(0, Math.min(1, x)),
    smooth = (a, b, x) => {
      const t = clamp((x - a) / (b - a));
      return t * t * (3 - 2 * t);
    };
  // the colour of one wavelength, as light, 0 to 1
  function hue(nm) {
    let r = 0,
      g = 0,
      b = 0;
    if (nm < 440) {
      r = (440 - nm) / 60;
      b = 1;
    } else if (nm < 490) {
      g = (nm - 440) / 50;
      b = 1;
    } else if (nm < 510) {
      g = 1;
      b = (510 - nm) / 20;
    } else if (nm < 580) {
      r = (nm - 510) / 70;
      g = 1;
    } else if (nm < 645) {
      r = 1;
      g = (645 - nm) / 65;
    } else r = 1;
    const e = nm < 420 ? 0.45 + (0.55 * (nm - 385)) / 35 : nm > 680 ? 0.5 + (0.5 * (740 - nm)) / 60 : 1,
      k = clamp(e);
    return [clamp(r) * k, clamp(g) * k, clamp(b) * k];
  }
  // how much light falls at each point along the spectrum of a gas, for an opening from 1 to 10
  function profile(gas, open, n) {
    const out = new Float32Array(n),
      s = E.blur(open),
      top = Math.max(...gas.lines.map(l => l[1]));
    for (const [nm, k] of gas.lines) {
      const a = Math.pow(k / top, 0.42),
        x0 = Math.max(0, Math.floor(((nm - 5 * s - LO) / (HI - LO)) * n)),
        x1 = Math.min(n - 1, Math.ceil(((nm + 5 * s - LO) / (HI - LO)) * n));
      for (let x = x0; x <= x1; x++) {
        const d = (LO + ((x + 0.5) / n) * (HI - LO) - nm) / s;
        out[x] += a * Math.exp((-d * d) / 2);
      }
    }
    return out;
  }
  // Printed in black and white, a violet or blue line on black is as dark as the paper round it. On paper every line is lifted to the same grey
  const lift = ([r, g, b], to = 0.52) => {
    const grey = 0.3 * r + 0.59 * g + 0.11 * b,
      k = grey < to ? (to - grey) / (1 - grey) : 0;
    return [r + (1 - r) * k, g + (1 - g) * k, b + (1 - b) * k];
  };
  function band(c, x, y, w, h, gas, o = {}) {
    const n = Math.max(1, Math.round(w)),
      p = gas ? profile(gas, o.open || 1, n) : new Float32Array(n),
      im = c.createImageData(n, 1),
      gain = (o.light ?? 1) * 1.15;
    for (let i = 0; i < n; i++) {
      const k = 1 - Math.exp(-p[i] * gain * 1.5),
        nm = LO + ((i + 0.5) / n) * (HI - LO),
        [r, g, b] = o.paper ? lift(hue(nm)) : hue(nm),
        white = Math.max(0, k - 0.72) * 0.9;
      im.data[i * 4] = 255 * clamp(r * k + white + 0.02);
      im.data[i * 4 + 1] = 255 * clamp(g * k + white + 0.022);
      im.data[i * 4 + 2] = 255 * clamp(b * k + white + 0.028);
      im.data[i * 4 + 3] = 255;
    }
    const t = document.createElement('canvas');
    t.width = n;
    t.height = 1;
    t.getContext('2d').putImageData(im, 0, 0);
    c.imageSmoothingEnabled = false;
    c.drawImage(t, x, y, w, h);
    c.imageSmoothingEnabled = true;
  }
  const strip = (el, gas, paper) => {
    const c = el.getContext('2d');
    band(c, 0, 0, el.width, el.height, gas, {open: 1.35, light: paper ? 1.7 : 1, paper});
  };
  // The round picture in the eyepiece. A wide opening lets in more light and spreads every line
  function eyepiece(el, gas, open) {
    const c = el.getContext('2d'),
      w = el.width,
      h = el.height,
      r = Math.min(w, h) / 2;
    c.clearRect(0, 0, w, h);
    c.save();
    c.beginPath();
    c.arc(w / 2, h / 2, r - 1, 0, 7);
    c.clip();
    c.fillStyle = '#030405';
    c.fillRect(0, 0, w, h);
    const bw = r * 1.86,
      x = w / 2 - bw / 2,
      bh = r * 0.86,
      y = h / 2 - bh / 2;
    if (gas) band(c, x, y, bw, bh, gas, {open, light: 0.5 + open * 0.11});
    c.fillStyle = 'rgba(236,228,205,0.8)';
    c.strokeStyle = 'rgba(236,228,205,0.65)';
    c.lineWidth = Math.max(1, r / 260);
    c.textAlign = 'center';
    c.textBaseline = 'top';
    c.font = `400 ${Math.round(r * 0.062)}px Cardo, serif`;
    for (let nm = 400; nm <= 700; nm += 10) {
      const px = x + ((nm - LO) / (HI - LO)) * bw,
        L = nm % 50 ? r * 0.022 : r * 0.05;
      c.beginPath();
      c.moveTo(px, y + bh + r * 0.03);
      c.lineTo(px, y + bh + r * 0.03 + L);
      c.stroke();
      if (nm % 50 === 0) c.fillText(nm, px, y + bh + r * 0.095);
    }
    const g = c.createRadialGradient(w / 2, h / 2, r * 0.72, w / 2, h / 2, r);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.92)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.restore();
  }
  // the open book on bench I
  function atlasPage(el) {
    const c = el.getContext('2d'),
      w = el.width,
      h = el.height,
      u = w / 800;
    c.fillStyle = '#cfc6ae';
    c.fillRect(0, 0, w, h);
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, 'rgba(80,60,30,0.18)');
    g.addColorStop(0.5, 'rgba(80,60,30,0)');
    g.addColorStop(1, 'rgba(80,60,30,0.12)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#2a251c';
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.font = `700 ${34 * u}px Cardo, serif`;
    c.fillText('Atlas of the gases', 42 * u, 46 * u);
    E.GASES.forEach((q, i) => {
      const y = (84 + i * 68) * u;
      c.fillStyle = '#2a251c';
      c.font = `700 ${27 * u}px Cardo, serif`;
      c.textAlign = 'right';
      c.fillText(q.n, 76 * u, y + 25 * u);
      c.textAlign = 'left';
      c.font = `400 ${24 * u}px Cardo, serif`;
      c.fillText(q.name, 92 * u, y + 25 * u);
      band(c, 214 * u, y, 544 * u, 50 * u, q, {open: 1.5});
    });
  }
  // The number etched in the window of bench II. Its right side is cut deep, its left side only scratched, so in weak light an 8 is a 3
  function windowGlass(el, b) {
    const c = el.getContext('2d'),
      w = el.width,
      u = w / 512;
    c.fillStyle = '#010101';
    c.fillRect(0, 0, w, w);
    if (b < 0.004) return;
    const fog = c.createRadialGradient(w / 2, w / 2, 20 * u, w / 2, w / 2, 330 * u);
    fog.addColorStop(0, `rgba(255,214,150,${0.13 * b})`);
    fog.addColorStop(1, 'rgba(255,214,150,0)');
    c.fillStyle = fog;
    c.fillRect(0, 0, w, w);
    const deep = smooth(0.02, 0.55, b),
      thin = smooth(0.55, 0.97, b),
      arc = (cx, cy, rx, ry, a, z, width, k) => {
        if (k <= 0) return;
        c.strokeStyle = `rgba(255,226,178,${k})`;
        c.lineWidth = width * u;
        c.lineCap = 'round';
        c.shadowColor = `rgba(255,190,100,${k * 0.8})`;
        c.shadowBlur = 16 * u;
        c.beginPath();
        c.ellipse(cx * u, cy * u, rx * u, ry * u, 0, a, z);
        c.stroke();
        c.shadowBlur = 0;
      };
    const Q = Math.PI / 180;
    arc(258, 172, 74, 78, 80 * Q, 210 * Q, 9, thin);
    arc(258, 340, 90, 90, 150 * Q, 282 * Q, 9, thin);
    arc(258, 172, 74, 78, -150 * Q, 80 * Q, 27, deep);
    arc(258, 340, 90, 90, -78 * Q, 150 * Q, 29, deep);
  }
  // the meter, for a browser without 3D and for the papers
  function meter(el, v) {
    const c = el.getContext('2d'),
      w = el.width,
      h = el.height,
      u = w / 1024,
      cx = 512 * u,
      cy = 640 * u,
      R = 470 * u,
      at = q => ((-90 - 52 + (104 * q) / 3) * Math.PI) / 180;
    c.fillStyle = '#ece4cd';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = c.fillStyle = '#231f19';
    c.lineWidth = 5 * u;
    c.beginPath();
    c.arc(cx, cy, R, at(0), at(3));
    c.stroke();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let i = 0; i <= 30; i++) {
      const a = at(i / 10),
        L = (i % 10 === 0 ? 56 : i % 5 === 0 ? 38 : 22) * u;
      c.lineWidth = (i % 10 === 0 ? 7 : 3.5) * u;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      c.lineTo(cx + Math.cos(a) * (R - L), cy + Math.sin(a) * (R - L));
      c.stroke();
      if (i % 10 === 0) {
        c.font = `700 ${66 * u}px Cardo, serif`;
        c.fillText(i / 10, cx + Math.cos(a) * (R - 100 * u), cy + Math.sin(a) * (R - 100 * u));
      }
    }
    c.font = `400 ${40 * u}px Cardo, serif`;
    c.fillText('Microamperes', cx, 456 * u);
    const a = at(Math.min(3, v));
    c.lineWidth = 7 * u;
    c.beginPath();
    c.moveTo(cx, cy);
    c.lineTo(cx + Math.cos(a) * R * 0.93, cy + Math.sin(a) * R * 0.93);
    c.stroke();
    c.fillStyle = '#a5814f';
    c.beginPath();
    c.arc(cx, cy, 30 * u, 0, 7);
    c.fill();
  }

  // The screen of bench IV. It keeps every mark until it is wiped, and shows them as light
  class Screen {
    constructor(n = 384) {
      this.n = n;
      this.el = document.createElement('canvas');
      this.el.width = this.el.height = n;
      this.c = this.el.getContext('2d');
      this.im = this.c.createImageData(n, n);
      for (let i = 3; i < this.im.data.length; i += 4) this.im.data[i] = 255;
      this.grid = new Float32Array(n * n);
      this.dot = [];
      const r = 2;
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) this.dot.push([x, y, Math.exp(-(x * x + y * y) / 1.7)]);
      this.wipe();
    }
    wipe() {
      this.grid.fill(0);
      this.count = 0;
      this.cos = 0;
      this.a = 0;
      this.b = 0;
      this.fresh = true;
      this.draw();
    }
    add(e) {
      if (!e) return;
      const n = this.n,
        x = Math.round((0.5 + e.u / (2 * E.WIDE)) * n),
        y = Math.round((0.5 + e.v * 0.5) * n);
      for (const [i, j, k] of this.dot) {
        const p = x + i,
          q = y + j;
        if (p >= 0 && q >= 0 && p < n && q < n) this.grid[q * n + p] += k;
      }
      this.count++;
      this.cos += Math.cos(2 * Math.PI * e.u);
      if (e.seen === 'a') this.a++;
      else if (e.seen === 'b') this.b++;
      this.fresh = true;
    }
    get contrast() {
      return this.count ? (2 * this.cos) / this.count : 0;
    }
    draw() {
      if (!this.fresh) return false;
      this.fresh = false;
      const d = this.im.data,
        g = this.grid,
        k = 1.15 / (1 + this.count / 1500);
      for (let i = 0, j = 0; i < g.length; i++, j += 4) {
        const v = g[i] ? 1 - Math.exp(-g[i] * k) : 0,
          w = v * v;
        d[j] = 255 * (0.012 + v * 0.3 + w * 0.42);
        d[j + 1] = 255 * (0.018 + v * 0.98);
        d[j + 2] = 255 * (0.016 + v * 0.44 + w * 0.3);
      }
      this.c.putImageData(this.im, 0, 0);
      return true;
    }
    glow() {
      return Math.min(1, this.count / 1800);
    }
  }
  // the screen for a page: round, with the two wires
  function face(el, screen) {
    const c = el.getContext('2d'),
      w = el.width,
      r = w / 2;
    c.clearRect(0, 0, w, w);
    c.save();
    c.beginPath();
    c.arc(r, r, r - 2, 0, 7);
    c.clip();
    c.drawImage(screen.el, 0, 0, w, w);
    c.restore();
    c.strokeStyle = '#c39a55';
    c.lineWidth = Math.max(1.5, w / 240);
    for (const s of [-1, 1]) {
      const x = r + ((s * E.WIRES) / E.WIDE) * r,
        h = Math.sqrt(Math.max(0, r * r - (x - r) ** 2));
      c.beginPath();
      c.moveTo(x, r - h);
      c.lineTo(x, r + h);
      c.stroke();
    }
  }
  const at = nm => (nm - LO) / (HI - LO);
  return {LO, HI, at, hue, lift, profile, band, strip, eyepiece, atlasPage, windowGlass, meter, Screen, face};
})();
