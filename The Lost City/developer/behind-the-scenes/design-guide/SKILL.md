---
name: quest-eee-immersive-quantum-experiences
description: Design, implement or critique any QuEST@EEE game, puzzle, interactive simulation, cinematic sequence, physical prop or supporting document. Apply the club's semi-realistic visual style, typography, no-dot interface rules and discovery-led approach to quantum science for first-time players.
---

# QuEST@EEE Immersive Quantum Experiences

## 01  The promise

Give players the experience of living in a world where quantum technology is ordinary infrastructure. Put them in charge of a consequential decision. Let them discover a useful relationship through observation and experimentation. Introduce its scientific name after they can explain what happened in their own words.

Apply this standard to every genre and setting. A hospital, a ship, a museum and a city can each have their own architecture, sounds and history. Carry the family resemblance through typography, credible materials, purposeful motion, legible evidence and player agency. The Marble Gate is one example. Its ancient ruins, locks and storyline belong to that game.

## 02  Before drawing a screen

Write a one-paragraph scene brief. Identify the player’s role, the object they can operate, the decision they face, what happens if they wait and the evidence that would justify action.

Sketch one complete interaction in four frames. Show the untouched object, the player’s intervention, the response and the evidence that remains. Give each visible element a job. Remove any ornament that competes with evidence.

For an existing game, inspect the playable build and trace one successful and one failed attempt against the props and solution book. Record discrepancies before adapting the design.

## 03  Depict a believable world

Use semi-realistic forms, physically plausible motion and selective detail. Establish a human scale with a handrail, handle, chair or familiar tool. Choose a dominant light source and give every object contact shadows. Let the brightest local contrast fall on the decision.

| Subject | Art direction |
|---|---|
| Architecture | Establish a recognizable place with depth, an approach and a destination. Keep geometry and sightlines continuous between shots. |
| Equipment | Show how parts join and move. Put wear at hinges, grips and contact edges. Use material-specific reflections and restrained bevels. |
| People | Use believable anatomy, weight, gaze and gestures. Direct attention through what the character looks at or touches. Give recorded figures a visible playback source. |
| Scientific models | Simplify surfaces while preserving connectivity, orientation, scale labels and meaningful distinctions. Derive exact structures, plots and inscriptions from verified data. |
| Paper and heritage objects | Place ink, relief and damage on the surface. Use grazing light for carvings. Protect distinguishing strokes from texture. Offer a faithful inspection view. |
| Digital overlays | Anchor tracking marks to their source. Reserve a stable screen layer for mission controls. Confine signal interference to the affected display. |

Use real geometry for objects players rotate or examine from several angles. A carefully composed still is suitable for a fixed viewpoint. Avoid stretching a flat picture to imitate a change of perspective. Keep the silhouette legible at thumbnail size.

## 04  Colour, light and identity

Use the supplied QuEST@EEE mark with its original proportions and colour treatment. Place the light mark on a quiet dark field at entry or closing. Leave clear space of at least one quarter of the mark’s height. Keep fictional artifacts faithful to their maker.

Use these starting colours inherited from The Marble Gate. Treat them as production defaults, not a specification of the official logo colours.

| Purpose | Colour |
|---|---|
| Night ground and raised instrument | #22313F and #2B3C4C |
| Structural edge | #4D6477 |
| Main and secondary light text | #EEF0EC and #B7C3CC |
| Paper and ink | #ECEEE8 and #222A31 |
| Confirmed reading on dark and light surfaces | #9CCBBE and #1F5F52 |
| Attention on dark and light surfaces | #D2A04A and #7A5413 |
| Keyboard focus on dark surfaces | #E3B566 |

Choose one scene-specific material accent. Reserve the logo’s violet and blue for club identity or a coherent technology family. Use warm and cool light to establish place and time. Test contrast on the finished composite, including glare and moving backgrounds. Target at least 4.5 to 1 for ordinary text and 3 to 1 for large text, essential graphics and control boundaries. Give every state a written or geometric cue.

## 05  Type system

Use three type families. Bundle licensed files locally for offline games and include their licences. Load the required scripts and weights. Check Greek accents, minus signs, zero, capital O, one, capital I and lowercase l with the actual renderer.

