//! PostgreSQL tests for bounded submission history (dashboard-redesign T07, DR-6).
//! Run with `DATABASE_URL=<throwaway postgres 17> cargo test -p counterspell-server --test pg_submissions_history -- --ignored pg_`.

use counterspell_common::ids::UserId;
use counterspell_judge::catalogue::testkit::insert_published_fixture;
use counterspell_server::submissions::query::{read_submission_history, HistoryCursor};
use sqlx::PgPool;
use uuid::Uuid;

async fn user(pool: &PgPool, n: u128) -> UserId {
    let id = Uuid::from_u128(n);
    sqlx::query("INSERT INTO users (id, handle, display_name) VALUES ($1, $2, 'Learner') ON CONFLICT DO NOTHING")
        .bind(id)
        .bind(format!("learner{n}"))
        .execute(pool)
        .await
        .expect("user row");
    UserId::from_uuid(id)
}

async fn row(
    pool: &PgPool,
    user: UserId,
    mode: &str,
    status: &str,
    verdict: Option<&str>,
    at: &str,
) {
    row_with_id(pool, user, Uuid::new_v4(), mode, status, verdict, at).await;
}

async fn row_with_id(
    pool: &PgPool,
    user: UserId,
    id: Uuid,
    mode: &str,
    status: &str,
    verdict: Option<&str>,
    at: &str,
) {
    sqlx::query(
        "INSERT INTO submissions (id, user_id, problem_slug, lang, mode, code, code_sha256, status, verdict, passed, total, score, failure_reason, created_at, finished_at)
         VALUES ($1, $2, 'two-sum', 'python', $3, 'SOURCE-CANARY', $4, $5, $6,
                 CASE WHEN $5 = 'completed' THEN 1 END, CASE WHEN $5 = 'completed' THEN 1 END,
                 CASE WHEN $5 = 'completed' THEN 1 END,
                 CASE WHEN $5 IN ('failed','expired','internal_error') THEN 'retries_exhausted' END,
                 $7::timestamptz,
                 CASE WHEN $5 IN ('completed','failed','expired','internal_error') THEN $7::timestamptz END)"
    )
    .bind(id)
    .bind(user.as_uuid())
    .bind(mode)
    .bind(vec![9u8; 32])
    .bind(status)
    .bind(verdict)
    .bind(at)
    .execute(pool)
    .await
    .expect("history row");
}

#[ignore = "needs DATABASE_URL"]
#[sqlx::test(migrations = "../../migrations")]
async fn pg_history_pages_are_owner_scoped_ordered_bounded_and_display_safe(pool: PgPool) {
    insert_published_fixture(&pool, "two-sum", 1)
        .await
        .expect("problem");
    let owner = user(&pool, 701).await;
    let other = user(&pool, 702).await;
    row(
        &pool,
        owner,
        "submit",
        "completed",
        Some("accepted"),
        "2026-11-14T10:00:00Z",
    )
    .await;
    row(
        &pool,
        owner,
        "run",
        "completed",
        Some("wrong_answer"),
        "2026-11-15T10:00:00Z",
    )
    .await;
    row(
        &pool,
        owner,
        "submit",
        "queued",
        None,
        "2026-11-16T10:00:00Z",
    )
    .await;
    row(
        &pool,
        other,
        "submit",
        "completed",
        Some("accepted"),
        "2026-11-17T10:00:00Z",
    )
    .await;

    let first = read_submission_history(&pool, owner, 2, None)
        .await
        .expect("first page");
    assert_eq!(first.items.len(), 2);
    assert_eq!(first.items[0].status, "queued");
    assert_eq!(first.items[0].verdict, None);
    assert_eq!(first.items[0].problem_slug, "two-sum");
    assert!(first.items[0].problem.is_some());
    assert_eq!(first.items[1].mode, "run");
    let cursor = first.next_cursor.as_deref().expect("another page");
    let second = read_submission_history(
        &pool,
        owner,
        2,
        Some(HistoryCursor::parse(cursor).expect("cursor")),
    )
    .await
    .expect("second page");
    assert_eq!(second.items.len(), 1);
    assert_eq!(second.items[0].mode, "submit");
    assert_eq!(second.next_cursor, None);
    let json = serde_json::to_string(&first).expect("serialises")
        + &serde_json::to_string(&second).expect("serialises");
    assert!(
        !json.contains("SOURCE-CANARY"),
        "history leaked source: {json}"
    );
    assert!(
        !json.contains("2026-11-17"),
        "other learner's row leaked: {json}"
    );
}

