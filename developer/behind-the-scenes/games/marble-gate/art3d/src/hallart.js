// Painted surfaces for the hall of signs, drawn on canvases so that every word and sign matches the page below the
// picture: the two carved walls, the two plaster copies, the conservator's notebook page and the
// archive terminal's screen. Each painter returns a colour canvas and, where the surface has relief, a height canvas
// that becomes its normal map. Nothing here gives more away than the page does.
export const FONTS = ['700 64px Cardo', 'italic 400 40px Cardo', '600 40px Caveat', '400 40px Caveat', '600 40px Commissioner', '400 40px Commissioner'];

export function cssImage(prop) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(prop).trim();
  const m = v.match(/^url\((['"]?)(.*)\1\)$/);
  return new Promise(res => {
    if (!m) { res(null); return; }
    const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = m[2];
  });
}

export function fontsReady() {
  if (!document.fonts || !document.fonts.load) return Promise.resolve();
  return Promise.all(FONTS.map(f => document.fonts.load(f).catch(() => null))).then(() => null);
}

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const ctx2d = (c, read) => c.getContext('2d', read ? {willReadFrequently: true} : undefined);

// A sign's strokes from the game's glyph data: polylines in a 20 by 26 box, flipped left to right for a mirror image.
export function glyphPaths(glyphs, sid, mirror) {
  const raw = glyphs[sid.charCodeAt(0) - 97][1];
  return raw.split(';').map(q => q.split(' ').map(p => { const [x, y] = p.split(',').map(Number); return [mirror ? 20 - x : x, y]; }));
}
function strokeGlyph(ctx, paths, x0, y0, k) {
  ctx.beginPath();
  for (const line of paths) line.forEach(([x, y], i) => (i ? ctx.lineTo(x0 + x * k, y0 + y * k) : ctx.moveTo(x0 + x * k, y0 + y * k)));
  ctx.stroke();
}

// Spaced capitals, drawn letter by letter so the spacing does not depend on the browser.
function spaced(ctx, text, x, y, sp, align = 'center') {
  const chars = [...text], ws = chars.map(ch => ctx.measureText(ch).width), total = ws.reduce((a, b) => a + b, 0) + sp * (chars.length - 1);
  let cx = align === 'center' ? x - total / 2 : x;
  chars.forEach((ch, i) => { ctx.fillText(ch, cx, y); cx += ws[i] + sp; });
  return total;
}
function wrap(ctx, text, maxW, measure = s => ctx.measureText(s).width) {
  const words = text.split(' '), lines = []; let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (measure(t) > maxW && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line);
  return lines;
}

// A cheap blur for height canvases: three passes of a box blur on the red channel.
function blurHeight(c, r) {
  const w = c.width, h = c.height, ctx = ctx2d(c, true), im = ctx.getImageData(0, 0, w, h), d = im.data;
  let a = new Float32Array(w * h), b = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) a[i] = d[i * 4];
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) { let s = 0; const row = y * w; for (let x = -r; x <= r; x++) s += a[row + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { b[row + x] = s / (2 * r + 1); s += a[row + Math.min(w - 1, x + r + 1)] - a[row + Math.max(0, x - r)]; } }
    for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += b[Math.min(h - 1, Math.max(0, y)) * w + x]; for (let y = 0; y < h; y++) { a[y * w + x] = s / (2 * r + 1); s += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x]; } }
  }
  for (let i = 0; i < w * h; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = a[i]; }
  ctx.putImageData(im, 0, 0);
  return c;
}

