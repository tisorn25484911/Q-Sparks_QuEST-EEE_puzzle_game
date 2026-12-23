"""Builds Nok's face, Imani's face and the hand from MakeHuman's CC0 parts. Nobody real was copied.
    python3 models/people.py work-folder [nok] [imani] [hand]        writes work-folder/people/*.glb for pack.mjs (needs NumPy and Pillow)
Everything worn (hat, scarf, collar, glove) is grown out of the same body, so it fits without gaps."""
import json, pathlib, struct, sys
sys.path[:0] = [str(pathlib.Path(__file__).resolve().parent)]
import numpy as np, mh
from PIL import Image, ImageFilter
OUT = pathlib.Path(sys.argv[1]) / 'people' if __name__ == '__main__' else pathlib.Path('.')

# ---------- a small writer for .glb ----------
class Glb:
    def __init__(s): s.j = dict(asset=dict(version='2.0', generator='Decoherence people.py'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], materials=[], accessors=[], bufferViews=[], buffers=[], textures=[], images=[], samplers=[dict(wrapS=10497, wrapT=10497)]); s.b = b''
    def view(s, d, target=None):
        s.b += b'\0' * (-len(s.b) % 4); v = dict(buffer=0, byteOffset=len(s.b), byteLength=len(d)); s.b += d
        if target: v['target'] = target
        s.j['bufferViews'].append(v); return len(s.j['bufferViews']) - 1
    def acc(s, a, kind, target=34962, dtype='f4'):
        a = np.ascontiguousarray(a, dtype=dtype); c = dict(bufferView=s.view(a.tobytes(), target), componentType={'f4': 5126, 'u4': 5125, 'u2': 5123, 'u1': 5121}[dtype], count=len(a) if kind != 'SCALAR' else a.size, type=kind)
        if kind == 'VEC3' and dtype == 'f4': c['min'], c['max'] = a.min(0).tolist(), a.max(0).tolist()
        s.j['accessors'].append(c); return len(s.j['accessors']) - 1
    def image(s, im, fmt='PNG'):
        import io
        f = io.BytesIO(); im.save(f, fmt); s.j['images'].append(dict(mimeType='image/png', bufferView=s.view(f.getvalue()))); s.j['textures'].append(dict(source=len(s.j['images']) - 1, sampler=0)); return len(s.j['textures']) - 1
    def mat(s, name, color=(1, 1, 1, 1), rough=.6, metal=0, map=None, normal=None, two=False, alpha=None, cut=.4, nscale=1):
        p = dict(baseColorFactor=list(color), roughnessFactor=rough, metallicFactor=metal); m = dict(name=name, pbrMetallicRoughness=p)
        if map is not None: p['baseColorTexture'] = dict(index=map)
        if normal is not None: m['normalTexture'] = dict(index=normal, scale=nscale)
        if two: m['doubleSided'] = True
        if alpha: m['alphaMode'] = alpha
        if alpha == 'MASK': m['alphaCutoff'] = cut
        s.j['materials'].append(m); return len(s.j['materials']) - 1
    def mesh(s, name, m, mat, targets=None, skin=None):
        at = dict(POSITION=s.acc(m['p'], 'VEC3'), NORMAL=s.acc(m['n'], 'VEC3'), TEXCOORD_0=s.acc(m['t'], 'VEC2'))
        if skin: at['JOINTS_0'] = s.acc(skin[0], 'VEC4', dtype='u2'); at['WEIGHTS_0'] = s.acc(skin[1], 'VEC4')
        pr = dict(attributes=at, indices=s.acc(m['i'], 'SCALAR', 34963, 'u4'), material=mat); d = dict(name=name, primitives=[pr])
        if targets: pr['targets'] = [dict(POSITION=s.acc(p, 'VEC3'), NORMAL=s.acc(n, 'VEC3')) for p, n in targets.values()]; d['extras'] = dict(targetNames=list(targets)); d['weights'] = [0] * len(targets)
        s.j['meshes'].append(d); return len(s.j['meshes']) - 1
    def node(s, name, mesh=None, at=None, parent=None, skin=None, rot=None):
        n = dict(name=name)
        if mesh is not None: n['mesh'] = mesh
        if at is not None: n['translation'] = [float(x) for x in at]
        if rot is not None: n['rotation'] = [float(x) for x in rot]
        if skin is not None: n['skin'] = skin
        s.j['nodes'].append(n); i = len(s.j['nodes']) - 1
        if parent is None: s.j['scenes'][0]['nodes'].append(i)
        else: s.j['nodes'][parent].setdefault('children', []).append(i)
        return i
    def save(s, path):
        s.b += b'\0' * (-len(s.b) % 4); s.j['buffers'] = [dict(byteLength=len(s.b))]; j = {k: v for k, v in s.j.items() if v not in ([], None)}; t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
        path.write_bytes(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(s.b)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(s.b), 0x004E4942) + s.b); print(path.name, round(path.stat().st_size / 1e6, 2), 'MB', {n['name']: s.j['accessors'][s.j['meshes'][n['mesh']]['primitives'][0]['indices']]['count'] // 3 for n in s.j['nodes'] if 'mesh' in n}, flush=True)

# ---------- cutting pieces out of the body ----------
def sub(F, FT, keep): return [F[i] for i in keep], [FT[i] for i in keep]
def compact(V, F):
    u = np.unique(np.concatenate([np.array(f) for f in F])); m = np.full(len(V), -1); m[u] = np.arange(len(u)); return u, [[int(m[v]) for v in f] for f in F]
def islands(FT):
    par = {}
    def find(a):
        while par.setdefault(a, a) != a: par[a] = par[par[a]]; a = par[a]
        return a
    for t in FT:
        for q in t[1:]: par[find(q)] = find(t[0])
    R = {}
    for i, t in enumerate(FT): R.setdefault(find(t[0]), []).append(i)
    return list(R.values())
def normals(V, F):
    N = np.zeros_like(V)
    for k in (3, 4):
        f = np.array([x for x in F if len(x) == k])
        if len(f):
            n = np.cross(V[f[:, 1]] - V[f[:, 0]], V[f[:, 2]] - V[f[:, 0]]) + (np.cross(V[f[:, 2]] - V[f[:, 0]], V[f[:, 3]] - V[f[:, 0]]) if k == 4 else 0)
            for j in range(k): np.add.at(N, f[:, j], n)
    return N / np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]
def edges(F):
    E = {}
    for f in F:
        for a, b in zip(f, f[1:] + f[:1]): E[(min(a, b), max(a, b))] = E.get((min(a, b), max(a, b)), 0) + 1
    return np.array(list(E)), np.array(list(E.values()))
def relax(V, F, n, k=.5, hold=None):
    e, c = edges(F); V = V.copy(); deg = np.zeros(len(V)); np.add.at(deg, e[:, 0], 1); np.add.at(deg, e[:, 1], 1)
    for _ in range(n):
        s = np.zeros_like(V); np.add.at(s, e[:, 0], V[e[:, 1]]); np.add.at(s, e[:, 1], V[e[:, 0]]); d = (s / np.maximum(deg, 1)[:, None] - V) * k
        if hold is not None: d *= hold[:, None]
        V += d
    return V
def rims(F):
    """Open edges as directed loops of vertices."""
    n = {}
    for f in F:
        for a, b in zip(f, f[1:] + f[:1]): n[(a, b)] = 1
    nx = {b: a for a, b in n if (b, a) not in n}; loops = []
    while nx:
        a = next(iter(nx)); L = [a]; c = nx.pop(a)
        while c != a and c in nx: L.append(c); c = nx.pop(c)
        if len(L) > 2: loops.append(L)
    return loops
def noise(p, s, seed=0):
    r = np.random.default_rng(seed); w = r.normal(size=(10, 3)); w /= np.linalg.norm(w, axis=1)[:, None]; ph = r.uniform(0, 6.28, 10); f = s * r.uniform(.6, 1.5, 10); return sum(np.sin(p @ w[i] * f[i] + ph[i] + .8 * np.sin(p @ w[(i + 3) % 10] * f[i] * .6)) for i in range(10)) / 5

def clip(V, F, W, f):
    """Cuts a mesh along the line where f crosses zero and keeps the side below it, so an edge is a clean curve and not a row of steps."""
    P, X, new, out = list(V), list(W), {}, []
    def cross(a, b):
        k = (min(a, b), max(a, b))
        if k not in new: t = f[a] / (f[a] - f[b]); new[k] = len(P); P.append(V[a] + (V[b] - V[a]) * t); X.append(W[a] + (W[b] - W[a]) * t)
        return new[k]
    for q in F:
        r = []
        for a, b in zip(q, q[1:] + q[:1]):
            if f[a] < 0: r.append(a)
            if (f[a] < 0) != (f[b] < 0): r.append(cross(a, b))
        if len(r) > 2: out += [r[:4]] + [[r[0], r[k], r[k + 1]] for k in range(3, len(r) - 1)]
    return np.array(P), out, np.array(X)

# ---------- textures: the parts of the skin picture that are really used, packed closer ----------
def atlas(T, FT, groups, img, size, scale):
    """groups: lists of faces that move as one piece. Returns new corners and the packed picture."""
    W, H = size; S = img.size[0]; T = T.copy(); out = Image.new('RGB', size, tuple(int(v) for v in np.array(img.resize((1, 1))).reshape(-1)[:3])); x = y = row = 8; new = {}; big = np.array(img)
    for g in sorted(groups, key=lambda g: -np.ptp([T[t][1] for i in g for t in FT[i]])):
        idx = sorted({t for i in g for t in FT[i]}); P = T[idx]; a, b = P.min(0) - 10 / S, P.max(0) + 10 / S; w, h = ((b - a) * S * scale).astype(int)
        turn = x + w > W and x + h <= W; box = (a[0] * S, (1 - b[1]) * S, b[0] * S, (1 - a[1]) * S); pic = img.crop(tuple(int(round(v)) for v in box)).resize((w, h), Image.LANCZOS)      # a wide piece may lie on its side
        if turn: pic = pic.transpose(Image.ROTATE_90); 
        elif x + w > W: x, y, row = 8, y + row + 8, 0
        assert y + pic.size[1] <= H, (y + pic.size[1], H); out.paste(pic, (x, y))
        for t in idx: px, py = (T[t][0] - a[0]) * S * scale, (b[1] - T[t][1]) * S * scale; new[t] = ((x + (py if turn else px)) / W, (y + (w - px if turn else py)) / H)
        x += pic.size[0] + 8; row = max(row, pic.size[1])
    N = np.zeros((len(T), 2))
    for t, v in new.items(): N[t] = v
    return N, out
def relief(img, r=5, k=2.2, grain=.0, seed=1):
    """A normal map out of the fine light and dark of a picture: pores, creases, stitches."""
    a = np.asarray(img.convert('L'), float); b = np.asarray(img.convert('L').filter(ImageFilter.GaussianBlur(r)), float); h = (a - b) / 255 + grain * np.random.default_rng(seed).normal(size=a.shape); h = np.asarray(Image.fromarray((np.clip(h * 2 + .5, 0, 1) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(.8)), float) / 510
    gx, gy = np.gradient(h, axis=1) * k * 8, np.gradient(h, axis=0) * k * 8; n = np.stack([-gx, gy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1)[..., None]; return Image.fromarray(((n * .5 + .5) * 255).astype('u1'))
def knit(n=512, cols=16, rows=20):
    """A knitted stocking stitch, height field to normal map. Repeats."""
    y, x = np.mgrid[0:n, 0:n] / n; u, v = x * cols, y * rows; fx = (u % 1) - .5; leg = np.abs(fx); t = (v + leg * 1.5) % 1; across = (leg - .25) / .25; h = np.sqrt(np.clip(1 - across ** 2, 0, 1)) * (.62 + .38 * np.sqrt(np.clip(1 - ((t - .5) / .52) ** 2, 0, 1))); rng = np.random.default_rng(3); h += .06 * np.sin((u * 9 + v * 13) * 2) + .03 * rng.normal(size=h.shape)
    gx, gy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 3.2, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 3.2; N = np.stack([-gx, gy, np.ones_like(h)], -1); N /= np.linalg.norm(N, axis=-1)[..., None]; shade = Image.fromarray((np.clip(.42 + .62 * h, 0, 1) * 255).astype('u1')).convert('RGB'); return Image.fromarray(((N * .5 + .5) * 255).astype('u1')), shade

# ---------- things grown out of the body: hat, scarf, collar, sleeve ----------
def cast(o, d, V, tri):
    """Distance along each ray (from o, one direction per row) to the far side of the mesh. nan where nothing is met."""
    a, b, c = V[tri[:, 0]], V[tri[:, 1]], V[tri[:, 2]]; e1, e2 = b - a, c - a; out = np.full(len(d), np.nan); o = np.broadcast_to(o, d.shape)
    for i in range(0, len(d), 256):
        D, O = d[i:i + 256, None], o[i:i + 256, None]; p = np.cross(D, e2[None]); det = (e1[None] * p).sum(-1); det = np.where(np.abs(det) < 1e-12, 1e-12, det); s = O - a[None]; u = (s * p).sum(-1) / det; q = np.cross(s, e1[None]); v = (D * q).sum(-1) / det; t = (e2[None] * q).sum(-1) / det
        t = np.where((u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6) & (t > 0), t, -np.inf).max(1); out[i:i + 256] = np.where(np.isfinite(t), t, np.nan)
    return out
def soft(g, n=6, wrap=True):
    g = g.copy()
    for _ in range(n):
        l, r = (np.roll(g, 1, 1), np.roll(g, -1, 1)) if wrap else (np.concatenate([g[:, :1], g[:, :-1]], 1), np.concatenate([g[:, 1:], g[:, -1:]], 1)); u, d = np.concatenate([g[:1], g[:-1]]), np.concatenate([g[1:], g[-1:]]); g = (2 * g + l + r + u + d) / 6
    return g
def fill(g):
    for r in g:
        k = np.isfinite(r)
        if k.any() and not k.all(): i = np.arange(len(r)); r[~k] = np.interp(i[~k], i[k], r[k], period=len(r))
    return g
def grid(P, U, wrap=True):
    """A net of points (rows, columns, 3) as a mesh. The seam column is doubled so the texture closes."""
    R, C = P.shape[:2]
    if wrap: P = np.concatenate([P, P[:, :1]], 1); C += 1
    i = np.arange(R * C).reshape(R, C); a, b, c, d = i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]; tri = np.concatenate([np.stack([a, b, c], -1).reshape(-1, 3), np.stack([a, c, d], -1).reshape(-1, 3)]); V = P.reshape(-1, 3); N = np.zeros_like(V); f = np.cross(V[tri[:, 1]] - V[tri[:, 0]], V[tri[:, 2]] - V[tri[:, 0]])
    for k in range(3): np.add.at(N, tri[:, k], f)
    N = N.reshape(R, C, 3)
    if wrap: s = N[:, 0] + N[:, -1]; N[:, 0] = N[:, -1] = s
    N = N.reshape(-1, 3); N /= np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]; return dict(p=V, n=N, t=U.reshape(-1, 2), i=tri.reshape(-1))
def join(*M):
    o, k = dict(p=[], n=[], t=[], i=[]), 0
    for m in M:
        assert np.isfinite(m['p']).all(), 'a hole in the net'
        for q in 'pnt': o[q].append(m[q])
        o['i'].append(m['i'] + k); k += len(m['p'])
    return {q: np.concatenate(v) for q, v in o.items()}
def flip(m): return dict(m, n=-m['n'], i=m['i'].reshape(-1, 3)[:, ::-1].reshape(-1))
def outward(m, c):
    s = ((m['p'] - c) * m['n']).sum(); return m if s > 0 else flip(m)

def hat(b, V, tri, front, back, n=112, rows=30, slouch=(.0, .18, -.34)):
    """front, back: points of the rim over the brow and at the nape."""
    c = np.array([0, (front[1] + back[1]) / 2 + .1, (front[2] + back[2]) / 2]); th = np.arange(n) / n * 2 * np.pi; F, B = front - c, back - c; mid = (F + B) / 2; ax = (F - B) / 2; side = np.array([1., 0, 0]) * np.linalg.norm(ax) * .8; rim = mid + np.outer(np.cos(th), ax) + np.outer(np.sin(th), side); d0 = rim / np.linalg.norm(rim, axis=1)[:, None]; pole = np.array([0, 1., -.28]); pole /= np.linalg.norm(pole)
    def ring(s): w = np.arccos(np.clip(d0 @ pole, -1, 1)); a = (np.sin((1 - s) * w) / np.sin(w))[:, None] * d0 + (np.sin(s * w) / np.sin(w))[:, None] * pole; return a / np.linalg.norm(a, axis=1)[:, None]
    S = np.linspace(0, .999, rows) ** 1.0; D = np.stack([ring(s) for s in S]); r = fill(cast(c, D.reshape(-1, 3), V, tri).reshape(rows, n)); r = soft(r, 10); r[-1] = r[-1].mean(); k = np.clip((S - .15) / .85, 0, 1)[:, None]; off = .085 + .11 * np.sin(np.pi * np.clip(k, 0, 1)) ** .8
    P = c + D * (r + off)[..., None]; P += np.array(slouch) * (k ** 1.6)[..., None]; q = noise(P, 2.2, 4); P += D * (q * .035 * k)[..., None]; fold = np.sin(th * 9)[None] * .03 * np.clip((S[:, None] - .62) / .38, 0, 1) * (1 - S[:, None]) * 6; P += D * fold[..., None]
    arc = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[:, 0], axis=0), axis=1))]); u = np.linspace(0, 1, n + 1); U = np.stack(np.meshgrid(u * 9, arc / .62), -1); body = grid(P, U)
    # the folded brim: down the outside, round the lower edge, and up behind
    R0 = lambda s: (lambda Dd: (Dd, np.array([np.interp(s, S, r[:, j]) for j in range(n)])))(ring(s)); prof = [(.215, .10), (.225, .165), (.205, .205), (.15, .215), (.08, .215), (.02, .21), (-.02, .185), (-.035, .135), (-.02, .085), (.02, .06)]; rows_ = []
    for s, o in prof: Dd, rr = R0(max(s, 0)); p = c + Dd * (rr + o)[:, None]; p += -pole * max(0, -s) * 2.2; rows_.append(p)
    PB = np.stack(rows_); PB += (np.sin(th * 5 + 1) * .008)[None, :, None] * D[0][None]; arcb = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(PB[:, 0], axis=0), axis=1))]); brim = grid(PB, np.stack(np.meshgrid(u * 9, arcb / .62), -1)); return join(outward(body, c), outward(brim, c))

