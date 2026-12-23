"""MakeHuman's parts (CC0) as arrays: the base mesh and its shapes, the eyes, lashes, brows and hair that fit it, and its bones. Used by people.py. One unit is ten centimetres."""
import json, pathlib, re
import numpy as np
BASE = PACK = pathlib.Path('.')
def sources(work):
    global BASE, PACK
    BASE, PACK = work / 'makehuman/base', work / 'makehuman/pack'

def obj(path):
    V, T, F, FT, G, g = [], [], [], [], [], 'none'
    for l in open(path, encoding='utf-8', errors='replace'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': V.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': T.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': g = p[1] if len(p) > 1 else 'none'
        elif p[0] == 'f':
            q = [x.split('/') for x in p[1:]]; F.append([int(x[0]) - 1 for x in q]); FT.append([int(x[1]) - 1 if len(x) > 1 and x[1] else 0 for x in q]); G.append(g)
    return np.array(V), np.array(T) if T else np.zeros((1, 2)), F, FT, np.array(G)

class Body:
    def __init__(s, targets):
        s.V, s.T, s.F, s.FT, s.G = obj(BASE / 'base.obj'); s.V = s.V.copy()
        for name, w in targets:
            for l in open(BASE / 'targets' / f'{name}.target'):
                p = l.split()
                if len(p) == 4 and p[0][0].isdigit(): s.V[int(p[0])] += w * np.array([float(x) for x in p[1:]])
        s.skel = json.load(open(BASE / 'default.mhskel')); s.W = json.load(open(BASE / 'default_weights.mhw'))['weights']
    def joint(s, name): return s.V[s.skel['joints'][name]].mean(0)
    def fit(s, folder, name):
        """A piece made for the base mesh, put where this body needs it."""
        d = PACK / folder / name; V, T, F, FT, _ = obj(next(d.glob('*.obj'))); sc = np.ones(3); rows, on = [], False
        for l in open(next(d.glob('*.mhclo')), encoding='utf-8', errors='replace'):
            p = l.split()
            if not p or p[0] == '#': continue
            if p[0] in ('x_scale', 'y_scale', 'z_scale'): i = 'xyz'.index(p[0][0]); sc[i] = abs(s.V[int(p[1])][i] - s.V[int(p[2])][i]) / float(p[3])
            elif p[0] in ('verts',): on = True
            elif on and re.match(r'^-?\d', p[0]): rows.append([float(x) for x in p])
            elif p[0].startswith('delete'): on = False
        out = np.zeros_like(V)
        for i, r in enumerate(rows[:len(V)]):
            out[i] = s.V[int(r[0])] if len(r) < 9 else sum(r[3 + k] * s.V[int(r[k])] for k in range(3)) + np.array(r[6:9]) * sc
        return out, T, F, FT

def catmull(V, F, extra=None):
    """One Catmull-Clark step on a polygon mesh. extra: rows of per-vertex values carried along (weights). Returns V, quads, extra."""
    n = len(V); A = np.hstack([V, extra]) if extra is not None else V; fp = np.array([A[f].mean(0) for f in F]); E, ef = {}, {}
    for i, f in enumerate(F):
        for a, b in zip(f, f[1:] + f[:1]): k = (min(a, b), max(a, b)); E.setdefault(k, len(E)); ef.setdefault(k, []).append(i)
    ek = np.array(list(E)); mid = (A[ek[:, 0]] + A[ek[:, 1]]) / 2; ep = mid.copy(); border = np.zeros(len(ek), bool)
    for k, i in E.items():
        fs = ef[k]
        if len(fs) == 2: ep[i] = (mid[i] * 2 + fp[fs[0]] + fp[fs[1]]) / 4
        else: border[i] = True
    Fs = np.zeros_like(A); Rs = np.zeros_like(A); cnt = np.zeros(n); ec = np.zeros(n); bs = np.zeros_like(A); bc = np.zeros(n)
    for i, f in enumerate(F):
        for v in f: Fs[v] += fp[i]; cnt[v] += 1
    np.add.at(Rs, ek[:, 0], mid); np.add.at(Rs, ek[:, 1], mid); np.add.at(ec, ek[:, 0], 1); np.add.at(ec, ek[:, 1], 1)
    b = ek[border]; np.add.at(bs, b[:, 0], mid[border]); np.add.at(bs, b[:, 1], mid[border]); np.add.at(bc, b[:, 0], 1); np.add.at(bc, b[:, 1], 1)
    c = np.maximum(cnt, 1)[:, None]; m = np.maximum(ec, 1)[:, None]; new = (Fs / c + 2 * Rs / m + (c - 3) * A) / c; on = bc > 0; new[on] = (A[on] * 2 + bs[on]) / (2 + bc[on])[:, None]; new[cnt == 0] = A[cnt == 0]
    out = np.vstack([new, ep, fp]); Q = []
    for i, f in enumerate(F):
        k = len(f)
        for j in range(k): a, p, q = f[j], f[(j + 1) % k], f[j - 1]; Q.append([a, n + E[(min(a, p), max(a, p))], n + len(ek) + i, n + E[(min(a, q), max(a, q))]])
    return (out[:, :3], Q, out[:, 3:] if extra is not None else None)

def catmull_uv(T, FT):
    """The same step for texture places: straight halves, so seams stay where they are."""
    n = len(T); fp = np.array([T[f].mean(0) for f in FT]); E = {}
    for f in FT:
        for a, b in zip(f, f[1:] + f[:1]): E.setdefault((min(a, b), max(a, b)), len(E))
    ek = np.array(list(E)); ep = (T[ek[:, 0]] + T[ek[:, 1]]) / 2; Q = []
    for i, f in enumerate(FT):
        k = len(f)
        for j in range(k): a, p, q = f[j], f[(j + 1) % k], f[j - 1]; Q.append([a, n + E[(min(a, p), max(a, p))], n + len(ek) + i, n + E[(min(a, q), max(a, q))]])
    return np.vstack([T, ep, fp]), Q

def pack(V, T, F, FT, extra=None):
    """Polygons with separate texture corners as one indexed triangle list with smooth normals."""
    tri, tt = [], []
    for f, t in zip(F, FT):
        for k in range(1, len(f) - 1): tri.append([f[0], f[k], f[k + 1]]); tt.append([t[0], t[k], t[k + 1]])
    tri, tt = np.array(tri), np.array(tt); N = np.zeros_like(V); a, b, c = V[tri[:, 0]], V[tri[:, 1]], V[tri[:, 2]]; fn = np.cross(b - a, c - a)
    for k in range(3): np.add.at(N, tri[:, k], fn)
    N /= np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]; key = tri.reshape(-1).astype(np.int64) * (len(T) + 1) + tt.reshape(-1); u, idx = np.unique(key, return_inverse=True); vi, ti = u // (len(T) + 1), u % (len(T) + 1)
    return dict(p=V[vi], n=N[vi], t=T[ti], i=idx.reshape(-1), v=vi, x=None if extra is None else extra[vi])
