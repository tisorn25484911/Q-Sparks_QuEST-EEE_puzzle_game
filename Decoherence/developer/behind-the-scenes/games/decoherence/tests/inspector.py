#!/usr/bin/env python3
"""The director's desk, and the messages to the event hub.

    python3 tests/inspector.py           both parts side by side
    python3 tests/inspector.py desk      one part: desk or hub
"""
from crew import Crew, main, HTML


def desk(p):
    c = Crew(p, '?still3d', 'decoherence-inspector.html'); pg = c.pg; press = lambda t: pg.locator('.director button', has_text=t).first.click()
    c.check('Never project this page' in c.text('.director'), 'the desk warns the facilitator'); names = c.js('CONTENT.hints.steps')
    for s in names:
        press(names[s]['name']); c.rest(500); ok = c.step() == s and c.js("GAME.S.mode") == 'rehearsal' and 'Rehearsal' in c.text('#hud'); c.check(ok, f'{s}: opens as a rehearsal'); c.js("CONTENT.warned = 0"); press('Fill in this step'); c.rest(150)
    c.reach('bridge'); c.js("DIRECTOR.rehearse('bridge', true)"); c.rest(500); press('Fill in this step'); c.key('testBridge'); c.idle(); c.check(c.js('GAME.S.bridge.passed'), 'the filled-in answer is the right one'); c.check(c.js("document.body.classList.contains('show-answers')") is False, 'answers stay hidden until asked for'); press('Answers beside controls'); c.check(c.js("document.body.classList.contains('show-answers')"), 'and then they show')
    c.check(c.js('ENGINE.win(GAME.S)') is False, 'a rehearsal never counts as a win'); press('Successful ending'); c.rest(1200); c.esc(); c.rest(500); c.check(c.js("GAME.S.phase") == 'success', 'the ending can be shown alone'); press('Ferry has docked'); c.rest(1200); c.esc(); c.rest(500); c.check(c.js("GAME.S.phase") == 'timeout', 'so can the other one')
    c.js("DIRECTOR.rehearse('store', true)"); c.rest(300); press('Pause window, checkpoints'); c.rest(200); c.check('Save a checkpoint' in c.text('dialog[open]'), 'the pause window opens from the desk'); c.box('[data-p="go"]'); c.rest(200); press('Full run from the start'); c.rest(600); c.check(c.js("GAME.S.phase") == 'ready', 'a full run starts at the letter'); c.check(c.js("localStorage.getItem('decoherence.v1')") is None, 'the desk never touches a crew’s saved game'); return c.end()


def hub(p):
    c = Crew(p, '?still3d'); c.check(c.js("typeof DIRECTOR") == 'undefined' and 'Never project' not in c.js('document.documentElement.outerHTML'), 'the players’ page has no director’s desk in it')
    # a page that embeds the game, as the hub will, and writes down what it hears
    f = HTML.parent / 'behind-the-scenes' / 'games' / 'decoherence' / 'tests' / 'shots' / 'hub.html'; f.write_text(f'<script>heard=[];addEventListener("message",e=>heard.push(e.data))</script><iframe src="{(HTML / "decoherence.html").as_uri()}?still3d" width="1280" height="720"></iframe>')
    c.pg.goto(f.as_uri()); c.pg.wait_for_function('heard.length > 0', timeout=30000); fr = c.pg.frames[1]; fr.wait_for_function("typeof GAME !== 'undefined' && DC3D.active", timeout=30000); fr.evaluate("GAME.ACT.take()"); c.rest(1500); fr.evaluate("GAME.ACT.beatSkip()"); c.rest(1500); m = c.js('JSON.stringify(heard)'); c.check("decoherence" in m and '"storage"' in m, 'the hub hears which game it is and where the crew stands', m[:200]); c.check(not any(w in m for w in ('16384', 'isolate', 'alternating', 'flips', 'counts')), 'and no answers'); f.unlink(); return c.end()


if __name__ == '__main__': main({'desk': desk, 'hub': hub}, __file__)
