//! Helpers shared by the HTTP integration tests. They run a real listener on 127.0.0.1 and send raw
//! HTTP/1.1, so no extra test dependency is needed. Nothing here opens a database connection.

#![allow(dead_code)]

pub mod report;
pub mod run_writes;
pub mod sse_client;

use std::{
    net::SocketAddr,
    path::PathBuf,
    sync::atomic::{AtomicUsize, Ordering},
};

use axum::Router;
use std::sync::Arc;

use counterspell_server::{
    config::ServerConfig,
    ratelimit::{Limiter, MemoryLimiter},
    AppState,
};
use sqlx::{postgres::PgPoolOptions, PgPool};
use tokio::{
    io::{AsyncReadExt, AsyncWriteExt},
    net::{TcpListener, TcpStream},
};

/// A static directory with an index page and one asset, removed when dropped.
pub struct Fixture {
    pub dir: PathBuf,
}

impl Fixture {
    pub fn new() -> Self {
        static COUNTER: AtomicUsize = AtomicUsize::new(0);
        let unique = COUNTER.fetch_add(1, Ordering::Relaxed);
        let dir = std::env::temp_dir().join(format!(
            "counterspell-server-test-{}-{unique}",
            std::process::id()
        ));
        std::fs::create_dir_all(&dir).expect("fixture dir");
        std::fs::write(dir.join("index.html"), "<main>landing</main>").expect("index");
        std::fs::write(dir.join("200.html"), "<main>spa-entry</main>").expect("fallback");
        std::fs::write(dir.join("asset.txt"), "plain-asset").expect("asset");
        for path in [
            "_app/immutable",
            "art",
            "fonts",
            "landing",
            "break/stockfish/v19.0.1",
        ] {
            std::fs::create_dir_all(dir.join(path)).expect("asset fixture dir");
        }
        std::fs::write(dir.join("_app/immutable/app.js"), "immutable").expect("immutable asset");
        std::fs::write(dir.join("art/ghost.png"), "art").expect("art asset");
        std::fs::write(dir.join("fonts/coven.woff2"), "font").expect("font asset");
        std::fs::write(dir.join("landing/hero.webp"), "landing").expect("landing asset");
        std::fs::write(dir.join("landing/hero image.webp"), "spaced-landing")
            .expect("spaced landing asset");
        std::fs::write(
            dir.join("break/stockfish/v19.0.1/stockfish-19-lite-single.wasm"),
            "wasm",
        )
        .expect("stockfish asset");
        std::fs::create_dir_all(dir.join("docs")).expect("docs fixture dir");
        std::fs::write(dir.join("docs/index.html"), "<main>docs-index</main>").expect("docs index");
        std::fs::write(dir.join("robots.txt"), "User-agent: *").expect("robots");
        std::fs::write(
            dir.join("routes.json"),
            r#"{"routes":["/","/dashboard","/problems","/problems/*"]}"#,
        )
        .expect("routes manifest");
        Self { dir }
    }
}

impl Drop for Fixture {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.dir);
    }
}

pub struct Reply {
    pub status: u16,
    pub headers: String,
    pub body: String,
}

/// A pool that never connects. Tests that need no database use it.
pub fn lazy_pool() -> PgPool {
    PgPoolOptions::new()
        .connect_lazy("postgres://app@127.0.0.1:1/counterspell")
        .expect("lazy pool")
}

/// Settings that point static files at `static_dir` and need no real services.
pub fn config_for(static_dir: &std::path::Path) -> ServerConfig {
    let dir = static_dir.to_string_lossy().into_owned();
    ServerConfig::from_lookup(move |name| match name {
        "DATABASE_URL" => Some("postgres://app@127.0.0.1:1/counterspell".to_owned()),
        "VALKEY_URL" => Some("redis://127.0.0.1:1".to_owned()),
        "STATIC_DIR" => Some(dir.clone()),
        _ => None,
    })
    .expect("config loads")
}

/// Starts `router` on a random local port and returns its address.
pub async fn serve(router: Router) -> SocketAddr {
    let listener = TcpListener::bind("127.0.0.1:0").await.expect("bind");
    let address = listener.local_addr().expect("address");
    tokio::spawn(async move {
        let _ = axum::serve(
            listener,
            router.into_make_service_with_connect_info::<SocketAddr>(),
        )
        .await;
    });
    address
}

