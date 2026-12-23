// Bundles the 3D scenes. Run `npm install` here once, then `node build-art.mjs`.
//   src/index.js  becomes ../src/art3d.js   what the game shows
//   film/film.js  becomes film/film3d.js    the film for the slides, which make_film.py photographs frame by frame (not kept in the repository)
import {build} from 'esbuild';
import {statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const at = p => fileURLToPath(new URL(p, import.meta.url));
const opt = {bundle: true, minify: true, format: 'iife', target: ['es2020'], legalComments: 'none', charset: 'utf8', banner: {js: '// Decoherence, 3D scenes. Built from art3d/src with three.js 0.170.0 and the meshoptimizer decoder (both MIT licence, art3d/THREE-LICENSE.txt and art3d/MESHOPTIMIZER-LICENSE.txt).'}};
for (const [from, to] of [['src/index.js', '../src/art3d.js'], ['film/film.js', 'film/film3d.js']]) {
  await build({...opt, entryPoints: [at(from)], outfile: at(to)});
  console.log(`${to}: ${Math.round(statSync(at(to)).size / 1024)} KB`);
}
