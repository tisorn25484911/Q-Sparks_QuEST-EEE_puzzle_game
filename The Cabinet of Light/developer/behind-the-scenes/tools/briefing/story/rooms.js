// The shots that are taken in the game's own rooms. Each one says where the camera glides, what stays sharp and what happens meanwhile.
// Nothing here may give an answer away: the third tube is not lit, the window stays dark, and the screen never shows bands.
import {V, mix, smooth} from './look.js';

// An even glide from one place to another. sharp: what stays in focus, one point or two. wide: half the opening of the lens, in metres
const glide = (long, a, b, sharp, wide) => t => {
  const k = t / long,
    pos = a.pos.clone().lerp(b.pos, k),
    look = a.look.clone().lerp(b.look, k),
    p = sharp.isVector3 ? sharp : sharp[0].clone().lerp(sharp[1], smooth(sharp[2] ?? 0, sharp[3] ?? 1, k));
  return {pos, look, fov: mix(a.fov, b.fov ?? a.fov, k), focus: p.clone().sub(pos).dot(look.clone().sub(pos).normalize()), wide};
};

export const street = (P, long) => ({
  place: 'out.street',
  scene: P.out.scene,
  view: glide(long, {pos: V(-1.55, 0.6, 12.4), look: V(-0.25, 1.62, 0), fov: 34}, {pos: V(-0.85, 0.66, 9.5), look: V(-0.1, 1.82, 0)}, V(0, 1.6, 3.1), 0.03),
  each: (t, s) => {
    s.told.gate = t > 5.3;
  },
  before: cam => {
    P.out.rain.material.uniforms.uC.value.copy(cam.position);
    P.out.reflect(cam);
  }
});

export const chairs = (P, long) => ({
  place: 'hall',
  scene: P.hall,
  spot: {pos: V(-0.6, 4.3, 2.6), tgt: V(1.5, 0.4, 5.0), k: 95},
  film: {pos: V(4.6, 2.5, 6.9), k: 34, color: '#ffb765'},
  view: glide(long, {pos: V(-2.35, 1.06, 1.35), look: V(1.2, 0.36, 5.2), fov: 31}, {pos: V(-1.25, 1.1, 1.2), look: V(1.6, 0.36, 5.3)}, [V(1.3, 0.62, 3.75), V(1.3, 0.62, 4.7), 0.3, 1], 0.026)
});

export const benches = (P, long) => {
  const b = P.bench.tubes;
  return {
    place: 'tubes',
    scene: P.hall,
    view: glide(
      long,
      {pos: b.at(-1.25, 0.36, 1.18), look: b.at(-0.55, 0.2, 0), fov: 30},
      {pos: b.at(0.62, 0.4, 1.02), look: b.at(0.28, 0.24, -0.55), fov: 30},
      [b.at(-0.94, 0.26, 0.16), b.at(0.22, 0.28, 0.06), 0.18, 0.72],
      0.012
    )
  };
};

export const cabinet = (P, long) => ({
  place: 'cabinet.locked',
  scene: P.hall,
  view: glide(long, {pos: V(0.52, 1.5, -1.42), look: V(0.02, 1.3, -4), fov: 30}, {pos: V(0.2, 1.2, -2.86), look: V(0.0, 1.09, -4), fov: 28}, V(0, 1.085, -3.72), 0.013)
});

export const sheet = (P, long) => {
  const b = P.bench.slits;
  return {
    place: 'slits',
    scene: P.hall,
    view: glide(long, {pos: b.at(-1.95, 0.72, 2.35), look: b.at(0.02, 0.1, 0), fov: 36}, {pos: b.at(-1.5, 0.66, 2.1), look: b.at(0.06, 0.16, 0)}, b.at(0, 0.3, 0.1), 0.018),
    each: (t, s, was) => {
      if (t >= 3.3 && was < 3.3) {
        s.bare = true;
        P.cue('sheet');
      }
    }
  };
};

