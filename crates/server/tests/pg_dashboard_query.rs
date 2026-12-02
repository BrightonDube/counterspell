//! Database tests for the dashboard read statement (dashboard-fsrs T03, DASH-2 to DASH-7).
//!
//! The statement must decode against the real catalogue and run tables and return only the owner's
//! data. Problems come from the judge's catalogue test kit, which writes through the production
//! triggers. Timestamps are fixed so the streak and the ordering are deterministic.
//!
//! Run with `DATABASE_URL=<throwaway postgres 17> cargo test -p counterspell-server --test pg_dashboard_query -- --ignored pg_`.

use counterspell_common::ids::UserId;
use counterspell_judge::catalogue::testkit::{insert_published_fixture, insert_static_fixture};
use counterspell_server::dashboard::{query::read_dashboard, types::DashboardResponse};
use serde_json::{json, Value};
use sqlx::PgPool;
use time::{Date, Month, OffsetDateTime};
use uuid::Uuid;

/// The UTC instant the fixtures are built around. The streak and the due-review cutoff
/// are measured against it.
fn now() -> OffsetDateTime {
    Date::from_calendar_date(2026, Month::November, 15)
        .expect("valid date")
        .with_hms(12, 0, 0)
        .expect("valid time")
        .assume_utc()
}

async fn make_user(pool: &PgPool, n: u128) -> UserId {
    let id = Uuid::from_u128(n);
    sqlx::query(
        "INSERT INTO users (id, handle, display_name) VALUES ($1, $2, 'Learner') ON CONFLICT DO NOTHING",
    )
    .bind(id)
    .bind(format!("learner{n}"))
    .execute(pool)
    .await
    .expect("user row");
    UserId::from_uuid(id)
}

/// Saves a completed run with a fixed finish and creation time, both as UTC timestamps.
async fn save_completed(pool: &PgPool, user: UserId, problem_slug: &str, verdict: &str, at: &str) {
    sqlx::query(
        "INSERT INTO submissions (id, user_id, problem_slug, lang, mode, code, code_sha256, status, \
         verdict, passed, total, score, created_at, finished_at) \
         VALUES ($1, $2, $3, 'python', 'submit', 'pass', $4, 'completed', $5, 1, 1, 1, $6::timestamptz, $6::timestamptz)",
    )
    .bind(Uuid::new_v4())
    .bind(user.as_uuid())
    .bind(problem_slug)
    .bind(vec![9u8; 32])
    .bind(verdict)
    .bind(at)
    .execute(pool)
    .await
    .expect("completed submission row");
}

/// Saves a completed sample-only Run (`mode = 'run'`) with the given verdict.
async fn save_completed_run_mode(pool: &PgPool, user: UserId, problem_slug: &str, verdict: &str) {
    sqlx::query(
        "INSERT INTO submissions (id, user_id, problem_slug, lang, mode, code, code_sha256, status, \
         verdict, passed, total, score, created_at, finished_at) \
         VALUES ($1, $2, $3, 'python', 'run', 'pass', $4, 'completed', $5, 1, 1, 1, \
                 '2026-11-14T10:00:00Z'::timestamptz, '2026-11-14T10:00:00Z'::timestamptz)",
    )
    .bind(Uuid::new_v4())
    .bind(user.as_uuid())
    .bind(problem_slug)
    .bind(vec![9u8; 32])
    .bind(verdict)
    .execute(pool)
    .await
    .expect("completed run row");
}

fn to_json(response: &DashboardResponse) -> Value {
    serde_json::to_value(response).expect("response serialises")
}

