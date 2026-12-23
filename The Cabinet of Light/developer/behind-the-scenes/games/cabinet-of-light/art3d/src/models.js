// Models and photographed surfaces. build.py puts them into the page as text (ART_FILES), so nothing is fetched. A model comes as an
// empty group at once and fills itself when it has been read, so the hall is built in one go. whenSettled() says when the last one stands.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

const files = () => (typeof ART_FILES === 'undefined' ? {models: {}, textures: {}} : ART_FILES),
  read = new Map(),
  shots = new Map(),
  queue = [];
let open = 0;
const begin = () => {
    open++;
  },
  end = () => {
    if (--open === 0) queue.splice(0).forEach(f => f());
  };
export const settled = () => open === 0;
export const whenSettled = f => {
  if (open) queue.push(f);
  else f();
};
const bytes = text => {
  const s = atob(text),
    a = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  return a.buffer;
};

// Pictures inside the models go through ordinary image elements: a page opened from the disk may not fetch even its own data.
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).register(p => {
  p.textureLoader = new THREE.TextureLoader(p.options.manager);
  return {name: 'plain-pictures'};
});
const gltf = name => {
  if (!read.has(name))
    read.set(
      name,
      new Promise((ok, no) => {
        const t = files().models[name];
        if (!t) return no(new Error(`no model called ${name}`));
        loader.parse(bytes(t), '', ok, no);
      })
    );
  return read.get(name);
};

// prop('clock', {tint: {material: colour}, hide: /name/, shadow: false}, parts => ...): parts holds every named piece.
export function prop(name, o = {}, then) {
  const g = new THREE.Group();
  g.name = name;
  begin();
  gltf(name)
    .then(({scene}) => {
      const s = scene.clone(true),
        parts = {};
      s.traverse(m => {
        parts[m.name] = parts[m.name] || m;
        if (!m.isMesh) return;
        m.castShadow = o.shadow !== false;
        m.receiveShadow = true;
        const q = (m.material = m.material.clone());
        q.envMapIntensity = o.shine ?? 0.8;
        if (o.tint) q.color.multiply(new THREE.Color(o.tint[q.name] || o.tint.all || '#ffffff'));
        if (o.rough) q.roughness *= o.rough;
        for (const t of [q.map, q.normalMap]) if (t) t.anisotropy = 8;
        if (/glass/i.test(q.name)) {
          q.transparent = true;
          q.opacity = o.glass ?? 0.16;
          q.roughness = 0.05;
          q.metalness = 0;
          q.depthWrite = false;
          m.castShadow = false;
        }
      });
      if (o.hide)
        Object.keys(parts).forEach(k => {
          if (o.hide.test(k)) parts[k].visible = false;
        });
      g.add(s);
      if (then) then(parts, s, g);
    })
    .catch(e => console.warn('A model is missing:', name, e.message))
    .finally(end);
  return g;
}
// Packing a model moves the middle of its pieces. A hinge puts a door, or the hand of a clock, back on the point it turns about.
export function hinge(part, x, y, z) {
  const up = part.parent,
    h = new THREE.Group();
  h.position.set(x, y, z);
  up.add(h);
  up.updateWorldMatrix(true, true);
  h.attach(part);
  return h;
}
// Where a clock hand on a hinge points when nothing has turned it, as an angle clockwise from twelve. The tip is the point farthest away
export function rest(h) {
  let far = 0,
    angle = 0;
  h.updateWorldMatrix(true, true);
  h.traverse(m => {
    const p = m.isMesh && m.geometry.attributes.position;
    for (let i = 0; p && i < p.count; i++) {
      const v = h.worldToLocal(m.localToWorld(new THREE.Vector3().fromBufferAttribute(p, i))),
        d = Math.hypot(v.x, v.y);
      if (d > far) [far, angle] = [d, Math.atan2(v.x, v.y)];
    }
  });
  return angle;
}
// The same model many times, drawn in one go.
export function many(name, places, o = {}) {
  const g = new THREE.Group();
  begin();
  gltf(name)
    .then(({scene}) => {
      scene.updateMatrixWorld(true);
      scene.traverse(m => {
        if (!m.isMesh) return;
        const q = m.material.clone();
        q.envMapIntensity = o.shine ?? 0.6;
        if (o.tint) q.color.multiply(new THREE.Color(o.tint));
        if (o.rough) q.roughness *= o.rough;
        const im = new THREE.InstancedMesh(m.geometry, q, places.length),
          a = new THREE.Matrix4();
        places.forEach((p, i) => im.setMatrixAt(i, a.copy(p).multiply(m.matrixWorld)));
        im.castShadow = o.shadow !== false;
        im.receiveShadow = true;
        im.computeBoundingSphere();
        g.add(im);
      });
    })
    .catch(e => console.warn('A model is missing:', name, e.message))
    .finally(end);
  return g;
}

