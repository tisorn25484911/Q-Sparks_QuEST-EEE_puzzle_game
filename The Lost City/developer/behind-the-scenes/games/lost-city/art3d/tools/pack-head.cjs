// Packs the Lee Perry-Smith head scan (CC BY 3.0) into a compact module: int16 positions, int8 normals, uint16 indices.
const fs = require('fs');
const b = fs.readFileSync(process.argv[2]);
const jl = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + jl).toString());
const bin = b.slice(20 + jl + 8);
const view = (i, T) => { const a = j.accessors[i], bv = j.bufferViews[a.bufferView]; const n = a.count * ({SCALAR: 1, VEC2: 2, VEC3: 3}[a.type]); return new T(bin.buffer.slice(bin.byteOffset + (bv.byteOffset || 0), bin.byteOffset + (bv.byteOffset || 0) + n * T.BYTES_PER_ELEMENT)); };
const idx = view(0, Uint16Array), pos = view(1, Float32Array), nrm = view(2, Float32Array);
const min = j.accessors[1].min, max = j.accessors[1].max;
const q = new Int16Array(pos.length);
for (let i = 0; i < pos.length; i++) { const k = i % 3; q[i] = Math.round(((pos[i] - min[k]) / (max[k] - min[k])) * 65534 - 32767); }
const qn = new Int8Array(nrm.length);
for (let i = 0; i < nrm.length; i++) qn[i] = Math.max(-127, Math.min(127, Math.round(nrm[i] * 127)));
const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
const out = `// Adapted from "Infinite, 3D Head Scan" by Lee Perry-Smith, CC BY 3.0 Unported (https://creativecommons.org/licenses/by/3.0/),\n// based on a work at www.triplegangers.com, as distributed with the three.js examples. Repacked (quantised) for this game.\nexport const HEAD = ${JSON.stringify({n: pos.length / 3, m: idx.length, min, max})};\nexport const HEAD_POS = '${b64(q)}';\nexport const HEAD_NRM = '${b64(qn)}';\nexport const HEAD_IDX = '${b64(idx)}';\n`;
fs.writeFileSync(process.argv[3], out);
console.log('packed', pos.length / 3, 'verts', idx.length / 3, 'tris', (out.length / 1024).toFixed(0) + ' KB');
