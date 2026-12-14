# Tasks: dashboard-redesign

All tasks implement `requirements.md` and `design.md`. `[S]` means sequential. `[P]` means parallel-safe after dependencies. Do not tick tasks unless the authorised Kiro spec-driver verification flow does so. For this Devin run, work remains uncommitted and unpushed in the current checkout.

## Rules for every task

- Follow TDD strictly: write the smallest failing test, watch it fail for the expected reason, implement minimally, then keep the whole relevant suite green.
- Preserve the canonical crates, the existing `/api/dashboard` fields, authentication ownership, run lifecycle semantics, Steel Night tokens, and backward compatibility.
- No fabricated production data, no new UI/chart library, no branch change, no push, no deployment, no secrets access.
- Database tests use the repository's `pg_` ignored-test convention and canary users.
- Every Rust change ends with a short plain-English Rust lesson in the implementation report.
- When old assertions are replaced, cite DR requirement ids in the test change because this spec supersedes the presentation-only parts of the old dashboard UI expectations.

## Wave 0: contracts and pure models

- [x] **T01 [S] Extend dashboard types and parser for activity statistics**
  - Files: `web/src/lib/dashboard/types.ts`, `types.test.ts`, dashboard fixtures used by component tests.
  - Add the additive `activity_stats` and `recent_judged_submissions` response fields with strict date/count validation and unique-date enforcement.
  - Verify: focused Vitest parser tests fail first, then pass; malformed dates/counts and duplicates are rejected.
  - Requirements: DR-4, DR-8.

- [x] **T02 [P] Build the contribution heatmap pure view model**
  - Files: `web/src/lib/dashboard/heatmap.ts`, `heatmap.test.ts`.
  - Implement UTC-safe 3/6/12-month ranges, Monday-start alignment, month labels, future padding, intensity buckets, tooltips/text data, leap/year boundaries, empty input, and duplicate-date rejection or deterministic handling.
  - Verify: focused Vitest tests fail first, then pass.
  - Requirements: DR-3, DR-8.

- [x] **T03 [P] Build primary-action and dashboard summary pure view models**
  - Files: `web/src/lib/dashboard/summary.ts`, `summary.test.ts`.
  - Implement trailing-12-month active-day derivation, difficulty visualisation data, primary review/challenge selection, secondary de-duplication, factual support copy, and concise Submit rows.
  - Verify: focused Vitest tests fail first, then pass.
  - Requirements: DR-1, DR-2, DR-5, DR-8.

## Wave 1: backend additive reads

- [x] **T04 [S] Extend the one-query dashboard read**
  - Files: `crates/server/src/dashboard/{query.rs,types.rs}`, dashboard query tests.
  - Add bounded per-day activity statistics and up to five final Submit-mode rows without removing existing fields or adding queries.
  - Verify: unit mapping tests fail first, then pass; `cargo test -p counterspell-server dashboard` passes.
  - Requirements: DR-4, DR-5, DR-8.

- [x] **T05 [P] Prove dashboard activity ownership and aggregation in PostgreSQL**
  - Files: `crates/server/tests/pg_dashboard_query.rs`, `pg_dashboard_privacy.rs`, related fixtures.
  - Add canary tests for distinct-problem intensity, repeated same-problem executions, completed/accepted Submit counts, unfinished/infrastructure exclusion, 366-row bound, and cross-user privacy.
  - Verify: ignored `pg_` tests fail before implementation where the field is absent, then pass against a throwaway database.
  - Requirements: DR-4, DR-8.

- [x] **T06 [S] Implement authenticated submissions-history endpoint**
  - Files: `crates/server/src/submissions/`, server router, API tests, migration only if inspection proves an index is missing.
  - Add `GET /api/submissions` with limit validation, opaque cursor pagination, deterministic ordering, owner-only rows, display-safe fields, and stable errors.
  - Verify: HTTP and unit tests fail first, then pass; no user selector is accepted.
  - Requirements: DR-6, DR-8.

