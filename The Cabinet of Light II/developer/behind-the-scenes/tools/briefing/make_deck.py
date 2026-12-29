#!/usr/bin/env python3
"""Build organiser/briefing-slides/cabinet-of-light-ii-briefing.pptx: the story, and how the clock and the hints work. Nothing about how to solve anything.
The look is that of The Cabinet of Light I's slides, down to the measures. The last slide is for the talk afterwards.

    python3 make_deck.py             (needs python-pptx; run make_media.py first if media/ is empty)
"""
from datetime import datetime, timezone
import pathlib
from lxml import etree
from pptx import Presentation
from pptx.enum.dml import MSO_THEME_COLOR as T
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.opc.constants import RELATIONSHIP_TYPE as RT
from pptx.oxml.ns import qn
from pptx.util import Inches, Pt

HERE = pathlib.Path(__file__).resolve().parent
ROOT, MEDIA = HERE.parent.parent, HERE / 'media'
OUT = ROOT.parent.parent / 'organiser/briefing-slides'
IMG = ROOT / 'shared/latex/img'
W, H = 13.333, 7.5
# The colours and font live in the deck's theme, so slides added by hand in PowerPoint match the rest. Values from the design guide.
THEME = dict(dk1='222A31', lt1='EEF0EC', dk2='22313F', lt2='B7C3CC', accent1='4D6477', accent2='9CCBBE', accent3='D2A04A', accent4='F28B82', accent5='2B3C4C', accent6='1F5F52', hlink='9CCBBE', folHlink='B7C3CC')
C = dict(night=T.BACKGROUND_1, text=T.TEXT_1, soft=T.TEXT_2, edge=T.ACCENT_1, confirm=T.ACCENT_2, attend=T.ACCENT_3, red=T.ACCENT_4, raised=T.ACCENT_5)
FONT = 'Trebuchet MS'   # Commissioner's fallback in the design guide, and on both Windows and macOS
A = 'http://schemas.openxmlformats.org/drawingml/2006/main'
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
    s = prs.slides.add_slide(prs.slide_layouts.get_by_name('Title Only'))
    s.notes_slide.notes_text_frame.text = notes
    s.shapes.title.text_frame.text = title
    frame(s.shapes.title.text_frame)
    return s


def frame(f):
    f.word_wrap = True; f.vertical_anchor = MSO_ANCHOR.TOP
    for m in ('margin_left', 'margin_right', 'margin_top', 'margin_bottom'): setattr(f, m, 0)


def place_title(s, x, y, w, h, size):
    t = s.shapes.title; t.left, t.top, t.width, t.height = (Inches(v) for v in (x, y, w, h))
    t.text_frame.paragraphs[0].runs[0].font.size = Pt(size)


def text(s, paras, x, y, w, h, size=26, col='text', gap=12, anchor=MSO_ANCHOR.TOP, align=PP_ALIGN.LEFT):
    """paras: strings, or (string, {size, col, bold, gap}) for one that differs."""
    b = s.shapes.add_textbox(*(Inches(v) for v in (x, y, w, h))); f = b.text_frame; frame(f); f.vertical_anchor = anchor
    for i, q in enumerate([paras] if isinstance(paras, (str, tuple)) else paras):
        t, o = q if isinstance(q, tuple) else (q, {})
        p = f.paragraphs[0] if i == 0 else f.add_paragraph(); p.space_after = Pt(o.get('gap', gap)); p.alignment = align
        r = p.add_run(); r.text = t; r.font.size = Pt(o.get('size', size)); r.font.bold = o.get('bold', False); r.font.color.theme_color = C[o.get('col', col)]
    return b


def panel(s, x, y, w, h, fill='raised', line='edge'):
    b = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, *(Inches(v) for v in (x, y, w, h)))
    b.fill.solid(); b.fill.fore_color.theme_color = C[fill]; b.line.color.theme_color = C[line]; b.line.width = Pt(1); b.shadow.inherit = False
    return b


