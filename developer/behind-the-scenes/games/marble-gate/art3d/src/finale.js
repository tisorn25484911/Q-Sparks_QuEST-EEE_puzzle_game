// The ending: a round marble chamber. A capsule of liquid metal rises out of a pool in the central pillar,
// and a floor projector raises the recorded hologram of the scientist beside it.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { cssTexture, cloneTex, envFromPanels, fluting, softSprite, rng, smooth, easeOutCubic, clamp01, canvasTexture } from './core.js';
import { liquidMetal, metalPool } from './metal.js';
import { buildBust } from './holo.js';

const TOP = 1.07, HOLO = new THREE.Vector3(0.98, 0, 0.72);

function tileBump() {
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d'); x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, N, N);
  x.strokeStyle = '#2a2a2a'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, N - 3, N - 3);
  return canvasTexture(c, false, [1, 1]);
}

// Blurred, Fresnel-weighted planar reflection added on top of the lit marble floor.
const ReflectShader = {
  name: 'SoftReflection',
  uniforms: {color: {value: null}, tDiffuse: {value: null}, textureMatrix: {value: null}, uStrength: {value: 0.5}, uTexel: {value: new THREE.Vector2(1 / 512, 1 / 256)}, uMask: {value: null}},
  vertexShader: /* glsl */`
    uniform mat4 textureMatrix; varying vec4 vR; varying vec3 vW; varying vec2 vUv;
    void main(){ vR = textureMatrix * vec4(position, 1.0); vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vUv = uv; gl_Position = projectionMatrix * viewMatrix * wp; }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse, uMask; uniform float uStrength; uniform vec2 uTexel; varying vec4 vR; varying vec3 vW; varying vec2 vUv;
    void main(){
      vec2 uv = vR.xy / vR.w; vec3 acc = vec3(0.0); float wsum = 0.0;
      for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) {
        vec2 o = vec2(float(i), float(j)) * uTexel * 2.2; float w = exp(-float(i * i + j * j) / 4.0);
        acc += texture2D(tDiffuse, uv + o).rgb * w; wsum += w;
      }
      vec3 v = normalize(cameraPosition - vW); float f = 0.06 + 0.94 * pow(clamp(1.0 - v.y, 0.0, 1.0), 5.0);
      float seam = texture2D(uMask, vW.xz * 0.9).r;
      float fade = 1.0 - smoothstep(2.5, 7.0, length(vW.xz));
      gl_FragColor = vec4(acc / wsum * uStrength * mix(0.35, 1.0, f) * (0.35 + 0.65 * seam) * fade, 1.0);
    }`
};

function doricColumn(marble, flutes, env, h = 3.3) {
  const g = new THREE.Group();
  const shaftMat = new THREE.MeshStandardMaterial({map: cloneTex(marble, [0.6, 1.6], [Math.random() * 0.5, 0]), color: 0xD7DAD6, roughness: 0.42, normalMap: flutes, normalScale: new THREE.Vector2(1.2, 1.2), envMap: env, envMapIntensity: 0.45});
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, h, 64, 1, true), shaftMat); shaft.position.y = h / 2;
  const capMat = new THREE.MeshStandardMaterial({map: cloneTex(marble, [0.5, 0.2]), color: 0xD9DCD8, roughness: 0.4, envMap: env, envMapIntensity: 0.45});
  const ech = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.25, 0], [0.33, 0.07], [0.36, 0.13], [0, 0.13]].map(([r, y]) => new THREE.Vector2(r, y)), 48), capMat); ech.position.y = h;
  const abacus = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.1, 0.78), capMat); abacus.position.y = h + 0.18;
  for (const m of [shaft, ech, abacus]) { m.castShadow = true; m.receiveShadow = true; }
  g.add(shaft, ech, abacus);
  return g;
}

