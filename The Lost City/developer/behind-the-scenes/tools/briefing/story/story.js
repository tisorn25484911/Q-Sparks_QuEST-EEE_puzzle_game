// The story film, one frame at a time. make_media.py opens this page in several browsers at once and calls open() and frame().
import * as THREE from 'three';
import { Lettering, smooth } from './look.js';
import { Colony } from './colony.js';
import { Listening } from './listening.js';
import { Wayfarer, Dawn } from './wayfarer.js';
import { Laboratory, Doorway } from './laboratory.js';
import { Inside } from './inside.js';

const FPS = 24, W = 1920, H = 1080, SAND = '#F1E8D8', year = {y: -0.47, height: 1.4}, LEFT = 112;
// The cuts follow the music: each bar lasts about seven seconds, and the deep notes fall on 24.0, 30.9, 37.9, 44.8 and 51.5. The melody's
// loudest note, at 55.1, brings the title. say: when each line begins, in a shot too short for the usual pace.
export const SHOTS = [
  {from: 0, to: 7.9, title: '2078', lines: ['War begins with the Engineered,', 'on a colony world far from the Sun.'], make: (r, l) => new Colony(r, l)},
  {from: 7.9, to: 16.9, light: 1.35, title: '2100', lines: ['A coded signal, repeating, from Earth.', 'No one has called Earth home for a generation.'], make: (r, l) => new Listening(r, l)},
  {from: 16.9, to: 24, light: 1.75, title: '2102', lines: ['You are the scout crew of the Wayfarer.', 'You have been sent back.'], make: (r, l) => new Wayfarer(r, l)},
  {from: 24, to: 30.9, lines: ['The signal comes from a laboratory under the ruins.', 'Four capsules. In each, one molecule.'], make: (r, l) => new Laboratory(r, l, false)},
  {from: 30.9, to: 37.9, cut: true, lines: ['Somebody hid a code inside them.'], make: (r, l) => new Laboratory(r, l, true)},
  {from: 37.9, to: 44.8, cut: true, shade: 0.5, lines: ['The code opens a marble door.', 'What lies behind it could end the war.'], make: (r, l) => new Doorway(r, l)},
  // what is inside, too quick to give anything away, and then the first door again, still shut
  {from: 44.8, to: 51.55, cut: true, light: 1.35, say: [0.25, 5.3], lines: ['Room after room lies in the dark,', 'and then another locked door.'], make: r => new Inside(r)},
  {from: 51.55, to: 55.1, cut: true, say: [0.5], lines: ['But first you need the code.'], make: (r, l) => new Doorway(r, l, true)},
  {from: 55.1, to: 61.8, title: 'FIND IT', end: true, light: 1.3, lines: ['And find out why you were called home.'], make: (r, l) => new Dawn(r, l)}
];
const CREDITS = 'Earth and Moon imagery: Solar System Scope, CC BY 4.0, based on NASA imagery.  Music: Observing the Star by yd, CC0.';

