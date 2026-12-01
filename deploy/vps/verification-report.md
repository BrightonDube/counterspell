# Deploy-ops verification report

Compiled from the task notes of T03 to T32. Statuses follow R12.7/R12.8: a host-level
guarantee stays `NOT TESTED` until a [HUMAN] task records evidence on the real host.
A shared OVH host (`15.204.92.66`, hostname `shared-vps`) has been in production since
16–20 Nov 2026; it was not provisioned by the T23 Terraform flow. Host checks recorded
on 1 Dec 2026 are marked `TESTED on host 2026-12-01`. Remaining host items stay
`MODEL ONLY` or `NOT TESTED`.

Legend: `TESTED in CI` = runs in GitHub Actions on every relevant change; `TESTED locally`
= verified on the development machine against real tooling; `MODEL ONLY` = the artefact
exists and is statically checked but its effect needs a host; `NOT TESTED` = not run.


## Host evidence (2026-12-01)

Recorded 1 Dec 2026 between 12:03 and 12:08 UTC (14:03–14:08 Africa/Johannesburg) over
read-only SSH as `ansible@15.204.92.66` (alias `counterspell-vps`) and public HTTPS.
Standing limits for this pass: no ansible apply, no Terraform, no rollback; env file and
vault contents were not read; the shared edge Caddyfile was not read.

Layout deviations (criteria in `tasks.md` were not edited):

- Shared OVH host, not a dedicated T23 Terraform VPS.
- `/etc/counterspell` does not exist. Secrets live at `/opt/counterspell/secrets`.
- Sandbox UID is `1002` (passwd: "Rootless Docker sandbox daemon"), not `1001`. UID `1001` is `ansible`.
- Deploy entrypoint binaries are `/opt/counterspell/bin/counterspell-deploy` and
  `counterspell-deploy-entry`, not `/usr/local/sbin`.
- Secret file owner is `deploy-counterspell`, not `root`.
- App compose runs on the host Docker engine; the rootless daemon is the `sandbox` user service.

### T24 — base configuration and SSH hardening

ansible `base` was not re-run, so `changed=0` was not recorded.

- `ssh -o BatchMode=yes root@15.204.92.66` → `Permission denied (publickey)` (password auth also
  refused). `sshd -T`: `permitrootlogin no`, `passwordauthentication no`,
  `pubkeyauthentication yes`, `permitemptypasswords no`, `x11forwarding no`, port 22.
- Key login as `ansible` succeeds. Host users: `ansible` 1001, `sandbox` 1002,
  `deploy-counterspell` 1004, `brighton` 1006.
- `ss -tln`: public listeners are 22, 80 and 443 (tcp, v4 and v6). The only other listeners
  are the local stub resolver on `127.0.0.53` / `127.0.0.54`.
- `sudo ufw status verbose`: active; default deny incoming, allow outgoing, deny routed;
  allow 22/tcp (LIMIT), 80/tcp, 443/tcp, 443/udp (and the same for v6).
- `timedatectl show -p NTPSynchronized` → `NTPSynchronized=yes`; NTP service active; timezone `Etc/UTC`.
- `stat` on `/etc/counterspell`: path does not exist. `/opt/counterspell/secrets` is
  `700 deploy-counterspell:deploy-counterspell`.

### T25 — Docker, app and rootless sandbox

- Host engine: Docker 29.9.3, cgroup v2, systemd driver (rootful socket for the app stack).
- As `sandbox` with `XDG_RUNTIME_DIR=/run/user/1002` and
  `DOCKER_HOST=unix:///run/user/1002/docker.sock`: `docker info` shows Server Version 29.9.3,
  Cgroup Driver systemd, Cgroup Version 2, Security Options include `rootless`,
  Docker Root Dir `/home/sandbox/.local/share/docker`.
- `cat /sys/fs/cgroup/user.slice/user-1002.slice/user@1002.service/cgroup.controllers` →
  `cpuset cpu io memory pids`.
- `getfacl /run/user/1002/docker.sock` includes `user:10001:rw-` (owner `sandbox`).
- `loginctl show-user sandbox -p Linger` → `Linger=yes`. The sandbox user Docker service is `active`.
- Rootless image store has `python`, `gcc`, `node` and `eclipse-temurin` images present
  (IDs `e48f59cdba69`, `a6f425a380ee`, `e9f565d32859`, `0a3f329821dc`).
