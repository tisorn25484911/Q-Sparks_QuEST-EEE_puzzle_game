// The opening film of the second game, one picture at a time, made like the first one. make_media.py puts this file into the game's own page, in the
// place of the game's 3D picture, so the workshop in the film is the very room the crew will walk into. Several browsers open the page at once,
// and each asks frame() for its own stretch.
import '../../../games/cabinet-of-light-ii/art3d/src/index.js';
import * as THREE from 'three';
import {whenSettled} from '../../../games/cabinet-of-light-ii/art3d/src/models.js';
import {Lens, Lettering, finish, rng, smooth, W, H} from './look.js';
import {solid} from './lettering.js';
import * as hands from './hands.js';
import {stage, window1, fasten, proof, label, turn, strip, pencil} from './shots.js';
import {doors, four, last, PLATES} from './rooms.js';
import jost from './Jost.ttf';

const FPS = 24,
  SAND = '#F1E8D8',
  BRASS = '#DDB066',
  LEFT = 112,
  YEAR = {y: -0.47, height: 1.32},
  SIZE = 43,
  C = 'Caretaker',
  T = 'Theo';
// The cuts follow the music, the end of the same prelude as in the first film. Its bars begin at 6.7, 13.8, 21.8, 25.8, 30.6, 36.3, 40.1, 43.7, 47.3, 50.8, 52.7 and 55.6 s.
// lines: who speaks, the words, and the second of the shot in which they come in. A name stays when the next line is spoken by the same person
export const SHOTS = [
  {from: 0, to: 6.7, shade: 0.5, title: '1927', in: 0.9, lines: [[null, 'Brussels. The projection workshop.', 2.2]], make: window1},
  {from: 6.7, to: 13.8, lines: [[C, 'Your train, Theo.', 0.8], [T, 'My daughter’s having her baby.', 3.1]], make: fasten},
  {from: 13.8, to: 21.8, lines: [[T, 'I promised I’d be there.', 0.7], [C, 'Look what the printer sent.', 3.5]], make: proof},
  {from: 21.8, to: 30.6, lines: [[T, 'They’ve put my name on it.', 0.7], [C, 'Élise made that lens.', 4.0]], make: label},
  {from: 30.6, to: 36.3, lines: [[T, 'She signed the glass herself.', 0.5], [null, 'It’s in the upstairs cabinet.', 2.5]], make: (P, long) => [turn(P, 2.2), {...doors(P, long - 2.2), at: 2.2}]},
  {from: 36.3, to: 43.7, cut: true, lines: [[C, 'She left a page at each of the four benches.', 0.4], [null, 'You can start at any one.', 3.4]], make: four},
  {from: 43.7, to: 47.3, lines: [[C, 'I lock up at midnight.', 0.6]], make: strip},
  {from: 47.3, to: 52.7, lines: [[C, 'Let’s give her back her name.', 1.0]], make: pencil},
  {from: 52.7, to: 60, title: 'BEFORE MIDNIGHT', end: true, lines: [[null, 'Recover one mark at each bench and open her cabinet.', 1.9]], make: last}
];
const CREDITS = 'Music: Chopin, Prelude in D flat, played by Jeannette Fang for Musopen.  Sounds: BigSoundBank.  Furniture: Poly Haven.  Hands: MakeHuman.  All CC0.';

const out = Object.assign(document.createElement('canvas'), {width: W, height: H}),
  g = out.getContext('2d', {willReadFrequently: true}),
  many = +new URLSearchParams(location.search).get('n') || 64; // how many points of the lens each picture is made from. A take that is fine gets more, because glints far behind fall apart otherwise
let P, lens, letters, post;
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
  stage(P);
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
// the workshop as it stands before the crew comes in, with one place in the light
function begin(K) {
  let seed = rng(1927 + now * 10 + take);
  Math.random = () => seed();
  if (!K.place) {
    if (K.first) K.first();
    return;
  }
  P.room.lamps.forEach(l => (l.k = 1));
  GAME.S = GAME.E.fresh();
  P.t = 0;
  P.face(K.place);
  P.spot.position.copy(P.spotAt.pos);
  P.spot.target.position.copy(P.spotAt.tgt);
  P.spot.intensity = P.spotAt.k;
  if (K.first) K.first(GAME.S);
  for (let i = 0; i < 96; i++) step(K, null);
}
function step(K, t, was) {
  if (K.each && t != null) K.each(t, GAME.S, was);
  if (!K.place) return;
  P.state(GAME.project(), true);
  P.busy = 1;
  P.t += 1 / FPS;
  P.update(1 / FPS);
}