| Family | Role | Fallbacks |
|---|---|---|
| Commissioner | Interface, titles, labels, telemetry, numbers and instructions | Gill Sans, Trebuchet MS, sans-serif |
| Cardo | Narrative documents, verse, inscriptions and historical voices | Iowan Old Style, Palatino Linotype, Palatino, serif |
| Caveat | Human marginalia, working notes and brief personal annotations | Segoe Print, Bradley Hand, cursive |

Use the following CSS pixel defaults at a shared desktop display. Scale relative to the user’s root font size. Preserve the title and room-title ranges from The Marble Gate. Use the remaining sizes as adaptable house defaults.

| Role | Family | Size | Weight | Line height |
|---|---|---:|---:|---:|
| Opening title | Commissioner | 54–96 | 680 | 1.02 |
| Scene title | Commissioner | 40–62 | 660 | 1.08 |
| Instrument heading | Commissioner | 24–30 | 650 | 1.2 |
| Main reading or countdown | Commissioner | 28–40 | 650 | 1.15 |
| Numeric input | Commissioner | 21 | 650 | 1.25 |
| Action label | Commissioner | 18 | 600 | 1.3 |
| Instructions and dialogue | Commissioner | 18 | 420 | 1.55 |
| Secondary metadata | Commissioner | 15–16 | 500 | 1.4 |
| Document prose | Cardo | 21–24 | 400 | 1.5 |
| Carved text | Cardo | 28–44 | 700 | 1.25 |
| Handwriting | Caveat | 26–32 | 400 or 600 | 1.35 |

Use tabular numerals for changing readings. Align decimals, preserve leading zeros and keep units adjacent. Where available set Commissioner FLAR to 20 for body text and 100 for titles. Use sentence case for controls. Reserve widely spaced capitals for short inscriptions. Never place a critical number exclusively in handwriting.

For narrow screens start titles at 36 px and scene headings at 28 px. Keep essential text at least 16 px. For projection start essential text at 24 px and test from the last row. In printed props start body copy at 12 pt, clues at 14–16 pt and headings at 22–30 pt. In a 16:9 briefing deck start body text at 24 pt and titles at 36–44 pt. Check at actual output size.

## 06  No decorative dots

Use whitespace, alignment, a short rule or a line break to separate information. Apply this to game screens, loading states, HUDs, menus, credits, props, documents and slides.

1. Remove round bullets, middle-dot separators, decorative full stops, dotted leaders, status dots, pagination dots, animated typing dots and ornamental particle fields.
2. Use named sections, numbered steps, aligned rows and thin solid rules. For pagination write “Page 2 of 5”. For status write “Archive ready”. For progress show “Reading 3 of 8” or a measured bar.
3. Omit trailing periods from standalone headings, buttons and labels. Keep normal punctuation in sentences, decimal points, filenames, mathematical notation and authentic inscriptions.
4. Preserve functional circles and data marks where their position carries meaning, including atoms, plotted observations and circuit controls. Give unfamiliar marks a legend. A star visible through a window belongs to the scene. A scatter of glowing specks behind a menu adds no information.
5. Avoid emoji and decorative symbol strings. Pair unfamiliar icons with verbs. Never rely on an unlabeled coloured lamp.

## 07  Layout and interaction

Compose around one dominant scene or instrument. Put the immediate task beside its control and leave the result in view. Keep mission time, pause and accessibility in a consistent location. Avoid repeating the same heading across multiple panels.

Use a 4 px base with 8, 12, 16, 24, 32 and 48 px spacing. Start with 16 px mobile gutters, 32–40 px desktop gutters and a 1440 px working width. Keep prose around 50–70 characters per line. Use 8 px control corners and 12 px instrument corners where the material permits. Let paper and stone retain natural edges.

Give active controls at least 44 by 44 CSS pixels and a visible 3 px focus outline. Support keyboard, touch and pointer input. Explain disabled states beside the control. Preserve entered values on recoverable mistakes. Keep a history of readings. Use explicit confirmation for a team reset and keep facilitator tools separate.

