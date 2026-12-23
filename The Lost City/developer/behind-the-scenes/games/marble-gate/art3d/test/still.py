# One high-resolution still of a scene:  python3 still.py lab|finale|orbit <t> <w> <h> <out.jpg> [sel] [extra query, e.g. &shift=0.2]
import asyncio, sys, base64, pathlib
from playwright.async_api import async_playwright
HARNESS = (pathlib.Path(__file__).resolve().parent / 'harness.html').as_uri()
kind, t, w, h, out = sys.argv[1], float(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
sel = sys.argv[6] if len(sys.argv) > 6 else '1'
extra = sys.argv[7] if len(sys.argv) > 7 else ''
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox', '--use-angle=vulkan', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': w + 100, 'height': h + 100}); pg.set_default_timeout(300000)
        await pg.goto(f'{HARNESS}?k={kind}&still3d&w={w}&h={h}&sel={sel}{extra}'); await pg.wait_for_function('!MG3D.debug.scene() || MG3D.debug.scene().ready !== false', timeout=180000); await pg.wait_for_timeout(1500)
        uri = await pg.evaluate(f'MG3D.debug.capture({t}, 1/30, {int(t * 30) or 1}, "image/jpeg", 0.92)')
        pathlib.Path(out).write_bytes(base64.b64decode(uri.split(',', 1)[1]))
        await b.close()
asyncio.run(main())