// Tangent-space normals from a height canvas (white is high). Canvas rows run down, texture v runs up.
export function normalFromHeight(hc, strength) {
  const w = hc.width, h = hc.height, src = ctx2d(hc, true).getImageData(0, 0, w, h).data, out = canvas(w, h);
  const ctx = out.getContext('2d'), im = ctx.createImageData(w, h), d = im.data;
  const H = (x, y) => src[(Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const nx = -(H(x + 1, y) - H(x - 1, y)) * strength, ny = (H(x, y + 1) - H(x, y - 1)) * strength, l = Math.hypot(nx, ny, 1), i = (y * w + x) * 4;
    d[i] = (nx / l * 0.5 + 0.5) * 255; d[i + 1] = (ny / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  ctx.putImageData(im, 0, 0);
  return out;
}

// Marble from the page's own photograph, drawn to fill a canvas (cover), with a slight tone.
function marbleFill(ctx, w, h, img, sx = 0, sy = 0, scale = 1) {
  ctx.fillStyle = '#D6DBDA'; ctx.fillRect(0, 0, w, h);
  if (!img) return;
  const k = Math.max(w / img.width, h / img.height) * scale;
  ctx.drawImage(img, -sx * img.width * k, -sy * img.height * k, img.width * k, img.height * k);
}

// A carved wall: its signs cut deep in a row, and its verse in spaced Cardo capitals beneath.
// px per metre is set by the caller; the panel is w by h metres.
export function paintWall({glyphs, row, mirror, verse, img, seed = 0}, wm = 2.4, hm = 1.6) {
  const W = 2048, H = Math.round(W * hm / wm), col = canvas(W, H), hgt = canvas(W >> 1, H >> 1);
  const c = ctx2d(col), g = ctx2d(hgt, true);
  marbleFill(c, W, H, img, 0.08 + seed * 0.31, 0.12 + seed * 0.17, 1.6);
  // a soft wash so the carving reads against the veins
  c.fillStyle = 'rgba(236, 238, 234, 0.28)'; c.fillRect(0, 0, W, H);
  g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, W >> 1, H >> 1);
  // the signs: 0.29 m tall, 0.11 m apart
  const k = (0.29 / 26) * (W / wm), gap = 0.12 * (W / wm), n = row.length, rowW = n * 20 * k + (n - 1) * gap, y0 = H * 0.11;
  [...row].forEach((sid, i) => {
    const paths = glyphPaths(glyphs, sid, mirror), x0 = (W - rowW) / 2 + i * (20 * k + gap);
    c.lineCap = g.lineCap = 'round'; c.lineJoin = g.lineJoin = 'round';
    // a lit lower lip, the dark cut, then dust settled in its floor
    c.strokeStyle = 'rgba(255, 255, 255, 0.55)'; c.lineWidth = 2.3 * k; c.save(); c.translate(k * 0.35, k * 0.45); strokeGlyph(c, paths, x0, y0, k); c.restore();
    c.strokeStyle = 'rgba(40, 46, 60, 0.92)'; c.lineWidth = 1.9 * k; strokeGlyph(c, paths, x0, y0, k);
    c.strokeStyle = 'rgba(70, 72, 80, 0.55)'; c.lineWidth = 0.9 * k; strokeGlyph(c, paths, x0, y0, k);
    g.strokeStyle = '#000'; g.lineWidth = 1.9 * k / 2; strokeGlyph(g, paths, x0 / 2, y0 / 2, k / 2);
  });
  // the verse: the page's lines, wrapped at about forty letters
  const fs = Math.round(0.062 * (W / wm)), sp = fs * 0.12, lh = fs * 1.5;
  c.font = g.font = `700 ${fs}px Cardo, "Iowan Old Style", Palatino, serif`;
  const measure = s => [...s].reduce((a, ch) => a + c.measureText(ch).width, 0) + sp * (s.length - 1);
  const lines = verse.flatMap(l => wrap(c, l.toUpperCase(), W * 0.8, measure));
  const vy = y0 + 26 * k + H * 0.12;
  c.textBaseline = g.textBaseline = 'alphabetic';
  lines.forEach((l, i) => {
    const y = vy + i * lh;
    c.fillStyle = 'rgba(255, 255, 255, 0.7)'; spaced(c, l, W / 2 + 2, y + 3, sp);
    c.fillStyle = 'rgba(46, 54, 62, 0.95)'; spaced(c, l, W / 2, y, sp);
    g.fillStyle = '#111'; g.font = `700 ${fs / 2}px Cardo, "Iowan Old Style", Palatino, serif`; spaced(g, l, W / 4, y / 2, sp / 2);
  });
  // the panel's sunk border
  c.strokeStyle = 'rgba(60, 66, 72, 0.35)'; c.lineWidth = 10; c.strokeRect(22, 22, W - 44, H - 44);
  g.strokeStyle = '#222'; g.lineWidth = 6; g.strokeRect(11, 11, (W >> 1) - 22, (H >> 1) - 22);
  blurHeight(hgt, 2);
  return {col, nrm: normalFromHeight(hgt, 7), lines: lines.length};
}

// A plaster cast of a row of signs: the cut becomes a raised ridge, darkened where hands and graphite rubbed it.
export function paintCopy({glyphs, row, mirror, seed = 0}, wm, hm) {
  const W = 1280, H = Math.round(W * hm / wm), col = canvas(W, H), hgt = canvas(W >> 1, H >> 1);
  const c = ctx2d(col), g = ctx2d(hgt, true), r = mulberry(91 + seed);
  const grd = c.createRadialGradient(W * 0.25, H * 0.3, 10, W * 0.5, H * 0.5, W * 0.75);
  grd.addColorStop(0, '#E7E5DE'); grd.addColorStop(1, '#CFCCC3');
  c.fillStyle = grd; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) { const v = 180 + r() * 60; c.fillStyle = `rgba(${v},${v - 4},${v - 12},${0.08 + r() * 0.1})`; c.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 3); }
  g.fillStyle = '#808080'; g.fillRect(0, 0, W >> 1, H >> 1);
  const k = (0.17 / 26) * (W / wm), gap = 0.06 * (W / wm), n = row.length, rowW = n * 20 * k + (n - 1) * gap, y0 = (H - 26 * k) / 2 + H * 0.02;
  [...row].forEach((sid, i) => {
    const paths = glyphPaths(glyphs, sid, mirror), x0 = (W - rowW) / 2 + i * (20 * k + gap);
    c.lineCap = g.lineCap = 'round'; c.lineJoin = g.lineJoin = 'round';
    c.strokeStyle = 'rgba(255, 255, 255, 0.6)'; c.lineWidth = 2.1 * k; c.save(); c.translate(-k * 0.3, -k * 0.35); strokeGlyph(c, paths, x0, y0, k); c.restore();
    c.strokeStyle = 'rgba(74, 70, 62, 0.95)'; c.lineWidth = 1.9 * k; strokeGlyph(c, paths, x0, y0, k);
    g.strokeStyle = '#fff'; g.lineWidth = 1.9 * k / 2; strokeGlyph(g, paths, x0 / 2, y0 / 2, k / 2);
  });
  // chipped corners and a hairline crack
  c.strokeStyle = 'rgba(120, 112, 98, 0.35)'; c.lineWidth = 2; c.beginPath(); let x = W * 0.82, y = 0; c.moveTo(x, y); for (let i = 0; i < 14; i++) { x += (r() - 0.6) * 22; y += H / 30; c.lineTo(x, y); } c.stroke();
  blurHeight(hgt, 2);
  return {col, nrm: normalFromHeight(hgt, 5)};
}

