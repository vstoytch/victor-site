# City light

`light.js` lights the whole of NEON CITY on Medium, High and Ultra (Low is unchanged). Nothing is downloaded or baked.

- After the city is built it finds everything that glows (signs, neon tubes, bulbs, lamps, shopfronts) and sums the light each one throws into a block of cells, with the buildings in the way. This runs a few milliseconds per frame, then fades in.
- Every lit material reads two textures from that block, so the cost does not grow with the number of lights. `NCL` in `index.html` starts it and sets its strength (`gain`, cell size, haze).
- `rooms` lists the interiors with their own lighting, which it leaves alone.
- `weather()` adds dirt, grain and rain stains to plain painted surfaces.
- The street lamp nearest the player also throws real shadows on High and Ultra (`lampShadow` in `index.html`).

Raise `r=` in the import in `index.html` after changing `light.js`.

# Soi Buakhao up close

`buakhao.js` is the detailed Soi Buakhao, on Medium, High and Ultra. It is loaded the first time somebody walks through one of the gates, behind a loading screen; Low keeps the simple street.

- While you are inside, only the soi runs: everything else is taken out of the scene and its simulation waits (`ZN` in `index.html`: `split`, `join`, `wants`). Walking out, riding off on a taxi or switching to Low brings the city back.
- It is laid out like Daybook's Soi Buakhao: a road with kerbs, rows of scooters, carts and strollers on the pavements, traffic that brakes for people, and shophouses on both sides. The street goes on beyond both gates, but that part is only scenery: walking on brings the city back.
- The road is drawn a kerb lower than the flat ground the game walks on (`drop`), and carts, scooter rows and shop walls add their own collision boxes while you are inside (`boxes`, `solids`).
- The bars, stalls and clubs are built from the same list as the simple street (`BK.V`), so seats, menus, collisions and other players keep their places. Change the layout there and both follow.
- It draws with its own light, wet-road mirror, shading and film look. The dance floor, lasers, LED walls and most people are the game's own.
- If it cannot load, the simple street stays.
- The building kit comes from Daybook's `worlds/soi/soi.js`.

Raise `r=` in the import in `index.html` after changing `buakhao.js`.

# Missions

`missions.js` adds ten missions on every graphics setting. It loads when you start to play; if it cannot load, the city works as before.

- People with a yellow "!" hand them out (`P`). The Missions button, M, or L2/LT on a controller opens the list.
- Each mission is one entry in `LIST`: name, who gives it, pay, the text you read first, and `run`, a generator that tells the story step by step. `M.obj` sets what to do, `yield*M.talk` waits until you talk to somebody, `yield*M.reach` until you get somewhere, `yield*M.until` until something is true, `M.timer` starts the clock and `M.fail` ends it. The mission is passed when `run` returns.
- Mission people have `ms:1`; only this file moves them. They stay until you have walked away, then they go home or are removed.
- Money goes into the same wallet as the shops. Finished missions and best times are kept in the browser (`nc.missions`); doing one again pays half.
- They are for one player at a time: others online see you, but not your mission.

Raise `r=` in the import in `index.html` after changing `missions.js`.

`ultra.js` and `soi6.json` belong to the detailed Soi 6, see `src/README.md`.