#[ignore = "needs DATABASE_URL"]
#[sqlx::test(migrations = "../../migrations")]
async fn pg_new_learner_gets_the_stable_empty_dashboard(pool: PgPool) {
    insert_published_fixture(&pool, "two-sum", 1)
        .await
        .expect("published problem");
    let learner = make_user(&pool, 101).await;

    let response = read_dashboard(&pool, learner, now())
        .await
        .expect("dashboard reads for a learner with no runs");

    assert_eq!(
        to_json(&response),
        json!({
            // test-change: DSH-1 (additive `solved.published_total`, T04)
            "solved": {"total": 0, "published_total": 1, "by_difficulty": {"easy": 0, "medium": 0, "hard": 0}},
            "streak": {"current_days": 0, "active_today": false, "last_activity_date": null},
            "weak_concepts": [],
            "recent_submissions": [],
            "active_submissions": [],
            "suggested_challenges": [{
                "slug": "two-sum",
                "title": "Two Sum",
                "difficulty": "easy",
                "concepts": [{"slug": "hash-maps", "name": "Hash maps"}],
                "reason": "continue_track"
            }],
            "review_summary": null,
            "activity_days": [],
            "activity_stats": [],
            "recent_judged_submissions": []
        })
    );
}

#[ignore = "needs DATABASE_URL"]
#[sqlx::test(migrations = "../../migrations")]
async fn pg_read_maps_one_learners_runs_and_leaves_the_other_learner_untouched(pool: PgPool) {
    insert_published_fixture(&pool, "two-sum", 1)
        .await
        .expect("two-sum");
    insert_published_fixture(&pool, "lookup-pairs", 1)
        .await
        .expect("lookup-pairs");
    let alice = make_user(&pool, 201).await;
    let bob = make_user(&pool, 202).await;
    save_completed(&pool, alice, "two-sum", "accepted", "2026-11-15T10:00:00Z").await;
    save_completed(
        &pool,
        alice,
        "lookup-pairs",
        "wrong_answer",
        "2026-11-14T09:00:00Z",
    )
    .await;

    let response = read_dashboard(&pool, alice, now())
        .await
        .expect("alice's dashboard reads");

    assert_eq!(response.solved.total, 1);
    assert_eq!(response.solved.by_difficulty.easy, 1);
    assert_eq!(response.streak.current_days, 2);
    assert!(response.streak.active_today);
    // test-change: CP-4 (dashboard returns real UTC activity days for the signed-in learner)
    assert_eq!(response.activity_days, ["2026-11-15", "2026-11-14"]);
    assert_eq!(
        response.streak.last_activity_date.as_deref(),
        Some("2026-11-15")
    );
    assert_eq!(response.weak_concepts.len(), 1);
    assert_eq!(response.weak_concepts[0].slug, "hash-maps");
    assert_eq!(response.weak_concepts[0].failure_count, 1);
    let recent: Vec<&str> = response
        .recent_submissions
        .iter()
        .map(|run| run.problem.slug.as_str())
        .collect();
    assert_eq!(recent, ["two-sum", "lookup-pairs"]);
    let suggested: Vec<&str> = response
        .suggested_challenges
        .iter()
        .map(|challenge| challenge.slug.as_str())
        .collect();
    assert_eq!(suggested, ["lookup-pairs"], "alice has solved two-sum");

    let other = read_dashboard(&pool, bob, now())
        .await
        .expect("bob's dashboard reads");
    assert_eq!(
        other.solved.total, 0,
        "alice's accepted run must not count for bob"
    );
    assert_eq!(other.recent_submissions.len(), 0);
    assert_eq!(other.weak_concepts.len(), 0);
    // test-change: CP-4 (activity days are owner-scoped)
    assert_eq!(other.activity_days, Vec::<String>::new());
    let other_suggested: Vec<&str> = other
        .suggested_challenges
        .iter()
        .map(|challenge| challenge.slug.as_str())
        .collect();
    assert!(
        other_suggested.contains(&"two-sum"),
        "two-sum is unsolved for bob, so it must still be suggested"
    );
}

