# How The Cabinet of Light II looks and speaks

The Cabinet of Light I is the master. Its own page is `developer/behind-the-scenes/design-guide/README.md` in its folder, the club's guide is `developer/behind-the-scenes/design-guide/SKILL.md` in The Lost City's folder, and `VISION.md` at the top of the repository has the lessons about pictures and movement. This page holds only what belongs to this game. What was decided, and why, stands in `decision-log.md`. How the game compares with the other three stands in `parity-ledger.md`.

## The place

The same house in Brussels on the same wet Sunday night, 23 October 1927, one flight of stairs further up. Below, somebody looks for the reason why the bands went away. Up here, four benches stand between rainy windows, and a woman's name is missing on a label.

- **The two rooms are sisters.** The same walnut, brass, paper and lamps, the same caretaker, the same clock. A crew that knows the hall must feel at home in the workshop at once, and the other way round.
- **The workshop is one room and the camera walks through it.** It never cuts between two benches. It cuts twice in the whole game, from the front door to the workshop and from the night to the morning.
- **The benches are used.** Scratches, shavings, a repair that was never finished. Everything on them could have been made by hand in 1927.
- **The lamps are the clock.** The caretaker puts one out when ten, five and two minutes are left. The light on the benches stays, so the mood changes and the puzzle does not.
- **An instrument tells the truth.** The needle, the strip, the lines on the board, the blind and every ray in the frame come from the same rules that the drawer checks.
- **The things themselves are the controls.** A crew takes hold of the cup, the ring, the bulb or a corner of the glass. The buttons under the picture do the same for a keyboard and for a finger.
- **Colour is rare.** The workshop is brown and dim, so the violet of the tube, the colours on the rail and the ring of light are events.

## The people

Élise Maes is never seen. She has gone home, because the stairs got too much for her. The crew knows her by her handwriting. She is quick, practical and a little impatient, and she writes lists of things to do. She is proud of the ring lens and does not say so. Theo is away on the night train, and he sends one telegram. The caretaker is only heard, as in the first game. The film shows hands and never a face.

**The story is about whose name stands on the work.** Nobody in it is a villain. The printer made a mistake, and Theo is the first who wants it put right.

## The words

- Short, plain sentences that a person would say. British spelling.
- One name for each thing, on the screen, on paper and on the slides: *workshop*, *bench*, *mark*, *drawer*, *page*, *note*, *gun*, *crystal*, *cup*, *needle*, *bump*, *line*, *slate*, *strip*, *tube*, *coil*, *projector*, *board*, *formula*, *level*, *rail*, *prism*, *bulb*, *blind*, *card*, *curtain*, *candle*, *contacts*, *lantern*, *glass*, *corner*, *frame*, *slot*, *window*, *readings*, *cabinet*, *dial*, *lever*, *label*, *caretaker*.
- What opens a drawer is a *mark*, because two are numbers and two are letters. The first game says *number*.
- She is *Élise Maes* or *Élise*, and her father is *Theo Maes*, *Theo* or, in her notes, *Papa*. Never *the maker*. That is somebody else, in The Lost City.
- The contacts of the desk lamp stand behind *quartz*, never behind glass. Glass would stop their light, and the bench could not work.
- No long dashes, middle dots, semicolons or colons in anything a player reads.
- Never say which line stands at 54 degrees, how many bumps there are, where the red line starts, which light lifts the blind, which way up the card hangs, or what a good glass looks like. A hint may go near it, and never all the way.
- Never say which language the signs in The Lost City are written in. That is a secret of another game.

## The controls every game shares

The bar, the clock, the pause window, the reset and the hint window are described once, in `developer/behind-the-scenes/games/_template/README.md` in The Lost City's folder. This game follows that page. The rooms in its bar are the workshop, the four benches and the cabinet, and an open drawer writes its mark there in chalk.

## The game is silent

A click or a chime could be taken for a clue, so the game makes no sound at all. When the clock strikes twelve, it is written. Sound belongs to the film in the briefing slides. It has the end of the same piano piece as the film of the first game.

## On the screen

Fonts and colours are those of the first game, without any change.

| Use | Font | Colour |
|---|---|---|
| Titles, buttons, labels and numbers | Commissioner | light text `#EEF0EC` on night `#22313F` |
| The story | Cardo | light text on night, or ink `#222A31` on paper |
| Everything Élise writes | Caveat | blue ink `#26375A` on letter paper `#EAE4D4`, or chalk on a board |
| Brass, for the drawer, the lock and the main button | | `#E2C284`, `#B98F4C`, `#6F5126` |
| Something wants attention | with a word beside it | `#D2A04A` |

State is never shown by colour alone. A lamp says *on* or *off*, a reading says *fits* or *not yet*, and the colours on the rail have names. Every movement can be skipped, and with reduced motion switched on nothing travels.

## On paper

The same template as the first game: the same page furniture, type and line widths. Everything Élise wrote is in her hand, everything the printer or the post office made is in type.

- **Drawings are computed.** `tools/make_figures.cjs` takes them from the rules of the game, so a line on the slate, a tick on the scale and a ray through the glass stand where they stand on the screen.
- **What Élise drew looks drawn.** Her sketches come from the same script, with a pen that trembles a little, always in the same way.
- **A page must work in black and white.** Where a colour carries something, its name stands beside it.
- **Paper prepares, the screen proves.** The sheets give a group something to do while it waits. They never hold a reading that only the bench can give.
