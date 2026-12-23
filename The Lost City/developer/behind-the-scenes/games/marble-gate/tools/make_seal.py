"""Builds the keeper's seal in src/fixture-data.json: the tile board, the words on its plate (in the hall's signs),
the keepers' roll of 1,000 names in Greek alphabetical order with their seals, and which keeper sealed the quantum
service. Run it from the kit's root; it checks the board and the roll before writing.

The board is a 6 by 6 grid of the nine letters the walls teach. Each plate word appears on it exactly once, read
across, back, down, up or on the falling diagonal either way, and the eight tiles no word covers spell the keeper's
name, read like a page. The roll's names are built from real Greek name parts, with a few famous names among them."""
import json, pathlib, random, re

ROOT = pathlib.Path(__file__).resolve().parents[1]
DATA = ROOT / 'src' / 'fixture-data.json'
ORDER = 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ'
BOARD = ['ΔΥΙΟΣΔ', 'ΗΣΟΡΩΣ', 'ΛΣΣΛΙΟ', 'ΟΟΩΔΟΩ', 'ΣΔΡΡΟΣ', 'ΣΟΗΔΙΩ']
WORDS = ['ΔΗΛΟΣ', 'ΥΙΟΣ', 'ΣΩΡΟΣ', 'ΗΡΩΣ', 'ΟΔΟΣ', 'ΩΙΔΗ', 'ΟΛΟΣ']
KEEPER = 'ΔΙΟΔΩΡΟΣ'
DIRS = [(0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)]

def places(word):
    out = []
    for r in range(6):
        for c in range(6):
            for dr, dc in DIRS:
                cells = [(r + dr * i, c + dc * i) for i in range(len(word))]
                if all(0 <= a < 6 and 0 <= b < 6 for a, b in cells) and ''.join(BOARD[a][b] for a, b in cells) == word:
                    out.append(cells)
    return out

