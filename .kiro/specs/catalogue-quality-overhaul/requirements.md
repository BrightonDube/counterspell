# Requirements: catalogue-quality-overhaul

Status: CQO-1 to CQO-50 approved at gate CQO-W0 (7 Dec 2026). CQO-51 to CQO-66 (section K, valid-shape generator) added 11 Dec 2026 after Brighton's option A decision; implementation waits for task T67's review. Original status line: **draft, awaiting Brighton's approval at gate CQO-W0.** Written 6 Dec 2026 after a read-only discovery pass. Nothing in this spec has been committed, pushed or imported. Pack content changes need a branch decision first (design open question Q1).

## Introduction

The Grimoire catalogue has 205 published packs. A deterministic audit (`scripts/pack-audit.py`, output in `docs/catalogue-audit/`) and a manual read of sample packs show that many statements are hard to understand, a few are wrong, and the authoring pipeline cannot prevent either. Examples found so far:

- Themed words stand in for plain technical terms. 147 of 205 statements use at least one of marks, runes, boughs, arcs, folios, wards, rites, tallies, favours or grilles in the contract text.
- 90 statements do not define one or more parameters in the Input section.
- `digit-rite`: the statement example returns `1` for `101`, while the authored sample and the reference return `2`.
- `kindred-path`: the first example calls the function with three arguments, but the function takes four.
- `bit-count` and `bit-isolate`: the Input section says `2^53 - 1`, the Constraints say `2^60`, and the schema says `2^53 - 1`.
- 4 packs have hidden cases outside their own schema. 20 packs have a hidden case equal to a public sample, which PIP-12 forbids.
- The problem page shows the title twice, and drops the worked explanation of every example.
- The pipeline tells authors to "keep it short" (`.kiro/skills/grimoire-pack-authoring/SKILL.md` rule 3), and its static validator checks headings and length only.

This spec repairs every existing pack, fixes the page, and changes the pipeline so the same defects cannot return. It extends `pack-authoring-pipeline`, `problem-catalogue` and `grimoire-packs`. It does not create a second authoring system.

Sources: `docs/requirements.md` (PCK-1 to PCK-3, VAL-5), `docs/system-design.md` §4, §6, §7, §8; `.kiro/specs/pack-authoring-pipeline/` (PIP-1 to PIP-49); `.kiro/specs/problem-catalogue/` (D11, D13, D19, CAT-I9); `.kiro/steering/brighton-decisions.md` (private-repo split, importer role, rotation); `packs/README.md`; `.kiro/skills/grimoire-pack-authoring/SKILL.md`; `.kiro/skills/pack-review/SKILL.md`; `.kiro/pipeline/`; `crates/grimoire/src/` (codes, statement, pipeline); `crates/judge/src/catalogue/statement.rs`; `web/src/lib/workspace/` (`spell-view.ts`, `SpellTab.svelte`, `statement.ts`).

### Out of scope

- Setting `status = "published"`, writing or editing `approval.toml`, importing into Postgres, and deploying. These stay human gates (PIP-1, PIP-28).
- New launch languages, new parameter types, graph or tree schema types, floating-point returns. Where a pack needs one, the pack is redesigned instead (CQO-34). Since 11 Dec 2026 the opt-in valid-shape generator (section K) adds shape rules on top of the existing four schema types. It does not add a new parameter type: trees, graphs and linked lists are still integer lists.
- Visual redesign of the approved workspace. Only the duplicated and dropped content is fixed.
- Deleting published problems.

## Glossary

- **Pack**: one problem, in a public tree (`packs/<slug>/`) and a private tree (`counterspell-packs-private`, `packs/<slug>/`).
- **Contract**: the function name, parameter names and types, return type, input constraints, edge-case semantics and output rules of one pack.
- **Statement format v2**: the statement structure defined in design D3.
- **Tracker**: `docs/catalogue-audit/tracker.toml`, one entry per pack, machine fields plus manual review fields.
- **Editorial correction / metadata correction / behavioural correction**: the three change classes in CQO-40.
- **Independent oracle**: a second implementation or a hand derivation of a pack's answers that does not come from the pack's reference solution.
- **Sandbox**: the judge's sandbox on the rootless daemon. Pack code runs nowhere else.

## Requirements

### A. Safety, scope and process

