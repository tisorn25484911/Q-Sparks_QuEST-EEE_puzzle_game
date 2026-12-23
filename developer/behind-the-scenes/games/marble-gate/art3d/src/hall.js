// The hall of signs. The way in starts on the laboratory's open marble doorway, passes through it and down its steps,
// looks left to wall A and right to wall B, and comes to rest where every piece the crew needs is in view and large:
// the two carved walls, the trestle with both plaster copies and the conservator's notebook page, and the city archive's
// terminal in the corner. Each piece can be picked; the camera then flies in close enough to read it, and steps back on
// Esc. Once the terminal is awake a light comes on past the arch, and the camera walks up the passage to the inner door;
// from then on the door can be picked too. The page lays its scanner tabs over the picture at the points anchors() gives.
import * as THREE from 'three';
import { concrete, cssTexture, cloneTex, envFromPanels, softSprite, rng, smooth, easeInOut, clamp01, fluting, canvasTexture } from './core.js';
import { DOOR_W, DOOR_H, buildDoorway, setDoorway } from './doorway.js';
import { cssImage, fontsReady, paintWall, paintCopy, paintNotebook, paintScreen, paintLintel } from './hallart.js';
import { LastShift, CREW, DOORZ } from './shift.js';

const ZD = 4.2, YL = 0.9, ZH = ZD - 1.0;        // the doorway's face, the laboratory floor above the hall's, the hall's entrance wall
const HX = 4.6, HY = 5.6, ZB = -2.66;            // half width, ceiling, the back wall line beside the arch
const TOP = 0.8, TZ = 0.45;                      // trestle top and the line of its centre
const YAW = 27 * Math.PI / 180;
export const PIECES = ['wallA', 'wallB', 'copyC', 'copyD', 'notebook', 'terminal', 'door'];
// the walk to the inner door in seconds: the first time with the story over it, and on later visits
const SURVEY = 9, WALK = 3.4;
const HOLD = 0.78;   // seconds the picture keeps still while the page changes over (style.css, stage-in)
// what a click can pick, by index: the hall's pieces, then the last shift's three holograms
export const PICKS = [...PIECES, ...CREW];

function rock(r, seed, mat) {
  const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, rnd = rng(seed), map = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!map.has(key)) map.set(key, 0.72 + rnd() * 0.5);
    const k = map.get(key); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.7, p.getZ(i) * k);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.scale.setScalar(r); m.castShadow = m.receiveShadow = true; return m;
}

// Marble ashlar for the hall's walls and floor: the page's marble photograph laid in blocks with fine joints.
function ashlar(img, cols, rows, seed, tone = 1) {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d'), r = rng(seed);
  x.fillStyle = '#CFD3D0'; x.fillRect(0, 0, N, N);
  const bw = N / cols, bh = N / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const off = (j % 2) * bw * 0.5;
    for (const dx of [0, -N]) {
      const X = i * bw + off + dx;
      if (img) { const sx = r() * (img.width - img.width * 0.4), sy = r() * (img.height - img.height * 0.4); x.drawImage(img, sx, sy, img.width * 0.4, img.height * 0.4, X, j * bh, bw, bh); }
      const t = (0.9 + r() * 0.16) * tone; x.fillStyle = t > 1 ? `rgba(255,255,255,${(t - 1) * 0.8})` : `rgba(30,32,34,${(1 - t) * 0.9})`; x.fillRect(X, j * bh, bw, bh);
    }
  }
  x.strokeStyle = 'rgba(70, 72, 70, 0.55)'; x.lineWidth = 3;
  for (let j = 0; j <= rows; j++) { x.beginPath(); x.moveTo(0, j * bh); x.lineTo(N, j * bh); x.stroke(); }
  for (let j = 0; j < rows; j++) for (let i = 0; i <= cols; i++) { const X = i * bw + (j % 2) * bw * 0.5; x.beginPath(); x.moveTo(X % N, j * bh); x.lineTo(X % N, (j + 1) * bh); x.stroke(); }
  return c;
}