#[ignore = "needs DATABASE_URL"]
#[sqlx::test(migrations = "../../migrations")]
async fn pg_repeated_accepted_runs_count_one_solved_problem(pool: PgPool) {
    insert_published_fixture(&pool, "two-sum", 1)
        .await
        .expect("two-sum");
    let learner = make_user(&pool, 301).await;
    save_completed(
        &pool,
        learner,
        "two-sum",
        "accepted",
        "2026-11-14T10:00:00Z",
    )
    .await;
    save_completed(
        &pool,
        learner,
        "two-sum",
        "accepted",
        "2026-11-15T10:00:00Z",
    )
    .await;

    let response = read_dashboard(&pool, learner, now())
        .await
        .expect("dashboard reads");

    assert_eq!(
        response.solved.total, 1,
        "one problem, however many accepted runs"
    );
    assert_eq!(response.solved.by_difficulty.easy, 1);
}

/// T39 finding 1: a sample-only Run that passes proves nothing about the hidden tests, so it must
/// not count as solved. Only an accepted Submit does (DASH-4, judge-sandbox T39).
#[ignore = "needs DATABASE_URL"]
#[sqlx::test(migrations = "../../migrations")]
async fn pg_an_accepted_sample_run_is_not_a_solved_problem(pool: PgPool) {
    insert_published_fixture(&pool, "two-sum", 1)
        .await
        .expect("two-sum");
    let learner = make_user(&pool, 302).await;
    save_completed_run_mode(&pool, learner, "two-sum", "accepted").await;

    let response = read_dashboard(&pool, learner, now())
        .await
        .expect("dashboard reads");

    assert_eq!(response.solved.total, 0, "a sample Run is not a solve");
    assert_eq!(response.solved.by_difficulty.easy, 0);
}

/// DR-4: repeated practice of one problem contributes one distinct-problem point to the heatmap,
/// while completed Submit counts remain factual execution counts.
#[ignore = "needs DATABASE_URL"]
#[sqlx::test(migrations = "../../migrations")]
async fn pg_activity_stats_count_distinct_problems_and_completed_submit_facts(pool: PgPool) {
    insert_published_fixture(&pool, "two-sum", 1)
        .await
        .expect("two-sum");
    insert_published_fixture(&pool, "lookup-pairs", 1)
        .await
        .expect("lookup-pairs");
    let learner = make_user(&pool, 601).await;
    save_completed(
        &pool,
        learner,
        "two-sum",
        "accepted",
        "2026-11-14T10:00:00Z",
    )
    .await;
    save_completed(
        &pool,
        learner,
        "two-sum",
        "wrong_answer",
        "2026-11-14T11:00:00Z",
    )
    .await;
    save_completed(
        &pool,
        learner,
        "lookup-pairs",
        "accepted",
        "2026-11-14T12:00:00Z",
    )
    .await;

    let response = read_dashboard(&pool, learner, now())
        .await
        .expect("dashboard reads");

    assert_eq!(response.activity_stats.len(), 1);
    assert_eq!(response.activity_stats[0].date, "2026-11-14");
    assert_eq!(response.activity_stats[0].distinct_problems, 2);
    assert_eq!(response.activity_stats[0].completed_submits, 3);
    assert_eq!(response.activity_stats[0].accepted_submits, 2);
}