1. **CQO-1** THE SYSTEM SHALL keep the public and private split. No hidden input, hidden expected value, generator seed, reference code, incorrect program, ghost value or approval value SHALL appear in the public repository, a pull request, a log, a report, a tracker field or a frontend response. Reports and trackers SHALL hold counts and pointers only.
2. **CQO-2** THE SYSTEM SHALL run reference, incorrect and oracle code only through the judge sandbox on the rootless daemon. It SHALL NOT run any of it on the host.
3. **CQO-3** THE SYSTEM SHALL NOT set `status = "published"`, write or edit `approval.toml`, import a pack, push, merge or deploy without Brighton's explicit yes for that action. Every behavioural change SHALL wait for approval (CQO-41).
4. **CQO-4** THE SYSTEM SHALL NOT create, switch or rename a git branch or worktree. Content changes SHALL start only after Brighton names the branch for each repository (open question Q1).
5. **CQO-5** THE SYSTEM SHALL work from the tracker. After any interruption, work SHALL resume from the first pack whose `review_status` is not `verified` or `blocked`, and SHALL NOT restart or skip a pack.
6. **CQO-6** THE SYSTEM SHALL use one cargo build tree, one agent at a time, and the disk and memory limits in `.kiro/steering/disk-and-builds.md`.

### B. Inventory and tracker

7. **CQO-7** THE SYSTEM SHALL count packs from the repository trees, not from an assumed number. Underscore packs (`_test`, `_demo`) SHALL be listed separately and excluded from the 205.
8. **CQO-8** THE SYSTEM SHALL keep one tracker entry per pack with these machine fields: slug, title, difficulty, track, concepts, `pack_version`, public status, private half present, incorrect-program count, hidden-case count, known-ghost count, statement size, example counts, deterministic findings. It SHALL keep these manual fields: `review_status` (`unreviewed`, `reviewed`, `corrected`, `verified`, `blocked`), `change_class`, proposed difficulty, proposed concepts, defects found, corrections, educational value, similar packs, blocked reason, verification evidence.
9. **CQO-9** WHEN the audit script runs again, THE SYSTEM SHALL rewrite machine fields and SHALL preserve every manual field.
10. **CQO-10** THE SYSTEM SHALL keep the totals (total, reviewed, corrected, verified, blocked) in `docs/catalogue-audit/SUMMARY.md` and SHALL NOT report a total it cannot derive from the tracker.

### C. Statement standard

11. **CQO-11** THE SYSTEM SHALL keep distinctive themed titles and SHALL allow a plain technical `subtitle` for discovery (for example title "The Alloc Rite", subtitle "First-Fit Memory Allocation"). The subtitle SHALL NOT reveal the solution technique of a problem whose difficulty comes from finding that technique.
12. **CQO-12** THE SYSTEM SHALL write the contract text (Task, Input, Output, Notes, Constraints) in conventional programming and mathematical terms. A themed word MAY appear in the scenario sentence. It SHALL NOT replace a technical term in the contract text.
13. **CQO-13** THE SYSTEM SHALL define, for every parameter, its name, meaning, element meaning, allowed range and length, and any relation to another parameter (equal lengths, index into another list, encoding of a graph, tree or linked list).
14. **CQO-14** THE SYSTEM SHALL state the output exactly: type, ordering, ties, duplicates, empty and impossible cases, sentinel values (and whether a sentinel can also be a real answer), indexing base, rounding and modulus rules.
15. **CQO-15** THE SYSTEM SHALL render the title once, the function signature once, the examples once and the constraints once on the problem page.
16. **CQO-16** THE SYSTEM SHALL use valid Markdown only: no escaped backticks that render literally, no raw HTML, no malformed headings.
17. **CQO-17** THE SYSTEM SHALL use the term "integer" wherever a negative value is allowed, and SHALL NOT use "whole number" for a range that includes negatives.
18. **CQO-18** THE SYSTEM SHALL keep wording original. It SHALL NOT copy statements or examples from another platform (PIP-3).

### D. Per-problem review

19. **CQO-19** THE SYSTEM SHALL review every pack individually: read the public and private halves, reason about the intended contract, and record defects and corrections in the tracker. A generic wording pass over many packs SHALL NOT count as a review.
20. **CQO-20** WHEN the statement and the reference disagree, THE SYSTEM SHALL decide the intended contract from the pack's samples, hidden-case notes, ghost explanations, hints and the learning objective before it changes either side. It SHALL NOT rewrite the statement to match code it has not verified.
21. **CQO-21** THE SYSTEM SHALL give each pack at least one normal example, one edge case and, where a common misconception exists, one example that shows it. Every example SHALL be an authored sample, so the sandbox checks it (SBX-01).
22. **CQO-22** THE SYSTEM SHALL check every constraint number against the input schema, the samples, the hidden cases, the generator, the reference, all launch languages and the judge's serialisation.
23. **CQO-23** THE SYSTEM SHALL assign difficulty by the rubric in design D5 and SHALL record the reasoning in the tracker. A change of difficulty SHALL be a metadata correction.
24. **CQO-24** THE SYSTEM SHALL assign track and concept tags by the rules in design D6. Tags SHALL describe the task, SHALL NOT name the solution technique of a pack whose difficulty is finding it, and SHALL come from `packs/catalogue.toml`.
25. **CQO-25** THE SYSTEM SHALL record for each pack what skill it teaches and why a learner should solve it. A pack with no distinct purpose SHALL be flagged for the duplicate process (CQO-36).

