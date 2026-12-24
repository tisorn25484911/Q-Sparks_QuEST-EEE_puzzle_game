# Where the models come from

The laboratory, the instruments, the harbour and the ferry are built in code, in `art3d/src/`. The things below were downloaded, because a photographed surface or a modelled hand looks better than one drawn by hand. **All of them are CC0**, which means anyone may use, change and share them. Nobody has to be credited, and we do it anyway.

## From Poly Haven

https://polyhaven.com, licence https://polyhaven.com/license

| In the game | Source | Made by |
|---|---|---|
| The plant on the sill | [Potted Plant 04](https://polyhaven.com/a/potted_plant_04) | James Ray Cock |
| Pencils and their pot | [Stationery Supplies](https://polyhaven.com/a/stationery_supplies) | Mateusz Sadek |
| The sheets on the desk | [Office Notepads](https://polyhaven.com/a/office_notepads) | Ulan Cabanilla |
| Nok's notebook | [Binder Notebook](https://polyhaven.com/a/binder_notebook) | DaDrood |
| The case that holds R17 | [Medical Box](https://polyhaven.com/a/medical_box) | Ulan Cabanilla |
| The ring on the ferry's rail | [Lifebuoy](https://polyhaven.com/a/lifebuoy) | Hank Kaamura |
| The buoy in the harbour | [Ocean Buoy](https://polyhaven.com/a/ocean_buoy) | Mateusz Sadek |
| Concrete: the walls, the ferry's deck, the pier | [Scuffed Cement](https://polyhaven.com/a/scuffed_cement) | Dario Barresi, Dimitrios Savva |
| The painted floor | [Painted Concrete 02](https://polyhaven.com/a/painted_concrete_02) | Rob Tuytel |
| The shapes of the clouds | [Belfast Sunset (Pure Sky)](https://polyhaven.com/a/belfast_sunset_puresky) | Greg Zaal, Dimitrios Savva, Jarod Guest |

The sign on the case and the lettering on the ring were painted over, because they belong to somebody else's story.

## From The Base Mesh

https://www.thebasemesh.com, a library of bare shapes under CC0, without colours or surfaces. Ours come from `../src/stuff.js`.

| In the game | Source |
|---|---|
| The chair at the workstation | [Office Chair](https://www.thebasemesh.com/asset/office-chair) |
| The coffee cup | [Coffee Cup](https://www.thebasemesh.com/asset/coffee-cup) |
| The headphones | [Computer Headphones 01](https://www.thebasemesh.com/asset/computer-headphones-01) |

## From MakeHuman

http://www.makehumancommunity.org. Its body, shapes, skins, hair and eyes were released as CC0 in September 2020 by Data Collection AB, Joel Palmius and Jonas Hauquier. The glasses are [a CC0 piece](https://static.makehumancommunity.org/assets/assetpacks/glasses01.html) by spamrakuen.

`people.py` makes three things out of them: Nok's face, Imani's face, and one right hand with bones. The hat, the scarf, the collars and the gloves are ours, grown out of the same body so that they fit. Nok's hair is a few flat sheets, so `../src/people.js` lays loose strands over them when the page opens. **Nok and Imani are mixtures of general shapes. No photograph of a person was used as a model, and they are nobody.**

MakeHuman's own program is under another licence (AGPL). Nothing of the program is used here.

## Make them again

```sh
cd developer/behind-the-scenes/games/decoherence/art3d
npm install                                      # once
python3 models/fetch.py /somewhere/work          # about 130 MB, outside the repository
python3 models/people.py /somewhere/work         # the two faces and the hand (NumPy, Pillow)
python3 models/clouds.py /somewhere/work         # writes ../assets/textures/clouds.webp
node models/pack.mjs /somewhere/work             # writes the rest of ../assets/models, and the surfaces in ../assets/textures
python3 make_light.py                            # works out the light in the room, ../assets/textures/light-*.webp
```

On 24 December 2026 the scripts in this folder gave back every model, every surface and the clouds, byte for byte. The light is worked out on the graphics card, so another computer may give it back a little differently. Then build the 3D code, the stills and the page, as `HANDOFF.md` says.

**Before you add another model**, check that its licence is CC0. The page carries its models inside it, so everyone who gets the page gets them too. MakeHuman's community packs also hold pieces under CC BY and AGPL, sometimes in a pack with CC0 in its name. Open the piece's own `.mhclo` file and read the licence there.