def round_neck(b, V, tri, h0, h1, rows, n, lean=0.0):
    """How far the neck and shoulders are from an upright axis, as a net of heights and angles."""
    a, e = b.joint('neck01____head'), b.joint('head____head'); H = np.linspace(h0, h1, rows); th = np.arange(n) / n * 2 * np.pi; d = np.stack([np.sin(th), np.zeros(n), np.cos(th)], -1); axis = lambda h: a + (e - a) * ((h - a[1]) / (e[1] - a[1]))
    r = np.stack([cast(axis(h), d, V, tri) for h in H]); return H, th, d, axis, soft(fill(r), 5)
def scarf(b, V, tri, y, n=128, m=22, seed=2):
    """Two loose loops of a knitted scarf, one lying on the other."""
    out = []
    for k, (dy, rad, thick, tall, tilt, ph) in enumerate([(-.50, .50, .27, .34, .08, .3), (-.15, .36, .22, .30, -.10, 2.9)]):
        H, th, d, axis, r = round_neck(b, V, tri, y + dy, y + dy + .01, 2, n); R = np.minimum(soft(r, 30)[0], 1.25) + rad * .55; y0 = y + dy + tilt * np.cos(th + ph) + .05 * np.sin(2 * th + ph); C = np.stack([axis(y0[i]) + d[i] * R[i] for i in range(n)]); f = np.arange(m) / m * 2 * np.pi; P = np.zeros((m, n, 3)); tw = .5 * np.sin(th + ph)
        for j in range(m):
            a = f[j] + tw; q = 1 + .13 * np.sin(3 * a + 2 * th + ph) + .07 * np.sin(5 * a - 3 * th) + .06 * noise(C * 1.0 + j * .02, 2.4, seed + k); P[j] = C + d * (np.cos(a) * thick * q)[:, None] + np.array([0, 1., 0]) * (np.sin(a) * tall * q)[:, None]
        P = np.concatenate([P, P[:1]]); u = np.linspace(0, 1, n + 1); U = np.stack(np.meshgrid(u * 11, np.linspace(0, 1, m + 1) * 3.0), -1); g = grid(P, U); N = g['n'].reshape(m + 1, n + 1, 3); s = N[0] + N[-1]; s /= np.linalg.norm(s, axis=-1)[..., None]; N[0] = N[-1] = s; g['n'] = N.reshape(-1, 3); cc = C.mean(0); test = (g['p'][: n + 1] - np.concatenate([C, C[:1]])); g = g if (test * g['n'][: n + 1]).sum() > 0 else flip(g); out.append(g)
    return join(*out)
