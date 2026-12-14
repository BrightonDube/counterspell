# Requirements: dashboard-redesign

## Purpose

Redesign the signed-in learner dashboard so it communicates what to practise next with less clutter, less vertical scrolling, real backend data, and a compact professional Steel Night interface. The redesign preserves the existing authenticated dashboard contract where possible, extends it additively for honest activity statistics, and adds the missing submissions-history seam already outlined by the system design.

This is a **Requirements-First** feature spec. The files in this directory define the feature; spec generation executes no implementation task.

## Sources and fixed decisions

- Brighton redesign brief and mockup, 26 Nov 2026: compact statistics, prominent next action, GitHub-inspired heatmap, flat focus/submission rows, subdued background, responsive and accessible dashboard.
- Brighton grilling answers, 26 Nov 2026: all sixteen assumptions accepted, including UTC activity boundaries, backward-compatible `/api/dashboard` extension, distinct-problem heatmap intensity, due-review prioritisation, real submissions history, six-month default range, no longest-streak metric, no commit/push, and local browser verification for this task.
- `docs/product-brief.md`, `docs/requirements.md`, `docs/system-design.md`, and `docs/palette.md`.
- `.kiro/specs/dashboard-fsrs/`: authenticated ownership, one-query dashboard read, UTC activity days, run lifecycle and FSRS review seams.
- `.kiro/specs/costume-polish/`: activity days are real completed practice and must never be fabricated.

## Scope

### Must

- A redesigned dashboard at the existing `/dashboard` route.
- Backward-compatible extension of `GET /api/dashboard` with UTC-normalised per-day activity metrics.
- A bounded submissions-history API and page using the authenticated owner only.
- A GitHub-inspired contribution heatmap with Monday-to-Sunday columns, month labels, range controls, tooltips/text equivalents, and a six-month default.
- Compact summary, prominent next action, focus areas, recent submissions, and secondary challenge list.
- Real backend data only in production UI; no fabricated streaks, activity, review state, progress, prose, or execution results.
- Keyboard access, visible focus, readable contrast, meaningful empty states, reduced-motion-safe presentation, and responsive layouts.

### Out of scope

- Changing authentication, judging, ghost hunting, FSRS scheduling, catalogue publication, or run execution semantics.
- Changing the approved Steel Night palette, fonts, dark-only launch mode, or canonical repository layout.
- Fabricating explanatory recommendation prose or longest-streak data.
- Deploying, pushing, changing branches, or touching production services.
- A new UI library, chart library, or replacement business-logic layer.

## Glossary

- **Activity day:** a UTC calendar date on which the authenticated learner has at least one completed Run or Submit. This preserves the existing dashboard-fsrs meaning.
- **Meaningful practice intensity:** the number of distinct problems with at least one completed Run or Submit on that UTC day. Repeated executions of the same problem on that day do not increase intensity.
- **Completed Submit:** a submission row with `mode = 'submit'` and lifecycle `status = 'completed'`, regardless of user-code verdict.
- **Accepted solve:** a published problem counted solved under the existing dashboard-fsrs rule.
- **Submission history:** the authenticated learner's own run/submission rows, bounded and paginated, exposing only display-safe fields.

## Requirements

### DR-1: compact information hierarchy

**User story:** As a learner, I want the dashboard to tell me what matters first, so that I know what to practise next without scanning a stack of cards.

1. THE dashboard SHALL use a maximum content width of approximately 1,200 px on desktop while remaining responsive on tablet and mobile.
2. THE dashboard SHALL replace the donut chart, three large difficulty cards, standalone review card, oversized calendar, and bottom-only recommendations with a compact horizontal statistics section, one prominent next-action section, a heatmap, flat focus-area rows, recent submissions, and secondary challenges.
3. THE statistics section SHALL show problems solved, current streak, active practice days over the trailing 12 months, and reviews due.
4. Difficulty breakdown SHALL use one horizontal visualisation with Easy, Medium and Hard counts that accurately represents the underlying solved data, including zero and all-zero states.
5. Adjacent independent sections SHALL size to their own content rather than stretching to equal heights unnecessarily.
6. THE UI SHALL preserve loading, signed-out, error/retry, empty-account, active-run, and malformed-response states.

### DR-2: prominent next action and review priority

**User story:** As a learner, I want one clear next action, so that I do not waste time choosing.

1. THE dashboard SHALL promote one relevant challenge immediately below the statistics section.
2. WHEN one or more reviews are due, THE prominent action SHALL prioritise the due-review challenge or review concept and SHALL identify it as spaced repetition.
3. WHEN no review is due, THE prominent action SHALL use the highest-ranked suggested challenge.
4. Recommendation copy SHALL be derived only from factual backend fields such as reason, concepts, difficulty, and title.
5. Secondary recommended challenges SHALL appear in a compact list and SHALL not duplicate the prominent action.
6. THE review count SHALL appear in the statistics summary even when zero; no standalone review card is required.

### DR-3: contribution heatmap

**User story:** As a learner, I want a compact practice heatmap, so that I can understand consistency over months rather than a bulky month grid.

