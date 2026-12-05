# Cold C++ compile: root cause and plan (judge-sandbox T90)

Analysis run, 5 Dec 2026, on branch `cpp-warm-compile`. No product code was changed. A Sonnet session implements the steps in "Implementation steps".

## Summary

The ~110 s first compile after a deploy was not caused by slow disk or a slow container start. The C++ compile does not fit in the 256 MB container limit once the page cache is cold. The compile then thrashes for a long time before it finishes or times out.

- With cgroup v2, a page-cache page is charged to the cgroup that first reads it. On a cold host, the compile container reads about 74 MB of `cc1plus`, `as`, `ld`, libraries and headers, and all of it is charged to its own 256 MB limit.
- The current driver makes `cc1plus` itself peak at about 243 MB of anonymous memory (265 MB max RSS). Anonymous memory plus the charged file pages is more than 256 MB, so the kernel keeps evicting `cc1plus`'s own code pages and reading them back in. It never OOM-kills, because file pages can always be reclaimed.
- When the cache is warm, the file pages are already charged to an earlier, removed cgroup, so only the anonymous memory counts. That is why a retry a few minutes later passed in about 6 s, and why warm compiles take 2.3 to 3 s.
- Most of the memory goes to header parsing. On GCC 14 in C++20 mode, `#include <chrono>` costs 156 MB on its own, because it pulls in `<format>` and the time-zone machinery. The driver uses `<chrono>` and `<thread>` only for a 100 ms deadline and a 1 ms sleep in the stderr reader.
- GCC sizes its garbage collector from host RAM (8 GB), not from the cgroup limit, so it barely collects before 128 MB of heap.

**Decision:** keep `mem_mb = 256`. Remove `<chrono>` and `<thread>` from the driver (use POSIX `pthread`, `clock_gettime` and `nanosleep`). Add `-pipe --param ggc-min-expand=30 --param ggc-min-heapsize=32768` to the C++ compile command. Measured on a cold cache at 256 MB under the sandbox policy, the compile then takes 2.4 s with a 191 to 198 MB cgroup peak (about 117 to 125 MB of it anonymous) and zero `memory.max` events. Before the change it timed out after more than 240 s. Generated code is unchanged (`-O2` stays), so run-time limits and bench baselines are unaffected. Everything ships through the normal Deploy, with no image change and no Ansible role run.

A second, optional phase adds a warm-up compile at judge start, so the first learner compile after a deploy also skips the disk reads.

## Measurement setup

- Local rootless daemon `unix:///run/user/1000/docker.sock`: data root `/home/brighton/.local/share/docker`, containerd `overlayfs` snapshotter, cgroup v2, 12 CPUs, 7.9 GB RAM.
- Image `gcc:14@sha256:a6f425a3…` (GCC 14.4.0, Debian trixie, 2.16 GB). `cc1plus` is 42 MB and `/usr/local/include/c++` is 15 MB.
- The containers copied every control from `ContainerPolicy::for_language`: `--network none --read-only`, `/box` tmpfs 64m exec, `/tmp` tmpfs 16m noexec, shm 16m, `--user 65534:65534`, `--cap-drop ALL`, `no-new-privileges`, `--memory = --memory-swap`, `--cpus 1`, `--pids-limit 64`, ulimits nofile 64, fsize 16 MiB, core 0, `--cgroupns private`, and the fixed env. The run files went in through `tar -x` over exec, as in production.
- Metrics read inside the container: wall time around `g++`; `cc1plus` max RSS from `getrusage(RUSAGE_CHILDREN)` through `python3`, because the image has no `/usr/bin/time`; and cgroup `memory.peak`, `memory.stat` (`file`, `pgmajfault`, `workingset_refault_file`) and `memory.events` (`max`, `oom_kill`).
- Cold cache: `posix_fadvise(POSIX_FADV_DONTNEED)` over every file under the rootless data root. It evicted 75,348 of 83,873 files; the other 8,525 are unreadable subuid-owned files that are not on the compiler's path. No daemon restart, no sudo, and no `docker rmi`. The image was never absent, so pull time was not measured; production pre-pulls it (see "Production path").
- Test solutions:
  - **light**: the `bead-run` C++ fixture.
  - **heavy**: the `ring-width` fixture before commit `3204f2de` (`<map>`, `<set>`, `<deque>`), which used to be OOM-killed.
  - **bits**: heavy plus `#include <bits/stdc++.h>`.
