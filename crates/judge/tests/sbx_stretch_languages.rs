// SPDX-License-Identifier: MIT
//! Real-daemon stretch suite for the Java and C++ drivers (language-drivers T16).
//!
//! Each case runs the same function in Python (the launch reference) and in Java and C++,
//! with the same signature and the same calls, in normal and in bench mode. The stretch
//! drivers' replies must agree with Python's: the same parsed answers, and the same exit
//! code when a call fails, including invalid argument values. Compile errors, deep
//! recursion and a hung call are covered by the focused tests at the bottom; the judge's
//! time limit, fd-level forgery and output floods are in `sbx_driver_hostile`.
//!
//! Ignored by default. Needs `SANDBOX_DOCKER_SOCKET` and the pinned temurin and gcc images
//! on the rootless daemon, and never runs on the host.
//!
//! `cargo test -p counterspell-judge --features sandbox --test sbx_stretch_languages -- --ignored`
#![cfg(feature = "sandbox")]

mod sbx_support;

use std::time::Duration;

use counterspell_judge::languages::LanguageCatalog;
use counterspell_judge::sandbox::backend::{BackendSession, DriverChannel, DriverEvent};
use sbx_support::{ask, catalogue, finish, int, list_of, signature, start_on, Mode, Reply};
use serde_json::{json, Value};

/// One stretch case: the same function in Python, Java and C++, plus the calls to make.
struct Case {
    name: &'static str,
    python: &'static str,
    java: &'static str,
    cpp: &'static str,
    signature: Vec<u8>,
    calls: Vec<Value>,
}

