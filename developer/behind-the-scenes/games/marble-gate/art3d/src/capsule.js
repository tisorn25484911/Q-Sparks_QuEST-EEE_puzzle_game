// Sample capsules: a glass tube between machined steel caps, holding a ball-and-stick model of one molecule.
import * as THREE from 'three';
import { brushed } from './core.js';

export const STATUS = {pending: new THREE.Color('#E0A54A'), filed: new THREE.Color('#8FE0C8'), idle: new THREE.Color('#9FC3D6')};

export function capsuleMaterials(env) {
  const brush = brushed(3, false);
  return {
    steel: new THREE.MeshPhysicalMaterial({color: 0xb9c1c7, metalness: 1, roughness: 0.32, roughnessMap: brush, envMap: env, envMapIntensity: 1.1, clearcoat: 0.3, clearcoatRoughness: 0.25}),
    dark: new THREE.MeshStandardMaterial({color: 0x22282d, metalness: 0.7, roughness: 0.45, envMap: env}),
    glass: new THREE.MeshPhysicalMaterial({color: 0xffffff, metalness: 0, roughness: 0.04, transmission: 1, thickness: 0.012, ior: 1.5,
      envMap: env, envMapIntensity: 1.25, specularIntensity: 1, attenuationColor: new THREE.Color('#D8EEF0'), attenuationDistance: 0.6, side: THREE.DoubleSide, transparent: false}),
    atom: new THREE.MeshPhysicalMaterial({color: 0x56606a, metalness: 0.2, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.12, envMap: env, envMapIntensity: 0.9}),
    hydrogen: new THREE.MeshPhysicalMaterial({color: 0xE9EEF0, metalness: 0, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15, envMap: env, envMapIntensity: 0.8}),
    bond: new THREE.MeshStandardMaterial({color: 0x9aa6ae, metalness: 0.4, roughness: 0.35, envMap: env})
  };
}

const lathe = (pts, seg = 56) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

// Ball-and-stick model from the game's lattice data (bond length 1). Long molecules stand upright.
export function moleculeModel(mol, mats, fit) {
  const pts = mol.points.map(([x, y]) => new THREE.Vector3(x, y, 0));
  const box = new THREE.Box3().setFromPoints(pts), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const upright = size.x > size.y * 1.6;
  pts.forEach(p => { p.sub(c); if (upright) p.set(p.y, p.x, 0); });
  const w = (upright ? size.y : size.x) + 2.2, h = (upright ? size.x : size.y) + 2.2;
  const s = Math.min(fit.w / w, fit.h / h);
  const g = new THREE.Group();
  const atoms = new THREE.InstancedMesh(new THREE.SphereGeometry(0.26, 14, 10), mats.atom, pts.length);
  const m4 = new THREE.Matrix4();
  pts.forEach((p, i) => { m4.makeTranslation(p.x, p.y, p.z); atoms.setMatrixAt(i, m4); });
  const bonds = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.085, 0.085, 1, 8, 1, true), mats.bond, mol.edges.length);
  const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), mid = new THREE.Vector3(), dir = new THREE.Vector3(), sc = new THREE.Vector3();
  mol.edges.forEach(([a, b], i) => {
    dir.subVectors(pts[b], pts[a]); const L = dir.length(); dir.normalize();
    mid.addVectors(pts[a], pts[b]).multiplyScalar(0.5); q.setFromUnitVectors(up, dir); sc.set(1, L, 1);
    m4.compose(mid, q, sc); bonds.setMatrixAt(i, m4);
  });
  // hydrogen on every edge carbon, pointing outwards in the plane (C-H is about 0.77 of a C-C bond)
  const nb = pts.map(() => []); mol.edges.forEach(([a, b]) => { nb[a].push(b); nb[b].push(a); });
  const hs = [];
  pts.forEach((p, i) => {
    if (nb[i].length >= 3) return;
    const out = new THREE.Vector3(); nb[i].forEach(k => out.add(pts[k].clone().sub(p))); out.multiplyScalar(-1);
    if (out.lengthSq() < 1e-6) return; out.normalize();
    if (nb[i].length === 2) hs.push(p.clone().addScaledVector(out, 0.77));
    else { const perp = new THREE.Vector3(-out.y, out.x, 0); hs.push(p.clone().addScaledVector(out.clone().add(perp.clone().multiplyScalar(0.9)).normalize(), 0.77), p.clone().addScaledVector(out.clone().sub(perp.multiplyScalar(0.9)).normalize(), 0.77)); }
  });
  const hy = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 10, 8), mats.hydrogen, hs.length);
  const hb = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 6, 1, true), mats.bond, hs.length);
  hs.forEach((h, i) => {
    m4.makeTranslation(h.x, h.y, h.z); hy.setMatrixAt(i, m4);
    let best = 0, bd = 1e9; pts.forEach((p, k) => { const d = p.distanceToSquared(h); if (d < bd) { bd = d; best = k; } });
    dir.subVectors(h, pts[best]); const L = dir.length(); dir.normalize(); mid.addVectors(h, pts[best]).multiplyScalar(0.5);
    q.setFromUnitVectors(up, dir); sc.set(1, L, 1); m4.compose(mid, q, sc); hb.setMatrixAt(i, m4);
  });
  g.add(atoms, bonds, hy, hb); g.scale.setScalar(s);
  g.userData.upright = upright;
  return g;
}