### E. Private verification

26. **CQO-26** THE SYSTEM SHALL verify each reference against an independent oracle (brute force, hand derivation or property check), in the sandbox, over the samples, every hidden case and a bounded set of extra inputs. A hidden expected value SHALL NOT be produced only by running the reference.
27. **CQO-27** THE SYSTEM SHALL check every hidden case and ghost input against the pack's input schema, and SHALL report violations by pack and index.
28. **CQO-28** THE SYSTEM SHALL check that no hidden case duplicates a sample or another hidden case, that the cases cover empty or minimal input, a single item, the maximum size, boundaries, negatives where allowed, and equal or duplicate values, and that each known ghost is a realistic beginner mistake.
29. **CQO-29** WHEN a hidden case or ghost is replaced, THE SYSTEM SHALL derive the new expected value by hand or by the independent oracle, SHALL add the old value's hash to the retired-value list, and SHALL bump `pack_version`.

### F. Page, importer and API

30. **CQO-30** THE SYSTEM SHALL remove the duplicated title now, without any pack change, by dropping a leading statement heading that equals the problem title.
31. **CQO-31** THE SYSTEM SHALL carry an optional `explanation` per sample from `meta.toml` to the API and the page, and SHALL show it with its example. It SHALL show no hidden value.
32. **CQO-32** THE SYSTEM SHALL keep one source for each field: title and subtitle from `meta.toml`, signature from the metadata, examples from `[[samples]]`, constraints from the statement's `## Constraints` list, difficulty and tags from `meta.toml`.
33. **CQO-33** THE SYSTEM SHALL cover each rendering defect with a regression test: duplicate title, duplicate constraints, duplicate examples, duplicate signature, literal backticks, dropped explanations, stale content after a version change.

### G. Authoring pipeline

34. **CQO-34** THE SYSTEM SHALL add a mandatory design stage before the statement stage. It SHALL write a private design record with: educational objective, audience, concepts, scenario, exact contract, types, constraints, edge-case rules, expected difficulty with the rubric reasoning, intended reasoning, reference complexity, distinction from existing packs, and likely beginner mistakes. It SHALL refuse a pack that needs an unsupported type, an unrepresentable range or an unsupported return.
35. **CQO-35** THE SYSTEM SHALL change the author prompts and skills to require clarity before brevity. The "keep it short" rule SHALL become "complete first, then concise". Sentences SHALL be natural English, each technical term SHALL be defined once, and no solution SHALL be given away.
36. **CQO-36** THE SYSTEM SHALL compare each new or changed pack with the catalogue on contract shape, parameter meaning, output meaning, concepts, constraints and, in the sandbox, behaviour on shared generated inputs. It SHALL flag suspected duplicates for human review and SHALL NOT delete or reject a documented progression.
37. **CQO-37** THE SYSTEM SHALL keep the reviewer separate and read-only, and SHALL add review categories: first-read comprehension, contract completeness, cross-language fit, taxonomy fit, duplication, rendering, privacy. Each finding SHALL have an ID, a severity and a file pointer, and SHALL NOT quote a hidden value.
38. **CQO-38** THE SYSTEM SHALL pass a review round only when correctness is 5, clarity is 4 or more, contract completeness is 4 or more, privacy passes, no finding is a `blocker` or an open `major`, and the mean is 4 or more. A high score in one category SHALL NOT offset a low score in a critical category. A failed round SHALL return the pack to the stage named by the finding. A major correction SHALL get a second independent review.
39. **CQO-39** THE SYSTEM SHALL make every entry point enforce the same standard: the pipeline prompts, `grimoire-pack-authoring`, `pack-review`, `kiro-power/skills/author-problem`, the MCP authoring tools, the hooks and CI. THE SYSTEM SHALL remove any text that describes the old combined public and private layout.