export class FinaleScene {
  constructor(renderer) {
    this.renderer = renderer;
    const scene = this.scene = new THREE.Scene();
    scene.background = new THREE.Color('#070b0f');
    scene.fog = new THREE.FogExp2('#0a1117', 0.11);
    const env = this.env = envFromPanels(renderer, {
      room: 0x101315, floor: 0x5d605e,
      panels: [
        {pos: [0, 6, 0], size: [1.6, 1.6], rot: [Math.PI / 2, 0, 0], shape: 'disc', color: '#F4E7D0', intensity: 14},
        {pos: [3.2, 1.6, 1.2], size: [0.5, 2.6], lookAt: [0, 1.3, 0], color: '#8FD3EE', intensity: 5},
        {pos: [0, -1.2, 0], size: [3.4, 3.4, 3.4], rot: [Math.PI / 2, 0, 0], shape: 'ring', tube: 0.02, color: '#E8B865', intensity: 9},
        {pos: [-4.5, 2.2, -3], size: [1.4, 3], lookAt: [0, 1, 0], color: '#C9B48E', intensity: 1.1},
        {pos: [4.5, 2.2, -3.5], size: [1.4, 3], lookAt: [0, 1, 0], color: '#AFC2CB', intensity: 0.9},
        {pos: [0, 2.0, 6], size: [6, 3], lookAt: [0, 1, 0], color: '#3A4A55', intensity: 1.4},
        {pos: [-5, 1.2, 2.5], size: [2.2, 2.6], lookAt: [0, 1, 0], color: '#D8C7A8', intensity: 2.2},
        {pos: [5.5, 1.4, 1.5], size: [2.0, 2.8], lookAt: [0, 1, 0], color: '#BFD3DD', intensity: 1.8}
      ]
    });
    this.camera = new THREE.PerspectiveCamera(24, 3, 0.05, 40);
    const marble = cssTexture('--img-marble'), meander = cssTexture('--img-meander');
    const flutes = fluting(20); flutes.repeat.set(1, 1);

    // Polished marble floor in large tiles, with an inlaid ring around the pillar.
    const seams = tileBump(); seams.repeat.set(1.15, 1.15);
    const floorMat = new THREE.MeshStandardMaterial({map: cloneTex(marble, [1.6, 3.4]), color: 0xB9BDBA, roughness: 0.24, roughnessMap: seams, bumpMap: seams, bumpScale: 0.6, envMap: env, envMapIntensity: 0.35});
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), floorMat); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const band = new THREE.Mesh(new THREE.RingGeometry(0.98, 1.06, 96), new THREE.MeshStandardMaterial({color: 0x6E5534, metalness: 1, roughness: 0.35, envMap: env}));
    band.rotation.x = -Math.PI / 2; band.position.y = 0.002; band.receiveShadow = true; scene.add(band);
    const mirror = this.mirror = new Reflector(new THREE.PlaneGeometry(16, 16), {textureWidth: 512, textureHeight: 256, clipBias: 0.003, shader: ReflectShader});
    mirror.material.transparent = true; mirror.material.blending = THREE.AdditiveBlending; mirror.material.depthWrite = false;
    mirror.material.uniforms.uMask.value = seams; mirror.rotation.x = -Math.PI / 2; mirror.position.y = 0.003; mirror.renderOrder = 1; scene.add(mirror);

    // The colonnade, receding into darkness, with a frieze above.
    const ring = [];
    for (let k = 0; k < 9; k++) {
      const a = Math.PI * (1.08 + k * 0.105), r = 3.6;
      const c = doricColumn(marble, flutes, env); c.position.set(0.5 + Math.cos(a) * r * 1.25, 0, -0.6 + Math.sin(a) * r); scene.add(c); ring.push(c);
    }
    // the inner door the players came through, open and lit, behind the camera: the chrome mirrors it
    this.doorGlow = new THREE.MeshBasicMaterial({color: new THREE.Color('#F2DDB4'), side: THREE.DoubleSide});
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.3), this.doorGlow); door.position.set(0.45, 1.15, 6.4); scene.add(door);
    this.doorLight = new THREE.SpotLight('#EAD8B8', 0, 12, 0.32, 0.9, 1.5); this.doorLight.position.set(0.45, 1.3, 6.2); this.doorLight.target.position.set(0.2, 0.9, 0); scene.add(this.doorLight, this.doorLight.target);
    // two columns behind the camera carry warm lamps: they light the front of the room and glint in the metal
    this.lamps = [];
    for (const [x, z] of [[-2.55, 1.7], [3.55, 1.55]]) {
      const c = doricColumn(marble, flutes, env); c.position.set(x, 0, z); scene.add(c);
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({color: new THREE.Color('#FFC772').multiplyScalar(6)}));
      bowl.rotation.x = Math.PI; bowl.position.set(x + (x < 0 ? 0.36 : -0.36), 2.15, z - 0.1); scene.add(bowl);
      const lamp = new THREE.PointLight('#F5B866', 0, 7, 1.8); lamp.position.copy(bowl.position).add(new THREE.Vector3(0, 0.12, 0)); scene.add(lamp); this.lamps.push(lamp);
    }
    const friezeMat = new THREE.MeshStandardMaterial({map: cloneTex(meander, [26, 1]), color: 0xBFC3BF, roughness: 0.5, side: THREE.BackSide, envMap: env, envMapIntensity: 0.3});
    const frieze = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.3, 96, 1, true, Math.PI * 0.95, Math.PI * 1.1), friezeMat);
    frieze.position.set(0.5, 3.72, -0.6); frieze.scale.x = 1.25; scene.add(frieze);
    const wallMat = new THREE.MeshStandardMaterial({map: cloneTex(marble, [5, 1.2]), color: 0x5A5F60, roughness: 0.7, side: THREE.BackSide});
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.4, 6, 96, 1, true), wallMat); wall.position.set(0.5, 3, -0.6); wall.scale.x = 1.25; scene.add(wall);

    // The pillar: stepped plinth, fluted drum, echinus and a square crown with glowing inlays.
    const pm = (rep, off) => new THREE.MeshStandardMaterial({map: cloneTex(marble, rep, off), color: 0xE2E4E0, roughness: 0.3, envMap: env, envMapIntensity: 0.55});
    const pillar = this.pillar = new THREE.Group();
    const step1 = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.52, 0.07, 64), pm([1, 0.1])); step1.position.y = 0.035;
    const step2 = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.44, 0.06, 64), pm([1, 0.1], [0.3, 0])); step2.position.y = 0.1;
    const drumMat = new THREE.MeshStandardMaterial({map: cloneTex(marble, [0.7, 0.7], [0.2, 0.1]), color: 0xE4E6E2, roughness: 0.32, normalMap: fluting(16), envMap: env, envMapIntensity: 0.55});
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.3, 0.78, 64, 1, false), drumMat); drum.position.y = 0.13 + 0.39;
    const ech = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.27, 0], [0.33, 0.05], [0.37, 0.1], [0, 0.1]].map(([r, y]) => new THREE.Vector2(r, y)), 64), pm([0.6, 0.2])); ech.position.y = 0.91;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.06, 0.82), pm([0.4, 0.4], [0.5, 0.5])); crown.position.y = TOP - 0.03;
    for (const m of [step1, step2, drum, ech, crown]) { m.castShadow = true; m.receiveShadow = true; pillar.add(m); }
    this.inlayMat = new THREE.MeshBasicMaterial({color: new THREE.Color('#F3C978')});
    const inlay = new THREE.Mesh(new THREE.TorusGeometry(0.228, 0.0045, 8, 96), this.inlayMat); inlay.rotation.x = Math.PI / 2; inlay.position.y = TOP + 0.002; pillar.add(inlay);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + Math.PI / 4, l = 0.27;
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.002, l), this.inlayMat);
      line.position.set(Math.cos(a) * (0.235 + l / 2), TOP + 0.001, Math.sin(a) * (0.235 + l / 2)); line.rotation.y = -a + Math.PI / 2; pillar.add(line);
    }
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + Math.PI / 16, gl = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.74, 0.004), this.inlayMat);
      gl.position.set(Math.cos(a) * 0.29, 0.52, Math.sin(a) * 0.29); gl.rotation.z = Math.atan2(0.03, 0.78) * Math.sign(Math.cos(a)) * 0; pillar.add(gl);
    }
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.012, 12, 96), new THREE.MeshStandardMaterial({color: 0xBFA06A, metalness: 1, roughness: 0.25, envMap: env, envMapIntensity: 1.3}));
    lip.rotation.x = Math.PI / 2; lip.position.y = TOP + 0.004; pillar.add(lip);
    const pool = this.pool = new THREE.Mesh(new THREE.CircleGeometry(0.205, 160), metalPool(env));
    this.poolMat = pool.material; pool.rotation.x = -Math.PI / 2; pool.position.y = TOP + 0.006; pillar.add(pool);
    scene.add(pillar);
    this.pillarLight = new THREE.PointLight('#F1C47A', 0.0, 2.2, 2); this.pillarLight.position.set(0, TOP + 0.12, 0.05); scene.add(this.pillarLight);

    // A small cube map of the real chamber, refreshed as things move, so the metal mirrors it.
    this.cubeRT = new THREE.WebGLCubeRenderTarget(128, {type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter});
    this.cubeCam = new THREE.CubeCamera(0.05, 30, this.cubeRT); this.cubeCam.position.set(0, 1.42, 0);
    this.cubeCam.children.forEach(c => c.layers.enable(1)); this.cubeCam.layers.enable(1);
    this.frameNo = 0;
    // The capsule of liquid metal.
    const capMat = this.capMat = liquidMetal(this.cubeRT.texture, {amp: 0.009, freq: 7.5, envMapIntensity: 1.55, color: 0xB4BCC2, roughness: 0.05});
    const cap = this.capsule = new THREE.Mesh(new THREE.CapsuleGeometry(0.106, 0.28, 32, 128), capMat);
    cap.castShadow = true; cap.position.y = 0.8; scene.add(cap);
    // the warm seam of what it carries, showing through the metal and beating slowly
    this.seamMat = new THREE.MeshBasicMaterial({color: new THREE.Color('#FFD58A')});
    const seam = new THREE.Mesh(new THREE.TorusGeometry(0.1075, 0.0028, 8, 128), this.seamMat); seam.rotation.x = Math.PI / 2; cap.add(seam);

    // Oculus light from above, its visible shaft and the dust in it.
    const sun = this.sun = new THREE.SpotLight('#F4E6CC', 0, 9, 0.2, 0.75, 1.4);
    sun.position.set(-0.25, 6.2, 0.45); sun.target.position.set(0, TOP, 0); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.02; sun.shadow.camera.near = 3; sun.shadow.camera.far = 8; scene.add(sun, sun.target);
    const shaftMat = this.shaftMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: {uTime: {value: 0}, uCol: {value: new THREE.Color('#E9DCC6')}, uK: {value: 0}},
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); vY = uv.y; gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: 'uniform float uTime, uK; uniform vec3 uCol; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.5); float a = f * smoothstep(0.0, 0.25, vY) * (1.0 - smoothstep(0.7, 1.0, vY)) * uK; gl_FragColor = vec4(uCol * a, 1.0); }'
    });
    const from = sun.position.clone(), to = new THREE.Vector3(0, 0.2, 0), dir = to.clone().sub(from);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.95, 1, 48, 1, true), shaftMat);
    shaft.position.copy(from).add(dir.clone().multiplyScalar(0.5)); shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize()); shaft.scale.y = dir.length(); scene.add(shaft);

    // Hologram projector set into the floor, its light cone and rising motes.
    const steel = new THREE.MeshStandardMaterial({color: 0x59636B, metalness: 1, roughness: 0.35, envMap: env, envMapIntensity: 1});
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.05, 64), steel); base.position.copy(HOLO).setY(0.025); base.castShadow = base.receiveShadow = true; scene.add(base);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.014, 10, 64), steel); collar.rotation.x = Math.PI / 2; collar.position.copy(HOLO).setY(0.052); scene.add(collar);
    this.lensMat = new THREE.MeshBasicMaterial({color: new THREE.Color('#9ED8EE')});
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.15, 48), this.lensMat); lens.rotation.x = -Math.PI / 2; lens.position.copy(HOLO).setY(0.053); scene.add(lens);
    this.holoLight = new THREE.PointLight('#8FD0EA', 0, 3.2, 2); this.holoLight.position.copy(HOLO).setY(0.9); scene.add(this.holoLight);
    const beamMat = this.beamMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: {uTime: {value: 0}, uCol: {value: new THREE.Color('#8FD3EE')}, uK: {value: 0}},
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec2 vUv; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); vUv = uv; gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: `uniform float uTime, uK; uniform vec3 uCol; varying vec3 vN; varying vec3 vV; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 1.8);
          float streak = 0.8 + 0.2 * sin(vUv.x * 160.0 + sin(vUv.x * 23.0) * 3.0) * sin(vUv.y * 9.0 - uTime * 2.5);
          float a = f * pow(clamp(1.0 - vUv.y, 0.0, 1.0), 1.35) * streak * uK * (0.9 + 0.1 * h(vec2(floor(uTime * 30.0), 1.0)));
          gl_FragColor = vec4(uCol * a, 1.0); }`
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.14, 1.95, 64, 1, true), beamMat);
    beam.geometry.translate(0, 0.975, 0);
    beam.position.copy(HOLO).setY(0.055); scene.add(beam); this.beam = beam;

    const N = 260, dpos = new Float32Array(N * 3), rr = rng(5);
    this.motes = []; for (let i = 0; i < N; i++) this.motes.push([rr(), rr() * Math.PI * 2, Math.sqrt(rr()), rr(), rr() < 0.55 ? 1 : 0]);
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
    const cols = new Float32Array(N * 3); mg.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    this.motePts = new THREE.Points(mg, new THREE.PointsMaterial({map: softSprite(), size: 0.016, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
    scene.add(this.motePts);

    // The scientist.
    const bust = buildBust(); this.bust = bust.group; this.holoMats = bust.mats;
    this.bust.traverse(o => o.layers.set(1));
    this.stillTime = 9;
    this.bust.position.set(HOLO.x, 1.5, HOLO.z); this.bust.rotation.y = -0.38; scene.add(this.bust);

    scene.add(new THREE.HemisphereLight('#2B3944', '#0E0F10', 0.5));
    const fill = new THREE.DirectionalLight('#9DB3C2', 0.25); fill.position.set(3, 3, 5); scene.add(fill);
    this.update(0, 0);
  }

  setState() {}

  resize(w, h) {
    const a = w / h, cam = this.camera; cam.aspect = a;
    cam.fov = a > 2.4 ? 27 : 34;
    this.framing = {a};
    cam.updateProjectionMatrix();
    this.mirror.getRenderTarget().setSize(Math.round(w * 0.5), Math.round(h * 0.5));
    this.mirror.material.uniforms.uTexel.value.set(1 / (w * 0.5), 1 / (h * 0.5));
  }

  // World point in the beam just under the hologram's shoulders, where the "Recorded 2077" stamp sits.
  anchor() { return new THREE.Vector3(HOLO.x, 1.3, HOLO.z + 0.1); }

  update(t, dt) {
    const a = this.framing ? this.framing.a : 3;
    const push = easeOutCubic(t / 7);
    const cx = 0.48;
    this.camera.position.set(cx + 0.2 * (1 - push) + Math.sin(t * 0.13) * 0.04, 1.42 - 0.04 * push + Math.sin(t * 0.21) * 0.01, (a > 2.4 ? 4.75 : 5.6) - 0.5 * push);
    this.camera.lookAt(cx + 0.02, 0.98, 0.25);
    if (this.camOverride) { const o = this.camOverride; this.camera.position.set(...o.pos); this.camera.lookAt(...o.look); this.camera.fov = o.fov; this.camera.updateProjectionMatrix(); }
    // pillar wakes
    const wake = smooth(0.15, 1.3, t);
    this.inlayMat.color.set('#F3C978').multiplyScalar(0.15 + 3.2 * wake * (0.92 + 0.08 * Math.sin(t * 2.3)));
    this.pillarLight.intensity = 0.9 * wake;
    for (const l of this.lamps) l.intensity = 9 * smooth(0.0, 1.0, t);
    this.doorGlow.color.set('#F2DDB4').multiplyScalar(2.6); this.doorLight.intensity = 28;
    this.sun.intensity = 30 * smooth(0, 1.6, t);
    this.shaftMat.uniforms.uK.value = 0.12 * smooth(0, 1.6, t);
    // capsule rises from the pool, then hovers and turns
    const rise = easeOutCubic((t - 0.7) / 2.6);
    const hover = smooth(3.0, 4.2, t);
    const y = 0.8 + (1.44 - 0.8) * rise + Math.sin((t - 3.3) * 1.25) * 0.014 * hover;
    this.capsule.position.set(0, y, 0);
    this.seamMat.color.set('#FFD58A').multiplyScalar((0.6 + 1.6 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.6), 3)) * smooth(2.6, 3.6, t));
    this.capsule.rotation.set(Math.sin(t * 0.5) * 0.05 * hover, t * 0.35, Math.sin(t * 0.37) * 0.04 * hover);
    const cu = this.capMat.userData.u; cu.uTime.value = t; cu.uAmp.value = 0.009 + 0.007 * (1 - smooth(1.2, 3.6, t)) * smooth(0.6, 1.0, t);
    const pu = this.pool.material.userData.u; pu.uTime.value = t; pu.uWave.value = smooth(0.7, 1.1, t) * (1 - smooth(2.6, 5.0, t)) + 0.08; pu.uHole.value = smooth(0.7, 1.4, t) * (1 - smooth(2.2, 3.2, t));
    // projector powers up, beam opens, the figure is drawn from the base up
    const on = smooth(3.0, 3.4, t);
    this.lensMat.color.set('#9ED8EE').multiplyScalar(0.2 + 2.8 * on);
    const beamK = smooth(3.1, 3.8, t);
    this.beamMat.uniforms.uK.value = 0.26 * beamK; this.beamMat.uniforms.uTime.value = t;
    this.holoLight.intensity = 2.4 * beamK;
    const reveal = 1.32 + 0.52 * smooth(3.35, 4.7, t);
    // flicker stays below three changes a second, to be safe for photosensitive players
    const flick = t < 4.8 ? (Math.sin(t * 15) > -0.4 ? 1 : 0.7) : (((t * 0.17) % 1) > 0.965 ? 0.6 : 0.94 + 0.06 * Math.sin(t * 5));
    // the figure is animated on twos: it moves twelve times a second while the camera stays smooth
    const tf = Math.floor(t * 12) / 12;
    for (const m of this.holoMats) { const u = m.uniforms; u.uTime.value = tf; u.uReveal.value = t < 3.35 ? 0 : reveal; u.uK.value = flick * beamK; u.uGlitch.value = t > 4.8 ? 1 : 0; }
    this.bust.rotation.y = -0.38 + Math.sin(tf * 0.37) * 0.07 + Math.sin(tf * 0.91) * 0.025;
    this.bust.rotation.x = Math.sin(tf * 1.3) * 0.015;
    this.bust.position.y = 1.5 + Math.sin(tf * 0.8) * 0.003;
    // glitch bursts: unstable while forming, then a short burst every few seconds
    const cyc = (t - 4.8) % 5.7, burst = t > 4.8 && cyc > 5.25 ? Math.sin((cyc - 5.25) / 0.45 * Math.PI) : 0;
    this.glitch = 0.12 + 0.75 * smooth(3.3, 3.5, t) * (1 - smooth(4.4, 4.9, t)) + 0.9 * burst;
    this.holoK = 1;
    // motes: dust in the oculus shaft (warm) and sparks climbing the hologram beam (cool)
    const p = this.motePts.geometry.attributes.position, c = this.motePts.geometry.attributes.color;
    const warm = new THREE.Color('#F0E2C8'), cool = new THREE.Color('#A9E2F4');
    for (let i = 0; i < this.motes.length; i++) {
      const [f0, a0, r0, s, kind] = this.motes[i];
      if (kind) {
        const f = (f0 + t * (0.05 + s * 0.06)) % 1, ang = a0 + t * 0.3, r = r0 * (0.14 + 0.24 * f);
        p.setXYZ(i, HOLO.x + Math.cos(ang) * r, 0.06 + f * 1.9, HOLO.z + Math.sin(ang) * r);
        const k = beamK * Math.sin(f * Math.PI) * (0.6 + 0.4 * Math.sin(t * 5 + s * 30)) * 1.6;
        c.setXYZ(i, cool.r * k, cool.g * k, cool.b * k);
      } else {
        const f = (f0 + t * 0.012 * (0.5 + s)) % 1, ang = a0 + t * 0.04, r = r0 * (0.18 + 0.62 * f);
        const sx = -0.25 + 0.25 * f, sy = 6.2 - 6.0 * f, sz = 0.45 - 0.45 * f;
        p.setXYZ(i, sx + Math.cos(ang) * r, sy + Math.sin(t * 0.5 + s * 9) * 0.02, sz + Math.sin(ang) * r);
        const k = smooth(0, 1.6, t) * (sy < 3.2 ? 1 : 0.25) * 0.9;
        c.setXYZ(i, warm.r * k, warm.g * k, warm.b * k);
      }
    }
    p.needsUpdate = true; c.needsUpdate = true;
    this.shaftMat.uniforms.uTime.value = t;
    this.pendingCube = true;
  }

  // Called by the renderer before drawing: refresh the reflection cube every other frame.
  beforeRender(renderer) {
    if (!this.pendingCube) return;
    this.pendingCube = false;
    if ((this.frameNo++ % 2) && !this.forceCube) return;
    this.forceCube = false;
    const hide = [this.capsule, this.mirror];
    hide.forEach(o => (o.visible = false));
    this.cubeCam.position.copy(this.capsule.position);
    this.cubeCam.update(renderer, this.scene);
    hide.forEach(o => (o.visible = true));
  }
}
