#!/usr/bin/env python3
"""Make the pictures for the briefing slides from the game and the printed kit, so the slides show what players will really see.

    python3 developer/behind-the-scenes/tools/briefing/make_media.py
Needs Playwright with Google Chrome, PyMuPDF and Pillow. Run it after build.py and build_papers.sh, and before make_deck.py.
Three pictures come from the film and are made by art3d/film/make_film.py: film-poster.jpg, notebook.jpg and room.jpg.
"""
import pathlib, sys
import fitz
from PIL import Image
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent; TOP = HERE.parents[3]; OUT = HERE / 'media'
sys.path.insert(0, str(TOP / 'developer/behind-the-scenes/games/decoherence/tests'))
from crew import ARGS, REACH   # noqa: E402

im = Image.open(OUT / 'room.jpg').convert('RGB'); w, h = im.size   # the first slide: the room, dark on the left where the title goes
shade = Image.linear_gradient('L').rotate(-90).resize((w, h)).point(lambda v: min(255, round(max(0, v - 80) * 3.9)))
Image.composite(Image.new('RGB', (w, h), '#0E151B'), im, shade).save(OUT / 'desk.jpg', quality=90)
kit = fitz.open(TOP / 'players/crew-kit/Decoherence-Crew.pdf')
for i, k in enumerate('ABCDE'):   # the front of each folded cover is the right half of its page
    pg = kit[i + 1]; r = pg.rect; pg.get_pixmap(dpi=130, clip=fitz.Rect(r.width / 2 + 1, 0, r.width, r.height)).save(OUT / f'packet-{k}.png')
log = kit[16]; log.get_pixmap(dpi=110, clip=fitz.Rect(0, 0, log.rect.width, log.rect.width * 1.75 / 8)).save(OUT / 'log.png')

with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=ARGS); url = (TOP / 'developer/html/decoherence.html').as_uri()
    pg = b.new_page(viewport={'width': 1920, 'height': 1080}, device_scale_factor=4, reduced_motion='reduce'); pg.goto(url + '?no3d'); pg.evaluate(f'({REACH})("store")')
    pg.evaluate("Object.assign(GAME.S, {left: 1200, deadline: Date.now() + 1200000}); GAME.render()"); pg.wait_for_timeout(250)
    pg.add_style_tag(content='html, body, .hud, #hud { background: none !important; box-shadow: none !important; backdrop-filter: none !important; } body > :not(#hud) { visibility: hidden; }')   # so the round corners are clear
    for name, sel in {'clock': '#clock', 'hint': '.tool.hint', 'evidence': '.tool.evidence'}.items(): pg.locator(sel).screenshot(path=OUT / f'{name}.png', omit_background=True)
    b.close()
print(*sorted(f.name for f in OUT.iterdir()))