/// DR-5: the dashboard's judged-submission list contains final Submit-mode judgements only;
/// queued Submits and sample-only Runs stay in the complete history instead.
#[ignore = "needs DATABASE_URL"]
#[sqlx::test(migrations = "../../migrations")]
async fn pg_recent_judged_submissions_exclude_queued_submits_and_run_mode(pool: PgPool) {
    insert_published_fixture(&pool, "two-sum", 1)
        .await
        .expect("two-sum");
    let learner = make_user(&pool, 602).await;
    save_completed(
        &pool,
        learner,
        "two-sum",
        "accepted",
        "2026-11-14T10:00:00Z",
    )
    .await;
    save_completed_run_mode(&pool, learner, "two-sum", "accepted").await;
    sqlx::query(
        "INSERT INTO submissions (id, user_id, problem_slug, lang, mode, code, code_sha256, status, created_at)          VALUES ($1, $2, 'two-sum', 'python', 'submit', 'pass', $3, 'queued', '2026-11-15T10:00:00Z'::timestamptz)",
    )
    .bind(Uuid::new_v4())
    .bind(learner.as_uuid())
    .bind(vec![9u8; 32])
    .execute(&pool)
    .await
    .expect("queued submit row");

    let response = read_dashboard(&pool, learner, now())
        .await
        .expect("dashboard reads");

    assert_eq!(response.recent_judged_submissions.len(), 1);
    let judged = &response.recent_judged_submissions[0];
    assert_eq!(judged.mode, "submit");
    assert_eq!(judged.status, "completed");
    assert_eq!(judged.verdict.as_deref(), Some("accepted"));
    assert_eq!(
        response.recent_submissions.len(),
        3,
        "the compatibility/history feed still includes the queued submit and the run"
    );
}

/// DR-4: activity statistics are a rolling 366-date window ending on the dashboard's UTC date.
/// Sparse practice before that window must not inflate the "12 months" count.
#[ignore = "needs DATABASE_URL"]
#[sqlx::test(migrations = "../../migrations")]
async fn pg_activity_stats_are_limited_to_the_rolling_366_date_window(pool: PgPool) {
    insert_published_fixture(&pool, "two-sum", 1)
        .await
        .expect("two-sum");
    let learner = make_user(&pool, 604).await;
    save_completed(
        &pool,
        learner,
        "two-sum",
        "accepted",
        "2025-11-14T10:00:00Z",
    )
    .await;
    save_completed(
        &pool,
        learner,
        "two-sum",
        "accepted",
        "2025-11-15T10:00:00Z",
    )
    .await;
    save_completed(
        &pool,
        learner,
        "two-sum",
        "accepted",
        "2026-11-15T10:00:00Z",
    )
    .await;

    let response = read_dashboard(&pool, learner, now())
        .await
        .expect("dashboard reads");

    let dates: Vec<&str> = response
        .activity_stats
        .iter()
        .map(|day| day.date.as_str())
        .collect();
    assert_eq!(dates, ["2026-11-15", "2025-11-15"]);
}

/// DR-4: the 366-row transport bound applies to real database rows, not only response mapping.
#[ignore = "needs DATABASE_URL"]
#[sqlx::test(migrations = "../../migrations")]
async fn pg_activity_stats_are_bounded_to_366_days_and_owner_scoped(pool: PgPool) {
    insert_published_fixture(&pool, "two-sum", 1)
        .await
        .expect("two-sum");
    let learner = make_user(&pool, 605).await;
    let other = make_user(&pool, 606).await;
    sqlx::query(
        "INSERT INTO submissions (id, user_id, problem_slug, lang, mode, code, code_sha256, status,
                                  verdict, passed, total, score, created_at, finished_at)
         SELECT gen_random_uuid(), $1, 'two-sum', 'python', 'submit', 'pass', decode(md5(n::text), 'hex'),
                'completed', 'accepted', 1, 1, 1,
                ('2024-11-15T10:00:00Z'::timestamptz + make_interval(days => n)),
                ('2024-11-15T10:00:00Z'::timestamptz + make_interval(days => n))
         FROM generate_series(0, 730) AS n",
    )
    .bind(learner.as_uuid())
    .execute(&pool)
    .await
    .expect("two years of activity");

    let response = read_dashboard(&pool, learner, now())
        .await
        .expect("dashboard reads");
    assert_eq!(response.activity_stats.len(), 366);
    assert_eq!(response.activity_stats[0].date, "2026-11-15");
    assert_eq!(response.activity_stats[365].date, "2025-11-15");

    let other_response = read_dashboard(&pool, other, now())
        .await
        .expect("other dashboard reads");
    assert_eq!(other_response.activity_stats, Vec::new());
}

