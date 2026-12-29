// The drawing frame of bench IV. The crew draws a slice through a glass above the middle line, and the half below is its mirror.
// The frame only draws and edits. When the glass has changed it calls o.changed(shapes), and the game keeps the state.
//   Mouse or finger: click to set corners, click the first one to close, drag a corner, click an edge to add one.
//   Keys: space picks the next corner, arrows move it by one millimetre (with Shift by a fifth), Tab leaves the frame, Enter closes the piece or lights the
//   lantern, Backspace takes back a corner, Escape gives up the piece that is being drawn.
'use strict';
const FRAME = (() => {
  const E = ENGINE,
    F = E.FRAME,
    // ink for the glass, a rust pencil for what is wrong, a soft pencil for the piece that is being drawn
    INK = {words: '#2B3140', edge: '#26375A', wash: 'rgba(92,136,150,.3)', bad: '#8E3420', badWash: 'rgba(142,52,32,.15)', pen: '#37363B', mark: '#A8621C'};
  // the slot in the side of the box, the wood beside it, and whether a ray finds it
  const [LO, HI] = [E.SLOT.lo / F.MM, E.SLOT.hi / F.MM],
    WOOD = [[-LO, LO], [HI, F.AXIS + 4], [-F.AXIS - 4, -HI]],
    into = r => r.hit !== null && r.hit >= LO && r.hit <= HI;
  const copy = x => JSON.parse(JSON.stringify(x)),
    y = u => F.AXIS - u,
    far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  class Frame {
    constructor(canvas, o) {
      Object.assign(this, {el: canvas, c: canvas.getContext('2d'), o, shapes: [], pen: null, at: null, over: null, drag: null, chosen: null, steps: o.steps || {past: [], undone: []}, rays: null, front: 0, dusk: 0, bad: {}, note: ''});
      canvas.width = F.W * 2;
      canvas.height = F.H * 2;
      this.c.scale(2, 2);
      this.listen();
    }
    // a glass that comes from the state: at the start, from the best one so far or from the list of corners
    load(shapes, keep) {
      if (keep) this.keep();
      this.shapes = copy(shapes);
      this.pen = this.chosen = this.drag = this.over = null;
      this.out();
      this.check();
      this.draw();
    }
    // the glasses that Undo and Redo can bring back. The page keeps them, so they are still there when the crew returns to the frame
    get past() {
      return this.steps.past;
    }
    get undone() {
      return this.steps.undone;
    }
    get canUndo() {
      return !!this.pen || this.past.length > 0;
    }
    get canRedo() {
      return !this.pen && this.undone.length > 0;
    }
    keep() {
      this.past.push(copy(this.shapes));
      if (this.past.length > 60) this.past.shift();
      this.undone.length = 0;
    }
    check() {
      this.bad = E.faults(this.shapes);
      return Object.values(this.bad)[0] || '';
    }
    changed(quiet) {
      this.shapes = this.shapes.map(E.round);
      this.out();
      this.check();
      this.draw();
      if (quiet) this.o.stale(); else this.o.changed(copy(this.shapes));
    }
    // what the frame has to say. A key of the words in content.js
    word() {
      const f = this.check();
      return this.note || (this.pen ? 'going' : f || (this.shapes.length ? 'ready' : 'empty'));
    }
    tell(note = '') {
      this.note = note;
      this.o.tell(this.word());
    }
    undo() {
      if (this.pen) {
        this.pen.pop();
        if (!this.pen.length) this.pen = null;
        this.draw();
        return this.tell();
      }
      if (!this.past.length) return;
      this.undone.push(copy(this.shapes));
      this.shapes = this.past.pop();
      this.chosen = null;
      this.changed();
      this.tell();
    }
    redo() {
      if (!this.canRedo) return;
      this.past.push(copy(this.shapes));
      this.shapes = this.undone.pop();
      this.chosen = null;
      this.changed();
      this.tell();
    }
    clear() {
      if (!this.shapes.length && !this.pen) return;
      this.keep();
      this.shapes = [];
      this.pen = this.chosen = null;
      this.changed();
      this.tell();
    }
    close() {
      const P = this.pen && E.round(this.pen);
      if (!P) return;
      if (P.length < 3) return this.tell('few');
      if (E.area(P) < F.THIN) return this.tell('thin');
      this.keep();
      this.shapes.push(P);
      this.pen = this.at = null;
      this.changed();
      this.tell();
    }
    takeOut() {
      const q = this.chosen;
      if (!q) return;
      this.keep();
      const P = this.shapes[q.s];
      P.splice(q.i, 1);
      if (P.length < 3) this.shapes.splice(q.s, 1);
      this.chosen = null;
      this.changed();
      this.tell();
    }
    // from corner to corner with the keyboard, through all the pieces
    next(by) {
      const all = this.shapes.flatMap((P, s) => P.map((_, i) => ({s, i})));
      if (!all.length || this.pen) return;
      const at = this.chosen ? all.findIndex(q => q.s === this.chosen.s && q.i === this.chosen.i) : by > 0 ? -1 : 0;
      this.chosen = all[(at + by + all.length) % all.length];
      this.draw();
      this.tell();
    }
    // The lamp over the frame goes down while the lantern burns, and comes up again when it is out
    dim() {
      const goal = () => (this.rays ? 1 : 0);
      if (this.o.calm()) this.dusk = goal();
      if (this.dimming || this.dusk === goal()) return;
      this.dimming = true;
      let t = performance.now();
      const step = now => {
        const dt = Math.max(0, Math.min(0.05, (now - t) / 1000));
        t = now;
        this.dusk += (goal() - this.dusk) * (1 - Math.exp(-dt * (this.rays ? 12 : 9)));
        if (Math.abs(goal() - this.dusk) < 0.01) this.dusk = goal();
        this.dimming = this.dusk !== goal();
        this.draw();
        if (this.dimming) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
    // The rays go across the sheet. done is called when they have arrived, and never when out() came first
    light(rays, ms, done) {
      this.rays = rays;
      this.front = ms ? 0 : 1;
      this.dim();
      const t0 = performance.now(),
        step = () => {
          if (this.rays !== rays) return;
          this.front = ms ? Math.min(1, (performance.now() - t0) / ms) : 1;
          this.draw();
          if (this.front < 1) requestAnimationFrame(step); else done();
        };
      step();
    }
    // the light goes out: the glass has changed, or the crew has walked away
    out() {
      if (!this.rays) return;
      this.rays = null;
      this.dim();
      this.draw();
    }
    // ---------- mouse, finger and keys ----------
    place(e) {
      const b = this.el.getBoundingClientRect(),
        z = getComputedStyle(this.el),
        m = parseFloat(z.borderLeftWidth) + parseFloat(z.paddingLeft), // the sheet lies inside a wooden frame
        x = ((e.clientX - b.left - m) * F.W) / (b.width - 2 * m),
        u = F.AXIS - ((e.clientY - b.top - m) * F.H) / (b.height - 2 * m);
      return [Math.max(F.LEFT, Math.min(F.RIGHT, x)), Math.min(F.TOP, Math.abs(u))];
    }
    snap(p, d = 8) {
      return p[1] < d ? [p[0], 0] : p;
    }
    first(p) {
      return this.pen && this.pen.length >= 3 && far(p, this.pen[0]) < this.reach;
    }
    find(p) {
      const r = this.reach;
      let best = null,
        d = r;
      this.shapes.forEach((P, s) => P.forEach((q, i) => far(p, q) < d && ((d = far(p, q)), (best = {kind: 'corner', s, i}))));
      if (best) return best;
      d = r * 0.7;
      this.shapes.forEach((P, s) =>
        P.forEach((a, i) => {
          const b = P[(i + 1) % P.length],
            ex = b[0] - a[0],
            ey = b[1] - a[1],
            L = ex * ex + ey * ey;
          if (!L) return;
          const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ey) / L)),
            q = [a[0] + ex * t, a[1] + ey * t];
          if (far(p, q) < d) {
            d = far(p, q);
            best = {kind: 'edge', s, i, q};
          }
        })
      );
      return best;
    }
    listen() {
      const el = this.el;
      this.reach = 10;
      el.addEventListener('pointerdown', e => {
        if (e.button || this.o.busy()) return;
        e.preventDefault();
        el.focus({preventScroll: true});
        this.reach = e.pointerType === 'touch' ? 18 : 10;
        const p = this.place(e);
        this.note = '';
        if (this.pen) {
          if (this.first(p) || (this.pen.length >= 3 && far(p, this.pen[this.pen.length - 1]) < 6)) return this.close();
          if (this.pen.length >= E.CORNERS) return this.tell('full');
          this.pen.push(this.snap(p));
          this.draw();
          return this.tell();
        }
        const h = this.find(p);
        if (h) {
          if (h.kind === 'edge' && this.shapes[h.s].length >= E.CORNERS) return this.tell('full');
          this.keep();
          if (h.kind === 'edge') this.shapes[h.s].splice(h.i + 1, 0, h.q.slice());
          this.chosen = {s: h.s, i: h.kind === 'edge' ? h.i + 1 : h.i};
          this.drag = {from: p, moved: h.kind === 'edge'};
          try {
            el.setPointerCapture(e.pointerId);
          } catch {}
          this.draw();
          return this.tell();
        }
        this.chosen = null;
        if (this.shapes.length >= E.PIECES) {
          this.draw();
          return this.tell('full');
        }
        this.pen = [this.snap(p, 16)];
        this.draw();
        this.tell();
      });
      el.addEventListener('pointermove', e => {
        const p = this.place(e);
        if (this.drag) {
          if (!this.drag.moved && far(p, this.drag.from) < 2) return;
          this.drag.moved = true;
          this.shapes[this.chosen.s][this.chosen.i] = this.snap(p);
          this.changed(true);
          return;
        }
        if (e.pointerType === 'touch') return;
        this.at = this.snap(p);
        this.over = this.pen ? null : this.find(p);
        el.style.cursor = this.over ? (this.over.kind === 'corner' ? 'grab' : 'copy') : 'crosshair';
        this.draw();
      });
      const drop = () => {
        if (!this.drag) return;
        const moved = this.drag.moved;
        this.drag = null;
        if (moved) this.changed(); else this.past.pop();
        this.tell();
        this.draw();
      };
      el.addEventListener('pointerup', drop);
      el.addEventListener('pointercancel', drop);
      el.addEventListener('pointerleave', () => {
        this.at = this.over = null;
        this.draw();
      });
      el.addEventListener('contextmenu', e => {
        e.preventDefault();
        if (this.o.busy()) return;
        if (this.pen) return this.undo();
        const h = this.find(this.place(e));
        if (h && h.kind === 'corner') {
          this.chosen = {s: h.s, i: h.i};
          this.takeOut();
        }
      });
      el.addEventListener('keydown', e => {
        const way = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1]}[e.key];
        // while the light runs the glass stays as it is, for the keys as for the mouse
        if (this.o.busy()) {
          if (way || [' ', 'Enter', 'Backspace', 'Delete'].includes(e.key)) e.preventDefault();
          return;
        }
        if (e.key === ' ') {
          e.preventDefault();
          this.next(e.shiftKey ? -1 : 1);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (this.pen) this.close(); else this.o.light();
        } else if (e.key === 'Escape' && this.pen) {
          e.stopPropagation();
          this.pen = null;
          this.draw();
          this.tell();
        } else if (e.key === 'Backspace' || e.key === 'Delete') {
          e.preventDefault();
          if (this.pen) this.undo(); else this.takeOut();
        } else if ((e.key === 'z' || e.key === 'Z') && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          if (e.shiftKey) this.redo(); else this.undo();
        } else if (way && this.shapes.length && !this.pen) {
          e.preventDefault();
          if (!this.chosen) {
            this.chosen = {s: 0, i: 0};
            this.draw();
            return this.tell();
          }
          const p = this.shapes[this.chosen.s][this.chosen.i],
            k = e.shiftKey ? 1 : 5;
          this.keep();
          p[0] = Math.max(F.LEFT, Math.min(F.RIGHT, p[0] + way[0] * k));
          p[1] = Math.max(0, Math.min(F.TOP, p[1] + way[1] * k));
          this.changed();
          this.tell();
        }
      });
    }
    // ---------- drawing ----------
    path(pts, m) {
      const c = this.c;
      c.beginPath();
      pts.forEach((p, i) => (i ? c.lineTo(p[0], y(m * p[1])) : c.moveTo(p[0], y(m * p[1]))));
    }
    // a corner is a brass pin in the paper
    pin(p, r, m = 1) {
      CHART.above(this.c, 5, 2.2, () => CHART.ball(this.c, p[0], y(m * p[1]), r), 0.6);
    }
    circle(p, r, colour, w = 2) {
      const c = this.c;
      c.strokeStyle = colour;
      c.lineWidth = w;
      c.beginPath();
      c.arc(p[0], y(p[1]), r, 0, 7);
      c.stroke();
    }
    // the brass that edges the slot
    edges(c) {
      for (const m of [1, -1]) for (const u of [LO - 3, HI]) CHART.above(c, 4, 1, () => CHART.brass(c, F.BOX - 2, y(m > 0 ? u + 3 : -u), 16, 3.4, false), 0.5);
    }
    // in a narrow window the words are written larger, so that they can still be read
    size() {
      return Math.round(Math.min(34, Math.max(18, 15 / ((this.el.clientWidth || F.W) / F.W))));
    }
    words(c, px, one, two) {
      const W = this.o.words,
        write = (t, x, Y, align, colour) => CHART.text(c, t, x, Y, px, {align, colour, weight: 600});
      write(W.lantern, 15, Math.max(px * 0.55, 13), 'left', one);
      for (const m of [1, -1]) write(W.slot, F.W - 8, y(m * (LO - px * 0.72)), 'right', two);
    }
    // The sheet itself, the same as on the bench: squared paper, the middle line, the edge of the light, the lantern's lens and the side of the box
    sheet() {
      const px = this.size();
      return CHART.once(`sheet ${px}`, F.W * 2, F.H * 2, c => {
        c.scale(2, 2);
        CHART.paper(c, 0, 0, F.W, F.H, {seed: 23, edge: 0.3});
        // one square is five millimetres
        for (let x = 0; x <= F.W; x += 25) CHART.line(c, [[x, 0], [x, F.H]], x % 50 ? 0.4 : 0.7, 'rgba(70,96,128,.3)');
        for (let u = -175; u <= 175; u += 25) CHART.line(c, [[0, y(u)], [F.W, y(u)]], u % 50 ? 0.4 : 0.7, 'rgba(70,96,128,.3)');
        c.lineCap = 'butt';
        const dashed = (u, to, w, colour, dash) => {
          c.setLineDash(dash);
          c.strokeStyle = colour;
          c.lineWidth = w;
          c.beginPath();
          c.moveTo(0, y(u));
          c.lineTo(to, y(u));
          c.stroke();
          c.setLineDash([]);
        };
        dashed(0, F.W, 1.4, '#5B3A22', [14, 4, 3, 4]);
        for (const m of [1, -1]) dashed(m * F.BEAM, F.BOX, 1.1, 'rgba(154,106,44,.75)', [7, 5]);
        // the light comes from the left
        c.strokeStyle = '#9A6A2C';
        [-140, -70, 70, 140].forEach((u, i) => {
          const Y = y(u - Math.sign(u) * 12);
          CHART.hand(c, [[20, Y], [44, Y]], 1.5, 80 + i, 0.4);
          CHART.hand(c, [[38, Y - 4], [45, Y], [38, Y + 4]], 1.5, 90 + i, 0.3);
        });
        // the lens of the lantern in its brass ring
        c.beginPath();
        c.ellipse(0, F.AXIS, 11, F.BEAM, 0, -Math.PI / 2, Math.PI / 2);
        c.fillStyle = CHART.lay(c.createLinearGradient(0, 0, 12, 0), [[0, 'rgba(92,136,150,.5)'], [0.7, 'rgba(196,220,224,.5)'], [1, 'rgba(92,136,150,.6)']]);
        c.fill();
        c.strokeStyle = INK.edge;
        c.lineWidth = 1.2;
        c.stroke();
        for (const m of [1, -1]) CHART.above(c, 4, 1.5, () => CHART.brass(c, 0, y(m * (F.BEAM + 4)) - 5, 9, 10, false), 0.5);
        // the side of the box, cut open: walnut, with the slot between brass edges, and the dark inside behind it
        c.fillStyle = CHART.lay(c.createLinearGradient(F.BOX + 12, 0, F.W, 0), [[0, 'rgba(54,32,16,.62)'], [1, 'rgba(54,32,16,.4)']]);
        c.fillRect(F.BOX + 11, 0, F.W, F.H);
        for (const [from, to] of WOOD) {
          CHART.above(c, 6, 2, () => CHART.wood(c, F.BOX, y(to), 12, y(from) - y(to), {turn: true, size: 0.4, tint: '#F0B083', lift: '#2A1406'}), 0.6);
          CHART.line(c, [[F.BOX + 1, y(to)], [F.BOX + 1, y(from)]], 1.2, 'rgba(255,214,150,.35)');
        }
        this.edges(c);
        this.words(c, px, INK.words, '#F6ECD4');
        // brass pins hold the sheet
        for (const [i, j] of [[F.W - 9, 9], [F.W - 9, F.H - 9], [9, F.H - 9]]) CHART.above(c, 5, 2, () => CHART.ball(c, i, j, 5), 0.6);
      });
    }
    draw() {
      const c = this.c,
        lit = this.rays,
        still = !lit || this.front >= 1;
      c.drawImage(this.sheet(), 0, 0, F.W, F.H);
      this.shapes.forEach((P, s) => {
        const b = this.bad[s];
        for (const m of [1, -1]) {
          this.path(P, m);
          c.closePath();
          c.fillStyle = b ? INK.badWash : INK.wash;
          c.fill();
          // a few strokes across, as glass is drawn
          c.save();
          c.clip();
          c.strokeStyle = b ? 'rgba(142,52,32,.2)' : 'rgba(38,55,90,.16)';
          c.lineWidth = 0.9;
          for (let x = -F.H; x < F.W; x += 34)
            for (const q of [0, 5, 10]) {
              c.beginPath();
              c.moveTo(x + q, F.H);
              c.lineTo(x + q + F.H * 0.62, 0);
              c.stroke();
            }
          c.restore();
          this.path(P, m);
          c.closePath();
          c.lineJoin = 'round';
          c.setLineDash(b ? [6, 4] : []);
          c.strokeStyle = b ? INK.bad : INK.edge;
          c.lineWidth = m > 0 ? 2.2 : 1.5;
          c.stroke();
          c.setLineDash([]);
        }
      });
      if (this.dusk > 0) {
        // the room goes dark round the sheet, and only the edges of the glass still catch some light
        const g = c.createRadialGradient(F.W * 0.45, F.AXIS, 60, F.W * 0.45, F.AXIS, F.W * 0.62);
        CHART.lay(g, [[0, `rgba(24,12,4,${0.8 * this.dusk})`], [1, `rgba(12,5,1,${0.93 * this.dusk})`]]);
        c.fillStyle = g;
        c.fillRect(0, 0, F.W, F.H);
        // the lantern still shows the side of the box, and the slot in it stays dark until light goes through
        c.globalAlpha = 0.66 * this.dusk;
        for (const [from, to] of WOOD) {
          const top = Math.max(0, y(to)),
            h = Math.min(F.H, y(from)) - top;
          c.drawImage(this.sheet(), 2 * F.BOX - 4, 2 * top, 32, 2 * h, F.BOX - 2, top, 16, h);
        }
        c.globalAlpha = 1;
        if (lit) this.shine(lit);
        c.globalAlpha = this.dusk;
        this.edges(c);
        this.words(c, this.size(), '#D9CDB2', '#F6ECD4');
        c.globalAlpha = 1;
        c.strokeStyle = `rgba(206,228,232,${0.85 * this.dusk})`;
        c.fillStyle = `rgba(150,190,205,${0.08 * this.dusk})`;
        c.lineWidth = 1.5;
        for (const P of this.shapes)
          for (const m of [1, -1]) {
            this.path(P, m);
            c.closePath();
            c.fill();
            c.stroke();
          }
      }
      const mark = this.dusk > 0.5 ? '#F0C878' : INK.mark;
      if (still)
        this.shapes.forEach((P, s) =>
          P.forEach((p, i) => {
            const on = this.chosen && this.chosen.s === s && this.chosen.i === i;
            this.pin(p, on ? 5.8 : 4.4);
            if (on) this.circle(p, 10, mark);
          })
        );
      if (this.pen) {
        const live = this.at ? [...this.pen, this.first(this.at) ? this.pen[0] : this.at] : this.pen;
        c.strokeStyle = INK.pen;
        c.lineCap = c.lineJoin = 'round';
        c.lineWidth = 2.1;
        this.path(live, 1);
        c.stroke();
        c.globalAlpha = 0.4;
        c.lineWidth = 1.5;
        this.path(live, -1);
        c.stroke();
        c.globalAlpha = 1;
        this.pen.forEach((p, i) => this.pin(p, i ? 4.4 : 5.4));
        if (this.pen.length >= 3) this.circle(this.pen[0], 10.5, INK.mark, 1.8);
      } else if (this.over && !this.drag && !this.o.busy()) {
        const h = this.over;
        if (h.kind === 'corner') this.circle(this.shapes[h.s][h.i], 9, mark, 1.8);
        else {
          c.globalAlpha = 0.75;
          this.pin(h.q, 4.4);
          c.globalAlpha = 1;
        }
      }
    }
    // The light runs along the paper, brighter where many rays lie together. Whatever finds the slot runs on behind it. The rest ends on the
    // wood and lights it there, so the eye can take a ray that misses and follow it back to the glass
    shine(rays) {
      const c = this.c,
        on = r => {
          const [p, q] = r.pts.slice(-2);
          return into(r) ? [...r.pts, [F.W, q[1] + ((q[1] - p[1]) / (q[0] - p[0])) * (F.W - q[0])]] : r.pts;
        };
      c.save();
      c.beginPath();
      c.rect(0, 0, F.W * this.front, F.H);
      c.clip();
      c.globalCompositeOperation = 'lighter';
      c.lineJoin = 'round';
      // all the rays together make the glow, and a few of them are drawn sharp, so that the eye can follow one
      for (const [w, k, each] of [[7, 0.022, 2], [3, 0.05, 3], [1, 0.62, 9]])
        rays.forEach((r, i) => {
          if ((i >> 1) % each) return;
          c.strokeStyle = r.hit === null ? `rgba(214,86,40,${k * 0.6})` : `rgba(255,194,98,${k})`;
          c.lineWidth = w;
          this.path(on(r), 1);
          c.stroke();
        });
      // it takes the light a moment to cross the wood, and in that moment the slot and the wood beside it grow bright
      const there = Math.max(0, Math.min(1, (F.W * this.front - F.BOX) / (F.W - F.BOX)));
      for (const r of rays)
        if (r.hit !== null && !into(r)) {
          const Y = y(r.pts[r.pts.length - 1][1]);
          c.fillStyle = CHART.lay(c.createRadialGradient(F.BOX + 1, Y, 0, F.BOX + 1, Y, 9), [[0, `rgba(236,138,58,${0.05 * there})`], [1, 'rgba(236,138,58,0)']]);
          c.fillRect(F.BOX - 1, Y - 9, 12, 18);
        }
      c.restore();
      if (!there) return;
      // how much of the light has found the slot
      const all = rays.reduce((s, r) => s + r.w, 0) || 1,
        through = rays.reduce((s, r) => s + (into(r) ? r.w : 0), 0) / all;
      for (const m of [1, -1]) CHART.glowing(c, F.BOX + 14, y((m * (LO + HI)) / 2), 40, [255, 200, 116], Math.min(0.8, through) * there);
    }
  }
  return Frame;
})();
