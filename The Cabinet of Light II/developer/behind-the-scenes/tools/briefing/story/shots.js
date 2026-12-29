// The shots at the desk by the window. People are only hands here. Nothing may give an answer away.
import * as THREE from 'three';
import {V, DEG, mix, smooth, clamp01} from './look.js';
import {Desk, DESK, TOP, SILL} from './desk.js';
import {Hand, POSE, between} from './hands.js';
import {Cuff, sleeve, hem, cloth} from './cloth.js';

// An even glide from one place to another, as in the first film. sharp: what stays in focus, one point or two. wide: half the opening of the lens
export const glide = (long, a, b, sharp, wide) => t => {
  const k = t / long,
    pos = a.pos.clone().lerp(b.pos, k),
    look = a.look.clone().lerp(b.look, k),
    p = sharp.isVector3 ? sharp : sharp[0].clone().lerp(sharp[1], smooth(sharp[2] ?? 0, sharp[3] ?? 1, k));
  return {pos, look, fov: mix(a.fov, b.fov ?? a.fov, k), focus: p.clone().sub(pos).dot(look.clone().sub(pos).normalize()), wide};
};
// a value that goes through these places at these seconds, softly: way([0, 0], [1.2, 0.6], [2, 0.3])
export const way = (...at) => t => {
  if (t <= at[0][0]) return at[0][1];
  for (let i = 1; i < at.length; i++) if (t < at[i][0]) return mix(at[i - 1][1], at[i][1], smooth(at[i - 1][0], at[i][0], t));
  return at[at.length - 1][1];
};
const path = (...at) => {
  const f = [0, 1, 2].map(k => way(...at.map(([t, p]) => [t, p.getComponent(k)])));
  return t => V(f[0](t), f[1](t), f[2](t));
};

let desk = null,
  cast = null;
// one desk and two people for all these shots
export function stage(P) {
  if (desk) return {desk, cast};
  desk = new Desk(P.r);
  const M = cloth(),
    one = (who, left, dress) => {
      const h = new Hand(who, {left});
      desk.scene.add(h.g);
      dress(h);
      h.g.visible = false;
      return h;
    },
    shirt = h => {
      h.cuff = new Cuff(h);
      sleeve(h, M.shirt, {from: 0.046, a: 0.039, h: 0.034, gather: 1, grow: 0.9, seed: 3});
    },
    dress = h => {
      sleeve(h, M.dress, {from: 0.018, a: 0.036, h: 0.031, grow: 0.7, seed: 7, fold: 0.9});
      hem(h, M.dress, {from: 0.019, a: 0.0362, h: 0.0312, r: 0.0026});
    },
    coat = h => {
      h.cuff = new Cuff(h);
      h.cuff.set(1);
      sleeve(h, M.wool, {from: 0.016, long: 0.8, a: 0.054, h: 0.047, grow: 0.45, seed: 5, fold: 1.3, thick: 0.004});
      hem(h, M.wool, {from: 0.017, a: 0.0545, h: 0.0475, r: 0.0042});
    };
  cast = {left: one('theo', true, shirt), right: one('theo', false, shirt), coat: one('theo', false, coat), herRight: one('caretaker', false, dress), herLeft: one('caretaker', true, dress)};
  cast.right.cuff.set(1);
  return {desk, cast};
}
const only = (...who) => {
  for (const h of Object.values(cast)) h.g.visible = who.includes(h);
};
const base = (S, more) => ({scene: S.desk.scene, before: cam => S.desk.before(cam), ...more});

