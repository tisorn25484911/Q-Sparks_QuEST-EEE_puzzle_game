# Where the models come from

The laboratory, the instruments, the harbour and the ferry are built in code, in `art3d/src/`. The things below were downloaded, because a photographed surface or a modelled hand looks better than one drawn by hand. **All of them are CC0**, which means anyone may use, change and share them. Nobody has to be credited, and we do it anyway.

## From Poly Haven

https://polyhaven.com, licence https://polyhaven.com/license

| In the game | Source | Made by |
|---|---|---|
| The red desk lamp | [Desk Lamp Arm 01](https://polyhaven.com/a/desk_lamp_arm_01) | Kuutti Siitonen, Yann Kervran |
| The wall clock | [Wall Clock](https://polyhaven.com/a/wall_clock) | PierreB3D |
| The flask on the desk | [Modified Thermos](https://polyhaven.com/a/modified_thermos) | Alex Weber |
| The plant on the sill | [Potted Plant 04](https://polyhaven.com/a/potted_plant_04) | James Ray Cock |
| Pencils and their pot | [Stationery Supplies](https://polyhaven.com/a/stationery_supplies) | Mateusz Sadek |
| Loose sheets and the yellow pad | [Office Notepads](https://polyhaven.com/a/office_notepads) | Ulan Cabanilla |
| Nok's notebook | [Binder Notebook](https://polyhaven.com/a/binder_notebook) | DaDrood |
| The case that holds R17 | [Medical Box](https://polyhaven.com/a/medical_box) | Ulan Cabanilla |
| The ring on the ferry's rail | [Lifebuoy](https://polyhaven.com/a/lifebuoy) | Hank Kaamura |
| The buoy in the harbour | [Ocean Buoy](https://polyhaven.com/a/ocean_buoy) | Mateusz Sadek |
| The desk | [Metal Office Desk](https://polyhaven.com/a/metal_office_desk) | Ulan Cabanilla |
| The crate under the bench | [Plastic Crate 02](https://polyhaven.com/a/plastic_crate_02) | Fabi_G |
| Brick wall | [Painted Brick](https://polyhaven.com/a/painted_brick) | Amal Kumar |
| Plaster | [Painted Plaster Wall](https://polyhaven.com/a/painted_plaster_wall) | Amal Kumar |
| Bench and window sill | [Oak Wood Planks](https://polyhaven.com/a/oak_wood_planks) | Dimitrios Savva |
| Floor | [Concrete Floor Worn 001](https://polyhaven.com/a/concrete_floor_worn_001) | Dimitrios Savva, Rico Cilliers |
| Deck and steps | [Metal Plate](https://polyhaven.com/a/metal_plate) | Rob Tuytel |
| Painted boards | [Stained Pine](https://polyhaven.com/a/stained_pine) | Dario Barresi, Jenelle van Heerden |
| The shapes of the clouds | [Belfast Sunset (Pure Sky)](https://polyhaven.com/a/belfast_sunset_puresky) | Greg Zaal, Dimitrios Savva, Jarod Guest |

The mark on the clock's face, the sign on the case and the lettering on the ring were painted over, because they belong to somebody else's story.

## From MakeHuman

http://www.makehumancommunity.org. Its body, shapes, skins, hair and eyes were released as CC0 in September 2020 by Data Collection AB, Joel Palmius and Jonas Hauquier. The glasses are [a CC0 piece](https://static.makehumancommunity.org/assets/assetpacks/glasses01.html) by spamrakuen.

`people.py` makes three things out of them: Nok's face, Imani's face, and one right hand with bones. The hat, the scarf, the collars and the gloves are ours, grown out of the same body so that they fit. Nok's hair is a few flat sheets, so `../src/people.js` lays loose strands over them when the page opens. **Nok and Imani are mixtures of general shapes. No photograph of a person was used as a model, and they are nobody.**

MakeHuman's own program is under another licence (AGPL). Nothing of the program is used here.

## Make them again

```sh
cd developer/behind-the-scenes/games/decoherence/art3d
npm install                                      # once
python3 models/fetch.py /somewhere/work          # about 120 MB, outside the repository
python3 models/people.py /somewhere/work         # the two faces and the hand (NumPy, Pillow)
python3 models/clouds.py /somewhere/work         # writes ../assets/textures/clouds.webp
node models/pack.mjs /somewhere/work             # writes the rest of ../assets/textures and ../assets/models
```

On 23 December 2026 these commands gave back every file in `assets/models/` and `assets/textures/`, byte for byte. Then build the 3D code, the stills and the page, as `HANDOFF.md` says.

**Before you add another model**, check that its licence is CC0. The page carries its models inside it, so everyone who gets the page gets them too. MakeHuman's community packs also hold pieces under CC BY and AGPL, sometimes in a pack with CC0 in its name. Open the piece's own `.mhclo` file and read the licence there.
