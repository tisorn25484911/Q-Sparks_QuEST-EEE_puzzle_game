// What the instruments in the room show: plates, dials and monitors, painted on small canvases. Every number here comes from
// the page (the rules in engine.js), so the picture and the tables can never disagree.
import * as THREE from 'three';

export const FONT = '"Commissioner", "Gill Sans", sans-serif';
export function panel(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const p = {canvas: c, tex: t, redraw(...a) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.globalAlpha = 1; draw(g, w, h, ...a); t.needsUpdate = true; }};
  p.redraw(...(o.args || [])); return p;
}
export const say = (g, s, x, y, size, col, o = {}) => { g.font = `${o.weight || 600} ${size}px ${o.font || FONT}`; g.fillStyle = col; g.textAlign = o.align || 'left'; g.textBaseline = o.base || 'alphabetic'; g.letterSpacing = `${o.space || 0}px`; g.fillText(s, x, y); };

// engraved plate: light letters cut into dark metal
export const plate = (lines, o = {}) => panel(o.w || 512, o.h || 96, (g, w, h) => {
  if (o.ground !== null) { g.fillStyle = o.ground || '#20292f'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10); }
  const n = lines.length, s = o.size || (h / n) * 0.52; lines.forEach((l, i) => say(g, l, o.align === 'left' ? 24 : w / 2, h * (i + 0.5) / n + s * 0.04, s, o.color || '#D8E0E2', {align: o.align === 'left' ? 'left' : 'center', base: 'middle', space: o.space ?? 1.5, weight: o.weight || 620}));
});

const GRID = 'rgba(160,205,215,.16)', TEAL = '#8FE0D0', PALE = '#CFE6EA', AMBER = '#F0B65A', RED = '#F28B82';
const ground = (g, w, h) => { const b = g.createLinearGradient(0, 0, 0, h); b.addColorStop(0, '#0B1D26'); b.addColorStop(1, '#071319'); g.fillStyle = b; g.fillRect(0, 0, w, h); };