def picture(s, path, x, y, w, h, alt, across=0.5, down=0.5):
    """Fill the box, cropping the longer side. across and down: which part of the picture stays, 0.5 for the middle."""
    p = s.shapes.add_picture(str(path), Inches(x), Inches(y)); r, box = p.width / p.height, w / h
    if r > box: p.crop_left, p.crop_right = ((1 - box / r) * k for k in (across, 1 - across))
    else: p.crop_top, p.crop_bottom = ((1 - r / box) * k for k in (down, 1 - down))
    p.left, p.top, p.width, p.height = (Inches(v) for v in (x, y, w, h)); p._element.nvPicPr.cNvPr.set('descr', alt)
    return p


P = 'http://schemas.openxmlformats.org/presentationml/2006/main'
def movie(s, path, poster, x, y, w, h, alt, loop, ms):
    """A film that starts by itself when the slide opens."""
    m = s.shapes.add_movie(str(path), *(Inches(v) for v in (x, y, w, h)), poster_frame_image=str(poster), mime_type='video/mp4')
    m._element.nvPicPr.cNvPr.set('descr', alt); i = m.shape_id
    for t in s._element.findall(qn('p:timing')): s._element.remove(t)
    rep = 'repeatCount="indefinite" ' if loop else ''
    s._element.append(etree.fromstring(f'''<p:timing xmlns:p="{P}"><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>
<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst><p:par><p:cTn id="3" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst>
<p:par><p:cTn id="4" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst><p:par><p:cTn id="5" presetID="1" presetClass="mediacall" presetSubtype="0" fill="hold" nodeType="afterEffect"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>
<p:cmd type="call" cmd="playFrom(0.0)"><p:cBhvr><p:cTn id="6" dur="{ms}" fill="hold"/><p:tgtEl><p:spTgt spid="{i}"/></p:tgtEl></p:cBhvr></p:cmd></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn>
<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst><p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>
<p:video><p:cMediaNode vol="100000"><p:cTn id="7" {rep}fill="hold" display="0"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst></p:cTn><p:tgtEl><p:spTgt spid="{i}"/></p:tgtEl></p:cMediaNode></p:video>
</p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>'''))
    return m


def fade_all():
    for s in prs.slides:
        t = etree.fromstring(f'<p:transition xmlns:p="{P}" spd="med"><p:fade/></p:transition>')
        timing = s._element.find(qn('p:timing'))
        timing.addprevious(t) if timing is not None else s._element.append(t)


# 1. Title
s = slide('The Cabinet of Light II', 'Have this on screen as teams come in. Seat each team at its own screen. Do not hand out any paper yet.')
bg = picture(s, IMG / 'title.jpg', 0, 0, W, H, 'A brick house in Brussels on a wet night, seen from below. Under its stepped gable one wide window is lit'); s.shapes._spTree.remove(bg._element); s.shapes._spTree.insert(2, bg._element)
place_title(s, 0.8, 4.75, 11, 1.2, 60)
text(s, 'Brussels, the night of 23 October 1927', 0.8, 5.95, 10, 0.7, 30)
s.shapes.add_picture(str(ROOT / 'shared/brand/quest-logo-clear.png'), Inches(0.8), Inches(0.6), height=Inches(0.95))

# 2. Story film
s = slide('The story', 'The film plays by itself for 60 seconds, with quiet music. Check the sound before anyone comes in. Nobody speaks in it. All the words stand in the picture, so it also works in a room without a loudspeaker. Let it run to the end and stop there. If it does not start, click it. If it cannot play, tell the story from the next slide.')
movie(s, OUT / 'story-film.mp4', MEDIA / 'story-poster.jpg', 0, 0, W, H, 'Film with music. A wet window in Brussels in 1927, a caretaker fastens a cuff for a man in a hurry, a printed label carries his name, a locked cabinet, four benches with a folded note on each, a label without a name, and a pencil held out', False, 60000)

