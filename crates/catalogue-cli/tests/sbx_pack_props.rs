// SPDX-License-Identifier: MIT
//! Generated-input driver properties for every published pack (language-drivers
//! T10, R43 to R49).
//!
//! Each published pack supplies a known-correct fixture per enabled language
//! under `packs/<slug>/fixtures/<lang>/`. This suite runs every fixture on the
//! real rootless daemon through `SandboxOracle`: generated schema-valid inputs
//! pass through the driver protocol, the fixture's answer must agree with the
//! Python reference under the pack comparator, a repeated call must produce the
//! same answer, and each answer must survive a canonical JSON round trip.
//! Fixtures are test-only programs — the Python reference stays the only
//! expected-output authority. Ignored by default.
//!
//! `cargo test -p counterspell-catalogue-cli --features sandbox --test sbx_pack_props -- --ignored`
//!
//! Opt-in pack filter: set `SBX_PACKS=slug1,slug2` to check only those packs
//! (an unknown slug fails the run, so a typo cannot pass by checking nothing).
//! With the variable unset or empty, every published and starter pack runs.
//!
//! Opt-in extra inputs: set `SBX_CURATED=1` to also run each fixture on the inputs of the
//! pack's curated hidden cases (read from the private `hidden.toml`), after the generated ones.
#![cfg(feature = "sandbox")]

mod sbx;

use std::path::{Path, PathBuf};
use std::time::Duration;

use counterspell_catalogue_cli::load::signature_descriptor;
use counterspell_engine::generate::{CandidateStream, GeneratorConfig};
use counterspell_engine::{Observation, Oracle, OracleError, ProgramResult};
use counterspell_grimoire::meta::Meta;
use counterspell_grimoire::record;
use counterspell_judge::languages::{LanguageCatalog, LanguageDefinition};
use counterspell_judge::sandbox::bollard_backend::BollardBackend;
use counterspell_judge::sandbox::oracle::SandboxOracle;
use serde_json::Value;

/// The enabled languages and their fixture file extensions.
const FIXTURE_LANGS: [(&str, &str); 4] = [
    ("python", "py"),
    ("javascript", "js"),
    ("java", "java"),
    ("cpp", "cpp"),
];
/// Per-call deadline handed to the oracle, matching the sbx scenario bound.
const CALL_LIMIT: Duration = Duration::from_secs(2);

/// The shipped packs directory (`packs/`).
fn packs_root() -> PathBuf {
    sbx::repo_root().join("packs")
}

/// Reads one pack file as text.
fn read_pack_file(path: &Path) -> String {
    std::fs::read_to_string(path)
        .unwrap_or_else(|error| panic!("reading {}: {error}", path.display()))
}

/// Parses a pack's `meta.toml`.
fn pack_meta(pack_dir: &Path) -> Meta {
    toml::from_str(&read_pack_file(&pack_dir.join("meta.toml")))
        .unwrap_or_else(|error| panic!("{}: meta.toml: {error}", pack_dir.display()))
}

/// The published packs and the starter-pack drafts, sorted by path.
/// PA08 moves the starters into draft for their next approval; keep testing them.
fn packs_to_check() -> Vec<PathBuf> {
    let mut dirs = Vec::new();
    for entry in std::fs::read_dir(packs_root()).expect("packs/ is readable") {
        let path = entry.expect("a packs/ entry").path();
        let Some(slug) = path.file_name().and_then(|name| name.to_str()) else {
            continue;
        };
        if !path.is_dir() || slug.starts_with('_') {
            continue;
        }
        if pack_meta(&path).status == "published"
            || matches!(
                slug,
                "count-pairs" | "diagonal-total" | "longest-run-length"
            )
        {
            dirs.push(path);
        }
    }
    dirs.sort();
    dirs
}

/// Restricts `packs` to the comma-separated slugs in `filter` (the `SBX_PACKS`
/// value). `None` or a blank value keeps every pack. A slug that matches no
/// pack in `packs` is an error, so a typo cannot silently check nothing.
fn select_packs(packs: Vec<PathBuf>, filter: Option<&str>) -> Result<Vec<PathBuf>, String> {
    let wanted: Vec<&str> = filter
        .map(|value| {
            value
                .split(',')
                .map(str::trim)
                .filter(|slug| !slug.is_empty())
                .collect()
        })
        .unwrap_or_default();
    if wanted.is_empty() {
        return Ok(packs);
    }
    let slug_of = |path: &PathBuf| {
        path.file_name()
            .and_then(|name| name.to_str())
            .unwrap_or_default()
            .to_owned()
    };
    for slug in &wanted {
        if !packs.iter().any(|path| slug_of(path) == *slug) {
            return Err(format!("SBX_PACKS names an unknown pack: {slug}"));
        }
    }
    Ok(packs
        .into_iter()
        .filter(|path| wanted.contains(&slug_of(path).as_str()))
        .collect())
}

