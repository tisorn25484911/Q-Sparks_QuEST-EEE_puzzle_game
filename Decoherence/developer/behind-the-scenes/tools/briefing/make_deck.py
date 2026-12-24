#!/usr/bin/env python3
"""Build organiser/briefing-slides/Decoherence-Briefing.pptx: three slides before the film, the film, and three for the talk afterwards.

    python3 make_deck.py           the slides (needs python-pptx and Pillow; run make_media.py first)
    python3 make_deck.py --pdf     and the two PDFs (needs Playwright with Google Chrome)
Slides 5 to 7 give the answers away. They start with a title alone, so one click too many after the film shows nothing.
"""
import pathlib, sys
from PIL import Image
from lxml import etree
from pptx import Presentation
from pptx.enum.dml import MSO_LINE, MSO_THEME_COLOR as T
from pptx.enum.shapes import MSO_CONNECTOR, MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.opc.constants import RELATIONSHIP_TYPE as RT
from pptx.oxml.ns import qn
from pptx.util import Inches, Pt

HERE = pathlib.Path(__file__).resolve().parent; TOP, MEDIA = HERE.parents[3], HERE / 'media'
OUT = TOP / 'organiser/briefing-slides'; FILM, POSTER = OUT / 'story-film.mp4', MEDIA / 'film-poster.jpg'   # both made by art3d/film/make_film.py
LOGO = TOP / 'developer/behind-the-scenes/shared/brand/quest-logo-clear.png'
W, H = 13.333, 7.5
# The colours and font live in the deck's theme, so slides added by hand in PowerPoint match the rest. Values from the design guide.
THEME = dict(dk1='222A31', lt1='EEF0EC', dk2='1A242C', lt2='B7C3CC', accent1='536C7C', accent2='9CCBBE', accent3='D2A04A', accent4='F28B82', accent5='263540', accent6='1F5F52', hlink='9CCBBE', folHlink='B7C3CC')
C = dict(night=T.BACKGROUND_1, text=T.TEXT_1, soft=T.TEXT_2, edge=T.ACCENT_1, confirm=T.ACCENT_2, attend=T.ACCENT_3, raised=T.ACCENT_5, ink=T.BACKGROUND_2)
FONT = 'Trebuchet MS'   # Commissioner's fallback in the design guide, and on both Windows and macOS
A = 'http://schemas.openxmlformats.org/drawingml/2006/main'; P = 'http://schemas.openxmlformats.org/presentationml/2006/main'
prs = Presentation(); prs.slide_width, prs.slide_height = Inches(W), Inches(H)


def set_theme():
    master = prs.slide_master
    part = master.part.part_related_by(RT.THEME); root = etree.fromstring(part.blob); root.set('name', 'QuEST at EEE')
    for k, v in THEME.items():
        el = root.find(f'.//{{{A}}}clrScheme/{{{A}}}{k}')
        for c in list(el): el.remove(c)
        etree.SubElement(el, f'{{{A}}}srgbClr').set('val', v)
    for f in ('majorFont', 'minorFont'): root.find(f'.//{{{A}}}{f}/{{{A}}}latin').set('typeface', FONT)
    part._blob = etree.tostring(root, xml_declaration=True, encoding='UTF-8', standalone=True)
    m = master._element.find(qn('p:clrMap'))   # light text on the night ground
    for k, v in dict(bg1='dk2', tx1='lt1', bg2='dk1', tx2='lt2').items(): m.set(k, v)
    for l in list(prs.slide_layouts):
        if l.name not in ('Title Only', 'Title and Content'): prs.slide_layouts.remove(l)
    box = {'TITLE': (0.8, 0.55, 11.7, 0.9), 'BODY': (0.8, 1.75, 11.7, 4.8), 'DATE': (0.8, 6.95, 3, 0.35), 'FOOTER': (4.2, 6.95, 4.9, 0.35), 'SLIDE_NUMBER': (9.5, 6.95, 3, 0.35)}
    for holder in [master, *prs.slide_layouts]:
        for ph in holder.placeholders:
            k = 'BODY' if ph.placeholder_format.type.name == 'OBJECT' else ph.placeholder_format.type.name
            ph.left, ph.top, ph.width, ph.height = (Inches(v) for v in box[k])
    style = master._element.find(qn('p:txStyles'))
    t = style.find(qn('p:titleStyle')).find(qn('a:lvl1pPr')); t.set('algn', 'l'); r = t.find(qn('a:defRPr')); r.set('sz', '4000'); r.set('b', '1')
    for n, lvl in enumerate(style.find(qn('p:bodyStyle'))):   # no round bullets
        if lvl.find(qn('a:buChar')) is not None:
            lvl.replace(lvl.find(qn('a:buChar')), etree.Element(qn('a:buNone'))); lvl.set('indent', '0'); lvl.set('marL', str(n * 342900))
        if n == 0: lvl.find(qn('a:defRPr')).set('sz', '2600')