1. THE dashboard SHALL render a GitHub-inspired contribution heatmap with consistent Monday-to-Sunday row alignment, week columns, month labels, and an intensity legend.
2. THE heatmap SHALL support three-month, six-month and one-year ranges and SHALL default to six months for each component mount.
3. Activity intensity SHALL be the count of distinct problems meaningfully practised on each UTC day, not the count of repeated Run executions.
4. Tooltip and text-equivalent content SHALL show the exact UTC date plus available factual statistics: distinct problems practised, completed Submits, and accepted Submits where present.
5. THE heatmap SHALL distinguish today, inactive days, active intensity levels, and future dates through labels/text as well as visual treatment.
6. THE heatmap SHALL use UTC date boundaries consistently and SHALL NOT fabricate historical activity.
7. Keyboard users SHALL be able to reach day information or an equivalent readable list.
8. THE heatmap SHALL handle leap years, month boundaries, year boundaries, empty activity, duplicate activity rows, and users with extensive histories without shifting a UTC day.

### DR-4: dashboard activity contract

**User story:** As the operator, I want honest per-day activity facts from PostgreSQL, so that the UI never invents progress.

1. `GET /api/dashboard` SHALL remain authenticated, ownership-scoped, and one PostgreSQL read for the assembled dashboard response.
2. THE response SHALL retain the existing fields, including `activity_days`, while additively exposing bounded per-day activity statistics for at most 366 UTC days.
3. Each activity statistics item SHALL include the UTC date, distinct problem count, completed Submit count, and accepted Submit count derived only from the authenticated learner's rows.
4. Queue expiry, unfinished rows, and infrastructure failures SHALL NOT create activity or statistics.
5. User-scoped aggregation SHALL be constrained by the authenticated `UserId` before grouping or joining.
6. THE API SHALL return trailing-12-month active-day count or enough bounded data for the client to derive it without a second dashboard request.
7. Hidden test data, source code, judge diagnostics, session data, provider identifiers, and other learners' rows SHALL NOT appear in the response.

### DR-5: focus areas and recent submissions

**User story:** As a learner, I want compact weakness and outcome rows, so that I can scan what failed and what happened most recently.

1. Concepts to revisit SHALL render as flat compact rows with concept names and failed-attempt counts.
2. THE dashboard SHALL expose a concise recent-submissions section showing the latest three to five final judged Submit-mode entries by default.
3. Each recent row SHALL show the problem, verdict or lifecycle state in words, and passed/total test counts when available.
4. Active or unfinished rows SHALL NOT invent a verdict.
5. THE response SHALL additively expose active unfinished rows independently of the compatibility-limited newest-ten list, bounded at the maximum configured active-run cap.
6. Colour SHALL support, never replace, textual status.

### DR-6: submissions history

**User story:** As a learner, I want access to my complete run and submission history, so that the compact dashboard does not hide existing information.

1. THE SYSTEM SHALL provide an authenticated submissions-history endpoint for the caller's own rows, with a bounded page size and deterministic newest-first ordering.
2. THE endpoint SHALL support cursor or offset pagination sufficient to reach older rows without exposing another learner's data.
3. Items SHALL include only display-safe fields already allowed on the dashboard: run id, recorded problem slug, problem summary when catalogue metadata exists, language, mode, lifecycle status, verdict when present, passed/total/score, created time, and finished time. Missing catalogue metadata SHALL be represented as absent rather than guessed, and SHALL NOT cause the owner's history row to disappear.
4. THE dashboard SHALL link to a submissions-history page or equivalent complete view.
5. THE complete view SHALL identify Run and Submit modes distinctly and SHALL provide empty, loading, error, signed-out, and pagination states.

### DR-7: Steel Night visual treatment

**User story:** As a learner, I want the interface to feel professional but recognisably Counterspell, so the theme supports rather than competes with practice.

1. THE redesign SHALL use semantic Steel Night tokens and the approved fonts; raw hex colours SHALL NOT be added to components.
2. Candle SHALL remain the primary action accent; bright green SHALL remain pass/success-only; red SHALL remain failure/error-only.
3. Difficulty colours SHALL NOT use red merely to mean Hard.
4. Halloween background art SHALL be subtle, fixed, non-repeating, and shall not reduce text readability.
5. THE implementation SHALL use whitespace, typography, subtle borders/dividers, and limited elevated surfaces rather than nested decorative cards, heavy shadows, badges, gradients, or unnecessary animation.
6. Body text, metrics, controls, tooltips, legends, and interactive rows SHALL maintain WCAG 2.2 AA contrast.

### DR-8: verification

1. Unit/component tests SHALL cover the new view models, parsing, range selection, heatmap alignment, intensity calculation, empty states, review prioritisation, and history pagination before implementation.
2. Database/API tests SHALL cover ownership, activity statistics, Submit-only recent rows, bounded activity history, pagination ordering, malformed input rejection, and no hidden data leakage.
3. Web verification SHALL include `npm run check`, `npm run build`, and `npm run test` for this task.
4. Rust verification SHALL include formatting, Clippy, and workspace tests for touched Rust code.
5. Local browser verification is authorised for this task and SHALL capture before/after evidence at desktop, tablet, and mobile widths against the real test server and real PostgreSQL-backed responses.
6. Any data limitation or intentional functionality change SHALL be reported explicitly.