# 3. The story in words, also for a room where the film cannot play
s = slide('Give her back her name', 'Say it in your own words. This slide can stand in for the film. Theo took the train to be with his daughter, Élise. Tomorrow’s demonstration carries his name, although she made the lens. Her signature is on a glass plate inside the upstairs cabinet. She left a note at every bench. The caretaker has agreed to wait until midnight. Nobody has to know any physics for this. If anyone asks, Theo and Élise are invented, and the meeting is not. A crew that knows The Cabinet of Light I is in the same house on the same night, one floor up.')
picture(s, IMG / 'label.jpg', 7.9, 1.75, 4.65, 4.65, 'A hand lifts a printed label from a desk. It says Projection lens, T. Maes', 0.32)
text(s, [('Tomorrow', {'col': 'attend', 'bold': True, 'gap': 2}), 'The greatest physicists alive will see a new lens. The label says T. Maes.', ('The truth', {'col': 'attend', 'bold': True, 'gap': 2}), 'His daughter Élise made it. She signed the glass, and it is locked in her cabinet.', ('Tonight', {'col': 'attend', 'bold': True, 'gap': 2}), 'Theo is on the train to her. You open the cabinet.'], 0.8, 1.75, 6.6, 4.9, 25, gap=17)

# 4. The task
s = slide('Four marks open the cabinet', 'Point along the four benches. Each one hides a mark, and that mark opens the drawer under it. Make clear that the goal is the cabinet at the back of the workshop, and that the benches have no order. If someone asks how to find a mark, say that finding out how is the game. The ring lens takes the longest to prepare. Give it to a group that likes to draw.')
for i, (img, n, alt) in enumerate([('nickel', 'I', 'The first bench, with a crystal on a post and a brass cup on an arm'), ('helium', 'II', 'The second bench, with a glowing tube and a brass projector'), ('quartz', 'III', 'The third bench, with a glass bulb on a rail'), ('lens', 'IV', 'The fourth bench, with a lantern and an empty clamp')]):
    x = 0.8 + i * 2.99; picture(s, IMG / f'{img}.jpg', x, 1.75, 2.73, 2.73, alt, {'nickel': 0.92, 'helium': 0.5, 'quartz': 0.5, 'lens': 0.24}[img])
    text(s, (n, {'bold': True, 'col': 'attend'}), x, 4.58, 2.73, 0.5, 26, align=PP_ALIGN.CENTER)
text(s, ['Every bench hides a number or a letter, and it opens the drawer.', 'Begin wherever you like. She left you a note at every bench.'], 0.8, 5.35, 11.7, 1.5, 27, gap=7)

# 5. How to play, and who does what
s = slide('How you will play', 'Let the crew split up now. Ten people make a pair for each bench and one pair for the screen and the notebook. Six people are one for each bench, one for the screen and one for the notebook. With seven to nine, double up at the ring lens first. Tell them that nothing on the benches can be broken by trying it. Say your rule on phones now, the same for every team. You give out the stage sheets after the slides, two pages for each bench.')
rows = [('A group for each bench', 'You have two sheets of your own. Start on paper straight away.'), ('A pair at the screen', 'One drives, one keeps the notebook. Swap when a drawer opens.'), ('Try everything', 'Nothing you do on a bench costs time.'), ('No one tells you the method', 'Look, try, compare. Write down how you know.')]
for i, (a, b) in enumerate(rows):
    y = 1.75 + i * 1.3
    text(s, (str(i + 1), {'size': 40, 'bold': True, 'col': 'attend'}), 0.8, y - 0.08, 0.8, 0.9)
    text(s, [(a, {'bold': True, 'size': 28}), (b, {'col': 'soft', 'size': 24})], 1.7, y, 10.8, 1.2, gap=2)

# 6. The clock
s = slide('Forty minutes until midnight', 'The clock starts when the crew has read the letter and presses Look round the workshop. The price of a wrong mark is always on the screen, beside the button. A drawer that is still held fast costs nothing. Say your rule on finishing in overtime.')
text(s, ('40:00', {'size': 115, 'bold': True}), 0.8, 1.7, 5.6, 2.0)
text(s, ('It starts when you do. At midnight the caretaker wants to lock the house.', {'col': 'soft'}), 0.8, 3.75, 4.9, 1.6)
for i, (a, b) in enumerate([('A wrong mark at a drawer', 'takes 15 seconds'), ('A wrong pull of the lever', 'takes 15 seconds'), ('A hint', 'takes 30 seconds'), ('At midnight', 'you play on, in overtime')]):
    y = 1.75 + i * 1.2; panel(s, 6.6, y, 5.95, 1.05)
    text(s, [(a, {'bold': True, 'size': 24}), (b, {'col': 'soft', 'size': 22})], 6.85, y, 5.5, 1.05, gap=0, anchor=MSO_ANCHOR.MIDDLE)

