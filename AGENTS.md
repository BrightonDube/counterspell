# Counterspell repository guidance
Read `docs/` first; those documents define product, requirements, design, palette, licence, and Kiro process.
Use `.kiro/steering/` for scoped implementation rules and inclusion modes.
Specs follow one-spec-at-a-time delivery on one branch, merged before the next starts. See `.kiro/steering/spec-lifecycle.md`.
Follow the canonical Cargo and web layout described in `docs/system-design.md`.
Treat `crates/judge/` as the security boundary and keep untrusted code sandboxed.
Read `.kiro/skills/` for implementation patterns and conventions.
Do not change fixed decisions without asking Brighton.
