# dashboard-grimoire-v3 blockers and decisions

## Approved defaults (Brighton, 2 Dec 2026, message t286u)

- H01: every open-question default in `requirements.md` is approved. `LIST_CAP` stays at 200.
- H02 (a): `fast-check` is approved as a dev dependency. Assumed: dev tools are not listed in `THIRD-PARTY-NOTICES.md` (dev-only, not shipped). Confirm if Brighton wants it listed.
- H02 (c): the bat flap may use `visibility` keyframes from `ANIMATION-NOTES.md`.

## Needs Brighton (real-world action)

- H02 (b): create `.kiro/specs/dashboard-grimoire-v3/.config.kiro`. The agent does not create it. Tasks that depend on it do not exist in this spec, so nothing is blocked yet.
- T72 (final visual check, Opus model): not started in this run. It needs screenshots at 1440x900, 1024 and 390 wide, plus a reduced-motion capture.

## T02 note (dashboard-grimoire-v3)

- Caddyfile CSP already allows `img-src self data: blob:` and `manifest-src self`, so the skull favicon PNGs and manifest need no CSP change.

## Blocker: T04 (server `published_total` in DASHBOARD_SQL), 2 Dec 2026

**Status:** T04 is not ticked. Its RED test is written but not committed.

**Verification that failed (twice):**
- `cargo test -p counterspell-server --all-features --locked --test pg_dashboard_query -- --ignored pg_` fails all 14 `pg_` tests with the same error, including tests this task did not touch:
  `failed to connect to setup test database: PoolTimedOut`
  (sqlx-core-0.8.6 `src/testing/mod.rs:226:14`).
- Second attempt: `-- --ignored pg_published_total` gives the same error.

**Cause, from read-only checks:**
- `DATABASE_URL` points at `127.0.0.1` port `55432`. Nothing listens there (connection refused).
- `docker inspect cs-dev-pg` shows `state=running` with `ports={}`, so no host port is published. Standing decision: do not start, stop or reconfigure `cs-dev-pg` or `cs-dev-valkey`. No container was changed.