/// DR-4: unfinished rows and non-completed endings do not create activity statistics.
#[ignore = "needs DATABASE_URL"]
#[sqlx::test(migrations = "../../migrations")]
async fn pg_unfinished_and_infrastructure_rows_do_not_create_activity_stats(pool: PgPool) {
    insert_published_fixture(&pool, "two-sum", 1)
        .await
        .expect("two-sum");
    let learner = make_user(&pool, 603).await;
    let cases: [(&str, Option<&str>, Option<&str>, bool); 3] = [
        ("queued", None, None, false),
        ("expired", None, Some("expired"), true),
        ("internal_error", None, Some("retries_exhausted"), true),
    ];
    for (status, verdict, reason, finished) in cases {
        sqlx::query(
            "INSERT INTO submissions (id, user_id, problem_slug, lang, mode, code, code_sha256, status, verdict, failure_reason, created_at, finished_at)
             VALUES ($1, $2, 'two-sum', 'python', 'submit', 'pass', $3, $4, $5, $6,
                     '2026-11-14T10:00:00Z'::timestamptz,
                     CASE WHEN $7 THEN '2026-11-14T10:00:00Z'::timestamptz END)"
        )
        .bind(Uuid::new_v4())
        .bind(learner.as_uuid())
        .bind(vec![9u8; 32])
        .bind(status)
        .bind(verdict)
        .bind(reason)
        .bind(finished)
        .execute(&pool)
        .await
        .expect("non-completed row");
    }

    let response = read_dashboard(&pool, learner, now())
        .await
        .expect("dashboard reads");
    assert_eq!(response.activity_stats, Vec::new());
    assert_eq!(response.activity_days, Vec::<String>::new());
    assert_eq!(response.recent_judged_submissions, Vec::new());
}

/// T17: a due review card owned by the learner produces the additive `review_summary`; another
/// learner's card and a sibling already solved by the owner are excluded.
#[ignore = "needs DATABASE_URL"]
#[sqlx::test(migrations = "../../migrations")]
async fn pg_a_due_card_produces_the_review_summary_without_changing_core_fields(pool: PgPool) {
    insert_published_fixture(&pool, "two-sum", 1)
        .await
        .expect("sibling problem");
    insert_published_fixture(&pool, "three-sum", 1)
        .await
        .expect("fallback problem");
    let learner = make_user(&pool, 401).await;
    let other = make_user(&pool, 402).await;

    sqlx::query("INSERT INTO concepts (id, name) VALUES ('dp', 'Dynamic programming') ON CONFLICT DO NOTHING")
        .execute(&pool)
        .await
        .expect("concept");
    sqlx::query("INSERT INTO problem_concepts (problem_slug, concept_id) VALUES ('two-sum', 'dp') ON CONFLICT DO NOTHING")
        .execute(&pool)
        .await
        .expect("tag");
    sqlx::query(
        "INSERT INTO concept_cards
         (user_id, concept_id, stability, stability_fast, difficulty, reps, lapses, state, due, last_review, version)
         VALUES ($1, 'dp', 1, 1, 1, 1, 0, 'review', '2026-11-15T08:00:00Z'::timestamptz,
                 '2026-11-14T08:00:00Z'::timestamptz, 7)",
    )
    .bind(learner.as_uuid())
    .execute(&pool)
    .await
    .expect("due card");
    // Another learner's due card must not leak into this dashboard.
    sqlx::query(
        "INSERT INTO concept_cards
         (user_id, concept_id, stability, stability_fast, difficulty, reps, lapses, state, due, last_review, version)
         VALUES ($1, 'dp', 1, 1, 1, 1, 0, 'review', '2020-01-01T00:00:00Z'::timestamptz,
                 '2019-12-31T00:00:00Z'::timestamptz, 99)",
    )
    .bind(other.as_uuid())
    .execute(&pool)
    .await
    .expect("other user's card");

    let response = read_dashboard(&pool, learner, now())
        .await
        .expect("dashboard reads");

    let summary = response
        .review_summary
        .as_ref()
        .expect("a due card produces a summary");
    assert_eq!(summary.due_count, 1);
    assert_eq!(summary.next_review.concept.slug, "dp");
    assert_eq!(summary.next_review.card.version, 7);
    assert_eq!(
        summary
            .next_review
            .challenge
            .as_ref()
            .map(|challenge| (challenge.slug.as_str(), challenge.kind)),
        Some((
            "two-sum",
            counterspell_server::reviews::types::ReviewChallengeKind::Sibling
        ))
    );
    assert_eq!(
        response.recent_submissions.len(),
        0,
        "core fields are untouched by the additive field"
    );
}

