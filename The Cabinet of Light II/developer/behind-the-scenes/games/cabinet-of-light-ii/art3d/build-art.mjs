// Bundles the 3D picture. Run `npm install` here once, then `node build-art.mjs [output]`.
import {build} from 'esbuild';
import {statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const at = p => fileURLToPath(new URL(p, import.meta.url)), out = process.argv[2] || at('../src/art3d.js');
await build({entryPoints: [at('src/index.js')], outfile: out, bundle: true, minify: true, format: 'iife', target: ['es2020'], legalComments: 'none', charset: 'utf8', banner: {js: '// The Cabinet of Light II, 3D picture. Built from art3d/src with three.js 0.170.0 (MIT licence, art3d/THREE-LICENSE.txt).'}});
console.log(`art3d.js: ${Math.round(statSync(out).size / 1024)} KB`);