/// Sends a `GET` with extra headers and reads the whole reply.
pub async fn get(address: SocketAddr, path: &str, headers: &[(&str, &str)]) -> Reply {
    let mut request = String::from("GET ");
    request.push_str(path);
    request.push_str(" HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n");
    for (name, value) in headers {
        request.push_str(name);
        request.push_str(": ");
        request.push_str(value);
        request.push_str("\r\n");
    }
    request.push_str("\r\n");
    exchange(address, &request).await
}

/// Sends a `HEAD` with extra headers and reads the whole reply.
pub async fn head(address: SocketAddr, path: &str, headers: &[(&str, &str)]) -> Reply {
    let mut request = String::from("HEAD ");
    request.push_str(path);
    request.push_str(" HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n");
    for (name, value) in headers {
        request.push_str(name);
        request.push_str(": ");
        request.push_str(value);
        request.push_str("\r\n");
    }
    request.push_str("\r\n");
    exchange(address, &request).await
}

/// Sends a `POST` with a JSON body and extra headers, and reads the whole reply.
pub async fn post(address: SocketAddr, path: &str, headers: &[(&str, &str)], body: &str) -> Reply {
    let mut request = format!(
        "POST {path} HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\nContent-Length: {}\r\n",
        body.len()
    );
    for (name, value) in headers {
        request.push_str(name);
        request.push_str(": ");
        request.push_str(value);
        request.push_str("\r\n");
    }
    request.push_str("\r\n");
    request.push_str(body);
    exchange(address, &request).await
}

/// Sends a `PATCH` with a JSON body and extra headers, and reads the whole reply.
pub async fn patch(address: SocketAddr, path: &str, headers: &[(&str, &str)], body: &str) -> Reply {
    let mut request = format!(
        "PATCH {path} HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\nContent-Length: {}\r\n",
        body.len()
    );
    for (name, value) in headers {
        request.push_str(name);
        request.push_str(": ");
        request.push_str(value);
        request.push_str("\r\n");
    }
    request.push_str("\r\n");
    request.push_str(body);
    exchange(address, &request).await
}

async fn exchange(address: SocketAddr, request: &str) -> Reply {
    let mut stream = TcpStream::connect(address).await.expect("connect");
    stream.write_all(request.as_bytes()).await.expect("write");
    let mut raw = Vec::new();
    stream.read_to_end(&mut raw).await.expect("read");
    let text = String::from_utf8_lossy(&raw).into_owned();
    let (head, body) = text.split_once("\r\n\r\n").unwrap_or((text.as_str(), ""));
    let status = head
        .lines()
        .next()
        .and_then(|line| line.split_whitespace().nth(1))
        .and_then(|code| code.parse().ok())
        .unwrap_or(0);
    Reply {
        status,
        headers: head.to_owned(),
        body: body.to_owned(),
    }
}

/// Builds the app state for tests with no database and an in-memory rate limiter.
/// The language catalogue is the repo's real `languages/languages.toml`, so tests
/// exercise the same enabled-driver contract production uses (LC03).
pub fn state_for(static_dir: &std::path::Path) -> AppState {
    let limiter = Limiter::Memory(Arc::new(MemoryLimiter::default()));
    let catalogue_file = concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../../languages/languages.toml"
    );
    let judge_catalogue =
        counterspell_common::languages::LanguageCatalog::load(std::path::Path::new(catalogue_file))
            .expect("repo language catalogue loads");
    let config = config_for(static_dir);
    let source_cap = config.limits.max_source_bytes;
    let body_limit = config.limits.request_body_limit_bytes;
    AppState::new(lazy_pool(), config, limiter).with_languages(
        counterspell_server::seams::LanguageCatalog::from_enabled(
            &judge_catalogue,
            source_cap,
            body_limit,
        ),
    )
}

/// Publishes `two-sum` version 1 through the judge's fixture, so that a run can be queued for it
/// (problem-catalogue C29 and C35). Calling it again does nothing once the problem is published.
pub async fn publish_two_sum(pool: &PgPool) {
    let published: Option<Option<i32>> =
        sqlx::query_scalar("SELECT published_version FROM problems WHERE slug = 'two-sum'")
            .fetch_optional(pool)
            .await
            .expect("problem lookup");
    if matches!(published, Some(Some(_))) {
        return;
    }
    counterspell_judge::catalogue::testkit::insert_published_fixture(pool, "two-sum", 1)
        .await
        .expect("published two-sum fixture");
}
