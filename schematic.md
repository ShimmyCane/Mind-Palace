# Mind Palace — schematic

**Track: A. Family play** (a palace for each family member; Jimmy's first, for the others to walk through), with studio-level depth kept in collapsed panels.

Status (2026-12-28), version 0.5.1: the close-up blur in the splat view is fixed (see "Close up" under Splats); headless only, not tried on a real device. Version 0.5.0: the Math Mansion is a world inside each palace, and family saving is built. The database tables (`supabase/001_palaces.sql`) were applied on 2026-12-28; a real sign-in from the page has not been tried yet. Tested in headless Chromium against a pretend server, never against the family database. Earlier status (2026-12-21), version 0.4.0 (import connections, version log; previous site in Archive/V1). Earlier status (2026-11-18), version 0.3.1 (fog radius doubled; lantern and fireflies added), headless-tested, not yet tried on an iPad:
- **`index.html`** (the default page): the palace drawn with Gaussian splats in plain WebGL 2 (no three.js). Walk, search, walk-up pop-ups, Wander, a fuzziness slider, fog of war, moving things on loops.
- **`build.html`** (three.js): the Build page, where things are added, changed, connected and practised.
- **`godot/`**: a Godot 4.3 application, written and never run (`godot/schematic.md`). Jimmy tests it himself.

## Purpose

A memory palace you can walk through. Each thing to remember is a recognisable object, standing in a room, in a world. Search a word and little-me walks there. Practise recalling. Move things, connect them, and let the palace grow as more is kept in it.

Source: Jimmy's concept and specification 0.1 (November 2026), summarised in `convo/convo v0.1.md`.

## Guiding rule

The knowledge database is the substance. The palace is one drawing of it.

```
knowledge database  →  scene description  →  renderer
js/model.js            js/layout.js          js/scene.js → js/gauss.js → js/splatview.js   (web, Gaussian splats)
                                             js/view.js            (web Build page, three.js)
data/palace.json       palace_layout.gd      palace_renderer.gd    (Godot, solid look)
                       + palace_builder.gd   splat_cloud.gd        (Godot, Gaussian splats)
```

The two share the data schema and the object library: `tools/export_godot_data.js` writes `godot/data/objects.json` (the 29 objects as simple shapes) and `godot/data/palace.json` (the sample). Run it after changing `js/objects.js` or `js/sample.js`.

- `model.js` and `layout.js` use no DOM and no 3-D library. They run in Node. Search, the map and practice work with no renderer.
- `view.js` draws a scene description and never reads or changes the database. It reports taps and drops to the page.
- The layout rules exist twice for now (`js/layout.js` and `godot/scripts/palace_layout.gd`). Change both together until Godot owns editing (G3).

## Track defaults

| Setting | This project |
|---|---|
| Words on screen | Few on the scene (signs and name tags). Full words in the card and the panels |
| Panels (☰) | Find · Map of my mind · Practise · Build · Save and open. Collapsible. Hidden behind ☰ on a phone |
| Under the scene | All, Look, Walk, Move, Spin, Undo, Redo |
| ⚙️ holds | Sound, name tags, connection lines, walking speed, shadows, storage check, notes, Show errors, version |
| Database | Device first. A second copy in the family database after sign-in (see Family saving), once the SQL is applied |
| Family login | One shared email login, then "I am" from `family_members`. Publishable key only, in `js/cloud.js` |
| Private data | None in the repo. The sample palace is made-up school facts. A real palace stays on the device |

## Data (schema 1)

One JSON object. `js/model.js` `validate()` repairs anything loaded from outside.

| Entity | Fields | Notes |
|---|---|---|
| World | `id, name, style, transform.position`, and for the mansion `landmark, yaw` | A big subject. Drawn as a floating island. A `landmark` is a building from `js/landmarks.js` behind the plaza, turned by `yaw` |
| Place | `id, name, type, parent_id, transform, style` | A room. `parent_id` is its world. Position is absolute |
| Node | `id, type, title, description, tags, question, answer, parent_id, place_id, asset_id, transform.position`, and for a maths topic `topic` | A memory. `parent_id` is the **logical** topic (a world or a node). `place_id` is the **physical** room. They are separate on purpose. Position is relative to the room |
| Relationship | `id, source, target, type, strength` | Types: goes with, leads to, is part of, is the opposite of, reminds me of |
| Asset | `id, type, representation, kind, glyph, color` | `procedural` (one of 29 built objects) or `emoji` |
| Recall record | `id, node_id, kind, result, at` | `kind`: what or where. `result`: knew, almost, forgot |
| Route, Design proposal | arrays, kept and passed through | Not used yet |

Differences from the specification's example: a world does not store `places` and a place does not store `node_ids`. Both are worked out from `parent_id` and `place_id`, so there is one source and they cannot disagree.

## Rules

- **Rooms grow by count:** Nook (0), Room (3), Hall (6), Library (10), Tower (16). Size shows how much is kept, not how well it is known. The room card says so.
- **Practice shows on the stand:** a bronze ring at box 2, a gold ring and a small star at box 4.
- **Two kinds of practice, counted apart:** *what* (at the object, say what it holds) and *where* (given the name, tap its room). Boxes 0 to 5 wait 0, 1, 2, 4, 8, 16 days. Knew moves up a box; forgot goes to 0; almost stays.
- **Routes:** object → room door → plaza → bridges → plaza → door → object. Bridges are the shortest set that joins every world, so there is always one way through.
- **Nothing is lost by moving or removing a space:** a room can be removed only when empty, a world only with no rooms. Moving a memory keeps its connections.
- **Undo and redo** cover every change (60 steps). Practice history is never undone.
- **Search** scores the title (5), tags (4), words (2), room (2), world (1) and object (1), and drops filler words such as "where did I put".

## Files

| File | What it does |
|---|---|
| `index.html`, `css/style.css` | The page |
| `js/core.js` | Version, settings, error list, storage |
| `js/model.js` | The database: schema, repair, editing, undo, search, practice |
| `js/sample.js` | The sample palace. Content only |
| `js/layout.js` | Database → scene description; routes; which room a point is in |
| `js/objects.js` | 29 objects made from simple shapes, and emoji cards |
| `js/view.js` | three.js: islands, rooms, bridges, little-me, camera, picking, dragging |
| `js/scene.js` | Layout → a flat list of simple shapes (box, cylinder, sphere, ring, prism) and signs; `decorate` adds trees, a windmill, birds, a balloon, a walker and a gear, the last five moving on loops. No DOM |
| `js/gauss.js` | Shapes → Gaussian splats (sampling, fuzz, `.ply`). No DOM |
| `js/splatview.js` | The splat renderer: WebGL 2; moves blocks, fog of war, sort far to near, blend |
| `js/splatpage.js`, `index.html`, `css/splat.css` | The splat page (default) |
| `js/objects_data.js` | The object library as simple shapes. Made by `tools/export_godot_data.js` |
| `js/audio.js` | Sounds made with Web Audio |
| `js/notes.js` | Notes for improvement |
| `js/mansion.js`, `js/landmarks.js`, `js/offer.js` | The Math Mansion: its world, its building, the one-time offer |
| `js/cloud.js`, `js/sync.js`, `js/account.js` | Family saving (see above) |
| `supabase/001_palaces.sql` | The family tables. Applied by the caretaker, not by a build session |
| `js/app.js` | Panels, search, card, practice, forms, saving, ⚙️ |
| `js/vendor/three.min.js` | three.js r128 (MIT), copied in so the page opens from `file://` |
| `tools/export_godot_data.js` | Node script: writes the object library and the sample palace for Godot |
| `godot/` | The Godot 4.3 application. Its own schematic: `godot/schematic.md` |

## Feedback notes

"Notes for improvement" in ⚙️. Each note is saved with the thing selected (a memory, a room, a world, or the whole palace), the time and the version. Open and All filter, Copy notes. Device storage only, key `mindpalace.notes`. Sent nowhere. A family table is question 3.

## Moving things and fog of war (0.3.0)

| Thing | Motion (every splat of it moves together, rigidly) | Loop |
|---|---|---|
| Windmill blades | spin about the hub | 8 s |
| Birds (three) | fly a wide loop over the island, turning to face along the path | 14, 18, 22 s |
| Balloon | bobs up and down | 5 to 8 s |
| A walker | goes round the plaza, facing along the path | 22 s |
| A gear on a post | turns | 9 s |
| Little-me | follows her own position and heading | as you walk |

Each moving part is a block (1 is little-me; the rest from 2). A splat keeps its block in its texture. Every frame the page gives each block a rotation and a position; the shader moves the splats, and the CPU moves the same splats for the back-to-front sort. Trees (round, pine, blossom) are still.

Fog of war: within a radius around little-me the palace is lit; beyond it the splats fade to black, and their names go too. The radius is 6 + the "How far you can see" setting (10 to 100, times 0.45) + 0.35 times the camera distance, so zooming out reveals more. Settings: Fog of war on/off, How far you can see, Moving things Move/Still.

Not in Godot yet: the moving things and the fog exist only on the web splat view.

## Technique in use (2026-11-18)

| Part | Gaussian splats | SDF |
|---|---|---|
| Web splat view | yes | no |
| Build page | no (three.js meshes) | no |
| Godot project (never run) | yes (a port) | no |

SDF is a proposed next step for shaping rooms and objects (convo v0.5).

## Splats (how the splat view works)

| Step | File | What happens |
|---|---|---|
| Shapes | `scene.js` | The layout becomes about 460 simple shapes for the sample palace |
| Sample | `gauss.js` | Points are scattered over each surface. Memory objects get 5 times the density and keep it; islands get 0.3 times. Over budget, every shape keeps enough splats to stay under a widest size (memory object 0.055, buildings and moving things 0.09, floors, walls and trees 0.24, islands 0.6) and the rest is shared. Budget: 120,000, 200,000 or 300,000 |
| Make a Gaussian | `gauss.js` | Each point gets a middle, a spread (wide along the surface, thin across it), a colour with the light painted in, and a strength |
| Fuzz | `gauss.js` | Fuzz pushes points off the surface, swells them and weakens them. From the slider (0 to 100) times 0.1 to 1.0 by practice box for a memory, 0.3 for scenery |
| Store | `splatview.js` | One float texture, three texels per splat |
| Sort | `splatview.js` | Every drawn frame, a counting sort on distance from the eye |
| Draw | `splatview.js` | One rectangle per splat. The vertex shader projects the 3-D spread to a 2-D ellipse; the fragment shader fades it as a bell curve; blending is back to front |

### Close up (0.5.1)

**Cause of the blur.** Memory objects, the mansion building and moving things kept all their splats even when they alone passed the budget (241,000 of 272,000 wanted an 80,000 or 170,000 budget). Everything else was cut to 5%, so floors and islands became blobs up to 3 units wide. The camera, 9 units from little-me, sat inside them. From far away they look like ground, which is why the whole-palace view was right.

**Fix** (`gauss.js`): no shape is starved to feed another (the widest sizes above). Two smaller things then showed, fixed in the splat view only:

| Problem | Fix |
|---|---|
| A wall right in front of the camera smeared the view | Splats nearer than about 0.72 of the camera distance (at most 8) fade out (`splatview.js` `setNear`) |
| On a phone the thing was at the edge, behind little-me, or behind its own door frame | On arrival the camera turns to the side of little-me with the fewest objects in the way and open floor, and looks mostly at the thing (`splatpage.js` `besideYaw`) |

Still soft: floors and walls, neighbours in front of or behind the thing, and a memory not yet practised (that is the fuzz).

Little-me is the last block of splats; the shader moves and turns that block. The page only redraws when something moved.

Not this: not trained from photos, no view-dependent colour, no walls in the way, no editing (use Build).

## Folded worlds (0.7.0)

Jimmy (2026-12-28): explore worlds without everything showing at once, like collapsed branches in XMind.

| World | Drawn as |
|---|---|
| The one little-me is in (on a bridge: the last one) | Everything: rooms, objects, names, trees and moving things |
| Every other | Island, building and name, dimmed; rooms as bare floors; the number of memories after the name |

It opens when little-me walks in (a world only passed through stays closed). Tapping a closed name walks there. ⚙️, How it looks, Other worlds: Folded / Open. Search and the mind map still cover everything. Splat view only (`splatpage.js` `folded`, `foldAway`, `openWorld`); not Build, not Godot. The splats are built again on entering, which may pause briefly on a slow device.

## Mind maps (0.6.0)

⚙️ → Mind map (XMind reader), on both pages.

| What | Rule | File |
|---|---|---|
| Mirror | The palace drawn as a mind map (world, room, memory; connections listed), made from the palace each time it is opened. Save as `.xmind` | `js/xmind.js` `fromPalace`, `write` |
| Read | Any `.xmind` (`content.json`, or the older `content.xml`), on the device only. Only `http(s)` links are kept | `js/xmind.js` `read`; `js/mindview.js` |
| Rearrange (0.8.0) | A draft only (an opened file, or a copy of the mirror), kept on the device: drag a topic onto another, or tap it to move, reorder, rename, add or remove; own undo | `js/mindedit.js` |
| Add | A first branch becomes a world: its branches rooms (25 to a room), their leaves memories. A whole map three levels or deeper makes one world per first branch, side by side; a shallower one makes one world. One undo step; a title already in that world is left out | `js/model.js` `importTree` |
| Links | A memory may carry `link`; its card has an Open button | `js/model.js`, `js/mansion.js` `cardHTML` |

A file does not flow back by itself: editing in XMind or in the viewer changes nothing in the palace until it is added, and adding never renames, moves or removes. So a topic moved to another world and added again appears twice: rearrange first, then add. A person's list of interests lives in their own file and palace, never in this repo.

Settings are in panels that open and close.

## The Math Mansion (0.5.0)

Jimmy (2026-12-28): "the math mansion should be coming out from my mind palace... different users will have their own."

| Part | How |
|---|---|
| Place | A world over a bridge, with the mansion building behind its plaza. A room for each of the 6 strands; 25 topics as objects |
| One source | `mansion/js/topics_data.js` (made from `mansion/data/topics.json`). `js/mansion.js` reads it. A card looks up the topic by id, so a topic that becomes live updates without changing any palace |
| Cards | Live topic: a button opens its site. Stub: "This topic is not built yet." |
| Each palace has its own | A copy of ordinary worlds, rooms and memories: move them, add to them, practise them. Topics added to `topics.json` later do not appear in a mansion already made |
| Who gets it | The sample and new palaces. A palace already on a device is offered it once (one undo step), and Build has "Add the Math Mansion" while it is missing. "Empty palace" stays empty |

The separate `mansion/` map page is unchanged.

## Family saving (0.5.0; SQL applied 2026-12-28)

Jimmy's answers: sync with the family database, **a palace for each family member**, the others can walk through; yes to a login.

| Table (`supabase/001_palaces.sql`) | Holds | Rule |
|---|---|---|
| `mp_palace` | One row per family member: `id, member_id, name, data` (JSON without practice), `version, updated_at` | A save must be exactly one version on from the row, or it is rejected (409) |
| `mp_recall` | One row per practice answer, keyed by palace and answer id, with `member_id` (who answered) | Added only |
| `mp_palace_copies` | The last 20 earlier versions of each palace, written by a database trigger | Read only through the API |

Row-level security on, `anon` revoked, `authenticated` only, rows in `app_table_registry`. No notes table.

**What the database does not do:** the family shares one login, so it cannot keep family members apart. Only the page does: it writes your own palace and shows the others read only. Separate logins could come later: rows are already keyed by member, so only the policies would change.

| In the page | Rule |
|---|---|
| No sign-in | As before. Everything works and stays on the device |
| Order | The device copy is always saved first. The family copy is a second one. One save in flight at a time; a pause of 1.5 s gathers quick edits |
| First sign-in | "Who are you?", then "Whose palace is this?" for each palace already on the device, before anything is sent |
| Different copies | If the family copy moved on since this device last saw it, or was never seen, you are asked which to keep. The other is kept on the device (last 5), and can be brought back in ⚙️ |
| Offline or refused | The sign at the top and ⚙️ say so. Nothing is lost; it is sent later |
| Others' palaces | ⚙️, "Walk through another palace": read only, and `model.js` refuses changes. Visitors' practice is not recorded |
| Sign out | This device only |

Files: `js/cloud.js` (fetch only), `js/sync.js` (the rules, no DOM), `js/account.js` (the drawer section, questions, visiting).

Not built: notes in the database; a visitor's own practice rings; deleting a family palace; Godot sign-in.

## Decisions from convo v0.1 (2026-11-17)

| Topic | Decision |
|---|---|
| Renderer | Godot now; three.js is a placeholder |
| Splats | Started in Godot (sampled from the palace) |
| Palaces | One, shared |
| Looks | Childish and grand |
| Sync | Family database, planned above |
| First content | Jimmy: childhood. Felix: to ask |
| AI architect | Copy and paste loop |
| Walking | Solid walls, ramps and stairs |
| Growth | Worlds change with rooms, bridges appear with connections, a landmark for the best-known memory |
| Practice | Rounds of five, plus a tour mode |
| Devices | All |

## Decisions from convo v0.2 (2026-11-17)

| Topic | Decision |
|---|---|
| Palaces | One per family member (replaces "one, shared"). Built on the device; sync planned |
| First content | Jimmy's childhood homes as floor plans: a rectangle first, then doors between rooms. Not built; questions in convo v0.3 |
| Splats | The point of the project. On the web, no three.js. Modelled or AI-made, no scans for now |
| Godot | Jimmy tests it himself; the engine is not run in build sessions |
| Tour | Free walking with walk-up pop-ups and "read more" (built), plus Wander |
| Looks | Residential now; libraries, the arcane and great halls later |

## What this is not (0.2.0)

- No AI collaborator yet. The data has a `proposals` list ready; the plan is the copy-and-paste loop (`02 Refs/Skills/ai_json_loop.md`) with preview, accept some, reject.
- Godot and splats exist only as an unrun first increment (`godot/`). No SDF yet.
- Not real architecture: rooms are open-topped boxes on floating islands. No stairs, hidden rooms, portals or changing scale yet.
- No collisions. Little-me walks through walls and floats over gaps.
- Device storage is `localStorage`, not IndexedDB. Enough for text; it changes when pictures or sounds are added.
- Sync between devices waits on the SQL being applied.
- No floor plans yet: rooms are still squares that grow by count.

## Import connections (version 0.4.0, 2026-12-21)

Research: `research/01-import-connections.md`. Questions: `convo/convo v0.6.md`.

- **Where:** Build, panel "Import connections". Put them in a new world (a room called Mind map room is made with it), or in any room.
- **Format:** one title per line. Indent two spaces to nest a line under the one above ("is part of"). `A -> B` joins two titles; `A -> B : leads to` (or *is the opposite of*, *reminds me of*, *goes with*) sets the type. Lines starting with `#` are comments.
- **Limits:** 300 titles at most. Unknown types become *goes with*, with a warning.
- **Undo:** the whole import is one step. It is written to the database by `js/model.js` `importMap()`; the parser is `js/mindmap.js` (no DOM).
- **Nothing is sent anywhere.** Titles become memories of the concept type with no tags or questions; add those afterwards in Build.