#[ignore = "needs DATABASE_URL"]
#[sqlx::test(migrations = "../../migrations")]
async fn pg_equal_timestamp_history_pages_use_the_id_tiebreak(pool: PgPool) {
    insert_published_fixture(&pool, "two-sum", 1)
        .await
        .expect("problem");
    let owner = user(&pool, 703).await;
    let at = "2026-11-15T10:00:00Z";
    for id in [
        "00000000-0000-0000-0000-00000000a003",
        "00000000-0000-0000-0000-00000000a001",
        "00000000-0000-0000-0000-00000000a002",
    ] {
        row_with_id(
            &pool,
            owner,
            Uuid::parse_str(id).expect("uuid"),
            "submit",
            "completed",
            Some("accepted"),
            at,
        )
        .await;
    }

    let first = read_submission_history(&pool, owner, 2, None)
        .await
        .expect("first page");
    let ids = first
        .items
        .iter()
        .map(|item| item.id.to_string())
        .collect::<Vec<_>>();
    assert_eq!(
        ids,
        vec![
            "00000000-0000-0000-0000-00000000a003",
            "00000000-0000-0000-0000-00000000a002"
        ]
    );
    let cursor = first.next_cursor.as_deref().expect("another page");
    let second = read_submission_history(
        &pool,
        owner,
        2,
        Some(HistoryCursor::parse(cursor).expect("cursor")),
    )
    .await
    .expect("second page");
    assert_eq!(second.items.len(), 1);
    assert_eq!(
        second.items[0].id.to_string(),
        "00000000-0000-0000-0000-00000000a001"
    );
}

#[ignore = "needs DATABASE_URL"]
#[sqlx::test(migrations = "../../migrations")]
async fn pg_history_cursor_index_includes_the_id_tiebreak(pool: PgPool) {
    let indexdef: String = sqlx::query_scalar(
        "SELECT indexdef FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'submissions_user_created_idx'",
    )
    .fetch_one(&pool)
    .await
    .expect("history index");
    assert!(
        indexdef.contains("(user_id, created_at DESC, id DESC)"),
        "history pagination index does not cover the deterministic keyset ordering: {indexdef}"
    );
}

#[ignore = "needs DATABASE_URL"]
#[sqlx::test(migrations = "../../migrations")]
async fn pg_history_keeps_owner_rows_when_the_problem_reference_is_missing(pool: PgPool) {
    let owner = user(&pool, 704).await;
    sqlx::query("ALTER TABLE submissions DROP CONSTRAINT submissions_problem_fk")
        .execute(&pool)
        .await
        .expect("drop the catalogue key only inside this throwaway test database");
    sqlx::query(
        "INSERT INTO submissions (id, user_id, problem_slug, lang, mode, code, code_sha256, status, verdict, passed, total, score, created_at, finished_at)
         VALUES ($1, $2, 'retired-problem', 'python', 'submit', 'SOURCE-CANARY', $3, 'completed', 'accepted', 1, 1, 100, '2026-11-15T10:00:00Z', '2026-11-15T10:00:01Z')",
    )
    .bind(Uuid::from_u128(70401))
    .bind(owner.as_uuid())
    .bind(vec![8u8; 32])
    .execute(&pool)
    .await
    .expect("legacy row whose catalogue problem is missing");

    let page = read_submission_history(&pool, owner, 10, None)
        .await
        .expect("history includes a legacy row without inventing catalogue metadata");

    assert_eq!(page.items.len(), 1, "the owner row must not be joined out");
    assert_eq!(page.items[0].problem_slug, "retired-problem");
    assert_eq!(page.items[0].problem, None);
    let json = serde_json::to_string(&page).expect("serialises");
    assert!(json.contains("retired-problem"));
    assert!(!json.contains("SOURCE-CANARY"));
}
