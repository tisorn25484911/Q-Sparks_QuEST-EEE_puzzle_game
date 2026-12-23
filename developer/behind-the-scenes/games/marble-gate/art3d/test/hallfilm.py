# Films the hall of signs for browsers without live 3D: the way in (frames for hall-intro.mp4), its first frame, the
# resting view before and after the light comes on in the passage, a close look at each piece, the terminal's screen as the
# story goes on, the inner door, and where each scanner tab is pinned on the resting view.
#   python3 hallfilm.py <outdir> [fps] [w] [h]      then encode the frames with ffmpeg (see HANDOFF.md)
import asyncio, os, sys, base64, json, pathlib, shutil
from playwright.async_api import async_playwright
HARNESS = (pathlib.Path(__file__).resolve().parent / 'harness.html').as_uri()
out = pathlib.Path(sys.argv[1]); fps = int(sys.argv[2]) if len(sys.argv) > 2 else 24
w = int(sys.argv[3]) if len(sys.argv) > 3 else 1280; h = int(sys.argv[4]) if len(sys.argv) > 4 else 600
LOOKS = {k: f'&focus={k}' for k in ['wallA', 'wallB', 'copyC', 'copyD', 'notebook', 'terminal']}
LOOKS.update({'awake': '&focus=terminal&door&screen=awake', 'open': '&focus=terminal&door&screen=needs', 'door': '&focus=door&door&screen=awake', 'lit': '&door&screen=awake'})
(out / 'frames').mkdir(parents=True, exist_ok=True)
async def page(b, extra):
    pg = await b.new_page(viewport={'width': w + 100, 'height': h + 100}); pg.set_default_timeout(300000)
    await pg.goto(f'{HARNESS}?k=hall&still3d&w={w}&h={h}{extra}')
    await pg.wait_for_function('MG3D.debug.scene() && MG3D.debug.scene().ready', timeout=180000); await pg.wait_for_timeout(800)
    await pg.evaluate('MG3D.debug.grain(0.012)')
    return pg
async def shot(pg, t, steps, path, q=0.9):
    uri = await pg.evaluate(f'MG3D.debug.capture({t}, {1 / fps}, {steps}, "image/jpeg", {q})')
    path.write_bytes(base64.b64decode(uri.split(',', 1)[1]))
async def main():
    async with async_playwright() as p:
        chrome = os.environ.get('CHROME')
        b = await (p.chromium.launch(executable_path=chrome, args=['--use-angle=metal']) if chrome else p.chromium.launch(args=['--no-sandbox', '--use-angle=vulkan', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']))
        # the resting view, its pins, and the close looks
        pg = await page(b, '')
        await shot(pg, 3.0, 90, out / 'hall-poster.jpg')
        pins = await pg.evaluate('MG3D.debug.hallPins()')
        (out / 'hall-pins.json').write_text(json.dumps({'frame': [w, h], 'pins': pins}))
        await pg.close()
        for k, look in LOOKS.items():
            pg = await page(b, look)
            await shot(pg, 3.0, 90, out / f'hall-{k}.jpg', 0.88)
            await pg.close()
        # the way in, frame by frame
        pg = await page(b, '&intro')
        length = await pg.evaluate('MG3D.debug.scene().introLength')
        n = int(round(length * fps)) + 1
        for i in range(n):
            await shot(pg, i / fps, 1, out / 'frames' / f'f{i:04d}.jpg', 0.93)
            if i % 48 == 0: print('intro', i, '/', n, flush=True)
        shutil.copy(out / 'frames' / 'f0000.jpg', out / 'hall-start.jpg')
        await pg.close(); await b.close()
asyncio.run(main())