/// T17: when the only sibling is already solved, the summary offers the normal fallback and
/// labels it `normal`; with no due cards at all the summary is `null`.
#[ignore = "needs DATABASE_URL"]
#[sqlx::test(migrations = "../../migrations")]
async fn pg_a_solved_sibling_falls_back_to_a_normal_challenge(pool: PgPool) {
    insert_published_fixture(&pool, "two-sum", 1)
        .await
        .expect("sibling problem");
    insert_published_fixture(&pool, "three-sum", 1)
        .await
        .expect("fallback problem");
    let learner = make_user(&pool, 501).await;

    sqlx::query("INSERT INTO concepts (id, name) VALUES ('dp', 'Dynamic programming') ON CONFLICT DO NOTHING")
        .execute(&pool)
        .await
        .expect("concept");
    sqlx::query("INSERT INTO problem_concepts (problem_slug, concept_id) VALUES ('two-sum', 'dp') ON CONFLICT DO NOTHING")
        .execute(&pool)
        .await
        .expect("tag");
    sqlx::query(
        "INSERT INTO concept_cards
         (user_id, concept_id, stability, stability_fast, difficulty, reps, lapses, state, due, last_review, version)
         VALUES ($1, 'dp', 1, 1, 1, 1, 0, 'review', '2026-11-15T08:00:00Z'::timestamptz,
                 '2026-11-14T08:00:00Z'::timestamptz, 3)",
    )
    .bind(learner.as_uuid())
    .execute(&pool)
    .await
    .expect("due card");
    save_completed(
        &pool,
        learner,
        "two-sum",
        "accepted",
        "2026-11-14T10:00:00Z",
    )
    .await;

    let response = read_dashboard(&pool, learner, now())
        .await
        .expect("dashboard reads");

    let summary = response
        .review_summary
        .expect("a due card produces a summary");
    let challenge = summary.next_review.challenge.expect("fallback exists");
    assert_eq!(
        (challenge.slug.as_str(), challenge.kind),
        (
            "three-sum",
            counterspell_server::reviews::types::ReviewChallengeKind::Normal
        )
    );
}

