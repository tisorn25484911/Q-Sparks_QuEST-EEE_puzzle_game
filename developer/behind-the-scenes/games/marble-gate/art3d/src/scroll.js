// The city archive as a scroll, drawn in 3D below the archive terminal once it wakes. The rolled scroll rises out of
// the felt-covered trestle, unrolls between two wooden rollers with bronze ends, and then winds upward record by
// record while the terminal's scanner light reads each one. Every record it has read is struck out as not fitting.
// It illustrates a record-by-record search only: it never shows the archive's size or the maker's record.
// It keeps its own small renderer, so it can run beside the hall's scene; without WebGL 2 the page keeps its drawn scroll.
import * as THREE from 'three';
import { makePost, envFromPanels, cssTexture, cloneTex, fbm, clamp01, easeOutCubic, easeInOut, smooth } from './core.js';
import { fontsReady } from './hallart.js';

const P = new URLSearchParams(location.search);
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const S = {renderer: null, canvas: null, failed: false, built: false, host: null, raf: 0, last: 0, t: 0, seen: true, io: null, ro: null,
  state: null, pos: 0, from: 0, to: 0, moveT: 1, arrive: 0, reveal: 1, detachedAt: 0, painted: '', w: 0, h: 0, frozen: P.has('still3d')};

// the sheet's texture: rows of records, painted afresh as the scroll winds
const TW = 1536, TH = 640, ROW = 92, MID = TH / 2;
const SHEET_W = 2.3, SHEET_H = SHEET_W * TH / TW;

function init() {
  if (S.renderer) return true;
  if (S.failed || P.has('no3d')) return false;
  try {
    const canvas = document.createElement('canvas');
    canvas.className = 'mg3d-scroll'; canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl2', {antialias: false, alpha: false});
    if (!gl) throw new Error('WebGL 2 is not available');
    const renderer = new THREE.WebGLRenderer({canvas, context: gl});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); S.failed = true; stop(); canvas.remove(); window.dispatchEvent(new CustomEvent('mg3d-scroll-failed')); });
    S.renderer = renderer; S.canvas = canvas;
    return true;
  } catch (e) { console.warn('3D scroll disabled:', e.message); S.failed = true; return false; }
}