// ---------- 1. rain on the window, a damp telegram, and a cuff that will not close ----------
const WRIST = V(0.535, 1.262, 0.47);
const arm = (h, t) => {
  h.g.position.copy(WRIST).add(V(0.0016 * Math.sin(t * 2.3), 0.002 * Math.sin(t * 1.7 + 1), 0));
  h.g.rotation.set(-7 * DEG, 84 * DEG, 4 * DEG, 'YXZ');
};
const edge = (h, u, v, off) => h.cuff.g.localToWorld(h.cuff.frame(u, v, off).at);
export const window1 = (P, long) => {
  const S = stage(P),
    {left, right} = S.cast,
    shut = way([0, 0.3], [1.1, 0.3], [2.3, 0.66], [2.7, 0.66], [2.95, 0.3], [3.7, 0.24], [5.0, 0.7], [5.5, 0.7], [5.8, 0.34], [7, 0.3]),
    off = way([0, 0.6], [0.7, 0], [2.7, 0], [3.0, 0.8], [3.5, 1], [4.1, 0], [5.55, 0], [5.9, 0.9], [7, 1]); // the hand lets go when the cloth has slipped
  return base(S, {
    view: glide(long, {pos: V(0.31, 1.29, 1.2), look: V(0.36, 1.155, 0), fov: 29}, {pos: V(0.36, 1.3, 1.12), look: V(0.39, 1.17, 0)}, [V(0.4, 1.17, 0.05), V(0.56, 1.26, 0.5), 0.3, 0.62], 0.012),
    each: t => {
      S.desk.each(t + 3);
      only(left, right);
      const k = shut(t);
      left.pose(between(POSE.rest, POSE.hang, 0.4 + 0.1 * Math.sin(t * 1.3)));
      arm(left, t);
      left.cuff.set(k);
      left.g.updateMatrixWorld(true);
      const at = edge(left, 0.972, 0.5).add(V(0.024, 0.022, 0.044).multiplyScalar(off(t)));
      right.grab(at, V(0, 0.32, -1), V(0.84, -0.34, 0.42), 0.0065);
    }
  });
};

// ---------- 2. her hands take the cuff and fasten it ----------
export const fasten = (P, long) => {
  const S = stage(P),
    {left, herRight} = S.cast,
    shut = way([0, 0.34], [1.7, 0.36], [2.9, 0.9], [3.5, 1]);
  return base(S, {
    view: glide(long, {pos: V(0.44, 1.36, 1.0), look: V(0.52, 1.235, 0.47), fov: 27}, {pos: V(0.47, 1.35, 0.94), look: V(0.535, 1.235, 0.47)}, V(0.57, 1.26, 0.51), 0.009),
    each: t => {
      S.desk.each(t + 9.7);
      only(left, herRight);
      left.pose(between(POSE.rest, POSE.hang, 0.5));
      arm(left, t);
      left.cuff.set(shut(t));
      left.g.updateMatrixWorld(true);
      const near = smooth(0.1, 1.5, t) * (1 - smooth(4.3, 5.6, t)),
        away = 1 - near;
      herRight.grab(edge(left, 0.968, 0.5).add(V(-0.42, 0.17, 0.2).multiplyScalar(away)), V(0, 0.3, -1), V(-0.86, 0.2, 0.46), 0.0065);
    }
  });
};

// ---------- 3. his sleeve opens the folded proof, and she smooths it flat ----------
const plain = S => {
  const {desk} = S;
  Object.assign(desk.proof, {at: 0.5, soft: 0.004});
  desk.proof.g.rotation.set(0, 0, 0);
  desk.light();
  desk.proof.g.visible = desk.sums.g.visible = true;
  desk.strip.g.visible = desk.book.visible = desk.pencil.visible = desk.flip.g.visible = false;
};
export const proof = (P, long) => {
  const S = stage(P),
    {coat, herRight} = S.cast,
    at = DESK.clone().add(V(0, 0.006, 0)),
    open = way([0, 177], [0.72, 176], [1.3, 96], [1.75, 34], [2.0, 22], [2.3, 30], [2.7, 27], [3.9, 27], [5.1, 4], [6, 2.5]),
    pass = path([0, V(-0.6, 0.09, 0.13)], [0.5, V(-0.31, 0.055, 0.08)], [1.6, V(0.27, 0.085, 0.03)], [1.85, V(0.28, 0.1, 0.03)], [2.9, V(-0.66, 0.2, 0.26)]),
    press = path([0, V(-0.36, 0.2, -0.32)], [2.7, V(-0.36, 0.2, -0.32)], [3.8, V(-0.03, 0.012, -0.05)], [5.1, V(0.095, 0.002, -0.035)], [5.8, V(0.1, 0.002, -0.035)], [7.3, V(-0.36, 0.2, -0.32)]);
  return base(S, {
    first: () => plain(S),
    view: glide(long, {pos: V(1.93, 1.36, 1.3), look: V(1.85, 0.75, 0.665), fov: 28}, {pos: V(1.88, 1.27, 1.17), look: V(1.835, 0.75, 0.66)}, at, 0.0075),
    each: t => {
      S.desk.each(t + 16.8);
      only(...(t < 2.9 ? [coat] : []), ...(t > 2.6 && t < 7.4 ? [herRight] : []));
      const o = open(t);
      S.desk.proof.lay({open: o, curl: 0.12 + 0.5 * smooth(2.2, 5.1, t) * 0.3, crease: o > 60 ? 0 : 0.25 + 0.75 * smooth(4, 28, o), cross: 0.35});
      coat.pose(between(POSE.hang, POSE.rest, 0.3));
      coat.g.rotation.set(-6 * DEG, -62 * DEG, 14 * DEG, 'YXZ');
      coat.g.position.copy(at).add(pass(t));
      herRight.pose(between(POSE.rest, POSE.flat, 0.35 + 0.5 * smooth(3.4, 4.4, t)));
      herRight.reach(at.clone().add(press(t)), [(-14 + 6 * smooth(3.6, 4.6, t)) * DEG, -146 * DEG, 0], [2, 3, 4]);
    }
  });
};