- Scratch scripts lived in `~/cppbench` and were deleted afterwards. "Measure before and after" below describes them so they can be rebuilt.

## Measurements

### Where the time goes, current driver and flags (`-O2 -std=c++20 -pthread`)

| Phase | Value |
|---|---|
| Container create + start under policy | 0.2–0.5 s |
| Extract run files (tar over exec) | 0.07–0.10 s |
| Link only (`g++ -o main d.o`) | 0.06 s, 20 MB RSS |
| `-fsyntax-only` (parse driver + headers) | 1.24 s, 205 MB RSS |
| Full `-O2` compile, warm, 1024 MB limit | 2.5 s, 264 MB RSS |
| Preprocessed driver (`-E`) | 112,020 lines, 2.98 MB (2.95 MB of it from the headers) |
| **Cold, 512 MB limit** | **2.6 s**, cgroup peak 303 MB (74 MB of it file pages), 61 major faults, 0 `max` events |
| **Cold, 256 MB limit** | **timed out at 240 s** (an earlier attempt went past 300 s). 493,245 `memory.max` events, 22.4 M file refaults, 33,335 major faults, no OOM kill |
| Warm, 256 MB limit, light | 2.6 s (file pages charged to an earlier cgroup) |
| Warm, 256 MB limit, heavy | OOM-killed (`oom_kill 1`); 287 MB RSS when measured at 1024 MB |

Container start, file reads and linking add up to less than 1 s. All the lost time is memory-limit thrash. Locally the disk is fast, so the thrash ran until the 240 s timeout. On the VPS it happened to finish in about 110 s, well over the 10 s `compile_budget_ms`, so the learner saw "Compile error".

### Header cost (each line is `#include <h>` plus an empty `main`, `-O2 -std=c++20`, max RSS)

| Header | MB | Header | MB |
|---|---|---|---|
| (empty file) | 29 | `<string>` | 66 |
| `<optional>` | 39 | `<iostream>` | 76 |
| `<variant>` | 40 | `<sstream>` | 77 |
| `<atomic>` | 42 | `<fstream>` | 79 |
| `<algorithm>` | 55 | `<thread>` | 90 |
| `<vector>` | 55 | **`<chrono>`** | **156** |
| `<cmath>` | 56 | | |
| **Full driver set, C++20** | **189** | Full driver set, C++17 | 105 |
| Minimal set (no streams, chrono or thread) | 98 | | |

### Options

Light, heavy and bits are the solutions defined under "Measurement setup". Peak is the cgroup `memory.peak`; RSS is `cc1plus` max RSS. Rows are warm at a 1024 MB limit unless they say "cold". `G2` = `--param ggc-min-expand=30 --param ggc-min-heapsize=32768`; `G` = `--param ggc-min-expand=10 --param ggc-min-heapsize=16384`.

| Option | Light: time, RSS / peak | Heavy: time, RSS / peak | Cold at 256 MB | Verdict |
|---|---|---|---|---|
| Current (`-O2`) | 2.5 s, 264 / 277 | 2.6 s, 287 / 263 | thrash, >240 s | the bug |
| `-pipe` only | 2.3 s, 265 / 243 | — | — | no memory gain; removes the `.s` temp file from the 16 MB `/tmp` tmpfs |
| `-O1 -pipe` | 2.0 s, 255 / 235 | — | — | almost no memory gain; changes generated code. Rejected |
| `-O2 -pipe G2` | 2.8 s, 199 / 177 | 3.1 s, 210 / 187 | not tried alone | helps, not enough alone |
| `-O2 -pipe G` | 3.7 s, 176 / 153 | 3.9 s, 189 / 167 | not tried alone | helps, slower |
| PCH of the driver headers (84 MB `.gch`) | 1.6 s, 228 (2.7 s, 181 with G) | 2.2 s, 259 | not tried | no memory gain, adds an 84 MB file read on a cold cache, needs a derived image (digest pin, publish job, Renovate). Rejected |
| **Lean driver (no `<chrono>`/`<thread>`) `-O2 -pipe`** | 1.8 s, 191 / 170 | 2.0 s, 212 / 189 | — | big gain |
| **Lean driver `-O2 -pipe G2` (chosen)** | 2.1 s, 149 / 127 | 2.3 s, 156 / 133 | **light 2.4 s, peak 191; heavy 2.4 s, peak 198; 0 `max` events** | fits with about 58 MB to spare on a cold cache |
| Lean driver `-O2 -pipe G` | 2.5 s, 129 / 107 | 2.9 s, 139 / 116 | — | about 20 MB less, 0.4–0.6 s slower. Fallback if G2 margins prove thin on the VPS |
| `ulimit -v 400 MB` on the compile | no effect at that value | — | bits still thrashed | a lower value would be fragile. Rejected |
| Warm-up compile at judge start | first compile is warm: ~1.8–2.1 s | — | the warm-up itself is the cold compile | Phase 2, optional |
| Separate first-compile budget | — | — | thrash takes minutes | hides the bug. Rejected |
| Persistent warm compiler | — | — | — | needs a long-lived shared container or a service across runs; breaks one fresh container per run. Rejected |
| Slimmer image (for example a trixie-slim with g++) | not measured | — | — | does not change `cc1plus` memory, and the cold file set is only about 74 MB. It would need a custom image plus a sandbox role run. Not worth it now |
| Raise `mem_mb` | current driver needs about 304 MB cold (512 MB limit peak was 303) | — | — | not needed after the lean driver |