set_theme()


def slide(title, notes):
    s = prs.slides.add_slide(prs.slide_layouts.get_by_name('Title Only')); s.notes_slide.notes_text_frame.text = notes
    s.shapes.title.text_frame.text = title; frame(s.shapes.title.text_frame)
    return s


def frame(f):
    f.word_wrap = True; f.vertical_anchor = MSO_ANCHOR.TOP
    for m in ('margin_left', 'margin_right', 'margin_top', 'margin_bottom'): setattr(f, m, 0)


def place_title(s, x, y, w, h, size):
    t = s.shapes.title; t.left, t.top, t.width, t.height = (Inches(v) for v in (x, y, w, h)); t.text_frame.paragraphs[0].runs[0].font.size = Pt(size)


def text(s, paras, x, y, w, h, size=26, col='text', gap=12, anchor=MSO_ANCHOR.TOP, align=PP_ALIGN.LEFT):
    """paras: strings, or (string, {size, col, bold, gap}) for one that differs."""
    b = s.shapes.add_textbox(*(Inches(v) for v in (x, y, w, h))); f = b.text_frame; frame(f); f.vertical_anchor = anchor
    for i, q in enumerate([paras] if isinstance(paras, (str, tuple)) else paras):
        t, o = q if isinstance(q, tuple) else (q, {})
        p = f.paragraphs[0] if i == 0 else f.add_paragraph(); p.space_after = Pt(o.get('gap', gap)); p.alignment = align
        r = p.add_run(); r.text = t; r.font.size = Pt(o.get('size', size)); r.font.bold = o.get('bold', False); r.font.color.theme_color = C[o.get('col', col)]
    return b


def panel(s, x, y, w, h, fill='raised', line='edge', shape=MSO_SHAPE.RECTANGLE, width=1):
    b = s.shapes.add_shape(shape, *(Inches(v) for v in (x, y, w, h))); b.shadow.inherit = False
    b.fill.solid(); b.fill.fore_color.theme_color = C[fill]; b.line.color.theme_color = C[line]; b.line.width = Pt(width)
    return b


def line(s, x1, y1, x2, y2, col='edge', width=1.5, arrow=False, dash=False):
    c = s.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, *(Inches(v) for v in (x1, y1, x2, y2))); c.line.color.theme_color = C[col]; c.line.width = Pt(width)
    if dash: c.line.dash_style = MSO_LINE.DASH
    if arrow: etree.SubElement(c.line._get_or_add_ln(), qn('a:tailEnd')).set('type', 'triangle')
    return c


def picture(s, path, x, y, w, h, alt, turn=0):
    """Fill the box, cropping the longer side."""
    p = s.shapes.add_picture(str(path), Inches(x), Inches(y)); r, box = p.width / p.height, w / h
    if r > box: p.crop_left = p.crop_right = (1 - box / r) / 2
    else: p.crop_top = p.crop_bottom = (1 - r / box) / 2
    p.left, p.top, p.width, p.height = (Inches(v) for v in (x, y, w, h)); p.rotation = turn; p._element.nvPicPr.cNvPr.set('descr', alt)
    return p


def timing(s, inner, media=''):
    for t in s._element.findall(qn('p:timing')): s._element.remove(t)
    s._element.append(etree.fromstring(f'''<p:timing xmlns:p="{P}"><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>
<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>{inner}</p:childTnLst></p:cTn>
<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst><p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>{media}
</p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>'''))


