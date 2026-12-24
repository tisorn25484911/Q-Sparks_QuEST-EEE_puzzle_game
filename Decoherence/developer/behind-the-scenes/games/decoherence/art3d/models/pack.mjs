// Shrinks the models and surfaces for the page: fewer triangles, smaller pictures (WebP), short numbers. Run `npm install` in art3d/ first.
//   node models/pack.mjs work-folder [name ...]        writes ../assets/models and ../assets/textures
// The page carries its own reader for these files (src/models.js), so what is written here has to stay within meshopt, WebP and quantised numbers.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { dedup, prune, weld, simplify, simplifyPrimitive, sparse, meshopt } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const [work, ...only] = process.argv.slice(2), assets = process.env.OUT || fileURLToPath(new URL('../../assets', import.meta.url)), out = path.join(assets, 'models'), skins = path.join(assets, 'textures');
const P = (id, o = {}) => ({file: path.join(work, 'haven/models', id, `${id}_1k.gltf`), ...o});
const B = (id, o = {}) => ({file: path.join(work, 'basemesh', `${id}.glb`), px: [8, 8], ...o});
const R = (id, o = {}) => ({file: path.join(work, 'people', `${id}.glb`), people: true, ...o});
// keep: which parts. tris: about how many triangles stay. whole: parts that keep every triangle. px: size of the pictures (colour, the rest).
const LIST = {
  plant: P('potted_plant_04', {tris: 6500, px: [512, 512]}),
  pens: P('stationery_supplies', {keep: /pencilcup|pencil_new_b|pencil_new_a|pen_fancy|pencil_used/, px: [512, 512]}), papers: P('office_notepads', {keep: /a4_stack/, px: [256, 256]}),
  notebook: P('binder_notebook', {keep: /binder_notebook$/, tris: 5000, px: [1024, 512]}), case: P('medical_box', {px: [1024, 1024], paint: 'case'}), ring: P('lifebuoy', {tris: 4000, px: [512, 512], paint: 'ring'}), buoy: P('ocean_buoy', {tris: 5000, px: [512, 512]}),
  chair: B('office_chair'), cup: B('coffee_cup'), phones: B('computer_headphones_01'),
  nok: R('nok', {tris: 34000, whole: /hair/, px: [1088, 768]}), imani: R('imani', {tris: 26000, px: [768, 512]}), hand: R('hand', {px: [1024, 768]})
};
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder': MeshoptEncoder}); await MeshoptSimplifier.ready; await MeshoptEncoder.ready; let sum = 0;
const count = d => d.getRoot().listMeshes().flatMap(m => m.listPrimitives()).reduce((n, p) => n + (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3, 0);
// The sign on the lid and the lettering on the ring belong to somebody else's story: plain paint from beside them goes over the top, with a soft edge.
const PATCH = {case: [[40, 690, 150, 160, 40, 534], [200, 668, 62, 204, 262, 668]], ring: [[806, 180, 150, 230, 165, 350], [622, 690, 160, 236, 165, 345]]};
const PAINT = async (t, list) => { const im = sharp(t), {width: w, height: h} = await im.metadata(), d = await im.removeAlpha().raw().toBuffer(), o = Buffer.from(d), S = w / 1024; for (const q of list) { const [x, y, W, H, fx, fy] = q.map(v => Math.round(v * S)), f = 14 * S; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = Math.min(1, i / f, j / f, (W - 1 - i) / f, (H - 1 - j) / f); for (let c = 0; c < 3; c++) { const at = ((y + j) * w + x + i) * 3 + c; o[at] = d[at] * (1 - k) + d[((fy + j) * w + fx + i) * 3 + c] * k; } } } return sharp(o, {raw: {width: w, height: h, channels: 3}}).jpeg({quality: 96}).toBuffer(); };
fs.mkdirSync(out, {recursive: true});
for (const [name, o] of Object.entries(LIST)) {
  if (only.length && !only.includes(name)) continue;
  const d = await io.read(o.file), root = d.getRoot(), n0 = count(d);
  if (o.keep) for (const n of root.listNodes()) if (n.getMesh() && !o.keep.test(n.getName())) n.dispose();
  if (o.paint) for (const m of root.listMaterials()) { const t = m.getBaseColorTexture(); if (t) t.setImage(await PAINT(t.getImage(), PATCH[o.paint])).setMimeType('image/jpeg'); }
  await d.transform(dedup(), prune(), weld()); const n1 = count(d);
  if (o.whole) { for (const m of root.listMeshes()) if (!o.whole.test(m.getName())) for (const p of m.listPrimitives()) simplifyPrimitive(p, {simplifier: MeshoptSimplifier, ratio: o.tris / n1, error: 0.004, lockBorder: false}); await d.transform(prune()); }
  else if (o.tris && n1 > o.tris) await d.transform(simplify({simplifier: MeshoptSimplifier, ratio: o.tris / n1, error: 0.004, lockBorder: false}));
  d.createExtension(EXTTextureWebP).setRequired(true);
  const colour = new Set(root.listMaterials().flatMap(m => [m.getBaseColorTexture(), m.getEmissiveTexture()]).filter(Boolean));
  for (const t of root.listTextures()) { const max = colour.has(t) ? o.px[0] : o.px[1], im = sharp(t.getImage()), {width: w, height: h, hasAlpha} = await im.metadata(), k = Math.min(1, max / Math.max(w, h) * (o.people && h > w ? 1408 / 1088 : 1)), q = colour.has(t) ? 80 : 74; t.setImage(new Uint8Array(await im.resize(Math.round(w * k), Math.round(h * k)).webp({quality: q, alphaQuality: 90, effort: 5}).toBuffer())).setMimeType('image/webp').setURI(''); }
  if (o.people) await d.transform(sparse({ratio: 0.45}));
  await d.transform(meshopt({encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 13, quantizeWeight: 8}), prune({keepLeaves: true}));
  const b = await io.writeBinary(d); fs.writeFileSync(path.join(out, name + '.glb'), b); sum += b.length; console.log(name.padEnd(11), String(Math.round(n0)).padStart(6), '->', String(Math.round(count(d))).padStart(6), 'triangles', (b.length / 1024).toFixed(0).padStart(5), 'KB');
}
// Surfaces. name: [source, colour px, relief px, saturation, brightness]
const SURFACE = {concrete: ['scuffed_cement', 1024, 768, 0, 1.45], resin: ['painted_concrete_02', 768, 512, 0, 1.5]};
fs.mkdirSync(skins, {recursive: true});
for (const [n, [id, c, r, saturation, brightness]] of Object.entries(SURFACE)) {
  if (only.length && !only.includes(n)) continue;
  const at = f => path.join(work, 'haven/surfaces', id, f), a = await sharp(at('Diffuse.jpg')).resize(c, c).modulate({saturation, brightness}).webp({quality: 74, effort: 6}).toBuffer(), b = await sharp(at('nor_gl.jpg')).resize(r, r).webp({quality: 91, effort: 6}).toBuffer();
  fs.writeFileSync(path.join(skins, n + '.webp'), a); fs.writeFileSync(path.join(skins, n + '-relief.webp'), b); sum += a.length + b.length; console.log(n.padEnd(11), ((a.length + b.length) / 1024).toFixed(0).padStart(27), 'KB');
}
console.log('all', (sum / 1e6).toFixed(2), 'MB');
