// The Cabinet of Light II in 3D. One picture that never leaves the page: the wet street, and under the roof of the same house a workshop.
// The page says what the state is (state), where to look (view) and which part of the window is free (room). Everything else happens here.
import * as THREE from 'three';
import {finish, V, canvas, painted, mix, smooth, soften, pace, toward} from './core.js';
import {settled, whenSettled, contact} from './models.js';
import {redrawPlates, redrawWheels, signs} from './kit.js';
import {buildRoom, furnish, town, ROOM, PLACES, TOP} from './hall.js';
import {Nickel} from './nickel.js';
import {Helium} from './helium.js';
import {Quartz} from './quartz.js';
import {Ring} from './ring.js';
import {Cabinet} from './cabinet.js';
import {Outside} from './outside.js';
import {Morning} from './morning.js';
import {dress} from './dress.js';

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
    this.room = buildRoom(this.hall);
    this.fur = furnish(this.hall);
    this.after = new Morning(this.hall, this.pics);
    dress(this.hall);
    this.hall.fog = new THREE.FogExp2('#bcc6ca', 0); // the haze of the morning. At night there is none
    this.lights();
    this.bench = {
      dg: new Nickel(this.hall, this.pics),
      helium: new Helium(this.hall, this.pics),
      photo: new Quartz(this.hall, this.pics),
      lens: new Ring(this.hall, this.pics)
    };
    for (const [id, x, kind] of [
      ['dg', 0.02, 'number'],
      ['helium', -0.3, 'number'],
      ['photo', 0.0, 'letter'],
      ['lens', 0.42, 'letter']
    ])
      this.bench[id].drawer(x, (o.pages || {})[id], kind);
    this.cab = new Cabinet(this.hall, this.fur);
    this.out = new Outside(r);
    this.post = finish(r, {bloom: 0.3, radius: 0.5, threshold: 1.3});
    this.post.grade.uniforms.uEdge.value = 0.36;
    this.post.grade.uniforms.uGrain.value = 0.025;
    this.views = {
      hall: {pos: V(0, 2.35, 6.7), tgt: V(0, 1.2, 0), fit: [9.4, 4.3]},
      enter: {pos: V(0, 1.62, 6.3), tgt: V(0, 1.4, -3), fit: [6.2, 3.6]},
      board: {pos: V(-1.2, 2.1, -1.2), tgt: V(-1.72, 2.3, ROOM.n), fit: [2.6, 2.1]},
      morning: {pos: V(1.0, 1.6, 4.4), tgt: V(0.1, 1.75, -2.0), fit: [5.4, 3.4]},
      last: {pos: V(-0.6, 1.9, 6.6), tgt: V(0, 1.55, -2.0), fit: [8.2, 4.4]}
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
    this.up = new THREE.PointLight('#ffc98a', 24, 14, 1.8);
    this.up.position.set(0, 3.0, 4.6);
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
    b.map = CLEAR; // by day the same lamp is the sun behind a window. With a picture in it from the start no program has to be made again for that
    s.add(b, b.target);
    this.spotAt = {pos: V(0, 3.5, -0.8), tgt: V(0, 1.2, ROOM.n + 0.4), k: 0};
    this.lit = new THREE.PointLight('#ffffff', 0, 2.8, 1.8);
    s.add(this.lit);
  }
  // once every model stands: the letters are painted again, the room's own light is caught for reflections, and soft shadows go under the things
  async finishRoom() {
    const T0 = performance.now(),
      log = (this.times = []);
    const mark = n => log.push([n, Math.round(performance.now() - T0)]);
    this.hall.updateMatrixWorld(true);
    this.redraw();
    const st = this.s;
    for (const k in this.bench)
      for (let i = 0; i < 60; i++) {
        this.bench[k].update(i / 30, 1 / 30, st[k]);
        this.bench[k].slide(1 / 30, st.drawers[k]);
      }
    this.cab.update(0, 1, st.cabinet);
    mark('benches');
    for (const id in this.bench) {
      const p = PLACES[id],
        loose = this.bench[id].loose;
      for (const g of loose) g.visible = false;
      contact(this.r, this.hall, {x: p.at[0], z: p.at[2], w: 2.7, d: 0.96, y: TOP, up: 0.3, soft: 0.035, dark: 0.85, px: 900, turn: p.turn});
      for (const g of loose) g.visible = true;
    }
    contact(this.r, this.hall, {x: 0, z: 0.4, w: 11, d: 9.4, y: 0, up: 0.6, soft: 0.13, dark: 0.7, px: 1100});
    mark('contact');
    const plain = new THREE.Scene(),
      pm = (this.pm = new THREE.PMREMGenerator(this.r));
    plain.add(new THREE.Mesh(new THREE.SphereGeometry(5, 16, 12), new THREE.MeshBasicMaterial({color: '#3a2c1e', side: THREE.BackSide})));
    const first = pm.fromScene(plain, 0, 0.1, 40).texture;
    this.hall.environment = this.out.scene.environment = first;
    this.hall.environmentIntensity = 0.75;
    this.out.scene.environmentIntensity = 0.8;
    mark('first');
    // The programs are made for the buffer that the scenes are really drawn into, all at once and beside each other. Made for the canvas they would
    // be of no use, and every one of them would have to be made again, one after another, when the first picture is drawn
    this.r.setRenderTarget(this.post.target);
    const made = [this.r.compileAsync(this.out.scene, this.cam), this.r.compileAsync(this.hall, this.cam)];
    this.r.setRenderTarget(null);
    await Promise.all(made);
    mark('programs');
    this.key.shadow.needsUpdate = this.r.shadowMap.needsUpdate = true;
    this.lamplight = this.catchLight(this.hall, 1.7, 0.4);
    mark('hall light');
    this.out.update(0, 1, this.s.out);
    this.catchLight(this.out.scene, 1.6, 2);
    mark('light');
    this.key.shadow.autoUpdate = this.spot.shadow.autoUpdate = false;
    this.settledIn = true;
    this.wake(3);
  }
  // the light of a place, caught where a head would be, for everything that shines
  catchLight(scene, y, z) {
    const g = new THREE.Group(),
      kids = scene.children.slice();
    kids.forEach(m => g.add(m));
    g.position.set(0, -y, -z);
    scene.add(g);
    scene.updateMatrixWorld(true);
    const e = this.pm.fromScene(scene, 0.02, 0.1, 40);
    kids.forEach(m => scene.add(m));
    scene.remove(g);
    scene.environment = e.texture;
    scene.updateMatrixWorld(true);
    return e.texture;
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
    if (this.day) {
      a.pos.set(...DAY.sun.at);
      a.tgt.set(...DAY.sun.to);
      a.k = DAY.sun.k;
    } else if (this.bench[id]) {
      const p = PLACES[id];
      a.pos.set(p.at[0] * 0.72, 3.5, p.at[2] + 1.35);
      a.tgt.set(p.at[0], TOP, p.at[2]);
      a.k = close ? 11 : 21;
    } else if (id === 'cabinet') {
      a.pos.set(0.5, 3.2, -1.2);
      a.tgt.set(0, 1.35, ROOM.n + 0.3);
      a.k = name === 'cabinet.open' ? 7 : 16;
    } else {
      a.pos.set(0.3, 2.9, -0.9); // under the beam, or it would throw a white spot on it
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
  // calm: only the time has moved, and no shadow has to be drawn again
  state(s, calm) {
    this.s = s;
    if (!calm) this.wake(1.6);
  }
  redraw() {
    redrawPlates();
    redrawWheels();
    this.cab.redraw();
    this.room.board.paint(this.s.found);
  }
  cue(name, x) {
    if (name === 'board') this.room.board.paint(this.s.found);
    else if (name === 'refuse') {
      this.cab.refuse();
      this.wake(2);
    } else if (name === 'dark') this.darkTo = x;
    else if (name === 'day') this.setDay(x);
    else if (name === 'blank') signs(!!x);
    else if (name === 'lantern') {
      this.after.to = x;
      this.wake(2);
    }
    this.wake(0.3);
  }
  // The night and the morning after. The lamps are the same ones: the big one becomes the daylight from the windows in the roof, the lamp of the
  // benches becomes the sun, and the four lamps on their rods become the light of the four tall windows. This happens while the picture is dark
  setDay(x) {
    const on = x > 0.5,
      L = on ? DAY : NIGHT;
    this.day = on;
    if (on && !this.town) this.town = town();
    for (const p of this.room.panes) {
      p.material.uniforms.uDay.value = on ? 1 : 0;
      p.material.uniforms.uTown.value = this.town || null;
    }
    for (const b of Object.values(this.bench)) b.day = on;
    this.after.set(on);
    this.bench.lens.lamp.g.visible = !on; // somebody has carried the lantern over to the cloth
    for (const n of ['key', 'up', 'cool']) {
      this[n].color.set(L[n].colour);
      this[n].intensity = L[n].k;
      this[n].position.set(...L[n].at);
    }
    this.key.target.position.set(...L.key.to);
    this.sky.color.set(L.sky[0]);
    this.sky.groundColor.set(L.sky[1]);
    this.sky.intensity = L.sky[2];
    this.walls.forEach((w, i) => {
      w.color.set(on ? '#cddbe3' : '#ffb765');
      if (on) w.position.set(...DAY.windows[i]);
      else w.position.copy(this.room.lamps[i].at);
    });
    this.hall.fog.density = L.haze;
    const b = this.spot;
    b.map = on ? sunshine() : CLEAR;
    b.color.set(on ? '#ffd29a' : '#ffdcae');
    b.angle = on ? 0.27 : 0.62;
    b.penumbra = on ? 0.1 : 0.85;
    b.distance = on ? 24 : 9;
    this.aim(this.name);
    b.position.copy(this.spotAt.pos);
    b.target.position.copy(this.spotAt.tgt);
    b.intensity = this.spotAt.k;
    this.r.shadowMap.needsUpdate = this.key.shadow.needsUpdate = b.shadow.needsUpdate = true;
    if (this.settledIn) {
      if (on && !this.daylight) {
        for (let i = 0; i < 40; i++) this.update(0.1);
        this.daylight = this.catchLight(this.hall, 1.7, 0.4);
      }
      this.hall.environment = on ? this.daylight : this.lamplight;
      this.hall.environmentIntensity = on ? 1 : 0.75;
    }
    this.wake(1.5);
  }
  update(dt) {
    const s = this.day ? {...this.s, ...ASLEEP(this.s)} : this.s,
      t = this.t;
    if (quiet() && !this.held) dt = 5; // whoever has asked for less motion sees every move at its end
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
    for (const p of this.room.panes) p.material.uniforms.uT.value = quiet() ? 3 : t;
    this.room.yard.material.uniforms.uArc.value = this.day ? 0 : this.bench.photo.open * (0.93 + 0.07 * Math.sin(t * 37) * Math.sin(t * 5.1));
    this.room.clock.minute.to(this.day ? 0 : s.minutes * 6 * DEG);
    this.room.clock.hour.to((this.day ? 9 : 11 + s.minutes / 60) * 30 * DEG);
    if (this.day) this.after.update(t, dt);
    this.away = toward(this.away ?? 1, this.active ? 0 : 1, dt, 3);
    this.room.lamps.forEach((l, i) => {
      const on = this.day || i >= 4 - s.lampsOut ? 0 : 1;
      l.k = toward(l.k, on, dt, 1.6);
      const f = l.k * (0.98 + 0.02 * Math.sin(t * 9 + i * 3));
      l.globe.material.emissiveIntensity = 0.05 + 1.65 * f;
      l.halo.material.opacity = 0.26 * f;
      l.lit.value = l.k;
      // the wide glow belongs to the lamps seen across the room. At a bench it would lie over the picture like a veil
      l.wide.material.opacity = 0.5 * f * this.away * smooth(1.6, 3.4, this.cam.position.distanceTo(l.at));
      l.wide.visible = l.wide.material.opacity > 0.004;
      l.face(this.cam.position);
      this.walls[i].intensity = this.day ? 6 : 7 * f;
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
      this.lit.color.lerp(TINT.set(act.glow || act.lightColour || '#ffd9a0'), 1 - Math.exp(-dt * 10));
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
      for (const id in this.bench) add(id, V(PLACES[id].at[0], TOP + 0.62, PLACES[id].at[2]));
      add('cabinet', V(0, 1.93, ROOM.n + 0.4));
      add('board', V(-1.72, 3.38, ROOM.n + 0.1));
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
        this.grab.y = held.y;
        this.grab.off = q.on.getWorldPosition(V()).sub(held).setY(0);
      }
      if (q.kind !== 'press') el.style.cursor = 'grabbing';
    });
    const drop = e => {
      const g = this.grab;
      if (!g) return;
      this.grab = null;
      el.style.cursor = '';
      this.over = undefined;
      if (!g.moved && this.on.press) {
        const m = g.part.meshes,
          c = m ? m[m.length - 1].getWorldPosition(V()).project(this.cam) : null;
        this.on.press(g.part.id, g.part.bench, !!c && g.last.y < c.y);
      }
    };
    el.addEventListener('pointerup', drop);
    el.addEventListener('pointercancel', () => (this.grab = null));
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
      // the point that was taken hold of stays under the pointer, and the thing slides over the bench at that height. The bench knows what a
      // place on it means for the game
      const at = this.ray.ray.intersectPlane(new THREE.Plane(V(0, 1, 0), -g.y), V());
      if (at && this.on.drag) this.on.drag(q.id, b.drag(b.g.worldToLocal(at.add(g.off))));
    }
  }
}
const FIT = V(),
  W = V(),
  TINT = new THREE.Color(),
  CLEAR = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
