//! Compiler warm-up at judge start (judge-sandbox T90, phase 2).
//!
//! On a cold host the first C++ or Java compile reads the compiler's files from disk, and
//! the kernel charges those page-cache pages to the sandbox container. Compiling one tiny
//! built-in solution per language before the worker claims jobs moves that disk read off
//! the first learner's compile. It also shows a broken toolchain or a missing image in the
//! judge's log before a learner meets it.
//!
//! The warm-up goes through the same [`compile_session`] path and the same container
//! policy as a real run, with the worker label `warmup`, so the sweeper reaps it like any
//! other run container. It is bounded per language, it logs what it saw, and a failure
//! never stops the judge: [`warm_compilers`] returns outcomes and never an error.

use std::path::Path;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use uuid::Uuid;

use super::backend::Backend;
use super::config::OciRuntime;
use super::session::compile_session;
use super::spec::{build_tar, driver_file_name, ExecSpec, SandboxFiles, SessionSpec};
use crate::languages::{LanguageCatalog, LanguageDefinition};

/// The worker label on warm-up containers.
const WARMUP_WORKER: &str = "warmup";

/// A signature the compile step never reads. The archive format needs one.
const WARMUP_SIGNATURE: &str =
    r#"{"protocol_version":1,"function":"warmup","parameters":[],"returns":{"kind":"int"}}"#;

/// How one language's warm-up went.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct WarmupOutcome {
    /// The language name from the catalogue.
    pub lang: String,
    /// Wall time from the start of the warm-up to its end, including create and cleanup.
    pub elapsed: Duration,
    /// True when the compile finished with exit code 0 inside the budget.
    pub ok: bool,
}

/// The smallest solution that compiles with the language's driver, or `None` for a language
/// the warm-up leaves alone. Only the slow-to-start compilers are warmed: Python's compile
/// step is a byte-compile of one file and costs nothing to read cold.
fn builtin_solution(lang: &str) -> Option<&'static str> {
    match lang {
        "cpp" => Some(
            "JSONValue counterspell_call(const std::vector<JSONValue>&) { return to_json(0LL); }\n",
        ),
        "java" => Some("public class Solution {\n}\n"),
        _ => None,
    }
}

/// Builds the archive the sandbox unpacks for one warm-up: the built-in solution, the
/// driver file the catalogue names and a fixed signature.
fn archive(lang: &LanguageDefinition, source: &str, driver_root: &Path) -> Result<Vec<u8>, String> {
    let driver_path = driver_root.join(lang.driver().as_str());
    let driver_code = std::fs::read(&driver_path)
        .map_err(|error| format!("cannot read {}: {error}", driver_path.display()))?;
    let driver_name =
        driver_file_name(lang).ok_or_else(|| "the driver file name is invalid".to_owned())?;
    let files = SandboxFiles::new(
        lang.file().clone(),
        driver_name,
        source.as_bytes().to_vec(),
        driver_code,
        WARMUP_SIGNATURE.as_bytes().to_vec(),
    )
    .map_err(|error| error.to_string())?;
    build_tar(&files).map_err(|error| error.to_string())
}

/// Compiles one built-in solution for every enabled language that has a compile step and a
/// built-in solution, one language after another. Each compile is bounded by `per_language`
/// and its container is removed on every path, including a timeout.
///
/// A failure is logged at `warn` and returned as `ok: false`. It never stops the caller.
/// `driver_root` is the directory the catalogue's driver paths resolve against.
pub async fn warm_compilers<B: Backend>(
    backend: &B,
    catalog: &LanguageCatalog,
    driver_root: &Path,
    run_cap: Duration,
    runtime: OciRuntime,
    per_language: Duration,
) -> Vec<WarmupOutcome> {
    let mut outcomes = Vec::new();
    for name in catalog.names() {
        let Some(lang) = catalog.get(name).filter(|lang| lang.is_enabled()) else {
            continue;
        };
        let (Some(source), Some(_)) = (builtin_solution(name), ExecSpec::compile(lang)) else {
            continue;
        };
        let started = Instant::now();
        let result = warm_one(
            backend,
            lang,
            source,
            driver_root,
            run_cap,
            runtime,
            per_language,
        )
        .await;
        let elapsed = started.elapsed();
        let ms = u64::try_from(elapsed.as_millis()).unwrap_or(u64::MAX);
        match &result {
            Ok(()) => tracing::info!(lang = name, ms, "compiler warm-up finished"),
            Err(reason) => {
                tracing::warn!(lang = name, ms, %reason, "compiler warm-up failed; the judge starts anyway");
            }
        }
        outcomes.push(WarmupOutcome {
            lang: name.to_owned(),
            elapsed,
            ok: result.is_ok(),
        });
    }
    outcomes
}

/// One language's warm-up. The error is a short reason for the log, never user text.
async fn warm_one<B: Backend>(
    backend: &B,
    lang: &LanguageDefinition,
    source: &str,
    driver_root: &Path,
    run_cap: Duration,
    runtime: OciRuntime,
    per_language: Duration,
) -> Result<(), String> {
    let archive = archive(lang, source, driver_root)?;
    let expires = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |since| {
            i64::try_from(since.as_secs()).unwrap_or(i64::MAX)
        })
        .saturating_add(i64::try_from(per_language.as_secs()).unwrap_or(i64::MAX))
        .saturating_add(60);
    let spec = SessionSpec::new(
        lang,
        run_cap,
        runtime,
        Uuid::new_v4(),
        WARMUP_WORKER,
        0,
        expires,
    )
    .map_err(|error| error.to_string())?;
    match tokio::time::timeout(
        per_language,
        compile_session(backend, &spec, lang, &archive),
    )
    .await
    {
        Ok(Ok(())) => Ok(()),
        Ok(Err(error)) => Err(error.to_string()),
        Err(_elapsed) => Err(format!("no result within {per_language:?}")),
    }
}
