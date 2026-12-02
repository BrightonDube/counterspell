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
