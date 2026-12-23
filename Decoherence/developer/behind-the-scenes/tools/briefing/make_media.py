#!/usr/bin/env python3
"""Make the pictures for the briefing slides from the game and the printed kit, so the slides show what players will really see.

    python3 developer/behind-the-scenes/tools/briefing/make_media.py
Needs Playwright with Google Chrome, PyMuPDF and Pillow. Run it after build.py and build_papers.sh, and before make_deck.py.
notebook.jpg is a frame of the film, 19 seconds in, without its captions.
"""
import io, pathlib, sys
import fitz
from PIL import Image
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent; TOP = HERE.parents[3]; OUT = HERE / 'media'
sys.path.insert(0, str(TOP / 'developer/behind-the-scenes/games/decoherence/tests'))
from crew import ARGS, REACH   # noqa: E402

kit = fitz.open(TOP / 'players/crew-kit/Decoherence-Crew.pdf')
for i, k in enumerate('ABCDE'):   # the front of each folded cover is the right half of its page
    pg = kit[i + 1]; r = pg.rect; pg.get_pixmap(dpi=130, clip=fitz.Rect(r.width / 2 + 1, 0, r.width, r.height)).save(OUT / f'packet-{k}.png')
log = kit[16]; log.get_pixmap(dpi=110, clip=fitz.Rect(0, 0, log.rect.width, log.rect.width * 1.75 / 8)).save(OUT / 'log.png')

with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=ARGS); url = (TOP / 'developer/html/decoherence.html').as_uri()
    pg = b.new_page(viewport={'width': 1920, 'height': 1080}, reduced_motion='reduce'); pg.goto(url + '?still3d', timeout=30000); pg.wait_for_function('DC3D.active', timeout=30000); pg.wait_for_timeout(1500)
    pg.evaluate("for (const s of ['#over', '#hud']) document.querySelector(s).style.visibility = 'hidden'"); pg.wait_for_timeout(300)
    im = Image.open(io.BytesIO(pg.screenshot(clip=dict(x=0, y=72, width=1792, height=1008)))).convert('RGB'); w, h = im.size
    shade = Image.linear_gradient('L').rotate(-90).resize((w, h)).point(lambda v: min(255, round(max(0, v - 92) * 3.4)))   # dark on the left, where the title goes
    Image.composite(Image.new('RGB', (w, h), '#101A24'), im, shade).save(OUT / 'desk.jpg', quality=90)
    pg = b.new_page(viewport={'width': 1920, 'height': 1080}, device_scale_factor=4, reduced_motion='reduce'); pg.goto(url + '?no3d'); pg.evaluate(f'({REACH})("store")')
    pg.evaluate("Object.assign(GAME.S, {left: 1200, deadline: Date.now() + 1200000}); GAME.render()"); pg.wait_for_timeout(250)
    for name, sel in {'clock': '#clock', 'hint': '.tool.hint', 'evidence': '.tool:not(.hint):not(.quiet)'}.items(): pg.locator(sel).first.screenshot(path=OUT / f'{name}.png')
    b.close()
print(*sorted(f.name for f in OUT.iterdir()))