fn cases() -> Vec<Case> {
    let int_list = list_of(&int());
    vec![
        Case {
            name: "scalar",
            python: "def add(a, b):\n    return a + b\n",
            java: "public class Solution {\n    public static long add(long a, long b) { return a + b; }\n}\n",
            cpp: "long long add(long long a, long long b) { return a + b; }\nJSONValue counterspell_call(const std::vector<JSONValue>& args) {\n    return to_json(add(from_json<long long>(args[0]), from_json<long long>(args[1])));\n}\n",
            signature: signature("add", &[("a", int()), ("b", int())], &int()),
            calls: vec![json!([2, 3]), json!([10, -4]), json!([0, 0])],
        },
        Case {
            name: "nested list",
            python: "def pairs(xs):\n    return [[x, x * 2] for x in xs]\n",
            java: "public class Solution {\n    public static long[][] pairs(long[] xs) {\n        long[][] out = new long[xs.length][2];\n        for (int i = 0; i < xs.length; i++) { out[i][0] = xs[i]; out[i][1] = xs[i] * 2; }\n        return out;\n    }\n}\n",
            cpp: "std::vector<std::vector<long long>> pairs(std::vector<long long> xs) {\n    std::vector<std::vector<long long>> out;\n    for (long long x : xs) { out.push_back({x, x * 2}); }\n    return out;\n}\nJSONValue counterspell_call(const std::vector<JSONValue>& args) {\n    return to_json(pairs(from_json<std::vector<long long>>(args[0])));\n}\n",
            signature: signature("pairs", &[("xs", int_list.clone())], &list_of(&int_list)),
            calls: vec![json!([[1, 2]]), json!([[]])],
        },
        Case {
            name: "boolean",
            python: "def is_even(n):\n    return n % 2 == 0\n",
            java: "public class Solution {\n    public static boolean is_even(long n) { return n % 2 == 0; }\n}\n",
            cpp: "bool is_even(long long n) { return n % 2 == 0; }\nJSONValue counterspell_call(const std::vector<JSONValue>& args) {\n    return to_json(is_even(from_json<long long>(args[0])));\n}\n",
            signature: signature("is_even", &[("n", int())], &json!({"kind": "bool"})),
            calls: vec![json!([4]), json!([7])],
        },
        Case {
            name: "null where allowed",
            python: "def first_or_none(xs):\n    return xs[0] if xs else None\n",
            java: "public class Solution {\n    public static Long first_or_none(long[] xs) { return xs.length > 0 ? Long.valueOf(xs[0]) : null; }\n}\n",
            cpp: "JSONValue counterspell_call(const std::vector<JSONValue>& args) {\n    std::vector<long long> xs = from_json<std::vector<long long>>(args[0]);\n    return xs.empty() ? JSONValue() : to_json(xs[0]);\n}\n",
            signature: signature("first_or_none", &[("xs", int_list.clone())], &json!({"kind": "int", "nullable": true})),
            calls: vec![json!([[]]), json!([[7]])],
        },
        Case {
            name: "boolean where int expected",
            python: "def f(n):\n    return True\n",
            java: "public class Solution {\n    public static boolean f(long n) { return true; }\n}\n",
            cpp: "bool f(long long) { return true; }\nJSONValue counterspell_call(const std::vector<JSONValue>& args) {\n    return to_json(f(from_json<long long>(args[0])));\n}\n",
            signature: signature("f", &[("n", int())], &int()),
            calls: vec![json!([1])],
        },
        Case {
            name: "returned int beyond the safe range",
            python: "def f(n):\n    return 2 ** 60\n",
            java: "public class Solution {\n    public static long f(long n) { return 1L << 60; }\n}\n",
            cpp: "long long f(long long) { return 1LL << 60; }\nJSONValue counterspell_call(const std::vector<JSONValue>& args) {\n    return to_json(f(from_json<long long>(args[0])));\n}\n",
            signature: signature("f", &[("n", int())], &int()),
            calls: vec![json!([1])],
        },
        Case {
            name: "user prints",
            python: "def f(n):\n    print('hello')\n    return n\n",
            java: "public class Solution {\n    public static long f(long n) { System.out.println(\"hello\"); return n; }\n}\n",
            cpp: "long long f(long long n) { std::printf(\"hello\\n\"); return n; }\nJSONValue counterspell_call(const std::vector<JSONValue>& args) {\n    return to_json(f(from_json<long long>(args[0])));\n}\n",
            signature: signature("f", &[("n", int())], &int()),
            calls: vec![json!([9])],
        },
        Case {
            name: "raising function",
            python: "def f(n):\n    raise ValueError('boom')\n",
            java: "public class Solution {\n    public static long f(long n) { throw new RuntimeException(\"boom\"); }\n}\n",
            cpp: "long long f(long long) { throw std::runtime_error(\"boom\"); }\nJSONValue counterspell_call(const std::vector<JSONValue>& args) {\n    return to_json(f(from_json<long long>(args[0])));\n}\n",
            signature: signature("f", &[("n", int())], &int()),
            calls: vec![json!([1])],
        },
        Case {
            name: "wrong argument count",
            python: "def f(n):\n    return n\n",
            java: "public class Solution {\n    public static long f(long n) { return n; }\n}\n",
            cpp: "long long f(long long n) { return n; }\nJSONValue counterspell_call(const std::vector<JSONValue>& args) {\n    return to_json(f(from_json<long long>(args[0])));\n}\n",
            signature: signature("f", &[("n", int())], &int()),
            calls: vec![json!([1, 2])],
        },
    ]
    .into_iter()
    .chain(invalid_argument_cases())
    .collect()
}

/// Invalid argument values for an `int` parameter, one case each because a driver that
/// rejects a call ends. Every stretch driver must reject them as Python does.
fn invalid_argument_cases() -> Vec<Case> {
    [
        ("string where int expected", json!(["7"])),
        ("float where int expected", json!([1.5])),
        ("null where int expected", json!([null])),
        ("boolean argument where int expected", json!([true])),
        ("int beyond the safe range", json!([9_007_199_254_740_993_i64])),
        ("list where int expected", json!([[1]])),
        ("int beyond 64 bits", json!([u64::MAX])),
    ]
    .into_iter()
    .map(|(name, args)| Case {
        name,
        python: "def f(n):\n    return n\n",
        java: "public class Solution {\n    public static long f(long n) { return n; }\n}\n",
        cpp: "long long f(long long n) { return n; }\nJSONValue counterspell_call(const std::vector<JSONValue>& args) {\n    return to_json(f(from_json<long long>(args[0])));\n}\n",
        signature: signature("f", &[("n", int())], &int()),
        calls: vec![args, json!([1])],
    })
    .collect()
}