// Four quick looks at the benches as they come alive, two to a bar of the music
export const alive = (P, long, G) => {
  const {tubes, filters, plate, slits} = P.bench,
    tube = (x, y, z) => slits.world.localToWorld(V(x, y, z)), // the long tube lies at an angle on its bench
    take = 1.66;
  return [
    {
      at: 0,
      place: 'tubes',
      scene: P.hall,
      view: glide(take, {pos: tubes.at(0.12, 0.4, 0.82), look: tubes.at(-0.17, 0.26, 0), fov: 27}, {pos: tubes.at(0.02, 0.37, 0.7), look: tubes.at(-0.17, 0.27, 0)}, tubes.at(-0.16, 0.285, 0.02), 0.01),
      each: (t, s) => {
        s.tubes.coil = t > 0.12;
      }
    },
    {
      at: 1.65,
      place: 'filters',
      scene: P.hall,
      view: glide(
        take,
        {pos: filters.at(-0.42, 0.52, 0.98), look: filters.at(0.3, 0.27, 0), fov: 30},
        {pos: filters.at(-0.3, 0.48, 0.92), look: filters.at(0.34, 0.28, 0)},
        filters.at(0.5, 0.3, 0.04),
        0.01
      ),
      each: (t, s) => {
        if (t > 0.1) Object.assign(s.filters, {place: 'rail', x: 0.6, turn: Math.min(60, t * 40)});
      }
    },
    {
      at: 3.3,
      place: 'plate',
      scene: P.hall,
      first: s => {
        Object.assign(s.plate, {bright: 100, filter: null}); // the red one stands in the holder when the crew comes in, and would fly past the lens
      },
      view: glide(
        take,
        {pos: plate.at(0.46, 0.52, 1.06), look: plate.at(0.2, 0.25, 0), fov: 32},
        {pos: plate.at(0.56, 0.47, 0.94), look: plate.at(0.24, 0.25, 0)},
        plate.at(0.3, 0.28, 0.02),
        0.01
      ),
      each: (t, s) => {
        if (t > 0.06) s.plate.filter = 'violet';
        plate.frames.find(f => f.id === 'violet').g.visible = t > 0.5; // it hops into the holder just outside the picture, and its corner would show for a moment
      }
    },
    {
      at: 5.0,
      place: 'slits',
      scene: P.hall,
      bare: true,
      view: glide(take, {pos: tube(-1.3, 0.47, 0.62), look: tube(-0.42, 0.33, 0), fov: 33}, {pos: tube(-1.2, 0.45, 0.52), look: tube(-0.44, 0.33, 0)}, tube(-0.6, 0.335, 0.06), 0.01),
      each: (t, s) => {
        Object.assign(s.slits, {gun: 2, a: true, b: true, lamp: 3});
        if (!G.screen.count) for (let i = 0; i < 260; i++) G.screen.add(G.E.land(s.slits));
        for (let i = 0; i < 25; i++) G.screen.add(G.E.land(s.slits));
      }
    }
  ];
};

// The end card. The big lamp goes down, then the two on the wall, one after the other, while the last chord dies away
export const last = (P, long) => ({
  place: 'cabinet.locked',
  scene: P.hall,
  view: glide(long, {pos: V(0.34, 1.62, 1.5), look: V(0.4, 2.17, -4), fov: 41}, {pos: V(0.36, 1.66, 2.3), look: V(0.4, 2.17, -4), fov: 41}, V(0, 1.3, -3.8), 0.012),
  each: (t, s) => {
    const k = 1 - 0.9 * smooth(1.9, 3.1, t);
    if (t > 3.3) P.room.lamps[1].k *= 0.88;
    if (t > 4.4) P.room.lamps[0].k *= 0.88;
    s.lampsOut = t > 4.4 ? 4 : t > 3.3 ? 3 : 0;
    P.key.intensity = 135 * k;
    P.up.intensity = 15 * k;
    P.cool.intensity = 10 * (0.4 + 0.6 * k);
    P.sky.intensity = 0.4 * (0.3 + 0.7 * k);
    P.hall.environmentIntensity = 0.75 * (0.25 + 0.75 * k);
    P.fur.bulbs.emissiveIntensity = 2.6 * k;
    P.fur.shades.emissiveIntensity = 0.24 * k;
  }
});
