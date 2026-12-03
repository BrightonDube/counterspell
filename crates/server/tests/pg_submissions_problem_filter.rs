//! PostgreSQL tests for the submission-history `problem` filter (workspace-v3 T27, Requirement 28).
//! Run with `DATABASE_URL=<throwaway postgres 17> cargo test -p counterspell-server --test pg_submissions_problem_filter -- --ignored pg_`.

use counterspell_common::ids::UserId;
use counterspell_judge::catalogue::testkit::insert_published_fixture;
use counterspell_server::submissions::query::{
    read_submission_history, read_submission_history_for_problem,
};
use sqlx::PgPool;
use uuid::Uuid;

async fn user(pool: &PgPool, n: u128) -> UserId {
    let id = Uuid::from_u128(n);
    sqlx::query("INSERT INTO users (id, handle, display_name) VALUES ($1, $2, 'Learner') ON CONFLICT DO NOTHING")
        .bind(id)
        .bind(format!("filter{n}"))
        .execute(pool)
        .await
        .expect("user row");
    UserId::from_uuid(id)
}

async fn row(pool: &PgPool, user: UserId, slug: &str, at: &str) -> Uuid {
    let id = Uuid::new_v4();
    sqlx::query(
        "INSERT INTO submissions (id, user_id, problem_slug, lang, mode, code, code_sha256, status, verdict, passed, total, score, created_at, finished_at)
         VALUES ($1, $2, $3, 'python', 'submit', 'SOURCE-CANARY', $4, 'completed', 'accepted', 1, 1, 1, $5::timestamptz, $5::timestamptz)",
    )
    .bind(id)
    .bind(user.as_uuid())
    .bind(slug)
    .bind(vec![9u8; 32])
    .bind(at)
    .execute(pool)
    .await
    .expect("history row");
    id
}

async fn three_slugs(pool: &PgPool) {
    for slug in ["two-sum", "count-pairs", "diagonal-total"] {
        insert_published_fixture(pool, slug, 1)
            .await
            .expect("problem");
    }
}

#[ignore = "needs DATABASE_URL"]
#[sqlx::test(migrations = "../../migrations")]
async fn pg_problem_filter_returns_only_the_callers_rows_for_that_slug_newest_first(pool: PgPool) {
    three_slugs(&pool).await;
    let owner = user(&pool, 801).await;
    let other = user(&pool, 802).await;
    let newest = row(&pool, owner, "two-sum", "2026-12-01T10:00:00Z").await;
    row(&pool, owner, "count-pairs", "2026-12-01T09:00:00Z").await;
    let older = row(&pool, owner, "two-sum", "2026-12-01T08:00:00Z").await;
    row(&pool, other, "two-sum", "2026-12-01T11:00:00Z").await;

    let first = read_submission_history_for_problem(&pool, owner, 1, None, Some("two-sum"))
        .await
        .expect("first page");
    assert_eq!(first.items.len(), 1);
    assert_eq!(first.items[0].id, newest);
    let cursor = first.next_cursor.expect("another page");

    let second = read_submission_history_for_problem(
        &pool,
        owner,
        1,
        counterspell_server::submissions::query::HistoryCursor::parse(&cursor),
        Some("two-sum"),
    )
    .await
    .expect("second page");
    assert_eq!(second.items.len(), 1);
    assert_eq!(second.items[0].id, older);
    assert!(second.next_cursor.is_none());
}

#[ignore = "needs DATABASE_URL"]
#[sqlx::test(migrations = "../../migrations")]
async fn pg_without_a_problem_the_result_matches_the_unfiltered_read(pool: PgPool) {
    three_slugs(&pool).await;
    let owner = user(&pool, 803).await;
    row(&pool, owner, "two-sum", "2026-12-01T10:00:00Z").await;
    row(&pool, owner, "count-pairs", "2026-12-01T09:00:00Z").await;

    let unfiltered = read_submission_history(&pool, owner, 25, None)
        .await
        .expect("unfiltered");
    let none = read_submission_history_for_problem(&pool, owner, 25, None, None)
        .await
        .expect("no filter");
    let ids = |page: &counterspell_server::submissions::types::SubmissionHistoryResponse| {
        page.items.iter().map(|item| item.id).collect::<Vec<_>>()
    };
    assert_eq!(ids(&unfiltered), ids(&none));
    assert_eq!(unfiltered.items.len(), 2);
}

#[ignore = "needs DATABASE_URL"]
#[sqlx::test(migrations = "../../migrations")]
async fn pg_a_slug_nobody_submitted_gives_an_empty_page_not_another_users_rows(pool: PgPool) {
    three_slugs(&pool).await;
    let owner = user(&pool, 804).await;
    let other = user(&pool, 805).await;
    row(&pool, other, "diagonal-total", "2026-12-01T10:00:00Z").await;

    let page = read_submission_history_for_problem(&pool, owner, 25, None, Some("diagonal-total"))
        .await
        .expect("page");
    assert_eq!(page.items.len(), 0);
    assert!(page.next_cursor.is_none());
}
