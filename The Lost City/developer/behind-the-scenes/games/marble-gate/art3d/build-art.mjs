// Bundles the 3D art into one self-contained script for the game's offline HTML.
//   node build-art.mjs        (writes ../src/art3d.js)
import * as esbuild from 'esbuild';
const out = process.argv[2] || '../src/art3d.js';
const r = await esbuild.build({
  entryPoints: ['src/index.js'], bundle: true, format: 'iife', minify: true, target: ['es2020'], outfile: out,
  legalComments: 'eof', metafile: true,
  banner: {js: '/* The Marble Gate 3D art. Includes three.js (MIT, (c) 2010-2026 three.js authors) and an adaptation of "Infinite, 3D Head Scan" by Lee Perry-Smith (CC BY 3.0, based on a work at www.triplegangers.com). */'}
});
const bytes = Object.values(r.metafile.outputs)[0].bytes;
console.log(`${out}: ${(bytes / 1024).toFixed(0)} KB`);