const K = +new URLSearchParams(location.search).get('k') || 1;   // draw K times larger and shrink, so that thin steelwork does not flicker
const gl = document.createElement('canvas'), veil = document.createElement('canvas'), v = veil.getContext('2d'), out = document.getElementById('c'), g = out.getContext('2d', {willReadFrequently: true}); out.width = W; out.height = H;
const r = new THREE.WebGLRenderer({canvas: gl, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
r.setPixelRatio(K); r.setSize(W, H, false); g.imageSmoothingQuality = 'high'; r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
let busy = 0; THREE.DefaultLoadingManager.onStart = THREE.DefaultLoadingManager.onProgress = (_, done, all) => { busy = all - done; };
let now = -1, shot, letters;

async function open(n) {   // build one shot, and wait for its pictures
  if (n === now) return; now = n; const S = SHOTS[n]; letters = new Lettering(r, S.title || 'I', S.end ? {height: 1.72, gap: 0.6, depth: 0.24} : {height: year.height});
  r.toneMappingExposure = S.light || 1.2; shot = S.make(r, letters); shot.post.setSize(W, H); do await new Promise(ok => setTimeout(ok, 60)); while (busy); await shot.wait;
}
function line(s, x, y, size, a, align = 'left', weight = 500, space = 0.09) {
  g.globalAlpha = a; g.fillStyle = SAND; g.font = `${weight} ${size}px Jost`; g.letterSpacing = `${size * space}px`; g.textAlign = align; g.fillText(s, x + (align === 'center' ? size * space / 2 : 0), y); g.globalAlpha = 1;
}
// Ground behind the words: how bright its brightest parts are, so that the words can be checked against it.
function ground(x, y, w, h) { const d = g.getImageData(x, y, w, h).data, v = [], f = c => (c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; for (let i = 0; i < d.length; i += 28) v.push(0.2126 * f(d[i]) + 0.7152 * f(d[i + 1]) + 0.0722 * f(d[i + 2])); v.sort((a, b) => a - b); return v[Math.floor(v.length * 0.995)]; }

async function draw(time, check) {
  const n = Math.max(0, SHOTS.findIndex(s => time < s.to - 1e-6)), S = SHOTS[n]; await open(n); const t = time - S.from, long = S.to - S.from, off = S.end ? 0.9 : 0.45;
  const a = smooth(S.end ? 0.9 : 0.7, S.end ? 2.2 : 1.7, t); if (S.title) letters.place(0, S.end ? 0.33 : year.y, a, t - 0.7, S.end ? {turn: 0, push: 0.9} : {left: LEFT / W * 2 - 1}); else letters.group.visible = false;
  shot.draw(t, long, H * K); g.globalAlpha = 1; g.drawImage(gl, 0, 0, W, H);
  // a soft shade for the words to stand on
  const shade = S.say ? 1 : smooth(0.5, 1.6, t); if (S.end) { const q = g.createLinearGradient(0, H * 0.62, 0, H); q.addColorStop(0, 'rgba(2,3,6,0)'); q.addColorStop(0.3, `rgba(2,3,6,${0.66 * shade})`); q.addColorStop(1, `rgba(2,3,6,${0.84 * shade})`); g.fillStyle = q; g.fillRect(0, H * 0.62, W, H * 0.38); }
  else { const q = g.createLinearGradient(0, H * 0.6, 0, H); q.addColorStop(0, 'rgba(2,3,6,0)'); q.addColorStop(0.55, `rgba(2,3,6,${0.66 * shade})`); q.addColorStop(1, `rgba(2,3,6,${0.86 * shade})`);
    if (!S.shade) { g.fillStyle = q; g.fillRect(0, H * 0.6, W, H * 0.4); } else { veil.width = W; veil.height = H; v.fillStyle = q; v.fillRect(0, H * 0.6, W, H * 0.4); const e = v.createLinearGradient(W * S.shade, 0, W * (S.shade + 0.26), 0); for (let k = 0; k <= 8; k++) e.addColorStop(k / 8, `rgba(0,0,0,${1 - smooth(0, 1, k / 8)})`); v.globalCompositeOperation = 'destination-in'; v.fillStyle = e; v.fillRect(0, 0, W, H); g.drawImage(veil, 0, 0); } }   // shade: how far across it reaches, when there is something bright on the right
  const size = 43, rows = S.lines.map((s, i) => ({s: s.toUpperCase(), y: S.end ? 826 : 978 - (S.lines.length - 1 - i) * 70, a: S.say ? smooth(S.say[i], S.say[i] + 0.45, t) : smooth(1.5 + i * 0.9, 2.4 + i * 0.9, t)}));
  const report = check && rows.map(w => { g.font = `500 ${size}px Jost`; g.letterSpacing = `${size * 0.09}px`; const wide = g.measureText(w.s).width, l = ground(S.end ? (W - wide) / 2 : LEFT, w.y - 36, Math.min(wide, W - LEFT), 44); return {wide: Math.round(wide), contrast: +(((0.81 + 0.05) / (l + 0.05)).toFixed(1))}; });
  for (const w of rows) line(w.s, S.end ? W / 2 : LEFT, w.y, size, w.a, S.end ? 'center' : 'left');
  if (S.end) line(CREDITS, W / 2, 1022, 24, smooth(2.6, 3.6, t), 'center', 400, 0.03);
  const dark = Math.max(S.cut ? 0 : 1 - smooth(0, n ? 0.55 : 1.1, t), SHOTS[n + 1]?.cut ? 0 : smooth(long - off, long - 0.04, t)); if (dark > 0) { g.globalAlpha = dark; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  return report;
}
window.draw = async t => { const a = performance.now(), q = await draw(t, true); return `${Math.round(performance.now() - a)} ms ${JSON.stringify(q)}`; };
window.frame = async i => { await draw(i / FPS); return out.toDataURL('image/jpeg', 0.96); };
window.info = () => { const x = r.getContext(), e = x.getExtension('WEBGL_debug_renderer_info'); return e && x.getParameter(e.UNMASKED_RENDERER_WEBGL); };
Promise.all(['400', '500', '600'].map(w => document.fonts.load(`${w} 40px Jost`))).then(() => { window.done = true; });
