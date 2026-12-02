# dashboard-grimoire-v3: gate fix blockers

Gate run: `gate-dashboard-grimoire-v3` (commit 1c69e498). Fixes are committed by path in this branch.

## Stopped: concurrent workflow in this checkout

A second `kiro-cli` run with this same gate-fix prompt (pid 33923) and a `chess-bot-v3`
worktree run were active during this session. Cargo was not run here, to avoid two builds and
two agents editing one repo. Resume the items below when that run has finished.

## Open items

1. **Rust: mcp known-ghost test (uncommitted).** `crates/mcp/src/tools.rs` has the fix for
   `explain_verdict_uses_the_authored_known_ghost_for_a_matching_wrong_answer`. The test
   used the `count-pairs` fixture, but a real private checkout of `count-pairs` shadows it,
   and that checkout has different known-ghost ids. The test now uses its own fixture slug
   (`count-pairs-fixture`) and no longer skips. Not yet verified. Run:
   `CARGO_BUILD_JOBS=4 ~/.cargo/bin/cargo test -p counterspell-mcp explain_verdict_uses`,
   then `cargo fmt --all -- --check` and clippy, then commit `crates/mcp/src/tools.rs`.

2. **E2E: sqlx checksum mismatch on the dev database.** `crates/testserver` stops with
   `VersionMismatch(20261201120000)`. The migration file matches `e8611ac6`. The dev database
   records a different checksum. The file SHA-384 is
   `0ec6221a2712789632c0d5890e0f27601e50af9b0f902b14bc07280888e36253907a51e8a6441837fcd88f2df3351f2a`.
   The database needs its `_sqlx_migrations` row reconciled. This was not done here, because it
   needs the database credentials and the shared dev database is in use. Brighton or the operator
   should decide this.

3. **Vitest: `DashboardScreen.test.ts` (18 tests, not fixed).** These tests assert the pre-v3
   layout: a "Practice summary" region, a "Next practice" region, a "Practice activity" heading,
   a difficulty image, "Spaced repetition", "2 failed attempts", and a legacy poison lantern on
   accepted runs. The v3 screen (T46) has the hero, the stats strip, the ledger and the recent
   submissions instead. The tests should be rewritten against the v3 layout under `test-change:
   DSH-1`, citing requirement 236 and the v3 panel requirements. The poison-lantern-on-accept
   test needs a product decision first: the spec does not require it. This is a test rewrite,
   not a code fix, so it was not done here.

4. **Svelte warnings (not gate failures).** `CandleLedger.svelte:123` (grid role without
   tabindex) and `CandleStatusIcon.svelte:32` (pointer handler on span without a role).

## Changes made (for review)

- Svelte directives: `class:focus-candle` became `class:focus-candle={true}`. The bare
  form read `focus - candle` as an expression.
- `GrimoireToolbar`: props for `problems`, `continueSlug`, `dashboardFailed` and `onOpen`
  were typed but not destructured. The Status reason moved out of its label.
- `GrimoireScreen`: `continueTarget` gets `{problemSlug}` rows. Typed `resolve` routes.
  `SvelteSet` replaces `new Set`.
- `catalogue-view`: `sortUnsolvedFirst` is generic, so it keeps the row type.
- Dashboard and scene CSS: `var(--x, #hex)` fallbacks removed. Names that are not
  palette tokens were mapped to palette tokens. Scene mask `#000` became `black`
  (`test-change: DSH-1`, scene-stage test).
- Scene and Familiar animations (`props.css`, `wraith.css`, `DashboardFamiliar`) sit behind
  `prefers-reduced-motion: no-preference`.
- `dashboard-layout.css`: both ratio forms are written. The `minmax` line applies.
- `CandleLedger`: focus moves the roving tab stop. Range tests query the `radio` role that
  bits-ui renders (`test-change: DSH-1`).
- `DashboardHero`: the random-unsolved message has `role="status"`. The a11y live-region
  allow-list gains it (`test-change: DSH-1`).
- Tests that read sources with `import.meta.url` now use `process.cwd()`.
  The happy-dom environment gives a non-file URL.
- `e2e/dashboard.spec.js`: removed an unused variable. The assertions are unchanged.
