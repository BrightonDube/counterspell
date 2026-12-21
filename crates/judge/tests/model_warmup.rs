//! Model tests for the compiler warm-up at judge start (judge-sandbox T90, phase 2). They run
//! against the scripted fake backend, so no Docker is used.

use std::time::Duration;

use counterspell_judge::languages::LanguageCatalog;
use counterspell_judge::sandbox::config::OciRuntime;
use counterspell_judge::sandbox::testkit::FakeBackend;
use counterspell_judge::sandbox::warmup::{warm_compilers, WarmupOutcome};
use tempfile::TempDir;

mod support;
use support::{shipped_catalogue, shipped_catalogue_all};

const BUDGET: Duration = Duration::from_secs(60);

async fn warm(
    backend: &FakeBackend,
    catalog: &LanguageCatalog,
    dir: &TempDir,
    budget: Duration,
) -> Vec<WarmupOutcome> {
    warm_compilers(
        backend,
        catalog,
        dir.path(),
        Duration::from_secs(20),
        OciRuntime::Runc,
        budget,
    )
    .await
}

async fn wait_for_no_live_containers(backend: &FakeBackend) {
    for _ in 0..400 {
        if backend.ledger().live() == 0 {
            return;
        }
        tokio::time::sleep(Duration::from_millis(5)).await;
    }
    panic!("a warm-up container stayed live: {:?}", backend.ledger());
}

#[tokio::test]
async fn warmup_compiles_only_languages_with_a_compile_step() {
    let (dir, catalog) = shipped_catalogue_all();
    let backend = FakeBackend::new();

    let outcomes = warm(&backend, &catalog, &dir, BUDGET).await;

    let langs: Vec<&str> = outcomes.iter().map(|o| o.lang.as_str()).collect();
    assert_eq!(langs, ["cpp", "java"]);
    assert!(outcomes.iter().all(|outcome| outcome.ok));

    let argvs = backend.ledger().exec_argvs();
    for lang in ["cpp", "java"] {
        let compile = catalog.get(lang).unwrap().compile().to_vec();
        assert_eq!(
            argvs.iter().filter(|argv| **argv == compile).count(),
            1,
            "{lang} gets exactly one compile exec with the catalogue argv"
        );
    }
    // Each warmed language runs the unpack and the compile, and nothing else: python and
    // javascript get no exec, and no driver is started.
    assert_eq!(
        argvs.len(),
        4,
        "unpack and compile for cpp and java: {argvs:?}"
    );
    assert!(
        argvs
            .iter()
            .all(|argv| argv[0] != "python3" && argv[0] != "node"),
        "no python or javascript exec: {argvs:?}"
    );
    assert_eq!(backend.ledger().inputs(), Vec::<Vec<u8>>::new());
    assert_eq!(backend.ledger().created(), 2);
    assert_eq!(
        backend.ledger().live(),
        0,
        "every warm-up container is removed"
    );
}

#[tokio::test]
async fn a_language_without_a_warmup_source_is_left_alone() {
    // Python has a compile step (py_compile) but is cheap, so it is not warmed.
    let (dir, catalog) = shipped_catalogue(false);
    let backend = FakeBackend::new();

    let outcomes = warm(&backend, &catalog, &dir, BUDGET).await;

    assert_eq!(outcomes, Vec::<WarmupOutcome>::new());
    assert_eq!(backend.ledger().created(), 0);
}

#[tokio::test]
async fn warmup_failure_is_reported_not_fatal() {
    let (dir, catalog) = shipped_catalogue_all();
    let backend = FakeBackend::new();
    // cpp: unpack ok, compile fails with exit 1. java: unpack ok, compile ok.
    backend.script_exec_exits([0, 1, 0, 0]);

    let outcomes = warm(&backend, &catalog, &dir, BUDGET).await;

    assert_eq!(outcomes.len(), 2);
    assert_eq!(outcomes[0].lang, "cpp");
    assert!(!outcomes[0].ok, "a failed compile is reported");
    assert_eq!(outcomes[1].lang, "java");
    assert!(
        outcomes[1].ok,
        "one failure does not stop the next language"
    );
    assert_eq!(backend.ledger().live(), 0);
}

#[tokio::test]
async fn warmup_survives_an_infrastructure_fault() {
    let (dir, catalog) = shipped_catalogue_all();
    let backend = FakeBackend::new();
    // The very first daemon call (create for cpp) fails.
    backend.fail_call(
        1,
        counterspell_judge::sandbox::backend::InfraError::Unexpected("daemon gone".to_owned()),
    );

    let outcomes = warm(&backend, &catalog, &dir, BUDGET).await;

    assert_eq!(outcomes.len(), 2);
    assert!(!outcomes[0].ok);
    assert!(outcomes[1].ok);
}

#[tokio::test]
async fn warmup_closes_its_container_on_timeout() {
    let (dir, catalog) = shipped_catalogue_all();
    let backend = FakeBackend::new();
    backend.set_exec_hang(true);

    let outcomes = warm(&backend, &catalog, &dir, Duration::from_millis(50)).await;

    assert_eq!(outcomes.len(), 2);
    assert!(
        outcomes.iter().all(|outcome| !outcome.ok),
        "a hung compile fails"
    );
    assert!(
        outcomes
            .iter()
            .all(|outcome| outcome.elapsed < Duration::from_secs(5)),
        "the bound is the per-language budget, not the hang: {outcomes:?}"
    );
    wait_for_no_live_containers(&backend).await;
    assert_eq!(backend.ledger().created(), 2);
}
