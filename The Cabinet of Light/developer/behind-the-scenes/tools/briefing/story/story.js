// The story film, one picture at a time. make_media.py puts this file into the game's own page, in the place of the game's 3D picture. So the
// film is taken in the very rooms the crew will walk into. Several browsers open the page at once, and each asks frame() for its own stretch.
import '../../../games/cabinet-of-light/art3d/src/index.js';
import * as THREE from 'three';
import {Lens, Lettering, finish, rng, smooth, W, H} from './look.js';
import {street, chairs, benches, cabinet, sheet, alive, last} from './rooms.js';
import {train} from './train.js';
import jost from './Jost.ttf';

const FPS = 24,
  SAND = '#F1E8D8',
  LEFT = 112,
  YEAR = {y: -0.47, height: 1.32};
// The cuts follow the music, a stretch of Chopin's prelude in D flat. Its bars begin at 2.0, 5.3, 8.4, 11.7, 15.2, 18.4, 21.5, 24.8, 28.2, 31.7, 35.0, 38.3, 41.8, 45.1, 48.5 and 51.9 s.
export const SHOTS = [
  {from: 0, to: 8.43, light: 2, shade: 0.45, title: '1927', in: 1.75, words: 2.9, lines: ['Brussels, a wet Sunday night in October.'], make: street},
  {from: 8.43, to: 15.2, lines: ['Tomorrow Albert Einstein and Marie Curie will sit here,', 'with the greatest physicists alive.'], make: chairs},
  {from: 15.2, to: 21.5, light: 1.55, lines: ['Theo Maes built four benches for them.', 'Each one shows what light and electrons really do.'], make: benches},
  {from: 21.5, to: 28.25, light: 1.35, lines: ['An hour ago he took the night train.', 'His daughter is having her first child.'], make: train},
  {from: 28.25, to: 34.96, light: 1.45, lines: ['His notes are locked in this cabinet.', 'Tomorrow you show his benches in his place.'], make: cabinet},
  {from: 34.96, to: 41.8, lines: ['The fourth bench has stopped working.', 'He does not know why.'], make: sheet, cut: true},
  {from: 41.8, to: 48.45, cut: true, words: 0.5, lines: ['Every bench hides a number.', 'Four numbers open the cabinet.'], make: alive},
  {from: 48.45, to: 55.5, title: 'OPEN IT', end: true, lines: ['The caretaker locks the hall at midnight.'], make: last}
];
const CREDITS = 'Music: Chopin, Prelude in D flat, played by Jeannette Fang for Musopen, CC0.  Furniture and surfaces: Poly Haven, CC0.';

const out = Object.assign(document.createElement('canvas'), {width: W, height: H}),
  g = out.getContext('2d', {willReadFrequently: true}),
  many = +new URLSearchParams(location.search).get('n') || 64; // how many points of the lens each picture is made from
let P, lens, letters, post, random;
let now = -1,
  takes = [],
  take = -1,
  done = 0; // the shot, its takes, the take, and how many pictures of it have gone by

function ready() {
  P = CABINET3D.picture();
  CABINET3D.hold(true);
  P.size = () => {};
  P.held = true;
  P.r.setPixelRatio(1);
  P.r.setSize(W, H, false);
  P.out.mirror.setSize(W, H);
  P.dark = P.darkTo = 0;
  P.film = new THREE.PointLight('#ffffff', 0, 9, 1.8); // one more lamp, for a shot that asks for it
  P.hall.add(P.film);
  lens = new Lens(P.r, many);
  letters = new Lettering(P.r);
  post = finish(P.r, lens, P.post.grade.material, letters);
  const u = post.grade.uniforms;
  u.uRes.value.set(W, H);
  u.uFrame.value.set(0, 0, 1, 1);
  u.uDark.value = 0;
  u.uEdge.value = 0.4;
  u.uGrain.value = 0.03;
}
// the rooms as they stand before the crew comes in, with one place in the light
function begin(T) {
  let seed = rng(1927 + now * 10 + take);
  Math.random = () => seed();
  P.room.lamps.forEach(l => {
    l.k = 1;
  });
  Object.assign(P.key, {intensity: 135});
  Object.assign(P.up, {intensity: 15});
  Object.assign(P.cool, {intensity: 10});
  Object.assign(P.sky, {intensity: 0.4});
  P.hall.environmentIntensity = 0.75;
  P.fur.bulbs.emissiveIntensity = 2.6;
  P.fur.shades.emissiveIntensity = 0.24;
  if (!T.place) return;
  GAME.S = GAME.E.fresh();
  GAME.S.bare = !!T.bare;
  GAME.screen.wipe();
  P.t = 0;
  P.face(T.place);
  if (T.spot) Object.assign(P.spotAt, T.spot);
  P.film.intensity = T.film ? T.film.k : 0;
  if (T.film) {
    P.film.position.copy(T.film.pos);
    P.film.color.set(T.film.color);
  }
  P.cue('cover');
  if (T.bare) P.cue('bare');
  if (T.first) T.first(GAME.S);
  for (let i = 0; i < 96; i++) step(T, null);
}
function step(T, t, was) {
  if (T.each && t != null) T.each(t, GAME.S, was);
  if (!T.place) return;
  if (GAME.screen.draw()) CABINET3D.fresh('screen');
  P.state(GAME.project(), true);
  P.busy = 1;
  P.t += 1 / FPS;
  P.update(1 / FPS);
}

