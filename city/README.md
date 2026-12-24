# City light

`light.js` lights the whole of NEON CITY on Medium, High and Ultra (Low is unchanged). Nothing is downloaded or baked.

- After the city is built it finds everything that glows (signs, neon tubes, bulbs, lamps, shopfronts) and sums the light each one throws into a block of cells, with the buildings in the way. This runs a few milliseconds per frame, then fades in.
- Every lit material reads two textures from that block, so the cost does not grow with the number of lights. `NCL` in `index.html` starts it and sets its strength (`gain`, cell size, haze).
- `rooms` lists the interiors with their own lighting, which it leaves alone.
- `weather()` adds dirt, grain and rain stains to plain painted surfaces.
- The street lamp nearest the player also throws real shadows on High and Ultra (`lampShadow` in `index.html`).

Raise `r=` in the import in `index.html` after changing `light.js`.

`ultra.js` and `soi6.json` belong to the detailed Soi 6, see `src/README.md`.