## 08  Motion and sound

Let force, distance and material determine motion. Use these timing ranges as starting points. Test them at normal speed on the event hardware.

| Event | Duration | Direction |
|---|---:|---|
| Press or selection | 80–140 ms | Respond immediately, then settle |
| Drawer or view change | 180–320 ms | Maintain spatial continuity |
| Dial, relay or latch | 250–600 ms | Show resistance, contact and a stop |
| Heavy mechanism | 1.2–2.5 s | Release the catch, accelerate, brake and settle |
| Camera reveal | 2–4 s | Begin at the cause and end on the consequence |
| Computation | Driven by the run | Show meaningful stages and leave a receipt |

Move a camera only to reveal new information. Keep it steady during reading and comparison. Avoid perpetual bobbing, indiscriminate bloom, artificial shake and looping glitches. Use contact sounds at contact. Let the environment become quieter when attention is needed. Make every audio clue available visually.

Drive the model, animation, chart, final reading and saved receipt from one run record. A skip must reach the same outcome exactly once. Reduced motion should replace travel with stable before and after views. Give players pause, replay for evidence, mute and a fallback for unavailable 3D rendering. Make the effect of skipping on mission time explicit.

## 09  Teach through a decision

Write the scientific relationship in coordinator language. Then describe what the crew sees, what they can change, what comparison they make and how they can check their answer. Cover formal terminology and try solving the puzzle again.

| Scientific idea | Everyday decision | Evidence to supply |
|---|---|---|
| Phase estimation | Which of two close readings fits the catalogue? | A coarse interval, adjustable resolution and a persistent distribution |
| Amplitude amplification | When should we stop repeating an operation? | A pattern that rises and falls, plus a way to verify a candidate |
| Interference | Which paths reinforce or cancel? | A reference trace and a reversible path adjustment |
| Error correction | Which change best explains the failed checks? | A worked clean example and overlapping parity checks |
| Quantum communication | Does this sample justify accepting the link? | Matched settings, sample counts and a stated tolerance |

Where comparison is central, give classical computation a useful first job. Let the team observe a specific limit such as ambiguous precision or an infeasible forecast. Offer a quantum method whose benefit addresses that limit. Give the player a meaningful trade-off and require independent verification.

Keep the science honest. A classical energy estimate may authorize a stored preparation recipe. It cannot specify an eigenstate by itself. Finer phase bins do not guarantee the desired eigenvalue. Grover search requires a test for a candidate and can overshoot. Separate scripted costs, illustrative data and fictional access codes from algorithmic claims. Never infer hardware speedups from animation length.

## 10  Write clues people can discover

Tell the story in short paragraphs. Place evidence in an identifiable object or bounded clue area. State the goal plainly and let players uncover the method. Give each pair something useful to observe while one person operates the shared screen.

For an unfamiliar rule, provide a small example with different values. For binary carrying, show how two lit positions combine into one position to the left. For a lost language, repeat an inscription beside an unmistakable depiction and supply the necessary mapping. For a prophecy, identify the exact inference supported by each line in the solution book.

Prepare three hints. Point to an object, identify a relationship, then demonstrate an unrelated example. Keep solutions and facilitator shortcuts out of the player materials.

## 11  Release review

1. Trace each required inference to player-visible evidence. Test with someone unfamiliar with the science, notation and language.
2. Inspect a still frame before, during and after each major action. Check light sources, scale, geometry, camera continuity and the stable result.
3. Check fonts offline, decorative dots, digit alignment, focus order, contrast, narrow screens, projection, grayscale print and enlarged text.
4. Try an incorrect entry, a lucky guess, repeated runs, skipped motion, reload, mission completion and reset. Confirm that a new team inherits no answers, receipts or elapsed time.
5. Compare the playable build, physical props, briefing and solution book. Recalculate example outputs. Keep player and coordinator editions distinct.
6. Ask the crew what they changed, why they changed it and what evidence convinced them. Introduce the quantum term through their answer.

When delivering a review, distinguish observed play, implementation checks and proposed changes. For each significant issue give the consequence, the smallest useful correction and a way to test it.