def collar(b, V, tri, y0, y1, gap=.22, flare=.16, off=.24, n=120, rows=16, thick=.05, seed=5, droop=0.):
    """A standing collar, open at the front, that runs down on to the shoulders. y0 is its foot and y1 its edge."""
    H, th, d, axis, r = round_neck(b, V, tri, y0, y1, rows, n); th = th - np.pi; d = np.stack([np.sin(th), np.zeros(n), np.cos(th)], -1); r = np.roll(r, -n // 2, 1); r = soft(np.minimum(r, 2.3), 12); s = np.linspace(0, 1, rows)[:, None]; open_ = np.clip((np.pi - np.abs(th)), 0, None); ang = np.linspace(-np.pi + gap, np.pi - gap, n) + 0.; dd = np.stack([np.sin(ang + np.pi), np.zeros(n), np.cos(ang + np.pi)], -1)
    R = np.stack([np.interp(ang, np.linspace(-np.pi, np.pi, n, endpoint=False), r[j], period=2 * np.pi) for j in range(rows)]); R = R + off + flare * s ** 1.5 + .03 * np.sin(ang * 6)[None] * s; layers = []
    for t in (0, thick): P = np.stack([np.stack([axis(H[j] - droop * s[j, 0] * (1 + np.cos(ang[i])) * .5) for i in range(n)]) + dd * (R[j] + t)[:, None] for j in range(rows)]); P += (noise(P, 1.9, seed) * .022)[..., None] * dd[None]; layers.append(P)
    P = np.concatenate([layers[1], (layers[1][-1:] + layers[0][-1:]) / 2 + np.array([0, thick * .5, 0]), layers[0][::-1]]); arc = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[:, n // 2], axis=0), axis=1))]); U = np.stack(np.meshgrid(np.linspace(0, 5, n), arc / .9), -1); g = grid(P, U, wrap=False); mid = g['p'][: n * rows]; test = ((mid - np.stack([axis(h) for h in H]).repeat(n, 0)) * g['n'][: n * rows]).sum(); return g if test > 0 else flip(g)
def shell(V, F, off, smooth=14, amp=.02, scale=1.6, seed=7, uv=1.2):
    """A garment: a piece of the body, smoothed until it reads as cloth and moved outwards."""
    u, G = compact(V, F); P = relax(V[u], G, smooth); N = normals(P, G); N = relax(N, G, 6); N /= np.linalg.norm(N, axis=1)[:, None]; P = P + N * off; P += N * (noise(P, scale, seed) * amp)[:, None]; P, Q, _ = mh.catmull(P, G); T = np.stack([P[:, 0] * .8 + P[:, 2] * .35, P[:, 1]], -1) * uv; return mh.pack(P, T, Q, Q)

# The skin ends just inside the lips, and at the corners the two edges stand a few millimetres apart: a hole into the head.
def lips(V, F):
    """That edge as two halves, the upper one and the lower one, each from corner to corner."""
    L = np.array(max((q for q in rims(F) if abs(V[q, 0].mean()) < .1 and V[q, 2].mean() > .5), key=len)); i, j = sorted((int(V[L, 0].argmin()), int(V[L, 0].argmax()))); A, B = L[i:j + 1], np.concatenate([L[j:], L[:i + 1]]); return sorted((h[np.argsort(V[h, 0])] for h in (A, B)), key=lambda h: -V[h, 1].mean())
def seal(V, F, up, lo, k=.94):
    """Closes the lips: both halves are drawn to the line between them, and the skin round them gives way softly."""
    c = np.zeros_like(V); hold = np.ones(len(V)); at = lambda h, x: np.stack([x] + [np.interp(x, V[h, 0], V[h, a]) for a in (1, 2)], -1)
    for h in (up, lo): x = V[h, 0]; c[h] = ((at(up, x) + at(lo, x)) / 2 - V[h]) * k; hold[h] = 0
    return V + relax(c, F, 12, .5, hold)
def inside(V, up, lo, n=28):
    """What is seen when they part after all: a dark red fold, two millimetres further in."""
    x = np.linspace(V[up[0], 0], V[up[-1], 0], n); at = lambda h, dy, dz: np.stack([x, np.interp(x, V[h, 0], V[h, 1]) + dy, np.interp(x, V[h, 0], V[h, 2]) + dz], -1); a, b = at(up, .025, -.02), at(lo, -.025, -.02); return grid(np.stack([a, (a + b) / 2 - [0, 0, .02], b]), np.zeros((3, n, 2)), wrap=False)
def core(V, tri, c, n=36, rows=20):
    """The skull, a little smaller than the head. Hat and hair are hollow, and without it the sun would shine in at one side and out at the other."""
    a, e = np.arange(n) / n * 2 * np.pi, np.linspace(.02, 2.2, rows); d = np.stack([np.outer(np.sin(e), np.sin(a)), np.outer(np.cos(e), np.ones(n)), np.outer(np.sin(e), np.cos(a))], -1); r = soft(fill(cast(c, d.reshape(-1, 3), V, tri).reshape(rows, n)), 4); return outward(grid(c + d * (r * .90)[..., None], np.zeros((rows, n + 1, 2))), c)

# ---------- the two faces ----------
YOUNG = ('universal-female-young-averagemuscle-averageweight', 1)
WHO = {
    'nok': dict(t=[YOUNG, ('asian-female-young', 1), ('asian-mouth-corner-puller', .10), ('asian-eyebrows-left-inner-up', .25), ('asian-eyebrows-right-inner-up', .25)], race='asian', skin='young_asian_female', hair='long01', brow='eyebrow001', lash='eyelashes01'),
    'imani': dict(t=[YOUNG, ('african-female-young', .82), ('african-female-old', .18), ('african-mouth-corner-puller', .22)], race='african', skin='middleage_african_female', hair='afro01', brow='eyebrow010', lash='eyelashes01')}
def tone(img, who):
    a = np.asarray(img, float) / 255; g = a.mean(-1, keepdims=True); sat, mul = {'nok': (1.0, (.93, .80, .68)), 'imani': (.72, (.93, .88, .83))}[who]; return Image.fromarray((np.clip((g + (a - g) * sat) * np.array(mul), 0, 1) * 255).astype('u1'))
def up(m): return dict(m, t=np.stack([m['t'][:, 0], 1 - m['t'][:, 1]], -1))
def face(who):
    w = WHO[who]; b = mh.Body(w['t']); race = w['race']; moves = {'blink': [(f'{race}-eye-left-closure', 1), (f'{race}-eye-right-closure', 1)], 'smile': [(f'{race}-mouth-corner-puller', .55)]}; M = {k: mh.Body(w['t'] + v) for k, v in moves.items()}
    o = b.joint('head____head'); g = Glb(); y0 = b.joint('neck01____head')[1]; P = mh.PACK
    keep = [i for i, q in enumerate(b.G) if q == 'body' and all(b.V[v][1] > y0 - .3 and abs(b.V[v][0]) < 1.35 for v in b.F[i])]; F, FT = sub(b.F, b.FT, keep); G = islands(FT)
    trunk = [b.F[i] for i, q in enumerate(b.G) if q == 'body' and all(y0 - 3.2 < b.V[v][1] and abs(b.V[v][0]) < 1.9 for v in b.F[i])]; body = np.array([[f[0], f[k], f[k + 1]] for f in trunk for k in range(1, len(f) - 1)])
    red = [G_ for G_ in G if (lambda c: (c[0] < .16 and .5 < c[1] < .66) or (c[0] > .7 and c[1] < .14))(np.mean([b.T[t] for i in G_ for t in FT[i]], 0))]; drop = {i for r in red for i in r}; F, FT = sub(F, FT, [i for i in range(len(F)) if i not in drop]); u, F = compact(b.V, F); V = b.V[u]; tri = np.array([[f[0], f[k], f[k + 1]] for f in F for k in range(1, len(f) - 1)])
    brow = b.fit('eyebrows', w['brow'])[0]; yb, eye = brow[:, 1].max(), b.joint('eye.L____head'); front = np.array([0, yb + .27, V[(np.abs(V[:, 0]) < .1) & (np.abs(V[:, 1] - yb - .27) < .15), 2].max()]); back = np.array([0, eye[1] - .30, V[(np.abs(V[:, 0]) < .15) & (np.abs(V[:, 1] - eye[1] + .30) < .15), 2].min()])
    nrm = np.cross(front - back, [1, 0, 0]); nrm /= np.linalg.norm(nrm); nrm *= np.sign(nrm[1]); above = (V - front) @ nrm; send = lambda m: dict(m, p=(m['p'] - o) * .1)
    if who == 'nok': K = [i for i, f in enumerate(F) if any(above[v] < .14 for v in f)]; F, FT = sub(F, FT, K); K = [i for i, f in enumerate(F) if not all(V[v][2] < .62 and V[v][1] > eye[1] - .95 for v in f)]; F, FT = sub(F, FT, K)      # nothing is kept that the hat or the long hair covers, or it would poke through
    neck_ = b.joint('neck01____head'); K = [i for i, f in enumerate(F) if not all(V[v][1] < y0 + .42 and np.hypot(V[v][0], V[v][2] - neck_[2]) > .74 for v in f)]; F, FT = sub(F, FT, K)      # nor the shoulders, which the clothes cover
    img = tone(Image.open(next((P / 'skins' / w['skin']).glob('*.png'))).convert('RGB'), who); T, tex = atlas(b.T, FT, islands(FT), img, (1088, 1408), 1.0); S_, SF = T, FT; uu, FF = compact(V, F); rim = lips(V[uu], FF); lay = lambda B: seal(B.V[u][uu], FF, *rim); sub1 = lambda B: mh.catmull(lay(B), FF); V1, F1, _ = sub1(b); T1, FT1 = mh.catmull_uv(T, FT); base = mh.pack(V1, T1, F1, FT1); tg = {}
    for k, B in M.items(): V2 = sub1(B)[0]; m2 = mh.pack(V2, T1, F1, FT1); tg[k] = ((m2['p'] - base['p']) * .1, m2['n'] - base['n'])
    fold = inside(lay(b), *rim); part = {k: ((q['p'] - fold['p']) * .1, q['n'] - fold['n']) for k, B in M.items() for q in [inside(lay(B), *rim)]}
    skin = g.mat('skin', rough=.5, map=g.image(tex), normal=g.image(relief(tex, 6, 2.0, .012)), nscale=.55); g.node('face', g.mesh('face', send(base), skin, tg)); g.node('mouth', g.mesh('mouth', send(fold), g.mat('mouth', color=(.085, .022, .016, 1), rough=.55, two=True), part))
    E, ET, EF, EFT = b.fit('eyes', 'high-poly'); A = np.array(Image.open(P / 'eyes/materials/brown_eye.png')); h = A.shape[0]; at = lambda t: A[min(h - 1, int((1 - t[1]) * h)), min(h - 1, int(t[0] * h)), 3]; clear = [min(at(ET[t]) for t in ft) < 40 or at(np.mean([ET[t] for t in ft], 0)) < 128 for ft in EFT]
    iris = g.mat('eye', rough=.32, map=g.image(Image.fromarray(A[..., :3]).resize((512, 512), Image.LANCZOS))); wet = g.mat('cornea', color=(1, 1, 1, .1), rough=.03, alpha='BLEND')
    for s, sg in (('L', 1), ('R', -1)):
        c = b.joint(f'eye.{s}____head'); side = [np.mean([E[v][0] for v in f]) * sg > 0 for f in EF]; n = g.node(f'eye{s}', at=(c - o) * .1)
        for nm, k, m in (('ball', False, iris), ('cornea', True, wet)): q = mh.pack(E, ET, [f for f, x, y in zip(EF, clear, side) if x == k and y], [f for f, x, y in zip(EFT, clear, side) if x == k and y]); q = up(q); q['p'] = (q['p'] - c) * .1; g.node(f'{nm}{s}', g.mesh(f'{nm}{s}', q, m), parent=n)
    for nm, fold, a in (('brows', 'eyebrows', w['brow']), ('lashes', 'eyelashes', w['lash'])):
        q = up(mh.pack(*b.fit(fold, a))); t2 = {k: ((mh.pack(*B.fit(fold, a))['p'] - q['p']) * .1, np.zeros_like(q['n'])) for k, B in M.items()}; g.node(nm, g.mesh(nm, send(q), g.mat(nm, rough=.8, map=g.image(Image.open(P / fold / a / f'{a}.png')), two=True, alpha='BLEND'), t2))
    hair = Image.open(next((P / 'hair' / w['hair']).glob('*diffuse.png'))); hv = up(mh.pack(*b.fit('hair', w['hair']))); kn, ks = knit()
    if who == 'nok':
        # the hair comes out from under the hat: near the rim it is drawn in until it lies inside the wool, further down it hangs free
        hh = hat(b, V, tri, front, back); mid = hh['p'].mean(0); ex = np.array([1., 0, 0]); ez = np.cross(ex, nrm); polar = lambda q: ((q - mid) @ ex, (q - mid) @ ez, (q - front) @ nrm); hx, hz, hy = polar(hh['p']); ha = np.arctan2(hx, hz); hr = np.hypot(hx, hz); rim = np.abs(hy) < .22; at_ = np.linspace(-np.pi, np.pi, 73); reach = np.array([hr[rim & (np.abs(np.angle(np.exp(1j * (ha - q)))) < .12)].min() for q in at_])
        x, z, y = polar(hv['p']); an = np.arctan2(x, z); r = np.hypot(x, z); lim = np.interp(an, at_, reach) * .985; free = np.clip((-y - .04) / 1.1, 0, 1); lim = lim + free * free * (3 - 2 * free) * 1.6; k = np.minimum(1, lim / np.maximum(r, 1e-6)); hv['p'] = hv['p'] + (np.outer(x * (k - 1), ex) + np.outer(z * (k - 1), ez))
        tr = hv['i'].reshape(-1, 3); hv = dict(hv, i=tr[(y[tr].max(1) < .75) & (y[tr].min(1) < .20)].reshape(-1))
        head = np.array([0, (front[1] + back[1]) / 2, (front[2] + back[2]) / 2 - .06]); g.node('core', g.mesh('core', send(core(b.V, body, head)), g.mat('core', color=(.010, .007, .006, 1), rough=1, two=True)))
        wool = g.mat('wool', rough=.95, map=g.image(ks), normal=g.image(kn), nscale=.9, two=True); g.node('hat', g.mesh('hat', send(hh), wool))
        wrap = g.mat('scarf', rough=.95, map=len(g.j['textures']) - 2, normal=len(g.j['textures']) - 1, nscale=.9, two=True); g.node('scarf', g.mesh('scarf', send(scarf(b, b.V, body, y0 + .62)), wrap))
        cloth = g.mat('jacket', rough=.62, two=True); g.node('collar', g.mesh('collar', send(collar(b, b.V, body, y0 - .55, y0 + .62, gap=.62, flare=.40, off=.60)), cloth))
    else:
        cap = [i for i, f in enumerate(F) if all(above[v] > .10 or (V[v][2] < .35 and above[v] > -.02) for v in f)]; cf, _ = sub(F, FT, cap); g.node('cap', g.mesh('cap', send(shell(V, cf, .05, 3, .0)), g.mat('cap', color=(.012, .009, .008, 1), rough=1, two=True)))
        gv, gt, gf, gft = b.fit('clothes', 'spamrakuen_tbm_glasses_frames_01'); gv, gf, _ = mh.catmull(gv, gf); gt, gft = mh.catmull_uv(gt, gft); fr = mh.pack(gv, gt, gf, gft); g.node('glasses', g.mesh('glasses', send(fr), g.mat('glasses', color=(.55, .38, .17, 1), rough=.28, metal=1)))
        H, th, d, axis, r = round_neck(b, b.V, body, y0 - .75, y0 + .62, 20, 120); r = soft(np.minimum(r, 1.02), 6); PP = np.stack([np.stack([axis(h)] * 120) + d * (r[j] + .12 + .05 * np.sin(np.pi * j / 19))[:, None] for j, h in enumerate(H)]); PP = np.concatenate([PP, PP[-1:] - d * .1 + [0, .02, 0], PP[-2:-1] - d * .16]); arc = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(PP[:, 0], axis=0), axis=1))]); neck = outward(grid(PP, np.stack(np.meshgrid(np.linspace(0, 8, 121), arc / .55), -1)), axis(y0 + .3)); g.node('roll', g.mesh('roll', send(neck), g.mat('roll', rough=.95, map=g.image(ks), normal=g.image(kn), nscale=.7, two=True)))
    if who == 'nok': hm = np.array(hair); hc = Image.fromarray(hm).resize((1024, 1024), Image.LANCZOS); g.node('hair', g.mesh('hair', send(hv), g.mat('hair', rough=.62, map=g.image(hc), two=True, alpha='MASK', cut=.38)))
    # shoulders: the part of the body that a coat covers
    low = [i for i, q in enumerate(b.G) if q == 'body' and all(y0 - 3.1 < b.V[v][1] < y0 + .12 and abs(b.V[v][0]) < 2.6 for v in b.F[i])]; cf = [b.F[i] for i in low]
    if who == 'imani': cf = [f for f in cf if not all(b.V[v][2] > .3 and abs(b.V[v][0]) < .25 + (b.V[v][1] - (y0 - 3.1)) * .22 for v in f)]
    g.node('coat', g.mesh('coat', send(shell(b.V, cf, .20 if who == 'nok' else .30, 26, .045, 1.3)), g.mat('coat' if who == 'imani' else 'jacket2', rough=.8 if who == 'imani' else .62, two=True))); g.save(OUT / f'{who}.glb')

