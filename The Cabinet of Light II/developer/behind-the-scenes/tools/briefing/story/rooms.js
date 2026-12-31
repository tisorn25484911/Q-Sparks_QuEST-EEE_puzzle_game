// The shots that are taken in the game's own workshop. Each one says where the camera glides, what stays sharp and what happens meanwhile.
// Nothing here may give an answer away: no meter moves, no blind lifts, no line falls on the board, and the clamp has no glass in it.
import * as THREE from 'three';
import {V, mix, smooth, painted, rng} from './look.js';
import {Kit} from '../../../games/cabinet-of-light-ii/art3d/src/kit.js';
import {weight} from '../../../games/cabinet-of-light-ii/art3d/src/things.js';
import {glide} from './shots.js';
import {Leaf} from './desk.js';

// The page she left at every bench: folded twice and held down with a brass weight. They are put there once, for the whole film
const AT = {dg: [0.2, 0.12, 0.3], helium: [0.1, 0.06, -0.16], photo: [-0.22, 0.2, 0.2], lens: [0.02, -0.17, -0.24]};
let laid = false;
const pages = P => {
  if (laid) return;
  laid = true;
  const plain = n =>
    painted(512, 380, c => {
      const r = rng(n);
      c.fillStyle = '#d6cab0';
      c.fillRect(0, 0, 512, 380);
      for (let i = 0; i < 900; i++) {
        c.fillStyle = `rgba(${r() < 0.5 ? '90,66,36' : '255,250,236'},${r() * 0.06})`;
        c.fillRect(r() * 512, r() * 380, 1 + r() * 5, 1 + r());
      }
    });
  for (const [id, [x, z, turn]] of Object.entries(AT)) {
    const g = new THREE.Group(),
      k = new Kit(g),
      page = new Leaf(g, 0.23, 0.15, plain(3), plain(4), {fold: 0.5, soft: 0.004, seed: x * 9 + 2, wave: 0.0004});
    page.lay({open: 175.5});
    page.g.position.x = 0.0575;
    weight(k, [0.004, 0.0052, 0.012], 0.021);
    k.done();
    g.position.set(x, 0.0008, z);
    g.rotation.y = turn;
    P.bench[id].g.add(g);
  }
};
// the big lamp and all that fills the room, turned down to this share
const dim = (P, k) => {
  P.key.intensity = 135 * k;
  P.up.intensity = 24 * k;
  P.cool.intensity = 10 * (0.4 + 0.6 * k);
  P.sky.intensity = 0.4 * (0.3 + 0.7 * k);
  P.hall.environmentIntensity = 0.75 * (0.25 + 0.75 * k);
};
// A switch: the lamp on its rod over this bench and the light it throws are there within two tenths of a second. The lamps before it stay on
const LAMPS = ['helium', 'photo', 'dg', 'lens']; // in the order in which the room hangs them
const click = (P, order, n, t, at, k) => {
  const v = smooth(at, at + 0.16, t);
  P.room.lamps.forEach((l, i) => {
    const m = order.indexOf(LAMPS[i]);
    l.k = m < n ? 1 : m > n ? 0 : v;
  });
  P.spotAt.k = P.spot.intensity = k * v;
  P.spot.position.copy(P.spotAt.pos);
  P.spot.target.position.copy(P.spotAt.tgt);
};
// Her two slates have been wiped for the night, so the film and the pictures give nothing away. The dust lies as the game lays it on its boards
const wiped = (P, G) => {
  for (const name of ['slate', 'formula']) {
    const c = G.PAINT[name],
      x = c.getContext('2d'),
      r = rng(name.length);
    x.save();
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.fillStyle = '#18211F';
    x.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 60; i++) {
      const dust = x.createRadialGradient(0, 0, 0, 0, 0, 1),
        a = 0.02 + r() * 0.06;
      dust.addColorStop(0, `rgba(205,215,205,${a})`);
      dust.addColorStop(0.6, `rgba(205,215,205,${a * 0.6})`);
      dust.addColorStop(1, 'rgba(205,215,205,0)');
      x.save();
      x.translate(r() * c.width, r() * c.height);
      x.rotate((r() - 0.5) * 0.5);
      x.scale((0.08 + r() * 0.24) * c.width, (0.02 + r() * 0.07) * c.height);
      x.fillStyle = dust;
      x.fillRect(-1, -1, 2, 2);
      x.restore();
    }
    x.restore();
    P.pics[name].needsUpdate = true;
  }
};

