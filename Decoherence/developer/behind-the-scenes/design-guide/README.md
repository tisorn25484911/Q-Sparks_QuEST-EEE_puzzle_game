# How Decoherence looks and speaks

The club's own guide is `developer/behind-the-scenes/design-guide/SKILL.md` in The Lost City's folder, and `VISION.md` at the top of the repository has the lessons about pictures and movement. The Lost City is also the standard for how a finished picture should look. This page holds only what belongs to this game.

## The present

Our games are one story told at three times, and each time has its own light. The Cabinet of Light I and II are the past: Brussels in 1927, brass and brown lamplight. The Lost City is the future: 2102, green marble under black space. **Decoherence is the present.** Everything in it could be bought or built today, and a crew should be able to believe that somebody works there.

So the present is steel blue and cold white, in the hour before sunrise. It is quiet and wide, and a little lonely: cast concrete, dark glass, long thin lines of light, and a harbour far below that goes on without us. The calm, cold pictures of the series *3 Body Problem* and *Three-Body* were in our minds for the mood. Nothing was copied from them.

- **Three warm things.** A lamp over the notebook, the amber crystal, and the lit windows of the ferry. They stand for the people. Whatever else is warm has to earn it.
- **Darkness is part of the picture.** Light falls in pools, and most of the room is left alone. But black is never quite black, because the game is shown on a projector.
- **Glow is rare.** Only a lamp that you look into has a glow, and nothing has an outline.
- **The thin moon** hangs in the window at 05:40. The Lost City has the same crescent.

## The place

A laboratory above a harbour. The window is the clock: the sky warms and the ferry crosses while the crew works. The last picture is the first one again, with the sun on the sill.

- **Light tells the story.** A lamp on a machine is lit only when it says something. The amber crystal stays dull until the report is signed.
- **The camera walks.** It never cuts inside the laboratory. Each stage has a place to stand. Only a call from the ferry cuts away, and then it cuts back.
- **An instrument shows what was measured, and nothing else.** A port stays empty until it has been read.
- **The cold stage stays closed.** A cutaway shows what is inside, and a sign on it says that it is one.
- **Used things are photographs, instruments are ours.** The notebook, the green case and the plant come from photographed models. The machines are built in code, because their labels and lamps have to tell the truth.
- **One set of materials.** Every instrument takes its paint and metal from `art3d/src/stuff.js`: graphite, black, white, satin aluminium, steel, copper. Add a material there or not at all.
- **The light is worked out beforehand.** `art3d/make_light.py` follows the light of the real lamps round the real room and keeps it in four small pictures. The page mixes them as the morning comes. Move something that stands still, and the light has to be worked out again.
- **The bench is a black mirror.** It shows what stands on it and the window behind. That is where the room gets its depth, so keep its middle clear.

## The people

Nobody is ever shown whole. The picture shows a hand at work, or a face close up and half in the light, and it cuts between that face and what the person sees. A close face that hardly moves is believed. A whole figure walking across a room is not. Nok and Imani are not modelled on anyone.

Nok is quick and a little tired. Imani is careful and says less.

## The words

- Say who needs what, and by when, before anything else.
- Short sentences, and plain ones. British spelling.
- One name for each thing, on the screen, in the room and on paper: *workstation*, *rack*, *quantum simulator*, *qubit*, *phase bridge*, *channel*, *port*, *house signal*, *qubit monitor*, *survival*, *motor line*, *bypass*, *strip*, *change*, *report*, *amber crystal*. A strip is never a shot or a record, and a bypass is open or closed.
- A refusal says what to look at again. It never says which part is wrong.
- Never write that the quantum computer was faster, that it tried every answer at once, or that the film has been proven to do anything.

## The controls every game shares

A crew that has played one of our games should find its way in the next one. The bar, the clock, the pause window, the reset and the hint window are described once, in `developer/behind-the-scenes/games/_template/README.md` in The Lost City's folder. This game follows that page and differs in four things:

- *Hint* has the word *free* where the other games have a price, because here the game ends at zero and a price would take time that nobody can win back. After 75 quiet seconds the word changes to *ready*.
- *Evidence* stands between *Hint* and *Pause*. It opens everything the crew has found, and their papers.
- At zero the ferry docks. If the crew goes on, the clock counts on behind the word *Practice*. The other games say *Overtime*.
- The pause window has a quiet row under its two buttons, for the checkpoints.

## The game is silent

The game makes no sound. A click or a chime could be taken for a clue, and a crew that talks would miss it anyway. What happens is shown and written.

Sound belongs to the film on slide 4. It has quiet music that changes with the pictures, and a few recorded sounds where something is seen to touch: the lid of the case, the pencil, the water. Nobody speaks. Where each recording comes from is in `games/decoherence/art3d/film/sound/SOURCES.md`.

## On the screen

| Use | Font | Colour |
|---|---|---|
| Titles, buttons, labels, numbers, and what people say | Commissioner | light text `#EEF0EC` on night `#1A242C` |
| The story, the letter and the papers | Cardo | light on the picture, ink `#222A31` on paper |
| Handwriting | Caveat | ink |
| Something is right | with a word beside it | `#9CCBBE` |
| Something wants attention | with a word beside it | `#D2A04A` |

The page is the same night as the room. A panel is dark glass with one thin line of light along its top, like the lamps on the ceiling. It has no screws, no glow and no frame in the frame.

The picture has three places. It fills the page while somebody speaks, it hangs in a frame above the work, and on the first page and the last ones it stands beside the words. Words stand on the dark side of the picture and never on a label inside it.

One thing to do at a time. State is never shown by colour alone: a port says BRIGHT or DARK, and an arrow has U or D under it. Every movement can be skipped, and with reduced motion switched on nothing travels.
