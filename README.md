# Counterspell

[![CI](https://github.com/BrightonDube/counterspell/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/BrightonDube/counterspell/actions/workflows/ci.yml?query=branch%3Amain)
[![Security](https://github.com/BrightonDube/counterspell/actions/workflows/security.yml/badge.svg?branch=main)](https://github.com/BrightonDube/counterspell/actions/workflows/security.yml?query=branch%3Amain)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/BrightonDube/counterspell/badge)](https://scorecard.dev/viewer/?uri=github.com/BrightonDube/counterspell)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Counterspell is a horror-themed coding practice platform. You solve original problems in a browser IDE, and a
trusted judge runs your code in a locked-down sandbox and streams the result of each test. When a submission
fails, Counterspell hunts for an input that breaks it and shrinks it to a **minimized counterexample**, the
"ghost input". That is the smallest failing input it found within a time budget, not a proven minimum. A Bug
Autopsy card and graded hints then explain the bug.

Production: <https://counterspel.online>

## Features

- **IDE.** A Monaco editor with Run (sample tests) and Submit (hidden tests). Per-test results stream live over
  Server-Sent Events, and a ghost input can be re-run against your code and the reference.
- **Languages.** Python, JavaScript, Java and C++. Each one is a block in `languages/languages.toml`, with an image
  pinned by digest and a small driver in `languages/drivers/`.
- **Ghost engine.** Seeded input generation against a trusted reference solution, then shrinking. Every accepted
  shrink step is recorded, and the ghost card replays them.
- **Efficiency Familiar.** A jack-o'-lantern whose mood comes only from measured facts: correctness, and observed
  scaling against the reference complexity with a confidence level. See
  [docs/efficiency-familiar.md](docs/efficiency-familiar.md).
- **Hints.** An authored four-rung ladder, AI hints and the Familiar's speech bubble. AI text is labelled and
  cannot change a verdict or a mood. AI stays off unless a provider is configured.
- **Accounts.** GitHub and Google sign-in, passkeys, an optional TOTP second factor, sign-out on all devices,
  account deletion and a demo account. Email sign-in is retired; only the demo account has a password. Accounts
  are never linked by matching email. A signed-in user links a provider from settings.
- **Dashboard.** Solved counts, streak, weak concepts, recent submissions and an FSRS spaced-review queue.
- **Break room.** A daily chess puzzle and a chess bot.
- **Catalogue.** Original problem packs grouped into tracks and concepts.
- **MCP server.** `counterspell-mcp` gives Kiro the same engine and sandbox. See [MCP server](#mcp-server).

## How a run works

1. The browser sends `POST /api/runs`. The server checks the session, the rate limits and queued-job cap, the
   source size, that the source is plain text, and that it parses as the chosen language (tree-sitter). It then
   saves the submission and its job in one transaction. An `Idempotency-Key` makes a retry return the same run.
2. The judge claims the job from Postgres with `FOR UPDATE SKIP LOCKED` and a renewable lease. Every write it makes
   is fenced by job, owner and attempt, so a worker that lost its lease cannot write a result.
3. The judge runs the code in a sandbox container. It sends one test input at a time, times each test with its own
   clock, kills the container from outside on a deadline, and compares each answer itself.
4. Each public event is a row in `run_events` with a gap-free sequence number. `GET /api/runs/{id}/events` streams
   them as SSE, and a reconnect with `Last-Event-ID` resumes where it stopped.
5. A failed submit starts a ghost hunt. A passing submit can be timed for the Familiar.
6. If the sandbox itself fails, the run ends as an internal error, never as the user's wrong answer.

Details are in [deploy/run-lifecycle.md](deploy/run-lifecycle.md) and [docs/system-design.md](docs/system-design.md).

## Security boundaries

- The web server never touches Docker.
- Sandboxes run on a separate rootless Docker daemon that is used for nothing else. The judge mounts only that
  daemon's socket, and it refuses to start against a rootful daemon.
- Each container has no network, a read-only root filesystem, a non-root user, all capabilities dropped,
  `no-new-privileges`, the default seccomp profile, and limits on CPU, memory, processes, wall time and output.
- The judge owns the tests, the expected outputs, the comparator, the deadlines and the verdict. User code only
  reads inputs and prints raw answers. Output that looks like a verdict is just an answer to compare.
- Hidden tests, expected outputs and reference solutions never reach the browser. Program output is shown as
  plain text.

See [SECURITY.md](SECURITY.md), [deploy/rootless-sandbox-daemon.md](deploy/rootless-sandbox-daemon.md) and
[deploy/sandbox-verification.md](deploy/sandbox-verification.md).

## Repository layout

| Path | Contents |
|---|---|
| `crates/server/` | `counterspell-server`: Axum API, auth, SSE and the static web app |
| `crates/judge/` | `counterspell-judge`: trusted worker, queue claimer, sandbox runner, comparator and verdicts |
| `crates/engine/` | `counterspell-engine`: ghost generation, comparison and shrinking |
| `crates/grimoire/` | `counterspell-grimoire`: pack format and the `validate` command |
| `crates/catalogue-cli/` | `counterspell-catalogue`: operator binary that imports and publishes packs |
| `crates/mcp/` | `counterspell-mcp`: rmcp stdio server for Kiro |
| `crates/common/` | `counterspell-common`: shared ids, requests and run events |
| `crates/testserver/` | test-only fixture (real Axum with a scripted judge) for browser checks; never shipped |
| `web/` | SvelteKit 5 static app: Bits UI, Tailwind 4, GSAP and Monaco |
| `languages/` | `languages.toml`, the language drivers and the driver protocol |
| `packs/` | public parts of the problem packs |
| `migrations/` | SQLx migrations |
| `deploy/` | sandbox daemon, auth, hints and run-lifecycle notes, plus `deploy/vps/` for the host |
| `infra/` | Ansible and Terraform for the host |
| `docs/` | product brief, requirements, system design, palette and runbooks |
| `.kiro/` | Kiro steering, specs, hooks, agents and MCP settings |

Postgres holds all data, the job queue and the run events. Valkey holds caches and counters such as rate limits.
It is not a queue or an event bus.

## Local development

You need a current stable Rust toolchain, Node 22 and Docker. Run `scripts/install-git-hooks.sh` once. It points
git at `scripts/git-hooks`, so every commit gets a secret scan and every push runs the full gate.

Rust gate:

```bash
cargo fmt --all -- --check
cargo clippy --workspace --all-targets --all-features --locked -- -D warnings
cargo test --workspace --all-targets --all-features --locked
```

Web gate:

```bash
cd web
npm ci
npm run check
npm run lint
npm run format:check
npm run test
npm run build
```

`npm run e2e` runs the Playwright tests in `web/e2e/`.

Run the server after building the web app. It needs Postgres and Valkey:

```bash
export DATABASE_URL=postgres://postgres:<throwaway>@127.0.0.1:5432/postgres
export VALKEY_URL=redis://127.0.0.1:6379
cargo run -p counterspell-server
curl http://localhost:8080/api/health
```

The server reads its settings from the process environment only. `HOST` defaults to `0.0.0.0`, `PORT` to `8080`,
`STATIC_DIR` to `web/build` and `LANGUAGES_FILE` to `languages/languages.toml`.
[deploy/auth-setup.md](deploy/auth-setup.md) lists the OAuth callback URLs and the demo account setup, and
[deploy/hints.md](deploy/hints.md) covers the AI providers. Never commit secrets or `.env` files.

### Database and sandbox tests

Tests named `pg_` and `valkey_` are ignored by default. Start a throwaway Postgres 17 and Valkey, export their URLs
in your shell, and never write the URL or password to a file:

```bash
docker run --rm -d --name cs-pg -e POSTGRES_PASSWORD=<throwaway> -p 5432:5432 postgres:17-alpine
docker run --rm -d --name cs-valkey -p 6379:6379 valkey/valkey:8-alpine
export DATABASE_URL=postgres://postgres:<throwaway>@127.0.0.1:5432/postgres
export VALKEY_URL=redis://127.0.0.1:6379
cargo test --workspace --all-targets --all-features --locked -- --ignored pg_ valkey_
docker stop cs-pg cs-valkey
```

Tests named `sbx_` start real containers and are also ignored by default. They run only when
`SANDBOX_DOCKER_SOCKET` points at the rootless sandbox daemon's socket. Never point it at the main Docker socket,
and never set `DOCKER_HOST` for this. The judge refuses a rootful daemon.

## Problem packs

A pack is one problem. Its public parts live in `packs/<slug>/`: the statement (`problem.md`), metadata and samples
(`meta.toml`), the hint ladder (`hints.toml`), an originality note and per-language fixtures. Starter code is generated from the signature. The hidden tests, the reference solution and the
deliberately wrong solutions with their known ghosts live in a separate private repository. The importer joins
the two by slug and loads them into Postgres, so hidden data stays on the server.

- Format and rules: [packs/README.md](packs/README.md).
- `cargo run -p counterspell-grimoire --bin validate -- <pack-dir>` checks one assembled pack tree.
  `scripts/pack-assemble.sh` joins the public and private parts.
- The `counterspell-catalogue` binary imports and publishes packs. See
  [docs/catalogue-operations.md](docs/catalogue-operations.md) and [docs/pack-pipeline.md](docs/pack-pipeline.md).
- Problems and their wording are original. Nothing is copied from other judges.

## MCP server

`counterspell-mcp` is a stdio MCP server with six tools:

- `validate_pack`, `explain_verdict` and `fit_complexity` never run code.
- `run_reference`, `find_ghost_input` and `shrink_input` run code only through the judge's sandbox runner on the
  rootless daemon, never on the developer's machine.

`.kiro/settings/mcp.json` configures it for this repository, and `kiro-power/` holds the Kiro Power bundle.

## Deployment

`docker-compose.yml` defines `caddy`, `server`, `judge`, `postgres`, `valkey` and a one-shot `migrate` service.
Only Caddy publishes ports. Database URLs, auth settings and the sandbox socket path come from the host
environment at deploy time, never from the file.

Production runs on a VPS behind Caddy. CI builds, signs and attests the images, and the deploy path pins them by
digest and rolls back if a health check fails. The runbook is [docs/deploy.md](docs/deploy.md), and the workflows
are described in [docs/ci-cd.md](docs/ci-cd.md).

## Documentation

- [docs/product-brief.md](docs/product-brief.md), [docs/requirements.md](docs/requirements.md) and
  [docs/system-design.md](docs/system-design.md)
- [docs/palette.md](docs/palette.md) for the Steel Night look
- [docs/monitoring.md](docs/monitoring.md)
- [docs/KIRO_USAGE.md](docs/KIRO_USAGE.md) for how Kiro was used to build Counterspell

## License

Counterspell is MIT licensed. Dependency and asset notices are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
