# The QSparks hub

One entrance to the four escape rooms. Teams open one page, choose a story and play it in the browser. A host sees where every team stands, and with one click sends each of them its own next hint.

A click on a story on the first page tells a visitor about it, with a film, a few seconds of real play and a small guide. *Join a room* and *Explore freely* are the only ways into a game.

The hub replaces nothing. The offline games stay as they are in the folders beside this one, and the hub is put together from their source. If the hub fails on the day, the event still runs.

It has been online since 26 December 2026, at [qsparksquest.vercel.app](https://qsparksquest.vercel.app), and with all four stories since 1 January 2027. No real team has played in a room yet. [docs/handover.md](docs/handover.md) says what is done, what is tested and what is still open.

## Try it on this laptop

You need Node 20.9 or newer and the four game folders next to `hub/`. The database comes with it. The browser tests use the Google Chrome of this computer. With ffmpeg the films get smaller and the pages about the stories get their pictures. Everything else works without it.

```
cd hub
npm install
npm run dev
```

The terminal then shows an address for teams, an address for the host, and the hosting code of this laptop. Only this laptop can open them.

To see the host's desk with life on it, leave that running and type `npm run seed` in a second terminal. Eight pretend teams knock at a practice room, and they will need you.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | A whole hub on this laptop, with pages that reload while you work on them |
| `npm run build` | Puts the games together and builds the hub |
| `npm run dev -- --built` | The finished build on this laptop, as fast as it would be in the hall |
| `npm run dev -- --built --lan` | The same, and other laptops in this Wi-Fi may come in |
| `npm run seed` | The practice room |
| `npm run games` | Puts the games together. `npm test` and `npm run typecheck` need it on a fresh copy, and after every change in a game |
| `npm test` | The rules, rooms, clocks, hints and reports against a real database |
| `npm run typecheck` | The types |
| `npm run test:e2e` | Whole evenings in a real Chrome. It needs a finished build |
| `npm run inspect` | Reads everything a browser may download and looks for answers |
| `npm run inspect -- --url https://…` | Also knocks at a running hub, as a stranger and as a guest |
| `npm run rehearse -- --minutes 75` | Ten simulated teams, a host and a projector, on an evening when a lot goes wrong |
| `npm run migrate` | Brings the database in `DATABASE_URL` up to date |
| `npm run backup -- ~/hub.backup` | Writes everything in that database into one file. [docs/release.md](docs/release.md) says how to put it back |
| `npm run clips` | Records the seconds of real play again, after a game has changed its looks. It needs ffmpeg and a hub that runs, `npm run dev` |
| `npm run purge` | Asks a running hub to delete what is past its date |

`TEN=75 npm run test:e2e -- ten --trace off` plays the same evening with ten real browsers. It takes as many minutes as it says.

## Where things are

| Folder | What is in it |
|---|---|
| `app/`, `components/`, `lib/` | The pages, and the addresses they talk to |
| `server/` | Rooms, seats, clocks, hints and reports. `server/rules/` has one file for each story |
| `games/` | How an offline game becomes a hosted one, and which line may leave the server when |
| `media/play/` | The seconds of real play on the pages that describe the stories. `tests/clips.mjs` records them |
| `migrations/` | The database |
| `scripts/`, `tests/` | What the commands above run |
| `docs/` | The papers below |

## What must stay on the server

`npm run build` writes three folders that git ignores. `server/rules/generated/` holds the answers and never leaves the server. `public/scene/` is what a browser may download. `lib/generated/` has titles and clocks.

A line of a game's text goes nowhere by itself. `games/<story>/gates.mjs` says for every single one whether it is open, has to be earned, or stays on the server, and the build stops at a line it does not know.

`.local/` holds the settings of this laptop, with a secret in it. Git ignores it. Settings for a server belong in the settings of the server and never in this folder. `.env.example` lists their names. One of them is `CABINET_II_ENABLED`, the switch of the fourth story. On a laptop it needs no value.

The answers of the public edition can be found on the internet, because this repository has been public. The hub says so to every team in the lobby. [docs/release.md](docs/release.md) tells how to build in private puzzles for an event that counts.

## The papers

| If you | Read |
|---|---|
| want every step in detail, with screenshots | the [QSparks manual](../mannual/qsparks-manual.pdf). It gives the stories away after Part 1 |
| run an evening | [docs/host-guide.md](docs/host-guide.md) |
| want to see what works and what is open | [docs/handover.md](docs/handover.md) |
| put the hub on the internet, or take it over | [docs/staging.md](docs/staging.md) |
| change it, release it or take it back | [docs/release.md](docs/release.md) |
| change a story or a rule | [docs/stages.md](docs/stages.md) and [docs/contract.md](docs/contract.md) |
| want the figures of the rehearsals | [docs/rehearsal.md](docs/rehearsal.md) |
