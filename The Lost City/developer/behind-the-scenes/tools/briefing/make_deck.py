#!/usr/bin/env python3
"""Build organiser/briefing-slides/q-sparks-briefing.pptx: the story, and how the clock, runs and hints work. Nothing about how to solve anything.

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
KIT = ROOT / 'games/lost-city/assets/media'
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


def picture(s, path, x, y, w, h, alt):
    """Fill the box, cropping the longer side."""
    p = s.shapes.add_picture(str(path), Inches(x), Inches(y)); r, box = p.width / p.height, w / h
    if r > box: p.crop_left = p.crop_right = (1 - box / r) / 2
    else: p.crop_top = p.crop_bottom = (1 - r / box) / 2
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
s = slide('The Lost City', 'Have this on screen as teams come in. Seat each team at its own screen. Do not hand out any paper yet.')
bg = picture(s, IMG / 'orbit3d.jpg', 0, 0, W, H, 'The night side of Earth from orbit'); s.shapes._spTree.remove(bg._element); s.shapes._spTree.insert(2, bg._element)
place_title(s, 0.8, 2.6, 11, 1.2, 60)
text(s, 'A signal from Earth, 2102', 0.8, 3.85, 10, 0.7, 30, 'soft')
s.shapes.add_picture(str(ROOT / 'shared/brand/quest-logo-clear.png'), Inches(0.8), Inches(0.6), height=Inches(0.95))
text(s, 'Earth imagery: Solar System Scope, CC BY 4.0, based on NASA imagery', 0.8, 6.95, 11.7, 0.35, 12, 'soft')

# 2. Story film
s = slide('The story', 'The film plays by itself for 62 seconds, with music. Check the sound before anyone comes in. Let it run to the end. Near the end it takes a few quick looks behind the marble door, so that the crew knows how much more there is, and then the door is shut again. If someone asks about those rooms, say that the door comes first. If the film does not start, click it. If it cannot play, tell the story from the next slide.')
movie(s, OUT / 'story-film.mp4', MEDIA / 'story-poster.jpg', 0, 0, W, H, 'Film with music: war in 2078, a signal from Earth in 2100, the Wayfarer above Earth in 2102, four capsules in a buried laboratory, a marble door that begins to open, quick looks at dark rooms and a second door behind it, and the first door shut again', False, 61800)

# 3. Who you are
s = slide('You are the crew of the Wayfarer', 'Say it in your own words. The war with the Engineered has gone on for twenty-four years. Two years ago a coded signal began to arrive from Earth. The crew has been sent to find out who is calling, and why. Do not say more about what is behind the marble door than the film has shown.')
movie(s, KIT / 'orbit-loop.mp4', KIT / 'orbit-poster.jpg', 7.9, 1.6, 4.65, 4.65, 'Earth at night from orbit, with a signal pulsing from a ruined city', True, 6000)
text(s, [('2078', {'col': 'attend', 'bold': True, 'gap': 2}), 'War begins with the Engineered, far from the Sun.', ('2100', {'col': 'attend', 'bold': True, 'gap': 2}), 'A coded signal repeats from Earth, which no one has called home for a generation.', ('2102', {'col': 'attend', 'bold': True, 'gap': 2}), 'You land in the ruins and follow it down.'], 0.8, 1.75, 6.6, 4.8, 26, gap=20)

# 4. The task
s = slide('A code is hidden in four molecules', 'Point to the capsules, then to the door on the right. Whoever sent the signal hid a code inside the molecules, and that code opens the door. Make clear that the molecules are only the start: most of the game is behind the door. If someone asks what is there, say that the film has shown all that anybody knows. If someone asks how to find the code, say that finding out how is the game.')
movie(s, KIT / 'lab-loop.mp4', KIT / 'lab-poster.jpg', 0, 1.65, W, W * 360 / 1360, 'The buried laboratory: four glass capsules on a bench, and a marble door beside them', True, 6000)
text(s, ['It opens the marble door.', 'What lies behind it could end the war.', ('You have 60 minutes before your landing window closes.', {'col': 'soft'})], 0.8, 5.4, 11.7, 1.65, 27, gap=7)

# 5. How to play
s = slide('How you will play', 'Up to ten people share one screen, so ask the ones at the back to speak up. Tell them that nothing on screen can be broken by trying it. Say your rule on phones and dictionaries now, the same for every team. You give out the first papers after the slides, and the rest as the crew gets further.')
rows = [('One screen, shared', 'One person drives, and everyone decides. Swap when you like.'), ('Paper for everyone', 'Each group holds something the others need. Say aloud what you see.'), ('Rooms open one by one', 'You will get more papers as you go.'), ('No one tells you the method', 'Look, try, compare. The clues are all in front of you.')]
for i, (a, b) in enumerate(rows):
    y = 1.75 + i * 1.3
    text(s, (str(i + 1), {'size': 40, 'bold': True, 'col': 'attend'}), 0.8, y - 0.08, 0.8, 0.9)
    text(s, [(a, {'bold': True, 'size': 28}), (b, {'col': 'soft', 'size': 24})], 1.7, y, 10.8, 1.2, gap=2)

# 6. The clock
s = slide('The mission clock', 'The clock starts when the crew presses Start the mission. Reading and talking use only the time they take. Say your rule on finishing in overtime.')
text(s, ('60:00', {'size': 115, 'bold': True}), 0.8, 1.7, 5.6, 2.0)
text(s, ('It starts when you do, and it does not stop.', {'col': 'soft'}), 0.8, 3.75, 4.9, 1.2)
for i, (a, b) in enumerate([('Running a machine', 'takes extra time off the clock'), ('A wrong try at a lock', 'usually takes 10 or 15 seconds'), ('A hint', 'takes 2 minutes'), ('At zero', 'you play on, in overtime')]):
    y = 1.75 + i * 1.2; panel(s, 6.6, y, 5.95, 1.05)
    text(s, [(a, {'bold': True, 'size': 24}), (b, {'col': 'soft', 'size': 22})], 6.85, y, 5.5, 1.05, gap=0, anchor=MSO_ANCHOR.MIDDLE)

# 7. Runs
s = slide('A bigger run costs more time', 'The clip shows made-up prices. Point to the clock as each run is pressed. Tell them the real price is always on screen before they start, and that a long run asks first. How much time an answer is worth is for the whole crew to decide, not only the person at the keyboard. Do not say which machine is better or what size to choose.')
movie(s, MEDIA / 'clock.mp4', MEDIA / 'clock-poster.jpg', 0.8, 1.6, 7.6, 7.6 * 9 / 16, 'Animation: three runs of growing size take more and more time off the mission clock', True, 12000)
text(s, ['The price is on screen before you start.', 'On some machines, one step up doubles it.', 'Bigger is not always better. Agree how sure you need to be.'], 8.8, 1.75, 3.75, 4.6, 25, gap=20)
text(s, ('Nothing is refused for lack of time. A long run asks you first.', {'col': 'soft', 'size': 24}), 0.8, 6.25, 11.7, 0.8)

# 8. Hints
s = slide('When you are stuck, take a hint', 'Show them where the Hint button is on the game screen, at the top. The first thing a hint does is check what they have entered. It never gives an answer. Every step of the game has its three hints, and after those the button reports how far the crew has come. Facilitators can be asked anything about the screen.')
panel(s, 0.8, 1.75, 4.5, 1.5, 'raised', 'attend')
text(s, ('Hint   +2 min', {'size': 34, 'bold': True}), 0.8, 1.75, 4.5, 1.5, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER)
text(s, ('The button is at the top of the screen.', {'col': 'soft', 'size': 24}), 0.8, 3.5, 4.5, 1.2)
text(s, [('It knows where you are', {'bold': True, 'size': 28, 'gap': 2}), ('Each hint is about the step you are on now.', {'col': 'soft', 'size': 24}), ('It checks your work first', {'bold': True, 'size': 28, 'gap': 2}), ('If something you entered is wrong, it says so in red.', {'col': 'soft', 'size': 24}), ('It never gives the answer', {'bold': True, 'size': 28, 'gap': 2}), ('Three for each step, each one sharper. After that it tells you how far you have come.', {'col': 'soft', 'size': 24})], 6.0, 1.75, 6.55, 4.8, gap=20)

# 9. Start
s = slide('Start the mission', 'Hand out pages 1 to 6 of the stage sheets. Read the dispatch on the game screen aloud. Then count down, so that every team presses Start the mission together.')
picture(s, IMG / 'lab3d.jpg', 0, 0, W, 5.0, 'The buried laboratory')
place_title(s, 0.8, 5.3, 11, 1.0, 54)
text(s, 'Your landing window closes in sixty minutes.', 0.8, 6.35, 11, 0.6, 28)

fade_all()
prs.core_properties.title, prs.core_properties.author = 'The Lost City: crew briefing', 'QuEST@EEE'
c = prs.core_properties; c.last_modified_by = c.author; c.comments = ''; c.created = c.modified = datetime.now(timezone.utc).replace(tzinfo=None)   # not the template's
prs.save(OUT / 'q-sparks-briefing.pptx'); print(len(prs.slides), 'slides')