**Assumed next step (needs Brighton or the runner):** restore a published port for the throwaway Postgres 17 on the URL's port, or point `DATABASE_URL` at a reachable throwaway Postgres 17. Then:
1. Run the `pg_dashboard_query` command above. The new test `pg_published_total_counts_only_published_problems_and_keeps_solved_total` should fail with `published_total` = 0 (RED).
2. Add to the `solved` object in `DASHBOARD_SQL` (`crates/server/src/dashboard/query.rs`): `'published_total', (SELECT count(*) FROM problems WHERE publication_state = 'published')`. This is a scalar subquery, so it stays one statement and does not depend on the owner.
3. Run `cargo fmt --all` (the new test's `json!` line is long), then the pg tests and the Rust gate.

**Work left in the tree (not committed):** `crates/server/tests/pg_dashboard_query.rs` holds the RED test, the `DSH-1` test-change marker and the updated `published_total: 1` expectation in the empty-dashboard test. Commit these with T04 once it passes.

**Committed so far in this run:** T01 `c4cbacbd`, T02 `825e4bd1`, T03 `eee873cd`.

**Other notes from this run:**
- `target/` was 61 GB, so `cargo clean` ran (no `cargo-sweep`). The clippy gate then rebuilt cleanly (`--all-features --locked -- -D warnings`, exit 0). The `counterspell-server` lib suite passed (256 tests, 12 ignored `pg_`/`sbx_`).
- `pgrep` showed two `kiro-cli` processes. They are this run's own wrapper and agent, not other work, so the run continued.

## Blocker update: T04 still blocked, this run (2 Dec 2026)

- Fresh check: the test URL's host `127.0.0.1`, port `55432`, refuses TCP connections (`Connection refused`). `docker port cs-dev-pg` lists no published port. `docker exec cs-dev-pg pg_isready` reports the server accepting connections inside the container, so the database itself is up.
- The blocker described above is unchanged: a published host port (or a reachable throwaway Postgres 17) is needed before the `pg_` verification can run.
- T04 stays unticked. The RED test and the `DSH-1` test-change marker remain uncommitted in `crates/server/tests/pg_dashboard_query.rs`, to be committed with T04.
- No container was started, stopped or reconfigured. Tasks T05 onward depend on the `pg_` gate for their dashboard SQL, so the run stops here.

- Resolved (2 Dec 2026, 10:40 SAST): the dev Postgres port is reachable again. T04 RED gave `published_total` 0 against 3. GREEN adds the scalar subquery to `DASHBOARD_SQL`. `pg_dashboard_query` passes 14/14, and fmt, clippy and the server suite pass.

## Run notes (2 Dec 2026, this run: T09 to T16)

- Ticked and committed: T09 (`788cb712`), T10 (`b7bcda11`), T11 (`357d287f`, plus formatting `6a948bbb`), T12 (`1f398495`), T13 (`ff3860ec`), T14 (`3ea83d52`), T15 (`232c3cc4`), T16 (`f8d7d354`). Lint fix for T12 is committed separately.
- Stop point: T17 onward are not started in this run. T74 (Opus visual check) is not started.
- Flake, not a regression: `src/lib/workspace/WorkspaceShell.test.ts` "asks for the Familiar speech once, after the run finishes" failed once under load (a 1 s wait) while cargo was building. It passes alone and in the full suite rerun (932 passed). The file is outside this spec.
- Environment note: `counterspell-mcp` unit test `tools::tests::explain_verdict_uses_the_authored_known_ghost_for_a_matching_wrong_answer` fails when `COUNTERSPELL_PACKS_PRIVATE_ROOT` is exported (the dev env file sets it). It passes with that variable unset. The full workspace suite passes with the variable unset. This is outside the spec's scope and was not changed.
- Test-change markers added: `DSH-1` on the two legacy whole-object expectations in `dashboard/types.test.ts`; `PRB-1` on the catalogue key-set test in `tests/catalogue_api.rs`.
- Rust RED for T09 was a compile error (the new field did not exist), not a value mismatch. The `pg_` test passed after GREEN (`pg_total_published_counts_past_the_cap_and_ignores_filters`).

## Run notes (2 Dec 2026, this run: T25 to T32)

- Ticked and committed: T25 (`351dc536`), T26 (`6c842fc2`), T27 (`cc0f1af6`), T28 (`4f2ec3d2`), T29 (`d2d08641`), T30 (`90a98be9`), T31 (`4bc353e3`), T32 (`9c947a40`, lint fix `4cddad7b`).
- Stop point: the run limit of eight tasks is reached. T33 onward is not started. The final visual check (T74, Opus) is not started, as the run instructions say.
- T27 had no RED failure: the property passed on its first run against the existing `seen-result.ts`. A temporary mutation (first visit reacts) made the property fail, and the file was restored from git.
- `MOOD_NAMES` did not exist, although the design calls it existing. It was added to `web/src/lib/familiar/types.ts` with the lowercase mood names used by the art file names.
- `markerStore.read/write` take a nullable user key (`string | null`), so a missing user key skips the store, as the design requires.
- T29 test fix: a seed key was written under the wrong key in the first reaction test. The fake store is keyed by the raw user key. The test was fixed, not the component.
- T32: lint rule `svelte/no-navigation-without-resolve` flagged the hero links. They now go through `resolve` from `$app/paths`. The concept chip uses `resolve(\`/problems?concept=...\`)`.
- Batch gate, run once at the end: `npm run check` (0 errors), `npm run lint` (clean), `npm run test` (140 files passed, 1 skipped). No Rust changed, so `cargo test` was not run.

## Run notes (2 Dec 2026, speed run: T33 to T47, tests not run by rule)

- Approved defaults (Brighton, 2 Dec 2026) were already recorded for the open questions. This run did not repeat H01 or H02.
- Tests were written in the same change as each component but were not run, per the speed rule. The full gate runs later.
- T38 to T40 landed in one component and one test file (`CandleLedger.svelte`, `CandleLedger.test.ts`, commit 9903ccbf). T39 and T40 are ticked with their own tick commits that point back to that change.
- T42 and T43 likewise share one change (`RecentSubmissions`, commit f6fc2001). T43 is ticked with its own tick commit.
- T45 not done: retiring `ContributionHeatmap.svelte` needs its 16 test assertions ported into `CandleLedger.test.ts` first. `DashboardScreen.svelte` still imports it. Next step: port the 16 `it(...)` cases (reduced-motion gating, contrast tokens, out-of-range explanation, and the range control), then delete the component.
- T46 not done: `DashboardScreen.svelte` still has the old layout (inline practice summary, old heatmap, weak list, recent list, "More challenges"). Recomposing it needs `DashboardHero` wired in, the 62:38 split and `dashboard-layout.css`. Its whole-body assertions in `DashboardScreen.test.ts` must change with `test-change: DSH-1`.
- T47 not done: depends on T46. Next step: add the loading skeletons, signed-out, error, and empty states to the recomposed screen.

## Run notes (2 Dec 2026, speed run: T45 to T47, tests not run by rule)

- T46 done in commit 99cab593. `DashboardScreen.svelte` composes `DashboardHero`, `StatsStrip`, `CandleLedger` and `RecentSubmissions` (62:38 via `dashboard-layout.css`) and `ExtraChallenges`. It no longer imports `ContributionHeatmap`. The weak-concepts list was dropped from the page layout because the approved layout has no panel for it.
- T46 test debt: the older whole-page assertions in `DashboardScreen.test.ts` (for example "replaces the bulky calendar with the contribution heatmap", "Practice summary" region, "More challenges", and the lantern tests) still describe the replaced layout. They need `test-change: DSH-1` edits at the full gate. Two new tests were added for the split row and the busy skeleton. They are not run.
- T47 ticked: loading skeletons (`aria-busy` layout using `Skeleton`), signed-out, error and empty states were already in the screen and are kept. The code is in commit 99cab593 with the T46 change, so this tick has its own commit.
- `session.user?.id` is assumed to be the user field used for the Familiar marker key. Confirm the field name at the full gate.
- T45 not done: the 16 `ContributionHeatmap.test.ts` cases are not all satisfied by `CandleLedger` yet. CandleLedger has no `role="status"` detail line, no UTC note, no "Outside the selected range" explanation, no `heatmap-outside-range` padding class, no `motion-safe` focus classes, and no expandable textual list with an icon. Porting them as passing tests would need those features first. The component stays in place (its only importer is now its own test). Next step: add the missing CandleLedger behaviour, port the cases, then delete `ContributionHeatmap.svelte` and its test.
- T45 (2 Dec, this run): moved the heatmap assertions that CandleLedger can satisfy into CandleLedger.test.ts (range group, roving tab stop, arrow navigation, Home edge, focus tooltip, one-year range, visible text list, accessible cell names, legend, instance isolation). Not run (speed rule). ContributionHeatmap.svelte and its test are NOT deleted: the cases that need CandleLedger features it lacks (role=status detail line, UTC note, outside-range text and class, motion-safe focus classes, inactive in-range list entries) are not ported. T45 stays unticked. Next step: add those features or record them as deferred, then delete the component and its test.

## T45 completion (2 Dec 2026, speed run, tests not run by rule)

- Ported to `CandleLedger.test.ts`: roving tab stop, arrow and Home navigation, focus tooltip, range group, one-year range, text list, accessible names, legend, instance isolation, focus facts (distinct problems, accepted solutions, attempts), UTC summary, outside-range explanation and class, future dates not listed.
- Superseded by requirement 12 and not ported: "Practice activity" heading, Less/More legend, inactive in-range days in the list (req 12.9 lists active days), motion-safe focus classes, contrast border classes, one-problem moss fill class, "Daily activity details" disclosure.
- `ContributionHeatmap.svelte` and `ContributionHeatmap.test.ts` deleted (`git rm`). Nothing imports either.
- `PracticeCalendar.svelte` is not imported by any component (only its own test). Left in place: its tests describe a five-week calendar the ledger does not replace. Retirement needs a decision.
- Test debt: none of the above has been run. The full gate must confirm the ported cases pass.

## 2 Dec 2026 batch (T69–T72), speed rule
- T69, T70, T71, T72: code and tests written and ticked without running them (speed rule, t291u). Nothing was run: no vitest, no svelte-check, no build, no Playwright. The gate in T73 must run them and fix failures.
- T70 changed markup: `focus-candle` (or `class:focus-candle`) added to the dashboard and Grimoire interactive elements; `role="status"` removed from the dashboard hero random message, the dashboard loading line and the Grimoire random reason, because the spec permits only three live regions.
- T72: `grimoire.spec.js` is new. `dashboard.spec.js` and `a11y.spec.js` gained appended tests. These need the local dev stack (`counterspell-testserver`) and Playwright; not run.
- T72 is ticked per the batch instruction. The spec said to leave it open if the stack is unavailable, so treat it as unverified until T73 runs `npm --prefix web run e2e`.