// ---------- 4. the printed name, his thumb, and the page in another hand ----------
export const label = (P, long) => {
  const S = stage(P),
    {left} = S.cast,
    at = DESK.clone().add(V(0, 0.006, 0)),
    T = at.clone().add(V(-0.0385, 0.0012, 0.0135)), // where the printer has set the T
    slide = path([0, V(-0.09, 0.012, 0.075)], [1.2, V(-0.09, 0.012, 0.075)], [2.4, V(0.0, 0.004, 0.002)], [2.75, V(0, 0, 0)]);
  return base(S, {
    first: () => {
      plain(S);
      S.desk.light(0.17, 0.12, -0.22, 1.55);
      S.desk.proof.lay({open: 2.5, curl: 0.2, crease: 0.28});
    },
    view: glide(long, {pos: V(1.79, 1.165, 1.045), look: V(1.812, 0.775, 0.655), fov: 24}, {pos: V(1.915, 1.085, 0.95), look: V(1.896, 0.775, 0.64)}, [at.clone().add(V(0, 0, 0.012)), S.desk.sums.g.position.clone().add(V(-0.035, 0, -0.02)), 0.42, 0.58], 0.0065),
    each: t => {
      S.desk.each(t + 24.8);
      only(left);
      left.cuff.set(1);
      const p = T.clone().add(slide(t));
      left.pose(between(POSE.rest, POSE.steady, 0.7));
      left.g.rotation.set(-10 * DEG, -24 * DEG, 8 * DEG, 'YXZ');
      left.g.position.set(0, 0, 0);
      const pad = left.pad(1);
      left.g.position.copy(p).sub(pad).add(V(-0.004, 0, 0));
      left.touch({1: p});
    }
  });
};

// ---------- 5. he lifts the proof to the light and turns it face down ----------
export const turn = (P, long) => {
  const S = stage(P),
    {left} = S.cast,
    leaf = S.desk.flip,
    over = way([0, 34], [0.65, 84], [0.9, 88], [1.45, 176], [1.7, 180]),
    away = way([0, 0], [1.08, 0], [1.75, 1]);
  let hold = null; // where he last had it
  return base(S, {
    first: () => {
      plain(S);
      S.desk.proof.g.visible = false;
      leaf.g.visible = true;
      S.desk.light(0.12, 0.16, 0.46, 1.25);
    },
    view: glide(long, {pos: V(1.865, 1.17, 1.2), look: V(1.835, 0.835, 0.62), fov: 25}, {pos: V(1.865, 1.16, 1.18), look: V(1.838, 0.745, 0.62)}, [DESK.clone().add(V(0, 0.09, 0.02)), DESK.clone().add(V(0, 0.01, 0.05)), 0.4, 0.75], 0.0065),
    each: t => {
      S.desk.each(t + 33.6);
      only(...(t < 1.76 ? [left] : []));
      left.cuff.set(1);
      const a = over(t),
        k = clamp01(a / 180);
      leaf.soft = mix(0.09, 0.012, smooth(0.6, 1, k));
      leaf.g.position.copy(DESK).add(V(-0.01, 0.0055 + 0.004 * smooth(0.5, 1, k), 0.09 - 0.12 * smooth(0.1, 1.45, t)));
      leaf.lay({open: a, curl: -0.35 * Math.sin(k * Math.PI)});
      const q = leaf.spot(0.62, 0),
        free = away(t);
      if (!free) hold = {at: q.at.add(V(0.008, 0, 0)), out: q.out};
      left.grab(hold.at.clone().add(V(-0.34, 0.06, 0.1).multiplyScalar(free)), hold.out, V(-1, 0.1, 0.35), 0.003 + 0.016 * smooth(0, 0.2, free));
    }
  });
};

