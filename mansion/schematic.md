# Math Mansion: schematic

Status log
- 2026-12-21: v0.1.0. Map of 6 live topics and 7 stubs. Layout from adjacency. Settings kit and version log in. Draft for review.

## Purpose
A walk-in map of school maths. A child or grown-up sees, from far away, where each topic lives and how near it is to the others. Live topics open their own site. Stubs show a flag: a visit point not built yet, to be made one page at a time.

## How it is visited
1. Open `index.html`. The camera starts at the hall in the middle (START returns here).
2. From far, the landmarks are the whole map. Labels show names; overlapping labels hide (live topics keep priority).
3. Tap a landmark, or pick a topic from the list, or search. A card shows the name, strand, what it looks like, and a VISIT button (live) or "not made yet" (stub).
4. SHOW STUBS reveals the flags. A stub with a page (its `page` field) gets a VISIT button.
5. Camera: drag to pan; shift-drag or right-drag to turn; wheel or pinch to zoom; TURN and +/- buttons.

## Layout rule
Distance reflects adjacency: 0 far, 3 very close (see `research/adjacency.md`). Strands are wings: each strand's topics sit together on a ring round the hall. Landmarks keep a minimum gap of 7 units and nothing stands in the hall's 10-unit circle. Method and measures: `research/layout_options.md`.

## Landmark kit
column (Roman Numerals), stack of coins (Coins), tower with an arrow and a number line (Exponents), dot grid (Multiply), lighthouse (Primes), boat under a bridge on a river (Row-Boat). Stub: a flag on a pole. Each landmark is built from box, cylinder, sphere, cone, flat disc and prism shapes.

## Stub rule
A stub is a topic that is not built yet. It has `"status": "stub"` and `"page": null` in `data/topics.json`. To make its page: copy `stubs/TEMPLATE.html` to `stubs/<id>.html`, fill it in, set `"page": "stubs/<id>.html"`, run `node tools/build_data.js`. One page at a time. The landmark and flag stay as they are.

## Look
Comic Strip (paper background with a dot grid, 3px black borders, hard shadows, Impact headings, blue, red, yellow). The 3-D scene keeps its own colours.

## Open
See `TODO.md`. Questions for the owner are in `convo/convo v0.1.md`.
