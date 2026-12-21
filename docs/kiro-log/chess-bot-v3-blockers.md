# chess-bot-v3 gate blockers (2 Dec 2026)

## Gate fix run
Only the e2e step failed (4 tests). Check, lint, vitest, build, fmt, clippy and cargo-test passed.

| Test | Cause | Resolution |
|---|---|---|
| a11y: back link at least 24px | Footer links on `/break/bot` were inline text, 19.5px tall (WCAG 2.5.8). Real defect. | Fixed in code: `.bot-footer a` is `inline-flex` with `min-height: 24px`. |
| landing: title screen static HTML | Test expected the old headline "Learn why your code breaks." | Test updated to the approved headline "Don't Just Fix the Code. Understand the Mistake." (`copy.ts`, pinned by `copy.test.ts`). Marked `test-change: R21`. |
| landing: first Tab stop is ENTER | Test looked for accessible name "Enter, go to sign in". The approved ENTER link is named by its visible text, "ENTER Press to begin" (`Hero.test.ts`). | Locator updated. Marked `test-change: R21`. |
| landing: CTA keyboard and focus ring | Test expected "Start practising" and "Log in". The CTA is "Start Your First Challenge" (`copy.ts`, `copy.test.ts`). `SignUpCta.svelte` says sign-in lives at ENTER, so no separate log-in link exists by design. | Test updated to the current CTA; the log-in check is removed. Marked `test-change: R21`. |

## For Brighton to decide
1. **Headline and CTA copy.** `landing-steel-night` requirements and design still name "Learn why your code breaks." and "Start practising" / "Log in". The 22 Nov copy commit (89054cde) and the 15 Nov title-screen change moved the copy in code. The e2e spec now follows the code. If the spec wording is what you want, the copy in `web/src/lib/landing/copy.ts` and `SignUpCta.svelte` must change, and `copy.test.ts` and `page.landing.test.js` need updating too.
2. **Log-in link on the landing page.** The spec asks for one in the keyboard path. The title-screen design removed it, and sign-in is only the ENTER link. Confirm the removal, or ask for a link back.

## Environment notes
- Another workflow in `counterspell-wt-workspace-v3` held port 5198 while I reran e2e. I waited for its Playwright process to exit before running. I did not kill anything.
- The Playwright web server needs `cargo` on PATH and `DATABASE_URL` from `~/.config/counterspell/dev-test.env`. I sourced that file for the run and did not print it.
- The e2e suite runs against `web/build`, so the static build was rebuilt before the back-link test passed.

## Not committed
- `.kiro/specs/workspace-performance-costume/baseline-latest.json` and the untracked `docs/kiro-log/*.log` files belong to other runs. They are left unstaged.

## Full gate run (2 Dec 2026, gate 109fdc85): cargo-test failure
Summary: check, lint, vitest, build, fmt, clippy and e2e passed. `cargo test` failed in `counterspell-mcp --lib`:
`tools::tests::explain_verdict_uses_the_authored_known_ghost_for_a_matching_wrong_answer`, left `Null`, right `"same-index"`.

Root cause: environment, not code. This shell sets `CARGO_TARGET_DIR=/home/brighton/cs-target/shared`, a target directory shared by every worktree. The panic points at `tools.rs:864` with an assertion on `"same-index"`. That assertion is not in this checkout's `crates/mcp/src/tools.rs`, where the test asserts `discard-negative-target` (line 873). The same `same-index` text exists in the `Counterspell`, `counterspell-wt-deploy-ops` and `counterspell-wt-workspace-v3` checkouts. So the test binary came from another worktree's build. This breaks the one-tree rule in `disk-and-builds` (never set `CARGO_TARGET_DIR`). The private pack (`~/code/counterspell-packs-private`, commit 1069a95) still ships the `discard-negative-target` ghost, so the test's expectation matches current data.

Not changed: no test or code edit. The test already carries `test-change: MCP-1` from commit de3cc4ac and matches the rotated private pack.

Next step (not run): with no other agent using the shared directory, rerun from this checkout with its own `./target`:
`env -u CARGO_TARGET_DIR cargo test --workspace --all-targets --all-features --locked` (plus the fmt and clippy gate commands). The gate stops at the first failing test binary, so later crates in `cargo test` were not reached. The rerun must confirm them too.

Blocked: at the time of this run, PID 196628 (`kiro-cli`, `dashboard-grimoire-v3`, running 47 min) was active. Its shared target directory is the one that broke this run. The `disk-and-builds` rule says to stop while another agent runs, so no cargo build was started here. Brighton should confirm that agent is idle before the rerun.