def movie(s, path, poster, x, y, w, h, alt, ms):
    """A film that starts by itself when the slide opens."""
    m = s.shapes.add_movie(str(path), *(Inches(v) for v in (x, y, w, h)), poster_frame_image=str(poster), mime_type='video/mp4'); m._element.nvPicPr.cNvPr.set('descr', alt); i = m.shape_id
    timing(s, f'''<p:par><p:cTn id="3" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst>
<p:par><p:cTn id="4" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst><p:par><p:cTn id="5" presetID="1" presetClass="mediacall" presetSubtype="0" fill="hold" nodeType="afterEffect"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>
<p:cmd type="call" cmd="playFrom(0.0)"><p:cBhvr><p:cTn id="6" dur="{ms}" fill="hold"/><p:tgtEl><p:spTgt spid="{i}"/></p:tgtEl></p:cBhvr></p:cmd></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>''',
           f'<p:video><p:cMediaNode vol="100000"><p:cTn id="7" fill="hold" display="0"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst></p:cTn><p:tgtEl><p:spTgt spid="{i}"/></p:tgtEl></p:cMediaNode></p:video>')


def clicks(s, *groups):
    """Each group of shapes fades in together on the next click."""
    n = iter(range(3, 9999)); out = ''
    for g in groups:
        fx = ''.join(f'''<p:par><p:cTn id="{next(n)}" presetID="10" presetClass="entr" presetSubtype="0" fill="hold" nodeType="{'withEffect' if k else 'clickEffect'}"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>
<p:set><p:cBhvr><p:cTn id="{next(n)}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn><p:tgtEl><p:spTgt spid="{q.shape_id}"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>
<p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="{next(n)}" dur="600"/><p:tgtEl><p:spTgt spid="{q.shape_id}"/></p:tgtEl></p:cBhvr></p:animEffect></p:childTnLst></p:cTn></p:par>''' for k, q in enumerate(g))
        out += f'<p:par><p:cTn id="{next(n)}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst><p:childTnLst><p:par><p:cTn id="{next(n)}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>{fx}</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>'
    timing(s, out)


# 1. Title, 15 seconds
s = slide('Decoherence', 'Fifteen seconds. Have this on screen as the crew comes in.\n\n\u201cYou\u2019re the morning crew. Someone travelling across the harbour needs a decision from you.\u201d')
bg = picture(s, MEDIA / 'desk.jpg', 0, 0, W, H, 'The laboratory before sunrise: a window over the harbour, a long bench, and the instruments that the crew will use'); s.shapes._spTree.remove(bg._element); s.shapes._spTree.insert(2, bg._element)
s.shapes.add_picture(str(LOGO), Inches(0.8), Inches(0.6), height=Inches(0.95)); place_title(s, 0.8, 2.75, 7, 1.2, 60)
text(s, ['One thin film.', 'One hour on the beamline.', 'Ten people on shift.'], 0.8, 4.05, 6, 2.2, 30, 'soft', gap=6)

# 2. Five pairs, 25 seconds
s = slide('Five pairs share one laboratory', 'Twenty-five seconds. Hand out the packets, closed.\n\n\u201cChoose a reader and a recorder in each pair, and change over after the phase bridge. Keep each section closed until the screen names it. Hand the mouse to a different pair at each stage.\u201d')
text(s, 'Read your page aloud. Say what you expect. Then test it.', 0.8, 1.4, 11.7, 0.6, 28, 'soft')
for i, k in enumerate('ABCDE'): picture(s, MEDIA / f'packet-{k}.png', 1.17 + i * 2.25, 2.5, 2.0, 2.83, f'The closed packet of pair {k}')
picture(s, MEDIA / 'log.png', 2.67, 5.75, 8.0, 1.75, 'The top of the crew log, which everyone shares')

# 3. The clock, 20 seconds
s = slide('Twenty minutes, once you take control', 'Twenty seconds. These three are at the top of the game screen.\n\n\u201cA wrong answer costs you nothing. Say what you expect before you test. If the clock runs out, you can still finish in practice.\u201d')
for i, (f, a, b) in enumerate([('clock', 'The clock', 'It starts when you press Take control.'), ('hint', 'Hints are free', 'Take one whenever you are stuck.'), ('evidence', 'Everything you find is kept', 'Open Evidence and read it again.')]):
    y = 2.0 + i * 1.7; r = (lambda q: q[0] / q[1])(Image.open(MEDIA / f'{f}.png').size); picture(s, MEDIA / f'{f}.png', 0.8, y, 1.1 * r, 1.1, f'{a}, as it looks in the game')
    text(s, [(a, {'bold': True, 'size': 30}), (b, {'col': 'soft', 'size': 25})], 4.6, y - 0.02, 8, 1.2, gap=2)

