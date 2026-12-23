"""Print the finished deck as PDF: read the .pptx back, lay every shape out on a page of the same size, and let Chrome print it.
Every click is shown as done, and the film as its first picture. Used by make_deck.py --pdf. Needs Playwright with Google Chrome."""
import base64, html
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE as K
from pptx.oxml.ns import qn
from playwright.sync_api import sync_playwright

MAP = {'bg1': 'dk2', 'tx1': 'lt1', 'bg2': 'dk1', 'tx2': 'lt2'}


def print_pdf(deck, theme, font, jobs):
    """jobs: {file: how many slides from the start, or None for all}"""
    prs = Presentation(deck); inch = lambda v: f'{v / 914400:.4f}in'
    colour = lambda el, other='none': next(('#' + theme[MAP.get(c.get('val'), c.get('val'))] for c in el.iter(qn('a:schemeClr'))), other) if el is not None else other

    def words(sh, size=18, bold=False):
        f, out, base = sh.text_frame, '', '#' + theme['lt1']
        for p in f.paragraphs:
            al = {1: 'left', 2: 'center', 3: 'right'}.get(p.alignment, 'left'); gap = p.space_after.pt if p.space_after is not None else 0
            runs = ''.join(f'<span style="font-size:{r.font.size.pt if r.font.size else size}pt;font-weight:{700 if (r.font.bold if r.font.bold is not None else bold) else 400};color:{colour(r._r.find(qn("a:rPr")), base)}">{html.escape(r.text)}</span>' for r in p.runs)
            out += f'<p style="margin:0 0 {gap}pt;text-align:{al};white-space:pre-wrap">{runs}</p>'
        return f'<div style="position:absolute;inset:0;display:flex;flex-direction:column;justify-content:{ {1: "flex-start", 3: "center", 4: "flex-end"}.get(f.vertical_anchor, "flex-start") }">{out}</div>'

    def shape(s, sh):
        at = f'position:absolute;left:{inch(sh.left)};top:{inch(sh.top)};width:{inch(sh.width)};height:{inch(sh.height)};'
        if sh._element.tag == qn('p:pic'):
            im = s.part.related_part(sh._element.find('.//' + qn('a:blip')).get(qn('r:embed'))); cl, cr, ct, cb = sh.crop_left, sh.crop_right, sh.crop_top, sh.crop_bottom; w, h = 1 / (1 - cl - cr), 1 / (1 - ct - cb)
            return f'<div style="{at}overflow:hidden"><img style="position:absolute;width:{w:.4%};height:{h:.4%};left:{-cl * w:.4%};top:{-ct * h:.4%}" src="data:{im.content_type};base64,{base64.b64encode(im.blob).decode()}"></div>'
        ln = sh._element.find('.//' + qn('a:ln')); pen, thick = colour(ln), int(ln.get('w', 9525)) / 12700 if ln is not None else 0
        if sh._element.tag == qn('p:cxnSp'):
            x1, y1, x2, y2 = (v / 12700 for v in (sh.begin_x, sh.begin_y, sh.end_x, sh.end_y)); arrow = ln.find(qn('a:tailEnd')) is not None; dash = ln.find(qn('a:prstDash')) is not None
            L = max(((x2 - x1) ** 2 + (y2 - y1) ** 2) ** .5, .01); ux, uy = (x2 - x1) / L, (y2 - y1) / L; a = min(3 * thick, L) if arrow else 0; bx, by = x2 - ux * a, y2 - uy * a
            head = f'<path d="M{x2} {y2}L{bx - uy * a / 2} {by + ux * a / 2}L{bx + uy * a / 2} {by - ux * a / 2}Z" fill="{pen}"/>' if arrow else ''
            return f'<svg style="position:absolute;inset:0" width="100%" height="100%" viewBox="0 0 {prs.slide_width / 12700} {prs.slide_height / 12700}"><path d="M{x1} {y1}L{bx} {by}" stroke="{pen}" stroke-width="{thick}"{" stroke-dasharray=" + chr(34) + "6 5" + chr(34) if dash else ""}/>{head}</svg>'
        if sh.shape_type == K.AUTO_SHAPE:
            fill = colour(sh._element.spPr.find(qn('a:solidFill'))); round_ = 'border-radius:50%;' if 'ellipse' in sh._element.spPr.find(qn('a:prstGeom')).get('prst') else ''
            return f'<div style="{at}box-sizing:border-box;background:{fill};border:{thick}pt solid {pen};{round_}">{words(sh)}</div>'
        return f'<div style="{at}">{words(sh, 40, True) if sh.is_placeholder else words(sh)}</div>'

    def page(s):   # the film hides its slide's title, so on paper the title is printed over the picture
        film = s._element.find('.//' + qn('a:videoFile')) is not None; t = s.shapes.title
        if film: t.left, t.top, t.width, t.height = (round(v * 914400) for v in (.8, 6.1, 11.7, .9))
        return f'<section>{"".join(shape(s, q) for q in sorted(s.shapes, key=lambda q: film and q.shape_id == t.shape_id))}</section>'

    pages = [page(s) for s in prs.slides]
    css = f'@page{{size:{inch(prs.slide_width)} {inch(prs.slide_height)};margin:0}}*{{margin:0}}body{{font-family:"{font}";-webkit-print-color-adjust:exact}}section{{position:relative;width:{inch(prs.slide_width)};height:{inch(prs.slide_height)};background:#{theme["dk2"]};overflow:hidden;break-after:page}}section:last-child{{break-after:auto}}'
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome'); pg = b.new_page()
        for f, n in jobs.items(): pg.set_content(f'<!doctype html><title>{html.escape(prs.core_properties.title)}</title><style>{css}</style>{"".join(pages[:n])}'); pg.wait_for_timeout(300); pg.pdf(path=f, prefer_css_page_size=True, print_background=True)
        b.close()