/// DR-1: active practice is not tied to the compatibility-limited newest ten rows. A stuck active
/// row older than ten newer completions must still reach the dashboard without inventing a verdict.
#[ignore = "needs DATABASE_URL"]
#[sqlx::test(migrations = "../../migrations")]
async fn pg_active_submissions_survive_outside_the_recent_ten(pool: PgPool) {
    insert_published_fixture(&pool, "two-sum", 1)
        .await
        .expect("two-sum");
    let learner = make_user(&pool, 607).await;
    let active_id = Uuid::new_v4();
    sqlx::query(
        "INSERT INTO submissions (id, user_id, problem_slug, lang, mode, code, code_sha256, status, created_at)
         VALUES ($1, $2, 'two-sum', 'python', 'submit', 'pass', $3, 'running', '2026-11-10T10:00:00Z'::timestamptz)",
    )
    .bind(active_id)
    .bind(learner.as_uuid())
    .bind(vec![9u8; 32])
    .execute(&pool)
    .await
    .expect("active row");
    for minute in 0..10 {
        save_completed(
            &pool,
            learner,
            "two-sum",
            "accepted",
            &format!("2026-11-14T10:{minute:02}:00Z"),
        )
        .await;
    }

    let response = read_dashboard(&pool, learner, now())
        .await
        .expect("dashboard reads");
    let body = to_json(&response);
    assert_eq!(
        body["recent_submissions"]
            .as_array()
            .expect("recent rows")
            .len(),
        10,
        "the compatibility feed remains capped at the newest ten"
    );
    let active = body["active_submissions"]
        .as_array()
        .expect("the dashboard carries active rows independently");
    assert_eq!(active.len(), 1);
    assert_eq!(active[0]["id"], active_id.to_string());
    assert_eq!(active[0]["status"], "running");
    assert_eq!(active[0]["verdict"], serde_json::Value::Null);
}

/// DR-5: the additive active and judged dashboard feeds must not join away legacy rows whose
/// catalogue problem no longer exists. The durable slug remains visible and missing metadata is
/// null rather than fabricated.
#[ignore = "needs DATABASE_URL"]
#[sqlx::test(migrations = "../../migrations")]
async fn pg_active_and_judged_rows_survive_missing_catalogue_metadata(pool: PgPool) {
    let learner = make_user(&pool, 608).await;
    sqlx::query("ALTER TABLE submissions DROP CONSTRAINT submissions_problem_fk")
        .execute(&pool)
        .await
        .expect("drop the catalogue key only inside this throwaway test database");
    sqlx::query(
        "INSERT INTO submissions (id, user_id, problem_slug, lang, mode, code, code_sha256, status, created_at)
         VALUES ($1, $2, 'retired-active', 'python', 'submit', 'pass', $3, 'compiling', '2026-11-15T10:00:00Z'::timestamptz)",
    )
    .bind(Uuid::new_v4())
    .bind(learner.as_uuid())
    .bind(vec![9u8; 32])
    .execute(&pool)
    .await
    .expect("active legacy row");
    sqlx::query(
        "INSERT INTO submissions (id, user_id, problem_slug, lang, mode, code, code_sha256, status, verdict, passed, total, score, created_at, finished_at)
         VALUES ($1, $2, 'retired-judged', 'python', 'submit', 'pass', $3, 'completed', 'accepted', 1, 1, 100,
                 '2026-11-14T10:00:00Z'::timestamptz, '2026-11-14T10:00:01Z'::timestamptz)",
    )
    .bind(Uuid::new_v4())
    .bind(learner.as_uuid())
    .bind(vec![9u8; 32])
    .execute(&pool)
    .await
    .expect("judged legacy row");

    let response = read_dashboard(&pool, learner, now())
        .await
        .expect("dashboard reads legacy rows without catalogue metadata");
    let body = to_json(&response);

    assert_eq!(
        body["active_submissions"]
            .as_array()
            .expect("active rows")
            .len(),
        1
    );
    assert_eq!(
        body["active_submissions"][0]["problem_slug"],
        "retired-active"
    );
    assert_eq!(
        body["active_submissions"][0]["problem"],
        serde_json::Value::Null
    );
    assert_eq!(
        body["recent_judged_submissions"]
            .as_array()
            .expect("judged rows")
            .len(),
        1
    );
    assert_eq!(
        body["recent_judged_submissions"][0]["problem_slug"],
        "retired-judged"
    );
    assert_eq!(
        body["recent_judged_submissions"][0]["problem"],
        serde_json::Value::Null
    );
    assert_eq!(
        body["recent_submissions"]
            .as_array()
            .expect("compatibility rows")
            .len(),
        0,
        "the pre-existing compatibility feed keeps its catalogue-metadata contract"
    );
}