// ---------- 7. the label without a name, beside her notebook ----------
export const strip = (P, long) => {
  const S = stage(P),
    {herRight} = S.cast,
    at = DESK.clone().add(V(0.075, 0.0052, 0.012)),
    from = path([0, V(0.12, 0, -0.2)], [0.15, V(0.115, 0, -0.19)], [1.55, V(0, 0, 0)]),
    lift = way([1.6, 0], [2.5, 1]);
  return base(S, {
    first: () => {
      const d = S.desk;
      d.light(0.16, 0.1, -0.2, 1.45);
      d.proof.g.visible = d.sums.g.visible = d.flip.g.visible = d.pencil.visible = false;
      d.strip.g.visible = d.book.visible = true;
      d.book.position.copy(DESK).add(V(-0.105, 0.004, 0));
      d.book.rotation.y = 0.07;
      d.strip.lay({curl: 0.1});
    },
    view: glide(long, {pos: V(1.8, 1.17, 1.02), look: V(1.822, 0.775, 0.64), fov: 24}, {pos: V(1.82, 1.14, 0.985), look: V(1.832, 0.775, 0.64)}, at, 0.0065),
    each: t => {
      S.desk.each(t + 46.7);
      only(herRight);
      const p = at.clone().add(from(t));
      S.desk.strip.g.position.copy(p);
      S.desk.strip.g.rotation.y = -0.05 + 0.2 * from(t).z;
      const k = lift(t);
      herRight.pose(between(POSE.rest, POSE.flat, 0.45 - 0.3 * k));
      herRight.reach(p.clone().add(V(0.02, 0.0012, -0.026)).add(V(0.13, 0.13, -0.3).multiplyScalar(k)), [-17 * DEG, -158 * DEG, 0], [2, 3, 4]);
    }
  });
};

// ---------- 8. a pencil, offered with its blunt end first ----------
export const pencil = (P, long) => {
  const S = stage(P),
    {herRight} = S.cast,
    near = path([0, V(0.1, 0.06, -0.12)], [1.5, V(0, 0, 0)], [2.2, V(0, 0, 0)], [5.4, V(-0.005, 0.002, 0.008)]),
    way0 = V(-0.42, -0.16, 0.9).normalize(); // from the point to the blunt end
  return base(S, {
    first: () => {
      const d = S.desk;
      d.light(0.1, 0.2, 0.12, 1.0);
      d.proof.g.visible = d.sums.g.visible = d.flip.g.visible = false;
      d.strip.g.visible = d.book.visible = d.pencil.visible = true;
      d.book.position.copy(DESK).add(V(-0.115, 0.004, -0.085));
      d.strip.g.position.copy(DESK).add(V(0.065, 0.0052, -0.075));
      d.strip.g.rotation.y = -0.05;
    },
    view: glide(long, {pos: V(1.735, 1.02, 1.12), look: V(1.85, 0.853, 0.62), fov: 25}, {pos: V(1.74, 1.01, 1.09), look: V(1.85, 0.856, 0.62)}, [V(1.84, 0.88, 0.74), V(1.835, 0.88, 0.77), 0.1, 0.4], 0.0045),
    each: t => {
      S.desk.each(t + 50.3);
      only(herRight);
      const tip = V(1.9, 0.904, 0.645).add(near(t)),
        p = S.desk.pencil;
      p.position.copy(tip);
      p.quaternion.setFromUnitVectors(V(0, 0, 1), way0);
      herRight.grab(tip.clone().addScaledVector(way0, 0.04), V(-0.35, 0.9, 0.0), way0.clone().negate().add(V(0.25, 0.3, 0)), 0.0074);
    }
  });
};