/// Runs every call of a case in one container on the given catalogue and returns the replies.
async fn replies(
    catalog: &LanguageCatalog,
    lang: &str,
    solution: &str,
    sig: &[u8],
    calls: &[Value],
    mode: Mode,
) -> Vec<Reply> {
    let (session, driver) = start_on(catalog, lang, solution, sig.to_vec(), mode).await;
    let mut driver = driver.unwrap_or_else(|err| panic!("{lang} compiles: {err}"));
    let mut out = Vec::new();
    for (id, args) in calls.iter().enumerate() {
        let reply = ask(&mut driver, id as u64, args.clone()).await;
        let ended = matches!(reply, Reply::Exited(_));
        out.push(reply);
        if ended {
            break;
        }
    }
    finish(session).await;
    out
}

#[tokio::test]
#[ignore = "real daemon: needs SANDBOX_DOCKER_SOCKET and the pinned python, temurin and gcc images"]
async fn sbx_java_and_cpp_drivers_agree_with_python_on_every_case() {
    let (_dir, catalog) = catalogue();
    let mut disagreements = Vec::new();
    for case in cases() {
        for mode in [Mode::Normal, Mode::Bench] {
            let python = replies(
                &catalog,
                "python",
                case.python,
                &case.signature,
                &case.calls,
                mode,
            )
            .await;
            for (lang, source) in [("java", case.java), ("cpp", case.cpp)] {
                let stretch =
                    replies(&catalog, lang, source, &case.signature, &case.calls, mode).await;
                if python != stretch {
                    disagreements.push(format!(
                        "{} ({mode:?}): python {python:?} vs {lang} {stretch:?}",
                        case.name
                    ));
                }
            }
        }
    }
    assert!(
        disagreements.is_empty(),
        "the stretch drivers disagree with python:\n{}",
        disagreements.join("\n")
    );
}

#[tokio::test]
#[ignore = "real daemon: needs SANDBOX_DOCKER_SOCKET and the pinned temurin and gcc images"]
async fn sbx_stretch_compile_errors_never_start_the_driver() {
    let (_dir, catalog) = catalogue();
    for (lang, bad) in [
        (
            "java",
            "public class Solution {\n    public static long f(long n) { return n }\n}\n",
        ),
        ("cpp", "long long f(long long n) { return n }\n"),
    ] {
        let sig = signature("f", &[("n", int())], &int());
        let (session, driver) = start_on(&catalog, lang, bad, sig, Mode::Normal).await;
        let Err(err) = driver else {
            panic!("{lang} reports the compile failure instead of starting");
        };
        assert!(!err.is_empty(), "{lang} compile failure carries stderr");
        finish(session).await;
    }
}

#[tokio::test]
#[ignore = "real daemon: needs SANDBOX_DOCKER_SOCKET and the pinned temurin and gcc images"]
async fn sbx_stretch_deep_recursion_fits_the_configured_stack() {
    let (_dir, catalog) = catalogue();
    let sig = signature("depth", &[("n", int())], &int());
    // The T14 sizing evidence: linear recursion to depth n, as linked-list and
    // tree-depth problems take. 50_000 frames fits the configured -Xss14m.
    for (lang, source) in [
        ("java", "public class Solution {\n    public static long depth(long n) { return n <= 0 ? 0 : 1 + depth(n - 1); }\n}\n"),
        ("cpp", "long long depth(long long n) { return n <= 0 ? 0 : 1 + depth(n - 1); }\nJSONValue counterspell_call(const std::vector<JSONValue>& args) {\n    return to_json(depth(from_json<long long>(args[0])));\n}\n"),
    ] {
        let (session, driver) = start_on(&catalog, lang, source, sig.clone(), Mode::Normal).await;
        let mut driver = driver.unwrap_or_else(|err| panic!("{lang} compiles: {err}"));
        let reply = ask(&mut driver, 0, json!([50_000])).await;
        assert!(
            matches!(reply, Reply::Answer(_)),
            "{lang} answers a 50_000-deep recursion: {reply:?}"
        );
        finish(session).await;
    }
}

