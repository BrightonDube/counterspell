# Design: dashboard-redesign

## Design approach

This is a Requirements-First redesign layered on the existing dashboard-fsrs seams. It preserves the authenticated owner boundary, PostgreSQL as truth, the one-query dashboard read, UTC activity dates, and the existing run lifecycle. The redesign changes presentation and extends the read contract additively; it does not replace judging, reviewing, authentication, recommendations, or the canonical workspace.

## Plain-language design

1. The browser requests `GET /api/dashboard` exactly as it does today.
2. The server runs one ownership-first PostgreSQL statement. In addition to existing aggregates, it groups the owner's completed rows by UTC finish date and returns per-day factual counts.
3. The web parser validates the additive field. Old fields stay present and unchanged.
4. The dashboard view model derives trailing-12-month active days, difficulty proportions, primary action, secondary actions, heatmap range, and concise submission rows.
5. The heatmap is pure view-model logic: UTC date arithmetic, Monday-start weeks, month labels, future dates, intensity buckets, and text equivalents are deterministic and unit-testable.
6. A separate authenticated history endpoint pages through the caller's rows. The compact dashboard links to it rather than trying to render unlimited history.

## Scope boundary and seams

### Reused seams

- Authentication and `UserId` extraction: existing server auth/session and test resolver.
- Dashboard PostgreSQL read: `crates/server/src/dashboard/query.rs`.
- Review summary and recommendation ranking: existing dashboard-fsrs implementation.
- Svelte route and client parser: `web/src/lib/dashboard/` and `web/src/routes/dashboard/`.
- Shared signed-in shell: `web/src/lib/shell/AppShell.svelte`.

### Owned by this spec

- Activity-statistics SQL projection and response mapping.
- Heatmap pure view model and Svelte component.
- Redesigned dashboard component structure.
- Submissions-history server query/handler/types and frontend page.
- Dashboard-only wide shell use and subtle signed-in background treatment.

## Backend design

### Dashboard activity statistics

Extend the existing SQL CTE pipeline. `owned_completed` remains the ownership-filtered source. Add a date aggregate conceptually shaped as:

```text
activity_by_day AS (
  SELECT
    (finished_at AT TIME ZONE 'UTC')::date AS date,
    count(DISTINCT problem_slug) AS distinct_problems,
    count(*) FILTER (WHERE mode = 'submit') AS completed_submits,
    count(*) FILTER (WHERE mode = 'submit' AND verdict = 'accepted') AS accepted_submits
  FROM owned_completed
  GROUP BY 1
)
```

The public item is additive and bounded to 366 rows, newest first:

```json
{
  "date": "2026-11-26",
  "distinct_problems": 2,
  "completed_submits": 3,
  "accepted_submits": 1
}
```

The existing `activity_days` array remains for compatibility and for the established streak calculation. This redesign preserves its pre-existing behaviour exactly, including the server's legacy cap of the newest 366 distinct activity dates; only the additive `activity_stats` field is newly bounded for heatmap use. The client derives active days in the trailing 12 months from the bounded activity field. UTC remains canonical because users currently have no validated timezone preference.

### Recent judged submissions

The existing `recent_submissions` field remains unchanged for compatibility. The redesigned client uses two additive row sets instead of overloading it: up to five final Submit-mode rows in `recent_judged_submissions` for concise history, and active unfinished rows in `active_submissions` for current practice. The active list uses the same display-safe shape, is newest first, and is bounded at 100 rows because the active-run cap configuration itself cannot exceed 100. This keeps every normative in-flight row visible even when it is older than the newest-ten compatibility window, avoids inventing verdicts, and keeps the one-query design.

### Submissions history

Add `GET /api/submissions` with query parameters:

- `limit`: optional integer, default 25, maximum 50.
- `before`: optional opaque cursor encoding `(created_at, id)` of the last row from the previous page.

The endpoint has no user selector. It authenticates first, rejects unknown, duplicate or malformed query parameters, applies the cursor with a tuple comparison, and returns items plus `next_cursor` when another page exists. Ordering is `created_at DESC, id DESC`, matching the existing recent-row ordering, and the owner/created index includes the `id` tie-breaker for equal timestamps. The cursor is opaque to clients but deterministic server-side. Invalid cursors, limits and query shapes return stable JSON `400 invalid_request` errors without SQL detail.

### Failure behaviour

- Dashboard database failure: unchanged `503 dashboard_unavailable`.
- History database failure: `503 submissions_unavailable` or the established nearest server error convention.
- Malformed history cursor/limit: `400 invalid_request`.
- Signed out: `401 unauthenticated`.
- No partial response is labelled complete.
- History rows use the slug recorded on the submission as their durable identity and left-join catalogue metadata. If a pre-catalogue row references a problem whose metadata is absent, the row remains visible with `problem: null`; title and difficulty are never invented.

## Frontend design

### Layout

`/dashboard` uses a wide shell variant capped at 75 rem (1,200 px). Other signed-in routes remain at the existing width. The shared shell background becomes more subtle globally, but width is dashboard-only.

The ready dashboard hierarchy is:

1. compact statistics strip with difficulty distribution;
2. prominent recommended/review action;
3. practice heatmap;
4. two-column-on-desktop, independent-height focus and recent sections;
5. compact more-challenges list with catalogue link.

Loading, signed-out, error, and empty states remain explicit. The no-practice state does not fabricate progress and still offers a real next action when the catalogue has one.

