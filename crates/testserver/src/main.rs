//! `counterspell-testserver`: a real Axum server plus a scripted judge for
//! web and browser verification. It runs the production router against a real
//! Postgres database, accepts `Bearer test-user-N` identities, publishes the
//! dashboard fixture problems and executes queued runs through
//! `ScriptedExecutor`, so clients see only real JSON envelopes and SSE frames.
//!
//! Only builds with `--features testkit`; release builds never contain it.
//!
//! ```sh
//! DATABASE_URL=postgres://... CS_TEST_PORT=5198 \
//!   cargo run -p counterspell-testserver
//! ```

use std::{env, net::SocketAddr, sync::Arc, time::Duration};

use axum::{
    extract::State,
    http::{header, HeaderMap, StatusCode},
    response::IntoResponse,
    routing::get,
    Json, Router,
};
use counterspell_common::ids::UserId;
use counterspell_judge::{
    catalogue::testkit::insert_published_fixture,
    config::JudgeConfig,
    testkit::{Script, ScriptedExecutor},
    worker::Worker,
};
use counterspell_server::{
    build_router,
    config::ServerConfig,
    ratelimit::{Limiter, MemoryLimiter},
    runs::wake::RunWaker,
    seams::UserResolver,
    testkit::{ensure_user, BearerTestResolver},
    AppState,
};
use serde_json::json;
use sqlx::{postgres::PgPoolOptions, PgPool, Row};
use tokio::{net::TcpListener, sync::watch};
use uuid::Uuid;

/// Seeded identities. Each web integration suite run draws fresh users from
/// this pool, and the per-user run limit counts over a 600 s window, so the
/// pool must outlast that window when suites are rerun back to back.
const TEST_USERS: u32 = 4096;
/// High-numbered users outside the browser suites' rotating 9..=4008 slots. They are
/// deterministic dashboard-verification fixtures; rows use stable UUIDs and are upserted.
const VERIFY_COMPARISON_USER: u32 = 4089;
const VERIFY_EXTENSIVE_USER: u32 = 4090;
const VERIFY_ACTIVE_USER: u32 = 4091;
const VERIFY_INACTIVE_USER: u32 = 4092;
const VERIFY_REVIEW_USER: u32 = 4093;
const VERIFY_EXTENSIVE_DAYS: u32 = 180;
const SCRIPTED_TESTS: u32 = 3;
const SCRIPT_DELAY: Duration = Duration::from_millis(30);

fn owner(number: u32) -> UserId {
    UserId::from_uuid(Uuid::from_u128(u128::from(number)))
}

fn fixture_submission_id(user_number: u32, index: u32) -> Uuid {
    Uuid::from_u128((1_u128 << 96) | (u128::from(user_number) << 16) | u128::from(index))
}

async fn delete_fixture_rows(pool: &PgPool, user_number: u32) {
    sqlx::query("DELETE FROM submissions WHERE user_id = $1 AND code LIKE '# deterministic%'")
        .bind(owner(user_number).as_uuid())
        .execute(pool)
        .await
        .expect("delete deterministic dashboard fixture rows");
}

#[allow(clippy::too_many_arguments)]
async fn insert_completed_fixture(
    pool: &PgPool,
    user_number: u32,
    index: u32,
    problem_slug: &str,
    mode: &str,
    verdict: &str,
    days_ago: i32,
    code: &str,
) {
    sqlx::query(
        "INSERT INTO submissions (id, user_id, problem_slug, problem_version, lang, mode, code, code_sha256,          status, verdict, passed, total, score, created_at, finished_at)          VALUES ($1, $2, $8, 1, 'python', $3, $4, $5,          'completed', $6, CASE WHEN $6 = 'accepted' THEN 3 ELSE 1 END, 3,          CASE WHEN $6 = 'accepted' THEN 100 ELSE 33 END,          now() - make_interval(days => $7), now() - make_interval(days => $7))",
    )
    .bind(fixture_submission_id(user_number, index))
    .bind(owner(user_number).as_uuid())
    .bind(mode)
    .bind(code)
    .bind(vec![8u8; 32])
    .bind(verdict)
    .bind(days_ago)
    .bind(problem_slug)
    .execute(pool)
    .await
    .expect("completed dashboard fixture row");
}