#[tokio::test]
#[ignore = "real daemon: needs SANDBOX_DOCKER_SOCKET and the pinned temurin and gcc images"]
async fn sbx_stretch_infinite_loop_never_answers_and_the_container_cleans_up() {
    let (_dir, catalog) = catalogue();
    let sig = signature("f", &[("n", int())], &int());
    for (lang, source) in [
        ("java", "public class Solution {\n    public static long f(long n) { while (true) {} }\n}\n"),
        ("cpp", "long long f(long long) { for (;;) {} }\nJSONValue counterspell_call(const std::vector<JSONValue>& args) {\n    return to_json(f(from_json<long long>(args[0])));\n}\n"),
    ] {
        let (session, driver) = start_on(&catalog, lang, source, sig.clone(), Mode::Normal).await;
        let mut driver = driver.unwrap_or_else(|err| panic!("{lang} compiles: {err}"));
        // The driver is hung inside the call, so no answer line ever arrives; the event
        // wait itself is bounded by the shared EVENT_TIMEOUT inside `ask`, which panics
        // on expiry — for a timeout case that panic IS the proof, so poll the raw event
        // stream with our own short deadline instead.
        driver
            .write_line(b"{\"t\":0,\"args\":[1]}\n")
            .await
            .expect("the driver accepts a call line");
        // Watch the event stream for five seconds: an answer line or an exit means the
        // driver is not actually held by the loop. Bare diagnostics are ignored.
        let deadline = std::time::Instant::now() + Duration::from_secs(5);
        loop {
            let left = deadline.saturating_duration_since(std::time::Instant::now());
            if left.is_zero() {
                break; // five silent seconds: the loop holds the driver
            }
            match tokio::time::timeout(left, driver.next_event()).await {
                Err(_) => break,
                Ok(Ok(DriverEvent::Stderr(_))) => {}
                Ok(Ok(event)) => panic!("{lang} answered a call that should run forever: {event:?}"),
                Ok(Err(err)) => panic!("{lang} driver stream failed: {err:?}"),
            }
        }
        finish(session).await;
    }
}

/// The C++ compile-memory cases: plain includes (light, heavy) and <bits/stdc++.h> (bits).
fn cpp_compile_cases() -> Vec<(&'static str, &'static str, Vec<u8>)> {
    let ints = list_of(&int());
    vec![
        (
            "light",
            include_str!("fixtures/cpp/light_string.cpp"),
            signature(
                "longest_bead",
                &[("strand", json!({"kind": "string"}))],
                &int(),
            ),
        ),
        (
            "heavy",
            include_str!("fixtures/cpp/heavy_stl.cpp"),
            signature(
                "widest_ring",
                &[
                    ("vals", ints.clone()),
                    ("left", ints.clone()),
                    ("right", ints.clone()),
                ],
                &int(),
            ),
        ),
        (
            "bits",
            include_str!("fixtures/cpp/bits_stdc.cpp"),
            signature(
                "widest_ring",
                &[
                    ("vals", ints.clone()),
                    ("left", ints.clone()),
                    ("right", ints),
                ],
                &int(),
            ),
        ),
    ]
}