### Primary action selection

A pure view-model function chooses exactly one primary action:

1. if `reviewSummary` exists, the due concept stays primary with `Spaced repetition` framing;
2. when the review has a sibling challenge, that challenge is the target and the copy says it practises the same concept;
3. when the backend supplies the normal fallback challenge, the copy explicitly labels it as a general challenge rather than concept practice;
4. when no unsolved published challenge is available, the primary remains the truthful review concept and its call to action is catalogue browsing rather than invented direct practice;
5. when no review is due, the first suggested challenge is primary;
6. if neither exists, a real catalogue/browse action is shown without pretending to be a recommendation.

Secondary challenges are remaining suggestions after removing the primary slug. Normal recommendation support copy is derived from `reasonLabel` plus concept names; review support copy uses the backend-provided review kind and concept. No invented sentence is introduced.

### Heatmap view model

`buildContributionHeatmap(activityStats, today, rangeMonths)` returns serialisable rows:

- three- and six-month range starts are computed by subtracting whole calendar months in UTC; the one-year range starts 365 UTC days before today so it matches the backend's inclusive 366-date trailing window, then aligned backward to Monday;
- range end is today; future cells only appear as padding at the end of the final week and are marked `future`;
- rows are Monday through Sunday;
- columns are weeks;
- month labels are emitted only when the first UTC day of a month appears in a column;
- each cell carries date, active state, intensity bucket, distinct problem count, completed Submit count, accepted Submit count, today/future flags, and accessible text;
- intensity buckets are data-driven thresholds, initially 0, 1, 2, 3, and 4+ distinct problems.

Date arithmetic uses UTC milliseconds or explicit UTC calendar logic. No local `Date` setter is allowed to shift a day.

The Svelte component renders buttons with `aria-label` and a roving tab stop: exactly one cell is in the tab order, arrow keys move through the Monday-Sunday grid, and the tab stop follows focus. A complete expandable textual equivalent lists every past in-range date newest first, including inactive days, so the small graphical targets are not the only access path. Tooltips may be custom but must appear on focus as well as hover and must not be the only access path. Inactive and future cell boundaries use full-strength tokens measured at or above 3:1 non-text contrast against the page background.

### Visual treatment

Use existing semantic Tailwind tokens. No new libraries. Difficulty segments use moss, candle, and steel/info rather than red. Accepted verdicts may use success green; failures may use danger red. Primary CTA uses candle. Elevated surfaces are limited to the primary action and perhaps one unified dashboard container; most sections are divided by whitespace and hairlines.

## Security and privacy model

- Ownership comes only from the authenticated session/test resolver.
- Dashboard aggregation starts from `WHERE user_id = $1`; history does the same.
- Cursor data cannot select a different owner.
- No code, hidden tests, hidden expected output, private diagnostics, session data, provider ids, or secrets are selected.
- Svelte renders output as text only.

## Verification design

### Unit and component seams

- `buildContributionHeatmap`: Monday alignment, month labels, leap-year boundary, range lengths, future padding, today, empty input, duplicate date guard, intensity buckets, UTC stability.
- Dashboard parser: additive field required/validated, malformed dates/counts rejected, old shape compatibility decision explicit.
- Primary-action selector: review wins, normal recommendation fallback, no duplicate secondary, factual copy only.
- Dashboard screen: compact headings/counts, three-to-five recent Submit rows, review integration, history link, empty/error/auth states.
- History client/page: pagination state, cursor forwarding, mode labels, empty/error states.

### Database and API seams

- `pg_dashboard_activity_statistics`: two users, canary rows, distinct-problem intensity, repeated same-problem runs not increasing intensity, Submit counts, accepted counts, and privacy.
- `pg_dashboard_recent_judged`: Run rows do not displace latest Submit rows.
- `pg_submissions_history`: owner isolation, deterministic order, pagination, no hidden/code fields.
- HTTP tests: signed-out 401, invalid cursor/limit 400, stable unavailable error.

### Browser evidence

Use `counterspell-testserver`, real PostgreSQL, built static assets, and Bearer fixture identities. Capture desktop, tablet, and mobile screenshots before and after. Validate keyboard focus and responsive collapse manually through Playwright-driven browser checks. The scripted judge remains a test seam; screenshots are evidence of layout/data wiring, not proof of judge correctness.

## Open questions resolved by Brighton on 26 Nov 2026

1. Extend `/api/dashboard` backward-compatibly: **yes**.
2. Keep UTC day boundaries: **yes**.
3. Intensity uses distinct problems per day: **yes**.
4. Streak retains completed Run-or-Submit meaning: **yes**.
5. Active days means trailing 12 months: **yes**.
6. Steel Night palette wins over the mock: **yes**.
7. Recommendation copy is factual, not invented prose: **yes**.
8. Due reviews become the primary action: **yes**.
9. Implement the real submissions-history seam: **yes**.
10. Recent dashboard entries are Submit-mode judged rows: **yes**.
11. Background subtlety may improve globally; width is dashboard-only: **yes**.
12. Heatmap defaults to six months and does not persist range: **yes**.
13. Longest streak is omitted: **yes**.
14. Requirement-linked test changes are documented through this spec: **yes**.
15. Local browser verification/screenshots are authorised for this task: **yes**.
16. Work remains uncommitted and unpushed in the current checkout: **yes**.
