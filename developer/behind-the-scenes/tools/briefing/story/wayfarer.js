// 2102: the game's own opening scene, seen from close behind the Wayfarer. And, for the end card, the same Earth at sunrise.
import * as THREE from 'three';
import { OrbitScene } from '../../../games/marble-gate/art3d/src/orbit.js';
import crop from '../../../games/marble-gate/assets/earth/crop.json';
import { DEG, makePost, rng, smooth } from './look.js';

const EARTH = '../../../games/marble-gate/assets/earth/';
const media = () => ({...Object.fromEntries(['day', 'clouds', 'night', 'land', 'moon'].map(k => [k, `${EARTH}${k}.jpg`])), crop});
const LOOK = {bloom: 0.62, radius: 0.55, threshold: 0.7, vignette: 0.45, grain: 0.022};   // as in the game

// The game's ship is made to be seen small. This gives it what a close view needs: plating, its name, vents, pipes and lit engines.
function dress(ship) {
  const g = ship.group, r = rng(12), W = 1024, H = 2048, make = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }, cc = make(), bc = make(), x = cc.getContext('2d'), b = bc.getContext('2d');
  x.fillStyle = '#A9B0B5'; x.fillRect(0, 0, W, H); b.fillStyle = '#808080'; b.fillRect(0, 0, W, H);
  const plates = (x0, y0, w, h) => { if ((Math.max(w, h) < 70 + r() * 120 && r() < 0.8) || Math.max(w, h) < 46) {
      const v = Math.round(150 + r() * 42 - (r() < 0.12 ? 58 : 0)); x.fillStyle = `rgb(${v},${v + 4},${v + 7})`; x.fillRect(x0, y0, w, h); x.strokeStyle = 'rgba(28,33,38,.75)'; x.lineWidth = 1.6; x.strokeRect(x0, y0, w, h); b.strokeStyle = '#1c1c1c'; b.lineWidth = 3; b.strokeRect(x0, y0, w, h);
      if (r() < 0.3) { b.fillStyle = r() < 0.5 ? '#9a9a9a' : '#6c6c6c'; b.fillRect(x0 + 5, y0 + 5, w - 10, h - 10); } if (r() < 0.2) for (let k = 0; k < 5; k++) { x.fillStyle = 'rgba(24,28,32,.8)'; x.fillRect(x0 + w * 0.2, y0 + h * (0.25 + k * 0.11), w * 0.6, 2.4); }
      for (let k = 6; k < w - 4; k += 11) { x.fillStyle = 'rgba(40,46,52,.55)'; x.fillRect(x0 + k, y0 + 3.5, 1.6, 1.6); } return; }
    if (w > h * (0.6 + r() * 0.8)) { const m = w * (0.3 + r() * 0.4); plates(x0, y0, m, h); plates(x0 + m, y0, w - m, h); } else { const m = h * (0.3 + r() * 0.4); plates(x0, y0, w, m); plates(x0, y0 + m, w, h - m); } };
  plates(0, 0, W, H);
  for (let k = 0; k < 420; k++) { const px = r() * W, py = r() * H, l = 30 + r() * 170, q = x.createLinearGradient(0, py, 0, py + l); q.addColorStop(0, `rgba(30,28,26,${0.05 + r() * 0.12})`); q.addColorStop(1, 'rgba(30,28,26,0)'); x.fillStyle = q; x.fillRect(px, py, 1 + r() * 7, l); }   // streaks of soot, blown back
  const at = z => (1 - (z + 0.46) / 0.965) * H;
  for (const [u, turn] of [[0.25, 1], [0.75, -1]]) {   // its name along each side, and a sand-coloured band
    x.save(); x.translate(u * W + turn * 88, at(turn > 0 ? 0.225 : -0.135)); x.rotate(turn * Math.PI / 2); x.fillStyle = 'rgba(186,193,198,.96)'; x.fillRect(-34, -46, 868, 92); x.fillStyle = 'rgba(26,31,36,.96)'; x.font = '600 74px Jost'; x.letterSpacing = '30px'; x.textBaseline = 'middle'; x.fillText('WAYFARER', 0, 0); x.restore();
    x.fillStyle = 'rgba(190,140,66,.85)'; x.fillRect(u * W - turn * 34 - 5, at(0.27), 10, at(-0.3) - at(0.27)); }
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t; };
  let hull, dark; const fins = []; g.traverse(o => { if (!o.isMesh) return; if (o.geometry.type === 'PlaneGeometry') { fins.push(o); return; } if (o.material.map && o.geometry.type === 'LatheGeometry') { hull = o; } else if (!dark && o.geometry.type === 'TorusGeometry') dark = o.material; });
  { const p = hull.geometry.attributes.position, uv = hull.geometry.attributes.uv; for (let i = 0; i < p.count; i++) uv.setY(i, (p.getY(i) + 0.46) / 0.965); uv.needsUpdate = true; }   // plates of even size along the hull
  for (const f of fins) f.visible = false;   // built again below, as solid radiators
  hull.material = Object.assign(hull.material.clone(), {map: tex(cc, true), bumpMap: tex(bc, false), bumpScale: 1.6, metalness: 0.35, roughness: 0.5});
  const add = (geo, mat, p, rot, s) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); if (rot) m.rotation.set(...rot); if (s) m.scale.set(...s); g.add(m); return m; }, box = (w, h, l) => new THREE.BoxGeometry(w, h, l), pale = new THREE.MeshStandardMaterial({color: 0xA7ADB2, metalness: 0.4, roughness: 0.5, envMap: dark.envMap});
  for (let k = 0; k < 46; k++) { const z = -0.4 + r() * 0.56, up = r() < 0.6, a = (r() - 0.5) * 0.7, R = 0.069 * (z > 0.1 ? 0.92 : 1); add(box(0.006 + r() * 0.016, 0.005 + r() * 0.009, 0.01 + r() * 0.035), r() < 0.55 ? dark : pale, [Math.sin(a) * R * 1.55, (up ? 1 : -1) * Math.cos(a) * R * 0.97, z], [0, 0, up ? -a : a]); }
  for (const s of [-1, 1]) { const wing = new THREE.Group(); wing.position.set(s * 0.034, 0.052, -0.27); wing.rotation.z = -s * 0.55; g.add(wing); const on = (w, h, l, mat, p) => { const m = new THREE.Mesh(box(w, h, l), mat); m.position.set(...p); wing.add(m); };
    on(0.0022, 0.082, 0.2, dark, [0, 0.052, 0]); for (let k = 0; k < 14; k++) on(0.005, 0.074, 0.0035, pale, [0, 0.052, -0.091 + k * 0.014]); on(0.006, 0.006, 0.206, pale, [0, 0.094, 0]); on(0.008, 0.01, 0.21, dark, [0, 0.012, 0]);
    add(new THREE.CylinderGeometry(0.0035, 0.0035, 0.42, 8), dark, [s * 0.062, 0.052, -0.14], [Math.PI / 2, 0, 0]); add(new THREE.CylinderGeometry(0.0028, 0.0028, 0.36, 8), pale, [s * 0.075, 0.043, -0.1], [Math.PI / 2, 0, 0]);
    for (const z of [-0.37, -0.31, -0.2, -0.14]) add(new THREE.TorusGeometry(0.0385, 0.0028, 6, 28), dark, [s * 0.16, -0.012, z]);
    for (let k = 0; k < 6; k++) add(box(0.004, 0.02, 0.006), dark, [s * 0.199, -0.012, -0.34 + k * 0.012]);
    add(new THREE.CylinderGeometry(0.031, 0.031, 0.002, 28), new THREE.MeshBasicMaterial({color: new THREE.Color(0.5, 0.78, 1).multiplyScalar(5)}), [s * 0.16, -0.012, -0.412], [Math.PI / 2, 0, 0]);
    const flame = new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: {uK: {value: 1}}, vertexShader: 'varying float vY; varying vec3 vN, vV; void main(){ vY = uv.y; vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform float uK; varying float vY; varying vec3 vN, vV; void main(){ float f = pow(clamp(abs(dot(normalize(vN), normalize(vV))), 0., 1.), 1.4); gl_FragColor = vec4(mix(vec3(.16, .38, 1.), vec3(.5, .8, 1.), vY) * f * f * pow(clamp(vY, 0., 1.), 3.) * .95 * uK, 1.); }'});
    const plume = add(new THREE.CylinderGeometry(0.026, 0.006, 0.34, 28, 1, true), flame, [s * 0.16, -0.012, -0.595], [Math.PI / 2, 0, 0]); (ship.plumes ??= []).push(plume); }
  add(new THREE.CylinderGeometry(0.0012, 0.0012, 0.13, 6), pale, [0.02, 0.12, -0.02], [0.3, 0, 0.1]); add(new THREE.SphereGeometry(0.019, 20, 10, 0, Math.PI * 2, 0, 1.1), pale, [-0.02, 0.083, 0.03], [-1.0, 0, 0]);
  add(box(0.05, 0.008, 0.16), dark, [0, -0.0665, 0.02]); add(box(0.03, 0.012, 0.09), pale, [0, -0.07, 0.03]);
}

