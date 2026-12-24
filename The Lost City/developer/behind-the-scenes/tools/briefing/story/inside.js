// Behind the marble door, in five quick looks, one for each beat of a bar: down the steps into the hall, along a carved wall, light
// running through three cables, a stone dial in front of shelves without end, and a second door that is shut. They are the game's own
// rooms. A crew sees this film before it plays, so there is no figure, no answer and nothing to read in any of them.
import * as THREE from 'three';
import { HallScene } from '../../../games/lost-city/art3d/src/hall.js';
import { DOORZ } from '../../../games/lost-city/art3d/src/shift.js';
import { cssImage, glyphPaths, normalFromHeight } from '../../../games/lost-city/art3d/src/hallart.js';
import data from '../../../games/lost-city/src/fixture-data.json';
import { makePost, rng, smooth } from './look.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
// When each look begins, in seconds of this shot. The melody has a note on every one of them but the last, which comes in the quiet before the next deep note
export const LOOKS = [['steps', 0], ['wall', 1.42], ['cables', 2.52], ['shelves', 3.71], ['door', 5.15]];
// Where the camera goes: from here to there, and always forward, so that five places feel like one way in
const WAY = {
  steps: {pos: [[0.05, 2.22, 4.34], [0.02, 1.86, 2.95]], look: [[-0.05, 1.75, 0], [-0.1, 1.78, -1.2]], fov: 50},
  wall: {pos: [[-0.72, 0.0, 0.36], [-0.5, 0.01, 0.33]], look: [[0.18, -0.03, 0.0], [0.36, -0.02, 0.0]], fov: 34},   // on the wall itself: along it, up it, out of it
  cables: {pos: [[0.6, 1.12, 1.12], [0.42, 1.0, 0.74]], look: [[0.02, 0.5, -0.8], [0.03, 0.76, -0.8]], fov: 46},
  shelves: {pos: [[0.34, 1.06, -0.72], [0.2, 1.3, -1.12]], look: [[-0.02, 1.8, -3.6], [0, 1.92, -3.6]], fov: 50},
  door: {pos: [[0, 1.5, DOORZ + 3.3], [0, 1.5, DOORZ + 2.72]], look: [[0, 1.22, DOORZ], [0, 1.36, DOORZ]], fov: 40}
};

