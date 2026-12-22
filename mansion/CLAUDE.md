# Math Mansion: Claude Code pointer

Purpose: a map of the maths topics for children. Each topic is a splat landmark; adjacency sets the distances; stubs are flagged visit points.

- Design: `schematic.md` · Open work: `TODO.md` · Research: `research/` · Q&A: `convo/` (never compact; start a new version)
- Data: `data/topics.json` is the source of truth. After editing it, run `node tools/build_data.js` (writes `js/topics_data.js`).
- Tests: `node tests/layout.test.js`. Syntax: `node --check js/*.js`.
- Mind-Palace files (`js/gauss.js`, `js/splatview.js`) are copies; keep them close to the originals and say what changed.

Rules:
- Public-safe: no personal data or names in files or requests. No real palace or real scan.
- Adjacency scores are judgement unless the source says otherwise; say so in `research/adjacency.md`.
- The page opens with a double-click; no fetch (file:// blocks it), so topic data is loaded from `js/topics_data.js`.
- Settings button on every page (kit); notes stay on the device.
