"""The two pairs of hands in the opening film, from MakeHuman's base mesh, shapes, bones and skins (all CC0).
    python3 make_hands.py <work folder>       fetches what it needs into the folder (about 20 MB) and writes hands.json and two small skins
Needs NumPy and Pillow. Only the cage of a right hand and its lower arm is kept. hands.js makes it fine and lays on wrinkles, veins and nails."""
import io, json, pathlib, re, sys, urllib.request, zipfile
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = pathlib.Path(__file__).resolve().parent
MESH = 'https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/'
SKINS = 'https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip'

# who: shapes of the body that are mixed, the skin, and how long the hand is from the wrist to the tip of the middle finger, in centimetres
WHO = {
    'theo': ([('caucasian-male-old', .62), ('caucasian-male-young', .38), ('r-hand-fingers-diameter-incr', .25)], 'old_caucasian_male', 19.2),
    'caretaker': ([('caucasian-female-old', .5), ('caucasian-female-young', .5)], 'middleage_caucasian_female', 17.4),
}
NAMES = ['wrist'] + [f'metacarpal{i}' for i in range(1, 5)] + [f'finger{i}-{j}' for i in range(1, 6) for j in range(1, 4)]
HANG = {1: 'wrist', 2: 'metacarpal1', 3: 'metacarpal2', 4: 'metacarpal3', 5: 'metacarpal4'}
BONES = ['arm'] + NAMES
PARENT = {'arm': None, 'wrist': 'arm', **{f'metacarpal{i}': 'wrist' for i in range(1, 5)}}
for i in range(1, 6): PARENT.update({f'finger{i}-1': HANG[i], f'finger{i}-2': f'finger{i}-1', f'finger{i}-3': f'finger{i}-2'})
unit = lambda v: v / np.linalg.norm(v)
ask = lambda url, **more: urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'make-hands/1.0', **more}), timeout=120)


class Far(io.RawIOBase):
    """A file on a server that is read piece by piece, so that two skins can be taken out of the large pack."""
    def __init__(s, url): s.url, s.at, s.kept = url, 0, {}; s.long = int(ask(url, Range='bytes=0-0').headers['Content-Range'].split('/')[1])
    def seekable(s): return True
    def readable(s): return True
    def tell(s): return s.at
    def seek(s, o, w=0): s.at = (0, s.at, s.long)[w] + o; return s.at
    def read(s, n=-1):
        n, out, B = min(s.long - s.at, n if n >= 0 else s.long), b'', 1 << 20
        while n > 0:
            k = s.at // B
            if k not in s.kept: s.kept[k] = ask(s.url, Range=f'bytes={k * B}-{min(s.long, (k + 1) * B) - 1}').read()
            b = s.kept[k][s.at - k * B:][:n]; out += b; s.at += len(b); n -= len(b)
        return out


def fetch(work):
    """What is not in the folder yet: the mesh, its bones, the shapes and the two skins."""
    want = {'3dobjs/base.obj', 'rigs/default.mhskel', 'rigs/default_weights.mhw'} | {f"targets/{'macrodetails' if n.startswith('caucasian') else 'armslegs'}/{n}.target" for w in WHO.values() for n, _ in w[0]}
    for f in sorted(want):
        p = work / pathlib.Path(f).name
        if not p.exists(): p.write_bytes(ask(MESH + f).read())
    if any(not (work / f'{w[1]}.png').exists() for w in WHO.values()):
        z = zipfile.ZipFile(Far(SKINS))
        for _, skin, _ in WHO.values(): (work / f'{skin}.png').write_bytes(z.read(next(n for n in z.namelist() if n.startswith(f'skins/{skin}/') and n.endswith('.png'))))


