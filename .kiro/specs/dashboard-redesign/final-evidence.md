# Final evidence: dashboard-redesign

Date: 2026-11-27  
Delivery boundary: working-tree changes only. No branch change, commit, push, deployment, production write, or secret disclosure occurred.

## Task status

T01-T13 are complete. This file is the T14 final evidence report; T14 is marked complete in `tasks.md` after the independent-review outcome and verification evidence below.

DR-1 through DR-8 are satisfied within the evidence boundaries documented here.

## Independent review

Independent review feedback was received and acted on before final verification:

- The Important legacy-catalogue finding was correct: additive active and judged dashboard rows could disappear when a legacy `problem_slug` no longer resolved to catalogue metadata. The fix uses `LEFT JOIN problems`, preserves the durable `problem_slug`, makes catalogue metadata nullable in additive rows, renders “Problem details unavailable”, and proves the behavior in PostgreSQL regression tests.
- Lifecycle/status and whitespace findings were fixed: queued/claimed/compiling/ghost-hunting/internal-error/expired/failed states now have distinct truthful labels, and compact metadata no longer renders as `Submit·`, `UTC·`, or `2days`.
- Independent backend and frontend reviews of the final working tree found **no Critical findings and no Important findings** in the nullable-metadata, owner-isolation, pagination, privacy, lifecycle-rendering, or heatmap behavior.
- A Minor narrow-viewport heatmap finding was fixed after review: the default heatmap now uses a direct Svelte element binding and positions overflowing content at the latest end on initial mount as well as after range switches. The browser regression failed before the fix (`scrollLeft + clientWidth` was 288 against a required minimum of 296 at 320 px) and passed after it.

Accepted Minor findings and evidence boundaries:

1. The page-level overflow assertion is weak by itself because the shell clips overflow. It is treated only as incidental evidence; the meaningful proof is the direct internal heatmap scroller geometry and the six-month fit assertions.
2. Browser-test locators still use the presentational `.overflow-x-auto` class and a document-global today-cell query. This is test brittleness only; production uses direct element binding and component-scoped focus lookup.
3. Frontend timestamp validation is shape-based for the server’s whole-second UTC format. The production SQL emits valid UTC timestamps, so this is parser-hardening headroom rather than a current data-corruption path.
4. History parsing does not separately enforce that optional catalogue `problem.slug` equals the durable row `problem_slug`; the backend join makes that mismatch impossible for a correct server.
5. PostgreSQL pagination tests exercise equal whole-second timestamps and UUID tie-breaking, but not fractional-microsecond cursor round-trips.
6. The keyset index existence is tested, but the runtime query plan is not proven to use an index seek; deep-page performance was not contractual in this redesign.
7. `HistoryCursor::render()` has a theoretical epoch fallback for unformattable timestamps. Cursor inputs are database timestamps parsed through RFC 3339, so this was accepted as non-actionable for the current contract.

Previously noted Minor items not treated as defects: small heatmap pointer targets are mitigated by keyboard access and the textual daily-details equivalent; lifetime streak remains intentionally omitted because the current backend contract does not provide truthful lifetime streak data.

## Implemented properties and invariants

- `/api/dashboard` remains authenticated, owner-scoped, backward-compatible, and assembled through one PostgreSQL read.
- `activity_days` is preserved; additive `activity_stats` is bounded to at most 366 UTC days.
- Heatmap intensity counts distinct problems practised per UTC day, not repeated executions of one problem.
- Streak/activity eligibility remains the established completed Run-or-Submit UTC rule; only heatmap intensity uses the stricter distinct-problem measure.
- Queue expiry, unfinished rows, and infrastructure failures do not create activity or practice statistics.
- Recent dashboard submissions are final judged Submit-mode rows; active rows never invent verdicts.
- Active rows are additive and bounded independently of the legacy newest-ten compatibility list.
- Legacy rows with missing catalogue metadata remain visible in additive dashboard feeds and complete history, with durable `problem_slug` and no guessed metadata.
- `/api/submissions` accepts no user selector, is owner-scoped, bounded to 1-50 rows, newest-first, and uses timestamp/UUID keyset pagination with an opaque malformed-input-rejecting cursor.
- Responses expose display-safe fields only: no source code, hidden tests, judge diagnostics, provider identifiers, session data, or other learners' rows.
- Range selection is component-local, defaults to six months, uses UTC date arithmetic, and does not fabricate activity.
- Steel Night semantics are preserved: candle is the primary action accent, green is pass/success, red is failure/error, and Hard is not represented as red.

## Tests added or materially changed