CLEAR.needsUpdate = true;
const NIGHT = {
    key: {colour: '#ffcf94', k: 135, at: [0, 3.55, 0.4], to: [0, 0, 0.2]},
    up: {colour: '#ffc98a', k: 24, at: [0, 3.0, 4.6]},
    cool: {colour: '#7fa6c4', k: 10, at: [5.2, 2.9, 0.2]},
    sky: ['#8399a6', '#4a3526', 0.4],
    haze: 0
  },
  DAY = {
    key: {colour: '#ffdcb0', k: 330, at: [7.6, 5.0, 3.4], to: [-1.6, 0.6, -0.8]},
    up: {colour: '#e6dccb', k: 9, at: [0, 2.6, 5.4]},
    cool: {colour: '#dfe6e6', k: 14, at: [4.6, 2.5, 0.2]},
    sky: ['#c6cfd0', '#7d684e', 0.72],
    haze: 0.014,
    sun: {at: [9.7, 4.2, -1.8], to: [1.4, 0.2, 2.0], k: 2100},
    windows: [[-3.36, 2.5, -3.5], [3.36, 2.5, -3.5], [-4.7, 2.3, 0.1], [0, 4.3, 2.6]]
  },
  // in the morning nobody has a lamp on, and the curtain is open
  ASLEEP = s => ({
    dg: {...s.dg, gun: false, needle: 0},
    helium: {...s.helium, coil: false},
    photo: {...s.photo, lamp: false, candle: false, apart: false, sparks: false, curtain: true, blind: 0},
    lens: {...s.lens, lit: false, rays: null, glows: false}
  });
// what the sun throws through the panes of a window
let panes = null;
const sunshine = () => {
  if (panes) return panes;
  const small = canvas(64, 64, c => {
      c.fillStyle = '#000';
      c.fillRect(0, 0, 64, 64);
      c.fillStyle = '#fff';
      for (let x = 0; x < 4; x++) for (let y = 0; y < 5; y++) c.fillRect(17.5 + x * 7.4 + (x > 1 ? 1 : 0), 13 + y * 7.6, 6.2, 6.4);
    }),
    t = painted(256, 256, c => {
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      c.drawImage(small, 0, 0, 256, 256);
    });
  return (panes = t);
};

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
  // writes her words on the page in the drawer of a bench. Until then, and without words, the page is blank
  write(bench, text) {
    if (!P || !P.bench[bench]) return;
    P.bench[bench].write(text);
    P.wake(0.5);
  },
  // how far the blind on the box has lifted by now. The page paints the card from it
  lift: () => (P ? P.bench.photo.lift : 0),
  redraw: () => P && P.redraw(),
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