class Body:
    """The mesh with its shapes laid on, its groups and its bones. One unit is ten centimetres."""
    def __init__(s, work, shapes):
        V, T, s.F, s.FT, G, g = [], [], [], [], [], 'none'
        for l in open(work / 'base.obj', encoding='utf-8'):
            p = l.split()
            if not p: continue
            if p[0] == 'v': V.append([float(x) for x in p[1:4]])
            elif p[0] == 'vt': T.append([float(x) for x in p[1:3]])
            elif p[0] == 'g': g = p[1]
            elif p[0] == 'f': q = [x.split('/') for x in p[1:]]; s.F.append([int(x[0]) - 1 for x in q]); s.FT.append([int(x[1]) - 1 for x in q]); G.append(g)
        s.V, s.T, s.G = np.array(V), np.array(T), np.array(G)
        for name, w in shapes:
            for l in open(work / f'{name}.target', encoding='utf-8'):
                p = l.split()
                if len(p) == 4 and p[0].isdigit(): s.V[int(p[0])] += w * np.array([float(x) for x in p[1:]])
        s.skel = json.loads((work / 'default.mhskel').read_text()); s.W = json.loads((work / 'default_weights.mhw').read_text())['weights']
    def joint(s, name): return s.V[s.skel['joints'][name]].mean(0)


def quat(M):
    t = np.trace(M)
    if t > 0: s = np.sqrt(t + 1) * 2; q = [(M[2, 1] - M[1, 2]) / s, (M[0, 2] - M[2, 0]) / s, (M[1, 0] - M[0, 1]) / s, .25 * s]
    else:
        i = int(np.argmax(np.diag(M))); j, k = (i + 1) % 3, (i + 2) % 3; s = np.sqrt(1 + M[i, i] - M[j, j] - M[k, k]) * 2; q = [0, 0, 0, (M[k, j] - M[j, k]) / s]; q[i] = .25 * s; q[j] = (M[j, i] + M[i, j]) / s; q[k] = (M[k, i] + M[i, k]) / s
    return unit(np.array(q))


def one(work, who):
    shapes, skin, long = WHO[who]
    b = Body(work, shapes); J = lambda n, e='head': b.joint(f'{n}.R____{e}'); w = J('wrist')
    # the hand lies with its fingers to -z, its back up and its thumb to -x
    f = unit(J('finger3-1') - w); s = J('finger2-1') - J('finger5-1'); s = unit(s - f * (s @ f)); X, Z = -s, -f; Y = np.cross(Z, X); R = np.stack([X, Y, Z])
    k = long / 100 / np.linalg.norm(J('finger3-3', 'tail') - w); loc = lambda p: (p - w) @ R.T * k
    e = J('lowerarm01'); ax = unit(e - w); L = np.linalg.norm(e - w); side = 1 if w[0] > 0 else -1
    keep = [i for i, g in enumerate(b.G) if g == 'body' and all((b.V[v] - w) @ ax < L * .62 and b.V[v][0] * side > 2.4 for v in b.F[i])]
    used = sorted({v for i in keep for v in b.F[i]}); at = {v: n for n, v in enumerate(used)}
    corners = sorted({t for i in keep for t in b.FT[i]}); tat = {t: n for n, t in enumerate(corners)}
    V = loc(b.V[used]); F = [[at[v] for v in b.F[i]] for i in keep]; FT = [[tat[t] for t in b.FT[i]] for i in keep]; UV = b.T[corners]
    W = np.zeros((len(used), len(BONES)))
    for n, name in enumerate(NAMES):
        for v, q in b.W[f'{name}.R']:
            if v in at: W[at[v], n + 1] += q
    W[:, 0] = np.clip(1 - W[:, 1:].sum(1), 0, 1)
    head = {n: loc(J(n)) for n in NAMES}; tail = {n: loc(J(n, 'tail')) for n in NAMES}; head['arm'] = loc(w + ax * L * .5); tail['arm'] = np.zeros(3); fr = {}
    tip, last = tail['finger1-3'], unit(tail['finger1-3'] - head['finger1-3']); up = []
    for q in F:      # which way the nail of the thumb looks: the faces near its end that look away from the other fingers
        P = V[q]; m = np.cross(P[2] - P[0], P[3] - P[1]); a = np.linalg.norm(m); m = m / a
        if np.linalg.norm(P.mean(0) - tip) < .012 * long / 17.5 and m @ np.array([-.97, .1, .22]) > .85: up.append(m * a)
    nail_up = unit(sum(up))
    for n in BONES:      # each bone: -z along the bone, x across it, so that a turn about x bends the finger to the palm
        z = unit(head[n] - tail[n]); x = np.array([1., 0, 0])
        if n.startswith('finger1'): x = np.cross(nail_up, z)      # the thumb bends the other way from its nail
        x = unit(x - z * (x @ z)); fr[n] = np.stack([x, np.cross(z, x), z], 1)
    bones = []
    for n in BONES:
        p = PARENT[n]; M = fr[n] if p is None else fr[p].T @ fr[n]; o = head[n] if p is None else fr[p].T @ (head[n] - head[p])
        bones.append([n, -1 if p is None else BONES.index(p), *[round(float(q), 6) for q in o], *[round(float(q), 6) for q in quat(M)], round(float(np.linalg.norm(tail[n] - head[n])), 6)])
    # the nails: the few large faces that look up at the end of each finger
    nail = set()
    for i in range(1, 6):
        n = f'finger{i}-3'; l = np.linalg.norm(tail[n] - head[n])
        for q in F:
            P = (V[q] - head[n]) @ fr[n]; c = P.mean(0); a = np.linalg.norm(np.cross(P[2] - P[0], P[3] - P[1])) / 2; up = np.cross(P[2] - P[0], P[3] - P[1])[1] / (2 * a)
            if -c[2] > .35 * l and -c[2] < 1.15 * l and abs(c[0]) < .008 and abs(up) > .7 and c[1] > 0 and a > 1.15e-5 * (long / 17.5) ** 2: nail.update(q)
    print(who, len(V), 'corners', len(F), 'faces', len(nail), 'corners of nails, size of the hand', V.min(0).round(3), V.max(0).round(3))
    return dict(V=V, F=F, FT=FT, UV=UV, W=W, bones=bones, nail=sorted(nail), skin=skin)


