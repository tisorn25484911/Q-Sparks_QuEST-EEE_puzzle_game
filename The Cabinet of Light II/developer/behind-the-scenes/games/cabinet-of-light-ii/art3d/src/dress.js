// What makes the workshop lived in: an old carpet, stools, a rocking chair, shelves with glass and books, a chest with a microscope, tools on a
// board, crates with rolled drawings, a coat and a hat. Nothing here can be touched and nothing here is a hint.
import * as THREE from 'three';
import {rng, painted, fbm} from './core.js';
import {Kit, stock} from './kit.js';
import {prop, surface} from './models.js';
import {ROOM, PLACES} from './hall.js';
import {aged} from './sheets.js';
import {sundries, book, sheets, weight, skein, jar, rack, pile, rolls} from './things.js';

// an old carpet: deep blue, a red border, a figure of rings in the middle, and a lighter path where people walk
const carpet = () =>
  painted(1024, 1400, c => {
    const w = 1024,
      h = 1400,
      r = rng(33),
      frame = (d, t, colour) => {
        c.strokeStyle = colour;
        c.lineWidth = t;
        c.strokeRect(d, d, w - 2 * d, h - 2 * d);
      };
    c.fillStyle = '#17262b';
    c.fillRect(0, 0, w, h);
    frame(44, 84, '#45181a');
    for (const [d, t] of [[4, 8], [90, 6], [104, 3]]) frame(d, t, '#7d6540');
    frame(128, 26, '#33211a');
    frame(146, 3, '#7d6540');
    c.strokeStyle = 'rgba(140,114,74,0.8)';
    c.lineWidth = 3;
    const star = (x, y, q) => {
      c.beginPath();
      for (let i = 0; i < 9; i++) {
        const a = (i / 8) * 6.283,
          k = i % 2 ? q * 0.52 : q;
        c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k);
      }
      c.stroke();
      c.beginPath();
      c.arc(x, y, q * 0.26, 0, 7);
      c.stroke();
    };
    for (let x = 0; x < 13; x++) for (const y of [44, h - 44]) star(82 + (x * (w - 164)) / 12, y, 26);
    for (let y = 1; y < 17; y++) for (const x of [44, w - 44]) star(x, 44 + (y * (h - 88)) / 17, 26);
    // the field: small stars in rows, and a large figure in the middle
    for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) if (Math.hypot((i - 2.5) * 118, (j - 4) * 128) > 330) star(w / 2 + (i - 2.5) * 118, h / 2 + (j - 4) * 128, 20);
    for (const [q, t, col] of [[300, 10, '#4e2020'], [286, 3, '#86703f'], [214, 16, '#4e2020'], [200, 3, '#86703f'], [96, 3, '#86703f']]) {
      c.strokeStyle = col;
      c.lineWidth = t;
      c.beginPath();
      c.ellipse(w / 2, h / 2, q, q * 1.24, 0, 0, 7);
      c.stroke();
    }
    c.strokeStyle = 'rgba(140,114,74,0.75)';
    c.lineWidth = 3;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * 6.283,
        q = [104, 194, 306, 330];
      c.beginPath();
      c.moveTo(w / 2 + Math.cos(a) * q[0], h / 2 + Math.sin(a) * q[0] * 1.24);
      c.lineTo(w / 2 + Math.cos(a + 0.13) * q[1], h / 2 + Math.sin(a + 0.13) * q[1] * 1.24);
      c.stroke();
      star(w / 2 + Math.cos(a) * 250, h / 2 + Math.sin(a) * 250 * 1.24, 15);
    }
    // knots, wear, dust and the path across. Where most feet have gone, the figure is almost lost and the threads show
    const n = fbm(256, 7, 91, 0.72),
      im = c.getImageData(0, 0, w, h),
      px = im.data;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4,
          q = n[((y >> 2) & 255) * 256 + ((x >> 2) & 255)],
          path = Math.exp(-(((x - w * 0.52 - 60 * Math.sin(y / 260)) / 190) ** 2)),
          worn = Math.max(0, Math.min(0.5, (q - 0.52) * 2 + path * 0.34)),
          knot = 0.8 + 0.2 * ((((x >> 1) + (y >> 1)) & 1) + r() * 0.9),
          pale = [70, 64, 54];
        for (let j = 0; j < 3; j++) px[i + j] = (px[i + j] * (1 - worn) + pale[j] * worn) * knot * (0.86 + 0.28 * q);
      }
    c.putImageData(im, 0, 0);
  });

