# Math Mansion

A map of the maths topics built for children, drawn as Gaussian splats (the same method as Mind Palace). Each topic is a landmark you can tell apart from a distance. Topics that are close in maths sit close on the map. Small flagged stubs mark visit points not made yet.

## How to run

Double-click `index.html`. No server and no build step. It needs WebGL 2 (a recent browser or iPad). Topic data is in `js/topics_data.js`, generated from `data/topics.json`.

## What is in the folder

- `index.html`, `css/style.css`: the page (Comic Strip look).
- `js/layout.js`: topics and adjacency to a map (no DOM; runs in Node).
- `js/mansion.js`: landmarks and the hall as simple shapes (no DOM).
- `js/app.js`: camera, input, landmark card, search, stub toggle, settings.
- `js/gauss.js`, `js/splatview.js`: copied from Mind-Palace (`js/gauss.js`, `js/splatview.js`). Unchanged except for the header comment and one added shape type in gauss.js (`disc`, a flat top-only disc used for the floors, so their undersides do not show through).
- `js/kit.js`, `css/kit.css`: the shared settings drawer (copied from Roman-Numerals).
- `data/topics.json`: the one source of truth (topics, strands, landmarks, adjacency).
- `tools/build_data.js`: writes `js/topics_data.js` from the JSON. Run it after any change to the JSON.
- `tests/layout.test.js`: layout and data checks. Run with `node tests/layout.test.js`.
- `stubs/TEMPLATE.html`: the template for a visit page. Making one page is a one-line change in `data/topics.json` (its `page` field), then `node tools/build_data.js`.
- `research/`: the research notes.
- `schematic.md`, `TODO.md`, `lessons.md`, `convo/`: the design, open work and questions.

## Links to siblings

Live topics link to the sibling repos by relative path. In `data/topics.json` a `link` is written from the Mind-Palace repo root (`../Roman-Numerals/index.html` and so on), because the palace reads the same list; this page adds `../` since it is one folder deeper. Keep the sibling folders next to the Mind-Palace folder.

## Privacy

No student data is stored or uploaded. Notes in settings stay on this device. No personal data is in the files.

## Districts (for the redesign rounds)

Each topic is a district built from its own maths. The shapes live in three small files:

- `js/shapes.js`: the building blocks (box, cylinder, sphere, prism, flat disc) written in a local frame.
- `js/districts.js`: one function per district (`roman`, `coins`, `exponents`, `multiply`, `primes`, `rowboat`) and one stone motif per stub (`pillars`, `tiles`, `steps`, `bars`, `ring`, `pyramid`, `numberline`). A topic names its district in `data/topics.json` (field `district`). To redesign one district, edit or replace its function; nothing else changes.
- `js/mansion.js`: the hall and the paths, and the call that places each district at its stored position.

Positions are stored per topic in `data/topics.json`. Add topics with `node tools/place_topics.js --new`; existing positions do not move.

Splat budget (`js/app.js`): about 160k splats in all, about 46k of them on the stubs. Scene build is about 4 ms in Node; splat build about 140 ms in headless Chromium.

## Terrain (the one place to change the ground)

`js/terrain.js` holds one height function, `terrain(x, z)`. Everything sits on it: the grounds, the hall, the districts, the paths and the labels. The camera looks at the height under its target. Layout distances stay on the map plane (x, z) only.

- To change the relief, edit the `HILLS` list (`[x, z, radius, height]`).
- To make the map flat, set `FLAT = true` in `js/terrain.js`.
- The Row-Boat moat is a hollow that `js/mansion.js` cuts at the Row-Boat's stored position.
- The hall stands on a flat pad: relief fades to zero within about 22 units of the centre.

Positions were re-solved once for the v3 spacing (`node tools/place_topics.js`). After that, new topics still go in with `--new` and existing positions do not move.

## Two render passes (v4)

- Ground and paths: one solid triangle mesh (`js/terrainview.js`, built by `js/mansion.js` `groundMesh` and `pathRibbon`). It is drawn first and writes depth, so hills hide what is behind them.
- Hall, districts and stubs: splats (`js/gauss.js`, `js/splatview.js`). Drawn after the mesh with depth test on and depth writes off (`MP.Splat.draw(true)`).
- Topic positions were re-solved for v4 spacing (target distances 130/100/76/56, minimum gap 24, hall exclusion 34). Median nearest-neighbour is about 29 units.
- Splat budget: 180k (about 180k used). Scene build about 10 ms in Node; splat build about 100-150 ms in headless Chromium.
