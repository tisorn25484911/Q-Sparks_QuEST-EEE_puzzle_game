# Q-Sparks: Quantum City Recovery

Story puzzle games about quantum technology, by QuEST@EEE. Each team plays around one shared screen, with printed papers on the table. No knowledge of quantum physics is needed.

## The games

| | [The Lost City](The%20Lost%20City/) | [Decoherence](Decoherence/) |
|---|---|---|
| **The story** | It is 2102. A signal repeats from ruined Earth, and your crew follows it down to a buried laboratory and a marble door | A scientist is on the first ferry of the morning with one booking at an instrument across the harbour. Your crew has until she lands to tell her what to measure |
| **Players** | 6 to 10 | 10, in five pairs |
| **Clock** | 60 minutes | 20 minutes |
| **Time to plan for each team** | 80 minutes | 30 minutes |
| **Play** | `lost-city.html` | `decoherence.html` |
| **State** | Edition 3.1, tested by script | Edition 1.0, tested by script |

No crew has played either of these editions yet, so the times are planned and not measured.

## Play

1. Download or clone the repository.
2. Open the game's folder, then `developer/html/`.
3. Open the game's file in a current desktop browser. We test in Chrome. There is nothing to install, and it works without a network.

The file beside it that ends in `-inspector.html` is for organisers. It shows every answer, so never project it.

If the 3D pictures are too slow, add `?no3d` to the end of the address.

## Find your way

Both games are arranged in the same way.

| I want to | Open in the game's folder | Start with |
|---|---|---|
| **Run the event** | `organiser/` | Its `README.md`, then the manual |
| **Print what players get** | `players/` | Its `README.md`, which says how to print each paper |
| **Change something** | `developer/` | Its `README.md`, then the game's `HANDOFF.md` |

```
The Lost City/
    organiser/     manual, solution books, briefing slides
    players/       stage sheets, spare props, a sheet of Greek letters
    developer/     the game in html/, and its source in behind-the-scenes/

Decoherence/
    organiser/     manual, solution books, briefing slides
    players/       the crew's printed kit, the opening film
    developer/     the game in html/, and its source in behind-the-scenes/

VISION.md          where the event is going, and what we have learned about building it
```

## What comes next

The plan is to link the games on one page, with a screen where the organiser sees every team's progress, a scoreboard, and hints that arrive by schedule. None of that is built yet. Read [VISION.md](VISION.md) before you work on it or add a game.

## Keep the answers away from players

The `organiser/` and `developer/` folders hold every answer. Only `players/` is safe to hand out, and even those papers go out a part at a time, because later pages give away earlier puzzles. Keep the repository private until the event is over.
