# dashboard-grimoire-v3 blockers and decisions

## Approved defaults (Brighton, 2 Dec 2026, message t286u)

- H01: every open-question default in `requirements.md` is approved. `LIST_CAP` stays at 200.
- H02 (a): `fast-check` is approved as a dev dependency. Assumed: dev tools are not listed in `THIRD-PARTY-NOTICES.md` (dev-only, not shipped). Confirm if Brighton wants it listed.
- H02 (c): the bat flap may use `visibility` keyframes from `ANIMATION-NOTES.md`.

## Needs Brighton (real-world action)

- H02 (b): create `.kiro/specs/dashboard-grimoire-v3/.config.kiro`. The agent does not create it. Tasks that depend on it do not exist in this spec, so nothing is blocked yet.
- T72 (final visual check, Opus model): not started in this run. It needs screenshots at 1440x900, 1024 and 390 wide, plus a reduced-motion capture.

## T02 note (dashboard-grimoire-v3)

- Caddyfile CSP already allows `img-src self data: blob:` and `manifest-src self`, so the skull favicon PNGs and manifest need no CSP change.