/// Deterministic inputs for a pack: the seeded stream yields the public samples
/// first, then `hidden_count` schema-valid generated values.
fn generated_inputs(meta: &Meta) -> Vec<Value> {
    let samples = meta.samples.iter().map(|sample| sample.input.clone());
    let generator = meta
        .generator
        .as_ref()
        .expect("generator.toml supplies the seed");
    let seed = u64::try_from(generator.seed).expect("the seed is in range");
    let take = usize::try_from(generator.hidden_count).expect("hidden_count is in range");
    CandidateStream::new(
        // A shaped pack draws through its shape, so the fixtures see only valid inputs.
        meta.effective_schema(),
        seed,
        Vec::new(),
        samples.collect(),
        GeneratorConfig::default(),
    )
    .take(take)
    .map(|candidate| candidate.value)
    .collect()
}

/// The inputs of the curated hidden cases in the pack's private `hidden.toml`.
/// Only used when `SBX_CURATED=1`, so a fixture is also checked against the edge
/// cases the author chose (for example the top of the integer range). Only inputs are
/// read; the answers come from the reference, as for the generated inputs.
fn curated_hidden_inputs(private_dir: &Path) -> Vec<Value> {
    let text = read_pack_file(&private_dir.join("hidden.toml"));
    let table: toml::Value = toml::from_str(&text)
        .unwrap_or_else(|_| panic!("{}: invalid hidden.toml", private_dir.display()));
    let cases = table
        .get("case")
        .and_then(toml::Value::as_array)
        .cloned()
        .unwrap_or_default();
    cases
        .iter()
        .filter_map(|case| case.get("input"))
        .map(|input| serde_json::to_value(input).expect("a toml input is JSON-shaped"))
        .collect()
}

/// Compile budget used only for the per-language warm-up, in milliseconds.
const WARM_COMPILE_BUDGET_MS: u64 = 600_000;

/// Rewrites every `compile_budget_ms = N` line of a catalogue text to the
/// warm-up budget. Used only to build the warm-up catalogue; the shipped file
/// is never changed.
fn with_warm_compile_budget(text: &str) -> String {
    text.lines()
        .map(|line| {
            if line.trim_start().starts_with("compile_budget_ms") {
                format!("compile_budget_ms = {WARM_COMPILE_BUDGET_MS}")
            } else {
                line.to_owned()
            }
        })
        .collect::<Vec<_>>()
        .join("\n")
}

/// The warm-up catalogue plus the languages already warmed in this run.
struct Warm {
    catalog: LanguageCatalog,
    done: std::collections::HashSet<&'static str>,
}

impl Warm {
    fn new(cfg: &counterspell_judge::sandbox::config::SandboxConfig) -> Self {
        let text = read_pack_file(&cfg.languages_file);
        let base = cfg
            .languages_file
            .parent()
            .map_or_else(|| PathBuf::from("."), Path::to_path_buf);
        let catalog = LanguageCatalog::parse(&with_warm_compile_budget(&text), &base)
            .expect("the warm-up catalogue parses");
        Self {
            catalog,
            done: std::collections::HashSet::new(),
        }
    }
}

/// Names the kind of a program result without its payload, so a failure message
/// never carries generated input or answer values.
fn describe(result: &ProgramResult) -> String {
    match result {
        ProgramResult::Returned(_) => "returned".to_owned(),
        ProgramResult::Crashed {
            exception_class, ..
        } => format!("crashed: {exception_class}"),
        ProgramResult::TimedOut => "timed out".to_owned(),
        ProgramResult::Garbled { .. } => "garbled output".to_owned(),
    }
}

/// Builds one sandbox oracle: `lang` runs the fixture, Python runs the reference.
#[allow(
    clippy::too_many_arguments,
    reason = "the daemon context travels together; a context struct would hide nothing"
)]
fn build_oracle(
    handle: &tokio::runtime::Handle,
    docker: &bollard::Docker,
    cfg: &counterspell_judge::sandbox::config::SandboxConfig,
    lang: LanguageDefinition,
    python: &LanguageDefinition,
    signature: &Value,
    fixture: &str,
    reference: &str,
) -> SandboxOracle<BollardBackend> {
    SandboxOracle::new(
        handle.clone(),
        BollardBackend::new(docker.clone(), cfg.api_timeout),
        BollardBackend::new(docker.clone(), cfg.api_timeout),
        lang,
        python.clone(),
        signature,
        fixture,
        reference,
        cfg,
    )
    .expect("the oracle builds")
}