`<bits/stdc++.h>` stays out of reach at 256 MB whatever the flags. With the lean driver and G2 it uses 3.8 s, 284 MB RSS warm and a 329 MB cold peak. With G it is 250 MB RSS, which is still too much. Cold at 256 MB it thrashes until the budget runs out. It is OOM-killed or thrashes today as well, so the plan does not make it worse. Decision D1 below covers it.

## Decision

1. **Lean driver.** Remove `#include <chrono>` and `#include <thread>` from `languages/drivers/cpp/driver.cpp`, and add `<pthread.h>` and `<time.h>`. Only `CapturedErr` changes:
   - `std::thread worker_` becomes `pthread_t worker_{}`, started with `pthread_create` through a static `drain_entry(void*)` trampoline. A start failure follows the existing `catch (...)` path, which restores stderr and closes the fds.
   - `std::chrono::steady_clock` becomes a `static long long monotonic_ms()` built on `clock_gettime(CLOCK_MONOTONIC)`. `close_deadline` becomes `std::optional<long long>`.
   - `std::this_thread::sleep_for(1ms)` becomes `nanosleep` with `timespec{0, 1000000}`.
   - `worker_.joinable()` / `join()` becomes `pthread_join(worker_, nullptr)`. It is guarded by `active_`, which is already checked at the top of `finish()`.
   - Keep `<atomic>` (it costs 13 MB over an empty file) and everything else, so solution code that relies on the driver's other includes still compiles.
   - This exact change was prototyped and compiled, and all the numbers above come from it.
2. **Compile flags.** In `languages/languages.toml` `[cpp]`, set `compile = ["g++", "-O2", "-std=c++20", "-pthread", "-pipe", "--param", "ggc-min-expand=30", "--param", "ggc-min-heapsize=32768", "-o", "/box/main", "driver.cpp"]`. The GC params affect only the compiler's own heap, never the generated code. `-pipe` keeps the assembler input out of `/tmp`, which matters because `/tmp` is a 16 MB tmpfs charged to the same cgroup.
3. **Keep `mem_mb = 256` and `compile_budget_ms = 10000`.** The measured cold peak is 191 to 198 MB, so raising memory is not justified.
4. **Phase 2 (recommended, separate commit): warm-up compile at judge start.** After `preflight` is spawned and before `serve` starts claiming, compile a built-in trivial solution once for each enabled language that has a compile step (cpp, java). Use the normal `Session` path and policy, with worker label `warmup`. Bound it to 60 s per language, log the duration, and never let a failure stop the judge. It moves the cold disk reads off the learner's first compile and finds a broken toolchain or missing image before a learner does. It is not needed for correctness after steps 1 to 2.

**D1, open for Brighton (product):** solutions that include `<bits/stdc++.h>` cannot compile at 256 MB in C++20 mode. Options:
- **(a) default, the cheapest:** keep 256 MB and say in the C++ environment notes that `<bits/stdc++.h>` is not supported and solutions should include the headers they use.
- **(b)** raise `[cpp] mem_mb` to 384. The measured cold peak for bits is 329 MB, so 384 leaves about 55 MB to spare. This raises memory for every C++ run, including the run phase.

The plan implements (a). Logged for Brighton.

## Implementation steps (Sonnet)