function line(s, x, y, size, a, align = 'left', weight = 500, space = 0.09) {
  g.globalAlpha = a;
  g.fillStyle = SAND;
  g.font = `${weight} ${size}px Jost`;
  g.letterSpacing = `${size * space}px`;
  g.textAlign = align;
  g.fillText(s, x + (align === 'center' ? (size * space) / 2 : 0), y);
  g.globalAlpha = 1;
}
// how bright the brightest parts of the ground behind the words are, so that the words can be checked against it
function ground(x, y, w, h) {
  const d = g.getImageData(x, y, w, h).data,
    v = [],
    f = c => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  for (let i = 0; i < d.length; i += 28) v.push(0.2126 * f(d[i]) + 0.7152 * f(d[i + 1]) + 0.0722 * f(d[i + 2]));
  v.sort((a, b) => a - b);
  return v[Math.floor(v.length * 0.995)];
}

function draw(i, check, plain) {
  const time = i / FPS,
    n = Math.max(
      0,
      SHOTS.findIndex(s => time < s.to - 1e-6)
    ),
    s = SHOTS[n],
    t = time - s.from,
    long = s.to - s.from;
  if (n !== now) {
    now = n;
    takes = [].concat(s.make(P, long, GAME));
    take = -1;
    letters.set(s.title, s.end ? 1.5 : YEAR.height);
  }
  // several takes share one shot when the picture jumps and the words stay
  const k = takes.length - 1 - [...takes].reverse().findIndex(q => t >= (q.at || 0) - 1e-6),
    T = takes[k],
    t0 = t - (T.at || 0),
    pic = Math.round(t0 * FPS);
  if (k !== take || pic < done - 1) {
    take = k;
    done = 0;
    begin(T);
  }
  for (; done <= pic; done++) step(T, done / FPS, (done - 1) / FPS);
  P.hall.updateMatrixWorld(true);
  P.key.shadow.needsUpdate = P.spot.shadow.needsUpdate = P.r.shadowMap.needsUpdate = true;
  lens.shoot(T.scene, d => T.view(t0 + d), T.before);

  const start = s.in ?? (s.end ? 0.9 : 0.7),
    a = smooth(start, start + (s.end ? 1.3 : 1.1), t);
  if (s.title) letters.place(0, s.end ? 0.42 : YEAR.y, a, Math.max(0, t - start), s.end ? {turn: 0, push: 0.9} : {left: (LEFT / W) * 2 - 1});
  else letters.group.visible = false;
  post.grade.uniforms.uTime.value = time;
  P.r.toneMapping = THREE.ACESFilmicToneMapping;
  P.r.toneMappingExposure = plain || s.light || 1.28;
  if (plain) letters.group.visible = false;
  P.r.setScissorTest(false);
  post.composer.render();
  g.globalAlpha = 1;
  g.drawImage(P.el, 0, 0, W, H);
  if (plain) return;

  // a soft shade for the words to stand on
  const first = s.words ?? 1.5,
    q = g.createLinearGradient(0, H * (s.end ? 0.74 : 0.58), 0, H),
    v = smooth(first - 1, first + 0.1, t) * (s.shade ?? 1);
  q.addColorStop(0, 'rgba(2,3,6,0)');
  q.addColorStop(0.5, `rgba(2,3,6,${0.62 * v})`);
  q.addColorStop(1, `rgba(2,3,6,${0.86 * v})`);
  g.fillStyle = q;
  g.fillRect(0, H * 0.5, W, H * 0.5);
  const size = 43,
    rows = s.lines.map((w, j) => ({s: w.toUpperCase(), y: s.end ? 934 : 978 - (s.lines.length - 1 - j) * 70, a: smooth(first + j * 0.9, first + 0.9 + j * 0.9, t)}));
  const report =
    check &&
    rows.map(w => {
      g.font = `500 ${size}px Jost`;
      g.letterSpacing = `${size * 0.09}px`;
      const wide = g.measureText(w.s).width,
        l = ground(s.end ? (W - wide) / 2 : LEFT, w.y - 36, Math.min(wide, W - LEFT), 44);
      return {wide: Math.round(wide), contrast: +((0.81 + 0.05) / (l + 0.05)).toFixed(1)};
    });
  for (const w of rows) line(w.s, s.end ? W / 2 : LEFT, w.y, size, w.a, s.end ? 'center' : 'left');
  if (s.end) line(CREDITS, W / 2, 1026, 24, smooth(2.6, 3.6, t), 'center', 400, 0.03);
  const next = SHOTS[n + 1],
    off = s.end ? 1.3 : 0.45,
    dark = Math.max(s.cut ? 0 : 1 - smooth(0, n ? 0.55 : 1.4, t), next && next.cut ? 0 : smooth(long - off, long - 0.04, t));
  if (dark > 0) {
    g.globalAlpha = dark;
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, H);
    g.globalAlpha = 1;
  }
  return report;
}
window.FILM = {
  // the picture alone, without words, as bright as paper needs it
  plate: (i, light) => {
    draw(i, false, light);
    return out.toDataURL('image/jpeg', 0.92);
  },
  long: SHOTS[SHOTS.length - 1].to,
  frame: i => {
    draw(i);
    return out.toDataURL('image/jpeg', 0.96);
  },
  look: i => {
    const a = performance.now(),
      q = draw(i, true),
      url = out.toDataURL('image/jpeg', 0.92);
    return [url, `${Math.round(performance.now() - a)} ms ${JSON.stringify(q)}`];
  }
};
document.addEventListener(
  'game-ready',
  async () => {
    const f = new FontFace('Jost', `url(${jost})`, {weight: '100 900'});
    document.fonts.add(await f.load());
    ready();
    window.FILM.ready = true;
  },
  {once: true}
);