/// Runs `evaluate` on a blocking thread, as the engine does: the oracle moves in
/// and comes back out with the result.
async fn evaluate(
    oracle: SandboxOracle<BollardBackend>,
    input: &Value,
) -> (
    SandboxOracle<BollardBackend>,
    Result<Observation, OracleError>,
) {
    let mut oracle = oracle;
    let input = input.clone();
    tokio::task::spawn_blocking(move || {
        let result = oracle.evaluate(&input, CALL_LIMIT);
        (oracle, result)
    })
    .await
    .expect("the blocking evaluate joins")
}

/// T10: every published pack, every enabled language — generated schema-valid
/// inputs round-trip through the driver protocol and each fixture agrees with
/// the Python reference under the pack comparator. A repeated first call must
/// return the identical answer.
#[tokio::test]
#[ignore = "real daemon: needs SANDBOX_DOCKER_SOCKET"]
async fn sbx_published_packs_fixtures_agree_with_reference() {
    let _guard = sbx::ONE_RUN_AT_A_TIME.lock().await;
    let Some(private_root) = sbx::private_packs_root() else {
        eprintln!("skipping: no counterspell-packs-private checkout is available");
        return;
    };
    let all_packs = packs_to_check();
    assert!(
        all_packs.len() >= 3,
        "the property suite must cover the starter and published packs — found {all_packs:?}"
    );
    let packs = select_packs(all_packs, std::env::var("SBX_PACKS").ok().as_deref())
        .unwrap_or_else(|message| panic!("{message}"));
    let (docker, cfg) = sbx::sandbox().await;
    let catalog = sbx::catalogue(&cfg);
    let python = catalog
        .get("python")
        .filter(|lang| lang.is_enabled())
        .expect("python is enabled")
        .clone();
    let runtime = tokio::runtime::Builder::new_multi_thread()
        .worker_threads(4)
        .enable_all()
        .build()
        .expect("the oracle runtime builds");

    let mut warm = Warm::new(&cfg);
    for pack_dir in &packs {
        check_pack(
            pack_dir,
            &private_root,
            &docker,
            &cfg,
            &catalog,
            &python,
            runtime.handle(),
            &mut warm,
        )
        .await;
    }
    // Session drops spawn kill+remove on the test runtime; wait for the work to
    // land and reap any corpses so the daemon is left clean.
    sbx::drain_dead(&docker, &cfg, Duration::from_secs(30)).await;
    runtime.shutdown_background();
}