function line(s, x, y, size, a, align = 'left', weight = 500, space = 0.09, color = SAND) {
  g.globalAlpha = a;
  g.fillStyle = color;
  g.font = `${weight} ${size}px Jost`;
  g.letterSpacing = `${size * space}px`;
  g.textAlign = align;
  g.fillText(s, x + (align === 'center' ? (size * space) / 2 : 0), y);
  g.globalAlpha = 1;
}
const wide = s => {
  g.font = `500 ${SIZE}px Jost`;
  g.letterSpacing = `${SIZE * 0.09}px`;
  return g.measureText(s).width;
};
// a soft shade for the words to stand on, from this height down
function ground(from, k) {
  const q = g.createLinearGradient(0, from, 0, H);
  q.addColorStop(0, 'rgba(2,3,6,0)');
  q.addColorStop(0.5, `rgba(2,3,6,${0.62 * k})`);
  q.addColorStop(1, `rgba(2,3,6,${0.86 * k})`);
  g.fillStyle = q;
  g.fillRect(0, from, W, H - from);
}
// how bright the brightest parts of the ground behind the words are, so that the words can be checked against it
function behind(x, y, w, h) {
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
    // the two words of the end card stand under each other
    const [low, high] = (s.title || '').split(' ').reverse();
    letters.set(low, s.end ? 0.96 : YEAR.height);
    if (high) letters.mesh.add(new THREE.Mesh(solid(high), letters.face).translateY(1.42));
  }
  // several takes share one shot when the picture jumps and the words stay
  const k = takes.length - 1 - [...takes].reverse().findIndex(q => t >= (q.at || 0) - 1e-6),
    K = takes[k],
    t0 = t - (K.at || 0),
    pic = Math.round(t0 * FPS);
  if (k !== take || pic < done - 1) {
    take = k;
    done = 0;
    begin(K);
  }
  for (; done <= pic; done++) step(K, done / FPS, (done - 1) / FPS);
  K.scene.updateMatrixWorld(true);
  P.key.shadow.needsUpdate = P.spot.shadow.needsUpdate = P.r.shadowMap.needsUpdate = true;
  P.room.lamps.forEach(l => l.face(K.view(t0).pos)); // the film has a camera of its own
  lens.n = K.fine ? Math.round(many * 2.3) : many;
  lens.shoot(K.scene, d => K.view(t0 + d), K.before);

  const start = s.in ?? (s.end ? 0.8 : 0.7),
    a = smooth(start, start + (s.end ? 1.3 : 1.1), t);
  if (s.title) letters.place(0, s.end ? 0.25 : YEAR.y, a, Math.max(0, t - start), s.end ? {turn: 0, push: 0.9} : {left: (LEFT / W) * 2 - 1});
  else letters.group.visible = false;
  post.grade.uniforms.uTime.value = time;
  P.r.toneMapping = THREE.ACESFilmicToneMapping;
  P.r.toneMappingExposure = plain || K.light || s.light || 1.28;
  if (plain) letters.group.visible = false;
  P.r.setScissorTest(false);
  post.composer.render();
  g.globalAlpha = 1;
  g.drawImage(P.el, 0, 0, W, H);
  if (plain) return;

  const first = s.lines[0][2];
  ground(H * (s.end ? 0.74 : 0.58), smooth(first - 1, first + 0.1, t) * (s.shade ?? 1));
  // the names stand in brass in front of the words, and the words of one shot begin under each other
  const names = s.lines.filter(w => w[0]).map(w => wide(w[0].toUpperCase())),
    x = names.length ? LEFT + Math.round(Math.max(...names)) + 40 : LEFT,
    rows = s.lines.map(([who, w, at], j) => ({who: who && who.toUpperCase(), s: w.toUpperCase(), y: s.end ? 934 : 978 - (s.lines.length - 1 - j) * 70, a: smooth(at, at + 0.9, t)}));
  const report =
    check &&
    rows.map(w => {
      const long = wide(w.s),
        l = behind(s.end ? (W - long) / 2 : LEFT, w.y - 36, Math.min(long + x - LEFT, W - LEFT), 44);
      return {ends: Math.round(s.end ? (W + long) / 2 : x + long), contrast: +((0.81 + 0.05) / (l + 0.05)).toFixed(1)};
    });
  for (const w of rows) {
    if (w.who) line(w.who, LEFT, w.y, SIZE, w.a, 'left', 500, 0.09, BRASS);
    line(w.s, s.end ? W / 2 : x, w.y, SIZE, w.a, s.end ? 'center' : 'left');
  }
  if (s.end) line(CREDITS, W / 2, 1026, 24, smooth(3.2, 4.2, t), 'center', 400, 0.03);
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
  // one picture alone, without words, as bright as paper needs it. n: a name from PLATES, or a second of the film
  plate: (n, light) => {
    if (typeof n === 'number') {
      draw(Math.round(n * FPS), false, light);
      return out.toDataURL('image/jpeg', 0.92);
    }
    const K = PLATES[n](P, GAME);
    now = take = -1;
    if (K.day) P.cue('day', 1);
    begin(K);
    K.each && [1, 2, 3].forEach(i => step(K, i / FPS));
    for (let i = 0; i < 72; i++) step(K, 1);
    K.scene.updateMatrixWorld(true);
    P.key.shadow.needsUpdate = P.spot.shadow.needsUpdate = P.r.shadowMap.needsUpdate = true;
    P.room.lamps.forEach(l => l.face(K.view(0).pos));
    lens.n = Math.round(many * 2.3);
    lens.shoot(K.scene, () => K.view(0), K.before);
    letters.group.visible = false;
    P.r.toneMapping = THREE.ACESFilmicToneMapping;
    P.r.toneMappingExposure = K.light;
    P.r.setScissorTest(false);
    post.composer.render();
    g.globalAlpha = 1;
    g.drawImage(P.el, 0, 0, W, H);
    if (K.day) P.cue('day', 0);
    if (K.shade) ground(H * 0.46, K.shade);
    return out.toDataURL('image/jpeg', 0.92);
  },
  plates: Object.keys(PLATES),
  shots: SHOTS.map(({from, to, title, end, lines}) => ({from, to, title, end, lines})),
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
    await Promise.all(['700 40px Cardo', '400 40px Cardo', 'italic 400 40px Cardo', '600 40px Caveat'].map(n => document.fonts.load(n)));
    await hands.ready();
    ready();
    await new Promise(whenSettled);
    window.FILM.ready = true;
  },
  {once: true}
);