def main(work):
    work.mkdir(parents=True, exist_ok=True); fetch(work); got = {w: one(work, w) for w in WHO}; a, b = got.values()
    assert a['F'] == b['F'] and a['FT'] == b['FT'] and np.allclose(a['UV'], b['UV']) and np.allclose(a['W'], b['W'])
    # the piece of the skin that belongs to the hand itself: the largest one that hangs together
    root = list(range(len(a['UV'])))
    def find(t):
        while root[t] != t: root[t] = root[root[t]]; t = root[t]
        return t
    for q in a['FT']:
        for t in q[1:]: root[find(t)] = find(q[0])
    each = np.array([find(t) for t in range(len(root))]); U = a['UV'][each == np.bincount(each).argmax()]; lo, hi = U.min(0) - .004, U.max(0) + .004
    print('place of the hand on the skin', lo.round(4), hi.round(4))
    order = np.argsort(-a['W'], 1)[:, :4]; q = np.take_along_axis(a['W'], order, 1); q /= q.sum(1, keepdims=True)
    uv = (a['UV'] - lo) / (hi - lo)
    out = dict(faces=[v for f in a['F'] for v in f], corners=[t for f in a['FT'] for t in f], uv=[int(round(v)) for v in np.clip(uv, -9, 9).reshape(-1) * 10000],
               joints=order.reshape(-1).tolist(), weights=[int(round(v)) for v in q.reshape(-1) * 255], who={})
    for w, g in got.items():
        out['who'][w] = dict(at=[int(round(v)) for v in g['V'].reshape(-1) * 1e5], bones=g['bones'], nail=g['nail'])
        im = Image.open(work / f"{g['skin']}.png").convert('RGB'); s = im.width
        im = im.crop((round(lo[0] * s), round((1 - hi[1]) * s), round(hi[0] * s), round((1 - lo[1]) * s))); q = 4
        # whatever lies beside the hand is painted over with the mean colour of the skin
        m = Image.new('L', (im.width * q, im.height * q)); d = ImageDraw.Draw(m)
        for c in g['FT']: d.polygon([(uv[t, 0] * m.width, (1 - uv[t, 1]) * m.height) for t in c], fill=255)
        m = m.resize(im.size, Image.LANCZOS).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(2)); a = np.asarray(im, float); k = np.asarray(m, float)[..., None] / 255; tone = (a * k).sum((0, 1)) / k.sum()
        Image.fromarray(np.uint8(a * k + tone * (1 - k))).save(HERE / f'skin-{w}.webp', quality=92, method=6); out['who'][w]['tone'] = [int(round(v)) for v in tone]
    (HERE / 'hands.json').write_text(json.dumps(out, separators=(',', ':')))
    for f in ['hands.json', *[f'skin-{w}.webp' for w in WHO]]: print(f, (HERE / f).stat().st_size)


if __name__ == '__main__': main(pathlib.Path(sys.argv[1]))
