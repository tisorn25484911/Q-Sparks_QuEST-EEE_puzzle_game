#!/usr/bin/env python3
"""Take the two decks' own pictures of the game again, from the two built files.

    python3 shots.py [name ...]      (every one of them if none is named)

They are described and taken the way docs/manual/figures.py takes the manual's pictures, and the coordinator deck uses many of
those as they are. Needs what figures.py needs. About half a minute. Names with p_ are for the crew and give nothing away: no
coupling read from a survey, dark lamps, no trial energy, no word, no size of the archive, no record and an empty alphabet.
Names with c_ are for coordinators. boxes.json keeps the size of each picture and the places on it that a slide points at.
"""
import json, pathlib, sys
from concurrent.futures import ProcessPoolExecutor

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'docs/manual'))
from figures import BUILT, FIG, FOUND, HALL, READ, photograph, press

LAB, SHUT = dict(size=(1440, 1400), go='lab', left=3420), 'S.fw[0]="A";S.cpl[0]=[0,0,0,0,0,0];'
OPENED = SHUT + 'S.qpe=true;S.svc[0]="quantum";S.prep[0]=DATA.encoding.samples.A.average;'
run, end = 'GAME.ACT.run()', 'GAME.JOB.end()'
often = '''(() => { const n = b => +b.textContent.split(', ').pop(); [...document.querySelectorAll('#job-list button')].sort((a, b) => n(b) - n(a))[0].click(); })()'''   # the most frequent reading
title = lambda t: f"document.querySelector('#job .job-sub').textContent = '{t}'"   # without the energy the sample was prepared at
job = dict(over=['#job-plot svg', 0], close=['#job-plot svg', 1], list='#job-list', cap='#job-cap', file='#job-file button', stepper='#job .job-qubits .stepper', cost='#job-qcost')
DOOR = dict(size=(1440, 1000), go='door', left=900, state=BUILT + FOUND + 'S.notebook={};')
SHOTS = {
    'p_dispatch': dict(size=(1440, 900), desk=True, state='S.started=false;', go='dispatch', area=None, at='1.1,1/30,2', left=3600),
    'p_lab_top': dict(size=(1440, 900), desk=True, state='', go='lab', area=None, at='4,1/30,60', left=3600, parts=dict(rooms='.rooms', hint='[data-act="hint"]', pause='[data-act="pause"]', clock='#clock', trays='.trays')),
    'p_survey': dict(LAB, state='', area='.film', parts=dict(head='.film-head', note='.film-note', scan='.film .scan', verse='.verse-line')),
    'p_bench_locked': dict(LAB, state=SHUT + 'S.svc[0]="quantum";', area='.instrument', parts=dict(fw=['.instrument fieldset', 0], cpl=['.instrument fieldset', 1], svc=['.instrument fieldset', 2], lamps='.lamps', open='[data-act="gate"]', run='[data-act="run"]')),
    'p_bench_open': dict(LAB, state=SHUT + 'S.qpe=true;S.svc[0]="quantum";', area='.instrument', parts=dict(svc=['.instrument fieldset', 2], prep='.instrument .prep', prepare='[data-act="prep"]', run='[data-act="run"]')),
    'p_job_optimiser': dict(LAB, state=SHUT + 'S.svc[0]="classical";', area='#job .job', do=[run, end, press('#job [data-j="cancel"]')] * 2 + [run, end], parts=dict(scan='#job-plot .scan', chart='#job-plot > div:nth-child(2) svg', cap='#job-cap', discard='#job-actions [data-j="cancel"]')),
    'p_job_sampling': dict(LAB, state=OPENED + 'S.qubits[0]=8;', area='#job .job', do=[run, title('Sample A, 8 phase qubits') + ';const R=GAME.JOB.run;R.hold=true;R.pos=.61;R.draw(.61)'], parts=dict(svg='#job-plot svg', scrub='#job-scrub')),
    'p_job_readout': dict(LAB, state=OPENED + 'S.qubits[0]=16;', area='#job .job', do=[run, end, often, title('Sample A, 16 phase qubits')], parts=job),
    'p_lock': dict(LAB, area='.lockplate', state=''.join(f'S.certs[{i}]={{E:{e},dp:1,svc:"classical",fw:"{f}",mask:[0,0,0,0,0,0],run:1}};' for i, (e, f) in enumerate([(-288.4, 'A'), (-280.4, 'B')])), parts=dict(shelf='.shelf', dials='.dials', pull='[data-act="pull"]')),
    'p_nightlog': dict(LAB, state='', area='.nightlog'),
    'p_hall3d': dict(FIG['hall3d'], parts={**{k: f'[data-key="scan-{k}"] .scan-card' for k in ('wallA', 'copyD', 'terminal')}, 'note': '.scan-note'}),
    'p_hall3d_close': dict(FIG['hall_close'], parts=dict(name='.scan-panel .scan-top', read='.scan-panel .scan-read', back='[data-act="hallBack"]')),
    'p_archive': dict(size=(1440, 1000), state=HALL, go='chamber', area='.archive', left=2340, parts=dict(prompt='.screen-line', help='.arch-help', wallA=['.word-field', 0], wallB=['.word-field', 1], wake='[data-act="wake"]')),
    'p_awake': dict(size=(1440, 1000), state=HALL + 'S.arch.woke=S.hall.survey=true;', go='chamber', area='.archive', left=2220, parts=dict(shelves='.shelf-stage', kept='.words-kept', scan=['.mode', 0], cost='.cost-line', grover='.grover-mode')),
    'p_machine': dict(size=(1440, 900), state=BUILT + 'S.shift.view="tune";', go='shift', area='.tune-grid', left=1080, css='.places>div+div,.dial-note,.t-stab{visibility:hidden}.manual{display:none}', parts=dict(dial='.tune-view .shift-stage', reg='[data-f="reg"] .t-set', turns='[data-f="turns"] .t-set', samples='[data-f="samples"] .t-set', estimate='#est-block', run='#run-block')),
    'p_hint_warn': dict(size=(1100, 900), state='S.fw[0]="B";', go='lab', area='#modal', left=3000, do=[press('[data-act="hint"]'), press('#modal [data-h="take"]')]),
    'p_overrun': dict(LAB, state=READ + OPENED + 'S.lamps=[0,0,1,0,0,1];S.qubits[0]=31;', area='.instrument fieldset:has(#bench-qcost)', left=20),
    'p_lintel': dict(DOOR, area='.lintel'),
    'p_alphabet': dict(DOOR, area='.alphabet'),
    'p_picker': dict(DOOR, area='#modal', do=['GAME.ACT.tile({s:"a"})']),
    'p_keypad': dict(DOOR, area='.keypad', do=[press('[data-act="key"][data-v="7"]')]),
    'c_desk_lab': dict(FIG['desk'], parts=dict(goto=['#director h3', 0], shift=['#director h3', 1], view=['#director h3', 2], clock=['#director h3', 3])),
    'c_estimator_25': dict(LAB, inspector=True, state=READ + OPENED + 'S.cpl[0]=DATA.molecules[0].mask.slice();S.qubits[0]=25;', area='#job .job', do=[run, end, often], parts=job),
    'c_seal_roll': dict(FIG['seal'], size=(1440, 1000), area='.seal-roll'),
    'c_keypad': dict(DOOR, inspector=True, area='.keypad', do=[press(f'[data-act="key"][data-v="{k}"]') for k in '744353'])}


def take(name): return name, photograph(SHOTS[name], HERE / 'img' / f'{name}.jpg')


if __name__ == '__main__':
    names, boxes = sys.argv[1:] or list(SHOTS), HERE / 'img/boxes.json'; bad = [n for n in names if n not in SHOTS]
    if bad: sys.exit(f'No such picture: {", ".join(bad)}. The names are: {", ".join(SHOTS)}')
    with ProcessPoolExecutor(4) as pool: done = dict(pool.map(take, names))
    kept = json.loads(boxes.read_text()); boxes.write_text(json.dumps({n: done.get(n) or kept[n] for n in SHOTS}, indent=1))
    print('\n'.join(f"{n}: {b['W']:.0f} x {b['H']:.0f}" for n, b in done.items()))