export class Wayfarer {
  constructor(renderer, letters) {
    const o = this.orbit = new OrbitScene(renderer, media()); o.instantFade = true; o.resize(1920, 1080); dress(o.ship); o.moonLight.intensity = 1.6;
    const fill = this.fill = new THREE.DirectionalLight('#A9BEDA', 1.5); o.scene.add(fill, fill.target);   // a little light on the side that faces us
    const c = o.camera; c.updateMatrixWorld(); this.home = {pos: c.position.clone(), q: c.quaternion.clone(), at: (x, y, d) => new THREE.Vector3(x, y, 0.5).unproject(this.still).sub(c.position).normalize().multiplyScalar(d).add(this.home.pos)}; this.still = c.clone(); this.still.updateMatrixWorld();
    this.post = makePost(renderer, o.scene, c, {...LOOK, extra: [letters.pass()]});
  }
  draw(t, seconds) {
    const o = this.orbit, c = o.camera, s = t / seconds, k = s * s * (3 - 2 * s) * 0.62 + s * 0.38, {pos, q} = this.home; o.update(t, 1 / 24);
    c.position.copy(pos); c.quaternion.copy(q); c.rotateY((1.6 - 1.6 * k) * DEG); c.rotateZ((-1.4 + 1.4 * k) * DEG);
    // the Wayfarer draws ahead of the camera, turning towards the light on the coast, and ends where the game shows it
    const g = o.ship.group, d = 0.040 * Math.pow(0.15 / 0.040, k), at = this.home.at(0.27 + 0.27 * k, 0.13 + 0.33 * k, d), m = this.still.matrixWorld, X = new THREE.Vector3().setFromMatrixColumn(m, 0), Y = new THREE.Vector3().setFromMatrixColumn(m, 1), Z = new THREE.Vector3().setFromMatrixColumn(m, 2);
    const yaw = (38 + 34 * k) * DEG, dip = (7 + 5 * k) * DEG, to = X.clone().multiplyScalar(-Math.sin(yaw) * Math.cos(dip)).addScaledVector(Z, -Math.cos(yaw) * Math.cos(dip)).addScaledVector(Y, -Math.sin(dip));
    g.position.copy(at); g.up.copy(Y); g.lookAt(at.clone().add(to)); g.rotateZ(-0.34 + 0.03 * Math.sin(t * 0.9));
    this.fill.target.position.copy(at); this.fill.position.copy(at).addScaledVector(X, -0.7).addScaledVector(Y, 0.8).addScaledVector(Z, 1);
    // its lamps and engines are drawn as glows, which must not swell when it is near
    const f = Math.pow(d / 0.15, 0.75); for (const n of [o.ship.red, o.ship.green, o.ship.white]) n.scale.set(0.05 * f, 0.05 * f, 1); for (const e of o.ship.glows) e.scale.multiplyScalar(0.35 + 0.65 * f);
    for (const p of o.ship.plumes) p.material.uniforms.uK.value = 0.9 + 0.1 * Math.sin(t * 23) * Math.sin(t * 9.1);
    this.post.render(t);
  }
}

