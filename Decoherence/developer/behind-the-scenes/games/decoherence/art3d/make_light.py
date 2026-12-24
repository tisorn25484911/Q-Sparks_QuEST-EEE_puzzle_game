"""Works out the light of the laboratory and writes it into assets/textures/light-*.webp.   python3 make_light.py [paths=1500]
Needs `npm install` in this folder, Playwright and Chrome. Run it again whenever something in the room is moved, added or repainted, then build the page.
With 1500 paths for every point it takes about five minutes; 100 are enough for a first look."""
import base64, io, json, pathlib, subprocess, sys, tempfile, time
from PIL import Image
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent; OUT = HERE.parent / 'assets/textures'; PATHS = int(sys.argv[1]) if len(sys.argv) > 1 else 1500

def art():
    enc = lambda d, e: {f.stem: base64.b64encode(f.read_bytes()).decode() for f in sorted((HERE.parent / 'assets' / d).glob('*' + e)) if not f.stem.startswith('light-')}
    return 'const ART_FILES = ' + json.dumps({'models': enc('models', '.glb'), 'textures': enc('textures', '.webp')}) + ';'

with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
    js = pathlib.Path(tmp) / 'trace.js'; subprocess.run([str(HERE / 'node_modules/.bin/esbuild'), str(HERE / 'light/trace.js'), '--bundle', '--minify', '--format=iife', '--log-level=error', f'--outfile={js}'], check=True)
    b = p.chromium.launch(channel='chrome', args=['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist']); pg = b.new_page(); log = []; pg.on('console', lambda m: m.type in ('error', 'warning') and log.append(m.text[:1500])); pg.on('pageerror', lambda e: log.append('PAGE ' + str(e)[:1500])); pg.set_default_timeout(120000)
    pg.set_content('<html><body></body></html>'); pg.add_script_tag(content=art()); pg.add_script_tag(path=str(js)); t = time.time()
    try:
        print(pg.evaluate('TRACE.ready()'), flush=True); n = 0
        while n < PATHS: k = min(20, PATHS - n); r = pg.evaluate(f'TRACE.go({k})'); n = r['n']; (n % 200 == 0 or n == PATHS) and print(f"{n} paths, {r['ms']} ms each, {time.time() - t:.0f} s", flush=True)
        for k, v in pg.evaluate('TRACE.read()').items():
            i = Image.open(io.BytesIO(base64.b64decode(v['png'].split(',')[1]))).convert('L'); f = OUT / f'light-{k}.webp'; i.save(f, quality=90, method=6); print(k, v['stats'], f'{f.stat().st_size // 1024} KB')
    finally: print('\n'.join(dict.fromkeys(log)) or 'no messages'); b.close()
