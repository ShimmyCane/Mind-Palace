# Convo v0.6: import, version log, archive (2026-12-21)

## What was done
- **Archive.** The pre-change site (index, build, css, js) is in `Archive/V1/`, taken from the last commit (20 files).
- **Import connections (Build).** A mind map as text goes into a new world or an existing room, as one undo step. Outline indents make "is part of" links; "A -> B : type" makes the others. Tested in Node and headless Chromium.
- **Version log.** In the ⚙️ drawer on both pages, from `js/versionlog.js`. Version now 0.4.0.
- **Research.** `research/01-import-connections.md`.
- **Settings.** The drawer keeps its own layout and notes. The shared kit used by the other sites is not yet in this repo (the drawer is large and carries the look and sound controls). Question 6 asks whether to move it.

## Questions for Jimmy
1. **The mind map.** Which tool does your mind map come from? A text outline, or a file (OPML, JSON)? I have not seen a real export, so the import is untested on real data.
2. **Where should it go?** A new world per import (now), or into a room you pick (now, too), or spread across rooms by topic (later)?
3. **Connection types.** Are the five types enough for your map, or do you need more?
4. **Family sync.** Still open: should the family palace stay on each device until you decide on storage?
5. **Godot.** Still not run. Should I wait for your run of `godot/`?
6. **Settings.** Move this repo's drawer to the shared kit used by the other sites (same button, notes and version log, one look), or keep the current drawer?
