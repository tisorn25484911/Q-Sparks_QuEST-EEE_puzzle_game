// Shrinks the downloaded models and photographed surfaces for the page: fewer triangles, smaller pictures (WebP), short numbers.
//   node models/pack.mjs work-folder [name ...]        writes ../assets/models and ../assets/textures
// The page carries its own reader for these files (src/models.js), so what is written here stays within meshopt, WebP and quantised numbers.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { dedup, prune, weld, simplify, meshopt } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const [work, ...only] = process.argv.slice(2), assets = process.env.OUT || fileURLToPath(new URL('../../assets', import.meta.url)), out = path.join(assets, 'models'), skins = path.join(assets, 'textures');
const P = (id, o = {}) => ({file: path.join(work, 'models', id, `${id}_1k.gltf`), ...o});
// keep: which parts. tris: about how many triangles stay. px: size of the pictures (colour, the rest).
const LIST = {
  cabinet: P('vintage_cabinet_01', {tris: 26000, px: [1024, 512]}), table: P('WoodenTable_01', {px: [1024, 512]}), chandelier: P('Chandelier_02', {tris: 11000, px: [512, 512]}),
  clock: P('vintage_grandfather_clock_01', {px: [1024, 512]}), chair: P('painted_wooden_chair_01', {px: [512, 256]}), wall_lamp: P('street_lamp_02', {tris: 7000, px: [512, 512]}),
  gate: P('large_iron_gate', {tris: 11000, px: [512, 256]}), microscope: P('vintage_microscope', {tris: 9000, px: [512, 512]}), books: P('book_encyclopedia_set_01', {keep: /book0[1-9]$|book1[0-4]$/, tris: 7000, px: [512, 256]}),
  tea: P('tea_set_01', {tris: 6000, px: [512, 256]}), glasses: P('round_spectacles', {tris: 3500, px: [256, 256]}), stool: P('wooden_stool_01', {tris: 3000, px: [512, 256]})
};
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder': MeshoptEncoder}); await MeshoptSimplifier.ready; await MeshoptEncoder.ready; let sum = 0;
const count = d => d.getRoot().listMeshes().flatMap(m => m.listPrimitives()).reduce((n, p) => n + (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3, 0);
fs.mkdirSync(out, {recursive: true});
for (const [name, o] of Object.entries(LIST)) {
  if ((only.length && !only.includes(name)) || !fs.existsSync(o.file)) continue;
  const d = await io.read(o.file), root = d.getRoot(), n0 = count(d);
  if (o.keep) for (const n of root.listNodes()) if (n.getMesh() && !o.keep.test(n.getName())) n.dispose();
  await d.transform(dedup(), prune(), weld()); const n1 = count(d);
  if (o.tris && n1 > o.tris) await d.transform(simplify({simplifier: MeshoptSimplifier, ratio: o.tris / n1, error: o.error || 0.006, lockBorder: false}));
  d.createExtension(EXTTextureWebP).setRequired(true);
  const colour = new Set(root.listMaterials().flatMap(m => [m.getBaseColorTexture(), m.getEmissiveTexture()]).filter(Boolean));
  for (const t of root.listTextures()) { const max = colour.has(t) ? o.px[0] : o.px[1], im = sharp(t.getImage()), {width: w, height: h} = await im.metadata(), k = Math.min(1, max / Math.max(w, h)), q = colour.has(t) ? 80 : 76; t.setImage(new Uint8Array(await im.resize(Math.round(w * k), Math.round(h * k)).webp({quality: q, alphaQuality: 90, effort: 5}).toBuffer())).setMimeType('image/webp').setURI(''); }
  await d.transform(meshopt({encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 13}), prune({keepLeaves: true}));
  const b = await io.writeBinary(d); fs.writeFileSync(path.join(out, name + '.glb'), b); sum += b.length; console.log(name.padEnd(11), String(Math.round(n0)).padStart(6), '->', String(Math.round(count(d))).padStart(6), 'triangles', (b.length / 1024).toFixed(0).padStart(5), 'KB');
}
// Surfaces. name: [source, colour px, relief px, saturation, brightness]
const SURFACE = {panel: ['wooden_panels', 1024, 768, 0.8, 0.95], walnut: ['wood_table_worn', 768, 512, 0.95, 1.1], mahogany: ['wood_table_001', 512, 384, 0.8, 1], parquet: ['herringbone_parquet', 1024, 768, 0.8, 0.85], plaster: ['beige_wall_001', 512, 384, 0.7, 1.05], linen: ['rough_linen', 384, 512, 0.02, 1.35],
  cobble: ['cobblestone_01', 1024, 768, 0.55, 0.9], brick: ['red_brick_03', 1024, 640, 0.75, 0.95], stone: ['granite_tile', 512, 384, 0.35, 1.1]};
fs.mkdirSync(skins, {recursive: true});
for (const [n, [id, c, r, saturation, brightness]] of Object.entries(SURFACE)) {
  if (only.length && !only.includes(n)) continue;
  const at = f => path.join(work, 'surfaces', id, f), a = await sharp(at('Diffuse.jpg')).resize(c, c).modulate({saturation, brightness}).webp({quality: 74, effort: 6}).toBuffer(), b = await sharp(at('nor_gl.jpg')).resize(r, r).webp({quality: 88, effort: 6}).toBuffer();
  fs.writeFileSync(path.join(skins, n + '.webp'), a); fs.writeFileSync(path.join(skins, n + '-relief.webp'), b); sum += a.length + b.length; console.log(n.padEnd(11), ((a.length + b.length) / 1024).toFixed(0).padStart(27), 'KB');
}
console.log('all', (sum / 1e6).toFixed(2), 'MB');
