// Everything the crew reads as evidence is painted here from the game's own numbers: slate and strip, the meter, the lines on the board, the blind,
// the readings and the window of the box. The same pictures lie on the 3D benches, in the page and on the printed sheets.
// They are painted with what the room is made of: its photographed wood, paper with fibres in it, chalk that breaks on the slate, brass with a
// lit edge, glass and soft light. What never changes in a picture is painted once and kept.
'use strict';
const CHART = (() => {
  const E = ENGINE,
    SAY = CONTENT.painted,
    [LO, HI] = E.RULE,
    CHALK = '#E9EBDF',
    INK = '#231F19',
    PEN = '#26375A',
    rad = a => (a * Math.PI) / 180,
    clamp = x => Math.max(0, Math.min(1, x)),
    smooth = (a, b, x) => {
      const t = clamp((x - a) / (b - a));
      return t * t * (3 - 2 * t);
    };

  // What is printed on the card of bench III and etched in the window of bench IV, only as numbers. The hosted site takes this statement out of the
  // public file and hands it over when the crew has earned it.
  //   card: outlines (w is 0) or strokes. x and w in parts of the width, y in parts of the height
  //   window: arcs. x in parts of the width, y and radius in parts of the height, two angles in degrees, turning backwards or not
  const LETTERS = {
    card: [
      {pts: [[0.056, 0.198], [0.471, 0.199], [0.471, 0.224], [0.413, 0.228], [0.373, 0.235], [0.356, 0.241], [0.343, 0.25], [0.334, 0.267], [0.335, 0.28], [0.413, 0.455], [0.424, 0.469], [0.434, 0.472], [0.654, 0.472], [0.667, 0.467], [0.676, 0.458], [0.746, 0.292], [0.754, 0.269], [0.742, 0.25], [0.714, 0.235], [0.676, 0.227], [0.624, 0.225], [0.622, 0.221], [0.623, 0.199], [0.946, 0.199], [0.948, 0.223], [0.908, 0.229], [0.879, 0.24], [0.849, 0.264], [0.833, 0.292], [0.597, 0.852], [0.602, 0.873], [0.43, 0.873], [0.424, 0.869], [0.166, 0.278], [0.152, 0.26], [0.129, 0.245], [0.09, 0.23], [0.054, 0.225], [0.052, 0.222], [0.052, 0.201]], w: 0},
      {pts: [[0.449, 0.536], [0.532, 0.722], [0.538, 0.726], [0.549, 0.729], [0.557, 0.727], [0.564, 0.721], [0.586, 0.672], [0.642, 0.54], [0.642, 0.527], [0.636, 0.525], [0.458, 0.525], [0.451, 0.527]], w: 0}
    ],
    window: [[0.5, 0.33, 0.165, -28, 90, true], [0.5, 0.67, 0.175, -90, 152, false]]
  };

  // ---------- the painter's box ----------
  const sheet = (w, h) => {
    const el = document.createElement('canvas');
    el.width = Math.round(w);
    el.height = Math.round(h);
    return el;
  };
  // the seeded dice of the 3D picture, so that every picture comes out the same each time
  function dice(seed) {
    let s = seed >>> 0 || 1;
    return () => {
      s ^= s << 13;
      s ^= s >>> 17;
      s ^= s << 5;
      return ((s >>> 0) % 1e6) / 1e6;
    };
  }
  const kept = new Map();
  function once(name, w, h, paint) {
    const k = `${name} ${w} ${h}`;
    if (!kept.has(k)) {
      const el = sheet(w, h);
      paint(el.getContext('2d'), el.width, el.height);
      kept.set(k, el);
    }
    return kept.get(k);
  }
  // the wood and the linen of the room. Until they are there, and in a page without them, plain colours stand in
  const STUFF = {};
  // Made from its bytes and not from an address. When a page that was opened as a file is loaded again, Safari takes a picture with an address for a stranger's
  // and keeps every canvas it was painted on out of the 3D room. The letter behind the blind was gone then
  const picture = async t => createImageBitmap(new Blob([Uint8Array.from(atob(t), c => c.charCodeAt(0))], {type: 'image/webp'}));
  function load() {
    const T = typeof ART_FILES === 'undefined' ? {} : ART_FILES.textures || {};
    return Promise.all(
      ['walnut', 'mahogany', 'linen'].map(
        n =>
          T[n] &&
          picture(T[n]).then(im => {
            STUFF[n] = im;
            kept.clear();
          }).catch(() => {})
      )
    );
  }
  const text = (c, t, x, y, px, o = {}) => {
    c.font = `${o.weight || 600} ${px}px ${o.face || 'Caveat, cursive'}`;
    c.fillStyle = o.colour || CHALK;
    c.textAlign = o.align || 'center';
    c.textBaseline = 'middle';
    c.fillText(t, x, y);
  };
  const PRINT = {face: 'Cardo, serif', colour: INK};
  const line = (c, pts, w, colour) => {
    if (colour) c.strokeStyle = colour;
    c.lineWidth = w;
    c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
    c.stroke();
  };
  // the same line from a hand: it wanders a little and is not equally thick
  function hand(c, pts, w, seed = 1, wander = 1) {
    const r = dice(seed * 991 + 7),
      A = r() * 6,
      B = r() * 6,
      way = [];
    let s = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, ay] = pts[i],
        [bx, by] = pts[i + 1],
        L = Math.hypot(bx - ax, by - ay) || 1,
        n = Math.max(1, Math.round(L / 9));
      for (let j = i ? 1 : 0; j <= n; j++) {
        const off = wander * (Math.sin(s / 41 + A) * 0.9 + Math.sin(s / 13 + B) * 0.35);
        way.push([ax + ((bx - ax) * j) / n - ((by - ay) / L) * off, ay + ((by - ay) * j) / n + ((bx - ax) / L) * off]);
        s += L / n;
      }
    }
    c.lineCap = c.lineJoin = 'round';
    for (let i = 1; i < way.length; i++) {
      c.lineWidth = w * (0.88 + 0.14 * Math.sin(i * 0.31 + A) + 0.1 * r());
      c.beginPath();
      c.moveTo(...way[i - 1]);
      c.lineTo(...way[i]);
      c.stroke();
    }
  }
  const bend = (cx, cy, rx, ry, a, z, n = 60) => Array.from({length: n + 1}, (_, i) => [cx + Math.cos(a + ((z - a) * i) / n) * rx, cy + Math.sin(a + ((z - a) * i) / n) * ry]);
  const lay = (g, stops) => {
    for (const [at, colour] of stops) g.addColorStop(at, colour);
    return g;
  };

  // the dark of a board that has been wiped a hundred times, as on the blackboard of the first Cabinet
  function wiped(c, w, h, ground = '#15201D', seed = 5) {
    const r = dice(seed);
    c.fillStyle = ground;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) {
      const x = r() * w,
        y = r() * h,
        W = (0.05 + r() * 0.19) * w,
        H = (0.025 + r() * 0.08) * h,
        a = r() * 0.05 + 0.02;
      c.save();
      c.translate(x, y);
      c.rotate((r() - 0.5) * 0.5);
      c.fillStyle = lay(c.createLinearGradient(0, -H, 0, H), [[0, 'rgba(205,215,205,0)'], [0.5, `rgba(205,215,205,${a})`], [1, 'rgba(205,215,205,0)']]);
      c.fillRect(-W, -H, W * 2, H * 2);
      c.restore();
    }
  }
  // the rough of the slate. Where it is low the chalk does not reach
  const grit = () =>
    once('grit', 512, 512, (c, w, h) => {
      const r = dice(77),
        im = c.createImageData(w, h),
        n = new Float32Array(w * h).map(() => r());
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = y * w + x,
            q = ((y + 1) % h) * w,
            v = 0.45 * n[i] + 0.55 * ((n[i] + n[y * w + ((x + 1) % w)] + n[q + x] + n[q + ((x + 1) % w)]) / 4);
          im.data[i * 4 + 3] = 255 * 0.92 * smooth(0.5, 0.86, v);
        }
      c.putImageData(im, 0, 0);
    });
  // Chalk: whatever draw() draws is broken by the rough of the slate, and some dust stays round it
  function chalk(c, draw, a = 0.92) {
    const {width: w, height: h} = c.canvas,
      el = sheet(w, h),
      q = el.getContext('2d');
    q.strokeStyle = q.fillStyle = CHALK;
    q.lineCap = q.lineJoin = 'round';
    draw(q);
    q.globalCompositeOperation = 'destination-out';
    q.fillStyle = q.createPattern(grit(), 'repeat');
    q.fillRect(0, 0, w, h);
    c.save();
    c.globalAlpha = 0.05;
    for (const [x, y] of [[-3, 1], [3, 2], [0, 4], [1, -3]]) c.drawImage(el, x, y);
    c.globalAlpha = a;
    c.drawImage(el, 0, 0);
    c.restore();
  }
  // Paper with fibres, a few old stains and a darker edge, in the tones of the pages in the drawers
  function paper(c, x, y, w, h, o = {}) {
    const r = dice(o.seed || 11);
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.fillStyle = o.tone || '#E4DCC4';
    c.fillRect(x, y, w, h);
    for (let i = 0; i < 9; i++) {
      const px = x + r() * w,
        py = y + r() * h,
        R = (0.1 + r() * 0.3) * w;
      c.fillStyle = lay(c.createRadialGradient(px, py, 0, px, py, R), [[0, `rgba(120,84,40,${0.03 + r() * 0.05})`], [1, 'rgba(120,84,40,0)']]);
      c.fillRect(x, y, w, h);
    }
    for (let i = 0; i < (w * h) / 420; i++) {
      c.fillStyle = i % 3 ? `rgba(90,66,36,${r() * 0.07})` : `rgba(255,251,238,${r() * (o.dim ? 0.05 : 0.2)})`;
      c.fillRect(x + r() * w, y + r() * h, 1 + r() * 6, 1);
    }
    c.fillStyle = lay(c.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.34, x + w / 2, y + h / 2, Math.hypot(w, h) * 0.56), [[0, 'rgba(96,62,24,0)'], [1, `rgba(96,62,24,${o.edge ?? 0.3})`]]);
    c.fillRect(x, y, w, h);
    c.restore();
  }
  // A piece of the room's wood. The grain runs across, or up and down with turn. at moves the grain along, so that no two pieces are the same
  function wood(c, x, y, w, h, o = {}) {
    const dark = o.kind === 'mahogany',
      im = STUFF[o.kind || 'walnut'],
      turn = dark ? !o.turn : o.turn,
      s = o.size || 1,
      far = (Math.max(w, h) * 1.5) / s + 1600;
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.fillStyle = dark ? '#4A2114' : '#6E4726';
    c.fillRect(x, y, w, h);
    if (im) {
      c.save();
      c.translate(x - (o.at || 0), y);
      if (turn) c.rotate(Math.PI / 2);
      c.scale(s, s);
      c.fillStyle = c.createPattern(im, 'repeat');
      c.fillRect(-far, -far, far * 2, far * 2);
      c.restore();
    }
    for (const [mode, colour] of [['multiply', o.tint], ['screen', o.lift]]) {
      if (!colour) continue;
      c.globalCompositeOperation = mode;
      c.fillStyle = colour;
      c.fillRect(x, y, w, h);
    }
    c.restore();
  }
  // Brass under one lamp: a dark edge, a bright ridge and a warm body
  const BRASS = [[0, '#3F290E'], [0.12, '#A97C3A'], [0.27, '#F7E1AC'], [0.42, '#CFA45C'], [0.76, '#8A622A'], [1, '#33210A']];
  function brass(c, x, y, w, h, down = h > w) {
    c.fillStyle = lay(down ? c.createLinearGradient(x, 0, x + w, 0) : c.createLinearGradient(0, y, 0, y + h), BRASS);
    c.fillRect(x, y, w, h);
  }
  // four strips of it with mitred corners, round an opening
  function bezel(c, x, y, w, h, t) {
    const X = x - t,
      Y = y - t,
      R = x + w + t,
      B = y + h + t,
      side = (pts, a, b, k) => {
        c.beginPath();
        pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
        c.fillStyle = lay(c.createLinearGradient(...a, ...b), BRASS);
        c.fill();
        c.fillStyle = `rgba(22,11,2,${k})`;
        c.fill();
      };
    side([[X, Y], [R, Y], [x + w, y], [x, y]], [0, Y], [0, y], 0.12);
    side([[X, Y], [x, y], [x, y + h], [X, B]], [X, 0], [x, 0], 0.3);
    side([[R, Y], [R, B], [x + w, y + h], [x + w, y]], [R, 0], [x + w, 0], 0.42);
    side([[X, B], [x, y + h], [x + w, y + h], [R, B]], [0, y + h], [0, B], 0);
  }
  // a round thing of brass or steel with the lamp above it
  const STEEL = ['#F5F3EC', '#B3AFA6', '#5F5C57', '#1D1B19'];
  function ball(c, x, y, r, tones = ['#FFF0C4', '#D9AE63', '#8A622A', '#2E1D08']) {
    c.fillStyle = lay(c.createRadialGradient(x - r * 0.34, y - r * 0.42, r * 0.04, x, y, r * 1.02), [[0, tones[0]], [0.3, tones[1]], [0.74, tones[2]], [1, tones[3]]]);
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  }
  // whatever draw() draws throws a shadow on what is below it
  function above(c, blur, down, draw, a = 0.75) {
    c.save();
    c.shadowColor = `rgba(8,2,0,${a})`;
    c.shadowBlur = blur;
    c.shadowOffsetY = down;
    draw();
    c.restore();
  }
  function screw(c, x, y, r, a = 0.6) {
    above(c, r * 0.7, r * 0.25, () => ball(c, x, y, r), 0.6);
    line(c, [[x - Math.cos(a) * r * 0.66, y - Math.sin(a) * r * 0.66], [x + Math.cos(a) * r * 0.66, y + Math.sin(a) * r * 0.66]], r * 0.24, 'rgba(38,22,6,.85)');
  }
  // the shadow that a frame throws on what lies in it
  function sunk(c, x, y, w, h, t, a = 0.5) {
    for (const [x0, y0, x1, y1, k] of [[0, y, 0, y + t, 1], [x, 0, x + t * 0.8, 0, 0.8], [x + w, 0, x + w - t * 0.5, 0, 0.45], [0, y + h, 0, y + h - t * 0.4, 0.35]]) {
      c.fillStyle = lay(c.createLinearGradient(x0, y0, x1, y1), [[0, `rgba(20,9,0,${a * k})`], [1, 'rgba(20,9,0,0)']]);
      c.fillRect(x, y, w, h);
    }
  }
  // the pane in front: a window of the room in it, very faint, from the upper left
  function pane(c, x, y, w, h, k = 1) {
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    for (const [a, b, s] of [[0.18, 0.39, 0.085], [0.42, 0.47, 0.05]]) {
      c.fillStyle = lay(c.createLinearGradient(0, y, 0, y + h), [[0, `rgba(255,248,232,${s * k})`], [1, 'rgba(255,248,232,0)']]);
      c.beginPath();
      c.moveTo(x + a * w, y);
      c.lineTo(x + b * w, y);
      c.lineTo(x + (b - 0.32) * w, y + h);
      c.lineTo(x + (a - 0.32) * w, y + h);
      c.fill();
    }
    c.restore();
  }
  // light in the dark: a wide faint band, a narrower one and a bright middle
  function ray(c, pts, w, [r, g, b], k) {
    if (k <= 0.003) return;
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const [s, a] of [[9, 0.05], [5, 0.09], [2.4, 0.2], [1, 0.75]]) line(c, pts, w * s, `rgba(${r},${g},${b},${a * k})`);
    c.restore();
  }
  function glowing(c, x, y, r, [R, G, B], k) {
    if (k <= 0.003) return;
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = lay(c.createRadialGradient(x, y, 0, x, y, r), [[0, k], [0.18, k * 0.42], [0.5, k * 0.1], [1, 0]].map(([at, a]) => [at, `rgba(${R},${G},${B},${a})`]));
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  }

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
      k = nm < 372 || nm > 745 ? 0 : clamp(e);
    return [clamp(r) * k, clamp(g) * k, clamp(b) * k];
  }

  // ---------- bench I ----------
  // Her slate: the half circle with the gun at the left, cut where the bench is scratched. The numbers count equal parts
  function slate(el) {
    const c = el.getContext('2d'),
      w = el.width,
      h = el.height,
      R = Math.min(w * 0.44, h * 0.8),
      x0 = w / 2,
      y0 = h * 0.13,
      at = (a, r) => [x0 - Math.cos(rad(a)) * r, y0 + Math.sin(rad(a)) * r];
    wiped(c, w, h, '#1B2325', 9);
    chalk(c, q => {
      hand(q, [at(-0.4, R * 1.02), at(180.3, R * 1.015)], h * 0.0115, 3);
      hand(q, bend(x0, y0, R, R, Math.PI, 0, 80), h * 0.0095, 4, 1.3);
      E.SCRATCHES.forEach((a, i) => hand(q, [[x0, y0], at(a + (i % 2 ? 0.25 : -0.2), R * 1.012)], h * 0.0115, 5 + i));
      let from = 0;
      for (const n of E.PARTS) {
        const a = from + n * 9;
        text(q, n, ...at(a, R * (n === 1 ? 0.8 : 0.66)), h * 0.125, {weight: 700});
        from += n * 18;
      }
      q.beginPath();
      q.arc(x0, y0, h * 0.019, 0, 7);
      q.fill();
      text(q, SAY.gun, x0 - R * 0.86, y0 - h * 0.06, h * 0.085);
    });
    sunk(c, 0, 0, w, h, h * 0.05, 0.4);
  }
  // The strip: what the needle showed at every half degree the cup has passed. On paper from the printer the ground stays white
  function strip(el, d, printed) {
    const c = el.getContext('2d'),
      w = el.width,
      h = el.height,
      x = a => w * 0.03 + (a / 180) * w * 0.94,
      y = v => h * 0.885 - v * h * 0.74;
    c.drawImage(
      once(printed ? 'strip on white' : 'strip', w, h, c => {
        if (printed) {
          c.fillStyle = '#fff';
          c.fillRect(0, 0, w, h);
        } else paper(c, 0, 0, w, h, {tone: '#E9E1CC', seed: 31, edge: 0.2});
        for (let i = 0; i <= 20; i++) line(c, [[x(0), y(i / 20)], [x(180), y(i / 20)]], i % 2 ? 0.6 : 1.1, `rgba(72,112,118,${i % 2 ? 0.2 : 0.34})`);
        for (const a of [0, 180]) line(c, [[x(a), y(1.06)], [x(a), y(0)]], 1.2, 'rgba(72,112,118,.5)');
        c.strokeStyle = '#8E4A24';
        E.SCRATCHES.forEach((a, i) => hand(c, [[x(a), y(1.09)], [x(a), y(0)]], Math.max(1.8, h / 190), 40 + i, 0.5));
        if (printed) return;
        // the holes by which the drum pulls the paper
        for (let q = w * 0.03; q < w * 0.98; q += w * 0.0392)
          for (const p of [h * 0.035, h * 0.965]) {
            for (const [dy, r, colour] of [[1.2, 0.0135, 'rgba(255,251,238,.85)'], [0, 0.0125, '#2B1A10']]) {
              c.fillStyle = colour;
              c.beginPath();
              c.arc(q, p + dy, h * r, 0, 7);
              c.fill();
            }
          }
      }),
      0,
      0
    );
    if (!d) return;
    // ink, with a little of it drawn into the paper
    for (const [wide, colour] of [[3.4, 'rgba(38,55,90,.13)'], [1, PEN]]) {
      c.strokeStyle = colour;
      c.lineWidth = Math.max(1.8, h / 105) * wide;
      c.lineCap = c.lineJoin = 'round';
      c.beginPath();
      let pen = -9;
      d.trace.forEach((v, i) => {
        if (v == null) return;
        if (i - pen > 3) c.moveTo(x(i / 2), y(v / 100)); else c.lineTo(x(i / 2), y(v / 100));
        pen = i;
      });
      c.stroke();
    }
    if (printed) return;
    // the brass foot of the pen shows where the cup stands now
    const px = x(d.angle),
      t = h * 0.02;
    above(c, 5, 2, () => {
      c.fillStyle = lay(c.createLinearGradient(px - t, 0, px + t, 0), BRASS);
      c.beginPath();
      c.moveTo(px, y(0) + h * 0.006);
      for (const [i, j] of [[1, 0.93], [1, 0.985], [-1, 0.985], [-1, 0.93]]) c.lineTo(px + i * t, h * j);
      c.fill();
    }, 0.5);
  }
  // The paper of the meter, from 0 to 100, the same as on the bench
  const DIAL = {w: 1024, h: 736, x: 512, y: 640, r: 470, at: q => rad(-142 + 104 * q)};
  function dial(c) {
    const {x: cx, y: cy, r: R, at} = DIAL;
    paper(c, 0, 0, DIAL.w, DIAL.h, {tone: '#ECE4CD', seed: 11, edge: 0.26});
    c.strokeStyle = INK;
    c.lineCap = 'butt';
    for (const [r, w] of [[R, 6], [R + 14, 2.5]]) {
      c.lineWidth = w;
      c.beginPath();
      c.arc(cx, cy, r, at(0), at(1));
      c.stroke();
    }
    for (let i = 0; i <= 50; i++) {
      const a = at(i / 50),
        L = i % 10 === 0 ? 58 : i % 5 === 0 ? 40 : 24;
      c.lineWidth = i % 10 === 0 ? 7 : i % 5 === 0 ? 5 : 3.5;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      c.lineTo(cx + Math.cos(a) * (R - L), cy + Math.sin(a) * (R - L));
      c.stroke();
      if (i % 10 === 0) text(c, i * 2, cx + Math.cos(a) * (R - 106), cy + Math.sin(a) * (R - 106), 68, {...PRINT, weight: 700});
    }
    text(c, SAY.meter, cx, 420, 42, {...PRINT, weight: 400});
  }
  // The meter seen straight on, in its walnut case behind its glass. v from 0 to 1
  const CASE = {w: 1180, h: 912, x: 78, y: 70};
  function meter(el, v) {
    const c = el.getContext('2d'),
      {x, y} = CASE;
    c.setTransform(el.width / CASE.w, 0, 0, el.height / CASE.h, 0, 0);
    c.drawImage(
      once('meter', CASE.w, CASE.h, (c, w, h) => {
        wood(c, 0, 0, w, h, {size: 1.15, tint: '#E39A6B', lift: '#1B0B02'});
        c.fillStyle = lay(c.createLinearGradient(0, 0, w * 0.3, h), [[0, 'rgba(255,214,150,.26)'], [0.45, 'rgba(255,214,150,0)'], [1, 'rgba(12,4,0,.5)']]);
        c.fillRect(0, 0, w, h);
        // the edge of the case is broken by a small round
        line(c, [[3, h], [3, 3], [w, 3]], 6, 'rgba(255,220,164,.4)');
        line(c, [[w - 3, 0], [w - 3, h - 3], [0, h - 3]], 6, 'rgba(10,3,0,.62)');
        above(c, 26, 0, () => {
          c.fillStyle = '#120A04';
          c.fillRect(x - 24, y - 24, DIAL.w + 48, DIAL.h + 48);
        });
        bezel(c, x - 5, y - 5, DIAL.w + 10, DIAL.h + 10, 20);
        c.fillStyle = '#150B04';
        c.fillRect(x - 5, y - 5, DIAL.w + 10, DIAL.h + 10);
        c.save();
        c.translate(x, y);
        dial(c);
        c.restore();
        sunk(c, x, y, DIAL.w, DIAL.h, 54, 0.62);
        for (const [i, j, a] of [[36, 36, 0.5], [w - 36, 36, 2.1], [36, h - 36, 1.4], [w - 36, h - 36, 0.1]]) screw(c, i, j, 14, a);
        // the maker's plate
        above(c, 8, 3, () => brass(c, w / 2 - 190, h - 63, 380, 42));
        c.fillStyle = 'rgba(222,178,104,.55)';
        c.fillRect(w / 2 - 186, h - 59, 372, 34);
        text(c, SAY.maker, w / 2, h - 39.5, 25, {...PRINT, weight: 700, colour: 'rgba(255,238,196,.5)'});
        text(c, SAY.maker, w / 2, h - 41, 25, {...PRINT, weight: 700, colour: '#2B1B08'});
      }),
      0,
      0
    );
    if (v != null) {
      // the pin sits a little above the middle of the arc, so the needle is aimed at the mark itself
      const a = DIAL.at(clamp(v)),
        cx = x + DIAL.x,
        cy = y + DIAL.y - 24,
        tx = x + DIAL.x + Math.cos(a) * DIAL.r * 0.955,
        ty = y + DIAL.y + Math.sin(a) * DIAL.r * 0.955,
        L = Math.hypot(tx - cx, ty - cy),
        needle = (colour, dx, dy) => {
          c.save();
          c.translate(cx + dx, cy + dy);
          c.rotate(Math.atan2(ty - cy, tx - cx));
          c.fillStyle = colour;
          c.beginPath();
          [[-86, -9], [-34, -9], [-30, -4], [L, -1.8], [L, 1.8], [-30, 4], [-34, 9], [-86, 9]].forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
          c.fill();
          c.restore();
        };
      c.save();
      c.beginPath();
      c.rect(x, y, DIAL.w, DIAL.h);
      c.clip();
      above(c, (9 * el.width) / CASE.w, 0, () => needle('rgba(60,34,8,.3)', 9, 12), 0.5);
      needle('#15110C', 0, 0);
      ball(c, cx, cy, 30);
      c.restore();
    }
    pane(c, x, y, DIAL.w, DIAL.h);
    c.setTransform(1, 0, 0, 1, 0, 0);
  }
  // The bench from above, for a browser without 3D: the scratches in the walnut, the gun, the crystal and the cup on its arm. One unit of the
  // game's distance is 0.19 m, as on the bench in the 3D picture
  const PLAN = {w: 1240, h: 660, x: 712, z: 100, k: 125};
  function plan(el, d) {
    const c = el.getContext('2d'),
      {w, h, x: x0, z: z0, k} = PLAN,
      m = k / 0.19,
      at = (a, r) => [x0 - Math.cos(rad(a)) * r * k, z0 + Math.sin(rad(a)) * r * k],
      f = d.gun ? 0.35 + d.beam / 150 : 0;
    c.setTransform(el.width / w, 0, 0, el.height / h, 0, 0);
    c.drawImage(
      once('bench from above', w, h, c => {
        const edge = z0 + 0.745 * m + 12;
        wood(c, 0, 0, w, h, {size: 0.92, tint: '#E8A071', lift: '#140702'});
        c.fillStyle = lay(c.createRadialGradient(x0 + 40, z0 + 210, 60, x0 + 40, z0 + 210, 820), [[0, 'rgba(255,206,140,.36)'], [0.4, 'rgba(255,190,120,.1)'], [0.75, 'rgba(20,8,0,.34)'], [1, 'rgba(12,4,0,.78)']]);
        c.fillRect(0, 0, w, h);
        // the front edge of the bench, and the dark floor below it
        c.fillStyle = lay(c.createLinearGradient(0, edge - 10, 0, h), [[0, 'rgba(255,214,150,0)'], [0.1, 'rgba(255,214,150,.4)'], [0.17, 'rgba(24,10,2,.55)'], [0.32, 'rgba(12,5,1,.94)'], [1, 'rgba(8,3,1,1)']]);
        c.fillRect(0, edge - 10, w, h - edge + 10);
        // the scratches: a pale groove with a dark side
        for (const a of [0, ...E.SCRATCHES, 180]) {
          const A = at(a, 0.3),
            B = at(a, 3.92);
          c.strokeStyle = 'rgba(28,12,2,.7)';
          hand(c, [[A[0] + 1.4, A[1] + 2.2], [B[0] + 1.4, B[1] + 2.2]], 3.4, 60 + a, 0.35);
          c.strokeStyle = '#E3C48C';
          hand(c, [A, B], 2.8, 60 + a, 0.35);
        }
        // the gun: a steel barrel in brass saddles on a walnut foot, with its glass neck behind
        const X = v => x0 + v * m,
          barrel = (a, b, r, tones) => {
            c.fillStyle = lay(c.createLinearGradient(0, z0 - r * m, 0, z0 + r * m), tones);
            c.fillRect(X(a), z0 - r * m, (b - a) * m, r * 2 * m);
          },
          steel = [[0, '#141311'], [0.14, '#5B5852'], [0.3, '#EDEAE1'], [0.44, '#8D8A82'], [0.8, '#33312D'], [1, '#0C0B0A']];
        above(c, 24, 10, () => {
          c.fillStyle = '#5B3520';
          c.fillRect(X(-1.2), z0 - 0.1 * m, 0.4 * m, 0.2 * m);
        });
        wood(c, X(-1.2), z0 - 0.1 * m, 0.4 * m, 0.2 * m, {size: 0.5, tint: '#D08E63'});
        line(c, [[X(-1.2), z0 - 0.1 * m + 2], [X(-0.8) - 2, z0 - 0.1 * m + 2], [X(-0.8) - 2, z0 + 0.1 * m]], 2.4, 'rgba(255,214,150,.34)');
        above(c, 16, 12, () => barrel(-1.1, -0.85, 0.047, steel));
        barrel(-1.2, -1.14, 0.03, [[0, '#2A1208'], [0.3, '#C98A55'], [0.5, '#6E3F22'], [1, '#1D0C05']]);
        barrel(-1.14, -0.85, 0.047, steel);
        barrel(-0.85, -0.82, 0.034, steel);
        barrel(-0.82, -0.78, 0.02, steel);
        for (const v of [-1.12, -1.08, -0.94, -0.87]) barrel(v, v + 0.014, 0.052, BRASS);
        for (const j of [-0.082, 0.082]) screw(c, X(-0.83), z0 + j * m, 6, j * 9);
        // the crystal's steel foot
        above(c, 16, 6, () => ball(c, x0, z0, 0.052 * m, STEEL));
      }),
      0,
      0
    );
    // the arm turns about the post, and the cup slides on it
    const r = d.reach * k,
      q = 0.03 * m;
    c.save();
    c.translate(x0, z0);
    c.rotate(Math.PI - rad(d.angle));
    above(c, 12, 7, () => brass(c, 0.024 * m, -0.0085 * m, 0.71 * m, 0.017 * m, false));
    for (let i = 0; i < 12; i++) line(c, [[(0.17 + i * 0.047) * m, -4.6], [(0.17 + i * 0.047) * m, i % 3 ? 0 : 3.4]], 1.3, 'rgba(38,20,4,.8)');
    ball(c, 0, 0, 0.026 * m);
    above(c, 18, 9, () => ball(c, r, 0, 0.055 * m, ['#7C746A', '#36312C', '#1A1714', '#070605']), 0.85);
    c.fillStyle = lay(c.createLinearGradient(0, -0.037 * m, 0, 0.037 * m), BRASS);
    c.beginPath();
    c.roundRect(r - 0.036 * m, -0.037 * m, 0.072 * m, 0.074 * m, 4);
    c.fill();
    c.fillStyle = 'rgba(20,8,0,.75)';
    c.beginPath();
    c.ellipse(r - 0.034 * m, 0, 0.007 * m, 0.031 * m, 0, 0, 7);
    c.fill();
    for (const i of [-0.024, 0.026]) line(c, [[r + i * m, -0.037 * m], [r + i * m, 0.037 * m]], 1.6, 'rgba(38,20,4,.5)');
    screw(c, r + 0.004 * m, 0.047 * m, 8.5, d.held ? 0 : 1.3);
    c.restore();
    // the crystal, four faces under the lamp
    for (const [colour, i, j] of [['#F6F5EF', -1, -1], ['#C9C7BF', 1, -1], ['#7D7B75', 1, 1], ['#A9A69E', -1, 1]]) {
      c.fillStyle = colour;
      c.beginPath();
      c.moveTo(x0, z0);
      c.lineTo(x0 + i * q, z0);
      c.lineTo(x0, z0 + j * q);
      c.fill();
    }
    if (f) {
      ray(c, [[x0 - 0.78 * m, z0], [x0 - q * 0.6, z0]], 3.2, [159, 216, 255], f);
      ray(c, [at(d.angle, 0.1), at(d.angle, d.reach - 0.2)], 3.6, [159, 216, 255], f * E.needle(d) * 0.95);
      glowing(c, x0, z0, 62, [150, 208, 255], f * 0.75);
      glowing(c, x0 - 1.17 * m, z0, 40, [255, 160, 84], f * 0.8);
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
  }

  // ---------- bench II ----------
  // The board: a chalk frame, the scale under it, and the lines as wide as the ring makes them. Without h it is empty
  const SHOW = {x: 0.055, w: 0.735, y: 0.14, h: 0.5},
    along = nm => SHOW.x + ((nm - LO) / (HI - LO)) * SHOW.w;
  function light(h, n) {
    const out = new Float32Array(n),
      s = E.blur(h.ring) / 2;
    for (const [nm, k] of E.LINES) {
      const a = k * Math.min(1, 3.4 / (s + 2.2));
      for (let i = 0; i < n; i++) {
        const d = (LO + ((i + 0.5) / n) * (HI - LO) - nm) / s;
        if (d > -5 && d < 5) out[i] += a * Math.exp((-d * d) / 2);
      }
    }
    return out;
  }
  // the lines as light on black, one point high
  function row(p, gain) {
    const n = p.length,
      t = sheet(n, 1),
      c = t.getContext('2d'),
      im = c.createImageData(n, 1);
    for (let i = 0; i < n; i++) {
      const rgb = hue(LO + ((i + 0.5) / n) * (HI - LO)),
        k = 1 - Math.exp(-p[i] * gain),
        white = Math.max(0, k - 0.72) * 0.9;
      for (let j = 0; j < 3; j++) im.data[i * 4 + j] = 255 * clamp(rgb[j] * k + white);
      im.data[i * 4 + 3] = 255;
    }
    c.putImageData(im, 0, 0);
    return t;
  }
  function board(el, h) {
    const c = el.getContext('2d'),
      w = el.width,
      H = el.height,
      x = SHOW.x * w,
      W = SHOW.w * w,
      y = SHOW.y * H,
      hh = SHOW.h * H;
    c.drawImage(once('board, wiped', w, H, (c, w, h) => wiped(c, w, h, '#15201D', 5)), 0, 0);
    if (h && h.coil) {
      // the light on the board: soft at the upper and the lower edge, with a glow round it
      const n = Math.round(W),
        thin = row(light(h, n), 2.1),
        near = sheet(n, hh),
        q = near.getContext('2d'),
        far = sheet(Math.max(8, n / 26), 1),
        p = far.getContext('2d');
      q.imageSmoothingEnabled = false;
      q.drawImage(thin, 0, 0, n, hh);
      q.globalCompositeOperation = 'destination-in';
      q.fillStyle = lay(q.createLinearGradient(0, 0, 0, hh), [[0, 'rgba(0,0,0,.05)'], [0.05, 'rgba(0,0,0,.86)'], [0.14, '#000'], [0.86, '#000'], [0.95, 'rgba(0,0,0,.86)'], [1, 'rgba(0,0,0,.05)']]);
      q.fillRect(0, 0, n, hh);
      p.imageSmoothingQuality = 'high';
      p.drawImage(thin, 0, 0, far.width, 1);
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (const [out, a] of [[0.1, 0.16], [0.045, 0.2], [0.015, 0.2]]) {
        c.globalAlpha = a;
        c.drawImage(far, x, y - out * H, W, hh + 2 * out * H);
      }
      c.globalAlpha = 1;
      c.drawImage(near, x, y, W, hh);
      c.restore();
    }
    c.drawImage(
      once('board, drawn', w, H, (c, w, H) =>
        chalk(c, q => {
          hand(q, [[x, y], [x + W, y]], H * 0.0075, 11);
          hand(q, [[x + W, y - 2], [x + W, y + hh]], H * 0.0075, 12);
          hand(q, [[x - 4, y + hh], [x + W + 5, y + hh]], H * 0.0085, 13);
          hand(q, [[x, y + hh], [x, y - 3]], H * 0.0075, 14);
          for (let nm = LO; nm <= HI; nm += 10) {
            const X = along(nm) * w,
              long = nm % 50 === 0;
            hand(q, [[X, y + hh + H * 0.022], [X, y + hh + H * (long ? 0.09 : 0.055)]], H * (long ? 0.009 : 0.006), nm, 0.6);
            if (long) text(q, nm, X, y + hh + H * 0.158, H * 0.108, {weight: 700});
          }
          text(q, SAY.nm, along(HI) * w + w * 0.031, y + hh + H * 0.158, H * 0.09);
          // whose light it is, and the drop that every line stands for
          const Y = y + hh * 0.47;
          text(q, SAY.ion, w * 0.888, y + hh * 0.02, H * 0.13, {weight: 700});
          hand(q, [[w * 0.913, y - hh * 0.09], [w * 0.927, y - hh * 0.09]], H * 0.008, 23, 0.3);
          hand(q, [[w * 0.92, y - hh * 0.09 - w * 0.007], [w * 0.92, y - hh * 0.09 + w * 0.007]], H * 0.008, 24, 0.3);
          text(q, '?', w * 0.841, Y, H * 0.19, {weight: 700});
          hand(q, [[w * 0.864, Y], [w * 0.921, Y]], H * 0.0095, 21);
          hand(q, [[w * 0.906, Y - H * 0.028], [w * 0.922, Y], [w * 0.905, Y + H * 0.027]], H * 0.0095, 22, 0.4);
          text(q, '4', w * 0.951, Y, H * 0.17, {weight: 700});
          text(q, SAY.level, w * 0.896, y + hh * 0.79, H * 0.098);
        })
      ),
      0,
      0
    );
  }
  // her formula, in chalk for the second board, and in ink for the page
  function formula(el, dark = true) {
    const c = el.getContext('2d'),
      w = el.width,
      h = el.height,
      s = h * (dark ? 0.24 : 0.36),
      y = h * (dark ? 0.4 : 0.5),
      write = (q, colour) => {
        const o = {colour, weight: 700},
          frac = (top, low, small, x) => {
            text(q, top, x, y - s * 0.54, s, o);
            hand(q, [[x - s * 0.44, y + 1], [x + s * 0.44, y - 1]], h * (dark ? 0.013 : 0.014), Math.round(x));
            text(q, low, x, y + s * 0.56, s, o);
            if (!small) return;
            text(q, small, x + s * 0.32, y + s * 0.82, s * 0.45, o);
            text(q, '2', x + s * 0.32, y + s * 0.26, s * 0.45, o);
          };
        q.strokeStyle = colour;
        frac('1', 'λ', '', w * 0.12);
        text(q, '=', w * 0.23, y, s, o);
        text(q, 'A', w * 0.34, y, s * 1.1, o);
        hand(q, bend(w * 0.468, y, s * 0.24, s * 1.12, rad(262), rad(98), 24), h * 0.017, 31, 0.6);
        frac('1', 'n', '1', w * 0.56);
        text(q, '−', w * 0.69, y, s, o);
        frac('1', 'n', '2', w * 0.81);
        hand(q, bend(w * 0.9, y, s * 0.24, s * 1.12, rad(-82), rad(82), 24), h * 0.017, 32, 0.6);
      };
    if (!dark) {
      c.clearRect(0, 0, w, h);
      return write(c, PEN);
    }
    wiped(c, w, h, '#15201D', 17);
    chalk(c, q => {
      write(q, CHALK);
      text(q, SAY.constant, w / 2, h * 0.86, h * 0.13);
    });
  }

  // ---------- bench III ----------
  // The card in the box, behind its blind. k is how far the blind has lifted
  const SLATS = 15;
  function card(el, k) {
    const c = el.getContext('2d'),
      w = el.width,
      h = el.height,
      edge = h - h * clamp(k),
      slat = h / SLATS;
    c.fillStyle = '#1A100A';
    c.fillRect(0, 0, w, h);
    if (k > 0.004) {
      c.drawImage(
        once('card', w, h, (c, w, h) => {
          paper(c, 0, 0, w, h, {tone: '#EBE5D2', seed: 53, edge: 0.26});
          // printed from a wooden block. The ink lies a little unevenly
          const t = sheet(w, h),
            q = t.getContext('2d');
          q.fillStyle = q.strokeStyle = '#1D1A16';
          q.beginPath();
          for (const s of LETTERS.card) if (!s.w) s.pts.forEach(([x, y], i) => (i ? q.lineTo(x * w, y * h) : q.moveTo(x * w, y * h)));
          q.fill('evenodd');
          for (const s of LETTERS.card) if (s.w) line(q, s.pts.map(([x, y]) => [x * w, y * h]), s.w * w);
          q.globalCompositeOperation = 'destination-out';
          q.globalAlpha = 0.1;
          q.fillStyle = q.createPattern(grit(), 'repeat');
          q.fillRect(0, 0, w, h);
          c.drawImage(t, 0, 0);
        }),
        0,
        0
      );
      c.fillStyle = lay(c.createLinearGradient(0, edge, 0, edge + h * 0.12), [[0, 'rgba(20,9,0,.6)'], [1, 'rgba(20,9,0,0)']]);
      c.fillRect(0, edge, w, h * 0.12);
    }
    if (edge > 1) {
      // the blind: thin wooden slats on two cords, with a heavier one at the foot
      c.drawImage(
        once('blind', w, h, (c, w, h) => {
          for (let i = 0; i < SLATS; i++) {
            const y = i * slat;
            wood(c, 0, y, w, slat, {size: 0.42, at: i * 97, tint: '#F2C48C', lift: '#4A3318'});
            c.fillStyle = lay(c.createLinearGradient(0, y, 0, y + slat), [[0, 'rgba(12,5,0,.75)'], [0.1, 'rgba(40,22,4,.3)'], [0.34, 'rgba(255,232,184,.32)'], [0.6, 'rgba(120,74,24,.05)'], [0.9, 'rgba(24,11,1,.55)'], [1, 'rgba(8,3,0,.92)']]);
            c.fillRect(0, y, w, slat);
            for (const x of [0.2, 0.8]) {
              line(c, [[w * x + 1.6, y - 1], [w * x + 1.6, y + slat + 1]], 4, 'rgba(18,8,0,.5)');
              line(c, [[w * x, y + 1.5], [w * x, y + slat - 1.5]], 2.6, '#CDB98B');
            }
          }
        }),
        0,
        h - edge,
        w,
        edge,
        0,
        0,
        w,
        edge
      );
      const y = edge - slat * 0.62;
      wood(c, 0, y, w, slat * 0.8, {kind: 'mahogany', size: 0.5, tint: '#E9A77C'});
      c.fillStyle = lay(c.createLinearGradient(0, y, 0, y + slat * 0.8), [[0, 'rgba(10,4,0,.6)'], [0.3, 'rgba(255,214,160,.34)'], [0.7, 'rgba(30,12,2,.2)'], [1, 'rgba(6,2,0,.85)']]);
      c.fillRect(0, y, w, slat * 0.8);
      for (const x of [0.2, 0.8]) ball(c, w * x, y + slat * 0.4, slat * 0.2);
    }
    sunk(c, 0, 0, w, h, h * 0.07, 0.6);
  }
  // how bright the band on the rail is, for each of the three lights
  const glow = p => clamp((p.lamp ? 0.6 : 0) + (p.candle ? 0.14 : 0) + (p.curtain ? 0.32 : 0));
  // The rail from the front, for a browser without 3D: a white card with the colours on it, and the quartz bulb on its brass rail before it
  const RAIL = {w: 1240, h: 380};
  function rail(el, p) {
    const c = el.getContext('2d'),
      {w, h} = RAIL,
      R = E.RAIL,
      X = x => w * 0.07 + ((x - R.lo) / (R.hi - R.lo)) * w * 0.86,
      [a, z] = [X(R.lo), X(R.hi)],
      k = glow(p),
      bx = X(p.x),
      by = 168;
    c.setTransform(el.width / w, 0, 0, el.height / h, 0, 0);
    c.drawImage(
      once('rail', w, h, c => {
        wood(c, 0, 0, w, 286, {kind: 'mahogany', size: 0.8, tint: '#7A4A36'});
        c.fillStyle = lay(c.createLinearGradient(0, 0, 0, 286), [[0, 'rgba(8,3,1,.82)'], [0.7, 'rgba(8,3,1,.4)'], [1, 'rgba(8,3,1,.7)']]);
        c.fillRect(0, 0, w, 286);
        wood(c, 0, 268, w, h - 268, {size: 0.62, tint: '#E8A071', lift: '#140702'});
        c.fillStyle = lay(c.createLinearGradient(0, 268, 0, h), [[0, 'rgba(10,4,0,.72)'], [0.16, 'rgba(255,206,140,.12)'], [0.62, 'rgba(255,206,140,.2)'], [1, 'rgba(14,6,0,.62)']]);
        c.fillRect(0, 268, w, h - 268);
        // the white card in its walnut frame
        above(c, 26, 12, () => {
          c.fillStyle = '#3B2214';
          c.fillRect(a - 36, 34, z - a + 72, 218);
        });
        wood(c, a - 36, 34, z - a + 72, 218, {size: 0.5, tint: '#C98A62'});
        line(c, [[a - 34, 250], [a - 34, 36], [z + 34, 36]], 3, 'rgba(255,214,150,.3)');
        paper(c, a - 18, 52, z - a + 36, 182, {tone: '#4A4338', seed: 61, edge: 0.5, dim: true});
        sunk(c, a - 18, 52, z - a + 36, 182, 26, 0.7);
        // the rail on its feet
        for (const q of [0.06, 0.5, 0.94]) {
          const x = a + (z - a) * q;
          c.fillStyle = 'rgba(6,2,0,.45)';
          c.beginPath();
          c.ellipse(x, 337, 44, 9, 0, 0, 7);
          c.fill();
          wood(c, x - 26, 300, 52, 36, {size: 0.5, tint: '#A56A46'});
          line(c, [[x - 26, 301], [x + 26, 301]], 2, 'rgba(255,214,150,.26)');
        }
        above(c, 10, 7, () => brass(c, a - 24, 284, z - a + 48, 20));
        for (let i = 0; i <= 52; i++) line(c, [[X(R.lo + i * 0.1), 292], [X(R.lo + i * 0.1), i % 5 ? 298 : 303]], i % 5 ? 1 : 1.7, 'rgba(36,18,2,.85)');
        for (const x of [a - 14, z + 14]) screw(c, x, 294, 6, x);
      }),
      0,
      0
    );
    if (k > 0) {
      // the colours, soft at the edges, and what they throw on the rail and the table
      const band = once('colours', 860, 160, c => {
        for (let i = 0; i < 860; i++) {
          c.fillStyle = `rgb(${hue(E.colour(R.lo + ((i + 0.5) / 860) * (R.hi - R.lo))).map(q => 255 * q)})`;
          c.fillRect(i, 0, 1, 160);
        }
        c.globalCompositeOperation = 'destination-in';
        c.fillStyle = lay(c.createLinearGradient(0, 0, 0, 160), [[0, 'rgba(0,0,0,0)'], [0.1, 'rgba(0,0,0,.1)'], [0.28, 'rgba(0,0,0,.72)'], [0.42, '#000'], [0.58, '#000'], [0.72, 'rgba(0,0,0,.72)'], [0.9, 'rgba(0,0,0,.1)'], [1, 'rgba(0,0,0,0)']]);
        c.fillRect(0, 0, 860, 160);
      });
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (const [y0, y1, q] of [[54, 232, 0.26], [72, 214, 0.95], [282, 302, 0.16], [300, 376, 0.07]]) {
        c.globalAlpha = q * Math.min(1, k * 1.45);
        c.drawImage(band, a, y0, z - a, y1 - y0);
      }
      c.restore();
    }
    // the bulb: a brass socket on a dark slide, a bent sheet of metal, and a quartz shell round it
    const [r, g, b] = hue(E.colour(p.x)),
      slide = () => {
        c.beginPath();
        c.roundRect(bx - 42, 268, 84, 24, 5);
        c.fill();
      };
    c.fillStyle = '#17130F';
    above(c, 12, 6, slide, 0.8);
    c.fillStyle = lay(c.createLinearGradient(0, 268, 0, 292), [[0, '#4C453D'], [0.25, '#221D19'], [1, '#0B0908']]);
    slide();
    brass(c, bx - 23, 238, 46, 32, true);
    brass(c, bx - 28, 262, 56, 8, false);
    for (const y of [245, 251, 257]) line(c, [[bx - 23, y], [bx + 23, y]], 1.4, 'rgba(38,20,4,.55)');
    line(c, [[bx - 9, 240], [bx - 12, by + 30]], 2.4, '#8E8A82');
    line(c, [[bx + 11, 240], [bx + 15, by - 4]], 2.4, '#8E8A82');
    c.save();
    c.fillStyle = lay(c.createLinearGradient(bx - 32, 0, bx + 26, 0), [[0, '#4F4D49'], [0.24, '#E9E7DF'], [0.5, '#A5A299'], [0.8, '#5A5853'], [1, '#2C2B29']]);
    c.beginPath();
    c.moveTo(bx - 32, by - 34);
    c.quadraticCurveTo(bx - 6, by - 24, bx + 24, by - 36);
    c.lineTo(bx + 24, by + 34);
    c.quadraticCurveTo(bx - 6, by + 44, bx - 32, by + 34);
    c.fill();
    if (k * Math.max(r, g, b) > 0.02) {
      c.clip();
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = `rgba(${255 * r},${255 * g},${255 * b},${0.75 * k})`;
      c.fillRect(bx - 60, by - 60, 120, 120);
    }
    c.restore();
    const shell = () => {
      c.beginPath();
      c.moveTo(bx - 19, 240);
      c.bezierCurveTo(bx - 24, 214, bx - 60, 206, bx - 60, by);
      c.bezierCurveTo(bx - 60, by - 44, bx - 30, by - 66, bx - 7, by - 70);
      c.quadraticCurveTo(bx - 4, by - 88, bx, by - 88);
      c.quadraticCurveTo(bx + 4, by - 88, bx + 7, by - 70);
      c.bezierCurveTo(bx + 30, by - 66, bx + 60, by - 44, bx + 60, by);
      c.bezierCurveTo(bx + 60, 206, bx + 24, 214, bx + 19, 240);
      c.closePath();
    };
    shell();
    c.fillStyle = lay(c.createRadialGradient(bx - 8, by - 10, 10, bx, by, 78), [[0, 'rgba(214,230,236,.02)'], [0.62, 'rgba(214,230,236,.07)'], [0.8, 'rgba(226,240,246,.24)'], [1, 'rgba(236,246,250,.5)']]);
    c.fill();
    c.strokeStyle = 'rgba(236,244,246,.5)';
    c.lineWidth = 1.8;
    c.stroke();
    c.save();
    c.clip();
    // what the room leaves on the quartz: soft and thin, along the shell
    c.shadowColor = 'rgba(255,250,236,.8)';
    c.shadowBlur = 5;
    for (const [r, from, to, wide, q] of [[49, 152, 214, 3.4, 0.5], [44, 160, 188, 1.6, 0.35], [51, -28, 26, 2, 0.26], [47, 292, 312, 2.6, 0.4]]) line(c, bend(bx, by, r, r * 1.06, rad(from), rad(to), 20), wide, `rgba(255,252,242,${q})`);
    c.restore();
    c.setTransform(1, 0, 0, 1, 0, 0);
  }

  // ---------- bench IV ----------
  // The window on top of the box, etched like the one on the second bench of the first Cabinet. Dark, it is only dark glass
  function window4(el, on) {
    const c = el.getContext('2d'),
      w = el.width,
      h = el.height,
      u = w / 256;
    c.fillStyle = '#060504';
    c.fillRect(0, 0, w, h);
    if (on) {
      c.fillStyle = lay(c.createRadialGradient(w / 2, h * 0.52, 0, w / 2, h * 0.52, w * 0.82), [[0, 'rgba(255,176,78,.5)'], [0.5, 'rgba(214,122,34,.3)'], [1, 'rgba(120,56,8,.08)']]);
      c.fillRect(0, 0, w, h);
      // the ground glass
      const r = dice(19);
      for (let i = 0; i < 900; i++) {
        c.fillStyle = `rgba(255,226,170,${r() * 0.055})`;
        c.fillRect(r() * w, r() * h, 1 + r() * 3 * u, 1);
      }
      const letter = () => {
        c.beginPath();
        for (const [x, y, r, a, z, back] of LETTERS.window) c.arc(x * w, y * h, r * h, rad(a), rad(z), back);
        c.stroke();
      };
      c.lineCap = 'round';
      c.save();
      c.strokeStyle = 'rgba(255,214,150,.95)';
      c.shadowColor = 'rgba(255,186,96,.95)';
      c.shadowBlur = 26 * u;
      c.lineWidth = 25 * u;
      letter();
      c.shadowBlur = 9 * u;
      letter();
      c.restore();
      c.strokeStyle = 'rgba(255,246,222,.92)';
      c.lineWidth = 13 * u;
      letter();
    }
    pane(c, 0, 0, w, h, on ? 0.7 : 1.1);
    sunk(c, 0, 0, w, h, h * 0.08, 0.8);
  }
  // Where the light lands on the box: rings of different strength from the middle outwards, each a millimetre wide
  const WIDE = 38;
  function ring(rays) {
    const out = new Float32Array(WIDE);
    if (!rays) return out;
    let all = 0;
    for (const r of rays) {
      all += r.w;
      if (r.hit !== null) out[Math.min(WIDE - 1, Math.floor(r.hit * E.FRAME.MM))] += r.w;
    }
    return out.map((v, i) => v / all / (i + 0.5));
  }
  // The side of the box: a wooden disc with a round slot in it between two brass rings, and the light that lies on it
  function face(el, rays) {
    const c = el.getContext('2d'),
      w = el.width,
      m = w / 2,
      k = m / WIDE,
      v = ring(rays),
      {lo, hi} = E.SLOT,
      band = (a, b, fill) => {
        c.fillStyle = fill;
        c.beginPath();
        c.arc(m, m, b * k, 0, Math.PI * 2);
        c.moveTo(m + a * k, m);
        c.arc(m, m, a * k, 0, Math.PI * 2, true);
        c.fill();
      };
    c.drawImage(
      once('side of the box', w, w, c => {
        wood(c, 0, 0, w, w, {size: 0.72, tint: '#9A5F3E'});
        c.fillStyle = lay(c.createRadialGradient(m * 0.72, m * 0.6, m * 0.1, m, m, m * 1.05), [[0, 'rgba(255,206,140,.14)'], [0.5, 'rgba(20,8,0,.3)'], [1, 'rgba(6,2,0,.78)']]);
        c.fillRect(0, 0, w, w);
      }),
      0,
      0
    );
    // the slot is a gap into the dark box
    band(lo, hi, lay(c.createLinearGradient(0, m - hi * k, 0, m + hi * k), [[0, '#020101'], [0.75, '#0A0604'], [1, '#1A0F08']]));
    if (rays) {
      const g = c.createRadialGradient(m, m, 0, m, m, m);
      for (let i = 0; i < WIDE; i++) {
        // a little of the light of the rings on both sides, so that it is soft
        const q = (v[Math.max(0, i - 1)] + 2 * v[i] + v[Math.min(WIDE - 1, i + 1)]) / 4,
          s = 1 - Math.exp(-q * 460);
        g.addColorStop((i + 0.5) / WIDE, `rgba(255,${Math.round(172 + 52 * s)},${Math.round(74 + 96 * s * s)},${s})`);
      }
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = g;
      c.fillRect(0, 0, w, w);
      c.restore();
    }
    // the brass on both edges of the slot
    for (const r of [lo, hi]) {
      c.lineWidth = k * 1.1;
      c.strokeStyle = 'rgba(10,4,0,.7)';
      c.beginPath();
      c.arc(m, m + k * 0.35, r * k, 0, 7);
      c.stroke();
      c.lineWidth = k * 0.86;
      c.strokeStyle = lay(c.createLinearGradient(m - r * k * 0.7, m - r * k * 0.7, m + r * k * 0.7, m + r * k * 0.7), [[0, '#FBE8B8'], [0.25, '#C89C54'], [0.55, '#7A5424'], [0.8, '#D9B06A'], [1, '#8A622A']]);
      c.beginPath();
      c.arc(m, m, r * k, 0, 7);
      c.stroke();
    }
    for (let i = 0; i < 4; i++) screw(c, m + Math.cos(rad(45 + i * 90)) * k * 20, m + Math.sin(rad(45 + i * 90)) * k * 20, k * 1.05, i);
  }
  // The label in the lantern on the next morning, thrown on the cloth: ring, words and name in warm light, the linen showing through
  function cloth(el, words, name, k = 1) {
    const c = el.getContext('2d'),
      w = el.width,
      h = el.height;
    c.drawImage(
      once(k ? 'cloth, lit' : 'cloth', w, h, (c, w, h) => {
        c.fillStyle = '#B9B3A2';
        c.fillRect(0, 0, w, h);
        if (STUFF.linen) {
          c.save();
          c.globalCompositeOperation = 'multiply';
          c.fillStyle = c.createPattern(STUFF.linen, 'repeat');
          c.fillRect(0, 0, w, h);
          c.restore();
        }
        // it hangs from a rod and has a few soft folds
        const r = dice(71);
        for (let i = 0; i < 9; i++) {
          const x = r() * w,
            q = 30 + r() * 90,
            a = 0.04 + r() * 0.05;
          c.fillStyle = lay(c.createLinearGradient(x - q, 0, x + q, 0), [[0, 'rgba(40,28,10,0)'], [0.42, `rgba(40,28,10,${a})`], [0.58, `rgba(255,250,236,${a})`], [1, 'rgba(255,250,236,0)']]);
          c.fillRect(x - q, 0, q * 2, h);
        }
        if (!k) return;
        // the lantern: a pool of light with a soft edge, darker outside
        c.globalCompositeOperation = 'multiply';
        c.fillStyle = lay(c.createRadialGradient(w / 2, h / 2, h * 0.1, w / 2, h / 2, w * 0.62), [[0, '#C4A878'], [0.62, '#8D7146'], [0.86, '#4C3A20'], [1, '#2C2010']]);
        c.fillRect(0, 0, w, h);
      }),
      0,
      0
    );
    if (!k) return;
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = lay(c.createRadialGradient(w / 2, h * 0.36, h * 0.03, w / 2, h * 0.36, h * 0.5), [[0, 'rgba(255,214,140,.05)'], [0.42, 'rgba(255,214,140,.16)'], [0.5, 'rgba(255,220,150,.42)'], [0.6, 'rgba(255,206,130,.16)'], [1, 'rgba(255,200,120,0)']]);
    c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,240,206,.85)';
    c.shadowColor = '#FFD48A';
    c.shadowBlur = h * 0.05;
    c.lineWidth = h * 0.02;
    c.beginPath();
    c.arc(w / 2, h * 0.36, h * 0.25, 0, 7);
    c.stroke();
    c.restore();
    c.save();
    c.shadowColor = 'rgba(255,214,140,.85)';
    c.shadowBlur = h * 0.022;
    text(c, words, w / 2, h * 0.73, h * 0.075, {...PRINT, weight: 400, colour: '#FFF1D2'});
    text(c, name, w / 2, h * 0.86, h * 0.135, {...PRINT, weight: 700, colour: '#FFF8E6'});
    c.restore();
  }
  // What stands on a wheel. In the stills the wheels are blank, and the page writes on them what the crew has set. The marks are painted on a
  // flat strip, the next one above and the last one below, and the strip is then bent row by row round the drum
  function wheel(c, kind, faces, at, w, h) {
    const R = h * 0.92, cell = Math.ceil(R * 0.6283), n = faces.length, ink = kind === 'letter' ? 'rgba(240,231,206,.95)' : 'rgba(45,35,21,.88)', flat = sheet(w, cell * 3), q = flat.getContext('2d');
    [1, 0, -1].forEach((by, i) => text(q, faces[(at + by + n) % n], w * 0.49, cell * (i + 0.55), cell * (kind === 'letter' ? 0.74 : 0.8), {face: 'Cardo, serif', weight: 700, colour: ink}));
    c.clearRect(0, 0, w, h);
    for (let y = 0; y < h; y++) {
      const s = (y + 0.5 - h / 2) / R, from = cell * 1.5 + Math.asin(s) * R;
      c.drawImage(flat, 0, from - 0.5, w, 1 / Math.sqrt(1 - s * s), 0, y, w, 1);
    }
  }
  return {LO, HI, SHOW, INK, PEN, along, hue, load, sheet, once, dice, lay, paper, wood, brass, ball, above, sunk, hand, line, text, glowing, slate, strip, meter, CASE, plan, light, board, formula, card, glow, rail, window4, ring, face, cloth, wheel};
})();
