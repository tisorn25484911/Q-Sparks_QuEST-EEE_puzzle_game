<p align="center"><em>QuEST@EEE at Nanyang Technological University presents</em></p>

<h1 align="center">QSparks Quantum Escape Rooms</h1>

<p align="center">Three nights, four rooms, one question.<br><strong>Can you trust the answer?</strong></p>

<p align="center"><a href="https://qsparksquest.vercel.app"><strong>Play QSparks</strong></a> / <a href="mannual/qsparks-manual.pdf">Read the manual</a> / <a href="hub/docs/host-guide.md">Host an evening</a></p>

Gather six to ten people around one laptop, share out the clues and race the clock. Nobody needs to know any quantum physics. The stories follow each other from the past to the future, and you can start with any of them.

<br>

---

<h2 align="center">The Cabinet of Light I</h2>

<a href="https://qsparksquest.vercel.app"><img src="mannual/trailer/1927.jpg" width="100%" alt="Brussels on a wet night. Behind an open gate, stone steps lead up to a red door with a lamp beside it."></a>

<p align="center"><strong>Brussels, 1927</strong><br>15 minutes / Difficulty 2 of 5</p>

Theo Maes builds instruments for physicists. Tonight his daughter is having her first child, and the night train would not wait. So he wrote to whoever will show his experiments in the morning. That is you. His finest one worked on Thursday, and on Friday it was gone. Find out why, and open his glass cabinet before the caretaker locks the hall at midnight.

<p align="center"><em>What did humanity discover about nature that made quantum computing possible?</em></p>

<br>

---

<h2 align="center">The Cabinet of Light II</h2>

<a href="https://qsparksquest.vercel.app"><img src="mannual/trailer/upstairs.jpg" width="100%" alt="A hand in a white cuff holds up a printed label. It says Projection lens, T. Maes. Beside it lies a page of sums in another hand."></a>

<p align="center"><strong>Upstairs, the same night</strong><br>40 minutes / Difficulty 4 of 5</p>

The printer has sent the label for tomorrow’s lens. *Projection lens, T. Maes.* It is a handsome label, and it is wrong. His daughter Élise made that lens. She signed the glass with her own hand and locked it in her cabinet. Get her four benches to speak, draw a lens of your own, and put her name where it belongs before the room fills up in the morning.

<p align="center"><em>How many bad lenses does it take to make a good one?</em></p>

<br>

---

<h2 align="center">Decoherence</h2>

<a href="https://qsparksquest.vercel.app"><img src="mannual/trailer/today.jpg" width="100%" alt="A dark harbour before sunrise, seen from the deck of a ferry. One window is lit on the far side. A hand holds a phone that is calling the Harbour Materials Lab."></a>

<p align="center"><strong>A harbour, today</strong><br>20 minutes / Difficulty 3 of 5</p>

The phone rings at twenty to six, while it is still dark. Nok is on the first ferry, with six weekends of work in a small green case and one hour at an instrument on the far shore. The machine that could tell her what to look for stands in the room behind you, colder than outer space, and its signal is fading. Share out the clues, find out why, and give her an answer before the ferry docks.

<p align="center"><em>If quantum computing is possible, why is it so difficult to build a reliable machine?</em></p>

<br>

---

<h2 align="center">The Lost City</h2>

<a href="https://qsparksquest.vercel.app"><img src="mannual/trailer/2102.jpg" width="100%" alt="The scout ship Wayfarer above the night side of Earth. Below it a signal pulses in the dark."></a>

<p align="center"><strong>Earth, 2102</strong><br>60 minutes / Difficulty 5 of 5</p>

The signal has been repeating for two years. It comes from Earth, and nobody has called Earth home for a generation. Under a ruined city you find a laboratory where the power still runs. Four molecules wait there in glass, and behind them stands a marble door far older than everything around it. Somebody hid the key in this room, and was sure that you would come for it. Your landing window closes in an hour.

<p align="center"><em>If humanity finally succeeds in building one, what problems would we use it to solve?</em></p>

<br>

---

## Play

Open **[qsparksquest.vercel.app](https://qsparksquest.vercel.app)**. Nobody needs an account or an email address.

| You want to | Press | You need |
|---|---|---|
| Play without a host | **Explore freely** | A name for your team |
| Play at an event | **Join a room** | The room code from the big screen |
| Run an event | **Host a room** | The hosting code, which the organisers share |

Bring pencils and scrap paper, and for The Cabinet of Light II a calculator and four rulers. The Cabinet of Light I is the quickest way in. With 90 minutes, play The Cabinet of Light II and then Decoherence. All four take about three hours.

**The [manual](mannual/qsparks-manual.pdf) shows every step in pictures.** Players should stop after Part 1, because the rest gives the stories away.

## Play without the internet

Download this repository and open a game in a desktop browser. Print the papers for a bigger group, so that everyone holds a clue.

| Game | Open this file | Papers | For the host |
|---|---|---|---|
| The Cabinet of Light I | [cabinet-of-light.html](The%20Cabinet%20of%20Light/developer/html/cabinet-of-light.html) | [players](The%20Cabinet%20of%20Light/players/) | [organiser](The%20Cabinet%20of%20Light/organiser/) |
| The Cabinet of Light II | [cabinet-of-light-ii.html](The%20Cabinet%20of%20Light%20II/developer/html/cabinet-of-light-ii.html) | [players](The%20Cabinet%20of%20Light%20II/players/) | [organiser](The%20Cabinet%20of%20Light%20II/organiser/) |
| Decoherence | [decoherence.html](Decoherence/developer/html/decoherence.html) | [players](Decoherence/players/) | [organiser](Decoherence/organiser/) |
| The Lost City | [lost-city.html](The%20Lost%20City/developer/html/lost-city.html) | [players](The%20Lost%20City/players/) | [organiser](The%20Lost%20City/organiser/) |

The organiser folders hold the answers, and so does every file that ends in `-inspector.html`.

## Before you invite people

**No crew has played these rooms yet.** The minutes and the difficulty are our own estimates. Let a friendly crew try them first, rehearse in the real hall, and keep the game files at hand in case the network fails. Anyone can read the answers here, so write [private puzzles](hub/docs/release.md#private-puzzles-for-an-event-that-counts) if there will be prizes.

## Change something

Each game keeps its source under `developer/behind-the-scenes/`, and the `HANDOFF.md` beside it says how to build it. The website is in [hub](hub/). With [Node.js](https://nodejs.org/) 20.9 or newer, this starts it on your own computer.

```sh
cd hub
npm install
npm run dev
```

Teams go to `http://localhost:3100` and the host to `http://localhost:3100/host`. The terminal shows the hosting code.

[The website in detail](hub/README.md) / [Put it online or take it over](hub/docs/staging.md) / [What is tested](hub/docs/handover.md) / [Where this is going](VISION.md)

<p align="center"><sub>The pictures come from the games. Earth and Moon imagery by <a href="https://www.solarsystemscope.com/textures/">Solar System Scope</a>, based on NASA imagery, cropped and recoloured, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</sub></p>
