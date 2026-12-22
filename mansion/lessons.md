# Lessons

- Scale mattered more than the maths: a first layout with distances around 10 units made the whole map fit in a small patch, and the far view showed one cluster. Raising the target distances (26, 18, 12, 7.5) and the landmark size (×1.7) made it read as a mansion.
- A floor made of a cylinder samples its underside too; the underside shows through the translucent splats and makes a dark hill. A top-only disc shape fixed it.
- file:// blocks fetch, so the topic data is a generated JS file, not a JSON fetch.
- Software GL renders slowly; wait for `window.__mmReady` and `MM_app.debug().traveling` before a screenshot.
- Tests that are too strict can hide the real limit. The wing test is a count (how many topics sit nearest their own wing), reported as a number.