- Web parsing/model tests: `web/src/lib/dashboard/types.test.ts`, `heatmap.test.ts`, `summary.test.ts`, `labels.test.ts`, `client.test.ts`.
- Web component tests: `DashboardScreen.test.ts`, `ContributionHeatmap.test.ts`, shell tests, and submission-history tests under `web/src/lib/submissions/`.
- PostgreSQL/API tests: `crates/server/tests/pg_dashboard_query.rs`, `pg_dashboard_api.rs`, `pg_dashboard_privacy.rs`, `pg_submissions_history.rs`, and `submissions_api.rs`.
- Browser regression tests: `web/e2e/dashboard.spec.js` and the dashboard case in `web/e2e/a11y.spec.js`.
- Testserver fixtures in `crates/testserver/src/main.rs` for comparison, extensive-history, active-run, inactive, review-due, and new-user scenarios.

## Fresh verification evidence

### Web gates

Commands run from `web/`:

```sh
npm run test
npm run check
npm run lint
npm run format:check
npm run build
```

Fresh output:

- `npm run test`: **105 test files passed, 1 skipped; 805 tests passed, 4 skipped**; exit 0.
- `npm run check`: **svelte-check found 0 errors and 0 warnings**; exit 0.
- `npm run lint`: completed with no lint errors; exit 0.
- `npm run format:check`: **All matched files use Prettier code style!**; exit 0.
- `npm run build`: completed; adapter wrote `web/build`; artifact check reported **no source maps in build output (WP09)**; exit 0.

Non-blocking existing toolchain noise: npm reports unknown user config keys; Vitest/happy-dom prints `ECONNREFUSED` noise for port 3000 while tests pass; the production build warns about direct `eval` in third-party `web-tree-sitter` and large chunks. None of these is a dashboard test failure.

### Rust gates

Commands run from the repository in WSL with `CARGO_TARGET_DIR=/home/brighton/counterspell-target`:

```sh
cargo fmt --all -- --check
cargo clippy -p counterspell-server --all-targets -- -D warnings
cargo test --workspace
cargo test -p counterspell-server --test submissions_api
```

Fresh output:

- `cargo fmt --all -- --check`: exit 0.
- `cargo clippy -p counterspell-server --all-targets -- -D warnings`: exit 0. The only warning is the pre-existing unused `axum-extra` dependency warning in `crates/server/Cargo.toml`.
- `cargo test --workspace`: exit 0; aggregated output was **244 suites, 1698 tests passed, 0 failed, 571 ignored**.
- `cargo test -p counterspell-server --test submissions_api`: **6 passed, 0 failed**.

### PostgreSQL gates

Commands used a throwaway PostgreSQL database through `DATABASE_URL` without writing the URL or password to the repository:

```sh
DATABASE_URL=<throwaway-postgres> cargo test -p counterspell-server --test pg_dashboard_query -- --ignored pg_
DATABASE_URL=<throwaway-postgres> cargo test -p counterspell-server --test pg_dashboard_api -- --ignored pg_
DATABASE_URL=<throwaway-postgres> cargo test -p counterspell-server --test pg_dashboard_privacy -- --ignored pg_
DATABASE_URL=<throwaway-postgres> cargo test -p counterspell-server --test pg_submissions_history -- --ignored pg_
```

Fresh output:

- `pg_dashboard_query`: **13 passed, 0 failed**.
- `pg_dashboard_api`: **2 passed, 0 failed, 3 filtered out**.
- `pg_dashboard_privacy`: **5 passed, 0 failed**.
- `pg_submissions_history`: **4 passed, 0 failed**.

These include regression proof that additive active/judged dashboard rows and complete history rows survive missing catalogue metadata.

### Real-browser gates

The testserver ran the production Axum router, real PostgreSQL, deterministic fixture data, the built static assets, and a scripted judge:

```sh
DATABASE_URL=<throwaway-postgres> CS_TEST_PORT=5198 STATIC_DIR=web/build RUN_RATE_IP=10000 \
  cargo run -q -p counterspell-testserver
```

Browser commands used the installed Chromium headless shell through `E2E_EXECUTABLE` because the default Playwright browser revision was not installed:

```sh
cd web && E2E_EXECUTABLE=<installed-chromium-1243> \
  npx playwright test --config=playwright.manual.config.js e2e/dashboard.spec.js
cd web && E2E_EXECUTABLE=<installed-chromium-1243> \
  npx playwright test --config=playwright.manual.config.js e2e/a11y.spec.js \
  --grep "axe finds no violations on the dashboard"
```

Fresh output:

- Dashboard browser E2E: **8 passed, 0 failed**.
- Dashboard axe signed-out/signed-in test: **1 passed, 0 failed**.
- The one-year mobile regression proves `scrollWidth > clientWidth`, the scroller is at the horizontal end, and today's cell remains visible.
- The six-month mobile regression proves the heatmap fits a 390 px mobile viewport without internal horizontal scrolling.
- The narrow-mobile regression proves that when the default heatmap overflows at 320 px, initial scroll starts at the latest end and today remains visible.

