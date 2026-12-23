// The marble doorway between the laboratory and the hall of signs. Both scenes build it here, so the hall's way in
// starts on exactly the doorway the laboratory shows: posts, a lintel with a meander frieze, two carved leaves on
// their pivots, the bronze plate with the four dials, and the light at the seam while the leaves are shut.
import * as THREE from 'three';
import { cloneTex } from './core.js';

export const DOOR_W = 0.88, DOOR_H = 2.05;

// Carved sun on the doorway leaves, drawn as a bump map; each leaf carries one half.
function sunBump(side) {
  const W = 256, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, W, H);
  const cx = side < 0 ? W : 0, cy = H * 0.36, k = W / 100;
  x.strokeStyle = '#1c1c1c'; x.lineCap = 'round';
  x.lineWidth = 3.2 * k * 0.42; x.beginPath(); x.arc(cx, cy, 34 * k * 0.8, 0, Math.PI * 2); x.stroke();
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, r1 = 42 * k * 0.8, r2 = (i % 2 ? 70 : 96) * k * 0.8;
    x.lineWidth = (i % 2 ? 2.5 : 4) * k * 0.42;
    x.beginPath(); x.moveTo(cx + r1 * Math.cos(a), cy + r1 * Math.sin(a)); x.lineTo(cx + r2 * Math.cos(a), cy + r2 * Math.sin(a)); x.stroke();
  }
  // a sunk panel border
  x.lineWidth = 6; x.strokeStyle = '#3a3a3a'; x.strokeRect(side < 0 ? 18 : -10, 26, W - 8, H - 52);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}

// x: the doorway's centre; z: the face of the wall it is set in; y: the floor it stands on.
// dials: the bronze plate with the laboratory's four dials; the inner door has none.
export function buildDoorway(scene, env, {x: DOOR_X, z: WALL_Z, y: Y0 = 0, marble, meander, dials = true}) {
  const mMat = (rep, off) => new THREE.MeshStandardMaterial({map: cloneTex(marble, rep, off), color: 0xE4E6E2, roughness: 0.38, bumpMap: cloneTex(marble, rep, off), bumpScale: 0.4, envMap: env, envMapIntensity: 0.7});
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.17, DOOR_H + 0.05, 0.24), mMat([0.15, 0.9], [0.1, 0]));
  const postR = postL.clone(); postR.material = mMat([0.15, 0.9], [0.6, 0.1]);
  postL.position.set(DOOR_X - DOOR_W / 2 - 0.085, Y0 + (DOOR_H + 0.05) / 2, WALL_Z + 0.06); postR.position.set(DOOR_X + DOOR_W / 2 + 0.085, Y0 + (DOOR_H + 0.05) / 2, WALL_Z + 0.06);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W + 0.5, 0.26, 0.3), mMat([0.7, 0.2], [0.2, 0.5]));
  lintel.position.set(DOOR_X, Y0 + DOOR_H + 0.13 + 0.03, WALL_Z + 0.08);
  const frieze = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_W + 0.46, 0.09), new THREE.MeshStandardMaterial({map: cloneTex(meander, [5.2, 1]), color: 0xD8DAD5, roughness: 0.5, envMap: env, envMapIntensity: 0.5}));
  frieze.position.set(DOOR_X, Y0 + DOOR_H + 0.16, WALL_Z + 0.232);
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W + 0.62, 0.06, 0.38), mMat([0.8, 0.05], [0, 0.2]));
  cornice.position.set(DOOR_X, Y0 + DOOR_H + 0.33, WALL_Z + 0.1);
  for (const m of [postL, postR, lintel, cornice]) { m.castShadow = m.receiveShadow = true; }
  scene.add(postL, postR, lintel, frieze, cornice);
  const leaves = [];
  const bronze = new THREE.MeshStandardMaterial({color: 0xB48A58, metalness: 1, roughness: 0.32, envMap: env, envMapIntensity: 1.3});
  for (const side of [-1, 1]) {
    const lw = DOOR_W / 2 - 0.004;
    const pivot = new THREE.Group(); pivot.position.set(DOOR_X + side * DOOR_W / 2, Y0, WALL_Z - 0.02);
    const leafMat = new THREE.MeshStandardMaterial({map: cloneTex(marble, [0.22, 0.85], [side < 0 ? 0.1 : 0.45, 0.05]), color: 0xDADDD8, roughness: 0.42, bumpMap: sunBump(side), bumpScale: 2.2, envMap: env, envMapIntensity: 0.6});
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(lw, DOOR_H - 0.01, 0.07), leafMat);
    leaf.position.set(-side * lw / 2, (DOOR_H - 0.01) / 2, 0); leaf.castShadow = leaf.receiveShadow = true;
    pivot.add(leaf);
    scene.add(pivot); leaves.push({pivot, side});
  }
  // the four dials sit in the doorway's frame, on a bronze plate in the right-hand post
  const postFront = WALL_Z + 0.06 + 0.12, postX = DOOR_X + DOOR_W / 2 + 0.085;
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.46, 0.008), bronze); plate.position.set(postX, Y0 + 1.1, postFront + 0.004); plate.castShadow = true; if (dials) scene.add(plate);
  const notchMat = new THREE.MeshStandardMaterial({color: 0x3a2a18, roughness: 0.6});
  for (let k = 0; dials && k < 4; k++) {
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.036, 0.024, 36), bronze);
    dial.rotation.x = Math.PI / 2; dial.position.set(postX, Y0 + 1.29 - k * 0.125, postFront + 0.02);
    const notch = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.028, 0.006), notchMat);
    notch.position.set(0, 0.013, 0.013); notch.rotation.x = -Math.PI / 2; dial.add(notch); dial.rotation.y = k * 0.9;
    dial.castShadow = true; scene.add(dial);
  }
  // Light leaking at the seam and threshold while the doors are shut.
  const seamMat = new THREE.MeshBasicMaterial({color: new THREE.Color('#F6D9A0').multiplyScalar(2.5), transparent: true, opacity: 1});
  const seam = new THREE.Mesh(new THREE.PlaneGeometry(0.006, DOOR_H - 0.04), seamMat); seam.position.set(DOOR_X, Y0 + DOOR_H / 2, WALL_Z + 0.017); scene.add(seam);
  const sill = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_W, 0.006), seamMat); sill.position.set(DOOR_X, Y0 + 0.004, WALL_Z + 0.017); scene.add(sill);
  return {leaves, dialMat: bronze, seamMat, seam, sill};
}

// The leaves at an opening between 0 (shut) and 1 (open), with the seam light fading as they part.
export function setDoorway(dw, open, smooth) {
  for (const {pivot, side} of dw.leaves) pivot.rotation.y = side < 0 ? 1.3 * open : -1.3 * open;
  dw.seamMat.opacity = 1 - smooth(0, 0.15, open);
}
