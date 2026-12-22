# Layout options for a map of related topics

Date: 2026-12-21. Goal: place each topic so that distance shows relatedness (score 0 to 3), strands read as regions, landmarks keep a minimum gap, and the hall sits in the middle.

## Options considered

| Option | How it works | For | Against |
|---|---|---|---|
| A. Hand-placed wings | Fix each strand's wing by hand and place topics inside | Full control; easy to read | Adjacency is only in the author's head; does not follow the scores |
| B. Classical MDS | Eigen-decomposition of the double-centred distance matrix | Deterministic; one step | Targets are coarse 0 to 3 values; poor fit when the scores are not metric; no region control |
| C. Force-directed (spring) | Springs for close pairs, repulsion for all | Looks natural; simple | Result depends on start and cooling; harder to test as "closer when higher score" |
| D. SMACOF (stress majorisation) with wing pull | Iteratively reduce stress between target distances and map distances (Guttman transform); strands pulled toward points on a ring; then a minimum-gap and hall-exclusion pass | Minimises mismatch with the scores; deterministic with a fixed seed; regions by design | Ring radius and pull strength must be tuned; a few cross-strand pairs stay far |
| E. Radial rings by score | Put topics on rings by their strongest score | Simple picture | Cannot place a topic at many distances at once |

## Chosen: D (SMACOF with a wing pull)

Steps (js/layout.js):

1. Target distance for each pair from its score: 0 gives 26 units, 1 gives 18, 2 gives 12, 3 gives 7.5. These are design choices, not measurements. The scale was raised after a first try made the map too small (the room felt small to the user).
2. Start from a fixed-seed random layout. Run half the steps of SMACOF to let the map find its shape.
3. Order strands by the angle of their centroid, and assign each a point on a ring of radius 28 (evenly spaced).
4. Run the other half of the steps with each strand's centroid pulled toward its ring point (pull 0.06 a step), so strands move as blocks.
5. Enforce a minimum gap of 7 units between landmarks and a hall exclusion radius of 10.

Measured on the current data (node tests/layout.test.js):

- Mean map distance by score: 0 gives about 27, 1 about 18, 2 about 14, 3 about 9 (node tests/layout.test.js prints these). Ordering holds.
- Kendall tau between score and distance: about 0.73 (positive means the higher score is closer). Strict per-pair monotonicity is not guaranteed; the test checks rank correlation.
- Relative stress: about 0.27.
- 9 of 13 topics sit nearest their own wing centre (the test requires 9; a stronger pull gave more at the old scale, at a cost in stress).
- Closest pair: exactly the minimum gap, 7 units.

Known limits: a single-topic wing (for example Data) is pulled to the ring and can sit far from its strongest partner in another wing (for example Patterns and Multiply). Judgement scores are the input; changing one score changes the whole map.

## Why not a grid or a tree

A grid would hide the adjacency that the owner asked for. A tree (strands as branches) would put every cross-strand link far apart, though some cross-strand pairs score 3 (fractions and shapes, fractions and measurement).

## Source note

Stress majorisation (SMACOF) is a standard method in multidimensional scaling (Borg and Groenen, *Modern Multidimensional Scaling*). This was not searched for in this session; the method is stated from general knowledge and the code is the reference.