### H. Validation

40. **CQO-40** THE SYSTEM SHALL add deterministic checks to the validator for what can be checked mechanically (design D8 lists the codes). It SHALL keep semantic judgement (clarity, correctness of reasoning, educational value) in the reviewer stage and SHALL NOT claim a regular expression proves either.
41. **CQO-41** WHEN a statement format v2 pack reaches `static_complete`, THE SYSTEM SHALL have shown: zero deterministic errors, a passing sandbox report (SBX-01, SBX-02, SBX-03, SBX-09), a passing independent-oracle report, and a passing review round on the current content hash.

### I. Compatibility, versioning and migration

42. **CQO-42** THE SYSTEM SHALL classify every change as editorial, metadata or behavioural, record the class in the tracker, and bump `pack_version` for every content change (problem-catalogue D11).
43. **CQO-43** THE SYSTEM SHALL NOT change a stored version, a stored submission, a stored judge result, a ghost record or a hint. A new `pack_version` creates a new version row. Published status stays on the old version until Brighton approves and publishes the new one.
44. **CQO-44** THE SYSTEM SHALL change taxonomy through a backward-compatible migration: a retired concept slug keeps working in filters and bookmarks and maps to its replacements.
45. **CQO-45** WHEN a behavioural change makes a problem stricter or different, THE SYSTEM SHALL leave earlier "solved" status in place, SHALL record the version a solve was made against, and SHALL tell Brighton which packs need a re-solve notice (design Q6).
46. **CQO-46** THE SYSTEM SHALL produce, for Brighton's review, a digest per batch (`scripts/pack-review-digest.sh`) so he can re-approve the changed hashes. Until then, the importer's `approval_mismatch` refusal SHALL protect production.

### J. Documentation and delivery

47. **CQO-47** THE SYSTEM SHALL update the statement format docs (`packs/README.md`), the skills, the pipeline prompts and checklists, `docs/pack-pipeline.md`, the steering notes and the Obsidian project notes (as a proposal in `05-Operations/Agent-Proposals/`, because agents do not edit canonical vault notes).
48. **CQO-48** THE SYSTEM SHALL end every Rust task with a short Rust lesson, and SHALL follow strict TDD with hand-derived expected values.
49. **CQO-49** THE SYSTEM SHALL publish only sanitised audit results in the public repository. Private audit detail (anything naming a hidden-case index with a reason that reveals content) SHALL stay in the private repository.
50. **CQO-50** THE SYSTEM SHALL NOT claim completion from a sample, a partial batch or a green build. The final report SHALL give total, audited, corrected, verified and blocked counts that match the tracker.

### K. Valid-shape generator (option A, added 11 Dec 2026)

Brighton chose option A on 8 Dec 2026 and confirmed it on 11 Dec 2026. Some packs describe a tree, a linked list, a rotated sorted list or another structured input, but today the generator draws each list on its own, so most generated hidden inputs are not that structure. Option A adds a second generator that only makes valid inputs. A pack turns it on for itself. Design: section D13. Tasks: T67 to T89.

Words used below:
- **Shape**: a rule that an input must follow beyond its plain schema, for example "these three lists form one binary tree".
- **Shaped pack**: a pack whose private `generator.toml` declares a shape.
- **Shape check**: a function that says whether one input follows the shape.

51. **CQO-51** THE SYSTEM SHALL make the valid-shape generator opt-in per pack. A pack opts in by adding a `[shape]` table to its private `generator.toml`. A pack without that table SHALL get exactly the inputs it gets today, in the same order, from the same seed.
52. **CQO-52** THE SYSTEM SHALL support these shapes:
    1. a binary tree given as three lists `vals`, `left`, `right` of equal length, rooted at index `0`, where `-1` means no child, every other child index points at a node in the list, every node except the root has exactly one parent, and every node is reachable from the root;
    2. a rooted tree given as a parent list, where the root has parent `-1` and every other node's parent chain reaches the root;
    3. a simple undirected graph given as `n` and an edge list, with both ends of every edge in `0` to `n - 1`, no edge from a node to itself, and no repeated edge;
    4. a directed graph with no cycles (a DAG) given as `n` and an edge list, with the same end and repeat rules;
    5. an edge list with a matching cost list of the same length, where every cost is at least `1`;
    6. a rotated sorted list: a list of distinct numbers sorted in increasing order and then rotated by any amount from `0` to its length minus one;
    7. an interval list: rows `[start, end]` with `start <= end`;
    8. a linked list given as a next-index list (and an optional value list of the same length), where every link is `-1` or an index in the list, the walk starts at a declared head, and the pack chooses one of: always ends, always ends in exactly one cycle, or either; with an optional second head whose walk may join the first walk's tail (a shared tail);
    9. a mountain list: numbers that rise strictly to one highest position and then fall strictly;
    10. an ordered event list: rows sorted so a declared column never decreases from one row to the next;
    11. a count limited by a list's length: an integer parameter that is at least `1` and at most the length of a declared list parameter;
    12. a segmented list: a list of segment lengths, each inside a declared range, and a flat list whose length equals the sum of those lengths.