function build() {
  const r = S.renderer, scene = new THREE.Scene();
  scene.background = new THREE.Color(0x141c23);
  scene.fog = new THREE.Fog(0x141c23, 5, 11);
  const camera = new THREE.PerspectiveCamera(28, 2.6, 0.1, 30);
  const env = envFromPanels(r, {background: 0x0b0f13, room: 0x10151a, floor: 0x2a2620, panels: [
    {pos: [-3, 4, 2], size: [3, 2], color: '#FFE2B8', intensity: 6, lookAt: [0, 0, 0]},
    {pos: [4, 2, 3], size: [2, 2], color: '#BFD8E8', intensity: 2.5, lookAt: [0, 0, 0]},
    {pos: [0, 3, -4], size: [6, 1], color: '#9CCBBE', intensity: 1.2, lookAt: [0, 0, 0]}]});

  // the hall's marble wall behind, softly out of the light
  const marble = cssTexture('--img-marble');
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), new THREE.MeshStandardMaterial({map: cloneTex(marble, [2.2, 1.1]), color: 0x8F8B84, roughness: 0.6, envMap: env, envMapIntensity: 0.25}));
  wall.position.set(0, 1.2, -1.6); wall.receiveShadow = true; scene.add(wall);

  // the trestle: a felt-covered board with a wooden edge, and a slot the scroll rises from
  const wood = new THREE.MeshStandardMaterial({color: 0x7D6B55, roughness: 0.75, envMap: env, envMapIntensity: 0.3});
  const felt = new THREE.MeshStandardMaterial({color: 0x4A545C, roughness: 0.97, envMap: env, envMapIntensity: 0.15});
  const board = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.06, 1.9), [wood, wood, felt, wood, wood, wood]);
  board.position.set(0, -0.03, 0.2); board.receiveShadow = true; scene.add(board);
  const slot = new THREE.Mesh(new THREE.PlaneGeometry(SHEET_W + 0.34, 0.07), new THREE.MeshBasicMaterial({color: 0x07090b}));
  slot.rotation.x = -Math.PI / 2; slot.position.set(0, 0.002, 0); scene.add(slot);

  // the scroll: a parchment sheet between two rollers of dark wood with bronze ends
  const paint = document.createElement('canvas'); paint.width = TW; paint.height = TH;
  const tex = new THREE.CanvasTexture(paint); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const base = parchment();
  const sheetGeo = new THREE.PlaneGeometry(SHEET_W, SHEET_H, 48, 24);
  { // a gentle belly and a curl near each roller, as paper hangs
    const p = sheetGeo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), u = x / SHEET_W, v = y / SHEET_H; p.setZ(i, 0.025 * Math.cos(u * Math.PI) - 0.02 * Math.pow(Math.abs(v * 2), 6)); }
    sheetGeo.computeVertexNormals();
  }
  const sheetMat = new THREE.MeshStandardMaterial({map: tex, roughness: 0.88, side: THREE.DoubleSide, envMap: env, envMapIntensity: 0.2});
  const sheet = new THREE.Mesh(sheetGeo, sheetMat); sheet.castShadow = true; sheet.receiveShadow = true;
  const rollWood = new THREE.MeshStandardMaterial({color: 0x4E3B28, roughness: 0.55, envMap: env, envMapIntensity: 0.35});
  const bronze = new THREE.MeshStandardMaterial({color: 0xA58156, metalness: 1, roughness: 0.32, envMap: env, envMapIntensity: 1.1});
  const roller = () => {
    const g = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, SHEET_W + 0.12, 40), rollWood); rod.rotation.z = Math.PI / 2; rod.castShadow = true; g.add(rod);
    // grain bands, so the turning reads
    for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.053, 0.0035, 6, 40), rollWood); b.rotation.y = Math.PI / 2; b.position.x = -SHEET_W / 2 + (k + 0.5) * SHEET_W / 6; g.add(b); }
    for (const s of [-1, 1]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 40), bronze); cap.rotation.z = Math.PI / 2; cap.position.x = s * (SHEET_W / 2 + 0.085); cap.castShadow = true; g.add(cap);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 32, 16), bronze); knob.scale.set(0.8, 1, 1); knob.position.x = s * (SHEET_W / 2 + 0.15); knob.castShadow = true; g.add(knob);
      const mark = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.012, 0.02), rollWood); mark.position.set(s * (SHEET_W / 2 + 0.085), 0.07, 0); g.add(mark);
    }
    return g;
  };
  const scroll = new THREE.Group(), top = roller(), bottom = roller();
  scroll.add(sheet, top, bottom); scene.add(scroll);

  // the terminal's scanner: a thin teal light across the sheet at the reading line, with a bright spot sweeping along it
  const beamMat = new THREE.MeshBasicMaterial({color: new THREE.Color('#9CCBBE').multiplyScalar(1.5), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false});
  // two hairlines frame the row being read, so the light never sits on its words
  const RH = ROW / TH * SHEET_H, beam = new THREE.Group();
  for (const y of [-RH / 2, RH / 2]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(SHEET_W * 1.0, 0.004), beamMat); l.position.y = y; beam.add(l); }
  const spot = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.035), new THREE.MeshBasicMaterial({map: glowSprite(), color: new THREE.Color('#9CCBBE').multiplyScalar(1.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false}));
  const scan = new THREE.Group(); scan.add(beam, spot); spot.position.y = -RH / 2; scene.add(scan);
  const scanLight = new THREE.PointLight(0x9CCBBE, 0.35, 1.0, 2); scan.add(scanLight); scanLight.position.z = 0.25;

  // lights: the hall's warm floodlight from the upper left, a cool fill, and the room
  scene.add(new THREE.HemisphereLight(0xB9C6CF, 0x2A2420, 1.0));
  const key = new THREE.DirectionalLight(0xFFE0B5, 1.7); key.position.set(-2.6, 3.2, 3); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, {left: -2.5, right: 2.5, top: 2, bottom: -1, near: 0.5, far: 10}); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xBFD8E8, 0.55); fill.position.set(3, 1.2, 2.5); scene.add(fill);

  const post = makePost(r, scene, camera, {bloom: 0.32, radius: 0.5, threshold: 1.25, vignette: 0.42, grain: 0.025});
  S.sc = {scene, camera, sheet, sheetGeo, top, bottom, scroll, scan, spot, beam, beamMat, tex, paint, base, post, ready: false};
  fontsReady().then(() => { S.sc.ready = true; S.painted = ''; if (!S.raf) draw(); });
  S.built = true;
}