# ---------- the right hand, with bones, a knitted half-finger mitt over it, and a sleeve ----------
def hand():
    b = mh.Body([YOUNG, ('asian-female-young', 1)]); J = lambda n, e='head': b.joint(f'{n}.R____{e}'); w = J('wrist'); f = J('finger3-1') - w; f /= np.linalg.norm(f); s = J('finger2-1') - J('finger5-1'); s -= f * (s @ f); s /= np.linalg.norm(s); X, Z = -s, -f; Y = np.cross(Z, X); R = np.stack([X, Y, Z])       # fingers to -z, back of the hand up, thumb to -x
    e = J('lowerarm01'); ax = (e - w) / np.linalg.norm(e - w); L = np.linalg.norm(e - w); keep = [i for i, q in enumerate(b.G) if q == 'body' and all((b.V[v] - w) @ ax < L * .62 and b.V[v][0] * (1 if w[0] > 0 else -1) > 2.4 for v in b.F[i])]; F, FT = sub(b.F, b.FT, keep); u, F = compact(b.V, F); V = (b.V[u] - w) @ R.T
    names = ['wrist'] + [f'metacarpal{i}' for i in range(1, 5)] + [f'finger{i}-{j}' for i in range(1, 6) for j in range(1, 4)]; bones = ['arm'] + names; W = np.zeros((len(u), len(bones))); pos = {v: i for i, v in enumerate(u)}
    for k, n in enumerate(names):
        for v, q in b.W[f'{n}.R']:
            if v in pos: W[pos[v], k + 1] += q
    W[:, 0] = np.clip(1 - W[:, 1:].sum(1), 0, 1); print('thumb side', (J('finger1-3') - w) @ X, 'back of hand up', ((J('finger3-3', 'tail') - w) @ Z) * .1)
    par = {'arm': None, 'wrist': 'arm', **{f'metacarpal{i}': 'wrist' for i in range(1, 5)}}; hang = {1: 'wrist', 2: 'metacarpal1', 3: 'metacarpal2', 4: 'metacarpal3', 5: 'metacarpal4'}
    for i in range(1, 6): par[f'finger{i}-1'] = hang[i]; par[f'finger{i}-2'] = f'finger{i}-1'; par[f'finger{i}-3'] = f'finger{i}-2'
    loc = lambda p: (p - w) @ R.T; head = {n: loc(J(n)) for n in names}; tail = {n: loc(J(n, 'tail')) for n in names}; head['arm'] = loc(w + ax * L * .5); tail['arm'] = np.zeros(3); fr = {}
    for n in bones:      # each bone: -z along the bone, x across it, so that a turn about x bends the finger to the palm
        z = head[n] - tail[n]; z /= np.linalg.norm(z)
        if n.startswith('finger1'): i = 1; pl = np.cross(tail['finger1-1'] - head['finger1-1'], tail['finger1-3'] - head['finger1-2']); x = pl / np.linalg.norm(pl)
        else: x = np.array([1., 0, 0])
        x = x - z * (x @ z); x /= np.linalg.norm(x); fr[n] = np.stack([x, np.cross(z, x), z], 1)
    bend = lambda n, a: fr[n] @ np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); t = np.array([0, 0, -1.]); print('bend goes down', (bend('finger3-2', .4) @ t)[1] - (fr['finger3-2'] @ t)[1], 'thumb x axis', fr['finger1-2'][:, 0].round(2))
    V1, F1, W1 = mh.catmull(V, F, W); G = islands(FT); g = Glb()
    T, tex = atlas(b.T, FT, G, tone(Image.open(next((mh.PACK / 'skins/young_asian_female').glob('*.png'))).convert('RGB'), 'nok'), (1152, 832), 2.0)
    T1, FT1 = mh.catmull_uv(T, FT); m = mh.pack(V1, T1, F1, FT1, W1)
    def skinned(m, x): o_ = np.argsort(-x, axis=1)[:, :4]; q = np.take_along_axis(x, o_, 1); q = q / np.maximum(q.sum(1), 1e-9)[:, None]; return o_, q
    ids = {}
    for n in bones: M_ = fr[n] if par[n] is None else fr[par[n]].T @ fr[n]; at = head[n] if par[n] is None else fr[par[n]].T @ (head[n] - head[par[n]]); ids[n] = g.node(n, at=at * .1, parent=None if par[n] is None else ids[par[n]], rot=quat(M_))
    ibm = np.zeros((len(bones), 16))
    for k, n in enumerate(bones): I = np.eye(4); I[:3, :3] = fr[n].T; I[:3, 3] = -fr[n].T @ (head[n] * .1); ibm[k] = I.T.reshape(-1)
    g.j['skins'] = [dict(joints=[ids[n] for n in bones], inverseBindMatrices=g.acc(ibm, 'MAT4', None), skeleton=ids['arm'])]
    g.mat('skin', rough=.55, map=g.image(tex), normal=g.image(relief(tex, 4, 1.6, .03)), nscale=.6)
    q = dict(m, p=m['p'] * .1); g.node('hand', g.mesh('hand', q, 0, skin=skinned(m, m['x'])), skin=0)
    # the mitt: the same skin, a little wider. It ends on the first joint of each finger, in a rolled hem
    first = {n: k for k, n in enumerate(bones)}; arm = V1 @ (loc(e) / np.linalg.norm(loc(e))); past = np.full(len(V1), -1.); fingers = [[first[f'finger{i}-{j}'] for j in (1, 2, 3)] for i in range(1, 6)]
    for i in range(5): n, c = ('finger1-2', .40) if i == 0 else (f'finger{i + 1}-1', .84); a_ = tail[n] - head[n]; l_ = np.linalg.norm(a_); past = np.where(W1[:, fingers[i]].sum(1) > .5, (V1 - head[n]) @ (a_ / l_) - c * l_, past)
    P_, MF, MW = clip(V1, F1, W1, np.maximum(past, arm - 1.05)); used, MF = compact(P_, MF); P_, MW = P_[used], MW[used]; loops = rims(MF); hold = np.ones(len(P_)); hold[[v for l in loops for v in l]] = 0; P_ = relax(P_, MF, 3, .35, hold); N = normals(P_, MF); N = relax(N, MF, 3); N /= np.linalg.norm(N, axis=1)[:, None]; P_ = P_ + N * .052
    # each finger is a tube of its own, picked up from the palm, as gloves are knitted: three millimetres to a stitch
    part = np.stack([MW[:, q].sum(1) for q in fingers], 1); part = np.concatenate([1 - part.sum(1, keepdims=True), part], 1); palm = part[:, 0] > .8; mid = np.array([P_[palm, 0].mean(), P_[palm, 1].mean(), 0]); at = {}; T_, FT_ = [], []
    def turn(v, k): o_, X_, Y_, r_ = (mid, np.array([1., 0, 0]), np.array([0, 1., 0]), .36) if k == 0 else (head[f'finger{k}-1'], fr[f'finger{k}-1'][:, 0], fr[f'finger{k}-1'][:, 1], .12 if k == 1 else .10); d_ = P_[v] - o_; Z_ = np.cross(X_, Y_); return np.arctan2(d_ @ X_, d_ @ Y_), r_, d_ @ Z_
    for q in MF:
        k = int(part[q].mean(0).argmax()); c = [turn(v, k) for v in q]; wide = max(a[0] for a in c) - min(a[0] for a in c) > np.pi; row = []
        for v, (a, r_, z_) in zip(q, c):
            key = (v, k, wide and a < 0)
            if key not in at: at[key] = len(T_); T_.append(((a + (2 * np.pi if key[2] else 0)) * r_ / .48, z_ / .48))
            row.append(at[key])
        FT_.append(row)
    mt = mh.pack(P_, np.array(T_), MF, FT_, MW); bits = [mt]
    for l in loops:      # the hem: a soft roll round every opening but the one inside the sleeve
        if arm.max() and (P_[l] @ (loc(e) / np.linalg.norm(loc(e)))).mean() > .7: continue
        c = P_[l]; c = np.concatenate([c, c[:1]]); n_ = N[l]; n_ = np.concatenate([n_, n_[:1]]); w_ = MW[l]; w_ = np.concatenate([w_, w_[:1]]); go = np.roll(c[:-1], -1, 0) - np.roll(c[:-1], 1, 0); go = np.concatenate([go, go[:1]]); go /= np.linalg.norm(go, axis=1)[:, None]; b_ = np.cross(n_, go); b_ /= np.linalg.norm(b_, axis=1)[:, None]; run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]); th = np.linspace(0, 2 * np.pi, 11); ring = np.stack([n_ * np.cos(a) + b_ * np.sin(a) for a in th]); pts = (c - n_ * .012)[None] + ring * .030; h_ = grid(pts, np.stack(np.meshgrid(run / .48, th * .030 / .48), -1), wrap=False); mid_ = (c[:-1]).mean(0); h_ = dict(h_, n=ring.reshape(-1, 3), x=np.tile(w_, (len(th), 1))); tri_ = h_['i'].reshape(-1, 3); face_ = np.cross(h_['p'][tri_[:, 1]] - h_['p'][tri_[:, 0]], h_['p'][tri_[:, 2]] - h_['p'][tri_[:, 0]]); h_['i'] = (tri_ if (face_ * h_['n'][tri_[:, 0]]).sum() > 0 else tri_[:, ::-1]).reshape(-1); bits.append(h_)
    o_, off = {q: [] for q in 'pntxi'}, 0
    for h_ in bits:
        for q in 'pntx': o_[q].append(h_[q])
        o_['i'].append(h_['i'] + off); off += len(h_['p'])
    mt = {q: np.concatenate(v) for q, v in o_.items()}; print('mitt', len(loops), 'openings', [len(l) for l in loops]); kn, ks = knit(); g.mat('mitt', rough=.95, map=g.image(ks), normal=g.image(kn), nscale=.9, two=True); g.node('mitt', g.mesh('mitt', dict(mt, p=mt['p'] * .1), 1, skin=skinned(mt, mt['x'])), skin=0)
    # the glove: thin rubber, and a rolled edge at the wrist
    gl = arm < 1.25; gf = [i for i, f_ in enumerate(F1) if all(gl[v] for v in f_)]; uv_, GF = compact(V1, [F1[i] for i in gf]); GV = relax(V1[uv_], GF, 2, .5); N = normals(GV, GF); rim = set(v for l in rims(GF) for v in l); GP = GV + N * np.array([.10 if v in rim else .035 for v in range(len(GV))])[:, None] + N * (noise(GV, 9, 3) * .012)[:, None]; gm = mh.pack(GP, np.stack([GP[:, 0], GP[:, 2]], -1), GF, GF, W1[uv_]); g.mat('glove', color=(.12, .32, .5, 1), rough=.42, two=True); g.node('glove', g.mesh('glove', dict(gm, p=gm['p'] * .1), 2, skin=skinned(gm, gm['x'])), skin=0); g.save(OUT / 'hand.glb')
def quat(M):
    t = np.trace(M)
    if t > 0: s = np.sqrt(t + 1) * 2; q = [(M[2, 1] - M[1, 2]) / s, (M[0, 2] - M[2, 0]) / s, (M[1, 0] - M[0, 1]) / s, .25 * s]
    else:
        i = int(np.argmax(np.diag(M))); j, k = (i + 1) % 3, (i + 2) % 3; s = np.sqrt(1 + M[i, i] - M[j, j] - M[k, k]) * 2; q = [0, 0, 0, (M[k, j] - M[j, k]) / s]; q[i] = .25 * s; q[j] = (M[j, i] + M[i, j]) / s; q[k] = (M[k, i] + M[i, k]) / s
    return np.array(q) / np.linalg.norm(q)

if __name__ == '__main__':
    mh.sources(pathlib.Path(sys.argv[1])); OUT.mkdir(parents=True, exist_ok=True)
    for what in sys.argv[2:] or ['nok', 'imani', 'hand']: hand() if what == 'hand' else face(what)