// A photographed surface. k is how often it repeats in one metre.
export function photo(name, k = [1, 1], o = {}) {
  let s = shots.get(name);
  if (!s) {
    s = {src: new THREE.Source(null), users: []};
    shots.set(name, s);
    const t = files().textures[name];
    if (t) {
      begin();
      const i = new Image();
      i.onload = () => {
        s.ready = true;
        s.src.data = i;
        s.src.needsUpdate = true;
        s.users.forEach(u => {
          u.needsUpdate = true;
        });
        end();
      };
      i.onerror = end;
      i.src = 'data:image/webp;base64,' + t;
    }
  }
  const t = new THREE.Texture();
  t.source = s.src;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = o.data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.repeat.set(...k);
  if (o.turn) t.rotation = o.turn;
  if (o.offset) t.offset.set(...o.offset);
  s.users.push(t);
  if (s.ready) t.needsUpdate = true;
  return t;
}
export const surface = (name, k, o = {}) =>
  new THREE.MeshStandardMaterial({
    map: photo(name, k, o),
    normalMap: photo(name + '-relief', k, {...o, data: true}),
    normalScale: new THREE.Vector2(o.relief ?? 1, o.relief ?? 1),
    color: new THREE.Color(o.color || '#ffffff').multiplyScalar(o.lift ?? 1),
    roughness: o.rough ?? 0.8,
    metalness: o.metal ?? 0,
    envMapIntensity: o.shine ?? 0.7,
    side: o.side ?? THREE.FrontSide
  });

// Gives a shape texture coordinates in metres, seen from whichever side a face looks to. grain: 'x', 'y' or 'z' is the way the wood runs.
export function measured(g, shift = 0, grain = 'x') {
  const p = g.attributes.position,
    n = g.attributes.normal,
    u = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const X = p.getX(i),
      Y = p.getY(i),
      Z = p.getZ(i),
      x = Math.abs(n.getX(i)),
      y = Math.abs(n.getY(i)),
      z = Math.abs(n.getZ(i)),
      flat = y >= x && y >= z,
      side = !flat && x > z;
    let a = side ? Z : X,
      b = flat ? Z : Y;
    if ((grain === 'y' && !flat) || (grain === 'z' && (flat || side))) [a, b] = grain === 'z' && side ? [Z, Y] : [b, a];
    u[i * 2] = a + shift;
    u[i * 2 + 1] = b + shift * 0.37;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(u, 2));
  return g;
}

// Soft dark where things stand on a surface. Seen once from below, blurred, and laid on the surface like a stain.
export function contact(renderer, scene, o) {
  const {x, z, w, d, y, up = 0.25, soft = 0.02, dark = 0.75, px = 512, turn = 0} = o,
    H = Math.max(64, Math.round((px * d) / w)),
    opt = {depthBuffer: true},
    A = new THREE.WebGLRenderTarget(px, H, opt),
    B = new THREE.WebGLRenderTarget(px, H, opt),
    cam = new THREE.OrthographicCamera(-w / 2, w / 2, d / 2, -d / 2, 0, up);
  cam.position.set(x, y + 0.0015, z);
  cam.up.set(-Math.sin(turn), 0, -Math.cos(turn));
  cam.lookAt(x, y + 1, z);
  cam.updateMatrixWorld();
  const deep = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader:
      'varying float vZ; void main(){ vec4 p = modelMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * viewMatrix * p; vZ = gl_Position.z * 0.5 + 0.5; }',
    fragmentShader: 'varying float vZ; void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, (1.0 - vZ) * (1.0 - vZ)); }'
  });
  const off = [];
  scene.traverse(m => {
    if ((m.isMesh || m.isPoints || m.isLine || m.isSprite) && m.visible && (!m.castShadow || m.isInstancedMesh)) {
      off.push(m);
      m.visible = false;
    }
  });
  const bg = scene.background,
    env = scene.environment,
    tm = renderer.toneMapping,
    rt = renderer.getRenderTarget(),
    auto = renderer.shadowMap.autoUpdate,
    c0 = renderer.getClearColor(new THREE.Color()),
    a0 = renderer.getClearAlpha();
  scene.background = null;
  scene.environment = null;
  scene.overrideMaterial = deep;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0, 0);
  renderer.setRenderTarget(A);
  renderer.clear();
  renderer.render(scene, cam);
  scene.overrideMaterial = null;
  scene.background = bg;
  scene.environment = env;
  off.forEach(m => {
    m.visible = true;
  });
  const q = new THREE.Scene(),
    qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    blur = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
      uniforms: {t: {value: null}, s: {value: new THREE.Vector2()}},
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader:
        'uniform sampler2D t; uniform vec2 s; varying vec2 u; void main(){ float a = 0.0, k = 0.0; for (int i = -8; i <= 8; i++) { float w = exp(-float(i * i) / 24.0); a += texture2D(t, u + s * float(i) / 8.0).a * w; k += w; } gl_FragColor = vec4(0.0, 0.0, 0.0, a / k); }'
    });
  q.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blur));
  for (const r of [soft, soft * 0.45]) {
    blur.uniforms.t.value = A.texture;
    blur.uniforms.s.value.set(r / w, 0);
    renderer.setRenderTarget(B);
    renderer.render(q, qc);
    blur.uniforms.t.value = B.texture;
    blur.uniforms.s.value.set(0, r / d);
    renderer.setRenderTarget(A);
    renderer.render(q, qc);
  }
  renderer.setRenderTarget(rt);
  renderer.setClearColor(c0, a0);
  renderer.toneMapping = tm;
  renderer.shadowMap.autoUpdate = auto;
  B.dispose();
  deep.dispose();
  blur.dispose();
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({
      map: A.texture,
      transparent: true,
      opacity: dark,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    })
  );
  m.rotation.set(-Math.PI / 2, 0, turn);
  m.scale.x = -1;
  m.position.set(x, y + 0.0012, z);
  m.renderOrder = 1;
  scene.add(m);
  return m;
}
