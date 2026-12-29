"""Fetches the furniture and the photographed surfaces that the 3D picture uses. All of them are CC0. README.md lists every piece and its maker.

    python3 models/fetch.py work-folder        The folder should be outside the repository

Python only. What is already there is not fetched again. pack.mjs then makes the small files in ../assets.
"""
import concurrent.futures as cf, json, pathlib, sys, urllib.request

MODELS = '''vintage_cabinet_01 street_lamp_02 large_iron_gate street_lamp_01 painted_wooden_chair_01 wooden_stool_01 Rockingchair_01 vintage_microscope
    hand_plane_no4 vintage_hand_drill handsaw_wood cross_pein_hammer round_spectacles wooden_crate_01 vintage_wooden_drawer_01 wooden_bookshelf_worn'''.split()
SURFACES = '''wooden_panels wood_table_worn wood_table_001 dark_wooden_planks beige_wall_001 rough_linen cobblestone_01 red_brick_03 granite_tile roof_slates_03'''.split()


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'asset-check/1.0'}), timeout=180).read()


def save(path, url):
    if path.exists():
        return
    data = get(url)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)


def model(name, out):
    g = json.loads(get(f'https://api.polyhaven.com/files/{name}'))['gltf']['1k']['gltf']
    save(out / f'{name}_1k.gltf', g['url'])
    for part, v in g['include'].items():
        assert '..' not in part and not part.startswith('/')
        save(out / part, v['url'])


def surface(name, out):
    f = json.loads(get(f'https://api.polyhaven.com/files/{name}'))
    for m in ('Diffuse', 'nor_gl'):
        save(out / f'{m}.jpg', f[m]['1k']['jpg']['url'])


def main(work):
    with cf.ThreadPoolExecutor(6) as pool:
        jobs = [pool.submit(model, n, work / 'models' / n) for n in MODELS] + [pool.submit(surface, n, work / 'surfaces' / n) for n in SURFACES]
        for j in cf.as_completed(jobs):
            j.result()
    print(f'{sum(f.stat().st_size for f in work.rglob("*") if f.is_file()) / 1e6:.0f} MB in {work}')


if __name__ == '__main__':
    main(pathlib.Path(sys.argv[1]))