// One sign drawn in light, for a scan thrown back onto a copy: white lines with a soft glow around them, on black, because the
// scene adds it to the plaster. It has the very size and shape of the sign paintCopy cuts, with a margin of 7 units for the glow.
export const COPY = {unit: 0.17 / 26, gap: 0.06, drop: 0.02, margin: 7};
export function paintMark(glyphs, sid) {
  const m = COPY.margin, k = 14, c = canvas((20 + 2 * m) * k, (26 + 2 * m) * k), g = c.getContext('2d'), paths = glyphPaths(glyphs, sid);
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.lineCap = g.lineJoin = 'round';
  for (const [w, blur, tone] of [[2.6, 34, 'rgba(255, 255, 255, 0.5)'], [2, 14, 'rgba(255, 255, 255, 0.8)'], [1.15, 0, '#fff']]) { g.shadowColor = '#fff'; g.shadowBlur = blur; g.strokeStyle = tone; g.lineWidth = w * k; strokeGlyph(g, paths, m * k, m * k, k); }
  return c;
}

// The conservator's spiral notebook page: squared paper, a torn left edge with its punched holes, pencil in Caveat.
export function paintNotebook({title, poem}, wm, hm) {
  const W = 1400, H = Math.round(W * hm / wm), col = canvas(W, H), c = col.getContext('2d'), r = mulberry(7);
  c.save();
  // the torn edge and the holes are cut from the page itself, so the trestle shows through them
  c.beginPath(); c.moveTo(W, 0); c.lineTo(W, H); c.lineTo(28, H);
  for (let y = H; y > 0; y -= 14) c.lineTo(10 + r() * 22, y);
  c.closePath(); c.clip();
  c.fillStyle = '#F0EDE5'; c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(104, 128, 150, 0.22)'; c.lineWidth = 1.4;
  const cell = W / 46;
  for (let x = cell; x < W; x += cell) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  for (let y = cell; y < H; y += cell) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  c.globalCompositeOperation = 'destination-out';
  for (let y = 40; y < H; y += 70) { c.beginPath(); c.arc(56, y, 15, 0, Math.PI * 2); c.fill(); }
  c.globalCompositeOperation = 'source-over';
  c.fillStyle = '#2F343B'; c.font = '600 80px Caveat, "Segoe Print", cursive'; c.textBaseline = 'alphabetic';
  c.fillText(title, 118, 136);
  c.fillStyle = c.strokeStyle = '#3A4048'; c.lineWidth = 1.2; c.font = '400 68px Caveat, "Segoe Print", cursive';
  let y = 252; for (const line of poem) for (const l of wrap(c, line, W - 170)) { c.fillText(l, 118, y); c.strokeText(l, 118, y); y += 98; }
  c.restore();
  return {col};
}

