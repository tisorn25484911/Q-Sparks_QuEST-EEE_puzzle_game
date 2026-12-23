// Still capsule thumbnails for the tray buttons: each molecule in its capsule, on a transparent background,
// once with the amber ring (not yet certified) and once with the green ring (certificate filed).
import * as THREE from 'three';
import { envFromPanels } from './core.js';
import { capsuleMaterials, buildCapsule } from './capsule.js';

export function renderThumbs(data, w = 96, h = 186) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const r = new THREE.WebGLRenderer({canvas, alpha: true, antialias: true, preserveDrawingBuffer: true, premultipliedAlpha: false});
  r.setPixelRatio(1); r.setSize(w, h, false);
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15; r.setClearColor(0x000000, 0);
  const env = envFromPanels(r, {room: 0x252b31, floor: 0x3b4146, panels: [
    {pos: [-3, 3, 3], size: [2.5, 2.5], lookAt: [0, 0.2, 0], color: '#F1F4F6', intensity: 5},
    {pos: [3.5, 1.5, -2], size: [1.2, 3], lookAt: [0, 0.2, 0], color: '#BFD3DD', intensity: 3},
    {pos: [0, 4, 0], size: [3, 3], rot: [Math.PI / 2, 0, 0], color: '#FFFFFF', intensity: 2}]});
  const mats = capsuleMaterials(env);
  mats.glass = new THREE.MeshPhysicalMaterial({color: 0xffffff, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.2, envMap: env, envMapIntensity: 1.7, depthWrite: false, side: THREE.DoubleSide});
  const cam = new THREE.PerspectiveCamera(17, w / h, 0.1, 10); cam.position.set(0, 0.25, 1.62); cam.lookAt(0, 0.224, 0);
  const out = {};
  data.molecules.forEach((mol, j) => {
    for (const status of ['pending', 'filed']) {
      const scene = new THREE.Scene();
      const c = buildCapsule(mol, mats, {light: true});
      c.setStatus(status, 1.05); c.light.intensity = 0.16;
      c.pivot.rotation.set(0.1, 0.32, 0);
      // a dark interior behind the molecule, so the thumbnail reads the same on light and dark buttons
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.097, 0.097, 0.3, 48, 1, true), new THREE.MeshStandardMaterial({color: 0x121920, roughness: 0.85, metalness: 0.1, side: THREE.BackSide}));
      inner.position.y = 0.075 + 0.15; c.group.add(inner);
      scene.add(c.group);
      const key = new THREE.DirectionalLight('#FFFFFF', 2.2); key.position.set(-1, 2, 2.5); scene.add(key);
      const rim = new THREE.DirectionalLight('#BFD8E4', 1.2); rim.position.set(1.5, 1, -2); scene.add(rim);
      scene.add(new THREE.HemisphereLight('#AFC4D0', '#2A2E32', 0.8));
      r.render(scene, cam);
      out[mol.id + (status === 'filed' ? '1' : '0')] = canvas.toDataURL('image/png');
    }
  });
  r.dispose(); r.forceContextLoss();
  return out;
}