// The end card: the same planet, with the Sun coming up behind the words.
export class Dawn {
  constructor(renderer, letters) {
    const o = this.orbit = new OrbitScene(renderer, media()); o.instantFade = true; o.resize(1920, 1080); o.ship.group.visible = false; o.moon.visible = false; this.letters = letters;
    // above the Indian Ocean, facing the place that called
    const ALT = 0.2, lat = -7 * DEG, lon = 90.5 * DEG, up = this.up = new THREE.Vector3(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)), call = o.beacon.position.clone().normalize(); this.ahead = call.addScaledVector(up, -call.dot(up)).normalize();
    // a softer glint of the Sun on the sea than in the game
    o.earth.material.fragmentShader = o.earth.material.fragmentShader.replace('* gs * 1.6', '* gs * 0.22');
    const c = o.camera; c.position.copy(up).multiplyScalar(1 + ALT); c.up.copy(up); c.fov = 34; c.updateProjectionMatrix(); this.dip = Math.acos(1 / (1 + ALT));
    this.disc = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({color: new THREE.Color('#FFF0D4').multiplyScalar(9)})); this.disc.scale.setScalar(200 * 0.0062); o.scene.add(this.disc);
    this.halo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({uniforms: {uK: {value: 0}}, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, vertexShader: 'varying vec2 vQ; void main(){ vQ = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uK; varying vec2 vQ; void main(){ float r = length(vQ), e = 1. - smoothstep(.6, 1., r); gl_FragColor = vec4((vec3(1., .74, .46) * exp(-r * 9.) * .75 + vec3(1., .5, .24) * exp(-r * 3.4) * .13) * uK * e, 1.); }'})); this.halo.renderOrder = 6; o.scene.add(this.halo);
    this.back = new THREE.PointLight('#FFD9A0', 0, 40, 1.2); letters.scene.add(this.back);
    this.post = makePost(renderer, o.scene, c, {...LOOK, extra: [letters.pass()]});
  }
  draw(t, seconds) {
    const o = this.orbit, c = o.camera, s = t / seconds, k = 1 - (1 - s) * (1 - s), pitch = this.dip + (4.6 - 1.2 * k) * DEG;
    o.update(39.4 + t, 1 / 24);
    c.lookAt(c.position.clone().addScaledVector(this.ahead, Math.cos(pitch)).addScaledVector(this.up, -Math.sin(pitch))); c.updateMatrixWorld();
    const rise = (-1.5 + 2.3 * k) * DEG, el = -this.dip + rise, sun = this.ahead.clone().multiplyScalar(Math.cos(el)).addScaledVector(this.up, Math.sin(el)).normalize();   // from just under the edge of the world to just over it
    o.earthU.uSun.value.copy(sun); o.atmo.material.uniforms.uSun.value.copy(sun); o.sunLight.position.copy(sun).multiplyScalar(10); this.disc.position.copy(c.position).addScaledVector(sun, 200);
    const seen = smooth(-0.35, 0.35, rise / DEG); this.halo.position.copy(c.position).addScaledVector(sun, 20); this.halo.scale.setScalar(20 * 0.8); this.halo.quaternion.copy(c.quaternion); this.halo.material.uniforms.uK.value = seen;
    this.back.position.set(0, this.letters.group.position.y - 1.4, -2.6); this.back.intensity = 6 + 46 * seen;
    this.post.render(t);
  }
}