// The five signs carved over the inner door, and the mask that lets them glow once the crew can read them.
export function paintLintel({glyphs, row, img}, wm, hm) {
  const W = 1360, H = Math.round(W * hm / wm), col = canvas(W, H), hgt = canvas(W >> 1, H >> 1), glow = canvas(W, H), c = ctx2d(col), g = ctx2d(hgt, true), l = glow.getContext('2d');
  marbleFill(c, W, H, img, 0.3, 0.4, 1.7); c.fillStyle = 'rgba(236, 238, 234, 0.25)'; c.fillRect(0, 0, W, H);
  g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, W >> 1, H >> 1); l.fillStyle = '#000'; l.fillRect(0, 0, W, H);
  const k = (0.23 / 26) * (W / wm), gap = 0.075 * (W / wm), n = row.length, rowW = n * 20 * k + (n - 1) * gap, y0 = (H - 26 * k) / 2;
  [...row].forEach((sid, i) => {
    const paths = glyphPaths(glyphs, sid), x0 = (W - rowW) / 2 + i * (20 * k + gap);
    for (const x of [c, g, l]) x.lineCap = x.lineJoin = 'round';
    c.strokeStyle = 'rgba(255, 255, 255, 0.55)'; c.lineWidth = 2.4 * k; c.save(); c.translate(k * 0.35, k * 0.45); strokeGlyph(c, paths, x0, y0, k); c.restore();
    c.strokeStyle = 'rgba(40, 46, 60, 0.92)'; c.lineWidth = 2 * k; strokeGlyph(c, paths, x0, y0, k);
    g.strokeStyle = '#000'; g.lineWidth = k; strokeGlyph(g, paths, x0 / 2, y0 / 2, k / 2);
    l.strokeStyle = '#fff'; l.lineWidth = 1.7 * k; strokeGlyph(l, paths, x0, y0, k);
  });
  c.strokeStyle = 'rgba(60, 66, 72, 0.4)'; c.lineWidth = 8; c.strokeRect(14, 14, W - 28, H - 28);
  blurHeight(hgt, 2);
  return {col, nrm: normalFromHeight(hgt, 7), glow};
}

