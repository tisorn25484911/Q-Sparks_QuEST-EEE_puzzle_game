// What things in the laboratory are made of. Few materials, used everywhere: cast concrete, black and graphite powder coat,
// satin aluminium, gold connectors, glass. Colour comes from light: white from the lamps, blue from the window, amber where it matters.
import * as THREE from 'three';
import { brushed, rng, fbm, canvasTexture } from './core.js';
import { surface, photo } from './models.js';

const canvas = (N, draw) => { const c = document.createElement('canvas'); c.width = c.height = N; draw(c.getContext('2d'), N); return c; };
// powder coat: a skin of very small bumps, kept as slopes
let peel = null; const coat = () => { if (peel) return peel; const N = 256, h = fbm(N, 6, 77, 0.92), c = canvas(N, (g, n) => { const d = g.createImageData(n, n), H = (x, y) => h[((y + n) % n) * n + (x + n) % n]; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, a = (H(x - 1, y) - H(x + 1, y)) * 5, b = (H(x, y - 1) - H(x, y + 1)) * 5, l = Math.hypot(a, b, 1); d.data[i] = 127.5 + 127.5 * a / l; d.data[i + 1] = 127.5 - 127.5 * b / l; d.data[i + 2] = 127.5 + 127.5 / l; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }); return (peel = canvasTexture(c, false, [18, 18])); };
// a wiped surface is never equally smooth: soft clouds in the green channel, where the material looks for its roughness
let wipe = null; const wiped = () => { if (wipe) return wipe; const N = 256, h = fbm(N, 5, 31, 0.6), r = rng(8), c = canvas(N, (g, n) => { const d = g.createImageData(n, n); for (let i = 0; i < n * n; i++) { const v = 176 + 128 * (h[i] - 0.5) * 1.5; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } g.putImageData(d, 0, 0); g.globalAlpha = 0.10; g.strokeStyle = '#fff'; for (let i = 0; i < 26; i++) { const x = r() * n, y = r() * n, a = r() * 6.3; g.lineWidth = 0.5 + r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 34 * r(), y + Math.sin(a) * 34 * r()); g.stroke(); } }); return (wipe = canvasTexture(c, false, [1.6, 1.6])); };

// the low sun leaves a soft shine on metal and paint. Its full glint would burn a hole into the picture
export const calm = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', 'reflectedLight.directSpecular *= 0.035;\n#ifdef USE_CLEARCOAT\nclearcoatSpecularDirect *= 0.035;\n#endif\n#include <lights_fragment_maps>'); }; m.customProgramCacheKey = () => 'calm'; return m; };
export function materials(env) {
  const br = brushed(9), bv = brushed(14, false), std = o => calm(new THREE.MeshStandardMaterial({envMap: env, envMapIntensity: 1, ...o})), paint = (color, roughness = 0.5, o = {}) => std({color, roughness, metalness: 0, normalMap: coat(), normalScale: new THREE.Vector2(0.10, 0.10), ...o});
  return {
    env, graphite: paint(0x4A5359, 0.50), black: paint(0x1A1F23, 0.42), pit: std({color: 0x030405, roughness: 0.9, envMapIntensity: 0.2}), grey: paint(0x7E878C, 0.5), white: paint(0xC3C9CB, 0.46), satin: std({color: 0x1D2327, roughness: 0.30, roughnessMap: wiped(), metalness: 0}),
    alu: std({color: 0xB9C0C4, metalness: 1, roughness: 0.40, roughnessMap: br}), aluV: std({color: 0xB4BBBF, metalness: 1, roughness: 0.42, roughnessMap: bv}), can: std({color: 0xC4CACD, metalness: 1, roughness: 0.46, roughnessMap: bv}), steel: std({color: 0xC2C9CC, metalness: 1, roughness: 0.24}), dark: std({color: 0x3A4146, metalness: 1, roughness: 0.38, roughnessMap: br}), anod: std({color: 0x39434A, metalness: 0.75, roughness: 0.36, roughnessMap: br}),
    shell: std({color: 0x9AA2A6, metalness: 0.85, roughness: 0.40, roughnessMap: br}), gold: std({color: 0xF0BC62, metalness: 1, roughness: 0.22}), goldSatin: std({color: 0xE9B45C, metalness: 1, roughness: 0.34, roughnessMap: br}), brass: std({color: 0xD79A66, metalness: 0.45, roughness: 0.40}), copper: std({color: 0xD88D62, metalness: 1, roughness: 0.26}), rubber: std({color: 0x111416, metalness: 0, roughness: 0.78}), sleeve: std({color: 0x14181B, roughness: 0.56}), blue: std({color: 0x1D5C86, roughness: 0.44}), amber: std({color: 0xC8781E, roughness: 0.44}),
    top: std({color: 0x0E1113, roughness: 0.25, roughnessMap: wiped(), metalness: 0}), pale: paint(0xA9B0B3, 0.42), paper: std({color: 0xD9DBD8, roughness: 0.92}), sill: std({color: 0xA8AFB1, roughness: 0.34, roughnessMap: wiped()}),
    wall: surface('concrete', [0.42, 0.42], {env, color: '#a9b2b6', rough: 0.72, shine: 1, relief: 0.7}), floor: surface('resin', [0.36, 0.36], {env, color: '#b9c2c6', rough: 0.40, shine: 1, relief: 0.35}), ceiling: std({color: 0x23292D, roughness: 0.9}),
    glass: calm(new THREE.MeshPhysicalMaterial({color: 0xC6DCE2, metalness: 0, roughness: 0.03, transparent: true, opacity: 0.10, envMap: env, envMapIntensity: 1.6, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false, side: THREE.DoubleSide})),
    smoke: calm(new THREE.MeshPhysicalMaterial({color: 0x0A1014, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.34, envMap: env, envMapIntensity: 1.1, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false}))
  };
}
// a screen: dark glass that throws back the room, with a picture that shines through it
export const screen = (env, tex, gain = 1) => new THREE.MeshStandardMaterial({color: 0x040607, roughness: 0.16, metalness: 0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: gain, envMap: env, envMapIntensity: 0.55});
export { photo };
