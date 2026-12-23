// SVG drawings for The Marble Gate: scans, signs and the four service readouts.
// Chart text uses the interface sans (classes .ax, .lab, .val in style.css), never a code font,
// and each viewBox is sized close to the width it is shown at so text renders near its set size.
'use strict';
const DRAW = (() => {
  const M = DATA.molecules, A = DATA.archive;
  const INK = '#222A31', INK2 = '#56626C', RULE = '#C9D0CC', FILM = '#ECEEE8', VERD = '#2F7D6D', BRONZE = '#9C6A2E', MUTE = '#B7C0C4';
  const minus = x => (x < 0 ? '−' : '') + Math.abs(x);
  const gu = (x, d = 4) => (x < 0 ? '−' : '') + Math.abs(x).toFixed(d);
  const f1 = x => x.toFixed(1);
  function words(n) {
    const scales = [[1e15, 'quadrillion'], [1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']];
    for (const [v, w] of scales) if (n >= v) { const x = n / v; return (x >= 100 ? Math.round(x) : x.toFixed(1).replace(/\.0$/, '')) + ' ' + w; }
    return Math.round(n).toLocaleString('en-GB');
  }
  function niceTicks(a, b, n) {
    const step0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(step0)), err = step0 / mag;
    const step = (err >= 5 ? 5 : err >= 2 ? 2 : 1) * mag, out = [];
    for (let t = Math.ceil(a / step) * step; t <= b + 1e-9; t += step) out.push(+t.toFixed(10));
    return out;
  }
  // Layout of a framework inside a w x h box.
  function layout(f, w, h, pad) {
    const xs = f.points.map(p => p[0]), ys = f.points.map(p => p[1]);
    const minx = Math.min(...xs), miny = Math.min(...ys), dx = Math.max(...xs) - minx, dy = Math.max(...ys) - miny;
    const s = Math.min((w - 2 * pad) / dx, (h - 2 * pad) / dy);
    return f.points.map(([x, y]) => [(x - minx - dx / 2) * s + w / 2, (y - miny - dy / 2) * s + h / 2]);
  }
  const sizeOf = f => (f.id === 'B' ? [760, 250] : [640, 560]);
  const padOf = f => (f.id === 'B' ? 26 : 34);
  // The survey film: the true couplings drawn as solid or dashed strokes. opts.rho: density weights.
  function scan(i, opts = {}) {
    const f = M[i], [w, h] = sizeOf(f), p = layout(f, w, h, padOf(f));
    let s = `<svg class="scan-svg" viewBox="${opts.crop || `0 0 ${w} ${h}`}" role="img" aria-label="Survey ${f.id}, ${f.n} carbon sites with six numbered couplings">`;
    if (opts.rho) {
      const max = Math.max(...opts.rho);
      p.forEach(([x, y], k) => { const t = opts.rho[k] / max; if (t > 0.02) s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1((f.id === 'B' ? 15 : 21) * Math.sqrt(t) + 2)}" fill="${VERD}" fill-opacity="${(0.12 + 0.55 * t).toFixed(3)}"/>`; });
    }
    for (const [u, v] of f.edges) s += `<path d="M${f1(p[u][0])} ${f1(p[u][1])}L${f1(p[v][0])} ${f1(p[v][1])}" stroke="#97A3A9" stroke-width="1.6"/>`;
    for (const [x, y] of p) s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="2.6" fill="#66737B"/>`;
    if (opts.probes !== false) f.probes.forEach(([u, v], k) => {
      const [x, y] = p[u], [a, b] = p[v], cx = (x + a) / 2, cy = (y + b) / 2, X = cx - (b - y) * 0.78, Y = cy + (a - x) * 0.78;
      const weak = f.mask[k];
      s += `<g class="coupling" data-probe="${k}"><path d="M${f1(x)} ${f1(y)}L${f1(a)} ${f1(b)}" stroke="${FILM}" stroke-width="13"/>` +
        `<path class="bond" d="M${f1(x)} ${f1(y)}L${f1(a)} ${f1(b)}" stroke="${INK}" stroke-width="6.5" ${weak ? 'stroke-dasharray="6.5 5.5"' : ''}/>` +
        `<path d="M${f1(cx)} ${f1(cy)}L${f1(X)} ${f1(Y)}" stroke="${INK}" stroke-width="1.6"/>` +
        `<circle class="tag" cx="${f1(X)}" cy="${f1(Y)}" r="15" fill="${FILM}" stroke="${INK}" stroke-width="2"/>` +
        `<text class="tagnum" x="${f1(X)}" y="${f1(Y)}" text-anchor="middle" dominant-baseline="central">${k + 1}</text></g>`;
    });
    return s + '</svg>';
  }
  // Crop box around the six couplings (used for the enlarged ribbon).
  function probeBox(i) {
    const f = M[i], [w, h] = sizeOf(f), p = layout(f, w, h, padOf(f)), pts = [];
    f.probes.forEach(([u, v]) => { pts.push(p[u], p[v]); const cx = (p[u][0] + p[v][0]) / 2, cy = (p[u][1] + p[v][1]) / 2; pts.push([cx - (p[v][1] - p[u][1]) * .78, cy + (p[v][0] - p[u][0]) * .78]); });
    const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), x0 = Math.min(...xs) - 30, y0 = Math.max(0, Math.min(...ys) - 26), x1 = Math.max(...xs) + 30, y1 = Math.min(h, Math.max(...ys) + 26);
    return `${x0.toFixed(0)} ${y0.toFixed(0)} ${(x1 - x0).toFixed(0)} ${(y1 - y0).toFixed(0)}`;
  }
  function silhouette(i, w = 120, h = 84) {
    const f = M[i], p = layout(f, w, h, 6);
    let s = `<svg viewBox="0 0 ${w} ${h}" class="sil" aria-hidden="true">`;
    for (const [u, v] of f.edges) s += `<path d="M${f1(p[u][0])} ${f1(p[u][1])}L${f1(p[v][0])} ${f1(p[v][1])}" stroke="currentColor" stroke-width="1.1"/>`;
    return s + '</svg>';
  }
  // A mirrored sign is its glyph flipped left to right about the centre line of its 20-unit box (x becomes 20 - x).
  const flipGlyph = paths => paths.split(';').map(q => q.split(' ').map(pt => { const [x, y] = pt.split(','); return `${20 - +x},${y}`; }).join(' ')).join(';');
  function sign(sid, cls = '', mirror = false) {
    // The hover title gives only the sign's name, so pointing at copy C does not say it is mirrored; screen readers hear it.
    const [name, raw] = A.glyphs[sid.charCodeAt(0) - 97], paths = mirror ? flipGlyph(raw) : raw, label = mirror ? `${name}, mirrored` : name;
    return `<svg class="sign ${cls}${mirror ? ' mirrored' : ''}" viewBox="-2 -2 24 30" role="img" aria-label="${label}"><title>${name}</title><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="${paths.split(';').map(q => 'M' + q).join(' ')}"/></svg>`;
  }
  const signs = (row, cls = '', mirror = false) => `<span class="signs ${cls}">${[...row].map(s => sign(s, '', mirror)).join('')}</span>`;

  // ---------- Classical optimiser: trial energy against step, one series and the approved line ----------
  // ghosts: earlier runs on the same settings, each an array of {k, E}, drawn in grey behind the current run.
  function optimiser(frames, upto, ref, ghosts = []) {
    const W = 560, H = 400, L = 76, R = 104, T = 44, B = 60, pw = W - L - R, ph = H - T - B;
    const kmax = Math.max(1, frames[frames.length - 1].k), last = frames[frames.length - 1].E;
    // The window follows the settling: from just under the lowest point to 30 GU above the higher of the
    // answer and the approved line. Early steps run off the top edge.
    const all = [frames, ...ghosts], ends = all.map(g => g[g.length - 1].E);
    const lowest = Math.min(...all.map(g => Math.min(...g.map(f => f.E))), ref != null ? ref : Infinity);
    const y0 = lowest - 2, y1 = Math.max(...ends, ref != null ? ref : -Infinity) + 30;
    const X = k => L + pw * k / kmax, Y = E => T + ph * (1 - (E - y0) / (y1 - y0));
    const id = 'opt' + Math.round(Math.abs(last) * 1000) + '_' + frames.length;
    let s = `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Trial energy over optimisation steps"><defs><clipPath id="${id}"><rect x="${L}" y="${T}" width="${pw}" height="${ph}"/></clipPath></defs>`;
    niceTicks(y0, y1, 5).forEach(t => { s += `<path d="M${L} ${f1(Y(t))}H${L + pw}" stroke="${RULE}" stroke-width="1"/><text class="ax" x="${L - 12}" y="${f1(Y(t) + 5)}" text-anchor="end">${minus(+t.toFixed(1))}</text>`; });
    niceTicks(0, kmax, 4).forEach(k => { s += `<text class="ax" x="${f1(X(k))}" y="${T + ph + 28}" text-anchor="middle">${k}</text>`; });
    s += `<text class="ax" x="${L}" y="${T - 18}">Energy, GU</text><text class="ax" x="${L + pw}" y="${H - 6}" text-anchor="end">Step</text>`;
    if (ref != null) { const y = Y(ref); s += `<path d="M${L} ${f1(y)}H${L + pw}" stroke="${INK2}" stroke-width="1.5" stroke-dasharray="6 4"/><text class="ax" x="${L + pw + 10}" y="${f1(y + 5)}">Approved</text>`; }
    ghosts.forEach(g => { s += `<polyline clip-path="url(#${id})" fill="none" stroke="#9AA6AD" stroke-width="1.5" stroke-linejoin="round" points="${g.map(f => f1(X(f.k)) + ',' + f1(Y(Math.min(f.E, y1 + 400)))).join(' ')}"/>`; });
    const shown = frames.filter(f => f.k <= upto);
    if (shown.length) {
      s += `<polyline clip-path="url(#${id})" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${shown.map(f => f1(X(f.k)) + ',' + f1(Y(Math.min(f.E, y1 + 400)))).join(' ')}"/>`;
      const cur = shown[shown.length - 1], cy = Math.max(T, Y(cur.E)), off = Y(cur.E) < T;
      s += `<circle cx="${f1(X(cur.k))}" cy="${f1(cy)}" r="5" fill="${off ? FILM : INK}" stroke="${INK}" stroke-width="2"><title>Step ${cur.k}, ${gu(cur.E, 1)} GU</title></circle>`;
      const right = X(cur.k) > L + pw - 60;
      s += `<text class="val" x="${f1(X(cur.k) + (right ? -12 : 12))}" y="${f1(off ? T + 22 : cy - 12)}" text-anchor="${right ? 'end' : 'start'}">${gu(cur.E, 1)}</text>`;
    }
    return s + '</svg>';
  }

  // ---------- Estimator: the phase-estimation circuit as patterned blocks, no words ----------
  // One wire per phase qubit; the band underneath is the sample's register. p in [0, 1] runs the circuit:
  // superposition, the controlled evolutions one qubit at a time, the inverse Fourier transform and the
  // measurement. From SAMPLE on, bits (most significant first) shows one sampled reading at the outputs.
  const PHASES = [0.10, 0.58, 0.70, 0.78], SAMPLE = PHASES[3];
  const pat = (id, ink, body, size = 4, rot = 0) => `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse"${rot ? ` patternTransform="rotate(${rot})"` : ''}><rect width="${size}" height="${size}" fill="${FILM}"/>${body(ink)}</pattern>`;
  function patterns() {
    const kinds = {
      ph: [c => `<path d="M0 0V4" stroke="${c}" stroke-width="1.7"/>`, 4, 45],
      pu: [c => `<path d="M0 1H4" stroke="${c}" stroke-width="1.5"/>`, 4, 0],
      pq: [c => `<rect width="3" height="3" fill="${c}"/><rect x="3" y="3" width="3" height="3" fill="${c}"/>`, 6, 0],
      pm: [c => `<circle cx="2" cy="2" r="1.15" fill="${c}"/>`, 4, 0]
    };
    return Object.entries(kinds).map(([k, [body, size, rot]]) => pat(k, INK, body, size, rot) + pat(k + 'a', VERD, body, size, rot)).join('');
  }
  // state 0 waiting (outline), 1 running (verdigris pattern), 2 done (ink pattern)
  const gate = (x, y, w, h, kind, st, name) => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="2" fill="${st ? `url(#${kind}${st === 1 ? 'a' : ''})` : FILM}" stroke="${st === 0 ? MUTE : st === 1 ? VERD : INK2}" stroke-width="${st === 1 ? 1.6 : 1.1}"><title>${name}</title></rect>`;
  function circuit(t, p = 0, bits = null) {
    const W = 760, pitch = Math.max(10, Math.min(26, 300 / t)), y0 = 18, regH = t * pitch;
    const bandY = y0 + regH + 24, bandH = 24, H = bandY + bandH + 18;
    const x0 = 16, xH = 44, xU0 = 76, xU1 = 566, xQ = 590, wQ = 50, xM = 670, xB = 712, xEnd = 744;
    const du = Math.min(46, (xU1 - xU0) / t), u0 = xU0 + ((xU1 - xU0) - du * t) / 2;
    const bs = Math.max(6, Math.min(18, pitch - 3)), wy = j => y0 + j * pitch + pitch / 2;
    const st = (a, b) => (p < a ? 0 : p < b ? 1 : 2);
    let s = `<svg viewBox="0 0 ${W} ${H}" class="chart circuit" role="img" aria-label="Phase estimation circuit, ${t} phase qubits"><defs>${patterns()}</defs>`;
    for (let j = 0; j < t; j++) s += `<path d="M${x0} ${f1(wy(j))}H${xEnd}" stroke="${RULE}" stroke-width="1.2"/>`;
    s += `<rect x="${x0}" y="${bandY}" width="${xU1 + 12 - x0}" height="${bandH}" rx="4" fill="${FILM}" stroke="${INK2}" stroke-width="1.2"/>`;
    // superposition, lit down the register
    for (let j = 0; j < t; j++) s += gate(xH - bs / 2, wy(j) - bs / 2, bs, bs, 'ph', st(PHASES[0] * j / t, PHASES[0] * (j + 1) / t), 'Superposition');
    // controlled evolutions: column k is controlled by wire t - 1 - k and repeats the evolution 2^k times
    const span = PHASES[1] - PHASES[0], cw = Math.max(6, Math.min(30, du - 6)), dot = Math.max(2.6, Math.min(5, pitch / 4));
    let head = null;
    for (let k = 0; k < t; k++) {
      const a = PHASES[0] + span * k / t, g = st(a, a + span / t), cx = u0 + du * (k + 0.5), y = wy(t - 1 - k);
      if (g === 1) head = cx;
      s += `<path d="M${f1(cx)} ${f1(y)}V${bandY + 3}" stroke="${g === 0 ? MUTE : g === 1 ? VERD : INK2}" stroke-width="${g === 1 ? 2 : 1.2}"/><circle cx="${f1(cx)}" cy="${f1(y)}" r="${f1(dot)}" fill="${g === 0 ? MUTE : g === 1 ? VERD : INK}"/>`;
      s += gate(cx - cw / 2, bandY + 4, cw, bandH - 8, 'pu', g, `Controlled evolution, ${(2 ** k).toLocaleString('en-GB')} ${k ? 'steps' : 'step'}`);
    }
    s += gate(xQ, y0 + 2, wQ, regH - 4, 'pq', st(PHASES[1], PHASES[2]), 'Inverse quantum Fourier transform');
    const gm = st(PHASES[2], PHASES[3]);
    for (let j = 0; j < t; j++) s += gate(xM - bs / 2, wy(j) - bs / 2, bs, bs, 'pm', gm, 'Measurement');
    if (bits) {
      const q = Math.max(5, bs - 3);
      bits.forEach((b, j) => { s += `<rect x="${f1(xB - q / 2)}" y="${f1(wy(j) - q / 2)}" width="${f1(q)}" height="${f1(q)}" rx="1.5" fill="${b ? INK : FILM}" stroke="${INK}" stroke-width="1.1"/>`; });
    }
    if (head == null) head = p < PHASES[0] ? xH : p < PHASES[1] ? null : p < PHASES[2] ? xQ + wQ / 2 : p < PHASES[3] ? xM : xB;
    if (head != null && p < 1) s += `<path d="M${f1(head)} 4V${H - 4}" stroke="${VERD}" stroke-width="1.5" stroke-opacity=".35"/>`;
    return s + '</svg>';
  }
  // rd: [{bin, E, n, width}] with n out of 1,000. Bars are as wide as the spacing between readings.
  // opts: sel (bin), ref (approved energy), grow (0 to 1), dp (decimals for readings), W (viewBox width).
  const fix = (x, dp) => (x < 0 ? '−' : '') + Math.abs(x).toFixed(dp);
  function readout(rd, opts = {}) {
    const W = opts.W || 760, H = 360, L = 70, R = 30, T = 46, B = 64, pw = W - L - R, ph = H - T - B;
    const vis = rd.filter(r => r.n > 0), core = vis.filter(r => r.n >= 5), base = core.length ? core : vis, wd = vis.length ? vis[0].width : 1;
    let lo = Math.min(...base.map(r => r.E - wd / 2), opts.ref != null ? opts.ref : Infinity), hi = Math.max(...base.map(r => r.E + wd / 2));
    const pad = Math.max(3, (hi - lo) * 0.05); lo -= pad; hi += pad;
    const inside = vis.filter(r => r.E + wd / 2 >= lo && r.E - wd / 2 <= hi), beyond = vis.filter(r => r.E - wd / 2 > hi).reduce((t, r) => t + r.n, 0);
    const top = Math.max(100, Math.ceil(Math.max(...vis.map(r => r.n)) / 100) * 100), g = opts.grow ?? 1;
    const X = E => L + pw * (E - lo) / (hi - lo), Y = n => T + ph * (1 - n / top);
    let s = `<svg viewBox="0 0 ${W} ${H}" class="chart readout" role="img" aria-label="Estimator readings by energy">`;
    niceTicks(0, top, 4).forEach(t => { s += `<path d="M${L} ${f1(Y(t))}H${L + pw}" stroke="${RULE}" stroke-width="1"/><text class="ax" x="${L - 10}" y="${f1(Y(t) + 5)}" text-anchor="end">${t}</text>`; });
    niceTicks(lo, hi, W < 700 ? 5 : 6).forEach(t => { s += `<text class="ax" x="${f1(X(t))}" y="${T + ph + 26}" text-anchor="middle">${minus(+t.toFixed(t % 1 ? 1 : 0))}</text>`; });
    s += `<text class="ax" x="${L}" y="${T - 20}">Readings out of 1,000</text><text class="ax" x="${L + pw}" y="${H - 8}" text-anchor="end">Energy, GU</text>`;
    inside.forEach(r => {
      const x0 = Math.max(L, X(r.E - wd / 2)), x1 = Math.min(L + pw, X(r.E + wd / 2)), bw = Math.max(3, x1 - x0 - (x1 - x0 > 8 ? 2 : 0)), cx = (x0 + x1) / 2;
      const n = r.n * g, on = opts.sel === r.bin, y = Y(n);
      s += `<g class="stem${on ? ' on' : ''}" data-bin="${r.bin}"><title>${fix(r.E, opts.dp ?? 4)} GU, ${r.n} readings</title><rect x="${f1(Math.min(cx - 12, cx - bw / 2))}" y="${T}" width="${f1(Math.max(24, bw))}" height="${ph}" fill="transparent"/>` +
        `<rect x="${f1(cx - bw / 2)}" y="${f1(y)}" width="${f1(bw)}" height="${f1(Math.max(0, Y(0) - y))}" rx="${bw > 6 ? 2 : 0}" fill="${on ? VERD : INK}" fill-opacity="${on ? 1 : 0.86}"/></g>`;
    });
    if (opts.ref != null) {
      const x = X(opts.ref);
      s += `<path d="M${f1(x)} ${T}V${T + ph}" stroke="${INK2}" stroke-width="1.5" stroke-dasharray="6 4"/><text class="ax" transform="translate(${f1(x - 8)} ${T + ph - 8}) rotate(-90)" stroke="${FILM}" stroke-width="5" stroke-linejoin="round" paint-order="stroke">Approved ${fix(opts.ref, opts.refDp ?? 2)}</text>`;
    }
    s += `<path d="M${L} ${Y(0)}H${L + pw}" stroke="${INK2}" stroke-width="1.2"/>`;
    if (beyond) s += `<text class="ax" x="${L + pw}" y="${T - 20}" text-anchor="end">${beyond} more ${beyond === 1 ? 'reading' : 'readings'} above ${minus(Math.round(hi))} GU</text>`;
    return s + '</svg>';
  }
  // Close-up of the selected reading and its neighbours at their true width, with the approved energy
  // when it lies within a few hundred readings. Tick labels carry as many decimals as the readings.
  function closeup(rd, sel, ref, dp, W = 520) {
    const H = 360, L = 60, R = 28, T = 46, B = 64, pw = W - L - R, ph = H - T - B;
    const r0 = rd.find(r => r.bin === sel); if (!r0) return '';
    const wd = r0.width, near = ref != null && Math.abs(ref - r0.E) / wd <= 400;
    const a = near ? Math.min(ref, r0.E) : r0.E, b = near ? Math.max(ref, r0.E) : r0.E, pad = Math.max(6 * wd, (b - a) * 0.14);
    const lo = a - pad, hi = b + pad;
    const inside = rd.filter(r => r.n > 0 && r.E + wd / 2 >= lo && r.E - wd / 2 <= hi);
    const top = Math.max(100, Math.ceil(Math.max(...inside.map(r => r.n)) / 100) * 100);
    const X = E => L + pw * (E - lo) / (hi - lo), Y = n => T + ph * (1 - n / top);
    let s = `<svg viewBox="0 0 ${W} ${H}" class="chart readout closeup" role="img" aria-label="Close-up of the selected reading">`;
    niceTicks(0, top, 4).forEach(t => { s += `<path d="M${L} ${f1(Y(t))}H${L + pw}" stroke="${RULE}" stroke-width="1"/><text class="ax" x="${L - 10}" y="${f1(Y(t) + 5)}" text-anchor="end">${t}</text>`; });
    // x ticks: nice steps, thinned so that labels never touch
    const lw = fix(hi, dp).length * 8.6 + 18, step0 = (hi - lo) / Math.max(1, Math.floor(pw / lw)), mag = 10 ** Math.floor(Math.log10(step0)), e = step0 / mag;
    const step = (e > 5 ? 10 : e > 2 ? 5 : e > 1 ? 2 : 1) * mag, first = Math.ceil(lo / step);
    for (let k = first; (k * step) <= hi; k++) { const x = X(k * step); if (x < L + 4 || x > L + pw - 4) continue; s += `<path d="M${f1(x)} ${T + ph}v6" stroke="${INK2}" stroke-width="1"/><text class="ax" x="${f1(x)}" y="${T + ph + 26}" text-anchor="middle">${fix(k * step, dp)}</text>`; }
    s += `<text class="ax" x="${L}" y="${T - 20}">Close-up</text><text class="ax" x="${L + pw}" y="${H - 8}" text-anchor="end">Energy, GU</text>`;
    // The selected reading's own width: any energy inside this band gives the same reading.
    const bx0 = Math.max(L, X(r0.E - wd / 2)), bx1 = Math.min(L + pw, X(r0.E + wd / 2)), bm = (bx0 + bx1) / 2;
    s += `<rect class="band" x="${f1(bx0)}" y="${T}" width="${f1(bx1 - bx0)}" height="${ph}" fill="${VERD}" fill-opacity=".09" stroke="${VERD}" stroke-opacity=".55" stroke-dasharray="3 3"/>`;
    s += `<text class="ax" x="${f1(bm)}" y="${T - 4}" text-anchor="middle" fill="${VERD}">One reading’s width</text>`;
    inside.forEach(r => {
      const x0 = Math.max(L, X(r.E - wd / 2)), x1 = Math.min(L + pw, X(r.E + wd / 2)), bw = Math.max(2, x1 - x0 - (x1 - x0 > 8 ? 2 : 0)), cx = (x0 + x1) / 2, on = r.bin === sel, y = Y(r.n);
      s += `<g class="stem${on ? ' on' : ''}" data-bin="${r.bin}"><title>${fix(r.E, dp)} GU, ${r.n} readings</title><rect x="${f1(Math.min(cx - 8, cx - bw / 2))}" y="${T}" width="${f1(Math.max(16, bw))}" height="${ph}" fill="transparent"/>` +
        `<rect x="${f1(cx - bw / 2)}" y="${f1(y)}" width="${f1(bw)}" height="${f1(Math.max(0, Y(0) - y))}" rx="${bw > 6 ? 2 : 0}" fill="${on ? VERD : INK}" fill-opacity="${on ? 1 : 0.86}"/></g>`;
    });
    if (near) {
      const x = X(ref);
      s += `<path d="M${f1(x)} ${T}V${T + ph}" stroke="${INK2}" stroke-width="1.5" stroke-dasharray="6 4"/><text class="ax" transform="translate(${f1(x - 8)} ${T + ph - 8}) rotate(-90)" stroke="${FILM}" stroke-width="5" stroke-linejoin="round" paint-order="stroke">Approved</text>`;
    } else if (ref != null) {
      const left = ref < r0.E;
      s += `<text class="ax" x="${left ? L + 4 : L + pw - 4}" y="${T + 18}" text-anchor="${left ? 'start' : 'end'}">Approved lies further ${left ? 'left' : 'right'}</text>`;
    }
    s += `<path d="M${L} ${Y(0)}H${L + pw}" stroke="${INK2}" stroke-width="1.2"/>`;
    return s + '</svg>';
  }

  // ---------- Archive search: Grover's circuit as patterned blocks, the lean of the register and the chance ----------
  // The register is a band of thin wires. Superposition (hatched) lights first, then the loop of oracle (striped) and
  // reflection (chequered) turns for the run, then the measurement (dotted). No words in the circuit.
  const GV = [0.08, 0.9];
  // While it turns, the damaged stabiliser flickers three times. Its lamp goes down, the register's lines shiver, and the search goes
  // on. It does so at the same three moments of every run, so it never tells a crew anything about the samples it is about to get.
  // stab: the lamp's name.
  const FLICKS = [0.2, 0.5, 0.78];
  function groverCircuit(reg, p, turns, rest, stab) {
    const W = 760, H = 166, y0 = 44, bandH = 84, x0 = 16, xEnd = 744, pitch = bandH / Math.max(1, reg);
    const st = (a, b) => (rest ? 2 : p < a ? 0 : p < b ? 1 : 2);   // at rest the whole circuit is drawn in ink
    let s = `<svg viewBox="0 0 ${W} ${H}" class="chart grover-circuit" role="img" aria-label="Grover search circuit on ${reg} qubits"><defs>${patterns()}</defs>`;
    const turned = p <= GV[0] || p >= GV[1] ? -1 : (p - GV[0]) / (GV[1] - GV[0]), shiver = rest ? 0 : Math.max(0, ...FLICKS.map(f => 1 - Math.abs(turned - f) / 0.05));
    const wire = y => { if (!shiver) return `M${x0} ${f1(y)}H${xEnd}`; let d = `M${x0} ${f1(y)}H130`; for (let x = 144; x <= 536; x += 14) d += `L${x} ${f1(y + 4.5 * shiver * Math.sin(x * 0.11 + y * 0.35 + turned * 70) * Math.sin((x - 130) / 420 * Math.PI))}`; return `${d}L550 ${f1(y)}H${xEnd}`; };
    for (let j = 0; j < reg; j++) s += `<path d="${wire(y0 + pitch * (j + 0.5))}" fill="none" stroke="${RULE}" stroke-width="${reg > 30 ? 0.7 : 1}"/>`;
    if (stab) s += `<text class="ax" x="${xEnd}" y="21" text-anchor="end">${stab}</text><circle cx="${xEnd - 75}" cy="16" r="5" fill="${BRONZE}" fill-opacity="${(1 - 0.8 * shiver).toFixed(2)}"/>`;
    s += gate(44, y0, 36, bandH, 'ph', st(0, GV[0]), 'Superposition');
    // the loop: oracle and reflection inside a frame with a return arc
    const loopOn = st(GV[0], GV[1]), fx = 150, fw = 380;
    s += `<rect x="${fx}" y="${y0 - 14}" width="${fw}" height="${bandH + 28}" rx="10" fill="none" stroke="${loopOn === 1 ? VERD : loopOn ? INK2 : MUTE}" stroke-width="${loopOn === 1 ? 1.6 : 1.1}" stroke-dasharray="5 4"/>`;
    const phase = loopOn === 1 ? ((p - GV[0]) / (GV[1] - GV[0]) * 24) % 1 : 0, oOn = loopOn === 1 ? (phase < 0.5 ? 1 : 2) : loopOn, dOn = loopOn === 1 ? (phase < 0.5 ? 2 : 1) : loopOn;
    s += gate(fx + 70, y0, 90, bandH, 'pu', oOn, 'Oracle');
    s += gate(fx + 220, y0, 90, bandH, 'pq', dOn, 'Reflection about the average');
    // the return: up from after the reflection, back across, and down into the loop before the oracle, clear of the frame
    const loopCol = loopOn === 1 ? VERD : loopOn ? INK2 : MUTE, yT = y0 - 14, yA = yT - 18, r = 8, xR = fx + fw - 32, xL = fx + 32;
    s += `<path d="M${xR} ${yT - 4}V${yA + r}Q${xR} ${yA} ${xR - r} ${yA}H${xL + r}Q${xL} ${yA} ${xL} ${yA + r}V${yT - 11}" fill="none" stroke="${loopCol}" stroke-width="1.6" stroke-linecap="round"/>`;
    s += `<path d="M${xL - 4.5} ${yT - 11}L${xL} ${yT - 3}L${xL + 4.5} ${yT - 11}Z" fill="${loopCol}" stroke="${loopCol}" stroke-width="1" stroke-linejoin="round"/>`;
    const done = Math.round(turns * Math.min(1, Math.max(0, (p - GV[0]) / (GV[1] - GV[0]))));
    s += `<text class="val small" x="${fx + fw / 2}" y="${y0 + bandH + 32}" text-anchor="middle">${rest ? `${turns.toLocaleString('en-GB')} turns` : `${done.toLocaleString('en-GB')} of ${turns.toLocaleString('en-GB')}`}</text>`;
    s += gate(600, y0, 36, bandH, 'pm', st(GV[1], 0.999), 'Measurement');
    const head = rest ? null : p < GV[0] ? 62 : p < GV[1] ? null : p < 1 ? 618 : null;
    if (head != null) s += `<path d="M${head} 6V${H - 6}" stroke="${VERD}" stroke-width="1.5" stroke-opacity=".35"/>`;
    return s + '</svg>';
  }

  // The samples of one run, counted by the aisle of the shelf each of them named, in the style of the estimator's readings:
  // thin ink bars from a common floor. All of them look alike until the crew chooses one, which turns bronze and shows its
  // count; a checked one is struck through, and the one that held the record turns verdigris once it has been found. When a run
  // has been given more samples, a fine bronze line stays across each bar at the height it had before.
  // run: {counts, none}; opts: shown (the counts so far, while the samples still pile up), before (the counts the bronze lines
  // mark), k (from 0 to 1, how far the scale has gone from the one before suited to the one the run needs), sel (aisle), wrong
  // (aisles), found, text.
  function aisles(run, opts = {}) {
    const W = 760, H = 350, L = 64, R = 20, T = 50, B = 64, pw = W - L - R, ph = H - T - B, K = run.counts.length, X = opts.text || {}, wrong = opts.wrong || [];
    // the scale that suits a tallest bar: the distance between its lines, and where it ends
    const scale = most => { const raw = most / 4, mag = 10 ** Math.floor(Math.log10(raw)), step = Math.max(1, [1, 2, 2.5, 5, 10].map(k => k * mag).find(k => k >= raw && (k >= 10 || Number.isInteger(k))) || Math.ceil(raw)); return [step, Math.max(step * 2, Math.ceil(most * 1.04 / step) * step)]; };
    const suits = c => scale(Math.max(1, ...c)), [step, end] = suits(run.counts), k = opts.before ? opts.k ?? 1 : 1, [step0, end0] = k < 1 ? suits(opts.before) : [step, end], top = end0 + (end - end0) * k;
    const now = opts.shown || run, slot = pw / K, bw = Math.min(26, slot * 0.6), Y = n => T + ph * (1 - n / top), cx = i => L + slot * (i + 0.5);
    let s = `<svg viewBox="0 0 ${W} ${H}" class="chart readout aisles" role="img" aria-label="${X.alt || ''}">`;
    const rules = (by, fade) => { for (let t = 0; t <= top + 1e-9; t += by) s += `<g opacity="${fade.toFixed(2)}"><path d="M${L} ${f1(Y(t))}H${L + pw}" stroke="${RULE}" stroke-width="1"/><text class="ax" x="${L - 10}" y="${f1(Y(t) + 5)}" text-anchor="end">${t.toLocaleString('en-GB')}</text></g>`; };
    if (step0 !== step) rules(step0, 1 - k); rules(step, step0 === step ? 1 : k);
    s += `<text class="ax" x="${L}" y="${T - 24}">${X.count || ''}</text><text class="ax" x="${L + pw}" y="${H - 8}" text-anchor="end">${X.axis || ''}</text>`;
    if (now.none) s += `<text class="ax" x="${L + pw}" y="${T - 24}" text-anchor="end">${X.nowhere(now.none)}</text>`;
    now.counts.forEach((n, i) => {
      const a = i + 1, on = opts.sel === a, out = wrong.includes(a), y = Y(n), h = Math.max(0, Y(0) - y), r = Math.min(3, h, bw / 2), x = cx(i) - bw / 2;
      s += `<g class="stem${on ? ' on' : ''}${out ? ' out' : ''}" data-bin="${a}"><title>${X.bar ? X.bar(a, n) : ''}</title><rect x="${f1(cx(i) - slot / 2)}" y="${T}" width="${f1(slot)}" height="${ph + 30}" fill="transparent"/>`;
      if (h > 0) s += `<path class="bar" d="M${f1(x)} ${f1(Y(0))}V${f1(y + r)}Q${f1(x)} ${f1(y)} ${f1(x + r)} ${f1(y)}H${f1(x + bw - r)}Q${f1(x + bw)} ${f1(y)} ${f1(x + bw)} ${f1(y + r)}V${f1(Y(0))}Z" fill="${out || !on ? INK : opts.found ? VERD : BRONZE}" fill-opacity="${out ? 0.28 : on ? 1 : 0.86}"/>`;
      if (opts.before && opts.before[i]) { const b = `M${f1(x - 6)} ${f1(Y(opts.before[i]))}h${f1(bw + 12)}`; s += `<path d="${b}" stroke="${FILM}" stroke-width="4.5"/><path class="was" d="${b}" stroke="${BRONZE}" stroke-width="2"/>`; }
      if (out) s += `<path d="M${f1(cx(i) - 6)} ${f1(y - 18)}l12 12m0 -12l-12 12" stroke="${INK2}" stroke-width="2.2" stroke-linecap="round" fill="none"/>`;
      else if (on) s += `<text class="val small" x="${f1(cx(i))}" y="${f1(y - 9)}" text-anchor="middle">${n.toLocaleString('en-GB')}</text>`;
      s += `<text class="ax${on ? ' sel' : ''}" x="${f1(cx(i))}" y="${T + ph + 24}" text-anchor="middle">${a}</text></g>`;
    });
    return s + `<path d="M${L} ${Y(0)}H${L + pw}" stroke="${INK2}" stroke-width="1.2"/></svg>`;
  }

  return {scan, probeBox, silhouette, sign, signs, optimiser, circuit, SAMPLE, readout, closeup, fix, groverCircuit, GV, aisles, words, gu, layout};
})();
if (typeof module !== 'undefined') module.exports = DRAW;