### Screenshot capture

Command:

```sh
E2E_EXECUTABLE=<installed-chromium-1243> node web/scripts/capture-dashboard-verification.mjs \
  --suite after --base-url http://127.0.0.1:5198 \
  --out verification/dashboard-redesign/after
```

Fresh output:

- **captured 15 after scenarios in verification/dashboard-redesign/after**; exit 0.
- Total browser console errors across scenarios: **0**.
- Scenarios with horizontal page overflow: **none**.
- `activeNow` detected only in `active-run-desktop`.
- `reviewDue` detected only in `review-due-desktop`.
- Six-month mobile heatmap dimensions: **358 x 358** (`heatmapScrollWidth`/`heatmapClientWidth`).
- One-year mobile heatmap dimensions: **557 scroll width / 358 client width**, proving intentional internal scrolling.
- History desktop and mobile initially rendered **25 rows** with pagination available.
- Captured text contains `python · Submit · ...`, correct UTC spacing, and `2 days`; it does not contain `Submit·`, `UTC·`, or compact number-day concatenations.
- Source fingerprint: `2521f878f45d9a2ce024b9d47c6ca2ba094cb6d7366364742c8b1bdd61219ec2`.
- Build fingerprint: `a67ca319ad3f17759feaf1267763d5cfe31076afa7899bb0919fde2b33d0dcd2`.

After screenshots:

- `verification/dashboard-redesign/after/comparison-desktop.png`
- `verification/dashboard-redesign/after/comparison-tablet.png`
- `verification/dashboard-redesign/after/comparison-mobile.png`
- `verification/dashboard-redesign/after/extensive-desktop.png`
- `verification/dashboard-redesign/after/extensive-tablet.png`
- `verification/dashboard-redesign/after/extensive-mobile.png`
- `verification/dashboard-redesign/after/one-year-mobile.png`
- `verification/dashboard-redesign/after/active-run-desktop.png`
- `verification/dashboard-redesign/after/inactive-desktop.png`
- `verification/dashboard-redesign/after/review-due-desktop.png`
- `verification/dashboard-redesign/after/new-user-desktop.png`
- `verification/dashboard-redesign/after/new-user-mobile.png`
- `verification/dashboard-redesign/after/history-desktop.png`
- `verification/dashboard-redesign/after/history-mobile.png`
- `verification/dashboard-redesign/after/signed-out-mobile.png`

Archival before captures are under `verification/dashboard-redesign/before/`. They are baseline comparison evidence only; the capture tooling does not reconstruct the old implementation or prove when those files were originally produced.

Visual inspection of the fresh after captures confirmed the compact statistics strip, prominent next action, horizontal difficulty distribution, heatmap range controls, flat concept rows, concise recent submissions, secondary challenge list, responsive mobile layout, review-priority state, truthful new-user empty state, readable history timestamps, one-year mobile heatmap initialized at the newest end, and narrow-mobile default heatmap content initialized at the latest end.

## Data and evidence limitations

- Browser evidence uses `counterspell-testserver` with a scripted judge. It proves routing, ownership, data wiring, rendering, pagination, accessibility, and responsive behavior; it does **not** prove production judge correctness.
- The deterministic browser catalogue contains only the seeded fixture problems, so extensive visual history necessarily repeats those fixtures. Distinct-problem aggregation is proved independently in PostgreSQL tests.
- The review-due fixture seeds a due FSRS card directly. It validates review prioritisation even though that synthetic user has no submission rows; real learners normally acquire review cards through practice.
- Dates and streak boundaries are intentionally UTC. The UI labels this explicitly.
- Lifetime/longest streak is intentionally omitted because no truthful backend lifetime streak metric exists in the current contract.
- The first local attempt to run the PostgreSQL harness failed authentication because the temporary runner encoded the throwaway container password incorrectly; after correcting the harness encoding, the fresh database gates above passed. This was a verification-harness setup failure, not a product-test failure.
- The first local Playwright attempt could not launch because the browser revision expected by the installed Playwright package was absent. Using the installed Chromium 1243 headless shell through the documented `E2E_EXECUTABLE` seam produced the passing browser evidence above.
- Earlier `/mnt/c` build artifacts produced unrelated SIGSEGV/resource failures under memory pressure. Final Rust evidence used the Linux-native target directory and completed cleanly.

## Rust lesson

Rust distinguishes “no value” from “operation failed”. For the history cursor parser, malformed opaque text carries no useful error detail, so `Option<Self>` is smaller and clearer than `Result<Self, ()>`. Clippy/type inference also showed why an explicitly typed empty vector such as `Vec::<String>::new()` can be necessary when inference does not flow through comparison macros.
