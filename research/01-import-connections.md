# 01. Importing a mind map's connections

## The question
Connections made in a mind map should come into the palace, in a world or room the person can explore from.

## What was found (judgement, from the project's own data model)
- The palace already stores memories (nodes), rooms (places), worlds, and connections (relationships with a type: goes with, leads to, is part of, is the opposite of, reminds me of). A mind map's branches map onto "is part of", and its cross-links onto the other types.
- Most mind-mapping tools export an outline (indented text) or an OPML/XML list. An outline needs no special software to write, so text is the first format.
- Keeping the import as text means nothing leaves the device and the file format can grow later.

## Options
1. **Outline and arrows as text (built, v0.4.0).** Indentation makes "is part of" links; "A -> B : type" makes the others. One undo step takes the whole import back. Small.
2. **Import a file (.opml or JSON).** Reads a file from the device. Medium: needs a parser per format; OPML is the common one.
3. **Import into a world, many rooms.** Spread branches across rooms by topic. Medium to large: needs a layout rule for where each branch goes.

## Recommendation
Option 1 now, tested with a real mind map exported by Jimmy's tool (not yet done, so untested on real data). Option 2 when a real file is available.
