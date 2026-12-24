# Where the furniture and the surfaces come from

The four benches, the lock, the sheet, the hall and the street are built in code, in `art3d/src/`, because their labels, dials and lamps have to tell the truth. The things below were downloaded. A carved cabinet or a wet cobblestone looks better as a scan than drawn by hand. **All of them are CC0**, which means that anyone may use, change and share them. Nobody has to be credited, and we do it anyway.

They come from https://polyhaven.com, and its licence is at https://polyhaven.com/license.

| In the game | Source | Made by |
|---|---|---|
| The glass cabinet | [Vintage Cabinet 01](https://polyhaven.com/a/vintage_cabinet_01) | Rico Cilliers |
| The lamp on the ceiling | [Chandelier 02](https://polyhaven.com/a/Chandelier_02) | Kirill Sannikov |
| The tall clock | [Vintage Grandfather Clock 01](https://polyhaven.com/a/vintage_grandfather_clock_01) | Yann Kervran, James Ray Cock |
| The chairs | [Painted Wooden Chair 01](https://polyhaven.com/a/painted_wooden_chair_01) | Kuutti Siitonen |
| The lamps on the walls | [Street Lamp 02](https://polyhaven.com/a/street_lamp_02) | Josh Dean |
| The gate in the street | [Large Iron Gate](https://polyhaven.com/a/large_iron_gate) | Josh Dean |
| The panels in the hall | [Wooden Panels](https://polyhaven.com/a/wooden_panels) | Dimitrios Savva |
| Walnut | [Wood Table Worn](https://polyhaven.com/a/wood_table_worn) | Dimitrios Savva, Rico Cilliers |
| Mahogany | [Wood Table 001](https://polyhaven.com/a/wood_table_001) | Dimitrios Savva, Rico Cilliers |
| The floor | [Herringbone Parquet](https://polyhaven.com/a/herringbone_parquet) | Jenelle van Heerden, Sergej Majboroda |
| The plaster above the panels | [Beige Wall 001](https://polyhaven.com/a/beige_wall_001) | Dimitrios Savva, Rico Cilliers |
| The sheet on the fourth bench | [Rough Linen](https://polyhaven.com/a/rough_linen) | colormass, Rico Cilliers |
| The street | [Cobblestone 01](https://polyhaven.com/a/cobblestone_01) | Rob Tuytel |
| The front of the building | [Red Brick 03](https://polyhaven.com/a/red_brick_03) | Rob Tuytel |
| The steps | [Granite Tile](https://polyhaven.com/a/granite_tile) | Charlotte Baglioni |

## Make them again

```sh
cd developer/behind-the-scenes/games/cabinet-of-light/art3d
npm install                                  # once
python3 models/fetch.py /somewhere/work      # outside the repository
node models/pack.mjs /somewhere/work         # writes ../assets/models and ../assets/textures
```

Then build the 3D code and the page, as `HANDOFF.md` says.

Three things to know before you change `pack.mjs`. Carving that exists only in a relief picture smears when that picture is made too small, so the cabinet keeps its relief at 1024 pixels. That relief is packed almost without loss, because strong compression leaves squares in it, and polished wood under a lamp shows every one. And packing moves the point that a part turns on, so `art3d/src/models.js` works out the hinges of the doors and the hands of the clock again.

**Before you add another model**, check that its licence is CC0. The page carries its models inside it, so everyone who gets the page gets them too. For the same reason, take a model out of `assets/models` when nothing in `src/` uses it any more.