# 7. Hints
s = slide('When you are stuck, take a hint', 'Show them where the Hint button is on the game screen, at the top. The first thing a hint does is check the last mark they tried. It never gives an answer. Every step of the game has its three hints, and after those the button reports how far the crew has come. Facilitators can be asked anything about the screen.')
panel(s, 0.8, 1.75, 4.5, 1.5, 'raised', 'attend')
text(s, ('Hint   +30 s', {'size': 34, 'bold': True}), 0.8, 1.75, 4.5, 1.5, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER)
text(s, ('The button is at the top of the screen.', {'col': 'soft', 'size': 24}), 0.8, 3.5, 4.5, 1.2)
text(s, [('It knows where you are', {'bold': True, 'size': 28, 'gap': 2}), ('Each hint is about the step you are on now.', {'col': 'soft', 'size': 24}), ('It checks your last mark first', {'bold': True, 'size': 28, 'gap': 2}), ('If that was wrong, it says so in red.', {'col': 'soft', 'size': 24}), ('It never gives the answer', {'bold': True, 'size': 28, 'gap': 2}), ('Three for each step, each one sharper. After that it tells you how far you have come.', {'col': 'soft', 'size': 24})], 6.0, 1.75, 6.55, 4.8, gap=20)

# 8. Start
s = slide('Go in out of the rain', 'Hand out the stage sheets. Pages 1, 2 and 11 are for everybody. Pages 3 and 4, 5 and 6, 7 and 8, and 9 and 10 are the four benches, one pair for each group. Keep page 12 back. Let the crew walk in, climb the stairs and read the letter from Élise Maes aloud. Then count down, so that every team presses Look round the workshop together. That starts the clock. Leave this slide up while they play. The next one is for afterwards.')
picture(s, IMG / 'cabinet.jpg', 0, 0, W, 4.55, 'The glass cabinet at the end of the workshop, with a brass lock', 0.5, 0.12)
place_title(s, 0.8, 4.8, 11, 1.0, 54)
text(s, 'The signed glass is locked away. Recover one mark at each bench and open the upstairs cabinet before midnight. Begin wherever you like.', 0.8, 5.85, 11.7, 1.3, 26)

# 9. Afterwards
s = slide('Open the notebook', 'For afterwards. Keep it back until every team has finished. Open the notebook at one changed reading. Ask the crew which change belonged to the apparatus and which belonged to the thing being measured. Then ask how they knew the lens was good enough. There are more questions in the organiser manual. End with the last two lines of the game and give out the sheet Who was there. Decoherence begins where those two lines stop.')
picture(s, IMG / 'pencil.jpg', 7.9, 1.75, 4.65, 4.65, 'A hand holds out a pencil over a label without a name')
text(s, [('A reading that changed', {'col': 'attend', 'bold': True, 'gap': 2}), 'What had changed, the apparatus or the thing you were measuring?', ('Your own glass', {'col': 'attend', 'bold': True, 'gap': 2}), 'How did you know that it was good enough?', ('Her name', {'col': 'attend', 'bold': True, 'gap': 2}), 'Whose work goes under somebody else’s name today?'], 0.8, 1.75, 6.6, 4.9, 25, gap=17)

fade_all()
prs.core_properties.title, prs.core_properties.author = 'The Cabinet of Light II: crew briefing', 'QuEST@EEE'
c = prs.core_properties; c.last_modified_by = c.author; c.comments = ''; c.created = c.modified = datetime.now(timezone.utc).replace(tzinfo=None)   # not the template's
prs.save(OUT / 'cabinet-of-light-ii-briefing.pptx'); print(len(prs.slides), 'slides')
