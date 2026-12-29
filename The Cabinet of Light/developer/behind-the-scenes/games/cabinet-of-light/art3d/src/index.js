// The Cabinet of Light I in 3D. One picture that never leaves the page: the wet street, and behind its door the lecture hall with four benches.
// The page says what the state is (state), where to look (view) and which part of the window is free (room). Everything else happens here.
import * as THREE from 'three';
import {finish, V, clamp01, mix, smooth, soften, pace, toward} from './core.js';
import {settled, whenSettled, contact} from './models.js';
import {redrawPlates} from './kit.js';
import {buildRoom, furnish, ROOM, PLACES, TOP} from './hall.js';
import {Tubes, RACK} from './tubes.js';
import {Filters, RAIL} from './filters.js';
import {Plate} from './plate.js';
import {Slits} from './slits.js';
import {Sheet} from './sheet.js';
import {Cabinet} from './cabinet.js';
import {Outside} from './outside.js';

const DEG = Math.PI / 180,
  quiet = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
class Picture {
  constructor(o) {
    this.on = o.on || {};
    const el = (this.el = document.createElement('canvas'));
    el.setAttribute('aria-hidden', 'true');
    const r = (this.r = new THREE.WebGLRenderer({canvas: el, antialias: false, powerPreference: 'high-performance'}));
    if (!r.capabilities.isWebGL2) throw new Error('WebGL 2 is missing');
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.28;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.shadowMap.autoUpdate = false;
    r.info.autoReset = false;
    this.sharp = this.best = Math.min(devicePixelRatio || 1, 1.5);
    this.tries = 3;
    r.setPixelRatio(this.sharp);
    r.setSize(960, 540, false);
    this.cam = new THREE.PerspectiveCamera(42, 16 / 9, 0.05, 60);
    this.hall = new THREE.Scene();
    this.hall.background = new THREE.Color('#05080a');
    this.pics = o.pictures;
    this.s = o.state;
    this.W = 960;
    this.H = 540;
    this.free = {x: 0, y: 0, w: 960, h: 540};
    this.freeNow = {...this.free};
    this.outer = {...this.free};
    this.outerNow = {...this.free};
    this.slide = null;
    this.shade = 3;
    this.t = 0;
    this.busy = 3;
    this.mouse = {x: 0, y: 0, sx: 0, sy: 0};
    this.dark = 1;
    this.darkTo = 0;
    this.place = 'outside';
    this.name = 'street';
    this.pinned = new Map();
    this.room = buildRoom(this.hall, r);
    this.fur = furnish(this.hall, this.room);
    this.lights();
    this.bench = {
      tubes: new Tubes(this.hall, this.pics.atlas),
      filters: new Filters(this.hall, this.pics.window),
      plate: new Plate(this.hall, o.filters),
      slits: new Slits(this.hall, this.pics.screen)
    };
    for (const [id, x] of [
      ['tubes', 0.02],
      ['filters', -0.42],
      ['plate', 0.0],
      ['slits', -0.3]
    ])
      this.bench[id].drawer(x, o.pages[id]);
    this.cab = new Cabinet(this.hall, this.fur);
    this.out = new Outside(r);
    this.post = finish(r, {bloom: 0.3, radius: 0.5, threshold: 1.3});
    this.post.grade.uniforms.uEdge.value = 0.36;
    this.post.grade.uniforms.uGrain.value = 0.025;
    this.views = {
      hall: {pos: V(0, 2.5, 7.3), tgt: V(0, 1.1, 0), fit: [9.9, 4.4]},
      enter: {pos: V(0, 1.62, 6.9), tgt: V(0, 1.4, -3), fit: [6.2, 3.6]},
      board: {pos: V(-3.0, 1.95, -0.6), tgt: V(-3.75, 2.15, ROOM.n), fit: [4.0, 2.0]}
    };
    for (const [id, b] of Object.entries(this.bench)) {
      this.views[id] = b.views.bench;
      this.views[id + '.close'] = b.views.close;
    }
    for (const [n, v] of Object.entries(this.cab.views)) this.views['cabinet.' + n] = v;
    for (const [n, v] of Object.entries(this.out.views)) this.views['out.' + n] = v;
    this.pose = this.read('out.street');
    this.from = null;
    this.ready = new Promise(whenSettled)
      .then(() => document.fonts.ready)
      .catch(() => {})
      .then(() => this.finishRoom());
    this.pointer();
  }
  lights() {
    const s = this.hall,
      key = (this.key = new THREE.SpotLight('#ffcf94', 135, 16, 1.25, 0.75, 1.9));
    key.position.set(0, 3.55, 0.4);
    key.target.position.set(0, 0, 0.2);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    key.shadow.camera.near = 0.3;
    s.add(key, key.target);
    this.up = new THREE.PointLight('#ffc98a', 15, 12, 1.8);
    this.up.position.set(0, 3.9, 0.4);
    s.add(this.up);
    this.sky = new THREE.HemisphereLight('#8399a6', '#4a3526', 0.4);
    s.add(this.sky);
    this.walls = this.room.lamps.map(l => {
      const p = new THREE.PointLight('#ffb765', 7, 7, 1.9);
      p.position.copy(l.at);
      s.add(p);
      return p;
    });
    const cool = (this.cool = new THREE.PointLight('#7fa6c4', 10, 9, 1.6));
    cool.position.set(5.2, 2.9, 0.2);
    s.add(cool);
    const b = (this.spot = new THREE.SpotLight('#ffdcae', 0, 9, 0.62, 0.85, 1.7));
    b.castShadow = true;
    b.shadow.mapSize.set(2048, 2048);
    b.shadow.bias = -0.0003;
    b.shadow.normalBias = 0.01;
    b.position.set(0, 3.5, 1);
    s.add(b, b.target);
    this.spotAt = {pos: V(0, 3.5, -0.8), tgt: V(0, 1.2, ROOM.n + 0.4), k: 0};
    this.lit = new THREE.PointLight('#ffffff', 0, 2.8, 1.8);
    s.add(this.lit);
  }
  // once every model stands: the cloth is laid, the hall's own light is caught for reflections, and soft shadows go under the things
  async finishRoom() {
    const T0 = performance.now(),
      log = (this.times = []);
    const mark = n => log.push([n, Math.round(performance.now() - T0)]);
    const b = this.bench.slits,
      T = b.t;
    this.hall.updateMatrixWorld(true);
    const P = (x, y, z) => b.g.worldToLocal(T.localToWorld(V(x, y, z))).toArray();
    this.sheet = new Sheet(
      b,
      [
        {ball: [...P(-0.58, 0.335, 0), 0.235]},
        {rod: [P(-0.55, 0.335, 0), P(0.17, 0.335, 0), 0.13]},
        {rod: [P(0.17, 0.4, -0.06), P(0.17, 0.42, 0.06), 0.16]},
        {rod: [P(0.17, 0.335, 0), P(0.88, 0.335, 0), 0.085]},
        {rod: [P(0.052, 0.62, -0.27), P(0.052, 0.62, 0.02), 0.15]},
        {box: [[0.98, 0.09, 0.27], [0.24, 0.1, 0.14], -0.12]}
      ],
      -TOP
    );
    mark('cloth');
    redrawPlates();
    this.room.board.paint(this.s.found);
    const st = this.s;
    for (const k in this.bench)
      for (let i = 0; i < 60; i++) {
        this.bench[k].update(i / 30, 1 / 30, st[k]);
        this.bench[k].slide(1 / 30, st.drawers[k]);
      }
    this.cab.update(0, 1, st.cabinet);
    if (st.slits.open) {
      this.sheet.away();
      this.bare = true;
    }
    mark('benches');
    const seen = [this.sheet.mesh];
    seen.forEach(m => {
      m.visible = false;
    });
    for (const id in this.bench) {
      const p = PLACES[id];
      contact(this.r, this.hall, {x: p.at[0], z: p.at[2], w: 2.7, d: 0.96, y: TOP, up: 0.3, soft: 0.035, dark: 0.85, px: 900, turn: p.turn});
    }
    contact(this.r, this.hall, {x: 0, z: 0.4, w: 11, d: 9.4, y: 0, up: 0.6, soft: 0.13, dark: 0.7, px: 1100});
    seen.forEach(m => {
      m.visible = true;
    });
    mark('contact');
    const plain = new THREE.Scene(),
      pm = new THREE.PMREMGenerator(this.r);
    plain.add(new THREE.Mesh(new THREE.SphereGeometry(5, 16, 12), new THREE.MeshBasicMaterial({color: '#3a2c1e', side: THREE.BackSide})));
    const first = pm.fromScene(plain, 0, 0.1, 40).texture;
    this.hall.environment = this.out.scene.environment = first;
    this.hall.environmentIntensity = 0.75;
    this.out.scene.environmentIntensity = 0.8;
    mark('first');
    await this.r.compileAsync(this.out.scene, this.cam);
    mark('programs outside');
    await this.r.compileAsync(this.hall, this.cam);
    mark('programs hall');
    const catchLight = (scene, y, z) => {
      const g = new THREE.Group(),
        kids = scene.children.slice();
      kids.forEach(m => g.add(m));
      g.position.set(0, -y, -z);
      scene.add(g);
      scene.updateMatrixWorld(true);
      const e = pm.fromScene(scene, 0.02, 0.1, 40);
      kids.forEach(m => scene.add(m));
      scene.remove(g);
      scene.environment = e.texture;
      scene.updateMatrixWorld(true);
    };
    this.key.shadow.needsUpdate = this.r.shadowMap.needsUpdate = true;
    catchLight(this.hall, 1.7, 0.4);
    mark('hall light');
    this.out.update(0, 1, this.s.out);
    catchLight(this.out.scene, 1.6, 2);
    mark('light');
    this.key.shadow.autoUpdate = this.spot.shadow.autoUpdate = false;
    this.settledIn = true;
    this.wake(3);
  }
  // ---------- the camera ----------
  read(n) {
    const v = this.views[n];
    return {pos: v.pos.clone(), tgt: v.tgt.clone(), fw: v.fit[0], fh: v.fit[1]};
  }
  isOut(n) {
    return n.startsWith('out.');
  }
  // something moves for the next s seconds: the benches are kept up to date, and the shadows are drawn again. A camera moves no shadow
  wake(s, shade = s) {
    this.busy = Math.max(this.busy, s);
    this.shade = Math.max(this.shade, shade);
  }
  // the camera is about to look at this place
  face(name) {
    this.name = name;
    this.place = this.isOut(name) ? 'outside' : 'hall';
    const id = name.split('.')[0];
    this.active = this.bench[id] ? id : null;
    this.aim(name);
  }
  view(name, o = {}) {
    const to = this.read(name),
      was = this.place;
    this.face(name);
    if (o.cut || quiet() || was !== this.place) {
      this.from = null;
      this.pose = to;
      this.wake(1.2);
      return 0;
    }
    const d = this.pose.pos.distanceTo(to.pos),
      ms = o.ms || Math.min(2600, 950 + d * 260);
    this.from = {
      a: {pos: this.pose.pos.clone(), tgt: this.pose.tgt.clone(), fw: this.pose.fw, fh: this.pose.fh},
      b: to,
      t: -(o.wait || 0) / 1000,
      ms: ms / 1000,
      arc: o.arc ?? Math.min(0.34, d * 0.06)
    };
    this.follow(o.frame || ms, o.wait);
    this.wake(ms / 1000 + 0.8 + (o.wait || 0) / 1000, 0.3);
    return ms + (o.wait || 0);
  }
  // one walk past several places without stopping at any of them. Nobody stands still on the way to a door
  walk(names, o) {
    const stops = [{pos: this.pose.pos.clone(), tgt: this.pose.tgt.clone(), fw: this.pose.fw, fh: this.pose.fh}, ...names.map(n => this.read(n))],
      line = list => new THREE.CatmullRomCurve3(list, false, 'centripetal');
    this.face(names[names.length - 1]);
    this.from = {
      pos: line(stops.map(p => p.pos)),
      tgt: line(stops.map(p => p.tgt)),
      fit: line(stops.map(p => V(p.fw, p.fh, 0))),
      t: 0,
      ms: o.ms / 1000,
      lift: o.lift ?? 0.22,
      land: o.land ?? 0.02
    };
    this.follow(o.frame || o.ms);
    this.wake(o.ms / 1000 + 0.8, 0.3);
    return o.ms;
  }
  aim(name) {
    const id = name.split('.')[0],
      close = name.endsWith('.close'),
      a = this.spotAt;
    if (this.bench[id]) {
      const p = PLACES[id];
      a.pos.set(p.at[0] * 0.72, 3.5, p.at[2] + 1.35);
      a.tgt.set(p.at[0], TOP, p.at[2]);
      a.k = close ? (id === 'filters' || id === 'slits' ? 6 : 11) : 21;
    } else if (id === 'cabinet') {
      a.pos.set(0.5, 3.2, -1.2);
      a.tgt.set(0, 1.35, ROOM.n + 0.3);
      a.k = name === 'cabinet.open' ? 7 : 16;
    } else {
      a.pos.set(0.3, 3.4, -1.0);
      a.tgt.set(0, 1.3, ROOM.n + 0.3);
      a.k = 13;
    }
  }
  // which part of the window is free for the picture, in pixels
  // outer is the whole frame on the page. Both glide on the camera's clock, so the edge never runs ahead of the picture
  area(free, now, outer = free) {
    this.slide = now ? null : {free: {...this.freeNow}, outer: {...this.outerNow}, t: 0, s: 0.6};
    this.free = free;
    this.outer = outer;
    if (now) {
      this.freeNow = {...free};
      this.outerNow = {...outer};
    }
    this.wake(0.8, 0);
  }
  follow(ms, wait = 0) {
    if (this.slide && !this.slide.t) Object.assign(this.slide, {s: ms / 1000, t: -wait / 1000});
  }
  place3(dt) {
    const F = this.from;
    if (F) {
      F.t += dt;
      if (F.pos) {
        const x = F.t / F.ms,
          k = F.pos.getUtoTmapping(pace(x, F.lift, F.land)),
          step = Math.min(1, x * 8) * F.t * Math.PI * 1.75;
        F.pos.getPoint(k, this.pose.pos);
        F.tgt.getPoint(k, this.pose.tgt);
        F.fit.getPoint(k, FIT);
        this.pose.pos.y += Math.abs(Math.sin(step)) * 0.022 - 0.011;
        this.pose.fw = FIT.x;
        this.pose.fh = FIT.y;
      } else {
        const k = soften(F.t / F.ms);
        this.pose.pos.lerpVectors(F.a.pos, F.b.pos, k);
        this.pose.pos.y += Math.sin(Math.PI * k) * F.arc;
        this.pose.tgt.lerpVectors(F.a.tgt, F.b.tgt, k);
        this.pose.fw = mix(F.a.fw, F.b.fw, k);
        this.pose.fh = mix(F.a.fh, F.b.fh, k);
      }
      if (F.t >= F.ms) this.from = null;
    }
    const G = this.slide;
    if (G) {
      G.t += dt;
      const k = soften(G.t / G.s);
      for (const q of ['x', 'y', 'w', 'h']) {
        this.freeNow[q] = mix(G.free[q], this.free[q], k);
        this.outerNow[q] = mix(G.outer[q], this.outer[q], k);
      }
      if (G.t >= G.s) this.slide = null;
    }
    const m = this.mouse;
    m.sx = toward(m.sx, m.x, dt, 2.5);
    m.sy = toward(m.sy, m.y, dt, 2.5);
    const f = this.freeNow;
    const c = this.cam,
      p = this.pose,
      d = p.pos.distanceTo(p.tgt),
      still = quiet() || this.held,
      sway = still ? 0 : d * 0.006,
      px = Math.max(p.fw / f.w, p.fh / f.h);
    c.position.copy(p.pos);
    if (!still) {
      const side = V()
        .crossVectors(p.tgt.clone().sub(p.pos), V(0, 1, 0))
        .normalize();
      c.position.addScaledVector(side, m.sx * d * 0.018 + Math.sin(this.t * 0.31) * sway);
      c.position.y += -m.sy * d * 0.012 + Math.sin(this.t * 0.23 + 1) * sway * 0.7;
    }
    c.up.set(0, 1, 0);
    c.lookAt(p.tgt);
    c.fov = (2 * Math.atan((px * this.H) / 2 / d)) / DEG;
    c.aspect = this.W / this.H;
    c.setViewOffset(this.W, this.H, this.W / 2 - (f.x + f.w / 2), this.H / 2 - (f.y + f.h / 2), this.W, this.H);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  }
  // ---------- state ----------
  // calm: only the time or the electrons have moved, and no shadow has to be drawn again
  state(s, calm) {
    this.s = s;
    if (!calm) this.wake(1.6);
    if (this.settledIn && s.slits.open && !this.bare) {
      this.bare = true;
    }
  }
  cue(name, x) {
    if (name === 'board') {
      this.room.board.paint(this.s.found);
    } else if (name === 'sheet') {
      this.bare = true;
      if (quiet()) this.sheet.away();
      else this.sheet.pull();
      this.wake(9);
    } else if (name === 'cover') {
      this.sheet.gone = false;
      this.sheet.live = false;
      this.sheet.held = [];
      this.sheet.pulling = false;
      this.sheet.reset();
      this.bare = false;
    } else if (name === 'bare') {
      this.sheet.away();
      this.bare = true;
    } else if (name === 'refuse') {
      this.cab.refuse();
      this.wake(2);
    } else if (name === 'wipe') {
      this.bench.slits.pushed = 1;
    } else if (name === 'dark') {
      this.darkTo = x;
    } else if (name === 'day') this.out.setDay(x);
    this.wake(0.3);
  }
  update(dt) {
    const s = this.s,
      t = this.t;
    if (this.place === 'outside') {
      if (this.out.update(t, dt, s.out)) this.wake(0.2);
      return;
    }
    for (const k in this.bench)
      if (this.active === k || this.name === 'hall' || this.name === 'enter' || this.busy > 0) {
        this.bench[k].update(t, dt, s[k]);
        this.bench[k].slide(dt, s.drawers[k]);
      }
    this.cab.update(t, dt, s.cabinet);
    if (this.sheet && this.sheet.live) {
      this.sheet.update(dt);
      this.wake(0.3);
    }
    for (const p of this.room.panes) p.material.uniforms.uT.value = quiet() ? 3 : t;
    const h = this.fur.hands;
    if (h) {
      h.minute.to(s.minutes * 6 * DEG);
      h.hour.to((11 + s.minutes / 60) * 30 * DEG);
    }
    this.room.lamps.forEach((l, i) => {
      const on = i >= 4 - s.lampsOut ? 0 : 1;
      l.k = toward(l.k, on, dt, 1.6);
      const f = l.k * (0.98 + 0.02 * Math.sin(t * 9 + i * 3));
      l.globe.material.emissiveIntensity = 0.05 + 1.65 * f;
      l.halo.material.opacity = 0.26 * f;
      this.walls[i].intensity = 7 * f;
      if (Math.abs(l.k - on) > 0.01) this.wake(0.2, 0);
    });
    const a = this.spotAt,
      k = 1 - Math.exp(-dt * 2.6),
      b = this.spot;
    this.spotMoves = b.position.distanceTo(a.pos) > 0.004;
    b.position.lerp(a.pos, k);
    b.target.position.lerp(a.tgt, k);
    b.intensity += (a.k - b.intensity) * k;
    const act = this.bench[this.active];
    const lock = this.name === 'cabinet.lock';
    this.lit.intensity = toward(this.lit.intensity, act ? (act.light || 0) * 1.05 : lock ? 1.3 : 0, dt, 9);
    if (lock) {
      this.lit.position.set(0.3, 1.42, ROOM.n + 1.35);
      this.lit.color.set('#ffd9a8');
    }
    if (act) {
      this.lit.position.lerp(act.lightAt, 1 - Math.exp(-dt * 14));
      this.lit.color.lerp(TINT.set(act.id === 'slits' ? '#8dffb8' : act.glow || act.lightColour || '#ffd9a0'), 1 - Math.exp(-dt * 10));
    }
  }
  // ---------- drawing ----------
  size(w, h) {
    if (w < 2 || h < 2) return;
    this.W = w;
    this.H = h;
    this.r.setPixelRatio(this.sharp);
    this.r.setSize(w, h, false);
    this.post.setSize();
    this.out.mirror.setSize(Math.round(w * 0.6), Math.round(h * 0.6));
    this.wake(0.6);
  }
  frame(dt) {
    this.t += dt;
    this.busy -= dt;
    this.shade -= dt;
    this.update(dt);
    this.place3(dt);
    // the big lamp's shadows change only when a thing moves, the bench lamp's also when that lamp itself does
    this.key.shadow.needsUpdate = this.shade > 0;
    this.spot.shadow.needsUpdate = this.shade > 0 || this.spotMoves;
    this.r.shadowMap.needsUpdate = this.shade > 0 || (this.spotMoves && this.place !== 'outside');
    this.dark = toward(this.dark, this.darkTo, dt, 7);
    this.post.grade.uniforms.uDark.value = this.dark < 0.004 ? 0 : this.dark;
    this.r.info.reset();
    if (this.place === 'outside') {
      this.out.rain.material.uniforms.uC.value.copy(this.cam.position);
      this.out.reflect(this.cam);
      this.out.expose();
    }
    this.post.frame(this.outerNow, this.W, this.H, this.sharp);
    this.post.render(this.place === 'outside' ? this.out.scene : this.hall, this.cam, this.t);
    if (this.on.frame) this.on.frame();
  }
  // ---------- pins: where a thing is in the window ----------
  spots() {
    const o = {},
      at = v => {
        const p = v.clone().project(this.cam);
        return [((p.x + 1) / 2) * this.W, ((1 - p.y) / 2) * this.H, p.z < 1 && Math.abs(p.x) < 1.02 && Math.abs(p.y) < 1.02];
      },
      // go is the way that a moving thing still has to go. With it the game knows at once where the tag will hang in the end
      add = (n, v, foot, go) => {
        const [x, y, on] = at(v),
          f = foot ? at(foot) : [x, y];
        o[n] = {x, y, on, fx: f[0], fy: f[1]};
        if (go) {
          const p = at(v.clone().add(go)),
            q = at(foot.clone().add(go));
          o[n].to = {x: p[0], y: p[1], fx: q[0], fy: q[1]};
        }
      };
    if (this.place === 'outside') return o;
    if (this.name === 'hall') {
      for (const id in this.bench) add(id, V(PLACES[id].at[0], TOP + (id === 'slits' && !this.s.slits.open ? 0.82 : 0.62), PLACES[id].at[2]));
      add('cabinet', V(0, 2.42, ROOM.n + 0.4));
      add('board', V(-3.85, 3.12, ROOM.n + 0.1));
      return o;
    }
    const b = this.active ? this.bench[this.active] : this.name.startsWith('cabinet') ? this.cab : null;
    if (b)
      for (const p of b.parts) {
        // A tag hangs over or under the middle of the box the hand looks for, or on a point of its own. Nothing is measured while a thing
        // turns or lies somewhere else, so every tag hangs in the same place whatever the crew did before, and also after a reload
        const h = (p.reach ? p.reach[1] : 0.2) / 2,
          t = p.tag && b.at(...p.tag),
          q = p.on || p.meshes[0],
          to = !t && q.userData.to;
        p.meshes[p.meshes.length - 1].getWorldPosition(W);
        add(p.id, t || W.clone().add(p.top || V(0, h, 0)), t || W.clone().add(p.foot || V(0, -h, 0)), to && to.clone().sub(q.position).applyQuaternion(b.g.quaternion));
      }
    // the small window with the number of the drawer, from its upper left to its lower right corner. No tag may hang in front of it
    if (b && b.wheel) {
      const c = [-1, 1].flatMap(x => [-1, 1].map(y => at(b.tray.localToWorld(V(0.1 + x * 0.027, y * 0.037, 0.02 + (b.out - b.pullOut) * 0.2))))),
        [x, y] = [0, 1].map(k => c.map(q => q[k]));
      o.number = {x: Math.min(...x), y: Math.min(...y), on: true, fx: Math.max(...x), fy: Math.max(...y)};
    }
    if (this.active === 'filters') {
      for (const [n, x] of [
        ['lamp', 0.6],
        ['middle', 0.04],
        ['window', -0.6]
      ])
        add('place:' + n, b.at(x, RAIL.y, 0), b.at(x, 0.002, 0.13));
      add('place:table', b.at(0.5, 0.12, 0.33), b.at(0.5, 0.0, 0.36));
    }
    return o;
  }
  // ---------- touch and mouse ----------
  pointer() {
    const el = this.el,
      ray = (this.ray = new THREE.Raycaster()),
      at = e => {
        const b = el.getBoundingClientRect();
        return {x: ((e.clientX - b.left) / b.width) * 2 - 1, y: 1 - ((e.clientY - b.top) / b.height) * 2, px: e.clientX - b.left, py: e.clientY - b.top};
      };
    // the thing under the pointer. The very point that was touched is left in held
    const held = V(),
      hit = p => {
        if (!this.settledIn || this.place === 'outside' || this.from) return null;
        ray.setFromCamera(p, this.cam);
        let list = [];
        if (this.name === 'hall') {
          for (const id in this.bench) {
            const q = PLACES[id],
              b = new THREE.Box3(V(-1.36, -0.85, -0.5), V(1.36, 0.72, 0.5)),
              inv = this.bench[id].g.matrixWorld.clone().invert(),
              r = ray.ray.clone().applyMatrix4(inv),
              h = r.intersectBox(b, V());
            if (h) list.push({d: h.distanceTo(r.origin), p: {id, bench: 'hall', kind: 'press'}});
          }
          const h = ray.ray.intersectBox(new THREE.Box3(V(-1.05, 0, ROOM.n), V(1.05, 2.3, ROOM.n + 0.8)), V());
          if (h) list.push({d: h.distanceTo(ray.ray.origin), p: {id: 'cabinet', bench: 'hall', kind: 'press'}});
          list.sort((a, b) => a.d - b.d);
          return list[0] ? list[0].p : null;
        }
        const b = this.active ? this.bench[this.active] : this.name.startsWith('cabinet') ? this.cab : null;
        if (!b) return null;
        const all = [];
        b.parts.forEach(q => all.push(...q.meshes, ...q.whole));
        // a thing in plain sight comes before the unseen, larger shapes that help the finger, and those come before the box around it all.
        // What stands well behind such a box is not in plain sight
        const found = ray.intersectObjects(all, true).filter(i => i.object.userData.part),
          front = found.find(i => i.object.userData.whole),
          clear = i => !front || i.object.userData.part === front.object.userData.part || i.distance - front.distance < 0.15,
          h = found.find(i => i.object.material.visible && clear(i)) || found.find(i => !i.object.userData.whole && clear(i)) || front;
        if (!h) return null;
        const q = h.object.userData.part;
        held.copy(h.point);
        return (q.instead && q.instead(this.s)) || q;
      };
    const hover = p => {
      const id = p ? p.id : null;
      if (id !== this.over) {
        this.over = id;
        el.style.cursor = p ? (p.kind === 'press' ? 'pointer' : 'grab') : '';
        if (this.on.hover) this.on.hover(id);
      }
    };
    el.addEventListener('pointermove', e => {
      const p = at(e);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      if (this.grab) this.pull(p, e);
      else if (e.pointerType !== 'touch') hover(hit(p));
    });
    el.addEventListener('pointerleave', () => {
      this.mouse.x = this.mouse.y = 0;
      if (!this.grab) hover(null);
    });
    el.addEventListener('pointerdown', e => {
      if (e.button) return;
      const p = at(e),
        q = hit(p);
      if (!q) {
        if (this.on.miss) this.on.miss();
        return;
      }
      e.preventDefault();
      try {
        el.setPointerCapture(e.pointerId);
      } catch {}
      this.grab = {part: q, x0: p.px, y0: p.py, moved: false, last: p};
      if (q.kind === 'move') {
        const g = this.bench[q.bench].g;
        this.grab.at = g.worldToLocal(held.clone());
        this.grab.off = this.grab.at.clone().sub(q.on.position);
      }
      if (q.kind !== 'press') el.style.cursor = 'grabbing';
    });
    const drop = e => {
      const g = this.grab;
      if (!g) return;
      this.grab = null;
      el.style.cursor = '';
      this.over = undefined;
      const b = this.bench[g.part.bench];
      if (g.moved && g.part.kind === 'move' && b.drag) {
        const d = b.drag;
        b.drag = null;
        this.wake(1.5);
        if (this.on.drop) this.on.drop(g.part.id, d);
      } else if (!g.moved && this.on.press) {
        const m = g.part.meshes,
          c = m ? m[m.length - 1].getWorldPosition(V()).project(this.cam) : null;
        this.on.press(g.part.id, g.part.bench, !!c && g.last.y < c.y);
      }
      if (b) b.drag = null;
    };
    el.addEventListener('pointerup', drop);
    el.addEventListener('pointercancel', () => {
      const g = this.grab;
      this.grab = null;
      if (g && this.bench[g.part.bench]) this.bench[g.part.bench].drag = null;
    });
  }
  pull(p, e) {
    const g = this.grab,
      q = g.part,
      b = this.bench[q.bench];
    if (!g.moved && Math.hypot(p.px - g.x0, p.py - g.y0) < 6) return;
    g.moved = true;
    this.wake(0.6);
    this.ray.setFromCamera(p, this.cam);
    if (q.kind === 'turn') {
      const d = g.last.py - p.py + (p.px - g.last.px);
      g.last = p;
      if (this.on.turn) this.on.turn(q.id, d);
    } else if (q.kind === 'spin') {
      const c = q.centre.getWorldPosition(V()).project(this.cam),
        ang = z => Math.atan2(z.y - c.y, ((z.x - c.x) * this.W) / this.H),
        d = ang(p) - ang(g.last);
      g.last = p;
      if (this.on.turn) this.on.turn(q.id, Math.atan2(Math.sin(d), Math.cos(d)) / DEG);
    } else if (q.kind === 'move' && b) {
      // the point that was taken hold of stays under the pointer. The thing slides over the table, or in an upright plane a little in front
      const table = q.plane === 'table',
        n = table ? V(0, 1, 0) : V(0, 0, 1).applyQuaternion(b.g.quaternion),
        z = q.id.startsWith('filter') ? 0.12 : 0.08,
        at = table ? b.at(0, RAIL.y + g.off.y, 0) : b.at(0, 0, z + g.off.z),
        hit = this.ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n, at), V());
      if (!hit) return;
      const l = b.g.worldToLocal(hit).sub(g.off);
      if (table) {
        l.x = Math.max(-1.1, Math.min(1.2, l.x));
        l.z = Math.max(-0.2, Math.min(0.42, l.z));
        const on = l.z < 0.17;
        b.drag = {id: q.id, pos: V(l.x, 0, on ? 0 : l.z), onRail: on};
      } else b.drag = {id: q.id, pos: V(Math.max(-1.25, Math.min(1.25, l.x)), Math.max(0.12, Math.min(0.6, l.y)), z)};
    }
  }
}
const FIT = V(),
  W = V(),
  TINT = new THREE.Color();