// the workstation: a spin lattice that grows until the storage warning covers it. grow 0..1, warn 0..1
export function workstation(g, w, h, s = {}) {
  ground(g, w, h); const grow = s.grow ?? 1, warn = s.warn ?? 1, n = s.pair ? 2 : Math.max(2, Math.round(2 + grow * 38)), cols = Math.max(2, Math.ceil(Math.sqrt(n * 1.6))), rows = Math.ceil(n / cols), step = Math.min((w - 90) / cols, (h - 150) / rows, 150), x0 = w / 2 - (cols - 1) * step / 2, y0 = h / 2 + 18 - (rows - 1) * step / 2;
  say(g, s.pair ? 'R17, two neighbours' : `R17, ${n} spins`, 36, 58, 34, PALE);
  for (let i = 0; i < n; i++) { const c = i % cols, r = Math.floor(i / cols), x = x0 + c * step, y = y0 + r * step, up = (c + r) % 2 === 0, L = step * 0.3;
    if (c && i) { g.strokeStyle = 'rgba(143,224,208,.28)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - step * 0.8, y); g.lineTo(x - step * 0.2, y); g.stroke(); }
    g.strokeStyle = g.fillStyle = TEAL; g.lineWidth = Math.max(4, step * 0.055); g.beginPath(); g.moveTo(x, y + (up ? L : -L)); g.lineTo(x, y - (up ? L : -L) * 0.4); g.stroke();
    g.beginPath(); const k = up ? -1 : 1, a = step * 0.13; g.moveTo(x, y + k * L); g.lineTo(x - a, y + k * L * 0.3); g.lineTo(x + a, y + k * L * 0.3); g.closePath(); g.fill(); }
  if (warn > 0) { g.globalAlpha = Math.min(1, warn * 1.4); g.fillStyle = 'rgba(8,16,22,.82)'; g.fillRect(0, 0, w, h); const bw = w * 0.82, bh = h * 0.46, x = (w - bw) / 2, y = (h - bh) / 2; g.fillStyle = '#1b1510'; g.fillRect(x, y, bw, bh); g.strokeStyle = AMBER; g.lineWidth = 6; g.strokeRect(x, y, bw, bh);
    say(g, 'Out of memory', w / 2, y + bh * 0.36, 62, AMBER, {align: 'center', weight: 680}); say(g, '40 spins do not fit in 16 GiB', w / 2, y + bh * 0.64, 34, '#F2E3C4', {align: 'center', weight: 480}); say(g, 'Stopped before the first step', w / 2, y + bh * 0.83, 30, '#C9BBA0', {align: 'center', weight: 440}); g.globalAlpha = 1; }
}

// one graph for every reading: series [{pts, col, w, faint, dash, name}], reveal 0..1 draws them from the left
export function graph(g, w, h, s = {}) {
  ground(g, w, h); const L = 78, R = w - 40, T = 74, B = h - 70, X = t => L + (R - L) * t / 40, Y = v => { const lo = s.lo ?? 0; return B - (B - T) * (v - lo) / (1 - lo); };
  g.strokeStyle = GRID; g.lineWidth = 2; for (const t of [0, 10, 20, 30, 40]) { g.beginPath(); g.moveTo(X(t), T); g.lineTo(X(t), B); g.stroke(); say(g, String(t), X(t), B + 40, 26, '#9FB3BE', {align: 'center', weight: 480}); }
  for (const v of s.lo < 0 ? [-1, 0, 1] : [0, 0.5, 1]) { g.beginPath(); g.moveTo(L, Y(v)); g.lineTo(R, Y(v)); g.stroke(); say(g, v.toFixed(1), L - 14, Y(v) + 9, 24, '#9FB3BE', {align: 'right', weight: 480}); }
  say(g, s.title || 'Qubit monitor', L, 48, 30, PALE);
  const cut = (s.reveal ?? 1) * 40;
  for (const q of s.series || []) { g.globalAlpha = q.faint ? 0.38 : 1; g.strokeStyle = g.fillStyle = q.col || TEAL; g.lineWidth = q.w || 7; g.setLineDash(q.dash || []); g.lineJoin = 'round'; g.beginPath(); let last = null;
    q.pts.forEach((v, i) => { const t = i * 10; if (t > cut + 0.01) { if (last && last[0] < cut) { const u = (cut - last[0]) / 10; g.lineTo(X(cut), Y(last[1] + (v - last[1]) * u)); last = [cut + 1, v]; } return; } i ? g.lineTo(X(t), Y(v)) : g.moveTo(X(t), Y(v)); last = [t, v]; }); g.stroke(); g.setLineDash([]);
    q.pts.forEach((v, i) => { if (i * 10 <= cut + 0.01) { g.beginPath(); g.arc(X(i * 10), Y(v), q.faint ? 6 : 10, 0, 7); g.fill(); } });
    if (q.name && cut > 39) say(g, q.name, R - 8, Y(q.pts[q.pts.length - 1]) - 20, 26, q.col || TEAL, {align: 'right'}); g.globalAlpha = 1; }
}

// the bridge's scope: two waves and their signed sum on one time base. a, b are 0 (UP) or 1 (DOWN), null when idle
export function scope(g, w, h, s = {}) {
  ground(g, w, h); g.strokeStyle = GRID; g.lineWidth = 2; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(w * i / 8, 0); g.lineTo(w * i / 8, h); g.stroke(); } for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, h * i / 6); g.lineTo(w, h * i / 6); g.stroke(); }
  if (s.a == null) { say(g, s.idle || 'Ready', w / 2, h / 2 + 12, 40, '#9FB3BE', {align: 'center', weight: 500}); return; }
  const wave = (f, y, amp, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); for (let x = 0; x <= w; x += 4) { const v = f(x / w * Math.PI * 6 + (s.t || 0)); x ? g.lineTo(x, y - v * amp) : g.moveTo(x, y - v * amp); } g.stroke(); };
  const A = p => Math.sin(p + Math.PI * s.a), Q = p => Math.sin(p + Math.PI * s.b);
  wave(A, h * 0.18, h * 0.10, PALE, 5); wave(Q, h * 0.44, h * 0.10, TEAL, 5); wave(p => (A(p) + Q(p)) / 2, h * 0.78, h * 0.15, AMBER, 8);
  say(g, s.names?.[0] || '', 14, h * 0.18 - h * 0.115, 26, PALE); say(g, s.names?.[1] || '', 14, h * 0.44 - h * 0.115, 26, TEAL); say(g, 'Sum', 14, h * 0.78 - h * 0.165, 26, AMBER);
}
export const INK = {GRID, TEAL, PALE, AMBER, RED};