def build():
    data = json.loads(DATA.read_text(encoding='utf-8'))
    A = data['archive']
    # the signs for each letter, as the walls teach them
    sign = {}
    for row, cands, word in zip(A['rows'][:2], A['words'][:2], ['ΗΛΙΟΣ', 'ΥΔΩΡ']):
        assert word in cands, (word, cands)
        for s, l in zip(row, word): sign[l] = s
    covered = set()
    for w in WORDS:
        p = places(w)
        assert len(p) == 1, (w, len(p))
        assert set(w) <= set(sign), w
        covered |= set(p[0])
    left = ''.join(BOARD[r][c] for r in range(6) for c in range(6) if (r, c) not in covered)
    assert left == KEEPER, left
    # the roll: compound names from real parts, a few famous names, sorted in the order of the Greek alphabet
    pre = ['ΑΓΑΘΟ', 'ΑΓΗΣΙ', 'ΑΛΕΞΙ', 'ΑΝΔΡΟ', 'ΑΝΤΙ', 'ΑΠΟΛΛΟ', 'ΑΡΙΣΤΟ', 'ΑΡΧΕ', 'ΔΑΜΟ', 'ΔΗΜΟ', 'ΔΙΟ', 'ΕΠΙ', 'ΕΡΜΟ', 'ΕΥ',
           'ΖΗΝΟ', 'ΗΓΗΣΙ', 'ΗΡΑ', 'ΘΕΟ', 'ΘΡΑΣΥ', 'ΙΠΠΟ', 'ΙΣΟ', 'ΚΑΛΛΙ', 'ΚΛΕΟ', 'ΚΤΗΣΙ', 'ΛΥΣΙ', 'ΛΕΩ', 'ΜΕΝΕ', 'ΜΗΤΡΟ',
           'ΝΙΚΟ', 'ΞΕΝΟ', 'ΠΟΛΥ', 'ΠΡΩΤΟ', 'ΠΥΘΟ', 'ΣΩΣΙ', 'ΣΤΡΑΤΟ', 'ΤΙΜΟ', 'ΦΙΛΟ', 'ΦΑΝΟ', 'ΧΑΡΙ', 'ΧΡΥΣΟ', 'ΒΙΟ', 'ΓΛΑΥΚΟ',
           'ΟΛΥΜΠΙΟ', 'ΠΕΡΙ', 'ΤΗΛΕ', 'ΑΝΑΞΙ']
    suf = ['ΔΩΡΟΣ', 'ΚΛΗΣ', 'ΚΡΑΤΗΣ', 'ΜΑΧΟΣ', 'ΝΙΚΟΣ', 'ΣΤΡΑΤΟΣ', 'ΦΙΛΟΣ', 'ΓΕΝΗΣ', 'ΔΗΜΟΣ', 'ΛΑΟΣ', 'ΦΑΝΗΣ', 'ΜΕΝΗΣ',
           'ΞΕΝΟΣ', 'ΔΟΤΟΣ', 'ΚΡΙΤΟΣ', 'ΤΙΜΟΣ', 'ΓΟΡΑΣ', 'ΘΕΟΣ', 'ΛΟΧΟΣ', 'ΒΟΥΛΟΣ', 'ΚΑΡΠΟΣ', 'ΔΙΚΟΣ', 'ΧΑΡΗΣ']
    stem = lambda s: s.rstrip('ΣΟΗΕ')[:3]
    names = {p + s for p in pre for s in suf if stem(p) != stem(s)}
    famous = ['ΑΡΧΙΜΗΔΗΣ', 'ΕΥΚΛΕΙΔΗΣ', 'ΠΥΘΑΓΟΡΑΣ', 'ΗΡΟΔΟΤΟΣ', 'ΘΟΥΚΥΔΙΔΗΣ', 'ΕΡΑΤΟΣΘΕΝΗΣ', 'ΑΡΙΣΤΑΡΧΟΣ', 'ΠΤΟΛΕΜΑΙΟΣ',
              'ΗΡΩΝ', 'ΘΕΩΝ', 'ΥΠΑΤΙΑ', 'ΠΛΑΤΩΝ', 'ΣΩΚΡΑΤΗΣ', 'ΘΑΛΗΣ', 'ΚΙΜΩΝ', 'ΑΝΑΞΑΓΟΡΑΣ', 'ΗΡΑΚΛΕΙΤΟΣ', 'ΕΜΠΕΔΟΚΛΗΣ']
    rng = random.Random(1029)
    keep = {KEEPER, 'ΔΙΟΔΟΤΟΣ', 'ΔΙΟΚΛΗΣ', 'ΔΙΟΓΕΝΗΣ', 'ΔΙΟΔΗΜΟΣ', 'ΚΑΛΛΙΜΑΧΟΣ'} | set(famous)
    pool = sorted(names - keep)
    rng.shuffle(pool)
    roll = sorted(keep | set(pool[:1000 - len(keep)]), key=lambda n: [ORDER.index(ch) for ch in n])
    assert len(roll) == 1000 and len(set(roll)) == 1000
    assert not any(re.fullmatch('.Σ.ΙΣ', n) for n in roll), 'a name would read like the lintel'
    seals, used = [], {'3725', '7443', '4435', '1001', '0010'}
    for n in roll:
        while True:
            s = str(rng.randint(1000, 9999))
            if s not in used: used.add(s); seals.append(s); break
    i = roll.index(KEEPER)
    # the entry just before the keeper parts from his name only where omicron meets omega
    assert roll[i - 1] == 'ΔΙΟΔΟΤΟΣ', roll[i - 2:i + 3]
    data['seal'] = {'board': BOARD, 'words': [''.join(sign[l] for l in w) for w in WORDS], 'keeper': KEEPER, 'place': i + 1,
                    'seal': seals[i], 'order': ORDER, 'roll': [[n, s] for n, s in zip(roll, seals)]}
    DATA.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding='utf-8')
    print('keeper', KEEPER, 'at', i + 1, 'seal', seals[i], 'neighbours', roll[i - 1], roll[i + 1])
    print('first', roll[:3], 'last', roll[-3:])

build()