53. **CQO-53** THE SYSTEM SHALL check every generated input of a shaped pack with both the plain schema and the shape check. An input that fails either SHALL never become a hidden case, a ghost candidate, a shrink step or a benchmark input.
54. **CQO-54** THE SYSTEM SHALL make shaped inputs from the pack seed only. The same seed, shape declaration, schema and engine version SHALL give the same inputs in the same order on every machine.
55. **CQO-55** THE SYSTEM SHALL take the size limits of a shaped input from the pack's schema: list lengths, row counts, value ranges and parameter ranges. The shape declaration SHALL NOT allow a value the schema forbids. When the shape cannot fit inside the schema (for example a tree whose child indexes cannot reach the largest node), the validator SHALL refuse the pack.
56. **CQO-56** THE SYSTEM SHALL include, early in every shaped stream and before random inputs, the smallest inputs the schema allows (size `0` when allowed, then size `1`) and simple extreme shapes where the shape has them: a chain (each tree node has one child; a linked list with no branching), a star (one centre node joined to all others) for graphs and rooted trees, a rotation by `0` and by length minus one, a mountain whose top is at the first or last allowed position, all intervals equal, all events at one time.
57. **CQO-57** THE SYSTEM SHALL vary shaped inputs: random parent choices, random relabelling of node indexes (the tree root and linked-list heads stay where the declaration puts them), random rotation amounts, random cycle positions and random values inside the schema ranges.
58. **CQO-58** THE SYSTEM SHALL carry the shape from the private `generator.toml` into the stored problem version, so the judge's ghost hunt, shrinking and benchmark use the same shape as the import. The seed SHALL stay private and SHALL NOT be stored with the shape.
59. **CQO-59** THE SYSTEM SHALL shrink a shaped ghost only to smaller inputs that still follow the shape (for example by removing a leaf, shortening a list and renumbering links, or dropping one interval). It SHALL keep the existing rule that each accepted step strictly lowers the size measure.
60. **CQO-60** THE SYSTEM SHALL check the shape declaration in the validator (design D13.6, codes `SHP-01` to `SHP-06`): the declaration parses and fits the schema, the first 200 shaped inputs are valid and distinct, every public sample, curated hidden case and known-ghost input follows the shape, and a shaped pack carries a rotation record for its version.
61. **CQO-61** WHEN a pack opts in, THE SYSTEM SHALL bump its `pack_version`, give it a new seed, retire every curated hidden value it replaces in `retired-values.toml`, and add a `[[rotated]]` record for the new version. A pack SHALL NOT turn the shape on or change it at an existing `pack_version`.
62. **CQO-62** WHEN a pack opts in, its statement SHALL say the input is always valid (for example "the three lists always form one binary tree rooted at `0`"). The Notes that describe behaviour on broken input, step limits and visiting orders SHALL be removed. The reference MAY be simplified. Its answers on valid inputs SHALL stay the same unless the old answer was wrong (CQO-20).
63. **CQO-63** THE SYSTEM SHALL keep curated hidden cases hand-derived (CQO-26, CQO-29). The new generator only makes the generated part of the hidden set. A curated case that does not follow the shape SHALL be replaced by a new hand-derived valid case, keeping the count.
64. **CQO-64** THE SYSTEM SHALL keep shape declarations, seeds, hidden inputs and expected values out of every public file, log, report and tracker field (CQO-1). Public docs MAY show a shape declaration only with invented example values and no seed.
65. **CQO-65** THE SYSTEM SHALL record for every migrated pack whether an answer accepted on the old version could be judged differently on the new one, and list those packs for a re-solve notice (CQO-45). Old submissions and results SHALL NOT be judged again (CQO-43).
66. **CQO-66** THE SYSTEM SHALL keep a reference whose running time grows exponentially on valid inputs out of the shaped-generator work. Such a pack SHALL get a bounded reference method and a judge check at the largest allowed input before its statement claims that range (rune-gap, summon-rite).
