// The laboratory: four sample capsules under a scanning gantry, a marble doorway set into the ruined wall,
// the gold "chandelier" of the 2055 quantum processor and a shaft of daylight through the broken ceiling.
import * as THREE from 'three';
import { concrete, brushed, cssTexture, cloneTex, envFromPanels, softSprite, rng, smooth, easeInOut, clamp01 } from './core.js';
import { capsuleMaterials, buildCapsule } from './capsule.js';
import { DOOR_W, DOOR_H, buildDoorway, setDoorway } from './doorway.js';

const DOOR_X = 2.42, WALL_Z = -1.55, BENCH_Y = 0.92;
const CAP_X = [0.48, 0.86, 1.24, 1.62];

function rock(r, seed, mat) {
  const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, rnd = rng(seed);
  const map = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!map.has(key)) map.set(key, 0.72 + rnd() * 0.5);
    const k = map.get(key); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.7, p.getZ(i) * k);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.scale.setScalar(r); m.castShadow = m.receiveShadow = true; return m;
}

// Dilution refrigerator: gold plates stepping down to the mixing chamber, threaded with coaxial lines.
function chandelier(env) {
  const g = new THREE.Group();
  const gold = new THREE.MeshPhysicalMaterial({color: 0xE2B25E, metalness: 1, roughness: 0.22, envMap: env, envMapIntensity: 1.4, clearcoat: 0.4});
  const copper = new THREE.MeshStandardMaterial({color: 0xC9824F, metalness: 1, roughness: 0.3, envMap: env, envMapIntensity: 1.2});
  const steel = new THREE.MeshStandardMaterial({color: 0xAEB6BC, metalness: 1, roughness: 0.35, envMap: env});
  const plates = [[0.33, 2.36], [0.28, 2.08], [0.235, 1.83], [0.195, 1.61], [0.155, 1.42], [0.12, 1.27]];
  plates.forEach(([r, y], i) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.02, 56), gold); p.position.y = y; g.add(p);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(r, 0.006, 6, 56), gold); lip.rotation.x = Math.PI / 2; lip.position.y = y - 0.01; g.add(lip);
    if (i < plates.length - 1) {
      const [r2, y2] = plates[i + 1];
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2 + 0.4, rr = Math.min(r, r2) * 0.82;
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, y - y2, 8), steel);
        rod.position.set(Math.cos(a) * rr, (y + y2) / 2, Math.sin(a) * rr); g.add(rod);
      }
    }
  });
  const rnd = rng(17);
  for (let k = 0; k < 18; k++) {
    const a0 = rnd() * Math.PI * 2, twist = (rnd() - 0.5) * 2.2, pts = [];
    const top = plates[0][1], bot = plates[plates.length - 1][1] - 0.02;
    for (let s = 0; s <= 24; s++) {
      const f = s / 24, y = top - (top - bot) * f;
      let r = 0; for (let i = 0; i < plates.length - 1; i++) if (y <= plates[i][1] && y >= plates[i + 1][1]) { const u = (plates[i][1] - y) / (plates[i][1] - plates[i + 1][1]); r = plates[i][0] * (1 - u) + plates[i + 1][0] * u; }
      if (!r) r = plates[plates.length - 1][0];
      r *= 0.55 + 0.25 * Math.sin(f * 9 + k) ** 2;
      const a = a0 + twist * f;
      pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, k % 3 ? 0.0035 : 0.0055, 6), k % 4 ? copper : gold);
    g.add(tube);
  }
  const mix = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 32), gold); mix.position.y = 1.18; g.add(mix);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.08, 24), copper); tip.rotation.x = Math.PI; tip.position.y = 1.08; g.add(tip);
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 56), steel); flange.position.y = 2.62; g.add(flange);
  for (let k = 0; k < 3; k++) { const a = k * 2.094; const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 8), steel); rod.position.set(Math.cos(a) * 0.3, 2.78, Math.sin(a) * 0.3); g.add(rod); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export class LabScene {
  constructor(renderer, data) {
    this.renderer = renderer;
    const scene = this.scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b1116');
    scene.fog = new THREE.FogExp2('#0e161c', 0.17);
    const env = this.env = envFromPanels(renderer, {
      room: 0x0b0f12, floor: 0x15191c,
      panels: [
        {pos: [0.9, 5.5, 0], size: [3.2, 2.2], rot: [Math.PI / 2, 0, 0], color: '#DDE8F0', intensity: 6},
        {pos: [-2.5, 3.8, -1.2], size: [3.0, 0.12], rot: [Math.PI / 2, 0, 0], color: '#E8F2F4', intensity: 9},
        {pos: [3.6, 1.2, -4.0], size: [1.0, 2.0], lookAt: [0, 1, 0], color: '#F2C985', intensity: 4},
        {pos: [-6, 1.5, 2], size: [2.5, 1.2], lookAt: [0, 1, 0], color: '#6F8796', intensity: 0.7},
        {pos: [5, 2.5, 4], size: [3, 2], lookAt: [0, 1, 0], color: '#3D5563', intensity: 0.6}
      ]
    });
    this.camera = new THREE.PerspectiveCamera(30, 4, 0.05, 40);
    this.t = 0; this.door = 0; this.scanX = CAP_X[0]; this.state = {filed: [false, false, false, false], sel: 0, gate: false};
    this.spin = CAP_X.map((_, j) => ({yaw: j * 1.7, pitch: 0, vyaw: 0.3, vpitch: 0, held: false, lift: 0}));
    this.hover = -1; this.focus = 0; this.focusOn = false; this.ray = new THREE.Raycaster(); this.stillTime = 4;
    this.base = {pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 26, off: 0};

    const marble = cssTexture('--img-marble'), meander = cssTexture('--img-meander');

    // Floor: cracked, damp concrete that holds a few reflections.
    const fl = concrete(21, {repeat: [3, 2], wet: true, cracks: 10});
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 5.7 - WALL_Z), new THREE.MeshStandardMaterial({...fl, bumpScale: 1.2, envMap: env, envMapIntensity: 0.8, color: 0x9a9a96}));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0.8, 0, (5.7 + WALL_Z) / 2); floor.receiveShadow = true; scene.add(floor);

    // Back wall with an opening for the doorway.
    const wallShape = new THREE.Shape(); wallShape.moveTo(-6, 0); wallShape.lineTo(7, 0); wallShape.lineTo(7, 3.4); wallShape.lineTo(-6, 3.4); wallShape.closePath();
    const hole = new THREE.Path(); hole.moveTo(DOOR_X - DOOR_W / 2, 0); hole.lineTo(DOOR_X + DOOR_W / 2, 0); hole.lineTo(DOOR_X + DOOR_W / 2, DOOR_H); hole.lineTo(DOOR_X - DOOR_W / 2, DOOR_H); hole.closePath();
    wallShape.holes.push(hole);
    const wc = concrete(8, {seams: [[0, 0.5, 1, 0.5], [0.25, 0, 0.25, 1], [0.75, 0, 0.75, 1]], cracks: 12, tone: [112, 116, 116]});
    for (const k of ['map', 'roughnessMap', 'bumpMap']) wc[k].repeat.set(0.25, 0.33);
    const wall = new THREE.Mesh(new THREE.ShapeGeometry(wallShape), new THREE.MeshStandardMaterial({...wc, bumpScale: 1.5, envMap: env, envMapIntensity: 0.5}));
    wall.position.z = WALL_Z; wall.receiveShadow = true; scene.add(wall);
    // The recess behind the doorway, and the warm light beyond it.
    const recessMat = new THREE.MeshStandardMaterial({color: 0x2a2620, roughness: 0.9});
    const recess = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W, DOOR_H + 1.3, 1.25), recessMat); recess.material.side = THREE.BackSide;
    recess.position.set(DOOR_X, (DOOR_H - 1.3) / 2, WALL_Z - 0.625); scene.add(recess);
    this.beyondMat = new THREE.MeshBasicMaterial({color: new THREE.Color('#F4D9A6')});
    const beyond = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_W * 0.98, (DOOR_H + 1.3) * 0.98), this.beyondMat); beyond.position.set(DOOR_X, (DOOR_H - 1.3) / 2, WALL_Z - 1.23); scene.add(beyond);
    const stepMat = new THREE.MeshStandardMaterial({map: cloneTex(cssTexture('--img-marble'), [0.4, 0.1]), color: 0xCBBFA8, roughness: 0.45});
    for (let k = 0; k < 6; k++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W - 0.04, 0.16, 0.16), stepMat);
      st.position.set(DOOR_X, -0.08 - k * 0.15, WALL_Z - 0.1 - k * 0.16); scene.add(st);
    }
    const glowBelow = new THREE.PointLight('#F0BE74', 3, 2.5, 2); glowBelow.position.set(DOOR_X, -0.6, WALL_Z - 0.85); scene.add(glowBelow);
    this.glowBelow = glowBelow;
    this.doorLight = new THREE.PointLight('#F2C987', 2, 6, 2); this.doorLight.position.set(DOOR_X, 1.1, WALL_Z - 0.2); scene.add(this.doorLight);

    // Marble doorway: posts, lintel with a meander frieze, two carved leaves and the bronze dials (doorway.js).
    const dw = this.doorway = buildDoorway(scene, env, {x: DOOR_X, z: WALL_Z, marble, meander});
    this.leaves = dw.leaves; this.dialMat = dw.dialMat; this.seamMat = dw.seamMat; this.seam = dw.seam; this.sill = dw.sill;
    // a second gap in the ceiling grazes the doorway, so the marble and the carved sun read
    const doorKey = new THREE.SpotLight('#F1E3C8', 55, 7, 0.34, 0.75, 1.6);
    doorKey.position.set(1.75, 3.3, 0.35); doorKey.target.position.set(DOOR_X + 0.05, 1.25, WALL_Z); doorKey.castShadow = true; doorKey.shadow.mapSize.set(512, 512); doorKey.shadow.bias = -0.0005;
    scene.add(doorKey, doorKey.target);

    // Bench: brushed steel top on a dark cabinet.
    const topMat = new THREE.MeshPhysicalMaterial({color: 0xA9B1B6, metalness: 1, roughness: 0.38, roughnessMap: brushed(9), envMap: env, envMapIntensity: 1, clearcoat: 0.15});
    const cabMat = new THREE.MeshStandardMaterial({color: 0x2c343a, metalness: 0.6, roughness: 0.55, envMap: env, envMapIntensity: 0.6});
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.04, 0.62), topMat); top.position.set(1.05, BENCH_Y - 0.02, 0.02);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.56, BENCH_Y - 0.08, 0.56), cabMat); cab.position.set(1.05, (BENCH_Y - 0.08) / 2 + 0.04, 0.02);
    for (const m of [top, cab]) { m.castShadow = m.receiveShadow = true; }
    scene.add(top, cab);
    for (let k = 0; k < 3; k++) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.004, 0.004), new THREE.MeshStandardMaterial({color: 0x11161a, roughness: 0.8}));
      line.position.set(1.05, 0.3 + k * 0.17, 0.301); scene.add(line);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 0.018), topMat); handle.position.set(1.05, 0.38 + k * 0.17, 0.31); scene.add(handle);
    }

    // The four capsules.
    const mats = capsuleMaterials(env);
    this.caps = data.molecules.map((mol, j) => {
      const c = buildCapsule(mol, mats, {light: true});
      c.group.position.set(CAP_X[j], BENCH_Y, 0.02);
      c.group.traverse(o => { if (o.isMesh && o.material !== mats.glass) { o.castShadow = true; o.receiveShadow = true; } });
      scene.add(c.group);
      const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.46, 12), new THREE.MeshBasicMaterial({visible: false}));
      hit.position.set(CAP_X[j], BENCH_Y + 0.22, 0.02); hit.userData.j = j; scene.add(hit); c.hit = hit;
      return c;
    });

    // Scanning gantry: a rail above the capsules and a head that throws a thin sheet of light.
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.025, 0.03), topMat); rail.position.set(1.05, 1.52, -0.12); scene.add(rail);
    for (const x of [0.3, 1.8]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.6, 0.03), topMat); post.position.set(x, 1.22, -0.12); post.castShadow = true; scene.add(post); }
    this.head = new THREE.Group();
    const headBox = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.09), cabMat); headBox.position.set(0, 1.49, -0.09); headBox.castShadow = true;
    const emitter = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.004, 0.07), new THREE.MeshBasicMaterial({color: new THREE.Color('#BDF3F0').multiplyScalar(4)})); emitter.position.set(0, 1.463, -0.09);
    const sheetMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: {uCol: {value: new THREE.Color('#9FE8E2')}, uK: {value: 1}},
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 uCol; uniform float uK; varying vec2 vUv; void main(){ float spread = abs(vUv.x - 0.5) * 2.0; float a = pow(clamp(vUv.y, 0.0, 1.0), 1.6) * 0.45 + 0.04; a *= 1.0 - smoothstep(0.55 * vUv.y + 0.05, 1.0, spread); a *= 1.0 - smoothstep(0.6 + 0.4 * (1.0 - vUv.y), 1.0, spread); gl_FragColor = vec4(uCol * a * uK, 1.0); }'
    });
    const sheetGeo = new THREE.BufferGeometry();
    const yTop = 1.46, yBot = BENCH_Y + 0.08;
    sheetGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, yTop, -0.125, 0, yTop, -0.055, 0, yBot, 0.24, 0, yBot, -0.26], 3));
    sheetGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0.45, 1, 0.55, 1, 1, 0, 0, 0], 2));
    sheetGeo.setIndex([0, 3, 2, 0, 2, 1]);
    this.sheet = new THREE.Mesh(sheetGeo, sheetMat);
    this.scanLight = new THREE.PointLight('#A6EEE8', 1.6, 0.9, 2); this.scanLight.position.set(0, 1.2, 0.08);
    this.head.add(headBox, emitter, this.sheet, this.scanLight); scene.add(this.head);

    // The quantum processor and the classical workstation, receding into the gloom on the left.
    const q = chandelier(env); q.position.set(-0.55, 0, -0.95); scene.add(q); this.chand = q;
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.018, 8, 64), new THREE.MeshStandardMaterial({color: 0x59636a, metalness: 0.9, roughness: 0.4, envMap: env}));
    frame.rotation.x = Math.PI / 2; frame.position.set(-0.55, 2.7, -0.95); scene.add(frame);
    const rack = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.95, 0.7), cabMat); rack.position.set(-1.85, 0.975, -1.15); rack.castShadow = rack.receiveShadow = true; scene.add(rack);
    const leds = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.006, 0.004), new THREE.MeshBasicMaterial({color: 0xffffff}), 96);
    const m4 = new THREE.Matrix4(), col = new THREE.Color(), rl = rng(4);
    this.ledSeeds = [];
    for (let i = 0; i < 96; i++) {
      const cx = i % 8, cy = Math.floor(i / 8);
      m4.makeTranslation(-1.85 - 0.2 + cx * 0.05, 0.55 + cy * 0.105, -0.798); leds.setMatrixAt(i, m4);
      leds.setColorAt(i, col.set(i % 5 === 0 ? '#E0A54A' : '#8FE0C8')); this.ledSeeds.push(rl());
    }
    this.leds = leds; scene.add(leds);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.36), new THREE.MeshBasicMaterial({color: new THREE.Color('#2E5A63')}));
    screen.position.set(-1.2, 1.22, -1.0); screen.rotation.y = 0.35; scene.add(screen); this.screen = screen;
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.03), cabMat); bezel.position.copy(screen.position).add(new THREE.Vector3(-0.005, 0, -0.018)); bezel.rotation.y = 0.35; scene.add(bezel);
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.0, 0.05), cabMat); stand.position.set(-1.2, 0.5, -1.03); scene.add(stand);

    // Ceiling with a collapsed opening above the bench; daylight falls through it.
    const ceil = new THREE.Shape(); ceil.moveTo(-6, -4); ceil.lineTo(7, -4); ceil.lineTo(7, 4); ceil.lineTo(-6, 4); ceil.closePath();
    const gap = new THREE.Path(), rr = rng(12), pts = [];
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, r = 0.45 + rr() * 0.25; pts.push([0.95 + Math.cos(a) * r * 1.3, -0.1 + Math.sin(a) * r]); }
    gap.moveTo(...pts[0]); pts.slice(1).forEach(p => gap.lineTo(...p)); gap.closePath(); ceil.holes.push(gap);
    const cc = concrete(31, {cracks: 8, tone: [96, 98, 98]}); for (const k of ['map', 'roughnessMap', 'bumpMap']) cc[k].repeat.set(0.3, 0.3);
    const ceiling = new THREE.Mesh(new THREE.ShapeGeometry(ceil), new THREE.MeshStandardMaterial({...cc, side: THREE.DoubleSide}));
    ceiling.rotation.x = Math.PI / 2; ceiling.position.y = 2.95; scene.add(ceiling);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.4, 12), new THREE.MeshBasicMaterial({color: new THREE.Color('#E9F4F6').multiplyScalar(3)}));
    tube.rotation.z = Math.PI / 2; tube.position.set(-1.4, 2.9, -0.4); scene.add(tube); this.tube = tube;
    this.tubeLight = new THREE.SpotLight('#DCEBF0', 40, 6, 1.1, 0.9, 2); this.tubeLight.position.set(-1.4, 2.85, -0.4); this.tubeLight.target.position.set(-1.2, 0, -0.6); scene.add(this.tubeLight, this.tubeLight.target);

    // Rubble.
    const rubbleMat = new THREE.MeshStandardMaterial({...concrete(44, {size: 256, cracks: 3}), color: 0xb0b0aa, bumpScale: 2});
    const rk = rng(77);
    [[0.12, 0.6, 0.12], [1.9, 0.3, 0.16], [2.05, 0.75, 0.08], [-0.2, 0.9, 0.1], [3.15, -0.9, 0.22], [2.95, -0.55, 0.1], [-1.3, 0.2, 0.14], [1.35, 0.75, 0.06], [0.7, 0.95, 0.05]].forEach(([x, z, r], i) => {
      const m = rock(r, 100 + i, rubbleMat); m.position.set(x, r * 0.45, z); m.rotation.set(rk() * 3, rk() * 3, rk() * 3); scene.add(m);
    });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.6), rubbleMat); slab.position.set(3.2, 0.45, -1.2); slab.rotation.set(0.2, -0.4, 1.05); slab.castShadow = true; scene.add(slab);

    // Daylight through the ruin: a shadow-casting spot, a visible shaft and dust motes inside it.
    const sun = this.sun = new THREE.SpotLight('#E6EEF2', 330, 9, 0.42, 0.85, 1.6);
    sun.position.set(0.85, 4.2, -0.35); sun.target.position.set(1.05, BENCH_Y, 0.05);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.camera.near = 1; sun.shadow.camera.far = 7;
    scene.add(sun, sun.target);
    const shaftMat = this.shaftMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: {uTime: {value: 0}, uCol: {value: new THREE.Color('#C9DCE4')}, uK: {value: 0.075}},
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); vY = uv.y; gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: 'uniform float uTime, uK; uniform vec3 uCol; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.2); float a = f * smoothstep(0.0, 0.35, vY) * (1.0 - smoothstep(0.75, 1.0, vY)) * uK; a *= 0.85 + 0.15 * sin(vY * 23.0 + uTime * 0.7); gl_FragColor = vec4(uCol * a, 1.0); }'
    });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.5, 3.0, 48, 1, true), shaftMat);
    const from = sun.position.clone(), to = new THREE.Vector3(1.05, BENCH_Y - 0.3, 0.05), dir = to.clone().sub(from);
    shaft.position.copy(from).add(dir.clone().multiplyScalar(0.5)); shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize());
    shaft.scale.y = dir.length() / 3.0; scene.add(shaft);
    const N = 420, dpos = new Float32Array(N * 3), dr = rng(9);
    this.dust = []; for (let i = 0; i < N; i++) { const f = dr(), a = dr() * Math.PI * 2, r = Math.sqrt(dr()) * (0.3 + 0.3 * f); this.dust.push([f, a, r, dr()]); }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
    this.dustPts = new THREE.Points(dg, new THREE.PointsMaterial({map: softSprite(), size: 0.012, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color('#D9E6EA').multiplyScalar(1.5), opacity: 0.8}));
    this.dustFrom = from; this.dustDir = dir; scene.add(this.dustPts);

    scene.add(new THREE.HemisphereLight('#5A7282', '#1E2020', 1.6));
    const rim = new THREE.DirectionalLight('#9FB8C8', 0.9); rim.position.set(-2, 3, 3); scene.add(rim);
    this.update(0, 0);
  }

  setState(s) {
    if (s.sel != null && s.sel !== this.state.sel && this.focusOn && !s.instant) this.focusSwitch = true;
    Object.assign(this.state, s);
    this.caps.forEach((c, j) => c.setStatus(this.state.filed[j] ? 'filed' : 'pending', j === this.state.sel ? 1.15 : 0.8));
    if (s.instant) { this.door = this.state.gate ? 1 : 0; this.scanX = CAP_X[this.state.sel] || CAP_X[0]; }
  }

  // Camera framing. Wide banners pull the camera back. inset is the share of the width that the page's text covers
  // from the left: the room is centred in the clear part, and with no text over the picture (0) it is centred.
  // Stills and films have no page (null) and keep the shift of a wide banner.
  resize(w, h, inset = null) {
    const a = w / h, wide = clamp01((a - 2.0) / 1.6);
    this.size = [w, h]; this.camera.aspect = a; this.wide = wide;
    this.lean = inset == null ? wide : clamp01(inset / 0.4);
    this.base.fov = 30 - wide * 5;
    this.base.pos.set(1.55 + wide * 0.05, 1.36, 3.3 + wide * 0.3);
    this.base.look.set(1.62 + wide * 0.1, 1.27, -0.6);
    this.base.off = inset == null ? -0.17 * wide : -0.5 * inset;
    this.frame();
  }

  // Blend between the room view and a close look at the chosen capsule.
  frame() {
    if (!this.size) return;
    if (this.camOverride) { const o = this.camOverride, cam = this.camera; cam.position.set(...o.pos); cam.lookAt(...o.look); cam.fov = o.fov; cam.clearViewOffset(); cam.updateProjectionMatrix(); return; }
    const [w, h] = this.size, cam = this.camera, f = easeInOut(this.focus), j = this.state.sel ?? 0;
    const cx = CAP_X[j], wide = this.wide, lean = this.lean ?? wide;
    const pos = new THREE.Vector3(cx - 0.42 * lean - 0.05, BENCH_Y + 0.36, 0.95 + 0.35 * wide), look = new THREE.Vector3(cx - 0.3 * lean, BENCH_Y + 0.23, 0.02);
    cam.position.lerpVectors(this.base.pos, pos, f);
    const tgt = new THREE.Vector3().lerpVectors(this.base.look, look, f);
    let fov = this.base.fov + (24 - this.base.fov) * f;
    const d = easeInOut(this.doorFocus || 0);
    if (d > 0) {
      cam.position.lerp(new THREE.Vector3(DOOR_X - 0.15, 1.32, WALL_Z + 1.9), d);
      tgt.lerp(new THREE.Vector3(DOOR_X, 1.12, WALL_Z - 0.5), d);
      fov += (40 - fov) * d;
    }
    cam.lookAt(tgt);
    cam.fov = fov;
    cam.updateProjectionMatrix();
    const off = this.base.off * (1 - f) * (1 - d);
    if (Math.abs(off) > 1e-4) cam.setViewOffset(w, h, w * off, 0, w, h); else cam.clearViewOffset();
  }

  // Scripted moments from the game.
  cue(name) { if (name === 'door') { this.cueDoor = true; this.focusOn = false; this.state.gate = true; } }

  // Pointer from the page: hover, down, drag, up, click, escape. Returns the capsule under the pointer, or -1.
  pointer(kind, ndc, o = {}) {
    const pick = () => {
      if (!ndc) return -1;
      this.ray.setFromCamera(new THREE.Vector2(ndc[0], ndc[1]), this.camera);
      const hits = this.ray.intersectObjects(this.caps.map(c => c.hit), false);
      return hits.length ? hits[0].object.userData.j : -1;
    };
    if (kind === 'hover') { this.hover = pick(); return this.hover; }
    if (kind === 'down') {
      const j = pick(); if (j < 0) { this.focusOn = false; return -1; }
      this.grab = j; this.wasSel = j === this.state.sel; this.spin[j].held = true; this.spin[j].vyaw = 0; this.spin[j].vpitch = 0; return j;
    }
    if (kind === 'drag' && this.grab != null) {
      const s = this.spin[this.grab], k = 0.0105 / (1 + this.focus * 0.4);
      s.yaw += o.dx * k; s.pitch = Math.max(-1.3, Math.min(1.3, s.pitch + o.dy * k));
      s.vyaw = s.vyaw * 0.5 + (o.dx * k / o.dt) * 0.5; s.vpitch = s.vpitch * 0.5 + (o.dy * k / o.dt) * 0.5;
      return this.grab;
    }
    if ((kind === 'up' || kind === 'click') && this.grab != null) {
      const s = this.spin[this.grab]; s.held = false;
      if (kind === 'click') { s.vyaw = 0.3; if (this.wasSel) this.focusOn = !this.focusOn; }
      this.grab = null; return -1;
    }
    if (kind === 'escape') { this.focusOn = false; return -1; }
    return -1;
  }

  update(t, dt) {
    this.t = t;
    const st = this.state;
    // doors ease towards their target
    const target = st.gate ? 1 : 0;
    this.door += (target - this.door) * clamp01(dt * 1.3);
    if (Math.abs(target - this.door) < 1e-3) this.door = target;
    const o = easeInOut(this.door);
    setDoorway(this.doorway, o, smooth);
    this.beyondMat.color.set('#F4D9A6').multiplyScalar(0.3 + 1.1 * o);
    this.doorLight.intensity = 2 + 16 * o;
    this.dialMat.emissive.set('#E5B871').multiplyScalar(0.25 * o);
    this.glowBelow.intensity = 1 + 9 * o;
    // molecules turn slowly; the selected capsule's model turns a little faster
    this.caps.forEach((c, j) => {
      const s = this.spin[j], auto = j === st.sel ? 0.5 : 0.28;
      if (!s.held) {
        s.vyaw += (auto - s.vyaw) * clamp01(dt * 0.9);
        s.vpitch *= Math.exp(-dt * 2.5);
        s.yaw += s.vyaw * dt;
        s.pitch += s.vpitch * dt; s.pitch += (Math.sin(t * 0.4 + j) * 0.1 - s.pitch) * clamp01(dt * 0.6);
      }
      const want = s.held ? 1 : this.hover === j ? 0.5 : 0;
      s.lift += (want - s.lift) * clamp01(dt * 6);
      c.pivot.rotation.set(s.pitch, s.yaw, 0, 'XYZ');
      c.pivot.position.y = 0.075 + 0.15 + Math.sin(t * 0.9 + j * 1.3) * 0.005 + s.lift * 0.012;
      c.pivot.scale.setScalar(1 + s.lift * 0.06);
      if (c.light) c.light.intensity = 0.45 + 0.08 * Math.sin(t * 2.1 + j) + s.lift * 0.6;
    });
    this.focus += ((this.focusOn ? 1 : 0) - this.focus) * clamp01(dt * 2.4);
    if (this.cueDoor) this.doorFocus = Math.min(1, (this.doorFocus || 0) + dt / 2.6);
    const clear = 1 - 0.85 * this.focus;
    this.bloomScale = 1 - 0.8 * this.focus;
    this.shaftMat.uniforms.uK.value = 0.075 * clear; this.dustPts.material.opacity = 0.8 * clear; this.scene.fog.density = 0.17 - 0.08 * this.focus;
    if (Math.abs((this.focusOn ? 1 : 0) - this.focus) < 1e-3) this.focus = this.focusOn ? 1 : 0;
    this.frame();
    // scanner head glides to the selected capsule and sweeps across it
    const sx = CAP_X[st.sel] ?? CAP_X[0];
    this.scanX += (sx - this.scanX) * clamp01(dt * 2.2);
    const x = this.scanX + Math.sin(t * 1.7) * 0.07;
    this.head.position.x = x; this.sheet.material.uniforms.uK.value = 0.85 + 0.15 * Math.sin(t * 13.0);
    // flickering tube, blinking racks, breathing screen
    const fl = (t % 6.1) > 5.85 ? 0.35 : 1; // one short dip every few seconds
    this.tube.material.color.set('#E9F4F6').multiplyScalar(3 * fl); this.tubeLight.intensity = 40 * fl;
    const col = new THREE.Color();
    for (let i = 0; i < this.ledSeeds.length; i++) {
      const s = this.ledSeeds[i], on = Math.sin(t * (1 + s * 5) + s * 40) > 0.2 - s * 0.6;
      col.set(i % 5 === 0 ? '#E0A54A' : '#8FE0C8').multiplyScalar(on ? 2.2 : 0.12); this.leds.setColorAt(i, col);
    }
    this.leds.instanceColor.needsUpdate = true;
    this.screen.material.color.set('#2E5A63').multiplyScalar(0.8 + 0.2 * Math.sin(t * 0.7));
    // dust drifts down the shaft
    const p = this.dustPts.geometry.attributes.position, from = this.dustFrom, dir = this.dustDir;
    const side1 = new THREE.Vector3(1, 0, 0), side2 = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < this.dust.length; i++) {
      const [f0, a0, r, s] = this.dust[i];
      const f = (f0 + t * (0.006 + s * 0.008)) % 1, a = a0 + t * 0.05 * (s - 0.5);
      const rr = r * (0.55 + 0.45 * f) + 0.02 * Math.sin(t * 0.6 + s * 20);
      p.setXYZ(i, from.x + dir.x * f + side1.x * Math.cos(a) * rr + side2.x * Math.sin(a) * rr,
        from.y + dir.y * f + Math.sin(t * 0.8 + s * 9) * 0.01,
        from.z + dir.z * f + side2.z * Math.sin(a) * rr);
    }
    p.needsUpdate = true;
    this.shaftMat.uniforms.uTime.value = t;
  }
}
