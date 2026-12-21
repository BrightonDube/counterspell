//! HTTP validation tests for `GET /api/submissions` (dashboard-redesign T06, DR-6).

mod support;

use std::{sync::Arc, time::Duration};

use counterspell_server::{
    ratelimit::{Limiter, MemoryLimiter},
    testkit::BearerTestResolver,
    AppState,
};
use sqlx::postgres::PgPoolOptions;
use support::{config_for, get, lazy_pool, serve, Fixture};

fn unavailable_state(fixture: &Fixture) -> AppState {
    let pool = PgPoolOptions::new()
        .acquire_timeout(Duration::from_millis(300))
        .connect_lazy("postgres://app@127.0.0.1:1/counterspell")
        .expect("lazy pool");
    AppState::new(
        pool,
        config_for(&fixture.dir),
        Limiter::Memory(Arc::new(MemoryLimiter::default())),
    )
    .with_user_resolver(BearerTestResolver)
}

#[tokio::test]
async fn signed_out_request_to_submission_history_gets_401() {
    let fixture = Fixture::new();
    let state = AppState::new(
        lazy_pool(),
        config_for(&fixture.dir),
        Limiter::Memory(Arc::new(MemoryLimiter::default())),
    );
    let address = serve(counterspell_server::build_router(state)).await;

    let reply = get(address, "/api/submissions", &[]).await;

    assert_eq!(reply.status, 401);
    let json: serde_json::Value = serde_json::from_str(&reply.body).expect("json body");
    assert_eq!(json["code"], "unauthenticated");
}

#[tokio::test]
async fn invalid_limit_and_cursor_are_rejected_before_the_database_read() {
    let fixture = Fixture::new();
    let address = serve(counterspell_server::build_router(unavailable_state(
        &fixture,
    )))
    .await;

    for path in [
        "/api/submissions?limit=0",
        "/api/submissions?limit=51",
        "/api/submissions?limit=many",
        "/api/submissions?before=not-a-cursor",
        "/api/submissions?user_id=00000000-0000-0000-0000-000000000000",
        "/api/submissions?limit=25&limit=26",
    ] {
        let reply = get(address, path, &[("authorization", "Bearer test-user-402")]).await;
        assert_eq!(reply.status, 400, "{path}");
        let json: serde_json::Value = serde_json::from_str(&reply.body).expect("json body");
        assert_eq!(json["code"], "invalid_request", "{path}");
    }
}

#[tokio::test]
async fn a_failed_history_read_returns_503_without_sql_detail() {
    let fixture = Fixture::new();
    let address = serve(counterspell_server::build_router(unavailable_state(
        &fixture,
    )))
    .await;

    let reply = get(
        address,
        "/api/submissions",
        &[("authorization", "Bearer test-user-402")],
    )
    .await;

    assert_eq!(reply.status, 503);
    let json: serde_json::Value = serde_json::from_str(&reply.body).expect("json body");
    assert_eq!(json["code"], "submissions_unavailable");
    for leak in ["127.0.0.1", "postgres", "connect", "sqlx", "SELECT"] {
        assert!(
            !reply.body.contains(leak),
            "503 leaked {leak}: {}",
            reply.body
        );
    }
}