// judge-sandbox T90: with a cold page cache the kernel charges the compiler's file pages
// to the 384 MB container, so a compile that is merely close to the limit thrashes for
// minutes. This proves the compile fits with room: fast, and with no memory.max event.
// Set SBX_COLD_CACHE_ROOT to the daemon's data root to evict the cache before each compile.
#[tokio::test]
#[ignore = "real daemon: needs SANDBOX_DOCKER_SOCKET and the pinned gcc image"]
async fn sbx_cpp_compile_fits_384_mb_without_reclaim() {
    let (_dir, catalog) = catalogue();
    let cpp = catalog.get("cpp").expect("cpp is in the catalogue");
    assert_eq!(cpp.mem_mb(), 384, "this test is about the 384 MB limit");
    let budget = Duration::from_millis(cpp.compile_budget_ms());
    let half_budget = budget / 2;

    for (name, source, sig) in cpp_compile_cases() {
        sbx_support::evict_page_cache();
        let started = std::time::Instant::now();
        let (mut session, driver) = start_on(&catalog, "cpp", source, sig, Mode::Normal).await;
        let elapsed = started.elapsed();
        let mut driver = driver.unwrap_or_else(|err| panic!("{name} compiles: {err}"));

        let events = session
            .exec(
                &counterspell_judge::sandbox::preflight::probe_exec(&[
                    "cat",
                    "/sys/fs/cgroup/memory.events",
                ]),
                &[],
            )
            .await
            .expect("memory.events is readable in the container");
        let events = String::from_utf8_lossy(&events.stdout).into_owned();
        let peak = session
            .exec(
                &counterspell_judge::sandbox::preflight::probe_exec(&[
                    "cat",
                    "/sys/fs/cgroup/memory.peak",
                ]),
                &[],
            )
            .await
            .expect("memory.peak is readable in the container");
        let peak_bytes: u64 = String::from_utf8_lossy(&peak.stdout)
            .trim()
            .parse()
            .unwrap_or_else(|_| panic!("{name}: memory.peak is an integer, got {:?}", peak.stdout));
        let limit_bytes = u64::from(cpp.mem_mb()) * 1024 * 1024;
        // The driver must also start and answer, so the compile produced a working binary.
        let args = if name == "light" {
            json!(["aabbb"])
        } else {
            json!([[1, 2, 3], [1, 2, -1], [-1, -1, -1]])
        };
        let reply = ask(&mut driver, 0, args).await;
        finish(session).await;

        assert!(
            matches!(reply, Reply::Answer(_)),
            "{name}: the compiled driver answers a call: {reply:?}"
        );
        // Plain includes compile in about 2 s and stay under half the 10 s budget.
        // <bits/stdc++.h> is heavier (about 4 s of cc1plus plus create and start, ~6.7 s
        // cold) and still has to finish inside the language's compile budget.
        let limit = if name == "bits" { budget } else { half_budget };
        assert!(
            elapsed < limit,
            "{name}: create, compile and start took {elapsed:?}, over {limit:?}"
        );
        for line in ["max 0", "oom_kill 0"] {
            assert!(
                events.lines().any(|l| l == line),
                "{name}: expected `{line}` in memory.events, got:\n{events}"
            );
        }
        assert!(
            peak_bytes <= limit_bytes,
            "{name}: memory.peak {peak_bytes} bytes exceeds the {} MB limit",
            cpp.mem_mb()
        );
    }
}

// judge-sandbox T90 phase 2: the warm-up compiles a built-in solution at judge start, so the
// first learner compile finds the compiler's files already read. With SBX_COLD_CACHE_ROOT
// set, the cache is evicted before the warm-up, so this is the post-deploy sequence.
#[tokio::test]
#[ignore = "real daemon: needs SANDBOX_DOCKER_SOCKET and the pinned gcc and temurin images"]
async fn sbx_first_cpp_compile_after_warmup_fits_the_budget() {
    let (dir, catalog) = catalogue();
    let cpp = catalog.get("cpp").expect("cpp is in the catalogue");
    let half_budget = Duration::from_millis(cpp.compile_budget_ms() / 2);

    sbx_support::evict_page_cache();
    let backend = sbx_support::sandbox_backend().await;
    let outcomes = counterspell_judge::sandbox::warmup::warm_compilers(
        &backend,
        &catalog,
        dir.path(),
        Duration::from_secs(60),
        counterspell_judge::sandbox::config::OciRuntime::Runc,
        Duration::from_secs(60),
    )
    .await;
    let warmed: Vec<(&str, bool)> = outcomes.iter().map(|o| (o.lang.as_str(), o.ok)).collect();
    assert_eq!(warmed, [("cpp", true), ("java", true)], "{outcomes:?}");

    let (_, source, sig) = cpp_compile_cases().remove(0);
    let started = std::time::Instant::now();
    let (session, driver) = start_on(&catalog, "cpp", source, sig, Mode::Normal).await;
    let elapsed = started.elapsed();
    driver.unwrap_or_else(|err| panic!("the first compile after warm-up succeeds: {err}"));
    finish(session).await;
    assert!(
        elapsed < half_budget,
        "the first compile after warm-up took {elapsed:?}, over {half_budget:?}"
    );
}
