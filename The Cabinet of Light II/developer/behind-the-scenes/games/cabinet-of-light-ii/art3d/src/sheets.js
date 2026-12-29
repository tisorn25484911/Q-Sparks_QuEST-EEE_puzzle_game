// Three pictures that only the 3D benches show: the empty face of the meter, the colours along the rail and the paper in the drawing frame.
// Everything else that the crew reads is painted by the page (charts.js) from the numbers of the game and arrives here as a finished picture.
import {painted, rng} from './core.js';

const RAD = Math.PI / 180;
// old paper: a warm ground, a darker edge and a few stains
export function aged(c, w, h, ground, seed, edge = 0.3) {
  const r = rng(seed);
  c.fillStyle = ground;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 7; i++) {
    const x = r() * w,
      y = r() * h,
      q = (0.12 + r() * 0.3) * w,
      g = c.createRadialGradient(x, y, 0, x, y, q);
    g.addColorStop(0, `rgba(120,84,40,${0.03 + r() * 0.05})`);
    g.addColorStop(1, 'rgba(120,84,40,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }
  for (let i = 0; i < w * 1.4; i++) {
    c.fillStyle = `rgba(90,66,36,${r() * 0.05})`;
    c.fillRect(r() * w, r() * h, 1 + r() * 6, 1);
  }
  const g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.36, w / 2, h / 2, Math.hypot(w, h) * 0.56);
  g.addColorStop(0, 'rgba(96,62,24,0)');
  g.addColorStop(1, `rgba(96,62,24,${edge})`);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}

// The face of the meter from 0 to 100, without a needle. The same arc as in the page's own drawing of it
export const dialFace = () =>
  painted(1024, 736, c => {
    const cx = 512,
      cy = 640,
      R = 470,
      at = q => (-142 + 104 * q) * RAD;
    aged(c, 1024, 736, '#ece4cd', 11, 0.24);
    c.strokeStyle = c.fillStyle = '#231f19';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (const [r, w] of [[R, 6], [R + 14, 2.5]]) {
      c.lineWidth = w;
      c.beginPath();
      c.arc(cx, cy, r, at(0), at(1));
      c.stroke();
    }
    c.font = '700 64px Cardo, serif';
    for (let i = 0; i <= 50; i++) {
      const a = at(i / 50),
        L = i % 10 === 0 ? 58 : i % 5 === 0 ? 40 : 24;
      c.lineWidth = i % 10 === 0 ? 7 : i % 5 === 0 ? 5 : 3.5;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      c.lineTo(cx + Math.cos(a) * (R - L), cy + Math.sin(a) * (R - L));
      c.stroke();
      if (i % 10 === 0) c.fillText(String(i * 2), cx + Math.cos(a) * (R - 104), cy + Math.sin(a) * (R - 104));
    }
    c.font = '400 40px Cardo, serif';
    c.fillText('Galvanometer', cx, 420);
    c.font = '400 26px Cardo, serif';
    c.fillText('No. 14', cx, 700);
  });

// The colour of a wavelength as light, from 0 to 1. Beyond both ends of what an eye can see there is nothing
export function hue(nm) {
  if (nm < 380 || nm > 700) return [0, 0, 0];
  const s = [[380, 0.3, 0, 0.55], [410, 0.42, 0, 0.92], [440, 0.12, 0.06, 1], [475, 0, 0.42, 1], [495, 0, 0.78, 0.72], [515, 0, 0.9, 0.18], [550, 0.42, 1, 0], [575, 1, 0.92, 0], [595, 1, 0.62, 0], [620, 1, 0.22, 0], [660, 0.86, 0.02, 0], [700, 0.42, 0, 0]],
    i = s.findIndex(q => q[0] >= nm) || 1,
    [a, b] = [s[i - 1], s[i]],
    k = (nm - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map(j => a[j] + (b[j] - a[j]) * k);
}
// The colours on the card behind the rail, from lo to hi in the places of the game
export const rainbow = (lo, hi) =>
  painted(2048, 128, c => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, 2048, 128);
    for (let i = 0; i < 2048; i++) {
      const [r, g, b] = hue(700 - (lo + ((i + 0.5) / 2048) * (hi - lo) + 1.6) * 150);
      c.fillStyle = `rgb(${r * 255},${g * 255},${b * 255})`;
      c.fillRect(i, 0, 1, 128);
    }
    const g = c.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.16, 'rgba(0,0,0,0.12)');
    g.addColorStop(0.5, 'rgba(0,0,0,0)');
    g.addColorStop(0.84, 'rgba(0,0,0,0.12)');
    g.addColorStop(1, 'rgba(0,0,0,1)');
    c.fillStyle = g;
    c.fillRect(0, 0, 2048, 128);
  });

// The paper in the drawing frame: middle line, edge of the light, the box with its slot, a scale, and the slices that the crew has drawn. The
// measures are those of the page's frame (engine.js, FRAME and SLOT)
const F = {W: 700, H: 353, AXIS: 300, BEAM: 150, BOX: 620, MM: 0.2, SLOT: [26, 36]};
export function sketch() {
  const k = 2,
    t = painted(F.W * k, F.H * k, () => {}),
    c = t.image.getContext('2d'),
    paint = shapes => {
      c.setTransform(1, 0, 0, 1, 0, 0);
      aged(c, F.W * k, F.H * k, '#e4dcc4', 23, 0.3);
      c.setTransform(k, 0, 0, k, 0, 0);
      const Y = F.AXIS,
        ln = (pts, w, colour, dash = []) => {
          c.strokeStyle = colour;
          c.lineWidth = w;
          c.setLineDash(dash);
          c.beginPath();
          pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
          c.stroke();
          c.setLineDash([]);
        };
      for (let x = 50; x <= 600; x += 25) ln([[x, 36], [x, Y]], x % 50 ? 0.4 : 0.7, 'rgba(70,96,128,0.32)');
      for (let y = Y; y > 40; y -= 25) ln([[50, y], [600, y]], (Y - y) % 50 ? 0.4 : 0.7, 'rgba(70,96,128,0.32)');
      ln([[24, Y], [676, Y]], 1.4, '#5b3a22', [14, 4, 3, 4]);
      ln([[24, Y - F.BEAM], [600, Y - F.BEAM]], 1.1, '#9a6a2c', [7, 5]);
      const [a, b] = F.SLOT.map(v => v / F.MM);
      for (const [y0, y1] of [[0, a], [b, 240]]) {
        c.fillStyle = 'rgba(80,52,30,0.55)';
        c.fillRect(F.BOX, Y - y1, 16, y1 - y0);
      }
      ln([[50, Y + 22], [600, Y + 22]], 1.2, '#2b3140');
      for (let i = 0; i <= 11; i++) ln([[50 + i * 50, Y + 22], [50 + i * 50, Y + 32]], 1.2, '#2b3140');
      c.lineJoin = 'round';
      for (const P of shapes || []) {
        c.beginPath();
        P.forEach(([x, y], i) => (i ? c.lineTo(x, Y - y) : c.moveTo(x, Y - y)));
        c.closePath();
        c.fillStyle = 'rgba(92,136,150,0.4)';
        c.fill();
        c.strokeStyle = '#26375a';
        c.lineWidth = 2;
        c.stroke();
      }
      t.needsUpdate = true;
    };
  paint([]);
  return {t, paint};
}