export class Inside {
  constructor(renderer) {
    const h = this.hall = new HallScene(renderer, {...data, archive: {...data.archive, target: ''}}, {}); this.scene = h.scene; this.camera = h.camera; h.resize(1920, 1080); h.shift.build(); this.at = -1; this.name = '';
    // what the crew has to work with stays out of the film: the two plaster copies, the notebook page, and the signs over the second door
    for (const c of Object.values(h.copies)) c.slab.parent.parent.visible = false; h.papers.notebook.sheet.visible = false; h.panels.wallA.mesh.visible = true;
    this.table = h.scene.children.filter(o => (o.isMesh || o.isGroup) && o.position.z > -0.1 && o.position.z < 1.1 && Math.abs(o.position.x) < 1.25 && o.position.y < 0.9 && o.visible);
    // the lamps that this film needs of its own: a torch for the wall, and a little cold light to see the cables and the dial by
    const torch = this.torch = new THREE.SpotLight('#FFE7C2', 0, 4, 0.42, 0.85, 1.3); this.scene.add(torch, torch.target);
    const rim = this.rim = new THREE.SpotLight('#9CC7D8', 0, 7, 0.7, 0.9, 1.5); rim.castShadow = true; rim.shadow.mapSize.set(2048, 2048); rim.shadow.bias = -0.0005; rim.shadow.radius = 4; this.scene.add(rim, rim.target);
    this.wake = ['arun', 'mira', 'sol'].map((who, i) => { const p = new THREE.PointLight(['#92CFE6', '#9DE0C1', '#BDBBEE'][i], 0, 3.4, 1.8); p.position.set((i - 1) * 0.87, 1.15, -0.62); this.scene.add(p); return p; });
    // a soft glow round each cable, which the game does without
    this.halo = Object.fromEntries(Object.entries(h.shift.pulse).map(([who, p]) => { const m = new THREE.Mesh(new THREE.TubeGeometry(p.mesh.geometry.parameters.path, 120, 0.075, 14), new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {uHead: {value: 0}}, vertexShader: 'varying float vU; varying vec3 vN, vV; void main(){ vU = uv.x; vec4 e = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-e.xyz); gl_Position = projectionMatrix * e; }',
      fragmentShader: 'uniform float uHead; varying float vU; varying vec3 vN, vV; void main(){ float d = uHead - vU, a = smoothstep(-.012, .012, d) * (exp(-max(d, 0.) * 8.) * .9 + .2), f = pow(max(dot(normalize(vN), normalize(vV)), 0.), 3.); gl_FragColor = vec4(vec3(.05, .62, .47) * a * f * .42, 1.); }'})); m.visible = false; this.scene.add(m); return [who, m]; }));
    this.slit = [0.35, 0.85, 1.35, 1.85].map(y => { const p = new THREE.PointLight('#F4E2BE', 0, 4.2, 1.9); p.position.set(0, y, DOORZ + 0.36); this.scene.add(p); return p; });
    this.aisle(); this.shaft(); this.wait = Promise.all([this.carving(), new Promise(ok => (h.ready ? ok() : (h.onReady = ok)))]);
    this.post = makePost(renderer, h.scene, h.camera, {bloom: 0.34, radius: 0.5, threshold: 1.3, vignette: 0.5, grain: 0.022});
  }

  // A piece of the first wall with the first signs of its row, cut finer than in the game for the size of a cinema screen.
  carving() {
    const w = 1.75, h = 0.875, own = this.hall.panels.wallA.mesh, g = this.slab = new THREE.Group(); g.position.copy(own.localToWorld(V(1.2 - w / 2, 0.45, 0.004))); g.quaternion.copy(own.quaternion); this.scene.add(g);
    const mat = this.stone = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.5, envMap: this.hall.env, envMapIntensity: 0.12}), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.receiveShadow = true; g.add(m); g.visible = false;
    return cssImage('--img-marble').then(img => {
      const W = 4096, H = 2048, c = document.createElement('canvas'), d = document.createElement('canvas'); c.width = d.width = W; c.height = d.height = H; const x = c.getContext('2d'), y = d.getContext('2d', {willReadFrequently: true}), r = rng(5);
      x.drawImage(img, img.width * 0.08, img.height * 0.12, img.width * 0.55, img.height * 0.3, 0, 0, W, H); x.fillStyle = 'rgba(228, 226, 216, .34)'; x.fillRect(0, 0, W, H); y.fillStyle = '#b4b4b4'; y.fillRect(0, 0, W, H);
      // the stone is worn and pitted, and dust lies in the cuts
      for (let i = 0; i < 2600; i++) { const s = 1.5 + 7 * r() ** 5 * 2.2; y.fillStyle = `rgba(${r() < 0.75 ? '90,90,90' : '225,225,225'}, ${0.1 + 0.32 * r()})`; y.beginPath(); y.ellipse(r() * W, r() * H, s, s * (0.5 + 0.5 * r()), r() * 3, 0, 7); y.fill(); }
      const k = 0.29 / 26 * W / w, row = data.archive.rows[0], glyph = sid => glyphPaths(data.archive.glyphs, sid, false);
      const dirt = document.createElement('canvas'), o = dirt.getContext('2d'); dirt.width = W; dirt.height = H;   // laid on in one piece, or it would be darker where two cuts cross
      const stroke = (q, paths, X, Y, width, colour) => { q.strokeStyle = colour; q.lineWidth = width; q.lineCap = q.lineJoin = 'round'; for (const p of paths) { q.beginPath(); p.forEach(([a, b], i) => q[i ? 'lineTo' : 'moveTo'](X + a * k, Y + b * k)); q.stroke(); } };
      [...row].forEach((sid, i) => { if (!i) return; const p = glyph(sid), X = W * (0.55 - 0.8 + i * (20 * 0.29 / 26 + 0.12)) / w, Y = H / 2 - 13 * k;   // where they stand on the wall itself
        stroke(o, p, X, Y, 1.9 * k, '#4A4236'); stroke(o, p, X, Y, 0.8 * k, '#2C2720');
        for (let i = 0; i < 26; i++) { const q = 1 - i / 25, tone = Math.round(18 + 162 * q ** 1.7); stroke(y, p, X, Y, (0.25 + 1.95 * q) * k, `rgb(${tone}, ${tone}, ${tone})`); } });
      x.globalAlpha = 0.6; x.filter = 'blur(4px)'; x.drawImage(dirt, 0, 0); x.filter = 'none'; x.globalAlpha = 1;
      const e = document.createElement('canvas'); e.width = W; e.height = H; const z = e.getContext('2d', {willReadFrequently: true}); z.filter = 'blur(5px)'; z.drawImage(d, 0, 0);
      const tex = (q, srgb) => { const t = new THREE.CanvasTexture(q); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 16; return t; };
      mat.map = tex(c, true); mat.normalMap = tex(normalFromHeight(e, 5), false); mat.normalScale = new THREE.Vector2(1.5, 1.5); mat.needsUpdate = true;
    });
  }

  // The sun through the broken roof. The game draws it as a thin cone. On a cinema screen it needs the streaks and the dust inside it
  shaft() {
    const L = this.hall.lamps.sun, from = L.position.clone(), dir = V(-0.15, -0.1, -0.95).sub(from).normalize(), a = V(1, 0, 0).addScaledVector(dir, -dir.x).normalize(), b = dir.clone().cross(a), glsl = v => `vec3(${v.toArray().map(q => q.toFixed(4))})`, size = [3.2, 5.5, 2.6], at = [-0.55, 2.78, -0.65];
    this.sky = {uT: {value: 0}, uK: {value: 0}}; const m = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.ShaderMaterial({uniforms: this.sky, side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: /* glsl */`varying vec3 vW; uniform float uT, uK; float h1(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); } float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y), mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }
        float ray(vec3 p){ vec3 s = p - ${glsl(from)}; float l = dot(s, ${glsl(dir)}); vec3 q = s - ${glsl(dir)} * l; vec2 e = vec2(dot(q, ${glsl(a)}), dot(q, ${glsl(b)})) / (.24 + .1 * l); float w = atan(e.y, e.x), r = length(e) * (1. + .16 * sin(w * 3. + 1.) + .09 * sin(w * 7. + 2.2)); return smoothstep(1., .12, r) * (.42 + 1.2 * pow(vn(vec3(e * 3.8, 2.)), 2.)) * exp(-l * .13) * smoothstep(.5, 1.7, p.y); }
        void main(){ vec3 o = cameraPosition, d = normalize(vW - o), lo = vec3(${at.map((v, i) => (v - size[i] / 2).toFixed(3))}), hi = vec3(${at.map((v, i) => (v + size[i] / 2).toFixed(3))}), a = (lo - o) / d, b = (hi - o) / d, mn = min(a, b), mx = max(a, b); float n = max(0., max(mn.x, max(mn.y, mn.z))), f = min(mx.x, min(mx.y, mx.z)), s = (f - n) / 56., q = n + s * h1(vec3(gl_FragCoord.xy, 1.)), v = 0.;
          for (int i = 0; i < 56; i++) { vec3 p = o + d * q; v += ray(p) * (.78 + .5 * vn(p * 2.4 + vec3(uT * .14, uT * .1, uT * .2)) * vn(p * 7. - vec3(0., uT * .16, 0.))); q += s; }
          gl_FragColor = vec4(vec3(1., .85, .62) * max(v, 0.) * s * uK, 1.); }`})); m.position.set(...at); m.frustumCulled = false; m.renderOrder = 20; m.visible = false; this.air = m; this.scene.add(m);
  }

  // The archive's shelves of light. In the game they end at a wall. Here they go on into the dark
  aisle() {
    const s = this.hall.shift.shelves, keep = [], m = new THREE.Matrix4(), p = V(0, 0, 0), q = new THREE.Quaternion(), z = V(0, 0, 0), LONG = 3.38, r = rng(31); this.shelfTone = [];
    for (let i = 0; i < s.count; i++) { s.getMatrixAt(i, m); m.decompose(p, q, z); if (Math.abs(p.x) > 0.6) keep.push([m.clone(), z.x > 1 ? 1 : 0]); }
    const N = 9, a = this.books = new THREE.InstancedMesh(s.geometry, new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false}), keep.length * N), c = new THREE.Color(), up = new THREE.Matrix4();
    for (let k = 0; k < N; k++) keep.forEach(([b, board], i) => { up.makeTranslation(0, 0, -LONG * k).multiply(b); a.setMatrixAt(k * keep.length + i, up); p.setFromMatrixPosition(up);
      const far = Math.exp(-0.085 * (-2.9 - p.z)), high = 1 - 0.55 * smooth(1.6, 3.6, p.y), tone = (board ? 0.62 : 0.2 + 0.95 * r() ** 2.2) * far * high; c.setRGB(0.24, 0.55, 0.52).multiplyScalar(tone); if (!board && r() < 0.012) c.setRGB(1.1, 0.86, 0.5).multiplyScalar(far * high); a.setColorAt(k * keep.length + i, c); });
    a.frustumCulled = false; a.visible = false; this.scene.add(a);
  }

  // The rooms are the game's, and so are their lamps. Each look sets them after the game has set its own
  look(name, t, u) {
    const h = this.hall, s = h.shift, L = h.lamps, on = name;
    if (on !== this.name) { this.name = on; h.snap = true; }
    h.introT = null; h.trip = null; h.state.door = on === 'door'; h.state.focus = null;
    h.state.shift = on === 'cables' ? {view: 'compare'} : on === 'shelves' ? {view: 'tune'} : null; s.openT = null; s.dusk = on === 'cables' || on === 'shelves' ? 1 : 0; s.shelfK = on === 'shelves' ? 1 : 0; s.needle = on === 'shelves' ? 24 + 44 * smooth(0, 1.35, u) : 0; s.chance = 0;
    h.update(t, 1 / 24); s.warm = true;
    // nobody is here yet
    for (const w of Object.values(s.workers)) w.group.visible = false;
    for (const who in s.beams) s.beams[who].visible = false;
    s.motePts.visible = false; s.shelves.visible = false; this.books.visible = on === 'shelves'; this.slab.visible = on === 'wall'; h.termGroup.visible = on === 'steps'; h.screenMat.color.set('#08222A'); h.termLight.intensity = on === 'steps' ? 0.7 : 0; for (const o of this.table) o.visible = on !== 'cables';
    for (const l of [this.torch, this.rim, ...this.wake, ...this.slit]) l.intensity = 0; h.scene.fog.density = 0.05; this.air.visible = on === 'steps'; this.sky.uT.value = t; h.panels.wallA.mesh.visible = on !== 'wall'; h.shaftMat.uniforms.uK.value = 0;
    const dim = k => { for (const n of ['key', 'left', 'right', 'work', 'sun', 'hemi', 'mid', 'far']) L[n].intensity *= k[n] ?? k.all ?? 1; for (const w of L.wash) w.intensity *= k.wash ?? k.all ?? 1; };
    h.dustPts.visible = on === 'steps';
    if (on === 'steps') { dim({all: 0.4, wash: 0.02, sun: 2.1, hemi: 0.13, mid: 0.12, work: 0, key: 0.03, left: 0.1, right: 0.5, far: 1.6}); this.sky.uK.value = 1.15; h.dustPts.material.size = 0.014; h.dustPts.material.opacity = 0.9; h.scene.fog.density = 0.06; }
    if (on === 'wall') {
      dim({all: 0.02, wash: 0, sun: 0, hemi: 0.1}); const g = this.slab, at = (x, y, z) => g.localToWorld(V(x, y, z)); g.updateMatrixWorld(true);
      // the beam of a torch runs along the signs, low over the stone, so that every cut throws a shadow
      const x = -0.6 + 1.2 * smooth(-0.15, 1.15, u); this.torch.position.copy(at(x - 0.46, 0.4, 0.2)); this.torch.target.position.copy(at(x + 0.12, 0, 0)); this.torch.target.updateMatrixWorld(); this.torch.intensity = 5.2; this.rim.position.copy(at(1.5, 1.2, 0.6)); this.rim.target.position.copy(at(0.1, 0, 0)); this.rim.target.updateMatrixWorld(); this.rim.intensity = 0.8;
    }
    if (on === 'cables') {
      dim({all: 0.12, wash: 0, sun: 0, hemi: 0.16, work: 0}); this.rim.position.set(-1.9, 2.5, -2.0); this.rim.target.position.set(0.1, 0.2, -0.7); this.rim.target.updateMatrixWorld(); this.rim.intensity = 11;
      // the light comes out of the dark along the floor, and the three lamps wake one after the other
      ['mira', 'sol', 'arun'].forEach((who, i) => { const p = s.pulse[who], v = smooth(-0.5 + i * 0.07, 0.7 + i * 0.1, u); p.mesh.visible = true; p.u.uHead.value = v * 1.04; p.u.uKeep.value = 0.42; p.u.uCol.value.set('#0FB48E').multiplyScalar(1.5); this.halo[who].visible = true; this.halo[who].material.uniforms.uHead.value = v * 1.04; const k = smooth(0.6 + i * 0.12, 0.92 + i * 0.12, u); s.lens[who].color.copy(new THREE.Color({arun: '#92CFE6', mira: '#9DE0C1', sol: '#BDBBEE'}[who])).multiplyScalar(0.04 + 5 * k); s.beams[who].visible = k > 0.01; s.beams[who].material.uniforms.uTime.value = t; s.beams[who].material.uniforms.uK.value = 0.6 * k; this.wake[['arun', 'mira', 'sol'].indexOf(who)].intensity = 1.5 * k; });
    } else for (const who in s.pulse) s.pulse[who].mesh.visible = this.halo[who].visible = false;
    if (on === 'shelves') { dim({all: 0.1, wash: 0, sun: 0, hemi: 0.3, work: 0}); h.deep.visible = false; s.dial.visible = true; s.dial.position.y = 0; s.flare.visible = false; this.rim.position.set(-1.5, 2.9, -0.2); this.rim.target.position.set(0, 1.1, -2.3); this.rim.target.updateMatrixWorld(); this.rim.intensity = 15; }
    // the light behind the second door beats once, and shows how the passage runs up to it
    if (on === 'door') { dim({all: 0.0, wash: 0, sun: 0, hemi: 0.07, far: 1}); const beat = Math.exp(-Math.max(0, u - 0.4) * 1.1) * smooth(0.02, 0.45, u); s.leaves.seamMat.opacity = 0.55 + 0.45 * beat; L.far.position.set(0, 1.6, DOORZ + 1.7); L.far.distance = 5; L.far.color.set('#A9C7C4'); L.far.intensity = 0.5 + 0.35 * beat; for (const l of this.slit) l.intensity = 0.07 + 0.36 * beat; h.scene.fog.density = 0.1; }
    // the camera
    const w = WAY[on], long = this.length(on), k = 0.5 * (u / long) + 0.5 * smooth(-0.35, 1.35, u / long), pos = V(...mix(w.pos[0], w.pos[1], k)), eye = V(...mix(w.look[0], w.look[1], k));
    if (on === 'wall') { this.slab.localToWorld(pos); this.slab.localToWorld(eye); }
    const c = this.camera; c.clearViewOffset(); c.position.copy(pos); c.lookAt(eye); c.fov = w.fov; c.updateProjectionMatrix();
  }
  length(name) { const i = LOOKS.findIndex(l => l[0] === name); return (LOOKS[i + 1] ? LOOKS[i + 1][1] : this.seconds) - LOOKS[i][1]; }

  // every step is taken in turn, so that a picture comes out the same wherever the drawing began
  draw(t, seconds) {
    this.seconds = seconds;
    while (this.at < Math.round(t * 24)) { this.at++; const now = this.at / 24, i = LOOKS.findLastIndex(l => now >= l[1] - 1e-6); this.look(LOOKS[i][0], now, now - LOOKS[i][1]); }
    this.post.render(t);
  }
}
