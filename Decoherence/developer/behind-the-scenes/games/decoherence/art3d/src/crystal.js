// The amber crystal on the archive. The whole ending waits for it, so it is drawn with a little physics instead of a coat of paint.
// A crystal is a set of flat faces that all look outwards. The shape is cut out by those faces, and the shader follows every line of
// sight through the same faces, as light goes through a real one: bent on the way in, thrown back inside wherever it meets a face too
// steeply, and a deeper amber with every centimetre. When the report is signed, a small light wakes in the middle, and each face shows
// its own picture of it.
import * as THREE from 'three';

// Every face: which way it looks (round the crystal, and upwards, in degrees) and how far it stands from the middle, in metres.
const FACES = [
  [2, 1.5, 0.0335], [61, -1, 0.0312], [118, 2, 0.0342], [181, 0, 0.0318], [243, -1.5, 0.0336], [299, 1, 0.0310],        // six sides, none quite like the next
  [5, 35, 0.0445], [64, 41, 0.0468], [121, 34, 0.0438], [184, 42, 0.0472], [240, 36, 0.0448], [302, 41, 0.0462],        // the point: three broad faces and three narrow ones
  [2, -36, 0.0412], [61, -34, 0.0398], [118, -36, 0.0416], [181, -35, 0.0402], [243, -36, 0.0412], [299, -34, 0.0396], [0, -90, 0.058],   // the foot, which stands in the brass
  [32, 0, 0.0362], [150, 1, 0.0366], [271, 0, 0.0360]        // thin faces along three edges, where the lamp catches
].map(([a, e, d]) => { const r = Math.PI / 180; return new THREE.Vector4(Math.cos(e * r) * Math.cos(a * r), Math.sin(e * r), Math.cos(e * r) * Math.sin(a * r), d); });

// Each face starts as a large square and is trimmed by all the others.
function cut() {
  const at = [], out = [], dot = (F, p) => F.x * p.x + F.y * p.y + F.z * p.z;
  FACES.forEach((F, i) => {
    const n = new THREE.Vector3(F.x, F.y, F.z), u = (Math.abs(n.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).cross(n).normalize(), v = n.clone().cross(u);
    let ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => n.clone().multiplyScalar(F.w).addScaledVector(u, a * 0.3).addScaledVector(v, b * 0.3));
    FACES.forEach((G, j) => { if (j === i) return; const next = []; ring.forEach((p, k) => { const q = ring[(k + 1) % ring.length], a = G.w - dot(G, p), b = G.w - dot(G, q); if (a >= 0) next.push(p); if (a * b < 0) next.push(p.clone().lerp(q, a / (a - b))); }); ring = next; });
    for (let k = 1; k + 1 < ring.length; k++) for (const p of [ring[0], ring[k], ring[k + 1]]) { at.push(p.x, p.y, p.z); out.push(n.x, n.y, n.z); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(out, 3)); return g;
}

const LIGHT = /* glsl */`
uniform vec4 gemFace[${FACES.length}]; uniform float gemLit; uniform vec3 gemEye; uniform mat3 gemTurn; varying vec3 vGemAt; varying vec3 vGemOut;
const float GLASS = 1.54; const vec3 DEEP = vec3(3.0, 17.0, 62.0);      // how strongly red, green and blue fade in a metre of amber
const vec3 HONEY = vec3(1.9, 1.35, 0.42);     // amber is a little cloudy, more so near its foot, and it holds some light in the cloud
float gemCloud(vec3 p) { return (1.25 - 9.0 * p.y) * (0.78 + 0.40 * sin(p.x * 130.0 + 2.1 * sin(p.y * 47.0 + p.z * 60.0 + 1.0)) * sin(p.z * 115.0 + 1.7 * sin(p.y * 81.0 - p.x * 70.0))); }
vec3 gemRoom(vec3 d) { return textureCubeUV(envMap, envMapRotation * (gemTurn * d), 0.08).rgb; }
const vec3 WAKE = vec3(1.0, 0.60, 0.25);
float gemHeart(vec3 p) { return exp(-dot(p.xz, p.xz) / 0.8e-4 - (p.y - 0.002) * (p.y - 0.002) / 8.0e-4); }
vec3 gemInside() {
  vec3 p = vGemAt, n = normalize(vGemOut), v = normalize(p - gemEye), room = vec3(0.0), heart = vec3(0.0);
  float c = max(-dot(v, n), 0.0); vec3 left = vec3(1.0 - (0.045 + 0.955 * pow(1.0 - c, 5.0))), d = refract(v, n, 1.0 / GLASS);
  for (int b = 0; b < 4; b++) {
    float t = 1.0; vec3 m = vec3(0.0, 1.0, 0.0);                          // the face that this stretch of the way ends on
    for (int i = 0; i < ${FACES.length}; i++) { float k = dot(gemFace[i].xyz, d); if (k > 1.0e-4) { float s = (gemFace[i].w - dot(gemFace[i].xyz, p)) / k; if (s > 1.0e-6 && s < t) { t = s; m = gemFace[i].xyz; } } }
    for (int j = 0; j < 6; j++) { float s = t * (float(j) + 0.5) / 6.0; vec3 q = p + d * s; heart += left * exp(-DEEP * s) * (gemHeart(q) * WAKE * gemLit + gemCloud(q) * HONEY) * t / 6.0; }
    left *= exp(-DEEP * t); p += d * t; float e = dot(d, m), o = 1.0 - GLASS * GLASS * (1.0 - e * e);
    if (o > 0.0) { float g = 0.045 + 0.955 * pow(1.0 - sqrt(o), 5.0); room += left * (1.0 - g) * gemRoom(refract(d, -m, GLASS)); left *= g; }
    d = reflect(d, m);
  }
  return (room + left * gemRoom(d) * 0.5) * 1.5 + heart;
}
`;

export function amberCrystal(env) {
  const own = {gemFace: {value: FACES}, gemLit: {value: 0}, gemEye: {value: new THREE.Vector3()}, gemTurn: {value: new THREE.Matrix3()}};
  const glass = new THREE.MeshStandardMaterial({color: 0x000000, roughness: 0.07, metalness: 0, envMap: env, envMapIntensity: 1.5});
  glass.onBeforeCompile = s => {
    Object.assign(s.uniforms, own);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGemAt; varying vec3 vGemOut;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGemAt = position; vGemOut = normal;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `${LIGHT}\nvoid main() {`).replace('#include <opaque_fragment>', 'outgoingLight += gemInside();\n#include <opaque_fragment>');
  };
  const mesh = new THREE.Mesh(cut(), glass); mesh.castShadow = true;
  mesh.onBeforeRender = (r, s, camera) => { mesh.worldToLocal(own.gemEye.value.setFromMatrixPosition(camera.matrixWorld)); own.gemTurn.value.setFromMatrix4(mesh.matrixWorld); glass.uniformsNeedUpdate = true; };
  return {mesh, light(k) { own.gemLit.value = k; }};
}