/// Seeds deterministic dashboard scenarios for browser evidence. The fixed users are outside
/// the rotating browser-test allocation. Finished submissions are immutable, so the fixture first
/// removes only its own deterministic marker rows and then inserts the current relative-time shape.
async fn seed_dashboard_verification(pool: &PgPool) {
    for user_number in [
        VERIFY_COMPARISON_USER,
        VERIFY_EXTENSIVE_USER,
        VERIFY_ACTIVE_USER,
        VERIFY_INACTIVE_USER,
    ] {
        delete_fixture_rows(pool, user_number).await;
    }

    insert_completed_fixture(
        pool,
        VERIFY_COMPARISON_USER,
        0,
        "two-sum",
        "submit",
        "accepted",
        0,
        "# deterministic comparison fixture",
    )
    .await;
    insert_completed_fixture(
        pool,
        VERIFY_COMPARISON_USER,
        1,
        "two-sum",
        "submit",
        "wrong_answer",
        0,
        "# deterministic comparison fixture",
    )
    .await;
    insert_completed_fixture(
        pool,
        VERIFY_COMPARISON_USER,
        2,
        "two-sum",
        "submit",
        "accepted",
        1,
        "# deterministic comparison fixture",
    )
    .await;

    let extensive_problems = ["two-sum", "arrays-two", "arrays-three", "arrays-four"];
    for index in 0..VERIFY_EXTENSIVE_DAYS {
        let distinct_problems = index % 4 + 1;
        for slot in 0..distinct_problems {
            let row_index = index * 4 + slot;
            let mode = if row_index % 9 == 0 { "run" } else { "submit" };
            let verdict = if row_index % 7 == 0 {
                "wrong_answer"
            } else {
                "accepted"
            };
            insert_completed_fixture(
                pool,
                VERIFY_EXTENSIVE_USER,
                row_index,
                extensive_problems[slot as usize],
                mode,
                verdict,
                i32::try_from(index).expect("bounded dashboard fixture day"),
                "# deterministic browser verification fixture",
            )
            .await;
        }
    }

    sqlx::query(
        "INSERT INTO submissions (id, user_id, problem_slug, problem_version, lang, mode, code, code_sha256,          status, created_at, started_at)          VALUES ($1, $2, 'two-sum', 1, 'python', 'submit', '# deterministic active-run fixture', $3,          'running', now() - interval '2 minutes', now() - interval '1 minute')",
    )
    .bind(fixture_submission_id(VERIFY_ACTIVE_USER, 0))
    .bind(owner(VERIFY_ACTIVE_USER).as_uuid())
    .bind(vec![8u8; 32])
    .execute(pool)
    .await
    .expect("active dashboard fixture row");

    for index in 0..8_u32 {
        insert_completed_fixture(
            pool,
            VERIFY_INACTIVE_USER,
            index,
            "two-sum",
            "submit",
            "accepted",
            i32::try_from(45 + index * 7).expect("bounded inactive fixture day"),
            "# deterministic inactive fixture",
        )
        .await;
    }

    sqlx::query(
        "INSERT INTO concept_cards (user_id, concept_id, stability, difficulty, reps, lapses, state, due, version, stability_fast)          VALUES ($1, 'hash-maps', 1.0, 1.0, 1, 0, 'review', now() - interval '1 hour', 1, 1.0)          ON CONFLICT (user_id, concept_id) DO UPDATE SET          stability = EXCLUDED.stability, difficulty = EXCLUDED.difficulty, reps = EXCLUDED.reps,          lapses = EXCLUDED.lapses, state = EXCLUDED.state, due = EXCLUDED.due,          version = EXCLUDED.version, stability_fast = EXCLUDED.stability_fast",
    )
    .bind(owner(VERIFY_REVIEW_USER).as_uuid())
    .execute(pool)
    .await
    .expect("review dashboard fixture card");
}

fn server_config(database_url: &str) -> ServerConfig {
    let url = database_url.to_owned();
    ServerConfig::from_lookup(move |name| match name {
        "DATABASE_URL" => Some(url.clone()),
        // The fixture uses the in-memory limiter; a URL is still required by config.
        "VALKEY_URL" => Some("redis://127.0.0.1:1".to_owned()),
        "STATIC_DIR" => Some(env::var("STATIC_DIR").unwrap_or_else(|_| "web/build".to_owned())),
        _ => env::var(name).ok(),
    })
    .expect("server config")
}

