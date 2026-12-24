"""Fetches the models, photographed surfaces, sky and MakeHuman parts that the 3D room is made from. All are CC0; README.md lists them.
    python3 models/fetch.py work-folder        about 110 MB. The folder should be outside the repository
Python only. What is already there is not fetched again."""
import concurrent.futures as cf, io, json, pathlib, re, sys, urllib.request, zipfile

MODELS = 'potted_plant_04 stationery_supplies office_notepads binder_notebook medical_box lifebuoy ocean_buoy'.split()
SURFACES = 'scuffed_cement painted_concrete_02'.split()
SHAPES_BM = 'office_chair coffee_cup computer_headphones_01'.split()
SKY = 'belfast_sunset_puresky'
MH = 'https://raw.githubusercontent.com/makehumancommunity/makehuman/master'; PACKS = 'https://files.makehumancommunity.org/asset_packs'
BASE = ['makehuman/data/3dobjs/base.obj', 'makehuman/data/rigs/default.mhskel', 'makehuman/data/rigs/default_weights.mhw', 'LICENSE.md']
SHAPES = ['macrodetails/universal-female-young-averagemuscle-averageweight', 'macrodetails/asian-female-young', 'macrodetails/african-female-young', 'macrodetails/african-female-old']
MOVES = {'asian': ['eye-left-closure', 'eye-right-closure', 'mouth-corner-puller', 'eyebrows-left-inner-up', 'eyebrows-right-inner-up'], 'african': ['eye-left-closure', 'eye-right-closure', 'mouth-corner-puller']}
WORN = [('makehuman_system_assets/makehuman_system_assets_cc0.zip', 'pack', r'^(skins/(young_asian_female|middleage_african_female)|eyes/(high-poly|materials/brown)|eyelashes/eyelashes01|eyebrows/eyebrow0(01|10)|hair/(long01|afro01))'),
        ('glasses01/glasses01_cc0.zip', 'pack', r'^clothes/spamrakuen_tbm_glasses_frames_01/')]


def get(url, part=None, head=False):
    h = {'User-Agent': 'asset-check/1.0', **({'Range': 'bytes=%d-%d' % part} if part else {})}
    r = urllib.request.urlopen(urllib.request.Request(url, headers=h, method='HEAD' if head else 'GET'), timeout=120); return int(r.headers['Content-Length']) if head else r.read()


def save(path, url):
    if path.exists(): return
    data = get(url); path.parent.mkdir(parents=True, exist_ok=True); path.write_bytes(data)


def haven(kind, name, out):   # one asset from Poly Haven, in a folder of its own
    f = json.loads(get(f'https://api.polyhaven.com/files/{name}'))
    if kind == 'sky': save(out / f'{name}.hdr', f['hdri']['8k']['hdr']['url'])
    elif kind == 'surface': [save(out / f'{m}.jpg', f[m]['1k']['jpg']['url']) for m in ('Diffuse', 'nor_gl')]
    else:
        g = f['gltf']['1k']['gltf']; save(out / f'{name}_1k.gltf', g['url'])
        for k, v in g['include'].items(): assert '..' not in k and not k.startswith('/'); save(out / k, v['url'])
    return name


def basemesh(name, out):   # one bare shape from The Base Mesh. Its page names a zip, and the zip holds one .glb
    if (out / f'{name}.glb').exists(): return
    page = get(f'https://www.thebasemesh.com/asset/{name.replace("_", "-")}').decode(errors='ignore'); z = re.search(r'https:\\?/\\?/www\.thebasemesh\.com\\?/_files\\?/archives\\?/[\w\.\?=\-]+', page)
    pack = zipfile.ZipFile(io.BytesIO(get(z[0].replace('\\', '')))); part = [i for i in pack.namelist() if i.lower().endswith('.glb') and not i.startswith('__MACOSX')][0]; out.mkdir(parents=True, exist_ok=True); (out / f'{name}.glb').write_bytes(pack.read(part)); return name


class Web(io.RawIOBase):   # a zip on the web, of which only the parts that are needed are read
    def __init__(s, url): s.url, s.at, s.n, s.kept = url, 0, get(url, head=True), {}
    def seekable(s): return True
    def readable(s): return True
    def tell(s): return s.at
    def seek(s, o, w=0): s.at = (0, s.at, s.n)[w] + o; return s.at
    def read(s, n=-1):
        n = min(s.n - s.at, n if n >= 0 else s.n); out = b''; B = 1 << 20
        while n > 0:
            k = s.at // B
            if k not in s.kept: s.kept[k] = get(s.url, (k * B, min(s.n, (k + 1) * B) - 1))
            b = s.kept[k][s.at - k * B:][:n]; out += b; s.at += len(b); n -= len(b)
        return out


def worn(zip_, folder, wanted, out):
    z = zipfile.ZipFile(Web(f'{PACKS}/{zip_}')); root = (out / folder).resolve()
    for i in z.infolist():
        f = (root / i.filename).resolve()
        if i.is_dir() or not re.search(wanted, i.filename) or f.exists(): continue
        assert root in f.parents; f.parent.mkdir(parents=True, exist_ok=True); f.write_bytes(z.read(i))
    return zip_


def main(work):
    H, P = work / 'haven', work / 'makehuman'; jobs = [(haven, 'model', n, H / 'models' / n) for n in MODELS] + [(haven, 'surface', n, H / 'surfaces' / n) for n in SURFACES] + [(haven, 'sky', SKY, H / 'sky')] + [(basemesh, n, work / 'basemesh') for n in SHAPES_BM]
    jobs += [(save, P / 'base' / pathlib.Path(f).name, f'{MH}/{f}') for f in BASE] + [(save, P / 'base/targets' / f'{pathlib.Path(f).name}.target', f'{MH}/makehuman/data/targets/{f}.target') for f in SHAPES]
    jobs += [(save, P / 'base/targets' / f'{race}-{m}.target', f'{MH}/makehuman/data/targets/expression/units/{race}/{m}.target') for race, ms in MOVES.items() for m in ms] + [(worn, *w, P) for w in WORN]
    with cf.ThreadPoolExecutor(8) as ex:
        for f in cf.as_completed([ex.submit(*j) for j in jobs]): f.result()
    print(f'{sum(f.stat().st_size for f in work.rglob("*") if f.is_file()) / 1e6:.0f} MB in {work}')


if __name__ == '__main__': main(pathlib.Path(sys.argv[1]))