// ---------- 5. behind the glass doors stand four plates in felt sleeves. The lock stays under the picture ----------
export const doors = (P, long) => ({
  place: 'cabinet.locked',
  fine: true,
  scene: P.hall,
  view: glide(long, {pos: V(0.86, 1.72, -2.3), look: V(0.1, 1.68, -4), fov: 30}, {pos: V(0.42, 1.7, -2.72), look: V(0.0, 1.69, -4), fov: 29}, V(0, 1.68, -4.0), 0.011),
  each: () => dim(P, 0.75)
});

// ---------- 6. four switches, four benches, and the same folded note on each ----------
export const four = (P, long, G) => {
  const {dg, helium, photo, lens} = P.bench,
    order = ['dg', 'helium', 'photo', 'lens'],
    take = long / 4;
  // from, to: where the camera stands, seen from the bench. look: what it turns to. The page is always the sharp thing in the middle of the picture
  const one = (n, from, to, look, fov = 32) => {
    const id = order[n],
      b = P.bench[id],
      [x, z] = AT[id];
    return {
      at: take * n,
      place: id,
      fine: true,
      scene: P.hall,
      first: () => {
        pages(P);
        wiped(P, G);
      },
      view: glide(take, {pos: b.at(...from), look: b.at(...look), fov}, {pos: b.at(...to), look: b.at(...look)}, b.at(x, 0.02, z), 0.0095),
      each: (t, s) => {
        dim(P, 0.16);
        s.lampsOut = 4;
        click(P, order, n, t, 0.24, 24);
      }
    };
  };
  return [
    one(0, [0.86, 0.42, 1.08], [0.78, 0.38, 1.0], [0.26, 0.055, 0]),
    one(1, [0.34, 0.46, 1.24], [0.27, 0.42, 1.15], [-0.24, 0.085, 0.05]),
    one(2, [-0.06, 0.43, 1.18], [-0.12, 0.39, 1.09], [-0.23, 0.065, 0.06]),
    one(3, [0.62, 0.45, 1.14], [0.55, 0.41, 1.06], [-0.06, 0.1, 0.04])
  ];
};

// ---------- 9. the end card. The words stand on the bare wall over the cabinet. The big lamp goes down, then the lamps on their rods, one after the other,
// while the last chord dies away. The one on the right hangs in the picture and goes last ----------
export const last = (P, long) => {
  const clock = find(P.hall, V(0, 2.92, -4.38));
  return {
    place: 'cabinet.locked',
    scene: P.hall,
    first: () => {
      if (clock) clock.visible = false; // the film has no clock. The words stand here
      P.after.night.visible = false;
    },
    light: 1.6,
    view: glide(long, {pos: V(0.72, 1.6, 1.75), look: V(0.7, 2.18, -4), fov: 41}, {pos: V(0.72, 1.63, 2.3), look: V(0.7, 2.18, -4), fov: 41}, V(0, 1.3, -3.8), 0.012),
    each: (t, s) => {
      dim(P, 1 - 0.9 * smooth(2.1, 3.3, t));
      s.lampsOut = t > 5 ? 4 : t > 3.4 ? 2 : 0;
      if (t > 4.1) P.room.lamps[0].k *= 0.5;
      if (t > 5) P.room.lamps[1].k *= 0.88;
      P.spotAt.k = P.spot.intensity = 16 * (1 - 0.55 * smooth(2.1, 3.3, t));
    }
  };
};
const find = (scene, at) => {
  let g = null;
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (!g && o.isGroup && o.getWorldPosition(V()).distanceTo(at) < 0.02 && o.children.length) g = o;
  });
  return g;
};

