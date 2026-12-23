# Qsparks escape room games

Escape room games about quantum technology, by QuEST@EEE. A team plays each one around one shared screen, with printed papers on the table. No knowledge of quantum physics is needed.

## The games

There will be three games, and together they take about 90 minutes to play. Two are here. Each folder is a game, with everything it needs inside.

| | [The Lost City](The%20Lost%20City/) | [Decoherence](Decoherence/) |
|---|---|---|
| **The story** | It is 2102. A coded signal repeats from ruined Earth, and your crew follows it down to a buried laboratory and a sealed marble door | It is the last run before dawn. Nok, a student, is on the first ferry with a thin film and one booking at an instrument across the harbour. Before she lands, your crew must find out which scan she should book |
| **Players** | 6 to 10 | Made for 10, in five pairs |
| **Playing time** | 60 minutes | 20 minutes |
| **Game file** | `lost-city.html` | `decoherence.html` |

### How the 90 minutes are divided

| Game | Playing time | State |
|---|---|---|
| The Lost City, the longest | 60 minutes | Ready to play |
| Decoherence | 20 minutes | Ready to play |
| The third game | 10 minutes | Not started |
| **All three** | **90 minutes** | |

This is time on the games' clocks. Briefings, the talk after each game and resetting the room come on top. The organiser manual of each game says how long to allow for them.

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
    organiser/     manual, solution books, briefing slides with the opening film
    players/       the crew's printed kit
    developer/     the game in html/, and its source in behind-the-scenes/

VISION.md          where the event is going, and what we have learned about building it
```

## What comes next

The third game comes first. After that, the plan is to link the games on one page, with a screen where the organiser sees every team's progress, a scoreboard, and hints that arrive by schedule. None of that is built yet. Read [VISION.md](VISION.md) before you work on it or add a game.

## Keep the answers away from players

The `organiser/` and `developer/` folders hold every answer. Only `players/` is safe to hand out, and even those papers go out a part at a time, because later pages give away earlier puzzles. Keep the repository private until the event is over.