// a drawing pinned to the wall. what: rings, a section through a lens, or a page of notes
const drawing = (what, seed) =>
  painted(420, 560, c => {
    aged(c, 420, 560, '#cfc4a6', seed, 0.34);
    const r = rng(seed);
    c.strokeStyle = 'rgba(43,49,64,0.8)';
    c.lineWidth = 1.6;
    c.strokeRect(22, 22, 376, 516);
    if (what === 'rings') {
      for (let i = 1; i < 12; i++) {
        c.lineWidth = i % 3 ? 1.2 : 2.6;
        c.beginPath();
        c.arc(210, 230, Math.sqrt(i) * 46, 0, 7);
        c.stroke();
      }
      c.setLineDash([12, 5, 3, 5]);
      c.lineWidth = 1;
      for (const [x, y] of [[180, 0], [0, 180]]) {
        c.beginPath();
        c.moveTo(210 - x, 230 - y);
        c.lineTo(210 + x, 230 + y);
        c.stroke();
      }
      c.setLineDash([]);
    } else if (what === 'lens') {
      for (const y of [150, 330]) {
        c.lineWidth = 2.4;
        c.beginPath();
        c.moveTo(170, y - 86);
        c.quadraticCurveTo(110 + (y > 200 ? 90 : 0), y, 170, y + 86);
        c.lineTo(236, y + 86);
        c.quadraticCurveTo(300, y, 236, y - 86);
        c.closePath();
        c.stroke();
        c.lineWidth = 0.9;
        for (let i = -7; i <= 7; i++) {
          c.beginPath();
          c.moveTo(150, y + i * 12 + 14);
          c.lineTo(262, y + i * 12 - 14);
          c.stroke();
        }
        c.setLineDash([12, 5, 3, 5]);
        c.beginPath();
        c.moveTo(40, y);
        c.lineTo(384, y);
        c.stroke();
        c.setLineDash([]);
      }
    }
    // lines of writing, too small to read
    c.lineWidth = 1.5;
    for (let y = what === 'notes' ? 60 : 462; y < 520; y += 17) {
      c.beginPath();
      let x = 44;
      const end = 250 + r() * 120;
      c.moveTo(x, y);
      while (x < end) {
        x += 3 + r() * 4;
        c.lineTo(x, y - r() * 7 + (r() < 0.12 ? 6 : 0));
        if (r() < 0.14) {
          x += 8;
          c.moveTo(x, y);
        }
      }
      c.stroke();
    }
  });

