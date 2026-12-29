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
// tris: about how many triangles stay. px: size of the pictures (colour, the rest). relief: size of the relief, where carving has to stay sharp.
const LIST = {
  cabinet: P('vintage_cabinet_01', {tris: 26000, px: [1024, 512], relief: 1024}), wall_lamp: P('street_lamp_02', {tris: 7000, px: [512, 512]}), gate: P('large_iron_gate', {tris: 11000, px: [512, 256]}),
  street_lamp: P('street_lamp_01', {tris: 11000, px: [512, 512]}), chair: P('painted_wooden_chair_01', {px: [512, 256]}), stool: P('wooden_stool_01', {tris: 5000, px: [512, 512]}),
  rocker: P('Rockingchair_01', {tris: 9000, px: [512, 512]}), microscope: P('vintage_microscope', {tris: 11000, px: [512, 512]}), plane: P('hand_plane_no4', {tris: 5000, px: [512, 256]}),
  drill: P('vintage_hand_drill', {tris: 5000, px: [512, 256]}), saw: P('handsaw_wood', {px: [512, 256]}), hammer: P('cross_pein_hammer', {px: [256, 256]}),
  spectacles: P('round_spectacles', {tris: 5000, px: [256, 256]}), crate: P('wooden_crate_01', {tris: 5000, px: [512, 512]}), drawers: P('vintage_wooden_drawer_01', {px: [512, 512]}),
  shelves: P('wooden_bookshelf_worn', {tris: 6000, px: [512, 512]})
};
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder': MeshoptEncoder}); await MeshoptSimplifier.ready; await MeshoptEncoder.ready; let sum = 0;
const count = d => d.getRoot().listMeshes().flatMap(m => m.listPrimitives()).reduce((n, p) => n + (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3, 0);
// A relief that has to stay sharp. Strong compression leaves squares in its flat parts that differ by a step or two, and polished wood under a lamp shows every one.
// So whatever is almost flat becomes flat, the blue is worked out from red and green, and the picture is packed nearly without loss, which rounds only the busy carving.
const carve = async im => {
  const {data, info} = await im.removeAlpha().raw().toBuffer({resolveWithObject: true}), n = info.channels, calm = v => 128 + Math.sign(v - 128) * Math.max(0, Math.abs(v - 128) - 3), part = v => v / 127.5 - 1;
  for (let i = 0; i < data.length; i += n) { data[i] = calm(data[i]); data[i + 1] = calm(data[i + 1]); data[i + 2] = Math.round(127.5 * (1 + Math.sqrt(Math.max(0, 1 - part(data[i]) ** 2 - part(data[i + 1]) ** 2)))); }
  return sharp(data, {raw: info}).webp({nearLossless: true, quality: 60, effort: 6}).toBuffer();
};
fs.mkdirSync(out, {recursive: true});
for (const [name, o] of Object.entries(LIST)) {
  if ((only.length && !only.includes(name)) || !fs.existsSync(o.file)) continue;
  const d = await io.read(o.file), root = d.getRoot(), n0 = count(d);
  await d.transform(dedup(), prune(), weld()); const n1 = count(d);
  if (o.tris && n1 > o.tris) await d.transform(simplify({simplifier: MeshoptSimplifier, ratio: o.tris / n1, error: o.error || 0.006, lockBorder: false}));
  d.createExtension(EXTTextureWebP).setRequired(true);
  const colour = new Set(root.listMaterials().flatMap(m => [m.getBaseColorTexture(), m.getEmissiveTexture()]).filter(Boolean)), carved = new Set(o.relief ? root.listMaterials().map(m => m.getNormalTexture()) : []);
  for (const t of root.listTextures()) { const max = colour.has(t) ? o.px[0] : carved.has(t) ? o.relief : o.px[1], im = sharp(t.getImage()), {width: w, height: h} = await im.metadata(), k = Math.min(1, max / Math.max(w, h)), small = im.resize(Math.round(w * k), Math.round(h * k)); t.setImage(new Uint8Array(await (carved.has(t) ? carve(small) : small.webp({quality: colour.has(t) ? 80 : 76, alphaQuality: 90, effort: 5}).toBuffer()))).setMimeType('image/webp').setURI(''); }
  await d.transform(meshopt({encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 13}), prune({keepLeaves: true}));
  const b = await io.writeBinary(d); fs.writeFileSync(path.join(out, name + '.glb'), b); sum += b.length; console.log(name.padEnd(11), String(Math.round(n0)).padStart(6), '->', String(Math.round(count(d))).padStart(6), 'triangles', (b.length / 1024).toFixed(0).padStart(5), 'KB');
}
// Surfaces. name: [source, colour px, relief px, saturation, brightness]
const SURFACE = {panel: ['wooden_panels', 1024, 768, 0.8, 0.95], walnut: ['wood_table_worn', 768, 512, 0.95, 1.1], mahogany: ['wood_table_001', 512, 384, 0.8, 1], boards: ['dark_wooden_planks', 1024, 768, 0.9, 1.1], plaster: ['beige_wall_001', 512, 384, 0.7, 1.05],
  linen: ['rough_linen', 384, 512, 0.02, 1.35], cobble: ['cobblestone_01', 1024, 768, 0.55, 0.9], brick: ['red_brick_03', 1024, 640, 0.75, 0.95], stone: ['granite_tile', 512, 384, 0.35, 1.1], slates: ['roof_slates_03', 768, 512, 0.5, 0.8]};
fs.mkdirSync(skins, {recursive: true});
for (const [n, [id, c, r, saturation, brightness]] of Object.entries(SURFACE)) {
  if (only.length && !only.includes(n)) continue;
  const at = f => path.join(work, 'surfaces', id, f), a = await sharp(at('Diffuse.jpg')).resize(c, c).modulate({saturation, brightness}).webp({quality: 74, effort: 6}).toBuffer(), b = await sharp(at('nor_gl.jpg')).resize(r, r).webp({quality: 88, effort: 6}).toBuffer();
  fs.writeFileSync(path.join(skins, n + '.webp'), a); fs.writeFileSync(path.join(skins, n + '-relief.webp'), b); sum += a.length + b.length; console.log(n.padEnd(11), ((a.length + b.length) / 1024).toFixed(0).padStart(27), 'KB');
}
console.log('all', (sum / 1e6).toFixed(2), 'MB');
