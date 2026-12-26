# Whitewake

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/HumbleLilPiu/open-world-game/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/HumbleLilPiu/open-world-game/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

![Sailing the Pilot's Line past Old Marrow](screenshots/1-the-pilots-line.jpg)

Nineteen years ago the Sea of Ambry walked away in the night. It left a white salt plain, stranded ships, and a town that roofs its houses with upturned boats. You have your grandmother's chart, a cart with a sail, and seven sluices to open.

Open `game/index.html` in desktop Chrome. There is nothing to install or build, and nothing is loaded from the network.

## What there is to do

- Cross a 2.4 km sea bed on foot or in the *Magpie*, a three-wheeled sail-cart that is fastest across the wind.
- Follow the Pilot's Line, a road of crushed red shell, or leave it and steer by the landmarks.
- Open the seven sluices in the order you like once Keelhaven's is running. Each one asks for something different: climb a stranded flagship, thread flag gates against the clock, ring three bells before the echo dies.
- Every sluice sends water back for good. The salt turns to mirror, bleached coral regains its colour, reeds and wading birds return, and the cart rolls faster.
- Undo all seven locks and the Headgate opens on nineteen winters of snowmelt.
- Choose your road on the chart. It works out up to three from where you stand, timed for the wind that is blowing: the red shell road, the quickest line over open salt, and a detour past glass floats.
- Or choose it from the saddle: the same three roads stay listed while you sail, with the time each would take, and 1, 2 or 3 sets out the pennants.
- Watch for the Grievance, a salt storm that walks downwind across the flats. Inside it a sail pulls half as hard again, there is no horizon, and glass cargo loses its worth. Behind it, for a while, lie the chests it has dug up.
- Find the lost convoy: four wrecks that came down with the Perpetua, inked on the chart, each with a captain's log to read.
- Haul freight for shells. Twenty-one loads across seven yards, and the cargo decides the road: fragile hates knocks and storms, fresh loses value by the second, heavy drags.
- Spend the shells at Hob's cart shed on a topsail, broad wheels or copper shoes. Each makes different ground the fast ground.
- Hail the six other crews on the Line. They know where things are.
- Beside that: 24 glass floats, a lighthouse with a basket hoist, two more sails to earn, and a record to beat through the Needles.

## Controls

| Key | On foot | In the cart |
| --- | --- | --- |
| W A S D | walk | sail, steer, brake |
| Shift | run | trim for speed |
| Space | jump | |
| E | use, talk, hold to turn a wheel | step down |
| M | chart | chart |
| F or right mouse | spyglass | spyglass |
| R | whistle for the cart | |
| G | read the freight board | read the freight board |
| H | hail a passing crew | hail a passing crew |
| 1 2 3 | pick a load or a fitting; a road on the chart | the same, and a road without opening the chart |
| L | | change sail |
| N | sound on or off | sound on or off |

## How it is made

Plain JavaScript and WebGL2, written for this game: no engine, no libraries, no image, model or sound files. Every mesh is modelled in code, the score and all effects are synthesised, and the chart is painted from the same terrain the world is built from.

| Folder | Job |
| --- | --- |
| `game/src/core` | vectors, noise, the mesh builder |
| `game/src/world` | the atlas, terrain, returning water, every landmark, plants, sky, the salt storm, the lost convoy |
| `game/src/actors` | the wayfarer, the sail-cart, the people of the salt, townsfolk, other crews |
| `game/src/play` | wind and sailing, walking, camera, quests, route planning, freight, cart fittings |
| `game/src/render` | shaders, shadows, reflections, film grade |
| `game/src/ui`, `game/src/audio` | chart, HUD, sound |
| `tools` | plays the whole voyage in headless Chrome, and takes the screenshots |

`node tools/playthrough.mjs` plays the main quest from start to finish with keyboard events. `MAKEFUN_OUTPUT_DIR=out node main.ts` builds the entry.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