- [x] **T07 [P] Prove submissions-history pagination and privacy in PostgreSQL**
  - Files: `crates/server/tests/pg_submissions_history.rs` or existing integration location.
  - Cover two-user canaries, deterministic order, multiple pages, invalid cursor behaviour, active rows without verdicts, and no source/hidden data.
  - Verify: ignored `pg_` tests pass against a throwaway database.
  - Requirements: DR-6, DR-8.

## Wave 2: frontend redesign

- [x] **T08 [S] Replace the practice calendar with the contribution heatmap component**
  - Files: `web/src/lib/dashboard/PracticeCalendar.svelte` or successor component, component tests.
  - Render the pure heatmap accessibly with range controls, month labels, legend, today/inactive/future treatment, focus/hover day information, and text equivalents.
  - Verify: component tests fail first, then pass; keyboard/focus labels are present.
  - Requirements: DR-3, DR-7, DR-8.

- [x] **T09 [S] Rebuild the dashboard information hierarchy**
  - Files: `web/src/lib/dashboard/DashboardScreen.svelte`, dashboard component tests, route/shell files only as needed.
  - Implement the compact statistics strip, horizontal difficulty visualisation, prominent action, integrated review count/priority, flat focus rows, concise judged submissions, secondary challenges, history link, and independent-height sections.
  - Preserve loading, signed-out, retry/error, malformed response, no-activity, accepted-success, and active-run states.
  - Verify: component tests fail first, then pass with DR requirement citations for intentional presentation changes.
  - Requirements: DR-1, DR-2, DR-5, DR-7, DR-8.

- [x] **T10 [P] Add the submissions-history page**
  - Files: `web/src/lib/submissions/`, `web/src/routes/dashboard/submissions/+page.svelte` or the established route location.
  - Implement client parsing, paginated fetching, Run/Submit labels, empty/loading/error/signed-out states, and links from dashboard.
  - Verify: unit/component tests fail first, then pass; no fabricated rows.
  - Requirements: DR-6, DR-7, DR-8.

- [x] **T11 [P] Apply shell width and background treatment**
  - Files: `web/src/lib/shell/AppShell.svelte`, `web/src/routes/dashboard/+page.svelte`, shell tests.
  - Add dashboard-only 1,200 px wide shell use and make shared Halloween background subtle, fixed, non-repeating, and readable.
  - Verify: shell tests/checks fail first where applicable, then pass; other routes retain normal width.
  - Requirements: DR-1, DR-7, DR-8.

## Wave 3: verification and evidence

- [x] **T12 [S] Run unit, integration, and build gates**
  - Files: only fixes needed by failures.
  - Run focused Vitest suites, full `npm run test`, `npm run check`, `npm run build`, Rust fmt/clippy/workspace tests, and relevant ignored PostgreSQL tests against a throwaway database.
  - Verify: record exact commands, pass/fail counts, and unrelated pre-existing failures by name.
  - Requirements: DR-8.

- [x] **T13 [S] Browser-verify and capture after screenshots**
  - Files: only fixes needed by visual/accessibility failures.
  - Use `counterspell-testserver`, real PostgreSQL, built static assets, and Bearer fixture users. Seed or create real fixture activity through API/database test fixtures, then capture desktop, tablet, and mobile after screenshots. Compare against the supplied mock at the level of hierarchy and density, not exact colour values forbidden by Steel Night.
  - Verify: inspect rendered screenshots, keyboard/focus behaviour, responsive collapse, review-due state, empty/new-user state, and extensive-history state. Report data limitations explicitly.
  - Requirements: DR-1 through DR-8.

- [x] **T14 [S] Independent review and final evidence report**
  - Files: only fixes required by review findings.
  - Run the repository's requesting-code-review and receiving-code-review process. Fix Critical/Important findings, document Minor findings and evidence boundaries.
  - Verify: final report includes task status, tests added/changed, properties or invariants, exact verification commands, screenshots, data limitations, and the Rust lesson if Rust changed.
  - Requirements: DR-8.
