import asyncio, json, base64, pathlib
from playwright.async_api import async_playwright
import pathlib as _pl
HARNESS = (_pl.Path(__file__).resolve().parent / 'harness.html').as_uri()
OUT = pathlib.Path(__file__).resolve().parents[2] / 'assets' / 'media'; OUT.mkdir(parents=True, exist_ok=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox', '--use-angle=vulkan', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await b.new_page(); pg.set_default_timeout(180000)
        await pg.goto(HARNESS + '?k=lab&still3d'); await pg.wait_for_timeout(1200)
        th = await pg.evaluate('MG3D.debug.thumbs(96, 186)')
        for k, uri in th.items():
            (OUT / f'cap-{k}.png').write_bytes(base64.b64decode(uri.split(',', 1)[1]))
        print(sorted(th))
        await b.close()
asyncio.run(main())