Strict TDD; one commit per step as `judge-sandbox T90: <summary>`, staging files by path. Run the gate in `.kiro/steering/tdd-and-quality.md` (`CARGO_BUILD_JOBS=4`, `--workspace --all-targets --all-features --locked`).

### Step 1: compile flags (`languages/languages.toml`)
- Red: in `crates/judge/tests/model_languages.rs`, add `cpp_compile_bounds_the_compiler_heap_and_skips_temp_files`. Load the real `languages/languages.toml` through `LanguageCatalog` and assert that the cpp `compile()` argv equals the exact literal vector from Decision 2, so `-O2` and `-std=c++20` are still checked. Add a second test, `cpp_keeps_the_256_mb_limit_and_10_s_compile_budget`, that asserts `mem_mb() == 256` and `compile_budget_ms() == 10000`. These are guards against a quiet memory rise, tied to Brighton's efficiency decision.
- Green: edit the `[cpp] compile` line.
- Check whether any existing test or doc pins the old cpp argv (`rg -n '"-pthread", "-o"' crates docs languages`) and update it with a `test-change:` marker that names the requirement (for example `// test-change: IDE-1`), as `tdd-and-quality.md` requires.

### Step 2: lean driver (`languages/drivers/cpp/driver.cpp`)
- Red: add a unit test in `crates/judge/tests/model_drivers.rs` (or the existing C++ driver static test, if there is one), `cpp_driver_does_not_include_chrono_or_thread`. Read the driver file and assert it has no `#include <chrono>`, `#include <thread>` or `#include <bits/stdc++.h>`. These are the measured memory hogs: 156 MB and 90 MB alone.
- Green: apply the `CapturedErr` changes in Decision 1. Keep the stderr cap, the truncation marker, the 100 ms close deadline and the poll/write loop exactly as they are.
- Behaviour regression (real daemon): run the existing C++ sbx suites, which already cover stderr capture, the fd1/fd2 hostile cases, the deadlines and agreement with Python:
  - `cargo test -p counterspell-judge --all-features --test sbx_stretch_languages -- --ignored`
  - `cargo test -p counterspell-judge --all-features --test sbx_driver_hostile -- --ignored`
  - `--test sbx_functional`, if it has cpp cases
- Full catalogue gate: run `sbx_pack_props` for every pack in all four languages (the T4.4 gate, 205 of 205). This proves no `known_correct.cpp` fixture depended on `<chrono>` or `<thread>` coming in through the driver. A grep found none.

### Step 3: sbx test, compile fits the limit with no reclaim (`crates/judge/tests/sbx_stretch_languages.rs`)
- Add `sbx_cpp_compile_fits_256_mb_without_reclaim_and_within_half_the_budget`. Through `sbx_support::start_on`, using the real `languages.toml`, the real policy and the rootless daemon, compile the light fixture and the heavy fixture (the pre-`3204f2de` ring-width body with `<map>`, `<set>` and `<deque>`, stored under `crates/judge/tests/fixtures/cpp/heavy_stl.cpp`).
  - Assert that the driver starts.
  - Assert that the compile wall time, measured around session preparation, is under 5,000 ms, half of `compile_budget_ms`.
