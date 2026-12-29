# The room, the cameras and the shots

![The workshop from above. Every camera is a small wedge with its name, and beside each bench stand the names of the things on it.](plan.jpg)

`python3 tools/plan.py` draws this plan again from the finished page. Run it when a bench or a camera has moved.

The wedges are the views. `CABINET3D.view('helium')` walks to one, and `CABINET3D.view('helium', {cut: true})` stands there at once. The white names are the things that a hand can take. The page finds them with `CABINET3D.spots()` and hangs its tags on them.

The house in the rain is a set of its own, with four cameras: `out.street`, `out.gate`, `out.steps` and `out.door`. The lenses are those of an ordinary camera, from 31 to 67 mm.

## The shots

| From | To | What the eye is on | What starts it | How long |
|---|---|---|---|---|
| The house | The letter | The lit window, the gate, the door, then her cabinet | Go in out of the rain | 12.3 s |
| The letter | The workshop | The four benches, the cabinet at the far end | Look round the workshop | 2.9 s |
| The workshop | A bench | The thing in the middle of the bench | A name tag, or the bench itself | 0.95 s and 0.26 s for every metre |
| A bench | The same thing, close | Meter, board, blind or drawing frame | Its tag, or the thing itself | 1.2 s |
| A close look | The bench | The same thing, so that nobody has to search for it | Back to the bench | 1.2 s |
| A drawer opens | The workshop | The slate beside the cabinet, where the mark appears | Take the page | As far as a walk |
| The workshop | The lock | The four wheels | The tag on the cabinet | As far as a walk |
| The lock | The open cabinet | The glass with the name | The lever, when all four marks are right | 7.9 s |
| The open cabinet | The morning | The ring of light on the cloth | Let it be morning | 1.5 s, through black |
| The morning | The last view | The whole room with the ring | See what became of it | 4.2 s |

Skip and Esc end every passage that is longer than three seconds, and the crew stands where it would have ended. With reduced motion every walk is a cut and every thing that moves is at its end at once. Without 3D a still for each place takes over (`assets/stills`), with the same names.

While the crew measures, the camera stands. As in Cabinet I it breathes by a pixel or two and follows the mouse by a few centimetres. With reduced motion it does neither.