export class HallScene {
  constructor(renderer, data, hall) {
    this.renderer = renderer; this.data = data; this.hall = hall || {};
    const scene = this.scene = new THREE.Scene();
    scene.background = new THREE.Color('#0d1217');
    scene.fog = new THREE.FogExp2('#1b1f22', 0.045);
    const env = this.env = envFromPanels(renderer, {
      room: 0x14110e, floor: 0x1c1916,
      panels: [
        {pos: [0, 5.5, 0], size: [3, 2], rot: [Math.PI / 2, 0, 0], color: '#F2DDB4', intensity: 5},
        {pos: [-5, 2, -2], size: [2, 3], lookAt: [0, 1.5, 0], color: '#C9B48E', intensity: 1.2},
        {pos: [5, 2, -2], size: [2, 3], lookAt: [0, 1.5, 0], color: '#C9B48E', intensity: 1.2},
        {pos: [0, 1.5, -6], size: [2, 2], lookAt: [0, 1.5, 0], color: '#6FAFA6', intensity: 0.8},
        {pos: [0, 2, 6], size: [3, 2], lookAt: [0, 1.5, 0], color: '#E8C890', intensity: 1.5}
      ]
    });
    this.camera = new THREE.PerspectiveCamera(42, 2, 0.04, 40);
    this.ray = new THREE.Raycaster();
    this.state = {focus: null, intro: false, screen: 'asleep', door: false, quiet: false};
    this.trip = null; this.walked = 0; this.slid = 0; this.idle = 0;
    this.hover = null; this.hits = []; this.pieces = {}; this.glow = {};
    this.cam = {pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 42, ox: 0, oy: 0};
    this.introT = null; this.phase = 'rest'; this.stillTime = 0; this.ready = false;

    const marble = cssTexture('--img-marble'), meander = cssTexture('--img-meander');

    // ---- The laboratory side of the doorway, where the way in begins ----
    const fl = concrete(21, {repeat: [3, 2], wet: true, cracks: 10});
    const labFloor = new THREE.Mesh(new THREE.PlaneGeometry(7, 4), new THREE.MeshStandardMaterial({...fl, bumpScale: 1.2, envMap: env, envMapIntensity: 0.5, color: 0x8a8a86}));
    labFloor.rotation.x = -Math.PI / 2; labFloor.position.set(0, YL, ZD + 2); labFloor.receiveShadow = true; scene.add(labFloor);
    const wallShape = new THREE.Shape(); wallShape.moveTo(-3.5, 0); wallShape.lineTo(3.5, 0); wallShape.lineTo(3.5, 3.4); wallShape.lineTo(-3.5, 3.4); wallShape.closePath();
    const hole = new THREE.Path(); hole.moveTo(-DOOR_W / 2, 0); hole.lineTo(DOOR_W / 2, 0); hole.lineTo(DOOR_W / 2, DOOR_H); hole.lineTo(-DOOR_W / 2, DOOR_H); hole.closePath();
    wallShape.holes.push(hole);
    const wc = concrete(8, {seams: [[0, 0.5, 1, 0.5], [0.25, 0, 0.25, 1], [0.75, 0, 0.75, 1]], cracks: 12, tone: [112, 116, 116]});
    for (const k of ['map', 'roughnessMap', 'bumpMap']) wc[k].repeat.set(0.25, 0.33);
    const labWall = new THREE.Mesh(new THREE.ShapeGeometry(wallShape), new THREE.MeshStandardMaterial({...wc, bumpScale: 1.5, envMap: env, envMapIntensity: 0.4}));
    labWall.position.set(0, YL, ZD); labWall.receiveShadow = true; scene.add(labWall);
    this.doorway = buildDoorway(scene, env, {x: 0, z: ZD, y: YL, marble, meander});
    setDoorway(this.doorway, 1, smooth);
    const doorKey = new THREE.SpotLight('#F1E3C8', 40, 7, 0.4, 0.75, 1.6);
    doorKey.position.set(-0.67, YL + 3.3, ZD + 1.9); doorKey.target.position.set(0.05, YL + 1.25, ZD); scene.add(doorKey, doorKey.target);
    const L = this.lamps = {key: doorKey, keyAim: doorKey.target.position.clone(), wash: []};   // the lamps the last shift dims or borrows
    const labFill = new THREE.PointLight('#7F99A8', 4, 6, 2); labFill.position.set(0.4, YL + 2.2, ZD + 2.6); scene.add(labFill); L.left = labFill;

    // ---- The passage beyond the doorway: a thick marble jamb and six steps down to the hall ----
    this.slabImg = null;
    const stepMat = new THREE.MeshStandardMaterial({map: cloneTex(marble, [0.4, 0.1]), color: 0xCBBFA8, roughness: 0.45, envMap: env, envMapIntensity: 0.5});
    for (let k = 0; k < 6; k++) {
      const top = YL - k * 0.15, z = ZD - 0.1 - k * 0.16;
      const st = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W - 0.012, top, 0.16), stepMat);   // narrower than the passage, so no side lies on a jamb
      st.position.set(0, top / 2, z); st.receiveShadow = true; scene.add(st);
    }
    const jambMat = new THREE.MeshStandardMaterial({map: cloneTex(marble, [0.5, 1], [0.3, 0.2]), color: 0xC9C2B4, roughness: 0.5, envMap: env, envMapIntensity: 0.4});
    // the jambs and lid stop 2 cm short of the laboratory wall and the hall's entrance wall: a face shared with
    // either wall would flicker where both show
    const PD = ZD - ZH - 0.04, PZ = (ZD + ZH) / 2;
    for (const s of [-1, 1]) { const j = new THREE.Mesh(new THREE.BoxGeometry(0.3, YL + DOOR_H, PD), jambMat); j.position.set(s * (DOOR_W / 2 + 0.15), (YL + DOOR_H) / 2, PZ); j.receiveShadow = true; scene.add(j); }
    const lid = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W + 0.6, 0.3, PD), jambMat); lid.position.set(0, YL + DOOR_H + 0.15, PZ); scene.add(lid);
    this.passLight = new THREE.PointLight('#F2C987', 3.2, 4, 2); this.passLight.position.set(0, YL + 0.6, ZH + 0.15); scene.add(this.passLight); L.right = this.passLight;

    // ---- The hall: ashlar walls, a slab floor, and an apse of two carved walls either side of a dark arch ----
    this.mats = {};
    const wallMat = this.mats.wall = new THREE.MeshStandardMaterial({color: 0xD9D2C6, roughness: 0.55, envMap: env, envMapIntensity: 0.35});
    const floorMat = this.mats.floor = new THREE.MeshStandardMaterial({color: 0xC8C2B6, roughness: 0.32, envMap: env, envMapIntensity: 0.6});
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * HX, 9.45), floorMat);   // reaches 5 cm into the passage, under the last step
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, ZH - 4.675); floor.receiveShadow = true; scene.add(floor);
    const entrance = new THREE.Shape(); entrance.moveTo(-HX, 0); entrance.lineTo(HX, 0); entrance.lineTo(HX, HY); entrance.lineTo(-HX, HY); entrance.closePath();
    const eh = new THREE.Path(); eh.moveTo(-DOOR_W / 2, 0); eh.lineTo(DOOR_W / 2, 0); eh.lineTo(DOOR_W / 2, YL + DOOR_H); eh.lineTo(-DOOR_W / 2, YL + DOOR_H); eh.closePath(); entrance.holes.push(eh);
    const ew = new THREE.Mesh(new THREE.ShapeGeometry(entrance), wallMat); ew.rotation.y = Math.PI; ew.position.set(0, 0, ZH); ew.receiveShadow = true; scene.add(ew);
    const zSide = -0.83;
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(ZH - zSide, HY), wallMat);
      w.rotation.y = -s * Math.PI / 2; w.position.set(s * HX, HY / 2, (ZH + zSide) / 2); w.receiveShadow = true; scene.add(w);
    }
    // the angled walls of the apse, each carrying a carved panel
    this.panelAt = {};
    for (const s of [-1, 1]) {
      const n = new THREE.Vector3(-s * Math.sin(YAW), 0, Math.cos(YAW)), t = new THREE.Vector3(Math.cos(YAW), 0, s * Math.sin(YAW));
      const a = new THREE.Vector3(s * HX, 0, zSide), b = new THREE.Vector3(s * 1.0, 0, ZB), mid = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b) + 0.3;
      const w = new THREE.Mesh(new THREE.PlaneGeometry(len, HY), wallMat);
      w.position.set(mid.x, HY / 2, mid.z); w.lookAt(mid.x + n.x, HY / 2, mid.z + n.z); w.receiveShadow = true; scene.add(w);
      this.panelAt[s] = {n, t, c: new THREE.Vector3(s * 2.3, 1.86, -2.0)};
    }
    // the centre: a dark arch flanked by two fluted columns, leading on into the unlit hall
    const back = new THREE.Shape(); back.moveTo(-1.2, 0); back.lineTo(1.2, 0); back.lineTo(1.2, HY); back.lineTo(-1.2, HY); back.closePath();
    const arch = new THREE.Path(); arch.moveTo(-0.72, 0); arch.lineTo(0.72, 0); arch.lineTo(0.72, 2.75); arch.absarc(0, 2.75, 0.72, 0, Math.PI, false); arch.lineTo(-0.72, 0); back.holes.push(arch);
    const bw = new THREE.Mesh(new THREE.ShapeGeometry(back, 24), wallMat); bw.position.set(0, 0, ZB - 0.02); scene.add(bw);
    const deep = new THREE.Mesh(new THREE.BoxGeometry(1.44, 3.6, 4.0), new THREE.MeshStandardMaterial({color: 0x0e1012, roughness: 0.9, side: THREE.BackSide}));
    deep.position.set(0, 1.812, ZB - 2.0); scene.add(deep); this.deep = deep;   // its floor sits 12 mm above the hall's, so the two never fight
    const far = new THREE.PointLight('#5E8E8A', 2.2, 4.5, 2); far.position.set(0, 1.4, ZB - 3.2); scene.add(far); L.far = far;
    const flute = fluting(20), colMat = new THREE.MeshStandardMaterial({map: cloneTex(marble, [0.6, 1.4], [0.2, 0.1]), color: 0xDCD5C8, roughness: 0.42, normalMap: flute, normalScale: new THREE.Vector2(0.9, 0.9), envMap: env, envMapIntensity: 0.5});
    for (const s of [-1, 1]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 3.9, 40, 1, true), colMat); col.position.set(s * 1.02, 1.95 + 0.12, ZB + 0.12); col.castShadow = col.receiveShadow = true;
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.5), wallMat); base.position.set(s * 1.02, 0.07, ZB + 0.12);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.5), wallMat); cap.position.set(s * 1.02, 4.08, ZB + 0.12);
      scene.add(col, base, cap);
    }
    const architrave = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.34, 0.5), wallMat); architrave.position.set(0, 4.31, ZB + 0.12); scene.add(architrave);
    const frieze = new THREE.Mesh(new THREE.PlaneGeometry(2.56, 0.12), new THREE.MeshStandardMaterial({map: cloneTex(meander, [7, 1]), color: 0xD8DAD5, roughness: 0.5, envMap: env, envMapIntensity: 0.4}));
    frieze.position.set(0, 4.31, ZB + 0.375); scene.add(frieze);
    // a broken ceiling: coffered slabs, and a gap over the trestle that lets in a shaft of late sun
    const ceil = new THREE.Shape(); ceil.moveTo(-HX, -6); ceil.lineTo(HX, -6); ceil.lineTo(HX, 4); ceil.lineTo(-HX, 4); ceil.closePath();
    const gap = new THREE.Path(), rr = rng(12), pts = [];
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, r = 0.6 + rr() * 0.3; pts.push([-0.6 + Math.cos(a) * r * 1.4, -(0.2 + Math.sin(a) * r)]); }
    gap.moveTo(...pts[0]); pts.slice(1).forEach(p => gap.lineTo(...p)); gap.closePath(); ceil.holes.push(gap);
    const cc = concrete(31, {cracks: 8, tone: [104, 100, 94]}); for (const k of ['map', 'roughnessMap', 'bumpMap']) cc[k].repeat.set(0.3, 0.3);
    const ceiling = new THREE.Mesh(new THREE.ShapeGeometry(ceil), new THREE.MeshStandardMaterial({...cc, side: THREE.DoubleSide}));
    ceiling.rotation.x = Math.PI / 2; ceiling.position.y = HY; scene.add(ceiling);

    // ---- The two carved walls ----
    this.panels = {};
    for (const [key, s] of [['wallA', -1], ['wallB', 1]]) {
      const P = this.panelAt[s], w = 2.4, h = 1.6;
      const mat = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.5, envMap: env, envMapIntensity: 0.4});
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      panel.position.copy(P.c).addScaledVector(P.n, 0.03); panel.lookAt(panel.position.clone().add(P.n)); panel.receiveShadow = true; scene.add(panel);
      // a moulded frame stands proud of the wall around it
      const frameMat = new THREE.MeshStandardMaterial({map: cloneTex(marble, [0.4, 0.1], [0.5, 0.4]), color: 0xE2DCD0, roughness: 0.45, envMap: env, envMapIntensity: 0.5});
      const grp = new THREE.Group(); grp.position.copy(panel.position); grp.quaternion.copy(panel.quaternion); scene.add(grp);
      for (const [fx, fy, fw, fh] of [[0, h / 2 + 0.06, w + 0.24, 0.12], [0, -h / 2 - 0.06, w + 0.24, 0.12], [-w / 2 - 0.06, 0, 0.12, h], [w / 2 + 0.06, 0, 0.12, h]]) {
        const f = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.09), frameMat); f.position.set(fx, fy, 0.02); f.castShadow = f.receiveShadow = true; grp.add(f);
      }
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.1, 0.32), frameMat); ledge.position.set(0, -h / 2 - 0.2, 0.1); ledge.castShadow = ledge.receiveShadow = true; grp.add(ledge);
      this.panels[key] = {mesh: panel, mat, s};
      this.addPiece(key, {mesh: panel, w, h, centre: panel.position.clone(), normal: P.n.clone(), hit: [w + 0.3, h + 0.3], mats: [mat], anchor: new THREE.Vector3(s * (w / 2 - 0.14), -h / 2 + 0.14, 0), grp});
    }

    // ---- The trestle, its two plaster copies on stands, and the papers on a sloped board ----
    const wood = new THREE.MeshStandardMaterial({color: 0x7D6B55, roughness: 0.75, envMap: env, envMapIntensity: 0.3});
    const felt = new THREE.MeshStandardMaterial({color: 0x56616A, roughness: 0.97, envMap: env, envMapIntensity: 0.15});
    const steel = new THREE.MeshStandardMaterial({color: 0x9AA3A8, metalness: 1, roughness: 0.4, envMap: env, envMapIntensity: 0.9});
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.045, 0.95), [wood, wood, felt, wood, wood, wood]); board.position.set(0, TOP - 0.0225, TZ); board.castShadow = board.receiveShadow = true; scene.add(board);
    for (const x of [-1.05, 1.05]) for (const dz of [-0.32, 0.32]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, TOP, 0.05), wood); leg.position.set(x, TOP / 2 - 0.02, TZ + dz); leg.rotation.x = dz > 0 ? -0.18 : 0.18; leg.castShadow = true; scene.add(leg);
    }
    for (const x of [-1.05, 1.05]) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.8), wood); bar.position.set(x, 0.3, TZ); scene.add(bar); }
    this.copies = {};
    const copyDims = {copyC: [0.66, 0.42], copyD: [0.86, 0.42]};
    for (const [key, x] of [['copyC', -0.84], ['copyD', 0.9]]) {
      const [w, h] = copyDims[key];
      const grp = new THREE.Group(); grp.position.set(x, TOP, TZ - 0.12);
      // turned a little towards the middle of the room, leaning back on its stand
      grp.rotation.y = -Math.atan2(x, 2.4) * 0.8; scene.add(grp);
      const tilt = new THREE.Group(); tilt.rotation.x = -0.32; grp.add(tilt);
      const mat = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.85, envMap: env, envMapIntensity: 0.3});
      const back = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.85, envMap: env, envMapIntensity: 0.3});   // shown when the last shift turns the copy over
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), [this.plasterSide(), this.plasterSide(), this.plasterSide(), this.plasterSide(), mat, back]);
      slab.position.set(0, h / 2 + 0.03, 0); slab.castShadow = slab.receiveShadow = true; tilt.add(slab);
      const rest = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.03, 0.08), steel); rest.position.set(0, 0.015, 0.03); grp.add(rest);
      const prop = new THREE.Mesh(new THREE.BoxGeometry(0.02, h * 0.62, 0.02), steel); prop.position.set(0, h * 0.27, -0.13); prop.rotation.x = 0.45; grp.add(prop);
      this.copies[key] = {mat, back, slab, h};
      const face = new THREE.Vector3(), nrm = new THREE.Vector3(0, 0, 1);
      scene.updateMatrixWorld(true);
      slab.getWorldPosition(face); nrm.applyQuaternion(slab.getWorldQuaternion(new THREE.Quaternion()));
      face.addScaledVector(nrm, 0.026);
      this.addPiece(key, {mesh: slab, w, h, centre: face, normal: nrm, hit: [w + 0.1, h + 0.1], mats: [mat], anchor: new THREE.Vector3(x < 0 ? -w / 2 - 0.03 : w / 2 + 0.03, 0, 0), grp: slab});
    }
    // a sloped drawing board at the front of the trestle holds the conservator's page
    const slope = new THREE.Group(); slope.position.set(0, TOP, TZ + 0.3); slope.rotation.x = -0.98; scene.add(slope);
    const db = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.46, 0.025), new THREE.MeshStandardMaterial({color: 0x5F676C, roughness: 0.6, envMap: env, envMapIntensity: 0.4}));
    db.position.set(0, 0.23, 0); db.castShadow = db.receiveShadow = true; slope.add(db);
    const lipBar = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.03, 0.04), steel); lipBar.position.set(0, 0.0, 0.02); slope.add(lipBar);
    this.papers = {};
    for (const [key, x, rz, w, h] of [['notebook', 0, 0.025, 0.52, 0.39]]) {
      const mat = new THREE.MeshStandardMaterial({color: 0xD8D6D0, roughness: 0.92, transparent: true, alphaTest: 0.5, envMap: env, envMapIntensity: 0.2, side: THREE.DoubleSide});
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      sheet.position.set(x, 0.03 + h / 2, 0.016); sheet.rotation.z = rz; sheet.castShadow = true; sheet.receiveShadow = true; slope.add(sheet);
      this.papers[key] = {mat, sheet};
      scene.updateMatrixWorld(true);
      const c = new THREE.Vector3(), n = new THREE.Vector3(0, 0, 1);
      sheet.getWorldPosition(c); n.applyQuaternion(sheet.getWorldQuaternion(new THREE.Quaternion()));
      this.addPiece(key, {mesh: sheet, w, h, centre: c, normal: n, hit: [w + 0.04, h + 0.04], mats: [mat], anchor: new THREE.Vector3(w / 2 + 0.01, -h / 2 + 0.06, 0), grp: sheet, up: new THREE.Vector3(0, 1, 0).applyQuaternion(sheet.getWorldQuaternion(new THREE.Quaternion()))});
    }
    // a soft reading light over the front of the trestle keeps the page legible
    const work = new THREE.SpotLight('#F3F1EA', 2.6, 4, 0.75, 0.9, 1.4); work.position.set(0, TOP + 1.9, TZ + 1.4); work.target.position.set(0, TOP, TZ + 0.45); scene.add(work, work.target); L.work = work;
    // ---- The city archive's terminal, in the corner of the arch ----
    const enamel = new THREE.MeshStandardMaterial({color: 0x2B3C4C, metalness: 0.3, roughness: 0.45, envMap: env, envMapIntensity: 0.6, transparent: true});
    const term = new THREE.Group(); term.position.set(0.5, 0, ZB + 0.9); term.rotation.y = -0.12; scene.add(term);
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.95, 0.42), enamel); ped.position.set(0, 0.475, -0.05); ped.castShadow = ped.receiveShadow = true; term.add(ped);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.36), enamel); deck.position.set(0, 0.98, 0.04); deck.rotation.x = 0.16; term.add(deck);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.08), enamel); housing.position.set(0, 1.45, -0.12); housing.rotation.x = -0.12; housing.castShadow = true; term.add(housing);
    this.screenMat = new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true});
    this.termGroup = term; this.termMats = [enamel, this.screenMat]; this.termFade = 1;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 0.675), this.screenMat); screen.position.set(0, 1.45, -0.075); screen.rotation.x = -0.12; term.add(screen);
    this.termLight = new THREE.PointLight('#8FD3C8', 3.5, 3.2, 2); this.termLight.position.set(0, 1.35, 0.45); term.add(this.termLight);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.1, 0.02, -0.25), new THREE.Vector3(0.6, 0.02, -0.6), new THREE.Vector3(0.62, 0.02, -1.4), new THREE.Vector3(0.4, 0.02, -2.6)]), 40, 0.018, 6), new THREE.MeshStandardMaterial({color: 0x15191c, roughness: 0.6}));
    term.add(cable);
    scene.updateMatrixWorld(true);
    {
      const c = new THREE.Vector3(), n = new THREE.Vector3(0, 0, 1);
      screen.getWorldPosition(c); n.applyQuaternion(screen.getWorldQuaternion(new THREE.Quaternion()));
      this.addPiece('terminal', {mesh: screen, w: 1.2, h: 0.8, centre: c, normal: n, hit: [1.25, 1.0], mats: [], anchor: new THREE.Vector3(0, 0.36, 0), grp: screen});
    }

    // ---- Conservation lights: two floodlight bars graze the carved walls so the cuts throw shadows ----
    for (const s of [-1, 1]) {
      const P = this.panelAt[s];
      const base = P.c.clone().addScaledVector(P.n, 0.75).addScaledVector(P.t, s * 1.75); base.y = 0;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.2, 8), steel); pole.position.set(base.x, 1.1, base.z); scene.add(pole);
      for (let k = 0; k < 3; k++) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.6, 6), steel); const a = k * 2.094; leg.position.set(base.x + Math.cos(a) * 0.16, 0.25, base.z + Math.sin(a) * 0.16); leg.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); scene.add(leg); }
      const lampHead = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.08), new THREE.MeshStandardMaterial({color: 0x252B30, metalness: 0.5, roughness: 0.5}));
      lampHead.position.set(base.x, 2.25, base.z); lampHead.lookAt(P.c); scene.add(lampHead);
      const spot = new THREE.SpotLight('#EEF2F3', 9, 7, 0.8, 0.9, 1.5);
      spot.position.set(base.x, 2.25, base.z); spot.target.position.copy(P.c).addScaledVector(P.t, -s * 0.9).add(new THREE.Vector3(0, -0.25, 0)); scene.add(spot, spot.target); L.wash.push(spot);
    }

    // ---- Rubble along the walls ----
    const rubbleMat = new THREE.MeshStandardMaterial({color: 0xC9C1B3, roughness: 0.8, envMap: env, envMapIntensity: 0.2});
    const rk = rng(77);
    [[-3.9, 1.6, 0.18], [-4.1, 0.9, 0.1], [3.8, 2.2, 0.14], [4.0, 1.4, 0.22], [-1.6, -1.6, 0.08], [1.9, -1.3, 0.1], [-2.8, 2.6, 0.07], [3.1, -0.5, 0.06], [-0.9, 2.2, 0.05]].forEach(([x, z, r], i) => {
      const m = rock(r, 300 + i, rubbleMat); m.position.set(x, r * 0.4, z); m.rotation.set(rk() * 3, rk() * 3, rk() * 3); scene.add(m);
    });
    const fallen = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 0.5), wallMat); fallen.position.set(-3.6, 0.2, 0.2); fallen.rotation.set(0.1, 0.6, 0.15); fallen.castShadow = true; scene.add(fallen);

    // ---- Late sun through the broken ceiling: a shadow-casting spot, a visible shaft and dust in it ----
    const sun = this.sun = new THREE.SpotLight('#F3DDB0', 150, 10, 0.36, 0.8, 1.4);
    sun.position.set(-0.9, HY + 0.3, -0.4); sun.target.position.set(-0.15, 0, -0.95);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.camera.near = 1; sun.shadow.camera.far = 9;
    scene.add(sun, sun.target); L.sun = sun;
    const shaftMat = this.shaftMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: {uTime: {value: 0}, uCol: {value: new THREE.Color('#E8D6B4')}, uK: {value: 0.06}},
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); vY = uv.y; gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: 'uniform float uTime, uK; uniform vec3 uCol; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.2); float a = f * smoothstep(0.0, 0.35, vY) * (1.0 - smoothstep(0.8, 1.0, vY)) * uK; a *= 0.85 + 0.15 * sin(vY * 23.0 + uTime * 0.7); gl_FragColor = vec4(uCol * a, 1.0); }'
    });
    const from = sun.position.clone(), to = new THREE.Vector3(-0.15, -0.1, -0.95), dir = to.clone().sub(from);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.85, 3.0, 48, 1, true), shaftMat);
    shaft.position.copy(from).add(dir.clone().multiplyScalar(0.5)); shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize()); shaft.scale.y = dir.length() / 3.0; scene.add(shaft);
    const N = 380, dr = rng(9);
    this.dust = []; for (let i = 0; i < N; i++) { const f = dr(), a = dr() * Math.PI * 2, r = Math.sqrt(dr()) * (0.45 + 0.4 * f); this.dust.push([f, a, r, dr()]); }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    this.dustPts = new THREE.Points(dg, new THREE.PointsMaterial({map: softSprite(), size: 0.011, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color('#EADCC4').multiplyScalar(1.2), opacity: 0.55}));
    this.dustFrom = from; this.dustDir = dir; scene.add(this.dustPts);
    L.hemi = new THREE.HemisphereLight('#B9A684', '#2A2622', 1.25); scene.add(L.hemi);
    const bounce = new THREE.PointLight('#E9CFA2', 6, 9, 2); bounce.position.set(0, 3.2, 1.4); scene.add(bounce); L.mid = bounce;
    this.shift = new LastShift(this, marble, meander);
    // the inner door is picked through the arch, once the crew has seen it
    this.addPiece('door', {mesh: null, w: 1, h: 2.9, centre: new THREE.Vector3(-0.22, 1.5, ZB + 0.02), normal: new THREE.Vector3(0, 0, 1), hit: [0.98, 2.9], mats: [], anchor: new THREE.Vector3(-0.2, 1.0, 0), grp: null});

    this.paint(marble);
    this.update(0, 0);
  }

  plasterSide() { return this.mats.plaster || (this.mats.plaster = new THREE.MeshStandardMaterial({color: 0xD3D0C7, roughness: 0.9})); }

  // A piece the crew can pick. The hit box is an invisible plane over its face; the anchor (in the face's own
  // frame) is where its scanner tab is pinned.
  addPiece(key, o) {
    const hit = new THREE.Mesh(new THREE.PlaneGeometry(o.hit[0], o.hit[1]), new THREE.MeshBasicMaterial({visible: false, side: THREE.DoubleSide}));
    hit.position.copy(o.centre).addScaledVector(o.normal, 0.02); hit.lookAt(hit.position.clone().add(o.normal));
    if (o.up) { hit.up.copy(o.up); hit.lookAt(hit.position.clone().add(o.normal)); }
    hit.userData.key = key; this.scene.add(hit); this.hits.push(hit);
    const anchor = o.anchor.clone(); hit.updateMatrixWorld(true);
    this.pieces[key] = {...o, hitMesh: hit, anchorWorld: anchor.applyMatrix4(hit.matrixWorld)};
    this.glow[key] = 0;
  }

  // Paint the carved and written surfaces once the page's marble and fonts are in.
  paint(marble) {
    const A = this.data && this.data.archive, H = this.hall;
    Promise.all([cssImage('--img-marble'), fontsReady()]).then(([img]) => {
      const tex = (c, srgb) => { const t = canvasTexture(c, srgb); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 8; return t; };
      if (A) {
        const mirror = k => (H.mirror || 'C') === 'ABCD'[k];
        [['wallA', 0], ['wallB', 1]].forEach(([key, k]) => {
          const p = paintWall({glyphs: A.glyphs, row: A.rows[k], mirror: mirror(k), verse: (H.walls && H.walls[k] && H.walls[k].verse) || [], img, seed: k});
          const m = this.panels[key].mat; m.map = tex(p.col, true); m.normalMap = tex(p.nrm, false); m.normalScale = new THREE.Vector2(1.4, 1.4); m.needsUpdate = true;
        });
        [['copyC', 2, 0.66, 0.42], ['copyD', 3, 0.86, 0.42]].forEach(([key, k, w, h]) => {
          const p = paintCopy({glyphs: A.glyphs, row: A.rows[k], mirror: mirror(k), seed: k}, w, h);
          const face = (m, q) => { m.map = tex(q.col, true); m.normalMap = tex(q.nrm, false); m.normalScale = new THREE.Vector2(1.6, 1.6); m.needsUpdate = true; };
          face(this.copies[key].mat, p);
          // turned over, the row runs the other way and every sign faces the other way
          face(this.copies[key].back, paintCopy({glyphs: A.glyphs, row: [...A.rows[k]].reverse().join(''), mirror: !mirror(k), seed: k + 4}, w, h));
        });
      }
      if (H.notebook) { const m = this.papers.notebook.mat; m.map = tex(paintNotebook(H.notebook, 0.52, 0.39).col, true); m.needsUpdate = true; }
      this.tex = tex; this.img = img; this.paintScreen(); this.paintDoor();
      this.mats.wall.map = (() => { const t = canvasTexture(ashlar(img, 4, 6, 5), true, [1.2, 2.2]); return t; })();
      this.mats.wall.needsUpdate = true;
      this.mats.floor.map = (() => { const t = canvasTexture(ashlar(img, 3, 3, 11, 0.92), true, [3, 3]); return t; })();
      this.mats.floor.needsUpdate = true;
      this.ready = true;
      if (this.onReady) this.onReady();
    });
  }

  paintDoor() { const A = this.data && this.data.archive; if (this.tex && A) this.shift.paint(this.tex, paintLintel, A.glyphs, A.target, this.img); }

  // The terminal's screen follows the hall's story; it is painted again whenever that state changes.
  paintScreen() {
    const H = this.hall; if (!H || !H.screen || !this.tex) return;
    if (this.screenMat.map) this.screenMat.map.dispose();
    this.screenMat.map = this.tex(paintScreen({...H.screen, glyphs: this.data.archive.glyphs}, this.state.screen).col, true); this.screenMat.color.setScalar(1.25); this.screenMat.needsUpdate = true;
    this.painted = this.state.screen;
  }

  setState(s) {
    const was = this.state.focus, before = this.state.shift || null;
    Object.assign(this.state, s); this.state.shift = s.shift || null;
    this.shift.setState(this.state.shift, before, !!(s.instant || s.reduced));
    // the last shift has its own way in; coming from it, the hall simply returns to rest
    if (this.state.shift) { this.state.focus = null; this.state.intro = false; this.trip = null; this.walked = 0; }
    if (this.tex && this.painted !== this.state.screen) this.paintScreen();
    if (s.instant) {
      this.introT = this.state.intro ? 0 : null;
      this.phase = this.state.intro ? 'intro' : this.state.focus ? 'focus' : 'rest';
      this.trip = null; this.walked = this.state.focus === 'door' ? 1 : 0; this.snap = true;
    } else if (!this.state.shift && s.focus !== undefined && s.focus !== was) {
      this.phase = s.focus ? 'focus' : 'rest';
      if (this.introT != null) { this.introT = null; this.snap = true; }
      // the inner door lies at the end of the passage, so the camera walks there and back
      if ((s.focus === 'door') !== (was === 'door')) { if (s.reduced) { this.trip = null; this.walked = s.focus === 'door' ? 1 : 0; } else this.walkTo(s.focus === 'door' ? 1 : 0, WALK); }
    }
    if (this.state.shift) this.phase = this.shift.phase; else if (before) this.phase = this.state.focus ? 'focus' : 'rest';
    if (s.reduced) this.snap = true;
  }

  // Scripted moments: the first walk to the inner door, and straight on from the way in or from a walk.
  cue(name) {
    if (name === 'hold') { this.hold = HOLD; return; }   // the page is about to change over
    if (this.state.shift) { this.shift.cue(name); return; }
    if (name === 'survey' && this.state.focus === 'door') this.walkTo(1, SURVEY);
    if (name === 'skip' && (this.trip || this.introT != null)) { if (this.trip) this.arrive(); this.introT = null; this.phase = this.state.focus ? 'focus' : 'rest'; this.snap = true; }
  }

  // A walk between the hall (0) and the inner door (1). It starts from wherever the camera stands.
  walkTo(to, T) {
    const c = this.cam; this.trip = {to, T, t: 0, u0: this.trip ? this.walkAt() : this.walked, from: {pos: c.pos.clone(), look: c.look.clone(), fov: c.fov}}; this.phase = 'travel';
  }
  arrive() { this.walked = this.trip.to; this.trip = null; this.phase = this.state.focus ? 'focus' : 'rest'; }
  walkAt() { const g = this.trip; return g.u0 + (g.to - g.u0) * easeInOut(clamp01(g.t / (g.T * 0.96))); }
  // Over the trestle, past the left of the terminal, through the arch and up the passage: the eyes go to the door first, and
  // rise to its signs at the end.
  walk(u) {
    const r = this.rest, end = this.focusPose('door'), V = (x, y, z) => new THREE.Vector3(x, y, z);
    if (!this.way) this.way = new THREE.CatmullRomCurve3([r.pos.clone(), V(-0.16, 1.76, 1.3), V(-0.41, 1.63, -0.6), V(-0.43, 1.57, -1.9), V(-0.14, 1.56, -2.9), end.pos.clone()], false, 'centripetal');
    const mid = 50 + 14 * clamp01((1.7 - (this.aspect || 2)) / 0.8);
    return {pos: this.way.getPoint(u), look: r.look.clone().lerp(V(0, 1.42, DOORZ), smooth(0, 0.34, u)).lerp(end.look, smooth(0.55, 1, u)), fov: r.fov + (mid - r.fov) * smooth(0, 0.4, u) + (end.fov - mid) * smooth(0.6, 1, u)};
  }

  feed(o) { this.shift.feed(o); }

  resize(w, h, inset, foot) {
    const a = w / h; this.inset = inset || 0; this.foot = foot || 0;
    // while the page changes over, the new frame goes on with the very picture the old one showed, at the same scale and cropped
    // the way the page crops it, so that one can give way to the other unseen
    if (this.hold > 0 && this.size) {
      const [w0, h0] = this.size, k = Math.max(w / w0, h / h0), c = this.cam, half = Math.tan(c.fov * Math.PI / 360) * h / (k * h0);
      c.fov = Math.atan(half) * 360 / Math.PI; c.ox *= k * w0 / w; c.oy *= k * h0 / h;
    }
    this.size = [w, h]; this.aspect = a; this.camera.aspect = a;
    // the resting view keeps the whole apse and the trestle in frame: about 78 degrees across whatever the shape
    // and at least 41 degrees from the tops of the walls down to the papers, however wide the stage
    const hf = 80 * Math.PI / 180;
    this.restFov = Math.min(80, Math.max(41, 2 * Math.atan(Math.tan(hf / 2) / a) * 180 / Math.PI));
    const narrow = clamp01((1.9 - a) / 0.9);
    this.rest = {pos: new THREE.Vector3(0, 1.84 + 0.2 * narrow, 2.95), look: new THREE.Vector3(0, 1.2, -1.4), fov: this.restFov};
    this.introKeys = this.keys(); this.glide = null; this.way = null;
    if (this.snap == null) this.snap = true;
  }

  // The way in, as keyframes: [time, position, look, fov]. The first frame is the laboratory's last.
  keys() {
    const r = this.rest, V = (x, y, z) => new THREE.Vector3(x, y, z);
    return [
      [0.0, V(-0.15, YL + 1.32, ZD + 1.9), V(0, YL + 1.12, ZD - 0.5), 40],
      [0.6, V(-0.15, YL + 1.32, ZD + 1.9), V(0, YL + 1.12, ZD - 0.5), 40],
      [3.0, V(0, YL + 1.28, ZD - 0.2), V(0, 1.2, -0.4), 50, 'flow'],
      [4.5, V(0, 1.68, ZH - 0.35), V(0, 1.35, -1.8), 50],
      [6.1, V(-0.1, 1.7, ZH - 0.45), this.pieces.wallA.centre.clone(), 46],
      [6.8, V(-0.1, 1.7, ZH - 0.45), this.pieces.wallA.centre.clone(), 46],
      [8.7, V(0.1, 1.7, ZH - 0.45), this.pieces.wallB.centre.clone(), 46],
      [9.3, V(0.1, 1.7, ZH - 0.45), this.pieces.wallB.centre.clone(), 46],
      [10.9, r.pos.clone(), r.look.clone(), r.fov]
    ];
  }
  get introLength() { return 10.9; }

  // Where the camera sits to read a piece: square on to its face, far enough back that it fills most of the frame.
  focusPose(key) {
    // under the inner door's five signs, from a few steps back: the lintel is large, and the leaves stand below it
    if (key === 'door') { const a = this.aspect || 2, h = Math.max(2.2, 1.5 / a), fov = 42; return {pos: new THREE.Vector3(0, 1.56, DOORZ + h / 2 / Math.tan(fov * Math.PI / 360)), look: new THREE.Vector3(0, 1.9, DOORZ), fov}; }
    const p = this.pieces[key], a = this.aspect || 2, fov = 34, vf = fov * Math.PI / 180;
    const fitH = (p.h * 1.22) / 2 / Math.tan(vf / 2), fitW = (p.w * 1.22) / 2 / (Math.tan(vf / 2) * a * 0.72);
    const d = Math.max(fitH, fitW);
    const n = p.normal.clone();
    if (key === 'wallA' || key === 'wallB') n.applyAxisAngle(new THREE.Vector3(0, 1, 0), (key === 'wallA' ? -1 : 1) * 0.2);
    const pos = p.centre.clone().addScaledVector(n, d);
    // stand a touch above a paper lying on the slope, so the reading view is not from below the trestle
    return {pos, look: p.centre.clone(), fov};
  }

  pose(t) {
    if (this.state.shift) return this.shift.pose();
    if (this.introT != null) {
      const K = this.introKeys, T = this.introT;
      if (T >= K[K.length - 1][0]) return {pos: K[K.length - 1][1], look: K[K.length - 1][2], fov: K[K.length - 1][3]};
      // the move through the doorway and down the steps is one glide along a curve through its three keys
      const g = K.findIndex(k => k[4] === 'flow');
      if (g > 0 && T > K[g - 1][0] && T < K[g + 1][0]) {
        const u = easeInOut((T - K[g - 1][0]) / (K[g + 1][0] - K[g - 1][0]));
        const cp = this.glide || (this.glide = [new THREE.CatmullRomCurve3([K[g - 1][1], K[g][1], K[g + 1][1]]), new THREE.CatmullRomCurve3([K[g - 1][2], K[g][2], K[g + 1][2]])]);
        const f = u < 0.5 ? K[g - 1][3] + (K[g][3] - K[g - 1][3]) * u * 2 : K[g][3] + (K[g + 1][3] - K[g][3]) * (u - 0.5) * 2;
        return {pos: cp[0].getPoint(u), look: cp[1].getPoint(u), fov: f};
      }
      let i = 0; while (i < K.length - 2 && T > K[i + 1][0]) i++;
      const [t0, p0, l0, f0] = K[i], [t1, p1, l1, f1] = K[i + 1];
      const u = easeInOut((T - t0) / (t1 - t0));
      return {pos: p0.clone().lerp(p1, u), look: l0.clone().lerp(l1, u), fov: f0 + (f1 - f0) * u};
    }
    if (this.trip) {
      const g = this.trip, w = this.walk(this.walkAt()), k = smooth(0, Math.min(2, g.T * 0.45), g.t), f = g.from;
      return {pos: f.pos.clone().lerp(w.pos, k), look: f.look.clone().lerp(w.look, k), fov: f.fov + (w.fov - f.fov) * k};
    }
    // on the way to the last shift the camera moves in on the terminal, to where the opening will start
    if (this.state.quiet) return this.shift.screenPose(1.1);
    if (this.state.focus && this.pieces[this.state.focus]) return this.focusPose(this.state.focus);
    return this.rest;
  }

  frame(dt) {
    if (!this.size) return;
    const want = this.pose(), c = this.cam;
    const off = want.off || [0, 0], keyed = this.introT != null || !!this.trip || (this.state.shift && this.shift.phase === 'opening');
    const snapped = this.snap, still = this.hold > 0 && !snapped && !keyed;
    if (this.hold > 0) this.hold -= dt;
    if (this.snap || keyed) { c.pos.copy(want.pos); c.look.copy(want.look); c.fov = want.fov; c.ox = off[0]; c.oy = off[1]; this.snap = false; }
    else if (!still) {
      // the long moves of the last shift ride a little heavier than the hall's close looks
      const k = 1 - Math.exp(-dt * (this.state.shift ? 2.3 : 3.2));
      c.pos.lerp(want.pos, k); c.look.lerp(want.look, k); c.fov += (want.fov - c.fov) * k; c.ox += (off[0] - c.ox) * k; c.oy += (off[1] - c.oy) * k;
    }
    const cam = this.camera;
    cam.position.copy(c.pos); cam.lookAt(c.look); cam.fov = c.fov; cam.updateProjectionMatrix();
    // in a close look the piece sits right of centre, clear of the scanner's reading panel on the left
    const f = this.trip ? smooth(0.7, 1, this.walkAt()) : this.state.focus && this.introT == null && !this.state.quiet ? clamp01(1 - c.pos.distanceTo(want.pos) / 2) : 0;
    if (!still) this.slid = snapped ? f : this.slid + (f - this.slid) * (1 - Math.exp(-dt * 7));
    const ox = ((this.aspect || 2) > 1.25 ? -0.14 * this.slid : 0) + c.ox, oy = c.oy;
    if (Math.abs(ox) > 1e-4 || Math.abs(oy) > 1e-4) cam.setViewOffset(this.size[0], this.size[1], this.size[0] * ox, this.size[1] * oy, this.size[0], this.size[1]); else cam.clearViewOffset();
  }

  // Pointer from the page: hover and click pick a piece; returns its index in PIECES, or -1.
  pointer(kind, ndc) {
    const pick = () => {
      if (!ndc || this.introT != null || this.trip || this.state.quiet) return null;
      if (!this.state.shift && this.state.focus === 'door') return 'door';   // at the door there is nothing else to pick
      this.ray.setFromCamera(new THREE.Vector2(ndc[0], ndc[1]), this.camera);
      const hits = this.ray.intersectObjects(this.state.shift ? this.shift.picks() : this.hits.filter(h => this.state.door || h.userData.key !== 'door'), false);
      return hits.length ? hits[0].object.userData.key : null;
    };
    if (kind === 'hover') { this.hover = pick(); return this.hover ? PICKS.indexOf(this.hover) : -1; }
    if (kind === 'down' || kind === 'click') { const k = pick(); return k ? PICKS.indexOf(k) : -1; }
    return -1;
  }

  // Screen anchors for the scanner tabs: each piece's pin point in world space, and whether it faces the camera.
  anchors() {
    const out = {};
    for (const key of PIECES) out[key] = this.pieces[key].anchorWorld;
    if (this.state.shift) this.shift.anchors(out);
    return out;
  }

  update(t, dt) {
    this.t = t;
    if (this.introT != null) {
      this.introT += dt;
      if (this.introT >= this.introLength) { this.introT = null; this.phase = this.state.focus ? 'focus' : 'rest'; this.snap = true; }
    }
    if (this.trip) { this.trip.t += dt; if (this.trip.t >= this.trip.T) { this.arrive(); this.snap = true; } }
    // while the crew reads the door's signs, the last shift gets ready, so that its opening will not stumble
    if (this.state.door && !this.trip && !this.shift.warm && (this.idle += dt) > 1.5) this.shift.warmUp(this.renderer, this.camera);
    // the fog warms as the camera leaves the laboratory
    const inHall = clamp01((ZD - this.cam.pos.z) / 1.4);
    this.scene.fog.color.setRGB(0.07 + 0.04 * inHall, 0.085 + 0.03 * inHall, 0.1 + 0.005 * inHall);
    this.scene.fog.density = 0.12 - 0.08 * inHall;
    for (const key of PIECES) {
      const want = this.hover === key || this.state.focus === key ? 1 : 0;
      this.glow[key] += (want - this.glow[key]) * clamp01(dt * 6);
      for (const m of this.pieces[key].mats) if (m.emissive) m.emissive.setRGB(0.09, 0.085, 0.07).multiplyScalar(this.glow[key] * (this.state.focus === key ? 0.4 : 1));
    }
    this.shift.stepDt = dt; this.shift.update(t, dt, !!this.snap);
    if (this.state.shift) this.phase = this.shift.phase;
    // pieces that would stand between the camera and a close look step aside
    const v = this.shift.view, hideTerm = (this.state.focus === 'wallB' && this.introT == null) || (v && (v === 'compare' ? !(this.shift.openT < 6.7 && this.shift.phase === 'opening') : v === 'restore' ? this.shift.phase === 'proof' : v !== 'scan')) ? 0 : 1;
    this.termFade += (hideTerm - this.termFade) * (this.snap ? 1 : clamp01(dt * 4));
    for (const m of this.termMats) m.opacity = this.termFade;
    this.termGroup.visible = this.termFade > 0.02;
    this.termLight.intensity = (3.5 + 0.4 * Math.sin(t * 1.3)) * this.termFade;
    this.frame(dt || 1 / 30);
    const p = this.dustPts.geometry.attributes.position, from = this.dustFrom, dir = this.dustDir;
    for (let i = 0; i < this.dust.length; i++) {
      const [f0, a0, r, s] = this.dust[i];
      const f = (f0 + t * (0.006 + s * 0.008)) % 1, a = a0 + t * 0.05 * (s - 0.5);
      const rr = r * (0.55 + 0.45 * f) + 0.02 * Math.sin(t * 0.6 + s * 20);
      p.setXYZ(i, from.x + dir.x * f + Math.cos(a) * rr, from.y + dir.y * f + Math.sin(t * 0.8 + s * 9) * 0.01, from.z + dir.z * f + Math.sin(a) * rr);
    }
    p.needsUpdate = true;
    this.shaftMat.uniforms.uTime.value = t;
  }
}