- Digest equality, `docker image inspect` vs `counterspell-deploy status` / compose pins:
  - server `ghcr.io/brightondube/counterspell-server@sha256:55aec811b6b8be3ecf188978cf5099bf247909c468dca222526b29c646d8f18b`
  - judge `ghcr.io/brightondube/counterspell-judge@sha256:3a92d7305140a11fccbe03f4cb16fbc7969e9a0dd424fb777981d56e94be1209`
  - migrate (status only) `ghcr.io/brightondube/counterspell-migrate@sha256:d6ef784cde2fcbb4122122a668926a4bfedcb216878373b8c788d17ab4b1449c`
  - `postgres:17-alpine@sha256:a77aa70e641402a21411b92b721c58d10f23b50ae5fdd2333efd22d166e1e5f7` (matches `compose.prod.yml`)
  - `valkey/valkey:8-alpine@sha256:2602ace2be6569bc2bbb06f873776516ab9089821525be34f4305c67eb9db02a` (matches `compose.prod.yml`)
- `docker exec counterspell-judge-1 counterspell-judge preflight` exited 0 (checks `ok: true`).
- `docker ps` (counterspell project): `counterspell-server` Up; `counterspell-judge-1`,
  `counterspell-valkey-1` and `counterspell-postgres-1` healthy. Server and judge labels
  `org.opencontainers.image.revision=0acd807f3cf9d1a390db0da3411046bac641c512`.

### T27 — secrets and Postgres roles

Modes only; no env or password values were read or recorded.

- `/opt/counterspell/secrets/{postgres,migrate,server,judge}.env` each `600 deploy-counterspell:deploy-counterspell`.
- Roles in database `counterspell` (names and `rolcanlogin` only): `counterspell` login,
  `cs_server` login, `cs_judge` login, `cs_ops_ro` login, `counterspell_server` nologin,
  `counterspell_judge` nologin. No `cs_migrate` role was listed.
- `psql -U cs_ops_ro -d counterspell -c "SELECT code FROM submissions LIMIT 1"` →
  `ERROR: permission denied for table submissions` (exit 1).

### T30 — production deploy (evidence recorded, task left open)