/// Runs the fixture-vs-reference agreement check for one pack in both fixture
/// languages.
#[allow(
    clippy::too_many_arguments,
    reason = "the daemon context travels together; a context struct would hide nothing"
)]
async fn check_pack(
    pack_dir: &Path,
    private_root: &Path,
    docker: &bollard::Docker,
    cfg: &counterspell_judge::sandbox::config::SandboxConfig,
    catalog: &LanguageCatalog,
    python: &LanguageDefinition,
    handle: &tokio::runtime::Handle,
    warm: &mut Warm,
) {
    let mut meta = pack_meta(pack_dir);
    let slug = meta.slug.clone();
    let private_dir = private_root.join("packs").join(&slug);
    let record = record::build_pair(pack_dir, &private_dir)
        .unwrap_or_else(|error| panic!("{slug}: the pack record builds: {error:?}"));
    let signature =
        signature_descriptor(&record).expect("the signature maps to the protocol shape");
    let reference = read_pack_file(&private_dir.join("reference/solution.py"));
    meta.generator = Some(
        toml::from_str(&read_pack_file(&private_dir.join("generator.toml")))
            .unwrap_or_else(|_| panic!("{slug}: invalid private generator settings")),
    );
    let mut inputs = generated_inputs(&meta);
    if std::env::var("SBX_CURATED").is_ok_and(|value| value == "1") {
        inputs.extend(curated_hidden_inputs(&private_dir));
    }
    assert!(!inputs.is_empty(), "{slug}: the generator yields inputs");

    for (lang, ext) in FIXTURE_LANGS {
        let lang_def = catalog
            .get(lang)
            .filter(|lang| lang.is_enabled())
            .unwrap_or_else(|| panic!("{lang} is enabled"))
            .clone();
        let fixture =
            read_pack_file(&pack_dir.join(format!("fixtures/{lang}/known_correct.{ext}")));

        // The first compile of a toolchain image on a cold host reads the image
        // from disk and can take far longer than the shipped compile budget
        // (110 s was measured after the page cache was dropped). Pay that cost
        // once per language, under a lenient budget and with the answer
        // discarded; every checked leg below runs with the shipped budget.
        if warm.done.insert(lang) {
            let warm_def = warm
                .catalog
                .get(lang)
                .unwrap_or_else(|| panic!("{lang} is in the warm-up catalogue"))
                .clone();
            let warm_oracle = build_oracle(
                handle, docker, cfg, warm_def, python, &signature, &fixture, &reference,
            );
            let (_discarded, _answer) = evaluate(warm_oracle, &inputs[0]).await;
        }

        let mut oracle = build_oracle(
            handle, docker, cfg, lang_def, python, &signature, &fixture, &reference,
        );

        let mut first_answer: Option<Value> = None;
        for (index, input) in inputs.iter().enumerate() {
            let (back, result) = evaluate(oracle, input).await;
            oracle = back;
            let observation = result.unwrap_or_else(|_| {
                panic!("{slug}/{lang}: sandbox call failed for input #{index}")
            });
            let (ProgramResult::Returned(got), ProgramResult::Returned(expected)) =
                (&observation.user, &observation.reference)
            else {
                panic!(
                    "{slug}/{lang}: the fixture or reference did not return for input #{index} \
                     (fixture: {}, reference: {})",
                    describe(&observation.user),
                    describe(&observation.reference)
                );
            };
            // The answer is a canonical JSON value: decoding, re-encoding and
            // re-decoding preserves it exactly.
            let reparsed: Value =
                serde_json::from_str(&serde_json::to_string(got).expect("the answer re-encodes"))
                    .expect("the answer re-decodes");
            assert!(
                &reparsed == got,
                "{slug}/{lang} input #{index}: the answer is not canonical JSON"
            );
            assert!(
                record.comparator.equal(expected, got),
                "{slug}/{lang} input #{index} fixture \
                 disagrees with reference"
            );
            if index == 0 {
                first_answer = Some(got.clone());
            }
        }

        // Repeatability: the same input through the same session returns the
        // identical answer.
        let (back, result) = evaluate(oracle, &inputs[0]).await;
        oracle = back;
        let repeated = result.expect("the repeat call answers");
        assert_eq!(
            repeated.user,
            ProgramResult::Returned(first_answer.expect("a first answer")),
            "{slug}/{lang}: a repeated call must be deterministic"
        );
        drop(oracle);
        println!(
            "sbx_pack_props: {slug}/{lang} ok ({} inputs, repeat identical)",
            inputs.len()
        );
    }
}

/// `SBX_PACKS` narrows the run to the named slugs and rejects unknown ones.
#[test]
fn select_packs_filters_by_slug_and_rejects_unknown() {
    let all: Vec<PathBuf> = ["packs/a-one", "packs/b-two", "packs/c-three"]
        .iter()
        .map(PathBuf::from)
        .collect();

    let none = select_packs(all.clone(), None).expect("unset keeps every pack");
    assert_eq!(none, all);
    let blank = select_packs(all.clone(), Some(" , ")).expect("blank keeps every pack");
    assert_eq!(blank, all);

    let two = select_packs(all.clone(), Some("c-three, a-one")).expect("known slugs select");
    assert_eq!(
        two,
        vec![PathBuf::from("packs/a-one"), PathBuf::from("packs/c-three")]
    );

    let error = select_packs(all, Some("a-one,nope")).expect_err("an unknown slug fails");
    assert!(error.contains("nope"), "the error names the slug: {error}");
}

/// The warm-up catalogue text raises every compile budget and nothing else.
#[test]
fn warm_budget_rewrites_only_compile_budget_lines() {
    let text = "[cpp]\nenabled = true\ncompile_budget_ms = 10000\nmem_mb = 256\n\n\
                [python]\ncompile_budget_ms = 5000\n";
    let rewritten = with_warm_compile_budget(text);
    assert_eq!(
        rewritten,
        "[cpp]\nenabled = true\ncompile_budget_ms = 600000\nmem_mb = 256\n\n\
         [python]\ncompile_budget_ms = 600000"
    );
}
