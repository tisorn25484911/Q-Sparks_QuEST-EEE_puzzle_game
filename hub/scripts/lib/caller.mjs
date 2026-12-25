// One visitor of a hub, over plain HTTP: cookies of its own, the origin that a browser would send, and a stopwatch.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

const LOCAL = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../.local'), SETTINGS = path.join(LOCAL, 'settings.json'), KEPT = path.join(LOCAL, 'host-session.json');
const isLocal = url => ['localhost', '127.0.0.1'].includes(new URL(url).hostname);

export class Caller {
  /** seen gets every answer: { what, status, ms, bytes }. */
  constructor(url, { name = '', seen = () => {} } = {}) { this.url = new URL(url).origin; this.name = name; this.jar = new Map(); this.seen = seen; }
  async ask(where, body, { method, headers = {}, raw = false, timeout = 12_000, what = where.replace(/[0-9a-f-]{36}/gi, ':id').split('?')[0] } = {}) {
    const post = body !== undefined, from = performance.now(), pass = process.env.HUB_PREVIEW_PASS;
    const r = await fetch(new URL(where, this.url), {
      method: method ?? (post ? 'POST' : 'GET'), redirect: 'manual', signal: AbortSignal.timeout(timeout), body: post ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
      headers: { ...(post ? { 'content-type': 'application/json', origin: this.url, 'x-qsparks': '1' } : {}), ...(this.jar.size ? { cookie: [...this.jar].map(([k, v]) => `${k}=${v}`).join('; ') } : {}), ...(pass ? { 'x-vercel-protection-bypass': pass } : {}), ...headers }
    });
    for (const c of r.headers.getSetCookie()) { const [k, ...v] = c.split(';')[0].split('='); if (v.join('=')) this.jar.set(k, v.join('=')); else this.jar.delete(k); }
    const text = raw ? '' : await r.text(), bytes = raw ? Buffer.from(await r.arrayBuffer()).length : Buffer.byteLength(text), ms = performance.now() - from;
    let data = null; try { data = JSON.parse(text); } catch { /* a page or a file */ }
    this.seen({ what, status: r.status, ms, bytes });
    return { status: r.status, ok: r.ok, data, text, bytes, ms, headers: r.headers, code: data?.error?.code };
  }
  /** The same, for requests that have to work. */
  async must(where, body, o) { const r = await this.ask(where, body, o); if (!r.ok) throw new Error(`${where} answered ${r.status} ${r.code ?? r.text.slice(0, 120)}`); return r.data; }
}

/** A host who is signed in. On this laptop the code stands in .local. Anywhere else it comes by mail and is asked for here. */
export async function hostCaller(url, o = {}) {
  const h = new Caller(url, { name: 'host', ...o }), local = isLocal(url), fine = async () => (await h.ask('/api/rooms')).ok;
  if (local && existsSync(KEPT)) { const c = JSON.parse(readFileSync(KEPT, 'utf8')).cookies.find(x => x.name === 'qs_host'); if (c) { h.jar.set('qs_host', c.value); if (await fine()) return h; h.jar.clear(); } }
  const here = local && existsSync(SETTINGS) ? JSON.parse(readFileSync(SETTINGS, 'utf8')) : {}, email = here.host ?? process.env.HUB_HOST_EMAIL;
  if (!email) throw new Error('Say who the host is with HUB_HOST_EMAIL.');
  await h.must('/api/code', { email, host: true });
  let code = here.code;
  if (!code) { const q = createInterface({ input: process.stdin, output: process.stdout }); code = (await q.question(`The code that was sent to ${email}: `)).trim(); q.close(); }
  await h.must('/api/host/signin', { email, code });
  if (local) writeFileSync(KEPT, JSON.stringify({ cookies: [{ name: 'qs_host', value: h.jar.get('qs_host'), domain: new URL(url).hostname, path: '/', expires: Date.now() / 1000 + 13 * 3600, httpOnly: true, secure: false, sameSite: 'Lax' }], origins: [] }), { mode: 0o600 });
  return h;
}