// ---------- the one picture on the page ----------
let P = null,
  host = null,
  raf = 0,
  last = 0,
  slow = 0,
  frames = 0,
  hold = false,
  quick = true,
  late = 0,
  shown = 0,
  again = 3;
// Thirty pictures a second while everything rests, and sixty while the camera, a drawer or a hand moves, if the computer keeps up. An even
// thirty looks better than a sixty that stumbles, so when the computer is late too often the rest of that move goes at thirty. The next one
// begins at sixty again, with fewer pixels if there are any to spare. After three such moves it stays at thirty
const loop = now => {
  raf = requestAnimationFrame(loop);
  if (hold || document.hidden || P.r.getContext().isContextLost()) {
    last = now;
    return;
  }
  const gap = now - last,
    moves = !!(P.from || P.slide || P.grab || P.busy > 0);
  if (gap < (moves && quick ? 12 : 31)) return;
  last = now;
  fine(gap, moves);
  P.frame(Math.min(0.1, gap / 1000));
  frames++;
};
// A computer that cannot keep up gets a picture with fewer pixels, one step at a time. This happens before the next picture is drawn,
// because a canvas is empty from the moment its size changes. If the computer was only busy with something else, the pixels come back
const fine = (gap, moves) => {
  if (moves && quick) {
    shown++;
    if (gap > 26) late++;
    if (shown >= 60) {
      quick = late < 18;
      shown = late = 0;
    }
  } else slow = slow * 0.94 + gap * 0.06;
  const rest = !moves && !quick && again > 0;
  if (rest) {
    again--;
    quick = true;
  } else if (frames < 90 || moves) return;
  const down = rest ? P.sharp > 1.2 : slow > 55 && P.sharp > 0.7,
    up = !rest && !down && slow < 36 && frames > 1200 && P.sharp < P.best && P.tries > 0;
  if (!down && !up) return;
  if (up) P.tries--;
  P.sharp = down ? Math.max(0.7, P.sharp * 0.82) : Math.min(P.best, P.sharp / 0.82);
  P.size(P.W, P.H);
  frames = 0;
  slow = 33;
};
const measure = () => {
  if (!host || !P) return;
  const b = host.getBoundingClientRect();
  const w = Math.round(b.width),
    h = Math.round(b.height);
  if (frames && w === P.W && h === P.H) return;
  P.size(w, h);
  if (frames) P.frame(0); // at once, or the page would show an empty canvas until the next picture
};
const api = {
  texture(c) {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  },
  start(h, o) {
    host = h;
    P = new Picture(o);
    h.prepend(P.el);
    measure();
    new ResizeObserver(measure).observe(h);
    hold = !!o.hold;
    last = performance.now();
    raf = requestAnimationFrame(loop);
    // A graphics card can give up at any moment. While the hall is still being built the page never gets this picture. Later it is told
    let done = false;
    return new Promise((ok, no) => {
      P.el.addEventListener('webglcontextlost', e => {
        e.preventDefault();
        cancelAnimationFrame(raf);
        host = null;
        if (done) o.on.lost();
        else no(new Error('the graphics card gave up'));
      });
      P.ready.then(() => ok((done = true)), no);
    });
  },
  fresh: n => {
    if (P && P.pics[n]) P.pics[n].needsUpdate = true;
  },
  light: () => (P ? P.bench.filters.lightNow : 0),
  redraw: () => {
    redrawPlates();
    if (P) P.room.board.paint(P.s.found);
  },
  state: (s, calm) => P && P.state(s, calm),
  view: (n, o) => (P ? P.view(n, o) : 0),
  walk: (names, o) => (P ? P.walk(names, o) : 0),
  area: (free, now, outer) => P && P.area(free, now, outer),
  frame: () => (P ? P.outerNow : null),
  cue: (n, x) => P && P.cue(n, x),
  spots: () => (P ? P.spots() : {}),
  name: () => P && P.name,
  moving: () => !!(P && (P.from || P.slide)),
  picture: () => P,
  // for tests, stills and films: the clock is held and every frame is asked for
  hold(v) {
    hold = v;
  },
  step(dt, n = 1) {
    for (let i = 0; i < n; i++) P.frame(dt);
  },
  info: () => ({calls: P.r.info.render.calls, triangles: P.r.info.render.triangles, sharp: P.sharp, slow, quick, again, times: P.times}),
  shot(q = 0.9) {
    P.frame(0);
    return P.el.toDataURL('image/jpeg', q);
  }
};
window.CABINET3D = api;