export function dress(scene) {
  const S = stock(),
    G = sundries(),
    {w: W, n: N} = ROOM,
    g = new THREE.Group(),
    k = new Kit(g),
    out = {g};
  scene.add(g);
  const stand = (name, at, turn, o, then) => {
      const m = prop(name, {shine: 0.55, ...o}, then);
      m.position.set(...at);
      m.rotation.y = turn;
      g.add(m);
      return m;
    },
    // a place on something that stands turned: from its own measure to the room's
    from = (at, turn) => (x, y, z) => [at[0] + x * Math.cos(turn) + z * Math.sin(turn), at[1] + y, at[2] - x * Math.sin(turn) + z * Math.cos(turn)];

  // the carpet between the benches
  const rug = surface('linen', [1, 1], {rough: 0.98, relief: 0.75, shine: 0.16});
  rug.map = carpet();
  rug.normalMap.repeat.set(12, 16);
  const lay = new THREE.Mesh(new THREE.PlaneGeometry(2.95, 4.03), rug);
  lay.rotation.set(-Math.PI / 2, 0, 0.035);
  lay.position.set(0.02, 0.006, 1.35);
  lay.receiveShadow = true;
  g.add(lay);
  for (const s of [-1, 1])
    for (let i = 0; i < 74; i++) {
      const x = -1.46 + i * 0.04,
        z = s * (2.015 + 0.028),
        a = 0.035;
      k.box(0.0085, 0.004, 0.056, G.page, [0.02 + x * Math.cos(a) + z * Math.sin(a), 0.004, 1.35 - x * Math.sin(a) + z * Math.cos(a)], [0, a + Math.sin(i * 12.9) * 0.24, 0], 0.001);
    }

  // a stool half under every bench, never in front of a drawer
  for (const [id, x, z, a] of [['dg', 0.98, 0.42, 0.4], ['helium', 0.92, 0.5, 1.3], ['photo', -0.86, 0.52, 2.1], ['lens', -0.8, 0.46, 0.9]]) {
    const p = PLACES[id];
    stand('stool', from(p.at, p.turn)(x, 0, z), a, {tint: {all: '#b08f74'}});
  }

  // on the left, under the window: a chest of drawers with the microscope, glass in a rack and what she was reading
  const cx = -W + 0.5,
    cz = -1.52,
    on = from([cx, 1.085, cz], Math.PI / 2);
  stand('drawers', [cx, 0, cz], Math.PI / 2, {tint: {all: '#a3806a'}});
  stand('microscope', on(-0.42, 0, 0.02), Math.PI / 2 + 0.5, {shine: 1.1, glass: 0.3});
  rack(k, on(0.05, 0, -0.1), 6, 0.085, Math.PI / 2 + 0.1, 0.034);
  book(k, on(0.52, 0, 0.02), 0.2, 0.045, 0.27, Math.PI / 2 + 0.12, G.leather);
  book(k, on(0.53, 0.045, 0.02), 0.18, 0.035, 0.24, Math.PI / 2 - 0.1, G.cloth);
  stand('spectacles', on(0.52, 0.098, 0.06), 1.9, {shine: 1.2, glass: 0.12});
  jar(k, g, on(-0.68, 0, -0.16), 0.055, 0.15, G.red, 0.5);
  jar(k, g, on(-0.6, 0, -0.27), 0.048, 0.12, G.bare, 0.65);
  sheets(k, on(0.2, 0, 0.2), 6, 0.21, 0.29, 0.5, 8);
  weight(k, on(0.18, 0.009, 0.2), 0.026);

  // on the right, under the slope of the roof: shelves with everything that has no other place
  const sx = W - 0.33,
    sz = -1.42,
    turn = -Math.PI / 2,
    at = from([sx, 0, sz], turn),
    r = rng(77),
    row = (y, x0, x1, tall) => {
      // a row of books, the odd one leaning
      for (let x = x0; x < x1; ) {
        const t = 0.022 + r() * 0.03,
          h = tall * (0.76 + r() * 0.24),
          d = 0.17 + r() * 0.05,
          lean = r() < 0.12 ? 0.12 : 0;
        k.box(t, h, d, [G.leather, G.cloth, G.red, G.card, S.mahogany][Math.floor(r() * 5)], at(x + t / 2, y + h / 2, 0.02), [0, turn, lean * 0.5], 0.003);
        k.box(t * 0.8, h * 0.95, d - 0.008, G.page, at(x + t / 2, y + h / 2 + 0.004, 0.012), [0, turn, lean * 0.5], 0.001);
        for (const q of [0.2, 0.82]) k.box(t * 1.01, 0.004, 0.002, G.seam, at(x + t / 2, y + h * q, 0.02 + d / 2 + 0.0005), [0, turn, 0], 0.0005);
        x += t + 0.003;
      }
    };
  stand('shelves', [sx, 0, sz], turn, {tint: {all: '#9a7a64'}});
  row(1.665, -0.6, 0.06, 0.27);
  row(1.285, 0.1, 0.6, 0.27);
  row(0.965, -0.6, -0.2, 0.24);
  row(0.115, -0.6, 0.1, 0.2);
  rack(k, at(0.36, 1.665, 0.06), 7, 0.1, turn, 0.04);
  rack(k, at(-0.32, 1.285, 0.05), 6, 0.08, turn, 0.038);
  pile(k, at(0.02, 1.285, 0.08), 4, 0.07);
  for (const [x, q, h, f] of [[0.0, 0.055, 0.15, G.red], [0.14, 0.05, 0.17, G.bare], [0.27, 0.055, 0.13, S.dull], [0.41, 0.045, 0.16, G.chalk], [0.53, 0.05, 0.14, G.cloth]]) jar(k, g, at(x, 0.965, 0.05), q, h, f, 0.35 + r() * 0.4);
  rolls(k, at(0.05, 0.675, 0.02), [[-0.35, 0, 0, 0.034, 0.44, 0.1], [-0.27, 0, 0, 0.03, 0.42, -0.06], [-0.31, 0.056, 0, 0.032, 0.43, 0.05], [-0.19, 0, 0, 0.028, 0.44, 0.02], [-0.1, 0, 0, 0.034, 0.4, 0.1]], turn);
  for (const [x, w, h] of [[0.26, 0.34, 0.2], [0.27, 0.3, 0.06]]) k.box(w, h, 0.34, h > 0.1 ? S.walnut : S.mahogany, at(x, 0.675 + (h > 0.1 ? h / 2 : 0.2 + h / 2), 0.02), [0, turn, 0], 0.006);
  for (const [x, y, w, h] of [[-0.42, 0.39, 0.36, 0.2], [0.02, 0.39, 0.42, 0.17], [0.44, 0.39, 0.3, 0.22]]) {
    k.box(w, h, 0.38, S.mahogany, at(x, y + h / 2 + 0.002, 0.02), [0, turn, 0], 0.006);
    k.box(0.09, 0.034, 0.003, G.page, at(x, y + h * 0.62, 0.212), [0, turn, 0], 0.001);
    k.turn([[0, 0], [0.01, 0], [0.007, 0.012], [0.014, 0.02], [0.012, 0.028], [0, 0.03]], S.brass, at(x, y + h * 0.36, 0.212), [0, 0, Math.PI / 2], 20);
  }
  skein(k, at(0.32, 0.115, 0.1), 0.1, S.copper, 12, 4);
  skein(k, at(0.33, 0.14, 0.09), 0.085, S.silk, 10, 6);
  stand('plane', at(-0.38, 2.062, 0.02), turn + 0.4, {});
  jar(k, g, at(0.44, 2.062, 0.0), 0.06, 0.16, G.bare, 0.3);

  // tools on a board, on the wall between the cabinet and the third bench. Under it stand crates with rolled drawings
  const bx = 1.55,
    by = 2.16,
    bz = N + 0.05;
  k.box(0.82, 1.12, 0.024, S.walnut, [bx, by, bz], undefined, 0.004);
  for (const s of [-1, 1]) {
    k.box(0.88, 0.045, 0.034, S.mahogany, [bx, by + s * 0.57, bz + 0.004], undefined, 0.004);
    k.box(0.045, 1.18, 0.034, S.mahogany, [bx + s * 0.425, by, bz + 0.004], undefined, 0.004);
  }
  const hook = (x, y, d = 0.035) => {
    k.rod(0.0032, d, S.brass, [bx + x, by + y, bz + 0.012 + d / 2], [Math.PI / 2, 0, 0], 10);
    k.ball(0.0052, S.brass, [bx + x, by + y, bz + 0.012 + d], 12);
  };
  const hang = (name, at, rot, o) => {
    const m = prop(name, {shine: 0.8, ...o});
    m.position.set(bx + at[0], by + at[1], bz + at[2]);
    m.rotation.set(...rot);
    g.add(m);
  };
  hang('saw', [-0.24, 0.41, 0.04], [Math.PI / 2, 0, 0], {});
  hang('drill', [0.02, 0.23, 0.085], [0, 0.3, 0], {});
  hang('hammer', [0.24, 0.33, 0.04], [0, 0, 0], {});
  for (const [x, y] of [[-0.24, 0.44], [0.02, 0.47], [0.0, 0.38], [0.21, 0.485], [0.27, 0.485]]) hook(x, y);
  // a rail with files and screwdrivers, and three rings of wire
  k.box(0.7, 0.03, 0.05, S.mahogany, [bx, by - 0.2, bz + 0.036], undefined, 0.004);
  for (let i = 0; i < 9; i++) {
    const x = bx - 0.3 + i * 0.075,
      l = 0.12 + ((i * 7) % 5) * 0.016;
    k.turn([[0, 0], [0.0085, 0], [0.0125, 0.012], [0.0125, 0.05], [0.0085, 0.072], [0.0098, 0.086], [0, 0.092]], i % 3 ? S.mahogany : G.bare, [x, by - 0.186, bz + 0.036], undefined, 18);
    k.rod(0.0034, l, S.steel, [x, by - 0.216 - l / 2, bz + 0.036], undefined, 10);
  }
  for (const [x, q, m] of [[-0.24, 0.07, S.copper], [0.0, 0.06, S.silk], [0.23, 0.075, S.wire]]) {
    for (let i = 0; i < 7; i++) k.ring(q * (0.94 + r() * 0.1), 0.0028, m, [bx + x + (r() - 0.5) * 0.008, by - 0.47 - q * 0.0 + (r() - 0.5) * 0.01, bz + 0.024 + i * 0.0036], [0, 0, r() * 6], Math.PI * 2, 40);
    hook(x, -0.47 + q * 0.94, 0.045);
  }
  stand('crate', [1.52, 0, N + 0.36], 0.06, {tint: {all: '#b59a80'}});
  stand('crate', [1.47, 0.345, N + 0.35], -0.09, {tint: {all: '#a88c74'}});
  rolls(k, [1.47, 0.69, N + 0.35], [[-0.1, 0, 0, 0.036, 0.6, 1.48], [-0.02, 0, 0.076, 0.03, 0.56, 1.6], [-0.05, 0.062, 0.036, 0.032, 0.58, 1.52]], 0);

  // Under the slate: a crate with drawings that stand on end
  stand('crate', [-1.62, 0, N + 0.34], 0.12, {tint: {all: '#ab8f76'}});
  book(k, [-1.76, 0.345, N + 0.34], 0.24, 0.05, 0.3, 0.3, G.cloth);
  book(k, [-1.75, 0.395, N + 0.34], 0.22, 0.04, 0.28, 0.12, G.red);
  sheets(k, [-1.42, 0.345, N + 0.36], 14, 0.2, 0.28, -0.1, 41);

  // the rocking chair with a blanket over its back. It looks at the benches
  const rock = new THREE.Group();
  rock.position.set(1.62, -0.1, 3.05);
  rock.rotation.y = -2.5;
  g.add(rock);
  rock.add(prop('rocker', {tint: {all: '#b08a70'}, shine: 0.6}));
  const wool = painted(256, 512, c => {
      const q = rng(19);
      c.fillStyle = '#5d6b62';
      c.fillRect(0, 0, 256, 512);
      for (const [y, h, col] of [[24, 26, '#8a3a2c'], [62, 8, '#c4ae84'], [84, 40, '#26363a'], [388, 40, '#26363a'], [442, 8, '#c4ae84'], [462, 26, '#8a3a2c']]) {
        c.fillStyle = col;
        c.fillRect(0, y, 256, h);
      }
      for (let i = 0; i < 16000; i++) {
        c.fillStyle = `rgba(${i % 2 ? '10,10,8' : '220,205,170'},${q() * 0.13})`;
        c.fillRect(q() * 256, q() * 512, 1 + q() * 2, 1 + q() * 3);
      }
    }),
    drape = new THREE.PlaneGeometry(0.46, 1, 26, 40),
    d = drape.attributes.position;
  for (let i = 0; i < d.count; i++) {
    // it lies over the top of the back: down the front, over the edge, and down behind
    const x = d.getX(i),
      v = 0.5 - d.getY(i),
      s = v * 0.96 - 0.5,
      R = 0.03,
      a = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, s / R)),
      rest = s - a * R,
      fold = 0.009 * Math.sin(x * 27 + rest * 2) * Math.min(1, Math.abs(rest) * 5);
    d.setXYZ(i, x * (1 - 0.06 * Math.abs(rest)) + rest * 0.02, Math.cos(a) * R - Math.abs(rest) * 0.99, -Math.sin(a) * R + (rest > 0 ? -rest * 0.05 : -rest * 0.03) + fold);
  }
  drape.computeVertexNormals();
  const blanket = new THREE.Mesh(drape, new THREE.MeshStandardMaterial({map: wool, bumpMap: wool, bumpScale: 1, roughness: 1, envMapIntensity: 0.14, side: THREE.DoubleSide}));
  blanket.position.set(0, 1.085, -0.245);
  blanket.rotation.x = -0.17;
  blanket.castShadow = blanket.receiveShadow = true;
  rock.add(blanket);

  // A rail with pegs beside the second bench. On it hangs her coat of blue wool, with its collar, two sleeves and a row of buttons
  const px = -4.9,
    py = 1.98,
    pz = N + 0.05,
    wrap = new THREE.Group();
  k.box(0.92, 0.09, 0.024, S.mahogany, [px, py, pz], undefined, 0.006);
  for (const x of [-0.34, -0.02, 0.3]) k.turn([[0, 0], [0.013, 0], [0.01, 0.02], [0.01, 0.05], [0.02, 0.06], [0.018, 0.072], [0, 0.076]], S.brass, [px + x, py, pz + 0.01], [Math.PI / 2 - 0.25, 0, 0], 22);
  wrap.position.set(px - 0.02, py + 0.02, pz + 0.035);
  g.add(wrap);
  // half a tube of cloth, wide at the shoulders and wider at the hem
  const hanging = (tall, wide, deep, u0, u1) => {
    const p = new THREE.PlaneGeometry(1, tall, 64, 36),
      q = p.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const u = u0 + (q.getX(i) + 0.5) * (u1 - u0),
        v = 0.5 - q.getY(i) / tall,
        fold = Math.sin(u * 8 + 1.3 * Math.sin(v * 3)) * (0.006 + 0.022 * v) + Math.sin(u * 19 + v * 4) * 0.007 * v;
      q.setXYZ(i, u * wide(v) + 0.012 * Math.sin(v * 5), -v * tall - 0.1 * Math.abs(u) ** 1.5 * Math.max(0, 1 - v / 0.3), deep * Math.cos((u * Math.PI) / 2) + fold);
    }
    p.computeVertexNormals();
    return p;
  };
  const cloth = (geo, at, turn = 0) => {
    const m = new THREE.Mesh(geo, G.wool);
    m.position.set(...at);
    m.rotation.z = turn;
    m.castShadow = m.receiveShadow = true;
    wrap.add(m);
  };
  const body = v => 0.06 + 0.165 * Math.min(1, (v / 0.14) ** 0.7) + 0.05 * v;
  cloth(hanging(1.14, body, 0.09, -1, 0.06), [0, 0, 0]);
  cloth(hanging(1.14, body, 0.1, -0.06, 1), [0, 0, 0.004]);
  for (const s of [-1, 1]) cloth(hanging(0.66, v => 0.062 - 0.012 * v, 0.055, -1, 1), [s * 0.236, -0.118, 0.02], s * 0.085);
  const trim = new Kit(wrap);
  for (const s of [-1, 1]) trim.bend([[s * 0.075, -0.012, 0.03], [s * 0.098, -0.05, 0.085], [s * 0.066, -0.13, 0.122], [s * 0.014, -0.23, 0.128]], 0.017, G.wool, 26, 10);
  trim.bend([[-0.075, -0.012, 0.03], [-0.05, 0.012, 0.012], [0, 0.02, 0.006], [0.05, 0.012, 0.012], [0.075, -0.012, 0.03]], 0.019, G.wool, 26, 10);
  for (let i = 0; i < 5; i++) trim.turn([[0, 0], [0.0105, 0], [0.012, 0.002], [0.0095, 0.005], [0, 0.0045]], S.ebonite, [0.03, -0.3 - i * 0.125, 0.112 + i * 0.006], [Math.PI / 2, 0, 0], 20);
  trim.done();

  // drawings pinned to the walls
  for (const [what, seed, x, y, z, a, lean, w] of [
    ['rings', 3, 4.72, 2.18, N + 0.012, 0, 0.02, 0.44],
    ['notes', 4, 5.16, 2.02, N + 0.012, 0, -0.03, 0.34],
    ['lens', 6, 5.14, 2.52, N + 0.012, 0, 0.03, 0.34],
    ['lens', 7, W - 0.012, 2.3, 1.75, -Math.PI / 2, 0.02, 0.44],
    ['rings', 8, W - 0.012, 2.24, 2.32, -Math.PI / 2, -0.025, 0.44],
    ['notes', 9, -W + 0.012, 2.26, 1.72, Math.PI / 2, 0.03, 0.4],
    ['rings', 10, -W + 0.012, 2.3, 2.3, Math.PI / 2, -0.02, 0.44]
  ]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 1.333), new THREE.MeshStandardMaterial({map: drawing(what, seed), color: '#c9bfa8', roughness: 0.95, envMapIntensity: 0.2}));
    m.position.set(x, y, z);
    m.rotation.set(0, a, lean, 'YXZ');
    m.receiveShadow = true;
    g.add(m);
    for (const s of [-1, 1]) k.ball(0.0055, S.brass, [x + (a ? 0 : s * w * 0.45), y + w * 0.62 + (s * lean * w) / 2, z + (a ? (a > 0 ? -1 : 1) * s * w * 0.45 : 0)], 10);
  }
  k.done();
  return out;
}
