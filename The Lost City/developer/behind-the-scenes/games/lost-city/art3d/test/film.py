# Film a scene frame by frame from its canvas, with the draw loop stopped.
#   python3 film.py lab|finale|orbit <t0> <t1> <fps> <w> <h> <outdir> [extra query, e.g. &gate]
import asyncio, sys, base64, pathlib
from playwright.async_api import async_playwright
import pathlib as _pl
HARNESS = (_pl.Path(__file__).resolve().parent / 'harness.html').as_uri()
kind, t0, t1, fps, w, h, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6]), pathlib.Path(sys.argv[7])
extra = sys.argv[8] if len(sys.argv) > 8 else ''  # for example '&gate' for the laboratory with its doors open
out.mkdir(parents=True, exist_ok=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox', '--use-angle=vulkan', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': w + 100, 'height': h + 100}); pg.set_default_timeout(300000)
        await pg.goto(f'{HARNESS}?k={kind}&still3d&w={w}&h={h}&sel=0{extra}'); await pg.wait_for_function('!MG3D.debug.scene() || MG3D.debug.scene().ready !== false', timeout=180000); await pg.wait_for_timeout(1500)
        await pg.evaluate('MG3D.debug.scene().setState({filed: [false, false, false, false], sel: 0, instant: true}); MG3D.debug.grain(0.012)')
        n = int(round((t1 - t0) * fps))
        settle = int(t0 * fps) if t0 > 0 else 1
        for i in range(n):
            t = t0 + i / fps
            uri = await pg.evaluate(f'MG3D.debug.capture({t}, {1 / fps}, {settle if i == 0 else 1}, "image/jpeg", 0.93)')
            (out / f'f{i:04d}.jpg').write_bytes(base64.b64decode(uri.split(',', 1)[1]))
            if i % 48 == 0: print(kind, i, '/', n, flush=True)
        await b.close()
asyncio.run(main())