// aged parchment with fibres and foxing, painted once
function parchment() {
  const c = document.createElement('canvas'); c.width = TW; c.height = TH; const g = c.getContext('2d');
  g.fillStyle = '#E4D8BE'; g.fillRect(0, 0, TW, TH);
  const n = fbm(256, 5, 41), im = g.getImageData(0, 0, TW, TH), d = im.data;
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const v = n[(y % 256) * 256 + (x % 256)] - 0.5, e = Math.min(x, TW - x, y * 3, (TH - y) * 3) / 60, edge = e < 1 ? (1 - e) * 26 : 0, i = (y * TW + x) * 4;
    d[i] += v * 34 - edge; d[i + 1] += v * 30 - edge * 1.15; d[i + 2] += v * 24 - edge * 1.5;
  }
  g.putImageData(im, 0, 0);
  g.globalAlpha = 0.05; g.strokeStyle = '#6B5537';
  for (let k = 0; k < 420; k++) { const x = (k * 977) % TW, y = (k * 571) % TH; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + (k % 40), y + (k % 7) - 3); g.stroke(); }
  g.globalAlpha = 0.07; g.fillStyle = '#8A6A3A';
  for (let k = 0; k < 14; k++) { g.beginPath(); g.arc((k * 389) % TW, (k * 233) % TH, 8 + (k % 5) * 6, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  return c;
}
function glowSprite() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 32, 0, 64, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.setTransform(2, 0, 0, 1, -64, 0); g.fillRect(0, 0, 128, 64);
  return new THREE.CanvasTexture(c);
}

// paint the rows around the reading line; pos is the record under the scanner, fractional while the scroll winds
function paintRows(pos, sweep) {
  const sc = S.sc, st = S.state, g = sc.paint.getContext('2d');
  const key = `${pos.toFixed(3)}|${sweep.toFixed(2)}|${sc.ready}`;
  if (key === S.painted) return; S.painted = key;
  g.drawImage(sc.base, 0, 0);
  // ruled lines move with the paper
  const first = Math.floor(pos - MID / ROW) - 1, last = Math.ceil(pos + MID / ROW) + 1;
  for (let i = Math.max(0, first); i <= last; i++) {
    const y = MID + (i - pos) * ROW;
    g.strokeStyle = 'rgba(92, 70, 40, .18)'; g.lineWidth = 2; g.beginPath(); g.moveTo(60, y + ROW / 2); g.lineTo(TW - 60, y + ROW / 2); g.stroke();
    const read = i < st.n || (i === st.n && sweep >= 1), now = i === st.n, row = st.row(i);
    if (now) { g.fillStyle = 'rgba(47, 125, 109, .13)'; g.fillRect(48, y - ROW / 2 + 4, TW - 96, ROW - 8); }
    g.globalAlpha = read && !now ? 0.55 : 1;
    g.textBaseline = 'middle';
    g.fillStyle = '#6E5A3C'; g.font = '600 34px Commissioner, "Gill Sans", sans-serif'; g.textAlign = 'left';
    g.fillText(row.addr.split('').join(String.fromCharCode(8202)), 80, y + 3);
    g.fillStyle = '#2B2419'; g.font = 'italic 400 50px Cardo, "Iowan Old Style", Palatino, serif';
    const title = row.title.length > 40 ? row.title.slice(0, 39) + '…' : row.title;
    g.fillText(title, 440, y + 2);
    if (read && !now) {
      const w = g.measureText(title).width;
      g.strokeStyle = 'rgba(150, 52, 40, .75)'; g.lineWidth = 3; g.beginPath(); g.moveTo(432, y + 4); g.lineTo(448 + w, y + 2); g.stroke();
      g.fillStyle = '#963428'; g.font = '600 32px Commissioner, "Gill Sans", sans-serif'; g.textAlign = 'right'; g.fillText(st.labels.notIt, TW - 84, y + 2);
    } else if (now) {
      g.fillStyle = '#1F5F52'; g.font = '600 32px Commissioner, "Gill Sans", sans-serif'; g.textAlign = 'right'; g.fillText(st.labels.reading, TW - 84, y + 2);
    }
    g.globalAlpha = 1;
  }
  // the paper darkens where it curls onto each roller
  for (const [y0, y1] of [[0, 70], [TH, TH - 70]]) { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, 'rgba(70, 50, 28, .45)'); gr.addColorStop(1, 'rgba(70, 50, 28, 0)'); g.fillStyle = gr; g.fillRect(0, Math.min(y0, y1), TW, 70); }
  sc.tex.needsUpdate = true;
}