#[tokio::main]
async fn main() {
    let database_url = env::var("DATABASE_URL").expect("DATABASE_URL is required");
    let pool = PgPool::connect(&database_url)
        .await
        .expect("connect to Postgres");
    sqlx::migrate!("../../migrations")
        .run(&pool)
        .await
        .expect("migrations");

    for number in 1..=TEST_USERS {
        ensure_user(&pool, owner(number))
            .await
            .expect("user fixture");
    }
    for (slug, title) in [
        ("two-sum", "Two Sum"),
        ("arrays-two", "Arrays Two"),
        ("arrays-three", "Arrays Three"),
        ("arrays-four", "Arrays Four"),
    ] {
        let published: Option<Option<i32>> =
            sqlx::query_scalar("SELECT published_version FROM problems WHERE slug = $1")
                .bind(slug)
                .fetch_optional(&pool)
                .await
                .expect("problem lookup");
        if !matches!(published, Some(Some(_))) {
            insert_published_fixture(&pool, slug, 1)
                .await
                .expect("published dashboard fixture");
        }
        sqlx::query("UPDATE problems SET title = $2 WHERE slug = $1")
            .bind(slug)
            .bind(title)
            .execute(&pool)
            .await
            .expect("dashboard fixture title");
    }
    seed_dashboard_verification(&pool).await;

    let limiter = Limiter::Memory(Arc::new(MemoryLimiter::default()));
    let state = AppState::new(pool.clone(), server_config(&database_url), limiter)
        .with_user_resolver(BearerTestResolver)
        .with_run_waker(RunWaker::start(pool.clone()));

    let (stop_tx, stop_rx) = watch::channel(false);
    let judge_pool = PgPoolOptions::new()
        .max_connections(4)
        .connect_with((*pool.connect_options()).clone())
        .await
        .expect("judge pool");
    let worker = Arc::new(Worker::new(
        judge_pool,
        JudgeConfig::from_lookup(|_| None::<String>).expect("judge defaults"),
        ScriptedExecutor::new(Script::Pass {
            tests: SCRIPTED_TESTS,
            delay: SCRIPT_DELAY,
        }),
        "fixture-judge".to_owned(),
    ));
    tokio::spawn(worker.run(stop_rx));

    // The auth router is not mounted (no AuthState), so the session probe and
    // `/api/me` mirror the production anonymous contract over the Bearer fixture
    // identities: the probe always 200s, `/api/me` 401s for signed-out visitors.
    // Without them a signed-out e2e visit would see 404s and double probes.
    let app = build_router(state).merge(bearer_session_routes(pool.clone()));

    let port = env::var("CS_TEST_PORT")
        .ok()
        .and_then(|value| value.parse::<u16>().ok())
        .unwrap_or(5198);
    let listener = TcpListener::bind((std::net::Ipv4Addr::LOCALHOST, port))
        .await
        .expect("bind test port");
    let address = listener.local_addr().expect("address");
    println!("testserver listening on http://{address}");
    axum::serve(
        listener,
        app.into_make_service_with_connect_info::<SocketAddr>(),
    )
    .await
    .expect("serve");
    let _keep = stop_tx;
}

/// State for the session/me shim routes.
#[derive(Clone)]
struct BearerAuthShim {
    pool: PgPool,
}

/// The auth module's anonymous contract over `Bearer test-user-N` identities.
/// Mounted by the testserver in place of the real auth router: `GET /api/auth/session`
/// always answers 200 (the probe public pages use so signed-out visits never
/// 401) and `GET /api/me` answers the fixture user's own row or 401.
fn bearer_session_routes(pool: PgPool) -> Router {
    Router::new()
        .route("/api/auth/session", get(session_status))
        .route("/api/auth/config", get(auth_config))
        .route("/api/me", get(bearer_me))
        .with_state(BearerAuthShim { pool })
}

/// `GET /api/auth/config`: the testserver signs in via `Bearer` headers, so it
/// advertises no interactive methods — the same shape production returns.
async fn auth_config() -> impl IntoResponse {
    (
        [(header::CACHE_CONTROL, "no-store")],
        Json(json!({
            "providers": { "github": false, "google": false },
            "email": { "magic_link": false, "password": false },
            "demo": { "enabled": false, "email": null }
        })),
    )
}

async fn session_status(headers: HeaderMap) -> impl IntoResponse {
    (
        [(header::CACHE_CONTROL, "no-store")],
        Json(json!({
            "signed_in": BearerTestResolver.resolve(&headers).await.is_some()
        })),
    )
}

async fn bearer_me(
    State(shim): State<BearerAuthShim>,
    headers: HeaderMap,
) -> axum::response::Response {
    let no_store = [(header::CACHE_CONTROL, "no-store")];
    let Some(user_id) = BearerTestResolver.resolve(&headers).await else {
        return (
            StatusCode::UNAUTHORIZED,
            no_store,
            Json(json!({ "code": "unauthenticated", "message": "Sign in to continue" })),
        )
            .into_response();
    };
    let row = sqlx::query(
        "SELECT handle::text, display_name, email::text, country,
                profile_completed_at IS NOT NULL, is_demo
         FROM users WHERE id = $1",
    )
    .bind(user_id.as_uuid())
    .fetch_optional(&shim.pool)
    .await;
    let Ok(Some(row)) = row else {
        return (
            StatusCode::UNAUTHORIZED,
            no_store,
            Json(json!({ "code": "unauthenticated", "message": "Sign in to continue" })),
        )
            .into_response();
    };
    let providers: Vec<String> = sqlx::query_scalar(
        "SELECT provider::text FROM identities WHERE user_id = $1 ORDER BY provider",
    )
    .bind(user_id.as_uuid())
    .fetch_all(&shim.pool)
    .await
    .unwrap_or_default();
    (
        no_store,
        Json(json!({
            "user": {
                "id": user_id,
                "handle": row.get::<String, _>("handle"),
                "display_name": row.get::<String, _>("display_name"),
                "email": row.get::<Option<String>, _>("email"),
                "country": row.get::<Option<String>, _>("country"),
                "profile_complete": row.get::<bool, _>(4),
                "avatar_url": "/art/creatures/skull-green-eyes.webp",
                "avatar_editable": false,
                "is_demo": row.get::<bool, _>(5),
                "providers": providers,
            },
            "capabilities": {
                "link_provider": true,
                "change_credentials": true,
                "delete_account": true,
                "logout_everywhere": true,
                "edit_profile": true,
            },
        })),
    )
        .into_response()
}