// The archive terminal's screen: its name, its plate and the request it waits for, drawn as the page draws it.
// The terminal's screen in each state of the hall's story: asleep it asks for the walls' two words; awake it shows its
// two ways to search, with Grover's machine locked; unlocked, it lists the inscriptions Grover's machine has and lacks.
export function paintScreen(spec, mode = 'asleep') {
  const W = 1280, H = 800, col = canvas(W, H), c = col.getContext('2d'), F = '"Commissioner", "Gill Sans", sans-serif';
  const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#24384A'); bg.addColorStop(1, '#172532');
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,0.03)'; for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 1);
  c.textBaseline = 'alphabetic';
  c.fillStyle = '#E4EBEE'; c.font = `600 66px ${F}`; c.fillText(spec.title, 70, 124);
  const box = (x, y, w, h, line) => { c.fillStyle = 'rgba(10, 18, 26, 0.55)'; c.fillRect(x, y, w, h); c.strokeStyle = line; c.lineWidth = 4; c.strokeRect(x + 2, y + 2, w - 4, h - 4); };
  const lock = (x, y, k, colr) => { c.strokeStyle = colr; c.fillStyle = colr; c.lineWidth = 7 * k; c.beginPath(); c.arc(x, y - 14 * k, 15 * k, Math.PI, 0); c.stroke(); c.fillRect(x - 22 * k, y - 14 * k, 44 * k, 34 * k); };
  if (mode === 'asleep') {
    c.fillStyle = '#A6D8CB'; c.font = `500 40px ${F}`;
    wrap(c, spec.prompt, W - 140).forEach((l, i) => c.fillText(l, 70, 208 + i * 52));
    c.font = `600 38px ${F}`;
    [[spec.walls[0], 70], [spec.walls[1], 690]].forEach(([t, x]) => { c.fillStyle = '#C9D3DA'; c.fillText(t, x, 372); box(x, 396, 520, 104, 'rgba(201, 211, 218, 0.45)'); });
    c.fillStyle = '#7F95A3'; c.font = `500 34px ${F}`; c.fillText(spec.asleep, 70, 640);
    c.fillStyle = '#7F95A3'; c.beginPath(); c.arc(W - 96, 630, 12, 0, Math.PI * 2); c.fill();
    return {col};
  }
  if (mode === 'needs' || mode === 'full') {
    // Grover's machine, unlocked, and the four inscriptions it works from, one to a line: a missing one is a line left open
    c.fillStyle = '#C9D3DA'; c.font = `500 40px ${F}`; c.fillText(spec.needs, 70, 206);
    spec.rows.forEach((name, i) => {
      const y = 262 + i * 122, held = i < 2 || mode === 'full', signs = spec.signs[i], k = 2.5, x0 = 380, mid = y + 61;
      c.fillStyle = 'rgba(201, 211, 218, 0.16)'; c.fillRect(70, y, W - 140, 2);
      c.textBaseline = 'middle';
      c.fillStyle = held ? '#EEF0EC' : '#B4C0C8'; c.font = `600 44px ${F}`; c.fillText(name, 70, mid + 2);
      c.lineCap = c.lineJoin = 'round';
      if (held) { c.strokeStyle = '#D9E9E3'; c.lineWidth = 2 * k; [...signs].forEach((sid, j) => strokeGlyph(c, glyphPaths(spec.glyphs, sid), x0 + j * 84, mid - 13 * k, k)); }
      else { c.strokeStyle = 'rgba(180, 192, 200, 0.55)'; c.lineWidth = 4; for (let j = 0; j < signs.length; j++) { c.beginPath(); c.moveTo(x0 + j * 84, mid + 26); c.lineTo(x0 + j * 84 + 48, mid + 26); c.stroke(); } }
      c.textAlign = 'right'; c.fillStyle = held ? '#9CCFC0' : '#D9B878'; c.font = `500 38px ${F}`; c.fillText(held ? spec.held : spec.missing, W - 70, mid + 2);
      c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    });
    return {col};
  }
  c.fillStyle = '#A6D8CB'; c.font = `500 40px ${F}`; c.fillText(spec.awake, 70, 208);
  c.fillStyle = '#7FE0C4'; c.beginPath(); c.arc(W - 96, 196, 12, 0, Math.PI * 2); c.fill();
  // the two ways to search, as two large panels
  const panel = (x, title, sub, fill, edge) => { c.fillStyle = fill; c.fillRect(x, 290, 540, 330); c.strokeStyle = edge; c.lineWidth = 3; c.strokeRect(x + 2, 292, 536, 326);
    c.fillStyle = '#EEF0EC'; c.font = `600 44px ${F}`; wrap(c, title, 480).forEach((l, i) => c.fillText(l, x + 34, 372 + i * 54)); c.fillStyle = '#C9D3DA'; c.font = `500 34px ${F}`; c.fillText(sub, x + 34, 580); };
  panel(70, spec.pass, '', '#34495C', 'rgba(201, 211, 218, 0.28)');
  panel(670, spec.grover, spec.locked, '#33393F', 'rgba(201, 211, 218, 0.28)'); lock(1140, 560, 1.4, '#D9B878');
  return {col};
}

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
