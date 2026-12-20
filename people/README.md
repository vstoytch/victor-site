# People in the NEON CITY game

`m1`–`m6` and `f1`–`f4` are the locals, shoppers, shop staff and players you meet in the game.

- **Bodies, skin, hair and clothes** were made with [HumanGenWeb](https://github.com/NastyFFM/HumanGenWeb) (MIT licence). It uses MakeHuman / MPFB assets released under **CC0**. They were reduced to one mesh and one WebP texture per person.
- **Walk and run** are retargeted from the `Soldier.glb` sample that ships with three.js (`examples/models/gltf`). **Idle** is a hand-made relaxed standing pose. All three are in `anim.json`, keyed to the `game_engine` skeleton every person shares. `anim.json` also has four hand-keyed poses (two-bone IK, like the dances): `Ride` and `RideBack` for the motorbike-taxi driver and passenger, `Sit` and `SitEat` for the mookata diners, `Stool` and `StoolDrink` for the cocktail bar at TREE CORNER, and five more for SOI 6: `Pool` (lining up a shot), `Punch` and `KO` (security and the guest who didn't pay), `Beckon` and `Cheer`.
- The staff shirts (teal at the 24/7 MART, orange for the motorbike taxi, red at the mookata restaurant) are recoloured in the page's shader. They are not separate models.

## The LUCKY STAR dancers

`d1`–`d6` are the dancers in the go-go bar. They're built the same way, with no clothing models. Their bikinis and go-go boots are painted straight onto the skin texture. Every dancer is an adult (the age setting is 25–30).

`dance.json` holds three stage dances, a pole routine and a pole spin. They're keyframed by hand with simple two-bone IK, so the feet stay planted.

## The SOI 6 hostesses

`h1`–`h8` are the bar hostesses on SOI 6. They're built the same way and are all adults (the age settings are 28 to 38). Their outfits are painted onto the texture: tube dresses, strap dresses and crop tops with skirts or denim shorts. The skirts are a small extra mesh skinned to the hips and thighs, so they move with the legs. The models are loaded only when you get close to the soi.