// ---------- single pictures for the papers and the slides, without words. None of them shows a mark, a lifted blind, a line to be counted or a glass that works ----------
const still = (place, light, pos, look, fov, sharp, wide, more = {}) => P => ({place, light, scene: place.startsWith('out.') ? P.out.scene : P.hall, view: () => ({pos, look, fov, focus: sharp.clone().sub(pos).dot(look.clone().sub(pos).normalize()), wide}), ...(more.call ? more(P) : more)});
const on = (P, id, ...p) => P.bench[id].at(...p);
const wet = P => ({
  before: cam => {
    P.out.rain.material.uniforms.uC.value.copy(cam.position);
    P.out.reflect(cam);
  }
});
export const PLATES = {
  // the view of the game's first page: the gable from below, with the lit window of the workshop. On the slide the title stands beside it
  street: still('out.street', 2.6, V(2.7, 1.25, 10.6), V(-0.7, 4.95, -1.2), 44, V(0, 5.6, -1.2), 0.012, wet),
  title: P => ({...still('out.street', 2.1, V(3.3, 1.25, 10.6), V(-1.15, 4.7, -1.2), 41, V(0, 5.6, -1.2), 0.012, wet)(P), shade: 0.8}),
  workshop: (P, G) => ({...still('hall', 2.1, V(0.1, 1.95, 6.6), V(0, 1.35, 0), 48, V(0, 1.2, -1), 0.006)(P, G), first: () => wiped(P, G)}),
  cabinet: still('cabinet.locked', 2.2, V(0.5, 1.55, -0.6), V(0.17, 1.27, -4), 38, V(0, 1.3, -3.8), 0.01),
  lock: still('cabinet.lock', 2.0, V(0.34, 1.3, -2.86), V(0, 1.08, -3.95), 27, V(0, 1.1, -3.86), 0.009),
  // the morning after, with her own name on the cloth. Only for the page that stays sealed until the end
  morning: (P, G) => ({
    ...still('morning', 1.5, V(0.75, 1.62, 3.6), V(0.05, 1.95, -2), 44, V(0, 2.1, -2), 0.006)(P),
    day: true,
    first: s => {
      s.named = true;
      G.paintAll();
      P.pics.cloth.needsUpdate = true;
    }
  }),
  nickel: (P, G) => ({...still('dg', 2.0, on(P, 'dg', 0.5, 0.36, 1.12), on(P, 'dg', 0.05, 0.13, -0.16), 34, on(P, 'dg', 0.2, 0.2, 0.0), 0.007)(P), first: () => { CHART.slate(G.PAINT.slate); P.pics.slate.needsUpdate = true; }}), // an earlier plate may have wiped the shared slate
  helium: (P, G) => ({...still('helium', 1.9, on(P, 'helium', 0.36, 0.36, 0.86), on(P, 'helium', -0.7, 0.21, 0.0), 30, on(P, 'helium', -0.7, 0.29, 0.1), 0.008)(P), first: () => wiped(P, G), each: (t, s) => (s.helium.coil = true)}),
  quartz: P => ({...still('photo', 2.0, on(P, 'photo', -0.5, 0.4, 1.0), on(P, 'photo', 0.02, 0.18, 0), 32, on(P, 'photo', -0.02, 0.22, 0.05), 0.008)(P), each: (t, s) => (s.photo.lamp = true)}),
  lens: P => still('lens', 2.0, on(P, 'lens', 0.34, 0.44, 1.12), on(P, 'lens', -0.42, 0.2, 0), 33, on(P, 'lens', -0.42, 0.27, 0.05), 0.008)(P)
};
