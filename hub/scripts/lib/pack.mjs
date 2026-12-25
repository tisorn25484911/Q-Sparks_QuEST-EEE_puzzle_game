// Splits a game's words into what the page may hold from the start, what the server hands out later, and what never leaves it.
const isObject = v => v && typeof v === 'object' && !Array.isArray(v);

/** Every line of the content with its path. A list is one line, because its parts belong together. */
export function leaves(o, at = '') {
  return Object.entries(o).flatMap(([k, v]) => { const p = at ? `${at}.${k}` : k; return isObject(v) && Object.keys(v).length ? leaves(v, p) : [[p, v]]; });
}
const fits = (rule, path) => { const r = rule.split('.'), p = path.split('.'); return r.length <= p.length && r.every((x, i) => x === '*' || x === p[i]); };
const weight = rule => rule.split('.').length + (rule.includes('*') ? 0 : 0.5);

export function sort(content, gates) {
  const rules = [...gates.open.map(r => [r, 'open']), ...gates.server.map(r => [r, 'server']), ...Object.entries(gates.packs).flatMap(([n, l]) => l.map(r => [r, `pack:${n}`]))];
  const used = new Set(), out = new Map(), lost = [];
  for (const [path, v] of leaves(content)) {
    const hit = rules.filter(([r]) => fits(r, path)), top = Math.max(0, ...hit.map(([r]) => weight(r))), best = hit.filter(([r]) => weight(r) === top);
    hit.forEach(([r, w]) => used.add(r + w));
    if (!best.length) { lost.push(path); continue; }
    // a line may stand in more than one pack, for instance on a later page that shows it again
    const extra = rules.filter(([r, w]) => fits(r, path) && w.startsWith('pack:') && r === path).map(([, w]) => w);
    const homes = [...new Set([...best.map(([, w]) => w), ...extra])];
    if (homes.includes('server') && homes.length > 1) throw new Error(`${path} is on the server's list and on another one`);
    if (typeof v === 'function' && homes.some(h => h.startsWith('pack:'))) throw new Error(`${path} is a function, and a pack can only carry words`);
    out.set(path, homes);
  }
  if (lost.length) throw new Error(`These lines of content have no place in the gates yet:\n  ${lost.join('\n  ')}`);
  const dead = rules.filter(([r, w]) => !used.has(r + w)).map(([r]) => r);
  if (dead.length) throw new Error(`These gates fit nothing any more:\n  ${dead.join('\n  ')}`);
  return out;
}
export const read = (o, path) => path.split('.').reduce((v, k) => v?.[k], o);
export function write(o, path, v) { const k = path.split('.'), end = k.pop(); let q = o; for (const x of k) q = q[x] ??= {}; q[end] = v; return o; }

/** The object as source code, with its functions as they were written. */
export function code(v) {
  if (typeof v === 'function') return v.toString();
  if (Array.isArray(v)) return `[${v.map(code).join(', ')}]`;
  if (isObject(v)) return `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${code(x)}`).join(', ')}}`;
  return JSON.stringify(v);
}
export function split(content, gates) {
  const homes = sort(content, gates), open = {}, packs = Object.fromEntries(Object.keys(gates.packs).map(n => [n, []]));
  for (const [path, list] of homes) for (const h of list) { if (h === 'open') write(open, path, read(content, path)); else if (h.startsWith('pack:')) packs[h.slice(5)].push(path); }
  return { open, packs };
}

/** Replaces one piece of source that must stand there exactly once. If the game has changed, the build says so and stops. */
export function swap(src, from, to, name = '') {
  const n = src.split(from).length - 1;
  if (n !== 1) throw new Error(`${name}: expected this once and found it ${n} times:\n  ${from.slice(0, 160)}`);
  return src.replace(from, () => to);
}
/** Replaces everything from one mark up to another one. */
export function swapBlock(src, from, until, to, name = '') {
  const a = src.indexOf(from);
  if (a < 0 || src.indexOf(from, a + 1) >= 0) throw new Error(`${name}: the block does not start exactly once at:\n  ${from.slice(0, 160)}`);
  const b = src.indexOf(until, a + from.length);
  if (b < 0) throw new Error(`${name}: the block has no end at:\n  ${until.slice(0, 160)}`);
  return src.slice(0, a) + to + src.slice(b);
}
/** Takes out every call of one function, with whatever stands between its brackets. For the answers on the director's desk. */
export function dropCalls(src, fn, by = "''") {
  let out = '', i = 0; const mark = new RegExp(`(?<![\\w$.])${fn}\\(`, 'g');
  for (let m; (m = mark.exec(src)); ) {
    out += src.slice(i, m.index); let k = m.index + fn.length + 1, depth = 1; const stack = [];
    for (; depth; k++) {
      const c = src[k], top = stack[stack.length - 1];
      if (c === undefined) throw new Error(`${fn}: a call never ends`);
      if (top === '`') { if (c === '\\') k++; else if (c === '`') stack.pop(); else if (c === '$' && src[k + 1] === '{') { stack.push('{'); k++; } }
      else if (top === "'" || top === '"') { if (c === '\\') k++; else if (c === top) stack.pop(); }
      else if (c === '`' || c === "'" || c === '"') stack.push(c);
      else if (c === '{') stack.push('{'); else if (c === '}') stack.pop();
      else if (!stack.length || top === '{') { if (c === '(') depth++; else if (c === ')') depth--; }
    }
    out += by; i = mark.lastIndex = k;
  }
  return out + src.slice(i);
}