// t: seconds since the scroll was shown. Rising 0 to 0.9 s, unrolling 0.9 to 2.1 s, then reading.
function update(t, dt) {
  const sc = S.sc, rise = easeOutCubic(clamp01(t / 0.9)), open = easeInOut(clamp01((t - 0.9) / 1.2));
  const TOPY = 0.16 + SHEET_H, BOTY = 0.16;
  // rolled, the two rollers sit together; the whole scroll comes up out of the slot
  const lift = (1 - rise) * -(TOPY + 0.2);
  const topY = TOPY + lift, botY = TOPY - 0.11 - (TOPY - 0.11 - BOTY) * open + lift;
  sc.top.position.set(0, topY, 0); sc.bottom.position.set(0, botY, 0.004);
  // the sheet shows only what has unrolled, hanging from the top roller
  const shown = Math.max(0.001, topY - botY), frac = Math.min(1, shown / SHEET_H);
  sc.sheet.scale.y = frac; sc.sheet.position.set(0, (topY + botY) / 2, 0);
  sc.tex.repeat.set(1, frac); sc.tex.offset.set(0, 1 - frac);
  sc.sheet.visible = shown > 0.02;
  // reading: the paper winds up by one row per record, the rollers turning with it
  if (S.moveT < 1) { S.moveT = Math.min(1, S.moveT + dt / 0.32); if (S.moveT >= 1) S.arrive = t; }
  const prev = S.pos; S.pos = S.from + (S.to - S.from) * easeInOut(S.moveT);
  const turn = (S.pos - prev) * (SHEET_H * ROW / TH) / 0.052;
  sc.top.rotation.x -= turn; sc.bottom.rotation.x -= turn;
  const sweep = S.moveT < 1 ? 0 : clamp01((t - S.arrive) / 0.18);
  paintRows(S.pos, S.state.still ? 1 : sweep);
  // the scanner line sits on the reading row, once the sheet is open
  sc.scan.position.set(0, topY - (MID / TH) * SHEET_H, 0.06);
  const on = smooth(0.85, 1, open);
  sc.beamMat.opacity = 0.75 * on; sc.spot.material.opacity = on * (S.moveT < 1 ? 0.35 : 1);
  sc.spot.position.x = -SHEET_W / 2 + 0.2 + (SHEET_W - 0.4) * (S.moveT < 1 ? 0 : easeInOut(sweep));
  sc.scan.children[2].intensity = 0.35 * on;
}

