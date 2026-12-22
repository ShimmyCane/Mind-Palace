# School maths strands and the topics in the Mansion

Date of research: 2026-12-21. Searches: three standard web searches (NCTM strands; Clements and Sarama learning trajectories; Common Core grade 3 domains). A fourth was not needed.

## What the sources say

**NCTM (Principles and Standards for School Mathematics, 2000).** Five content strands: Number and Operations, Algebra, Geometry, Measurement, Data Analysis and Probability. Five process standards: Problem Solving, Reasoning and Proof, Communication, Connections, Representation. The strands describe what is learned; the process standards describe how. Grade bands are pre-K to 2, 3 to 5, 6 to 8, 9 to 12, and the strands do not carry equal weight in every band.
Sources: https://www.NCTM.org/uploadedFiles/Standards_and_Positions/Principles_and_Standards/pssm_faq.pdf (search result: FAQ); https://www.NCTM.org/uploadedFiles/Standards_and_Positions/PSSM_ExecutiveSummary.pdf (search result: executive summary); https://en.wikipedia.org/wiki/Principles_and_Standards_for_School_Mathematics (search result; counts ten standards, five content plus five process).

**Clements and Sarama, learning trajectories.** Each trajectory has a goal, a developmental progression of levels of thinking, and teaching practices. Early levels begin with verbal counting and the cardinality principle. The 4th edition orders its chapters counting, comparing, early addition and subtraction, composition of number, place value, multidigit arithmetic, multiplication and division, fractions. That order suggests a sequence but does not state prerequisites outright. A ZDM systematic review (2024) is the likely source for explicit prerequisite links; its full text was not read here.
Sources: https://www.routledge.com/Learning-and-Teaching-Early-Math-The-Learning-Trajectories-Approach/Clements-Sarama/p/book/9781032949758 (search result: book page); https://dreme.stanford.edu/publication/systematic-review-of-learning-trajectories-in-early-mathematics (search result: review, not read in full).

**Common Core State Standards, grade 3 (most results were state-adapted versions).** Operations and Algebraic Thinking covers multiplication and division. Number and Operations: Fractions covers fractions on a number line. Measurement and Data covers time, liquid volume, mass, area (linked to multiplication and addition) and representing data. Number and Operations in Base Ten and Geometry are also in grade 3.
Sources: https://ospi.k12.wa.us/sites/default/files/2022-12/mathstandards_grade3.pdf (search result: Washington adaptation); https://www.cde.ca.gov/ci/ma/cf/documents/mathgrade3fwlmg2.pdf (search result: California). Wording varies by state; cite the official NGA/CCSSO text for exact wording.

## Gaps

- The prerequisite chain (for example counting to place value to multiplication) is not stated outright in any source read. Prerequisite links in `data/topics.json` are judgement.
- Money is not placed in a strand by any source read. Coins sits in Measurement by judgement.
- Roman numerals is not named in any source read; it is placed in Number by judgement (it is a number notation).
- Row-Boat is a reasoning puzzle. NCTM treats reasoning as a process, not a content strand, so it has its own wing ("Reasoning and puzzles") by judgement.

## Topic list with strand

| Topic | Strand (wing) | Status | Basis |
|---|---|---|---|
| Roman Numerals | Number and operations (Number Wing) | live | judgement |
| Coins | Measurement (Measurement Garden) | live | judgement; CCSS grade 3 Measurement and Data is the nearest source |
| Exponents | Number and operations (Number Wing) | live | judgement |
| Multiply | Number and operations (Number Wing) | live | CCSS grade 3 Operations and Algebraic Thinking (multiplication) |
| Primes | Number and operations (Number Wing) | live | judgement |
| Row-Boat | Reasoning and puzzles (Reasoning Lake) | live | judgement (process standard) |
| Fractions | Number and operations (Number Wing) | stub | CCSS grade 3 Number and Operations: Fractions |
| Place value | Number and operations (Number Wing) | stub | CCSS grade 3 Number and Operations in Base Ten |
| Shapes and angles | Geometry (Shape Garden) | stub | NCTM Geometry strand |
| Measurement | Measurement (Measurement Garden) | stub | NCTM Measurement strand |
| Time | Measurement (Measurement Garden) | stub | CCSS grade 3 Measurement and Data (time) |
| Patterns and algebra | Algebra (Pattern Terrace) | stub | NCTM Algebra strand |
| Data and graphs | Data analysis (Data Gallery) | stub | NCTM Data Analysis strand; CCSS grade 3 represent and interpret data |

The full pair scores are in `research/adjacency.md`.