# 4. The film
s = slide('A message from the harbour', 'The film starts by itself and lasts sixty seconds, with music. Check the sound before anyone comes in. Nobody speaks, and the words are in the picture. If it does not start, click it.\n\nThen switch to the game, which should be waiting on Imani\u2019s letter. Let a player read the letter aloud. Ask: \u201cWho needs your answer, and what is she choosing?\u201d Take a short reply, and begin.\n\nSTOP HERE until the game is over. Slides 5 to 7 give the answers away.')
movie(s, FILM, POSTER, 0, 0, W, H, 'Film with music and captions. Nok closes a case over the thin film she has made and writes down her question. Imani shows how the memory ran out and how the signal faded. Nok waits on the ferry for an answer, and the last picture is the desk where the crew will sit.', 60000)

# 5. The memory, 55 seconds
s = slide('What broke first?', 'Fifty-five seconds, three clicks.\n\nAsk for the doubling rule before the second click. This way of storing the spins needs 16 TiB for forty of them. Cleverer programs can handle some models, and having forty qubits does not by itself promise a faster answer.')
rack = [line(s, 0.8, 4.1, 7.75, 4.1, 'text', 1.5, dash=True), text(s, ('The rack ends here, at 16 GiB', {'size': 18, 'col': 'soft'}), 0.8, 3.62, 3.7, 0.4)]
size = lambda n, x: text(s, (n, {'size': 26, 'bold': True}), x, 6.2, 2.4, 0.5, align=PP_ALIGN.CENTER)
def block(x, y, fill, t):
    b = panel(s, x, y, 2.4, 1.9, fill, 'night', width=2); f = b.text_frame; f.text = t; f.vertical_anchor = MSO_ANCHOR.MIDDLE; q = f.paragraphs[0]; q.alignment = PP_ALIGN.CENTER; q.runs[0].font.size = Pt(24); q.runs[0].font.bold = True; q.runs[0].font.color.theme_color = C['ink']
    return b
one = [block(1.4, 4.15, 'confirm', '16 GiB'), size('30 spins', 1.4)]; two = [block(4.95, 4.15, 'confirm', '16 GiB'), block(4.95, 2.2, 'attend', '16 GiB'), size('31 spins', 4.95)]
forty = [text(s, [('40 spins', {'size': 26, 'bold': True, 'gap': 0}), ('16 TiB', {'size': 66, 'bold': True, 'col': 'attend', 'gap': 4}), ('1,024 racks like ours', {'size': 24, 'col': 'soft'})], 8.6, 2.75, 4.2, 3.0)]
clicks(s, rack + one, two, forty)

# 6. The contrast, 65 seconds
s = slide('A turning signal or a fading one?', 'Sixty-five seconds, four clicks.\n\nAsk why X alone could mislead you. A turning arrow and a fading one can give the same X. The phase came out differently in every run, so the average arrow grew short. That is decoherence. Turning it back cannot mend the old average, so you closed the bypass and prepared the qubit again. The twenty minutes were your booking. The signal itself lasts for millionths of a second.')
def dial(x, head, col, X, Y, length, note):
    cx, cy, r = x + 1.75, 3.45, 1.3; tip = (cx + r * X, cy - r * Y)
    return [text(s, (head, {'size': 25, 'bold': True}), x, 1.6, 3.5, 0.5, align=PP_ALIGN.CENTER), panel(s, cx - r, cy - r, 2 * r, 2 * r, 'raised', 'edge', MSO_SHAPE.OVAL), line(s, cx - r, cy, cx + r, cy), line(s, cx, cy + r, cx, cy - r),
            line(s, cx, cy, *tip, col, 5, arrow=True), text(s, ('X', {'size': 16, 'col': 'soft'}), cx + r + 0.08, cy - 0.16, 0.3, 0.3), text(s, ('Y', {'size': 16, 'col': 'soft'}), cx - 0.24, cy - r + 0.04, 0.3, 0.3),
            text(s, [(f'X {X:.2f}    Y {Y:.2f}', {'size': 23, 'bold': True, 'gap': 2}), (note, {'size': 20, 'col': 'soft'})], x, 5.0, 3.5, 1.1, align=PP_ALIGN.CENTER)]