// One capsule, 0.44 m tall. Returns the group plus handles for the status light and the molecule.
export function buildCapsule(mol, mats, o = {}) {
  const g = new THREE.Group();
  const R = 0.1, H = 0.3, B = 0.075;
  const base = new THREE.Mesh(lathe([[0, 0], [0.118, 0], [0.122, 0.006], [0.122, 0.036], [0.116, 0.042], [0.116, 0.052], [0.112, 0.058], [0.108, B], [0, B]]), mats.steel);
  const ringMat = new THREE.MeshBasicMaterial({color: STATUS.pending.clone().multiplyScalar(2.2), toneMapped: true});
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.119, 0.0035, 8, 72), ringMat);
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.047;
  const floorPlate = new THREE.Mesh(new THREE.CircleGeometry(R * 0.96, 48), mats.dark);
  floorPlate.rotation.x = -Math.PI / 2; floorPlate.position.y = B + 0.002;
  const lensMat = new THREE.MeshBasicMaterial({color: STATUS.pending.clone().multiplyScalar(1.4), transparent: true, opacity: 0.9});
  const lens = new THREE.Mesh(new THREE.RingGeometry(0.035, 0.07, 48), lensMat);
  lens.rotation.x = -Math.PI / 2; lens.position.y = B + 0.003;
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 64, 1, true), mats.glass);
  glass.position.y = B + H / 2;
  const top = new THREE.Mesh(lathe([[0, 0], [0.108, 0], [0.112, 0.012], [0.116, 0.016], [0.116, 0.04], [0.11, 0.046], [0.05, 0.05], [0.045, 0.066], [0.03, 0.072], [0, 0.072]]), mats.steel);
  top.position.y = B + H;
  const groove = new THREE.Mesh(new THREE.TorusGeometry(0.1165, 0.0022, 6, 64), mats.dark);
  groove.rotation.x = Math.PI / 2; groove.position.y = B + H + 0.028;
  g.add(base, ring, floorPlate, lens, glass, top, groove);
  const pivot = new THREE.Group(); pivot.position.y = B + H / 2;
  const model = mol ? moleculeModel(mol, mats, {w: R * 1.78, h: H * 0.86}) : null;
  if (model) pivot.add(model);
  g.add(pivot);
  let light = null;
  if (o.light) { light = new THREE.PointLight(STATUS.pending, 1.1, 0.6, 2); light.position.set(0, B + 0.04, 0); g.add(light); }
  const api = {
    group: g, pivot, model, ring, lens, light,
    setStatus(key, k = 1) {
      const c = STATUS[key] || STATUS.pending;
      ringMat.color.copy(c).multiplyScalar(1.5 * k); lensMat.color.copy(c).multiplyScalar(0.7 * k);
      if (light) light.color.copy(c);
    }
  };
  return api;
}