#[ignore = "needs DATABASE_URL"]
#[sqlx::test(migrations = "../../migrations")]
async fn pg_published_total_counts_only_published_problems_and_keeps_solved_total(pool: PgPool) {
    for slug in ["two-sum", "pairs", "windows"] {
        insert_published_fixture(&pool, slug, 1)
            .await
            .expect("published problem");
    }
    for slug in ["draft-one", "draft-two"] {
        insert_static_fixture(&pool, slug, 1)
            .await
            .expect("draft problem");
    }
    let learner = make_user(&pool, 102).await;
    save_completed(
        &pool,
        learner,
        "two-sum",
        "accepted",
        "2026-11-14T10:00:00Z",
    )
    .await;

    let response = read_dashboard(&pool, learner, now())
        .await
        .expect("dashboard reads");

    assert_eq!(response.solved.published_total, 3);
    assert_eq!(response.solved.total, 1);
}

/// Saves a row that is still queued (not completed), so it must not count as an attempt.
async fn save_queued(pool: &PgPool, user: UserId, problem_slug: &str, at: &str) {
    sqlx::query(
        "INSERT INTO submissions (id, user_id, problem_slug, lang, mode, code, code_sha256, status, \
         passed, total, score, created_at) \
         VALUES ($1, $2, $3, 'python', 'submit', 'pass', $4, 'queued', 0, 1, 0, $5::timestamptz)",
    )
    .bind(Uuid::new_v4())
    .bind(user.as_uuid())
    .bind(problem_slug)
    .bind(vec![9u8; 32])
    .bind(at)
    .execute(pool)
    .await
    .expect("queued submission row");
}

/// DSH-1 / 19.2: `attempts` counts the owner's completed Run and Submit rows per UTC day. Queued
/// rows and another learner's rows do not count.
#[ignore = "needs DATABASE_URL"]
#[sqlx::test(migrations = "../../migrations")]
async fn pg_attempts_count_only_the_owners_completed_runs_and_submits_per_day(pool: PgPool) {
    insert_published_fixture(&pool, "two-sum", 1)
        .await
        .expect("two-sum");
    insert_published_fixture(&pool, "lookup-pairs", 1)
        .await
        .expect("lookup-pairs");
    let learner = make_user(&pool, 609).await;
    let other = make_user(&pool, 610).await;
    save_completed_run_mode(&pool, learner, "two-sum", "accepted").await;
    save_completed(
        &pool,
        learner,
        "two-sum",
        "accepted",
        "2026-11-14T12:00:00Z",
    )
    .await;
    save_queued(&pool, learner, "lookup-pairs", "2026-11-14T13:00:00Z").await;
    save_completed(
        &pool,
        learner,
        "lookup-pairs",
        "wrong_answer",
        "2026-11-13T09:00:00Z",
    )
    .await;

    let day = |response: &DashboardResponse, date: &str| {
        response
            .activity_stats
            .iter()
            .find(|stats| stats.date == date)
            .cloned()
            .expect("the day has activity")
    };

    let before = read_dashboard(&pool, learner, now())
        .await
        .expect("dashboard reads");
    let same_day = day(&before, "2026-11-14");
    assert_eq!(
        same_day.attempts, 2,
        "one Run and one Submit, not the queued row"
    );
    assert_eq!(same_day.completed_submits, 1);
    assert!(same_day.attempts >= same_day.completed_submits);
    assert_eq!(day(&before, "2026-11-13").attempts, 1);

    save_completed(&pool, other, "two-sum", "accepted", "2026-11-14T14:00:00Z").await;
    save_completed_run_mode(&pool, other, "lookup-pairs", "accepted").await;

    let after = read_dashboard(&pool, learner, now())
        .await
        .expect("dashboard reads");
    assert_eq!(
        day(&after, "2026-11-14").attempts,
        2,
        "another learner's rows must not change this learner's attempts"
    );
}