function size() {
  if (!S.host) return;
  const w = Math.max(1, S.canvas.clientWidth), h = Math.max(1, S.canvas.clientHeight);
  if (w === S.w && h === S.h) return;
  S.w = w; S.h = h; S.renderer.setSize(w, h, false); S.sc.post.setSize(w, h);
  const cam = S.sc.camera; cam.aspect = w / h;
  // frame the open scroll and a strip of the trestle, whatever the page's width
  const tan = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), dist = Math.max((SHEET_W + 0.7) / (tan * cam.aspect), (SHEET_H + 0.55) / tan);
  cam.position.set(0, 1.25, dist); cam.lookAt(0, 0.58, 0); cam.updateProjectionMatrix();
}

function draw() {
  if (!S.sc || !S.host) return;
  size(); S.sc.post.render(S.t);
}
function frame(now) {
  S.raf = requestAnimationFrame(frame);
  if (!S.canvas.isConnected) { if (!S.detachedAt) S.detachedAt = now; if (now - S.detachedAt > 1500) stop(); return; }
  S.detachedAt = 0;
  const dt = Math.min(0.1, (now - S.last) / 1000);
  if (dt < 1 / 32 || document.hidden || !S.seen) return;
  S.last = now; S.t += dt;
  try { update(S.t, dt); draw(); } catch (e) { console.warn('3D scroll stopped:', e); S.failed = true; stop(); S.canvas.remove(); window.dispatchEvent(new CustomEvent('mg3d-scroll-failed')); }
}
function start() { if (!S.raf && !S.frozen) { S.last = performance.now(); S.raf = requestAnimationFrame(frame); } }
function stop() { if (S.raf) cancelAnimationFrame(S.raf); S.raf = 0; }

// host: an element to hold the canvas. state: {row(i) -> {addr, title}, labels: {reading, notIt}, n, reveal}.
// Returns false when the scroll cannot be drawn in 3D, so the page keeps its own.
function attach(host, state) {
  if (!host || !init()) return false;
  try { if (!S.built) build(); } catch (e) { console.warn('3D scroll disabled:', e); S.failed = true; return false; }
  const fresh = !S.state;
  S.state = Object.assign({}, state, {still: reduced() || S.frozen});
  if (S.canvas.parentNode !== host) host.appendChild(S.canvas);
  S.host = host; S.w = 0;
  if (!S.ro) S.ro = new ResizeObserver(() => { if (S.host) { size(); if (!S.raf) draw(); } });
  S.ro.disconnect(); S.ro.observe(host);
  if (!S.io) S.io = new IntersectionObserver(es => { for (const e of es) S.seen = e.isIntersecting; });
  S.io.disconnect(); S.io.observe(host);
  if (fresh) {
    S.pos = S.from = S.to = state.n || 0; S.moveT = 1;
    // the scroll rises and unrolls the first time the terminal wakes; afterwards it is shown open
    S.t = state.reveal && !S.state.still ? 0 : 3; S.arrive = S.t - 1;
  }
  try { if (S.state.still || S.paused) { update(S.t, 0); draw(); } else start(); }
  catch (e) { console.warn('3D scroll disabled:', e); S.failed = true; stop(); S.canvas.remove(); return false; }
  return true;
}
// the game's search has moved on to record n
function step(n) {
  if (!S.state || n === S.to) return;
  S.from = S.pos; S.to = n; S.moveT = 0; S.state.n = n;
  if (!S.raf && !S.failed) { S.pos = n; S.moveT = 1; if (S.sc) { try { update(S.t, 0); draw(); } catch (e) { console.warn('3D scroll stopped:', e); } } }
}

// the page's pause button holds the scroll where it is, and lets it go on
function pause(p) {
  S.paused = !!p;
  if (S.paused) { stop(); if (S.sc && S.host) draw(); } else if (S.state && !S.state.still && !S.failed) start();
}

export const SCROLL = {attach, step, pause, get live() { return !!S.renderer && !S.failed && !!S.state; },
  debug: {render(t) { if (!S.sc) return false; S.t = t; S.moveT = 1; update(t, 0); draw(); return true; }, capture(t) { if (!this.render(t)) return null; return S.canvas.toDataURL('image/jpeg', 0.9); }}};