- Optional cold variant, gated on `SBX_COLD_CACHE_ROOT` (for example `~/.local/share/docker`): before each compile, the test runs `posix_fadvise(DONTNEED)` over every regular file under that root that it can open read-only. Use `libc` if it is already a dev-dependency; otherwise add a tiny helper in `sbx_support` that shells out to `python3`. Skip the eviction silently when the variable is unset. The variable gates only the eviction; the test still runs.
- If the session API can run one more exec after compile (preflight's `collect_probe_outputs` shows how), also read `/sys/fs/cgroup/memory.events` and assert `max 0` and `oom_kill 0`. This is the direct proof that there was no thrash. If the API cannot, record that in `docs/kiro-log/judge-sandbox-blockers.md` and keep the time assertion.
- Mark it `#[ignore]` like every other `sbx_` test. It counts only when run on the rootless daemon.

### Step 4 (Phase 2, optional): warm-up compile at judge start
- New module `crates/judge/src/sandbox/warmup.rs`. `pub async fn warm_compilers<B: Backend>(backend: &B, catalog: &LanguageCatalog, run_cap, runtime) -> Vec<WarmupOutcome>`. For each enabled language with `ExecSpec::compile(lang).is_some()`, it:
  - builds a `SessionSpec` with worker `"warmup"`, labelled like preflight so the sweeper reaps it;
  - uploads the driver plus a built-in minimal solution (for cpp, `JSONValue counterspell_call(const std::vector<JSONValue>&) { return to_json(0LL); }`; for java, the equivalent);
  - runs only the compile step, with a 60 s timeout, and closes the session on every path.
  - It returns `{lang, elapsed, ok}` and never returns an error to the caller.
- Wire it into `crates/judge/src/main.rs` `sandbox_executor` after the preflight spawns. Await it (bounded) before returning the executor, so `serve` starts claiming only after it. Log at `info` (lang, ms) and at `warn` on failure.
- Do not add the warm-up to the executor gate. A failing warm-up must not block Python and JavaScript.
- Tests with `testkit::FakeBackend`:
  - `warmup_compiles_only_languages_with_a_compile_step` (python and javascript get no exec; cpp gets one compile exec with the exact catalogue argv);
  - `warmup_failure_is_reported_not_fatal`;
  - `warmup_closes_its_container_on_timeout`.
- sbx test: `sbx_first_cpp_compile_after_warmup_fits_the_budget` runs `warm_compilers` and then one real light compile, and asserts it took under 5 s.
- End the change with a short Rust lesson for Brighton (see `rust-teaching.md`).

### Step 5: docs
- In the C++ environment page or docs, list the headers the driver provides. Say that `<bits/stdc++.h>` is not supported at the 256 MB limit and that solutions should include what they use (D1 option a).
- Add a short note in `languages/README` (or wherever the cpp block is documented) explaining the GCC params and the cgroup page-cache reason, so nobody "tidies" them away.

## Measure before and after

1. Environment: the block in the task prompt, with `DOCKER_HOST` set to the rootless socket.
2. Rebuild the scratch harness in `~/cppbench`:
   - `run.sh <name> <dir> <mem_mb> <g++ args>` runs a container with every control listed under "Measurement setup", plus `--cgroupns private` and `sleep 900`, and copies files in with `tar --no-overwrite-dir -x` over exec. Inside the container, `timeout 240 python3 -c '…getrusage(RUSAGE_CHILDREN).ru_maxrss…' g++ …` reports the time and `cc1plus` max RSS. It then prints `memory.peak`, `memory.stat` (`file`, `pgmajfault`, `workingset_refault_file`) and `memory.events` (`max`, `oom_kill`), and removes the container.
   - `evict.py` walks `~/.local/share/docker` and calls `os.posix_fadvise(fd, 0, 0, POSIX_FADV_DONTNEED)` on every file it can open.
3. Before: `python3 evict.py; ./run.sh c256 light 256 -O2 -std=c++20 -pthread -o /box/main` shows a timeout and a very large `max` count.
4. After: `python3 evict.py; ./run.sh c256 light 256 -O2 -std=c++20 -pthread -pipe --param ggc-min-expand=30 --param ggc-min-heapsize=32768 -o /box/main` with the new driver should show about 2.4 s, a peak under 200 MB and `max 0`. Repeat for heavy.
5. Then the sbx tests in steps 3 and 4.
6. Delete `~/cppbench` afterwards.
7. On the VPS after deploy: the first C++ submission should compile in a few seconds. If Phase 2 shipped, the judge logs show the warm-up duration; it is the true cold number on the VPS disk.

## Production path and rollout

- The judge image copies `languages/` (`Dockerfile`, judge-runtime stage `COPY languages/ ./languages/`). `LANGUAGES_FILE` defaults to `languages/languages.toml` inside the image, and `deploy/vps/compose.prod.yml` does not override it. The driver and the compile flags therefore ship with the judge image through the normal Deploy: Publish images, then `deploy.yml`, then `counterspell-deploy`, which runs `judge preflight` and restarts the stack.
- The sandbox images are pre-pulled by digest by the sandbox role (`deploy/vps/prepull.sh`, reading `/usr/local/share/counterspell/languages.toml`). Deploy does not pull them, and the judge never pulls at run time. **This plan does not change the gcc digest, so no sandbox role run is needed.** The host copy of `languages.toml` that prepull reads will then differ from the image copy only in the compile line, which prepull ignores. Refresh it at the next routine sandbox role run; that is a human task.
- The cold-cache problem comes back whenever the page cache is evicted (a deploy pulling new images, or Evorayn memory pressure). Steps 1 and 2 cover every cold compile, not only the first after a deploy. Phase 2 only smooths the first one.
- Rollback: redeploy the previous release. There are no data or schema changes.

## Risks

- **Driver behaviour change in the stderr reader.** The `pthread` and `clock_gettime` port must keep the same semantics. Mitigation: the existing sbx hostile and stderr suites, plus the 205-pack four-language gate, run before merge.
- **Margin on the VPS.** Local cold peak is 191 to 198 MB against 256 MB. The VPS has a different kernel and possibly more readahead, which charges more file pages. If the Phase 2 warm-up log or the sbx `memory.events` check shows `max > 0`, switch from G2 to G (`ggc-min-expand=10`, `ggc-min-heapsize=16384`), which is about 20 MB lower and 0.5 s slower, before raising memory.
- **Learner code that relied on the driver bringing in `<chrono>` or `<thread>`** stops compiling until it adds the include. That is the standard C++ rule; mention it in the environment notes.
- **`<bits/stdc++.h>` and similar heavy-header solutions** still fail at 256 MB, as today. They now fail by timing out at 10 s, which shows as a compile error. Decision D1 is Brighton's.
- **Compile time:** about 2.1 to 2.4 s with the chosen settings, against 2.3 to 2.5 s today. Warm compiles get slightly faster or stay the same.
- **No isolation control changes.** Memory, CPU, PIDs, tmpfs sizes, read-only root, user, capabilities and seccomp all stay exactly as `ContainerPolicy::for_language` builds them.

## Human tasks for Brighton
- D1 is decided: Brighton chose (b) on 5 Dec 2026 (t308u) and raised `[cpp] mem_mb` to 384 so `<bits/stdc++.h>` is supported. See "Results at 384 MB" below.
- At the next routine sandbox role run, refresh `/usr/local/share/counterspell/languages.toml` on the VPS. It is not required for the driver or flag changes, but it should pick up `mem_mb = 384` for prepull documentation consistency. The judge image carries its own copy of `languages.toml`, so the Deploy of this change is what raises the production compile limit.

## Results

Implemented 5 Dec 2026 on branch `cpp-warm-compile` by a Sonnet session (commits `judge-sandbox T90: ...`). Measured with the "Measure before and after" procedure: a rebuilt `~/cppbench` harness, the rootless daemon, the page cache dropped with `posix_fadvise(DONTNEED)` over all 75,348 readable files under the daemon data root (cold runs), every sandbox policy control, 256 MB limit (`--memory = --memory-swap`). Light is the `bead-run` C++ fixture; heavy is the `ring-width` fixture before `3204f2de` (`<map>`, `<set>`, `<deque>`). The cc1plus figure is `getrusage(RUSAGE_CHILDREN)` max RSS, so it is not available when the compile was killed by the 240 s timeout. `max` is the `memory.events` count of times the cgroup hit `memory.max`.

### Before (current driver, `-O2 -std=c++20 -pthread`)

| Case | Result | Wall | cc1plus max RSS | cgroup `memory.peak` | `memory.events` `max` / `oom_kill` | Other |
|---|---|---|---|---|---|---|
| Cold, light | timed out | 243 s (the 240 s harness timeout) | n/a | 256 MB (the limit) | 548,955 / 0 | 25.2 M file refaults, 37,929 major faults |
| Warm, light | ok | 2.53 s | 262 MB | 256 MB (the limit) | 176 / 0 | 99 major faults |
| Cold, heavy | timed out | 240 s | n/a | 256 MB (the limit) | 488,260 / 0 | 22.6 M file refaults, 35,331 major faults |
| Warm, heavy | compile failed: `cc1plus` killed | 27.7 s | 268 MB | 256 MB (the limit) | 63,854 / 1 | OOM kill |

### After (lean driver, `-O2 -std=c++20 -pthread -pipe --param ggc-min-expand=30 --param ggc-min-heapsize=32768`)

| Case | Result | Wall | cc1plus max RSS | cgroup `memory.peak` | `memory.events` `max` / `oom_kill` | Other |
|---|---|---|---|---|---|---|
| Cold, light | ok | 2.18 s | 150 MB | 200 MB (about 74 MB of it file pages) | 0 / 0 | 58 major faults, 0 refaults |
| Warm, light | ok | 2.05 s | 150 MB | 134 MB | 0 / 0 | 0 major faults |
| Cold, heavy | ok | 2.33 s | 157 MB | 208 MB (about 74 MB of it file pages) | 0 / 0 | 60 major faults, 0 refaults |
| Warm, heavy | ok | 2.27 s | 157 MB | 140 MB | 0 / 0 | 0 major faults |

The cold compile went from a timeout of more than 240 s to about 2.2 to 2.3 s, with 48 to 56 MB of headroom under the 256 MB limit. These match the plan's prediction (about 2.4 s, peak under 200 MB, `max 0`); the heavy cold peak is 208 MB against the predicted 198 MB.

### Tests

- Red first, then green: `cpp_compile_bounds_the_compiler_heap_and_skips_temp_files`, `cpp_keeps_the_256_mb_limit_and_10_s_compile_budget`, `cpp_driver_does_not_include_chrono_thread_or_bits`, and the `model_warmup` tests (`warmup_compiles_only_languages_with_a_compile_step`, `warmup_failure_is_reported_not_fatal`, `warmup_survives_an_infrastructure_fault`, `warmup_closes_its_container_on_timeout`, `a_language_without_a_warmup_source_is_left_alone`).
- `sbx_cpp_compile_fits_256_mb_without_reclaim_and_within_half_the_budget` fails against the old driver and flags (10.05 s for create, compile and start, over the 5 s bound) and passes against the new ones, with `SBX_COLD_CACHE_ROOT` evicting the cache before each compile. `sbx_first_cpp_compile_after_warmup_fits_the_budget` passes. Both read `memory.events` and need `max 0` and `oom_kill 0`.
- The plan's step 2 behaviour regression: every `sbx_` suite in `counterspell-judge` was run on the rootless daemon, including `sbx_stretch_languages` and the C++ cases of `sbx_driver_hostile` (all pass). The five-pack four-language gate (`alloc-rite`, `ring-width`, `rune-dial`, `bead-run`, `lock-order`; python, javascript, java, cpp) passed 20 of 20. The 205-pack gate was not run here.
- Known unrelated failures: three JavaScript tests in `sbx_driver_hostile` (`sbx_js_fd1_flood_is_never_accepted`, `sbx_js_fd1_verdict_document_is_never_accepted`, `sbx_js_fd1_wrong_call_id_is_never_accepted`) get `Accepted`. The JavaScript driver has swallowed `fs.writeSync(1, ...)` since commit `2c1c5646` (#77), so a forged line never reaches the worker and the correct return value is accepted. Nothing in this change touches the JavaScript driver or the worker's comparison; the tests need updating to the driver's behaviour in a separate task.

### Results at 384 MB (D1, 5 Dec 2026)

Brighton chose option (b): `[cpp] mem_mb = 384`. The lean driver and compiler flags are unchanged. Measured with the same harness and policy as above, limit 384 MB (`--memory = --memory-swap`), page cache dropped with `posix_fadvise(DONTNEED)` for cold runs (82,854 of 83,886 readable files). Light is the `bead-run` fixture (plain includes). Bits is that heavy `ring-width` fixture plus `#include <bits/stdc++.h>`.

| Case | Result | Wall | cc1plus max RSS | cgroup `memory.peak` | `memory.events` `max` / `oom_kill` |
|---|---|---|---|---|---|
| Cold, light | ok | 2.31 s | 150 MB | 188 MB | 0 / 0 |
| Warm, light | ok | 2.01 s | 150 MB | 129 MB | 0 / 0 |
| Cold, bits (`<bits/stdc++.h>`) | ok | 4.04 s | 284 MB | 326 MB | 0 / 0 |
| Warm, bits (`<bits/stdc++.h>`) | ok | 3.88 s | 284 MB | 263 MB | 0 / 0 |

The bits cold peak is 326 MB, about 58 MB under the 384 MB limit, in line with the plan's 329 MB figure. The compile stays inside the 10 s budget (and inside half of it). `<bits/stdc++.h>` is documented as supported.

### Notes for the next session

- The Phase 2 warm-up logs `compiler warm-up finished` with `lang` and `ms` at `info`. On the VPS the first value is the true cold number on that disk. If the warm-up or a real compile shows `max > 0` there, switch from `ggc-min-expand=30 --param ggc-min-heapsize=32768` to `10` and `16384` as described under Risks.
- Running the sbx pack gate needs `COUNTERSPELL_PACKS_PRIVATE_ROOT` to point at a private checkout that contains those packs (`~/code/counterspell-packs-private` did not; `~/cs-private-work` and the sibling `../counterspell-packs-private` did). `familiar_proof` needs an absolute `LANGUAGES_FILE`.