clicks(s, dial(0.8, 'At the start', 'text', 1, 0, 1, 'The arrow is long.'), dial(4.92, 'If it had only turned', 'confirm', .14, .99, 1, 'Still long. Turn it back.'), dial(9.03, 'What we measured', 'attend', .14, 0, .14, 'Short. Prepare again.'),
       [text(s, ('X is the same in both. Only Y tells them apart.', {'size': 28, 'bold': True}), 0.8, 6.4, 11.7, 0.6, align=PP_ALIGN.CENTER)])

# 7. The report, 60 seconds
s = slide('What could we tell Nok?', 'Sixty seconds, three clicks.\n\nAsk for the count, what the crew recommended, and one thing they still do not know. We never knew everything about forty spins. One pattern that we could count was enough to choose the next experiment. Nok\u2019s film itself has not been measured yet. Finish with the last question, and let the crew answer it.')
note = [picture(s, MEDIA / 'notebook.jpg', 0.8, 1.75, 6.2, 3.49, 'Nok\u2019s notebook. She has drawn one arrow up and the one beside it down, and written: ask what the neighbours do'), text(s, ('What she asked', {'size': 22, 'col': 'soft'}), 0.8, 5.35, 6.2, 0.5)]
report = [panel(s, 7.45, 1.75, 5.05, 3.49, 'text', 'text'), text(s, [('R17', {'size': 24, 'bold': True, 'gap': 6}), ('29 of 35', {'size': 50, 'bold': True, 'gap': 2}), ('neighbours point opposite ways', {'size': 20, 'gap': 14}), ('Alternating scan recommended', {'size': 20, 'bold': True})], 7.85, 2.05, 4.4, 3.0, col='ink'), text(s, ('What you sent', {'size': 22, 'col': 'soft'}), 7.45, 5.35, 5, 0.5)]
clicks(s, note, report, [text(s, ('What would you measure next?', {'size': 34, 'bold': True}), 0.8, 6.25, 11.7, 0.7)])

for i, s in enumerate(prs.slides):   # a soft fade between slides, and no click past the film
    t = etree.fromstring(f'<p:transition xmlns:p="{P}" spd="med"{" advClick=" + chr(34) + "0" + chr(34) if i == 3 else ""}><p:fade/></p:transition>'); q = s._element.find(qn('p:timing')); q.addprevious(t) if q is not None else s._element.append(t)
ids = [e.get('id') for e in prs.slides._sldIdLst]; P14 = 'http://schemas.microsoft.com/office/powerpoint/2010/main'
part = lambda name, g, ns: f'<p14:section name="{name}" id="{{{g}}}"><p14:sldIdLst>' + ''.join(f'<p14:sldId id="{i}"/>' for i in ns) + '</p14:sldIdLst></p14:section>'
ext = prs.part._element.find(qn('p:extLst')); ext = ext if ext is not None else etree.SubElement(prs.part._element, qn('p:extLst'))
ext.append(etree.fromstring(f'<p:ext xmlns:p="{P}" uri="{{521415D9-36F7-43E2-AB2F-B90AF26B5E84}}"><p14:sectionLst xmlns:p14="{P14}">' + part('Before the game', '6B0C5E0A-3A51-4B4C-9D0E-0A6F5D1E2A01', ids[:4]) + part('Facilitator, after the game', '6B0C5E0A-3A51-4B4C-9D0E-0A6F5D1E2A02', ids[4:]) + '</p14:sectionLst></p:ext>'))
prs.core_properties.title, prs.core_properties.author = 'Decoherence: briefing and debrief', 'QuEST@EEE'
OUT.mkdir(parents=True, exist_ok=True); deck = OUT / 'Decoherence-Briefing.pptx'; prs.save(deck); print(deck.name, round(deck.stat().st_size / 1e6, 1), 'MB')

if '--pdf' in sys.argv:
    from deck_pdf import print_pdf
    print_pdf(deck, THEME, FONT, {OUT / 'Decoherence-Briefing.pdf': None, OUT / 'Decoherence-Briefing-Audience.pdf': 4}); print('and two PDFs: all seven slides, and the four that players may see')
