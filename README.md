# QSparks Quantum Escape Rooms

**Three cooperative browser games by QuEST@EEE at Nanyang Technological University**

At a quarter to midnight in Brussels, a caretaker stands guard over a covered experiment. Nearly a century later, a student boards the first ferry with six weekends of work in a sample case. In 2102, a signal from a ruined Earth is still repeating.

Each story gives the crew a different reason to ask the same question. **When do you have enough evidence to trust what a machine tells you?**

The games follow quantum physics from the first surprising observations, through the difficulty of controlling a quantum system, to a future where people rely on quantum computers. They can be played independently or in chronological order. No prior quantum physics is required.

**Play now at [qsparksquest.vercel.app](https://qsparksquest.vercel.app).** Press **Explore freely**, give yourselves a name and choose a story. For a hall full of crews, a host opens a room and every team joins with a code. One crew can also play offline from a single file. [How to run](#how-to-run) covers it all.

## Choose a game

| Game | Setting | Crew | Mission clock | Main challenge |
|---|---|---|---:|---|
| [The Cabinet of Light](The%20Cabinet%20of%20Light/) | Brussels, 1927 | 6–10 | 15 min | Question an observation |
| [Decoherence](Decoherence/) | A harbour laboratory, present day | 10, in five pairs | 20 min | Diagnose a fading signal |
| [The Lost City](The%20Lost%20City/) | Earth, 2102 | 6–10 | 60 min | Decide how much evidence is enough |

Each team shares one computer and a set of printed papers. The three clocks total **95 minutes**. Allow extra time for introductions, changing materials and discussion.

## The Cabinet of Light

*The past / A mystery in an exhibition hall*

Theo Maes has left on the night train. His daughter is about to have her first child, and he has entrusted the hall to its caretaker. Four experiment benches stand between the crew and a glass cabinet. Theo has left a warning about the last one.

The opening game makes a virtue of its small setting. A line of colour, a loose filter and a twitch of a meter are enough to start an argument. The first three benches can be tackled in any order, giving groups time to compare notes on paper while someone else operates the apparatus. By the time the crew gathers at the fourth bench, the question has changed. What exactly did Theo see?

The most satisfying touch is the way his notebook brings the family story back into the room. Players who rush past the handwriting to collect numbers may find themselves reading every word again.

**What players should take away.** A pattern of spectral lines can identify a gas. Changing the brightness of light and changing its colour can have very different effects. Most importantly, the apparatus used to learn about a particle’s path can change the pattern that appears on the screen.

[Player papers](The%20Cabinet%20of%20Light/players/) / [Organiser materials](The%20Cabinet%20of%20Light/organiser/) / [Game files](The%20Cabinet%20of%20Light/developer/html/)

## Decoherence

*The present / The last run before dawn*

Nok has one hour booked at a beamline across the harbour. By the time her ferry docks, she needs to know which scan to try first. Her colleagues have a model of the magnetic film she has made. Their workstation cannot hold the full calculation, and the quantum simulator has started giving readings they no longer trust.

This is the quietest of the three games and the strongest for a team of ten. Each pair holds part of the calibration record. At the phase bridge, everyone can have a convincing explanation for their own reading and still disagree about the machine as a whole. A reference signal that seemed incidental suddenly matters.

The most revealing moment comes after the crew makes a repair. Somebody still has to ask whether the old reading is any good. That question gives the title its meaning and the closing experiment its purpose.

**What players should take away.** Every extra spin doubles the memory needed by the lab’s full state-vector method. A quantum simulator offers another way to study the system, provided the crew can preserve and verify its coherence. Players learn to distinguish a turning signal from a fading one and use repeated measurements to recommend a scan. The prepared teaching data illustrate the reasoning. They do not demonstrate a computational speedup.

[Player papers](Decoherence/players/) / [Organiser materials](Decoherence/organiser/) / [Game files](Decoherence/developer/html/)

## The Lost City

*The future / An expedition beneath a ruined Earth*

In 2102, scouts from the *Wayfarer* follow a repeating signal into a buried laboratory. They find four molecular specimens, a marble doorway and an archive whose index has disappeared. Someone went to considerable trouble to leave a message. The crew has an hour to learn how to read it.

The longest game asks the most of its players. Early on, a more precise energy estimate looks irresistible until the crew sees what it costs. Later, inscriptions and conflicting accounts demand a different kind of attention. Details that one person dismissed can become the evidence another person needs.

The standout sequence is *The Last Shift*. A damaged search machine can give an unreliable result even when its controls look right. Another sample might settle the argument, but every minute spent at the machine is a minute the crew will no longer have at the inner door. The best part of the scene is the conversation around the keyboard.

**What players should take away.** Precision has a cost. Quantum phase estimation and Grover’s search address different computational problems. An ideal prediction and a noisy measurement can disagree, and a sensible decision depends on the quality of the evidence as well as the time left.

[Player papers](The%20Lost%20City/players/) / [Organiser materials](The%20Lost%20City/organiser/) / [Game files](The%20Lost%20City/developer/html/)

## Playing the trilogy

Start with **The Cabinet of Light** for the quickest introduction. Choose **Decoherence** for a short workshop where everybody should have evidence to contribute. Give **The Lost City** a session of its own if you want the full narrative and room for debate.

Together, the games work because each one complicates a lesson from the last. In Brussels, the crew discovers that an experiment can change what it reveals. At the harbour, they have to stop unwanted interactions from washing out a signal. By 2102, they must make a decision while some uncertainty remains.

The main challenge for a large group is keeping the people away from the screen involved. Rotate the operator and ask someone holding a paper clue to predict the next result before the team commits.

## How to run

There are three ways. The website is the quickest, a file works without the internet, and your own computer is the place to try things out.

**Read the details, with screenshots, in the [QSparks manual](mannual/qsparks-manual.pdf).** Part 1 is for players and Part 2 for hosts. Part 3 helps you run everything on your own computer, and Part 4 is for whoever looks after the website. Players should stop after Part 1, because the rest gives the stories away.

### On the website

Open **[qsparksquest.vercel.app](https://qsparksquest.vercel.app)**. Nobody needs an account or an email address.

| You want to | Press | You need |
|---|---|---|
| Play without a host | **Explore freely** | A name for your team |
| Play at an event | **Join a room** | The room code from the big screen |
| Run an event | **Host a room** | The hosting code, which the organisers share |

To run an event:

1. Press **Host a room** and type the hosting code.
2. Press **Open a new room**, give it a name and press **Open the room**.
3. Press **Show it on the projector**. The big screen now shows the web address, the room code and a picture to scan.
4. Teams type the code and a name, and they are in. Your desk counts them while you wait.
5. When everybody is there, press **Start the clock**.

A room holds up to ten teams, and every team needs one laptop. Each team chooses its own story. You see where they stand and who has raised a hand, and one press sends every team its own next hint. Print the papers beforehand, or choose **On the screen** under **More settings**.

[Watch an evening in 78 seconds](mannual/qsparks-demo-evening.mp4). In the film the host still lets each team in by hand, which is now a choice under **More settings**.

### One game from a file

1. Download and extract the repository, or clone it locally.
2. Open the chosen game’s `organiser/` folder. Read the manual there and prepare the papers in `players/`. Keep later clues covered until the game calls for them.
3. Open the player file below in a current desktop browser. The games run offline without a server or account.
4. Show the briefing, distribute the opening papers and start the clock when the crew is ready.

| Game | Player file inside the game folder | Hint cost |
|---|---|---:|
| The Cabinet of Light | `developer/html/cabinet-of-light.html` | 30 seconds |
| Decoherence | `developer/html/decoherence.html` | Free |
| The Lost City | `developer/html/lost-city.html` | 2 minutes |

**Keep the inspector off the shared screen.** Files ending in `-inspector.html` expose answers and controls for rehearsal. For The Cabinet of Light, use the player file above instead of the older December demo.

### The website on your own computer

The website is built from the folder [hub](hub/). Run it yourself to practise, to change something, or to play in a hall without internet.

1. Install [Node.js](https://nodejs.org/) 20.9 or newer. The website brings its own database.
2. Open a terminal in the top folder of the repository and start it.

   ```sh
   cd hub
   npm install
   npm run dev
   ```

3. Open `http://localhost:3100` to see what a team sees. The host’s page is `http://localhost:3100/host`, and the terminal shows its hosting code.
4. Open a second terminal in `hub/` and type `npm run seed`. Eight pretend teams knock at a practice room. Let them in, start the clock, and some of them will soon need you.

Only your own computer can open these pages, and nothing you do there reaches the website. Part 3 of the manual shows how to let other laptops in. To stop, press Control and C in the terminal.

**Rehearse before the day.** Only simulated teams have played in a room so far. Try it with volunteers in the real hall, open the website the day before, and keep the game files at hand in case the network fails. This repository also holds the answers, so write private puzzles if there will be prizes.

[Host’s guide](hub/docs/host-guide.md) / [Put it online or take it over](hub/docs/staging.md) / [Private puzzles](hub/docs/release.md#private-puzzles-for-an-event-that-counts) / [What is tested](hub/docs/handover.md)

## Find your way around the repository

Each game has three main folders. The developer folder separates the playable files from their source.

| Folder | Who it is for | What you will find |
|---|---|---|
| `players/` | The crew | Story sheets, props, reference material or team packets |
| `organiser/` | The host | Running instructions, briefing materials and solution books |
| `developer/html/` | Players and testers | Standalone game and inspector builds |
| `developer/behind-the-scenes/` | Contributors | Game source, artwork, configuration, tests and build tools |

The rest of the repository belongs to all three games.

| Place | Who it is for | What you will find |
|---|---|---|
| `hub/` | Hosts and contributors | The website for all three games, with its server, tests and guides |
| `mannual/` | Everyone | The QSparks manual and the film of an evening |
| `VISION.md` | Contributors | What the event should become and what is still to do |

Contributors should start with the game’s `HANDOFF.md` and `game.json` under `developer/behind-the-scenes/games/`. Change the source and rebuild the release files. If a clue changes, check the printed copy, hints and solution book against the same build. Then run `npm run build` in `hub/`, because the hub takes its rules and words from the same source.

## After the final door

Ask someone who spent most of the game away from the keyboard to answer one question from each story.

- **Brussels** — What did the apparatus change when you tried to find out more?
- **The harbour** — What convinced you that the repaired instrument could be trusted?
- **Earth** — When would you spend another minute on a measurement, and when would you act?

If the crew can disagree about the last question and defend both choices with evidence, the games have done their job.