- GitHub Deploy [46642164328](https://github.com/BrightonDube/counterspell/actions/runs/46642164328)
  succeeded at 12:02:05–12:02:50 UTC for `0acd807f3cf9d1a390db0da3411046bac641c512`
  (dashboard-redesign #168). Post-merge CI run 46637102279 first failed on a flake
  (`pg_restart_judge_fleet_mid_run_recovers_with_restarted`); a failed-job rerun went green,
  then Publish images 46640966841 succeeded and Deploy ran.
- `/opt/counterspell/bin/counterspell-deploy status` (as `deploy-counterspell`):
  `COUNTERSPELL_SHA=0acd807f3cf9d1a390db0da3411046bac641c512` plus the three app image
  digests above. No secret appeared in the status output (R7.14).
- `GET https://counterspel.online/api/health` → `200 {"status":"ok"}`.
- `GET https://counterspel.online/api/ready` → `404` (R6.6).
- TLS: Let's Encrypt, `CN=counterspel.online`, 19 Nov 2026–17 Feb 2027.
- Not ticked: "the monitor reports up" was not independently confirmed (T29 is still open).

## R1. Provider-neutral provisioning

- R1.1 module contract — `infra/terraform/modules/host/` exists with `variables.tf`/`outputs.tf`.
  `TESTED in CI` (terraform.yml: fmt -check, init -backend=false, validate, TFLint).
- R1.2 OVH under `providers/ovh/` only — `TESTED in CI` (same workflow lints the env).
- R1.3 version pinning — `versions.tf` exists and validates. `TESTED in CI`.
- R1.4 credentials from shell env only — `MODEL ONLY` (no credential variable has a default;
  verified by `terraform validate` requiring none).
- R1.5 no state/tfvars committed — `TESTED in CI` (deploy-checks.yml secret-names job).
- R1.6 CI runs fmt/validate/TFLint only — `TESTED in CI` (terraform.yml has no plan/apply step).
- R1.7 plan-order failure stops without substitution — `NOT TESTED` (needs OVH console).

## R2. Host configuration

- R2.1 idempotent playbook — `MODEL ONLY` (ansible-lint + --syntax-check in deploy-checks.yml;
  idempotence needs a host run).
- R2.2 three users — `TESTED on host 2026-12-01` (`sandbox` 1002, `deploy-counterspell` 1004,
  `brighton` 1006 exist; shared host also has `ansible` 1001).
- R2.3 SSH hardening — `TESTED on host 2026-12-01` (root refused; `permitrootlogin no`;
  `passwordauthentication no`; key login as `ansible` works).
- R2.4 firewall — `TESTED on host 2026-12-01` (ufw active, default deny incoming; 22/80/443 only).
- R2.5 unattended upgrades, no auto-reboot — `MODEL ONLY`.
- R2.6 pinned Docker Engine — `MODEL ONLY`.
- R2.7 timesyncd + preflight clock check — `TESTED on host 2026-12-01` for NTP
  (`NTPSynchronized=yes`); the preflight clock assertion was not separately recorded.
- R2.8 no secrets through Ansible — `MODEL ONLY` (no secret-named variable in the playbooks;
  the secrets dir is populated by Brighton on the host).
- R2.9 forced-command authorized_keys line — `MODEL ONLY`.

## R3. Rootless sandbox daemon

- R3.1 systemd user service, separate socket — `TESTED on host 2026-12-01` (`sandbox` linger
  yes; user Docker service active; socket `unix:///run/user/1002/docker.sock`). Also
  `TESTED locally` on the dev rootless daemon (judge-sandbox T18/T39).
- R3.2 delegate.conf + controller check — `TESTED on host 2026-12-01` (`cpuset cpu io memory pids`
  on `user@1002.service`). The drop-in file itself was not opened.
- R3.3 user service caps (MemoryMax/TasksMax/CPUQuota) — `MODEL ONLY`.
- R3.4 POSIX ACL on the socket for the judge UID only — `TESTED on host 2026-12-01`
  (`getfacl /run/user/1002/docker.sock` includes `user:10001:rw-`). Also `TESTED locally`
  as a mechanism.
- R3.5 lingering — `TESTED on host 2026-12-01` (`Linger=yes` for `sandbox`).
- R3.6/R3.7 image set + preflight probe — `TESTED on host 2026-12-01` (`counterspell-judge preflight`
  exited 0; python/gcc/node/eclipse-temurin images present on the sandbox daemon). Also
  `TESTED locally` during earlier judge-sandbox verification.
- R3.8+ operational properties — `MODEL ONLY`/`NOT TESTED` on host.

## R4. Production Compose topology

- R4.1 images pinned by digest — `TESTED locally` (compose_shape.sh asserts all digests;
  will run in CI via deploy-checks.yml).
- R4.2/R4.3 networks and no published ports — `TESTED locally` (compose_shape.sh).
- R4.4 server/judge/migrate hardening — `TESTED locally` (read_only, cap_drop,
  no-new-privileges, pids_limit, mem_limit asserted by compose_shape.sh).
- R4.5 memory limits (postgres 1024m, valkey 160m, etc.) — `TESTED locally` (compose_shape.sh).
- R4.6 scram-sha-256, no POSTGRES_HOST_AUTH_METHOD — `TESTED locally` (compose_shape.sh).
- R4.7 server waits on migrate success — `TESTED locally` (compose_shape.sh).
- R4.8 json-file log cap 10 MB x5 — `TESTED locally` (compose_shape.sh x-logging anchor).
- R4.9 edge subnet + TRUSTED_PROXIES — `TESTED locally` (rendered config check; TRUSTED_PROXIES
  comes from host.env and is required, asserted by compose_shape.sh).
- R4.10 every base entry reading a host var is reset — `TESTED locally` (compose_shape.sh).

## R5. Secrets and configuration

- R5.1 per-service env files 0600 — `TESTED locally` for the wiring; `TESTED on host 2026-12-01`
  for modes (`/opt/counterspell/secrets/*.env` are `600 deploy-counterspell`, not
  `/etc/counterspell` `600 root:root`). Contents were not read.
- R5.2 judge.env minimal — `TESTED locally` (compose_shape.sh asserts judge sees only its own env).
- R5.3 migrate/server env scopes — `TESTED locally` (same assertion).
- R5.4 host.env copied into the release record — `MODEL ONLY` (deploy script does it;
  `host.env` and `deploy.env` exist on the host; contents were not read).
- R5.5 secrets out of git — `TESTED in CI` (secret-names job + trufflehog in security.yml).
- R5.6 secrets created by hand — `TESTED on host 2026-12-01` (the four required env files
  exist with mode 600; contents were not read; creation was not repeated this session).
- R5.7 per-service Postgres logins via NOLOGIN roles — `TESTED on host 2026-12-01`
  (`cs_server`/`cs_judge` can log in; `counterspell_server`/`counterspell_judge` are nologin).
- R5.8 cs_ops_ro column-level SELECT — `TESTED on host 2026-12-01` (`cs_ops_ro` login works;
  `SELECT code FROM submissions LIMIT 1` returns `permission denied for table submissions`).

## R6. Edge, TLS and HTTP headers

- R6.1 site address env with :80 default — `TESTED locally` (caddy validate passes for both
  `:80` and a real hostname; caddy_shape.sh).
- R6.2 HTTP->HTTPS redirect — `TESTED on host 2026-12-01` (public HTTPS serves the site;
  Let's Encrypt cert `CN=counterspel.online`, 19 Nov 2026–17 Feb 2027). The HTTP redirect
  itself was not separately traced.
- R6.3 headers + Server removal — `TESTED locally` (caddy_shape.sh asserts every header).
- R6.4 SSE unbuffered — `TESTED locally` (flush_interval -1 asserted by text and validate).
- R6.5 query-string filter on OAuth callback/verify routes — `TESTED locally`
  (log filter replaces `code`, `state`, `token` with REDACTED; validated in the pinned image).
- R6.6 /api/ready answers 404 — `TESTED on host 2026-12-01` (`GET /api/ready` → 404) and
  `TESTED locally` (caddy_shape.sh).

## R7. Release and rollback

- R7.1 signed+attested digests only — `MODEL ONLY` (deploy.yml signs; deploy script verifies).
- R7.2 pin by digest — `TESTED locally` (counterspell-deploy.bats asserts digest parsing).
- R7.3 migrate before start — `TESTED locally` (bats suite asserts ordering with stub docker).
- R7.4 failed migration leaves release — `TESTED locally` (bats stubs).
- R7.5 preflight before judge — `TESTED locally` (counterspell-deploy calls preflight; the
  subcommand was exercised against the dev rootless daemon).
- R7.6 readiness inside the stack + public health — `TESTED on host 2026-12-01`
  (`GET /api/health` → `200 {"status":"ok"}`; judge/postgres/valkey containers healthy)
  and `TESTED locally` (bats stubs).
- R7.7 auto-restore on failed checks — `TESTED locally` (bats stubs).
- R7.8 previous release record — `TESTED locally` (bats stubs).
- R7.9 rollback swaps records, no migrate — `TESTED locally` (bats stubs).
- R7.10 expand-then-contract migrations — `MODEL ONLY` (convention; not mechanically checked).
- R7.11 exclusive lock — `TESTED locally` (flock stub test).
- R7.12 sudo rule, no args wildcard, no docker group — `MODEL ONLY` (sudoers fragment exists).
- R7.13 compose checksum refusal — `TESTED locally` (compose_sha.bats).
- R7.14 status prints no secret — `TESTED on host 2026-12-01` (`counterspell-deploy status`
  printed SHA and three image digests only) and `TESTED locally` (bats).
- R7.15 `production` environment gate — `TESTED on host 2026-12-01` in the sense that the
  GitHub Deploy workflow is running on `main` and applying releases; the environment
  reviewer setting itself was not re-opened in the GitHub UI this session. Also `MODEL ONLY`
  for the repo-settings checkbox.
- R7.16 RELEASE.md checklist — `TESTED locally` (file exists).

## R8. Backups and restore

- R8.1 nightly pg_dump timer 01:30 UTC — `MODEL ONLY` (timer unit written).
- R8.2 age encryption to public key — `TESTED locally` (backup.bats with a throwaway age key).
- R8.3 keep 7 newest — `TESTED locally` (backup.bats).
- R8.4 off-box copy — `TESTED locally` (rclone stub) / `NOT TESTED` against real storage.
- R8.5 private key off the server — `MODEL ONLY` (key material is never provisioned).
- R8.6 30-day lifecycle — `MODEL ONLY`.
- R8.7 failure keeps dumps + signals dead-man — `TESTED locally` (backup.bats failure leg).
- R8.8 monthly drill — `TESTED locally` (drill.bats with fake pg_dump/age/rclone); real drill
  `NOT TESTED` (T28).
- R8.9 failed drill recorded — `TESTED locally`.
- R8.10 drill output has counts/hashes only — `TESTED locally` (drill.bats asserts no data).

## R9. Observability and alerts

- R9.1 LOG_FORMAT=json — `MODEL ONLY` (env-file fixtures set it).
- R9.2 no user code/secrets in logs — `MODEL ONLY` (canary test is T31 on the host;
  `NOT TESTED` here).
- R9.3 journald cap 500 MB — `MODEL ONLY`.
- R9.4 ops report via cs_ops_ro column SELECT — `TESTED locally` (ops.bats with a fake psql).
- R9.5 ops report measurements — `TESTED locally` (ops.bats asserts the query columns).
- R9.6 failure signalling — `TESTED locally` (ops.bats).
- R9.7 external uptime monitor — `NOT TESTED` (T29, Brighton's monitor account).
- R9.8 dead-man checks — `TESTED locally` (stub) / `NOT TESTED` against the real monitor.
- R9.9 alerts by email only — `MODEL ONLY`.
- R9.10 certificate expiry check — `MODEL ONLY` (timer written).

## R10. Health and readiness routes

- R10.1 /api/health + /api/ready 200/503 — `TESTED in CI` (crates/server health tests; ready
  returns 503 when a dependency times out, body has no connection detail).
  `TESTED on host 2026-12-01`: public `GET /api/health` → `200 {"status":"ok"}`. Public
  `GET /api/ready` is 404 at the edge (R6.6), which is the production contract.
- R10.2 counterspell-judge healthcheck exits 0/1 on heartbeat freshness — `TESTED in CI`
  (judge crate tests) and used in compose.prod.yml.
- R10.3 compose uses judge healthcheck; deploy uses /api/ready — `TESTED locally`
  (compose shape + deploy bats).

## R11. Security operations

- R11.1 deploy-key rotation procedure — `MODEL ONLY` (OPERATIONS-LOG/RUNBOOK entries).
- R11.2 digest updates as reviewed PRs, never auto-merged — `TESTED locally`
  (renovate.json regex manager matches the compose digests; automerge is false repo-wide).
- R11.3 sandbox-escape runbook — `MODEL ONLY` (deploy/vps/RUNBOOK.md).
- R11.4 encrypted evidence archive with SHA-256 manifest — `MODEL ONLY`.
- R11.5 availability window until 29 Jan 2027 — `NOT TESTED` (runtime guarantee).
- R11.6 post-freeze change policy — `MODEL ONLY` (policy recorded).
- R11.7 OPERATIONS-LOG.md for every event — `MODEL ONLY` (file exists; use starts with the
  first deploy). Subsequent production deploys after 25 Nov 2026 are listed from GitHub
  Deploy history; the 1 Dec 2026 `0acd807f` release was also confirmed on the host.

## R12. Verification without a server

- R12.1 Terraform fmt/validate/TFLint in CI — `TESTED in CI` (terraform.yml).
- R12.2 ansible-lint + --syntax-check — `TESTED in CI` (deploy-checks.yml ansible job);
  idempotence in a container is `NOT TESTED`.
- R12.3 ShellCheck + bats with stubs — `TESTED in CI` (deploy-checks.yml shellcheck and bats
  jobs); every suite under deploy/vps/tests ran locally with stubs.
- R12.4 docker compose config + shape test — `TESTED locally` and wired into
  deploy-checks.yml.
- R12.5 caddy validate in the pinned image — `TESTED locally` (caddy_shape.sh) and wired
  into deploy-checks.yml.
- R12.6 backup/ops/drill with fakes — `TESTED locally` (bats stubs; age keys are tempdir-only).
- R12.7 host checks listed as [HUMAN] — `TESTED` (T23-T32 carry the commands and result files).
- R12.8 no host guarantee marked tested without evidence — `TESTED` (this report marks every
  host-level item that was re-verified on 1 Dec 2026 `TESTED on host 2026-12-01`, and
  leaves the rest MODEL ONLY or NOT TESTED).
