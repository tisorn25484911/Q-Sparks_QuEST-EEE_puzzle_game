// Drawings on the page: arrows, strips, bars and graphs, all as SVG made from the numbers in engine.js. The 3D picture is for
// looking at. These drawings and the tables beside them are what a crew reads, so they work without the picture too.
'use strict';
const DRAW = (() => {
  const E = ENGINE, COL = {x: '#9CCBBE', y: '#DCE9ED', p: '#E3B566', old: '#8FA1AE'};
  const n2 = v => v.toFixed(2).replace('-', '\u2212');
  const svg = (w, h, body, o = {}) => `<svg viewBox="0 0 ${w} ${h}" class="${o.cls || ''}" ${o.label ? `role="img" aria-label="${o.label}"` : 'aria-hidden="true"'}>${body}</svg>`;
  const icon = {
    lock: svg(16, 16, '<rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/>'),
    done: svg(16, 16, '<path d="M3 8.6l3.2 3.2L13 4.6" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>'),
    close: svg(16, 16, '<path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>'),
    minus: svg(16, 16, '<path d="M3 8h10" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'),
    plus: svg(16, 16, '<path d="M3 8h10M8 3v10" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>')
  };
  // an arrow in a box of 40 by 60, up or down
  const arrowPath = (up, x = 0, y = 0, s = 1) => { const f = v => (x + v * s).toFixed(1), g = v => (y + (up ? v : 60 - v) * s).toFixed(1); return `<path d="M${f(20)} ${g(55)}V${g(14)}M${f(7)} ${g(23)}L${f(20)} ${g(7)}L${f(33)} ${g(23)}" fill="none" stroke="currentColor" stroke-width="${(5.4 * s).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`; };
  const arrow = up => svg(40, 60, arrowPath(up), {cls: 'arrow'});
  // one recorded strip: eight arrows with their letters under them (plain has none), and a short rule in each of the seven gaps
  function strip(row, o = {}) {
    const W = 62, a = [...row]; return svg(W * 8 + 12, o.plain ? 70 : 92, a.map((c, i) => `<g>${arrowPath(c === 'U', i * W + 17, 5)}${o.plain ? '' : `<text x="${i * W + 37}" y="87" text-anchor="middle" class="ud">${c}</text>`}${i ? `<path d="M${i * W + 6} 26V50" class="gap"/>` : ''}</g>`).join(''), {cls: 'strip', label: o.label});
  }
  // a port of the bridge: a full disc for bright, an empty ring for dark
  const port = b => svg(40, 40, b == null ? '<circle cx="20" cy="20" r="13" fill="none" stroke="currentColor" stroke-width="2.4" opacity=".45"/>' : b ? '<circle cx="20" cy="20" r="15" fill="#FFE3AE"/><circle cx="20" cy="20" r="18" fill="none" stroke="#FFE3AE" stroke-width="1.4" opacity=".6"/>' : '<circle cx="20" cy="20" r="14" fill="#0B1218" stroke="currentColor" stroke-width="3"/>', {cls: 'port'});
  // a rule in pictures, for paper: two arrows, and the port that they make
  const rule = rows => `<div class="rule-pics" aria-hidden="true">${rows.map(([a, b, on, t]) => `<p>${svg(176, 60, `${arrowPath(a, 0, 3, 0.9)}${arrowPath(b, 44, 3, 0.9)}<path d="M98 30h18M110 23l8 7-8 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="150" cy="30" r="17" fill="${on ? '#FFD489' : '#2A323A'}" stroke="${on ? '#8C5C14' : '#2A323A'}" stroke-width="3"/>`)}<span>${t}</span></p>`).join('')}</div>`;
  // the memory receipt: five jobs against the end of the rack
  function receipt(words, W = 880) {
    const L = 192, R = W - 128, X = g => L + (R - L) * g / 64, h = 40, T = 40;
    return svg(W, T + h * 5 + 10, E.STORE.jobs.map((n, i) => { const g = E.gib(n), ok = g <= E.STORE.rack, y = T + i * h; return `<text x="0" y="${y + 21}" class="lab">${words.job(n)}</text><text x="${L - 16}" y="${y + 21}" text-anchor="end" class="val">${g} GiB</text><rect x="${L}" y="${y + 3}" width="${Math.max(3, X(Math.min(g, 16)) - L)}" height="24" class="fit"/>${ok ? '' : `<rect x="${X(16)}" y="${y + 3}" width="${X(g) - X(16)}" height="24" class="spill"/>`}${ok ? '' : `<text x="${X(g) + 12}" y="${y + 21}" class="val">${words.spills}</text>`}`; }).join('') + `<path d="M${X(16)} ${T - 10}V${T + h * 5}" class="rack"/><text x="${X(16)}" y="18" text-anchor="middle" class="lab rackt">${words.line}</text>`, {cls: 'receipt-chart', label: 'Memory for each job against the 16 GiB rack'});
  }
  // the two parts of a recipe, as signed bars
  function parts(k, words) {
    const v = {up: [1, 0], plus: [0.7, 0.7], minus: [0.7, -0.7]}[k], bar = (x, a, t) => `<rect x="${x}" y="${a > 0 ? 70 - 52 * a : 70}" width="46" height="${Math.max(2, Math.abs(52 * a))}" fill="${a < 0 ? '#E3B566' : '#9CCBBE'}"/><text x="${x + 23}" y="${a < 0 ? 60 : 92}" text-anchor="middle" class="ud">${t}</text>`;
    return svg(200, 122, `<path d="M12 70H188" stroke="#8FA1AE" stroke-width="2"/>${bar(42, v[0], words.up)}${bar(112, v[1], words.down)}`, {cls: 'parts'});
  }
  // Graph of readings against the wait. One unit is a fifteenth of a rem in every graph (w is its width in units), so the lettering has
  // the same size wherever it stands. room is kept free at the right for the names, and ends writes the last reading beside each name.
  function trace(series, o = {}) {
    const W = o.w || 400, H = o.h || 176, L = 44, T = 14, B = H - (o.axis ? 60 : 34), step = (W - L - (o.room || 92)) / 4, lo = o.lo ?? 0, X = i => L + i * step, Y = v => B - (B - T) * (v - lo) / (1 - lo), ys = lo < 0 ? [-1, 0, 1] : [0, 0.5, 1];
    const grid = ys.map(v => `<path d="M${L} ${Y(v)}H${X(4)}" class="grid"/><text x="${L - 13}" y="${Y(v) + 6}" text-anchor="end" class="ax">${v === 0 || v === 1 ? v : v === -1 ? '\u22121' : v}</text>`).join('') + [0, 1, 2, 3, 4].map(i => `<path d="M${X(i)} ${T}V${B}" class="grid"/><text x="${X(i)}" y="${B + 26}" text-anchor="middle" class="ax">${E.WAIT[i]}</text>`).join('') + (o.axis ? `<text x="${X(2)}" y="${B + 51}" text-anchor="middle" class="ax">${o.axis}</text>` : '');
    const need = o.need ? `<path d="M${L} ${Y(o.need)}H${X(4)}" class="need"/>` : '';
    // the names stand at the ends of their lines, in the same order from top to bottom, and never on top of one another
    let low = -99; const at = new Map(series.filter(s => s.name).sort((a, b) => b.v[4] - a.v[4]).map(s => { low = Math.max(Y(s.v[4]) + 6, low + 21); return [s, low]; }));
    const lines = series.map(s => {
      const pts = s.v.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`), c = s.old ? COL.old : COL[s.k] || COL.x;
      return `<g class="line${s.old ? ' old' : ''}${s.fresh ? ' fresh' : ''}" style="color:${c}"><polyline points="${pts.join(' ')}" fill="none" stroke="currentColor" stroke-width="${s.old ? 2.4 : 3.4}" ${s.k === 'y' ? 'stroke-dasharray="9 6"' : ''} pathLength="${s.fresh && s.k !== 'y' ? 1 : ''}"/>${s.v.map((v, i) => (s.k === 'p' ? `<rect x="${X(i) - 4.5}" y="${Y(v) - 4.5}" width="9" height="9" fill="currentColor"/>` : `<circle cx="${X(i)}" cy="${Y(v)}" r="4.8" ${s.k === 'y' ? 'fill="#16232E" stroke="currentColor" stroke-width="2.6"' : 'fill="currentColor"'}/>`)).join('')}${s.name ? `<text x="${X(4) + 13}" y="${at.get(s)}" class="name" fill="currentColor">${s.name}${o.ends ? ` <tspan class="end">${n2(s.v[4])}</tspan>` : ''}</text>` : ''}</g>`;
    }).join('').replace(/ pathLength=""/g, '');
    return svg(W, H, grid + need + lines, {cls: 'trace', label: o.label || 'Readings against the wait'});
  }
  function table(rows, axis) {
    return `<table class="readings"><thead><tr><th scope="col">${axis}</th>${E.WAIT.map(w => `<th scope="col">${w}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr class="${r.old ? 'old' : ''}"><th scope="row"><i class="key ${r.old ? 'k-old' : 'k-' + r.k}"></i>${r.name}</th>${r.v.map(v => `<td>${n2(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  // the ring of five channels, for the printed page and the drawer
  function ring(link) {
    const P = E.PAIRS.map((p, i) => { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; return [170 + 92 * Math.cos(a), 128 + 92 * Math.sin(a)]; });
    return svg(340, 250, E.BRIDGE.links.map((l, i) => { const a = P[i], b = P[(i + 1) % 5], on = l === link, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, d = Math.hypot(mx - 170, my - 128), k = (d + 24) / d; return `<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="currentColor" stroke-width="${on ? 5 : 2}"/><text x="${170 + (mx - 170) * k}" y="${128 + (my - 128) * k + 6}" text-anchor="middle" class="rt${on ? ' on' : ''}">${l}</text>`; }).join('') + `<path d="M40 36H150" stroke="currentColor" stroke-width="2" stroke-dasharray="7 5"/><text x="8" y="26" class="rt">House, UP</text>` + P.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="21" fill="var(--sheet, #ECEEE8)" stroke="currentColor" stroke-width="2.4"/><text x="${x}" y="${y + 8}" text-anchor="middle" class="rn">${E.PAIRS[i]}</text>`).join(''), {cls: 'ring', label: 'The ring A, B, C, D, E and back to A, with the house signal leading into A'});
  }
  return {icon, arrow, arrowPath, strip, port, rule, receipt, parts, trace, table, ring, n2, svg, COL};
})();
if (typeof module !== 'undefined') module.exports = DRAW;
