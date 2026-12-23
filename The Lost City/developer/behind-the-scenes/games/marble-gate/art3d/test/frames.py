# Render chosen frames of a scene with its loop stopped:  python3 frames.py <kind> <out-prefix> t1 t2 ... [--q extra]
import asyncio, sys, json
from playwright.async_api import async_playwright
import pathlib as _pl
HARNESS = (_pl.Path(__file__).resolve().parent / 'harness.html').as_uri()
async def main():
    kind, prefix = sys.argv[1], sys.argv[2]
    extra = ''; js = ''
    ts = []
    for a in sys.argv[3:]:
        if a.startswith('--q='): extra = a[4:]
        elif a.startswith('--js='): js = a[5:]
        else: ts.append(float(a))
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox', '--use-angle=vulkan', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': 1440, 'height': 580 if kind == 'finale' else 420})
        pg.set_default_timeout(180000)
        logs = []
        pg.on('console', lambda m: logs.append(m.type + ': ' + m.text))
        pg.on('pageerror', lambda e: logs.append('pageerror: ' + str(e)))
        await pg.goto(f'{HARNESS}?k={kind}&still3d{extra}')
        await pg.wait_for_timeout(1200)
        print('ok', await pg.evaluate('window.__ok'))
        if js: print('js', await pg.evaluate(js))
        for t in ts:
            steps = 1 if t == 0 else min(240, int(t * 30) + 1)
            # integrate from earlier so damped motions settle as they would live
            await pg.evaluate(f'MG3D.debug.renderAt({t}, 1/30, {steps})')
            await pg.evaluate('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))')
            await pg.locator('#h').screenshot(path=f'{prefix}-{t:05.2f}.png')
        print(json.dumps(await pg.evaluate('MG3D.debug.info()')))
        for l in logs[:25]: print(l)
        await b.close()
asyncio.run(main())
